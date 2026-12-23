// Testa "Fale com a Tia Vitória" em tela de celular, com um microfone de mentira (um apito com pausas).
//   npm run local   (com .dev.vars)   e depois   node testes/fala.cjs [pasta das fotos]
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const URL_ = process.env.SITE || 'http://localhost:8787', fotos = process.argv[2];
// 1 s de silêncio, 0,8 s de som, 4 s de silêncio
const TAXA = 48000, som = Buffer.alloc(44 + TAXA * 2 * 5.8);
som.write('RIFF', 0); som.writeUInt32LE(som.length - 8, 4); som.write('WAVEfmt ', 8); som.writeUInt32LE(16, 16); som.writeUInt16LE(1, 20); som.writeUInt16LE(1, 22);
som.writeUInt32LE(TAXA, 24); som.writeUInt32LE(TAXA * 2, 28); som.writeUInt16LE(2, 32); som.writeUInt16LE(16, 34); som.write('data', 36); som.writeUInt32LE(som.length - 44, 40);
for (let i = TAXA; i < TAXA * 1.8; i++) som.writeInt16LE(Math.sin(i * 2 * Math.PI * 440 / TAXA) * 12000, 44 + i * 2);
const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fala-')), 'mic.wav'); fs.writeFileSync(arquivo, som);

