// Servidor da assinatura (Cloudflare Workers + D1).
// Guarda só dados da responsável. Nunca receber nome, idade ou diagnóstico da criança.
const MIN = 60e3, DIA = 864e5;
const ESPERA = 15 * MIN, MAX_ERROS = 5, MAX_APARELHOS = 2;
const SESSAO_PAINEL = 12 * 60 * MIN;
const PLANOS = { mensal: 30, anual: 365 };
const DIAS_TESTE = 7;   // teste grátis: só a Vitória dá, pelo painel
const PLANOS_CONTA = ['mensal', 'anual', 'gratuito'];   // o que a família pode escolher
const MAX_SEM_CADASTRO = 3000, MAX_ERROS_CONTA = 20;

const TABELAS = [
  `CREATE TABLE IF NOT EXISTS responsaveis (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, whatsapp TEXT NOT NULL,
    codigo TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL, vence_em INTEGER,
    bloqueado INTEGER NOT NULL DEFAULT 0, criado_em INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS aparelhos (
    ficha TEXT PRIMARY KEY, responsavel INTEGER NOT NULL, criado_em INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS aparelhos_responsavel ON aparelhos (responsavel)`,
  `CREATE TABLE IF NOT EXISTS contas (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, whatsapp TEXT NOT NULL UNIQUE,
    sal TEXT NOT NULL, senha TEXT NOT NULL, plano TEXT NOT NULL, criado_em INTEGER NOT NULL, responsavel INTEGER)`,
  // dono: número do cadastro, ou da conta negativo (-id) enquanto não há cadastro
  `CREATE TABLE IF NOT EXISTS usos (
    chave TEXT NOT NULL, dono INTEGER NOT NULL, jogo TEXT NOT NULL, inicio INTEGER NOT NULL, segundos INTEGER NOT NULL,
    fim TEXT NOT NULL, acertos INTEGER, erros INTEGER, PRIMARY KEY (dono, chave)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS usos_inicio ON usos (inicio)`,
  // e-mail da pessoa responsável e último aviso de vencimento; dono como em usos
  `CREATE TABLE IF NOT EXISTS contatos (dono INTEGER PRIMARY KEY, email TEXT, avisado_em INTEGER)`,
  // quantas falas cada conta mandou no dia; dono 0 é a soma de todas
  `CREATE TABLE IF NOT EXISTS falas (dono INTEGER NOT NULL, dia INTEGER NOT NULL, vezes INTEGER NOT NULL, PRIMARY KEY (dono, dia)) WITHOUT ROWID`,
  // o que o sistema entendeu em cada fala, só para o painel; dono como em usos
  `CREATE TABLE IF NOT EXISTS respostas_fala (
    chave TEXT NOT NULL, dono INTEGER NOT NULL, quando INTEGER NOT NULL, palavra TEXT NOT NULL, modo TEXT NOT NULL,
    resultado TEXT NOT NULL, entendido TEXT NOT NULL, crianca INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dono, chave)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS respostas_fala_quando ON respostas_fala (quando)`,
  `CREATE TABLE IF NOT EXISTS sessoes (ficha TEXT PRIMARY KEY, expira INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tentativas (chave TEXT PRIMARY KEY, erros INTEGER NOT NULL, ate INTEGER NOT NULL)`,
];
let tabelasProntas;
// a tabela publicada em 23/12/2026 ainda não tinha o número da criança
async function criarTabelas(db) {
  await db.batch(TABELAS.map(t => db.prepare(t)));
  if (await db.prepare("SELECT 1 FROM pragma_table_info('respostas_fala') WHERE name = 'crianca'").first()) return;
  await db.prepare('ALTER TABLE respostas_fala ADD COLUMN crianca INTEGER NOT NULL DEFAULT 0').run().catch(e => { if (!/duplicate column/i.test(String(e))) throw e; });
}
const preparar = db => tabelasProntas ||= criarTabelas(db).catch(e => { tabelasProntas = null; throw e; });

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
async function contar(db, chave, agora, max = MAX_ERROS) {
  const l = await db.prepare(`INSERT INTO tentativas (chave, erros, ate) VALUES (?1, 1, ?2)
    ON CONFLICT (chave) DO UPDATE SET
      erros = CASE WHEN ate < ?3 THEN 1 ELSE erros + 1 END,
      ate = CASE WHEN ate < ?3 OR erros < ${max} THEN ?2 ELSE ate END
    RETURNING erros, ate`).bind(chave, agora + ESPERA, agora).first();
  return { liberado: l.erros <= max, minutos: Math.max(1, Math.ceil((l.ate - agora) / MIN)), restam: max - l.erros };
}
const descontar = (db, chave) => db.prepare('UPDATE tentativas SET erros = MAX(0, erros - 1) WHERE chave = ?').bind(chave).run();
const esperar = t => erro(429, `Foram muitas tentativas. Espere ${t.minutos} minuto${t.minutos > 1 ? 's' : ''} e tente de novo.`);

