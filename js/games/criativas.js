// ---------- minha própria música ----------
let mmSequence = [];

function startMyMusic(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'mymusic';
  mmSequence = [];
  document.getElementById('mmTrail').textContent = '—';
  const grid = document.getElementById('mmGrid');
  grid.innerHTML = '';
  instruments.forEach(inst=>{
    const b = document.createElement('button');
    b.className = 'cat';
    b.innerHTML = `<div class="emoji">${inst.icon}</div><div class="name">${inst.name}</div>`;
    b.addEventListener('click', ()=>{
      playInstrument(inst.name);
      if(mmSequence.length < 12){
        mmSequence.push(inst);
        document.getElementById('mmTrail').textContent = mmSequence.map(i=> i.icon).join(' ');
      }
    });
    grid.appendChild(b);
  });
  showScreen('mymusic');
}

document.getElementById('mmPlayBtn').addEventListener('click', ()=>{
  const ctx = getCtx();
  if(ctx.state === 'suspended') ctx.resume();
  mmSequence.forEach((inst, i)=>{
    setTimeout(()=> instrumentSynth[inst.name](ctx, ctx.currentTime), i*450);
  });
});
document.getElementById('mmClearBtn').addEventListener('click', ()=>{
  mmSequence = [];
  document.getElementById('mmTrail').textContent = '—';
});

// ---------- pinte o som ----------
const PS_ROUNDS = 6;
let psRound = 0, psStrip = [], psCurrentInstrument = null;
const paintColors = [
  {name:'Vermelho', hex:'#E14E2A'}, {name:'Laranja', hex:'#E8A93C'},
  {name:'Amarelo', hex:'#E3D23A'}, {name:'Verde', hex:'#3CA65A'},
  {name:'Azul', hex:'#2E6FB0'}, {name:'Roxo', hex:'#7A4FB5'},
  {name:'Rosa', hex:'#D8578F'}, {name:'Marrom', hex:'#8A5A3C'},
];

function startPaintSound(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'paintsound';
  psRound = 0; psStrip = [];
  document.getElementById('psRoundTotal').textContent = PS_ROUNDS;
  document.getElementById('psStrip').innerHTML = '';
  showScreen('paintsound');
  loadPsRound();
}

function loadPsRound(){
  document.getElementById('psRoundNum').textContent = psRound + 1;
  document.getElementById('psIcon').textContent = '🔊';
  document.getElementById('psPlayBtn').disabled = false;
  document.getElementById('psPlayBtn').textContent = '▶ Tocar som';
  document.getElementById('psPrompt').classList.remove('show');
  document.getElementById('psColorRow').classList.remove('show');
  psCurrentInstrument = instruments[Math.floor(Math.random()*instruments.length)];

  const row = document.getElementById('psColorRow');
  row.innerHTML = '';
  paintColors.forEach(c=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.style.width = '60px'; b.style.height = '46px'; b.style.background = c.hex; b.style.border = 'none';
    b.title = c.name;
    b.addEventListener('click', ()=> selectPsColor(c));
    row.appendChild(b);
  });
}

document.getElementById('psPlayBtn').addEventListener('click', function(){
  playInstrument(psCurrentInstrument.name);
  document.getElementById('psIcon').textContent = '🎶';
  const alreadyRevealed = document.getElementById('psColorRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('psPrompt').classList.add('show');
      document.getElementById('psColorRow').classList.add('show');
    }, 500);
  }
});

function selectPsColor(c){
  psStrip.push(c);
  const strip = document.getElementById('psStrip');
  const sw = document.createElement('div');
  sw.style.width = '28px'; sw.style.height = '28px'; sw.style.borderRadius = '6px'; sw.style.background = c.hex;
  strip.appendChild(sw);
  psRound++;
  if(psRound >= PS_ROUNDS){
    document.getElementById('psPrompt').textContent = 'Pronto! Essa é sua pintura sonora 🎨';
  } else {
    loadPsRound();
  }
}

