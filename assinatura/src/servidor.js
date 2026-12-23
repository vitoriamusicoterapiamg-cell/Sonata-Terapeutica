// Servidor da assinatura (Cloudflare Workers + D1).
// Guarda só dados da responsável. Nunca receber nome, idade ou diagnóstico da criança.
const MIN = 60e3, DIA = 864e5;
const ESPERA = 15 * MIN, MAX_ERROS = 5, MAX_APARELHOS = 2;
const SESSAO_PAINEL = 12 * 60 * MIN;
const PLANOS = { mensal: 30, anual: 365 };
const PLANOS_PEDIDO = ['mensal', 'anual', 'paciente'];
const MAX_PEDIDOS = 200, GUARDAR_PEDIDO = 60 * DIA;

const TABELAS = [
  `CREATE TABLE IF NOT EXISTS responsaveis (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, whatsapp TEXT NOT NULL,
    codigo TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL, vence_em INTEGER,
    bloqueado INTEGER NOT NULL DEFAULT 0, criado_em INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS aparelhos (
    ficha TEXT PRIMARY KEY, responsavel INTEGER NOT NULL, criado_em INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS aparelhos_responsavel ON aparelhos (responsavel)`,
  `CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, whatsapp TEXT NOT NULL UNIQUE,
    plano TEXT NOT NULL, criado_em INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessoes (ficha TEXT PRIMARY KEY, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tentativas (chave TEXT PRIMARY KEY, erros INTEGER NOT NULL, ate INTEGER NOT NULL)`,
];
let tabelasProntas;
const preparar = db => tabelasProntas ||= db.batch(TABELAS.map(t => db.prepare(t))).catch(e => { tabelasProntas = null; throw e; });

const json = (dados, status = 200, cabecalhos = {}) => new Response(JSON.stringify(dados), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cabecalhos },
});
const erro = (status, mensagem, mais) => json({ mensagem, ...mais }, status);

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const resumo = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const ficha = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function iguais(a, b) {
  const [x, y] = await Promise.all([a, b].map(t => crypto.subtle.digest('SHA-256', enc.encode(t))));
  return crypto.subtle.timingSafeEqual(x, y);
}
const lerCookie = (req, nome) => (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + nome + '=([0-9a-f]{64})(?:;|$)'))?.[1];
const cookie = (nome, valor, segundos, site, caminho = '/') => `${nome}=${valor}; Path=${caminho}; Max-Age=${segundos}; HttpOnly; Secure; SameSite=${site}`;

// ---------- espera depois de errar ----------
// A tentativa é contada ANTES da conferência, para vários pedidos ao mesmo tempo não furarem o limite.
async function chaveRede(req, env, onde) {
  let ip = req.headers.get('CF-Connecting-IP') || 'local';
  if (ip.includes(':')) {                       // IPv6: conta a rede (/64), não o endereço
    const [ini, fim] = ip.split('::'), a = ini.split(':'), b = fim ? fim.split(':') : [];
    ip = (fim === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b]).slice(0, 4).join(':');
  }
  return onde + ':' + await resumo((env.PAINEL_SENHA || '') + '|' + ip);   // o endereço não fica guardado
}
async function contar(db, chave, agora) {
  const l = await db.prepare(`INSERT INTO tentativas (chave, erros, ate) VALUES (?1, 1, ?2)
    ON CONFLICT (chave) DO UPDATE SET
      erros = CASE WHEN ate < ?3 THEN 1 ELSE erros + 1 END,
      ate = CASE WHEN ate < ?3 OR erros < ${MAX_ERROS} THEN ?2 ELSE ate END
    RETURNING erros, ate`).bind(chave, agora + ESPERA, agora).first();
  return { liberado: l.erros <= MAX_ERROS, minutos: Math.max(1, Math.ceil((l.ate - agora) / MIN)), restam: MAX_ERROS - l.erros };
}
const descontar = (db, chave) => db.prepare('UPDATE tentativas SET erros = MAX(0, erros - 1) WHERE chave = ?').bind(chave).run();
const esperar = t => erro(429, `Foram muitas tentativas. Espere ${t.minutos} minuto${t.minutos > 1 ? 's' : ''} e tente de novo.`);

