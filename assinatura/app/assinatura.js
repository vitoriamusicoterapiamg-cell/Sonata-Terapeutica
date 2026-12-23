// ---------- assinatura: cadeados, código e jogos pagos ----------
// Aqui só se mostra o cadeado. Quem decide é o servidor: sem código válido ele não entrega
// os arquivos de /pago, então mudar esta página não libera nada.
const ASSINAR_WHATS = 'https://wa.me/5531981119454?text=';
let acesso = {situacao: 'sem'};            // sem | gratis | aguardando | ativo | vencido | bloqueado
let categoriaAberta = null, aberturaAtual = 0;
const pacotesProntos = {};

const acEl = id=> document.getElementById(id);
const dataCurta = ms=> new Date(ms).toLocaleDateString('pt-BR', {timeZone: 'America/Sao_Paulo'});

// Este aparelho já entrou numa conta? Fica anotado para o app abrir mesmo sem internet.
const JA_ENTROU_CHAVE = 'sonata_ja_entrou';
let jaEntrou = false;
try{ jaEntrou = localStorage.getItem(JA_ENTROU_CHAVE) === 'true'; }catch(e){}
function marcarEntrada(sim){
  if(sim === jaEntrou) return;
  jaEntrou = sim;
  try{ if(sim) localStorage.setItem(JA_ENTROU_CHAVE, 'true'); else localStorage.removeItem(JA_ENTROU_CHAVE); }catch(e){}
  if(!sim && document.body.dataset.tela === 'home') showScreen('home');   // saiu: volta para a primeira tela
}

function aplicarAcesso(novo){
  acesso = novo;
  marcarEntrada(acesso.situacao !== 'sem');
  const ativo = acesso.situacao === 'ativo', vencido = acesso.situacao === 'vencido', espera = acesso.situacao === 'aguardando', gratis = acesso.situacao === 'gratis';
  const teste = !!acesso.teste;   // teste grátis de 7 dias, dado pela Vitória
  acEl('assinarCartao').textContent = ativo ? (teste ? 'Teste grátis até ' + dataCurta(acesso.venceEm) : 'Assinatura ativa: todos os jogos liberados')
    : vencido ? (teste ? 'Teste grátis terminou: toque para assinar' : 'Assinatura vencida: toque para renovar') : espera ? 'Conta criada: esperando a liberação' : gratis ? 'Conta gratuita: liberar todos os jogos' : 'Criar conta ou entrar';
  acEl('assinarTitulo').textContent = ativo ? '✅ Todos os jogos liberados' : vencido ? (teste ? '🔑 Seu teste grátis terminou' : '🔑 Sua assinatura venceu') : espera ? '🔑 Falta só a liberação' : '🔑 Libere todos os jogos';
  acEl('assinarSub').textContent = ativo
    ? (acesso.venceEm ? (teste ? 'Teste grátis até ' : 'Vale até ') + dataCurta(acesso.venceEm) + '.' : 'Acesso de paciente, sem prazo.')
    : vencido && teste ? 'Assine para continuar com todos os jogos. Sua conta continua a mesma.'
    : vencido ? 'Renove para voltar a usar todos os jogos. Sua conta continua a mesma.'
    : espera ? 'A Vitória precisa liberar sua conta.'
    : gratis ? 'Sua conta é gratuita. Escolha um plano para abrir os jogos com cadeado.' : 'Peça ajuda a um adulto para esta parte.';
  acEl('assinarOferta').hidden = ativo && !acesso.venceEm;
  acEl('codigoForm').hidden = ativo || espera;
  acEl('assinarSair').hidden = acesso.situacao === 'sem';
  const renovar = ativo || vencido;
  acEl('contaCaixa').hidden = acesso.situacao !== 'sem' && acesso.situacao !== 'bloqueado';
  acEl('planoCaixa').hidden = !gratis;
  acEl('contaPronta').hidden = !espera;
  acEl('assinarWhats').textContent = renovar ? (teste ? 'Quero assinar' : 'Renovar') : 'Falar com a Vitória';
  acEl('assinarWhats').className = 'btn ' + (renovar ? 'primary' : 'ghost');
  acEl('assinarWhats').href = ASSINAR_WHATS + encodeURIComponent(renovar && teste
    ? 'Olá, Vitória! Fiz o teste grátis do Sonata Play e quero assinar.'
    : renovar
    ? 'Olá, Vitória! Quero renovar minha assinatura do Sonata Play.'
    : 'Olá, Vitória! Tenho uma dúvida sobre a assinatura do Sonata Play.');
  if(categoriaAberta) marcarCadeados();
}

