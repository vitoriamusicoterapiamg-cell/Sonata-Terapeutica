# Gera js/sprites-dados.js com tudo o que o jogo precisa de cada personagem-modelo:
# a folha (meia resolução), o mapa de regiões (pele/cabelo/roupa/calça) e a posição
# da mão da frente em cada quadro (para desenhar a batuta, o raio ou a clave de sol).
# Tudo embutido em base64, para o jogo funcionar abrindo o index.html direto do computador.
# Uso: python3 tools/sprites/exportar_jogo.py   (depois de rodar regioes.py em cada personagem)
import base64, json, numpy as np
from PIL import Image

MODELOS = [
  # id,           nome do modelo,          cabelo,               roupa
  ('tia-vitoria', 'Tia Vitória', 'Liso e comprido',   'Vestido'),
  ('theo',        'Theo',        'Cacheado',          'Camiseta e calça'),
  ('bela',        'Bela',        'Rabo de cavalo',    'Vestido'),
  ('davi',        'Davi',        'Curtinho',          'Camiseta e calça'),
  ('jade',        'Jade',        'Cacheado volumoso', 'Vestido'),
]

def uri(caminho):
    return 'data:image/png;base64,' + base64.b64encode(open(caminho, 'rb').read()).decode()

def maos(folha, regioes, cw, ch):
    # Mão da frente = ponto de pele mais à frente, entre os ombros e a cintura.
    # Ficam de fora: o rosto (maior pedaço de pele de cima), as orelhas (atrás do rosto)
    # e as pernas (abaixo da roupa), que no pulo ficam à frente e enganariam a busca.
    import cv2
    a = np.array(folha)[..., 3] > 128
    pele = (np.array(regioes) == 1).astype(np.uint8)
    out = []
    for l in range(4):
        direita = l in (0, 2)
        for c in range(8):
            sl = (slice(l * ch, (l + 1) * ch), slice(c * cw, (c + 1) * cw))
            op, pl = a[sl], pele[sl]
            ys = np.nonzero(op.any(1))[0]
            topo, alt = ys.min(), max(1, ys.max() - ys.min())
            rel = lambda y: (y - topo) / alt
            n, rot, st, cen = cv2.connectedComponentsWithStats(pl, 8)
            altos = [i for i in range(1, n) if rel(st[i, cv2.CC_STAT_TOP]) < 0.45]
            rosto = max(altos, key=lambda i: st[i, cv2.CC_STAT_AREA]) if altos else -1
            rosto_x = cen[rosto][0] if rosto > 0 else cw / 2
            if rosto > 0:
                frente_rosto = (st[rosto, cv2.CC_STAT_LEFT] + st[rosto, cv2.CC_STAT_WIDTH]) if direita else st[rosto, cv2.CC_STAT_LEFT]
            else:
                frente_rosto = cw / 2
            cand = np.zeros_like(pl, bool)
            for i in range(1, n):
                if i == rosto or st[i, cv2.CC_STAT_AREA] < 6: continue
                cy = rel(cen[i][1])
                if cy < 0.2 or cy > 0.66: continue                       # acima dos ombros ou perna
                atras = cen[i][0] < rosto_x if direita else cen[i][0] > rosto_x
                if cy < 0.45 and atras: continue                          # orelha
                # na altura dos ombros, só conta se estiver à frente do rosto (mão levantada);
                # o que fica embaixo do rosto é pescoço/queixo
                a_frente = (cen[i][0] > frente_rosto - 3) if direita else (cen[i][0] < frente_rosto + 3)
                if cy < 0.5 and (not a_frente or st[i, cv2.CC_STAT_AREA] < 14): continue   # (pedacinho de bochecha não é mão)
                cand |= rot == i
            yy, xx = np.nonzero(cand)
            if len(xx) == 0: out.append([cw // 2, int(topo + 0.55 * alt)]); continue
            x = xx.max() if direita else xx.min()
            perto = np.abs(xx - x) <= 2
            out.append([int(x), int(np.median(yy[perto]))])
    return out

dados = {}
for id_, nome, cabelo, roupa in MODELOS:
    p = f'assets/sprites/{id_}/{id_}'
    j = json.load(open(p + '-jogo.json'))
    folha, reg = Image.open(p + '-jogo.png'), Image.open(p + '-regioes.png')
    dados[id_] = {
        'nome': nome, 'cabelo': cabelo, 'roupa': roupa,
        'calca': bool((np.array(reg) == 4).any()),
        'largura': j['largura'], 'altura': j['altura'], 'pesY': j['pesY'],
        'maos': maos(folha, reg, j['largura'], j['altura']),
        'folha': uri(p + '-jogo.png'), 'regioes': uri(p + '-regioes.png'),
    }
with open('js/sprites-dados.js', 'w') as f:
    f.write('// Gerado por tools/sprites/exportar_jogo.py — não editar à mão.\n')
    f.write('// Personagens desenhados (folhas de sprites) e o mapa das regiões que mudam de cor.\n')
    f.write('window.SONATA_SPRITES = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('js/sprites-dados.js:', round(len(open('js/sprites-dados.js').read()) / 1024), 'KB')
