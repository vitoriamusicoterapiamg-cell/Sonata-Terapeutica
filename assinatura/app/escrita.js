// ---------- escreva com a Tia Vitória ----------
// A criança vê a figura e escreve o nome tocando nas letras. Usa as palavras, as figuras e a voz de fala.js.
// O que ela escreveu vai para o painel da profissional e não aparece para a família.
// EM TESTE: o cartão só aparece no endereço com ?escrita. Para liberar a todos, tire esta condição.
const ESCRITA_TESTE = new URLSearchParams(location.search).has('escrita');
const ESCRITA_MODOS = {monte: 'Monte a palavra', escreva: 'Escreva o nome'};
const ESCRITA_ICONES = {monte: '🧩', escreva: '✏️'};
const ESCRITA_ALFABETO = [...'ABCÇDEFGHIJKLMNOPQRSTUVWXYZ'];   // teclado da tela: o do celular corrigiria a palavra sozinho
const ESCRITA_AUTORIZADO = 'sonata_escrita_autorizado', ESCRITA_FILA = 'sonata_escrita_fila', ESCRITA_TENTATIVAS = 2;
let escModo = 'monte', escLista = [], escVez = 0, escGanhas = 0;
let escCertas = [];                        // letras da palavra, sem o hífen
let escPostas = [];                        // uma por casa: null ou {letra, peca, certa}
let escPecas = [];                         // letras para tocar em "Monte a palavra"
let escErros = 0, escAjudou = false, escParada = false;
const escAgora = ()=> escLista[escVez];
const escBase = l=> falaSemAcento(l).toUpperCase();
// No teclado não há acentos: A vale por Ã, e a palavra pronta mostra o acento. O Ç existe, mas C também é aceito.
const escServe = (letra, certa)=> letra === certa || (escModo === 'escreva' && letra === escBase(certa));

