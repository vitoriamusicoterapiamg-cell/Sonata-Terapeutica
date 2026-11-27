// ---------- como estou me sentindo? ----------
const FS_ROUNDS = 5;
let fsScore = 0, fsRound = 0, fsRoundsData = [], fsAnswered = false;
const emotionPool = [
  {icon:'😊', name:'Feliz'},
  {icon:'😢', name:'Triste'},
  {icon:'😠', name:'Com raiva'},
  {icon:'😨', name:'Com medo'},
  {icon:'😌', name:'Calmo(a)'},
  {icon:'😲', name:'Surpreso(a)'},
];
const scenarioBank = [
  {text:'Você ganhou de presente o brinquedo que mais queria.', answer:'Feliz'},
  {text:'Seu brinquedo favorito quebrou sem querer.', answer:'Triste'},
  {text:'Alguém furou sua fila sem pedir licença.', answer:'Com raiva'},
  {text:'Você ouviu um barulho bem alto e inesperado no escuro.', answer:'Com medo'},
  {text:'Você está deitado, ouvindo uma música calma antes de dormir.', answer:'Calmo(a)'},
];

function emotionByName(n){ return emotionPool.find(e=> e.name === n); }

function buildFsRounds(){
  fsRoundsData = shuffle(scenarioBank).map(sc=>{
    const answerEmotion = emotionByName(sc.answer);
    const decoys = shuffle(emotionPool.filter(e=> e.name !== sc.answer)).slice(0,2);
    return {text: sc.text, answer: sc.answer, options: shuffle([answerEmotion, ...decoys])};
  });
}

function startFeelScenario(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'feelscenario';
  fsScore = 0; fsRound = 0;
  buildFsRounds();
  document.getElementById('fsRoundTotal').textContent = FS_ROUNDS;
  showScreen('feelscenario');
  loadFsRound();
}

function loadFsRound(){
  fsAnswered = false;
  const r = fsRoundsData[fsRound];
  document.getElementById('fsRoundNum').textContent = fsRound + 1;
  document.getElementById('fsScenario').textContent = r.text;
  document.getElementById('fsFeedback').textContent = '';
  document.getElementById('fsFeedback').className = 'feedback';
  document.getElementById('fsNextBtn').classList.remove('show');

  const row = document.getElementById('fsOptionsRow');
  row.innerHTML = '';
  row.classList.add('show');
  r.options.forEach(em=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.innerHTML = `<span class="oicon">${em.icon}</span> ${em.name}`;
    b.addEventListener('click', ()=> selectFsOption(em, b));
    row.appendChild(b);
  });
}

function selectFsOption(em, btnEl){
  if(fsAnswered) return;
  fsAnswered = true;
  const r = fsRoundsData[fsRound];
  const correct = em.name === r.answer;
  document.querySelectorAll('#fsOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    fsScore++;
    document.getElementById('fsFeedback').textContent = 'Isso aí!';
    document.getElementById('fsFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#fsOptionsRow .option').forEach(b=>{
      if(b.textContent.trim().includes(r.answer)) b.classList.add('correct');
    });
    document.getElementById('fsFeedback').textContent = 'Quase! Era "' + r.answer + '".';
    document.getElementById('fsFeedback').className = 'feedback bad';
  }
  document.getElementById('fsNextBtn').classList.add('show');
}

document.getElementById('fsNextBtn').addEventListener('click', ()=>{
  fsRound++;
  if(fsRound >= FS_ROUNDS){ finishFeelScenario(); } else { loadFsRound(); }
});

function finishFeelScenario(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_sentindo', {name, points: fsScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = fsScore >= 4 ? '🎉' : fsScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + fsScore + '</span> de ' + FS_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_sentindo', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Como Estou Me Sentindo!') : '';
  showScreen('result');
}

// ---------- qual é essa emoção? ----------
const FF_ROUNDS = 5;
let ffScore = 0, ffRound = 0, ffRoundsData = [], ffAnswered = false;

function buildFfRounds(){
  ffRoundsData = shuffle(emotionPool).slice(0,FF_ROUNDS).map(target=>{
    const decoys = shuffle(emotionPool.filter(e=> e.name !== target.name)).slice(0,2);
    return {target, options: shuffle([target, ...decoys])};
  });
}

function startFeelFace(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'feelface';
  ffScore = 0; ffRound = 0;
  buildFfRounds();
  document.getElementById('ffRoundTotal').textContent = FF_ROUNDS;
  showScreen('feelface');
  loadFfRound();
}

function loadFfRound(){
  ffAnswered = false;
  const r = ffRoundsData[ffRound];
  document.getElementById('ffRoundNum').textContent = ffRound + 1;
  document.getElementById('ffFace').textContent = r.target.icon;
  document.getElementById('ffFeedback').textContent = '';
  document.getElementById('ffFeedback').className = 'feedback';
  document.getElementById('ffNextBtn').classList.remove('show');

  const row = document.getElementById('ffOptionsRow');
  row.innerHTML = '';
  row.classList.add('show');
  r.options.forEach(em=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = em.name;
    b.addEventListener('click', ()=> selectFfOption(em, b));
    row.appendChild(b);
  });
}

