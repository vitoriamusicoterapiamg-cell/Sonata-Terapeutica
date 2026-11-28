# Gera js/sprites-dados.js com tudo o que o jogo precisa de cada personagem-modelo:
# a folha (meia resolução) e o mapa de regiões (pele/cabelo/roupa/calça).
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

dados = {}
for id_, nome, cabelo, roupa in MODELOS:
    p = f'assets/sprites/{id_}/{id_}'
    j = json.load(open(p + '-jogo.json'))
    folha, reg = Image.open(p + '-jogo.png'), Image.open(p + '-regioes.png')
    dados[id_] = {
        'nome': nome, 'cabelo': cabelo, 'roupa': roupa,
        'calca': bool((np.array(reg) == 4).any()),
        'largura': j['largura'], 'altura': j['altura'], 'pesY': j['pesY'],
        'folha': uri(p + '-jogo.png'), 'regioes': uri(p + '-regioes.png'),
    }
with open('js/sprites-dados.js', 'w') as f:
    f.write('// Gerado por tools/sprites/exportar_jogo.py — não editar à mão.\n')
    f.write('// Personagens desenhados (folhas de sprites) e o mapa das regiões que mudam de cor.\n')
    f.write('window.SONATA_SPRITES = ' + json.dumps(dados, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('js/sprites-dados.js:', round(len(open('js/sprites-dados.js').read()) / 1024), 'KB')
