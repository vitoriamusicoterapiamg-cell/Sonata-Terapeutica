# Separa, em cada sprite sheet, as regiões que podem mudar de cor (pele, cabelo,
# roupa e calça): gera um "mapa de regiões" do tamanho da folha (valor = número da região).
#
# Como funciona: as cores de cada personagem são agrupadas (k-means em LAB, 16 grupos);
# cada grupo recebeu, à mão, uma região — às vezes só numa faixa de altura do corpo
# (0 = topo da cabeça, 1 = pés), para separar, por exemplo, cabelo escuro de sapato preto.
# Contorno, olhos, sapatos, laço, tiara e estampas ficam fora: não mudam de cor.
#
# Uso: python3 tools/sprites/regioes.py <nome> [--previa pasta]
import sys, json, numpy as np, cv2
from PIL import Image

REGIOES = {'pele': 1, 'cabelo': 2, 'roupa': 3, 'calca': 4}

# grupo -> (região, y mínimo, y máximo)
GRUPOS = {
  'tia-vitoria': {1: ('pele', 0, 1), 8: ('pele', 0, 1), 15: ('pele', 0, 1),
                  13: ('cabelo', 0, .78), 6: ('cabelo', 0, .78), 3: ('cabelo', 0, .78), 7: ('cabelo', 0, .78), 4: ('cabelo', 0, .78),
                  2: ('roupa', 0, 1), 5: ('roupa', 0, 1), 9: ('roupa', 0, 1), 10: ('roupa', 0, 1)},
  'theo':        {7: ('pele', 0, 1), 0: ('pele', 0, 1), 6: ('pele', 0, 1),
                  4: ('cabelo', 0, .45), 13: ('cabelo', 0, .45), 1: ('cabelo', 0, .42), 14: ('cabelo', 0, .4),
                  2: ('roupa', 0, 1), 8: ('roupa', 0, 1),
                  5: ('calca', 0, .9), 15: ('calca', 0, .9), 12: ('calca', 0, .9)},
  'bela':        {10: ('pele', 0, 1), 4: ('pele', 0, 1), 11: ('pele', 0, 1),
                  5: ('cabelo', 0, .62), 12: ('cabelo', 0, .62), 0: ('cabelo', 0, .62), 6: ('cabelo', 0, .62), 15: ('cabelo', 0, .62), 14: ('cabelo', 0, .62),
                  3: ('roupa', .27, 1), 7: ('roupa', .27, 1), 2: ('roupa', .27, 1)},
  'davi':        {11: ('pele', 0, 1), 12: ('pele', 0, 1), 4: ('pele', 0, 1), 14: ('pele', 0, 1),
                  6: ('cabelo', 0, .45), 13: ('cabelo', 0, .45), 8: ('cabelo', 0, .45),
                  5: ('roupa', 0, 1), 1: ('roupa', 0, 1), 2: ('roupa', 0, 1),
                  3: ('calca', 0, .9), 10: ('calca', 0, .9)},
  'jade':        {7: ('pele', 0, 1), 12: ('pele', 0, 1), 3: ('pele', 0, 1), 13: ('pele', .3, 1),
                  1: ('cabelo', 0, .62), 10: ('cabelo', 0, .62), 6: ('cabelo', 0, .62), 4: ('cabelo', 0, .62),
                  2: ('roupa', 0, .9), 9: ('roupa', 0, .9), 5: ('roupa', 0, .9)},
}

