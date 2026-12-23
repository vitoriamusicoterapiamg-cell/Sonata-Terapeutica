// ---------- temporizadores por tela ----------
// Muitos jogos usam setTimeout/setInterval para tocar sequências, revelar
// respostas e passar de rodada. Se a criança saía no meio do jogo, esses
// temporizadores continuavam rodando escondidos: tocavam sons, mudavam o jogo
// seguinte e até abriam a tela de resultado do jogo antigo.
// Aqui, todo temporizador fica ligado à "visita" de tela em que foi criado;
// quando a tela muda (showScreen), os temporizadores antigos são ignorados.
let visitaTela = 0;
const _setTimeout = window.setTimeout.bind(window);
const _setInterval = window.setInterval.bind(window);
const _clearInterval = window.clearInterval.bind(window);
window.setTimeout = function(fn, ms, ...args){
  if(typeof fn !== 'function') return _setTimeout(fn, ms, ...args);
  const visita = visitaTela;
  return _setTimeout(function(){ if(visita === visitaTela) fn.apply(this, args); }, ms);
};
window.setInterval = function(fn, ms, ...args){
  if(typeof fn !== 'function') return _setInterval(fn, ms, ...args);
  const visita = visitaTela;
  const id = _setInterval(function(){
    if(visita !== visitaTela){ _clearInterval(id); return; }
    fn.apply(this, args);
  }, ms);
  return id;
};

// ---------- data ----------
const jogosMusicais = [
  {icon:'🥁', name:'Qual instrumento está tocando?', playable:true, start:()=>startGame()},
  {icon:'🎶', name:'Complete a música', playable:true, start:()=>startComplete()},
  {icon:'🧠', name:'Memória musical', playable:true, start:()=>startMemory()},
  {icon:'👏', name:'Siga o ritmo', playable:true, start:()=>startRhythm()},
  {icon:'🔎', name:'Encontre o par', playable:true, start:()=>startPair()},
  {icon:'🎡', name:'Roleta musical', playable:true, start:()=>startRoulette()},
];

const memoriaAtencao = [
  {icon:'🧠', name:'Repita a sequência', playable:true, start:()=>startSequence()},
  {icon:'🥁', name:'Conte as batidas', playable:true, start:()=>startBeats()},
  {icon:'🔍', name:'O que sumiu?', playable:true, start:()=>startMissing()},
  {icon:'🎯', name:'Onde está?', playable:true, start:()=>startOndeEsta()},
  {icon:'🔄', name:'O que mudou?', playable:true, start:()=>startOQueMudou()},
];

const percepcaoAuditiva = [
  {icon:'🔊', name:'Alto ou baixo?', playable:true, start:()=>startBinaryGame('volume')},
  {icon:'🎵', name:'Grave ou agudo?', playable:true, start:()=>startBinaryGame('pitch')},
  {icon:'👂', name:'De onde veio o som?', playable:true, start:()=>startBinaryGame('direction')},
  {icon:'⏱️', name:'Rápido ou devagar?', playable:true, start:()=>startBinaryGame('speed')},
  {icon:'🔁', name:'Igual ou diferente?', playable:true, start:()=>startIgualDiferente()},
  {icon:'🤫', name:'Som ou silêncio?', playable:true, start:()=>startSilence()},
];

const percepcaoVisual = [
  {icon:'🔍', name:'Encontre a Nota Perdida', playable:true, start:()=>startLostNote()},
  {icon:'❓', name:'Qual é Diferente?', playable:true, start:()=>startQualDiferente()},
  {icon:'🖼️', name:'Complete o Desenho', playable:true, start:()=>startDrawing()},
  {icon:'〰️', name:'Siga a Pauta', playable:true, start:()=>startPath()},
  {icon:'🎷', name:'Instrumento Escondido', playable:true, start:()=>startEscondido()},
  {icon:'🪞', name:'Espelho Musical', playable:true, start:()=>startEspelho()},
];

