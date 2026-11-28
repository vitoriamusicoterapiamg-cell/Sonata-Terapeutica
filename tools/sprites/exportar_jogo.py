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
    # mão da frente = ponto de pele mais à frente do corpo, sem contar o rosto e as orelhas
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
            n, rot, st, cen = cv2.connectedComponentsWithStats(pl, 8)
            cand = np.zeros_like(pl, bool)
            if n > 1:
                # rosto = maior pedaço de pele que começa na metade de cima
                altos = [i for i in range(1, n) if (st[i, cv2.CC_STAT_TOP] - topo) / alt < 0.45]
                rosto = max(altos, key=lambda i: st[i, cv2.CC_STAT_AREA]) if altos else -1
                for i in range(1, n):
                    if i == rosto or (cen[i][1] - topo) / alt < 0.42 or st[i, cv2.CC_STAT_AREA] < 6: continue
                    cand |= rot == i
            faixa = np.zeros_like(cand); faixa[int(topo + 0.33 * alt):int(topo + 0.8 * alt)] = True
            yy, xx = np.nonzero(cand & faixa)
            if len(xx) == 0: out.append([cw // 2, int(topo + 0.55 * alt)]); continue
            x = xx.max() if direita else xx.min()
            perto = np.abs(xx - x) <= 2
            # a mão nunca fica na altura da cabeça (o objeto cobriria o rosto)
            y = max(int(np.median(yy[perto])), int(topo + 0.5 * alt))
            out.append([int(x), y])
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
