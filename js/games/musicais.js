// ---------- game logic ----------
// Embaralha uma cópia da lista (Fisher–Yates). O truque antigo, sort() com
// sorteio, não é justo: deixava a resposta certa quase sempre nas pontas.
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildRounds(){
  const pool = shuffle(instruments);
  rounds = [];
  for(let i=0;i<TOTAL_ROUNDS;i++){
    const target = pool[i % pool.length];
    const distractors = shuffle(instruments.filter(x=>x.name!==target.name)).slice(0,2);
    rounds.push({target, options: shuffle([target, ...distractors])});
  }
}

function startGame(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'quiz';
  score = 0; round = 0;
  buildRounds();
  document.getElementById('scoreVal').textContent = score;
  document.getElementById('roundTotal').textContent = TOTAL_ROUNDS;
  showScreen('game');
  loadRound();
}

function loadRound(){
  answered = false;
  const r = rounds[round];
  document.getElementById('roundNum').textContent = round + 1;
  document.getElementById('stageIcon').textContent = '🔊';
  document.getElementById('playSoundBtn').disabled = false;
  document.getElementById('playSoundBtn').textContent = '▶ Tocar som';
  document.getElementById('prompt').classList.remove('show');
  document.getElementById('optionsRow').classList.remove('show');
  document.getElementById('feedback').textContent = '';
  document.getElementById('feedback').className = 'feedback';
  document.getElementById('nextBtn').classList.remove('show');

  const optionsRow = document.getElementById('optionsRow');
  optionsRow.innerHTML = '';
  r.options.forEach(opt=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">${opt.icon}</span> ${opt.name}`;
    b.addEventListener('click', ()=> selectOption(opt, b));
    optionsRow.appendChild(b);
  });
}

document.getElementById('playSoundBtn').addEventListener('click', function(){
  const r = rounds[round];
  playInstrument(r.target.name);
  document.getElementById('stageIcon').textContent = '🎶';
  const alreadyRevealed = document.getElementById('optionsRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('prompt').classList.add('show');
      document.getElementById('optionsRow').classList.add('show');
    }, 400);
  }
});

function selectOption(opt, btnEl){
  if(answered) return;
  answered = true;
  const r = rounds[round];
  const correct = opt.name === r.target.name;
  document.querySelectorAll('#optionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    score++;
    document.getElementById('scoreVal').textContent = score;
    document.getElementById('feedback').textContent = 'Isso aí! Era o ' + r.target.name + '.';
    document.getElementById('feedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#optionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.target.name)) b.classList.add('correct');
    });
    document.getElementById('feedback').textContent = 'Quase! Era o ' + r.target.name + '.';
    document.getElementById('feedback').className = 'feedback bad';
  }
  document.getElementById('nextBtn').classList.add('show');
}

document.getElementById('nextBtn').addEventListener('click', ()=>{
  round++;
  if(round >= TOTAL_ROUNDS){
    showResult();
  } else {
    loadRound();
  }
});

function showResult(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores', {name, points: score, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('finalScore').textContent = score;
  document.getElementById('resultEmoji').textContent = score >= 4 ? '🎉' : score >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span id="finalScore">' + score + '</span> de ' + TOTAL_ROUNDS + ' rodadas.';
  const ranked = bestScoresByPlayer();
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro geral!') : '';
  showScreen('result');
}

// ---------- complete a música (quadro de palavras) ----------
// Trechos de cantigas de roda tradicionais brasileiras — folclore de domínio público.
const COMP_ROUNDS = 5;
let compScore = 0, compRound = 0, compRounds = [], compAnswered = false;
const compBank = [
  {song:'Atirei o Pau no Gato', before:'Atirei o pau no', answer:'gato', after:'-to, mas o gato-to não morreu-reu-reu.', distractors:['cachorro','passarinho']},
  {song:'Ciranda Cirandinha', before:'Ciranda, cirandinha, vamos todos', answer:'cirandar', after:', vamos dar a meia-volta, volta e meia vamos dar.', distractors:['dançar','cantar']},
  {song:'A Canoa Virou', before:'A canoa virou, por que foi que ela', answer:'virou', after:'? Foi por causa do fulano que não sabe remar.', distractors:['parou','afundou']},
  {song:'Escravos de Jó', before:'Escravos de Jó jogavam', answer:'caxangá', after:', tira, põe, deixa ficar.', distractors:['ciranda','pião']},
  {song:'O Sapo não Lava o Pé', before:'O sapo não lava o pé, não lava porque não', answer:'quer', after:'.', distractors:['pode','sabe']},
];