// ---------- acesso da família ----------
const situacaoDe = (r, agora) => r.bloqueado ? 'bloqueado' : r.vence_em !== null && r.vence_em <= agora ? 'vencido' : 'ativo';
const limparCodigo = t => {
  const m = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^([A-Z]{1,6})(\d{4})$/);
  return m && m[1] + '-' + m[2];
};
async function donoDoAparelho(req, db) {
  const c = lerCookie(req, 'sonata');
  return c && db.prepare('SELECT r.* FROM aparelhos a JOIN responsaveis r ON r.id = a.responsavel WHERE a.ficha = ?').bind(await resumo(c)).first();
}
async function entrar(req, env, agora) {
  const db = env.BANCO, chave = await chaveRede(req, env, 'codigo');
  const { codigo } = await req.json();
  const t = await contar(db, chave, agora);
  if (!t.liberado) return esperar(t);
  const limpo = limparCodigo(codigo);
  const r = limpo && await db.prepare('SELECT * FROM responsaveis WHERE codigo = ?').bind(limpo).first();
  if (!r) return t.restam > 0
    ? erro(401, `Código não encontrado. Confira as letras e os números. Você ainda pode tentar ${t.restam} ${t.restam > 1 ? 'vezes' : 'vez'}.`)
    : esperar(t);
  await descontar(db, chave);
  const situacao = situacaoDe(r, agora);
  if (situacao === 'bloqueado') return erro(403, 'Este código está bloqueado. Fale com a Vitória pelo WhatsApp.', { situacao });
  if (situacao === 'vencido') return erro(403, 'Este código venceu. Toque em "Renovar" para falar com a Vitória.', { situacao });
  const pronto = { situacao, venceEm: r.vence_em };
  const atual = lerCookie(req, 'sonata');
  if (atual) {
    const antiga = await resumo(atual);
    const dono = await db.prepare('SELECT responsavel FROM aparelhos WHERE ficha = ?').bind(antiga).first();
    if (dono?.responsavel === r.id) return json(pronto);
  }
  const nova = ficha();
  // conta e grava num comando só: dois aparelhos ao mesmo tempo não passam do limite
  const g = await db.prepare(`INSERT INTO aparelhos (ficha, responsavel, criado_em) SELECT ?1, ?2, ?3
    WHERE (SELECT COUNT(*) FROM aparelhos WHERE responsavel = ?2) < ${MAX_APARELHOS}`).bind(await resumo(nova), r.id, agora).run();
  if (!g.meta.changes) return erro(403, 'Este código já está em 2 aparelhos. Fale com a Vitória para trocar de aparelho.');
  if (atual) await db.prepare('DELETE FROM aparelhos WHERE ficha = ?').bind(await resumo(atual)).run();
  return json(pronto, 200, { 'Set-Cookie': cookie('sonata', nova, 400 * 86400, 'Lax') });
}

