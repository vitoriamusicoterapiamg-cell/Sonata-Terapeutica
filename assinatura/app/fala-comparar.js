// ---------- fale com a Tia Vitória: o que foi entendido é a palavra esperada? ----------
// Compara textos. Não avalia articulação: só diz se o reconhecimento entendeu a palavra.
const falaSemAcento = t=> t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const falaLimpar = t=> falaSemAcento(String(t || '').toLowerCase().normalize('NFC').replace(/ç/g, 'ss')).replace(/[^a-z\s]/g, ' ').trim().replace(/\s+/g, ' ');
// Escritas diferentes para o mesmo som: "chave" e "xave", "maçã" e "massa".
// No fim da palavra, "e" e "o" fracos soam "i" e "u": "Xavi" é "chave". "ão" fica de fora: "pau" não é "pão".
// O "r" final forte sai escrito de outro jeito: "Floch" e "Floh" são "flor". Só depois de "e" e "o", para "colar" não virar "cola".
const falaSom = t=> t.replace(/(\w[eo])(ch|h|r)\b/g, '$1').replace(/t?ch/g, 'x').replace(/ss|c(?=[ei])/g, 's').replace(/qu(?=[ei])/g, 'k').replace(/c/g, 'k')
  .replace(/z/g, 's').replace(/\bh/g, '').replace(/rr/g, 'r').replace(/ll/g, 'l').replace(/w/g, 'v').replace(/y/g, 'i')
  .replace(/(\w[^aeiou\W])e(s?)\b/g, '$1i$2').replace(/([^a\W])o(s?)\b/g, '$1u$2').replace(/l\b/g, 'u').replace(/(.)\1+/g, '$1');
// Como o reconhecimento escreveu a palavra dita certa, na gravação da Vitória. Só entra aqui o que foi visto acontecer.
const FALA_ESCRITAS = {barriga: ['bachig', 'bachiga'], bota: ['botar'], pé: ['p'], pião: ['pinhão'], robô: ['chobo']};
function falaUmaLetra(a, b){               // no máximo uma letra trocada, a mais ou a menos
  if(Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while(i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
// aceitas: outros nomes certos para a figura; outras: palavras do jogo que não podem ser confundidas com esta
function falaConfere(entendido, palavra, aceitas = [], outras = []){
  const partes = falaLimpar(entendido).split(' ').filter(Boolean);
  // duas partes juntas também contam: "arco íris" e "arco-íris"
  const pares = partes.slice(1).map((x, i)=> falaSom(partes[i] + x)), ditas = [...partes.map(falaSom), ...pares];
  const alvos = [palavra, ...aceitas, ...(FALA_ESCRITAS[palavra] || [])].map(p=> falaSom(falaLimpar(p).replace(/ /g, '')));
  const proibidas = outras.flatMap(p=>{ const l = falaLimpar(p); return [l.replace(/ /g, ''), ...l.split(' ')]; }).map(falaSom);
  return ditas.some(d=> alvos.some(a=>
    d === a || d === a + 's' || (a.length > 3 && (d === 'o' + a || d === 'a' + a))
    // palavra curta não tem folga: "pato" e "gato", "bola" e "bolo" são palavras diferentes
    || (a.length >= 5 && !proibidas.includes(d) && falaUmaLetra(d, a))))
    // palavra curta ouvida em dois pedaços, com uma letra a mais: "Boa lá" é "bola", "Tchau. Vê" é "chave"
    || partes.length === 2 && alvos.some(a=> a.length === 4 && pares[0].length === 5 && pares[0][0] === a[0] && falaUmaLetra(pares[0], a));
}
