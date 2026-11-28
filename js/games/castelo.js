// ---------- castelo da música ----------
// Jogo de plataforma: a Tia Vitória corre e pula pela fase, recolhe as notas
// musicais (cada nota toca a próxima nota de "Brilha, brilha, estrelinha"),
// encontra os 6 instrumentos e chega ao Castelo da Música.
// Não tem "fim de jogo": cair num buraco ou esbarrar num Desafinado só conta
// um tropeço e a Tia Vitória volta para a última bandeira.

// Mapa da fase (9 linhas de altura, cada caractere é um bloco de 40 px):
//   #  chão          =  bloco/plataforma     o  nota musical
//   @  início        e  Desafinado           c  bandeira (ponto de volta)
//   C  castelo       T V P R F S  instrumentos (Tambor, Violão, Piano,
//                                 tRompete, Flauta, Sino)
const CM_MAPA = [
  '                                                                                                                          ',
  '                                                                                                                          ',
  '                                                               R                                                          ',
  '                    ooo                 V            P    ooo ===              o o o              S                       ',
  '               oo   ===                 =                 ===                 =======      oo     =                       ',
  '     ooo                       ooo     ==          o  o                ooo                        =  oooo                 ',
  '  @         e             T           ===    e  c   ==            e  e           F    e c         =    e   e      C       ',
  '###############  ##############   #################    ################   #################  #############################',
  '###############  ##############   #################    ################   #################  #############################',
];
const CM_TILE = 40, CM_H = 360;
// Largura visível da fase: 640 no computador; no celular a câmera mostra um
// trecho menor (480) para a personagem e os objetos aparecerem maiores.
let cmVW = 640;
const CM_INSTRUMENTOS = {T:'Tambor', V:'Violão', P:'Piano', R:'Trompete', F:'Flauta', S:'Sino'};
// ----- a música da fase: "Brilha, brilha, estrelinha" (melodia tradicional, domínio público) -----
// Cada nota pega toca o próximo pedaço da música (2 tempos), com acompanhamento. Os pedaços
// são agendados um depois do outro no relógio do áudio, então pegar várias notas seguidas
// emenda a música no ritmo certo; parando de pegar, ela pausa e continua dali na próxima nota.
// A banda cresce com os instrumentos encontrados na fase.
const CM_TEMPO = 0.6;                    // segundos por tempo (100 batidas por minuto)
const CM_PEDACO = 2;                     // tempos tocados por nota pega
// melodia: [nota, duração em tempos]
const CM_BRILHA = [
  ['C4',1],['C4',1],['G4',1],['G4',1],['A4',1],['A4',1],['G4',2],
  ['F4',1],['F4',1],['E4',1],['E4',1],['D4',1],['D4',1],['C4',2],
  ['G4',1],['G4',1],['F4',1],['F4',1],['E4',1],['E4',1],['D4',2],
  ['G4',1],['G4',1],['F4',1],['F4',1],['E4',1],['E4',1],['D4',2],
  ['C4',1],['C4',1],['G4',1],['G4',1],['A4',1],['A4',1],['G4',2],
  ['F4',1],['F4',1],['E4',1],['E4',1],['D4',1],['D4',1],['C4',2],
];
// acorde de cada pedaço de 2 tempos (24 pedaços = a música inteira)
const CM_ACORDES = ['C','C','F','C','F','C','G','C', 'C','G','C','G','C','G','C','G', 'C','C','F','C','F','C','G','C'];
const CM_NOTAS_ACORDE = {C: ['C3','E3','G3'], F: ['F2','A2','C3'], G: ['G2','B2','D3']};
// a música em tempos: em cada tempo, a nota da melodia que começa nele (ou null) e quanto dura
const CM_TEMPOS = [];
CM_BRILHA.forEach(([nota, dur])=>{ CM_TEMPOS.push({nota, dur}); for(let k=1;k<dur;k++) CM_TEMPOS.push({nota: null}); });
function cmSubirOitava(n){ return n.slice(0, -1) + (Number(n.slice(-1)) + 1); }

// Agenda um tempo da música no instante t, com os instrumentos que já foram encontrados.
function cmTocarTempo(b, t, achados){
  const tempo = CM_TEMPOS[b % CM_TEMPOS.length];
  const acorde = CM_NOTAS_ACORDE[CM_ACORDES[Math.floor((b % CM_TEMPOS.length) / 2)]];
  const inicioPedaco = b % 2 === 0;
  const tem = nome=> achados.includes(nome);
  // melodia
  if(tempo.nota){
    const dur = tempo.dur * CM_TEMPO * 0.92;
    tocarNota(tem('Piano') ? 'piano' : 'marimba', tempo.nota, {quando: t, volume: 0.75, duracao: dur});
    if(tem('Flauta')) tocarNota('flauta', cmSubirOitava(tempo.nota), {quando: t, volume: 0.32, duracao: dur});
    if(tem('Trompete') && b % CM_TEMPOS.length >= 32) tocarNota('trompete', tempo.nota, {quando: t, volume: 0.3, duracao: dur});
  }
  // baixo (violoncelo) e harpa em arpejo: sempre
  if(inicioPedaco) tocarNota('violoncelo', acorde[0].replace(/\d/, d=> String(Math.max(2, Number(d) - 1))), {quando: t, volume: 0.45, duracao: CM_TEMPO * 1.8});
  tocarNota('harpa', inicioPedaco ? acorde[1] : acorde[2], {quando: t + CM_TEMPO / 2, volume: 0.28});
  // instrumentos encontrados
  if(tem('Violão') && inicioPedaco) acorde.forEach((n, k)=> tocarNota('violao', cmSubirOitava(n), {quando: t + k * 0.025, volume: 0.28}));
  if(tem('Tambor')) tocarNota('tambor', inicioPedaco ? 'C3' : 'G3', {quando: t, volume: inicioPedaco ? 0.7 : 0.4});
  if(tem('Sino') && b % 8 === 0) tocarNota('sino', 'C5', {quando: t, volume: 0.35});
}