// ---------- monte sua banda ----------
const bandMembers = [
  {icon:'🐰🥁', name:'Coelho no tambor'}, {icon:'🐻🎸', name:'Urso no violão'},
  {icon:'🦁🎺', name:'Leão no trompete'}, {icon:'🐸🎹', name:'Sapo no piano'},
  {icon:'🦊🪈', name:'Raposa na flauta'}, {icon:'🐵🔔', name:'Macaco no sino'},
  {icon:'🐱🎤', name:'Gato no microfone'}, {icon:'🐶🥁', name:'Cachorro na bateria'},
];
let bdSelected = [];

function startBand(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'band';
  bdSelected = [];
  document.getElementById('bdLineup').textContent = '—';
  const grid = document.getElementById('bdGrid');
  grid.innerHTML = '';
  bandMembers.forEach(m=>{
    const b = document.createElement('button');
    b.className = 'cat';
    b.innerHTML = `<div class="emoji">${m.icon}</div><div class="name">${m.name}</div>`;
    b.addEventListener('click', ()=> toggleBandMember(m, b));
    grid.appendChild(b);
  });
  showScreen('band');
}

function toggleBandMember(m, el){
  const idx = bdSelected.findIndex(x=> x.name === m.name);
  if(idx >= 0){
    bdSelected.splice(idx,1);
    el.style.background = '';
  } else {
    if(bdSelected.length >= 4) return;
    bdSelected.push(m);
    el.style.background = 'var(--teal)';
  }
  document.getElementById('bdLineup').textContent = bdSelected.length ? bdSelected.map(x=> x.icon).join('  ') : '—';
}

// ---------- crie seu instrumento ----------
const ciShapes = ['⭕','⬜','🔺','⭐'];
const ciSounds = [
  {name:'Percussivo', synth:'Tambor'}, {name:'Cordas', synth:'Violão'},
  {name:'Sopro', synth:'Flauta'}, {name:'Metálico', synth:'Sino'},
];
const ciColors = ['🔴','🟢','🔵','🟡'];
let ciChoice = {shape:null, sound:null, color:null};

function renderCiResult(){
  if(ciChoice.shape && ciChoice.sound && ciChoice.color){
    document.getElementById('ciResult').textContent = ciChoice.color + ciChoice.shape;
    document.getElementById('ciPlayBtn').style.display = 'inline-block';
  }
}

function startCreateInstrument(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'createinstrument';
  ciChoice = {shape:null, sound:null, color:null};
  document.getElementById('ciResult').textContent = '❓';
  document.getElementById('ciPlayBtn').style.display = 'none';

  const shapeRow = document.getElementById('ciShapeRow');
  shapeRow.innerHTML = '';
  ciShapes.forEach(s=>{
    const b = document.createElement('button');
    b.className = 'option'; b.style.width='56px'; b.style.fontSize='22px'; b.textContent = s;
    b.addEventListener('click', ()=>{ ciChoice.shape = s; renderCiResult(); });
    shapeRow.appendChild(b);
  });

  const soundRow = document.getElementById('ciSoundRow');
  soundRow.innerHTML = '';
  ciSounds.forEach(s=>{
    const b = document.createElement('button');
    b.className = 'option'; b.textContent = s.name;
    b.addEventListener('click', ()=>{ ciChoice.sound = s; renderCiResult(); });
    soundRow.appendChild(b);
  });

  const colorRow = document.getElementById('ciColorRow');
  colorRow.innerHTML = '';
  ciColors.forEach(c=>{
    const b = document.createElement('button');
    b.className = 'option'; b.style.width='56px'; b.style.fontSize='22px'; b.textContent = c;
    b.addEventListener('click', ()=>{ ciChoice.color = c; renderCiResult(); });
    colorRow.appendChild(b);
  });

  showScreen('createinstrument');
}

document.getElementById('ciPlayBtn').addEventListener('click', ()=>{
  if(ciChoice.sound) playInstrument(ciChoice.sound.synth);
});

