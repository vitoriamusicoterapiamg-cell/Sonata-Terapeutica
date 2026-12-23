// ---------- castelo da música ----------
// Jogo de plataforma: a Tia Vitória corre e pula pela fase, recolhe as notas
// musicais (cada nota toca a próxima nota de "Brilha, brilha, estrelinha"),
// encontra os 6 instrumentos e chega ao Castelo da Música.
// São 3 corações: esbarrar num Desafinado ou cair num buraco tira um (quem cai volta
// para a última bandeira). Sem corações, o jogo acaba e a criança pode jogar de novo.

// Mapa da fase (9 linhas de altura, cada caractere é um bloco de 40 px):
//   #  chão          =  bloco/plataforma     o  nota musical
//   @  início        e  Desafinado           c  bandeira (ponto de volta)
//   C  castelo       T V P R F S  instrumentos (Tambor, Violão, Piano,
//                                 tRompete, Flauta, Sino)
//   m  plataforma que se move de um lado para o outro (vários m seguidos = uma plataforma)
//   Q D  queijo e pão de queijo (só nas fases com "itens", como Minas Gerais)
//   v  bloco da clave de sol: batendo a cabeça embaixo dele, sai uma clave que devolve um coração
//   b  tambor-trampolim: caindo em cima dele, a personagem quica bem alto
// Fases. Cada uma tem um mapa (9 linhas; cada caractere é um bloco de 40 px), um tema
// de cores e a música que as notas tocam. Símbolos do mapa: veja o comentário do topo.
const CM_FASES = [
  {
    nome: 'Campo', icone: '🌼', chave: 'sonata_scores_castelo',
    // "Brilha, brilha, estrelinha" (melodia tradicional, domínio público)
    melodia: ['C4','C4','G4','G4','A4','A4','G4', 'F4','F4','E4','E4','D4','D4','C4',
              'G4','G4','F4','F4','E4','E4','D4', 'G4','G4','F4','F4','E4','E4','D4'],
    tema: {ceu: ['#FCE9C8', '#F7F1E3'], fundo: 'pauta', morros: 'rgba(19,117,102,0.16)',
           chao: '#0B4038', grama: '#137566', bloco: 'piano'},
    mapa: [
    '                                                                                                                          ',
    '                                                                                                                          ',
    '                                                               R                                                          ',
    '                    ooo                 V            P    ooo ===              o o o              S                       ',
    '               oo   ===             v   =                 ===                 =======      oo   v =                       ',
    '     ooo                       ooo     ==          o  o                ooo                        =  oooo                 ',
    '  @         e             T           ===    e  c   ==            e  e           F    e c         =    e   e      C       ',
    '###############  ##############   #################    ################   #################  #############################',
    '###############  ##############   #################    ################   #################  #############################',
    ],
  },
  {
    nome: 'Floresta Encantada', icone: '🌳', chave: 'sonata_scores_castelo2',
    // "Hino à Alegria" (Beethoven, domínio público)
    melodia: ['E4','E4','F4','G4','G4','F4','E4','D4','C4','C4','D4','E4','E4','D4','D4',
              'E4','E4','F4','G4','G4','F4','E4','D4','C4','C4','D4','E4','D4','C4','C4'],
    tema: {ceu: ['#D9EBD3', '#F2F0DC'], fundo: 'arvores', morros: 'rgba(46,110,52,0.20)',
           chao: '#5C3B22', grama: '#4E9A3E', bloco: 'madeira'},
    mapa: [
    '                                                                                                                                  ',
    '                                                                                                                                  ',
    '                                              P                                         o S                                       ',
    '                       V        ooo     ooo  ===        R      o o o o               o    =                                       ',
    '              oo   v   =                ===                    =======       oo        =  =      o o                 v            ',
    '     ooo              == oo     mmmm                   o                    mmm     =  =  =             oooo    oo                ',
    '  @       e  mmm     ===    e               e    e c  mmmm   e    F     e           =  =  =  ec  mmmm     e  T e   e      C       ',
    '#############    ##############      ################      #################    ################      ############################',
    '#############    ##############      ################      #################    ################      ############################',
    ],
  },
  {
    nome: 'Minas Gerais', icone: '🧀', chave: 'sonata_scores_castelo3',
    // "Oh! Minas Gerais" (melodia tradicional de "Vieni sul mar"; versão de Manoel Araújo e
    // José Duduca de Morais), no tom da cifra (Lá). Cada nota pega toca a próxima nota do
    // refrão; o violão faz o acorde da cifra sempre que ele muda.
    // (bemóis: Db = Dó#, Gb = Fá#, Ab = Sol#)
    melodia: ['Db5','B4','A4','B4','A4',        // Ó, Minas Gerais
              'A4','Gb4','D4','Gb4','E4',       // Ó, Minas Gerais
              'A4','Gb4','A4','Ab4','E4',       // Quem te conhece
              'Ab4','Gb4','D4','Gb4','E4',      // Não esquece jamais
              'Db5','B4','A4','B4','A4'],       // Ó, Minas Gerais
    acordes: ['A','E','A','A7','A7',
              'D','D','D','D','A',
              'D','D','D','C#m','C#m',
              'C#m','D','D','D','A',
              'A','E','A','A','A'],
    tema: {ceu: ['#F6E3CF', '#F7F1E3'], fundo: 'minas', morros: 'rgba(150,110,70,0.14)',
           chao: '#8E4B2F', grama: '#6FA05A', bloco: 'tijolo'},
    // no lugar dos instrumentos: queijos (Q) e pães de queijo (D)
    itens: {Q: {nome: 'queijo', artigo: 'um queijo', img: 'queijo'}, D: {nome: 'pão de queijo', artigo: 'um pão de queijo', img: 'pao'}},
    termo: ['delícia mineira', 'delícias mineiras'],
    mapa: [
    '                                                                                                                                    ',
    '                                                                                                                                    ',
    '                                             Q                                         o D                                          ',
    '                    Q          ooD     oo   ===             o o o                   o    =        oo                                ',
    '             oo     =                  ===          oo      =======        oo    v    =  =                  v   Q                   ',
    '     oo            ==  oo      mmmm                                                =  =  =        mm    oo       oo                 ',
    '  @      e        ===     e                e    ec  mm    e    D     e    mmmm     =  =  =  e  c         e    e     e       C       ',
    '############   ###############      ###############    ##################      ##################    ###############################',
    '############   ###############      ###############    ##################      ##################    ###############################',
    ],
  },
  {
    nome: 'Acima das Nuvens', icone: '☁️', chave: 'sonata_scores_castelo4',
    // "Irmão Jacó" (Frère Jacques, melodia tradicional, domínio público)
    melodia: ['C4','D4','E4','C4', 'C4','D4','E4','C4', 'E4','F4','G4', 'E4','F4','G4',
              'G4','A4','G4','F4','E4','C4', 'G4','A4','G4','F4','E4','C4', 'C4','G3','C4', 'C4','G3','C4'],
    tema: {ceu: ['#D8E6F4', '#F3EEF6'], fundo: 'nuvens', morros: 'rgba(150,140,200,0.12)',
           chao: '#E6ECF5', grama: '#FFFFFF', bloco: 'nuvem'},
    mapa: [
    '                                                                                                                                        ',
    '         T                 oo                    P                     R                  F                        S                    ',
    '         o                    V                   o                   o o                  ooo                                          ',
    '                             ===    oo      ooo                            o o             ===            o                             ',
    '              ooo   v                       ===            o        v      ====   oo                                                    ',
    '     oooo                           mmmm                                                                 mmm   ooo     oo               ',
    '  @      b              e  b     e               b  e  c  mmm    e     b     e   mmmm    b      e   e  c           b  e  e      C       ',
    '##############   ##################      #################    ###################     ###################    ###########################',
    '##############   ##################      #################    ###################     ###################    ###########################',
    ],
  },
];
let cmFase = 0;                                    // índice da fase escolhida (lembrada no aparelho)
try{ cmFase = Math.min(CM_FASES.length - 1, Math.max(0, Number(localStorage.getItem('sonata_castelo_fase')) || 0)); }catch(e){}
let CM_MAPA = CM_FASES[0].mapa;                    // mapa da fase em jogo
const CM_TILE = 40, CM_H = 360;
// Largura visível da fase: 640 no computador; no celular a câmera mostra um
// trecho menor (480) para a personagem e os objetos aparecerem maiores.
let cmVW = 640;
const CM_INSTRUMENTOS = {T:'Tambor', V:'Violão', P:'Piano', R:'Trompete', F:'Flauta', S:'Sino'};
const CM_FISICA = {andar:220, gravidade:1800, pulo:720, desafinado:45, quique:830};
const CM_VIDAS = 3;   // corações: esbarrar num Desafinado ou cair num buraco tira um; sem corações, o jogo acaba

