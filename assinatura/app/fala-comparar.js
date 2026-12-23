// ---------- fale com a Tia Vitória: o que foi entendido é a palavra esperada? ----------
// Compara textos. Não avalia articulação: só diz se o reconhecimento entendeu a palavra.
const falaSemAcento = t=> t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const falaLimpar = t=> falaSemAcento(String(t || '').toLowerCase().normalize('NFC').replace(/ç/g, 'ss')).replace(/[^a-z\s]/g, ' ').trim().replace(/\s+/g, ' ');
// Escritas diferentes para o mesmo som: "chave" e "xave", "maçã" e "massa".
const falaSom = t=> t.replace(/ch/g, 'x').replace(/ss|c(?=[ei])/g, 's').replace(/qu(?=[ei])/g, 'k').replace(/c/g, 'k')
  .replace(/z/g, 's').replace(/\bh/g, '').replace(/rr/g, 'r').replace(/ll/g, 'l').replace(/w/g, 'v').replace(/y/g, 'i')
  .replace(/l\b/g, 'u').replace(/(.)\1+/g, '$1');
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
  const ditas = [...partes, ...partes.slice(1).map((x, i)=> partes[i] + x)].map(falaSom);
  const alvos = [palavra, ...aceitas].map(p=> falaSom(falaLimpar(p).replace(/ /g, '')));
  const proibidas = outras.flatMap(p=>{ const l = falaLimpar(p); return [l.replace(/ /g, ''), ...l.split(' ')]; }).map(falaSom);
  return ditas.some(d=> alvos.some(a=>
    d === a || d === a + 's' || (a.length > 3 && (d === 'o' + a || d === 'a' + a))
    // palavra curta não tem folga: "pato" e "gato", "bola" e "bolo" são palavras diferentes
    || (a.length >= 5 && !proibidas.includes(d) && falaUmaLetra(d, a))));
}
