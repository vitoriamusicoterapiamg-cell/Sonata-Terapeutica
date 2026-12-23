// ---------- assinatura: cadeados, código e jogos pagos ----------
// Aqui só se mostra o cadeado. Quem decide é o servidor: sem código válido ele não entrega
// os arquivos de /pago, então mudar esta página não libera nada.
const ASSINAR_WHATS = 'https://wa.me/5531981119454?text=';
let acesso = {situacao: 'sem'};            // sem | ativo | vencido | bloqueado
let categoriaAberta = null, aberturaAtual = 0;
const pacotesProntos = {};

const acEl = id=> document.getElementById(id);
const dataCurta = ms=> new Date(ms).toLocaleDateString('pt-BR', {timeZone: 'America/Sao_Paulo'});

function aplicarAcesso(novo){
  acesso = novo;
  const ativo = acesso.situacao === 'ativo', vencido = acesso.situacao === 'vencido';
  acEl('assinarCartao').textContent = ativo ? 'Assinatura ativa: todos os jogos liberados'
    : vencido ? 'Assinatura vencida: toque para renovar' : 'Criar conta ou usar meu código';
  acEl('assinarTitulo').textContent = ativo ? '✅ Todos os jogos liberados' : vencido ? '🔑 Sua assinatura venceu' : '🔑 Libere todos os jogos';
  acEl('assinarSub').textContent = ativo
    ? (acesso.venceEm ? 'Vale até ' + dataCurta(acesso.venceEm) + '.' : 'Acesso de paciente, sem prazo.')
    : vencido ? 'Renove para voltar a usar todos os jogos. O código continua o mesmo.' : 'Peça ajuda a um adulto para esta parte.';
  acEl('assinarOferta').hidden = ativo && !acesso.venceEm;
  acEl('codigoForm').hidden = ativo;
  acEl('assinarSair').hidden = !ativo;
  const renovar = ativo || vencido;
  acEl('contaAbrir').hidden = renovar || !acEl('contaPronta').hidden;
  if(renovar){ abrirConta(false); acEl('contaPronta').hidden = true; }
  acEl('assinarWhats').textContent = renovar ? 'Renovar' : 'Falar com a Vitória';
  acEl('assinarWhats').className = 'btn ' + (renovar ? 'primary' : 'ghost');
  acEl('assinarWhats').href = ASSINAR_WHATS + encodeURIComponent(renovar
    ? 'Olá, Vitória! Quero renovar minha assinatura do Sonata Terapêutica.'
    : 'Olá, Vitória! Tenho uma dúvida sobre a assinatura do Sonata Terapêutica.');
  if(categoriaAberta) marcarCadeados();
}

// ----- criar conta: o pedido vai para o painel da Vitória -----
function abrirConta(abrir){
  acEl('contaForm').hidden = !abrir;
  acEl('contaAbrir').setAttribute('aria-expanded', abrir);
}
async function enviarConta(ev){
  ev.preventDefault();
  const nome = acEl('contaNome').value.trim(), aviso = acEl('contaAviso');
  aviso.textContent = '';
  acEl('contaEnviar').disabled = true;
  try{
    const r = await pedir('/api/pedir', {nome, whatsapp: acEl('contaWhats').value, plano: acEl('contaPlano').value});
    if(r.ok){
      acEl('contaAvisar').href = ASSINAR_WHATS + encodeURIComponent('Olá, Vitória! Sou ' + nome + ' e acabei de criar minha conta no Sonata Terapêutica ('
        + acEl('contaPlano').selectedOptions[0].textContent + '). Pode liberar meu código?');
      acEl('contaForm').reset();
      abrirConta(false);
      acEl('contaAbrir').hidden = true;
      acEl('contaPronta').hidden = false;
      acEl('contaPronta').focus();
    }else aviso.textContent = r.dados.mensagem || 'Não consegui enviar agora. Tente de novo daqui a pouco.';
  }catch(e){ aviso.textContent = 'Sem internet agora. Tente de novo daqui a pouco.'; }
  acEl('contaEnviar').disabled = false;
}

async function pedir(caminho, corpo){
  const r = await fetch(caminho, {method: corpo ? 'POST' : 'GET', cache: 'no-store',
    headers: corpo ? {'Content-Type': 'application/json'} : {}, body: corpo ? JSON.stringify(corpo) : undefined});
  let dados = {};
  try{ dados = await r.json(); }catch(e){}
  return {ok: r.ok, status: r.status, dados};
}
async function conferirAcesso(){
  const r = await pedir('/api/acesso');
  if(!r.ok) throw new Error('acesso');
  aplicarAcesso(r.dados);
  return acesso.situacao === 'ativo';
}
function avisoAssinar(texto, tipo){
  acEl('assinarAviso').textContent = texto;
  acEl('assinarAviso').className = 'assinar-aviso ' + (tipo || '');
}
function mostrarAssinar(texto, tipo){
  showScreen('assinar');
  aplicarAcesso(acesso);
  avisoAssinar(tipo ? texto : '', tipo);
  if(!tipo && texto) acEl('assinarSub').textContent = texto;   // no alto da tela, onde se lê primeiro
  window.scrollTo(0, 0);
}