const CORES = {papel:'#F7F1E3', tinta:'#221A33', coral:'#E14E2A', teal:'#137566', tealEscuro:'#0B4038',
               ouro:'#E3A23A', ouroEscuro:'#6E4A0F', cinza:'#8C8799', pele:'#E9B98F', cabelo:'#3B2418'};

// imagens da fase de Minas (js/fase3-dados.js)
const CM_IMG_SRC = window.SONATA_FASE3 || {};
const CM_IMG = {};
Object.entries(CM_IMG_SRC).forEach(([k, src])=>{ const im = new Image(); im.src = src; CM_IMG[k] = im; });

let cm = null;          // estado da partida
let cmLoopId = 0;
const cmTeclas = {esq:false, dir:false, pulo:false};

function cmSolido(col, lin){
  if(col < 0) return true;                                  // parede invisível no começo
  if(lin < 0 || lin >= CM_MAPA.length || col >= CM_MAPA[0].length) return false;
  const ch = CM_MAPA[lin][col];
  return ch === '#' || ch === '=' || ch === 'v' || ch === 'b';
}

function cmNovaPartida(){
  const s = {notas:[], instrumentos:[], inimigos:[], bandeiras:[], plataformas:[], blocosUsados:{}, claves:[], castelo:null, fase:cmFase,
             notasPegas:0, notaMelodia:0, achados:[], vidas:CM_VIDAS, inicio:performance.now(),
             fim:false, aviso:null};
  CM_MAPA.forEach((linha, lin)=>{
    [...linha].forEach((ch, col)=>{
      const x = col * CM_TILE, y = lin * CM_TILE;
      if(ch === '@') s.jogadora = {x: x + 7, y: y - 12, vx:0, vy:0, w:26, h:52, noChao:false, olhando:1,
                                   passo:0, coyote:0, piscando:0, volta:{x: x + 7, y: y - 12}};
      else if(ch === 'o') s.notas.push({x: x + 20, y: y + 20, pega:false});
      else if(ch === 'e') s.inimigos.push({x: x + 4, y: y + 8, w:32, h:32, vx:-CM_FISICA.desafinado, feliz:false, subida:0});
      else if(ch === 'c') s.bandeiras.push({x: x + 20, y: y + 40, ativa:false});
      else if(ch === 'm' && linha[col - 1] !== 'm'){
        // plataforma móvel: anda para lá e para cá sobre o buraco
        let n = 1; while(linha[col + n] === 'm') n++;
        // o buraco embaixo: a plataforma vai de uma beirada à outra (encosta nas duas)
        const chao = CM_MAPA[CM_MAPA.length - 2];
        let esq = col; while(esq > 0 && chao[esq] !== '#') esq--;
        let dir = col + n; while(dir < chao.length - 1 && chao[dir] !== '#') dir++;
        const meio = (esq + 1 + dir) / 2 * CM_TILE;          // centro do buraco
        const folga = Math.max(0.8, (dir - esq - 1 - n) / 2 + 0.5) * CM_TILE;
        s.plataformas.push({x0: meio - n * CM_TILE / 2, x: meio - n * CM_TILE / 2, y: y, w: n * CM_TILE, h: 14, dx: 0,
                            amp: folga, vel: 1.15 + (col % 3) * 0.1, fase: col * 0.7});   // ~5 s para ir e voltar
      }
      else if(ch === 'C') s.castelo = {x: x - 80, y: y + 40};
      else if(CM_FASES[cmFase].itens && CM_FASES[cmFase].itens[ch]){
        // fase com itens próprios (ex.: queijos e pães de queijo em Minas)
        const it = CM_FASES[cmFase].itens[ch];
        s.instrumentos.push({x: x + 20, y: y + 20, nome: it.nome + ' ' + (s.instrumentos.length + 1), item: it, pego:false});
      }
      else if(!CM_FASES[cmFase].itens && CM_INSTRUMENTOS[ch]){
        const nome = CM_INSTRUMENTOS[ch];
        s.instrumentos.push({x: x + 20, y: y + 20, nome, icon: instruments.find(i=> i.name === nome).icon, pego:false});
      }
    });
  });
  s.totalNotas = s.notas.length;
  if(ajustes.casteloTranquilo) s.inimigos = [];   // ajuste "Castelo tranquilo": sem Desafinados
  return s;
}

