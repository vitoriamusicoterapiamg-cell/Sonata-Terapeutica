// ---------- fale com a Tia Vitória ----------
// A criança fala, o servidor devolve o texto entendido (/api/fala) e a comparação é feita aqui.
// O áudio nunca é guardado. O texto entendido vai para o painel da profissional e não aparece para a família.
// EM TESTE: o cartão só aparece no endereço com ?fala. Para liberar a todos, tire esta condição.
const FALA_TESTE = new URLSearchParams(location.search).has('fala');
const FALA_PALAVRAS = [
  {palavra: 'bola', desenho: '⚽', silabas: 'bo-la', artigo: 'uma', aceitas: ['bolinha']},
  {palavra: 'gato', desenho: '🐱', silabas: 'ga-to', artigo: 'um', aceitas: ['gata', 'gatinho', 'gatinha']},
  {palavra: 'pato', desenho: '🦆', silabas: 'pa-to', artigo: 'um', aceitas: ['patinho']},
  {palavra: 'casa', desenho: '🏠', silabas: 'ca-sa', artigo: 'uma', aceitas: ['casinha']},
  {palavra: 'sapo', desenho: '🐸', silabas: 'sa-po', artigo: 'um', aceitas: ['sapinho', 'rã', 'perereca']},
  {palavra: 'lua', desenho: '🌙', silabas: 'lu-a', artigo: 'a', aceitas: []},
  {palavra: 'sol', desenho: '☀️', silabas: 'sol', artigo: 'o', aceitas: []},
  {palavra: 'flor', desenho: '🌸', silabas: 'flor', artigo: 'uma', aceitas: ['florzinha', 'flores']},
  {palavra: 'peixe', desenho: '🐟', silabas: 'pei-xe', artigo: 'um', aceitas: ['peixinho']},
  {palavra: 'banana', desenho: '🍌', silabas: 'ba-na-na', artigo: 'uma', aceitas: []},
  {palavra: 'maçã', desenho: '🍎', silabas: 'ma-çã', artigo: 'uma', aceitas: []},
  {palavra: 'uva', desenho: '🍇', silabas: 'u-va', artigo: 'uma', aceitas: []},
  {palavra: 'bolo', desenho: '🎂', silabas: 'bo-lo', artigo: 'um', aceitas: []},
  {palavra: 'carro', desenho: '🚗', silabas: 'car-ro', artigo: 'um', aceitas: ['carrinho']},
  {palavra: 'cachorro', desenho: '🐶', silabas: 'ca-chor-ro', artigo: 'um', aceitas: ['cachorrinho', 'cão', 'auau']},
  {palavra: 'vaca', desenho: '🐮', silabas: 'va-ca', artigo: 'uma', aceitas: ['vaquinha', 'boi']},
  {palavra: 'livro', desenho: '📖', silabas: 'li-vro', artigo: 'um', aceitas: ['livrinho']},
  {palavra: 'chave', desenho: '🔑', silabas: 'cha-ve', artigo: 'uma', aceitas: []},
  {palavra: 'tambor', desenho: '🥁', silabas: 'tam-bor', artigo: 'um', aceitas: ['bateria']},
  {palavra: 'violão', desenho: '🎸', silabas: 'vi-o-lão', artigo: 'um', aceitas: ['guitarra']},
  {palavra: 'leão', desenho: '🦁', silabas: 'le-ão', artigo: 'um', aceitas: ['leãozinho']},
  {palavra: 'macaco', desenho: '🐵', silabas: 'ma-ca-co', artigo: 'um', aceitas: ['macaquinho']},
  {palavra: 'coelho', desenho: '🐰', silabas: 'co-e-lho', artigo: 'um', aceitas: ['coelhinho']},
  {palavra: 'elefante', desenho: '🐘', silabas: 'e-le-fan-te', artigo: 'um', aceitas: ['elefantinho']},
  {palavra: 'pão', desenho: '🍞', silabas: 'pão', artigo: 'um', aceitas: ['pãozinho']},
  {palavra: 'ovo', desenho: '🥚', silabas: 'o-vo', artigo: 'um', aceitas: []},
  {palavra: 'leite', desenho: '🥛', silabas: 'lei-te', artigo: 'o', aceitas: []},
  {palavra: 'queijo', desenho: '🧀', silabas: 'quei-jo', artigo: 'um', aceitas: ['queijinho']},
  {palavra: 'melancia', desenho: '🍉', silabas: 'me-lan-ci-a', artigo: 'uma', aceitas: []},
  {palavra: 'sorvete', desenho: '🍦', silabas: 'sor-ve-te', artigo: 'um', aceitas: ['sorvetinho', 'casquinha']},
  {palavra: 'estrela', desenho: '⭐', silabas: 'es-tre-la', artigo: 'uma', aceitas: ['estrelinha']},
  {palavra: 'nuvem', desenho: '☁️', silabas: 'nu-vem', artigo: 'uma', aceitas: ['nuvenzinha']},
  {palavra: 'chuva', desenho: '🌧️', silabas: 'chu-va', artigo: 'a', aceitas: ['chuvinha', 'chovendo']},
  {palavra: 'árvore', desenho: '🌳', silabas: 'ár-vo-re', artigo: 'uma', aceitas: []},
  {palavra: 'folha', desenho: '🍃', silabas: 'fo-lha', artigo: 'uma', aceitas: ['folhinha']},
  {palavra: 'fogo', desenho: '🔥', silabas: 'fo-go', artigo: 'o', aceitas: ['fogueira']},
  {palavra: 'arco-íris', desenho: '🌈', silabas: 'ar-co-í-ris', artigo: 'um', aceitas: []},
  {palavra: 'cama', desenho: '🛏️', silabas: 'ca-ma', artigo: 'uma', aceitas: ['caminha']},
  {palavra: 'mesa', desenho: '🪵', silabas: 'me-sa', artigo: 'uma', aceitas: ['mesinha']},
  {palavra: 'cadeira', desenho: '🪑', silabas: 'ca-dei-ra', artigo: 'uma', aceitas: ['cadeirinha']},
  {palavra: 'porta', desenho: '🚪', silabas: 'por-ta', artigo: 'uma', aceitas: ['portão', 'armário']},
  {palavra: 'copo', desenho: '🥤', silabas: 'co-po', artigo: 'um', aceitas: ['copinho', 'água']},
  {palavra: 'colher', desenho: '🥄', silabas: 'co-lher', artigo: 'uma', aceitas: ['colherzinha']},
  {palavra: 'relógio', desenho: '⏰', silabas: 're-ló-gio', artigo: 'um', aceitas: ['despertador']},
  {palavra: 'telefone', desenho: '📱', silabas: 'te-le-fo-ne', artigo: 'um', aceitas: ['celular']},
  {palavra: 'boneca', desenho: '👧', silabas: 'bo-ne-ca', artigo: 'uma', aceitas: ['bonequinha', 'menina']},
  {palavra: 'pipa', desenho: '🪁', silabas: 'pi-pa', artigo: 'uma', aceitas: ['papagaio']},
  {palavra: 'balão', desenho: '🎈', silabas: 'ba-lão', artigo: 'um', aceitas: ['bexiga', 'balãozinho']},
  {palavra: 'dado', desenho: '🎲', silabas: 'da-do', artigo: 'um', aceitas: ['dadinho']},
  {palavra: 'peteca', desenho: '🏸', silabas: 'pe-te-ca', artigo: 'uma', aceitas: []},
  {palavra: 'urso', desenho: '🧸', silabas: 'ur-so', artigo: 'um', aceitas: ['ursinho']},
  {palavra: 'robô', desenho: '🤖', silabas: 'ro-bô', artigo: 'um', aceitas: ['robozinho']},
  {palavra: 'pião', desenho: '🪀', silabas: 'pi-ão', artigo: 'um', aceitas: []},
  {palavra: 'bicicleta', desenho: '🚲', silabas: 'bi-ci-cle-ta', artigo: 'uma', aceitas: ['bike']},
  {palavra: 'ônibus', desenho: '🚌', silabas: 'ô-ni-bus', artigo: 'um', aceitas: []},
  {palavra: 'avião', desenho: '✈️', silabas: 'a-vi-ão', artigo: 'um', aceitas: ['aviãozinho']},
  {palavra: 'barco', desenho: '🚢', silabas: 'bar-co', artigo: 'um', aceitas: ['barquinho', 'navio']},
  {palavra: 'trem', desenho: '🚂', silabas: 'trem', artigo: 'um', aceitas: ['trenzinho', 'locomotiva']},
  {palavra: 'moto', desenho: '🏍️', silabas: 'mo-to', artigo: 'uma', aceitas: ['motoca', 'motocicleta']},
  {palavra: 'caminhão', desenho: '🚚', silabas: 'ca-mi-nhão', artigo: 'um', aceitas: ['caminhãozinho']},
  {palavra: 'foguete', desenho: '🚀', silabas: 'fo-gue-te', artigo: 'um', aceitas: []},
  {palavra: 'trator', desenho: '🚜', silabas: 'tra-tor', artigo: 'um', aceitas: []},
  {palavra: 'helicóptero', desenho: '🚁', silabas: 'he-li-cóp-te-ro', artigo: 'um', aceitas: []},
  {palavra: 'mão', desenho: '✋', silabas: 'mão', artigo: 'a', aceitas: ['mãozinha']},
  {palavra: 'pé', desenho: '🦶', silabas: 'pé', artigo: 'o', aceitas: ['pezinho']},
  {palavra: 'olho', desenho: '👁️', silabas: 'o-lho', artigo: 'o', aceitas: ['olhinho']},
  {palavra: 'boca', desenho: '👄', silabas: 'bo-ca', artigo: 'a', aceitas: ['boquinha', 'sorriso']},
  {palavra: 'nariz', desenho: '👃', silabas: 'na-riz', artigo: 'o', aceitas: ['narizinho']},
  {palavra: 'orelha', desenho: '👂', silabas: 'o-re-lha', artigo: 'a', aceitas: ['orelhinha', 'ouvido']},
  {palavra: 'dente', desenho: '🦷', silabas: 'den-te', artigo: 'um', aceitas: ['dentinho']},
  {palavra: 'cabelo', desenho: '💇', silabas: 'ca-be-lo', artigo: 'o', aceitas: ['cabelinho', 'peruca']},
  {palavra: 'dedo', desenho: '☝️', silabas: 'de-do', artigo: 'o', aceitas: ['dedinho']},
  {palavra: 'barriga', desenho: '🫃', silabas: 'bar-ri-ga', artigo: 'a', aceitas: ['barriguinha', 'umbigo']},
  {palavra: 'sapato', desenho: '👟', silabas: 'sa-pa-to', artigo: 'um', aceitas: ['sapatinho', 'tênis']},
  {palavra: 'meia', desenho: '🧦', silabas: 'mei-a', artigo: 'uma', aceitas: ['meinha']},
  {palavra: 'camisa', desenho: '👕', silabas: 'ca-mi-sa', artigo: 'uma', aceitas: ['camiseta', 'blusa']},
  {palavra: 'calça', desenho: '👖', silabas: 'cal-ça', artigo: 'uma', aceitas: ['bermuda', 'short', 'shorts']},
  {palavra: 'vestido', desenho: '👗', silabas: 'ves-ti-do', artigo: 'um', aceitas: ['vestidinho']},
  {palavra: 'chapéu', desenho: '👒', silabas: 'cha-péu', artigo: 'um', aceitas: ['chapeuzinho']},
  {palavra: 'óculos', desenho: '👓', silabas: 'ó-cu-los', artigo: 'os', aceitas: []},
  {palavra: 'casaco', desenho: '🧥', silabas: 'ca-sa-co', artigo: 'um', aceitas: ['blusa', 'jaqueta', 'agasalho']},
  {palavra: 'luva', desenho: '🧤', silabas: 'lu-va', artigo: 'uma', aceitas: []},
  {palavra: 'bota', desenho: '👢', silabas: 'bo-ta', artigo: 'uma', aceitas: ['botinha', 'galocha']},
  {palavra: 'sino', desenho: '🔔', silabas: 'si-no', artigo: 'um', aceitas: ['sininho']},
  {palavra: 'piano', desenho: '🎹', silabas: 'pi-a-no', artigo: 'um', aceitas: []},
  {palavra: 'flauta', desenho: '🪈', silabas: 'flau-ta', artigo: 'uma', aceitas: ['flautinha']},
  {palavra: 'pandeiro', desenho: '🪘', silabas: 'pan-dei-ro', artigo: 'um', aceitas: []},
  {palavra: 'chocalho', desenho: '🪇', silabas: 'cho-ca-lho', artigo: 'um', aceitas: ['maraca']},
  {palavra: 'violino', desenho: '🎻', silabas: 'vi-o-li-no', artigo: 'um', aceitas: []},
  {palavra: 'apito', desenho: '📣', silabas: 'a-pi-to', artigo: 'um', aceitas: []},
  {palavra: 'microfone', desenho: '🎤', silabas: 'mi-cro-fo-ne', artigo: 'um', aceitas: []},
  {palavra: 'lápis', desenho: '✏️', silabas: 'lá-pis', artigo: 'um', aceitas: []},
  {palavra: 'papel', desenho: '📄', silabas: 'pa-pel', artigo: 'um', aceitas: ['folha']},
  {palavra: 'tesoura', desenho: '✂️', silabas: 'te-sou-ra', artigo: 'uma', aceitas: []},
  {palavra: 'mochila', desenho: '🎒', silabas: 'mo-chi-la', artigo: 'uma', aceitas: ['bolsa']},
  {palavra: 'caderno', desenho: '📓', silabas: 'ca-der-no', artigo: 'um', aceitas: ['caderninho']},
  {palavra: 'borracha', desenho: '🧽', silabas: 'bor-ra-cha', artigo: 'uma', aceitas: []},
  {palavra: 'cola', desenho: '🧴', silabas: 'co-la', artigo: 'uma', aceitas: []},
  {palavra: 'tinta', desenho: '🎨', silabas: 'tin-ta', artigo: 'a', aceitas: ['pincel', 'aquarela']},
  {palavra: 'régua', desenho: '📏', silabas: 'ré-gua', artigo: 'uma', aceitas: []},
];
const FALA_MODOS = {olhe: 'Olhe e fale', escute: 'Escute e repita'};
const FALA_RODADAS = 5, FALA_TENTATIVAS = 2;
const FALA_NOTAS = [['Dó', 'C5', 523, '#F5CF72'], ['Ré', 'D5', 587, '#F6B77E'], ['Mi', 'E5', 659, '#F2A184'], ['Fá', 'F5', 698, '#E9A6B2'],
  ['Sol', 'G5', 784, '#B9A3D5'], ['Lá', 'A5', 880, '#8CB9D4'], ['Si', 'B5', 988, '#A8C7A8']];