const ritmoCoordenacao = [
  {icon:'👏', name:'Bate no tempo', playable:true, start:()=>startBateTempo()},
  {icon:'🕺', name:'Pare na hora certa', playable:true, start:()=>startFreeze()},
  {icon:'🪩', name:'Espelho de movimentos', playable:true, start:()=>startEspelhoMov()},
  {icon:'🥁', name:'Tambores em fila', playable:true, start:()=>startDrumRow()},
  {icon:'🏃', name:'Corrida de ritmo', playable:true, start:()=>startTempoRace()},
];

const emocoes = [
  {icon:'❤️', name:'Como estou me sentindo?', playable:true, start:()=>startFeelScenario()},
  {icon:'😊', name:'Qual é essa emoção?', playable:true, start:()=>startFeelFace()},
  {icon:'🎵', name:'Som ou emoção?', playable:true, start:()=>startFeelSound()},
  {icon:'🌡️', name:'Termômetro de sentimentos', playable:true, start:()=>startThermometer()},
  {icon:'🎼', name:'Diário sonoro', playable:true, start:()=>startSoundDiary()},
];

const linguagem = [
  {icon:'🎤', name:'Complete a Canção', playable:true, start:()=>startSongComplete()},
  {icon:'🎶', name:'Rima Rítmica', playable:true, start:()=>startRhyme()},
  {icon:'❓', name:'Qual Palavra Sumiu?', playable:true, start:()=>startMissingWord()},
  {icon:'🥊', name:'Batalha das Sílabas', playable:true, start:()=>startSyllables()},
  {icon:'📖', name:'História Musical', playable:true, start:()=>startStory()},
  {icon:'🕵️', name:'Quem Sou Eu?', playable:true, start:()=>startWhoAmI()},
];

const matematica = [
  {icon:'🔢', name:'Conte os Ritmos', playable:true, start:()=>startCountRhythms()},
  {icon:'➕', name:'Complete a Sequência', playable:true, start:()=>startNumSequence()},
  {icon:'⚖️', name:'Mais ou Menos?', playable:true, start:()=>startMoreLess()},
  {icon:'🛒', name:'Mercadinho Musical', playable:true, start:()=>startMarket()},
  {icon:'🔺', name:'Formas em Movimento', playable:true, start:()=>startShapes()},
  {icon:'🎼', name:'Desafio do Compasso', playable:true, start:()=>startCompass()},
];

const atividadesCriativas = [
  {icon:'🎹', name:'Minha Própria Música', playable:true, start:()=>startMyMusic()},
  {icon:'🎨', name:'Pinte o Som', playable:true, start:()=>startPaintSound()},
  {icon:'🎸', name:'Monte sua Banda', playable:true, start:()=>startBand()},
  {icon:'🔨', name:'Crie seu Instrumento', playable:true, start:()=>startCreateInstrument()},
  {icon:'🖍️', name:'Desenhe a Música', playable:true, start:()=>startDrawMusic()},
  {icon:'🥁', name:'Componha seu Ritmo', playable:true, start:()=>startComposeRhythm()},
  {icon:'📚', name:'História Sonora', playable:true, start:()=>startSoundStory()},
  {icon:'📊', name:'Meu Musicograma', playable:true, start:()=>startMusicogram()},
];

const jogosGerais = [
  {icon:'🏰', name:'Castelo da Música', playable:true, start:()=>startCastelo()},
  {icon:'🎯', name:'Jogo da Velha Musical', playable:true, start:()=>startTicTacToe()},
  {icon:'🔍', name:'Caça-palavras Musical', playable:true, start:()=>startWordSearch()},
  {icon:'🌀', name:'Labirinto Sonoro', playable:true, start:()=>startMaze()},
  {icon:'🎱', name:'Bingo Musical', playable:true, start:()=>startBingo()},
  {icon:'🎭', name:'Adivinhe a Mímica Musical', playable:true, start:()=>startMimicCards()},
];