function selectFfOption(em, btnEl){
  if(ffAnswered) return;
  ffAnswered = true;
  const r = ffRoundsData[ffRound];
  const correct = em.name === r.target.name;
  document.querySelectorAll('#ffOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    ffScore++;
    document.getElementById('ffFeedback').textContent = 'Isso aí!';
    document.getElementById('ffFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#ffOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.target.name) b.classList.add('correct');
    });
    document.getElementById('ffFeedback').textContent = 'Quase! Era "' + r.target.name + '".';
    document.getElementById('ffFeedback').className = 'feedback bad';
  }
  document.getElementById('ffNextBtn').classList.add('show');
}

document.getElementById('ffNextBtn').addEventListener('click', ()=>{
  ffRound++;
  if(ffRound >= FF_ROUNDS){ finishFeelFace(); } else { loadFfRound(); }
});

function finishFeelFace(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_emocaoface', {name, points: ffScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = ffScore >= 4 ? '🎉' : ffScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + ffScore + '</span> de ' + FF_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_emocaoface', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Qual É Essa Emoção!') : '';
  showScreen('result');
}

// ---------- som ou emoção? ----------
const FD_ROUNDS = 5;
let fdScore = 0, fdRound = 0, fdRoundsData = [], fdAnswered = false;
const moodOptions = ['Alegre', 'Triste', 'Calmo(a)', 'Agitado(a)'];

function playMoodSound(mood){
  try{
    const ctx = getCtx();
    const t0 = ctx.currentTime;
    if(mood === 'Alegre'){
      // arpejo maior saltitante no xilofone
      if(tocarFrase('xilofone', [['C5',0],['E5',0.13],['G5',0.26],['C6',0.39],['G5',0.6],['C6',0.73]], {quando: t0, volume: 0.8})) return;
      [523, 659, 784, 1047].forEach((f,i)=> sintTom(ctx, t0+i*0.13, f, 0.25, 'triangle', 0.22));
    } else if(mood === 'Triste'){
      // linha descendente lenta no violoncelo
      if(tocarFrase('violoncelo', [['G3',0,0.5],['F3',0.55,0.5],['D3',1.1,0.5],['C3',1.65,0.9]], {quando: t0, volume: 0.9})) return;
      [392, 349, 294, 262].forEach((f,i)=> sintTom(ctx, t0+i*0.4, f, 0.5, 'sine', 0.18));
    } else if(mood === 'Calmo(a)'){
      // harpa suave, devagar
      if(tocarFrase('harpa', [['C4',0],['G4',0.45],['E4',0.9],['C5',1.35]], {quando: t0, volume: 0.7})) return;
      sintTom(ctx, t0, 330, 1.5, 'sine', 0.15);
    } else { // Agitado(a)
      const notas = ['C5','Gb5','Eb5','A5','C5','Gb5','Eb5','C6','A5','Eb5'];
      if(tocarFrase('xilofone', notas.map((n,i)=> [n, i*0.08]), {quando: t0, volume: 0.8})) return;
      [400,600,350,700,450,650,380,720].forEach((f,i)=> sintTom(ctx, t0+i*0.09, f, 0.08, 'sawtooth', 0.2));
    }
  }catch(e){ /* áudio indisponível */ }
}

function buildFdRounds(){
  // São 4 emoções e FD_ROUNDS rodadas: depois de usar todas, sorteia de novo,
  // sem repetir a emoção da rodada anterior.
  const sequencia = [];
  while(sequencia.length < FD_ROUNDS){
    shuffle(moodOptions).forEach(m=>{
      if(sequencia.length < FD_ROUNDS && m !== sequencia[sequencia.length - 1]) sequencia.push(m);
    });
  }
  fdRoundsData = sequencia.map(mood=> ({mood, options: shuffle(moodOptions)}));
}

function startFeelSound(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'feelsound';
  fdScore = 0; fdRound = 0;
  buildFdRounds();
  document.getElementById('fdRoundTotal').textContent = FD_ROUNDS;
  showScreen('feelsound');
  loadFdRound();
}

function loadFdRound(){
  fdAnswered = false;
  const r = fdRoundsData[fdRound];
  document.getElementById('fdRoundNum').textContent = fdRound + 1;
  document.getElementById('fdIcon').textContent = '🔊';
  document.getElementById('fdPlayBtn').disabled = false;
  document.getElementById('fdPlayBtn').textContent = '▶ Tocar som';
  document.getElementById('fdPrompt').classList.remove('show');
  document.getElementById('fdOptionsRow').classList.remove('show');
  document.getElementById('fdFeedback').textContent = '';
  document.getElementById('fdFeedback').className = 'feedback';
  document.getElementById('fdNextBtn').classList.remove('show');

  const row = document.getElementById('fdOptionsRow');
  row.innerHTML = '';
  r.options.forEach(mood=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = mood;
    b.addEventListener('click', ()=> selectFdOption(mood, b));
    row.appendChild(b);
  });
}