// ---------- desenhe a música ----------
const drawImages = ['🌊','🔥','🌸','⚡','🌙','🌈','🍃','❄️'];
let dmCurrentMood = 'Calmo(a)';

function startDrawMusic(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'drawmusic';
  dmCurrentMood = moodOptions[Math.floor(Math.random()*moodOptions.length)];
  document.getElementById('dmIcon').textContent = '🔊';
  document.getElementById('dmPlayBtn').disabled = false;
  document.getElementById('dmPlayBtn').textContent = '▶ Tocar música';
  document.getElementById('dmPrompt').classList.remove('show');
  document.getElementById('dmImgRow').classList.remove('show');
  document.getElementById('dmFeedback').textContent = '';

  const row = document.getElementById('dmImgRow');
  row.innerHTML = '';
  shuffle(drawImages).forEach(img=>{
    const b = document.createElement('button');
    b.className = 'option'; b.style.width='56px'; b.style.fontSize='26px'; b.textContent = img;
    b.addEventListener('click', ()=>{
      document.getElementById('dmFeedback').textContent = 'Você imaginou ' + img + ' ao ouvir essa música. Que bonito! 🎵';
    });
    row.appendChild(b);
  });
  showScreen('drawmusic');
}

document.getElementById('dmPlayBtn').addEventListener('click', function(){
  playMoodSound(dmCurrentMood);
  document.getElementById('dmIcon').textContent = '🎶';
  const alreadyRevealed = document.getElementById('dmImgRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('dmPrompt').classList.add('show');
      document.getElementById('dmImgRow').classList.add('show');
    }, 1000);
  }
});

// ---------- componha seu ritmo ----------
const rhythmSymbols = [
  {icon:'🥁', name:'Bumbo', synth:'Tambor'},
  {icon:'👏', name:'Palma', synth:'clap'},
  {icon:'🔔', name:'Sino', synth:'Sino'},
  {icon:'⏸️', name:'Pausa', synth:null},
];
let crhSequence = [];


function startComposeRhythm(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'composerhythm';
  crhSequence = [];
  document.getElementById('crhTrail').textContent = '—';
  const grid = document.getElementById('crhGrid');
  grid.innerHTML = '';
  rhythmSymbols.forEach(sym=>{
    const b = document.createElement('button');
    b.className = 'cat'; b.style.minHeight = '70px';
    b.innerHTML = `<div class="emoji">${sym.icon}</div><div class="name">${sym.name}</div>`;
    b.addEventListener('click', ()=>{
      if(sym.synth === 'clap') playClap(getCtx(), getCtx().currentTime);
      else if(sym.synth) playInstrument(sym.synth);
      if(crhSequence.length < 12){
        crhSequence.push(sym);
        document.getElementById('crhTrail').textContent = crhSequence.map(s=> s.icon).join(' ');
      }
    });
    grid.appendChild(b);
  });
  showScreen('composerhythm');
}

document.getElementById('crhPlayBtn').addEventListener('click', ()=>{
  const ctx = getCtx();
  if(ctx.state === 'suspended') ctx.resume();
  crhSequence.forEach((sym, i)=>{
    setTimeout(()=>{
      if(sym.synth === 'clap') playClap(ctx, ctx.currentTime);
      else if(sym.synth) instrumentSynth[sym.synth](ctx, ctx.currentTime);
    }, i*400);
  });
});
document.getElementById('crhClearBtn').addEventListener('click', ()=>{
  crhSequence = [];
  document.getElementById('crhTrail').textContent = '—';
});