const categories = [
  {emoji:'🎵', name:'Jogos Musicais', cor:'#F5CF72', state:'active', games: jogosMusicais},
  {emoji:'🧠', name:'Memória e Atenção', cor:'#F5D0B8', state:'active', games: memoriaAtencao},
  {emoji:'👂', name:'Percepção Auditiva', cor:'#F6B77E', state:'active', games: percepcaoAuditiva},
  {emoji:'👀', name:'Percepção Visual', cor:'#F2A184', state:'active', games: percepcaoVisual},
  {emoji:'🥁', name:'Ritmo e Coordenação', cor:'#E9A6B2', state:'active', games: ritmoCoordenacao},
  {emoji:'😊', name:'Emoções', cor:'#B9A3D5', state:'active', games: emocoes},
  {emoji:'🔤', name:'Linguagem', cor:'#A9B4E0', state:'active', games: linguagem},
  {emoji:'🔢', name:'Matemática', cor:'#8CB9D4', state:'active', games: matematica},
  {emoji:'🎨', name:'Atividades Criativas', cor:'#93D0C3', state:'active', games: atividadesCriativas},
  {emoji:'🎮', name:'Jogos', cor:'#A8C7A8', state:'active', games: jogosGerais},
];

const instruments = [
  {icon:'🥁', name:'Tambor'},
  {icon:'🎸', name:'Violão'},
  {icon:'🎹', name:'Piano'},
  {icon:'🎺', name:'Trompete'},
  {icon:'🪈', name:'Flauta'},
  {icon:'🔔', name:'Sino'},
];

const TOTAL_ROUNDS = 5;
let score = 0;
let round = 0;
let rounds = [];
let answered = false;

// ---------- player name ----------
const nameInput = document.getElementById('playerName');
try{ nameInput.value = localStorage.getItem('sonata_player_name') || ''; }catch(e){ /* armazenamento bloqueado */ }
nameInput.addEventListener('input', ()=>{
  try{ localStorage.setItem('sonata_player_name', nameInput.value.trim()); }catch(e){}
});

let lastGame = 'quiz';

// ---------- quadro de pontos ----------
// Cada resultado é salvo neste aparelho (localStorage) e, se o ranking geral
// estiver configurado (js/config-ranking.js), também enviado ao servidor,
// para todos verem o mesmo ranking. Sem servidor, ou sem internet, o quadro
// mostra os resultados deste aparelho.
const RANKING_ONLINE = (window.SONATA_RANKING && SONATA_RANKING.url && SONATA_RANKING.chave)
  ? {url: SONATA_RANKING.url.replace(/\/+$/, ''), chave: SONATA_RANKING.chave} : null;
let rankingGeral = null;          // {chaveDoJogo: [entradas]} vindo do servidor
let rankingSituacao = RANKING_ONLINE ? 'carregando' : 'local';
const CAMPOS_PONTOS = ['points', 'attempts', 'level', 'mistakes'];

// No ranking geral aparece só o primeiro nome e a inicial do sobrenome.
function nomePublico(nome){
  const partes = String(nome || 'Jogador').trim().split(/\s+/);
  return (partes[0] + (partes[1] ? ' ' + partes[1][0].toUpperCase() + '.' : '')).slice(0, 24);
}
function mesmoJogador(a, b){ return nomePublico(a).toLowerCase() === nomePublico(b).toLowerCase(); }

function cabecalhosRanking(){
  return {apikey: RANKING_ONLINE.chave, Authorization: 'Bearer ' + RANKING_ONLINE.chave, 'Content-Type': 'application/json'};
}

// Baixa o melhor e o pior resultado de cada jogador em cada jogo (visão "ranking").
async function carregarRankingGeral(){
  if(!RANKING_ONLINE) return;
  try{
    const linhas = [];
    for(let inicio = 0; ; inicio += 1000){
      const r = await fetch(RANKING_ONLINE.url + '/rest/v1/ranking?select=jogo,campo,nome,maior,menor',
        {headers: Object.assign(cabecalhosRanking(), {Range: inicio + '-' + (inicio + 999)})});
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const pagina = await r.json();
      linhas.push(...pagina);
      if(pagina.length < 1000) break;
    }
    const novo = {};
    linhas.forEach(l=>{
      if(!CAMPOS_PONTOS.includes(l.campo)) return;
      const lista = novo[l.jogo] = novo[l.jogo] || [];
      // as duas pontas: bestByPlayer escolhe a certa conforme o jogo (mais ou menos é melhor)
      lista.push({name: String(l.nome), [l.campo]: Number(l.maior)});
      lista.push({name: String(l.nome), [l.campo]: Number(l.menor)});
    });
    rankingGeral = novo;
    rankingSituacao = 'online';
  }catch(e){
    rankingSituacao = 'erro';
  }
  if(!document.getElementById('screen-leaderboard').hidden) renderLeaderboard();
}

