# Monta o sprite sheet final (fundo transparente, sem textos) a partir dos 16 quadros extraídos.
# Uso: python3 tools/sprites/montar.py <pasta-de-trabalho> <pasta-de-saída>
import json, os, sys, numpy as np
from PIL import Image, ImageOps

SAIDA = os.path.abspath(sys.argv[2]); os.makedirs(SAIDA, exist_ok=True)
os.chdir(sys.argv[1])

info = json.load(open('quadros.json'))
quadros = [Image.open(f'q{k:02d}.png') for k in range(16)]

# Âncora de cada quadro: centro da "vaga" que ele ocupava na folha original (x) e
#  - caminhada: a linha do chão daquela fileira (todos pisam no mesmo chão)
#  - pulo: a sola do sapato (os pés ficam na base da célula, como no jogo)
VAGA = (2150 - 22) / 8
def centro_vaga(xq, wq):
    meio = xq + wq / 2
    return 22 + (int((meio - 22) // VAGA) + 0.5) * VAGA

def opaco(q):
    a = np.array(q)[..., 3] > 0
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max(), ys.max()

def centro_vestido(q):
    # x médio dos pixels verdes do vestido: o "tronco" da personagem
    a = np.array(q).astype(int)
    verde = (a[..., 3] > 200) & (a[..., 1] > a[..., 0] + 25) & (a[..., 1] > a[..., 2] + 5)
    return np.nonzero(verde)[1].mean()

ancoras = []
chao_andar = max(info[k]['pos'][1] + opaco(quadros[k])[3] for k in range(8))
for k, q in enumerate(quadros):
    x0, y0 = info[k]['pos']
    cy = (chao_andar - y0) if k < 8 else opaco(q)[3]
    ancoras.append((centro_vestido(q), cy))

# A folha original desenhou a caminhada ~25% maior que o pulo. Para a personagem não
# "encolher" ao pular, a caminhada é reduzida até as poses paradas terem a mesma altura.
def altura(q):
    ys = np.nonzero(np.array(q)[..., 3] > 128)[0]; return ys.max() - ys.min()
ESCALA_ANDAR = (altura(quadros[8]) + altura(quadros[15])) / (altura(quadros[0]) + altura(quadros[7]))
print('escala da caminhada:', round(ESCALA_ANDAR, 3))
for k in range(8):
    q = quadros[k]
    quadros[k] = q.resize((round(q.width * ESCALA_ANDAR), round(q.height * ESCALA_ANDAR)), Image.LANCZOS)
    ancoras[k] = (ancoras[k][0] * ESCALA_ANDAR, ancoras[k][1] * ESCALA_ANDAR)
# tamanho da célula: cabe todos os quadros, com a âncora sempre no mesmo lugar
esq = max(ax - opaco(q)[0] for q, (ax, ay) in zip(quadros, ancoras))
dir_ = max(opaco(q)[2] - ax for q, (ax, ay) in zip(quadros, ancoras))
cima = max(ay - opaco(q)[1] for q, (ax, ay) in zip(quadros, ancoras))
baixo = max(opaco(q)[3] - ay for q, (ax, ay) in zip(quadros, ancoras))
M = 6
meia = int(np.ceil(max(esq, dir_))) + M
CW, CH = 2 * meia, int(np.ceil(cima + baixo)) + 2 * M
PE_Y = int(np.ceil(cima)) + M              # linha dos pés dentro da célula
print('célula', CW, 'x', CH, '— pés em y =', PE_Y)

def celula(q, anc):
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    c.alpha_composite(q, (int(round(meia - anc[0])), int(round(PE_Y - anc[1]))))
    return c

andar = [celula(quadros[k], ancoras[k]) for k in range(8)]
pulo = [celula(quadros[k], ancoras[k]) for k in range(8, 16)]
linhas = [andar, [ImageOps.mirror(c) for c in andar], pulo, [ImageOps.mirror(c) for c in pulo]]

folha = Image.new('RGBA', (CW * 8, CH * 4), (0, 0, 0, 0))
for l, linha in enumerate(linhas):
    for k, c in enumerate(linha): folha.alpha_composite(c, (k * CW, l * CH))
folha.save(os.path.join(SAIDA, 'tia-vitoria-sprites.png'), optimize=True)

nomes_pulo = ['parada', 'preparacao', 'impulso', 'subida', 'auge', 'descida', 'aterrissagem', 'parada_pos_pulo']
mapa = {'imagem': 'tia-vitoria-sprites.png', 'celula': {'largura': CW, 'altura': CH}, 'pes_y': PE_Y,
        'animacoes': {
          'andar_direita':  {'linha': 0, 'quadros': 8},
          'andar_esquerda': {'linha': 1, 'quadros': 8},
          'pulo_direita':   {'linha': 2, 'quadros': nomes_pulo},
          'pulo_esquerda':  {'linha': 3, 'quadros': nomes_pulo}}}
json.dump(mapa, open(os.path.join(SAIDA, 'tia-vitoria-sprites.json'), 'w'), ensure_ascii=False, indent=2)

