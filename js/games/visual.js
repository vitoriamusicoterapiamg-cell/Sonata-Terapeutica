// ---------- encontre a nota perdida ----------
const LN_ROUNDS = 5;
const LN_CELLS = 16;
let lnRound = 0, lnMistakes = 0, lnFound = false;

function startLostNote(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'lostnote';
  lnRound = 0; lnMistakes = 0;
  document.getElementById('lnRoundTotal').textContent = LN_ROUNDS;
  document.getElementById('lnMistakes').textContent = 0;
  showScreen('lostnote');
  loadLnRound();
}

function loadLnRound(){
  lnFound = false;
  document.getElementById('lnRoundNum').textContent = lnRound + 1;
  const targetIndex = Math.floor(Math.random()*LN_CELLS);
  const grid = document.getElementById('lnGrid');
  grid.innerHTML = '';
  for(let i=0;i<LN_CELLS;i++){
    const b = document.createElement('button');
    b.className = 'search-cell';
    b.textContent = (i === targetIndex) ? '⭐' : '🎵';
    b.addEventListener('click', ()=> handleLnClick(i === targetIndex, b));
    grid.appendChild(b);
  }
}

function handleLnClick(isTarget, el){
  if(lnFound) return;
  if(isTarget){
    lnFound = true;
    el.classList.add('found');
    setTimeout(()=>{
      lnRound++;
      if(lnRound >= LN_ROUNDS) finishLostNote(); else loadLnRound();
    }, 700);
  } else {
    lnMistakes++;
    document.getElementById('lnMistakes').textContent = lnMistakes;
    el.classList.add('wrong');
    setTimeout(()=> el.classList.remove('wrong'), 300);
  }
}

function finishLostNote(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_notaperdida', {name, mistakes: lnMistakes, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = lnMistakes <= 2 ? '🎉' : lnMistakes <= 6 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você encontrou todas com <span>' + lnMistakes + '</span> erro(s).';
  const ranked = bestByPlayer('sonata_scores_notaperdida', 'mistakes', true);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Encontre a Nota Perdida!') : '';
  showScreen('result');
}

// ---------- complete o desenho ----------
const DR_ROUNDS = 5;
let drScore = 0, drRound = 0, drRoundsData = [], drAnswered = false;
const drScenes = [
  {name:'Cena do dia', items:[{icon:'🌞',n:'Sol'},{icon:'☁️',n:'Nuvem'},{icon:'🌳',n:'Árvore'},{icon:'🌸',n:'Flor'},{icon:'🐦',n:'Passarinho'},{icon:'🏠',n:'Casa'}]},
  {name:'Cena da praia', items:[{icon:'🌊',n:'Onda'},{icon:'⛱️',n:'Guarda-sol'},{icon:'🐚',n:'Concha'},{icon:'🦀',n:'Caranguejo'},{icon:'⭐',n:'Estrela do mar'},{icon:'🌴',n:'Coqueiro'}]},
  {name:'Cena da fazenda', items:[{icon:'🐄',n:'Vaca'},{icon:'🐔',n:'Galinha'},{icon:'🐷',n:'Porquinho'},{icon:'🚜',n:'Trator'},{icon:'🌾',n:'Trigo'},{icon:'🐑',n:'Ovelha'}]},
  {name:'Cena do espaço', items:[{icon:'🌙',n:'Lua'},{icon:'⭐',n:'Estrela'},{icon:'🚀',n:'Foguete'},{icon:'🪐',n:'Planeta'},{icon:'☄️',n:'Cometa'},{icon:'👨‍🚀',n:'Astronauta'}]},
  {name:'Cena da festa', items:[{icon:'🎈',n:'Balão'},{icon:'🎂',n:'Bolo'},{icon:'🎁',n:'Presente'},{icon:'🎉',n:'Confete'},{icon:'🎵',n:'Música'},{icon:'🍭',n:'Pirulito'}]},
];

function buildDrRounds(){
  drRoundsData = shuffle(drScenes).map(scene=>{
    const targetIdx = Math.floor(Math.random()*scene.items.length);
    const target = scene.items[targetIdx];
    const otherItems = scene.items.filter((_,i)=> i !== targetIdx);
    const decoys = shuffle(otherItems).slice(0,2);
    return {scene, targetIdx, target, options: shuffle([target, ...decoys])};
  });
}

function startDrawing(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'drawing';
  drScore = 0; drRound = 0;
  buildDrRounds();
  document.getElementById('drRoundTotal').textContent = DR_ROUNDS;
  showScreen('drawing');
  loadDrRound();
}

