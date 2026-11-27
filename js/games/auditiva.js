// ---------- percepção auditiva: jogo binário genérico ----------
const BIN_ROUNDS = 5;
let binScore = 0, binRound = 0, binRoundsData = [], binAnswered = false;
let currentBinKey = null;

function playVolumeSound(outcome){
  // a mesma nota de piano, forte ou bem fraquinha
  tocarNotaOuSint('piano', 'A4', {volume: outcome === 'A' ? 1.0 : 0.08, duracao: 0.9});
}

function playPitchSound(outcome){
  // agudo: piano na região alta · grave: violoncelo bem grave
  if(outcome === 'A') tocarNotaOuSint('piano', 830, {volume: 0.8, duracao: 0.9});
  else if(!tocarNota('violoncelo', 'D2', {volume: 1.0, duracao: 0.9})) tocarNotaOuSint('piano', 150, {duracao: 0.9});
}

function playDirectionSound(outcome){
  try{
    const ctx = getCtx();
    // Manda o som só para o canal esquerdo ou direito com um ChannelMerger —
    // mais confiável em fones e navegadores do que o StereoPannerNode.
    const merger = ctx.createChannelMerger(2);
    const canal = outcome === 'A' ? 0 : 1; // 0 = esquerda, 1 = direita
    const entrada = ctx.createGain();
    entrada.channelCount = 1; entrada.channelCountMode = 'explicit';
    entrada.connect(merger, 0, canal);
    merger.connect(ctx.destination);
    const t0 = ctx.currentTime;
    if(!tocarFrase('bloco', [['C5',0],['C5',0.22],['C5',0.44]], {quando: t0, volume: 0.9, destino: entrada})){
      const osc = ctx.createOscillator();
      osc.type = 'triangle'; osc.frequency.value = 500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.3, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
      osc.connect(g); g.connect(entrada);
      osc.start(t0); osc.stop(t0 + 0.6);
    }
  }catch(e){ /* áudio indisponível */ }
}

function playSpeedSound(outcome){
  try{
    const ctx = getCtx();
    if(ctx.state === 'suspended') ctx.resume();
    const gap = outcome === 'A' ? 0.15 : 0.5;
    for(let i=0;i<4;i++){
      instrumentSynth['Tambor'](ctx, ctx.currentTime + i*gap);
    }
  }catch(e){ /* audio unsupported, ignore */ }
}

const binaryGames = {
  volume:    {title:'Alto ou baixo?', leaderKey:'sonata_scores_volume', leaderLabel:'Alto ou Baixo', labelA:'🔊 Alto', labelB:'🔈 Baixo', play:playVolumeSound, revealDelay:750},
  pitch:     {title:'Grave ou agudo?', leaderKey:'sonata_scores_pitch', leaderLabel:'Grave ou Agudo', labelA:'🎵 Agudo', labelB:'🎵 Grave', play:playPitchSound, revealDelay:700},
  direction: {title:'De onde veio o som?', leaderKey:'sonata_scores_direction', leaderLabel:'De Onde Veio o Som', labelA:'👈 Esquerda', labelB:'👉 Direita', play:playDirectionSound, revealDelay:700},
  speed:     {title:'Rápido ou devagar?', leaderKey:'sonata_scores_speed', leaderLabel:'Rápido ou Devagar', labelA:'⚡ Rápido', labelB:'🐢 Devagar', play:playSpeedSound, revealDelay:2200},
};

function startBinaryGame(key){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'binary';
  currentBinKey = key;
  const cfg = binaryGames[key];
  binScore = 0; binRound = 0;
  const half = Math.ceil(BIN_ROUNDS / 2);
  const outcomes = [];
  for(let i=0;i<half;i++) outcomes.push('A');
  for(let i=0;i<BIN_ROUNDS-half;i++) outcomes.push('B');
  binRoundsData = shuffle(outcomes).map(outcome=> ({outcome}));
  document.getElementById('binTitle').textContent = cfg.title;
  document.getElementById('binRoundTotal').textContent = BIN_ROUNDS;
  showScreen('binary');
  loadBinRound();
}