function enviarPontuacao(key, entry){
  const campo = CAMPOS_PONTOS.find(c=> typeof entry[c] === 'number');
  if(!campo) return;
  fetch(RANKING_ONLINE.url + '/rest/v1/pontuacoes', {
    method: 'POST',
    headers: Object.assign(cabecalhosRanking(), {Prefer: 'return=minimal'}),
    body: JSON.stringify({jogo: key, nome: nomePublico(entry.name), campo, valor: Math.round(entry[campo])}),
  }).catch(()=>{ /* sem internet: fica só no aparelho */ });
}

function getListLocal(key){
  try{ return JSON.parse(localStorage.getItem(key) || '[]'); }
  catch(e){ return []; }
}
function getList(key){
  if(rankingGeral) return rankingGeral[key] || [];
  return getListLocal(key);
}
function saveEntry(key, entry){
  const list = getListLocal(key);
  list.push(entry);
  try{ localStorage.setItem(key, JSON.stringify(list)); }catch(e){ /* sem armazenamento: o ranking não é salvo */ }
  if(RANKING_ONLINE){
    if(rankingGeral) (rankingGeral[key] = rankingGeral[key] || []).push(Object.assign({}, entry, {name: nomePublico(entry.name)}));
    enviarPontuacao(key, entry);
  }
}
function bestByPlayer(key, field, lowerIsBetter){
  const list = getList(key).filter(e=> typeof e[field] === 'number' && !isNaN(e[field]));
  const best = {};
  list.forEach(e=>{
    const k = nomePublico(e.name).toLowerCase();
    if(!best[k]) best[k] = e;
    else if(lowerIsBetter ? e[field] < best[k][field] : e[field] > best[k][field]) best[k] = e;
  });
  return Object.values(best).sort((a,b)=> lowerIsBetter ? a[field]-b[field] : b[field]-a[field]);
}
const bestScoresByPlayer = ()=> bestByPlayer('sonata_scores', 'points', false);
const bestMemoryByPlayer = ()=> bestByPlayer('sonata_scores_memoria', 'attempts', true);

