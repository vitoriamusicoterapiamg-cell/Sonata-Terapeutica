// Abre todos os jogos em tela de celular, com perfil e código. Precisa do servidor local:
//   npm run local   (com .dev.vars)   e depois   node testes/telas.cjs [pasta das fotos]
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const URL_ = process.env.SITE || 'http://localhost:8787', fotos = process.argv[2];
const vars = Object.fromEntries(fs.readFileSync(path.join(__dirname, '../.dev.vars'), 'utf8').trim().split('\n').map(l => l.split('=')));
(async () => {
  const nav = await chromium.launch();
  const celular = async () => {
    const ctx = await nav.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined });
    await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    const p = await ctx.newPage(); p.erros = []; p.pedidos = [];
    p.on('pageerror', e => p.erros.push(e.message));
    p.on('request', r => p.pedidos.push(r.url() + ' ' + (r.postData() || '')));
    return p;
  };
  const foto = (p, n, tudo) => fotos && p.screenshot({ path: path.join(fotos, n + '.png'), fullPage: !!tudo });

  // painel: cadastra
  const adm = await celular();
  await adm.goto(URL_ + '/painel'); await adm.fill('#usuario', vars.PAINEL_LOGIN); await adm.fill('#senha', vars.PAINEL_SENHA);
  await adm.click('#login button'); await adm.waitForSelector('#dentro:not([hidden])'); await adm.click('[data-aba=cadastros]');
  const cadastrar = async (nome, plano) => {
    await adm.click('#abrirCadastro'); await adm.fill('#nome', nome); await adm.fill('#whatsapp', '31 90000-0000'); await adm.selectOption('#plano', plano);
    if (plano === 'anual') await foto(adm, 'painel-cadastro');
    await adm.click('#cadastro button'); await adm.waitForFunction(n => document.querySelector('#aviso').textContent.includes(n), nome);
    return (await adm.textContent('#aviso')).match(/[A-Z]+-\d{4}/)[0];
  };
  await cadastrar('Exemplo Paciente Teste', 'paciente');
  await cadastrar('Exemplo Mensal Teste', 'mensal');
  const codigo = await cadastrar('Exemplo Anual Teste', 'anual');
  await foto(adm, 'painel', true);

  const p = await celular();
  await p.goto(URL_);
  // primeira vez: a conta vem antes de tudo
  await p.waitForSelector('#screen-boasvindas:not([hidden])'); await foto(p, 'boas-vindas');
  await p.click('#bvEntrar'); assert(await p.isVisible('#entrarSenha'));
  await p.reload(); await p.click('#bvCriar'); assert(await p.isVisible('#contaNome'));
  await p.click('#screen-assinar .back'); assert(await p.isVisible('#bvCriar'), 'sem conta não chega aos jogos');
  await p.click('#bvCriar'); await p.fill('#contaNome', 'Exemplo Gratuita Teste'); await p.fill('#contaWhats', '31 90000-0008'); await p.fill('#contaSenha', 'senha-de-teste');
  await p.selectOption('#contaPlano', 'gratuito'); await p.click('#contaEnviar'); await p.waitForSelector('#perfisLista .mais');
  await p.reload(); await p.waitForSelector('#perfisLista .mais');
  const cat = async n => { await p.evaluate(() => showScreen('home')); await p.click(`#homeGrid .cat:has-text("${n}")`); };
  // sem perfil, pede para criar
  await p.click('#homeGrid .cat >> nth=0'); await p.click('.gamerow >> nth=0');
  assert(await p.isVisible('#perfilForm'));
  const criar = async (a, d) => { await p.evaluate(() => showScreen('perfis')); await p.fill('#perfilApelido', a); await p.click(`#perfilDesenhos button:has-text("${d}")`); if (d === '🦁') await foto(p, 'perfil-novo'); await p.click('#perfilSalvar'); };
  await criar('Estrelinha', '🦋'); await criar('Leãozinho', '🦁');
  // número de cada criança: em ordem, dá para trocar, e o de quem saiu não volta sozinho
  const numeros = () => p.evaluate(() => perfis.map(x => x.apelido + x.numero).join());
  assert.equal(await numeros(), 'Estrelinha1,Leãozinho2');
  await p.evaluate(() => showScreen('perfis')); assert(await p.isHidden('#perfilNumero'), 'o número só aparece com a atividade de fala');
  await p.evaluate(() => document.body.classList.add('com-fala')); await foto(p, 'perfis-numeros', true);
  await p.click('.perfil-linha:has-text("Leãozinho") >> text=Editar'); await p.selectOption('#perfilNumero', '1'); await p.click('#perfilSalvar'); assert.equal(await numeros(), 'Estrelinha2,Leãozinho1');
  await p.evaluate(() => { perfis.forEach((x, i) => x.numero = i + 1); guardar(PERFIS_CHAVE, JSON.stringify(perfis)); });
  await criar('Foguetinho', '🚀'); await p.evaluate(() => { apagarPerfil(perfis[2]); showScreen('perfis'); }); assert.equal(await p.inputValue('#perfilNumero'), '4');
  await p.evaluate(() => { document.body.classList.remove('com-fala'); showScreen('home'); escolherPerfil(perfis[1]); });
  await foto(p, 'inicio'); await foto(p, 'inicio-completo', true);
  // cada criança com seus pontos
  await p.evaluate(() => saveEntry('sonata_scores', { name: 'x', points: 5 }));
  assert.equal(await p.evaluate(() => getList('sonata_scores').length), 1);
  await p.click('.perfil:has-text("Estrelinha")');
  assert.equal(await p.evaluate(() => getList('sonata_scores').length), 0);
  // cadeados
  await cat('Jogos Musicais'); await foto(p, 'cadeados');
  assert.equal(await p.locator('.gamerow.trancado').count(), 4);
  await p.click('.gamerow.trancado >> nth=0'); await p.waitForSelector('#screen-assinar:not([hidden])'); await foto(p, 'assinar', true);
  // criar conta com senha: a família cria, o painel aprova, os jogos abrem
  const q = await celular(); await q.goto(URL_); await q.click('#bvCriar');
  await q.fill('#contaNome', 'Exemplo Mãe Teste'); await q.fill('#contaWhats', '31 90000-0009'); await q.fill('#contaEmail', 'exemplo@exemplo.com'); await q.fill('#contaSenha', 'curta'); await q.click('#contaEnviar');
  assert(/8 letras/.test(await q.textContent('#contaAviso')));
  await q.fill('#contaSenha', 'senha-de-teste'); await q.selectOption('#contaPlano', 'mensal'); await foto(q, 'criar-conta', true);
  await q.click('#contaEnviar'); await q.waitForSelector('#contaPronta:not([hidden])'); await q.evaluate(() => window.scrollTo(0, 0)); await foto(q, 'conta-enviada', true);
  assert(decodeURIComponent(await q.getAttribute('#contaAvisar', 'href')).includes('Sou Exemplo Mãe Teste'));
  assert(!q.pedidos.some(x => x.includes('senha-de-teste')), 'a senha saiu do aparelho');
  await adm.reload(); await adm.click('#inicioPendencias >> text=Resolver >> visible=true'); await adm.waitForSelector('.pedido'); await foto(adm, 'painel-pedido');
  await adm.click('.pedido >> text=Aprovar'); await adm.waitForFunction(() => /Aprovado!/.test(document.querySelector('#aviso').textContent));
  assert.equal(await adm.locator('.pedido').count(), 0); await foto(adm, 'painel-aprovado');
  await adm.click('#gratuitasTitulo'); assert(await adm.isVisible('#gratuitasLista >> text=Exemplo Gratuita Teste'));
  await q.reload(); await q.waitForFunction(() => acesso.situacao === 'ativo');
  // senha esquecida: nova senha no painel, entrar em outro aparelho
  const cartao = adm.locator('.caixa:has-text("Exemplo Mãe Teste")');
  await cartao.locator('text=Gerar nova senha').click(); await cartao.locator('text=Trocar a senha?').click();
  await adm.waitForFunction(() => /Nova senha/.test(document.querySelector('#aviso').textContent));
  const nova = (await adm.textContent('#aviso')).match(/: ([a-z2-9]{10}) /)[1];
  const q2 = await celular(); await q2.goto(URL_); await q2.click('#bvEntrar'); await q2.fill('#entrarWhats', '(31) 90000-0009');
  await q2.fill('#entrarSenha', 'senha-de-teste'); await foto(q2, 'entrar', true); await q2.click('#entrarEnviar'); await q2.waitForFunction(() => /incorretos/.test(document.querySelector('#entrarAviso').textContent));
  await q2.fill('#entrarSenha', nova); await q2.click('#entrarEnviar'); await q2.waitForSelector('#screen-home:not([hidden])');
  assert.equal(await q2.evaluate(() => acesso.situacao), 'ativo');
  assert.equal([...q.erros, ...q2.erros].length, 0);
  await p.fill('#codigoCampo', 'ZZZ-0000'); await p.click('#codigoBotao'); await p.waitForSelector('#assinarAviso.erro');
  await p.fill('#codigoCampo', codigo); await p.click('#codigoBotao'); await p.waitForSelector('#assinarAviso.bom'); await foto(p, 'liberado');
  if (await p.locator('text=Quero mais jogos').count()) { await p.evaluate(() => showScreen('home')); await p.click('text=Quero mais jogos'); assert(await p.isVisible('#screen-assinar')); }

  // abre cada um dos jogos
  const jogos = await p.evaluate(() => categories.flatMap((c, i) => c.games.map((g, j) => [i, j, g.name, !!g.pago])));
  let abertos = 0;
  for (const [i, j, nome, pago] of jogos) {
    await p.evaluate(i => { showScreen('home'); openCategory(categories[i]); }, i);
    const antes = p.erros.length;
    await p.click(`.gamerow >> nth=${j}`);
    await p.waitForFunction(() => !['category', 'home', 'assinar', 'perfis'].includes(document.body.dataset.tela), null, { timeout: 15000 })
      .catch(() => { throw new Error('não abriu: ' + nome); });
    await p.waitForTimeout(150);
    // toca nos botões visíveis do jogo para exercitar o código
    if (nome !== 'Castelo da Música') await p.evaluate(() => {
      const s = document.querySelector('#screen-' + document.body.dataset.tela);
      [...s.querySelectorAll('button:not(.back):not([data-nav])')].filter(b => b.offsetParent && !b.disabled).slice(0, 6).forEach(b => b.click());
    });
    await p.waitForTimeout(150);
    assert.equal(p.erros.length, antes, nome + ': ' + p.erros.slice(antes).join(' | '));
    if (nome === 'Castelo da Música') { await p.waitForTimeout(500); await foto(p, 'castelo'); await p.click('#cmComecar'); await p.waitForTimeout(2500); await foto(p, 'castelo-jogando'); assert.equal(p.erros.length, antes, p.erros.join('|')); }
    abertos++;
  }
  // vencimentos: adianta o relógio do painel para faltar pouco
  const venc = await adm.context().newPage(); venc.setDefaultTimeout(10000);
  await venc.addInitScript(() => { const d = Date.now.bind(Date); Date.now = () => d() + 26 * 864e5; });
  await venc.goto(URL_ + '/painel'); await venc.click('[data-aba=vencimentos]'); await venc.waitForSelector('#vencimentosLista .conta-uso'); await foto(venc, 'vencimentos', true);
  const cx = venc.locator('#vencimentosLista .conta-uso', { hasText: 'Exemplo Mãe Teste' });
  assert(decodeURIComponent(await cx.locator('text=Avisar pelo WhatsApp').getAttribute('href')).includes('Olá, Exemplo! Aqui é a Vitória'));
  assert((await cx.locator('text=Avisar por e-mail').getAttribute('href')).startsWith('mailto:exemplo%40exemplo.com?')); await venc.close();
  // relatório de uso: responde um jogo inteiro e deixa outro pela metade
  await p.evaluate(() => { showScreen('home'); ultimoJogo = categories[0].games[0].start; ultimoJogo(); });
  for (let k = 0; k < 40 && await p.evaluate(() => document.body.dataset.tela) !== 'result'; k++) { await p.evaluate(() => { const s = document.querySelector('#screen-game'); const o = [...s.querySelectorAll('.option:not(:disabled)')][0]; if (o) o.click(); [...s.querySelectorAll('button:not(.option):not(.back)')].filter(b => b.offsetParent && !b.disabled).forEach(b => b.click()); }); await p.waitForTimeout(120); }
  assert.equal(await p.evaluate(() => document.body.dataset.tela), 'result', 'o jogo não chegou ao fim ' + await p.evaluate(() => JSON.stringify([round]))+ p.erros.slice(0, 3).join('|'));
  await p.waitForFunction(() => !JSON.parse(localStorage.getItem('sonata_uso_fila') || '[]').length);
  await adm.reload(); await adm.click('[data-aba=uso]'); await adm.waitForSelector('.conta-uso'); await adm.locator('.conta-uso summary').first().click(); await foto(adm, 'relatorio', true);
  const doJogo = await adm.locator('.conta-uso li', { hasText: 'Qual instrumento está tocando?' }).first().textContent(); console.log(doJogo); assert(/[1-9]\d* até o fim/.test(doJogo) && /% de acertos/.test(doJogo));
  const [baixa] = await Promise.all([adm.waitForEvent('download'), adm.click('#usoBaixar')]); const csv = fs.readFileSync(await baixa.path(), 'utf8'); console.log(csv.split('\r\n').slice(0, 4).join('\n')); assert(csv.startsWith('\ufeff"Responsável";'));
  // trocar de criança depois do Castelo recarrega e mantém o acesso
  await p.evaluate(() => { cmFase = 2; localStorage.setItem('sonata_castelo_fase', '2'); showScreen('home'); });
  await Promise.all([p.waitForNavigation(), p.click('.perfil:has-text("Leãozinho")')]);
  await p.waitForSelector('.perfil.escolhido:has-text("Leãozinho")');
  assert.equal(await p.evaluate(() => localStorage.getItem('sonata_castelo_fase')), null);
  await p.click('.perfil:has-text("Estrelinha")'); assert.equal(await p.evaluate(() => localStorage.getItem('sonata_castelo_fase')), '2');
  await p.evaluate(() => showScreen('leaderboard')); await foto(p, 'pontos');
  assert.equal(p.erros.length, 0, p.erros.join('|'));
  assert(!p.pedidos.some(x => /Estrelinha|Le%C3%A3ozinho|Leãozinho/i.test(x)), 'apelido saiu do aparelho');
  // bloqueio: fecha de novo
  await adm.click('[data-aba=cadastros]');
  await adm.locator('#lista .caixa:has-text("Exemplo Anual") >> text=Bloquear').click(); await adm.waitForSelector('.selo.bloqueado');
  await cat('Jogos Musicais'); await p.click('.gamerow >> text=Complete a música'); await p.waitForSelector('#screen-assinar:not([hidden])');
  assert.equal(adm.erros.length, 0);
  console.log(`${abertos} jogos abertos sem erro, ${jogos.filter(j => j[3]).length} pagos. Perfis, código e painel ok.`);
  await nav.close();
})().catch(e => { console.error('FALHOU:', e); process.exit(1); });
