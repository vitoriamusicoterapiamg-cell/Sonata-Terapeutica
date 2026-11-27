// ---------- conte os ritmos ----------
const CR_ROUNDS = 5;
let crScore = 0, crRound = 0, crRoundsData = [], crAnswered = false;

function buildCrRounds(){
  crRoundsData = [];
  for(let i=0;i<CR_ROUNDS;i++){
    const count = 2 + Math.floor(Math.random()*6); // 2 a 7
    const distractorPool = [count-2, count-1, count+1, count+2].filter(n=> n>=1 && n!==count);
    const distractors = shuffle(distractorPool).slice(0,2);
    crRoundsData.push({count, options: shuffle([count, ...distractors])});
  }
}

function startCountRhythms(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'countrhythms';
  crScore = 0; crRound = 0;
  buildCrRounds();
  document.getElementById('crRoundTotal').textContent = CR_ROUNDS;
  showScreen('countrhythms');
  loadCrRound();
}

function loadCrRound(){
  crAnswered = false;
  const r = crRoundsData[crRound];
  document.getElementById('crRoundNum').textContent = crRound + 1;
  document.getElementById('crIcon').textContent = '🔊';
  document.getElementById('crPlayBtn').disabled = false;
  document.getElementById('crPlayBtn').textContent = '▶ Ouvir as batidas';
  document.getElementById('crPrompt').classList.remove('show');
  document.getElementById('crOptionsRow').classList.remove('show');
  document.getElementById('crFeedback').textContent = '';
  document.getElementById('crFeedback').className = 'feedback';
  document.getElementById('crNextBtn').classList.remove('show');

  const row = document.getElementById('crOptionsRow');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">🔢</span> ${n}`;
    b.dataset.valor = n;
    b.addEventListener('click', ()=> selectCrOption(n, b));
    row.appendChild(b);
  });
}

document.getElementById('crPlayBtn').addEventListener('click', function(){
  const r = crRoundsData[crRound];
  playBeatsSequence(r.count);
  document.getElementById('crIcon').textContent = '🥁';
  const alreadyRevealed = document.getElementById('crOptionsRow').classList.contains('show');
  this.textContent = '🔁 Ouvir de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('crPrompt').classList.add('show');
      document.getElementById('crOptionsRow').classList.add('show');
    }, r.count * 450 + 250);
  }
});

function selectCrOption(n, btnEl){
  if(crAnswered) return;
  crAnswered = true;
  const r = crRoundsData[crRound];
  const correct = n === r.count;
  document.querySelectorAll('#crOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    crScore++;
    document.getElementById('crFeedback').textContent = 'Isso aí! Eram ' + r.count + '.';
    document.getElementById('crFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#crOptionsRow .option').forEach(b=>{
      if(b.dataset.valor === String(r.count)) b.classList.add('correct');
    });
    document.getElementById('crFeedback').textContent = 'Quase! Eram ' + r.count + '.';
    document.getElementById('crFeedback').className = 'feedback bad';
  }
  document.getElementById('crNextBtn').classList.add('show');
}

document.getElementById('crNextBtn').addEventListener('click', ()=>{
  crRound++;
  if(crRound >= CR_ROUNDS){ finishCountRhythms(); } else { loadCrRound(); }
});

function finishCountRhythms(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_conteritmos', {name, points: crScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = crScore >= 4 ? '🎉' : crScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + crScore + '</span> de ' + CR_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_conteritmos', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Conte os Ritmos!') : '';
  showScreen('result');
}

// ---------- complete a sequência ----------
const NS_ROUNDS = 5;
let nsScore = 0, nsRound = 0, nsRoundsData = [], nsAnswered = false;

function buildNsRounds(){
  const patterns = [
    {start:2, step:2}, // 2,4,6,8
    {start:1, step:1}, // 1,2,3,4
    {start:5, step:5}, // 5,10,15,20
    {start:10, step:-2}, // 10,8,6,4
    {start:3, step:3}, // 3,6,9,12
  ];
  nsRoundsData = shuffle(patterns).map(p=>{
    const seq = [p.start, p.start+p.step, p.start+p.step*2];
    const answer = p.start + p.step*3;
    const distractorPool = [answer-2, answer-1, answer+1, answer+2].filter(n=> n>=0 && n!==answer);
    const distractors = shuffle(distractorPool).slice(0,2);
    return {seq, answer, options: shuffle([answer, ...distractors])};
  });
}

function startNumSequence(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'numsequence';
  nsScore = 0; nsRound = 0;
  buildNsRounds();
  document.getElementById('nsRoundTotal').textContent = NS_ROUNDS;
  showScreen('numsequence');
  loadNsRound();
}