def regioes(nome, escala=1.0):
    k = escala / 0.5                      # as regras foram afinadas em meia resolução; k ajusta os tamanhos
    impar = lambda v: max(3, int(round(v)) | 1)
    folha = Image.open(f'assets/sprites/{nome}/{nome}-sprites.png')
    m = json.load(open(f'assets/sprites/{nome}/{nome}-sprites.json'))
    CW, CH = m['celula']['largura'], m['celula']['altura']
    # versão do jogo (com escala 1.0, a própria folha)
    cw, ch = round(CW * escala), round(CH * escala)
    jogo = Image.new('RGBA', (cw * 8, ch * 4), (0, 0, 0, 0))
    for l in range(4):
        for c in range(8):
            q = folha.crop((c * CW, l * CH, (c + 1) * CW, (l + 1) * CH)).resize((cw, ch), Image.LANCZOS)
            jogo.paste(q, (c * cw, l * ch))
    f = np.array(jogo)
    op = f[..., 3] > 160
    # agrupa as cores da folha inteira (os mesmos 16 grupos usados para classificar)
    orig = np.array(folha); opo = orig[..., 3] > 200
    lab_o = cv2.cvtColor(orig[opo][:, :3].reshape(-1, 1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    cv2.setRNGSeed(7)
    _, _, centros = cv2.kmeans(lab_o, 16, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 50, 0.5), 3, cv2.KMEANS_PP_CENTERS)
    lab = cv2.cvtColor(f[..., :3], cv2.COLOR_RGB2LAB).astype(np.float32)
    grupo = np.stack([np.linalg.norm(lab - c, axis=-1) for c in centros], -1).argmin(-1)
    relY = np.zeros(op.shape, np.float32)
    for l in range(4):
        for c in range(8):
            sl = (slice(l * ch, (l + 1) * ch), slice(c * cw, (c + 1) * cw))
            ys = np.nonzero(op[sl].any(1))[0]
            if len(ys): relY[sl] = ((np.arange(ch) - ys.min()) / max(1, ys.max() - ys.min()))[:, None]
    mapa = np.zeros(op.shape, np.uint8)
    for g, regra in GRUPOS[nome].items():
        reg, y0, y1 = regra
        mapa[op & (grupo == g) & (relY >= y0) & (relY <= y1)] = REGIOES[reg]
    cab = REGIOES['cabelo']
    # pedacinhos de "cabelo" isolados e pequenos (íris, sobrancelha) não são cabelo
    n, rot, st, _ = cv2.connectedComponentsWithStats((mapa == cab).astype(np.uint8), 8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 40 * k * k: mapa[rot == i] = 0
    # fios escuros desenhados DENTRO do cabelo também são cabelo (ficam mais escuros, na nova cor);
    # o contorno de fora do desenho continua de fora
    fechado = cv2.morphologyEx((mapa == cab).astype(np.uint8), cv2.MORPH_CLOSE,
                               cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (impar(5 * k), impar(5 * k)))) > 0
    miolo = cv2.erode(op.astype(np.uint8), np.ones((impar(2 * k + 1), impar(2 * k + 1)), np.uint8)) > 0
    escuro = lab[..., 0] < 95
    mapa[(mapa == 0) & op & escuro & fechado & miolo] = cab
    # áreas escuras maiores: se a borda delas encosta quase toda no cabelo, também são cabelo
    cabelo_viz = cv2.dilate((mapa == cab).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    n, rot = cv2.connectedComponents(((mapa == 0) & op & escuro).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        area = rot == i
        borda = (cv2.dilate(area.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & ~area
        if borda.sum() and (cabelo_viz & borda & (mapa == cab)).sum() / borda.sum() > 0.4:
            mapa[area & miolo] = cab
    # contorno: pixel escuro encostado na borda do desenho ou em outra região é traço do
    # contorno. Ele não recebe a cor nova cheia (o contorno ficaria tracejado): fica marcado
    # como "contorno da região" (região + 10) e o jogo só o tinge, mantendo-o escuro.
    escuro_contorno = lab[..., 0] < 90
    raio = max(1, int(round(k / 2)))
    contorno = np.zeros_like(mapa)
    for r in REGIOES.values():
        outra = (~op) | (mapa != r)
        perto = cv2.dilate(outra.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=raio) > 0
        contorno[(mapa == r) & escuro_contorno & perto] = r + 10
    # limpeza: tira pontinhos isolados de cada região (menos de 4 px)
    for r in REGIOES.values():
        n, rot, st, _ = cv2.connectedComponentsWithStats((mapa == r).astype(np.uint8), 8)
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < 4 * k * k: mapa[rot == i] = 0
    mapa[contorno > 0] = contorno[contorno > 0]
    return jogo, mapa, (cw, ch, round(m['pes_y'] * escala))

if __name__ == '__main__':
    nome = sys.argv[1]
    jogo, mapa, (cw, ch, pes) = regioes(nome)
    Image.fromarray(mapa, 'L').save(f'assets/sprites/{nome}/{nome}-regioes.png', optimize=True)
    print(nome, '| pixels por região:', {k: int((mapa == v).sum()) for k, v in REGIOES.items()}, '| contorno:', int((mapa > 10).sum()))