function cmEscolherFase(i){
  cmFase = i;
  try{ localStorage.setItem('sonata_castelo_fase', String(i)); }catch(e){}
  CM_MAPA = CM_FASES[cmFase].mapa;
  cm = cmNovaPartida();
  cmAtualizarPlacar();
  document.querySelectorAll('#cmFases button').forEach((b, k)=> b.classList.toggle('escolhido', k === cmFase));
  cmTextoAbertura();
}
// Texto da abertura de acordo com a fase (instrumentos ou delícias mineiras) e com o ajuste "Castelo tranquilo".
function cmTextoAbertura(){
  const f = CM_FASES[cmFase];
  const total = CM_MAPA.join('').split('').filter(ch=> f.itens ? f.itens[ch] : CM_INSTRUMENTOS[ch]).length;
  const coisas = f.itens ? ('as ' + total + ' ' + f.termo[1]) : ('os ' + total + ' instrumentos');
  document.getElementById('cmIntroTexto').innerHTML = 'Pegue as notas 🎵, encontre ' + coisas + ' e chegue ao <b>Castelo da Música</b>. ' +
    (ajustes.casteloTranquilo
      ? 'Modo tranquilo: não há Desafinados e ninguém perde coração. Se cair num buraco, é só tentar de novo!'
      : 'Pule em cima dos Desafinados para afiná-los! Você tem <b>3 corações</b>: esbarrar num Desafinado ou cair num buraco tira um.');
}
// botões de escolha de fase na abertura
CM_FASES.forEach((f, i)=>{
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'cm-chip';
  b.textContent = f.icone + ' Fase ' + (i + 1) + ' · ' + f.nome;
  b.addEventListener('click', ()=> cmEscolherFase(i));
  document.getElementById('cmFases').appendChild(b);
});

function startCastelo(){
  if(!exigirNome()) return;
  ultimoJogo = startCastelo;   // "Jogar de novo" volta para cá, de onde quer que o jogo tenha sido aberto
  cmEscolherFase(cmFase);
  cmTeclas.esq = cmTeclas.dir = cmTeclas.pulo = false;
  document.getElementById('cmIntro').hidden = false;
  document.getElementById('cmPlay').hidden = true;
  document.getElementById('screen-castelo').classList.remove('cm-jogando');
  document.getElementById('cmCanvas').hidden = true;
  document.getElementById('cmAviso').hidden = true;
  cmAtualizarPlacar();
  showScreen('castelo');
  cmAtualizarAbertura();
  cmAjustarCanvas();
}

document.getElementById('cmComecar').addEventListener('click', async ()=>{
  const bt = document.getElementById('cmComecar');
  if(bt.disabled) return;
  try{ getCtx(); }catch(e){}
  // espera a folha do personagem ficar pronta (normalmente já está: é preparada na abertura)
  bt.disabled = true; const texto = bt.textContent; bt.textContent = 'Preparando…';
  try{ await cmPrepararFolha(); }catch(e){}
  bt.disabled = false; bt.textContent = texto;
  if(document.getElementById('screen-castelo').hidden) return;   // saiu enquanto preparava
  document.getElementById('cmIntro').hidden = true;
  document.getElementById('cmCanvas').hidden = false;
  document.getElementById('screen-castelo').classList.add('cm-jogando');
  window.scrollTo(0, 0);
  cmAjustarCanvas();
  cmDesenhar();
  document.getElementById('cmPlay').hidden = false;
});
document.getElementById('cmPlay').addEventListener('click', ()=>{
  if(!cm || document.getElementById('screen-castelo').hidden) return;
  try{ getCtx(); }catch(e){}
  document.getElementById('cmPlay').hidden = true;
  cmTeclas.esq = cmTeclas.dir = cmTeclas.pulo = false;
  cm.inicio = performance.now();
  cmIniciarLoop();
});

// ----- tela e controles -----
function cmAjustarCanvas(){
  const canvas = document.getElementById('cmCanvas');
  const palco = document.querySelector('#screen-castelo .cm-palco');
  // celular em pé: mostra um trecho menor da fase (tudo aparece maior); senão, o trecho normal
  const jogando = document.getElementById('screen-castelo').classList.contains('cm-jogando');
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  if(jogando){
    // durante o jogo: o jogo ocupa todo o espaço que sobra (em pé, mostra um trecho mais curto e tudo fica maior)
    const r = palco.getBoundingClientRect(), est = getComputedStyle(palco);
    const aw = Math.max(200, r.width - parseFloat(est.paddingLeft) - parseFloat(est.paddingRight));
    const ah = Math.max(150, r.height - parseFloat(est.paddingTop) - parseFloat(est.paddingBottom));
    cmVW = Math.round(Math.max(300, Math.min(640, CM_H * aw / ah)));
    const largura = Math.floor(Math.min(aw, ah * cmVW / CM_H));
    canvas.style.aspectRatio = 'auto';
    canvas.style.width = largura + 'px';
    canvas.style.height = Math.floor(largura * CM_H / cmVW) + 'px';
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(largura * dpr * CM_H / cmVW);
    return;
  }
  canvas.style.width = canvas.style.height = '';
  cmVW = Math.min(window.innerWidth, window.innerHeight * 1.9) < 600 ? 480 : 640;
  document.getElementById('screen-castelo').style.setProperty('--cm-aspecto', String(cmVW / CM_H));
  canvas.style.aspectRatio = cmVW + ' / ' + CM_H;
  // desenha na resolução real da tela (o jogo fica nítido mesmo bem grande)
  const largura = Math.max(320, palco.clientWidth || 640);
  canvas.width = Math.round(largura * dpr);
  canvas.height = Math.round(largura * dpr * CM_H / cmVW);
}
document.querySelector('#screen-castelo .cm-palco').addEventListener('contextmenu', ev=> ev.preventDefault());
document.getElementById('cmTela').appendChild(document.querySelector('#screen-castelo .cm-controles'));   // botões por cima do jogo
window.addEventListener('resize', ()=>{ if(cm && !document.getElementById('screen-castelo').hidden){ cmAjustarCanvas(); cmDesenhar(); } });
window.addEventListener('orientationchange', ()=> setTimeout(()=>{ if(cm && !document.getElementById('screen-castelo').hidden){ cmAjustarCanvas(); cmDesenhar(); } }, 350));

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

