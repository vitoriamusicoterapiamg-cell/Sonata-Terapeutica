# Extrai os 16 quadros da folha enviada, com fundo transparente de verdade.
# Uso: python3 tools/sprites/extrair.py <folha-original.png> <pasta-de-trabalho>
# Depois: python3 tools/sprites/montar.py <pasta-de-trabalho> <pasta-de-saída>
# Precisa de: pip install numpy opencv-python-headless pillow
import numpy as np, cv2, json, os, sys
from PIL import Image

ORIG = os.path.abspath(sys.argv[1])
os.makedirs(sys.argv[2], exist_ok=True); os.chdir(sys.argv[2])
im = Image.open(ORIG).convert('RGBA')
branco = Image.new('RGBA', im.size, (255, 255, 255, 255)); branco.alpha_composite(im)
rgb = np.array(branco.convert('RGB'))
alfa_orig = np.array(im)[..., 3]
H, W = alfa_orig.shape
lab_todo = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.int16)

def fundo_claro(lab):
    # fundo = pixels claros e pouco coloridos ligados à borda da imagem
    L = lab[..., 0].astype(np.float32) * 100 / 255
    croma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    claro = ((L > 50) & (croma < 22)).astype(np.uint8)
    nn, rr = cv2.connectedComponents(claro, connectivity=4)
    borda = set(np.unique(np.concatenate([rr[0], rr[-1], rr[:, 0], rr[:, -1]]))) - {0}
    return np.isin(rr, list(borda))

# A folha pode vir com transparência (como a da Tia Vitória) ou com fundo branco/claro comum.
tem_transparencia = (alfa_orig < 250).mean() > 0.2
if not tem_transparencia:
    alfa_orig = np.where(fundo_claro(lab_todo), 0, 255).astype(np.uint8)
    print('folha sem transparência: fundo detectado pela cor')

# 1) acha as 16 silhuetas: peças opacas altas (os rótulos e números são baixos)
solido = (alfa_orig > 200).astype(np.uint8)
n, rot, st, cen = cv2.connectedComponentsWithStats(solido, 8)
pecas = [i for i in range(1, n) if st[i, cv2.CC_STAT_HEIGHT] > 0.15 * H and st[i, cv2.CC_STAT_WIDTH] < 0.25 * W]
pecas.sort(key=lambda i: (cen[i][1] > H / 2, st[i, cv2.CC_STAT_LEFT]))   # fileira de cima, depois a de baixo
print('silhuetas achadas:', len(pecas))
fileiras = [int(cen[i][1] > H / 2) for i in pecas]
print('por fileira: andar =', fileiras.count(0), '· pular =', fileiras.count(1))
if fileiras.count(0) < 8 or fileiras.count(1) < 8:
    sys.exit('Cada fileira precisa de pelo menos 8 desenhos (andar em cima, pular embaixo). Confira a folha.')

# bordas dos painéis: só linhas retas e longas (horizontais ou verticais) da transparência
linhas_alfa = (alfa_orig > 60).astype(np.uint8)
painel = (cv2.morphologyEx(linhas_alfa, cv2.MORPH_OPEN, np.ones((1, 121), np.uint8)) > 0) | \
         (cv2.morphologyEx(linhas_alfa, cv2.MORPH_OPEN, np.ones((121, 1), np.uint8)) > 0)
# a linha tem 1–3 px de espessura; peças grossas (personagem, rótulos) não são linha
grosso = cv2.morphologyEx(linhas_alfa, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)) > 0
painel &= ~grosso
painel = cv2.dilate(painel.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0


def recortar(i):
    x, y, w, h = st[i, 0], st[i, 1], st[i, 2], st[i, 3]
    m = 10
    x0, y0, x1, y1 = max(0, x - m), max(0, y - m), min(rgb.shape[1], x + w + m), min(rgb.shape[0], y + h + m)
    c = rgb[y0:y1, x0:x1]
    lab = lab_todo[y0:y1, x0:x1]
    L = lab[..., 0].astype(np.float32) * 100 / 255
    croma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    # fundo = claro e pouco colorido (branco, sombra bege, painel) ligado à borda do quadro
    fundo = fundo_claro(lab)
    if tem_transparencia:
        # vão de fundo preso entre partes do desenho (ex.: entre o braço e o corpo):
        # claro e transparente na folha original
        fundo |= (L > 50) & (croma < 22) & (alfa_orig[y0:y1, x0:x1] < 60)
    pers = ~fundo
    # só a personagem (maior peça); some com restos de sombra/painel
    k, rot2, st2, _ = cv2.connectedComponentsWithStats(pers.astype(np.uint8), 8)
    maior = 1 + np.argmax(st2[1:, cv2.CC_STAT_AREA])
    pers = rot2 == maior
    pers &= ~(painel[y0:y1, x0:x1] & (L > 38))     # fio do painel (o cabelo, escuro, fica)
    # só dentro da silhueta desta personagem na transparência original (tira linhas do painel)
    sil = (rot[y0:y1, x0:x1] == i).astype(np.uint8)
    pers &= cv2.dilate(sil, np.ones((9, 9), np.uint8)) > 0
    # nada abaixo da sola dos sapatos (tira a sombra do chão e os números)
    sapato = pers & (L < 16)
    if sapato.any():
        sola = np.nonzero(sapato.any(1))[0].max() + 3
        pers[sola:] = False
    k, rot2, st2, _ = cv2.connectedComponentsWithStats(pers.astype(np.uint8), 8)
    maior = 1 + np.argmax(st2[1:, cv2.CC_STAT_AREA])
    pers = rot2 == maior
    # preenche buraquinhos internos (brilhos brancos no cabelo, no olho...)
    cheio = pers.copy()
    inv = (~pers).astype(np.uint8)
    k2, rot3, st3, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    bordas = set(np.unique(np.concatenate([rot3[0], rot3[-1], rot3[:, 0], rot3[:, -1]])))
    for j in range(1, k2):
        if j in bordas: continue
        buraco = rot3 == j
        if tem_transparencia:
            # a folha diz o que é fundo: brilho no olho é opaco; vão entre braço e corpo é transparente
            if alfa_orig[y0:y1, x0:x1][buraco].mean() > 128: cheio |= buraco
        # sem transparência: buraquinho (brilho) = preenche; vão grande e claro (entre as pernas) = fundo
        elif st3[j, cv2.CC_STAT_AREA] < 60 or not (L[buraco].mean() > 80 and croma[buraco].mean() < 15):
            cheio |= buraco
    # borda suave: a faixa de 1 px mistura o contorno com o branco
    a = cheio.astype(np.float32)
    faixa = cheio & ~(cv2.erode(cheio.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
    Lf = L[faixa]
    a[faixa] = np.clip((100 - Lf) / (100 - 22), 0.35, 1)
    cor = c.copy()
    cor[faixa & (L > 40)] = (50, 34, 28)     # tira o "branco" misturado na borda
    rgba = np.dstack([cor, (a * 255).astype(np.uint8)])
    return rgba, (x0, y0)

quadros = [recortar(i) for i in pecas]
for k, (q, pos) in enumerate(quadros):
    Image.fromarray(q).save(f'q{k:02d}.png')
json.dump([dict(pos=[int(v) for v in pos], tam=[q.shape[1], q.shape[0]], fileira=f) for (q, pos), f in zip(quadros, fileiras)], open('quadros.json', 'w'))

