// ---------- perfis das crianças ----------
// Apelido e desenho ficam só neste aparelho (localStorage). O número (Criança 1, 2...) acompanha as respostas da fala.
const PERFIS_CHAVE = 'sonata_perfis', PERFIL_ATUAL_CHAVE = 'sonata_perfil_atual', PERFIS_MAX = 6;
const PERFIL_DESENHOS = ['🦁','🐰','🐢','🦋','🐬','🦊','🐸','🦄','🐧','🌟','🚀','🎈'];
const PERFIL_CASTELO = ['sonata_castelo_fase', 'sonata_personagem'];   // fase e personagem de cada criança
const lerGuardado = (chave, padrao)=>{ try{ return JSON.parse(localStorage.getItem(chave)) ?? padrao; }catch(e){ return padrao; } };
const guardar = (chave, valor)=>{ try{ localStorage.setItem(chave, valor); return true; }catch(e){ return false; } };
let perfis = lerGuardado(PERFIS_CHAVE, []);
let perfilAtual = perfis.find(p=> p.id === lerGuardado(PERFIL_ATUAL_CHAVE, null)) || null;
let perfilEditando = null, perfilDesenho = PERFIL_DESENHOS[0];
// Número de quem foi apagado não volta sozinho, para não misturar duas crianças no painel.
const PERFIL_NUMEROS = 12, PERFIL_ULTIMO = 'sonata_perfis_ultimo';
const numerosLivres = ()=> Array.from({length: PERFIL_NUMEROS}, (_, i)=> i + 1).filter(n=> !perfis.some(p=> p.numero === n));
const proximoNumero = ()=>{ const livres = numerosLivres(), ultimo = lerGuardado(PERFIL_ULTIMO, 0); return livres.find(n=> n > ultimo) || livres[0]; };
const marcarNumero = n=> guardar(PERFIL_ULTIMO, JSON.stringify(Math.max(n, lerGuardado(PERFIL_ULTIMO, 0))));
if(perfis.some(p=> !p.numero)){             // perfis criados antes dos números
  perfis.forEach(p=>{ if(!p.numero){ p.numero = proximoNumero(); marcarNumero(p.numero); } });
  guardar(PERFIS_CHAVE, JSON.stringify(perfis));
}
const chaveDoPerfil = (id, chave)=> 'perfil_' + id + '_' + chave;

function perfilNoJogo(){
  // os jogos e os ajustes usam o campo de nome, que agora fica escondido
  nameInput.value = perfilAtual ? perfilAtual.apelido : '';
  nameInput.dispatchEvent(new Event('input'));
}
function escolherPerfil(p){
  if(perfilAtual && p && perfilAtual.id === p.id) return;
  PERFIL_CASTELO.forEach(c=>{
    try{
      const v = localStorage.getItem(c);
      if(perfilAtual && v !== null) localStorage.setItem(chaveDoPerfil(perfilAtual.id, c), v);
      const n = p && localStorage.getItem(chaveDoPerfil(p.id, c));
      if(n) localStorage.setItem(c, n); else localStorage.removeItem(c);
    }catch(e){}
  });
  perfilAtual = p;
  guardar(PERFIL_ATUAL_CHAVE, JSON.stringify(p ? p.id : null));
  perfilNoJogo();
  desenharPerfis();
  // o Castelo lê a fase e o personagem ao carregar: recarrega para não misturar as crianças
  if(pacotesProntos.castelo) location.reload();
}

// ----- pontos separados por criança -----
const _saveEntrySemPerfil = saveEntry, _getListSemPerfil = getList;
saveEntry = (chave, entrada)=> _saveEntrySemPerfil(perfilAtual ? chaveDoPerfil(perfilAtual.id, chave) : chave, entrada);
getList = chave=> perfilAtual
  ? _getListSemPerfil(chaveDoPerfil(perfilAtual.id, chave)).map(e=> Object.assign({}, e, {name: perfilAtual.apelido})) : [];
