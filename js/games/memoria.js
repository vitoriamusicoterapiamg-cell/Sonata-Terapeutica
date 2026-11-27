// ---------- repita a sequência (memória visual) ----------
const objItems = [
  {icon:'🍎', name:'Maçã'},
  {icon:'⭐', name:'Estrela'},
  {icon:'🐶', name:'Cachorro'},
  {icon:'🚗', name:'Carro'},
];
const objEls = [];
let seqSequence = [];
let seqPlayerStep = 0;
let seqLocked = true;
let seqCompletedRounds = 0;

function playTick(){
  try{ playBloco(getCtx(), getCtx().currentTime, false); }catch(e){}
}

function buildObjGrid(){
  const grid = document.getElementById('objGrid');
  grid.innerHTML = '';
  objEls.length = 0;
  objItems.forEach((item, i)=>{
    const b = document.createElement('button');
    b.className = 'obj-card';
    b.innerHTML = `<span>${item.icon}</span><span class="oname">${item.name}</span>`;
    b.addEventListener('click', ()=> handleSeqClick(i));
    grid.appendChild(b);
    objEls.push(b);
  });
}

function updateSeqDisplay(){
  document.getElementById('seqLevel').textContent = seqSequence.length;
  document.getElementById('seqBest').textContent = seqCompletedRounds;
}

function startSequence(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'sequence';
  seqSequence = []; seqCompletedRounds = 0;
  document.getElementById('seqFeedback').textContent = '';
  document.getElementById('seqFeedback').className = 'feedback';
  buildObjGrid();
  showScreen('sequence');
  nextSeqRound();
}

function nextSeqRound(){
  seqSequence.push(Math.floor(Math.random()*objItems.length));
  seqPlayerStep = 0;
  updateSeqDisplay();
  playObjSequence();
}

function playObjSequence(){
  seqLocked = true;
  document.getElementById('seqStatus').textContent = 'Observe a sequência…';
  seqSequence.forEach((idx, i)=>{
    setTimeout(()=>{
      playTick();
      objEls[idx].classList.add('active');
      setTimeout(()=> objEls[idx].classList.remove('active'), 400);
    }, i * 600);
  });
  setTimeout(()=>{
    seqLocked = false;
    document.getElementById('seqStatus').textContent = 'Sua vez! Repita a sequência';
  }, seqSequence.length * 600 + 150);
}

function handleSeqClick(idx){
  if(seqLocked) return;
  playTick();
  objEls[idx].classList.add('active');
  setTimeout(()=> objEls[idx].classList.remove('active'), 250);

  if(idx === seqSequence[seqPlayerStep]){
    seqPlayerStep++;
    if(seqPlayerStep === seqSequence.length){
      seqCompletedRounds++;
      updateSeqDisplay();
      seqLocked = true;
      document.getElementById('seqFeedback').textContent = 'Isso aí! Próxima rodada…';
      document.getElementById('seqFeedback').className = 'feedback good';
      setTimeout(nextSeqRound, 900);
    }
  } else {
    seqLocked = true;
    objEls[idx].classList.add('wrong');
    document.getElementById('seqFeedback').textContent = 'Quase! Vamos ver de novo.';
    document.getElementById('seqFeedback').className = 'feedback bad';
    setTimeout(()=>{
      objEls[idx].classList.remove('wrong');
      document.getElementById('seqFeedback').textContent = '';
      document.getElementById('seqFeedback').className = 'feedback';
      seqPlayerStep = 0;
      playObjSequence();
    }, 1000);
  }
}

document.getElementById('seqStopBtn').addEventListener('click', finishSequence);