// Toca `tempos` tempos a partir de onde a música parou, emendando no que já está agendado.
function cmTocarPedaco(tempos){
  try{
    const ctx = getCtx();
    const m = cm.musica;
    let t = Math.max(ctx.currentTime + 0.03, m.fim);
    if(t - ctx.currentTime > 3 * CM_PEDACO * CM_TEMPO) return;   // fila grande demais: não atrasa a música
    for(let k = 0; k < tempos; k++){ cmTocarTempo(m.batida, t, cm.achados); m.batida++; t += CM_TEMPO; }
    m.fim = t;
  }catch(e){ /* sem áudio */ }
}

const CM_FISICA = {andar:220, gravidade:1800, pulo:720, desafinado:45};

const CORES = {papel:'#F7F1E3', tinta:'#221A33', coral:'#E14E2A', teal:'#137566', tealEscuro:'#0B4038',
               ouro:'#E3A23A', ouroEscuro:'#6E4A0F', cinza:'#8C8799', pele:'#E9B98F', cabelo:'#3B2418'};

let cm = null;          // estado da partida
let cmLoopId = 0;
const cmTeclas = {esq:false, dir:false, pulo:false};

function cmSolido(col, lin){
  if(col < 0) return true;                                  // parede invisível no começo
  if(lin < 0 || lin >= CM_MAPA.length || col >= CM_MAPA[0].length) return false;
  const ch = CM_MAPA[lin][col];
  return ch === '#' || ch === '=';
}

function cmNovaPartida(){
  const s = {notas:[], instrumentos:[], inimigos:[], bandeiras:[], castelo:null,
             notasPegas:0, musica:{batida:0, fim:0}, achados:[], tropecos:0, inicio:performance.now(),
             fim:false, aviso:null};
  CM_MAPA.forEach((linha, lin)=>{
    [...linha].forEach((ch, col)=>{
      const x = col * CM_TILE, y = lin * CM_TILE;
      if(ch === '@') s.jogadora = {x: x + 7, y: y - 12, vx:0, vy:0, w:26, h:52, noChao:false, olhando:1,
                                   passo:0, coyote:0, piscando:0, volta:{x: x + 7, y: y - 12}};
      else if(ch === 'o') s.notas.push({x: x + 20, y: y + 20, pega:false});
      else if(ch === 'e') s.inimigos.push({x: x + 4, y: y + 8, w:32, h:32, vx:-CM_FISICA.desafinado, feliz:false, subida:0});
      else if(ch === 'c') s.bandeiras.push({x: x + 20, y: y + 40, ativa:false});
      else if(ch === 'C') s.castelo = {x: x - 80, y: y + 40};
      else if(CM_INSTRUMENTOS[ch]){
        const nome = CM_INSTRUMENTOS[ch];
        s.instrumentos.push({x: x + 20, y: y + 20, nome, icon: instruments.find(i=> i.name === nome).icon, pego:false});
      }
    });
  });
  s.totalNotas = s.notas.length;
  return s;
}

function startCastelo(){
  if(!exigirNome()) return;
  cm = cmNovaPartida();
  cmTeclas.esq = cmTeclas.dir = cmTeclas.pulo = false;
  document.getElementById('cmIntro').hidden = false;
  document.getElementById('cmCanvas').hidden = true;
  document.getElementById('cmAviso').hidden = true;
  cmAtualizarPlacar();
  showScreen('castelo');
  cmAtualizarAbertura();
  cmAjustarCanvas();
}

document.getElementById('cmComecar').addEventListener('click', ()=>{
  cmPrepararFolha();
  document.getElementById('cmIntro').hidden = true;
  document.getElementById('cmCanvas').hidden = false;
  cmAjustarCanvas();
  try{ getCtx(); }catch(e){}
  cm.inicio = performance.now();
  cmIniciarLoop();
});

