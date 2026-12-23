// ---------- pare na hora certa ----------
const FRE_ROUNDS = 6;
let freScore = 0, freRound = 0, freActive = false, freResponded = false;

function playFreTone(){
  tocarNotaOuSint('marimba', 'A4', {volume: 0.9});
}

function startFreeze(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'freeze';
  freScore = 0; freRound = 0;
  document.getElementById('freRoundTotal').textContent = FRE_ROUNDS;
  document.getElementById('freScoreShow').textContent = 0;
  showScreen('freeze');
  runFreRound();
}

function runFreRound(){
  if(freRound >= FRE_ROUNDS){ finishFreeze(); return; }
  document.getElementById('freRoundNum').textContent = freRound + 1;
  document.getElementById('freStatus').textContent = 'Escute o pulso…';
  document.getElementById('freFeedback').textContent = '';
  freResponded = false; freActive = false;

  const pulses = 3 + Math.floor(Math.random()*4); // 3 a 6
  for(let i=0;i<pulses;i++){
    setTimeout(()=>{
      playFreTone();
      document.getElementById('freIcon').textContent = '🔊';
      setTimeout(()=> document.getElementById('freIcon').textContent = '·', 200);
    }, i*500);
  }
  setTimeout(()=>{
    document.getElementById('freStatus').textContent = 'Parou! Toque agora!';
    document.getElementById('freIcon').textContent = '✋';
    freActive = true;
    setTimeout(()=>{
      freActive = false;
      const hit = freResponded;
      if(hit) freScore++;
      document.getElementById('freScoreShow').textContent = freScore;
      document.getElementById('freFeedback').textContent = hit ? '✅' : '❌';
      setTimeout(()=>{
        freRound++;
        runFreRound();
      }, 700);
    }, 1200 * ajFatorTempo());
  }, pulses*500 + 150);
}

document.getElementById('freTapBtn').addEventListener('click', ()=>{
  if(freActive && !freResponded){
    freResponded = true;
  }
});

function finishFreeze(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_parar', {name, points: freScore, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = freScore >= 5 ? '🎉' : freScore >= 3 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + freScore + '</span> de ' + FRE_ROUNDS + ' rodadas.';
  const ranked = bestByPlayer('sonata_scores_parar', 'points', false);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Pare na Hora Certa!') : '';
  showScreen('result');
}

// ---------- tambores em fila ----------
const DRW_ROUNDS = 5;
const DRW_PADS = 5;
let drwRound = 0, drwHits = 0, drwWindow = 800, drwActive = -1, drwResponded = false;
const drwEls = [];

function buildDrwGrid(){
  const grid = document.getElementById('drwGrid');
  grid.innerHTML = '';
  drwEls.length = 0;
  for(let i=0;i<DRW_PADS;i++){
    const b = document.createElement('button');
    b.className = 'pad pad-teal';
    b.addEventListener('click', ()=> handleDrwClick(i));
    grid.appendChild(b);
    drwEls.push(b);
  }
}

function startDrumRow(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'drumrow';
  drwRound = 0; drwHits = 0; drwWindow = 800 * ajFatorTempo();
  document.getElementById('drwRoundTotal').textContent = DRW_ROUNDS;
  document.getElementById('drwTotal').textContent = DRW_ROUNDS * DRW_PADS;
  document.getElementById('drwHits').textContent = 0;
  buildDrwGrid();
  showScreen('drumrow');
  runDrwRound();
}

function runDrwRound(){
  if(drwRound >= DRW_ROUNDS){ finishDrumRow(); return; }
  document.getElementById('drwRoundNum').textContent = drwRound + 1;
  document.getElementById('drwStatus').textContent = 'Toque o tambor assim que ele acender';
  runDrwPad(0);
}

function runDrwPad(padIdx){
  if(padIdx >= DRW_PADS){
    drwRound++;
    drwWindow = Math.max(300 * ajFatorTempo(), drwWindow - 100);
    setTimeout(runDrwRound, 400);
    return;
  }
  drwActive = padIdx;
  drwResponded = false;
  const el = drwEls[padIdx];
  el.classList.add('active');
  instrumentSynth['Tambor'](getCtx(), getCtx().currentTime);

  setTimeout(()=>{
    el.classList.remove('active');
    drwActive = -1;
    if(drwResponded){
      drwHits++;
      document.getElementById('drwHits').textContent = drwHits;
    }
    runDrwPad(padIdx + 1);
  }, drwWindow);
}