const _renderOneSemPerfil = renderOneLeaderboard;
renderOneLeaderboard = function(caixa, lista, campo, sufixo){
  _renderOneSemPerfil(caixa, lista, campo, sufixo);
  if(!lista.length) caixa.innerHTML = '<div class="lb-empty">Ainda não jogou.</div>';
};
const _showScreenSemPerfil = showScreen;
showScreen = function(id){
  if(id === 'home' && !jaEntrou) id = 'boasvindas';
  _showScreenSemPerfil(id);
  if(id === 'result') document.getElementById('resultRank').textContent = '';   // sem comparar irmãos
  if(id === 'leaderboard'){
    const topo = document.querySelector('#screen-leaderboard .lb-head');
    topo.querySelector('h2').textContent = '🏆 ' + (perfilAtual ? 'Pontos de ' + perfilAtual.apelido : 'Quadro de pontos');
    topo.querySelector('p').textContent = perfilAtual ? 'O melhor resultado em cada jogo' : 'Escolha quem vai jogar na tela inicial.';
  }
  if(id === 'home') desenharPerfis();
  if(id === 'perfis') abrirFormPerfil(null);
};
const _ajAntesSemPerfil = ajAntes;
ajAntes = function(icone, nome, comecar){
  if(!perfilAtual){ showScreen('perfis'); avisoPerfil('Crie ou escolha um perfil para começar.'); return; }
  _ajAntesSemPerfil(icone, nome, comecar);
};