// ---------- história sonora ----------
const storySteps = [
  {question:'Quem é o personagem da história?',
   options:[
     {label:'🐰 Coelhinho', word:'o Coelhinho', synth:null, tone:660},
     {label:'🐻 Ursinho', word:'o Ursinho', synth:null, tone:220},
     {label:'🦁 Leãozinho', word:'o Leãozinho', synth:null, tone:392},
     {label:'🐱 Gatinho', word:'o Gatinho', synth:null, tone:523},
   ]},
  {question:'Onde essa história aconteceu?',
   options:[
     {label:'🌳 Na floresta', word:'estava na floresta', synth:null, tone:349},
     {label:'🏰 No castelo', word:'estava no castelo', synth:null, tone:294},
     {label:'🌊 Na praia', word:'estava na praia', synth:null, tone:440},
     {label:'🌙 No céu estrelado', word:'estava no céu estrelado', synth:null, tone:587},
   ]},
  {question:'Que som ele ouviu?',
   options:[
     {label:'🥁 Um tambor', word:'ouviu um tambor', synth:'Tambor'},
     {label:'🎻 Um violino', word:'ouviu um violino', synth:'Violão'},
     {label:'🔔 Um sino', word:'ouviu um sino', synth:'Sino'},
     {label:'🪈 Uma flauta', word:'ouviu uma flauta', synth:'Flauta'},
   ]},
  {question:'Pra onde a história volta no final?',
   options:[
     {label:'🏰 Volta pro castelo', word:'no final, voltou pro castelo', synth:null, tone:659},
     {label:'🌳 Volta pra floresta', word:'no final, voltou pra floresta', synth:null, tone:392},
     {label:'🌊 Volta pra praia', word:'no final, voltou pra praia', synth:null, tone:440},
     {label:'🏠 Volta pra casa', word:'no final, voltou pra casa', synth:null, tone:523},
   ]},
];
let ssStep = 0, ssChoices = [], ssPending = null, ssSpinning = false;

function playSsTone(opt){
  if(opt.synth){ playInstrument(opt.synth); return; }
  tocarNotaOuSint('piano', opt.tone, {volume: 0.7});
}

function startSoundStory(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'soundstory';
  ssStep = 0; ssChoices = [];
  document.getElementById('ssResultBox').style.display = 'none';
  document.getElementById('ssStorySoFar').textContent = 'Era uma vez…';
  showScreen('soundstory');
  loadSsStep();
}

function loadSsStep(){
  ssPending = null;
  const s = storySteps[ssStep];
  document.getElementById('ssQuestion').textContent = s.question;
  document.getElementById('ssQuestion').style.display = 'block';
  document.getElementById('ssSpinIcon').textContent = '🎡';
  document.getElementById('ssSpinCard').textContent = 'Toque para girar!';
  document.getElementById('ssSpinBtn').style.display = 'inline-block';
  document.getElementById('ssSpinBtn').disabled = false;
  document.getElementById('ssSpinIcon').classList.remove('spinning');
  ssSpinning = false;
  document.getElementById('ssContinueBtn').classList.remove('show');
}

document.getElementById('ssSpinBtn').addEventListener('click', function(){
  if(ssSpinning) return;
  ssSpinning = true;
  this.disabled = true;
  const s = storySteps[ssStep];
  const icon = document.getElementById('ssSpinIcon');
  const card = document.getElementById('ssSpinCard');
  icon.classList.add('spinning');

  const flickerId = setInterval(()=>{
    card.textContent = s.options[Math.floor(Math.random()*s.options.length)].label;
  }, 90);

  setTimeout(()=>{
    clearInterval(flickerId);
    icon.classList.remove('spinning');
    const chosen = s.options[Math.floor(Math.random()*s.options.length)];
    card.textContent = chosen.label;
    playSsTone(chosen);
    ssPending = chosen;
    ssSpinning = false;
    document.getElementById('ssContinueBtn').classList.add('show');
  }, 1100);
});

document.getElementById('ssContinueBtn').addEventListener('click', ()=>{
  if(!ssPending) return;
  ssChoices.push(ssPending);
  updateSsStorySoFar();
  ssStep++;
  if(ssStep >= storySteps.length){ finishSoundStory(); } else { loadSsStep(); }
});

