// ---------- complete a canção ----------
const SC_ROUNDS = 5;
let scScore = 0, scRound = 0, scRoundsData = [], scAnswered = false;
const cantigasBank = [
  {song:'Atirei o Pau no Gato', before:'Atirei o pau no', answer:'gato', after:'-to, mas o gato-to não morreu-reu-reu.', distractors:['cachorro','passarinho']},
  {song:'Ciranda Cirandinha', before:'Ciranda, cirandinha, vamos todos', answer:'cirandar', after:', vamos dar a meia-volta, volta e meia vamos dar.', distractors:['dançar','cantar']},
  {song:'A Canoa Virou', before:'A canoa virou, por que foi que ela', answer:'virou', after:'? Foi por causa do fulano que não sabe remar.', distractors:['parou','afundou']},
  {song:'Escravos de Jó', before:'Escravos de Jó jogavam', answer:'caxangá', after:', tira, põe, deixa ficar.', distractors:['ciranda','pião']},
  {song:'O Sapo não Lava o Pé', before:'O sapo não lava o pé, não lava porque não', answer:'quer', after:'.', distractors:['pode','sabe']},
];

function buildScRounds(){
  scRoundsData = shuffle(cantigasBank).map(item=>({...item, options: shuffle([item.answer, ...item.distractors])}));
}

function renderScPhrase(item, chosen){
  document.getElementById('scSongTitle').textContent = item.song;
  document.getElementById('scPhrase').innerHTML = item.before + ' <u>' + (chosen || '___') + '</u>' + item.after;
}

function startSongComplete(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'songcomplete';
  scScore = 0; scRound = 0;
  buildScRounds();
  document.getElementById('scRoundTotal').textContent = SC_ROUNDS;
  showScreen('songcomplete');
  loadScRound();
}

function loadScRound(){
  scAnswered = false;
  const r = scRoundsData[scRound];
  document.getElementById('scRoundNum').textContent = scRound + 1;
  renderScPhrase(r, null);
  document.getElementById('scFeedback').textContent = '';
  document.getElementById('scFeedback').className = 'feedback';
  document.getElementById('scNextBtn').classList.remove('show');

  const row = document.getElementById('scOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(word=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">🗨️</span> ${word}`;
    b.addEventListener('click', ()=> selectScWord(word, b));
    row.appendChild(b);
  });
}

function selectScWord(word, btnEl){
  if(scAnswered) return;
  scAnswered = true;
  const r = scRoundsData[scRound];
  const correct = word === r.answer;
  document.querySelectorAll('#scOptionsRow .option').forEach(b=> b.disabled = true);
  renderScPhrase(r, word);

  if(correct){
    btnEl.classList.add('correct');
    scScore++;
    document.getElementById('scFeedback').textContent = 'Isso aí!';
    document.getElementById('scFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#scOptionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.answer)) b.classList.add('correct');
    });
    document.getElementById('scFeedback').textContent = 'Quase! Era "' + r.answer + '".';
    document.getElementById('scFeedback').className = 'feedback bad';
  }
  document.getElementById('scNextBtn').classList.add('show');
}

document.getElementById('scNextBtn').addEventListener('click', ()=>{
  scRound++;
  if(scRound >= SC_ROUNDS){ finishSongComplete(); } else { loadScRound(); }
});

function finishSongComplete(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_cancao', {name, points: scScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = scScore >= 4 ? '🎉' : scScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + scScore + '</span> de ' + SC_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_cancao', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Complete a Canção!') : '';
  showScreen('result');
}

// ---------- rima rítmica ----------
const RH_ROUNDS = 5;
let rhScore = 0, rhRound = 0, rhRoundsData = [], rhAnswered = false;
const rhymeBank = [
  {word:'Gato', rhyme:'Sapato', decoys:['Cadeira','Janela']},
  {word:'Flor', rhyme:'Calor', decoys:['Mesa','Sapato']},
  {word:'Pão', rhyme:'Mão', decoys:['Gato','Flor']},
  {word:'Bola', rhyme:'Escola', decoys:['Janela','Calor']},
  {word:'Casa', rhyme:'Asa', decoys:['Mesa','Pão']},
];

function buildRhRounds(){
  rhRoundsData = shuffle(rhymeBank).map(item=> ({...item, options: shuffle([item.rhyme, ...item.decoys])}));
}