// Perde uma chance (esbarrou num Desafinado ou caiu num buraco). Sem chances: fim de jogo.
function cmPerderChance(aviso){
  const j = cm.jogadora;
  if(ajustes.casteloTranquilo){
    // ajuste "Castelo tranquilo": não perde coração, só volta e tenta de novo
    ajSomErro();
    j.piscando = 1.2;
    cmMostrarAviso(aviso + ' Tente de novo!');
    return true;
  }
  cm.vidas--;
  cmAtualizarPlacar();
  ajSomErro();
  j.piscando = 1.2;   // pisca um pouco, sem perder outra chance nesse tempo
  if(cm.vidas <= 0){ cmPerdeu(); return false; }
  cmMostrarAviso(aviso + (cm.vidas === 1 ? ' Só resta 1 coração!' : ' Restam ' + cm.vidas + ' corações.'));
  return true;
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
    if(j.vy < -250 && !j.quicando) j.vy = -250;   // soltar o botão cedo = pulo mais baixo (menos no quique do tambor)
  }
  if(j.vy >= 0) j.quicando = false;
  // plataformas móveis: andam e levam junto quem está em cima (no relógio do jogo)
  cm.relogio = (cm.relogio || 0) + dt;
  cm.plataformas.forEach(pl=>{
    const novoX = pl.x0 + Math.sin(cm.relogio * pl.vel + pl.fase) * pl.amp;
    pl.dx = novoX - pl.x; pl.x = novoX;
  });
  if(j.plataforma) cmMover(j, j.plataforma.dx, 0);

  j.vy = Math.min(900, j.vy + CM_FISICA.gravidade * dt);
  const peAntes = j.y + j.h;
  const r = cmMover(j, j.vx * dt, j.vy * dt);
  // bateu a cabeça num bloco da clave de sol: sai uma clave que devolve um coração
  if(r.teto){
    const lin = Math.floor((j.y - 2) / CM_TILE);
    for(let c = Math.floor(j.x / CM_TILE); c <= Math.floor((j.x + j.w - 1) / CM_TILE); c++){
      if(lin >= 0 && CM_MAPA[lin][c] === 'v' && !cm.blocosUsados[c + ',' + lin]){
        cm.blocosUsados[c + ',' + lin] = true;
        cm.claves.push({x: c * CM_TILE + 8, y: lin * CM_TILE - 4, w: 24, h: 32, vx: 70, vy: -330, pega: false, parada: false});
        tocarFrase('xilofone', [['G5',0],['C6',0.07],['E6',0.14]], {volume: 2.5});
        break;
      }
    }
  }
  if(r.chao || r.teto) j.vy = 0;
  // caiu em cima de um tambor-trampolim: quica bem alto
  if(r.chao){
    const linPe = Math.floor((j.y + j.h + 1) / CM_TILE);
    for(let c = Math.floor((j.x + 4) / CM_TILE); c <= Math.floor((j.x + j.w - 5) / CM_TILE); c++){
      if(CM_MAPA[linPe] && CM_MAPA[linPe][c] === 'b'){
        j.vy = -CM_FISICA.quique; j.quicando = true; r.chao = false; j.pulando = true;
        cm.tamborBatido = {c, l: linPe, t: 0.18};
        tocarNota('tambor', 'C3', {volume: 0.53});
        break;
      }
    }
  }
  if(cm.tamborBatido) cm.tamborBatido.t -= dt;
  // pousou numa plataforma? (só vindo de cima)
  j.plataforma = null;
  if(j.vy >= 0){
    for(const pl of cm.plataformas){
      const pe = j.y + j.h;
      if(peAntes <= pl.y + 4 && pe >= pl.y && j.x + j.w > pl.x + 2 && j.x < pl.x + pl.w - 2){
        j.y = pl.y - j.h; j.vy = 0; j.plataforma = pl; break;
      }
    }
  }
  const estavaNoAr = !j.noChao;
  j.noChao = r.chao || !!j.plataforma;
  // logo depois de tocar o chão, mostra o quadro da aterrissagem (agachadinha)
  j.aterrissou = (estavaNoAr && j.noChao) ? 0.12 : Math.max(0, (j.aterrissou || 0) - dt);
  j.passo = (j.noChao && dir) ? j.passo + dt * 10 : 0;
  if(j.piscando > 0) j.piscando -= dt;

  // caiu num buraco
  if(j.y > CM_H + 60 && !cm.fim){
    j.x = j.volta.x; j.y = j.volta.y; j.vx = j.vy = 0;   // volta para a última bandeira
    cmPerderChance('Ops! Caiu no buraco.');
  }

  // notas e instrumentos: a área de "pegar" é generosa (jogo para crianças) e vai até o
  // alto da cabeça desenhada, que é mais alta que a área de colisão com o chão
  const alcance = {x: j.x - 6, y: j.y - 14, w: j.w + 12, h: j.h + 14};
  cm.notas.forEach(n=>{
    if(!n.pega && cmToca(alcance, {x:n.x - 22, y:n.y - 26, w:44, h:52})){
      n.pega = true; cm.notasPegas++;
      const fase = CM_FASES[cm.fase];
      const k = cm.notaMelodia % fase.melodia.length;
      tocarNotaOuSint('marimba', freqDaNota(fase.melodia[k]), {volume: 0.82});
      // acompanhamento de violão quando o acorde muda (ou no começo da música)
      if(fase.acordes && (k === 0 || fase.acordes[k] !== fase.acordes[k - 1])) cmTocarAcorde(fase.acordes[k]);
      cm.notaMelodia++;
      cmAtualizarPlacar();
    }
  });

  // claves de sol: pulam para fora do bloco, caem e param no chão; pegar devolve um coração
  cm.claves.forEach(cl=>{
    if(cl.pega) return;
    if(!cl.parada){
      cl.vy = Math.min(700, cl.vy + CM_FISICA.gravidade * 0.7 * dt);
      const rc = cmMover(cl, cl.vx * dt, cl.vy * dt);
      if(rc.bateuX) cl.vx = -cl.vx;
      if(rc.chao){ cl.vy = 0; cl.vx *= 0.9; if(Math.abs(cl.vx) < 8) cl.parada = true; }
      if(cl.y > CM_H + 40) cl.pega = true;   // caiu num buraco: some
    }
    if(!cl.pega && cmToca(alcance, cl)){
      cl.pega = true;
      if(cm.vidas < CM_VIDAS){
        cm.vidas++;
        cmMostrarAviso('🎼 Clave de sol! Você ganhou um coração ❤️');
      } else {
        cm.notasPegas += 3;
        cmMostrarAviso('🎼 Clave de sol! Corações cheios: +3 notas de bônus');
      }
      tocarFrase('harpa', [['C5',0],['E5',0.08],['G5',0.16],['C6',0.24]], {volume: 0.85});
      cmAtualizarPlacar();
    }
  });

  // instrumentos
  cm.instrumentos.forEach(ins=>{
    if(!ins.pego && cmToca(alcance, {x:ins.x - 24, y:ins.y - 24, w:48, h:48})){
      ins.pego = true; cm.achados.push(ins.nome);
      if(ins.item){
        tocarFrase('xilofone', [['C5',0],['E5',0.09],['G5',0.18],['C6',0.27]], {volume: 2.5});
        cmMostrarAviso('Hmm! Você achou ' + ins.item.artigo + '!');
      } else {
        playInstrument(ins.nome);
        cmMostrarAviso(ins.icon + ' Você encontrou o ' + ins.nome + '!');
      }
      cmAtualizarPlacar();
    }
  });

  // bandeiras: passou por ela, ela vira o ponto de volta
  cm.bandeiras.forEach(b=>{
    if(!b.ativa && j.x > b.x - 10){
      b.ativa = true; j.volta = {x: b.x - 13, y: b.y - j.h - 40};
      tocarFrase('harpa', [['C5',0],['E5',0.1],['G5',0.2]], {volume: 0.85});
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
        tocarFrase('xilofone', [['C5',0],['E5',0.08],['G5',0.16],['C6',0.24]], {volume: 2.5});
      } else if(j.piscando <= 0 && !cm.fim){
        // esbarrou: perde uma chance e é empurrada para trás
        j.vx = 0; j.vy = -350;
        cmMover(j, (j.x < e.x ? -1 : 1) * 40, 0);
        cmPerderChance('Ai! Pule em cima do Desafinado para afiná-lo.');
      }
    }
  });

  // chegou ao castelo
  if(!cm.fim && cm.castelo && j.x + j.w > cm.castelo.x + 70 && j.noChao) cmChegou();
}