function loadBinRound(){
  binAnswered = false;
  const cfg = binaryGames[currentBinKey];
  document.getElementById('binRoundNum').textContent = binRound + 1;
  document.getElementById('binIcon').textContent = '🔊';
  document.getElementById('binPlayBtn').disabled = false;
  document.getElementById('binPlayBtn').textContent = '▶ Tocar som';
  document.getElementById('binPrompt').classList.remove('show');
  document.getElementById('binOptionsRow').classList.remove('show');
  document.getElementById('binFeedback').textContent = '';
  document.getElementById('binFeedback').className = 'feedback';
  document.getElementById('binNextBtn').classList.remove('show');

  const row = document.getElementById('binOptionsRow');
  row.innerHTML = '';
  [['A', cfg.labelA], ['B', cfg.labelB]].forEach(([value, label])=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = label;
    b.addEventListener('click', ()=> selectBinOption(value, b));
    row.appendChild(b);
  });
}

document.getElementById('binPlayBtn').addEventListener('click', function(){
  const cfg = binaryGames[currentBinKey];
  const r = binRoundsData[binRound];
  cfg.play(r.outcome);
  document.getElementById('binIcon').textContent = '🎶';
  const alreadyRevealed = document.getElementById('binOptionsRow').classList.contains('show');
  this.textContent = '🔁 Tocar de novo';
  if(!alreadyRevealed){
    setTimeout(()=>{
      document.getElementById('binPrompt').classList.add('show');
      document.getElementById('binOptionsRow').classList.add('show');
    }, cfg.revealDelay);
  }
});

function selectBinOption(value, btnEl){
  if(binAnswered) return;
  binAnswered = true;
  const cfg = binaryGames[currentBinKey];
  const r = binRoundsData[binRound];
  const correct = value === r.outcome;
  document.querySelectorAll('#binOptionsRow .option').forEach(b=> b.disabled = true);

  if(correct){
    btnEl.classList.add('correct');
    binScore++;
    document.getElementById('binFeedback').textContent = 'Isso aí!';
    document.getElementById('binFeedback').className = 'feedback good';
  } else {
    btnEl.classList.add('wrong');
    const correctLabel = r.outcome === 'A' ? cfg.labelA : cfg.labelB;
    document.querySelectorAll('#binOptionsRow .option').forEach(b=>{
      if(b.textContent === correctLabel) b.classList.add('correct');
    });
    document.getElementById('binFeedback').textContent = 'Quase! Era "' + correctLabel + '".';
    document.getElementById('binFeedback').className = 'feedback bad';
  }
  document.getElementById('binNextBtn').classList.add('show');
}

document.getElementById('binNextBtn').addEventListener('click', ()=>{
  binRound++;
  if(binRound >= BIN_ROUNDS){
    finishBinaryGame();
  } else {
    loadBinRound();
  }
});