// duas palavras curtas, duas médias e uma comprida, nesta ordem
function escSortear(){
  const tamanho = p=> p.palavra.replace('-', '').length;
  const tirar = (de, ate, n)=> shuffle(FALA_PALAVRAS.filter(p=> tamanho(p) >= de && tamanho(p) <= ate)).slice(0, n);
  return [...tirar(1, 4, 2), ...tirar(5, 6, 2), ...tirar(7, 99, 1)];
}
function escComecar(modo){
  escModo = modo;
  escLista = escSortear();
  escVez = 0; escGanhas = 0;
  ultimoJogo = ()=> escComecar(modo);
  ultimoJogo.nomeUso = 'Escreva com a Tia Vitória: ' + ESCRITA_MODOS[modo];
  ultimoJogo.volta = 'escrita';
  acEl('escTitulo').textContent = ESCRITA_MODOS[modo];
  showScreen('escritajogo');
  window.scrollTo(0, 0);
  escRodada();
}
const escBalao = t=>{ acEl('escBalao').textContent = t; };
function escRodada(){
  const p = escAgora();
  escCertas = [...p.palavra.toUpperCase()].filter(l=> l !== '-');
  escPostas = escCertas.map(()=> null);
  escErros = 0; escAjudou = false; escParada = false;
  escPecas = escCertas.map(letra=> ({letra}));
  for(let i = 0; i < 20 && escPecas.every((x, n)=> x.letra === escCertas[n]); i++) escPecas = shuffle(escPecas);
  falaDesenharPassos(acEl('escPassos'), escLista, escVez);
  acEl('escFigura').classList.remove('bom');
  falaPorFigura(acEl('escDesenho'), p, ()=> p === escAgora(), escLista[escVez + 1]);
  acEl('escDesenho').setAttribute('aria-label', 'Figura para escrever o nome');
  escModelo(false);
  acEl('escProxima').hidden = true; acEl('escAjuda').hidden = false; acEl('escLetras').hidden = false;
  escBalao('Veja a imagem e escreva o nome.');
  escDesenhar();
  falaDizer('O que é isso?');
}
function escModelo(sim){                   // a palavra escrita, para copiar ou para ver pronta
  const p = escAgora();
  acEl('escPalavra').hidden = !sim; acEl('escPalavra').textContent = p.palavra;
  acEl('escSilabas').hidden = !sim || !p.silabas.includes('-'); acEl('escSilabas').textContent = p.silabas;
}
function escBotao(texto, classe, rotulo, aoTocar){
  const b = peloTexto('button', classe, texto);
  b.type = 'button'; b.setAttribute('aria-label', rotulo);
  b.addEventListener('click', aoTocar);
  return b;
}
function escDesenhar(){
  const casas = escPostas.map((x, i)=>{
    const b = escBotao(x ? x.letra : '', 'esc-casa' + (x ? x.certa ? ' certa' : ' cheia' : ''),
      x ? `Letra ${x.letra}` + (x.certa ? '' : ', toque para tirar') : `Casa ${i + 1} vazia`, ()=> escTirar(i));
    b.disabled = !x || x.certa;
    return b;
  });
  const hifen = escAgora().palavra.indexOf('-');
  if(hifen > 0) casas.splice(hifen, 0, peloTexto('span', 'esc-hifen', '-'));
  acEl('escCasas').replaceChildren(...casas);
  const letras = acEl('escLetras');
  letras.className = 'esc-letras ' + escModo;
  letras.replaceChildren(...(escModo === 'monte'
    ? escPecas.map(peca=>{
      const b = escBotao(peca.letra, 'esc-letra', 'Letra ' + peca.letra, ()=> escPor(peca.letra, peca));
      b.disabled = escPostas.some(x=> x && x.peca === peca);
      return b;
    })
    : [...ESCRITA_ALFABETO.map(l=> escBotao(l, 'esc-letra', 'Letra ' + l, ()=> escPor(l))),
      escBotao('⌫', 'esc-letra apagar', 'Apagar a última letra', escApagar)]));
}
function escTirar(i){
  if(escParada || !escPostas[i] || escPostas[i].certa) return;
  escPostas[i] = null; escDesenhar();
}
function escApagar(){
  for(let i = escPostas.length - 1; i >= 0; i--) if(escPostas[i] && !escPostas[i].certa){ escTirar(i); return; }
}
function escPor(letra, peca){
  const i = escPostas.indexOf(null);
  if(escParada || i < 0) return;
  escPostas[i] = {letra, peca};
  escDesenhar();
  if(!escPostas.includes(null)) escConferir();
}
function escConferir(){
  const escrito = escPostas.map(x=> x.letra).join('');
  escPostas.forEach((x, i)=>{ x.certa = escServe(x.letra, escCertas[i]); });
  if(escPostas.every(x=> x.certa)){ escGuardar(escrito, escAjudou ? 'ajuda' : 'sozinho'); escGanhar(); return; }
  // nunca diz "errado": o que está no lugar fica, e as outras letras voltam para tentar de novo
  escGuardar(escrito, 'nao');
  escErros++; escParada = true;
  escDesenhar();
  if(escErros >= ESCRITA_TENTATIVAS){
    escAjudou = true;
    escModelo(true);
    escBalao('Vamos juntos? Olhe a palavra e copie as letras.');
    falaDizer(escAgora().palavra, true);
  }else{
    escBalao('Quase! As letras verdes já estão no lugar. Vamos tentar mais uma vez?');
    falaDizer(['Vamos tentar mais uma vez?', escAgora().palavra]);
  }
  const p = escAgora();
  setTimeout(()=>{
    if(p !== escAgora()) return;
    escPostas = escPostas.map(x=> x && x.certa ? x : null);
    escParada = false; escDesenhar();
  }, 1100);
}
function escDarLetra(){                    // põe no lugar a próxima letra que falta
  if(escParada) return;
  const i = escPostas.findIndex((x, n)=> !x || !escServe(x.letra, escCertas[n]));
  if(i < 0) return;
  escAjudou = true;
  const usada = peca=> escPostas.findIndex(x=> x && x.peca === peca);
  let peca;
  if(escModo === 'monte'){
    // a peça pode estar solta ou em outra casa, mas nunca numa casa em que já serve
    peca = escPecas.find(x=> x.letra === escCertas[i] && (usada(x) < 0 || escCertas[usada(x)] !== x.letra));
    if(usada(peca) >= 0) escPostas[usada(peca)] = null;
  }
  escPostas[i] = {letra: escCertas[i], peca, certa: true};
  escDesenhar();
  if(!escPostas.includes(null)) escConferir();
}
function escGuardar(escrito, resultado){
  if(lerGuardado(ESCRITA_AUTORIZADO, null) !== true) return;
  respostasGuardar(ESCRITA_FILA, {palavra: escAgora().palavra, modo: escModo, entendido: escrito, resultado});
  escEnviar();
}
const escEnviar = ()=> respostasEnviar(ESCRITA_FILA, ESCRITA_AUTORIZADO);
function escGanhar(){
  escPostas = escCertas.map(letra=> ({letra, certa: true}));   // agora com os acentos
  escParada = true;
  escDesenhar();
  escGanhas++;
  acEl('escFigura').classList.add('bom');
  escModelo(true);
  escBalao(`Muito bem! Você escreveu e ganhou a nota ${falaDarNota()}! 🎵`);
  const p = escAgora();
  setTimeout(()=>{ if(p === escAgora()) falaDizer([p.palavra, 'Muito bem!', 'Você ganhou uma nota musical!']); }, 500);
  acEl('escLetras').hidden = true; acEl('escAjuda').hidden = true;
  acEl('escProxima').hidden = false;
  acEl('escProxima').focus({preventScroll: true});
}
function escProxima(){
  falaCalar();
  if(++escVez < escLista.length){ escRodada(); return; }
  falaMostrarFim(escGanhas);
}