function buildCompRounds(){
  compRounds = shuffle(compBank).map(item=>({
    ...item,
    options: shuffle([item.answer, ...item.distractors]),
  }));
}

function renderCompPhrase(item, chosen){
  const word = chosen ? chosen : '___';
  document.getElementById('compSongTitle').textContent = item.song;
  document.getElementById('compPhrase').innerHTML = item.before + ' <u>' + word + '</u>' + item.after;
}

function startComplete(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'complete';
  compScore = 0; compRound = 0;
  buildCompRounds();
  document.getElementById('compRoundTotal').textContent = COMP_ROUNDS;
  showScreen('complete');
  loadCompRound();
}

function loadCompRound(){
  compAnswered = false;
  const r = compRounds[compRound];
  document.getElementById('compRoundNum').textContent = compRound + 1;
  renderCompPhrase(r, null);
  document.getElementById('compFeedback').textContent = '';
  document.getElementById('compFeedback').className = 'feedback';
  document.getElementById('compNextBtn').classList.remove('show');

  const row = document.getElementById('compOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(word=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">🗨️</span> ${word}`;
    b.addEventListener('click', ()=> selectCompWord(word, b));
    row.appendChild(b);
  });
}

function selectCompWord(word, btnEl){
  if(compAnswered) return;
  compAnswered = true;
  const r = compRounds[compRound];
  const correct = word === r.answer;
  document.querySelectorAll('#compOptionsRow .option').forEach(b=> b.disabled = true);
  renderCompPhrase(r, word);

  if(correct){
    btnEl.classList.add('correct');
    compScore++;
    document.getElementById('compFeedback').textContent = 'Isso aí!';
    document.getElementById('compFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#compOptionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.answer)) b.classList.add('correct');
    });
    document.getElementById('compFeedback').textContent = 'Quase! Era "' + r.answer + '".';
    document.getElementById('compFeedback').className = 'feedback bad';
  }
  document.getElementById('compNextBtn').classList.add('show');
}

document.getElementById('compNextBtn').addEventListener('click', ()=>{
  compRound++;
  if(compRound >= COMP_ROUNDS){
    finishComplete();
  } else {
    loadCompRound();
  }
});

function finishComplete(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_completa', {name, points: compScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = compScore >= 4 ? '🎉' : compScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + compScore + '</span> de ' + COMP_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_completa', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Complete a Música!') : '';
  showScreen('result');
}

// ---------- siga o ritmo ----------
const padFreqs = [261.63, 329.63, 392.00, 523.25]; // Dó, Mi, Sol, Dó agudo
const padEls = Array.from(document.querySelectorAll('.pad'));
let rhySequence = [];
let rhyPlayerStep = 0;
let rhyLocked = true;
let completedRounds = 0;

function playPadTone(index){
  // marimba: som de madeira, agradável e bem definido
  tocarNotaOuSint('marimba', padFreqs[index], {volume: 0.9});
}

function flashPad(index, cls, duration){
  const el = padEls[index];
  el.classList.add(cls);
  setTimeout(()=> el.classList.remove(cls), duration);
}

function updateRhythmDisplay(){
  document.getElementById('rhyLevel').textContent = rhySequence.length;
  document.getElementById('rhyBest').textContent = completedRounds;
}

