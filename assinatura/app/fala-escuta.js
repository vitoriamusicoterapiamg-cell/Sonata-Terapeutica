// ---------- fale com a Tia Vitória: quando a fala começa e termina ----------
// Recebe a força de cada pedacinho de som e decide a hora de desligar o microfone e o trecho que vale enviar.
// A cada pedacinho, olha a gravação inteira de novo: o fundo da sala é o som mais fraco ouvido até ali, e fala é o que
// se destaca dele. Assim funciona também quando o tablet aumenta o volume sozinho e o fundo fica alto.
// Um barulho curto não conta como fala. No primeiro segundo, quando ainda se ouve o toque na tela, o som precisa
// durar um pouco mais para valer.
const FALA_FALA_MINIMA = 0.12, FALA_TOQUE = 1, FALA_SILENCIO = 1.1, FALA_MAXIMO = 4.5;   // segundos
function falaEscuta(porBloco, espera){
  const forcas = [];
  let comeco = -1, fala = null;            // comeco: primeiro bloco com som (alguns tablets começam mandando só zeros)
  function procurar(){                     // {inicio, ultimo} da última fala, em blocos, ou null
    if(comeco < 0) return null;
    const ordem = forcas.slice(comeco).sort((a, b)=> a - b), forte = ordem[ordem.length - 1];
    const fundo = Math.max(0.0005, ordem[Math.floor(ordem.length * 0.15)]);
    if(forte < Math.max(0.006, fundo * 2.5)) return null;
    const limite = Math.max(0.004, Math.min(fundo * 4, Math.sqrt(fundo * forte)));
    let achada = null, inicio = -1, ultimo = -1, seguidos = 0, maisSeguidos = 0;
    const fechar = ()=>{
      const minimo = FALA_FALA_MINIMA + (inicio * porBloco < FALA_TOQUE ? 0.08 : 0);
      if(inicio >= 0 && maisSeguidos * porBloco >= minimo) achada = {inicio: achada && (inicio - achada.ultimo) * porBloco < FALA_SILENCIO ? achada.inicio : inicio, ultimo};
      inicio = -1; maisSeguidos = 0;
    };
    for(let i = comeco; i < forcas.length; i++){
      if(forcas[i] > limite){
        if(inicio < 0) inicio = i;
        ultimo = i; maisSeguidos = Math.max(maisSeguidos, ++seguidos);
      }else{
        seguidos = 0;
        if((i - ultimo) * porBloco > 0.6) fechar();
      }
    }
    fechar();
    return achada;
  }
  return {
    // devolve true quando já pode desligar
    bloco(forca){
      forcas.push(forca);
      const n = forcas.length;
      if(comeco < 0 && forca > 0.00001) comeco = n - 1;
      fala = procurar();
      if(fala && ((n - 1 - fala.ultimo) * porBloco > FALA_SILENCIO || (n - fala.inicio) * porBloco > FALA_MAXIMO)) return true;
      return n * porBloco > espera + (fala ? FALA_MAXIMO : 0);
    },
    // [primeiro, último) bloco para enviar, ou null se ninguém falou
    trecho(manual){
      const n = forcas.length, forte = Math.max(0, ...forcas);
      let de, ate = n;
      if(fala){ de = fala.inicio - Math.ceil(0.5 / porBloco); ate = fala.ultimo + Math.ceil(0.8 / porBloco); }
      // sem fala clara: manda a volta do som mais forte, se houver, e o reconhecimento decide
      else if(forte > (manual ? 0.002 : 0.012)) de = forcas.indexOf(forte) - Math.ceil(1.5 / porBloco);
      else return null;
      de = Math.max(0, de);
      return [de, Math.min(n, ate, de + Math.floor(5.5 / porBloco))];
    },
    // força do fundo da sala, para o teste das 100 palavras
    fundo(){ const o = forcas.slice(Math.max(0, comeco)).sort((a, b)=> a - b); return o[Math.floor(o.length * 0.15)] || 0; },
  };
}