// Os Desafinados esbarraram 3 vezes: fim de jogo (sem entrar no quadro de pontos).
function cmPerdeu(){
  cm.fim = true;
  try{
    if(ajustes.calmo) tocarFrase('marimba', [['G4', 0], ['E4', 0.3], ['C4', 0.6]], {volume: 0.4});
    else tocarFrase('violoncelo', [['G3', 0, 0.3], ['F3', 0.32, 0.3], ['D3', 0.64, 0.3], ['C3', 0.96, 0.7]], {volume: 0.9});
  }catch(e){}
  cmDesenhar();
  cmMostrarAviso('Acabaram os corações!');
  setTimeout(()=>{
    document.getElementById('resultTitle').textContent = 'Fim de jogo!';
    document.getElementById('resultEmoji').textContent = '💪';
    document.getElementById('resultText').innerHTML =
      'Os 3 corações acabaram. Você juntou <span>' + cm.notasPegas + '</span> ' + (cm.notasPegas === 1 ? 'nota' : 'notas') +
      ' e <span>' + cm.achados.length + '</span> ' + ((CM_FASES[cm.fase].termo || ['instrumento','instrumentos'])[cm.achados.length === 1 ? 0 : 1]) +
      '.<br>Dica: pule em cima dos Desafinados e por cima dos buracos. Tente de novo!';
    document.getElementById('resultRank').textContent = '';
    showScreen('result');
  }, 1800);
}

// Acordes da cifra, como no violão (notas com bemol: Db = Dó#, Gb = Fá#, Ab = Sol#, Bb = Lá#)
const CM_ACORDES_VIOLAO = {
  'A':   ['A2','E3','A3','Db4','E4'],
  'A7':  ['A2','E3','G3','Db4','E4'],
  'E':   ['E3','B3','E4','Ab4','B4'],
  'D':   ['D3','A3','D4','Gb4'],
  'Dm':  ['D3','A3','D4','F4'],
  'C#m': ['Db3','Ab3','Db4','E4','Ab4'],
  'F#m': ['Gb3','Db4','Gb4','A4'],
  'F#':  ['Gb3','Db4','Gb4','Bb4'],
};
// Toca um acorde "dedilhado" para baixo, como uma batida de violão.
function cmTocarAcorde(nome, quando){
  const notas = CM_ACORDES_VIOLAO[nome];
  if(!notas) return;
  try{
    const ctx = getCtx(); const t = quando != null ? quando : ctx.currentTime;
    notas.forEach((n, i)=> tocarNota('violao', n, {quando: t + i * 0.022, volume: 0.2}));   // 4–5 notas juntas: cada uma mais baixa
  }catch(e){}
}

function cmChegou(){
  cm.fim = true;
  const segundos = Math.round((performance.now() - cm.inicio) / 1000);
  // a banda toca: cada instrumento encontrado, e depois o começo da melodia
  try{
    const ctx = getCtx(); let t = ctx.currentTime + 0.1;
    cm.achados.forEach(nome=>{ if(instrumentSynth[nome]){ instrumentSynth[nome](ctx, t); t += 0.45; } });
    const fz = CM_FASES[cm.fase];
    if(fz.acordes){
      // refrão inteiro: melodia no piano e acordes no violão
      fz.melodia.forEach((n, i)=>{
        const ti = t + 0.2 + i * 0.42;
        tocarNota('piano', n, {quando: ti, volume: 0.6});
        if(i === 0 || fz.acordes[i] !== fz.acordes[i - 1]) cmTocarAcorde(fz.acordes[i], ti);
      });
    } else fz.melodia.slice(0, 7).forEach((n, i)=> tocarNota('piano', n, {quando: t + 0.2 + i * 0.32, volume: 0.6}));
  }catch(e){}
  cmDesenhar();
  cmMostrarAviso('🏰 Você chegou ao Castelo da Música!');
  const pontos = cm.notasPegas + cm.achados.length * 5;
  const total = cm.instrumentos.length;
  const todos = cm.achados.length === total;
  const [termo1, termoN] = CM_FASES[cm.fase].termo || ['instrumento', 'instrumentos'];
  setTimeout(()=>{
    mostrarResultado({
      chave: CM_FASES[cm.fase].chave, campo:'points', valor:pontos, menorMelhor:false,
      emoji: todos ? '🏰' : '🎉',
      titulo: (todos ? (CM_FASES[cm.fase].itens ? 'Achou todas as delícias!' : 'A banda está completa!') : 'Você chegou ao castelo!') + (CM_FASES.length > 1 ? ' (fase ' + (cm.fase + 1) + ')' : ''),
      texto: 'Você juntou <span>' + cm.notasPegas + '</span> de ' + cm.totalNotas + ' notas e <span>' + cm.achados.length +
             '</span> de ' + total + ' ' + termoN + ' em ' + segundos + ' segundos' +
             (cm.vidas < CM_VIDAS ? ', com ' + cm.vidas + (cm.vidas === 1 ? ' coração sobrando.' : ' corações sobrando.') : ', sem perder nenhum coração!') +
             (todos ? '' : '<br>Volte para achar ' + (CM_FASES[cm.fase].itens ? 'as ' : 'os ') + termoN + ' que faltaram!'),
      nomeJogo: 'Castelo da Música (fase ' + (cm.fase + 1) + ')',
    });
    // terminou uma fase que tem outra depois: oferece a próxima
    if(cm.fase < CM_FASES.length - 1){
      const prox = document.getElementById('resultProxima');
      prox.textContent = 'Fase ' + (cm.fase + 2) + ': ' + CM_FASES[cm.fase + 1].nome + ' →';
      prox.hidden = false;
    }
  }, 3200);
}