function loadNsRound(){
  nsAnswered = false;
  const r = nsRoundsData[nsRound];
  document.getElementById('nsRoundNum').textContent = nsRound + 1;
  document.getElementById('nsSeq').textContent = r.seq.join(', ') + ', ?';
  document.getElementById('nsFeedback').textContent = '';
  document.getElementById('nsFeedback').className = 'feedback';
  document.getElementById('nsNextBtn').classList.remove('show');

  const row = document.getElementById('nsOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = n;
    b.addEventListener('click', ()=> selectNsOption(n, b));
    row.appendChild(b);
  });
}

function selectNsOption(n, btnEl){
  if(nsAnswered) return;
  nsAnswered = true;
  const r = nsRoundsData[nsRound];
  const correct = n === r.answer;
  document.querySelectorAll('#nsOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    nsScore++;
    document.getElementById('nsFeedback').textContent = 'Isso aí!';
    document.getElementById('nsFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#nsOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === String(r.answer)) b.classList.add('correct');
    });
    document.getElementById('nsFeedback').textContent = 'Quase! Era ' + r.answer + '.';
    document.getElementById('nsFeedback').className = 'feedback bad';
  }
  document.getElementById('nsNextBtn').classList.add('show');
}

document.getElementById('nsNextBtn').addEventListener('click', ()=>{
  nsRound++;
  if(nsRound >= NS_ROUNDS){ finishNumSequence(); } else { loadNsRound(); }
});

function finishNumSequence(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_sequencianum', {name, points: nsScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = nsScore >= 4 ? '🎉' : nsScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + nsScore + '</span> de ' + NS_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_sequencianum', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Complete a Sequência!') : '';
  showScreen('result');
}

// ---------- mais ou menos? ----------
const ML_ROUNDS = 5;
let mlScore = 0, mlRound = 0, mlRoundsData = [], mlAnswered = false;

function buildMlRounds(){
  mlRoundsData = [];
  for(let i=0;i<ML_ROUNDS;i++){
    let leftCount = 1 + Math.floor(Math.random()*5);
    let rightCount = 1 + Math.floor(Math.random()*5);
    while(rightCount === leftCount) rightCount = 1 + Math.floor(Math.random()*5);
    const askMore = Math.random() < 0.5;
    mlRoundsData.push({leftCount, rightCount, askMore});
  }
}

function startMoreLess(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'moreless';
  mlScore = 0; mlRound = 0;
  buildMlRounds();
  document.getElementById('mlRoundTotal').textContent = ML_ROUNDS;
  showScreen('moreless');
  loadMlRound();
}

function loadMlRound(){
  mlAnswered = false;
  const r = mlRoundsData[mlRound];
  document.getElementById('mlRoundNum').textContent = mlRound + 1;
  document.getElementById('mlQuestion').textContent = 'Qual lado tem ' + (r.askMore ? 'MAIS' : 'MENOS') + ' instrumentos?';
  document.getElementById('mlFeedback').textContent = '';
  document.getElementById('mlFeedback').className = 'feedback';
  document.getElementById('mlNextBtn').classList.remove('show');

  const colLeft = document.getElementById('mlColLeft');
  const colRight = document.getElementById('mlColRight');
  colLeft.innerHTML = ''; colRight.innerHTML = '';
  for(let i=0;i<r.leftCount;i++){
    const d = document.createElement('div');
    d.className = 'pair-item';
    d.innerHTML = '<span class="picon">🥁</span>';
    colLeft.appendChild(d);
  }
  for(let i=0;i<r.rightCount;i++){
    const d = document.createElement('div');
    d.className = 'pair-item';
    d.innerHTML = '<span class="picon">🎸</span>';
    colRight.appendChild(d);
  }
  colLeft.onclick = ()=> selectMlSide('left');
  colRight.onclick = ()=> selectMlSide('right');
}

function selectMlSide(side){
  if(mlAnswered) return;
  mlAnswered = true;
  const r = mlRoundsData[mlRound];
  const leftIsAnswer = r.askMore ? (r.leftCount > r.rightCount) : (r.leftCount < r.rightCount);
  const correctSide = leftIsAnswer ? 'left' : 'right';
  const correct = side === correctSide;

  document.getElementById(correctSide === 'left' ? 'mlColLeft' : 'mlColRight').style.background = 'rgba(30,122,76,0.15)';
  if(!correct){
    document.getElementById(side === 'left' ? 'mlColLeft' : 'mlColRight').style.background = 'rgba(194,59,46,0.15)';
  }

  if(correct){
    mlScore++;
    document.getElementById('mlFeedback').textContent = 'Isso aí!';
    document.getElementById('mlFeedback').className = 'feedback good';
  } else {
    document.getElementById('mlFeedback').textContent = 'Quase! Olha de novo os dois lados.';
    document.getElementById('mlFeedback').className = 'feedback bad';
  }
  document.getElementById('mlNextBtn').classList.add('show');
}