// ----- tela e controles -----
function cmAjustarCanvas(){
  const canvas = document.getElementById('cmCanvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const larguraTela = document.querySelector('#screen-castelo .cm-palco').clientWidth || 640;
  cmVW = larguraTela < 560 ? 480 : 640;
  canvas.style.aspectRatio = cmVW + ' / ' + CM_H;
  canvas.width = cmVW * dpr; canvas.height = CM_H * dpr;
}
document.querySelector('#screen-castelo .cm-palco').addEventListener('contextmenu', ev=> ev.preventDefault());
window.addEventListener('resize', ()=>{ if(cm && !document.getElementById('screen-castelo').hidden){ cmAjustarCanvas(); cmDesenhar(); } });

const CM_MAPA_TECLAS = {ArrowLeft:'esq', KeyA:'esq', ArrowRight:'dir', KeyD:'dir', ArrowUp:'pulo', KeyW:'pulo', Space:'pulo'};
window.addEventListener('keydown', ev=>{
  if(document.getElementById('screen-castelo').hidden) return;
  const k = CM_MAPA_TECLAS[ev.code];
  if(k){ cmTeclas[k] = true; ev.preventDefault(); }
});
window.addEventListener('keyup', ev=>{
  const k = CM_MAPA_TECLAS[ev.code];
  if(k) cmTeclas[k] = false;
});
// Botões na tela (celular/tablet): segurar = andar; vários dedos ao mesmo tempo.
document.querySelectorAll('#screen-castelo [data-tecla]').forEach(b=>{
  const k = b.dataset.tecla;
  const solta = ev=>{ ev.preventDefault(); cmTeclas[k] = false; b.classList.remove('apertado'); };
  b.addEventListener('pointerdown', ev=>{
    ev.preventDefault();
    cmTeclas[k] = true; b.classList.add('apertado');
    try{ b.setPointerCapture(ev.pointerId); }catch(e){ /* sem captura: o botão ainda funciona */ }
  });
  b.addEventListener('pointerup', solta);
  b.addEventListener('pointercancel', solta);
  b.addEventListener('contextmenu', ev=> ev.preventDefault());
});

// ----- laço do jogo -----
function cmIniciarLoop(){
  const id = ++cmLoopId;
  let anterior = performance.now(), acumulado = 0;
  const PASSO = 1/60;
  function quadro(agora){
    if(id !== cmLoopId || !cm || cm.fim) return;
    if(document.getElementById('screen-castelo').hidden){ cmLoopId++; return; }   // saiu do jogo
    acumulado += Math.min(0.1, (agora - anterior) / 1000);
    anterior = agora;
    while(acumulado >= PASSO){ cmAtualizar(PASSO); acumulado -= PASSO; }
    cmDesenhar();
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

function cmMover(corpo, dx, dy){
  // move em x e depois em y, encostando nos blocos sólidos
  corpo.x += dx;
  let c0 = Math.floor(corpo.x / CM_TILE), c1 = Math.floor((corpo.x + corpo.w - 0.01) / CM_TILE);
  let l0 = Math.floor(corpo.y / CM_TILE), l1 = Math.floor((corpo.y + corpo.h - 0.01) / CM_TILE);
  let bateuX = false;
  for(let l=l0;l<=l1;l++){
    if(dx > 0 && cmSolido(c1, l)){ corpo.x = c1 * CM_TILE - corpo.w; bateuX = true; break; }
    if(dx < 0 && cmSolido(c0, l)){ corpo.x = (c0 + 1) * CM_TILE; bateuX = true; break; }
  }
  corpo.y += dy;
  c0 = Math.floor(corpo.x / CM_TILE); c1 = Math.floor((corpo.x + corpo.w - 0.01) / CM_TILE);
  l0 = Math.floor(corpo.y / CM_TILE); l1 = Math.floor((corpo.y + corpo.h - 0.01) / CM_TILE);
  let chao = false, teto = false;
  for(let c=c0;c<=c1;c++){
    if(dy > 0 && cmSolido(c, l1)){ corpo.y = l1 * CM_TILE - corpo.h; chao = true; break; }
    if(dy < 0 && cmSolido(c, l0)){ corpo.y = (l0 + 1) * CM_TILE; teto = true; break; }
  }
  return {bateuX, chao, teto};
}

function cmToca(a, b){ return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

function cmTropeco(texto){
  const j = cm.jogadora;
  cm.tropecos++;
  cmAtualizarPlacar();
  cmMostrarAviso(texto);
  if(!tocarNota('violoncelo', 'C2', {volume: 0.7, duracao: 0.3})) tocarNotaOuSint('piano', 130, {duracao: 0.3});
  return j;
}

function cmAtualizar(dt){
  const j = cm.jogadora;
  // andar
  const dir = (cmTeclas.dir ? 1 : 0) - (cmTeclas.esq ? 1 : 0);
  j.vx = dir * CM_FISICA.andar;
  if(dir) j.olhando = dir;
  // pular (com um pouquinho de tolerância depois de sair da beirada)
  j.coyote = j.noChao ? 0.1 : Math.max(0, j.coyote - dt);
  if(cmTeclas.pulo && j.coyote > 0 && !j.pulando){
    j.vy = -CM_FISICA.pulo; j.coyote = 0; j.pulando = true;
    tocarNota('marimba', 'G5', {volume: 0.25});
  }
  if(!cmTeclas.pulo){
    j.pulando = false;
    if(j.vy < -250) j.vy = -250;   // soltar o botão cedo = pulo mais baixo
  }
  j.vy = Math.min(900, j.vy + CM_FISICA.gravidade * dt);
  const r = cmMover(j, j.vx * dt, j.vy * dt);
  if(r.chao || r.teto) j.vy = 0;
  const estavaNoAr = !j.noChao;
  j.noChao = r.chao;
  // logo depois de tocar o chão, mostra o quadro da aterrissagem (agachadinha)
  j.aterrissou = (estavaNoAr && j.noChao) ? 0.12 : Math.max(0, (j.aterrissou || 0) - dt);
  j.passo = (j.noChao && dir) ? j.passo + dt * 10 : 0;
  if(j.piscando > 0) j.piscando -= dt;

  // caiu num buraco
  if(j.y > CM_H + 60){
    cmTropeco('Ops! Caiu no buraco. Tente de novo!');
    j.x = j.volta.x; j.y = j.volta.y; j.vx = j.vy = 0; j.piscando = 1.2;
  }

  // notas e instrumentos: a área de "pegar" é generosa (jogo para crianças) e vai até o
  // alto da cabeça desenhada, que é mais alta que a área de colisão com o chão
  const alcance = {x: j.x - 6, y: j.y - 14, w: j.w + 12, h: j.h + 14};
  cm.notas.forEach(n=>{
    if(!n.pega && cmToca(alcance, {x:n.x - 22, y:n.y - 26, w:44, h:52})){
      n.pega = true; cm.notasPegas++;
      tocarNota('xilofone', 'C6', {volume: 0.18});   // brilhinho na hora de pegar
      cmTocarPedaco(CM_PEDACO);                      // e o próximo pedaço da música
      cmAtualizarPlacar();
    }
  });

  // instrumentos
  cm.instrumentos.forEach(ins=>{
    if(!ins.pego && cmToca(alcance, {x:ins.x - 24, y:ins.y - 24, w:48, h:48})){
      ins.pego = true; cm.achados.push(ins.nome);
      playInstrument(ins.nome);
      cmMostrarAviso(ins.icon + ' Você encontrou o ' + ins.nome + '!');
      cmAtualizarPlacar();
    }
  });

  // bandeiras: passou por ela, ela vira o ponto de volta
  cm.bandeiras.forEach(b=>{
    if(!b.ativa && j.x > b.x - 10){
      b.ativa = true; j.volta = {x: b.x - 13, y: b.y - j.h - 40};
      tocarFrase('harpa', [['C5',0],['E5',0.1],['G5',0.2]], {volume: 0.6});
      cmMostrarAviso('🎼 Bandeira! Se cair, você volta aqui.');
    }
  });

  // Desafinados: andam de um lado para o outro sem cair das beiradas
  cm.inimigos.forEach(e=>{
    if(e.feliz){ e.subida += dt; return; }
    const frente = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
    const colFrente = Math.floor(frente / CM_TILE), linPe = Math.floor((e.y + e.h + 1) / CM_TILE);
    const linCorpo = Math.floor((e.y + e.h / 2) / CM_TILE);
    if(cmSolido(colFrente, linCorpo) || !cmSolido(colFrente, linPe)) e.vx = -e.vx;
    e.x += e.vx * dt;
    if(cmToca(j, e)){
      const caindoEmCima = j.vy > 0 && (j.y + j.h) - e.y < 22;
      if(caindoEmCima){
        // pulou em cima: o Desafinado fica afinado e feliz!
        e.feliz = true;
        j.vy = -CM_FISICA.pulo * 0.6;
        tocarFrase('xilofone', [['C5',0],['E5',0.08],['G5',0.16],['C6',0.24]], {volume: 0.7});
      } else if(j.piscando <= 0){
        cmTropeco('Esbarrou num Desafinado! Pule em cima dele para afiná-lo.');
        j.piscando = 1.2;
        j.vx = 0; j.vy = -350;
        cmMover(j, (j.x < e.x ? -1 : 1) * 40, 0);
      }
    }
  });

  // chegou ao castelo
  if(cm.castelo && j.x + j.w > cm.castelo.x + 70 && j.noChao) cmChegou();
}

function cmChegou(){
  cm.fim = true;
  const segundos = Math.round((performance.now() - cm.inicio) / 1000);
  // no castelo, a banda toca a música inteira, com todos os instrumentos encontrados
  try{
    const ctx = getCtx(); let t = Math.max(ctx.currentTime + 0.3, cm.musica.fim + CM_TEMPO);
    for(let b = 0; b < CM_TEMPOS.length; b++){ cmTocarTempo(b, t, cm.achados); t += CM_TEMPO; }
    if(cm.achados.includes('Sino')) tocarNota('sino', 'C6', {quando: t, volume: 0.4});
  }catch(e){}
  cmDesenhar();
  cmMostrarAviso('🏰 Você chegou ao Castelo da Música!');
  const pontos = cm.notasPegas + cm.achados.length * 5;
  const todos = cm.achados.length === Object.keys(CM_INSTRUMENTOS).length;
  setTimeout(()=>{
    mostrarResultado({
      chave:'sonata_scores_castelo', campo:'points', valor:pontos, menorMelhor:false,
      emoji: todos ? '🏰' : '🎉',
      titulo: todos ? 'A banda está completa!' : 'Você chegou ao castelo!',
      texto: 'Você juntou <span>' + cm.notasPegas + '</span> de ' + cm.totalNotas + ' notas e <span>' + cm.achados.length +
             '</span> de 6 instrumentos em ' + segundos + ' segundos' +
             (cm.tropecos ? ', com ' + cm.tropecos + (cm.tropecos === 1 ? ' tropeço.' : ' tropeços.') : ', sem nenhum tropeço!') +
             (todos ? '' : '<br>Volte para achar os instrumentos que faltaram!'),
      nomeJogo:'Castelo da Música',
    });
  }, 3200);
}

// ----- placar e avisos (fora do canvas) -----
function cmAtualizarPlacar(){
  document.getElementById('cmNotas').textContent = cm.notasPegas + '/' + cm.totalNotas;
  document.getElementById('cmTropecos').textContent = cm.tropecos;
  document.getElementById('cmInstr').innerHTML = Object.values(CM_INSTRUMENTOS).map(nome=>{
    const icon = instruments.find(i=> i.name === nome).icon;
    return `<span class="${cm.achados.includes(nome) ? 'achado' : ''}" title="${nome}">${icon}</span>`;
  }).join('');
}
let cmAvisoTimer = null;
function cmMostrarAviso(texto){
  const el = document.getElementById('cmAviso');
  el.textContent = texto; el.hidden = false;
  clearTimeout(cmAvisoTimer);
  cmAvisoTimer = setTimeout(()=> el.hidden = true, 1800);
}

// ----- desenho -----
function cmDesenhar(){
  if(!cm) return;
  const canvas = document.getElementById('cmCanvas');
  const g = canvas.getContext('2d');
  const esc = canvas.width / cmVW;
  g.setTransform(esc, 0, 0, esc, 0, 0);
  const j = cm.jogadora;
  const larguraFase = CM_MAPA[0].length * CM_TILE;
  const camX = Math.max(0, Math.min(larguraFase - cmVW, j.x - cmVW * 0.36));
  const t = performance.now() / 1000;

  // céu
  const ceu = g.createLinearGradient(0, 0, 0, CM_H);
  ceu.addColorStop(0, '#FCE9C8'); ceu.addColorStop(1, CORES.papel);
  g.fillStyle = ceu; g.fillRect(0, 0, cmVW, CM_H);

  // pauta musical ao fundo (anda devagar: dá sensação de profundidade)
  g.save(); g.translate(-camX * 0.2, 0);
  g.strokeStyle = 'rgba(34,26,51,0.10)'; g.lineWidth = 1.5;
  for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(camX * 0.2 - 10, 50 + i * 10); g.lineTo(camX * 0.2 + cmVW + 10, 50 + i * 10); g.stroke(); }
  g.fillStyle = 'rgba(34,26,51,0.12)'; g.font = '28px serif';
  for(let x=60; x<larguraFase; x+=260) g.fillText(x % 520 === 60 ? '♫' : '♩', x, 82);
  g.restore();

  // morros
  g.save(); g.translate(-camX * 0.45, 0);
  g.fillStyle = 'rgba(19,117,102,0.16)';
  for(let x=-100; x<larguraFase; x+=360){
    g.beginPath(); g.ellipse(x + 180, 300, 220, 110, 0, Math.PI, 0); g.fill();
  }
  g.restore();

  g.save(); g.translate(-Math.round(camX), 0);

  // castelo
  if(cm.castelo) cmDesenharCastelo(g, cm.castelo.x, cm.castelo.y, t);

  // blocos
  const c0 = Math.floor(camX / CM_TILE), c1 = c0 + Math.ceil(cmVW / CM_TILE) + 1;
  for(let l=0;l<CM_MAPA.length;l++){
    for(let c=c0;c<=c1;c++){
      const ch = CM_MAPA[l][c];
      const x = c * CM_TILE, y = l * CM_TILE;
      if(ch === '#'){
        g.fillStyle = CORES.tealEscuro; g.fillRect(x, y, CM_TILE, CM_TILE);
        if(!cmSolido(c, l - 1)){
          g.fillStyle = CORES.teal; g.fillRect(x, y, CM_TILE, 12);
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, CM_TILE, 3);
        }
      } else if(ch === '='){
        g.fillStyle = CORES.ouro; g.fillRect(x + 1, y + 1, CM_TILE - 2, CM_TILE - 2);
        g.fillStyle = CORES.ouroEscuro; g.globalAlpha = 0.35;
        g.fillRect(x + 1, y + CM_TILE - 7, CM_TILE - 2, 6); g.globalAlpha = 1;
        // teclas de piano desenhadas no bloco
        g.fillStyle = 'rgba(110,74,15,0.35)'; g.fillRect(x + 12, y + 6, 5, 16); g.fillRect(x + 24, y + 6, 5, 16);
      }
    }
  }

  // bandeiras
  cm.bandeiras.forEach(b=>{
    g.fillStyle = CORES.tinta; g.fillRect(b.x - 2, b.y - 90, 4, 90);
    g.fillStyle = b.ativa ? CORES.coral : CORES.cinza;
    g.beginPath(); g.moveTo(b.x + 2, b.y - 88); g.lineTo(b.x + 40, b.y - 76); g.lineTo(b.x + 2, b.y - 64); g.fill();
    g.fillStyle = '#fff'; g.font = '14px serif'; g.fillText('♪', b.x + 9, b.y - 71);
  });

  // notas
  g.textAlign = 'center'; g.textBaseline = 'middle';
  cm.notas.forEach((n, i)=>{
    if(n.pega) return;
    const bob = Math.sin(t * 3 + i) * 3;
    g.fillStyle = CORES.coral; g.font = 'bold 28px serif';
    g.fillText(i % 2 ? '♪' : '♫', n.x, n.y + bob);
  });

  // instrumentos
  cm.instrumentos.forEach((ins, i)=>{
    if(ins.pego) return;
    const bob = Math.sin(t * 2 + i) * 4;
    g.fillStyle = 'rgba(227,162,58,' + (0.35 + 0.15 * Math.sin(t * 4)) + ')';
    g.beginPath(); g.arc(ins.x, ins.y + bob, 22, 0, Math.PI * 2); g.fill();
    g.font = '28px sans-serif'; g.fillText(ins.icon, ins.x, ins.y + bob + 2);
  });

  // Desafinados
  cm.inimigos.forEach(e=> cmDesenharDesafinado(g, e, t));

  // Tia Vitória (pisca depois de um tropeço)
  if(!(j.piscando > 0 && Math.floor(t * 12) % 2)) cmDesenharPersonagem(g, j);

  g.restore();
  g.textAlign = 'start'; g.textBaseline = 'alphabetic';
}

// ----- personagens -----
// Os personagens são as folhas de sprites da turminha (js/personagens.js). A criança joga
// com a Tia Vitória ou cria o próprio personagem: escolhe um modelo (que define o tipo de
// cabelo e a roupa) e as cores da pele, do cabelo, da roupa e da calça.
const CM_CORES = {
  pele:   [['#F6D7C3', 'Bem clara'], ['#EDB792', 'Clara'], ['#D79A6B', 'Morena clara'], ['#B07345', 'Morena'], ['#8A5530', 'Marrom'], ['#5E3820', 'Marrom escura']],
  cabelo: [['#1A1716', 'Preto'], ['#4A2A18', 'Castanho escuro'], ['#7A4A28', 'Castanho'], ['#B5532E', 'Ruivo'], ['#E8C26C', 'Loiro'], ['#8251C4', 'Roxo'], ['#3A7BD5', 'Azul'], ['#E8609A', 'Rosa']],
  roupa:  [['#1F8A4C', 'Verde'], ['#2F6FD0', 'Azul'], ['#E8609A', 'Rosa'], ['#F4B81F', 'Amarelo'], ['#9152BE', 'Roxo'], ['#E14E2A', 'Vermelho'], ['#20A4A8', 'Turquesa'], ['#F2F0EA', 'Branco']],
  calca:  [['#24345A', 'Jeans'], ['#2B2B2E', 'Preta'], ['#7A5230', 'Marrom'], ['#5A7D3A', 'Verde'], ['#C9B48A', 'Bege']],
};
const CM_NA_MAO = [['nada', 'Nada'], ['batuta', '🪄 Batuta'], ['raio', '⚡ Raio'], ['clave', '🎼 Clave de sol']];
// Tia Vitória: o desenho original, com a batuta de regente
const TIA_VITORIA = {modelo: 'tia-vitoria', pele: null, cabelo: null, roupa: null, calca: null, naMao: 'batuta'};
const CM_PERSONAGEM_PADRAO = {modelo: 'jade', pele: null, cabelo: null, roupa: null, calca: null, naMao: 'clave'};

// Escolha salva neste aparelho: {usar:'vitoria'|'meu', meu:{modelo, pele, cabelo, roupa, calca, naMao}}
function cmLerEscolha(){
  try{
    const e = JSON.parse(localStorage.getItem('sonata_personagem') || 'null');
    if(e && e.meu && SPRITES[e.meu.modelo]){
      return {usar: e.usar === 'meu' ? 'meu' : 'vitoria', meu: Object.assign({}, CM_PERSONAGEM_PADRAO, e.meu)};
    }
    if(e && e.meu)   // escolha do formato antigo (boneco desenhado): guarda só o que ainda existe
      return {usar: e.usar === 'meu' ? 'meu' : 'vitoria', meu: Object.assign({}, CM_PERSONAGEM_PADRAO, {naMao: e.meu.naMao || 'clave'})};
  }catch(err){}
  return {usar: 'vitoria', meu: Object.assign({}, CM_PERSONAGEM_PADRAO)};
}
function cmSalvarEscolha(){ try{ localStorage.setItem('sonata_personagem', JSON.stringify(cmEscolha)); }catch(err){} }
let cmEscolha = cmLerEscolha();
function cmAparencia(){ return cmEscolha.usar === 'meu' ? cmEscolha.meu : TIA_VITORIA; }

// A folha pintada é preparada em segundo plano; enquanto isso, usa a anterior (ou nenhuma).
let cmFolha = null, cmFolhaChave = '';
function cmPrepararFolha(){
  const ap = cmAparencia();
  const chave = JSON.stringify(ap);
  if(chave === cmFolhaChave) return Promise.resolve(cmFolha);
  cmFolhaChave = chave;
  return folhaPintada(ap).then(f=>{ if(cmFolhaChave === chave) cmFolha = f; return f; });
}

const CM_ALTURA_PERSONAGEM = 60;   // altura na tela (px do jogo) do personagem parado
function cmDesenharPersonagem(g, j){
  if(!cmFolha) return;
  const [linha, coluna] = quadroDoPersonagem(j);
  const mao = desenharQuadroPersonagem(g, cmFolha, linha, coluna, j.x + j.w / 2, j.y + j.h + 1, CM_ALTURA_PERSONAGEM);
  const tipo = cmAparencia().naMao;
  if(tipo && tipo !== 'nada'){
    g.save();
    g.translate(mao.x, mao.y);
    if(linha === 1 || linha === 3) g.scale(-1, 1);   // olhando para a esquerda
    cmDesenharObjetoNaMao(g, tipo, {x: 0, y: 0});
    g.restore();
  }
}

// Objeto que o personagem segura: batuta, raio ou clave de sol.
function cmDesenharObjetoNaMao(g, tipo, mao){
  if(!tipo || tipo === 'nada') return;
  g.save();
  g.translate(mao.x, mao.y);
  if(tipo === 'batuta'){
    g.strokeStyle = '#F4EEE0'; g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(9, -9); g.stroke();
  } else if(tipo === 'raio'){
    // raio amarelo com brilho, apontando para cima
    g.rotate(0.35);
    g.shadowColor = 'rgba(255,214,64,0.9)'; g.shadowBlur = 6;
    g.fillStyle = '#FFD23F'; g.strokeStyle = '#B97F00'; g.lineWidth = 0.8; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(2, -22); g.lineTo(-5, -9); g.lineTo(0, -9); g.lineTo(-3, 1);
    g.lineTo(6, -12); g.lineTo(1, -12); g.lineTo(6, -22);
    g.closePath(); g.fill(); g.shadowBlur = 0; g.stroke();
  } else if(tipo === 'clave'){
    // clave de sol desenhada em traço, dourada
    g.strokeStyle = '#D9A43A'; g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(1.5, 4);                                   // gancho de baixo
    g.quadraticCurveTo(-2.5, 4.5, -2, 2);
    g.lineTo(1.5, -21);                                 // haste até o alto
    g.bezierCurveTo(4.5, -24, 6, -18, 0.5, -13.5);      // laço de cima
    g.bezierCurveTo(-5, -9, -5, -2.5, 0.5, -2);         // barriga
    g.bezierCurveTo(5.5, -1.5, 5, -8, 1, -8);           // espiral para dentro
    g.bezierCurveTo(-1.5, -8, -1.5, -5, 0.8, -4.8);
    g.stroke();
    g.fillStyle = '#D9A43A'; g.beginPath(); g.arc(-1.6, 3, 1.3, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// Retrato grande do personagem escolhido na tela de abertura.
function cmDesenharRetrato(){
  const c = document.getElementById('cmRetrato');
  if(!c) return;
  cmPrepararFolha().then(f=>{
    if(!f) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = 120 * dpr; c.height = 150 * dpr;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 120, 150);
    const mao = desenharQuadroPersonagem(g, f, 0, 0, 56, 146, 128);
    const tipo = cmAparencia().naMao;
    if(tipo && tipo !== 'nada'){ g.save(); g.translate(mao.x, mao.y); g.scale(1.7, 1.7); cmDesenharObjetoNaMao(g, tipo, {x: 0, y: 0}); g.restore(); }
  });
}

// ----- criador de personagem -----
function cmLinhaOpcoes(caixa, titulo){
  const linha = document.createElement('div');
  linha.className = 'cm-linha';
  const rot = document.createElement('span');
  rot.className = 'cm-rotulo'; rot.textContent = titulo;
  const opcoes = document.createElement('div');
  opcoes.className = 'cm-opcoes';
  linha.appendChild(rot); linha.appendChild(opcoes); caixa.appendChild(linha);
  return opcoes;
}
function cmEscolher(campo, valor){
  cmEscolha.meu[campo] = valor;
  cmSalvarEscolha();
  cmMontarCriador();
  cmDesenharRetrato();
}
function cmMontarCriador(){
  const caixa = document.getElementById('cmCriador');
  caixa.innerHTML = '';
  const meu = cmEscolha.meu;

  // modelos: cada um traz um tipo de cabelo e de roupa
  const modelos = cmLinhaOpcoes(caixa, 'Cabelo e roupa');
  modelos.classList.add('cm-modelos');
  Object.entries(SPRITES).forEach(([id, m])=>{
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cm-modelo' + (meu.modelo === id ? ' escolhido' : '');
    const mini = document.createElement('canvas'); mini.width = 96; mini.height = 112;
    const txt = document.createElement('span'); txt.textContent = m.cabelo + ' · ' + m.roupa;
    b.appendChild(mini); b.appendChild(txt);
    b.addEventListener('click', ()=> cmEscolher('modelo', id));
    modelos.appendChild(b);
    // miniatura já com as cores escolhidas
    folhaPintada(Object.assign({}, meu, {modelo: id})).then(f=>{
      const g = mini.getContext('2d'); g.clearRect(0, 0, 96, 112);
      desenharQuadroPersonagem(g, f, 0, 0, 48, 108, 96);
    });
  });

  const linhas = [['pele', 'Pele'], ['cabelo', 'Cor do cabelo'], ['roupa', 'Cor da roupa']];
  if(SPRITES[meu.modelo] && SPRITES[meu.modelo].calca) linhas.push(['calca', 'Cor da calça']);
  linhas.forEach(([campo, titulo])=>{
    const opcoes = cmLinhaOpcoes(caixa, titulo);
    const original = document.createElement('button');
    original.type = 'button';
    original.className = 'cm-chip' + (!meu[campo] ? ' escolhido' : '');
    original.textContent = 'Original';
    original.addEventListener('click', ()=> cmEscolher(campo, null));
    opcoes.appendChild(original);
    CM_CORES[campo].forEach(([cor, nome])=>{
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-cor' + (meu[campo] === cor ? ' escolhido' : '');
      b.style.background = cor;
      b.title = nome; b.setAttribute('aria-label', titulo + ': ' + nome);
      b.addEventListener('click', ()=> cmEscolher(campo, cor));
      opcoes.appendChild(b);
    });
  });

  const mao = cmLinhaOpcoes(caixa, 'Na mão');
  CM_NA_MAO.forEach(([valor, rotulo])=>{
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cm-chip' + (meu.naMao === valor ? ' escolhido' : '');
    b.textContent = rotulo;
    b.addEventListener('click', ()=> cmEscolher('naMao', valor));
    mao.appendChild(b);
  });
}

function cmAtualizarAbertura(){
  const meu = cmEscolha.usar === 'meu';
  document.getElementById('cmUsarVitoria').classList.toggle('escolhido', !meu);
  document.getElementById('cmUsarMeu').classList.toggle('escolhido', meu);
  document.getElementById('cmCriador').hidden = !meu;
  const nome = nameInput.value.trim();
  document.getElementById('cmIntroTitulo').textContent = meu ? ('Ajude ' + (nome || 'você') + ' a chegar ao castelo!') : 'Ajude a Tia Vitória!';
  if(meu) cmMontarCriador();
  cmDesenharRetrato();
}
document.getElementById('cmUsarVitoria').addEventListener('click', ()=>{ cmEscolha.usar = 'vitoria'; cmSalvarEscolha(); cmAtualizarAbertura(); });
document.getElementById('cmUsarMeu').addEventListener('click', ()=>{ cmEscolha.usar = 'meu'; cmSalvarEscolha(); cmAtualizarAbertura(); });

function cmDesenharDesafinado(g, e, t){
  if(e.feliz){
    // virou uma nota feliz que sobe e some
    if(e.subida > 1.5) return;
    g.globalAlpha = Math.max(0, 1 - e.subida / 1.5);
    g.fillStyle = CORES.coral; g.font = 'bold 30px serif';
    g.fillText('♪', e.x + 16, e.y + 16 - e.subida * 60);
    g.globalAlpha = 1;
    return;
  }
  const cx = e.x + 16, cy = e.y + 20, sobe = Math.abs(Math.sin(t * 6 + e.x)) * 3;
  // haste da nota, torta
  g.strokeStyle = '#5E5A6B'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx + 10, cy - sobe); g.quadraticCurveTo(cx + 16, cy - 18 - sobe, cx + 8, cy - 26 - sobe); g.stroke();
  // corpo
  g.fillStyle = CORES.cinza;
  g.beginPath(); g.ellipse(cx, cy + 2 - sobe, 15, 12, -0.25, 0, Math.PI * 2); g.fill();
  // olhos bravos e boca torta
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(cx - 5, cy - sobe, 3.2, 0, Math.PI * 2); g.arc(cx + 5, cy - sobe, 3.2, 0, Math.PI * 2); g.fill();
  g.fillStyle = CORES.tinta;
  g.beginPath(); g.arc(cx - 5 + Math.sign(e.vx), cy - sobe, 1.6, 0, Math.PI * 2); g.arc(cx + 5 + Math.sign(e.vx), cy - sobe, 1.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = CORES.tinta; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(cx - 9, cy - 6 - sobe); g.lineTo(cx - 2, cy - 4 - sobe); g.moveTo(cx + 9, cy - 6 - sobe); g.lineTo(cx + 2, cy - 4 - sobe); g.stroke();
  g.beginPath(); g.moveTo(cx - 5, cy + 7 - sobe); g.lineTo(cx - 1, cy + 5 - sobe); g.lineTo(cx + 2, cy + 8 - sobe); g.lineTo(cx + 5, cy + 6 - sobe); g.stroke();
}

function cmDesenharCastelo(g, x, chao, t){
  const W = 240, H = 200, topo = chao - H;
  // corpo
  g.fillStyle = '#F3D9B1'; g.fillRect(x + 30, topo + 60, W - 60, H - 60);
  // torres
  [[x, 70], [x + W - 70, 70]].forEach(([tx, tw])=>{
    g.fillStyle = '#EBC995'; g.fillRect(tx, topo + 20, tw, H - 20);
    g.fillStyle = CORES.coral;
    g.beginPath(); g.moveTo(tx - 8, topo + 22); g.lineTo(tx + tw / 2, topo - 40); g.lineTo(tx + tw + 8, topo + 22); g.fill();
    // bandeirinha com nota
    g.fillStyle = CORES.tinta; g.fillRect(tx + tw / 2 - 1.5, topo - 70, 3, 32);
    g.fillStyle = CORES.ouro;
    const ond = Math.sin(t * 4 + tx) * 3;
    g.beginPath(); g.moveTo(tx + tw / 2 + 1, topo - 70); g.lineTo(tx + tw / 2 + 28, topo - 62 + ond); g.lineTo(tx + tw / 2 + 1, topo - 54); g.fill();
    // janela
    g.fillStyle = CORES.teal; g.beginPath(); g.arc(tx + tw / 2, topo + 70, 12, Math.PI, 0); g.fillRect(tx + tw / 2 - 12, topo + 70, 24, 20); g.fill();
  });
  // ameias
  g.fillStyle = '#F3D9B1';
  for(let i=0;i<6;i++) g.fillRect(x + 36 + i * 30, topo + 44, 18, 18);
  // porta
  g.fillStyle = CORES.tealEscuro;
  g.beginPath(); g.moveTo(x + W / 2 - 28, chao); g.lineTo(x + W / 2 - 28, chao - 60); g.arc(x + W / 2, chao - 60, 28, Math.PI, 0); g.lineTo(x + W / 2 + 28, chao); g.fill();
  g.fillStyle = CORES.ouro; g.font = 'bold 26px serif'; g.textAlign = 'center';
  g.fillText('𝄞', x + W / 2, chao - 62);
  // letreiro
  g.fillStyle = CORES.tinta; g.font = '600 15px Fraunces, serif';
  g.fillText('Castelo da Música', x + W / 2, topo + 100);
  g.textAlign = 'start';
}