function renderOneLeaderboard(container, ranked, field, suffix){
  container.innerHTML = '';
  if(ranked.length === 0){
    container.innerHTML = '<div class="lb-empty">Ninguém jogou ainda — seja o primeiro!</div>';
    return;
  }
  ranked.slice(0, 10).forEach((e, i)=>{
    const row = document.createElement('div');
    row.className = 'lb-row' + (i===0 ? ' top1' : '');
    row.innerHTML = '<div class="lb-rank"></div><div class="lb-info"><div class="lbn"></div></div><div class="lb-score"></div>';
    row.querySelector('.lb-rank').textContent = (i + 1) + 'º';
    row.querySelector('.lbn').textContent = nomePublico(e.name);
    row.querySelector('.lb-score').textContent = e[field] + suffix;
    container.appendChild(row);
  });
}
// Quadros dos jogos novos: criados automaticamente no fim da tela de pontos.
const quadrosNovos = [
  {id:'lbListOndeEsta',   titulo:'🎯 Onde está?',             chave:'sonata_scores_ondeesta',   campo:'points',   menor:false, sufixo:()=> '/' + OE_ROUNDS},
  {id:'lbListOQueMudou',  titulo:'🔄 O que mudou?',           chave:'sonata_scores_oquemudou',  campo:'points',   menor:false, sufixo:()=> '/' + OM_ROUNDS},
  {id:'lbListIgualDif',   titulo:'🔁 Igual ou diferente?',    chave:'sonata_scores_igualdif',   campo:'points',   menor:false, sufixo:()=> '/' + ID_ROUNDS},
  {id:'lbListQualDif',    titulo:'❓ Qual é Diferente?',      chave:'sonata_scores_qualdif',    campo:'mistakes', menor:true,  sufixo:()=> ' erros'},
  {id:'lbListEscondido',  titulo:'🎷 Instrumento Escondido',  chave:'sonata_scores_escondido',  campo:'mistakes', menor:true,  sufixo:()=> ' erros'},
  {id:'lbListEspelho',    titulo:'🪞 Espelho Musical',        chave:'sonata_scores_espelho',    campo:'mistakes', menor:true,  sufixo:()=> ' erros'},
  {id:'lbListBateTempo',  titulo:'👏 Bate no tempo',          chave:'sonata_scores_batetempo',  campo:'points',   menor:false, sufixo:()=> '/' + BT_BATIDAS},
  {id:'lbListCastelo',    titulo:'🏰 Castelo da Música · fase 1', chave:'sonata_scores_castelo',  campo:'points',   menor:false, sufixo:()=> ' pontos'},
  {id:'lbListCastelo2',   titulo:'🌳 Castelo da Música · fase 2', chave:'sonata_scores_castelo2', campo:'points',   menor:false, sufixo:()=> ' pontos'},
  {id:'lbListCastelo3',   titulo:'🧀 Castelo da Música · fase 3', chave:'sonata_scores_castelo3', campo:'points',   menor:false, sufixo:()=> ' pontos'},
  {id:'lbListCastelo4',   titulo:'☁️ Castelo da Música · fase 4', chave:'sonata_scores_castelo4', campo:'points',   menor:false, sufixo:()=> ' pontos'},
  {id:'lbListEspelhoMov', titulo:'🪩 Espelho de movimentos',  chave:'sonata_scores_espelhomov', campo:'level',    menor:false, sufixo:()=> ' rodadas'},
];
function renderQuadrosNovos(){
  const tela = document.getElementById('screen-leaderboard');
  quadrosNovos.forEach(q=>{
    let lista = document.getElementById(q.id);
    if(!lista){
      const rotulo = document.createElement('div');
      rotulo.className = 'section-label'; rotulo.style.marginTop = '22px';
      rotulo.textContent = q.titulo;
      lista = document.createElement('div');
      lista.className = 'lb-list'; lista.id = q.id;
      tela.appendChild(rotulo); tela.appendChild(lista);
    }
    renderOneLeaderboard(lista, bestByPlayer(q.chave, q.campo, q.menor), q.campo, q.sufixo());
  });
}