function updateSsStorySoFar(){
  const parts = ssChoices.map(c=> c.word);
  let text = 'Era uma vez ' + (parts[0] || '…');
  if(parts[1]) text += ', que ' + parts[1];
  if(parts[2]) text += '. De repente, ' + parts[2] + '!';
  if(parts[3]) text += ' ' + parts[3].charAt(0).toUpperCase() + parts[3].slice(1) + '. 🎶';
  document.getElementById('ssStorySoFar').textContent = text;
}

function finishSoundStory(){
  document.getElementById('ssQuestion').style.display = 'none';
  document.getElementById('ssSpinBtn').style.display = 'none';
  document.getElementById('ssContinueBtn').classList.remove('show');
  document.getElementById('ssResult').textContent = document.getElementById('ssStorySoFar').textContent;
  document.getElementById('ssResultBox').style.display = 'block';
}

document.getElementById('ssPlaySoundsBtn').addEventListener('click', ()=>{
  const ctx = getCtx();
  if(ctx.state === 'suspended') ctx.resume();
  ssChoices.forEach((opt, i)=> setTimeout(()=> playSsTone(opt), i*550));
});

document.getElementById('ssRestartBtn').addEventListener('click', ()=>{
  ssStep = 0; ssChoices = [];
  document.getElementById('ssResultBox').style.display = 'none';
  document.getElementById('ssStorySoFar').textContent = 'Era uma vez…';
  loadSsStep();
});

// ---------- meu musicograma ----------
const MG_ROUNDS = 3;
const mgMoods = ['Alegre','Calmo(a)','Agitado(a)'];
const mgSymbols = ['🔴','🔺','🌊','⭐','🟩','🌀'];
let mgRound = 0, mgStripData = [];

function startMusicogram(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'musicogram';
  mgRound = 0; mgStripData = [];
  document.getElementById('mgRoundTotal').textContent = MG_ROUNDS;
  document.getElementById('mgStrip').textContent = '—';
  showScreen('musicogram');
  loadMgRound();
}

function loadMgRound(){
  document.getElementById('mgRoundNum').textContent = mgRound + 1;
  document.getElementById('mgMoodLabel').textContent = 'Toque para ouvir o trecho';
  document.getElementById('mgPlayBtn').disabled = false;
  document.getElementById('mgPlayBtn').textContent = '▶ Tocar trecho';
  document.getElementById('mgPrompt').classList.remove('show');
  document.getElementById('mgPrompt').textContent = 'Escolha um símbolo pra representar esse trecho';
  document.getElementById('mgSymbolRow').classList.remove('show');

  const row = document.getElementById('mgSymbolRow');
  row.innerHTML = '';
  mgSymbols.forEach(sym=>{
    const b = document.createElement('button');
    b.className = 'option'; b.style.width='52px'; b.style.fontSize='22px'; b.textContent = sym;
    b.addEventListener('click', ()=> selectMgSymbol(sym));
    row.appendChild(b);
  });
}

document.getElementById('mgPlayBtn').addEventListener('click', function(){
  playMoodSound(mgMoods[mgRound]);
  document.getElementById('mgMoodLabel').textContent = '🎶 Tocando…';
  const alreadyRevealed = document.getElementById('mgSymbolRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('mgPrompt').classList.add('show');
      document.getElementById('mgSymbolRow').classList.add('show');
    }, 900);
  }
});

function selectMgSymbol(sym){
  mgStripData.push(sym);
  document.getElementById('mgStrip').textContent = mgStripData.join('  ');
  mgRound++;
  if(mgRound >= MG_ROUNDS){
    document.getElementById('mgPrompt').textContent = 'Pronto! Esse é o seu musicograma 📊';
    document.getElementById('mgSymbolRow').innerHTML = '';
    document.getElementById('mgPlayBtn').disabled = true;
    document.getElementById('mgMoodLabel').textContent = 'Você ouviu os ' + MG_ROUNDS + ' trechos';
  } else {
    loadMgRound();
  }
}