const FALA_AUTORIZADO = 'sonata_fala_autorizado_2', FALA_FILA = 'sonata_fala_fila';
let falaModo = 'olhe', falaLista = [], falaVez = 0, falaErros = 0, falaGanhas = 0, falaVisita = 0;
let falaGravacao = null;                   // gravação em andamento: {parar, cancelar}
const falaAgora = ()=> falaLista[falaVez];

// ----- voz da Tia Vitória -----
// Usa as gravações de app/voz (o montar.mjs faz a lista FALA_GRAVADAS). O que não tem gravação sai na voz do aparelho.
// Toca pelo áudio dos jogos, que o primeiro toque na tela já liberou: um <audio> novo seria barrado no iPhone.
const falaArquivo = (texto, devagar)=> falaSemAcento(texto).replace(/[^a-z]+/g, ' ').trim().replace(/ /g, '-') + (devagar ? '-devagar' : '');
const falaSons = {};
function falaCarregarSom(nome){
  return falaSons[nome] ||= fetch('voz/' + nome + '.mp3').then(r=>{ if(!r.ok) throw new Error('voz'); return r.arrayBuffer(); })
    .then(b=> new Promise((ok, falha)=>{ getCtx().decodeAudioData(b, ok, falha); }))
    .catch(e=>{ delete falaSons[nome]; throw e; });
}
let falaSomAtual = null, falaVozVez = 0;
function falaCalar(){
  falaVozVez++;                            // o que ainda ia ser dito não é mais
  try{ speechSynthesis.cancel(); }catch(e){}
  if(falaSomAtual){ try{ falaSomAtual.stop(); }catch(e){} falaSomAtual = null; }
}
function falaDizer(textos, devagar){
  falaCalar();
  if(ajustes.mudo) return;
  const [texto, ...resto] = [].concat(textos);
  const vez = falaVozVez, depois = ()=>{ if(vez === falaVozVez && resto.length) falaDizer(resto, devagar); };
  const nome = falaArquivo(texto, devagar);
  if(!FALA_GRAVADAS.includes(nome)){ falaSintetizar(texto, devagar, depois); return; }
  falaCarregarSom(nome).then(dados=>{
    if(vez !== falaVozVez) return;
    const som = falaSomAtual = getCtx().createBufferSource();
    som.buffer = dados; som.onended = depois;
    som.connect(saidaAtual()); som.start();
  }).catch(()=>{ if(vez === falaVozVez) falaSintetizar(texto, devagar, depois); });
}
function falaSintetizar(texto, devagar, depois){
  try{
    const f = new SpeechSynthesisUtterance(texto), vozes = speechSynthesis.getVoices();
    f.lang = 'pt-BR'; f.rate = devagar ? 0.5 : 0.85; f.volume = Math.min(1, ajVolumeSaida() + 0.2);
    const voz = vozes.find(v=> /pt(-|_)BR/i.test(v.lang)) || vozes.find(v=> /^pt/i.test(v.lang));
    if(voz) f.voice = voz;
    f.onend = depois;
    speechSynthesis.speak(f);
  }catch(e){ /* sem voz no aparelho: a palavra aparece escrita */ }
}

