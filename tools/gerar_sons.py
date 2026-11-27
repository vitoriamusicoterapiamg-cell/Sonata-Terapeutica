#!/usr/bin/env python3
"""Gera js/sons-dados.js com as amostras de instrumentos reais usadas no jogo.

Fonte: FluidR3_GM (Frank Wen), versão pré-renderizada em
https://github.com/gleitz/midi-js-soundfonts — licença Creative Commons
Attribution 3.0. Cada nota é baixada, cortada (com fade-out), convertida para
mono 64 kbps e embutida em base64, para o jogo funcionar abrindo o index.html
direto do computador, sem servidor e sem internet.

Uso:  python3 tools/gerar_sons.py   (precisa de ffmpeg e acesso à internet)
"""
import base64, json, os, subprocess, sys, tempfile, urllib.request

BASE = 'https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/'
TERCAS = ['C', 'Eb', 'Gb', 'A']  # uma amostra a cada 3 semitons

def faixa(oit_ini, oit_fim, ultima_c=True):
    notas = [n + str(o) for o in range(oit_ini, oit_fim + 1) for n in TERCAS]
    if ultima_c:
        notas.append('C' + str(oit_fim + 1))
    return notas

# nome no jogo: (instrumento General MIDI, notas, duração máxima em segundos)
INSTRUMENTOS = {
    'piano':     ('acoustic_grand_piano',  faixa(2, 5), 1.8),
    'violao':    ('acoustic_guitar_nylon', faixa(3, 4), 1.8),
    'trompete':  ('trumpet',               faixa(3, 5), 1.2),
    'flauta':    ('flute',                 faixa(4, 5), 1.4),
    'sino':      ('tubular_bells',         faixa(4, 5), 2.5),
    'marimba':   ('marimba',               faixa(3, 5), 1.2),
    'xilofone':  ('xylophone',             faixa(5, 5), 0.8),
    'violoncelo':('cello',                 faixa(2, 3), 1.8),
    'harpa':     ('orchestral_harp',       faixa(3, 4), 2.0),
    'tambor':    ('taiko_drum',            ['C3', 'G3', 'C4'], 0.9),
    'bloco':     ('woodblock',             ['C5', 'C6'], 0.4),
}

def main():
    raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    saida = os.path.join(raiz, 'js', 'sons-dados.js')
    dados, total = {}, 0
    with tempfile.TemporaryDirectory() as tmp:
        for nome, (gm, notas, dur) in INSTRUMENTOS.items():
            dados[nome] = {}
            for nota in notas:
                bruto = os.path.join(tmp, f'orig-{gm}-{nota}.mp3')
                urllib.request.urlretrieve(f'{BASE}{gm}-mp3/{nota}.mp3', bruto)
                final = os.path.join(tmp, f'final-{nome}-{nota}.mp3')
                fade_ini = max(0.0, dur - 0.25)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', bruto,
                                '-t', str(dur), '-af', f'afade=t=out:st={fade_ini}:d=0.25',
                                '-ac', '1', '-b:a', '64k', final], check=True)
                b = open(final, 'rb').read()
                total += len(b)
                dados[nome][nota] = base64.b64encode(b).decode('ascii')
            print(f'{nome}: {len(notas)} notas', file=sys.stderr)
    with open(saida, 'w', encoding='utf-8') as f:
        f.write('// Gerado por tools/gerar_sons.py — não editar à mão.\n')
        f.write('// Amostras: FluidR3_GM (Frank Wen), licença CC BY 3.0.\n')
        f.write('window.SONATA_SONS = ')
        json.dump(dados, f, separators=(',', ':'))
        f.write(';\n')
    print(f'{saida}: {total/1024:.0f} KB de áudio', file=sys.stderr)

if __name__ == '__main__':
    main()