function startRhythm(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'rhythm';
  rhySequence = [];
  completedRounds = 0;
  document.getElementById('rhyFeedback').textContent = '';
  document.getElementById('rhyFeedback').className = 'feedback';
  showScreen('rhythm');
  nextRhythmRound();
}

function nextRhythmRound(){
  rhySequence.push(Math.floor(Math.random()*4));
  rhyPlayerStep = 0;
  updateRhythmDisplay();
  playRhythmSequence();
}

function playRhythmSequence(){
  rhyLocked = true;
  document.getElementById('rhyStatus').textContent = 'Observe a sequência…';
  rhySequence.forEach((padIndex, i)=>{
    setTimeout(()=>{
      playPadTone(padIndex);
      flashPad(padIndex, 'active', 400);
    }, i * 550);
  });
  setTimeout(()=>{
    rhyLocked = false;
    document.getElementById('rhyStatus').textContent = 'Sua vez! Repita a sequência';
  }, rhySequence.length * 550 + 150);
}

padEls.forEach(el=>{
  el.addEventListener('click', ()=>{
    if(rhyLocked) return;
    const index = Number(el.dataset.pad);
    playPadTone(index);
    flashPad(index, 'active', 250);

    if(index === rhySequence[rhyPlayerStep]){
      rhyPlayerStep++;
      if(rhyPlayerStep === rhySequence.length){
        completedRounds++;
        updateRhythmDisplay();
        rhyLocked = true;
        document.getElementById('rhyFeedback').textContent = 'Isso aí! Próxima rodada…';
        document.getElementById('rhyFeedback').className = 'feedback good';
        setTimeout(nextRhythmRound, 900);
      }
    } else {
      rhyLocked = true;
      flashPad(index, 'wrong', 400);
      document.getElementById('rhyFeedback').textContent = 'Quase! Vamos ver de novo.';
      document.getElementById('rhyFeedback').className = 'feedback bad';
      setTimeout(()=>{
        document.getElementById('rhyFeedback').textContent = '';
        document.getElementById('rhyFeedback').className = 'feedback';
        rhyPlayerStep = 0;
        playRhythmSequence();
      }, 1000);
    }
  });
});

document.getElementById('rhyStopBtn').addEventListener('click', finishRhythm);

