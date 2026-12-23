// Painel da Vitória. Todo texto entra por textContent, nunca como HTML.
const $ = id => document.getElementById(id);
let pessoas = [], pedidos = [];
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const data = ms => new Date(ms).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const fone = n => n.replace(/^(\d\d)(\d+)(\d{4})$/, '($1) $2-$3');
const novo = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; };
const avisar = (texto, ruim) => { $('aviso').textContent = texto; $('aviso').className = 'aviso' + (ruim ? ' erro' : ''); };

async function pedir(rota, corpo) {
  let r;
  try {
    r = await fetch('/api/painel/' + rota, corpo
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : { cache: 'no-store' });
  } catch (e) { throw new Error('Sem internet agora. Tente de novo.'); }
  const dados = await r.json().catch(() => ({}));
  if (r.status === 401 && rota !== 'entrar') mostrar(false);
  if (!r.ok) throw Object.assign(new Error(dados.mensagem || 'Não deu certo. Tente de novo.'), { status: r.status });
  return dados;
}
function mostrar(dentro) {
  $('login').hidden = dentro; $('dentro').hidden = !dentro; $('sair').hidden = !dentro;
  if (!dentro) { pessoas = []; pedidos = []; $('lista').replaceChildren(); $('pedidosLista').replaceChildren(); }
}
async function carregar() {
  ({ responsaveis: pessoas, pedidos } = await pedir('lista'));
  mostrar(true); desenhar();
}
function trocar(p) {
  const i = pessoas.findIndex(x => x.id === p.id);
  if (i < 0) pessoas.unshift(p); else pessoas[i] = p;
  desenhar();
}
function botao(texto, fazer, classe) {
  const b = novo('button', classe, texto);
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    try { await fazer(); } catch (e) { avisar(e.message, true); window.scrollTo(0, 0); if (e.status === 409) carregar().catch(() => {}); }
    b.disabled = false;
  };
  return b;
}
const acao = (rota, p, mais, feito) => async () => {
  const r = await pedir(rota, { id: p.id, ...mais });
  trocar(r.responsavel); avisar(feito(r.responsavel));
};
// Ação que não volta atrás pede um segundo toque.
function comConfirmacao(texto, pergunta, fazer, classe) {
  let armado;
  const b = botao(texto, async () => {
    if (!armado) { b.textContent = pergunta; armado = setTimeout(() => { armado = null; b.textContent = texto; }, 5000); return; }
    clearTimeout(armado); armado = null; b.textContent = texto;
    await fazer();
  }, classe);
  return b;
}
function cartao(p) {
  const c = novo('article', 'caixa'), topo = novo('div', 'topo');
  topo.append(novo('div', 'nome', p.nome), novo('span', 'selo ' + p.situacao, { ativo: 'Ativo', vencido: 'Vencido', bloqueado: 'Bloqueado' }[p.situacao]));
  const botoes = novo('div', 'botoes');
  const envio = novo('a', 'botao cheio', 'Enviar pelo WhatsApp');
  envio.target = '_blank'; envio.rel = 'noopener';
  envio.href = 'https://wa.me/55' + p.whatsapp + '?text=' + encodeURIComponent(
    `Olá! Seu código do Sonata Terapêutica é ${p.codigo}. ` + (p.venceEm ? `Ele vale até ${data(p.venceEm)}. ` : '') +
    `Abra ${location.origin}, toque em "Assinatura" e digite o código. Ele funciona em até 2 aparelhos.`);
  botoes.append(envio);
  if (p.tipo === 'Assinante') botoes.append(
    comConfirmacao('Renovar 30 dias', 'Confirmar R$ 20?', acao('renovar', p, { plano: 'mensal', venceEm: p.venceEm }, r => `${r.nome}: renovado até ${data(r.venceEm)}.`)),
    comConfirmacao('Renovar 365 dias', 'Confirmar R$ 120?', acao('renovar', p, { plano: 'anual', venceEm: p.venceEm }, r => `${r.nome}: renovado até ${data(r.venceEm)}.`)));
  botoes.append(
    comConfirmacao('Gerar novo código', 'Cancelar o antigo?', acao('codigo', p, {}, r => `Novo código de ${r.nome}: ${r.codigo}`)),
    botao('Liberar aparelhos', acao('aparelhos', p, {}, r => `${r.nome} pode digitar o código em 2 aparelhos de novo.`)),
    p.situacao === 'bloqueado' ? botao('Desbloquear', acao('bloquear', p, { bloquear: false }, r => `${r.nome} foi desbloqueada.`))
      : botao('Bloquear', acao('bloquear', p, { bloquear: true }, r => `${r.nome} foi bloqueada.`), 'perigo'),
    comConfirmacao('Excluir cadastro', 'Apagar de vez?', async () => {
      await pedir('excluir', { id: p.id });
      pessoas = pessoas.filter(x => x.id !== p.id); desenhar(); avisar('Cadastro apagado.');
    }, 'perigo'));
  c.append(topo, novo('div', 'codigo', p.codigo),
    novo('p', 'dados', `${p.tipo} · ${p.venceEm ? (p.situacao === 'vencido' ? 'venceu em ' : 'vale até ') + data(p.venceEm) : 'sem prazo'} · ${p.aparelhos} de 2 aparelhos · ${fone(p.whatsapp)}`), botoes);
  return c;
}
// Pedidos de "Criar conta": a família preencheu, a Vitória decide.
function cartaoPedido(p) {
  const c = novo('article', 'caixa pedido'), plano = novo('select'), botoes = novo('div', 'botoes');
  plano.setAttribute('aria-label', 'Tipo de acesso');
  [['mensal', 'Mensal: R$ 20, 30 dias'], ['anual', 'Anual: R$ 120, 365 dias'], ['paciente', 'Paciente: cortesia, sem prazo']]
    .forEach(([v, t]) => plano.append(new Option(t, v, false, v === p.plano)));
  const tirar = () => { pedidos = pedidos.filter(x => x.id !== p.id); };
  const conversa = novo('a', 'botao', 'Abrir conversa');
  conversa.target = '_blank'; conversa.rel = 'noopener'; conversa.href = 'https://wa.me/55' + p.whatsapp;
  botoes.append(
    botao('Aprovar', async () => {
      const { responsavel: r } = await pedir('aprovar', { id: p.id, plano: plano.value });
      tirar(); trocar(r); avisar(`Aprovado! Código de ${r.nome}: ${r.codigo}. Agora toque em "Enviar pelo WhatsApp" no cadastro.`); window.scrollTo(0, 0);
    }, 'cheio'),
    conversa,
    comConfirmacao('Recusar', 'Apagar o pedido?', async () => { await pedir('recusar', { id: p.id }); tirar(); desenhar(); avisar('Pedido apagado.'); }, 'perigo'));
  c.append(novo('div', 'nome', p.nome), novo('p', 'dados', `${fone(p.whatsapp)} · pediu em ${data(p.criadoEm)}`));
  if (p.jaTem) c.append(novo('p', 'dados', 'Atenção: este WhatsApp já tem um cadastro. Talvez seja melhor renovar.'));
  c.append(plano, botoes);
  return c;
}
function desenhar() {
  $('pedidos').hidden = !pedidos.length;
  $('pedidosTitulo').textContent = pedidos.length === 1 ? '1 pedido novo' : pedidos.length + ' pedidos novos';
  $('pedidosLista').replaceChildren(...pedidos.map(cartaoPedido));
  const b = semAcento($('busca').value.trim());
  const vistas = pessoas.filter(p => semAcento(p.nome).includes(b));
  $('total').textContent = pessoas.length ? `${vistas.length} de ${pessoas.length} cadastros` : 'Nenhuma responsável cadastrada ainda.';
  $('lista').replaceChildren(...vistas.map(cartao));
}
const enviar = (form, fazer) => form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const b = form.querySelector('button'); b.disabled = true; avisar('');
  try { await fazer(); } catch (e) { avisar(e.message, true); }
  b.disabled = false;
});
enviar($('login'), async () => {
  await pedir('entrar', { login: $('usuario').value, senha: $('senha').value });
  $('senha').value = ''; await carregar();
});
enviar($('cadastro'), async () => {
  const { responsavel: p } = await pedir('cadastrar', { nome: $('nome').value, whatsapp: $('whatsapp').value, plano: $('plano').value });
  $('cadastro').reset(); $('cadastro').hidden = true; $('busca').value = '';
  trocar(p); avisar(`Pronto! Código de ${p.nome}: ${p.codigo}`); window.scrollTo(0, 0);
});
$('abrirCadastro').onclick = () => { $('cadastro').hidden = !$('cadastro').hidden; if (!$('cadastro').hidden) $('nome').focus(); };
$('busca').addEventListener('input', desenhar);
$('sair').onclick = async () => { try { await pedir('sair', {}); } catch (e) { return avisar(e.message, true); } mostrar(false); avisar('Você saiu do painel.'); };
carregar().catch(e => { mostrar(false); if (e.status !== 401) avisar(e.message, true); });