function handleDrwClick(idx){
  if(drwActive === idx && !drwResponded){
    drwResponded = true;
    drwEls[idx].classList.add('active');
  }
}

function finishDrumRow(){
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_tambores', {name, points: drwHits, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = drwHits >= 20 ? '🎉' : drwHits >= 12 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acertou <span>' + drwHits + '</span> de ' + (DRW_ROUNDS*DRW_PADS) + ' tambores.';
  const ranked = bestByPlayer('sonata_scores_tambores', 'points', false);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Tambores em Fila!') : '';
  showScreen('result');
}

// ---------- corrida de ritmo ----------
let temFimJanela = 0, temTocouFora = false;
let temInterval = 700, temBeats = 0, temMisses = 0, temResponded = false, temActive = false, temRunning = false;

function playTemBeat(){
  try{
    const ctx = getCtx();
    if(ctx.state === 'suspended') ctx.resume();
    instrumentSynth['Tambor'](ctx, ctx.currentTime);
  }catch(e){ /* audio unsupported, ignore */ }
}

function startTempoRace(){
  const name = nameInput.value.trim();
  if(!name){
    showScreen('home');
    nameInput.focus();
    nameInput.style.borderColor = 'var(--bad)';
    setTimeout(()=> nameInput.style.borderColor = '', 1500);
    return;
  }
  lastGame = 'tempo';
  temInterval = ajustes.semPressa ? 1100 : 700; temBeats = 0; temMisses = 0; temRunning = true; temTocouFora = false;
  document.getElementById('temBeats').textContent = 0;
  document.getElementById('temStatus').textContent = 'Toque no ritmo do metrônomo';
  showScreen('tempo');
  runTemBeat();
}

function runTemBeat(){
  if(!temRunning) return;
  temResponded = false;
  temActive = true;
  playTemBeat();
  document.getElementById('temIcon').textContent = '🥁';

  // a janela para acertar ocupa no máximo 60% da batida: assim tocar sem parar não vale
  const winMs = Math.min(500 * ajFatorTempo(), temInterval * 0.6);
  setTimeout(()=>{
    temActive = false;
    temFimJanela = performance.now();
    const tocouFora = temTocouFora; temTocouFora = false;
    if(temResponded && !tocouFora){
      temBeats++;
      temMisses = 0;
      document.getElementById('temBeats').textContent = temBeats;
      if(temBeats % 4 === 0 && !ajustes.semPressa) temInterval = Math.max(400, temInterval - 30);   // sem pressa: não acelera
    } else {
      temMisses++;
    }
    if(temMisses >= (ajustes.semPressa ? 5 : 3)){
      finishTempoRace();
      return;
    }
    setTimeout(runTemBeat, Math.max(0, temInterval - winMs));
  }, winMs);
}

document.getElementById('temTapBtn').addEventListener('click', ()=>{
  if(!temRunning) return;
  if(temActive && !temResponded){
    temResponded = true;
    document.getElementById('temIcon').textContent = '✅';
  } else if(!temActive && performance.now() - temFimJanela > 200){
    // tocou antes da batida: a próxima batida não vale (antes, tocar sem parar sempre acertava)
    temTocouFora = true;
    document.getElementById('temIcon').textContent = '⏳';
  }
});

function finishTempoRace(){
  temRunning = false;
  const name = nameInput.value.trim() || 'Jogador';
  saveEntry('sonata_scores_corrida', {name, points: temBeats, date: new Date().toISOString()});
  document.getElementById('resultTitle').textContent = 'Terminou!';
  document.getElementById('resultEmoji').textContent = temBeats >= 20 ? '🎉' : temBeats >= 10 ? '🙂' : '💪';
  document.getElementById('resultText').innerHTML = 'Você acompanhou <span>' + temBeats + '</span> batida(s) seguidas.';
  const ranked = bestByPlayer('sonata_scores_corrida', 'points', false);
  const pos = ranked.findIndex(e => mesmoJogador(e.name, name)) + 1;
  document.getElementById('resultRank').textContent = pos ? ('Você está em ' + pos + 'º lugar no quadro de Corrida de Ritmo!') : '';
  showScreen('result');
}

// ---------- bate no tempo ----------
// Um metrônomo marca o pulso; a criança bate no botão junto com ele.
// Os sons são agendados no relógio do áudio e as batidas da criança são
// comparadas com esse mesmo relógio, para a medida ser precisa.
const BT_CONTAGEM = 4;     // batidas de preparação ("1, 2, 3, 4")
const BT_BATIDAS = 16;     // batidas que valem ponto
const BT_JANELA = 0.15;    // até 150 ms de diferença conta como "no tempo"
const BT_QUASE = 0.28;
let btTempos = [], btUsadas = [], btHits = 0, btAtivo = false, btVez = 0;