function finishRhythm(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_ritmo', {name, level: completedRounds, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Terminou!';
  document.getElementById('resultEmoji').textContent = completedRounds >= 6 ? '🎉' : completedRounds >= 3 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você completou <span>' + completedRounds + '</span> rodada(s) de "Siga o ritmo".';
  const ranked = bestByPlayer('sonata_scores_ritmo', 'level', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Siga o Ritmo!') : '';
  showScreen('result');
}

// ---------- roleta musical ----------
const roulettePrompts = [
  'Bata palmas 3 vezes 👏',
  'Cante uma nota bem alta 🎤',
  'Toque um tambor imaginário 🥁',
  'Imite o som de um animal 🐘',
  'Bata os pés no chão 3 vezes 👣',
  'Balance os braços como se estivesse dançando 💃',
  'Sussurre uma música baixinho 🤫',
  'Faça uma cara de surpreso e diga "Uau!" 😲',
  'Toque uma flauta imaginária 🎶',
  'Gire uma vez e aplauda pra você mesmo 🌀',
];
let rouCount = 0;
let rouDone = 0;
let rouSpinning = false;

function startRoulette(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'roulette';
  rouCount = 0; rouDone = 0;
  rouSpinning = false;
  document.getElementById('rouSpinBtn').disabled = false;
  document.getElementById('rouIcon').classList.remove('spinning');
  document.getElementById('rouCount').textContent = 0;
  document.getElementById('rouDone').textContent = 0;
  document.getElementById('rouCard').textContent = 'Toque para girar!';
  document.getElementById('rouDoneBtn').style.display = 'none';
  document.getElementById('rouNextBtn').style.display = 'none';
  showScreen('roulette');
}

function landOnPrompt(chosen){
  document.getElementById('rouCard').textContent = chosen;
  rouCount++;
  document.getElementById('rouCount').textContent = rouCount;
  document.getElementById('rouNextBtn').style.display = 'none';
  document.getElementById('rouDoneBtn').style.display = 'inline-block';
}

document.getElementById('rouSpinBtn').addEventListener('click', function(){
  if(rouSpinning) return;
  rouSpinning = true;
  this.disabled = true;
  const icon = document.getElementById('rouIcon');
  const card = document.getElementById('rouCard');
  icon.classList.add('spinning');

  const flickerId = setInterval(()=>{
    card.textContent = roulettePrompts[Math.floor(Math.random()*roulettePrompts.length)];
  }, 90);

  setTimeout(()=>{
    clearInterval(flickerId);
    icon.classList.remove('spinning');
    const chosen = roulettePrompts[Math.floor(Math.random()*roulettePrompts.length)];
    landOnPrompt(chosen);
    rouSpinning = false;
    this.disabled = false;
  }, 1100);
});

const ROU_TARGET = 10;

document.getElementById('rouDoneBtn').addEventListener('click', function(){
  rouDone++;
  document.getElementById('rouDone').textContent = rouDone;
  this.style.display = 'none';
  if(rouDone >= ROU_TARGET){
    finishRoulette();
  } else {
    document.getElementById('rouNextBtn').style.display = 'inline-block';
  }
});

function finishRoulette(){
  document.getElementById('resultTitle').textContent = 'Concluído!';
  document.getElementById('resultEmoji').textContent = '🎉';
  document.getElementById('resultText').innerHTML = 'Você completou as <span>' + ROU_TARGET + '</span> propostas da Roleta Musical!';
  document.getElementById('resultRank').textContent = '';
  showScreen('result');
}

document.getElementById('rouNextBtn').addEventListener('click', function(){
  if(rouSpinning) return;
  const card = document.getElementById('rouCard');
  let chosen;
  do{
    chosen = roulettePrompts[Math.floor(Math.random()*roulettePrompts.length)];
  } while(chosen === card.textContent && roulettePrompts.length > 1);
  landOnPrompt(chosen);
});

// ---------- encontre o par ----------
let pairMatched = 0;
let pairAttempts = 0;
let pairSelection = null; // {side:'left'|'right', name, el}

function startPair(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'pair';
  pairMatched = 0; pairAttempts = 0; pairSelection = null;
  document.getElementById('pairMatches').textContent = 0;
  document.getElementById('pairAttempts').textContent = 0;

  const leftItems = shuffle(instruments);
  const rightItems = shuffle(instruments);

  const colLeft = document.getElementById('pairColLeft');
  const colRight = document.getElementById('pairColRight');
  colLeft.innerHTML = ''; colRight.innerHTML = '';

  leftItems.forEach(inst=>{
    const b = document.createElement('button');
    b.className = 'pair-item';
    b.innerHTML = `<span class="picon">${inst.icon}</span>`;
    b.addEventListener('click', ()=> selectPairItem('left', inst.name, b));
    colLeft.appendChild(b);
  });
  rightItems.forEach(inst=>{
    const b = document.createElement('button');
    b.className = 'pair-item';
    b.textContent = inst.name;
    b.addEventListener('click', ()=> selectPairItem('right', inst.name, b));
    colRight.appendChild(b);
  });

  showScreen('pair');
}

function selectPairItem(side, name, el){
  if(el.disabled) return;

  if(!pairSelection){
    el.classList.add('selected');
    pairSelection = {side, name, el};
    return;
  }

  if(pairSelection.side === side){
    // switching selection within the same column
    pairSelection.el.classList.remove('selected');
    if(pairSelection.el === el){ pairSelection = null; return; }
    el.classList.add('selected');
    pairSelection = {side, name, el};
    return;
  }

  // attempt a match across columns
  pairAttempts++;
  document.getElementById('pairAttempts').textContent = pairAttempts;
  const prev = pairSelection;
  if(prev.name === name){
    prev.el.classList.remove('selected'); prev.el.classList.add('matched'); prev.el.disabled = true;
    el.classList.add('matched'); el.disabled = true;
    pairMatched++;
    document.getElementById('pairMatches').textContent = pairMatched;
    pairSelection = null;
    if(pairMatched === instruments.length) finishPair();
  } else {
    prev.el.classList.remove('selected');
    prev.el.classList.add('wrong'); el.classList.add('wrong');
    setTimeout(()=>{
      prev.el.classList.remove('wrong'); el.classList.remove('wrong');
    }, 600);
    pairSelection = null;
  }
}

function finishPair(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_par', {name, attempts: pairAttempts, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = pairAttempts <= 8 ? '🎉' : pairAttempts <= 12 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você encontrou os 6 pares em <span>' + pairAttempts + '</span> tentativas.';
  const ranked = bestByPlayer('sonata_scores_par', 'attempts', true);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Encontre o Par!') : '';
  showScreen('result');
}

// ---------- memory game ----------
let memCards = [];
let memFlipped = [];
let memMatched = [];
let memAttempts = 0;
let memLocked = false;

function startMemory(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'memory';
  memAttempts = 0; memFlipped = []; memMatched = []; memLocked = true;
  document.getElementById('memAttempts').textContent = memAttempts;
  document.getElementById('memMatches').textContent = 0;
  document.getElementById('memStatus').textContent = 'Memorize as cartas…';

  const pairs = instruments.flatMap(inst => [{...inst}, {...inst}]);
  memCards = shuffle(pairs);

  const grid = document.getElementById('memGrid');
  grid.innerHTML = '';
  const cardEls = [];
  memCards.forEach((card, i)=>{
    const b = document.createElement('button');
    b.className = 'mem-card';
    b.innerHTML = `<span>${card.icon}</span>`; // preview: shown face-up first
    b.addEventListener('click', ()=> flipMemCard(i, b));
    grid.appendChild(b);
    cardEls.push(b);
  });

  showScreen('memory');

  // after a few seconds, flip everything face-down and let play begin
  setTimeout(()=>{
    cardEls.forEach(el => el.innerHTML = '<span class="back-face">🎵</span>');
    memLocked = false;
    document.getElementById('memStatus').textContent = 'Agora encontre os pares!';
  }, 3000);
}

function flipMemCard(i, el){
  if(memLocked || memFlipped.some(f=>f.i===i) || memMatched.includes(i)) return;
  el.innerHTML = `<span>${memCards[i].icon}</span>`;
  memFlipped.push({i, el});

  if(memFlipped.length === 2){
    memAttempts++;
    document.getElementById('memAttempts').textContent = memAttempts;
    memLocked = true;
    const [a, b2] = memFlipped;
    if(memCards[a.i].name === memCards[b2.i].name){
      memMatched.push(a.i, b2.i);
      a.el.classList.add('matched'); b2.el.classList.add('matched');
      document.getElementById('memMatches').textContent = memMatched.length / 2;
      memFlipped = [];
      memLocked = false;
      if(memMatched.length === memCards.length) finishMemory();
    } else {
      a.el.classList.add('wrong-flash'); b2.el.classList.add('wrong-flash');
      setTimeout(()=>{
        a.el.classList.remove('wrong-flash'); b2.el.classList.remove('wrong-flash');
        a.el.innerHTML = '<span class="back-face">🎵</span>';
        b2.el.innerHTML = '<span class="back-face">🎵</span>';
        memFlipped = [];
        memLocked = false;
      }, 700);
    }
  }
}

function finishMemory(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_memoria', {name, attempts: memAttempts, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Completou!';
  document.getElementById('resultEmoji').textContent = memAttempts <= 8 ? '🎉' : memAttempts <= 12 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você encontrou os 6 pares em <span>' + memAttempts + '</span> tentativas.';
  const ranked = bestMemoryByPlayer();
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Memória Musical!') : '';
  showScreen('result');
}