function renderLeaderboard(){
  const aviso = document.getElementById('lbOrigem');
  aviso.textContent = {
    online: '🌎 Ranking geral: os 10 melhores entre todos os jogadores.',
    carregando: '⏳ Carregando o ranking geral…',
    erro: '📱 Sem conexão com o ranking geral agora. Mostrando os resultados deste aparelho.',
    local: '📱 Resultados deste aparelho.',
  }[rankingSituacao];
  renderQuadrosNovos();
  renderOneLeaderboard(document.getElementById('lbListQuiz'), bestScoresByPlayer(), 'points', '/' + TOTAL_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListComplete'), bestByPlayer('sonata_scores_completa', 'points', false), 'points', '/' + COMP_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListMemory'), bestMemoryByPlayer(), 'attempts', ' tentativas');
  renderOneLeaderboard(document.getElementById('lbListRhythm'), bestByPlayer('sonata_scores_ritmo', 'level', false), 'level', ' rodadas');
  renderOneLeaderboard(document.getElementById('lbListPair'), bestByPlayer('sonata_scores_par', 'attempts', true), 'attempts', ' tentativas');
  renderOneLeaderboard(document.getElementById('lbListSequence'), bestByPlayer('sonata_scores_sequencia', 'level', false), 'level', ' rodadas');
  renderOneLeaderboard(document.getElementById('lbListBeats'), bestByPlayer('sonata_scores_batidas', 'points', false), 'points', '/' + BEA_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListMissing'), bestByPlayer('sonata_scores_sumiu', 'points', false), 'points', '/' + MIS_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListVolume'), bestByPlayer('sonata_scores_volume', 'points', false), 'points', '/' + BIN_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListPitch'), bestByPlayer('sonata_scores_pitch', 'points', false), 'points', '/' + BIN_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListDirection'), bestByPlayer('sonata_scores_direction', 'points', false), 'points', '/' + BIN_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListSpeed'), bestByPlayer('sonata_scores_speed', 'points', false), 'points', '/' + BIN_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListSilence'), bestByPlayer('sonata_scores_silencio', 'points', false), 'points', '/' + SIL_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListLostNote'), bestByPlayer('sonata_scores_notaperdida', 'mistakes', true), 'mistakes', ' erros');
  renderOneLeaderboard(document.getElementById('lbListDrawing'), bestByPlayer('sonata_scores_desenho', 'points', false), 'points', '/' + DR_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListPath'), bestByPlayer('sonata_scores_pauta', 'mistakes', true), 'mistakes', ' erros');
  renderOneLeaderboard(document.getElementById('lbListFreeze'), bestByPlayer('sonata_scores_parar', 'points', false), 'points', '/' + FRE_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListDrumRow'), bestByPlayer('sonata_scores_tambores', 'points', false), 'points', ' acertos');
  renderOneLeaderboard(document.getElementById('lbListTempo'), bestByPlayer('sonata_scores_corrida', 'points', false), 'points', ' batidas');
  renderOneLeaderboard(document.getElementById('lbListFeelScenario'), bestByPlayer('sonata_scores_sentindo', 'points', false), 'points', '/' + FS_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListFeelFace'), bestByPlayer('sonata_scores_emocaoface', 'points', false), 'points', '/' + FF_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListFeelSound'), bestByPlayer('sonata_scores_somemocao', 'points', false), 'points', '/' + FD_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListSongComplete'), bestByPlayer('sonata_scores_cancao', 'points', false), 'points', '/' + SC_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListRhyme'), bestByPlayer('sonata_scores_rima', 'points', false), 'points', '/' + RH_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListMissingWord'), bestByPlayer('sonata_scores_palavrasumiu', 'points', false), 'points', '/' + MW_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListSyllables'), bestByPlayer('sonata_scores_silabas', 'points', false), 'points', '/' + SY_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListStory'), bestByPlayer('sonata_scores_historia', 'mistakes', true), 'mistakes', ' erros');
  renderOneLeaderboard(document.getElementById('lbListWhoAmI'), bestByPlayer('sonata_scores_quemsoueu', 'points', false), 'points', '/' + WA_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListCountRhythms'), bestByPlayer('sonata_scores_conteritmos', 'points', false), 'points', '/' + CR_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListNumSequence'), bestByPlayer('sonata_scores_sequencianum', 'points', false), 'points', '/' + NS_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListMoreLess'), bestByPlayer('sonata_scores_maismenos', 'points', false), 'points', '/' + ML_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListMarket'), bestByPlayer('sonata_scores_mercado', 'points', false), 'points', '/' + MK_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListShapes'), bestByPlayer('sonata_scores_formas', 'points', false), 'points', '/' + SH_ROUNDS);
  renderOneLeaderboard(document.getElementById('lbListCompass'), bestByPlayer('sonata_scores_compasso', 'points', false), 'points', '/' + CP_ROUNDS);
}

// ---------- navigation ----------
function showScreen(id){
  visitaTela++;                          // cancela os temporizadores da tela anterior
  document.getElementById('resultProxima').hidden = true;   // só o Castelo mostra, depois de uma fase
  if(id !== 'result') pararSonsAgendados(); // e os sons que ainda iam tocar
  document.querySelectorAll('.pad.active, .pad.wrong').forEach(p=> p.classList.remove('active', 'wrong'));
  document.querySelectorAll('section[id^="screen-"]').forEach(s => s.hidden = true);
  document.body.dataset.tela = id;   // o Castelo usa a tela mais larga (css)
  document.getElementById('screen-' + id).hidden = false;
  document.getElementById('scorePill').hidden = (id !== 'game');
  if(id === 'leaderboard'){ renderLeaderboard(); carregarRankingGeral(); }
}
document.querySelectorAll('[data-nav]').forEach(btn=>{
  btn.addEventListener('click', ()=> showScreen(btn.dataset.nav));
});
// "Jogar de novo" reinicia o último jogo aberto a partir de uma categoria.
let ultimoJogo = null;
document.querySelector('[data-action="replay"]').addEventListener('click', ()=>{
  (ultimoJogo || startGame)();
});