// ----- tela de abertura -----
function escAbertura(){
  const resposta = lerGuardado(ESCRITA_AUTORIZADO, null);
  acEl('escPermissao').hidden = resposta !== null; acEl('escModos').hidden = resposta === null;
  acEl('escSouAdulto').checked = false; acEl('escAutorizar').disabled = true;
  falaDesenharColecao(acEl('escColecao'), acEl('escColecaoTexto'), 'Escreva uma palavra para ganhar a primeira nota.');
}
function escResponder(sim){
  guardar(ESCRITA_AUTORIZADO, JSON.stringify(sim));
  escAbertura(); window.scrollTo(0, 0);
}
const _showScreenSemEscrita = showScreen;
showScreen = function(id){
  if(document.body.dataset.tela === 'escritajogo') falaCalar();
  _showScreenSemEscrita(id);
  if(document.body.dataset.tela === 'escrita') escAbertura();
};
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && document.body.dataset.tela === 'escritajogo') falaCalar(); });
document.addEventListener('keydown', ev=>{   // teclado do computador
  if(document.body.dataset.tela !== 'escritajogo' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if(ev.key === 'Backspace'){ ev.preventDefault(); escApagar(); return; }
  const letra = ev.key.length === 1 ? ev.key.toUpperCase() : '';
  if(!/^\p{L}$/u.test(letra)) return;
  if(escModo === 'escreva') escPor(letra === 'Ç' ? letra : escBase(letra));
  else{
    const livres = escPecas.filter(x=> !escPostas.some(y=> y && y.peca === x));
    const peca = livres.find(x=> x.letra === letra) || livres.find(x=> escBase(x.letra) === escBase(letra));
    if(peca) escPor(peca.letra, peca);
  }
});
acEl('escCartao').hidden = !ESCRITA_TESTE;
if(ESCRITA_TESTE) document.body.classList.add('com-fala');   // mostra o número da criança nos perfis
acEl('escCartao').addEventListener('click', ()=>{
  if(!perfilAtual){ showScreen('perfis'); avisoPerfil('Crie ou escolha um perfil para começar.'); return; }
  document.documentElement.style.setProperty('--cat', '#A9B4E0');
  showScreen('escrita'); window.scrollTo(0, 0);
});
document.querySelectorAll('[data-escrita]').forEach(b=> b.addEventListener('click', ()=>{
  const modo = b.dataset.escrita;
  ajAntes(ESCRITA_ICONES[modo], ESCRITA_MODOS[modo], ()=> escComecar(modo));
}));
acEl('escSouAdulto').addEventListener('change', ev=>{ acEl('escAutorizar').disabled = !ev.target.checked; });
acEl('escAutorizar').addEventListener('click', ()=> escResponder(true));
acEl('escSemResumo').addEventListener('click', ()=> escResponder(false));
acEl('escMudar').addEventListener('click', ()=>{
  try{ localStorage.removeItem(ESCRITA_AUTORIZADO); localStorage.removeItem(ESCRITA_FILA); }catch(e){}
  escAbertura(); window.scrollTo(0, 0);
});
acEl('escOuvir').addEventListener('click', ()=>{ if(ajustes.mudo){ escAjudou = true; escModelo(true); } falaDizer(escAgora().palavra); });
acEl('escDevagar').addEventListener('click', ()=>{ if(ajustes.mudo){ escAjudou = true; escModelo(true); } falaDizer(escAgora().palavra, true); });
acEl('escUmaLetra').addEventListener('click', escDarLetra);
acEl('escPular').addEventListener('click', escProxima);
acEl('escProxima').addEventListener('click', escProxima);
setTimeout(escEnviar, 3000);