// ---------- acesso da família ----------
const situacaoDe = (r, agora) => r.bloqueado ? 'bloqueado' : r.vence_em !== null && r.vence_em <= agora ? 'vencido' : 'ativo';
const dadosAcesso = (r, agora) => ({ situacao: situacaoDe(r, agora), venceEm: r.vence_em, teste: r.tipo === 'Teste' });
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
  if (situacao === 'vencido') return erro(403, r.tipo === 'Teste' ? 'Seu teste grátis terminou. Para assinar, fale com a Vitória pelo WhatsApp.'
    : 'Este código venceu. Toque em "Renovar" para falar com a Vitória.', { situacao });
  const aberto = await abrirAparelho(req, db, r.id, agora);
  if (!aberto) return erro(403, 'Este código já está em 2 aparelhos. Fale com a Vitória para trocar de aparelho.');
  return json(dadosAcesso(r, agora), 200, aberto);
}

// Nome e WhatsApp da responsável, já conferidos; ou { problema } com o texto para a tela.
const limparWhats = t => String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
const limparEmail = t => { const e = String(t || '').trim(); return e.length <= 120 && /^[^\s@<>"',;:?&]+@[^\s@<>"',;:?&]+\.[^\s@<>"',;:?&.]{2,}$/.test(e) ? e : ''; };
const gravarEmail = (db, dono, email) => db.prepare('INSERT INTO contatos (dono, email) VALUES (?1, ?2) ON CONFLICT (dono) DO UPDATE SET email = ?2').bind(dono, email).run();
const nomeLimpo = t => String(t || '').trim().replace(/\s+/g, ' ').slice(0, 80);
function lerDados(corpo) {
  const nome = nomeLimpo(corpo.nome);
  const whatsapp = limparWhats(corpo.whatsapp);
  if (!iniciais(nome)) return { problema: 'Digite o nome da pessoa responsável.' };
  if (!/^\d{10,11}$/.test(whatsapp)) return { problema: 'Digite o WhatsApp com DDD, como 31 90000-0000.' };
  return { nome, whatsapp };
}