// ---------- render home ----------
const homeGrid = document.getElementById('homeGrid');
categories.forEach(c=>{
  const el = document.createElement('button');
  el.className = 'cat' + (c.state==='active' ? ' active' : ' soon');
  if(c.cor) el.style.setProperty('--cat-cor', c.cor);   // cor da categoria (paleta oficial)
  el.innerHTML = `<div class="emoji">${c.emoji}</div><div class="name">${c.name}</div>` + (c.state==='soon' ? '<div class="tag">em breve</div>' : '');
  if(c.state === 'active'){
    el.addEventListener('click', ()=> openCategory(c));
  }
  homeGrid.appendChild(el);
});

// ---------- render category (dynamic per category) ----------
const categoryList = document.getElementById('categoryList');
function openCategory(c){
  if(c.cor) document.documentElement.style.setProperty('--cat', c.cor);   // os jogos da categoria usam a cor dela
  document.getElementById('catTitle').textContent = c.emoji + ' ' + c.name;
  document.getElementById('catSubtitle').textContent = 'Escolha uma atividade';
  categoryList.innerHTML = '';
  c.games.forEach(g=>{
    const el = document.createElement('button');
    el.className = 'gamerow' + (g.playable ? ' playable' : ' soon');
    el.innerHTML = `<div class="gicon">${g.icon}</div><div class="gname">${g.name}</div><div class="gstate">${g.playable ? 'jogar' : 'em breve'}</div>`;
    if(g.playable){
      el.addEventListener('click', ()=> ajAntes(g.icon, g.name, ()=>{ ultimoJogo = g.start; g.start(); }));
    }
    categoryList.appendChild(el);
  });
  // o botão "voltar" de cada jogo leva para a categoria de onde ele foi aberto
  document.querySelectorAll('.back[data-nav="category"]').forEach(b=> b.textContent = '← ' + c.name);
  showScreen('category');
}

// ---------- utilidades para os jogos ----------
// Confere se a criança digitou o nome; se não, volta para o início e destaca o campo.
function exigirNome(){
  if(nameInput.value.trim()) return true;
  showScreen('home');
  nameInput.focus();
  nameInput.style.borderColor = 'var(--bad)';
  setTimeout(()=> nameInput.style.borderColor = '', 1500);
  return false;
}

// Salva o resultado no quadro geral e mostra a tela de resultado.
//   chave: chave do localStorage · campo: 'points' | 'mistakes' | 'level' | 'attempts'
//   valor: número obtido · menorMelhor: true quando menos é melhor (erros, tentativas)
//   emoji / texto: o que aparece na tela · nomeJogo: usado na frase da colocação
function mostrarResultado({chave, campo, valor, menorMelhor, emoji, titulo, texto, nomeJogo}){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry(chave, {name, [campo]: valor, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = titulo || 'Muito bem!';
  document.getElementById('resultEmoji').textContent = emoji;
  document.getElementById('resultText').innerHTML = texto;
  const ranked = bestByPlayer(chave, campo, menorMelhor);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de ' + nomeJogo + '!') : '';
  showScreen('result');
}

// Instrumentos com ícone e nome usados nos jogos visuais e de memória.
// Os seis primeiros têm som gravado (instrumentSynth).
const instrumentosVisuais = [
  {icon:'🥁', name:'Tambor'}, {icon:'🎸', name:'Violão'}, {icon:'🎹', name:'Piano'},
  {icon:'🎺', name:'Trompete'}, {icon:'🪈', name:'Flauta'}, {icon:'🔔', name:'Sino'},
  {icon:'🎻', name:'Violino'}, {icon:'🎷', name:'Saxofone'}, {icon:'🪗', name:'Acordeão'},
  {icon:'🪕', name:'Banjo'}, {icon:'🎤', name:'Microfone'}, {icon:'🎧', name:'Fone'},
];
// Toca o som do instrumento, se ele tiver um.
function somDoInstrumento(inst){ if(instrumentSynth[inst.name]) playInstrument(inst.name); }

document.getElementById('nomeDica').hidden = !RANKING_ONLINE;

// Carrega o ranking geral logo no início, para a colocação já sair certa no fim do primeiro jogo.
carregarRankingGeral();