// ----- placar e avisos (fora do canvas) -----
function cmAtualizarPlacar(){
  const vol = document.getElementById('cmVolume');
  if(vol && document.activeElement !== vol) vol.value = ajustes.mudo ? 0 : Math.round(ajustes.volume * 100);
  document.getElementById('cmNotas').textContent = cm.notasPegas + '/' + cm.totalNotas;
  document.getElementById('cmVidas').textContent = '❤️'.repeat(Math.max(0, cm.vidas)) + '🤍'.repeat(CM_VIDAS - Math.max(0, cm.vidas));
  document.getElementById('cmVidas').setAttribute('aria-label', cm.vidas + (cm.vidas === 1 ? ' chance' : ' chances'));
  if(CM_FASES[cm.fase].itens){
    document.getElementById('cmInstr').innerHTML = cm.instrumentos.map(ins=>
      `<span class="${ins.pego ? 'achado' : ''}" title="${ins.item.nome}"><img class="cm-item-mini" src="${CM_IMG_SRC[ins.item.img]}" alt=""></span>`).join('');
    return;
  }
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

  const tema = CM_FASES[cm.fase].tema;
  // céu
  const ceu = g.createLinearGradient(0, 0, 0, CM_H);
  ceu.addColorStop(0, tema.ceu[0]); ceu.addColorStop(1, tema.ceu[1]);
  g.fillStyle = ceu; g.fillRect(0, 0, cmVW, CM_H);

  if(tema.fundo === 'nuvens'){
    // nuvens ao fundo em duas camadas (andam devagar) e estrelinhas
    [[0.12, 0.55, 170], [0.3, 0.8, 230]].forEach(([vel, alfa, yb])=>{
      g.save(); g.translate(-camX * vel, 0);
      g.fillStyle = 'rgba(255,255,255,' + alfa + ')';
      for(let x = -60, k = 0; x < larguraFase * vel + cmVW + 200; x += 210, k++){
        const yy = yb - (k % 3) * 35;
        g.beginPath(); g.ellipse(x + 35, yy + 8, 62, 22, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(x + 12, yy, 24, 0, Math.PI * 2); g.arc(x + 38, yy - 12, 30, 0, Math.PI * 2); g.arc(x + 64, yy, 22, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    });
    g.fillStyle = 'rgba(227,162,58,0.45)';
    for(let k = 0; k < 18; k++){
      const sx = (k * 157 - camX * 0.05) % (cmVW + 40), sy = 20 + (k * 41 % 90);
      g.beginPath(); g.arc(sx < 0 ? sx + cmVW + 40 : sx, sy, 1.8 + (k % 2), 0, Math.PI * 2); g.fill();
    }
  } else if(tema.fundo === 'minas'){
    // serras de Minas ao fundo (bem claras, andam devagar)
    g.save(); g.translate(-camX * 0.12, 0);
    g.fillStyle = 'rgba(140,110,90,0.14)';
    g.beginPath(); g.moveTo(-50, 260);
    for(let x = -50; x < larguraFase * 0.2 + cmVW + 100; x += 60){
      g.lineTo(x + 30, 150 + Math.sin(x * 0.013) * 35 + Math.sin(x * 0.031) * 18);
    }
    g.lineTo(larguraFase * 0.2 + cmVW + 100, 260); g.closePath(); g.fill();
    g.restore();
    // casinhas coloniais e igrejinhas (tons suaves, como as outras fases)
    g.save(); g.translate(-camX * 0.3, 0);
    for(let x = 20, k = 0; x < larguraFase * 0.35 + cmVW; x += 170, k++){
      const base = 285;
      if(k % 4 === 2){
        // igrejinha de duas torres
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.fillRect(x, base - 90, 30, 90); g.fillRect(x + 70, base - 90, 30, 90); g.fillRect(x + 25, base - 70, 50, 70);
        g.fillStyle = 'rgba(181,86,47,0.28)';
        [x, x + 70].forEach(tx=>{ g.beginPath(); g.moveTo(tx - 3, base - 90); g.lineTo(tx + 15, base - 112); g.lineTo(tx + 33, base - 90); g.fill(); });
        g.beginPath(); g.moveTo(x + 22, base - 70); g.lineTo(x + 50, base - 92); g.lineTo(x + 78, base - 70); g.fill();
        g.fillStyle = 'rgba(70,110,170,0.22)';
        g.fillRect(x + 42, base - 36, 16, 36); g.fillRect(x + 10, base - 70, 10, 14); g.fillRect(x + 80, base - 70, 10, 14);
        continue;
      }
      const w = 90 + (k % 3) * 20, h = 46 + (k % 2) * 14;
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x, base - h, w, h);
      g.fillStyle = 'rgba(181,86,47,0.26)';
      g.beginPath(); g.moveTo(x - 6, base - h); g.lineTo(x + w / 2, base - h - 22); g.lineTo(x + w + 6, base - h); g.fill();
      const cores = ['rgba(70,110,170,0.22)', 'rgba(60,130,90,0.22)', 'rgba(200,150,40,0.25)'];
      g.fillStyle = cores[k % 3];
      for(let jx = x + 12; jx < x + w - 14; jx += 26) g.fillRect(jx, base - h + 12, 13, 20);
    }
    g.restore();
  } else if(tema.fundo === 'arvores'){
    // árvores ao fundo (andam devagar: dá sensação de profundidade)
    g.save(); g.translate(-camX * 0.25, 0);
    for(let x = -40, k = 0; x < larguraFase; x += 150, k++){
      const alt = 150 + (k % 3) * 30, cx = x + (k % 2) * 40;
      g.fillStyle = 'rgba(92,59,34,0.18)'; g.fillRect(cx - 7, 290 - alt * 0.45, 14, alt * 0.45);
      g.fillStyle = 'rgba(46,110,52,0.20)';
      g.beginPath(); g.arc(cx, 290 - alt * 0.55, 46, 0, Math.PI * 2); g.arc(cx - 32, 290 - alt * 0.4, 32, 0, Math.PI * 2); g.arc(cx + 32, 290 - alt * 0.42, 34, 0, Math.PI * 2); g.fill();
    }
    // vaga-lumes / notinhas flutuando
    g.fillStyle = 'rgba(227,162,58,0.55)';
    for(let k = 0; k < 40; k++){
      const fx = k * 137 % larguraFase, fy = 60 + (k * 53 % 170) + Math.sin(t * 1.5 + k) * 6;
      g.beginPath(); g.arc(fx, fy, 2.2, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  } else {
  // pauta musical ao fundo (anda devagar: dá sensação de profundidade)
  g.save(); g.translate(-camX * 0.2, 0);
  g.strokeStyle = 'rgba(34,26,51,0.10)'; g.lineWidth = 1.5;
  for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(camX * 0.2 - 10, 50 + i * 10); g.lineTo(camX * 0.2 + cmVW + 10, 50 + i * 10); g.stroke(); }
  g.fillStyle = 'rgba(34,26,51,0.12)'; g.font = '28px serif';
  for(let x=60; x<larguraFase; x+=260) g.fillText(x % 520 === 60 ? '♫' : '♩', x, 82);
  g.restore();
  }

  // morros
  g.save(); g.translate(-camX * 0.45, 0);
  g.fillStyle = tema.morros;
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
      if(ch === 'b'){
        // tambor-trampolim (afunda um pouquinho quando quica)
        const amassa = cm.tamborBatido && cm.tamborBatido.c === c && cm.tamborBatido.l === l && cm.tamborBatido.t > 0 ? 6 : 0;
        const top = y + 10 + amassa;
        g.fillStyle = '#D9543A'; g.fillRect(x + 3, top, CM_TILE - 6, y + CM_TILE - top);
        g.strokeStyle = '#F2C14E'; g.lineWidth = 2;
        g.beginPath(); for(let k = 0; k < 4; k++){ g.moveTo(x + 5 + k * 10, top + 3); g.lineTo(x + 10 + k * 10, y + CM_TILE - 3); } g.stroke();
        g.fillStyle = '#FFF8EC'; g.beginPath(); g.ellipse(x + CM_TILE / 2, top, CM_TILE / 2 - 2, 6, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#8A3524'; g.lineWidth = 1.5; g.stroke();
      } else if(ch === 'v'){
        const usado = cm.blocosUsados[c + ',' + l];
        g.fillStyle = usado ? '#B9A58A' : '#F0B43C'; g.fillRect(x + 1, y + 1, CM_TILE - 2, CM_TILE - 2);
        g.strokeStyle = usado ? '#8D7A62' : '#9A6A12'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, CM_TILE - 4, CM_TILE - 4);
        if(!usado){
          g.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.15 * Math.sin(t * 4)) + ')'; g.fillRect(x + 4, y + 4, CM_TILE - 8, 4);
          g.save(); g.translate(x + CM_TILE / 2, y + CM_TILE / 2); cmDesenharClave(g, 0.8, '#7A4A08'); g.restore();
        }
      } else if(ch === '#'){
        g.fillStyle = tema.chao; g.fillRect(x - 0.5, y - 0.5, CM_TILE + 1, CM_TILE + 1);   // um pouquinho maior: sem frestas ao ampliar
        if(!cmSolido(c, l - 1)){
          g.fillStyle = tema.grama; g.fillRect(x - 0.5, y, CM_TILE + 1, 12);
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, CM_TILE, 3);
          if(tema.bloco === 'nuvem'){     // borda de nuvem fofa
            g.fillStyle = '#FFFFFF';
            g.beginPath(); g.arc(x + 10, y + 4, 10, 0, Math.PI * 2); g.arc(x + 30, y + 4, 10, 0, Math.PI * 2); g.fill();
          }
          if(tema.bloco === 'madeira'){   // tufinhos de grama
            g.fillStyle = tema.grama;
            g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 11, y - 6); g.lineTo(x + 14, y); g.moveTo(x + 24, y); g.lineTo(x + 28, y - 8); g.lineTo(x + 31, y); g.fill();
          }
        }
      } else if(ch === '=' && tema.bloco === 'nuvem'){
        // bloco de nuvem fofinha
        g.fillStyle = '#FFFFFF';
        g.beginPath(); g.arc(x + 12, y + 22, 13, 0, Math.PI * 2); g.arc(x + 28, y + 20, 14, 0, Math.PI * 2); g.arc(x + 20, y + 13, 12, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(150,170,205,0.35)'; g.fillRect(x + 2, y + 30, CM_TILE - 4, 6);
      } else if(ch === '=' && tema.bloco === 'tijolo'){
        // tijolinho mineiro
        g.fillStyle = '#C47452'; g.fillRect(x, y, CM_TILE, CM_TILE);
        g.strokeStyle = '#94503A'; g.lineWidth = 1.2;
        for(let f = 0; f < 4; f++){
          const yy = y + f * 10; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + CM_TILE, yy); g.stroke();
          const off = f % 2 ? 10 : 0;
          for(let xx = x + off; xx < x + CM_TILE; xx += 20){ g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 10); g.stroke(); }
        }
        g.strokeRect(x + 0.75, y + 0.75, CM_TILE - 1.5, CM_TILE - 1.5);
      } else if(ch === '=' && tema.bloco === 'madeira'){
        // caixote de madeira
        g.fillStyle = '#B07A3E'; g.fillRect(x + 1, y + 1, CM_TILE - 2, CM_TILE - 2);
        g.strokeStyle = '#6E4520'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, CM_TILE - 4, CM_TILE - 4);
        g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + CM_TILE - 3, y + CM_TILE - 3); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 3, y + 3, CM_TILE - 6, 3);
      } else if(ch === '='){
        g.fillStyle = CORES.ouro; g.fillRect(x + 1, y + 1, CM_TILE - 2, CM_TILE - 2);
        g.fillStyle = CORES.ouroEscuro; g.globalAlpha = 0.35;
        g.fillRect(x + 1, y + CM_TILE - 7, CM_TILE - 2, 6); g.globalAlpha = 1;
        // teclas de piano desenhadas no bloco
        g.fillStyle = 'rgba(110,74,15,0.35)'; g.fillRect(x + 12, y + 6, 5, 16); g.fillRect(x + 24, y + 6, 5, 16);
      }
    }
  }

  // plataformas móveis (tronco com folhas)
  cm.plataformas.forEach(pl=>{
    if(CM_FASES[cm.fase].tema.bloco === 'nuvem'){
      // no céu: plataforma de nuvem
      g.fillStyle = '#FFFFFF';
      for(let k = 10; k < pl.w - 4; k += 20){ g.beginPath(); g.arc(pl.x + k, pl.y + 4, 11, 0, Math.PI * 2); g.fill(); }
      g.fillRect(pl.x + 2, pl.y + 2, pl.w - 4, pl.h - 2);
      g.fillStyle = 'rgba(150,170,205,0.35)'; g.fillRect(pl.x + 4, pl.y + pl.h - 4, pl.w - 8, 4);
      return;
    }
    g.fillStyle = '#8A5A2B';
    g.beginPath(); g.roundRect ? g.roundRect(pl.x, pl.y, pl.w, pl.h, 7) : g.rect(pl.x, pl.y, pl.w, pl.h); g.fill();
    g.fillStyle = '#5E3A1A'; for(let k = 12; k < pl.w - 6; k += 22) g.fillRect(pl.x + k, pl.y + 4, 2, pl.h - 7);
    g.fillStyle = '#5FAF4A';
    g.beginPath(); g.roundRect ? g.roundRect(pl.x - 2, pl.y - 4, pl.w + 4, 7, 4) : g.rect(pl.x - 2, pl.y - 4, pl.w + 4, 7); g.fill();
  });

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
    if(ins.item){
      const im = CM_IMG[ins.item.img];
      if(im && im.complete){ const w = 38, h = w * im.height / im.width; g.drawImage(im, ins.x - w / 2, ins.y + bob - h / 2, w, h); }
    } else { g.font = '28px sans-serif'; g.fillText(ins.icon, ins.x, ins.y + bob + 2); }
  });

  // claves de sol soltas
  cm.claves.forEach(cl=>{
    if(cl.pega) return;
    const bob = cl.parada ? Math.sin(t * 3) * 3 : 0;
    g.fillStyle = 'rgba(240,180,60,0.35)'; g.beginPath(); g.arc(cl.x + 12, cl.y + 16 + bob, 19, 0, Math.PI * 2); g.fill();
    g.save(); g.translate(cl.x + 12, cl.y + 16 + bob); cmDesenharClave(g, 1.1, '#C4861A'); g.restore();
  });

  // Desafinados
  cm.inimigos.forEach(e=> cmDesenharDesafinado(g, e, t));

  // personagem (pisca depois de perder um coração)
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
// Tia Vitória: o desenho original
const TIA_VITORIA = {modelo: 'tia-vitoria', pele: null, cabelo: null, roupa: '#245B45', calca: null};   // uniforme no verde floresta da Sonata
const CM_PERSONAGEM_PADRAO = {modelo: 'jade', pele: null, cabelo: null, roupa: null, calca: null};

