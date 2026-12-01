// ---------- ajustes (acessibilidade sensorial) ----------
// Opções pensadas para crianças autistas e com sensibilidade sensorial. Ficam guardadas
// POR CRIANÇA (pelo nome digitado no início), para a terapeuta não precisar refazer a cada sessão.
//
//   volume / mudo        volume geral do jogo e botão de mudo sempre visível
//   calmo                modo calmo: sons mais baixos e suaves, sem sons de erro graves ou repentinos
//   semPressa            jogos com tempo dão o dobro de tempo para responder e não aceleram
//   casteloTranquilo     Castelo da Música sem Desafinados e sem perder corações
//   falar                lê em voz alta o nome e a instrução de cada tela
//   avisar               antes de começar um jogo ou uma fase, mostra o que vem a seguir

const AJ_PADRAO = {volume: 0.8, mudo: false, calmo: false, semPressa: false, casteloTranquilo: false, falar: false, avisar: false};
let ajustes = Object.assign({}, AJ_PADRAO);

function ajChave(){
  const nome = (nameInput.value || '').trim().toLowerCase();
  return 'sonata_ajustes_' + (nome || '_sem_nome');
}
function ajCarregar(){
  let salvo = null;
  try{ salvo = JSON.parse(localStorage.getItem(ajChave()) || 'null'); }catch(e){}
  ajustes = Object.assign({}, AJ_PADRAO, salvo || {});
  ajAplicar();
}
function ajSalvar(){
  try{ localStorage.setItem(ajChave(), JSON.stringify(ajustes)); }catch(e){}
  ajAplicar();
}

// ----- som -----
// Volume final que vai para a saída do áudio (js/audio.js usa esta função).
function ajVolumeSaida(){
  if(ajustes.mudo) return 0;
  return ajustes.volume * (ajustes.calmo ? 0.6 : 1);
}
function ajAplicar(){
  try{
    if(typeof saida !== 'undefined' && saida && audioCtx){
      saida.gain.setTargetAtTime(ajVolumeSaida(), audioCtx.currentTime, 0.03);
    }
  }catch(e){}
  if(ajustes.mudo || !ajustes.falar){ try{ speechSynthesis.cancel(); }catch(e){} }
  const bt = document.getElementById('ajMudo');
  if(bt){
    bt.textContent = ajustes.mudo ? '🔇' : '🔊';
    bt.setAttribute('aria-label', ajustes.mudo ? 'Ligar o som' : 'Desligar o som');
    bt.classList.toggle('desligado', ajustes.mudo);
  }
  const volCastelo = document.getElementById('cmVolume');
  if(volCastelo && document.activeElement !== volCastelo) volCastelo.value = ajustes.mudo ? 0 : Math.round(ajustes.volume * 100);
  const falar = document.getElementById('ajFalarDeNovo');
  if(falar) falar.hidden = !ajustes.falar;
  if(!document.getElementById('screen-ajustes').hidden) ajMontarTela();
}

// Som de "errou" ou "perdeu um coração": no modo calmo, uma nota suave em vez do violoncelo grave.
function ajSomErro(){
  if(ajustes.calmo){ tocarNotaOuSint('marimba', 'E4', {volume: 0.35}); return; }
  if(!tocarNota('violoncelo', 'C2', {volume: 0.9, duracao: 0.3})) tocarNotaOuSint('piano', 130, {duracao: 0.3});
}

// ----- tempo -----
// Quanto multiplicar o tempo de resposta nos jogos com tempo.
function ajFatorTempo(){ return ajustes.semPressa ? 2 : 1; }