function startRhyme(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'rhyme';
  rhScore = 0; rhRound = 0;
  buildRhRounds();
  document.getElementById('rhRoundTotal').textContent = RH_ROUNDS;
  showScreen('rhyme');
  loadRhRound();
}

function loadRhRound(){
  rhAnswered = false;
  const r = rhRoundsData[rhRound];
  document.getElementById('rhRoundNum').textContent = rhRound + 1;
  document.getElementById('rhWord').textContent = r.word;
  document.getElementById('rhFeedback').textContent = '';
  document.getElementById('rhFeedback').className = 'feedback';
  document.getElementById('rhNextBtn').classList.remove('show');

  const row = document.getElementById('rhOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(word=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = word;
    b.addEventListener('click', ()=> selectRhWord(word, b));
    row.appendChild(b);
  });
}

function selectRhWord(word, btnEl){
  if(rhAnswered) return;
  rhAnswered = true;
  const r = rhRoundsData[rhRound];
  const correct = word === r.rhyme;
  document.querySelectorAll('#rhOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    rhScore++;
    document.getElementById('rhFeedback').textContent = 'Isso aí! Rima!';
    document.getElementById('rhFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#rhOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.rhyme) b.classList.add('correct');
    });
    document.getElementById('rhFeedback').textContent = 'Quase! Era "' + r.rhyme + '".';
    document.getElementById('rhFeedback').className = 'feedback bad';
  }
  document.getElementById('rhNextBtn').classList.add('show');
}

document.getElementById('rhNextBtn').addEventListener('click', ()=>{
  rhRound++;
  if(rhRound >= RH_ROUNDS){ finishRhyme(); } else { loadRhRound(); }
});

function finishRhyme(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_rima', {name, points: rhScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = rhScore >= 4 ? '🎉' : rhScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + rhScore + '</span> de ' + RH_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_rima', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Rima Rítmica!') : '';
  showScreen('result');
}

// ---------- qual palavra sumiu? ----------
const MW_ROUNDS = 5;
let mwScore = 0, mwRound = 0, mwRoundsData = [], mwAnswered = false;
const sentenceBank = [
  {full:'O gato subiu no telhado', blank:'telhado', options:['telhado','quintal','sofá']},
  {full:'A menina cantou uma música linda', blank:'música', options:['música','história','dança']},
  {full:'O sol brilha forte no céu', blank:'céu', options:['céu','mar','chão']},
  {full:'O cachorro correu atrás da bola', blank:'bola', options:['bola','gato','carro']},
  {full:'Nós vamos brincar no parque hoje', blank:'parque', options:['parque','quarto','jardim']},
];

function buildMwRounds(){
  mwRoundsData = shuffle(sentenceBank).map(item=> ({...item, options: shuffle(item.options.slice())}));
}

function startMissingWord(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'missingword';
  mwScore = 0; mwRound = 0;
  buildMwRounds();
  document.getElementById('mwRoundTotal').textContent = MW_ROUNDS;
  showScreen('missingword');
  loadMwRound();
}

function loadMwRound(){
  mwAnswered = false;
  const r = mwRoundsData[mwRound];
  document.getElementById('mwRoundNum').textContent = mwRound + 1;
  document.getElementById('mwStatus').textContent = 'Leia a frase com atenção…';
  document.getElementById('mwSentence').textContent = r.full;
  document.getElementById('mwPrompt').classList.remove('show');
  document.getElementById('mwOptionsRow').classList.remove('show');
  document.getElementById('mwFeedback').textContent = '';
  document.getElementById('mwFeedback').className = 'feedback';
  document.getElementById('mwNextBtn').classList.remove('show');

  setTimeout(()=>{
    document.getElementById('mwStatus').textContent = 'Qual palavra sumiu?';
    document.getElementById('mwSentence').textContent = r.full.replace(r.blank, '___');
    document.getElementById('mwPrompt').classList.add('show');

    const row = document.getElementById('mwOptionsRow');
    row.innerHTML = '';
    r.options.forEach(word=>{
      const b = document.createElement('button');
      b.className = 'option';
      b.textContent = word;
      b.addEventListener('click', ()=> selectMwWord(word, b));
      row.appendChild(b);
    });
    row.classList.add('show');
  }, 2200);
}