// Escolha salva neste aparelho: {usar:'vitoria'|'meu', meu:{modelo, pele, cabelo, roupa, calca}}
function cmLerEscolha(){
  try{
    const e = JSON.parse(localStorage.getItem('sonata_personagem') || 'null');
    if(e && e.meu){
      // só guarda o que ainda existe (escolhas antigas podem ter outros campos)
      const meu = Object.assign({}, CM_PERSONAGEM_PADRAO);
      if(SPRITES[e.meu.modelo]) ['modelo', 'pele', 'cabelo', 'roupa', 'calca'].forEach(k=>{ if(k in e.meu) meu[k] = e.meu[k]; });
      return {usar: e.usar === 'meu' ? 'meu' : 'vitoria', meu};
    }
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
  desenharQuadroPersonagem(g, cmFolha, linha, coluna, j.x + j.w / 2, j.y + j.h + 1, CM_ALTURA_PERSONAGEM);
}

// Retrato grande do personagem escolhido na tela de abertura.
function cmDesenharRetrato(){
  const c = document.getElementById('cmRetrato');
  if(!c) return;
  const ap = cmAparencia(), chave = JSON.stringify(ap);
  c.dataset.chave = chave;
  retratoPintado(ap).then(f=>{
    if(c.dataset.chave !== chave) return;      // a escolha mudou enquanto pintava
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = 120 * dpr; c.height = 150 * dpr;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, 120, 150);
    desenharQuadroPersonagem(g, f, 0, 0, 56, 146, 128);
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
let cmPreparoTimer = null;
function cmPrepararDepois(){
  clearTimeout(cmPreparoTimer);
  cmPreparoTimer = setTimeout(()=>{ cmPrepararFolha(); }, 400);   // espera a criança parar de clicar
}
function cmEscolher(campo, valor){
  cmEscolha.meu[campo] = valor;
  cmSalvarEscolha();
  cmMontarCriador();
  cmDesenharRetrato();
  cmPrepararDepois();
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
    const mini = document.createElement('canvas'); mini.width = 144; mini.height = 168;   // nítido também em tablet
    const txt = document.createElement('span'); txt.textContent = m.cabelo + ' · ' + m.roupa;
    b.appendChild(mini); b.appendChild(txt);
    b.addEventListener('click', ()=> cmEscolher('modelo', id));
    modelos.appendChild(b);
    // miniatura já com as cores escolhidas
    retratoPintado(Object.assign({}, meu, {modelo: id})).then(f=>{
      const g = mini.getContext('2d'); g.clearRect(0, 0, 144, 168);
      desenharQuadroPersonagem(g, f, 0, 0, 72, 163, 144);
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
  cmPrepararDepois();
}
document.getElementById('cmUsarVitoria').addEventListener('click', ()=>{ cmEscolha.usar = 'vitoria'; cmSalvarEscolha(); cmAtualizarAbertura(); });
document.getElementById('cmUsarMeu').addEventListener('click', ()=>{ cmEscolha.usar = 'meu'; cmSalvarEscolha(); cmAtualizarAbertura(); });

// Clave de sol desenhada em traço (centro na origem; `escala` 1 ≈ 30 px de altura).
function cmDesenharClave(g, escala, cor){
  g.save(); g.scale(escala, escala); g.translate(0, 9);
  g.strokeStyle = cor; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(1.5, 4);
  g.quadraticCurveTo(-2.5, 4.5, -2, 2);
  g.lineTo(1.5, -21);
  g.bezierCurveTo(4.5, -24, 6, -18, 0.5, -13.5);
  g.bezierCurveTo(-5, -9, -5, -2.5, 0.5, -2);
  g.bezierCurveTo(5.5, -1.5, 5, -8, 1, -8);
  g.bezierCurveTo(-1.5, -8, -1.5, -5, 0.8, -4.8);
  g.stroke();
  g.fillStyle = cor; g.beginPath(); g.arc(-1.6, 3, 1.9, 0, Math.PI * 2); g.fill();
  g.restore();
}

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

document.getElementById('resultProxima').addEventListener('click', ()=>{
  const prox = Math.min(CM_FASES.length - 1, cm.fase + 1);
  ajAntes(CM_FASES[prox].icone, 'Fase ' + (prox + 1) + ': ' + CM_FASES[prox].nome, ()=>{
    cmEscolherFase(prox);
    startCastelo();
  });
});

// volume na própria tela do Castelo (o mesmo da tela de Ajustes, guardado para a criança)
document.getElementById('cmVolume').addEventListener('input', ev=>{
  ajustes.volume = Number(ev.target.value) / 100;
  ajustes.mudo = ajustes.volume === 0;
  ajSalvar();
});
document.getElementById('cmVolume').addEventListener('change', ()=> tocarNotaOuSint('marimba', 'C5', {volume: 0.8}));
