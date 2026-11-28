# Gera js/sprites-dados.js com tudo o que o jogo precisa de cada personagem-modelo:
#  - a folha em resolução cheia (WebP com 92% de qualidade: leve e sem perda visível;
#    a transparência das bordas é guardada sem perda),
#  - o mapa de regiões (pele/cabelo/roupa/calça, em PNG sem perda),
#  - a "cor base" (mediana em LAB) de cada região, usada na troca de cores,
#  - a altura do personagem parado.
# Tudo embutido em base64, para o jogo funcionar abrindo o index.html direto do computador.
# Uso: python3 tools/sprites/exportar_jogo.py   (depois de rodar regioes.py em cada personagem)
import base64, io, json, numpy as np
from PIL import Image

MODELOS = [
  # id,           nome do modelo,  cabelo,              roupa
  ('tia-vitoria', 'Tia Vitória',   'Liso e comprido',   'Vestido'),
  ('theo',        'Theo',          'Cacheado',          'Camiseta e calça'),
  ('bela',        'Bela',          'Rabo de cavalo',    'Vestido'),
  ('davi',        'Davi',          'Curtinho',          'Camiseta e calça'),
  ('jade',        'Jade',          'Cacheado volumoso', 'Vestido'),
]

def lab(rgb):
    # mesma conta de js/personagens.js (sRGB D65 → LAB)
    c = rgb.astype(np.float64) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    x = (c[:, 0] * 0.4124 + c[:, 1] * 0.3576 + c[:, 2] * 0.1805) / 0.95047
    y = c[:, 0] * 0.2126 + c[:, 1] * 0.7152 + c[:, 2] * 0.0722
    z = (c[:, 0] * 0.0193 + c[:, 1] * 0.1192 + c[:, 2] * 0.9505) / 1.08883
    f = lambda t: np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
    x, y, z = f(x), f(y), f(z)
    return np.stack([116 * y - 16, 500 * (x - y), 200 * (y - z)], -1)

def uri(img, formato):
    b = io.BytesIO()
    if formato == 'webp': img.save(b, format='WEBP', quality=92, method=6, alpha_quality=100)
    else: img.save(b, format='PNG', optimize=True)
    return f'data:image/{formato};base64,' + base64.b64encode(b.getvalue()).decode()

def altura_parado(a, cw, ch):
    alts = []
    for l in (0, 2):
        ys = np.nonzero(a[l * ch:(l + 1) * ch, 0:cw].any(1))[0]
        alts.append(ys.max() - ys.min())
    return float(np.mean(alts))

dados = {}
for id_, nome, cabelo, roupa in MODELOS:
    p = f'assets/sprites/{id_}/{id_}'
    j = json.load(open(p + '-sprites.json'))
    cw, ch = j['celula']['largura'], j['celula']['altura']
    folha = Image.open(p + '-sprites.png').convert('RGBA')
    reg = Image.open(p + '-regioes.png')
    f = np.array(folha); r = np.array(reg)
    base = {}
    for v in (1, 2, 3, 4):
        sel = (r == v) & (f[..., 3] > 0)
        if sel.any(): base[v] = [round(float(x), 2) for x in np.median(lab(f[sel][:, :3]), axis=0)]
    dados[id_] = {
        'nome': nome, 'cabelo': cabelo, 'roupa': roupa, 'calca': 4 in base,
        'largura': cw, 'altura': ch, 'pesY': j['pes_y'],
        'alturaParado': round(altura_parado(f[..., 3] > 128, cw, ch), 1),
        'base': base,
        'folha': uri(folha, 'webp'), 'regioes': uri(reg, 'png'),
    }
with open('js/sprites-dados.js', 'w') as arq:
    arq.write('// Gerado por tools/sprites/exportar_jogo.py — não editar à mão.\n')
    arq.write('// Personagens desenhados (folhas de sprites) e o mapa das regiões que mudam de cor.\n')
    arq.write('window.SONATA_SPRITES = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('js/sprites-dados.js:', round(len(open('js/sprites-dados.js').read()) / 1024), 'KB')
for id_ in dados: print(' ', id_, 'altura parado', dados[id_]['alturaParado'], 'base', dados[id_]['base'])