function loadDrRound(){
  drAnswered = false;
  const r = drRoundsData[drRound];
  document.getElementById('drRoundNum').textContent = drRound + 1;
  document.getElementById('drSceneName').textContent = r.scene.name;
  document.getElementById('drFeedback').textContent = '';
  document.getElementById('drFeedback').className = 'feedback';
  document.getElementById('drNextBtn').classList.remove('show');

  const grid = document.getElementById('drGrid');
  grid.innerHTML = '';
  r.scene.items.forEach((item, i)=>{
    const c = document.createElement('div');
    c.className = 'mem-card';
    c.innerHTML = (i === r.targetIdx) ? '<span class="back-face">❓</span>' : `<span>${item.icon}</span>`;
    grid.appendChild(c);
  });

  const row = document.getElementById('drOptionsRow');
  row.innerHTML = '';
  row.classList.add('show');
  r.options.forEach(item=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">${item.icon}</span> ${item.n}`;
    b.addEventListener('click', ()=> selectDrOption(item, b));
    row.appendChild(b);
  });
}

function selectDrOption(item, btnEl){
  if(drAnswered) return;
  drAnswered = true;
  const r = drRoundsData[drRound];
  const correct = item.n === r.target.n;
  document.querySelectorAll('#drOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    drScore++;
    document.getElementById('drFeedback').textContent = 'Isso aí!';
    document.getElementById('drFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#drOptionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.target.n)) b.classList.add('correct');
    });
    document.getElementById('drFeedback').textContent = 'Quase! Era "' + r.target.n + '".';
    document.getElementById('drFeedback').className = 'feedback bad';
  }
  document.getElementById('drNextBtn').classList.add('show');
}

document.getElementById('drNextBtn').addEventListener('click', ()=>{
  drRound++;
  if(drRound >= DR_ROUNDS){
    finishDrawing();
  } else {
    loadDrRound();
  }
});

function finishDrawing(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_desenho', {name, points: drScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = drScore >= 4 ? '🎉' : drScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + drScore + '</span> de ' + DR_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_desenho', 'points', false);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Complete o Desenho!') : '';
  showScreen('result');
}

// ---------- siga a pauta ----------
const PATH_ROUNDS = 5;
const PATH_DOTS = 6;
let pathRound = 0, pathMistakes = 0, pathNext = 1;

function startPath(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'path';
  pathRound = 0; pathMistakes = 0;
  document.getElementById('pathRoundTotal').textContent = PATH_ROUNDS;
  document.getElementById('pathMistakes').textContent = 0;
  showScreen('path');
  loadPathRound();
}

function loadPathRound(){
  pathNext = 1;
  document.getElementById('pathRoundNum').textContent = pathRound + 1;
  document.getElementById('pathStatus').textContent = 'Toque os números em ordem: 1 → ' + PATH_DOTS;

  const stage = document.getElementById('pathStage');
  stage.innerHTML = '';
  const numbers = shuffle(Array.from({length:PATH_DOTS}, (_,i)=> i+1));
  // Cada bolinha fica numa casa diferente de uma grade invisível 3×3, com um pequeno
  // deslocamento aleatório dentro da casa: assim uma nunca cobre a outra, nem no celular.
  const COLS = 3, LINS = 3;
  const casas = shuffle(Array.from({length: COLS*LINS}, (_, i)=> i));
  numbers.forEach((num, k)=>{
    const b = document.createElement('button');
    b.className = 'dot';
    b.textContent = num;
    const casa = casas[k];
    const left = ((casa % COLS) + 0.3 + Math.random()*0.4) / COLS * 100; // % dentro do palco
    const top = (Math.floor(casa / COLS) + 0.3 + Math.random()*0.4) / LINS * 100;
    b.style.left = left + '%';
    b.style.top = top + '%';
    b.addEventListener('click', ()=> handlePathClick(num, b));
    stage.appendChild(b);
  });
}

function handlePathClick(num, el){
  if(el.classList.contains('done')) return;
  if(num === pathNext){
    el.classList.add('done');
    pathNext++;
    if(pathNext > PATH_DOTS){
      setTimeout(()=>{
        pathRound++;
        if(pathRound >= PATH_ROUNDS) finishPath(); else loadPathRound();
      }, 700);
    }
  } else {
    pathMistakes++;
    document.getElementById('pathMistakes').textContent = pathMistakes;
    el.classList.add('wrong');
    setTimeout(()=> el.classList.remove('wrong'), 300);
  }
}