// ---------- conta da família: WhatsApp e senha ----------
// Gratuita: entra na hora, só com os jogos livres. Mensal ou anual: os jogos pagos só abrem quando a Vitória aprova.
// Enquanto não há cadastro aprovado, o aparelho fica guardado com o número da conta negativo (-id); ao aprovar, passa para o cadastro.
const chaveValida = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
async function guardarSenha(chave) { const sal = ficha(); return { sal, senha: await resumo(sal + chave) }; }
const situacaoConta = c => c.plano === 'gratuito' ? 'gratis' : 'aguardando';
// Guarda este aparelho para o dono e devolve o cookie; null se já há 2 aparelhos.
async function abrirAparelho(req, db, dono, agora) {
  const atual = lerCookie(req, 'sonata'), antiga = atual && await resumo(atual);
  if (atual && (await db.prepare('SELECT responsavel FROM aparelhos WHERE ficha = ?').bind(antiga).first())?.responsavel === dono) return {};
  const nova = ficha();
  // conta e grava num comando só: dois aparelhos ao mesmo tempo não passam do limite
  const g = await db.prepare(`INSERT INTO aparelhos (ficha, responsavel, criado_em) SELECT ?1, ?2, ?3
    WHERE (SELECT COUNT(*) FROM aparelhos WHERE responsavel = ?2) < ${MAX_APARELHOS}`).bind(await resumo(nova), dono, agora).run();
  if (!g.meta.changes) return null;
  if (atual) await db.prepare('DELETE FROM aparelhos WHERE ficha = ?').bind(antiga).run();
  return { 'Set-Cookie': cookie('sonata', nova, 400 * 86400, 'Lax') };
}
async function criarConta(req, env, agora) {
  const db = env.BANCO, corpo = await req.json();
  const { nome, whatsapp, problema } = lerDados(corpo);
  if (problema) return erro(400, problema);
  if (!PLANOS_CONTA.includes(corpo.plano)) return erro(400, 'Escolha uma opção.');
  const email = limparEmail(corpo.email);
  if (!email && (corpo.email || corpo.plano !== 'gratuito')) return erro(400, 'Confira o e-mail. Ele serve para avisar quando a assinatura estiver acabando.');
  if (!chaveValida(corpo.senha)) return erro(400, 'Crie uma senha com 8 letras ou números, ou mais.');
  const t = await contar(db, await chaveRede(req, env, 'criar'), agora);
  if (!t.liberado) return esperar(t);
  const { sal, senha } = await guardarSenha(corpo.senha);
  const c = await db.prepare(`INSERT INTO contas (nome, whatsapp, sal, senha, plano, criado_em) SELECT ?1, ?2, ?3, ?4, ?5, ?6
    WHERE (SELECT COUNT(*) FROM contas WHERE responsavel IS NULL) < ${MAX_SEM_CADASTRO}
    ON CONFLICT (whatsapp) DO NOTHING RETURNING id`).bind(nome, whatsapp, sal, senha, corpo.plano, agora).first();
  if (!c) return await db.prepare('SELECT 1 FROM contas WHERE whatsapp = ?').bind(whatsapp).first()
    ? erro(409, 'Já existe uma conta com este WhatsApp. Toque em "Já tenho conta" para entrar.')
    : erro(503, 'Não consegui criar a conta agora. Fale com a Vitória pelo WhatsApp.');
  if (email) await gravarEmail(db, -c.id, email);
  return json({ situacao: situacaoConta(corpo) }, 200, await abrirAparelho(req, db, -c.id, agora));
}
// Conta gratuita que decidiu assinar: vira pedido no painel.
async function escolherPlano(req, env, agora) {
  const { plano } = await req.json(), c = lerCookie(req, 'sonata');
  if (!Object.hasOwn(PLANOS, plano)) return erro(400, 'Escolha mensal ou anual.');
  const g = c && await env.BANCO.prepare(`UPDATE contas SET plano = ?1, criado_em = ?2
    WHERE responsavel IS NULL AND id = (SELECT -responsavel FROM aparelhos WHERE ficha = ?3)`).bind(plano, agora, await resumo(c)).run();
  return g?.meta.changes ? json({ situacao: 'aguardando' }) : erro(401, 'Entre na sua conta de novo.');
}
async function entrarConta(req, env, agora) {
  const db = env.BANCO, corpo = await req.json();
  const whatsapp = limparWhats(corpo.whatsapp);
  // dois limites: por rede, e por conta (para quem tenta adivinhar de várias redes)
  const chaves = [await chaveRede(req, env, 'conta'), 'dono:' + await resumo((env.PAINEL_SENHA || '') + '|' + whatsapp)];
  for (const [i, chave] of chaves.entries()) {
    const t = await contar(db, chave, agora, i ? MAX_ERROS_CONTA : MAX_ERROS);
    if (!t.liberado) return esperar(t);
  }
  const c = await db.prepare('SELECT * FROM contas WHERE whatsapp = ?').bind(whatsapp).first();
  const certa = await iguais(await resumo((c?.sal || '') + (chaveValida(corpo.senha) ? corpo.senha : '')), c?.senha || '');
  if (!c || !certa) return erro(401, 'WhatsApp ou senha incorretos.');
  await Promise.all(chaves.map(chave => descontar(db, chave)));
  const r = c.responsavel && await db.prepare('SELECT * FROM responsaveis WHERE id = ?').bind(c.responsavel).first();
  const situacao = r ? situacaoDe(r, agora) : situacaoConta(c);
  if (situacao === 'bloqueado') return erro(403, 'Esta conta está bloqueada. Fale com a Vitória pelo WhatsApp.');
  const aberto = await abrirAparelho(req, db, r ? r.id : -c.id, agora);
  if (!aberto) return erro(403, 'Esta conta já está em 2 aparelhos. Fale com a Vitória para trocar de aparelho.');
  return json(r ? dadosAcesso(r, agora) : { situacao, venceEm: null }, 200, aberto);
}

// ---------- registro de uso ----------
// Só jogo, tempo e resultado, por conta. Campo a mais é ignorado: nada que identifique a criança é guardado.
const GUARDAR_USO = 365 * DIA, MAX_USOS_DIA = 300, FINS = ['concluido', 'metade', 'livre'];
const inteiro = (n, max) => Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : null;
async function registrarUso(req, env, agora) {
  const db = env.BANCO, c = lerCookie(req, 'sonata');
  const { usos } = await req.json();
  const a = c && await db.prepare('SELECT responsavel FROM aparelhos WHERE ficha = ?').bind(await resumo(c)).first();
  if (!a) return erro(401, 'Entre na sua conta.');
  const bons = (Array.isArray(usos) ? usos.slice(0, 30) : []).filter(u => u && /^[0-9a-f-]{36}$/.test(u.chave)
    && typeof u.jogo === 'string' && /^\p{L}[\p{L}\p{N} ,?!:-]{1,59}$/u.test(u.jogo) && FINS.includes(u.fim)
    && u.inicio > agora - GUARDAR_USO && u.inicio < agora + DIA);
  if (!bons.length) return erro(400, 'Nada para registrar.');
  // a mesma partida pode chegar de novo com mais tempo: atualiza em vez de somar
  await db.batch([...bons.map(u => db.prepare(`INSERT INTO usos (chave, dono, jogo, inicio, segundos, fim, acertos, erros)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE (SELECT COUNT(*) FROM usos WHERE dono = ?2 AND inicio > ?9) < ${MAX_USOS_DIA}
      OR EXISTS (SELECT 1 FROM usos WHERE dono = ?2 AND chave = ?1)
    ON CONFLICT (dono, chave) DO UPDATE SET segundos = ?5, fim = ?6, acertos = ?7, erros = ?8 WHERE ?5 >= segundos`)
    .bind(u.chave, a.responsavel, u.jogo, Math.min(agora, Math.round(u.inicio)), inteiro(u.segundos, 6 * 3600) ?? 0, u.fim, inteiro(u.acertos, 999), inteiro(u.erros, 999), agora - DIA)),
    db.prepare('DELETE FROM usos WHERE inicio < ?').bind(agora - GUARDAR_USO)]);
  return json({ ok: true });
}