// Nome e WhatsApp da responsável, já conferidos; ou { problema } com o texto para a tela.
const nomeLimpo = t => String(t || '').trim().replace(/\s+/g, ' ').slice(0, 80);
function lerDados(corpo) {
  const nome = nomeLimpo(corpo.nome);
  const whatsapp = String(corpo.whatsapp || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (!iniciais(nome)) return { problema: 'Digite o nome da pessoa responsável.' };
  if (!/^\d{10,11}$/.test(whatsapp)) return { problema: 'Digite o WhatsApp com DDD, como 31 90000-0000.' };
  return { nome, whatsapp };
}

// ---------- criar conta: a família pede, a Vitória aprova no painel ----------
async function pedirConta(req, env, agora) {
  const db = env.BANCO, corpo = await req.json();
  const { nome, whatsapp, problema } = lerDados(corpo);
  if (problema) return erro(400, problema);
  if (!PLANOS_PEDIDO.includes(corpo.plano)) return erro(400, 'Escolha uma opção.');
  const t = await contar(db, await chaveRede(req, env, 'pedido'), agora);
  if (!t.liberado) return erro(429, `Foram muitos pedidos. Espere ${t.minutos} minuto${t.minutos > 1 ? 's' : ''} ou fale com a Vitória pelo WhatsApp.`);
  await db.prepare('DELETE FROM pedidos WHERE criado_em < ?').bind(agora - GUARDAR_PEDIDO).run();
  // o mesmo WhatsApp de novo atualiza o pedido, em vez de criar outro
  const g = await db.prepare(`INSERT INTO pedidos (nome, whatsapp, plano, criado_em) SELECT ?1, ?2, ?3, ?4
    WHERE (SELECT COUNT(*) FROM pedidos) < ${MAX_PEDIDOS} OR EXISTS (SELECT 1 FROM pedidos WHERE whatsapp = ?2)
    ON CONFLICT (whatsapp) DO UPDATE SET nome = ?1, plano = ?3, criado_em = ?4`).bind(nome, whatsapp, corpo.plano, agora).run();
  if (!g.meta.changes) return erro(503, 'Não consegui guardar o pedido agora. Fale com a Vitória pelo WhatsApp.');
  return json({ ok: true });
}

// ---------- painel ----------
const PREPOSICOES = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E']);
const iniciais = nome => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z]+/)
  .filter(p => p && !PREPOSICOES.has(p)).map(p => p[0]).join('').slice(0, 6);
function quatroNumeros() {
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n); while (n[0] >= 4294960000);   // sem números favorecidos
  return String(n[0] % 10000).padStart(4, '0');
}
async function comCodigoNovo(nome, gravar) {
  for (let i = 0; i < 25; i++) {
    try { return await gravar(iniciais(nome) + '-' + quatroNumeros()); }
    catch (e) { if (!/UNIQUE/.test(String(e))) throw e; }
  }
  throw new Error('não achei um código livre');
}
// Vence no fim do dia, no horário de Brasília (UTC-3).
const vencimento = (base, dias) => Math.floor((base + dias * DIA - 3 * 36e5) / DIA) * DIA + DIA + 3 * 36e5 - 1000;
const LISTA = `SELECT r.*, (SELECT COUNT(*) FROM aparelhos a WHERE a.responsavel = r.id) AS aparelhos FROM responsaveis r`;
const linha = (r, agora) => ({
  id: r.id, nome: r.nome, whatsapp: r.whatsapp, codigo: r.codigo, tipo: r.tipo,
  venceEm: r.vence_em, situacao: situacaoDe(r, agora), aparelhos: r.aparelhos,
});