function finishPath(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_pauta', {name, mistakes: pathMistakes, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = pathMistakes <= 2 ? '🎉' : pathMistakes <= 6 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você completou a pauta com <span>' + pathMistakes + '</span> erro(s).';
  const ranked = bestByPlayer('sonata_scores_pauta', 'mistakes', true);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Siga a Pauta!') : '';
  showScreen('result');
}

// ---------- qual é diferente? ----------
// Uma grade de figuras iguais com uma parecida, mas diferente. A grade cresce
// e as figuras ficam mais parecidas a cada rodada.
const QD_ROUNDS = 6;
const QD_PARES = [            // [figura repetida, figura diferente], da mais fácil para a mais difícil
  ['🥁','🎺'], ['🎸','🔔'], ['🎵','🎶'], ['🎺','🎷'], ['🔔','🔕'], ['🎸','🪕'], ['😀','😃'], ['🎻','🎸'],
];
const QD_GRADES = [[3,9], [3,9], [4,12], [4,16], [5,20], [5,25]];   // [colunas, total de figuras]
let qdRound = 0, qdMistakes = 0, qdBloqueado = false;

function startQualDiferente(){
  if(!exigirNome()) return;
  qdRound = 0; qdMistakes = 0;
  document.getElementById('qdRoundTotal').textContent = QD_ROUNDS;
  document.getElementById('qdMistakes').textContent = 0;
  showScreen('qualdif');
  loadQdRound();
}

function loadQdRound(){
  qdBloqueado = false;
  const [cols, total] = QD_GRADES[qdRound];
  // rodadas iniciais usam pares bem diferentes; as finais, os mais parecidos
  const faixa = qdRound < 2 ? QD_PARES.slice(0, 3) : QD_PARES.slice(2);
  const [igual, diferente] = faixa[Math.floor(Math.random() * faixa.length)];
  const posDiferente = Math.floor(Math.random() * total);
  document.getElementById('qdRoundNum').textContent = qdRound + 1;
  document.getElementById('qdFeedback').textContent = '';
  document.getElementById('qdFeedback').className = 'feedback';
  const grid = document.getElementById('qdGrid');
  grid.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
  grid.innerHTML = '';
  for(let i=0;i<total;i++){
    const b = document.createElement('button');
    b.className = 'search-cell' + (cols <= 3 ? ' grande' : '');
    b.textContent = i === posDiferente ? diferente : igual;
    b.addEventListener('click', ()=> selectQd(i === posDiferente, b));
    grid.appendChild(b);
  }
}

function selectQd(certo, el){
  if(qdBloqueado || el.disabled) return;
  if(certo){
    qdBloqueado = true;
    el.classList.add('found');
    tocarNotaOuSint('marimba', 'C6', {volume: 0.8});
    document.getElementById('qdFeedback').textContent = 'Achou! 🎉';
    document.getElementById('qdFeedback').className = 'feedback good';
    setTimeout(()=>{
      if(document.getElementById('screen-qualdif').hidden) return;
      qdRound++;
      if(qdRound >= QD_ROUNDS) finishQualDiferente(); else loadQdRound();
    }, 900);
  } else {
    qdMistakes++;
    document.getElementById('qdMistakes').textContent = qdMistakes;
    el.classList.add('wrong'); el.disabled = true;
    document.getElementById('qdFeedback').textContent = 'Essa é igual às outras. Olhe com calma!';
    document.getElementById('qdFeedback').className = 'feedback bad';
  }
}

function finishQualDiferente(){
  mostrarResultado({
    chave:'sonata_scores_qualdif', campo:'mistakes', valor:qdMistakes, menorMelhor:true,
    emoji: qdMistakes === 0 ? '🏆' : qdMistakes <= 3 ? '🎉' : '💪',
    texto: qdMistakes === 0 ? 'Você achou todas sem errar nenhuma vez!'
      : 'Você achou todas as figuras diferentes com <span>' + qdMistakes + '</span> ' + (qdMistakes === 1 ? 'erro' : 'erros') + '.',
    nomeJogo:'Qual É Diferente',
  });
}

// ---------- instrumento escondido ----------
// Um cenário cheio de objetos com alguns instrumentos escondidos no meio.
// Cada instrumento encontrado toca o seu som.
const IE_CENARIOS = [
  {nome:'Sala de música', fundo:'#FFF4E0', objetos:['🪑','📚','🖼️','🪴','🧸','🎈','📻','🕰️','🧦','📦','🪟','🛋️','🎨','✏️','📒']},
  {nome:'Parque',         fundo:'#E8F5E9', objetos:['🌳','🌷','🌼','🐦','🦋','🍃','🪨','🐞','🌻','⛲','🪁','🐿️','🍄','🌲','🐌']},
  {nome:'Fundo do mar',   fundo:'#E3F2FD', objetos:['🐠','🐟','🐙','🦀','🐚','🪸','🐡','🦑','🫧','🐢','⭐','🦐','🐳','🪼','🌊']},
];
const IE_ALVOS_POR_CENA = 3;
let ieRound = 0, ieMistakes = 0, ieAchados = 0, ieAlvos = [];

