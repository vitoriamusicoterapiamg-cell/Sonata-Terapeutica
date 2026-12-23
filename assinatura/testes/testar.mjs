// Testa o servidor de verdade (wrangler dev), com um banco novo a cada vez: npm run testar
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const PORTA = 8791, URL_ = `http://localhost:${PORTA}`, pasta = mkdtempSync(join(tmpdir(), 'sonata-'));
const wrangler = ['node_modules/wrangler/bin/wrangler.js'];
const srv = spawn('node', [...wrangler, 'dev', 'testes/servidor-com-voz-falsa.js', '--local', '--port', PORTA, '--persist-to', pasta, '--var', 'PAINEL_LOGIN:vitoria', '--var', 'PAINEL_SENHA:senha-de-teste-123'],
  { env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const sql = c => execFileSync('node', [...wrangler, 'd1', 'execute', 'BANCO', '--local', '--persist-to', pasta, '--command', c], { stdio: 'pipe' });

let ip = 1;
async function pedir(caminho, { corpo, cookie, origem = URL_, rede = '10.0.0.' + ip, metodo } = {}) {
  const r = await fetch(URL_ + caminho, { method: metodo || (corpo ? 'POST' : 'GET'), redirect: 'manual',
    headers: { 'CF-Connecting-IP': rede, ...(corpo && { 'Content-Type': 'application/json', Origin: origem }), ...(cookie && { Cookie: cookie }) },
    body: corpo && JSON.stringify(corpo) });
  const texto = await r.text(); let j = {}; try { j = JSON.parse(texto); } catch {}
  return { status: r.status, j, texto, cookie: r.headers.get('set-cookie')?.split(';')[0], bruto: r.headers.get('set-cookie') };
}
let feitos = 0;
const teste = async (nome, f) => { ip++; await f(); feitos++; console.log('ok  ' + nome); };

try {
  for (let i = 0; ; i++) { try { await fetch(URL_ + '/api/acesso'); break; } catch { if (i > 60) throw new Error('servidor não abriu\n' + log); await new Promise(r => setTimeout(r, 500)); } }
  let adm;
  const P = (rota, corpo) => pedir('/api/painel/' + rota, { corpo, cookie: adm });
  const nova = async (plano = 'mensal', nome = 'Vitória Alves de Castro Costa') => (await P('cadastrar', { nome, whatsapp: '(31) 98111-9454', plano })).j.responsavel;
  const entrar = (codigo, mais) => pedir('/api/entrar', { corpo: { codigo }, ...mais });
  const dias = ms => (ms - Date.now()) / 864e5;

  await teste('jogos pagos fechados sem código, por qualquer endereço', async () => {
    for (const u of ['/pago/jogos.js', '/pago/escrita.js', '/pago/castelo.js', '/pago/castelo.telas.html', '/pago/castelo.telas', '/PAGO/jogos.js', '/pago//jogos.js', '/%70ago/jogos.js', '/pago%2Fjogos.js']) {
      let r = await pedir(u);
      assert.notEqual(r.status, 200, u); assert(!r.texto.includes('function start'), u);
      const seguido = await fetch(URL_ + u); assert(!seguido.ok, 'seguindo ' + u);
    }
    const aberto = (await pedir('/')).texto;
    assert(!/function (startCastelo|startMaze|startComplete)\b/.test(aberto) && aberto.includes('function startBingo'));
  });
  await teste('painel fechado sem senha; senha errada 5 vezes faz esperar', async () => {
    assert.equal((await P('lista')).status, 401);
    assert.equal((await P('cadastrar', { nome: 'X Y', whatsapp: '31999999999', plano: 'mensal' })).status, 401);
    for (let i = 0; i < 5; i++) assert.equal((await P('entrar', { login: 'vitoria', senha: 'errada' })).status, 401);
    assert.equal((await P('entrar', { login: 'vitoria', senha: 'senha-de-teste-123' })).status, 429);
  });
  await teste('login do painel', async () => {
    const r = await P('entrar', { login: ' Vitoria ', senha: 'senha-de-teste-123' });
    assert.equal(r.status, 200); assert.match(r.bruto, /HttpOnly; Secure; SameSite=Strict/); adm = r.cookie;
  });
  await teste('pedido vindo de outro site é recusado', async () => {
    assert.equal((await pedir('/api/painel/cadastrar', { corpo: { nome: 'A B', whatsapp: '31999999999', plano: 'mensal' }, cookie: adm, origem: 'https://outro.com' })).status, 403);
  });
  await teste('código com iniciais + 4 números e validades', async () => {
    const m = await nova(), a = await nova('anual'), p = await nova('paciente');
    assert.match(m.codigo, /^VACC-\d{4}$/); assert.equal(m.tipo, 'Assinante');
    assert(dias(m.venceEm) >= 30 && dias(m.venceEm) < 31, dias(m.venceEm)); assert(dias(a.venceEm) >= 365 && dias(a.venceEm) < 366);
    assert.equal(p.venceEm, null); assert.equal(p.tipo, 'Paciente');
    assert.equal((await P('cadastrar', { nome: 'A', whatsapp: '123', plano: 'mensal' })).status, 400);
    assert.equal((await P('cadastrar', { nome: 'A', whatsapp: '31999999999', plano: 'toString' })).status, 400);
  });
  await teste('entra com o código, abre os jogos, no máximo 2 aparelhos', async () => {
    const m = await nova();
    const um = await entrar(m.codigo.toLowerCase().replace('-', ' ')); assert.equal(um.status, 200);
    assert.equal((await pedir('/pago/jogos.js', { cookie: um.cookie })).status, 200);
    assert.equal((await pedir('/pago/castelo.telas.html', { cookie: um.cookie })).status < 400, true);
    const deNovo = await entrar(m.codigo, { cookie: um.cookie }); assert.equal(deNovo.status, 200); assert.equal(deNovo.cookie, undefined);
    const juntos = await Promise.all([1, 2, 3, 4].map(() => entrar(m.codigo)));
    assert.equal(juntos.filter(r => r.status === 200).length, 1, 'só cabe mais um');
    assert.match((await entrar(m.codigo)).j.mensagem, /2 aparelhos/);
    await P('aparelhos', { id: m.id });
    assert.equal((await pedir('/pago/jogos.js', { cookie: um.cookie })).status, 401);
    assert.equal((await entrar(m.codigo)).status, 200);
  });
  await teste('5 códigos errados fazem esperar, mesmo tudo ao mesmo tempo', async () => {
    const m = await nova();
    const r = await Promise.all(Array.from({ length: 30 }, () => entrar('ZZZZ-0000')));
    assert(r.filter(x => x.status === 401).length <= 5);
    assert.equal((await entrar(m.codigo)).status, 429);
    assert.equal((await entrar(m.codigo, { rede: '10.9.9.9' })).status, 200, 'outra rede continua entrando');
  });
  await teste('bloquear, desbloquear, gerar novo código e excluir', async () => {
    const m = await nova(), c = (await entrar(m.codigo)).cookie;
    const abre = async () => (await pedir('/pago/jogos.js', { cookie: c })).status;
    await P('bloquear', { id: m.id, bloquear: true }); assert.equal(await abre(), 403); assert.equal((await entrar(m.codigo)).status, 403);
    await P('bloquear', { id: m.id, bloquear: false }); assert.equal(await abre(), 200);
    const n = (await P('codigo', { id: m.id })).j.responsavel; assert.notEqual(n.codigo, m.codigo);
    assert.equal(await abre(), 401); assert.equal((await entrar(m.codigo)).status, 401); assert.equal((await entrar(n.codigo)).status, 200);
    await P('excluir', { id: m.id }); assert.equal((await entrar(n.codigo)).status, 401);
  });
  await teste('teste grátis: abre tudo por 7 dias, vence sozinho e vira assinatura na mesma conta', async () => {
    const t = await nova('teste'), c = (await entrar(t.codigo)).cookie, abre = async () => (await pedir('/pago/jogos.js', { cookie: c })).status;
    assert.equal(t.tipo, 'Teste'); assert(dias(t.venceEm) >= 7 && dias(t.venceEm) < 8, dias(t.venceEm));
    assert.equal(await abre(), 200); assert.equal((await pedir('/api/acesso', { cookie: c })).j.teste, true);
    await P('avisado', { id: t.id });
    sql(`UPDATE responsaveis SET vence_em = 1000 WHERE id = ${t.id}`);
    assert.equal(await abre(), 403); assert.match((await entrar(t.codigo)).j.mensagem, /teste grátis terminou/);
    const a = (await pedir('/api/acesso', { cookie: c })).j; assert.equal(a.situacao, 'vencido'); assert.equal(a.teste, true);
    const d = (await P('renovar', { id: t.id, plano: 'mensal', venceEm: 1000 })).j.responsavel;
    assert.equal(d.tipo, 'Assinante'); assert.equal(d.avisadoEm, null); assert(dias(d.venceEm) >= 30 && dias(d.venceEm) < 31);
    assert.equal(await abre(), 200); assert.equal((await pedir('/api/acesso', { cookie: c })).j.teste, false);
    // a família não consegue pedir o teste sozinha, e ele não serve para renovar
    assert.equal((await P('renovar', { id: t.id, plano: 'teste', venceEm: d.venceEm })).status, 400);
    assert.equal((await pedir('/api/conta/criar', { corpo: { nome: 'Bia Lima', whatsapp: '31988887777', email: 'bia@exemplo.com', plano: 'teste', senha: 'ab'.repeat(32) } })).status, 400);
  });
  await teste('vence sozinho; renovar soma os dias e não duplica em toque duplo', async () => {
    const m = await nova(), c = (await entrar(m.codigo)).cookie;
    const r = await Promise.all([1, 2].map(() => P('renovar', { id: m.id, plano: 'mensal', venceEm: m.venceEm })));
    assert.deepEqual(r.map(x => x.status).sort(), [200, 409]);
    const v = r.find(x => x.status === 200).j.responsavel.venceEm; assert.equal(Math.round((v - m.venceEm) / 864e5), 30);
    sql(`UPDATE responsaveis SET vence_em = 1000 WHERE id = ${m.id}`);
    assert.equal((await pedir('/pago/jogos.js', { cookie: c })).status, 403);
    assert.equal((await pedir('/api/acesso', { cookie: c })).j.situacao, 'vencido');
    assert.equal((await entrar(m.codigo)).j.situacao, 'vencido');
    const d = (await P('renovar', { id: m.id, plano: 'anual', venceEm: 1000 })).j.responsavel; assert(dias(d.venceEm) >= 365 && dias(d.venceEm) < 366);
    assert.equal((await pedir('/pago/jogos.js', { cookie: c })).status, 200, 'o aparelho volta sem digitar de novo');
  });
  await teste('conta com senha: nasce esperando e só a aprovação abre os jogos', async () => {
    const senha = 'ab'.repeat(32), whats = '31900000001';
    const criar = (mais, op) => { ip++; return pedir('/api/conta/criar', { corpo: { nome: 'Ana Maria de Souza', whatsapp: '(31) 90000-0001', plano: 'mensal', email: 'ana@exemplo.com', senha, ...mais }, ...op }); };
    const entra = (mais, op) => pedir('/api/conta/entrar', { corpo: { whatsapp: whats, senha, ...mais }, ...op });
    const lista = async () => (await P('lista')).j, abre = async cookie => (await pedir('/pago/jogos.js', { cookie })).status;
    const situacao = async cookie => (await pedir('/api/acesso', { cookie })).j.situacao;
    const antes = (await lista()).responsaveis.length;
    const a = await criar(); assert.equal(a.status, 200); assert.equal(a.j.situacao, 'aguardando');
    assert.equal(await situacao(a.cookie), 'aguardando'); assert.equal(await abre(a.cookie), 401, 'esperando não abre jogo pago');
    assert.equal((await criar({ senha: 'cd'.repeat(32) })).status, 409, 'não troca a senha de quem já tem conta');
    for (const mais of [{ nome: '' }, { whatsapp: '12' }, { plano: 'paciente' }, { senha: 'curta' }, { email: '' }, { email: 'a@b' }, { email: 'x@y.com?bcc=z@w.com' }]) assert.equal((await criar(mais)).status, 400);
    assert.equal((await criar({}, { origem: 'https://outro.com' })).status, 403);
    ip++; const b = await entra({ whatsapp: '+55 31 90000-0001' }); assert.equal(b.j.situacao, 'aguardando');
    assert.equal((await entra()).status, 403, 'terceiro aparelho');
    let l = await lista(); assert.equal(l.pedidos.length, 1); assert.equal(l.responsaveis.length, antes); assert(!JSON.stringify(l).includes(senha));
    assert.equal((await pedir('/api/painel/aprovar', { corpo: { id: l.pedidos[0].id, plano: 'mensal' } })).status, 401);
    const ap = await Promise.all([1, 2].map(() => P('aprovar', { id: l.pedidos[0].id, plano: 'mensal' })));
    assert.deepEqual(ap.map(x => x.status).sort(), [200, 409], 'toque duplo cria um só');
    const p = ap.find(x => x.status === 200).j.responsavel; assert.equal(p.email, 'ana@exemplo.com', 'o e-mail acompanha a aprovação');
    assert.equal((await P('email', { id: p.id, email: 'nova@exemplo.com' })).j.responsavel.email, 'nova@exemplo.com'); assert.equal((await P('email', { id: p.id, email: 'x' })).status, 400);
    const av = (await P('avisado', { id: p.id })).j.responsavel; assert(av.avisadoEm > 0); assert.equal(av.email, 'nova@exemplo.com');
    assert.equal(p.temConta, true); assert.equal(p.aparelhos, 2); assert(dias(p.venceEm) < 31);
    assert.equal(await abre(a.cookie), 200, 'abre sem entrar de novo'); assert.equal(await abre(b.cookie), 200);
    l = await lista(); assert.equal(l.pedidos.length, 0); assert.equal(l.responsaveis.length, antes + 1);
    // gratuita: entra na hora, jogo pago continua fechado; depois pode pedir um plano
    const g = await criar({ whatsapp: '31900000004', plano: 'gratuito' }); assert.equal(g.j.situacao, 'gratis'); assert.equal(await situacao(g.cookie), 'gratis'); assert.equal(await abre(g.cookie), 401);
    const plano = (plano, cookie) => pedir('/api/conta/plano', { corpo: { plano }, cookie });
    assert.equal((await plano('gratuito', g.cookie)).status, 400); assert.equal((await plano('anual')).status, 401); assert.equal((await plano('anual', a.cookie)).status, 401);
    assert.equal((await plano('anual', g.cookie)).j.situacao, 'aguardando'); assert.equal(await abre(g.cookie), 401);
    const gid = (await lista()).pedidos[0].id; await P('gratuito', { id: gid }); assert.equal(await situacao(g.cookie), 'gratis');
    assert.equal((await P('senha', { conta: gid, whatsapp: '31900000004', senha: 'ef'.repeat(32) })).status, 200); assert.equal(await situacao(g.cookie), 'sem');
    await P('recusar', { id: gid });
    // senha nova derruba quem estava dentro
    const outra = 'ef'.repeat(32); assert.equal((await P('senha', { id: p.id, whatsapp: whats, senha: outra })).status, 200);
    assert.equal(await abre(a.cookie), 401); assert.equal((await entra()).status, 401);
    const c = await entra({ senha: outra }); assert.equal(c.j.situacao, 'ativo'); assert.equal(await abre(c.cookie), 200);
    await P('bloquear', { id: p.id, bloquear: true }); assert.equal((await entra({ senha: outra })).status, 403); assert.equal(await abre(c.cookie), 403);
    await P('excluir', { id: p.id }); assert.equal(await abre(c.cookie), 401); assert.equal((await entra({ senha: outra })).status, 401);
  });
  await teste('conta: juntar a cadastro que já existe, recusar e limites de erro', async () => {
    const senha = '12'.repeat(32), criar = whatsapp => pedir('/api/conta/criar', { corpo: { nome: 'Bia Lima', whatsapp, email: 'bia@exemplo.com', plano: 'anual', senha } });
    const entra = (whatsapp, s) => pedir('/api/conta/entrar', { corpo: { whatsapp, senha: s } });
    const velho = (await P('cadastrar', { nome: 'Bia Lima', whatsapp: '31900000002', plano: 'mensal' })).j.responsavel;
    ip++; await entrar(velho.codigo); ip++; const a = await criar('31900000002'); const b = await entra('31900000002', senha); assert.equal(b.status, 200);
    let l = (await P('lista')).j; assert.equal(l.pedidos[0].jaTem, true);
    const j = (await P('aprovar', { id: l.pedidos[0].id, plano: 'juntar' })).j.responsavel;
    assert.equal(j.id, velho.id); assert.equal(j.venceEm, velho.venceEm); assert.equal(j.aparelhos, 2, 'não passa de 2 aparelhos');
    const c = await criar('31900000003'); l = (await P('lista')).j; await P('recusar', { id: l.pedidos[0].id });
    assert.equal((await P('lista')).j.pedidos.length, 0); assert.equal((await pedir('/api/acesso', { cookie: c.cookie })).j.situacao, 'sem');
    ip++; const erros = await Promise.all(Array.from({ length: 8 }, () => entra('31900000002', '00'.repeat(32))));
    assert.equal(erros.filter(x => x.status === 401).length, 5); assert.equal(erros.filter(x => x.status === 429).length, 3);
    // mudando de rede a cada tentativa, a própria conta também fecha
    const st = []; for (let i = 0; i < 18; i++) { ip++; st.push((await entra('31900000002', '00'.repeat(32))).status); }
    assert.equal(st.at(-1), 429); ip++; assert.equal((await entra('31900000009', senha)).status, 401);
    ip++; const novas = []; for (let i = 0; i < 6; i++) novas.push((await criar('3190000100' + i)).status); assert.deepEqual(novas, [200, 200, 200, 200, 200, 429]);
  });
  await teste('registro de uso: por conta, sem apelido, acompanha a aprovação e some com a conta', async () => {
    ip++; const senha = '34'.repeat(32);
    const { cookie } = await pedir('/api/conta/criar', { corpo: { nome: 'Uso Teste', whatsapp: '31900000050', email: 'uso@exemplo.com', plano: 'mensal', senha } });
    const chave = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), agora = Date.now();
    const uso = (n, mais) => ({ chave: chave(n), jogo: 'Qual é Diferente?', inicio: agora - 60000, segundos: 60, fim: 'metade', acertos: 2, erros: 1, ...mais });
    const manda = (usos, c = cookie) => pedir('/api/uso', { corpo: { usos }, cookie: c });
    const ver = async () => (await P('uso', { dias: 30 })).j.linhas.filter(l => l.nome === 'Uso Teste');
    assert.equal((await manda([uso(1)], null)).status, 401);
    assert.equal((await pedir('/api/painel/uso', { corpo: { dias: 30 } })).status, 401);
    assert.equal((await manda([uso(1, { apelido: 'Fulaninho' })])).status, 200);
    await manda([uso(1, { segundos: 120, fim: 'concluido', acertos: 8, erros: 2 })]);   // a mesma partida, mais tarde
    await manda([uso(1, { segundos: 30 })]);                                             // atrasada: não volta o tempo
    await manda([uso(2, { jogo: 'Pinte o Som', fim: 'livre', acertos: null, erros: null })]);
    for (const ruim of [{ jogo: '=HIPERLINK(1)' }, { fim: 'x' }, { chave: 'x' }, { inicio: 0 }]) assert.equal((await manda([uso(3, ruim)])).status, 400);
    let l = await ver(); assert.equal(l.length, 2); assert(!JSON.stringify(l).includes('Fulaninho'));
    const q = l.find(x => x.jogo === 'Qual é Diferente?'); assert.deepEqual([q.vezes, q.segundos, q.concluidos, q.metade, q.acertos, q.erros, q.tipo], [1, 120, 1, 0, 8, 2, 'Esperando']);
    const pedido = (await P('lista')).j.pedidos.find(p => p.nome === 'Uso Teste');
    const r = (await P('aprovar', { id: pedido.id, plano: 'mensal' })).j.responsavel;
    l = await ver(); assert.equal(l.length, 2, 'o uso acompanha a conta aprovada'); assert.equal(l[0].tipo, 'Assinante');
    await P('excluir', { id: r.id }); assert.equal((await ver()).length, 0);
  });
  await teste('fala: só com conta, só WAV curto, com limite por dia e sem guardar nada', async () => {
    ip++; const { cookie } = await pedir('/api/conta/criar', { corpo: { nome: 'Fala Teste', whatsapp: '31900000060', plano: 'gratuito', senha: '56'.repeat(32) } });
    const wav = (segundos, { taxa = 16000, marca = 0 } = {}) => {
      const b = Buffer.alloc(44 + segundos * 32000); b.write('RIFF', 0); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
      b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeInt16LE(marca, 44); return b;
    };
    const fala = async (corpo, { c = cookie, tipo = 'audio/wav', origem = URL_ } = {}) => {
      const r = await fetch(URL_ + '/api/fala', { method: 'POST', headers: { 'Content-Type': tipo, Origin: origem, ...(c && { Cookie: c }) }, body: corpo });
      return { status: r.status, j: await r.json() };
    };
    const certa = await fala(wav(1)); assert.equal(certa.status, 200); assert.deepEqual(certa.j, { texto: 'pt 32044' }, 'o áudio chega inteiro ao reconhecimento');
    assert.equal((await fala(wav(6))).status, 200, 'seis segundos cabem');
    assert.equal((await fala(wav(1), { c: null })).status, 401);
    assert.equal((await fala(wav(1), { origem: 'https://outro.com' })).status, 403);
    assert.equal((await fala(wav(1), { tipo: 'text/plain' })).status, 415);
    assert.equal((await fala(wav(7))).status, 413);
    assert.equal((await fala(wav(1, { taxa: 8000 }))).status, 400); assert.equal((await fala(Buffer.alloc(9000))).status, 400);
    const falha = await fala(wav(1, { marca: 99 })); assert.equal(falha.status, 503); assert(!JSON.stringify(falha.j).includes('falsa'));
    // o teste das 100 palavras só abre com a sessão do painel e não gasta o limite da família
    const teste100 = c => fetch(URL_ + '/api/painel/fala/ouvir', { method: 'POST', headers: { 'Content-Type': 'audio/wav', Origin: URL_, Cookie: c }, body: wav(1) });
    assert.equal((await teste100(cookie)).status, 401); assert.equal((await pedir('/api/painel/fala/teste', { corpo: {}, cookie })).status, 401);
    const doPainel = await teste100(adm); assert.equal(doPainel.status, 200); assert.deepEqual(await doPainel.json(), { texto: 'pt 32044' }); assert.equal((await P('fala/teste', {})).status, 200);
    sql('UPDATE falas SET vezes = 400 WHERE dono < -1000000'); assert.equal((await teste100(adm)).status, 429); assert.equal((await fala(wav(1))).status, 200);
    sql('UPDATE falas SET vezes = 199 WHERE dono <> 0');
    const juntas = await Promise.all([1, 2, 3].map(() => fala(wav(1)))); assert.deepEqual(juntas.map(x => x.status).sort(), [200, 429, 429]);
    sql('UPDATE falas SET vezes = 1 WHERE dono <> 0'); sql('UPDATE falas SET vezes = 2000 WHERE dono = 0'); assert.equal((await fala(wav(1))).status, 429, 'limite de todas as contas');
  });
  await teste('respostas da fala: só no painel, sem nada a mais, e somem com a conta', async () => {
    ip++; const { cookie } = await pedir('/api/conta/criar', { corpo: { nome: 'Resposta Teste', whatsapp: '31900000070', email: 'fala@exemplo.com', plano: 'mensal', senha: '78'.repeat(32) } });
    const fala = (n, mais) => ({ chave: '00000000-0000-4000-9000-' + String(n).padStart(12, '0'), quando: Date.now(), palavra: 'chave', modo: 'olhe', resultado: 'nao', entendido: 'Chaves.', ...mais });
    const manda = (falas, c = cookie) => pedir('/api/fala/resposta', { corpo: { falas }, cookie: c });
    const ver = async () => (await P('fala', { dias: 30 })).j.linhas.filter(l => l.nome === 'Resposta Teste');
    assert.equal((await manda([fala(1)], null)).status, 401);
    for (const rota of ['fala', 'fala/apagar']) assert.equal((await pedir('/api/painel/' + rota, { corpo: { dias: 30 }, cookie })).status, 401, 'a família não lê as respostas');
    assert.equal((await manda([fala(1, { apelido: 'Fulaninho' }), fala(2, { entendido: 'meu nome é Joãozinho Silva' }), fala(3, { crianca: 2, palavra: 'arco-íris', resultado: 'reconheceu', entendido: 'Arco-íris.' }), fala(4, { resultado: 'adulto', entendido: '' })])).status, 200);
    await manda([fala(1)]);   // repetida: não conta duas vezes
    for (const ruim of [{ palavra: '=1+1' }, { modo: 'x' }, { resultado: 'x' }, { quando: 0 }, { chave: 'x' }]) assert.equal((await manda([fala(9, ruim)])).status, 400);
    let l = await ver(); assert.equal(l.length, 2); assert(!/Fulaninho|Joãozinho/.test(JSON.stringify(l)));
    const q = l.find(x => x.palavra === 'chave'); assert.deepEqual([q.vezes, q.reconhecidas, q.outras, q.adulto, q.entendidos.sort()], [3, 0, 2, 1, ['Chaves.', 'meu nome é']]);
    await manda([fala(6, { crianca: 3, entendido: 'Sob, bitch.' }), fala(7, { crianca: 3, entendido: 'E við þeim.' }), fala(8, { crianca: 3, entendido: 'O cuco, à força.' })]);
    assert.deepEqual((await ver()).find(x => x.crianca === 3).entendidos.sort(), ['(outra coisa)', 'O cuco, à'], 'palavrão e outra língua não aparecem');
    sql("UPDATE respostas_fala SET entendido = 'Bitch.' WHERE crianca = 3"); assert.deepEqual((await ver()).find(x => x.crianca === 3).entendidos, ['(outra coisa)'], 'nem o que já estava guardado');
    await P('fala/apagar', { dono: l[0].dono, crianca: 3 });
    assert.deepEqual([q.crianca, l.find(x => x !== q).crianca], [0, 2]);
    const pedido = (await P('lista')).j.pedidos.find(p => p.nome === 'Resposta Teste'), r = (await P('aprovar', { id: pedido.id, plano: 'mensal' })).j.responsavel;
    l = await ver(); assert.equal(l.length, 2, 'as respostas acompanham a conta aprovada');
    await P('fala/apagar', { dono: l[0].dono, crianca: 2 }); assert.deepEqual((await ver()).map(x => x.crianca), [0], 'apaga só uma criança'); await P('fala/apagar', { dono: l[0].dono, crianca: 0 }); assert.equal((await ver()).length, 0);
    await manda([fala(5)]); assert.equal((await ver()).length, 1); await P('excluir', { id: r.id });
    assert(!/sobrou/.test(String(sql("SELECT 'so' || 'brou' AS r FROM respostas_fala"))), 'excluir a conta apaga as respostas');
  });
  await teste('respostas da escrita: separadas das de fala no painel', async () => {
    ip++; const { cookie } = await pedir('/api/conta/criar', { corpo: { nome: 'Escrita Teste', whatsapp: '31900000071', plano: 'gratuito', senha: '79'.repeat(32) } });
    let n = 0; const manda = r => pedir('/api/fala/resposta', { corpo: { falas: [{ chave: '00000000-0000-4000-a000-' + String(++n).padStart(12, '0'), quando: Date.now(), palavra: 'gato', crianca: 1, entendido: 'GAOT', ...r }] }, cookie });
    const ver = async atividade => (await P('fala', { dias: 30, atividade })).j.linhas.filter(l => l.nome === 'Escrita Teste');
    for (const r of [{ modo: 'monte', resultado: 'nao' }, { modo: 'monte', resultado: 'ajuda' }, { modo: 'escreva', resultado: 'sozinho' }, { modo: 'olhe', resultado: 'reconheceu' }]) assert.equal((await manda(r)).status, 200);
    for (const r of [{ modo: 'monte', resultado: 'reconheceu' }, { modo: 'olhe', resultado: 'sozinho' }, { modo: 'constructor', resultado: 'nao' }]) assert.equal((await manda(r)).status, 400);
    const [e] = await ver('escrita'), [f] = await ver();
    assert.deepEqual([e.vezes, e.reconhecidas, e.outras, e.adulto, e.entendidos], [3, 1, 1, 1, ['GAOT']]); assert.deepEqual([f.vezes, f.reconhecidas], [1, 1]);
    await P('fala/apagar', { dono: e.dono, crianca: 1, atividade: 'escrita' }); assert.equal((await ver('escrita')).length, 0); assert.equal((await ver('fala')).length, 1, 'apagar a escrita não apaga a fala');
  });
  await teste('sair do painel encerra a sessão', async () => {
    await P('sair', {}); assert.equal((await P('lista')).status, 401);
  });
  console.log(`\n${feitos} testes passaram`);
} catch (e) { console.error('\nFALHOU:', e); process.exitCode = 1; }
finally { try { process.kill(-srv.pid); } catch {} setTimeout(() => { rmSync(pasta, { recursive: true, force: true }); process.exit(); }, 500); }