(async () => {
  const abrir = async (permitir, args = []) => {
    const nav = await chromium.launch({ channel: 'chromium', args: ['--use-fake-device-for-media-stream', ...args] });
    const ctx = await nav.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, permissions: permitir ? ['microphone'] : [] });
    // as letras do site vêm pelo Node, que respeita a rede deste computador
    await ctx.route(/fonts\.(googleapis|gstatic)/, async r => { try { await r.fulfill({ response: await ctx.request.get(r.request().url()) }); } catch { await r.abort(); } });
    const p = await ctx.newPage(); p.erros = []; p.on('pageerror', e => p.erros.push(e.message)); p.setDefaultTimeout(15000);
    return { nav, ctx, p };
  };
  const { nav, ctx, p } = await abrir(true, ['--use-file-for-fake-audio-capture=' + arquivo]);
  const foto = n => fotos && p.screenshot({ path: path.join(fotos, n + '.png'), fullPage: true });
  await p.goto(URL_ + '/?fala');
  await p.click('#bvCriar'); await p.fill('#contaNome', 'Exemplo Fala Teste'); await p.fill('#contaWhats', '31 9' + String(Date.now()).slice(-8)); await p.fill('#contaSenha', 'senha-de-teste');
  await p.selectOption('#contaPlano', 'gratuito'); await p.click('#contaEnviar'); await p.waitForSelector('#falaCartao:visible');
  await p.click('#falaCartao'); assert(await p.isVisible('#perfilForm'), 'sem perfil, pede para criar');
  await p.fill('#perfilApelido', 'Estrelinha'); await p.click('#perfilSalvar');
  await foto('0-inicio');
  await p.click('#falaCartao');
  assert(await p.isVisible('#falaPermissao')); assert(await p.isHidden('#falaModos')); assert(await p.isDisabled('#falaAutorizar'));
  await p.check('#falaSouAdulto'); await foto('1-autorizacao'); await p.click('#falaAutorizar');
  const palavra = () => p.evaluate(() => falaAgora().palavra);
  const ligado = () => p.evaluate(() => !!falaGravacao);

  // gravações da Tia Vitória, se a pasta app/voz existir: tem todas, e todas tocam
  const faltam = await p.evaluate(async () => {
    if (!FALA_GRAVADAS.length) return null;
    const nomes = [...FALA_PALAVRAS.flatMap(x => [falaArquivo(x.palavra), falaArquivo(x.palavra, true)]),
      ...['O que é isso?', 'Agora é a sua vez!', 'Muito bem!', 'Vamos tentar mais uma vez?', 'Você ganhou uma nota musical!'].map(t => falaArquivo(t))];
    const ruins = []; for (const n of nomes) { try { if ((await falaCarregarSom(n)).duration < 0.4) ruins.push(n); } catch { ruins.push(n); } }
    return ruins;
  });
  if (faltam) assert.deepEqual(faltam, []); console.log(faltam ? 'gravações ok' : 'sem gravações: voz do aparelho');

  // 1. pelo servidor local (reconhecimento falso, nunca acerta): grava sozinho, manda, convida a tentar de novo
  await ctx.route('**/figuras/*', async r => { await new Promise(ok => setTimeout(ok, 700)); await r.continue().catch(() => {}); });
  await p.click('[data-fala=olhe]'); assert.equal(await p.textContent('#falaDesenho'), '', 'sem emoji enquanto a figura carrega');
  await p.waitForFunction(() => document.querySelector('#falaDesenho img')?.naturalWidth > 0); await ctx.unroute('**/figuras/*');
  await foto('2-olhe-e-fale');
  assert(await p.isHidden('#falaPalavra'), 'em Olhe e fale a palavra fica escondida');
  const [pedido] = await Promise.all([p.waitForRequest('**/api/fala'), (async () => { await p.click('#falaMic'); await p.waitForSelector('#falaMic.ouvindo'); await foto('3-ouvindo'); })()]);
  assert.equal(pedido.headers()['content-type'], 'audio/wav');
  const wav = pedido.postDataBuffer(), seg = (wav.length - 44) / 32000;
  assert(seg > 1 && seg < 3.5, 'duração enviada: ' + seg);
  let cruzou = 0, forte = 0; for (let i = 46; i < wav.length; i += 2) { const a = wav.readInt16LE(i - 2), b = wav.readInt16LE(i); if (Math.abs(b) > 1500) forte++; if (a < 0 && b >= 0 && Math.max(Math.abs(a), Math.abs(b)) > 300) cruzou++; }
  console.log('enviado: ' + seg.toFixed(2) + ' s, ' + forte + ' amostras com som, ' + cruzou + ' ciclos'); assert(forte > 1000, 'o som chegou vazio');
  await p.waitForSelector('#falaConfirmar:visible'); assert.equal(await ligado(), false, 'microfone desligado depois de falar');
  assert(/mais uma vez/.test(await p.textContent('#falaBalao'))); assert.equal(await p.textContent('#falaPalavra'), await palavra()); await foto('4-tente-de-novo');
  assert(!/errad/i.test(await p.textContent('#screen-falajogo')));
  // 2. um adulto confirma
  await p.click('#falaConfirmar'); assert(/ganhou a nota Dó/.test(await p.textContent('#falaBalao')));
  // 3. reconhecimento que acerta
  await ctx.route('**/api/fala', async r => r.fulfill({ json: { texto: 'É ' + await palavra() + '.' } }));
  for (let i = 1; i < 5; i++) { await p.click('#falaProxima'); await p.click('#falaMic'); await p.waitForSelector('#falaFigura.bom'); if (i === 1) await foto('5-ganhou'); }
  await p.click('#falaProxima'); await p.waitForSelector('#screen-result:not([hidden])'); assert(/5 notas musicais/.test(await p.textContent('#resultText'))); await foto('6-fim');
  await p.click('#screen-result [data-nav=category]'); assert(await p.isVisible('#falaModos'), 'escolher outro jogo volta para a atividade');
  await p.evaluate(() => showScreen('result')); await p.click('[data-action=replay]'); assert(await p.isVisible('#falaMic'), 'jogar de novo');
  await p.click('#screen-falajogo .back'); assert(/5 notas/.test(await p.textContent('#falaColecaoTexto')));
  assert(!/reconhec|entendeu/i.test(await p.textContent('#screen-fala #falaModos')), 'a família não vê o que o sistema entendeu'); await foto('7-colecao');
  await p.waitForFunction(() => lerGuardado(FALA_FILA, []).length === 0);   // já chegaram ao servidor
  // 4. escute e repita; limite do dia; sair no meio desliga o microfone
  await p.click('[data-fala=escute]'); await foto('8-escute-e-repita');
  await ctx.unroute('**/api/fala'); await ctx.route('**/api/fala', r => r.fulfill({ status: 429, json: { mensagem: 'Por hoje já falamos bastante! Um adulto pode confirmar sua fala.' } }));
  await p.click('#falaMic'); await p.waitForFunction(() => /Por hoje/.test(document.querySelector('#falaBalao').textContent));
  await p.click('#falaMic'); await p.waitForSelector('#falaMic.ouvindo'); await p.click('#screen-falajogo .back');
  await p.waitForFunction(() => !falaGravacao); assert(await p.isVisible('#falaModos'));
  await ctx.route('**/figuras/*', r => r.abort()); await p.evaluate(() => { const c = document.createElement('i'); document.body.append(c); c.id = 'semFigura'; falaPorFigura(c, {palavra: 'gato', desenho: '🐱'}, () => true); });
  await p.waitForFunction(() => document.querySelector('#semFigura').textContent === '🐱'); await ctx.unroute('**/figuras/*');
  // 5. pontos por criança; cartão escondido sem ?fala; sem autorização não abre
  await p.click('#falaRetirar'); assert(await p.isVisible('#falaPermissao')); assert(await p.isHidden('#falaModos'));
  await p.goto(URL_); await p.waitForSelector('#screen-home:not([hidden])'); assert(await p.isHidden('#falaCartao'), 'o cartão está escondido de todos');
  const fila = await p.evaluate(() => localStorage.getItem('sonata_uso_fila')); assert(!/Estrelinha/.test(fila || ''));
  assert.deepEqual(p.erros, []); await nav.close();

  // teste das 100 palavras: sem o painel não abre; com ele, segue em ordem, não trava, para e continua
  const v = Object.fromEntries(fs.readFileSync(path.join(__dirname, '../.dev.vars'), 'utf8').split('\n').filter(Boolean).map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]));
  const t = await abrir(true, ['--use-file-for-fake-audio-capture=' + arquivo]), q = t.p, tirar = n => fotos && q.screenshot({ path: path.join(fotos, n + '.png'), fullPage: true });
  await q.goto(URL_ + '/?fala=100'); await q.waitForURL('**/painel'); await q.waitForSelector('#login:visible');
  await q.fill('#usuario', v.PAINEL_LOGIN); await q.fill('#senha', v.PAINEL_SENHA); await q.click('#login button'); await q.click('[data-aba=fala]'); await tirar('9-painel');
  await q.click('text=Testar as 100 palavras'); await q.waitForSelector('#ftInicio:visible'); await tirar('10-teste-inicio');
  assert.deepEqual(await q.evaluate(() => [FT_LISTA.length, new Set(FT_LISTA.map(x => x.palavra)).size, FT_LISTA.filter(x => !x.silabas).length, FALA_PALAVRAS.length]), [100, 100, 0, 100]);
  await q.click('#ftComecar'); assert.equal(await q.textContent('#ftNome'), 'gato');
  await q.click('#ftMic'); await q.waitForSelector('#ftSaida.nao'); assert(/Entendeu: “pt/.test(await q.textContent('#ftSaida'))); await tirar('11-teste-nao');
  assert(/filtro de ruído desligado, filtro de eco desligado/.test(await q.evaluate(() => ftTexto()))); await q.click('#ftGravado'); assert(await q.evaluate(() => !!falaSomAtual));
  await q.click('#ftSeguir'); assert.equal(await q.textContent('#ftNome'), 'cachorro');
  await t.ctx.route('**/api/painel/fala/ouvir', r => r.fulfill({ json: { texto: 'Cachorro.' } }));
  await q.click('#ftMic'); await q.waitForSelector('#ftSaida.sim'); await tirar('12-teste-sim');
  await q.reload(); await q.click('#ftComecar'); assert.equal(await q.textContent('#ftNome'), 'pato', 'continua de onde parou');
  await q.click('#ftMic'); await q.waitForSelector('#ftMic.ouvindo'); await q.click('#ftParar'); await q.waitForFunction(() => !falaGravacao);
  assert(/2 de 100 palavras testadas: 1 reconhecidas, 1 não/.test(await q.textContent('#ftResumo'))); assert.equal(await q.locator('.ft-linha').count(), 100); await tirar('13-teste-resultado');
  assert(/gato: não reconheceu, entendeu “pt \d+” \(\d,\d s, volume \d+%, fundo \d+%\)/.test(await q.evaluate(() => ftTexto())));
  await q.click('.ft-linha:has-text("régua")'); await q.click('#ftSeguir'); assert(await q.isVisible('#ftResultado'), 'depois da última vem o resultado');
  assert.deepEqual(q.erros, []); await t.nav.close();

  // 6. microfone bloqueado: explica e continua pelo adulto
  const b = await abrir(false, ['--deny-permission-prompts']);
  await b.ctx.addInitScript(() => { localStorage.setItem('sonata_ja_entrou', 'true'); localStorage.setItem('sonata_fala_autorizado_2', 'true'); localStorage.setItem('sonata_perfis', '[{"id":"a","apelido":"Teste","desenho":"🦁"}]'); localStorage.setItem('sonata_perfil_atual', '"a"'); });
  await b.ctx.route('**/api/acesso', r => r.fulfill({ json: { situacao: 'gratis' } }));
  await b.p.goto(URL_ + '/?fala'); await b.p.click('#falaCartao'); await b.p.click('[data-fala=olhe]'); await b.p.click('#falaMic');
  await b.p.waitForFunction(() => /bloqueado/.test(document.querySelector('#falaBalao').textContent)); assert(await b.p.isVisible('#falaConfirmar'));
  assert.deepEqual(b.p.erros, []); await b.nav.close();
  console.log('Fale com a Tia Vitória ok');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