// ----- telas -----
function avisoPerfil(texto, tipo){ acEl('perfilAviso').textContent = texto; acEl('perfilAviso').className = 'assinar-aviso ' + (tipo || ''); }
function peloTexto(tag, classe, texto){ const e = document.createElement(tag); e.className = classe; e.textContent = texto; return e; }
function desenharPerfis(){
  const lista = acEl('perfisLista');
  lista.replaceChildren(...perfis.map(p=>{
    const escolhido = !!perfilAtual && p.id === perfilAtual.id;
    const b = peloTexto('button', 'perfil' + (escolhido ? ' escolhido' : ''), '');
    b.type = 'button'; b.setAttribute('aria-pressed', escolhido);
    b.append(peloTexto('span', 'desenho', p.desenho), peloTexto('span', '', p.apelido));
    b.addEventListener('click', ()=> escolherPerfil(p));
    return b;
  }));
  if(perfis.length < PERFIS_MAX){
    const mais = peloTexto('button', 'perfil mais', '');
    mais.type = 'button';
    mais.append(peloTexto('span', 'desenho', '+'), peloTexto('span', '', 'Novo perfil'));
    mais.addEventListener('click', ()=> showScreen('perfis'));
    lista.append(mais);
  }
  acEl('perfisEditar').hidden = !perfis.length;
  document.querySelector('#screen-home [data-nav="leaderboard"] .lbname').textContent = perfilAtual ? 'Pontos de ' + perfilAtual.apelido : 'Quadro de pontos';
  const gerir = acEl('perfisGerir');
  gerir.replaceChildren(...perfis.map(p=>{
    const l = peloTexto('div', 'perfil-linha', '');
    const editar = peloTexto('button', '', 'Editar'), apagar = peloTexto('button', 'apagar', 'Apagar');
    editar.type = apagar.type = 'button';
    editar.addEventListener('click', ()=> abrirFormPerfil(p));
    apagar.addEventListener('click', ()=>{
      if(!apagar.dataset.certeza){ apagar.dataset.certeza = '1'; apagar.textContent = 'Apagar os pontos?'; return; }
      apagarPerfil(p);
    });
    const quem = peloTexto('span', 'quem', p.apelido);
    quem.append(peloTexto('small', 'numero-crianca', 'Criança ' + p.numero));
    l.append(peloTexto('span', 'desenho', p.desenho), quem, editar, apagar);
    return l;
  }));
  acEl('perfilForm').hidden = !perfilEditando && perfis.length >= PERFIS_MAX;
}
function escolherDesenho(d){
  perfilDesenho = d;
  acEl('perfilDesenhos').querySelectorAll('button').forEach(b=> b.setAttribute('aria-checked', b.textContent === d));
}
function abrirFormPerfil(p){
  perfilEditando = p;
  acEl('perfilApelido').value = p ? p.apelido : '';
  acEl('perfilRotulo').textContent = p ? 'Mudar apelido' : 'Novo perfil: apelido';
  acEl('perfilSalvar').textContent = p ? 'Salvar' : 'Criar perfil';
  acEl('perfilCancelar').hidden = !p;
  escolherDesenho(p ? p.desenho : PERFIL_DESENHOS.find(d=> !perfis.some(x=> x.desenho === d)));
  // perfil novo escolhe entre os números livres; ao editar, escolher o de outra criança troca os dois
  const numeros = p ? Array.from({length: PERFIL_NUMEROS}, (_, i)=> i + 1) : numerosLivres();
  acEl('perfilNumero').replaceChildren(...numeros.map(n=>{
    const o = peloTexto('option', '', 'Criança ' + n), outro = p && perfis.find(x=> x !== p && x.numero === n);
    if(outro) o.textContent += ` (trocar com ${outro.apelido})`;
    o.value = n; return o;
  }));
  acEl('perfilNumero').value = p ? p.numero : proximoNumero();
  avisoPerfil('');
  desenharPerfis();
}
const chaveAjustesDe = apelido=> 'sonata_ajustes_' + apelido.trim().toLowerCase();
function apagarPerfil(p){
  if(perfilAtual && perfilAtual.id === p.id) escolherPerfil(null);
  try{
    Object.keys(localStorage).filter(c=> c.startsWith(chaveDoPerfil(p.id, ''))).forEach(c=> localStorage.removeItem(c));
    localStorage.removeItem(chaveAjustesDe(p.apelido));
  }catch(e){}
  perfis = perfis.filter(x=> x.id !== p.id);
  guardar(PERFIS_CHAVE, JSON.stringify(perfis));
  abrirFormPerfil(null);
  avisoPerfil('Perfil apagado.');
}
PERFIL_DESENHOS.forEach(d=>{
  const b = peloTexto('button', '', d);
  b.type = 'button'; b.setAttribute('role', 'radio');
  b.addEventListener('click', ()=> escolherDesenho(d));
  acEl('perfilDesenhos').append(b);
});
acEl('perfilCancelar').addEventListener('click', ()=> abrirFormPerfil(null));
acEl('perfilForm').addEventListener('submit', ev=>{
  ev.preventDefault();
  const apelido = acEl('perfilApelido').value.trim().replace(/\s+/g, ' ');
  if(!apelido){ avisoPerfil('Escreva um apelido.', 'erro'); return; }
  if(perfis.some(p=> p !== perfilEditando && p.apelido.toLowerCase() === apelido.toLowerCase())){ avisoPerfil('Já existe um perfil com esse apelido.', 'erro'); return; }
  let p = perfilEditando;
  const numero = Number(acEl('perfilNumero').value);
  if(p){
    try{
      const a = localStorage.getItem(chaveAjustesDe(p.apelido));
      if(a !== null && chaveAjustesDe(apelido) !== chaveAjustesDe(p.apelido)){ localStorage.setItem(chaveAjustesDe(apelido), a); localStorage.removeItem(chaveAjustesDe(p.apelido)); }
    }catch(e){}
    const outro = perfis.find(x=> x !== p && x.numero === numero);
    if(outro) outro.numero = p.numero;
    p.apelido = apelido; p.desenho = perfilDesenho; p.numero = numero;
  }else{
    p = {id: Date.now().toString(36), apelido, desenho: perfilDesenho, numero};
    perfis.push(p);
  }
  marcarNumero(numero);
  if(!guardar(PERFIS_CHAVE, JSON.stringify(perfis))) avisoPerfil('Este navegador não deixa guardar os perfis. Saia do modo anônimo.', 'erro');
  try{ navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(()=>{}); }catch(e){}
  if(perfilEditando){ if(perfilAtual === p) perfilNoJogo(); }
  else escolherPerfil(p);
  perfilEditando = null;
  showScreen('home');
  window.scrollTo(0, 0);
});
// ----- primeira tela: criar conta ou entrar -----
acEl('bvCriar').addEventListener('click', ()=>{ mostrarAssinar(''); abrirConta('criar'); acEl('contaNome').focus(); });
acEl('bvEntrar').addEventListener('click', ()=>{ mostrarAssinar(''); abrirConta('entrar'); acEl('entrarWhats').focus(); });

perfilNoJogo();
desenharPerfis();
showScreen('home');   // sem conta neste aparelho, vira a primeira tela
