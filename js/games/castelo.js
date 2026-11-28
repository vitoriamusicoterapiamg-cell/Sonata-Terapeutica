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
// "Brilha, brilha, estrelinha" (melodia tradicional, domínio público)
const CM_MELODIA = ['C4','C4','G4','G4','A4','A4','G4', 'F4','F4','E4','E4','D4','D4','C4',
                    'G4','G4','F4','F4','E4','E4','D4', 'G4','G4','F4','F4','E4','E4','D4'];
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
             notasPegas:0, notaMelodia:0, achados:[], tropecos:0, inicio:performance.now(),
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
  j.noChao = r.chao;
  j.passo = (j.noChao && dir) ? j.passo + dt * 10 : 0;
  if(j.piscando > 0) j.piscando -= dt;

  // caiu num buraco
  if(j.y > CM_H + 60){
    cmTropeco('Ops! Caiu no buraco. Tente de novo!');
    j.x = j.volta.x; j.y = j.volta.y; j.vx = j.vy = 0; j.piscando = 1.2;
  }

  // notas
  cm.notas.forEach(n=>{
    if(!n.pega && cmToca(j, {x:n.x - 12, y:n.y - 14, w:24, h:28})){
      n.pega = true; cm.notasPegas++;
      const nota = CM_MELODIA[cm.notaMelodia % CM_MELODIA.length];
      cm.notaMelodia++;
      tocarNotaOuSint('marimba', freqDaNota(nota), {volume: 0.9});
      cmAtualizarPlacar();
    }
  });

  // instrumentos
  cm.instrumentos.forEach(ins=>{
    if(!ins.pego && cmToca(j, {x:ins.x - 18, y:ins.y - 18, w:36, h:36})){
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
  // a banda toca: cada instrumento encontrado, e depois o começo da melodia
  try{
    const ctx = getCtx(); let t = ctx.currentTime + 0.1;
    cm.achados.forEach(nome=>{ instrumentSynth[nome](ctx, t); t += 0.45; });
    CM_MELODIA.slice(0, 7).forEach((n, i)=> tocarNota('piano', n, {quando: t + 0.2 + i * 0.32, volume: 0.6}));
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
// A Tia Vitória foi desenhada a partir das fotos dela: cabelo preto, longo e
// liso, repartido ao meio; pele morena; olhos esverdeados com delineado; batom
// rosado; brincos de bolinha e colar dourados; vestido verde-esmeralda de cetim.
// Cada criança também pode criar o próprio personagem (cmCriador).
const TIA_VITORIA = {pele:'#C98C62', cabelo:'#15161B', estilo:'liso', roupa:'vestido', corRoupa:'#0F6B57',
                     olho:'#5B6B3A', maquiagem:true, joias:true, naMao:'batuta'};
const CM_OPCOES = {
  pele:     ['#F2D3BD','#E2B48F','#C98C62','#A0673F','#6E4429','#4A2C1D'],
  cabelo:   ['#15161B','#4A2E1D','#8A5A35','#D9B26A','#B5532E','#7B4FA8'],
  estilo:   [['liso','Longo'],['curto','Curto'],['cacheado','Cacheado'],['black','Cacheado grande'],['rabo','Rabo de cavalo']],
  naMao:    [['nada','Nada'],['batuta','🪄 Batuta'],['raio','⚡ Raio'],['clave','🎼 Clave de sol']],
  roupa:    [['vestido','Vestido'],['camiseta','Camiseta']],
  corRoupa: ['#0F6B57','#E14E2A','#2F6FD0','#E3A23A','#8E4FB5','#E06A9A'],
  olho:     ['#3B2A20','#5B6B3A','#3A6EA5'],
};
const CM_PERSONAGEM_PADRAO = {pele:'#E2B48F', cabelo:'#4A2E1D', estilo:'black', roupa:'camiseta', corRoupa:'#2F6FD0',
                              olho:'#3B2A20', maquiagem:false, joias:false, naMao:'clave'};

// Escolha salva neste aparelho: {usar:'vitoria'|'meu', meu:{...aparência}}
function cmLerEscolha(){
  try{
    const e = JSON.parse(localStorage.getItem('sonata_personagem') || 'null');
    if(e && e.meu){
      const meu = Object.assign({}, CM_PERSONAGEM_PADRAO, e.meu);
      if(!e.meu.naMao) meu.naMao = e.meu.batuta ? 'batuta' : 'nada';   // escolhas salvas antes desta opção
      delete meu.batuta;
      return {usar: e.usar === 'meu' ? 'meu' : 'vitoria', meu};
    }
  }catch(err){}
  return {usar:'vitoria', meu: Object.assign({}, CM_PERSONAGEM_PADRAO)};
}
function cmSalvarEscolha(){ try{ localStorage.setItem('sonata_personagem', JSON.stringify(cmEscolha)); }catch(err){} }
let cmEscolha = cmLerEscolha();
function cmAparencia(){ return cmEscolha.usar === 'meu' ? cmEscolha.meu : TIA_VITORIA; }

// clareia (f>0) ou escurece (f<0) uma cor #rrggbb
function cmTom(hex, f){
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v=> Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return '#' + c.map(v=> v.toString(16).padStart(2, '0')).join('');
}

// Personagens no estilo "chibi": cabeça grande, olhos grandes e brilhantes,
// contorno marrom em todas as partes, mangas bufantes e sapatinhos.
// Origem nos pés, olhando para a direita; cerca de 60 unidades de altura.

// Pinta uma forma (caminho criado por `caminho`) com cor e contorno.
function cmForma(g, caminho, cor, contorno, lw){
  g.beginPath(); caminho(); g.fillStyle = cor; g.fill();
  if(contorno){ g.strokeStyle = contorno; g.lineWidth = lw || 1.3; g.lineJoin = 'round'; g.stroke(); }
}
// Braço ou perna: traço arredondado com contorno.
function cmMembro(g, pontos, largura, cor, contorno){
  const tracar = ()=>{
    g.beginPath(); g.moveTo(pontos[0], pontos[1]);
    if(pontos.length === 6) g.quadraticCurveTo(pontos[2], pontos[3], pontos[4], pontos[5]);
    else g.lineTo(pontos[2], pontos[3]);
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  tracar(); g.strokeStyle = contorno; g.lineWidth = largura + 2.4; g.stroke();
  tracar(); g.strokeStyle = cor; g.lineWidth = largura; g.stroke();
}
// Cabelo fofo feito de círculos: primeiro o contorno (círculos maiores), depois o recheio.
function cmNuvem(g, circulos, cor, contorno){
  g.fillStyle = contorno;
  circulos.forEach(([x, y, r])=>{ g.beginPath(); g.arc(x, y, r + 1.25, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = cor;
  circulos.forEach(([x, y, r])=>{ g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
}
function cmCachinhos(g, pontos, cor){   // risquinhos claros que dão textura aos cachos
  g.strokeStyle = cor; g.lineWidth = 0.9; g.lineCap = 'round';
  pontos.forEach(([x, y])=>{ g.beginPath(); g.arc(x, y, 1.8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
}

function cmDesenharPersonagem(g, j, ap){
  ap = ap || cmAparencia();
  const cx = j.x + j.w / 2, base = j.y + j.h;
  const andando = j.noChao && Math.abs(j.vx) > 0;
  const bal = andando ? Math.sin(j.passo) : 0;          // -1..1
  const noAr = !j.noChao;
  const pele = ap.pele, peleC = cmTom(ap.pele, -0.5);   // C = contorno
  const cab = ap.cabelo, cabC = cmTom(ap.cabelo, -0.55), cabB = cmTom(ap.cabelo, 0.3);
  const roupa = ap.corRoupa, roupaC = cmTom(roupa, -0.5), roupaS = cmTom(roupa, -0.2), roupaB = cmTom(roupa, 0.25);
  const ouro = '#E8B23A', ouroC = '#9A6A12';
  const camiseta = ap.roupa === 'camiseta';
  const jeans = '#24345A', jeansC = '#141C33';
  const H = {x: 2, y: -44, r: 11.5};                    // cabeça
  const vento = noAr ? -3 : (andando ? -1.5 - Math.abs(bal) : 0);

  g.save();
  g.translate(cx, base);
  // sombrinha no chão
  if(j.noChao){
    g.fillStyle = 'rgba(110,74,15,0.18)';
    g.beginPath(); g.ellipse(0, 0.6, 11, 2.2, 0, 0, Math.PI * 2); g.fill();
  }
  g.scale(j.olhando, 1);

  // ---------- pernas e sapatos ----------
  const p1 = noAr ? {x:-5, y:-5} : {x:-3.5 + bal * 3, y:-3};
  const p2 = noAr ? {x: 5.5, y:-6} : {x: 3.5 - bal * 3, y:-3};
  [p1, p2].forEach((p, i)=>{
    const quadril = {x: i ? 3.2 : -3.2, y: -20};
    if(camiseta){
      cmMembro(g, [quadril.x, quadril.y, p.x, p.y], 5.2, jeans, jeansC);
      g.fillStyle = '#3A5590'; g.fillRect(p.x - 3, p.y - 2.6, 6, 1.6);     // barra dobrada
    } else {
      cmMembro(g, [quadril.x, quadril.y, p.x, p.y], 3.8, pele, peleC);
    }
    // sapato: tênis com a calça, sapatinho boneca com o vestido
    cmForma(g, ()=> g.ellipse(p.x + 1.2, p.y + 0.6, 4.4, 2.6, 0, 0, Math.PI * 2), camiseta ? '#1E2A4A' : '#2A2230', '#120E16', 1.1);
    g.fillStyle = '#fff';
    if(camiseta){ g.fillRect(p.x - 3, p.y + 1.6, 8.6, 1.3); g.fillRect(p.x + 0.3, p.y - 1.4, 2.4, 0.9); }
    else { g.beginPath(); g.ellipse(p.x + 2.6, p.y - 0.4, 1.3, 0.6, -0.3, 0, Math.PI * 2); g.fill(); }
  });

  g.translate(0, -3);   // corpo e cabeça um pouco acima: pernas mais compridas

  // ---------- cabelo de trás ----------
  if(ap.estilo === 'liso'){
    cmForma(g, ()=>{
      g.moveTo(-8.5, -50);
      g.quadraticCurveTo(-14 + vento, -36, -12 + vento * 1.6, -21);
      g.quadraticCurveTo(-7 + vento, -17, -1, -21);
      g.quadraticCurveTo(-3, -32, -1, -40);
      g.closePath();
    }, cab, cabC);
  } else if(ap.estilo === 'rabo'){
    cmForma(g, ()=>{
      g.moveTo(-6, -53);
      g.quadraticCurveTo(-19 + vento, -52, -16 + vento * 1.5, -33);
      g.quadraticCurveTo(-13 + vento, -27, -10 + vento, -31);
      g.quadraticCurveTo(-12 + vento, -42, -5, -47);
      g.closePath();
    }, cab, cabC);
    g.strokeStyle = cabB; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-11, -50); g.quadraticCurveTo(-15 + vento, -44, -14 + vento, -36); g.stroke();
  } else if(ap.estilo === 'black'){
    const c = [[H.x - 2, H.y - 3, 15]];
    for(let k=0;k<13;k++){
      const a = Math.PI * 0.55 + (k / 12) * Math.PI * 1.55;   // do lado da nuca até o alto da testa
      c.push([H.x - 2 + Math.cos(a) * 15, H.y - 3 + Math.sin(a) * 14.5, 5.6]);
    }
    cmNuvem(g, c, cab, cabC);
    cmCachinhos(g, [[-14,-50],[-13,-40],[-6,-61],[3,-62],[-15,-58],[-10,-33]], cabB);
  } else if(ap.estilo === 'cacheado'){
    cmNuvem(g, [[-6,-40,4.6],[-8,-47,5],[-6,-54,5]], cab, cabC);
  }

  // ---------- braço de trás ----------
  const maoTras = noAr ? {x:-10, y:-33} : {x:-7.5 - bal * 2.5, y:-19.5};
  cmMembro(g, [-4.5, -29, -7, -24, maoTras.x, maoTras.y], 3.6, cmTom(pele, -0.08), peleC);

  // ---------- roupa ----------
  if(camiseta){
    cmForma(g, ()=>{ g.moveTo(-7, -19); g.lineTo(7.5, -19); g.lineTo(7.2, -15.5); g.lineTo(-7, -15.5); g.closePath(); }, jeans, jeansC);
    cmForma(g, ()=>{
      g.moveTo(-6.5, -32); g.quadraticCurveTo(0, -34, 6.8, -32);
      g.lineTo(7.8, -18.5); g.lineTo(-7.5, -18.5); g.closePath();
    }, roupa, roupaC);
    g.strokeStyle = roupaS; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-2, -32.4); g.quadraticCurveTo(0.5, -30.6, 3, -32.6); g.stroke();   // gola
    g.fillStyle = '#fff'; g.font = 'bold 8px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('♫', 1.5, -25);
  } else {
    // saia rodada com pregas
    cmForma(g, ()=>{
      g.moveTo(-6, -22); g.lineTo(6.5, -22);
      g.quadraticCurveTo(11, -15, 12.5, -9.5);
      g.quadraticCurveTo(9.5, -8, 6.5, -9); g.quadraticCurveTo(3, -7.5, 0, -8.8);
      g.quadraticCurveTo(-3.5, -7.5, -6.5, -9); g.quadraticCurveTo(-9.5, -8, -12, -9.5);
      g.quadraticCurveTo(-10.5, -15, -6, -22); g.closePath();
    }, roupa, roupaC);
    g.strokeStyle = roupaS; g.lineWidth = 0.9;
    [[-2.5,-21,-6,-9.4],[2.5,-21,4,-9.2],[0,-21,-1,-9]].forEach(([a,b,c,d])=>{ g.beginPath(); g.moveTo(a,b); g.lineTo(c,d); g.stroke(); });
    // corpete
    cmForma(g, ()=>{ g.moveTo(-6, -32); g.quadraticCurveTo(0, -34, 6.5, -32); g.lineTo(6.6, -21.5); g.lineTo(-6, -21.5); g.closePath(); }, roupa, roupaC);
    // faixa na cintura
    cmForma(g, ()=> g.rect(-6.3, -23.4, 13.2, 2.4), roupaS, roupaC, 1);
    g.strokeStyle = roupaB; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-3.5, -30.5); g.quadraticCurveTo(-4.3, -27.5, -3.3, -24.5); g.stroke();
    // golinha branca (com joias, um colar de bolinhas douradas no lugar)
    if(!ap.joias){
      cmForma(g, ()=>{ g.moveTo(-3.5, -32.6); g.quadraticCurveTo(-2.2, -29.4, 0.6, -31.6); g.quadraticCurveTo(3, -29.4, 4.6, -32.6); g.closePath(); }, '#FFFDF7', '#B9AE98', 0.8);
    }
  }
  // pescoço
  g.fillStyle = cmTom(pele, -0.1); g.fillRect(-1.8, -35, 4, 3.5);
  if(ap.joias && !camiseta){
    g.fillStyle = ouro;
    for(let k=0;k<7;k++){ const a = Math.PI * (0.15 + k * 0.7 / 6); g.beginPath(); g.arc(0.6 + Math.cos(a) * 4.6, -34.6 + Math.sin(a) * 3.2, 0.75, 0, Math.PI * 2); g.fill(); }
  }
  // manga bufante (vestido) ou manga curta (camiseta) do braço de trás
  if(!camiseta) cmForma(g, ()=> g.ellipse(-5.2, -29.8, 2.9, 2.4, -0.3, 0, Math.PI * 2), roupa, roupaC, 1.1);
  else cmForma(g, ()=>{ g.moveTo(-7.6, -32); g.lineTo(-4, -32.3); g.lineTo(-4.4, -27); g.lineTo(-8.6, -27.6); g.closePath(); }, roupa, roupaC, 1.1);

  // ---------- braço da frente (acenando) ----------
  const mao = noAr ? {x: 13, y: -43} : {x: 17 + bal * 0.6, y: -32.5 + bal * 0.8};
  cmMembro(g, [5.5, -29.5, 11, -30, mao.x - 1.2, mao.y + 0.4], 3.6, pele, peleC);
  cmForma(g, ()=> g.ellipse(mao.x + 0.4, mao.y - 1, 2.3, 3, 0.35, 0, Math.PI * 2), pele, peleC, 1.1);   // mão aberta
  if(!camiseta){
    cmForma(g, ()=> g.ellipse(6.2, -29.8, 3, 2.5, 0.3, 0, Math.PI * 2), roupa, roupaC, 1.1);
    g.strokeStyle = roupaB; g.lineWidth = 0.8; g.beginPath(); g.arc(6, -30.2, 1.5, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
  }
  else cmForma(g, ()=>{ g.moveTo(4, -32.4); g.lineTo(8, -31.8); g.lineTo(9.4, -27.2); g.lineTo(5, -26.6); g.closePath(); }, roupa, roupaC, 1.1);

  // ---------- cabeça ----------
  cmForma(g, ()=> g.arc(H.x, H.y, H.r, 0, Math.PI * 2), pele, peleC, 1.4);

  // ---------- cabelo da frente ----------
  const capa = (fimNuca)=> ()=>{           // "capacete" de cabelo com franja de lado
    g.moveTo(-9.8, fimNuca);
    g.quadraticCurveTo(-13.5, -58.5, 2, -57.2);
    g.quadraticCurveTo(14.6, -56.5, 13.4, -45.5);
    g.quadraticCurveTo(10.5, -51.5, 4.5, -51.6);
    g.quadraticCurveTo(0.5, -51, -1.5, -47.5);
    g.quadraticCurveTo(-3.8, -44, -4.6, fimNuca + 1.5);
    g.closePath();
  };
  if(ap.estilo === 'liso'){
    cmForma(g, capa(-36), cab, cabC);
    g.strokeStyle = cabB; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-6, -53); g.quadraticCurveTo(-1, -56.5, 6, -55.6); g.stroke();
    g.beginPath(); g.moveTo(-8, -48); g.quadraticCurveTo(-8.6, -42, -7.6, -38); g.stroke();
  } else if(ap.estilo === 'rabo'){
    cmForma(g, capa(-41), cab, cabC);
    g.strokeStyle = cabB; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-6, -53); g.quadraticCurveTo(-1, -56.5, 6, -55.6); g.stroke();
    // laço
    const laco = '#F26B9A', lacoC = '#A3305A';
    cmForma(g, ()=>{ g.moveTo(-7, -54); g.lineTo(-12.5, -59); g.lineTo(-11.5, -51.5); g.closePath(); }, laco, lacoC, 1);
    cmForma(g, ()=>{ g.moveTo(-7, -54); g.lineTo(-3.5, -60.5); g.lineTo(-1.8, -54); g.closePath(); }, laco, lacoC, 1);
    cmForma(g, ()=> g.arc(-6.4, -54.6, 1.8, 0, Math.PI * 2), laco, lacoC, 1);
  } else if(ap.estilo === 'curto'){
    cmNuvem(g, [[-7,-46,4.2],[-6,-52,4.4],[-1,-55.5,4.6],[5,-56,4.4],[10,-52.5,3.6],[12,-48.3,2.6],[-7.5,-41,3.2]], cab, cabC);
    cmCachinhos(g, [[-3,-55],[4,-56],[-7,-48]], cabB);
  } else if(ap.estilo === 'cacheado'){
    cmNuvem(g, [[-7,-46,4.6],[-6.5,-52.5,5],[-1,-56.5,5.2],[5.5,-57,5],[10.8,-53,4.2],[13,-48,3],[-8,-40.5,3.6]], cab, cabC);
    cmCachinhos(g, [[-4,-56],[3,-58],[9,-54],[-8,-48]], cabB);
  } else if(ap.estilo === 'black'){
    cmNuvem(g, [[-7,-46,5.2],[-6.5,-53,5.6],[-0.5,-57.5,5.8],[6,-58,5.4],[11.3,-54,4.4],[13.5,-49,3]], cab, cabC);
    cmCachinhos(g, [[-4,-57],[3,-59],[9.5,-55],[-8.5,-49]], cabB);
  }

  // ---------- orelha e brinco ----------
  cmForma(g, ()=> g.ellipse(-3.2, -42.5, 2.6, 3.3, 0, 0, Math.PI * 2), pele, peleC, 1.2);
  g.strokeStyle = peleC; g.lineWidth = 0.8;
  g.beginPath(); g.arc(-3, -42.4, 1.3, -0.5 * Math.PI, 0.5 * Math.PI); g.stroke();
  if(ap.joias) cmForma(g, ()=> g.arc(-3.4, -37.8, 1.6, 0, Math.PI * 2), ouro, ouroC, 0.8);

  // ---------- rosto ----------
  // sobrancelha
  g.strokeStyle = cabC; g.lineWidth = 0.9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(5.3, -49.3); g.quadraticCurveTo(7.3, -50.6, 9.4, -49.6); g.stroke();
  // olho grande e brilhante
  cmForma(g, ()=> g.ellipse(7.4, -44.6, 2.5, 3.3, 0, 0, Math.PI * 2), cmTom(ap.olho, -0.35), '#1A1210', 0.8);
  g.fillStyle = '#120C0A'; g.beginPath(); g.ellipse(7.7, -44.2, 1.4, 2, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(6.7, -45.9, 1, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(8.4, -43.1, 0.5, 0, Math.PI * 2); g.fill();
  if(ap.maquiagem){   // cílios
    g.strokeStyle = '#120C0A'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(9.4, -46.8); g.lineTo(10.9, -47.9); g.moveTo(9.8, -45.6); g.lineTo(11.3, -46.1); g.stroke();
  }
  // bochecha rosada
  g.fillStyle = 'rgba(240,120,120,0.42)';
  g.beginPath(); g.ellipse(6.2, -39.6, 2.4, 1.4, 0, 0, Math.PI * 2); g.fill();
  // sorriso
  g.strokeStyle = ap.maquiagem ? '#B83B5E' : peleC; g.lineWidth = ap.maquiagem ? 1.2 : 0.9;
  g.beginPath(); g.arc(10.4, -40.6, 1.9, 0.15 * Math.PI, 0.75 * Math.PI); g.stroke();

  cmDesenharObjetoNaMao(g, ap.naMao, {x: mao.x + 1, y: mao.y - 1});
  g.restore();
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
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = 120 * dpr; c.height = 150 * dpr;
  const g = c.getContext('2d');
  g.setTransform(dpr * 1.75, 0, 0, dpr * 1.75, 0, 0);   // espaço para o cabelo grande e o que estiver na mão
  g.clearRect(0, 0, 120, 150);
  cmDesenharPersonagem(g, {x:20, y:31, w:26, h:52, vx:0, noChao:true, olhando:1, passo:0});
}

// ----- criador de personagem -----
function cmMontarCriador(){
  const caixa = document.getElementById('cmCriador');
  caixa.innerHTML = '';
  const linhas = [
    ['pele', 'Pele'], ['estilo', 'Cabelo'], ['cabelo', 'Cor do cabelo'],
    ['roupa', 'Roupa'], ['corRoupa', 'Cor da roupa'], ['olho', 'Olhos'], ['naMao', 'Na mão'],
  ];
  linhas.forEach(([campo, titulo])=>{
    const linha = document.createElement('div');
    linha.className = 'cm-linha';
    const rot = document.createElement('span');
    rot.className = 'cm-rotulo'; rot.textContent = titulo;
    linha.appendChild(rot);
    const opcoes = document.createElement('div');
    opcoes.className = 'cm-opcoes';
    CM_OPCOES[campo].forEach(op=>{
      const valor = Array.isArray(op) ? op[0] : op;
      const b = document.createElement('button');
      b.type = 'button';
      if(Array.isArray(op)){ b.className = 'cm-chip'; b.textContent = op[1]; }
      else { b.className = 'cm-cor'; b.style.background = op; b.setAttribute('aria-label', titulo + ' ' + op); }
      if(cmEscolha.meu[campo] === valor) b.classList.add('escolhido');
      b.addEventListener('click', ()=>{
        cmEscolha.meu[campo] = valor;
        cmSalvarEscolha();
        opcoes.querySelectorAll('button').forEach(x=> x.classList.remove('escolhido'));
        b.classList.add('escolhido');
        cmDesenharRetrato();
      });
      opcoes.appendChild(b);
    });
    linha.appendChild(opcoes);
    caixa.appendChild(linha);
  });
  // extras
  const extras = document.createElement('div');
  extras.className = 'cm-linha';
  extras.innerHTML = '<span class="cm-rotulo">Extras</span><div class="cm-opcoes"></div>';
  [['joias','💛 Joias'], ['maquiagem','💄 Maquiagem']].forEach(([campo, rotulo])=>{
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cm-chip' + (cmEscolha.meu[campo] ? ' escolhido' : '');
    b.textContent = rotulo;
    b.addEventListener('click', ()=>{
      cmEscolha.meu[campo] = !cmEscolha.meu[campo];
      cmSalvarEscolha();
      b.classList.toggle('escolhido', cmEscolha.meu[campo]);
      cmDesenharRetrato();
    });
    extras.lastChild.appendChild(b);
  });
  caixa.appendChild(extras);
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