document.getElementById('mlNextBtn').addEventListener('click', ()=>{
  document.getElementById('mlColLeft').style.background = '';
  document.getElementById('mlColRight').style.background = '';
  mlRound++;
  if(mlRound >= ML_ROUNDS){ finishMoreLess(); } else { loadMlRound(); }
});

function finishMoreLess(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_maismenos', {name, points: mlScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = mlScore >= 4 ? '🎉' : mlScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + mlScore + '</span> de ' + ML_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_maismenos', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Mais ou Menos!') : '';
  showScreen('result');
}

// ---------- mercadinho musical ----------
const MK_ROUNDS = 5;
let mkScore = 0, mkRound = 0, mkRoundsData = [], mkAnswered = false;
const marketItems = [
  {icon:'🥁', name:'Tambor', price:2},
  {icon:'🎸', name:'Violão', price:3},
  {icon:'🎹', name:'Piano', price:5},
  {icon:'🎺', name:'Trompete', price:4},
  {icon:'🪈', name:'Flauta', price:3},
  {icon:'🔔', name:'Sino', price:1},
];

function buildMkRounds(){
  mkRoundsData = [];
  for(let i=0;i<MK_ROUNDS;i++){
    const picks = shuffle(marketItems).slice(0,2);
    const total = picks[0].price + picks[1].price;
    const distractorPool = [total-2, total-1, total+1, total+2].filter(n=> n>=1 && n!==total);
    const distractors = shuffle(distractorPool).slice(0,2);
    mkRoundsData.push({picks, total, options: shuffle([total, ...distractors])});
  }
}

function startMarket(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'market';
  mkScore = 0; mkRound = 0;
  buildMkRounds();
  document.getElementById('mkRoundTotal').textContent = MK_ROUNDS;
  showScreen('market');
  loadMkRound();
}

function loadMkRound(){
  mkAnswered = false;
  const r = mkRoundsData[mkRound];
  document.getElementById('mkRoundNum').textContent = mkRound + 1;
  document.getElementById('mkItems').innerHTML = r.picks[0].icon + ' R$' + r.picks[0].price + ' + ' + r.picks[1].icon + ' R$' + r.picks[1].price;
  document.getElementById('mkFeedback').textContent = '';
  document.getElementById('mkFeedback').className = 'feedback';
  document.getElementById('mkNextBtn').classList.remove('show');

  const row = document.getElementById('mkOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = 'R$' + n;
    b.addEventListener('click', ()=> selectMkOption(n, b));
    row.appendChild(b);
  });
}

function selectMkOption(n, btnEl){
  if(mkAnswered) return;
  mkAnswered = true;
  const r = mkRoundsData[mkRound];
  const correct = n === r.total;
  document.querySelectorAll('#mkOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    mkScore++;
    document.getElementById('mkFeedback').textContent = 'Isso aí!';
    document.getElementById('mkFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#mkOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === ('R$' + r.total)) b.classList.add('correct');
    });
    document.getElementById('mkFeedback').textContent = 'Quase! Era R$' + r.total + '.';
    document.getElementById('mkFeedback').className = 'feedback bad';
  }
  document.getElementById('mkNextBtn').classList.add('show');
}

document.getElementById('mkNextBtn').addEventListener('click', ()=>{
  mkRound++;
  if(mkRound >= MK_ROUNDS){ finishMarket(); } else { loadMkRound(); }
});

function finishMarket(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_mercado', {name, points: mkScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = mkScore >= 4 ? '🎉' : mkScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + mkScore + '</span> de ' + MK_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_mercado', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Mercadinho Musical!') : '';
  showScreen('result');
}

// ---------- formas em movimento ----------
const SH_ROUNDS = 5;
let shScore = 0, shRound = 0, shRoundsData = [], shAnswered = false;
const shapeBank = [
  {icon:'🔵', name:'Círculo'},
  {icon:'🔺', name:'Triângulo'},
  {icon:'🟦', name:'Quadrado'},
  {icon:'🔶', name:'Losango'},
  {icon:'⭐', name:'Estrela'},
];

function buildShRounds(){
  shRoundsData = shuffle(shapeBank).map(target=>{
    const decoys = shuffle(shapeBank.filter(s=> s.name !== target.name)).slice(0,2);
    return {target, options: shuffle([target, ...decoys])};
  });
}