function finishSequence(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_sequencia', {name, level: seqCompletedRounds, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Terminou!';
  document.getElementById('resultEmoji').textContent = seqCompletedRounds >= 6 ? '🎉' : seqCompletedRounds >= 3 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você completou <span>' + seqCompletedRounds + '</span> rodada(s) de "Repita a sequência".';
  const ranked = bestByPlayer('sonata_scores_sequencia', 'level', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Repita a Sequência!') : '';
  showScreen('result');
}

// ---------- conte as batidas ----------
const BEA_ROUNDS = 5;
let beaScore = 0, beaRound = 0, beaRounds = [], beaAnswered = false;

function playBeatsSequence(n){
  try{
    const ctx = getCtx();
    if(ctx.state === 'suspended') ctx.resume();
    for(let i=0;i<n;i++){
      instrumentSynth['Tambor'](ctx, ctx.currentTime + i*0.45);
    }
  }catch(e){ /* audio unsupported, ignore */ }
}

function buildBeaRounds(){
  beaRounds = [];
  for(let i=0;i<BEA_ROUNDS;i++){
    const count = 3 + Math.floor(Math.random()*5); // 3 a 7
    const distractorPool = [count-2, count-1, count+1, count+2].filter(n=> n>=2 && n!==count);
    const distractors = shuffle(distractorPool).slice(0,2);
    beaRounds.push({count, options: shuffle([count, ...distractors])});
  }
}

function startBeats(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'beats';
  beaScore = 0; beaRound = 0;
  buildBeaRounds();
  document.getElementById('beaRoundTotal').textContent = BEA_ROUNDS;
  showScreen('beats');
  loadBeaRound();
}

function loadBeaRound(){
  beaAnswered = false;
  const r = beaRounds[beaRound];
  document.getElementById('beaRoundNum').textContent = beaRound + 1;
  document.getElementById('beaIcon').textContent = '🔊';
  document.getElementById('beaPlayBtn').disabled = false;
  document.getElementById('beaPlayBtn').textContent = '▶ Ouvir as batidas';
  document.getElementById('beaPrompt').classList.remove('show');
  document.getElementById('beaOptionsRow').classList.remove('show');
  document.getElementById('beaFeedback').textContent = '';
  document.getElementById('beaFeedback').className = 'feedback';
  document.getElementById('beaNextBtn').classList.remove('show');

  const row = document.getElementById('beaOptionsRow');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">🥁</span> ${n}`;
    b.dataset.valor = n;
    b.addEventListener('click', ()=> selectBeaOption(n, b));
    row.appendChild(b);
  });
}

document.getElementById('beaPlayBtn').addEventListener('click', function(){
  const r = beaRounds[beaRound];
  playBeatsSequence(r.count);
  document.getElementById('beaIcon').textContent = '🥁';
  const alreadyRevealed = document.getElementById('beaOptionsRow').classList.contains('show');
  this.textContent = '🔁 Ouvir de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('beaPrompt').classList.add('show');
      document.getElementById('beaOptionsRow').classList.add('show');
    }, r.count * 450 + 250);
  }
});

function selectBeaOption(n, btnEl){
  if(beaAnswered) return;
  beaAnswered = true;
  const r = beaRounds[beaRound];
  const correct = n === r.count;
  document.querySelectorAll('#beaOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    beaScore++;
    document.getElementById('beaFeedback').textContent = 'Isso aí! Eram ' + r.count + ' batidas.';
    document.getElementById('beaFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#beaOptionsRow .option').forEach(b=>{
      if(b.dataset.valor === String(r.count)) b.classList.add('correct');
    });
    document.getElementById('beaFeedback').textContent = 'Quase! Eram ' + r.count + ' batidas.';
    document.getElementById('beaFeedback').className = 'feedback bad';
  }
  document.getElementById('beaNextBtn').classList.add('show');
}

document.getElementById('beaNextBtn').addEventListener('click', ()=>{
  beaRound++;
  if(beaRound >= BEA_ROUNDS){
    finishBeats();
  } else {
    loadBeaRound();
  }
});

function finishBeats(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_batidas', {name, points: beaScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = beaScore >= 4 ? '🎉' : beaScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + beaScore + '</span> de ' + BEA_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_batidas', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Conte as Batidas!') : '';
  showScreen('result');
}