// ----- microfone -----
const FALA_TAXA = 16000;
const FALA_CAPTADOR = `registerProcessor('fala-captador', class extends AudioWorkletProcessor{
  constructor(){ super(); this.b = new Float32Array(2048); this.n = 0; }
  process(e){
    const c = e[0][0];
    if(c) for(let i = 0; i < c.length; i++){ this.b[this.n++] = c[i]; if(this.n === 2048){ this.port.postMessage(this.b.slice()); this.n = 0; } }
    return true;
  }
});`;
let falaCaptador = null;
// Liga o microfone, espera a criança falar e desliga sozinho no silêncio.
// Devolve as amostras em 16 kHz, ou null se não ouviu nada.
let falaMicrofone = {};                    // como o aparelho abriu o microfone, para o teste das 100 palavras
async function falaGravar(aoOuvir){
  let encerrar, cancelado = false, manual = false;
  const fim = new Promise(ok=>{ encerrar = ok; });
  const eu = falaGravacao = {parar(){ manual = true; encerrar(); }, cancelar(){ cancelado = true; encerrar(); }};
  let fluxo, entrada, no;
  try{
    // o toque da criança precisa abrir o áudio antes de qualquer espera (regra do iPhone)
    const ctx = getCtx();
    // sem os filtros de ligação: eles engolem o começo das palavras ("chave", "porta", "sorvete")
    fluxo = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true}});
    falaMicrofone = {...fluxo.getAudioTracks()[0].getSettings(), taxa: ctx.sampleRate};
    if(ctx.state !== 'running') await ctx.resume();
    if(!falaCaptador){
      const url = URL.createObjectURL(new Blob([FALA_CAPTADOR], {type: 'text/javascript'}));
      falaCaptador = ctx.audioWorklet.addModule(url).finally(()=> URL.revokeObjectURL(url));
      falaCaptador.catch(()=>{ falaCaptador = null; });
    }
    await falaCaptador;
    if(cancelado) return null;
    const blocos = [], porBloco = 2048 / ctx.sampleRate, espera = 7 * ajFatorTempo();
    const escuta = falaEscuta(porBloco, espera);
    let ligou = false;
    entrada = ctx.createMediaStreamSource(fluxo);
    no = new AudioWorkletNode(ctx, 'fala-captador', {numberOfOutputs: 0});
    no.port.onmessage = ev=>{
      const b = ev.data;
      let soma = 0;
      for(const x of b) soma += x * x;
      const forca = Math.sqrt(soma / b.length);
      blocos.push(b);
      ligou ||= forca > 0 || blocos.length * porBloco > 1;   // só avisa que está ouvindo quando o som chega de verdade
      if(ligou) aoOuvir(Math.min(1, forca * 8));
      if(escuta.bloco(forca)) encerrar();
    };
    entrada.connect(no);
    await fim;
    falaMicrofone.fundo = escuta.fundo();
    const trecho = !cancelado && escuta.trecho(manual);
    return trecho ? falaReduzir(blocos.slice(...trecho), ctx.sampleRate) : null;
  }finally{
    if(no){ no.port.onmessage = null; no.disconnect(); }
    if(entrada) entrada.disconnect();
    if(fluxo) fluxo.getTracks().forEach(t=> t.stop());
    if(falaGravacao === eu) falaGravacao = null;
  }
}
function falaReduzir(blocos, taxa){        // média das amostras vizinhas, para 16 kHz
  const tudo = new Float32Array(blocos.length * 2048);
  blocos.forEach((b, i)=> tudo.set(b, i * 2048));
  const passo = taxa / FALA_TAXA, saida16 = new Float32Array(Math.floor(tudo.length / passo));
  for(let i = 0; i < saida16.length; i++){
    const de = Math.floor(i * passo), ate = Math.min(tudo.length, Math.max(de + 1, Math.floor((i + 1) * passo)));
    let soma = 0;
    for(let j = de; j < ate; j++) soma += tudo[j];
    saida16[i] = soma / (ate - de);
  }
  return saida16;
}
function falaWav(amostras16){              // WAV simples: todo navegador sabe montar, e o servidor confere o tamanho
  // fala baixinha sobe até um volume bom, no máximo 8 vezes
  const ganho = Math.min(8, Math.max(1, 0.6 / amostras16.reduce((m, x)=> Math.max(m, Math.abs(x)), 0.001)));
  const v = new DataView(new ArrayBuffer(44 + amostras16.length * 2));
  const letras = (pos, t)=> [...t].forEach((c, i)=> v.setUint8(pos + i, c.charCodeAt(0)));
  letras(0, 'RIFF'); v.setUint32(4, 36 + amostras16.length * 2, true); letras(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, FALA_TAXA, true); v.setUint32(28, FALA_TAXA * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  letras(36, 'data'); v.setUint32(40, amostras16.length * 2, true);
  amostras16.forEach((x, i)=> v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x * ganho)) * 32767, true));
  return v.buffer;
}
async function falaReconhecer(amostras16, endereco = '/api/fala'){
  const corte = new AbortController(), relogio = _setTimeout(()=> corte.abort(), 20000);
  try{
    const r = await fetch(endereco, {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'audio/wav'}, body: falaWav(amostras16), signal: corte.signal});
    const dados = await r.json().catch(()=> ({}));
    if(!r.ok){ const e = new Error('fala'); e.mensagem = dados.mensagem; throw e; }
    return String(dados.texto || '');
  }finally{ _clearInterval(relogio); }
}