function startShapes(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'shapes';
  shScore = 0; shRound = 0;
  buildShRounds();
  document.getElementById('shRoundTotal').textContent = SH_ROUNDS;
  showScreen('shapes');
  loadShRound();
}

function loadShRound(){
  shAnswered = false;
  const r = shRoundsData[shRound];
  document.getElementById('shRoundNum').textContent = shRound + 1;
  document.getElementById('shShape').textContent = r.target.icon;
  document.getElementById('shFeedback').textContent = '';
  document.getElementById('shFeedback').className = 'feedback';
  document.getElementById('shNextBtn').classList.remove('show');

  const row = document.getElementById('shOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(s=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = s.name;
    b.addEventListener('click', ()=> selectShOption(s, b));
    row.appendChild(b);
  });
}

function selectShOption(s, btnEl){
  if(shAnswered) return;
  shAnswered = true;
  const r = shRoundsData[shRound];
  const correct = s.name === r.target.name;
  document.querySelectorAll('#shOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    shScore++;
    document.getElementById('shFeedback').textContent = 'Isso aí!';
    document.getElementById('shFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#shOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.target.name) b.classList.add('correct');
    });
    document.getElementById('shFeedback').textContent = 'Quase! Era "' + r.target.name + '".';
    document.getElementById('shFeedback').className = 'feedback bad';
  }
  document.getElementById('shNextBtn').classList.add('show');
}

document.getElementById('shNextBtn').addEventListener('click', ()=>{
  shRound++;
  if(shRound >= SH_ROUNDS){ finishShapes(); } else { loadShRound(); }
});

function finishShapes(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_formas', {name, points: shScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = shScore >= 4 ? '🎉' : shScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + shScore + '</span> de ' + SH_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_formas', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Formas em Movimento!') : '';
  showScreen('result');
}

// ---------- desafio do compasso ----------
const CP_ROUNDS = 5;
let cpScore = 0, cpRound = 0, cpRoundsData = [], cpAnswered = false;

function buildCpRounds(){
  cpRoundsData = [];
  for(let i=0;i<CP_ROUNDS;i++){
    const groups = 2 + Math.floor(Math.random()*2); // 2 a 3 grupos
    const perGroup = 2 + Math.floor(Math.random()*3); // 2 a 4 por grupo
    const total = groups * perGroup;
    const distractorPool = [total-2, total-1, total+1, total+2].filter(n=> n>=1 && n!==total);
    const distractors = shuffle(distractorPool).slice(0,2);
    cpRoundsData.push({groups, perGroup, total, options: shuffle([total, ...distractors])});
  }
}

function startCompass(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'compass';
  cpScore = 0; cpRound = 0;
  buildCpRounds();
  document.getElementById('cpRoundTotal').textContent = CP_ROUNDS;
  showScreen('compass');
  loadCpRound();
}

function loadCpRound(){
  cpAnswered = false;
  const r = cpRoundsData[cpRound];
  document.getElementById('cpRoundNum').textContent = cpRound + 1;
  const groupStrs = [];
  for(let g=0; g<r.groups; g++){
    groupStrs.push('●'.repeat(r.perGroup));
  }
  document.getElementById('cpGroups').textContent = groupStrs.join('  |  ');
  document.getElementById('cpFeedback').textContent = '';
  document.getElementById('cpFeedback').className = 'feedback';
  document.getElementById('cpNextBtn').classList.remove('show');

  const row = document.getElementById('cpOptionsRow');
  row.classList.add('show');
  row.innerHTML = '';
  r.options.forEach(n=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = n;
    b.addEventListener('click', ()=> selectCpOption(n, b));
    row.appendChild(b);
  });
}

function selectCpOption(n, btnEl){
  if(cpAnswered) return;
  cpAnswered = true;
  const r = cpRoundsData[cpRound];
  const correct = n === r.total;
  document.querySelectorAll('#cpOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    cpScore++;
    document.getElementById('cpFeedback').textContent = 'Isso aí!';
    document.getElementById('cpFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#cpOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === String(r.total)) b.classList.add('correct');
    });
    document.getElementById('cpFeedback').textContent = 'Quase! Eram ' + r.total + '.';
    document.getElementById('cpFeedback').className = 'feedback bad';
  }
  document.getElementById('cpNextBtn').classList.add('show');
}

document.getElementById('cpNextBtn').addEventListener('click', ()=>{
  cpRound++;
  if(cpRound >= CP_ROUNDS){ finishCompass(); } else { loadCpRound(); }
});

function finishCompass(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_compasso', {name, points: cpScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = cpScore >= 4 ? '🎉' : cpScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + cpScore + '</span> de ' + CP_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_compasso', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Desafio do Compasso!') : '';
  showScreen('result');
}
