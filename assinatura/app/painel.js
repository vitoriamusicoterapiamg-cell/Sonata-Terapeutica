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
  $('login').hidden = dentro; $('dentro').hidden = $('menu').hidden = $('sair').hidden = !dentro;
  if (!dentro) { pessoas = []; pedidos = []; $('lista').replaceChildren(); $('pedidosLista').replaceChildren(); $('gratuitasLista').replaceChildren(); usos = []; $('usoLista').replaceChildren(); falas = []; $('falaLista').replaceChildren(); $('falaFolha').replaceChildren(); $('falaBotoes').replaceChildren(); $('usoTotal').textContent = ''; usoSemana = null; $('busca').value = $('filtro').value = ''; desenhar(); abrirAba('inicio'); }
}
async function carregar() {
  ({ responsaveis: pessoas, pedidos } = await pedir('lista'));
  mostrar(true); desenhar();
  usoSemana = await pedir('uso', { dias: 7 }).then(r => r.linhas, () => 'erro');
  if (!$('dentro').hidden) desenharInicio();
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
const nomeTipo = t => t === 'Teste' ? 'Teste grátis' : t;
function cartao(p) {
  const teste = p.tipo === 'Teste';
  const c = novo('article', 'caixa'), topo = novo('div', 'topo');
  topo.append(novo('div', 'nome', p.nome), novo('span', 'selo ' + p.situacao, { ativo: 'Ativo', vencido: 'Vencido', bloqueado: 'Bloqueado' }[p.situacao]));
  const botoes = novo('div', 'botoes');
  const envio = novo('a', 'botao cheio', 'Enviar pelo WhatsApp');
  envio.target = '_blank'; envio.rel = 'noopener';
  envio.href = 'https://wa.me/55' + p.whatsapp + '?text=' + encodeURIComponent(
    (p.temConta ? `Olá! Seu ${teste ? 'teste grátis do' : 'acesso ao'} Sonata Play está liberado. ` : `Olá! Seu código ${teste ? 'do teste grátis ' : ''}do Sonata Play é ${p.codigo}. `) + (p.venceEm ? `Vale até ${data(p.venceEm)}. ` : '') +
    (p.temConta ? `Abra ${location.origin} e entre com seu WhatsApp e a senha que você criou. Funciona em até 2 aparelhos.`
      : `Abra ${location.origin}, toque em "Criar conta ou entrar" e digite o código em "Já tenho um código". Funciona em até 2 aparelhos.`));
  botoes.append(envio);
  if (p.tipo === 'Assinante' || teste) botoes.append(
    comConfirmacao(teste ? 'Assinar 30 dias' : 'Renovar 30 dias', 'Confirmar R$ 20?', acao('renovar', p, { plano: 'mensal', venceEm: p.venceEm }, r => `${r.nome}: ${teste ? 'assinatura' : 'renovado'} até ${data(r.venceEm)}.`)),
    comConfirmacao(teste ? 'Assinar 365 dias' : 'Renovar 365 dias', 'Confirmar R$ 120?', acao('renovar', p, { plano: 'anual', venceEm: p.venceEm }, r => `${r.nome}: ${teste ? 'assinatura' : 'renovado'} até ${data(r.venceEm)}.`)));
  if (p.temConta) botoes.append(comConfirmacao('Gerar nova senha', 'Trocar a senha?', () => novaSenha(p)));
  botoes.append(
    comConfirmacao('Gerar novo código', 'Cancelar o antigo?', acao('codigo', p, {}, r => `Novo código de ${r.nome}: ${r.codigo}`)),
    botao('Liberar aparelhos', acao('aparelhos', p, {}, r => `${r.nome} pode entrar em 2 aparelhos de novo.`)),
    p.situacao === 'bloqueado' ? botao('Desbloquear', acao('bloquear', p, { bloquear: false }, r => `${r.nome} foi desbloqueada.`))
      : botao('Bloquear', acao('bloquear', p, { bloquear: true }, r => `${r.nome} foi bloqueada.`), 'perigo'),
    comConfirmacao('Excluir cadastro', 'Apagar de vez?', async () => {
      await pedir('excluir', { id: p.id });
      pessoas = pessoas.filter(x => x.id !== p.id); desenhar(); avisar('Cadastro apagado.');
    }, 'perigo'));
  c.append(topo, novo('div', 'codigo', p.codigo),
    novo('p', 'dados', `${nomeTipo(p.tipo)} · ${p.venceEm ? (p.situacao === 'vencido' ? 'venceu em ' : 'vale até ') + data(p.venceEm) : 'sem prazo'} · ${p.aparelhos} de 2 aparelhos · ${fone(p.whatsapp)}`), campoEmail(p), botoes);
  return c;
}
// Esqueceu a senha: cria uma provisória, que só aparece aqui uma vez.
// p: cadastro aprovado, ou conta ainda sem cadastro (semCadastro).
async function novaSenha(p, semCadastro) {
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789';   // sem 0, 1, i, l e o, que confundem
  let senha = '';
  while (senha.length < 10) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 248) senha += letras[n % 31]; }
  await pedir('senha', { [semCadastro ? 'conta' : 'id']: p.id, whatsapp: p.whatsapp, senha: await chaveDaSenha(p.whatsapp, senha) });
  if (!semCadastro) p.aparelhos = 0;
  desenhar(); avisar(`Nova senha de ${p.nome}: ${senha}  `);
  const envio = novo('a', 'botao cheio', 'Enviar a senha pelo WhatsApp');
  envio.target = '_blank'; envio.rel = 'noopener';
  envio.href = 'https://wa.me/55' + p.whatsapp + '?text=' + encodeURIComponent(`Olá! Sua nova senha do Sonata Play é ${senha}. Abra ${location.origin} e entre com seu WhatsApp e essa senha.`);
  $('aviso').append(envio); window.scrollTo(0, 0);
}
// p.email pode ser mudado aqui; o servidor confere.
function campoEmail(p) {
  const f = novo('form', 'email'), i = novo('input'), b = novo('button', '', 'Salvar');
  i.type = 'email'; i.value = p.email; i.placeholder = 'e-mail'; i.maxLength = 120; i.setAttribute('aria-label', 'E-mail de ' + p.nome);
  b.hidden = true; i.oninput = () => { b.hidden = i.value.trim() === p.email; };
  f.append(i, b);
  enviar(f, async () => { const { responsavel: r } = await pedir('email', { id: p.id, email: i.value.trim() }); trocar(r); avisar(`E-mail de ${r.nome} salvo.`); });
  return f;
}
// Contas sem assinatura: pedido de plano (a Vitória decide) ou conta gratuita.
function cartaoPedido(p) {
  const gratis = p.plano === 'gratuito', c = novo('article', gratis ? 'caixa' : 'caixa pedido'), plano = novo('select'), botoes = novo('div', 'botoes');
  plano.setAttribute('aria-label', 'Tipo de acesso');
  [['mensal', 'Mensal: R$ 20, 30 dias'], ['anual', 'Anual: R$ 120, 365 dias'], ['teste', 'Teste grátis: todos os jogos, 7 dias'], ['paciente', 'Cortesia: todos os jogos, sem prazo'],
    ...(p.jaTem ? [['juntar', 'Juntar ao cadastro que já existe']] : [])]
    .forEach(([v, t]) => plano.append(new Option(t, v, false, v === (p.jaTem ? 'juntar' : p.plano))));
  const tirar = () => { pedidos = pedidos.filter(x => x.id !== p.id); };
  const conversa = novo('a', 'botao', 'Abrir conversa');
  conversa.target = '_blank'; conversa.rel = 'noopener'; conversa.href = 'https://wa.me/55' + p.whatsapp;
  botoes.append(
    botao(gratis ? 'Liberar todos' : 'Aprovar', async () => {
      const { responsavel: r } = await pedir('aprovar', { id: p.id, plano: plano.value });
      tirar(); trocar(r); avisar(`Aprovado! ${r.nome} já pode entrar com a própria senha. Toque em "Enviar pelo WhatsApp" no cadastro para avisar.`); window.scrollTo(0, 0);
    }, 'cheio'),
    conversa,
    comConfirmacao('Gerar nova senha', 'Trocar a senha?', () => novaSenha(p, true)));
  if (!gratis) botoes.append(botao('Deixar no gratuito', async () => { await pedir('gratuito', { id: p.id }); p.plano = 'gratuito'; desenhar(); avisar(`${p.nome} ficou com a conta gratuita.`); }));
  botoes.append(comConfirmacao('Excluir conta', 'Apagar de vez?', async () => { await pedir('recusar', { id: p.id }); tirar(); desenhar(); avisar('Conta apagada.'); }, 'perigo'));
  c.append(novo('div', 'nome', p.nome), novo('p', 'dados', `${fone(p.whatsapp)} · ${p.email ? p.email + ' · ' : ''}${gratis ? 'conta gratuita desde' : 'pediu em'} ${data(p.criadoEm)}`));
  if (p.jaTem) c.append(novo('p', 'dados', 'Este WhatsApp já tem um cadastro. Juntar mantém a validade que ele já tem.'));
  c.append(plano, botoes);
  return c;
}
// Usado pelo filtro dos cadastros e pelas pendências da tela inicial.
const FILTROS = {
  ativo: p => p.situacao === 'ativo', vencido: p => p.situacao === 'vencido', bloqueado: p => p.situacao === 'bloqueado',
  teste: p => p.tipo === 'Teste',
  semAparelho: p => p.situacao === 'ativo' && !p.aparelhos, semEmail: p => p.situacao !== 'bloqueado' && !p.email,
};
function contador(id, n) { $(id).hidden = !n; $(id).textContent = n; }
function desenhar() {
  desenharVencimentos(); desenharInicio();
  const b = semAcento($('busca').value.trim());
  const novos = pedidos.filter(p => p.plano !== 'gratuito'), gratuitas = pedidos.filter(p => p.plano === 'gratuito' && semAcento(p.nome).includes(b));
  $('pedidos').hidden = !novos.length;
  $('pedidosTitulo').textContent = novos.length === 1 ? '1 pedido novo' : novos.length + ' pedidos novos';
  $('pedidosLista').replaceChildren(...novos.map(cartaoPedido));
  $('gratuitas').hidden = !gratuitas.length;
  $('gratuitasTitulo').textContent = gratuitas.length === 1 ? '1 conta gratuita' : gratuitas.length + ' contas gratuitas';
  $('gratuitasLista').replaceChildren(...gratuitas.map(cartaoPedido));
  contador('contaPedidos', novos.length);
  const filtro = FILTROS[$('filtro').value] || (() => true);
  const vistas = pessoas.filter(p => semAcento(p.nome).includes(b) && filtro(p));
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
  const { responsavel: p } = await pedir('cadastrar', { nome: $('nome').value, whatsapp: $('whatsapp').value, email: $('email').value.trim(), plano: $('plano').value });
  $('cadastro').reset(); $('cadastro').hidden = true; $('busca').value = $('filtro').value = '';
  trocar(p); avisar(`Pronto! Código de ${p.nome}: ${p.codigo}`); window.scrollTo(0, 0);
});
// ---------- relatório de uso ----------
let usos = [];
const tempo = s => s < 60 ? 'menos de 1 min' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(Math.round(s / 60) / 60) + ' h ' + Math.round(s / 60) % 60 + ' min';
const porcento = (a, b) => a + b ? Math.round(100 * a / (a + b)) : null;
const somar = linhas => linhas.reduce((t, l) => {
  for (const k of ['vezes', 'segundos', 'concluidos', 'metade', 'acertos', 'erros']) t[k] += l[k] || 0;
  t.ultimo = Math.max(t.ultimo, l.ultimo); return t;
}, { vezes: 0, segundos: 0, concluidos: 0, metade: 0, acertos: 0, erros: 0, ultimo: 0 });
const frase = t => [`${t.vezes} ${t.vezes === 1 ? 'partida' : 'partidas'}`, `${t.concluidos} até o fim`, `${t.metade} pela metade`,
  ...(porcento(t.acertos, t.erros) === null ? [] : [`${porcento(t.acertos, t.erros)}% de acertos`])].join(' · ');