function selectMwWord(word, btnEl){
  if(mwAnswered) return;
  mwAnswered = true;
  const r = mwRoundsData[mwRound];
  const correct = word === r.blank;
  document.querySelectorAll('#mwOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    mwScore++;
    document.getElementById('mwFeedback').textContent = 'Isso aí!';
    document.getElementById('mwFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#mwOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.blank) b.classList.add('correct');
    });
    document.getElementById('mwFeedback').textContent = 'Quase! Era "' + r.blank + '".';
    document.getElementById('mwFeedback').className = 'feedback bad';
  }
  document.getElementById('mwNextBtn').classList.add('show');
}

document.getElementById('mwNextBtn').addEventListener('click', ()=>{
  mwRound++;
  if(mwRound >= MW_ROUNDS){ finishMissingWord(); } else { loadMwRound(); }
});

function finishMissingWord(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_palavrasumiu', {name, points: mwScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = mwScore >= 4 ? '🎉' : mwScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + mwScore + '</span> de ' + MW_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_palavrasumiu', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Qual Palavra Sumiu!') : '';
  showScreen('result');
}

// ---------- batalha das sílabas ----------
const SY_ROUNDS = 5;
let syScore = 0, syRound = 0, syRoundsData = [], syAnswered = false;
const syllableBank = [
  {word:'Gato', count:2},
  {word:'Boneca', count:3},
  {word:'Sol', count:1},
  {word:'Computador', count:4},
  {word:'Bola', count:2},
];

function buildSyRounds(){
  syRoundsData = shuffle(syllableBank).map(item=>{
    const pool = [item.count-1, item.count+1, item.count+2].filter(n=> n>=1 && n!==item.count);
    const decoys = shuffle(pool).slice(0,2);
    return {...item, options: shuffle([item.count, ...decoys])};
  });
}

function startSyllables(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'syllables';
  syScore = 0; syRound = 0;
  buildSyRounds();
  document.getElementById('syRoundTotal').textContent = SY_ROUNDS;
  showScreen('syllables');
  loadSyRound();
}

function loadSyRound(){
  syAnswered = false;
  const r = syRoundsData[syRound];
  document.getElementById('syRoundNum').textContent = syRound + 1;
  document.getElementById('syWord').textContent = r.word;
  document.getElementById('syFeedback').textContent = '';
  document.getElementById('syFeedback').className = 'feedback';
  document.getElementById('syNextBtn').classList.remove('show');

  const row = document.getElementById('syOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">👏</span> ${n}`;
    b.dataset.valor = n;
    b.addEventListener('click', ()=> selectSyOption(n, b));
    row.appendChild(b);
  });
}

function selectSyOption(n, btnEl){
  if(syAnswered) return;
  syAnswered = true;
  const r = syRoundsData[syRound];
  const correct = n === r.count;
  document.querySelectorAll('#syOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    syScore++;
    document.getElementById('syFeedback').textContent = 'Isso aí!';
    document.getElementById('syFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#syOptionsRow .option').forEach(b=>{
      if(b.dataset.valor === String(r.count)) b.classList.add('correct');
    });
    document.getElementById('syFeedback').textContent = 'Quase! Eram ' + r.count + ' sílabas.';
    document.getElementById('syFeedback').className = 'feedback bad';
  }
  document.getElementById('syNextBtn').classList.add('show');
}

document.getElementById('syNextBtn').addEventListener('click', ()=>{
  syRound++;
  if(syRound >= SY_ROUNDS){ finishSyllables(); } else { loadSyRound(); }
});

function finishSyllables(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_silabas', {name, points: syScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = syScore >= 4 ? '🎉' : syScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + syScore + '</span> de ' + SY_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_silabas', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Batalha das Sílabas!') : '';
  showScreen('result');
}

// ---------- história musical ----------
const ST_ROUNDS = 3;
let stRound = 0, stMistakes = 0, stNext = 0;
const storyBank = [
  {name:'O crescimento da árvore', steps:['🌱','🌿','🌳','🍎']},
  {name:'O dia', steps:['🌅','☀️','🌇','🌙']},
  {name:'A borboleta', steps:['🥚','🐛','🦋','🌸']},
];

function startStory(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'story';
  stRound = 0; stMistakes = 0;
  document.getElementById('stRoundTotal').textContent = ST_ROUNDS;
  document.getElementById('stMistakes').textContent = 0;
  showScreen('story');
  loadStRound();
}

