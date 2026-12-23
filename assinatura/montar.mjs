// Monta o site da assinatura a partir do index.html da raiz do repositório.
//
//   publicar/index.html, painel.html   abertos a todos, só com os jogos livres (livres.json)
//   publicar/pago/*                    jogos pagos; o servidor só entrega com código válido
//
// Um jogo que não está em livres.json é pago: jogo novo nasce trancado.
// A separação segue o código: parte dos jogos livres e leva só as funções que eles usam.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = process.env.SONATA_INDEX || join(aqui, '..', 'index.html');
const saida = join(aqui, 'publicar');
const html = readFileSync(origem, 'utf8');
const livres = JSON.parse(readFileSync(join(aqui, 'livres.json'), 'utf8')).map(n => n.toLowerCase());
const parar = msg => { throw new Error('montar.mjs: ' + msg); };

// ---------- 1. lista de jogos: marca os pagos ----------
const RE_JOGO = /\{icon:'([^']*)', name:'([^']*)', playable:true, start:\(\)=>(\w+)\(([^)]*)\)\}/g;
const achados = new Set(), iniciosLivres = [], iniciosPagos = [];
const usos = {};                       // argumentos com que cada função é chamada nos jogos livres
let totalPagos = 0;
const marcado = html.replace(RE_JOGO, (tudo, icone, nome, funcao, args) => {
  if (livres.includes(nome.toLowerCase())) {
    achados.add(nome.toLowerCase());
    iniciosLivres.push(funcao);
    (usos[funcao] = usos[funcao] || []).push(args.replace(/'/g, ''));
    return tudo;
  }
  iniciosPagos.push(funcao); totalPagos++;
  const pacote = funcao === 'startCastelo' ? 'castelo' : 'jogos';
  return `{icon:'${icone}', name:'${nome}', playable:true, pago:true, start:()=>abrirPago('${pacote}','${funcao}'${args ? ',' + args : ''})}`;
});
const faltando = livres.filter(n => !achados.has(n));
if (faltando.length) parar('jogos livres não encontrados no index.html: ' + faltando.join(', '));
if (!totalPagos) parar('nenhum jogo pago encontrado');
const quantos = (html.match(/playable:true/g) || []).length;
if (quantos !== (marcado.match(/pago:true/g) || []).length + iniciosLivres.length) parar('há jogos escritos num formato que não reconheço');

// ---------- 2. telas ----------
const telas = {};
for (const m of marcado.matchAll(/[ \t]*<section id="screen-([\w-]+)"[\s\S]*?<\/section>\n?/g)) telas[m[1]] = m[0];
const donoDoId = {};
for (const [tela, texto] of Object.entries(telas))
  for (const m of texto.matchAll(/\bid="([^"]+)"/g)) donoDoId[m[1]] = tela;

// ---------- 3. código: cada comando do topo vira uma peça ----------
const pecas = [];
const scripts = [...marcado.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const BASE = ['window.SONATA_SONS', 'function getCtx', 'window.SONATA_RANKING =', 'const categories', 'const AJ_PADRAO'];
scripts.forEach((codigo, script) => {
  const base = BASE.some(b => codigo.includes(b));
  let fim = 0;
  for (const no of acorn.parse(codigo, { ecmaVersion: 'latest' }).body) {
    pecas.push({ script, base, no, texto: codigo.slice(no.start, no.end), nomes: [], refs: new Set(), ids: new Set(), efeito: false });
    fim = no.end;
  }
});
const nomesDoPadrao = (p, out) => {
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(x => nomesDoPadrao(x.value || x.argument, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(x => x && nomesDoPadrao(x, out));
  else if (p.type === 'AssignmentPattern') nomesDoPadrao(p.left, out);
};
for (const p of pecas) {
  if (p.no.type === 'FunctionDeclaration') p.nomes.push(p.no.id.name);
  else if (p.no.type === 'VariableDeclaration') p.no.declarations.forEach(d => nomesDoPadrao(d.id, p.nomes));
  else {
    p.efeito = true;
    // window.SONATA_X = ... declara um dado global
    const e = p.no.expression;
    if (e?.type === 'AssignmentExpression' && e.left.type === 'MemberExpression' && e.left.object.name === 'window' && /^SONATA_/.test(e.left.property.name)) {
      p.nomes.push(e.left.property.name); p.efeito = false;
    }
  }
}

// O jogo "ouvir e escolher" serve a jogos livres e pagos: separa as opções pagas da tabela.
const extrasPagos = [];
const tabela = pecas.find(p => p.nomes.includes('binaryGames'));
if (tabela && usos.startBinaryGame) {
  const props = tabela.no.declarations[0].init.properties, base0 = tabela.no.start, inteiro = tabela.texto;
  const texto = p => inteiro.slice(p.start - base0, p.end - base0);
  const ficam = props.filter(p => usos.startBinaryGame.includes(p.key.name));
  const saem = props.filter(p => !usos.startBinaryGame.includes(p.key.name));
  tabela.texto = 'const binaryGames = {\n  ' + ficam.map(texto).join(',\n  ') + ',\n};';
  if (saem.length) extrasPagos.push('Object.assign(binaryGames, {\n  ' + saem.map(texto).join(',\n  ') + ',\n});');
} else parar('não achei a tabela binaryGames');

const declara = new Map();
pecas.forEach(p => p.nomes.forEach(n => { if (declara.has(n)) parar('nome repetido no código: ' + n); declara.set(n, p); }));
const analisar = (texto, destino) => walk.full(acorn.parse(texto, { ecmaVersion: 'latest' }), no => {
  if (no.type === 'Identifier' && declara.has(no.name)) destino.refs.add(no.name);
  if (no.type === 'MemberExpression' && no.object.name === 'window' && declara.has(no.property.name)) destino.refs.add(no.property.name);
  if (no.type === 'Literal' && typeof no.value === 'string') {
    if (donoDoId[no.value]) destino.ids.add(no.value);
    for (const m of no.value.matchAll(/#([\w-]+)/g)) if (donoDoId[m[1]]) destino.ids.add(m[1]);
  }
});
pecas.forEach(p => analisar(p.texto, p));

// ---------- 4. o que é livre ----------
const alcancar = (inicio, conjunto, parede = new Set()) => {
  const fila = [...inicio];
  while (fila.length) {
    const p = fila.pop();
    if (!p || conjunto.has(p) || parede.has(p)) continue;
    conjunto.add(p);
    p.refs.forEach(n => fila.push(declara.get(n)));
  }
  return conjunto;
};
const peca = n => declara.get(n) || parar('função não encontrada: ' + n);
const livre = alcancar([...iniciosLivres.map(peca), ...pecas.filter(p => p.base)], new Set());
const telasDe = conj => { const t = new Set(); conj.forEach(p => { for (const m of p.texto.matchAll(/showScreen\('([\w-]+)'\)/g)) t.add(m[1]); p.ids.forEach(i => t.add(donoDoId[i])); }); return t; };
const TELAS_BASE = ['home', 'category', 'result', 'leaderboard', 'ajustes'];
const inicioTelas = f => [...pecas.filter(p => !p.base)].filter(p => p.efeito && [...p.ids].some(i => f.has(donoDoId[i])));
const jogosLivres = alcancar(iniciosLivres.map(peca), new Set());
const telasLivres = new Set([...telasDe([...jogosLivres].filter(p => !p.base)), ...TELAS_BASE]);
// botões das telas livres
const efeitoLivre = p => p.efeito && !p.base && p.ids.size && [...p.ids].every(i => telasLivres.has(donoDoId[i])) &&
  !([...p.ids].every(i => TELAS_BASE.includes(donoDoId[i])) && [...p.refs].some(n => !livre.has(declara.get(n))));
alcancar(pecas.filter(efeitoLivre), livre);

// ---------- 5. pacotes pagos ----------
const pacotes = { jogos: new Set(), castelo: new Set() };
const extras = { refs: new Set(), ids: new Set() };
extrasPagos.forEach(t => analisar(t, extras));
alcancar([...iniciosPagos.filter(f => f !== 'startCastelo'), ...extras.refs].map(peca), pacotes.jogos, livre);
alcancar([peca('startCastelo')], pacotes.castelo, new Set([...livre, ...pacotes.jogos]));
const telasPagas = {};
for (const nome of ['jogos', 'castelo'])
  telasPagas[nome] = [...telasDe(pacotes[nome])].filter(t => !telasLivres.has(t));
const semDono = p => !livre.has(p) && !pacotes.jogos.has(p) && !pacotes.castelo.has(p);
for (const p of pecas.filter(p => p.efeito && semDono(p))) {
  const doCastelo = [...p.ids].some(i => telasPagas.castelo.includes(donoDoId[i])) || [...p.refs].some(n => pacotes.castelo.has(declara.get(n)));
  alcancar([p], pacotes[doCastelo ? 'castelo' : 'jogos'], livre);
}
pacotes.jogos.forEach(p => pacotes.castelo.delete(p));     // o castelo é carregado depois de "jogos"
for (const p of pecas.filter(semDono)) console.warn('aviso: código sem uso, deixado de fora: ' + p.nomes.join(', '));
for (const t of Object.keys(telas))
  if (!telasLivres.has(t) && !telasPagas.jogos.includes(t) && !telasPagas.castelo.includes(t)) parar('tela sem dono: ' + t);

const juntar = conj => pecas.filter(p => conj.has(p)).map(p => p.texto.replace(/;?\s*$/, p.no.type === 'FunctionDeclaration' ? '' : ';')).join('\n');

// ---------- 6. grava ----------
let site = marcado.replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>\n?/g, '');
for (const t of [...telasPagas.jogos, ...telasPagas.castelo]) site = site.replace(telas[t], () => '');
// comentários de telas que saíram
site = site.replace(/([ \t]*<!--(?:(?!-->)[\s\S])*-->\s*)+(?=<!--|<section|<\/div>)/g, m => m.slice(m.lastIndexOf('<!--')).replace(/^/, '  '));
const app = n => readFileSync(join(aqui, 'app', n), 'utf8');
const trocar = (de, para) => { if (!site.includes(de)) parar('trecho não encontrado: ' + de.slice(0, 60)); site = site.replace(de, () => para); };
const fimEstilo = site.lastIndexOf('</style>', site.indexOf('<body>', site.indexOf('<title>')));   // depois do estilo do site
if (fimEstilo < 0) parar('não achei o estilo do site');
site = site.slice(0, fimEstilo) + app('assinatura.css') + '\n' + app('perfis.css') + '\n' + app('fala.css') + '\n' + app('escrita.css') + '\n' + site.slice(fimEstilo);
trocar('<div class="name-field">', app('perfis.inicio.html') + '    <div class="name-field" hidden>');
// atividades da Tia Vitória antes dos pontos; a assinatura fica embaixo, junto do cartão dos responsáveis (pedido da Vitória)
trocar('<button class="leaderboard-card pontos-card"', app('escrita.cartao.html') + '    ' + app('fala.cartao.html') + '    <button class="leaderboard-card pontos-card"');
trocar('<!-- cartão para os responsáveis', app('cartao.html') + '    <!-- cartão para os responsáveis');
// "Quero mais jogos", do cartão dos responsáveis, abre a página da assinatura (pedido da Vitória).
if (site.includes('Quero mais jogos')) {
  const antes = site;
  site = site.replace(/<a class="btn ghost"[^>]*>Quero mais jogos<\/a>/, '<button type="button" class="btn ghost" data-nav="assinar">Quero mais jogos</button>');
  if (site === antes) parar('não consegui ligar o botão "Quero mais jogos" à assinatura');
}
const resultado = site.match(/[ \t]*<section id="screen-result"/)[0];
trocar(resultado, app('boasvindas.html') + '\n' + app('tela.html') + '\n' + app('perfis.tela.html') + '\n' + app('fala.telas.html') + '\n' + app('escrita.telas.html') + '\n' + resultado);
// gravações da Tia Vitória; sem a pasta, a atividade usa a voz do aparelho
const listar = (pasta, tipos) => existsSync(pasta) ? readdirSync(pasta).filter(f => tipos.test(f)) : [];
const voz = join(aqui, 'app', 'voz'), gravadas = listar(voz, /\.mp3$/).map(f => f.slice(0, -4));
// figuras das palavras (gato.png); a palavra sem arquivo aparece como emoji
const figuras = join(aqui, 'app', 'figuras'), desenhadas = listar(figuras, /^[a-z-]+\.(png|jpe?g|webp)$/);
const fimCorpo = site.indexOf('</body>');
if (fimCorpo < 0) parar('não achei o fim da página');
site = site.slice(0, fimCorpo) + '<script>\n' + juntar(livre) + '\n</script>\n<script>\n' + app('senha.js') + '\n' + app('assinatura.js') + '\n' + app('perfis.js') + '\n' + app('fala-comparar.js') + '\n' + app('fala-escuta.js') + '\nconst FALA_GRAVADAS = ' + JSON.stringify(gravadas) + ';\nconst FALA_FIGURAS = ' + JSON.stringify(desenhadas) + ';\n' + app('fala.js') + '\n' + app('fala-teste.js') + '\n' + app('escrita.js') + '\n' + app('uso.js') + '\n</script>\n' + site.slice(fimCorpo);
trocar('Digite o nome da criança na tela inicial para guardar', 'Escolha quem vai jogar na tela inicial para guardar');

rmSync(saida, { recursive: true, force: true });
mkdirSync(join(saida, 'pago'), { recursive: true });
writeFileSync(join(saida, 'index.html'), site);
copyFileSync(join(aqui, 'app', 'painel.html'), join(saida, 'painel.html'));
copyFileSync(join(aqui, 'app', 'painel.js'), join(saida, 'painel.js'));
copyFileSync(join(aqui, 'app', 'senha.js'), join(saida, 'senha.js'));
cpSync(join(aqui, '..', 'img'), join(saida, 'img'), { recursive: true });
if (desenhadas.length) cpSync(figuras, join(saida, 'figuras'), { recursive: true });
if (gravadas.length) cpSync(voz, join(saida, 'voz'), { recursive: true });
copyFileSync(join(aqui, '..', 'manifest.webmanifest'), join(saida, 'manifest.webmanifest'));
writeFileSync(join(saida, '_headers'), app('_headers'));
for (const nome of ['jogos', 'castelo']) {
  writeFileSync(join(saida, 'pago', nome + '.js'), juntar(pacotes[nome]) + '\n' + (nome === 'jogos' ? extrasPagos.join('\n') : ''));
  writeFileSync(join(saida, 'pago', nome + '.telas.html'), telasPagas[nome].map(t => telas[t]).join('\n'));
}

// temas pagos da escrita; o pacote não tem telas próprias
writeFileSync(join(saida, 'pago', 'escrita.js'), app('escrita.pago.js'));
writeFileSync(join(saida, 'pago', 'escrita.telas.html'), '<!-- sem telas -->');

// ---------- 7. confere: nada pago na parte aberta ----------
for (const f of new Set(iniciosPagos)) {
  if (iniciosLivres.includes(f)) continue;
  if (new RegExp('function ' + f + '\\b').test(site)) parar('jogo pago ficou na página aberta: ' + f);
}
for (const t of [...telasPagas.jogos, ...telasPagas.castelo]) if (site.includes(`id="screen-${t}"`)) parar('tela paga na página aberta: ' + t);
if (site.includes('escLiberarTemas({')) parar('temas pagos da escrita na página aberta');
console.log(`${iniciosLivres.length} jogos livres, ${totalPagos} pagos. Telas livres: ${[...telasLivres].join(', ')}`);