// ----- cadeados na lista de jogos -----
function marcarCadeados(){
  [...categoryList.children].forEach((el, i)=>{
    const jogo = categoriaAberta.games[i];
    if(!jogo || !jogo.pago) return;
    const tranca = acesso.situacao !== 'ativo';
    el.classList.toggle('trancado', tranca);
    el.querySelector('.gstate').textContent = tranca ? '🔒 assinantes' : 'jogar';
  });
}
const _openCategorySemAssinatura = openCategory;
openCategory = function(c){
  _openCategorySemAssinatura(c);
  categoriaAberta = c;
  marcarCadeados();
};
const _ajAntesSemAssinatura = ajAntes;
ajAntes = function(icone, nome, comecar){
  // jogo trancado: vai direto para a assinatura, sem o aviso "Agora vamos jogar"
  const jogo = categoriaAberta && categoriaAberta.games.find(g=> g.name === nome);
  if(jogo && jogo.pago && acesso.situacao !== 'ativo'){ jogo.start(); return; }
  _ajAntesSemAssinatura(icone, nome, comecar);
};

// ----- jogos pagos -----
async function baixar(url){
  const r = await fetch(url);
  if(r.status === 401 || r.status === 403){ const e = new Error('sem acesso'); e.semAcesso = true; throw e; }
  if(!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}
function carregarPacote(nome){
  if(!pacotesProntos[nome]){
    pacotesProntos[nome] = (async ()=>{
      if(nome === 'castelo') await carregarPacote('jogos');
      const [telas, codigo] = await Promise.all([baixar('/pago/' + nome + '.telas.html'), baixar('/pago/' + nome + '.js')]);
      const caixa = document.createElement('div');
      caixa.innerHTML = telas;
      caixa.querySelectorAll('[data-nav]').forEach(b=> b.addEventListener('click', ()=> showScreen(b.dataset.nav)));
      acEl('screen-result').before(...caixa.children);
      const s = document.createElement('script');
      s.textContent = codigo;
      document.body.appendChild(s);
    })();
    pacotesProntos[nome].catch(()=>{ delete pacotesProntos[nome]; });
  }
  return pacotesProntos[nome];
}
async function abrirPago(pacote, funcao, ...args){
  const vez = ++aberturaAtual, visita = visitaTela;
  const cancelado = ()=> vez !== aberturaAtual || visita !== visitaTela;   // a criança já saiu desta tela
  document.body.style.cursor = 'progress';
  const linha = [...categoryList.children].find((el, i)=> categoriaAberta && categoriaAberta.games[i].start === ultimoJogo);
  const estado = linha && linha.querySelector('.gstate');
  if(estado && acesso.situacao === 'ativo') estado.textContent = 'abrindo…';
  try{
    if(!await conferirAcesso()){
      if(!cancelado()) mostrarAssinar(acesso.situacao === 'sem' ? 'Este jogo é para assinantes. Peça ajuda a um adulto.' : '');
      return;
    }
    if(estado) estado.textContent = 'abrindo…';
    await carregarPacote(pacote);
    if(cancelado()) return;
    if(categoriaAberta) document.querySelectorAll('.back[data-nav="category"]').forEach(b=> b.textContent = '← ' + categoriaAberta.name);
    window[funcao](...args);
  }catch(e){
    if(cancelado()) return;
    mostrarAssinar(e.semAcesso ? 'Digite seu código para abrir este jogo.' : 'Não consegui abrir o jogo. Confira a internet e tente de novo.', 'erro');
  }finally{
    document.body.style.cursor = '';
    if(categoriaAberta) marcarCadeados();
  }
}

acEl('contaAbrir').addEventListener('click', ()=> abrirConta(acEl('contaForm').hidden));
acEl('contaForm').addEventListener('submit', enviarConta);

// ----- código -----
acEl('codigoForm').addEventListener('submit', async ev=>{
  ev.preventDefault();
  const codigo = acEl('codigoCampo').value.trim();
  if(!codigo){ avisoAssinar('Digite o código que você recebeu.', 'erro'); return; }
  acEl('codigoBotao').disabled = true;
  avisoAssinar('Conferindo…');
  try{
    const r = await pedir('/api/entrar', {codigo});
    if(r.ok){
      acEl('codigoCampo').value = '';
      aplicarAcesso(r.dados);
      avisoAssinar('Pronto! Todos os jogos estão liberados neste aparelho.', 'bom');
    }else{
      if(r.dados.situacao) aplicarAcesso({situacao: r.dados.situacao});
      avisoAssinar(r.dados.mensagem || 'Não consegui conferir agora. Tente de novo daqui a pouco.', 'erro');
    }
  }catch(e){ avisoAssinar('Sem internet agora. Tente de novo daqui a pouco.', 'erro'); }
  acEl('codigoBotao').disabled = false;
});
acEl('assinarSair').addEventListener('click', async ()=>{
  try{
    const r = await pedir('/api/sair', {});
    if(!r.ok) throw new Error('sair');
    aplicarAcesso({situacao: 'sem'});
    avisoAssinar('Este aparelho saiu da assinatura.');
  }catch(e){ avisoAssinar('Não consegui sair agora. Tente de novo.', 'erro'); }
});
document.querySelectorAll('[data-nav="assinar"]').forEach(b=> b.addEventListener('click', ()=> avisoAssinar('')));

aplicarAcesso(acesso);
conferirAcesso().catch(()=>{ /* sem internet: os jogos livres continuam */ });
