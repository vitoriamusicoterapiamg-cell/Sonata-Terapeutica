# Sonata Terapêutica

Jogos musicais terapêuticos para crianças, que trabalham memória, ritmo, linguagem, percepção e emoções.
São 10 categorias e 60 atividades, incluindo o jogo de plataforma "Castelo da Música", com a Tia Vitória.

## Como abrir

Dê dois cliques no `index.html`. O jogo funciona direto do computador ou do celular, sem servidor
e sem internet. Só as fontes do título vêm da internet; sem conexão, o navegador usa outras fontes.

O nome da criança e o quadro de pontos ficam salvos no próprio navegador (`localStorage`).

## Organização

```
index.html              telas do jogo (só a estrutura)
css/style.css           visual
js/sons-dados.js        gravações dos instrumentos (gerado, não editar à mão)
js/audio.js             motor de som: toca as gravações, com som sintetizado de reserva
js/core.js              categorias e lista de jogos, nome, quadro de pontos, navegação
js/games/
  musicais.js           🎵 Jogos Musicais
  memoria.js            🧠 Memória e Atenção
  auditiva.js           👂 Percepção Auditiva
  visual.js             👀 Percepção Visual
  ritmo.js              🥁 Ritmo e Coordenação
  emocoes.js            😊 Emoções
  linguagem.js          🔤 Linguagem
  matematica.js         🔢 Matemática
  criativas.js          🎨 Atividades Criativas
  jogos.js              🎮 Jogos
  castelo.js            🏰 Castelo da Música (jogo de plataforma; a fase é um mapa de texto no topo do arquivo)
docs/wireframe-home.html  wireframe original da tela inicial
tools/gerar_sons.py     baixa e prepara as gravações dos instrumentos
```

Para colocar um jogo novo numa categoria, adicione uma linha na lista da categoria em `js/core.js`
(`{icon, name, playable:true, start:()=>minhaFuncao()}`), crie a tela `<section id="screen-...">`
no `index.html` e a lógica no arquivo da categoria. `exigirNome()` e `mostrarResultado()`, em
`js/core.js`, cuidam do nome da criança e da tela de resultado.

## Sons

Os instrumentos são gravações reais (piano, violão, trompete, flauta, sino, marimba, xilofone,
violoncelo, harpa, tambor taiko e bloco de madeira). Para trocar ou acrescentar instrumentos, edite
a lista `INSTRUMENTOS` em `tools/gerar_sons.py` e rode `python3 tools/gerar_sons.py`
(precisa de `ffmpeg` e de internet).

Créditos: amostras do banco **FluidR3_GM** (Frank Wen), na versão pré-renderizada de
[gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts), licença
[Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/).
