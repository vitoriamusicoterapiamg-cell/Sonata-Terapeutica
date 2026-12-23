// Testa o servidor de verdade (wrangler dev), com um banco novo a cada vez: npm run testar
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const PORTA = 8791, URL_ = `http://localhost:${PORTA}`, pasta = mkdtempSync(join(tmpdir(), 'sonata-'));
const wrangler = ['node_modules/wrangler/bin/wrangler.js'];
const srv = spawn('node', [...wrangler, 'dev', '--port', PORTA, '--persist-to', pasta, '--var', 'PAINEL_LOGIN:vitoria', '--var', 'PAINEL_SENHA:senha-de-teste-123'],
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
    for (const u of ['/pago/jogos.js', '/pago/castelo.js', '/pago/castelo.telas.html', '/pago/castelo.telas', '/PAGO/jogos.js', '/pago//jogos.js', '/%70ago/jogos.js', '/pago%2Fjogos.js']) {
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
  await teste('criar conta: vira pedido, e só a aprovação gera código', async () => {
    const pedido = (mais, op) => pedir('/api/pedir', { corpo: { nome: 'Ana Maria de Souza', whatsapp: '(31) 90000-0001', plano: 'mensal', ...mais }, ...op });
    const lista = async () => (await P('lista')).j;
    const antes = (await lista()).responsaveis.length;
    const r = await pedido(); assert.equal(r.status, 200); assert.equal(r.cookie, undefined); assert.deepEqual(r.j, { ok: true });
    await pedido({ plano: 'anual' });
    let l = await lista(); assert.equal(l.pedidos.length, 1, 'mesmo WhatsApp não duplica'); assert.equal(l.pedidos[0].plano, 'anual');
    assert.equal(l.responsaveis.length, antes, 'pedido não libera nada');
    assert.equal((await pedido({ nome: '' })).status, 400); assert.equal((await pedido({ whatsapp: '12' })).status, 400); assert.equal((await pedido({ plano: 'gratis' })).status, 400);
    assert.equal((await pedido({}, { origem: 'https://outro.com' })).status, 403);
    assert.equal((await pedir('/api/painel/aprovar', { corpo: { id: l.pedidos[0].id, plano: 'anual' } })).status, 401);
    const a = await Promise.all([1, 2].map(() => P('aprovar', { id: l.pedidos[0].id, plano: 'mensal' })));
    assert.deepEqual(a.map(x => x.status).sort(), [200, 409], 'toque duplo cria um só');
    const p = a.find(x => x.status === 200).j.responsavel; assert.match(p.codigo, /^AMS-\d{4}$/); assert(dias(p.venceEm) < 31);
    assert.equal((await entrar(p.codigo)).status, 200);
    l = await lista(); assert.equal(l.pedidos.length, 0); assert.equal(l.responsaveis.length, antes + 1);
    await pedido(); l = await lista(); assert.equal(l.pedidos[0].jaTem, true);
    await P('recusar', { id: l.pedidos[0].id }); assert.equal((await lista()).pedidos.length, 0);
    ip++; const muitos = []; for (let i = 0; i < 7; i++) muitos.push((await pedido({ whatsapp: '3190000100' + i })).status);
    assert.deepEqual(muitos, [200, 200, 200, 200, 200, 429, 429]);
  });
  await teste('sair do painel encerra a sessão', async () => {
    await P('sair', {}); assert.equal((await P('lista')).status, 401);
  });
  console.log(`\n${feitos} testes passaram`);
} catch (e) { console.error('\nFALHOU:', e); process.exitCode = 1; }
finally { try { process.kill(-srv.pid); } catch {} setTimeout(() => { rmSync(pasta, { recursive: true, force: true }); process.exit(); }, 500); }