// ----- atividade -----
function falaMicEstado(estado){            // pronto | abrindo | ouvindo | pensando
  const mic = acEl('falaMic'), ocupado = estado !== 'pronto';
  mic.classList.toggle('ouvindo', estado === 'ouvindo');
  mic.disabled = estado === 'abrindo' || estado === 'pensando';
  mic.style.setProperty('--nivel', 0);
  acEl('falaMicIcone').textContent = estado === 'ouvindo' ? '⏹' : estado === 'pensando' ? '💭' : '🎤';
  acEl('falaMicTexto').textContent = {pronto: 'Toque e fale', abrindo: 'Ligando o microfone…', ouvindo: 'Estou ouvindo você', pensando: 'Pensando…'}[estado];
  ['falaOuvir', 'falaDevagar', 'falaConfirmar', 'falaPular'].forEach(id=> acEl(id).disabled = ocupado);
}
const falaBalao = t=>{ acEl('falaBalao').textContent = t; };
function falaMostrarPalavra(sim){
  const p = falaAgora();
  acEl('falaPalavra').hidden = !sim;
  acEl('falaSilabas').hidden = !sim || !p.silabas.includes('-');
  acEl('falaPalavra').textContent = p.palavra;
  acEl('falaSilabas').textContent = p.silabas;
}
function falaComecar(modo){
  falaModo = modo;
  falaLista = shuffle(FALA_PALAVRAS).slice(0, FALA_RODADAS);
  falaVez = 0; falaGanhas = 0;
  ultimoJogo = ()=> falaComecar(modo);
  ultimoJogo.nomeUso = 'Fale com a Tia Vitória: ' + FALA_MODOS[modo];
  acEl('falaTitulo').textContent = FALA_MODOS[modo];
  showScreen('falajogo');
  window.scrollTo(0, 0);
  falaRodada();
}
function falaDesenharPassos(caixa, lista, vez){
  caixa.replaceChildren(...lista.map((x, i)=> peloTexto('span', i < vez ? 'feito' : i === vez ? 'atual' : '', '')));
  caixa.setAttribute('aria-label', `Palavra ${vez + 1} de ${lista.length}`);
}
const falaFigura = p=>{ const f = FALA_FIGURAS.find(x=> x.split('.')[0] === falaArquivo(p.palavra)); return f && 'figuras/' + f; };
// Enquanto a figura carrega, o lugar dela fica vazio. O emoji só aparece se não houver figura ou se ela falhar.
// proxima: a palavra seguinte, para a figura dela já ficar pronta.
function falaPorFigura(caixa, p, aindaVale, proxima){
  const figura = falaFigura(p);
  if(!figura){ caixa.textContent = p.desenho; return; }
  const img = new Image();
  img.alt = ''; img.onerror = ()=>{ if(aindaVale()) caixa.textContent = p.desenho; };
  img.src = figura;
  caixa.replaceChildren(img);
  if(proxima && falaFigura(proxima)) new Image().src = falaFigura(proxima);
}
function falaRodada(){
  const p = falaAgora();
  falaErros = 0;
  falaDesenharPassos(acEl('falaPassos'), falaLista, falaVez);
  acEl('falaFigura').classList.remove('bom');
  falaPorFigura(acEl('falaDesenho'), p, ()=> p === falaAgora(), falaLista[falaVez + 1]);
  acEl('falaDesenho').setAttribute('aria-label', falaModo === 'olhe' ? 'Figura para dizer o nome' : p.palavra);
  falaMostrarPalavra(falaModo === 'escute' && ajustes.mudo);   // sem som, a palavra aparece escrita
  acEl('falaMic').hidden = false; acEl('falaProxima').hidden = true;
  acEl('falaAjuda').hidden = false; acEl('falaConfirmar').hidden = true;
  falaMicEstado('pronto');
  falaBalao(falaModo === 'olhe' ? 'O que é isso?' : 'Agora é a sua vez! Escute e repita.');
  falaDizer(falaModo === 'olhe' ? 'O que é isso?' : [p.palavra, 'Agora é a sua vez!']);
}
function falaGuardar(entendido, resultado){
  respostasGuardar(FALA_FILA, {palavra: falaAgora().palavra, modo: falaModo, entendido: entendido.slice(0, 60), resultado});
  falaEnviar();
}
const falaEnviar = ()=> respostasEnviar(FALA_FILA, FALA_AUTORIZADO);
// ----- respostas para o painel (fala e escrita) -----
function respostasGuardar(fila, resposta){
  const nova = {chave: crypto.randomUUID(), quando: Date.now(), crianca: perfilAtual ? perfilAtual.numero : 0, ...resposta};
  guardar(fila, JSON.stringify([...lerGuardado(fila, []), nova].slice(-200)));
}
const respostasIndo = {};
async function respostasEnviar(fila, autorizado){   // fica na fila até o servidor confirmar: sem internet, vai depois
  if(respostasIndo[fila] || !jaEntrou || lerGuardado(autorizado, false) !== true) return;
  respostasIndo[fila] = true;
  try{
    for(let vao; (vao = lerGuardado(fila, []).slice(0, 30)).length;){
      const r = await fetch('/api/fala/resposta', {method: 'POST', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify({falas: vao})});
      if(!r.ok && r.status !== 400) break;
      const idas = new Set(vao.map(x=> x.chave));
      guardar(fila, JSON.stringify(lerGuardado(fila, []).filter(x=> !idas.has(x.chave))));
    }
  }catch(e){ /* tenta de novo na próxima resposta */ }
  respostasIndo[fila] = false;
}
// O primeiro teste guardava as respostas só no aparelho: vão para o painel depois da nova autorização.
function falaLevarAntigas(){
  const antigas = lerGuardado('sonata_fala_registro', []);
  if(antigas.length) guardar(FALA_FILA, JSON.stringify([...antigas.map(x=> ({...x, chave: crypto.randomUUID(), quando: Date.now()})), ...lerGuardado(FALA_FILA, [])].slice(-200)));
  try{ localStorage.removeItem('sonata_fala_registro'); localStorage.removeItem('sonata_fala_autorizado'); }catch(e){}
}
function falaDarNota(){                    // uma nota musical para a coleção da criança; devolve o nome dela
  const chave = falaChaveNotas(), total = lerGuardado(chave, 0) + 1, nota = FALA_NOTAS[(total - 1) % FALA_NOTAS.length];
  guardar(chave, JSON.stringify(total));
  if(!tocarNota('marimba', nota[1], {volume: 0.8})) tocarNotaOuSint('marimba', nota[2], {volume: 0.8});
  return nota[0];
}
function falaGanhar(){
  falaGanhas++;
  acEl('falaFigura').classList.add('bom');
  falaMostrarPalavra(true);
  falaBalao(`Muito bem! Você ganhou a nota ${falaDarNota()}! 🎵`);
  setTimeout(()=> falaDizer(['Muito bem!', 'Você ganhou uma nota musical!']), 500);
  falaFechar();
}
function falaFechar(){
  acEl('falaMic').hidden = true; acEl('falaAjuda').hidden = true;
  falaMicEstado('pronto');
  acEl('falaProxima').hidden = false;
  acEl('falaProxima').focus({preventScroll: true});
}
function falaDeNovo(){                     // nunca diz "errado": mostra, fala e convida
  const p = falaAgora();
  falaErros++;
  falaMostrarPalavra(true);
  acEl('falaConfirmar').hidden = false;
  if(falaErros >= FALA_TENTATIVAS){
    falaBalao(`Esta é ${p.artigo === 'o' || p.artigo === 'a' ? 'a palavra' : p.artigo} ${p.palavra}. Pode tentar de novo ou seguir.`);
    acEl('falaProxima').hidden = false;
    falaDizer(p.palavra, true);
  }else{
    falaBalao('Vamos tentar mais uma vez? Escute e fale comigo.');
    falaDizer(['Vamos tentar mais uma vez?', p.palavra]);
  }
}
async function falaTocarMic(){
  if(falaGravacao){ falaGravacao.parar(); return; }
  const visita = falaVisita, mudou = ()=> visita !== falaVisita, p = falaAgora();
  falaCalar();
  acEl('falaProxima').hidden = true;
  falaMicEstado('abrindo');
  let ouvindo = false;
  try{
    const som = await falaGravar(nivel=>{
      if(mudou()) return;
      if(!ouvindo){ ouvindo = true; falaMicEstado('ouvindo'); }
      acEl('falaMic').style.setProperty('--nivel', nivel.toFixed(2));
    });
    if(mudou()) return;
    if(!som){
      falaMicEstado('pronto');
      acEl('falaConfirmar').hidden = false;
      acEl('falaProxima').hidden = falaErros < FALA_TENTATIVAS;
      falaBalao('Não ouvi sua voz. Toque no microfone e fale pertinho.');
      return;
    }
    falaMicEstado('pensando');
    const texto = await falaReconhecer(som);
    if(mudou()) return;
    falaMicEstado('pronto');
    const certo = falaConfere(texto, p.palavra, falaModo === 'olhe' ? p.aceitas : [], FALA_PALAVRAS.filter(x=> x !== p).map(x=> x.palavra));
    falaGuardar(texto, certo ? 'reconheceu' : 'nao');
    if(certo) falaGanhar(); else falaDeNovo();
  }catch(e){
    if(mudou()) return;
    falaMicEstado('pronto');
    acEl('falaConfirmar').hidden = false;
    acEl('falaProxima').hidden = falaErros < FALA_TENTATIVAS;
    // falha do sistema não conta como tentativa da criança
    falaBalao(e.name === 'NotAllowedError' ? 'O microfone está bloqueado. Um adulto pode liberar nos ajustes do navegador.'
      : e.mensagem || (ouvindo ? 'Não consegui escutar agora. Um adulto pode confirmar sua fala.' : 'Não consegui ligar o microfone. Um adulto pode confirmar sua fala.'));
  }
}
function falaProxima(){
  falaCalar();
  if(++falaVez < falaLista.length){ falaVisita++; falaRodada(); return; }
  falaMostrarFim(falaGanhas);
}
function falaMostrarFim(ganhas){
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = ganhas ? '🎵' : '💚';
  document.getElementById('resultText').textContent = ganhas
    ? `Você ganhou ${ganhas} ${ganhas > 1 ? 'notas musicais' : 'nota musical'} para a sua coleção!` : 'Foi muito bom brincar com você!';
  showScreen('result');
}