// ---------- o que sumiu? ----------
const MIS_ROUNDS = 5;
let misScore = 0, misRound = 0, misRounds = [], misAnswered = false;

function buildMisRounds(){
  misRounds = [];
  for(let i=0;i<MIS_ROUNDS;i++){
    const shown = shuffle(instruments).slice(0,4);
    const target = shown[Math.floor(Math.random()*shown.length)];
    misRounds.push({shown, target});
  }
}

function startMissing(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'missing';
  misScore = 0; misRound = 0;
  buildMisRounds();
  document.getElementById('misRoundTotal').textContent = MIS_ROUNDS;
  showScreen('missing');
  loadMisRound();
}

function loadMisRound(){
  misAnswered = false;
  const r = misRounds[misRound];
  document.getElementById('misRoundNum').textContent = misRound + 1;
  document.getElementById('misStatus').textContent = 'Observe os instrumentos…';
  document.getElementById('misPrompt').classList.remove('show');
  document.getElementById('misOptionsRow').classList.remove('show');
  document.getElementById('misFeedback').textContent = '';
  document.getElementById('misFeedback').className = 'feedback';
  document.getElementById('misNextBtn').classList.remove('show');

  const preview = document.getElementById('misPreview');
  preview.innerHTML = '';
  r.shown.forEach(inst=>{
    const c = document.createElement('div');
    c.className = 'mem-card';
    c.innerHTML = `<span>${inst.icon}</span>`;
    preview.appendChild(c);
  });

  setTimeout(()=>{
    const cards = preview.querySelectorAll('.mem-card');
    r.shown.forEach((inst, i)=>{
      if(inst.name === r.target.name){
        cards[i].innerHTML = '<span class="back-face">❓</span>';
      }
    });
    document.getElementById('misStatus').textContent = 'Qual instrumento sumiu?';
    document.getElementById('misPrompt').classList.add('show');

    const row = document.getElementById('misOptionsRow');
    row.innerHTML = '';
    shuffle(r.shown).forEach(inst=>{
      const b = document.createElement('button');
      b.className = 'option';
      b.innerHTML = `<span class="oicon">${inst.icon}</span> ${inst.name}`;
      b.addEventListener('click', ()=> selectMisOption(inst, b));
      row.appendChild(b);
    });
    row.classList.add('show');
  }, 2200);
}

function selectMisOption(inst, btnEl){
  if(misAnswered) return;
  misAnswered = true;
  const r = misRounds[misRound];
  const correct = inst.name === r.target.name;
  document.querySelectorAll('#misOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    misScore++;
    document.getElementById('misFeedback').textContent = 'Isso aí! Era o ' + r.target.name + '.';
    document.getElementById('misFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#misOptionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.target.name)) b.classList.add('correct');
    });
    document.getElementById('misFeedback').textContent = 'Quase! Era o ' + r.target.name + '.';
    document.getElementById('misFeedback').className = 'feedback bad';
  }
  document.getElementById('misNextBtn').classList.add('show');
}

document.getElementById('misNextBtn').addEventListener('click', ()=>{
  misRound++;
  if(misRound >= MIS_ROUNDS){
    finishMissing();
  } else {
    loadMisRound();
  }
});

function finishMissing(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_sumiu', {name, points: misScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = misScore >= 4 ? '🎉' : misScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + misScore + '</span> de ' + MIS_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_sumiu', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de O Que Sumiu!') : '';
  showScreen('result');
}

// ---------- onde está? ----------
// Os instrumentos aparecem numa grade por alguns segundos e depois se viram.
// A criança precisa lembrar em que lugar estava o instrumento pedido.
const OE_ROUNDS = 5;
const OE_TAMANHOS = [4, 6, 6, 8, 9];   // quantas cartas em cada rodada
let oeScore = 0, oeRound = 0, oeCartas = [], oeAlvo = 0, oeAnswered = true, oeVez = 0;

