# Monta o sprite sheet final (fundo transparente, sem textos) a partir dos 16 quadros extraídos.
# Uso: python3 tools/sprites/montar.py <pasta-de-trabalho> <pasta-de-saída> [nome] [cor-da-roupa] [altura] [quadros-do-pulo]
#   nome:          prefixo dos arquivos (padrão: tia-vitoria → tia-vitoria-sprites.png)
#   cor-da-roupa:  cor da roupa do tronco em hexadecimal, usada para alinhar os quadros
#                  (padrão: verde do vestido da Tia Vitória). Ex.: 2F6FD0 (camiseta azul)
#   altura:        altura, em pixels, do personagem parado na folha final. Use a mesma para
#                  todos os personagens (a Tia Vitória tem 203) para ficarem do mesmo tamanho.
#   quadros-do-pulo: se a fileira do pulo tiver mais de 8 desenhos, quais usar (contando do 0),
#                  ex.: 0,1,2,3,5,6,7,8. Use '-' nas opções que quiser deixar no padrão.
import json, os, sys, numpy as np, cv2
from PIL import Image, ImageOps

SAIDA = os.path.abspath(sys.argv[2]); os.makedirs(SAIDA, exist_ok=True)
NOME = sys.argv[3] if len(sys.argv) > 3 else 'tia-vitoria'
COR_ROUPA = sys.argv[4].lstrip('#') if len(sys.argv) > 4 and sys.argv[4] != '-' else None
ALTURA = float(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] != '-' else None
ESCOLHA_PULO = [int(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None
os.chdir(sys.argv[1])
info_todos = json.load(open('quadros.json'))
andar = [k for k, i in enumerate(info_todos) if i.get('fileira', int(k >= 8)) == 0]
pulo = [k for k, i in enumerate(info_todos) if i.get('fileira', int(k >= 8)) == 1]
if ESCOLHA_PULO: pulo = [pulo[j] for j in ESCOLHA_PULO]
if len(andar) != 8 or len(pulo) != 8:
    sys.exit(f'Preciso de 8 quadros de andar e 8 de pulo (achei {len(andar)} e {len(pulo)}). '
             'Se uma fileira tiver mais de 8, escolha quais usar no último parâmetro.')
escolhidos = andar + pulo                    # daqui em diante: 0–7 andar, 8–15 pulo
info = [info_todos[k] for k in escolhidos]
quadros = [Image.open(f'q{k:02d}.png') for k in escolhidos]

def opaco(q):
    a = np.array(q)[..., 3] > 0
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max(), ys.max()

def centro_vestido(q):
    # x médio dos pixels da roupa do tronco: o "centro" estável da personagem
    a = np.array(q)
    if COR_ROUPA:
        alvo = np.uint8([[[int(COR_ROUPA[i:i + 2], 16) for i in (0, 2, 4)]]])
        lab_alvo = cv2.cvtColor(alvo, cv2.COLOR_RGB2LAB).astype(float)[0, 0]
        lab = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2LAB).astype(float)
        roupa = (a[..., 3] > 200) & (np.linalg.norm(lab - lab_alvo, axis=-1) < 40)
    else:
        a = a.astype(int)
        roupa = (a[..., 3] > 200) & (a[..., 1] > a[..., 0] + 25) & (a[..., 1] > a[..., 2] + 5)
    if roupa.sum() < 200:   # não achou a cor: usa o centro da faixa do tronco
        ys, xs = np.nonzero(np.array(q)[..., 3] > 128)
        meio = (ys > ys.min() + 0.45 * (ys.max() - ys.min())) & (ys < ys.min() + 0.7 * (ys.max() - ys.min()))
        return xs[meio].mean()
    return np.nonzero(roupa)[1].mean()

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

# Tamanho final igual para todos os personagens (pela altura da pose parada).
if ALTURA:
    f = ALTURA / ((altura(quadros[8]) + altura(quadros[15])) / 2)
    print('escala para a altura', ALTURA, ':', round(f, 3))
    for k in range(16):
        q = quadros[k]
        quadros[k] = q.resize((round(q.width * f), round(q.height * f)), Image.LANCZOS)
        ancoras[k] = (ancoras[k][0] * f, ancoras[k][1] * f)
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
folha.save(os.path.join(SAIDA, NOME + '-sprites.png'), optimize=True)

nomes_pulo = ['parada', 'preparacao', 'impulso', 'subida', 'auge', 'descida', 'aterrissagem', 'parada_pos_pulo']
mapa = {'imagem': NOME + '-sprites.png', 'celula': {'largura': CW, 'altura': CH}, 'pes_y': PE_Y,
        'animacoes': {
          'andar_direita':  {'linha': 0, 'quadros': 8},
          'andar_esquerda': {'linha': 1, 'quadros': 8},
          'pulo_direita':   {'linha': 2, 'quadros': nomes_pulo},
          'pulo_esquerda':  {'linha': 3, 'quadros': nomes_pulo}}}
json.dump(mapa, open(os.path.join(SAIDA, NOME + '-sprites.json'), 'w'), ensure_ascii=False, indent=2)

