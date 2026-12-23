// Testa "Escreva com a Tia Vitória" em tela de celular.
//   npm run local   (com .dev.vars)   e depois   node testes/escrita.cjs [pasta das fotos]
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const URL_ = process.env.SITE || 'http://localhost:8787', fotos = process.argv[2];

(async () => {
  const nav = await chromium.launch({ channel: 'chromium' });
  const abrir = async (opcoes = { ...devices['iPhone 13'], defaultBrowserType: undefined }) => {
    const ctx = await nav.newContext(opcoes);
    await ctx.route(/fonts\.(googleapis|gstatic)/, async r => { try { await r.fulfill({ response: await ctx.request.get(r.request().url()) }); } catch { await r.abort(); } });
    const p = await ctx.newPage(); p.erros = []; p.on('pageerror', e => p.erros.push(e.message)); p.setDefaultTimeout(15000);
    return p;
  };
  const p = await abrir();
  const foto = async (n, pagina = p) => { if (fotos) { await pagina.waitForTimeout(400); await pagina.screenshot({ path: path.join(fotos, n + '.png'), fullPage: true }); } };
  await p.goto(URL_ + '/?escrita');
  await p.click('#bvCriar'); await p.fill('#contaNome', 'Exemplo Escrita'); await p.fill('#contaWhats', '31 9' + String(Date.now()).slice(-8)); await p.fill('#contaSenha', 'senha-de-teste');
  await p.selectOption('#contaPlano', 'gratuito'); await p.click('#contaEnviar'); await p.waitForSelector('#escCartao:visible');
  assert(await p.isHidden('#falaCartao'), '?escrita não mostra a fala');
  await p.click('#escCartao'); await p.fill('#perfilApelido', 'Estrelinha'); await p.click('#perfilSalvar'); await foto('0-inicio');
  await p.click('#escCartao'); assert(await p.isHidden('#escModos')); assert(await p.isDisabled('#escAutorizar'));
  await p.check('#escSouAdulto'); await foto('1-autorizacao'); await p.click('#escAutorizar'); await foto('2-modos');

  const palavra = i => p.evaluate(i => { if (i !== undefined) { escLista[escVez] = FALA_PALAVRAS.find(x => x.palavra === i); escRodada(); } return escAgora().palavra; }, i);
  const tocar = async letras => { for (const l of letras) await p.locator('#escLetras .esc-letra:not([disabled])', { hasText: new RegExp('^' + l + '$') }).first().click(); };
  const casas = () => p.evaluate(() => escPostas.map(x => x ? x.letra : '_').join(''));
  const largura = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a tela passou da largura');

  // 1. monte a palavra: letras trocadas, tentar de novo, copiar, ganhar
  await p.click('[data-escrita=monte]');
  assert.deepEqual(await p.evaluate(() => escLista.map(x => x.palavra.replace('-', '').length).map(n => n < 5 ? 1 : n < 7 ? 2 : 3)), [1, 1, 2, 2, 3], 'das curtas para as compridas');
  await palavra('gato'); assert(await p.isHidden('#escPalavra')); await foto('3-monte');
  assert.notEqual(await p.evaluate(() => escPecas.map(x => x.letra).join('')), 'GATO', 'as letras vêm fora de ordem');
  await tocar('GT'); await p.click('.esc-casa.cheia >> nth=1'); assert.equal(await casas(), 'G___', 'tocar na casa tira a letra');
  await tocar('TAO'); assert(/Quase!/.test(await p.textContent('#escBalao'))); assert(await p.isHidden('#escPalavra')); await foto('4-quase');
  await p.waitForFunction(() => !escParada); assert.equal(await casas(), 'G__O', 'o que está certo fica');
  await tocar('TA'); assert(/copie/.test(await p.textContent('#escBalao'))); assert.equal(await p.textContent('#escPalavra'), 'gato');
  await p.waitForFunction(() => !escParada); await tocar('AT'); assert(/ganhou a nota Dó/.test(await p.textContent('#escBalao')));
  assert(!/errad/i.test(await p.textContent('#screen-escritajogo')));
  // 2. pedir uma letra; palavra comprida com hífen; letras repetidas
  await p.click('#escProxima'); await palavra('arco-íris'); await largura(); await tocar('RA'); await p.click('#escUmaLetra'); assert.equal((await casas())[0], 'A'); assert.equal(await p.locator('#escLetras .esc-letra:disabled').count(), 1);
  for (let i = 0; i < 7; i++) await p.click('#escUmaLetra'); assert(await p.isVisible('#escProxima'));
  await p.click('#escProxima'); await palavra('banana'); await tocar('BANANA'); await foto('5-ganhou'); assert(await p.isVisible('#escProxima'));
  await p.click('#escProxima'); await p.click('#escPular'); await p.click('#escPular'); await p.waitForSelector('#screen-result:not([hidden])'); assert(/3 notas musicais/.test(await p.textContent('#resultText')));
  await p.click('#screen-result [data-nav=category]'); assert(await p.isVisible('#escModos'), 'escolher outro jogo volta para a escrita'); assert(/3 notas/.test(await p.textContent('#escColecaoTexto')));

  // 3. alfabeto inteiro: sem acento, com Ç, apagar, teclado do computador
  await p.click('[data-escrita=escreva]'); assert.equal(await p.locator('.esc-letra').count(), 28); await palavra('maçã'); await tocar('M'); await foto('6-escreva');
  await tocar('X⌫AÇA'); assert.equal(await casas(), 'MAÇÃ', 'o acento aparece na palavra pronta'); await foto('7-escreveu');
  await p.click('#escProxima'); await palavra('calça'); await p.keyboard.type('calca'); assert(await p.isVisible('#escProxima'), 'C no lugar do Ç é aceito');
  await p.click('#escProxima'); await palavra('cola'); await tocar('ÇOLA'); assert(await p.isHidden('#escProxima'), 'Ç não vale por C'); await p.waitForFunction(() => !escParada);
  await palavra('helicóptero'); await largura(); await tocar('HELICOPTER'); await foto('8-comprida'); await tocar('O'); assert(await p.isVisible('#escProxima'));
  // todas as palavras se completam nos dois modos
  const ruins = await p.evaluate(() => ['monte', 'escreva'].flatMap(m => FALA_PALAVRAS.filter(x => {
    escModo = m; escLista = [x]; escVez = 0; const g = escGuardar; escGuardar = () => {}; escRodada();
    for (const l of [...escCertas]) { if (m === 'monte') { const q = escPecas.find(y => y.letra === l && !escPostas.some(z => z && z.peca === y)); escPor(l, q); } else escPor(ESCRITA_ALFABETO.includes(l) ? l : escBase(l)); }
    escGuardar = g; return document.querySelector('#escProxima').hidden;
  }).map(x => m + ' ' + x.palavra)));
  assert.deepEqual(ruins, []);
  await p.waitForFunction(() => lerGuardado(ESCRITA_FILA, []).length === 0);

  // 4. sem autorizar o resumo a criança brinca e nada é enviado
  await p.click('#screen-escritajogo .back'); await p.click('#escMudar'); await p.click('#escSemResumo');
  let enviou = 0; p.on('request', r => { if (/fala\/resposta/.test(r.url())) enviou++; });
  await p.click('[data-escrita=monte]'); await palavra('sol'); await tocar('SOL'); assert(await p.isVisible('#escProxima')); await p.waitForTimeout(500);
  assert.equal(enviou, 0); assert.equal(await p.evaluate(() => localStorage.getItem(ESCRITA_FILA)), null);
  await p.goto(URL_); await p.waitForSelector('#screen-home:not([hidden])'); assert(await p.isHidden('#escCartao'), 'o cartão está escondido de todos');
  assert.deepEqual(p.erros, []);

  // 5. painel
  const v = Object.fromEntries(fs.readFileSync(path.join(__dirname, '../.dev.vars'), 'utf8').split('\n').filter(Boolean).map(l => [l.split('=')[0], l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]));
  const q = await abrir(); await q.goto(URL_ + '/painel'); await q.fill('#usuario', v.PAINEL_LOGIN); await q.fill('#senha', v.PAINEL_SENHA); await q.click('#login button');
  await q.click('[data-aba=fala]'); await q.selectOption('#falaAtividade', 'escrita');
  const conta = q.locator('#falaLista .conta-uso', { hasText: 'Exemplo Escrita · Criança 1' }).first(); await conta.waitFor(); await foto('9-painel', q);
  assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'o painel passou da largura');
  await conta.locator('text=Ver o resumo').click(); const folha = await q.textContent('#falaFolha');
  assert(/escrita/.test(folha) && /“GTAO”/.test(folha) && !/Exemplo Escrita|Estrelinha/.test(folha), folha); await foto('10-resumo', q);
  await q.click('text=Voltar'); const [baixa] = await Promise.all([q.waitForEvent('download'), q.click('#falaBaixar')]); assert(/^escrita-sonata/.test(baixa.suggestedFilename()));
  assert(/Sem ajuda/.test(fs.readFileSync(await baixa.path(), 'utf8')));
  assert.deepEqual(q.erros, []);

  // 6. tablet e computador
  for (const [nome, viewport] of [['tablet', { width: 820, height: 1180 }], ['computador', { width: 1280, height: 800 }]]) {
    const t = await abrir({ viewport });
    await t.addInitScript(() => { localStorage.setItem('sonata_ja_entrou', 'true'); localStorage.setItem('sonata_escrita_autorizado', 'false'); localStorage.setItem('sonata_perfis', '[{"id":"a","apelido":"Teste","desenho":"🦁"}]'); localStorage.setItem('sonata_perfil_atual', '"a"'); });
    await t.route('**/api/acesso', r => r.fulfill({ json: { situacao: 'gratis' } }));
    await t.goto(URL_ + '/?escrita'); await t.click('#escCartao'); await t.click('[data-escrita=escreva]'); assert(await t.isVisible('.esc-letra >> nth=27')); await foto('11-' + nome, t); assert.deepEqual(t.erros, []);
  }
  await nav.close(); console.log('Escreva com a Tia Vitória ok');
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