function startOndeEsta(){
  if(!exigirNome()) return;
  oeVez++;
  oeScore = 0; oeRound = 0;
  document.getElementById('oeRoundTotal').textContent = OE_ROUNDS;
  showScreen('ondeesta');
  loadOeRound();
}

function loadOeRound(){
  oeAnswered = true;
  const n = OE_TAMANHOS[oeRound];
  oeCartas = shuffle(instrumentosVisuais).slice(0, n);
  oeAlvo = Math.floor(Math.random() * n);
  document.getElementById('oeRoundNum').textContent = oeRound + 1;
  document.getElementById('oeStatus').textContent = 'Observe onde está cada instrumento…';
  document.getElementById('oeFeedback').textContent = '';
  document.getElementById('oeFeedback').className = 'feedback';
  document.getElementById('oeNextBtn').classList.remove('show');

  const grid = document.getElementById('oeGrid');
  grid.style.gridTemplateColumns = 'repeat(' + (n === 4 ? 2 : n === 9 || n === 6 ? 3 : 4) + ',1fr)';
  grid.innerHTML = '';
  oeCartas.forEach((inst, i)=>{
    const b = document.createElement('button');
    b.className = 'mem-card';
    b.innerHTML = `<span>${inst.icon}</span>`;
    b.disabled = true;
    b.addEventListener('click', ()=> selectOe(i, b));
    grid.appendChild(b);
  });

  const tempo = 2000 + n * 350;
  const vez = ++oeVez;   // ignora o temporizador se o jogo foi reiniciado nesse meio-tempo
  setTimeout(()=>{
    if(vez !== oeVez) return;
    grid.querySelectorAll('.mem-card').forEach(c=>{ c.innerHTML = '<span class="back-face">🎵</span>'; c.disabled = false; });
    const alvo = oeCartas[oeAlvo];
    document.getElementById('oeStatus').textContent = 'Onde estava o ' + alvo.icon + ' ' + alvo.name + '?';
    somDoInstrumento(alvo);
    oeAnswered = false;
  }, tempo);
}

function selectOe(i, el){
  if(oeAnswered) return;
  oeAnswered = true;
  const cards = document.querySelectorAll('#oeGrid .mem-card');
  cards.forEach((c, k)=>{ c.innerHTML = `<span>${oeCartas[k].icon}</span>`; c.disabled = true; });
  const alvo = oeCartas[oeAlvo];
  if(i === oeAlvo){
    oeScore++;
    el.classList.add('matched');
    somDoInstrumento(alvo);
    document.getElementById('oeFeedback').textContent = 'Isso! O ' + alvo.name + ' estava aí.';
    document.getElementById('oeFeedback').className = 'feedback good';
  } else {
    el.classList.add('wrong-flash');
    cards[oeAlvo].classList.add('matched');
    document.getElementById('oeFeedback').textContent = 'Quase! O ' + alvo.name + ' estava no lugar verde.';
    document.getElementById('oeFeedback').className = 'feedback bad';
  }
  document.getElementById('oeNextBtn').classList.add('show');
}

document.getElementById('oeNextBtn').addEventListener('click', ()=>{
  oeRound++;
  if(oeRound >= OE_ROUNDS) finishOndeEsta(); else loadOeRound();
});

function finishOndeEsta(){
  mostrarResultado({
    chave:'sonata_scores_ondeesta', campo:'points', valor:oeScore, menorMelhor:false,
    emoji: oeScore >= 4 ? '🎉' : oeScore >= 2 ? '🙂' : '💪',
    texto:'Você acertou <span>' + oeScore + '</span> de ' + OE_ROUNDS + ' rodadas.',
    nomeJogo:'Onde Está',
  });
}