function loadStRound(){
  stNext = 0;
  document.getElementById('stRoundNum').textContent = stRound + 1;
  const story = storyBank[stRound];
  document.getElementById('stStatus').textContent = story.name + ' — toque na ordem certa';

  const row = document.getElementById('stRow');
  row.classList.add('show');
  row.innerHTML = '';
  const order = story.steps.map((icon,i)=> ({icon, pos:i}));
  shuffle(order).forEach(step=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.style.width = '70px';
    b.style.textAlign = 'center';
    b.style.fontSize = '28px';
    b.textContent = step.icon;
    b.addEventListener('click', ()=> handleStClick(step.pos, b));
    row.appendChild(b);
  });
}

function handleStClick(pos, el){
  if(el.disabled) return;
  if(pos === stNext){
    el.classList.add('correct');
    el.disabled = true;
    stNext++;
    if(stNext === storyBank[stRound].steps.length){
      setTimeout(()=>{
        stRound++;
        if(stRound >= ST_ROUNDS) finishStory(); else loadStRound();
      }, 800);
    }
  } else {
    stMistakes++;
    document.getElementById('stMistakes').textContent = stMistakes;
    el.classList.add('wrong');
    setTimeout(()=> el.classList.remove('wrong'), 300);
  }
}

function finishStory(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_historia', {name, mistakes: stMistakes, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = stMistakes <= 2 ? '🎉' : stMistakes <= 5 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você organizou as histórias com <span>' + stMistakes + '</span> erro(s).';
  const ranked = bestByPlayer('sonata_scores_historia', 'mistakes', true);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de História Musical!') : '';
  showScreen('result');
}

// ---------- quem sou eu? ----------
const WA_ROUNDS = 5;
let waScore = 0, waRound = 0, waRoundsData = [], waAnswered = false;
const riddleBank = [
  {clue:'Tenho quatro patas, faço "au au" e sou o melhor amigo do homem.', answer:'Cachorro', decoys:['Gato','Passarinho']},
  {clue:'Sou redonda, você me chuta e eu rolo pra todo lado.', answer:'Bola', decoys:['Caixa','Estrela']},
  {clue:'Brilho no céu à noite e tenho várias pontas.', answer:'Estrela', decoys:['Lua','Sol']},
  {clue:'Tenho quatro rodas e ando rápido pelas ruas.', answer:'Carro', decoys:['Bicicleta','Avião']},
  {clue:'Sou amarelinho, tenho corda e boio na banheira.', answer:'Patinho de borracha', decoys:['Sabonete','Toalha']},
];

function buildWaRounds(){
  waRoundsData = shuffle(riddleBank).map(item=> ({...item, options: shuffle([item.answer, ...item.decoys])}));
}

function startWhoAmI(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'whoami';
  waScore = 0; waRound = 0;
  buildWaRounds();
  document.getElementById('waRoundTotal').textContent = WA_ROUNDS;
  showScreen('whoami');
  loadWaRound();
}

function loadWaRound(){
  waAnswered = false;
  const r = waRoundsData[waRound];
  document.getElementById('waRoundNum').textContent = waRound + 1;
  document.getElementById('waClue').textContent = r.clue;
  document.getElementById('waFeedback').textContent = '';
  document.getElementById('waFeedback').className = 'feedback';
  document.getElementById('waNextBtn').classList.remove('show');

  const row = document.getElementById('waOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(word=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = word;
    b.addEventListener('click', ()=> selectWaWord(word, b));
    row.appendChild(b);
  });
}

function selectWaWord(word, btnEl){
  if(waAnswered) return;
  waAnswered = true;
  const r = waRoundsData[waRound];
  const correct = word === r.answer;
  document.querySelectorAll('#waOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    waScore++;
    document.getElementById('waFeedback').textContent = 'Isso aí!';
    document.getElementById('waFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#waOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.answer) b.classList.add('correct');
    });
    document.getElementById('waFeedback').textContent = 'Quase! Era "' + r.answer + '".';
    document.getElementById('waFeedback').className = 'feedback bad';
  }
  document.getElementById('waNextBtn').classList.add('show');
}

document.getElementById('waNextBtn').addEventListener('click', ()=>{
  waRound++;
  if(waRound >= WA_ROUNDS){ finishWhoAmI(); } else { loadWaRound(); }
});

function finishWhoAmI(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_quemsoueu', {name, points: waScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = waScore >= 4 ? '🎉' : waScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + waScore + '</span> de ' + WA_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_quemsoueu', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Quem Sou Eu!') : '';
  showScreen('result');
}