async function painel(req, env, rota, agora) {
  const db = env.BANCO;
  if (rota === 'entrar') {
    if (!env.PAINEL_LOGIN || !env.PAINEL_SENHA || env.PAINEL_SENHA.length < 12)
      return erro(503, 'O login e a senha do painel ainda não foram cadastrados na Cloudflare. A senha precisa ter 12 letras ou mais.');
    const chave = await chaveRede(req, env, 'painel');
    const { login, senha } = await req.json();
    const t = await contar(db, chave, agora);
    if (!t.liberado) return esperar(t);
    const [a, b] = await Promise.all([iguais(String(login).trim().toLowerCase(), env.PAINEL_LOGIN.trim().toLowerCase()), iguais(String(senha), env.PAINEL_SENHA)]);
    if (!a || !b) return erro(401, 'Login ou senha incorretos.');
    const nova = ficha();
    await db.batch([
      db.prepare('UPDATE tentativas SET erros = MAX(0, erros - 1) WHERE chave = ?').bind(chave),
      db.prepare('DELETE FROM sessoes WHERE expira < ?').bind(agora),
      db.prepare('DELETE FROM tentativas WHERE ate < ?').bind(agora),
      // a senha entra no resumo: trocar a senha na Cloudflare derruba as sessões abertas
      db.prepare('INSERT INTO sessoes (ficha, expira) VALUES (?, ?)').bind(await resumo(nova + env.PAINEL_SENHA), agora + SESSAO_PAINEL),
    ]);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('painel', nova, SESSAO_PAINEL / 1000, 'Strict', '/api/painel') });
  }
  const c = lerCookie(req, 'painel');
  const chaveSessao = c && env.PAINEL_SENHA && await resumo(c + env.PAINEL_SENHA);
  if (!chaveSessao || !await db.prepare('SELECT 1 FROM sessoes WHERE ficha = ? AND expira > ?').bind(chaveSessao, agora).first())
    return erro(401, 'Entre de novo no painel.');

  if (rota === 'sair') {
    await db.prepare('DELETE FROM sessoes WHERE ficha = ?').bind(chaveSessao).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('painel', '', 0, 'Strict', '/api/painel') });
  }
  if (rota === 'lista') {
    const { results } = await db.prepare(LISTA + ' ORDER BY r.nome COLLATE NOCASE').all();
    const pedidos = await db.prepare(`SELECT p.id, p.nome, p.whatsapp, p.plano, p.criado_em AS criadoEm,
      EXISTS (SELECT 1 FROM responsaveis r WHERE r.whatsapp = p.whatsapp) AS jaTem FROM pedidos p WHERE p.criado_em >= ? ORDER BY p.criado_em`)
      .bind(agora - GUARDAR_PEDIDO).all();
    return json({ responsaveis: results.map(r => linha(r, agora)), pedidos: pedidos.results.map(p => ({ ...p, jaTem: !!p.jaTem })) });
  }

  const corpo = await req.json();
  const devolver = async id => json({ responsavel: linha(await db.prepare(LISTA + ' WHERE r.id = ?').bind(id).first(), agora) });
  if (rota === 'cadastrar') {
    const { nome, whatsapp, problema } = lerDados(corpo);
    if (problema) return erro(400, problema);
    const paciente = corpo.plano === 'paciente';
    if (!paciente && !Object.hasOwn(PLANOS, corpo.plano)) return erro(400, 'Escolha o plano.');
    const id = await comCodigoNovo(nome, async codigo => (await db.prepare(
      'INSERT INTO responsaveis (nome, whatsapp, codigo, tipo, vence_em, criado_em) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
      .bind(nome, whatsapp, codigo, paciente ? 'Paciente' : 'Assinante', paciente ? null : vencimento(agora, PLANOS[corpo.plano]), agora).first()).id);
    return devolver(id);
  }
  if (rota === 'aprovar') {
    const p = await db.prepare('SELECT * FROM pedidos WHERE id = ?').bind(Number(corpo.id) || 0).first();
    if (!p) return erro(409, 'Este pedido já foi resolvido.');
    if (!PLANOS_PEDIDO.includes(corpo.plano)) return erro(400, 'Escolha o plano.');
    const paciente = corpo.plano === 'paciente';
    // cadastra e tira da lista num passo só: toque duplo não cria dois cadastros
    const [novo] = await comCodigoNovo(p.nome, codigo => db.batch([
      db.prepare(`INSERT INTO responsaveis (nome, whatsapp, codigo, tipo, vence_em, criado_em)
        SELECT nome, whatsapp, ?1, ?2, ?3, ?4 FROM pedidos WHERE id = ?5 RETURNING id`)
        .bind(codigo, paciente ? 'Paciente' : 'Assinante', paciente ? null : vencimento(agora, PLANOS[corpo.plano]), agora, p.id),
      db.prepare('DELETE FROM pedidos WHERE id = ?').bind(p.id),
    ]));
    if (!novo.results.length) return erro(409, 'Este pedido já foi resolvido.');
    return devolver(novo.results[0].id);
  }
  if (rota === 'recusar') {
    await db.prepare('DELETE FROM pedidos WHERE id = ?').bind(Number(corpo.id) || 0).run();
    return json({ ok: true });
  }

  const r = await db.prepare('SELECT * FROM responsaveis WHERE id = ?').bind(Number(corpo.id) || 0).first();
  if (!r) return erro(404, 'Cadastro não encontrado. Atualize a página.');
  if (rota === 'renovar') {
    if (!Object.hasOwn(PLANOS, corpo.plano)) return erro(400, 'Escolha 30 ou 365 dias.');
    if (r.tipo === 'Paciente') return erro(400, 'Paciente não tem prazo para renovar.');
    // soma ao prazo que ainda resta; se já venceu, conta de hoje. O filtro evita somar duas vezes num toque duplo.
    const novo = vencimento(Math.max(agora, r.vence_em), PLANOS[corpo.plano]);
    const g = await db.prepare('UPDATE responsaveis SET vence_em = ? WHERE id = ? AND vence_em = ?').bind(novo, r.id, Number(corpo.venceEm)).run();
    if (!g.meta.changes) return erro(409, 'Este cadastro acabou de mudar. Confira a validade antes de renovar de novo.');
  } else if (rota === 'bloquear') {
    await db.prepare('UPDATE responsaveis SET bloqueado = ? WHERE id = ?').bind(corpo.bloquear ? 1 : 0, r.id).run();
  } else if (rota === 'codigo') {
    await comCodigoNovo(r.nome, codigo => db.batch([
      db.prepare('UPDATE responsaveis SET codigo = ? WHERE id = ?').bind(codigo, r.id),
      db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id),
    ]));
  } else if (rota === 'aparelhos') {
    await db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id).run();
  } else if (rota === 'excluir') {
    await db.batch([
      db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id),
      db.prepare('DELETE FROM responsaveis WHERE id = ?').bind(r.id),
    ]);
    return json({ ok: true });
  } else return erro(404, 'Não encontrado.');
  return devolver(r.id);
}