// ---------- reconhecimento de fala ----------
// O áudio passa pela memória, vira texto e some: nunca gravar no banco nem no registro de erros.
// Limites por dia (UTC, como a cota da Cloudflare). O total cabe na cota gratuita:
// 2.000 falas de até 6 s são 200 minutos, e a cota dá uns 214.
const FALAS_CONTA = 200, FALAS_TOTAL = 2000, FALA_BYTES = 44 + 6 * 32000;
const FALAS_TESTE = 400, DONO_TESTE = -(2 ** 40);   // o teste das 100 palavras, no painel, tem limite próprio
const MODELO_FALA = '@cf/openai/whisper-large-v3-turbo';
async function contarFala(db, dono, dia, max) {
  return !!await db.prepare(`INSERT INTO falas (dono, dia, vezes) VALUES (?1, ?2, 1)
    ON CONFLICT (dono, dia) DO UPDATE SET vezes = vezes + 1 WHERE vezes < ?3 RETURNING vezes`).bind(dono, dia, max).first();
}
// Só WAV de 16 kHz, mono, 16 bits: assim o tamanho do arquivo garante a duração.
function wavValido(b) {
  if (b.byteLength < 3244 || b.byteLength > FALA_BYTES) return false;
  const v = new DataView(b), t = i => v.getUint32(i);
  return t(0) === 0x52494646 && t(8) === 0x57415645 && t(12) === 0x666d7420 && t(36) === 0x64617461
    && v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1 && v.getUint32(24, true) === 16000 && v.getUint16(34, true) === 16;
}
async function reconhecerFala(req, env, agora) {
  const db = env.BANCO, c = lerCookie(req, 'sonata');
  const a = c && await db.prepare(`SELECT a.responsavel, r.bloqueado FROM aparelhos a LEFT JOIN responsaveis r ON r.id = a.responsavel
    WHERE a.ficha = ?`).bind(await resumo(c)).first();
  if (!a) return erro(401, 'Um adulto precisa entrar na conta de novo.');
  if (a.bloqueado) return erro(403, 'Esta conta está bloqueada. Fale com a Vitória pelo WhatsApp.');
  return await ouvirFala(req, env, agora, a.responsavel, FALAS_CONTA, 'Por hoje já falamos bastante! Um adulto pode confirmar sua fala.');
}
async function ouvirFala(req, env, agora, dono, maximo, cheio) {
  const db = env.BANCO, audio = await req.arrayBuffer();
  if (!wavValido(audio)) return erro(400, 'Não entendi a gravação. Tente de novo.');
  const dia = Math.floor(agora / DIA);
  if (!await contarFala(db, dono, dia, maximo) || !await contarFala(db, 0, dia, FALAS_TOTAL))
    return erro(429, cheio);
  await db.prepare('DELETE FROM falas WHERE dia < ?').bind(dia).run();
  const bytes = new Uint8Array(audio);
  let texto = '';
  for (let i = 0; i < bytes.length; i += 8190) texto += btoa(String.fromCharCode(...bytes.subarray(i, i + 8190)));   // múltiplo de 3: os pedaços se juntam
  try {
    const r = await env.AI.run(MODELO_FALA, { audio: texto, language: 'pt', condition_on_previous_text: false });
    return json({ texto: proprio(String(r?.text || '').trim().slice(0, 200)) });
  } catch (e) {
    console.error('reconhecimento de fala:', e?.name, String(e?.message).slice(0, 200));
    return erro(503, 'Não consegui escutar agora. Um adulto pode confirmar sua fala.');
  }
}