document.getElementById('fdPlayBtn').addEventListener('click', function(){
  const r = fdRoundsData[fdRound];
  playMoodSound(r.mood);
  document.getElementById('fdIcon').textContent = '🎶';
  const alreadyRevealed = document.getElementById('fdOptionsRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('fdPrompt').classList.add('show');
      document.getElementById('fdOptionsRow').classList.add('show');
    }, 1000);
  }
});

function selectFdOption(mood, btnEl){
  if(fdAnswered) return;
  fdAnswered = true;
  const r = fdRoundsData[fdRound];
  const correct = mood === r.mood;
  document.querySelectorAll('#fdOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    fdScore++;
    document.getElementById('fdFeedback').textContent = 'Isso aí!';
    document.getElementById('fdFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    document.querySelectorAll('#fdOptionsRow .option').forEach(b=>{
      if(b.textContent.trim() === r.mood) b.classList.add('correct');
    });
    document.getElementById('fdFeedback').textContent = 'Quase! Era "' + r.mood + '".';
    document.getElementById('fdFeedback').className = 'feedback bad';
  }
  document.getElementById('fdNextBtn').classList.add('show');
}

document.getElementById('fdNextBtn').addEventListener('click', ()=>{
  fdRound++;
  if(fdRound >= FD_ROUNDS){ finishFeelSound(); } else { loadFdRound(); }
});

function finishFeelSound(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_somemocao', {name, points: fdScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = fdScore >= 4 ? '🎉' : fdScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + fdScore + '</span> de ' + FD_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_somemocao', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Som ou Emoção!') : '';
  showScreen('result');
}

// ---------- termômetro de sentimentos (sem pontuação) ----------
const THERM_PROMPTS = [
  {label:'feliz', text:'O quanto você está se sentindo feliz agora?'},
  {label:'calmo(a)', text:'O quanto você está se sentindo calmo(a) agora?'},
  {label:'cansado(a)', text:'O quanto você está se sentindo cansado(a) agora?'},
];
const THERM_EMOJIS = ['😢','😕','😐','🙂','😄'];
let thRound = 0;

function startThermometer(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'thermometer';
  thRound = 0;
  document.getElementById('thRoundTotal').textContent = THERM_PROMPTS.length;
  showScreen('thermometer');
  loadThRound();
}

function loadThRound(){
  const r = THERM_PROMPTS[thRound];
  document.getElementById('thRoundNum').textContent = thRound + 1;
  document.getElementById('thPrompt').textContent = r.text;
  const slider = document.getElementById('thSlider');
  slider.value = 3;
  document.getElementById('thEmoji').textContent = THERM_EMOJIS[2];
}

document.getElementById('thSlider').addEventListener('input', function(){
  document.getElementById('thEmoji').textContent = THERM_EMOJIS[this.value - 1];
});

document.getElementById('thNextBtn').addEventListener('click', ()=>{
  thRound++;
  if(thRound >= THERM_PROMPTS.length){
    document.getElementById('resultTitle').textContent = 'Obrigado(a)!';
    document.getElementById('resultEmoji').textContent = '💛';
    document.getElementById('resultText').textContent = 'Obrigado por compartilhar como você está se sentindo hoje.';
    document.getElementById('resultRank').textContent = '';
    showScreen('result');
  } else {
    loadThRound();
  }
});

// ---------- diário sonoro (sem pontuação) ----------
const diaryOptions = [
  {icon:'🥁', name:'Tambor'},
  {icon:'🎸', name:'Violão'},
  {icon:'🎹', name:'Piano'},
  {icon:'🎺', name:'Trompete'},
  {icon:'🪈', name:'Flauta'},
  {icon:'🔔', name:'Sino'},
];

function startSoundDiary(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'diary';
  document.getElementById('diStatus').textContent = 'Qual som representa como você está se sentindo hoje?';
  document.getElementById('diFeedback').textContent = '';
  const grid = document.getElementById('diGrid');
  grid.innerHTML = '';
  diaryOptions.forEach(inst=>{
    const b = document.createElement('button');
    b.className = 'cat';
    b.innerHTML = `<div class="emoji">${inst.icon}</div><div class="name">${inst.name}</div>`;
    b.addEventListener('click', ()=>{
      playInstrument(inst.name);
      document.getElementById('diFeedback').textContent = 'Você escolheu o ' + inst.name + ' pra representar como está se sentindo hoje 🎵';
    });
    grid.appendChild(b);
  });
  showScreen('diary');
}