function startBateTempo(){
  if(!exigirNome()) return;
  btVez++; btAtivo = false;
  document.getElementById('btSpeeds').hidden = false;
  document.getElementById('btPulse').hidden = true;
  document.getElementById('btHits').textContent = 0;
  document.getElementById('btTotal').textContent = BT_BATIDAS;
  document.getElementById('btStatus').textContent = 'Escolha a velocidade e escute o metrônomo';
  document.getElementById('btFeedback').textContent = '';
  document.getElementById('btFeedback').className = 'feedback';
  showScreen('batetempo');
}

document.querySelectorAll('#btSpeeds [data-bpm]').forEach(b=>{
  b.addEventListener('click', ()=> comecarMetronomo(Number(b.dataset.bpm)));
});

function comecarMetronomo(bpm){
  const ctx = getCtx();
  const intervalo = 60 / bpm;
  const vez = ++btVez;
  btHits = 0; btUsadas = []; btAtivo = true;
  document.getElementById('btHits').textContent = 0;
  document.getElementById('btSpeeds').hidden = true;
  document.getElementById('btPulse').hidden = false;
  document.getElementById('btStatus').textContent = 'Escute… 1, 2, 3, 4 e comece a bater!';
  const t0 = ctx.currentTime + 0.6;
  btTempos = [];
  const luzes = document.querySelectorAll('#btLights span');
  luzes.forEach(l=> l.className = '');
  for(let i=0;i<BT_CONTAGEM + BT_BATIDAS;i++){
    const t = t0 + i * intervalo;
    btTempos.push(t);
    playBloco(ctx, t, i % 4 === 0);
    setTimeout(()=>{
      if(vez !== btVez) return;
      luzes.forEach(l=> l.className = '');
      luzes[i % 4].className = 'on' + (i % 4 === 0 ? ' forte' : '');
      if(i === BT_CONTAGEM) document.getElementById('btStatus').textContent = 'Agora! Bata junto com o som';
    }, Math.max(0, (t - ctx.currentTime) * 1000));
  }
  const fim = t0 + (BT_CONTAGEM + BT_BATIDAS) * intervalo;
  setTimeout(()=>{
    if(vez !== btVez) return;
    btAtivo = false;
    luzes.forEach(l=> l.className = '');
    finishBateTempo();
  }, (fim - ctx.currentTime) * 1000 + 300);
}

document.getElementById('btTap').addEventListener('pointerdown', ev=>{
  ev.preventDefault();
  if(!btAtivo) return;
  const ctx = getCtx();
  const agora = ctx.currentTime;
  playTambor(ctx, agora);
  // batida do metrônomo mais próxima (ignorando a contagem inicial)
  let melhor = -1, dist = Infinity;
  for(let i=BT_CONTAGEM;i<btTempos.length;i++){
    const d = Math.abs(agora - btTempos[i]);
    if(d < dist){ dist = d; melhor = i; }
  }
  const fb = document.getElementById('btFeedback');
  if(melhor < 0 || dist > BT_QUASE * ajFatorTempo()){
    fb.textContent = agora < btTempos[BT_CONTAGEM] - BT_QUASE * ajFatorTempo() ? 'Espere a contagem…' : 'Escute o pulso…';
    fb.className = 'feedback';
    return;
  }
  if(btUsadas[melhor]) return;   // já bateu nessa batida
  btUsadas[melhor] = true;
  if(dist <= BT_JANELA * ajFatorTempo()){
    btHits++;
    document.getElementById('btHits').textContent = btHits;
    fb.textContent = 'No tempo! 👏'; fb.className = 'feedback good';
  } else {
    fb.textContent = agora < btTempos[melhor] ? 'Um pouquinho adiantado' : 'Um pouquinho atrasado';
    fb.className = 'feedback bad';
  }
});

function finishBateTempo(){
  mostrarResultado({
    chave:'sonata_scores_batetempo', campo:'points', valor:btHits, menorMelhor:false,
    emoji: btHits >= 12 ? '🎉' : btHits >= 6 ? '🙂' : '💪',
    texto:'Você bateu no tempo <span>' + btHits + '</span> de ' + BT_BATIDAS + ' vezes.',
    nomeJogo:'Bate no Tempo',
  });
}