function startEscondido(){
  if(!exigirNome()) return;
  ieRound = 0; ieMistakes = 0;
  document.getElementById('ieRoundTotal').textContent = IE_CENARIOS.length;
  document.getElementById('ieMistakes').textContent = 0;
  showScreen('escondido');
  loadIeRound();
}

function loadIeRound(){
  const cena = IE_CENARIOS[ieRound];
  ieAchados = 0;
  ieAlvos = shuffle(instrumentosVisuais.slice(0, 9)).slice(0, IE_ALVOS_POR_CENA);
  document.getElementById('ieRoundNum').textContent = ieRound + 1;
  document.getElementById('ieStatus').textContent = cena.nome + ' — encontre:';
  document.getElementById('ieFeedback').textContent = '';
  document.getElementById('ieFeedback').className = 'feedback';

  const alvosEl = document.getElementById('ieTargets');
  alvosEl.innerHTML = '';
  ieAlvos.forEach((inst, i)=>{
    const d = document.createElement('div');
    d.className = 'alvo'; d.id = 'ieAlvo' + i;
    d.innerHTML = `<span class="aicon">${inst.icon}</span>${inst.name}`;
    alvosEl.appendChild(d);
  });

  // Espalha os itens numa grade invisível 6×7, com um deslocamento aleatório
  // dentro de cada célula, para nada ficar totalmente escondido atrás de outro item.
  const cenaEl = document.getElementById('ieScene');
  cenaEl.style.background = cena.fundo;
  cenaEl.innerHTML = '';
  const COLS = 6, LINS = 7;
  const celulas = shuffle(Array.from({length: COLS*LINS}, (_, i)=> i));
  const itens = ieAlvos.map((inst, i)=> ({icon: inst.icon, alvo: i}));
  const qtdObjetos = 26 + ieRound * 6;
  for(let i=0;i<qtdObjetos;i++) itens.push({icon: cena.objetos[i % cena.objetos.length], alvo: -1});
  shuffle(itens).forEach((item, k)=>{
    const cel = celulas[k];
    const x = ((cel % COLS) + 0.2 + Math.random()*0.6) / COLS * 100;
    const y = (Math.floor(cel / COLS) + 0.2 + Math.random()*0.6) / LINS * 100;
    const b = document.createElement('button');
    b.className = 'cena-item';
    b.textContent = item.icon;
    b.style.left = x + '%'; b.style.top = y + '%';
    b.style.fontSize = (item.alvo >= 0 ? 22 + Math.random()*6 : 20 + Math.random()*14) + 'px';
    b.style.setProperty('--rot', Math.round(Math.random()*50 - 25) + 'deg');
    b.addEventListener('click', ()=> clickIe(item, b));
    cenaEl.appendChild(b);
  });
}

function clickIe(item, el){
  if(el.classList.contains('achado')) return;
  if(item.alvo >= 0){
    el.classList.add('achado');
    document.getElementById('ieAlvo' + item.alvo).classList.add('achado');
    somDoInstrumento(ieAlvos[item.alvo]);
    if(!instrumentSynth[ieAlvos[item.alvo].name]) tocarNotaOuSint('marimba', 'C6', {volume: 0.8});
    ieAchados++;
    if(ieAchados >= ieAlvos.length){
      document.getElementById('ieFeedback').textContent = 'Você achou todos! 🎉';
      document.getElementById('ieFeedback').className = 'feedback good';
      setTimeout(()=>{
        if(document.getElementById('screen-escondido').hidden) return;
        ieRound++;
        if(ieRound >= IE_CENARIOS.length) finishEscondido(); else loadIeRound();
      }, 1400);
    } else {
      document.getElementById('ieFeedback').textContent = 'Achou o ' + ieAlvos[item.alvo].name + '!';
      document.getElementById('ieFeedback').className = 'feedback good';
    }
  } else {
    ieMistakes++;
    document.getElementById('ieMistakes').textContent = ieMistakes;
    el.classList.remove('erro'); void el.offsetWidth; el.classList.add('erro');
  }
}

