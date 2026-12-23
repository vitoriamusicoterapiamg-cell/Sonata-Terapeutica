// Confere quando a fala entendida vale como a palavra esperada: node testes/comparar.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ler = n => readFileSync(new URL('../app/' + n, import.meta.url), 'utf8');
const lista = ler('fala.js').match(/const FALA_PALAVRAS = \[[\s\S]*?\n\];/)[0];
const [confere, palavras] = vm.runInNewContext(ler('fala-comparar.js') + lista + '[falaConfere, FALA_PALAVRAS]');
const vale = (dito, alvo, figura = true) => {
  const p = palavras.find(x => x.palavra === alvo);
  return confere(dito, alvo, figura ? p.aceitas : [], palavras.filter(x => x !== p).map(x => x.palavra));
};
assert.equal(palavras.length, 100);
for (const p of palavras) {
  for (const dito of [p.palavra, p.palavra.toUpperCase() + '.', `É ${p.artigo} ${p.palavra}!`]) assert(vale(dito, p.palavra, false), dito);
  for (const q of palavras) if (q !== p && !p.aceitas.includes(q.palavra)) assert(!vale(q.palavra, p.palavra), `"${q.palavra}" não pode valer como "${p.palavra}"`);
  for (const nada of ['', '...', 'Legendas pela comunidade Amara.org', 'Obrigado.', 'E aí']) assert(!vale(nada, p.palavra), `"${nada}" valeu como ${p.palavra}`);
}
for (const [dito, alvo] of [['Xave', 'chave'], ['Maçã.', 'maçã'], ['massã', 'maçã'], ['caza', 'casa'], ['o gatinho', 'gato'], ['abola', 'bola'], ['Cachoro', 'cachorro'], ['Uvas', 'uva'], ['guitarra', 'violão'], ['sou', 'sol'], ['Arco íris.', 'arco-íris'], ['um arco-íris', 'arco-íris'], ['celular', 'telefone'], ['O tênis', 'sapato'],
  // ouvido de verdade em um tablet
  ['Xavi', 'chave'], ['Tchau. Vê.', 'chave'], ['Boa lá.', 'bola'], ['Bandeiru.', 'pandeiro'],
  ['Floch.', 'flor'], ['Trato', 'trator'], ['Tratuch.', 'trator'], ['Bachig', 'barriga'], ['Botar', 'bota'], ['P', 'pé'], ['pinhão', 'pião'], ['Chobbo', 'robô'], ['Floh', 'flor'], ['Flor', 'flor'], ['Flo...', 'flor'], ['Tamboh', 'tambor'], ['colhé', 'colher']]) assert(vale(dito, alvo), dito);
for (const [dito, alvo] of [['Obrigada.', 'bola'], ['Olá.', 'bola'], ['Tchau, tchau.', 'chapéu'], ['A. V.', 'chave'], ['Tchau.', 'sol'], ['Beijo.', 'sorvete'], ['Boa, dada.', 'porta'], ['Tá.', 'porta'], ['Ó, tá.', 'porta'], ['P.O.', 'pião'], ['pau', 'pão'], ['mau', 'mão'], ['tato', 'gato'], ['tasa', 'casa'], ['a bota', 'bola'], ['boa', 'bola'], ['colar', 'cola'], ['casar', 'casa'], ['fogo', 'flor'], ['Fmuch', 'flor'], ['Beijo.', 'pé'], ['P. L.', 'pião'], ['Relapse', 'lápis'], ['Hô... Boa...', 'robô'], ['cor', 'flor']]) assert(!vale(dito, alvo), `${dito} não é ${alvo}`);
assert(!vale('gatinho', 'gato', false), 'em Escute e repita vale só a palavra dita');
console.log('comparação das palavras ok');