// ---------- espelho de movimentos ----------
// Percussão corporal: o jogo mostra uma sequência de movimentos (com som);
// a criança faz os movimentos com o corpo e depois repete a sequência nos botões.
const MV_MOVIMENTOS = [
  {icon:'👏', name:'Palma',  som: playClap,  fala:'Bata palma!'},
  {icon:'🦵', name:'Coxa',   som: playCoxa,  fala:'Bata na coxa!'},
  {icon:'🫰', name:'Estalo', som: playEstalo, fala:'Estale os dedos!'},
  {icon:'🦶', name:'Pé',     som: playPe,    fala:'Bata o pé!'},
];
let mvSequencia = [], mvPasso = 0, mvBloqueado = true, mvRodadas = 0, mvVez = 0;
const mvEls = [];

function montarMvGrid(){
  const grid = document.getElementById('mvGrid');
  grid.innerHTML = ''; mvEls.length = 0;
  MV_MOVIMENTOS.forEach((m, i)=>{
    const b = document.createElement('button');
    b.className = 'obj-card';
    b.innerHTML = `<span>${m.icon}</span><span class="oname">${m.name}</span>`;
    b.addEventListener('click', ()=> clickMv(i));
    grid.appendChild(b);
    mvEls.push(b);
  });
}

function mostrarMovimento(i, duracao){
  const m = MV_MOVIMENTOS[i];
  try{ const ctx = getCtx(); m.som(ctx, ctx.currentTime); }catch(e){}
  const show = document.getElementById('mvShow');
  show.textContent = m.icon;
  show.classList.add('pulso');
  mvEls[i].classList.add('active');
  setTimeout(()=>{ show.classList.remove('pulso'); mvEls[i].classList.remove('active'); }, duracao);
}

function startEspelhoMov(){
  if(!exigirNome()) return;
  mvVez++;
  mvRodadas = 0;
  document.getElementById('mvShow').classList.remove('pulso');
  mvSequencia = [Math.floor(Math.random()*4), Math.floor(Math.random()*4)];
  montarMvGrid();
  showScreen('espelhomov');
  tocarSequenciaMv();
}

function tocarSequenciaMv(){
  mvBloqueado = true; mvPasso = 0;
  document.getElementById('mvLevel').textContent = mvSequencia.length;
  document.getElementById('mvBest').textContent = mvRodadas;
  const vez = ++mvVez;
  const passo = 900;
  mvSequencia.forEach((idx, k)=>{
    setTimeout(()=>{
      if(vez !== mvVez) return;
      document.getElementById('mvStatus').textContent = MV_MOVIMENTOS[idx].fala;
      mostrarMovimento(idx, 500);
    }, 700 + k * passo);
  });
  setTimeout(()=>{
    if(vez !== mvVez) return;
    document.getElementById('mvShow').textContent = '🪞';
    document.getElementById('mvStatus').textContent = 'Sua vez! Repita a sequência nos botões';
    mvBloqueado = false;
  }, 700 + mvSequencia.length * passo);
}

function clickMv(i){
  if(mvBloqueado) return;
  if(i === mvSequencia[mvPasso]){
    mostrarMovimento(i, 250);
    mvPasso++;
    if(mvPasso >= mvSequencia.length){
      mvBloqueado = true;
      mvRodadas++;
      document.getElementById('mvStatus').textContent = 'Isso! Agora com mais um movimento…';
      mvSequencia.push(Math.floor(Math.random()*4));
      setTimeout(()=>{ if(!document.getElementById('screen-espelhomov').hidden) tocarSequenciaMv(); }, 900);
    }
  } else {
    mvBloqueado = true;
    mvEls[i].classList.add('wrong');
    mvEls[mvSequencia[mvPasso]].classList.add('active');
    document.getElementById('mvStatus').textContent = 'Era ' + MV_MOVIMENTOS[mvSequencia[mvPasso]].name + '!';
    setTimeout(()=>{
      mvEls[i].classList.remove('wrong');
      finishEspelhoMov();
    }, 1300);
  }
}

function finishEspelhoMov(){
  mostrarResultado({
    chave:'sonata_scores_espelhomov', campo:'level', valor:mvRodadas, menorMelhor:false,
    emoji: mvRodadas >= 5 ? '🎉' : mvRodadas >= 2 ? '🙂' : '💪',
    texto:'Você completou <span>' + mvRodadas + '</span> ' + (mvRodadas === 1 ? 'rodada' : 'rodadas') + ' do espelho de movimentos.',
    nomeJogo:'Espelho de Movimentos',
  });
}