function finishEscondido(){
  mostrarResultado({
    chave:'sonata_scores_escondido', campo:'mistakes', valor:ieMistakes, menorMelhor:true,
    emoji: ieMistakes === 0 ? '🏆' : ieMistakes <= 3 ? '🎉' : '💪',
    texto: ieMistakes === 0 ? 'Você achou todos os instrumentos sem errar!'
      : 'Você achou todos os instrumentos com <span>' + ieMistakes + '</span> ' + (ieMistakes === 1 ? 'erro' : 'erros') + '.',
    nomeJogo:'Instrumento Escondido',
  });
}

// ---------- espelho musical ----------
// Dois quadros quase iguais: a criança encontra as diferenças no quadro da direita.
const EM_DIFERENCAS = [2, 3, 4];   // diferenças por rodada
let emRound = 0, emMistakes = 0, emFaltam = 0, emDiferentes = new Set();

function startEspelho(){
  if(!exigirNome()) return;
  emRound = 0; emMistakes = 0;
  document.getElementById('emRoundTotal').textContent = EM_DIFERENCAS.length;
  document.getElementById('emMistakes').textContent = 0;
  showScreen('espelho');
  loadEmRound();
}

function loadEmRound(){
  const TOTAL = 12;   // 3 colunas × 4 linhas
  const icones = instrumentosVisuais.map(i=> i.icon).concat(['🎵','🎶','🎼']);
  const modelo = Array.from({length: TOTAL}, ()=> icones[Math.floor(Math.random()*icones.length)]);
  const espelho = modelo.slice();
  const posicoes = shuffle(Array.from({length: TOTAL}, (_, i)=> i)).slice(0, EM_DIFERENCAS[emRound]);
  posicoes.forEach(p=>{
    const outros = icones.filter(ic=> ic !== modelo[p]);
    espelho[p] = outros[Math.floor(Math.random()*outros.length)];
  });
  emDiferentes = new Set(posicoes);
  emFaltam = posicoes.length;
  document.getElementById('emRoundNum').textContent = emRound + 1;
  document.getElementById('emStatus').textContent = 'Encontre ' + emFaltam + ' diferenças no quadro da direita';
  document.getElementById('emFeedback').textContent = '';
  document.getElementById('emFeedback').className = 'feedback';
  document.getElementById('emNextBtn').classList.remove('show');

  const esq = document.getElementById('emLeft'), dir = document.getElementById('emRight');
  esq.innerHTML = ''; dir.innerHTML = '';
  modelo.forEach(ic=>{
    const d = document.createElement('div');
    d.className = 'espelho-cel'; d.textContent = ic;
    esq.appendChild(d);
  });
  espelho.forEach((ic, i)=>{
    const b = document.createElement('button');
    b.className = 'espelho-cel'; b.textContent = ic;
    b.addEventListener('click', ()=> clickEm(i, b));
    dir.appendChild(b);
  });
}

function clickEm(i, el){
  if(el.disabled || emFaltam === 0) return;
  if(emDiferentes.has(i)){
    el.disabled = true;
    el.classList.add('achado');
    document.getElementById('emLeft').children[i].classList.add('achado');
    tocarNotaOuSint('marimba', ['C5','E5','G5','C6'][Math.min(3, EM_DIFERENCAS[emRound] - emFaltam)], {volume: 0.8});
    emFaltam--;
    if(emFaltam === 0){
      document.getElementById('emStatus').textContent = 'Você achou todas as diferenças!';
      document.getElementById('emFeedback').textContent = 'Muito bem! 🎉';
      document.getElementById('emFeedback').className = 'feedback good';
      document.getElementById('emNextBtn').classList.add('show');
    } else {
      document.getElementById('emStatus').textContent = 'Faltam ' + emFaltam + (emFaltam === 1 ? ' diferença' : ' diferenças');
    }
  } else {
    emMistakes++;
    document.getElementById('emMistakes').textContent = emMistakes;
    el.classList.add('erro');
    setTimeout(()=> el.classList.remove('erro'), 500);
  }
}

document.getElementById('emNextBtn').addEventListener('click', ()=>{
  emRound++;
  if(emRound >= EM_DIFERENCAS.length) finishEspelho(); else loadEmRound();
});

function finishEspelho(){
  mostrarResultado({
    chave:'sonata_scores_espelho', campo:'mistakes', valor:emMistakes, menorMelhor:true,
    emoji: emMistakes === 0 ? '🏆' : emMistakes <= 3 ? '🎉' : '💪',
    texto: emMistakes === 0 ? 'Você encontrou todas as diferenças sem errar!'
      : 'Você encontrou todas as diferenças com <span>' + emMistakes + '</span> ' + (emMistakes === 1 ? 'erro' : 'erros') + '.',
    nomeJogo:'Espelho Musical',
  });
}
