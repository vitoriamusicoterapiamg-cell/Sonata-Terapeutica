// ---------- teste das 100 palavras, só para a profissional ----------
// Abre pelo painel (aba Fala), em /?fala=100. O servidor confere a sessão do painel em cada fala, então
// a família não consegue usar. O resultado fica só neste aparelho e não entra nas respostas das crianças.
const FT_CHAVE = 'sonata_fala_teste_100';
const FT_TEMAS = {
  Animais: 'gato cachorro pato sapo vaca peixe leão macaco coelho elefante',
  Comidas: 'banana maçã uva bolo pão ovo leite queijo melancia sorvete',
  Natureza: 'sol lua flor estrela nuvem chuva árvore folha fogo arco-íris',
  Casa: 'casa chave cama mesa cadeira porta copo colher relógio telefone',
  Brinquedos: 'bola boneca pipa balão dado peteca urso robô pião bicicleta',
  Transportes: 'carro ônibus avião barco trem moto caminhão foguete trator helicóptero',
  Corpo: 'mão pé olho boca nariz orelha dente cabelo dedo barriga',
  Roupas: 'sapato meia camisa calça vestido chapéu óculos casaco luva bota',
  Música: 'tambor violão sino piano flauta pandeiro chocalho violino apito microfone',
  Escola: 'livro lápis papel tesoura mochila caderno borracha cola tinta régua',
};
const FT_LISTA = Object.entries(FT_TEMAS).flatMap(([tema, palavras])=> palavras.split(' ').map(x=> ({tema, ...FALA_PALAVRAS.find(p=> p.palavra === x)})));
const FT_NOMES = {sim: 'reconheceu', nao: 'não reconheceu', silencio: 'não ouviu voz'};
let ftFeito = lerGuardado(FT_CHAVE, {});   // palavra: {r: sim | nao | silencio, t: texto entendido, s: segundos, v: volume}
let ftVez = 0;
const ftPrimeira = ()=> FT_LISTA.findIndex(p=> !ftFeito[p.palavra]);
const ftFrase = f=> f.r === 'silencio' ? 'Não ouvi voz.' : (f.r === 'sim' ? 'Reconheceu.' : 'Não reconheceu.') + (f.t ? ` Entendeu: “${f.t}”` : ' Não entendeu nada.');
function ftMic(estado){                    // pronto | abrindo | ouvindo | pensando
  const mic = acEl('ftMic'), ocupado = estado !== 'pronto';
  mic.classList.toggle('ouvindo', estado === 'ouvindo');
  mic.disabled = estado === 'abrindo' || estado === 'pensando';
  mic.style.setProperty('--nivel', 0);
  acEl('ftMicIcone').textContent = estado === 'ouvindo' ? '⏹' : estado === 'pensando' ? '💭' : '🎤';
  acEl('ftMicTexto').textContent = estado === 'pronto' ? (ftFeito[FT_LISTA[ftVez].palavra] ? 'Falar de novo' : 'Toque e fale')
    : {abrindo: 'Ligando o microfone…', ouvindo: 'Estou ouvindo você', pensando: 'Pensando…'}[estado];
  ['ftOuvir', 'ftVoltar', 'ftSeguir'].forEach(id=> acEl(id).disabled = ocupado || id === 'ftVoltar' && !ftVez);
}
function ftAviso(texto, tipo){ acEl('ftSaida').textContent = texto; acEl('ftSaida').className = 'ft-saida ' + (tipo || ''); }
function ftPalavra(i){
  falaVisita++; falaCalar();
  ftVez = i;
  const p = FT_LISTA[i], feito = ftFeito[p.palavra], img = new Image();
  acEl('ftInicio').hidden = acEl('ftResultado').hidden = true; acEl('ftTeste').hidden = false;
  acEl('ftConta').textContent = `${p.tema} · ${i + 1} de ${FT_LISTA.length}`;
  img.alt = ''; img.src = 'figuras/' + falaArquivo(p.palavra) + '.webp';
  acEl('ftDesenho').replaceChildren(img);
  acEl('ftNome').textContent = p.palavra;
  acEl('ftSeguir').textContent = i + 1 < FT_LISTA.length ? 'Próxima palavra →' : 'Ver o resultado →';
  ftAviso(feito ? ftFrase(feito) : 'Fale a palavra uma vez. Se não reconhecer, pode seguir.', feito && feito.r);
  ftMic('pronto');
  window.scrollTo(0, 0);
}
async function ftFalar(){
  if(falaGravacao){ falaGravacao.parar(); return; }
  const visita = falaVisita, mudou = ()=> visita !== falaVisita, p = FT_LISTA[ftVez];
  falaCalar(); ftAviso(''); ftMic('abrindo');
  let ouvindo = false;
  try{
    const som = await falaGravar(nivel=>{
      if(mudou()) return;
      if(!ouvindo){ ouvindo = true; ftMic('ouvindo'); }
      acEl('ftMic').style.setProperty('--nivel', nivel.toFixed(2));
    });
    if(mudou()) return;
    let feito = {r: 'silencio', t: ''};
    if(som){
      ftMic('pensando');
      const texto = await falaReconhecer(som, '/api/painel/fala/ouvir');
      if(mudou()) return;
      const certo = falaConfere(texto, p.palavra, p.aceitas, FALA_PALAVRAS.filter(x=> x.palavra !== p.palavra).map(x=> x.palavra));
      feito = {r: certo ? 'sim' : 'nao', t: texto.slice(0, 60), s: +(som.length / FALA_TAXA).toFixed(1), v: Math.round(100 * som.reduce((m, x)=> Math.max(m, Math.abs(x)), 0))};
    }
    ftFeito[p.palavra] = feito;
    const guardou = guardar(FT_CHAVE, JSON.stringify(ftFeito));
    ftAviso(ftFrase(feito) + (guardou ? '' : ' Este navegador não deixa guardar: não feche a página.'), feito.r);
  }catch(e){                               // falha do sistema não vira resultado da palavra
    if(mudou()) return;
    ftAviso(e.name === 'NotAllowedError' ? 'O microfone está bloqueado. Libere nos ajustes do navegador.' : e.mensagem || (ouvindo ? 'Não consegui escutar agora. Tente de novo.' : 'Não consegui ligar o microfone. Tente de novo.'), 'nao');
  }
  ftMic('pronto');
}
function ftResumo(){
  const conta = r=> FT_LISTA.filter(p=> (ftFeito[p.palavra] || {}).r === r).length, feitas = FT_LISTA.filter(p=> ftFeito[p.palavra]).length;
  return `${feitas} de ${FT_LISTA.length} palavras testadas: ${conta('sim')} reconhecidas, ${conta('nao')} não reconhecidas, ${conta('silencio')} sem voz.`;
}
function ftVerResultado(){
  falaVisita++; falaCalar();
  if(falaGravacao) falaGravacao.cancelar();
  acEl('ftInicio').hidden = acEl('ftTeste').hidden = true; acEl('ftResultado').hidden = false;
  acEl('ftResumo').textContent = ftResumo();
  acEl('ftContinuar').hidden = ftPrimeira() < 0;
  acEl('ftLista').replaceChildren(...Object.keys(FT_TEMAS).flatMap(tema=> [peloTexto('h3', '', tema), ...FT_LISTA.map((p, i)=>{
    if(p.tema !== tema) return null;
    const f = ftFeito[p.palavra], b = peloTexto('button', 'ft-linha ' + (f ? f.r : ''), '');
    b.type = 'button';
    b.append(peloTexto('b', '', p.palavra), peloTexto('span', '', f ? ftFrase(f) : 'Ainda não testada.'));
    b.addEventListener('click', ()=> ftPalavra(i));
    return b;
  }).filter(Boolean)]));
  window.scrollTo(0, 0);
}
function ftTexto(){
  return ['Teste das 100 palavras', ftResumo(), '', ...FT_LISTA.filter(p=> ftFeito[p.palavra]).map(p=>{
    const f = ftFeito[p.palavra];
    return `${p.palavra}: ${FT_NOMES[f.r]}` + (f.r === 'silencio' ? '' : `, entendeu ${f.t ? `“${f.t}”` : 'nada'} (${String(f.s).replace('.', ',')} s, volume ${f.v}%)`);
  })].join('\n');
}
function ftAbertura(){
  const feitas = Object.keys(ftFeito).length;
  acEl('ftInicio').hidden = false; acEl('ftTeste').hidden = acEl('ftResultado').hidden = true;
  acEl('ftComecar').textContent = !feitas ? 'Começar o teste' : ftPrimeira() < 0 ? 'Rever as palavras' : `Continuar em "${FT_LISTA[ftPrimeira()].palavra}"`;
  acEl('ftVer').hidden = acEl('ftZerar').hidden = !feitas;
  acEl('ftZerar').textContent = 'Começar do zero'; delete acEl('ftZerar').dataset.certeza;
}
const ftIr = ()=> ftPalavra(Math.max(0, ftPrimeira()));
acEl('ftComecar').addEventListener('click', ftIr);
acEl('ftContinuar').addEventListener('click', ftIr);
acEl('ftVer').addEventListener('click', ftVerResultado);
acEl('ftParar').addEventListener('click', ftVerResultado);
acEl('ftZerar').addEventListener('click', ()=>{
  const b = acEl('ftZerar');
  if(!b.dataset.certeza){ b.dataset.certeza = '1'; b.textContent = 'Apagar o resultado deste teste?'; return; }
  ftFeito = {}; guardar(FT_CHAVE, '{}'); ftAbertura();
});
acEl('ftMic').addEventListener('click', ftFalar);
acEl('ftOuvir').addEventListener('click', ()=> falaDizer(FT_LISTA[ftVez].palavra));
acEl('ftVoltar').addEventListener('click', ()=> ftPalavra(ftVez - 1));
acEl('ftSeguir').addEventListener('click', ()=> ftVez + 1 < FT_LISTA.length ? ftPalavra(ftVez + 1) : ftVerResultado());
acEl('ftCopiar').addEventListener('click', ()=>{
  navigator.clipboard.writeText(ftTexto()).then(()=>{ acEl('ftCopiado').textContent = 'Copiado. É só colar na conversa.'; })
    .catch(()=>{ acEl('ftCopiado').textContent = 'Não consegui copiar. Mande uma foto desta tela.'; });
});
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden && document.body.dataset.tela === 'falateste'){ falaCalar(); if(falaGravacao) falaGravacao.cancelar(); }
});
if(new URLSearchParams(location.search).get('fala') === '100'){
  fetch('/api/painel/fala/teste', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'})
    .then(r=>{ if(r.ok){ showScreen('falateste'); ftAbertura(); } else location.replace('/painel'); }).catch(()=>{});
}