function finishBinaryGame(){
  const name = nameInput.value.trim() || 'Jogador';
  const cfg = binaryGames[currentBinKey];
  saveEntry(cfg.leaderKey, {name, points: binScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = binScore >= 4 ? '🎉' : binScore >= 2 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + binScore + '</span> de ' + BIN_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer(cfg.leaderKey, 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de ' + cfg.leaderLabel + '!') : '';
  showScreen('result');
}

// ---------- som ou silêncio ----------
const SIL_ROUNDS = 8;
let silScore = 0, silRound = 0, silTrials = [], silResponded = false, silTrialActive = false;

function playSilenceTone(){
  tocarNotaOuSint('flauta', 'A5', {volume: 0.9, duracao: 0.5});
}

function startSilence(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'silence';
  silScore = 0; silRound = 0;
  silTrials = [];
  for(let i=0;i<SIL_ROUNDS;i++){
    silTrials.push({isSound: Math.random() < 0.7});
  }
  document.getElementById('silRoundTotal').textContent = SIL_ROUNDS;
  document.getElementById('silScoreShow').textContent = 0;
  document.getElementById('silFeedback').textContent = '';
  showScreen('silence');
  runSilTrial();
}

function runSilTrial(){
  if(silRound >= SIL_ROUNDS){ finishSilence(); return; }
  document.getElementById('silRoundNum').textContent = silRound + 1;
  document.getElementById('silStatus').textContent = 'Escute com atenção…';
  document.getElementById('silFeedback').textContent = '';
  silResponded = false;
  silTrialActive = false;

  const delay = 800 + Math.random()*1300;
  setTimeout(()=>{
    const trial = silTrials[silRound];
    silTrialActive = true;
    if(trial.isSound) playSilenceTone();

    setTimeout(()=>{
      silTrialActive = false;
      const hit = trial.isSound ? silResponded : !silResponded;
      if(hit) silScore++;
      document.getElementById('silScoreShow').textContent = silScore;
      document.getElementById('silFeedback').textContent = hit ? '✅' : '❌';
      setTimeout(()=>{
        silRound++;
        runSilTrial();
      }, 700);
    }, 1200);
  }, delay);
}

document.getElementById('silTapBtn').addEventListener('click', ()=>{
  if(silTrialActive && !silResponded){
    silResponded = true;
  }
});

function finishSilence(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_silencio', {name, points: silScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = silScore >= 6 ? '🎉' : silScore >= 4 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + silScore + '</span> de ' + SIL_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_silencio', 'points', false);
  const pos = ranked.findIndex(e => e.name.toLowerCase() === name.toLowerCase()) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Som ou Silêncio!') : '';
  showScreen('result');
}

// ---------- igual ou diferente? ----------
// Tocam dois trechos curtos. Nas primeiras rodadas a diferença está no
// instrumento (timbre); depois, numa nota da melodia, que é mais difícil.
const ID_ROUNDS = 6;
const ID_INSTRUMENTOS = [
  {inst:'piano', name:'Piano'}, {inst:'flauta', name:'Flauta'}, {inst:'marimba', name:'Marimba'},
  {inst:'trompete', name:'Trompete'}, {inst:'violao', name:'Violão'}, {inst:'harpa', name:'Harpa'},
];
const ID_ESCALA = ['C4','D4','E4','G4','A4','C5','D5','E5'];   // pentatônica: soa bonito em qualquer ordem
let idScore = 0, idRound = 0, idRoundsData = [], idAnswered = false, idVez = 0;

function buildIdRounds(){
  idRoundsData = [];
  for(let i=0;i<ID_ROUNDS;i++){
    const tipo = i < 2 ? 'timbre' : 'melodia';
    const igual = Math.random() < 0.5;
    const [a, b] = shuffle(ID_INSTRUMENTOS);
    const comeco = Math.floor(Math.random() * (ID_ESCALA.length - 3));
    const melodia = shuffle(ID_ESCALA.slice(comeco, comeco + 4)).slice(0, 3);
    let melodia2 = melodia.slice(), inst2 = a;
    if(!igual){
      if(tipo === 'timbre') inst2 = b;
      else {
        const pos = Math.floor(Math.random() * 3);
        const outras = ID_ESCALA.filter(n=> n !== melodia[pos]);
        melodia2[pos] = outras[Math.floor(Math.random() * outras.length)];
      }
    }
    idRoundsData.push({tipo, igual, som1:{inst:a, notas:melodia}, som2:{inst:inst2, notas:melodia2}});
  }
}

function startIgualDiferente(){
  if(!exigirNome()) return;
  idScore = 0; idRound = 0;
  buildIdRounds();
  document.getElementById('idRoundTotal').textContent = ID_ROUNDS;
  showScreen('igualdif');
  loadIdRound();
}

function loadIdRound(){
  idAnswered = false;
  idVez++;
  const r = idRoundsData[idRound];
  document.getElementById('idRoundNum').textContent = idRound + 1;
  document.getElementById('idDica').textContent = r.tipo === 'timbre'
    ? 'Preste atenção no instrumento' : 'Preste atenção nas notas da melodia';
  document.getElementById('idPrompt').classList.remove('show');
  document.getElementById('idOptionsRow').classList.remove('show');
  document.getElementById('idFeedback').textContent = '';
  document.getElementById('idFeedback').className = 'feedback';
  document.getElementById('idNextBtn').classList.remove('show');
  document.getElementById('idPlayBtn').disabled = false;

  const row = document.getElementById('idOptionsRow');
  row.innerHTML = '';
  [{v:true, icon:'🟰', label:'Igual'}, {v:false, icon:'↔️', label:'Diferente'}].forEach(o=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.dataset.valor = o.v;
    b.innerHTML = `<span class="oicon">${o.icon}</span> ${o.label}`;
    b.addEventListener('click', ()=> selectId(o.v, b));
    row.appendChild(b);
  });
}

function tocarTrecho(som, t0){
  const passo = 0.38;
  som.notas.forEach((n, i)=> tocarNotaOuSint(som.inst.inst, freqDaNota(n), {quando: t0 + i*passo, volume: 0.85, duracao: 0.34}));
}
function freqDaNota(n){ return 440 * Math.pow(2, (notaParaMidi(n) - 69) / 12); }

document.getElementById('idPlayBtn').addEventListener('click', ()=>{
  const r = idRoundsData[idRound];
  const btn = document.getElementById('idPlayBtn');
  btn.disabled = true;
  const vez = idVez;
  try{
    const ctx = getCtx();
    const t0 = ctx.currentTime + 0.1;
    tocarTrecho(r.som1, t0);
    tocarTrecho(r.som2, t0 + 1.8);
  }catch(e){}
  const s1 = document.getElementById('idSom1'), s2 = document.getElementById('idSom2');
  s1.classList.add('tocando');
  setTimeout(()=> s1.classList.remove('tocando'), 1300);
  setTimeout(()=> s2.classList.add('tocando'), 1800);
  setTimeout(()=>{
    s2.classList.remove('tocando');
    if(vez !== idVez) return;
    btn.disabled = false;
    btn.textContent = '↻ Ouvir de novo';
    if(!idAnswered){
      document.getElementById('idPrompt').classList.add('show');
      document.getElementById('idOptionsRow').classList.add('show');
    }
  }, 3200);
});

function selectId(valor, el){
  if(idAnswered) return;
  idAnswered = true;
  const r = idRoundsData[idRound];
  document.querySelectorAll('#idOptionsRow .option').forEach(b=> b.disabled = true);
  let explica;
  if(r.igual) explica = 'Os dois eram iguais.';
  else if(r.tipo === 'timbre') explica = 'O primeiro era ' + r.som1.inst.name + ' e o segundo, ' + r.som2.inst.name + '.';
  else explica = 'Uma das notas mudou.';
  if(valor === r.igual){
    idScore++;
    el.classList.add('correct');
    document.getElementById('idFeedback').textContent = 'Isso aí! ' + explica;
    document.getElementById('idFeedback').className = 'feedback good';
  } else {
    el.classList.add('wrong');
    document.querySelectorAll('#idOptionsRow .option').forEach(b=>{ if(b.dataset.valor === String(r.igual)) b.classList.add('correct'); });
    document.getElementById('idFeedback').textContent = 'Quase! ' + explica;
    document.getElementById('idFeedback').className = 'feedback bad';
  }
  document.getElementById('idNextBtn').classList.add('show');
}

document.getElementById('idNextBtn').addEventListener('click', ()=>{
  document.getElementById('idPlayBtn').textContent = '▶ Tocar os sons';
  idRound++;
  if(idRound >= ID_ROUNDS) finishIgualDiferente(); else loadIdRound();
});

function finishIgualDiferente(){
  mostrarResultado({
    chave:'sonata_scores_igualdif', campo:'points', valor:idScore, menorMelhor:false,
    emoji: idScore >= 5 ? '🎉' : idScore >= 3 ? '🙂' : '💪',
    texto:'Você acertou <span>' + idScore + '</span> de ' + ID_ROUNDS + ' rodadas.',
    nomeJogo:'Igual ou Diferente',
  });
}
