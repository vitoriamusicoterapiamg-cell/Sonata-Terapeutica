#!/usr/bin/env python3
"""Coloca o conteúdo de css/ e js/ dentro do index.html, para os dois ficarem sempre iguais.

    python3 tools/montar_index.py             atualiza o index.html
    python3 tools/montar_index.py --conferir  só confere se estão iguais, sem mudar nada

Cada bloco <style> ou <script> do index.html diz de qual arquivo veio, em data-arquivo="...".
As telas (o HTML) são editadas direto no index.html.
"""
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BLOCO = re.compile(r'(<(style|script) data-arquivo="([^"]+)">\n)(.*?)(\n</\2>)', re.S)


def main():
    index = RAIZ / 'index.html'
    antes = index.read_text(encoding='utf-8')
    diferentes, vistos = [], []

    def trocar(m):
        nome = m.group(3)
        texto = (RAIZ / nome).read_text(encoding='utf-8')
        if '</' + m.group(2) in texto:
            sys.exit(f'{nome} contém "</{m.group(2)}", que fecharia o bloco antes da hora.')
        vistos.append(nome)
        if texto != m.group(4):
            diferentes.append(nome)
        return m.group(1) + texto + m.group(5)

    depois = BLOCO.sub(trocar, antes)
    if not vistos:
        sys.exit('Nenhum bloco com data-arquivo encontrado no index.html.')
    if '--conferir' in sys.argv:
        if diferentes:
            sys.exit('Diferentes do index.html: ' + ', '.join(diferentes))
        print(f'Tudo igual ({len(vistos)} arquivos).')
        return
    if diferentes:
        index.write_text(depois, encoding='utf-8')
    print('Atualizados: ' + (', '.join(diferentes) or 'nenhum, já estava tudo igual'))


if __name__ == '__main__':
    main()