// ----- tela de abertura -----
const falaChaveNotas = ()=> chaveDoPerfil(perfilAtual ? perfilAtual.id : '', 'sonata_fala_notas');
function falaAbertura(){
  const autorizado = lerGuardado(FALA_AUTORIZADO, false) === true;
  acEl('falaPermissao').hidden = autorizado; acEl('falaModos').hidden = !autorizado;
  acEl('falaSouAdulto').checked = false; acEl('falaAutorizar').disabled = true;
  falaDesenharColecao(acEl('falaColecao'), acEl('falaColecaoTexto'), 'Fale uma palavra para ganhar a primeira nota.');
}
function falaDesenharColecao(caixa, texto, vazia){   // a coleção é uma só, da fala e da escrita
  const total = lerGuardado(falaChaveNotas(), 0), voltas = Math.floor(total / FALA_NOTAS.length);
  caixa.replaceChildren(...FALA_NOTAS.map(([nome, , , cor], i)=>{
    const n = peloTexto('div', 'fala-nota' + (total > i ? ' tem' : ''), '');
    n.style.setProperty('--nota', cor);
    n.append(peloTexto('i', '', '♪'), nome);
    return n;
  }));
  texto.textContent = !total ? vazia
    : `${total} ${total > 1 ? 'notas' : 'nota'} na coleção.` + (voltas ? ` Escala completa ${voltas} ${voltas > 1 ? 'vezes' : 'vez'}! 🏅` : '');
}
const _showScreenSemFala = showScreen;
showScreen = function(id){
  // "Escolher outro jogo" depois desta atividade volta para ela, que não fica em nenhuma categoria
  if(id === 'category' && document.body.dataset.tela === 'result' && ultimoJogo && ultimoJogo.nomeUso) id = ultimoJogo.volta || 'fala';
  // sair da tela desliga o microfone e a voz
  falaVisita++;
  if(falaGravacao) falaGravacao.cancelar();
  if(document.body.dataset.tela === 'falajogo') falaCalar();
  _showScreenSemFala(id);
  if(id === 'fala') falaAbertura();
};
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden && document.body.dataset.tela === 'falajogo'){ falaCalar(); if(falaGravacao) falaGravacao.cancelar(); }
});
acEl('falaCartao').hidden = !FALA_TESTE;
document.body.classList.toggle('com-fala', FALA_TESTE);   // o número da criança só interessa a quem vê a atividade
acEl('falaCartao').addEventListener('click', ()=>{
  if(!perfilAtual){ showScreen('perfis'); avisoPerfil('Crie ou escolha um perfil para começar.'); return; }
  document.documentElement.style.setProperty('--cat', '#A9B4E0');
  showScreen('fala'); window.scrollTo(0, 0);
});
document.querySelectorAll('[data-fala]').forEach(b=> b.addEventListener('click', ()=> ajAntes('🎤', FALA_MODOS[b.dataset.fala], ()=> falaComecar(b.dataset.fala))));
acEl('falaSouAdulto').addEventListener('change', ev=>{ acEl('falaAutorizar').disabled = !ev.target.checked; });
acEl('falaAutorizar').addEventListener('click', ()=>{ guardar(FALA_AUTORIZADO, 'true'); falaLevarAntigas(); falaEnviar(); falaAbertura(); window.scrollTo(0, 0); });
acEl('falaRetirar').addEventListener('click', ()=>{ guardar(FALA_AUTORIZADO, 'false'); falaAbertura(); window.scrollTo(0, 0); });
acEl('falaOuvir').addEventListener('click', ()=>{ if(ajustes.mudo) falaMostrarPalavra(true); falaDizer(falaAgora().palavra); });
acEl('falaDevagar').addEventListener('click', ()=>{ if(ajustes.mudo) falaMostrarPalavra(true); falaDizer(falaAgora().palavra, true); });
acEl('falaMic').addEventListener('click', falaTocarMic);
acEl('falaConfirmar').addEventListener('click', ()=>{ falaCalar(); falaGuardar('', 'adulto'); falaGanhar(); });
acEl('falaPular').addEventListener('click', falaProxima);
acEl('falaProxima').addEventListener('click', falaProxima);
setTimeout(falaEnviar, 3000);