// ----- conta: criar e entrar com WhatsApp e senha -----
// qual: 'criar', 'entrar' ou null (os dois fechados)
function abrirConta(qual){
  [['criar', 'conta'], ['entrar', 'entrar']].forEach(([nome, id])=>{
    acEl(id + 'Form').hidden = qual !== nome;
    acEl(id + 'Abrir').setAttribute('aria-expanded', qual === nome);
  });
}
async function enviarForm(botao, aviso, rota, dados, senha){
  acEl(aviso).textContent = '';
  acEl(botao).disabled = true;
  try{
    const r = await pedir(rota, Object.assign(dados, {senha: await chaveDaSenha(dados.whatsapp, senha)}));
    if(r.ok) return r.dados;
    acEl(aviso).textContent = r.dados.mensagem || 'Não deu certo agora. Tente de novo daqui a pouco.';
  }catch(e){ acEl(aviso).textContent = 'Sem internet agora. Tente de novo daqui a pouco.'; }
  finally{ acEl(botao).disabled = false; }
  return null;
}
function contaPronta(dados){
  acEl('contaForm').reset(); acEl('entrarForm').reset();
  document.querySelectorAll('[data-ver]').forEach(v=> acEl(v.dataset.ver).type = 'password');
  abrirConta(null);
  avisoAssinar('');
  aplicarAcesso(dados);
}
async function criarConta(ev){
  ev.preventDefault();
  const nome = acEl('contaNome').value.trim(), whatsapp = soWhats(acEl('contaWhats').value), email = acEl('contaEmail').value.trim(), senha = acEl('contaSenha').value;
  const falta = !nome ? 'Digite seu nome.' : !/^\d{10,11}$/.test(whatsapp) ? 'Digite o WhatsApp com DDD, como 31 90000-0000.'
    : senha.length < 8 ? 'A senha precisa ter 8 letras ou números, ou mais.' : !acEl('contaPlano').value ? 'Escolha gratuito, mensal ou anual.'
    : acEl('contaPlano').value !== 'gratuito' && !email ? 'Digite seu e-mail.' : '';
  if(falta){ acEl('contaAviso').textContent = falta; return; }
  const plano = acEl('contaPlano');
  const dados = await enviarForm('contaEnviar', 'contaAviso', '/api/conta/criar', {nome, whatsapp, email, plano: plano.value}, senha);
  if(!dados) return;
  acEl('contaAvisar').href = ASSINAR_WHATS + encodeURIComponent('Olá, Vitória! Sou ' + nome + ' e acabei de criar minha conta no Sonata Play ('
    + plano.selectedOptions[0].textContent + '). Pode liberar meu acesso?');
  contaPronta(dados);
  if(dados.situacao === 'gratis'){ showScreen('home'); window.scrollTo(0, 0); }
  else acEl('contaPronta').focus();
}
async function pedirPlano(botao){
  botao.disabled = true;
  try{
    const r = await pedir('/api/conta/plano', {plano: botao.dataset.plano});
    if(r.ok){
      acEl('contaAvisar').href = ASSINAR_WHATS + encodeURIComponent('Olá, Vitória! Tenho uma conta gratuita no Sonata Play e quero o plano ' + botao.dataset.plano + '. Pode liberar?');
      avisoAssinar('');
      aplicarAcesso(r.dados);
      acEl('contaPronta').focus();
    }else avisoAssinar(r.dados.mensagem || 'Não deu certo agora. Tente de novo daqui a pouco.', 'erro');
  }catch(e){ avisoAssinar('Sem internet agora. Tente de novo daqui a pouco.', 'erro'); }
  botao.disabled = false;
}
async function entrarNaConta(ev){
  ev.preventDefault();
  const whatsapp = soWhats(acEl('entrarWhats').value), senha = acEl('entrarSenha').value;
  if(!whatsapp || !senha){ acEl('entrarAviso').textContent = 'Digite seu WhatsApp e sua senha.'; return; }
  const dados = await enviarForm('entrarEnviar', 'entrarAviso', '/api/conta/entrar', {whatsapp}, senha);
  if(!dados) return;
  contaPronta(dados);
  if(dados.situacao === 'ativo' || dados.situacao === 'gratis') showScreen('home');
  window.scrollTo(0, 0);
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
      if(!cancelado()) mostrarAssinar(acesso.situacao === 'sem' || acesso.situacao === 'gratis' ? 'Este jogo é para assinantes. Peça ajuda a um adulto.' : acesso.situacao === 'aguardando' ? 'Este jogo abre quando a Vitória liberar sua conta.' : '');
      return;
    }
    if(estado) estado.textContent = 'abrindo…';
    await carregarPacote(pacote);
    if(cancelado()) return;
    if(categoriaAberta) document.querySelectorAll('.back[data-nav="category"]').forEach(b=> b.textContent = '← ' + categoriaAberta.name);
    window[funcao](...args);
  }catch(e){
    if(cancelado()) return;
    mostrarAssinar(e.semAcesso ? 'Entre na sua conta para abrir este jogo.' : 'Não consegui abrir o jogo. Confira a internet e tente de novo.', 'erro');
  }finally{
    document.body.style.cursor = '';
    if(categoriaAberta) marcarCadeados();
  }
}

acEl('contaAbrir').addEventListener('click', ()=> abrirConta(acEl('contaForm').hidden ? 'criar' : null));
acEl('entrarAbrir').addEventListener('click', ()=> abrirConta(acEl('entrarForm').hidden ? 'entrar' : null));
document.querySelectorAll('[data-plano]').forEach(b=> b.addEventListener('click', ()=> pedirPlano(b)));
['conta', 'entrar'].forEach(f=> acEl(f + 'Form').addEventListener('input', ()=>{ acEl(f + 'Aviso').textContent = ''; }));
acEl('contaForm').addEventListener('submit', criarConta);
acEl('entrarForm').addEventListener('submit', entrarNaConta);
acEl('entrarEsqueci').href = ASSINAR_WHATS + encodeURIComponent('Olá, Vitória! Esqueci minha senha do Sonata Play. Pode gerar uma nova?');
acEl('contaAvisar').href = ASSINAR_WHATS + encodeURIComponent('Olá, Vitória! Criei minha conta no Sonata Play. Pode liberar meu acesso?');
document.querySelectorAll('[data-ver]').forEach(v=> v.addEventListener('change', ()=>{ acEl(v.dataset.ver).type = v.checked ? 'text' : 'password'; }));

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
    showScreen('home');   // leva para a primeira tela
  }catch(e){ avisoAssinar('Não consegui sair agora. Tente de novo.', 'erro'); }
});
document.querySelectorAll('[data-nav="assinar"]').forEach(b=> b.addEventListener('click', ()=>{ avisoAssinar(''); conferirAcesso().catch(()=>{}); }));

conferirAcesso().catch(()=>{ /* sem internet: os jogos livres continuam */ });