// ----- voz -----
function ajFalar(texto){
  if(!ajustes.falar || ajustes.mudo || !texto) return;
  try{
    speechSynthesis.cancel();
    // sem emojis e sem pontuação dobrada ("?." vira "?"), para a voz ler natural
    texto = texto.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/([?!.])\s*\./g, '$1').replace(/\s+/g, ' ').replace(/ ([,.!?])/g, '$1').trim();
    const f = new SpeechSynthesisUtterance(texto);
    f.lang = 'pt-BR'; f.rate = 0.92; f.volume = Math.min(1, ajustes.volume + 0.2);
    const voz = speechSynthesis.getVoices().find(v=> /pt(-|_)BR/i.test(v.lang)) || speechSynthesis.getVoices().find(v=> /^pt/i.test(v.lang));
    if(voz) f.voice = voz;
    speechSynthesis.speak(f);
  }catch(e){ /* navegador sem voz: só o texto na tela */ }
}
// O que dizer em cada tela: o título e a primeira instrução visível.
function ajTextoDaTela(sec){
  if(!sec) return '';
  const vis = el=> el && el.offsetParent !== null && el.textContent.trim();
  if(sec.id === 'screen-home') return 'Olá! Escolha uma categoria para brincar.';
  if(sec.id === 'screen-result') return [document.getElementById('resultTitle'), document.getElementById('resultText')].map(e=> e.textContent).join('. ');
  if(sec.id === 'screen-castelo' && !document.getElementById('cmIntro').hidden)
    return document.getElementById('cmIntroTitulo').textContent + '. ' + document.querySelector('#cmIntro p').textContent;
  const partes = [];
  const titulo = sec.querySelector('.game-head h2, .cat-head h2, .lb-head h2, h2');
  if(vis(titulo)) partes.push(titulo.textContent.trim());
  const instr = [...sec.querySelectorAll('.rhythm-status, .prompt.show, .sound-stage p, .cat-head p, .lb-head p')].find(vis);
  if(instr) partes.push(instr.textContent.trim());
  return partes.join('. ');
}
function ajFalarTela(){
  const sec = [...document.querySelectorAll('section[id^="screen-"]')].find(s=> !s.hidden);
  ajFalar(ajTextoDaTela(sec));
}

// ----- aviso antes de mudar de atividade (agenda visual) -----
function ajAntes(icone, nome, comecar){
  if(!ajustes.avisar){ comecar(); return; }
  const caixa = document.getElementById('ajAviso');
  document.getElementById('ajAvisoIcone').textContent = icone;
  document.getElementById('ajAvisoNome').textContent = nome;
  caixa.hidden = false;
  ajFalar('Agora vamos jogar: ' + nome);
  const bt = document.getElementById('ajAvisoVamos');
  bt.onclick = ()=>{ caixa.hidden = true; comecar(); };
  bt.focus();
}

// Cada troca de tela: aplica o som e, se ligado, lê a tela em voz alta.
const _showScreenSemAjustes = showScreen;
showScreen = function(id){
  _showScreenSemAjustes(id);
  if(id === 'ajustes') ajMontarTela();
  if(ajustes.falar) setTimeout(ajFalarTela, 350);
};

// ----- tela de ajustes -----
function ajMontarTela(){
  const nome = nameInput.value.trim();
  document.getElementById('ajParaQuem').textContent = nome
    ? 'Ajustes de ' + nome + ' (ficam guardados para essa criança neste aparelho).'
    : 'Digite o nome da criança na tela inicial para guardar os ajustes só para ela.';
  const vol = document.getElementById('ajVolume');
  vol.value = Math.round(ajustes.volume * 100);
  document.getElementById('ajVolumeNum').textContent = vol.value + '%';
  document.querySelectorAll('#screen-ajustes [data-aj]').forEach(chk=> chk.checked = !!ajustes[chk.dataset.aj]);
}
document.getElementById('ajVolume').addEventListener('input', ev=>{
  ajustes.volume = Number(ev.target.value) / 100;
  if(ajustes.volume > 0) ajustes.mudo = false;
  document.getElementById('ajVolumeNum').textContent = ev.target.value + '%';
  ajSalvar();
});
document.getElementById('ajVolume').addEventListener('change', ()=> tocarNotaOuSint('marimba', 'C5', {volume: 0.8}));
document.querySelectorAll('#screen-ajustes [data-aj]').forEach(chk=>{
  chk.addEventListener('change', ()=>{
    ajustes[chk.dataset.aj] = chk.checked;
    ajSalvar();
    if(chk.dataset.aj === 'falar' && chk.checked) ajFalar('Pronto! Vou ler as instruções em voz alta.');
  });
});
document.getElementById('ajTestarSom').addEventListener('click', ()=>{
  try{ getCtx(); }catch(e){}
  tocarFrase('marimba', [['C5', 0], ['E5', 0.18], ['G5', 0.36]], {volume: 0.8});
  setTimeout(ajSomErro, 800);
});
document.getElementById('ajRestaurar').addEventListener('click', ()=>{
  ajustes = Object.assign({}, AJ_PADRAO);
  ajSalvar();
});
document.getElementById('ajMudo').addEventListener('click', ()=>{
  ajustes.mudo = !ajustes.mudo;
  if(!ajustes.mudo && ajustes.volume === 0) ajustes.volume = 0.5;
  ajSalvar();
});
document.getElementById('ajFalarDeNovo').addEventListener('click', ajFalarTela);

// Trocou o nome da criança: carrega os ajustes dela.
nameInput.addEventListener('input', ajCarregar);
ajCarregar();
