// ---------- fale com a Tia Vitória ----------
// A criança fala, o servidor devolve o texto entendido (/api/fala) e a comparação é feita aqui.
// O áudio nunca é guardado. O texto entendido fica só neste aparelho, para a pessoa adulta conferir.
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
];
const FALA_MODOS = {olhe: 'Olhe e fale', escute: 'Escute e repita'};
const FALA_RODADAS = 5, FALA_TENTATIVAS = 2;
const FALA_NOTAS = [['Dó', 'C5', 523, '#F5CF72'], ['Ré', 'D5', 587, '#F6B77E'], ['Mi', 'E5', 659, '#F2A184'], ['Fá', 'F5', 698, '#E9A6B2'],
  ['Sol', 'G5', 784, '#B9A3D5'], ['Lá', 'A5', 880, '#8CB9D4'], ['Si', 'B5', 988, '#A8C7A8']];
const FALA_AUTORIZADO = 'sonata_fala_autorizado', FALA_REGISTRO = 'sonata_fala_registro';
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
async function falaGravar(aoOuvir){
  let encerrar, cancelado = false, manual = false;
  const fim = new Promise(ok=>{ encerrar = ok; });
  const eu = falaGravacao = {parar(){ manual = true; encerrar(); }, cancelar(){ cancelado = true; encerrar(); }};
  let fluxo, entrada, no;
  try{
    // o toque da criança precisa abrir o áudio antes de qualquer espera (regra do iPhone)
    const ctx = getCtx();
    fluxo = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
    if(ctx.state !== 'running') await ctx.resume();
    if(!falaCaptador){
      const url = URL.createObjectURL(new Blob([FALA_CAPTADOR], {type: 'text/javascript'}));
      falaCaptador = ctx.audioWorklet.addModule(url).finally(()=> URL.revokeObjectURL(url));
      falaCaptador.catch(()=>{ falaCaptador = null; });
    }
    await falaCaptador;
    if(cancelado) return null;
    const blocos = [], porBloco = 2048 / ctx.sampleRate, espera = 7 * ajFatorTempo();
    let tempo = 0, ruido = 1, inicio = -1, ultima = 0, seguidos = 0;
    entrada = ctx.createMediaStreamSource(fluxo);
    no = new AudioWorkletNode(ctx, 'fala-captador', {numberOfOutputs: 0});
    no.port.onmessage = ev=>{
      const b = ev.data;
      let soma = 0;
      for(const x of b) soma += x * x;
      const forca = Math.sqrt(soma / b.length);
      blocos.push(b); tempo += porBloco;
      ruido = Math.min(forca, ruido * 1.02);
      const voz = forca > Math.max(0.012, ruido * 3);
      seguidos = voz ? seguidos + 1 : 0;
      if(voz) ultima = tempo;
      if(inicio < 0 && seguidos >= 2) inicio = blocos.length - 2;
      aoOuvir(Math.min(1, forca * 8));
      if(inicio >= 0 ? tempo - ultima > 1 || (blocos.length - inicio) * porBloco > 4.5 : tempo > espera) encerrar();
    };
    entrada.connect(no);
    aoOuvir(0);
    await fim;
    if(cancelado || (inicio < 0 && !manual)) return null;
    // sem voz clara, mas alguém tocou para parar: manda o final mesmo assim (fala baixinha)
    const folga = Math.ceil(0.4 / porBloco), maximo = Math.floor(5.5 / porBloco);
    const usar = blocos.slice(Math.max(0, inicio < 0 ? blocos.length - maximo : inicio - folga)).slice(0, maximo);
    if(!usar.length || !usar.some(b=> b.some(x=> Math.abs(x) > 0.004))) return null;
    return falaReduzir(usar, ctx.sampleRate);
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
  const v = new DataView(new ArrayBuffer(44 + amostras16.length * 2));
  const letras = (pos, t)=> [...t].forEach((c, i)=> v.setUint8(pos + i, c.charCodeAt(0)));
  letras(0, 'RIFF'); v.setUint32(4, 36 + amostras16.length * 2, true); letras(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, FALA_TAXA, true); v.setUint32(28, FALA_TAXA * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  letras(36, 'data'); v.setUint32(40, amostras16.length * 2, true);
  amostras16.forEach((x, i)=> v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return v.buffer;
}
async function falaReconhecer(amostras16){
  const corte = new AbortController(), relogio = _setTimeout(()=> corte.abort(), 20000);
  try{
    const r = await fetch('/api/fala', {method: 'POST', cache: 'no-store', headers: {'Content-Type': 'audio/wav'}, body: falaWav(amostras16), signal: corte.signal});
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
function falaRodada(){
  const p = falaAgora();
  falaErros = 0;
  acEl('falaPassos').replaceChildren(...falaLista.map((x, i)=> peloTexto('span', i < falaVez ? 'feito' : i === falaVez ? 'atual' : '', '')));
  acEl('falaPassos').setAttribute('aria-label', `Palavra ${falaVez + 1} de ${falaLista.length}`);
  acEl('falaFigura').classList.remove('bom');
  const figura = FALA_FIGURAS.find(f=> f.split('.')[0] === falaArquivo(p.palavra));
  acEl('falaDesenho').textContent = p.desenho;
  if(figura){
    const img = new Image();
    img.alt = ''; img.onload = ()=>{ if(p === falaAgora()) acEl('falaDesenho').replaceChildren(img); };   // se falhar, fica o emoji
    img.src = 'figuras/' + figura;
  }
  acEl('falaDesenho').setAttribute('aria-label', falaModo === 'olhe' ? 'Figura para dizer o nome' : p.palavra);
  falaMostrarPalavra(falaModo === 'escute' && ajustes.mudo);   // sem som, a palavra aparece escrita
  acEl('falaMic').hidden = false; acEl('falaProxima').hidden = true;
  acEl('falaAjuda').hidden = false; acEl('falaConfirmar').hidden = true;
  falaMicEstado('pronto');
  falaBalao(falaModo === 'olhe' ? 'O que é isso?' : 'Agora é a sua vez! Escute e repita.');
  falaDizer(falaModo === 'olhe' ? 'O que é isso?' : [p.palavra, 'Agora é a sua vez!']);
}
function falaGuardar(entendido, resultado){
  const lista = lerGuardado(FALA_REGISTRO, []);
  lista.push({palavra: falaAgora().palavra, modo: falaModo, entendido: entendido.slice(0, 60), resultado});
  guardar(FALA_REGISTRO, JSON.stringify(lista.slice(-200)));
}
function falaGanhar(){                     // uma nota musical para a coleção da criança
  const chave = falaChaveNotas(), total = lerGuardado(chave, 0) + 1, nota = FALA_NOTAS[(total - 1) % FALA_NOTAS.length];
  guardar(chave, JSON.stringify(total));
  falaGanhas++;
  acEl('falaFigura').classList.add('bom');
  falaMostrarPalavra(true);
  if(!tocarNota('marimba', nota[1], {volume: 0.8})) tocarNotaOuSint('marimba', nota[2], {volume: 0.8});
  falaBalao(`Muito bem! Você ganhou a nota ${nota[0]}! 🎵`);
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
  document.getElementById('resultTitle').textContent = 'Muito bem!';
  document.getElementById('resultEmoji').textContent = falaGanhas ? '🎵' : '💚';
  document.getElementById('resultText').textContent = falaGanhas
    ? `Você ganhou ${falaGanhas} ${falaGanhas > 1 ? 'notas musicais' : 'nota musical'} para a sua coleção!` : 'Foi muito bom brincar com você!';
  showScreen('result');
}

// ----- tela de abertura -----
const falaChaveNotas = ()=> chaveDoPerfil(perfilAtual ? perfilAtual.id : '', 'sonata_fala_notas');
function falaAbertura(){
  const autorizado = lerGuardado(FALA_AUTORIZADO, false) === true;
  acEl('falaPermissao').hidden = autorizado; acEl('falaModos').hidden = !autorizado;
  acEl('falaSouAdulto').checked = false; acEl('falaAutorizar').disabled = true;
  const total = lerGuardado(falaChaveNotas(), 0), voltas = Math.floor(total / FALA_NOTAS.length);
  acEl('falaColecao').replaceChildren(...FALA_NOTAS.map(([nome, , , cor], i)=>{
    const n = peloTexto('div', 'fala-nota' + (total > i ? ' tem' : ''), '');
    n.style.setProperty('--nota', cor);
    n.append(peloTexto('i', '', '♪'), nome);
    return n;
  }));
  acEl('falaColecaoTexto').textContent = !total ? 'Fale uma palavra para ganhar a primeira nota.'
    : `${total} ${total > 1 ? 'notas' : 'nota'} na coleção.` + (voltas ? ` Escala completa ${voltas} ${voltas > 1 ? 'vezes' : 'vez'}! 🏅` : '');
  falaDesenharRegistro();
}
function falaDesenharRegistro(){
  const lista = lerGuardado(FALA_REGISTRO, []), falas = lista.filter(x=> x.resultado !== 'adulto');
  const sim = falas.filter(x=> x.resultado === 'reconheceu').length;
  acEl('falaMedida').textContent = lista.length
    ? `O sistema reconheceu ${sim} de ${falas.length} falas. Um adulto confirmou ${lista.length - falas.length}.` : 'As respostas aparecem aqui depois da primeira brincadeira.';
  acEl('falaRegistro').replaceChildren(...lista.slice(-20).reverse().map(x=> peloTexto('li', '', x.palavra + ': ' + (x.resultado === 'adulto' ? 'confirmada por um adulto'
    : (x.resultado === 'reconheceu' ? 'reconhecida, ' : 'não reconhecida, ') + (x.entendido ? `entendeu “${x.entendido}”` : 'não entendeu nada')))));
  acEl('falaApagar').hidden = !lista.length;
}

const _showScreenSemFala = showScreen;
showScreen = function(id){
  // "Escolher outro jogo" depois desta atividade volta para ela, que não fica em nenhuma categoria
  if(id === 'category' && document.body.dataset.tela === 'result' && ultimoJogo && ultimoJogo.nomeUso) id = 'fala';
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
acEl('falaCartao').addEventListener('click', ()=>{
  if(!perfilAtual){ showScreen('perfis'); avisoPerfil('Crie ou escolha um perfil para começar.'); return; }
  document.documentElement.style.setProperty('--cat', '#A9B4E0');
  showScreen('fala'); window.scrollTo(0, 0);
});
document.querySelectorAll('[data-fala]').forEach(b=> b.addEventListener('click', ()=> ajAntes('🎤', FALA_MODOS[b.dataset.fala], ()=> falaComecar(b.dataset.fala))));
acEl('falaSouAdulto').addEventListener('change', ev=>{ acEl('falaAutorizar').disabled = !ev.target.checked; });
acEl('falaAutorizar').addEventListener('click', ()=>{ guardar(FALA_AUTORIZADO, 'true'); falaAbertura(); window.scrollTo(0, 0); });
acEl('falaRetirar').addEventListener('click', ()=>{ guardar(FALA_AUTORIZADO, 'false'); falaAbertura(); window.scrollTo(0, 0); });
acEl('falaApagar').addEventListener('click', ()=>{ guardar(FALA_REGISTRO, '[]'); falaDesenharRegistro(); });
acEl('falaOuvir').addEventListener('click', ()=>{ if(ajustes.mudo) falaMostrarPalavra(true); falaDizer(falaAgora().palavra); });
acEl('falaDevagar').addEventListener('click', ()=>{ if(ajustes.mudo) falaMostrarPalavra(true); falaDizer(falaAgora().palavra, true); });
acEl('falaMic').addEventListener('click', falaTocarMic);
acEl('falaConfirmar').addEventListener('click', ()=>{ falaCalar(); falaGuardar('', 'adulto'); falaGanhar(); });
acEl('falaPular').addEventListener('click', falaProxima);
acEl('falaProxima').addEventListener('click', falaProxima);
