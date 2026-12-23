// ---------- registro de uso, para o relatório da Vitória ----------
// Vai para o servidor: jogo, tempo, se terminou e acertos, na conta da pessoa responsável.
// O apelido e o perfil da criança NUNCA entram aqui.
const USO_FILA_CHAVE = 'sonata_uso_fila', USO_PARADO = 2 * 60e3;      // depois de 2 min sem toque, o tempo para de contar
const USO_FORA = ['home', 'category', 'result', 'leaderboard', 'ajustes', 'assinar', 'perfis', 'boasvindas', 'fala', 'escrita', 'escritatemas'];
const USO_LIVRES = ['mymusic', 'paintsound', 'band', 'createinstrument', 'drawmusic', 'composerhythm', 'mimic', 'diary'];   // não têm fim
const USO_FINAIS = {tttStatus: /venceu|Empate/, wsStatus: /todas as palavras/, mzStatus: /Você chegou/, bgStatus: /BINGO/, ssResult: /\S/, mgPrompt: /Pronto/};   // terminam sem tela de resultado
let uso = null, usoNome = '', usoToque = Date.now(), usoMarca = Date.now();

// Erro: alguma opção ficou "wrong". Acerto: ficou "correct" sem nenhuma errada no mesmo toque.
// Só vale para os jogos que mostram a opção certa; nos outros a medida fica vazia.
function usoOlhar(mudancas){
  if(!uso) return;
  let certo = false, errado = false;
  for(const m of mudancas){
    if(m.type === 'attributes'){
      const antes = ' ' + (m.oldValue || '') + ' ', agora = m.target.classList;
      if(agora.contains('correct') && !antes.includes(' correct ')) certo = true;
      if(agora.contains('wrong') && !antes.includes(' wrong ')) errado = true;
    }else if(USO_FINAIS[m.target.id] && USO_FINAIS[m.target.id].test(m.target.textContent)) uso.fim = 'concluido';
  }
  if(certo) uso.mede = true;
  if(errado) uso.erros++; else if(certo) uso.acertos++;
}
const usoOlho = new MutationObserver(usoOlhar);
function usoContar(){
  const agora = Date.now();
  if(uso && !document.hidden) uso.ms += Math.max(0, Math.min(agora, usoToque + USO_PARADO) - usoMarca);
  usoMarca = agora;
}
['pointerdown', 'keydown'].forEach(t=> document.addEventListener(t, ()=>{ usoContar(); usoToque = Date.now(); }, true));

function usoGuardar(){                       // fica na fila até o servidor confirmar: sem internet, vai depois
  if(!uso) return;
  usoContar();
  if(uso.ms < 5000 && uso.fim !== 'concluido') return;
  const item = {chave: uso.chave, jogo: uso.jogo, inicio: uso.inicio, segundos: Math.round(uso.ms / 1000), fim: uso.fim,
    acertos: uso.mede ? uso.acertos : null, erros: uso.mede ? uso.erros : null};
  guardar(USO_FILA_CHAVE, JSON.stringify([...lerGuardado(USO_FILA_CHAVE, []).filter(x=> x.chave !== item.chave), item].slice(-30)));
  usoEnviar();
}
async function usoEnviar(){
  const fila = lerGuardado(USO_FILA_CHAVE, []);
  if(!fila.length || !jaEntrou) return;
  try{
    const r = await fetch('/api/uso', {method: 'POST', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify({usos: fila})});
    if(!r.ok && r.status !== 400) return;
    const idos = new Set(fila.map(x=> JSON.stringify(x)));
    guardar(USO_FILA_CHAVE, JSON.stringify(lerGuardado(USO_FILA_CHAVE, []).filter(x=> !idos.has(JSON.stringify(x)))));
  }catch(e){ /* tenta de novo no próximo jogo */ }
}
function usoComecar(tela){
  const jogo = categories.flatMap(c=> c.games).find(g=> g.start === ultimoJogo);
  if(ultimoJogo && ultimoJogo.nomeUso) usoNome = ultimoJogo.nomeUso;
  else if(jogo) usoNome = jogo.name;              // o Castelo troca ultimoJogo por outra função: vale o último nome
  if(!usoNome) return;
  uso = {chave: crypto.randomUUID(), jogo: usoNome, inicio: Date.now(), ms: 0, fim: USO_LIVRES.includes(tela) ? 'livre' : 'metade', acertos: 0, erros: 0, mede: false};
  usoMarca = usoToque = Date.now();
  usoOlho.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true});
}
const _showScreenSemUso = showScreen;
showScreen = function(id){
  _showScreenSemUso(id);
  const tela = document.body.dataset.tela, noJogo = !USO_FORA.includes(tela);
  if(noJogo && !uso) usoComecar(tela);
  else if(!noJogo && uso){
    usoOlhar(usoOlho.takeRecords());
    if(tela === 'result') uso.fim = 'concluido';
    usoGuardar();
    usoOlho.disconnect();
    uso = null;
  }
};
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){ if(uso){ const agora = Date.now(); uso.ms += Math.max(0, Math.min(agora, usoToque + USO_PARADO) - usoMarca); usoMarca = agora; usoGuardar(); } }
  else usoMarca = usoToque = Date.now();
});
window.addEventListener('pagehide', usoGuardar);
setTimeout(usoEnviar, 3000);
