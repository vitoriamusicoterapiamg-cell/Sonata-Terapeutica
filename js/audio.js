// ---------- áudio ----------
// Os sons vêm de gravações reais de instrumentos (js/sons-dados.js, banco
// FluidR3_GM, licença CC BY 3.0). Cada instrumento tem uma amostra a cada
// 3 semitons; as notas intermediárias são obtidas mudando levemente a
// velocidade de reprodução da amostra mais próxima.
// Enquanto as amostras ainda estão sendo decodificadas (primeiros instantes)
// ou se o navegador não conseguir decodificá-las, usamos os sons sintetizados
// antigos como reserva, para o jogo nunca ficar mudo.

let audioCtx = null;
function getCtx(){
  if(!audioCtx){
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    carregarAmostras(audioCtx);
  }
  if(audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Cria o contexto de áudio no primeiro toque na tela, para as amostras já
// estarem prontas quando o primeiro som do jogo for pedido.
['pointerdown','keydown','touchstart'].forEach(ev=>{
  document.addEventListener(ev, ()=>{ try{ getCtx(); }catch(e){} }, {once:true, capture:true});
});

// Todos os sons passam por esta saída. Ao sair de um jogo, ela é desligada e
// trocada por uma nova: assim param também os sons que já estavam agendados
// (o metrônomo do "Bate no tempo", as batidas do "Conte as batidas"...).
let saida = null;
function saidaAtual(){
  const ctx = getCtx();
  if(!saida){
    saida = ctx.createGain();
    saida.gain.value = typeof ajVolumeSaida === 'function' ? ajVolumeSaida() : 1;
    // um compressor segura picos de volume (sons repentinos ficam menos assustadores)
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 6;
    saida.connect(comp); comp.connect(ctx.destination);
  }
  return saida;
}
function pararSonsAgendados(){
  if(saida){ try{ saida.disconnect(); }catch(e){} saida = null; }
}

// ----- amostras -----
const NOTA_SEMITOM = {C:0, Db:1, D:2, Eb:3, E:4, F:5, Gb:6, G:7, Ab:8, A:9, Bb:10, B:11};
function notaParaMidi(nota){
  const m = /^([A-G]b?)(\d)$/.exec(nota);
  return 12 * (Number(m[2]) + 1) + NOTA_SEMITOM[m[1]];
}
function freqParaMidi(freq){ return 69 + 12 * Math.log2(freq / 440); }

const amostras = {};   // instrumento -> [{midi, buffer}]
function carregarAmostras(ctx){
  const dados = window.SONATA_SONS;
  if(!dados) return;
  Object.keys(dados).forEach(inst=>{
    amostras[inst] = [];
    Object.keys(dados[inst]).forEach(nota=>{
      const bin = atob(dados[inst][nota]);
      const bytes = new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
      const ok = buffer => amostras[inst].push({midi: notaParaMidi(nota), buffer});
      try{
        const p = ctx.decodeAudioData(bytes.buffer, ok, ()=>{});
        if(p && p.catch) p.catch(()=>{});
      }catch(e){ /* navegador antigo: fica com o som sintetizado */ }
    });
  });
}

// Toca uma nota de um instrumento gravado.
//   inst: 'piano', 'violao', 'trompete', 'flauta', 'sino', 'marimba', 'xilofone',
//         'violoncelo', 'harpa', 'tambor', 'bloco'
//   nota: nome ('C4', 'Eb5', 'G3') ou frequência em Hz
//   opts: quando (tempo do AudioContext), volume (0–1+), duracao (s, corta com fade),
//         destino (nó de áudio; padrão: alto-falantes)
// Devolve true se tocou a gravação, false se ela ainda não está disponível.
function tocarNota(inst, nota, opts){
  opts = opts || {};
  try{
    const lista = amostras[inst];
    if(!lista || lista.length === 0) return false;
    const ctx = getCtx();
    const alvo = typeof nota === 'number' ? freqParaMidi(nota) : notaParaMidi(nota);
    let melhor = lista[0];
    lista.forEach(a=>{ if(Math.abs(a.midi - alvo) < Math.abs(melhor.midi - alvo)) melhor = a; });
    const t0 = opts.quando != null ? opts.quando : ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = melhor.buffer;
    src.playbackRate.value = Math.pow(2, (alvo - melhor.midi) / 12);
    const g = ctx.createGain();
    const vol = opts.volume != null ? opts.volume : 0.8;
    g.gain.setValueAtTime(vol, t0);
    if(opts.duracao){
      g.gain.setValueAtTime(vol, t0 + opts.duracao);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + opts.duracao + 0.12);
    }
    src.connect(g);
    g.connect(opts.destino || saidaAtual());
    src.start(t0);
    if(opts.duracao) src.stop(t0 + opts.duracao + 0.15);
    return true;
  }catch(e){ return false; }
}

// Toca várias notas em sequência: [[nota, atrasoEmSegundos, duracao?], ...]
function tocarFrase(inst, notas, opts){
  opts = opts || {};
  const ctx = getCtx();
  const t0 = opts.quando != null ? opts.quando : ctx.currentTime;
  let ok = true;
  notas.forEach(([nota, atraso, dur])=>{
    ok = tocarNota(inst, nota, {quando: t0 + atraso, volume: opts.volume, duracao: dur, destino: opts.destino}) && ok;
  });
  return ok;
}

// ----- sons sintetizados (reserva) -----
function sintRuido(ctx, t0, dur, tipoFiltro, freqFiltro, vol){
  const tam = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, tam, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for(let i=0;i<tam;i++) data[i] = (Math.random()*2-1) * (1 - i/tam);
  const ruido = ctx.createBufferSource();
  ruido.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = tipoFiltro; filtro.frequency.value = freqFiltro;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  ruido.connect(filtro); filtro.connect(g); g.connect(saidaAtual());
  ruido.start(t0); ruido.stop(t0 + dur);
}

function sintTom(ctx, t0, freq, dur, tipo, vol){
  const osc = ctx.createOscillator();
  osc.type = tipo || 'triangle'; osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, t0);
  g.gain.linearRampToValueAtTime(vol || 0.22, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(saidaAtual());
  osc.start(t0); osc.stop(t0 + dur);
}

// Nota com reserva sintetizada: tenta a gravação, senão faz um bipe na mesma altura.
function tocarNotaOuSint(inst, freq, opts){
  if(tocarNota(inst, freq, opts)) return;
  try{
    const ctx = getCtx();
    const t0 = opts && opts.quando != null ? opts.quando : ctx.currentTime;
    sintTom(ctx, t0, freq, (opts && opts.duracao) || 0.4, 'triangle', 0.22 * ((opts && opts.volume) || 0.8));
  }catch(e){}
}

// ----- instrumentos do jogo -----
// Cada função recebe (ctx, t0), como as antigas, para os jogos continuarem iguais.
function playTambor(ctx, t0){
  if(tocarNota('tambor', 'C3', {quando: t0, volume: 1.1})) return;
  sintRuido(ctx, t0, 0.25, 'lowpass', 180, 0.9);
}

function playViolao(ctx, t0){
  // acorde de Dó "dedilhado" rápido, como uma batida de violão
  if(tocarFrase('violao', [['C3',0],['G3',0.025],['C4',0.05],['E4',0.075],['G4',0.1]], {quando: t0, volume: 0.55})) return;
  [220, 330, 440].forEach((f, i)=> sintTom(ctx, t0, f, 0.6, 'triangle', 0.22/(i+1)));
}

function playPiano(ctx, t0){
  if(tocarFrase('piano', [['C4',0],['E4',0],['G4',0]], {quando: t0, volume: 0.5})) return;
  sintTom(ctx, t0, 392, 0.4, 'triangle', 0.3);
}

function playTrompete(ctx, t0){
  if(tocarNota('trompete', 'G4', {quando: t0, volume: 0.8, duracao: 0.7})) return;
  sintTom(ctx, t0, 349, 0.55, 'sawtooth', 0.18);
}

function playFlauta(ctx, t0){
  if(tocarNota('flauta', 'D5', {quando: t0, volume: 0.9, duracao: 0.9})) return;
  sintTom(ctx, t0, 587, 0.6, 'sine', 0.2);
}

function playSino(ctx, t0){
  if(tocarNota('sino', 'C5', {quando: t0, volume: 0.8})) return;
  [660, 990, 1650].forEach((f, i)=> sintTom(ctx, t0, f, 1.1, 'sine', 0.2/(i+1)));
}

// Palma: três estalos de ruído muito próximos, como mãos batendo de verdade.
function playClap(ctx, t0){
  [0, 0.012, 0.024].forEach((d, i)=> sintRuido(ctx, t0 + d, i === 2 ? 0.12 : 0.02, 'bandpass', 1400, 0.8));
}

// Percussão corporal (Espelho de movimentos)
function playEstalo(ctx, t0){
  if(tocarNota('bloco', 'C6', {quando: t0, volume: 0.5})) return;
  sintRuido(ctx, t0, 0.04, 'highpass', 3000, 0.6);
}
function playCoxa(ctx, t0){
  sintRuido(ctx, t0, 0.12, 'lowpass', 600, 1.0);
}
function playPe(ctx, t0){
  if(tocarNota('tambor', 'C3', {quando: t0, volume: 0.9, duracao: 0.25})) return;
  sintRuido(ctx, t0, 0.2, 'lowpass', 120, 1.0);
}

function playBloco(ctx, t0, agudo){
  if(tocarNota('bloco', agudo ? 'C6' : 'C5', {quando: t0, volume: 0.7})) return;
  sintTom(ctx, t0, agudo ? 1000 : 500, 0.12, 'sine', 0.2);
}

const instrumentSynth = {
  'Tambor': playTambor, 'Violão': playViolao, 'Piano': playPiano,
  'Trompete': playTrompete, 'Flauta': playFlauta, 'Sino': playSino,
};

function playInstrument(name){
  try{
    const ctx = getCtx();
    const fn = instrumentSynth[name];
    if(fn) fn(ctx, ctx.currentTime);
  }catch(e){ /* áudio indisponível */ }
}