// Resultado de cada fala, por conta, para a profissional acompanhar. Sem áudio nem apelido: a criança é só um número.
// A escrita (modos monte e escreva) usa a mesma tabela: "entendido" é o que a criança escreveu.
// Do texto entendido ficam só as 3 primeiras palavras: uma frase solta poderia trazer algo pessoal.
const GUARDAR_FALA = 365 * DIA, MAX_RESPOSTAS_DIA = 400;
// O reconhecimento às vezes inventa palavrões e palavras de outra língua. Isso não vai para nenhuma tela.
const IMPROPRIO = /(?<!\p{L})(put[ao]s?|putaria|porra|caralho\p{L}*|bucetas?|xoxotas?|xerecas?|merdas?|bostas?|fod\p{L}+|cu|cuz\p{L}+|cacete|piroca|punheta|boquete|arrombad\p{L}+|vadias?|viad\p{L}+|bitch\p{L}*|(mother)?fuck\p{L}*|shit\p{L}*|ass|asshole\p{L}*|dick\p{L}*|cock|puss(y|ies)|cunt\p{L}*|sluts?|whores?|sex\p{L}*|porn\p{L}*|nigg\p{L}*|bastard\p{L}*)(?!\p{L})/iu;
const OUTRA_LINGUA = /(?![a-zà-âãäç-êíîó-õúü])\p{L}/iu;
const proprio = t => { const s = String(t || '').normalize('NFC'); return IMPROPRIO.test(s) || OUTRA_LINGUA.test(s) ? '(outra coisa)' : s; };
const curto = t => proprio(t).replace(/[^\p{L}\p{M}\p{N} ,.?!()-]/gu, ' ').trim().split(/\s+/).slice(0, 3).join(' ').slice(0, 40);
const RESULTADOS = { olhe: ['reconheceu', 'nao', 'adulto'], monte: ['sozinho', 'nao', 'ajuda'] };
RESULTADOS.escute = RESULTADOS.olhe; RESULTADOS.escreva = RESULTADOS.monte;
const MODOS_SQL = atividade => atividade === 'escrita' ? "('monte', 'escreva')" : "('olhe', 'escute')";
const numeroCrianca = n => Number.isInteger(n) && n >= 1 && n <= 12 ? n : 0;   // 0: sem número
async function registrarFala(req, env, agora) {
  const db = env.BANCO, c = lerCookie(req, 'sonata');
  const { falas } = await req.json();
  const a = c && await db.prepare('SELECT responsavel FROM aparelhos WHERE ficha = ?').bind(await resumo(c)).first();
  if (!a) return erro(401, 'Entre na sua conta.');
  const boas = (Array.isArray(falas) ? falas.slice(0, 30) : []).filter(f => f && /^[0-9a-f-]{36}$/.test(f.chave)
    && typeof f.palavra === 'string' && /^[\p{L}-]{1,30}$/u.test(f.palavra) && Object.hasOwn(RESULTADOS, f.modo)
    && RESULTADOS[f.modo].includes(f.resultado) && f.quando > agora - GUARDAR_FALA && f.quando < agora + DIA);
  if (!boas.length) return erro(400, 'Nada para registrar.');
  await db.batch([...boas.map(f => db.prepare(`INSERT INTO respostas_fala (chave, dono, quando, palavra, modo, resultado, entendido, crianca)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?9 WHERE (SELECT COUNT(*) FROM respostas_fala WHERE dono = ?2 AND quando > ?8) < ${MAX_RESPOSTAS_DIA}
    ON CONFLICT (dono, chave) DO NOTHING`)
    .bind(f.chave, a.responsavel, Math.min(agora, Math.round(f.quando)), f.palavra, f.modo, f.resultado, curto(f.entendido), agora - DIA, numeroCrianca(f.crianca))),
    db.prepare('DELETE FROM respostas_fala WHERE quando < ?').bind(agora - GUARDAR_FALA)]);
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
const LISTA = `SELECT r.*, (SELECT COUNT(*) FROM aparelhos a WHERE a.responsavel = r.id) AS aparelhos,
  EXISTS (SELECT 1 FROM contas c WHERE c.responsavel = r.id) AS conta, k.email, k.avisado_em
  FROM responsaveis r LEFT JOIN contatos k ON k.dono = r.id`;
const linha = (r, agora) => ({
  id: r.id, nome: r.nome, whatsapp: r.whatsapp, codigo: r.codigo, tipo: r.tipo,
  venceEm: r.vence_em, situacao: situacaoDe(r, agora), aparelhos: r.aparelhos, temConta: !!r.conta, email: r.email || '', avisadoEm: r.avisado_em,
});

// Tipo e validade de um cadastro novo; null se a opção não existe.
function cadastroDe(plano, agora) {
  if (plano === 'paciente') return { tipo: 'Paciente', vence: null };
  if (plano === 'teste') return { tipo: 'Teste', vence: vencimento(agora, DIAS_TESTE) };
  return Object.hasOwn(PLANOS, plano) ? { tipo: 'Assinante', vence: vencimento(agora, PLANOS[plano]) } : null;
}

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
  if (rota === 'fala/teste') return json({ ok: true });   // só confere a sessão
  if (rota === 'fala/ouvir') return await ouvirFala(req, env, agora, DONO_TESTE, FALAS_TESTE, 'O limite de falas de hoje acabou. O teste continua amanhã de onde parou.');
  if (rota === 'lista') {
    const { results } = await db.prepare(LISTA + ' ORDER BY r.nome COLLATE NOCASE').all();
    const pedidos = await db.prepare(`SELECT c.id, c.nome, c.whatsapp, c.plano, c.criado_em AS criadoEm, (SELECT email FROM contatos WHERE dono = -c.id) AS email,
      EXISTS (SELECT 1 FROM responsaveis r WHERE r.whatsapp = c.whatsapp) AS jaTem
      FROM contas c WHERE c.responsavel IS NULL ORDER BY c.criado_em`).all();
    return json({ responsaveis: results.map(r => linha(r, agora)), pedidos: pedidos.results.map(p => ({ ...p, jaTem: !!p.jaTem })) });
  }

  const corpo = await req.json();
  const devolver = async id => json({ responsavel: linha(await db.prepare(LISTA + ' WHERE r.id = ?').bind(id).first(), agora) });
  if (rota === 'cadastrar') {
    const { nome, whatsapp, problema } = lerDados(corpo);
    if (problema) return erro(400, problema);
    const email = limparEmail(corpo.email);
    if (corpo.email && !email) return erro(400, 'Confira o e-mail.');
    const cadastro = cadastroDe(corpo.plano, agora);
    if (!cadastro) return erro(400, 'Escolha o plano.');
    const id = await comCodigoNovo(nome, async codigo => (await db.prepare(
      'INSERT INTO responsaveis (nome, whatsapp, codigo, tipo, vence_em, criado_em) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
      .bind(nome, whatsapp, codigo, cadastro.tipo, cadastro.vence, agora).first()).id);
    if (email) await gravarEmail(db, id, email);
    return devolver(id);
  }
  if (rota === 'aprovar') {
    const c = await db.prepare('SELECT * FROM contas WHERE id = ? AND responsavel IS NULL').bind(Number(corpo.id) || 0).first();
    if (!c) return erro(409, 'Este pedido já foi resolvido.');
    // junta a conta ao cadastro e leva os aparelhos que já entraram, sem passar do limite
    const juntar = dono => [
      db.prepare(`UPDATE aparelhos SET responsavel = ${dono} WHERE ficha IN (SELECT ficha FROM aparelhos WHERE responsavel = -?1
        LIMIT MAX(0, ${MAX_APARELHOS} - (SELECT COUNT(*) FROM aparelhos WHERE responsavel = ${dono})))`).bind(c.id),
      db.prepare('DELETE FROM aparelhos WHERE responsavel = -?1').bind(c.id),
      db.prepare(`UPDATE OR IGNORE usos SET dono = ${dono} WHERE dono = -?1`).bind(c.id),
      db.prepare(`UPDATE OR IGNORE respostas_fala SET dono = ${dono} WHERE dono = -?1`).bind(c.id),
      db.prepare(`UPDATE OR REPLACE contatos SET dono = ${dono} WHERE dono = -?1`).bind(c.id),
    ];
    const DONO = '(SELECT responsavel FROM contas WHERE id = ?1)';
    if (corpo.plano === 'juntar') {
      const g = await db.batch([
        db.prepare(`UPDATE contas SET responsavel = (SELECT MAX(id) FROM responsaveis WHERE whatsapp = contas.whatsapp)
          WHERE id = ? AND responsavel IS NULL AND EXISTS (SELECT 1 FROM responsaveis WHERE whatsapp = contas.whatsapp)`).bind(c.id),
        ...juntar(DONO)]);
      if (!g[0].meta.changes) return erro(409, 'Este pedido já foi resolvido.');
    } else {
      const cadastro = cadastroDe(corpo.plano, agora);
      if (!cadastro) return erro(400, 'Escolha o plano.');
      // tudo num passo só: toque duplo não cria dois cadastros
      const g = await comCodigoNovo(c.nome, codigo => db.batch([
        db.prepare(`INSERT INTO responsaveis (nome, whatsapp, codigo, tipo, vence_em, criado_em)
          SELECT nome, whatsapp, ?1, ?2, ?3, ?4 FROM contas WHERE id = ?5 AND responsavel IS NULL`)
          .bind(codigo, cadastro.tipo, cadastro.vence, agora, c.id),
        db.prepare('UPDATE contas SET responsavel = (SELECT id FROM responsaveis WHERE codigo = ?1) WHERE id = ?2 AND responsavel IS NULL').bind(codigo, c.id),
        ...juntar(DONO)]));
      if (!g[0].meta.changes) return erro(409, 'Este pedido já foi resolvido.');
    }
    return devolver((await db.prepare('SELECT responsavel FROM contas WHERE id = ?').bind(c.id).first()).responsavel);
  }
  if (rota === 'gratuito') {
    await db.prepare(`UPDATE contas SET plano = 'gratuito' WHERE id = ? AND responsavel IS NULL`).bind(Number(corpo.id) || 0).run();
    return json({ ok: true });
  }
  if (rota === 'senha') {
    // id: cadastro aprovado; conta: conta que ainda não tem cadastro
    if (!chaveValida(corpo.senha)) return erro(400, 'Senha inválida.');
    const c = await db.prepare('SELECT * FROM contas WHERE whatsapp = ?1 AND (responsavel = ?2 OR (responsavel IS NULL AND id = ?3))')
      .bind(limparWhats(corpo.whatsapp), Number(corpo.id) || 0, Number(corpo.conta) || 0).first();
    if (!c) return erro(400, 'Este cadastro não tem conta com senha.');
    const { sal, senha } = await guardarSenha(corpo.senha);
    await db.batch([
      db.prepare('UPDATE contas SET sal = ?, senha = ? WHERE id = ?').bind(sal, senha, c.id),
      db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(c.responsavel ?? -c.id),   // quem estava dentro sai
    ]);
    return json({ ok: true });
  }
  if (rota === 'uso') {
    const desde = agora - (inteiro(corpo.dias, 365) || 30) * DIA;
    const { results } = await db.prepare(`SELECT u.dono, COALESCE(r.nome, c.nome) AS nome,
        CASE WHEN r.id IS NOT NULL THEN r.tipo WHEN c.plano = 'gratuito' THEN 'Gratuita' ELSE 'Esperando' END AS tipo,
        u.jogo, COUNT(*) AS vezes, SUM(u.segundos) AS segundos, SUM(u.fim = 'concluido') AS concluidos, SUM(u.fim = 'metade') AS metade,
        SUM(u.acertos) AS acertos, SUM(u.erros) AS erros, MAX(u.inicio) AS ultimo
      FROM usos u LEFT JOIN responsaveis r ON r.id = u.dono LEFT JOIN contas c ON c.id = -u.dono
      WHERE u.inicio >= ? AND (r.id IS NOT NULL OR c.id IS NOT NULL) GROUP BY u.dono, u.jogo`).bind(desde).all();
    return json({ linhas: results });
  }
  if (rota === 'fala') {
    const desde = agora - (inteiro(corpo.dias, 365) || 30) * DIA;
    const { results } = await db.prepare(`SELECT f.dono, f.crianca, COALESCE(r.nome, c.nome) AS nome, COALESCE(r.whatsapp, c.whatsapp) AS whatsapp, f.palavra, COUNT(*) AS vezes,
        SUM(f.resultado IN ('reconheceu', 'sozinho')) AS reconhecidas, SUM(f.resultado = 'nao') AS outras, SUM(f.resultado IN ('adulto', 'ajuda')) AS adulto,
        json_group_array(DISTINCT CASE WHEN f.resultado = 'nao' THEN f.entendido END) AS entendidos, MAX(f.quando) AS ultimo
      FROM respostas_fala f LEFT JOIN responsaveis r ON r.id = f.dono LEFT JOIN contas c ON c.id = -f.dono
      WHERE f.quando >= ? AND f.modo IN ${MODOS_SQL(corpo.atividade)} AND (r.id IS NOT NULL OR c.id IS NOT NULL) GROUP BY f.dono, f.crianca, f.palavra`).bind(desde).all();
    return json({ linhas: results.map(l => ({ ...l, entendidos: [...new Set(JSON.parse(l.entendidos).filter(t => t !== null).map(proprio))].slice(0, 8) })) });
  }
  if (rota === 'fala/apagar') {
    await db.prepare('DELETE FROM respostas_fala WHERE dono = ? AND crianca = ? AND modo IN ' + MODOS_SQL(corpo.atividade)).bind(Number(corpo.dono) || 0, numeroCrianca(corpo.crianca)).run();
    return json({ ok: true });
  }
  if (rota === 'recusar') {
    const id = Number(corpo.id) || 0;
    await db.batch([
      db.prepare('DELETE FROM contatos WHERE dono = (SELECT -id FROM contas WHERE id = ? AND responsavel IS NULL)').bind(id),
      db.prepare('DELETE FROM respostas_fala WHERE dono = (SELECT -id FROM contas WHERE id = ? AND responsavel IS NULL)').bind(id),
      db.prepare('DELETE FROM usos WHERE dono = (SELECT -id FROM contas WHERE id = ? AND responsavel IS NULL)').bind(id),
      db.prepare('DELETE FROM aparelhos WHERE responsavel = (SELECT -id FROM contas WHERE id = ? AND responsavel IS NULL)').bind(id),
      db.prepare('DELETE FROM contas WHERE id = ? AND responsavel IS NULL').bind(id),
    ]);
    return json({ ok: true });
  }

  const r = await db.prepare('SELECT * FROM responsaveis WHERE id = ?').bind(Number(corpo.id) || 0).first();
  if (!r) return erro(404, 'Cadastro não encontrado. Atualize a página.');
  if (rota === 'renovar') {
    if (!Object.hasOwn(PLANOS, corpo.plano)) return erro(400, 'Escolha 30 ou 365 dias.');
    if (r.tipo === 'Paciente') return erro(400, 'Paciente não tem prazo para renovar.');
    // soma ao prazo que ainda resta; se já venceu, conta de hoje. O filtro evita somar duas vezes num toque duplo.
    const novo = vencimento(Math.max(agora, r.vence_em), PLANOS[corpo.plano]);
    // quem estava no teste grátis passa a ser assinante
    const g = await db.prepare("UPDATE responsaveis SET vence_em = ?, tipo = 'Assinante' WHERE id = ? AND vence_em = ?").bind(novo, r.id, Number(corpo.venceEm)).run();
    if (!g.meta.changes) return erro(409, 'Este cadastro acabou de mudar. Confira a validade antes de renovar de novo.');
    await db.prepare('UPDATE contatos SET avisado_em = NULL WHERE dono = ?').bind(r.id).run();   // o próximo vencimento pede um aviso novo
  } else if (rota === 'bloquear') {
    await db.prepare('UPDATE responsaveis SET bloqueado = ? WHERE id = ?').bind(corpo.bloquear ? 1 : 0, r.id).run();
  } else if (rota === 'codigo') {
    await comCodigoNovo(r.nome, codigo => db.batch([
      db.prepare('UPDATE responsaveis SET codigo = ? WHERE id = ?').bind(codigo, r.id),
      db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id),
    ]));
  } else if (rota === 'aparelhos') {
    await db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id).run();
  } else if (rota === 'email') {
    const email = limparEmail(corpo.email);
    if (corpo.email && !email) return erro(400, 'Confira o e-mail.');
    await gravarEmail(db, r.id, email || null);
  } else if (rota === 'avisado') {
    await db.prepare('INSERT INTO contatos (dono, avisado_em) VALUES (?1, ?2) ON CONFLICT (dono) DO UPDATE SET avisado_em = ?2').bind(r.id, agora).run();
  } else if (rota === 'excluir') {
    await db.batch([
      db.prepare('DELETE FROM aparelhos WHERE responsavel = ?').bind(r.id),
      db.prepare('DELETE FROM usos WHERE dono = ?').bind(r.id),
      db.prepare('DELETE FROM respostas_fala WHERE dono = ?').bind(r.id),
      db.prepare('DELETE FROM contatos WHERE dono = ?').bind(r.id),
      db.prepare('DELETE FROM contas WHERE responsavel = ?').bind(r.id),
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
  if (!r) return erro(401, 'Entre na sua conta.');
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
      const leitura = rota === 'acesso' || rota === 'painel/lista', audio = rota === 'fala' || rota === 'painel/fala/ouvir';
      if (req.method !== (leitura ? 'GET' : 'POST')) return erro(405, 'Não permitido.');
      if (!leitura) {
        if (req.headers.get('Origin') !== origin) return erro(403, 'Pedido de outro site.');
        if (!(audio ? /^audio\/wav$/ : /^application\/json/).test(req.headers.get('Content-Type') || '')) return erro(415, 'Formato inválido.');
        if (Number(req.headers.get('Content-Length')) > (audio ? FALA_BYTES : rota === 'uso' || rota === 'fala/resposta' ? 16384 : 4096)) return erro(413, 'Pedido grande demais.');
      }
      await preparar(env.BANCO);
      if (rota === 'entrar') return await entrar(req, env, agora);
      if (rota === 'uso') return await registrarUso(req, env, agora);
      if (rota === 'fala') return await reconhecerFala(req, env, agora);
      if (rota === 'fala/resposta') return await registrarFala(req, env, agora);
      if (rota === 'conta/criar') return await criarConta(req, env, agora);
      if (rota === 'conta/plano') return await escolherPlano(req, env, agora);
      if (rota === 'conta/entrar') return await entrarConta(req, env, agora);
      if (rota === 'acesso') {
        const r = await donoDoAparelho(req, env.BANCO);
        if (r) return json(dadosAcesso(r, agora));
        const c = lerCookie(req, 'sonata');
        const conta = c && await env.BANCO.prepare('SELECT c.plano FROM aparelhos a JOIN contas c ON c.id = -a.responsavel WHERE a.ficha = ?').bind(await resumo(c)).first();
        return json({ situacao: conta ? situacaoConta(conta) : 'sem' });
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