// ---------- o que mudou? ----------
// Uma fileira de instrumentos aparece, some por um instante e volta com um deles trocado.
const OM_ROUNDS = 5;
const OM_TAMANHOS = [3, 4, 4, 5, 6];
let omScore = 0, omRound = 0, omAntes = [], omDepois = [], omTrocado = 0, omAnswered = true, omVez = 0;

function startOQueMudou(){
  if(!exigirNome()) return;
  omScore = 0; omRound = 0;
  document.getElementById('omRoundTotal').textContent = OM_ROUNDS;
  showScreen('oquemudou');
  loadOmRound();
}

function desenharOm(lista, cobrir){
  const grid = document.getElementById('omGrid');
  grid.style.gridTemplateColumns = 'repeat(' + Math.min(lista.length, 3) + ',1fr)';
  grid.innerHTML = '';
  lista.forEach((inst, i)=>{
    const b = document.createElement('button');
    b.className = 'mem-card';
    b.innerHTML = cobrir ? '<span class="back-face">🎵</span>' : `<span>${inst.icon}</span>`;
    b.disabled = cobrir;
    b.addEventListener('click', ()=> selectOm(i, b));
    grid.appendChild(b);
  });
}

function loadOmRound(){
  omAnswered = true;
  const n = OM_TAMANHOS[omRound];
  const sorteio = shuffle(instrumentosVisuais);
  omAntes = sorteio.slice(0, n);
  omTrocado = Math.floor(Math.random() * n);
  omDepois = omAntes.slice();
  omDepois[omTrocado] = sorteio[n];   // um instrumento que não estava na fileira
  document.getElementById('omRoundNum').textContent = omRound + 1;
  document.getElementById('omStatus').textContent = 'Observe bem…';
  document.getElementById('omFeedback').textContent = '';
  document.getElementById('omFeedback').className = 'feedback';
  document.getElementById('omNextBtn').classList.remove('show');
  desenharOm(omAntes, false);
  document.querySelectorAll('#omGrid .mem-card').forEach(c=> c.disabled = true);

  const vez = ++omVez;
  setTimeout(()=>{
    if(vez !== omVez) return;
    document.getElementById('omStatus').textContent = 'Feche os olhos…';
    desenharOm(omAntes, true);
    setTimeout(()=>{
      if(vez !== omVez) return;
      desenharOm(omDepois, false);
      document.getElementById('omStatus').textContent = 'Qual instrumento mudou?';
      omAnswered = false;
    }, 1200);
  }, 2500 + n * 400);
}

function selectOm(i, el){
  if(omAnswered) return;
  omAnswered = true;
  const cards = document.querySelectorAll('#omGrid .mem-card');
  cards.forEach(c=> c.disabled = true);
  const antes = omAntes[omTrocado], depois = omDepois[omTrocado];
  if(i === omTrocado){
    omScore++;
    el.classList.add('matched');
    document.getElementById('omFeedback').textContent = 'Isso! O ' + antes.name + ' virou ' + depois.name + '.';
    document.getElementById('omFeedback').className = 'feedback good';
  } else {
    el.classList.add('wrong-flash');
    cards[omTrocado].classList.add('matched');
    document.getElementById('omFeedback').textContent = 'Quase! No lugar verde tinha ' + antes.icon + ' ' + antes.name + '.';
    document.getElementById('omFeedback').className = 'feedback bad';
  }
  document.getElementById('omNextBtn').classList.add('show');
}

document.getElementById('omNextBtn').addEventListener('click', ()=>{
  omRound++;
  if(omRound >= OM_ROUNDS) finishOQueMudou(); else loadOmRound();
});

function finishOQueMudou(){
  mostrarResultado({
    chave:'sonata_scores_oquemudou', campo:'points', valor:omScore, menorMelhor:false,
    emoji: omScore >= 4 ? '🎉' : omScore >= 2 ? '🙂' : '💪',
    texto:'Você acertou <span>' + omScore + '</span> de ' + OM_ROUNDS + ' rodadas.',
    nomeJogo:'O Que Mudou',
  });
}
