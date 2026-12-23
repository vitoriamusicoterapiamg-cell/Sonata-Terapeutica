# Sonata Terapêutica

Jogos musicais terapêuticos para crianças, que trabalham memória, ritmo, linguagem, percepção e emoções.
São 10 categorias e 59 atividades, incluindo o jogo de plataforma "Castelo da Música", com a Tia Vitória.

## Como abrir

Dê dois cliques no `index.html`. O jogo funciona direto do computador ou do celular, sem servidor
e sem internet. Só as fontes do título vêm da internet; sem conexão, o navegador usa outras fontes.

O nome da criança fica salvo no próprio navegador. O quadro de pontos funciona de dois jeitos:

- **Ranking do aparelho** (padrão): cada celular ou computador guarda os próprios resultados.
- **Ranking geral**, que todos veem: os resultados vão para um banco de dados gratuito no
  [Supabase](https://supabase.com). Veja "Ligar o ranking geral" abaixo.

## Organização

```
index.html              página publicada: as telas do jogo, já com o css/ e o js/ embutidos
css/style.css           visual
js/sons-dados.js        gravações dos instrumentos (gerado, não editar à mão)
js/audio.js             motor de som: toca as gravações, com som sintetizado de reserva
js/core.js              categorias e lista de jogos, nome, quadro de pontos, navegação
js/sprites-dados.js     personagens desenhados da turminha (gerado, não editar à mão)
js/personagens.js       carrega os sprites, troca as cores (pele, cabelo, roupa, calça) e escolhe o quadro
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
  castelo.js            🏰 Castelo da Música (jogo de plataforma; as fases são mapas de texto em CM_FASES)
docs/wireframe-home.html  wireframe original da tela inicial
tools/montar_index.py   copia o css/ e o js/ para dentro do index.html
tools/gerar_sons.py     baixa e prepara as gravações dos instrumentos
```

O `index.html` publicado traz dentro dele uma cópia de cada arquivo de `css/` e `js/`. Depois de mudar
qualquer um desses arquivos, rode `python3 tools/montar_index.py`, para os dois ficarem iguais
(`--conferir` só verifica). A página antiga, `versao-anterior.html`, usa as cópias guardadas em
`versao-anterior/` nos arquivos que mudaram desde então.

Na tela inicial, depois das categorias, fica o cartão "Para pais, mães e responsáveis" (WhatsApp,
Instagram e avisos). Ele está dentro da `screen-home`, por isso não aparece durante os jogos.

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

## Ligar o ranking geral

1. Crie uma conta e um projeto gratuito em https://supabase.com.
2. No projeto, abra **SQL Editor**, cole o conteúdo de `tools/ranking-supabase.sql` e clique em **Run**.
3. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / public**.
4. Cole as duas em `js/config-ranking.js`. Nunca use a chave `service_role`: ela dá acesso total ao banco.

No ranking aparece só o primeiro nome e a inicial do sobrenome (ex.: "Ana S."). Pelo site, ninguém
consegue apagar ou alterar pontuações; para remover uma linha, use **Table Editor → pontuacoes** no
painel do Supabase. Se o servidor estiver fora do ar, o jogo mostra o ranking do aparelho.

## Sprites da Tia Vitória

`assets/sprites/tia-vitoria/tia-vitoria-sprites.png`: folha com fundo transparente, 8 colunas × 4 linhas,
células de 184 × 226 px, com os pés sempre na altura 218 da célula.

| Linha | Animação | Quadros |
|---|---|---|
| 0 | andar → | 0 = parada, 1–7 = passos |
| 1 | andar ← | igual à linha 0, espelhada |
| 2 | pular → | parada, preparação, impulso, subida, auge, descida, aterrissagem, parada pós-pulo |
| 3 | pular ← | igual à linha 2, espelhada |

O quadro da coluna `c` e linha `l` começa em `x = c × 184`, `y = l × 226`. No CSS:
`background-position: -(c×184)px -(l×226)px`; no canvas:
`drawImage(img, c*184, l*226, 184, 226, x, y, largura, altura)`. Veja `assets/sprites/demo.html` (todos os personagens).

A folha foi extraída de `folha-original.png` com `tools/sprites/extrair.py` e `tools/sprites/montar.py`
(remove o fundo, os rótulos e as sombras, alinha os pés e iguala o tamanho da caminhada e do pulo).

## Personalizar os personagens

No Castelo da Música, a criança joga com a Tia Vitória ou cria o próprio personagem: escolhe o
**modelo** (que define o tipo de cabelo e a roupa: os 5 da turminha) e as **cores** da pele, do
cabelo, da roupa e da calça.

A troca de cor usa um mapa de regiões de cada folha (`<nome>-regioes.png`) e muda só o tom,
mantendo a luz e a sombra do desenho; o traço do contorno só é tingido, para continuar escuro e
contínuo. O jogo usa as folhas em resolução cheia (WebP), para ficarem nítidas em tablets. Para regenerar depois de mudar uma folha:

```
python3 tools/sprites/regioes.py <nome>        # para cada personagem
python3 tools/sprites/exportar_jogo.py         # gera js/sprites-dados.js
```

Para ter um novo tipo de cabelo ou de roupa, gere uma folha nova (veja `docs/sprites-personagens.md`),
prepare com os scripts e acrescente o personagem em `tools/sprites/regioes.py` e `exportar_jogo.py`.

## Fases do Castelo da Música

Cada fase é uma entrada em `CM_FASES` (`js/games/castelo.js`): nome, música (uma nota por nota pega),
tema de cores e um mapa de texto de 9 linhas, em que cada caractere é um bloco:

`#` chão · `=` bloco · `m` plataforma que se move · `o` nota · `e` Desafinado · `c` bandeira ·
`@` início · `C` castelo · `T V P R F S` instrumentos · `v` bloco da clave de sol (devolve um coração) · `b` tambor-trampolim.

- Fase 1 · Campo: "Brilha, brilha, estrelinha".
- Fase 2 · Floresta Encantada: "Hino à Alegria", com plataformas móveis sobre os buracos.
- Fase 3 · Minas Gerais: serras, casinhas coloniais e igrejinhas em tons suaves; no lugar dos
  instrumentos, 3 queijos e 3 pães de queijo (`Q` e `D` no mapa, imagens em `js/fase3-dados.js`).

- Fase 4 · Acima das Nuvens: "Irmão Jacó"; tambores-trampolim (`b` no mapa) que fazem a personagem quicar
  bem alto, para alcançar os instrumentos no céu.

Para criar outra fase, acrescente uma entrada em `CM_FASES` e um quadro em `quadrosNovos` (`js/core.js`).

## Ajustes (acessibilidade sensorial)

A tela **⚙️ Ajustes**, aberta pela tela inicial, guarda as opções de cada criança (pelo nome digitado)
neste aparelho: volume, botão de mudo sempre visível no canto, modo calmo (sons mais suaves e
compressor que segura picos de volume), sem pressa (o dobro de tempo nos jogos com tempo), Castelo
tranquilo (sem Desafinados e sem perder coração), leitura das instruções em voz alta (voz do próprio
navegador, em português) e aviso antes de mudar de atividade. Código em `js/ajustes.js`.