const contasDoUso = () => [...new Set(usos.map(l => l.dono))].map(d => usos.filter(l => l.dono === d)).map(linhas => ({ nome: linhas[0].nome, tipo: nomeTipo(linhas[0].tipo), linhas: linhas.sort((a, b) => b.segundos - a.segundos), t: somar(linhas) }))
  .sort((a, b) => b.t.segundos - a.t.segundos);
async function carregarUso() {
  usos = (await pedir('uso', { dias: Number($('usoDias').value) })).linhas;
  const contas = contasDoUso(), t = somar(usos);
  $('usoTotal').textContent = usos.length ? `${contas.length} ${contas.length === 1 ? 'conta usou' : 'contas usaram'}, ${tempo(t.segundos)} no total. ${frase(t)}.` : 'Ninguém jogou neste período ainda.';
  $('usoBaixar').hidden = !usos.length;
  $('usoLista').replaceChildren(...contas.map(c => {
    const e = novo('div', 'conta-uso'), d = novo('details'), ul = novo('ul');
    ul.append(...c.linhas.map(l => novo('li', '', `${l.jogo}: ${tempo(l.segundos)} · ${frase(l)}`)));
    d.append(novo('summary', '', 'Ver por jogo'), ul);
    e.append(novo('div', 'nome', c.nome), novo('p', 'dados', `${tempo(c.t.segundos)} · ${c.tipo} · último uso em ${data(c.t.ultimo)}`), novo('p', 'dados', frase(c.t)), d);
    return e;
  }));
}
// Planilha .csv com ponto e vírgula, que o Excel em português abre em colunas.
function baixarCsv(nome, linhas) {
  const celula = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const a = novo('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.map(l => l.map(celula).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nome}-${new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })}.csv`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function baixarPlanilha() {
  const numeros = l => [(l.segundos / 3600).toFixed(2).replace('.', ','), l.vezes, l.concluidos, l.metade, l.acertos || 0, l.erros || 0,
    porcento(l.acertos || 0, l.erros || 0) ?? '', data(l.ultimo)];
  const linhas = [['Responsável', 'Tipo', 'Jogo', 'Horas de uso', 'Partidas', 'Até o fim', 'Pela metade', 'Acertos', 'Erros', '% de acertos', 'Último uso']];
  for (const c of contasDoUso()) {
    linhas.push([c.nome, c.tipo, 'TODOS OS JOGOS', ...numeros(c.t)]);
    for (const l of c.linhas) linhas.push([c.nome, c.tipo, l.jogo, ...numeros(l)]);
  }
  baixarCsv('uso-sonata', linhas);
}
const tentar = fazer => async (...a) => { try { await fazer(...a); } catch (e) { avisar(e.message, true); window.scrollTo(0, 0); } };

// ---------- vencimentos ----------
const DIA = 864e5;
const dono1 = nome => nome.split(' ')[0];
function mensagemVencimento(p) {
  const quando = p.situacao === 'vencido' ? `venceu em ${data(p.venceEm)}` : data(p.venceEm) === data(Date.now()) ? 'vence hoje' : `vence em ${data(p.venceEm)}`;
  return `Olá, ${dono1(p.nome)}! Aqui é a Vitória, do Sonata Play. ${p.tipo === 'Teste' ? 'Seu teste grátis' : 'Sua assinatura'} ${quando}. Para continuar com todos os jogos, é só responder: mensal por R$ 20 ou anual por R$ 120. Se não quiser ${p.tipo === 'Teste' ? 'assinar' : 'renovar'}, a conta continua com os jogos gratuitos.`;
}
// O teste dura só 7 dias: entra na lista quando faltam 2, para não aparecer logo no começo.
function acabando() {
  const agora = Date.now();
  return pessoas.filter(p => p.venceEm && p.situacao !== 'bloqueado' && p.venceEm < agora + (p.tipo === 'Teste' ? 2 : 7) * DIA && p.venceEm > agora - 30 * DIA).sort((a, b) => a.venceEm - b.venceEm);
}
function desenharVencimentos() {
  const lista = acabando();
  contador('contaVencimentos', lista.length);
  $('vencimentosLista').replaceChildren(...(lista.length ? lista.map(p => {
    const e = novo('div', 'conta-uso'), topo = novo('div', 'topo'), botoes = novo('div', 'botoes');
    topo.append(novo('div', 'nome', p.nome), novo('span', 'selo ' + p.situacao, p.situacao === 'vencido' ? 'Vencido' : 'Acabando'));
    const link = (texto, href, classe) => {
      const a = novo('a', 'botao ' + classe, texto); a.href = href; a.rel = 'noopener';
      a.onclick = () => { pedir('avisado', { id: p.id }).then(r => trocar(r.responsavel)).catch(er => avisar(er.message, true)); };
      return a;
    };
    const texto = mensagemVencimento(p), zap = link('Avisar pelo WhatsApp', `https://wa.me/55${p.whatsapp}?text=${encodeURIComponent(texto)}`, 'cheio');
    zap.target = '_blank';
    botoes.append(zap);
    if (p.email) botoes.append(link('Avisar por e-mail', `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent((p.tipo === 'Teste' ? 'Seu teste grátis' : 'Sua assinatura') + ' do Sonata Play')}&body=${encodeURIComponent(texto)}`, ''));
    e.append(topo, novo('p', 'dados', `${p.situacao === 'vencido' ? 'venceu' : 'vence'} em ${data(p.venceEm)} · ${p.avisadoEm ? 'aviso aberto em ' + data(p.avisadoEm) : 'ainda sem aviso'}${p.email ? '' : ' · sem e-mail'}`), botoes);
    botoes.style.marginTop = '10px';
    return e;
  }) : [novo('p', 'dados', 'Nenhuma assinatura ou teste acabando agora.')]));
}
// ---------- fala e escrita ----------
let falas = [];
// As duas atividades usam as mesmas telas; só as palavras mudam.
const ATIVIDADES = {
  fala: { titulo: 'Resumo da atividade de fala', arquivo: 'fala-sonata', vazio: 'Nenhuma fala neste período ainda.',
    frase: (sim, nao, outro) => `O sistema reconheceu ${sim} de ${sim + nao} falas` + (outro ? ` e um adulto confirmou ${outro}.` : '.'),
    colunas: ['Falas', 'Reconhecidas', 'Não reconhecidas', '% reconhecidas', 'Adulto confirmou', 'Quando não reconheceu, entendeu'],
    tabela: ['Reconhecidas', 'Quando não reconheceu, entendeu'], linha: 'reconhecidas', outro: n => `adulto confirmou ${n}`, texto: 'entendeu',
    nota: 'O reconhecimento automático mostra o que o sistema entendeu. Ele não avalia a articulação e também erra: ruído e fala baixa atrapalham.' },
  escrita: { titulo: 'Resumo da atividade de escrita', arquivo: 'escrita-sonata', vazio: 'Nenhuma escrita neste período ainda.',
    frase: (sim, nao, outro) => `Sem ajuda, a criança completou ${sim} ${sim === 1 ? 'vez' : 'vezes'}. Com ajuda, ${outro}. Tentativas com letras trocadas: ${nao}.`,
    colunas: ['Tentativas', 'Sem ajuda', 'Com letras trocadas', '% sem ajuda', 'Com ajuda', 'Quando trocou letras, escreveu'],
    tabela: ['Sem ajuda', 'Quando trocou letras, escreveu'], linha: 'sem ajuda', outro: n => `com ajuda ${n}`, texto: 'escreveu',
    nota: '"Com ajuda" é quando a criança pediu uma letra ou copiou a palavra, que aparece depois de duas tentativas. No teclado da tela, as letras são aceitas sem acento.' },
};
let atividade = 'fala';
const palavrasDe = () => ATIVIDADES[atividade];
// na escrita, as tentativas incluem as que tiveram ajuda; na fala, a confirmação do adulto fica à parte
const tentativas = ([, sim, nao, outro]) => sim + nao + (atividade === 'escrita' ? outro : 0);
const totalFala = linhas => ['vezes', 'reconhecidas', 'outras', 'adulto'].map(k => linhas.reduce((t, l) => t + l[k], 0));
function fraseFala(linhas) {
  const [, sim, nao, adulto] = totalFala(linhas);
  return `${linhas.length} ${linhas.length === 1 ? 'palavra' : 'palavras'}. ` + palavrasDe().frase(sim, nao, adulto);
}
const ouviu = l => l.entendidos.map(t => !t ? 'nada' : t === '(outra coisa)' ? 'outra coisa' : `“${t}”`).join(', ');
const nomeCrianca = l => l.crianca ? 'Criança ' + l.crianca : 'Sem número';   // sem número: falas de antes da separação
// um grupo por criança de cada responsável
const donosDaFala = () => [...new Set(falas.map(l => l.dono + '/' + l.crianca))].map(g => falas.filter(l => l.dono + '/' + l.crianca === g).sort((a, b) => a.palavra.localeCompare(b.palavra, 'pt-BR')))
  .sort((a, b) => a[0].nome.localeCompare(b[0].nome, 'pt-BR') || a[0].dono - b[0].dono || (a[0].crianca || 99) - (b[0].crianca || 99));
// Uma linha por palavra, junto do total de cada criança. O WhatsApp separa duas pessoas com o mesmo nome.
function baixarFala() {
  const numeros = t => [tentativas(t), t[1], t[2], porcento(t[1], tentativas(t) - t[1]) ?? '', t[3]];
  const linhas = [['Responsável', 'WhatsApp', 'Criança', 'Palavra', ...palavrasDe().colunas, 'Última vez']];
  for (const d of donosDaFala()) {
    const quem = [d[0].nome, fone(d[0].whatsapp), nomeCrianca(d[0])];
    linhas.push([...quem, 'TODAS AS PALAVRAS', ...numeros(totalFala(d)), '', data(Math.max(...d.map(l => l.ultimo)))]);
    for (const l of d) linhas.push([...quem, l.palavra, ...numeros(totalFala([l])), ouviu(l), data(l.ultimo)]);
  }
  baixarCsv(palavrasDe().arquivo, linhas);
}
async function carregarFala() {
  const qual = $('falaAtividade').value, { linhas: novas } = await pedir('fala', { dias: Number($('falaDias').value), atividade: qual });
  if (qual !== $('falaAtividade').value) return;   // trocou de atividade enquanto carregava
  falas = novas; atividade = qual;
  $('falaSobre').hidden = atividade !== 'fala'; $('falaTeste100').style.display = atividade === 'fala' ? 'block' : 'none'; $('escritaSobre').hidden = atividade !== 'escrita';
  $('falaFolha').hidden = $('falaBotoes').hidden = true; $('falaLista').hidden = false; $('falaBaixar').hidden = !falas.length;
  const donos = donosDaFala();
  $('falaLista').replaceChildren(...(donos.length ? donos.map(linhas => {
    const e = novo('div', 'conta-uso'), b = novo('div', 'botoes'), { dono, crianca } = linhas[0];
    b.style.marginTop = '10px';
    b.append(botao('Ver o resumo', async () => abrirFala(linhas), 'cheio'),
      comConfirmacao('Apagar respostas', 'Apagar de vez?', async () => { await pedir('fala/apagar', { dono, crianca, atividade }); await carregarFala(); avisar('Respostas apagadas.'); }, 'perigo'));
    e.append(novo('div', 'nome', `${linhas[0].nome} · ${nomeCrianca(linhas[0])}`), novo('p', 'dados', fraseFala(linhas) + ` Última em ${data(Math.max(...linhas.map(l => l.ultimo)))}.`), b);
    return e;
  }) : [novo('p', 'dados', palavrasDe().vazio)]));
}
// O resumo vai para outra profissional: não leva o nome da família. A criança é identificada à mão.
function abrirFala(linhas) {
  linhas = [...linhas].sort((a, b) => b.outras - a.outras || a.palavra.localeCompare(b.palavra, 'pt-BR'));
  const periodo = $('falaDias').selectedOptions[0].text.toLowerCase(), { titulo, nota, tabela, linha, outro, texto: verbo } = palavrasDe();
  const quantas = l => `${l.reconhecidas} de ${tentativas(totalFala([l]))}`;
  const t = novo('table', 'tabela'), th = novo('tr'), corpo = novo('tbody'), cabeca = novo('thead');
  th.append(...['Palavra', ...tabela].map(x => novo('th', '', x))); cabeca.append(th);
  corpo.append(...linhas.map(l => { const tr = novo('tr'); tr.append(...[l.palavra, quantas(l), [ouviu(l), l.adulto ? `(${outro(l.adulto)})` : ''].filter(Boolean).join(' ') || '-'].map(x => novo('td', '', String(x)))); return tr; }));
  t.append(cabeca, corpo);
  $('falaFolha').replaceChildren(novo('h2', '', titulo), novo('p', '', `Sonata Terapêutica · ${data(Date.now())} · ${periodo}`),
    novo('p', '', (linhas[0].crianca ? nomeCrianca(linhas[0]) : 'Criança') + ': ______________________________'), novo('p', '', fraseFala(linhas)), t, novo('p', '', nota), novo('p', '', 'Observações: ______________________________'));
  const texto = [`${titulo} (${periodo})`, ...(linhas[0].crianca ? [nomeCrianca(linhas[0])] : []), fraseFala(linhas), '',
    ...linhas.map(l => `${l.palavra}: ${quantas(l)} ${linha}` + (l.adulto ? `, ${outro(l.adulto)}` : '') + (ouviu(l) ? `, ${verbo} ${ouviu(l)}` : '')), '', nota].join('\n');
  $('falaBotoes').replaceChildren(botao('Imprimir ou salvar em PDF', async () => window.print(), 'cheio'),
    botao('Copiar o texto', async () => { await navigator.clipboard.writeText(texto).catch(() => { throw new Error('Não consegui copiar. Use o botão de imprimir.'); }); avisar('Resumo copiado. É só colar na conversa com a fono.'); }),
    botao('Voltar', async () => { $('falaFolha').hidden = $('falaBotoes').hidden = true; $('falaLista').hidden = $('falaBaixar').hidden = false; }));
  $('falaLista').hidden = $('falaBaixar').hidden = true; $('falaFolha').hidden = $('falaBotoes').hidden = false;
}
// ---------- tela inicial ----------
let usoSemana = null;   // null: carregando; 'erro': não deu
const fila = (...partes) => { const e = novo('div', 'fila'); e.append(...partes); return e; };
function textoDuplo(titulo, detalhe) { const e = novo('div'); e.append(novo('div', 'nome', titulo), novo('small', '', detalhe)); return e; }
function desenharInicio() {
  const conta = f => String(pessoas.filter(FILTROS[f]).length), ativos = Number(conta('ativo'));
  const parte = pessoas.length ? Math.round(100 * ativos / pessoas.length) : 0;
  $('inicioBarra').style.width = parte + '%'; $('inicioPorcento').textContent = parte + '%';
  $('inicioNumeros').replaceChildren(...[[conta('ativo'), 'ativos'], [conta('vencido'), 'vencidos'], [conta('bloqueado'), 'bloqueados'],
    [String(pedidos.filter(p => p.plano === 'gratuito').length), 'gratuitos']].map(([n, t]) => { const e = novo('div'); e.append(novo('b', '', n), t); return e; }));

  const proximos = pessoas.filter(p => p.venceEm && p.situacao === 'ativo').sort((a, b) => a.venceEm - b.venceEm).slice(0, 4);
  $('inicioVencimentos').replaceChildren(...(proximos.length ? proximos.map(p => {
    const dias = Math.ceil((p.venceEm - Date.now()) / DIA);
    return fila(novo('span', 'dia', data(p.venceEm).slice(0, 5)), textoDuplo(p.nome, dias <= 1 ? 'falta menos de 1 dia' : `faltam ${dias} dias`));
  }) : [novo('p', 'dados', 'Nenhuma assinatura com prazo por enquanto.')]));

  const pendencia = (nome, n, abrir) => {
    const b = novo('button', 'link', 'Resolver'); b.type = 'button'; b.onclick = abrir; b.setAttribute('aria-label', 'Resolver: ' + nome); b.style.visibility = n ? '' : 'hidden';
    return fila(novo('div', '', nome), novo('span', n ? 'qtd tem' : 'qtd', String(n)), b);
  };
  const filtrar = f => () => { $('busca').value = ''; $('filtro').value = f; desenhar(); irPara('cadastros'); };
  $('inicioPendencias').replaceChildren(
    pendencia('Pedidos para aprovar', pedidos.filter(p => p.plano !== 'gratuito').length, filtrar('')),
    pendencia('Vencimentos sem aviso', acabando().filter(p => !p.avisadoEm).length, () => irPara('vencimentos')),
    pendencia('Ativos sem aparelho conectado', Number(conta('semAparelho')), filtrar('semAparelho')),
    pendencia('Cadastros sem e-mail', Number(conta('semEmail')), filtrar('semEmail')));

  if (!Array.isArray(usoSemana)) return $('inicioUso').replaceChildren(novo('p', 'dados', usoSemana ? 'Não consegui carregar o uso agora. Atualize a página.' : 'Carregando…'));
  if (!usoSemana.length) return $('inicioUso').replaceChildren(novo('p', 'dados', 'Ninguém jogou nos últimos 7 dias.'));
  const jogos = [...new Set(usoSemana.map(l => l.jogo))].map(j => ({ jogo: j, ...somar(usoSemana.filter(l => l.jogo === j)) })).sort((a, b) => b.segundos - a.segundos);
  const contas = new Set(usoSemana.map(l => l.dono)).size;
  $('inicioUso').replaceChildren(novo('p', 'dados', `${contas} ${contas === 1 ? 'conta usou' : 'contas usaram'}, ${tempo(somar(usoSemana).segundos)} no total. Mais jogados:`),
    ...jogos.slice(0, 3).map((j, i) => fila(novo('span', 'dia', i + 1 + 'º'), textoDuplo(j.jogo, `${tempo(j.segundos)} · ${j.vezes} ${j.vezes === 1 ? 'partida' : 'partidas'}`))));
}
function abrirAba(nome) {
  for (const b of document.querySelectorAll('[data-aba]')) { const sim = b.dataset.aba === nome; b.setAttribute('aria-pressed', sim); $(b.dataset.aba).hidden = !sim; }
}
const irPara = tentar(async nome => { avisar(''); abrirAba(nome); window.scrollTo(0, 0); if (nome === 'uso') await carregarUso(); if (nome === 'fala') await carregarFala(); });
for (const b of document.querySelectorAll('[data-aba],[data-ir]')) b.onclick = () => irPara(b.dataset.aba || b.dataset.ir);
$('atalhoCadastrar').onclick = () => { irPara('cadastros'); $('cadastro').hidden = false; $('nome').focus(); };
$('atalhoConvidar').href = 'https://wa.me/?text=' + encodeURIComponent(`Olá! Este é o aplicativo Sonata Play, com jogos musicais para crianças. Abra ${location.origin} e toque em "Criar conta". Dá para começar pelos jogos gratuitos.`);
$('filtro').onchange = desenhar;
$('usoDias').onchange = tentar(carregarUso);
$('falaDias').onchange = $('falaAtividade').onchange = tentar(carregarFala);
$('falaBaixar').onclick = tentar(baixarFala);
$('usoBaixar').onclick = tentar(baixarPlanilha);

$('abrirCadastro').onclick = () => { $('cadastro').hidden = !$('cadastro').hidden; if (!$('cadastro').hidden) $('nome').focus(); };
$('busca').addEventListener('input', desenhar);
$('sair').onclick = async () => { try { await pedir('sair', {}); } catch (e) { return avisar(e.message, true); } mostrar(false); avisar('Você saiu do painel.'); };
carregar().catch(e => { mostrar(false); if (e.status !== 401) avisar(e.message, true); });