// ---------- jogos pagos ----------
async function pago(req, env, agora) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return erro(405, 'Não permitido.');
  const r = await donoDoAparelho(req, env.BANCO);
  if (!r) return erro(401, 'Digite seu código.');
  const situacao = situacaoDe(r, agora);
  if (situacao !== 'ativo') return erro(403, 'Assinatura não está ativa.', { situacao });
  const a = await env.ARQUIVOS.fetch(req);
  const resp = new Response(a.body, a);
  resp.headers.set('Cache-Control', 'private, no-cache');   // o navegador guarda, mas pergunta sempre
  return resp;
}

export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url), agora = Date.now();
    try {
      // decodifica para que /%70ago/ ou /pago// não escape da conferência
      const caminho = decodeURIComponent(pathname).replace(/\/+/g, '/').toLowerCase();
      if (!caminho.startsWith('/api/')) { await preparar(env.BANCO); return await pago(req, env, agora); }
      const rota = caminho.slice(5);
      const leitura = rota === 'acesso' || rota === 'painel/lista';
      if (req.method !== (leitura ? 'GET' : 'POST')) return erro(405, 'Não permitido.');
      if (!leitura) {
        if (req.headers.get('Origin') !== origin) return erro(403, 'Pedido de outro site.');
        if (!/^application\/json/.test(req.headers.get('Content-Type') || '')) return erro(415, 'Formato inválido.');
        if (Number(req.headers.get('Content-Length')) > 4096) return erro(413, 'Pedido grande demais.');
      }
      await preparar(env.BANCO);
      if (rota === 'entrar') return await entrar(req, env, agora);
      if (rota === 'pedir') return await pedirConta(req, env, agora);
      if (rota === 'acesso') {
        const r = await donoDoAparelho(req, env.BANCO);
        return json(r ? { situacao: situacaoDe(r, agora), venceEm: r.vence_em } : { situacao: 'sem' });
      }
      if (rota === 'sair') {
        const c = lerCookie(req, 'sonata');
        if (c) await env.BANCO.prepare('DELETE FROM aparelhos WHERE ficha = ?').bind(await resumo(c)).run();
        return json({ situacao: 'sem' }, 200, { 'Set-Cookie': cookie('sonata', '', 0, 'Lax') });
      }
      if (rota.startsWith('painel/')) return await painel(req, env, rota.slice(7), agora);
      return erro(404, 'Não encontrado.');
    } catch (e) {
      if (e instanceof SyntaxError || e instanceof URIError || e instanceof TypeError && /JSON/.test(e.message)) return erro(400, 'Pedido inválido.');
      console.error(e);
      return erro(500, 'Algo deu errado no servidor. Tente de novo daqui a pouco.');
    }
  },
};
