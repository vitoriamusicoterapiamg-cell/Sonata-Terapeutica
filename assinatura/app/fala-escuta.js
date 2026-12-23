// ---------- fale com a Tia Vitória: quando a fala começa e termina ----------
// Recebe a força de cada pedacinho de som e decide a hora de desligar o microfone e o trecho que vale enviar.
// Um barulho curto não conta como fala: continua esperando a criança. No primeiro segundo, quando ainda
// se ouve o toque na tela, o som precisa durar um pouco mais para valer.
const FALA_FALA_MINIMA = 0.12, FALA_TOQUE = 1, FALA_SILENCIO = 1.1, FALA_MAXIMO = 4.5;   // segundos
function falaEscuta(porBloco, espera){
  let n = 0, ruido = 1, inicio = -1, ultimo = -1, seguidos = 0, maisSeguidos = 0, forte = 0, blocoForte = -1;
  const falou = ()=> inicio >= 0 && maisSeguidos * porBloco >= FALA_FALA_MINIMA + (inicio * porBloco < FALA_TOQUE ? 0.08 : 0);
  return {
    // devolve true quando já pode desligar
    bloco(forca){
      const i = n++;
      let voz = false;
      if(forca > 0.00001){                 // o microfone de alguns tablets começa mandando só zeros: não são o silêncio da sala
        ruido = Math.min(forca, ruido * 1.02, 0.03);   // teto: a própria fala, se vier primeiro, não vira o ruído da sala
        if(forca > forte){ forte = forca; blocoForte = i; }
        voz = forca > Math.max(0.006, ruido * 2.5);
      }
      seguidos = voz ? seguidos + 1 : 0;
      if(voz){
        if(inicio < 0){ inicio = i; maisSeguidos = 0; }
        ultimo = i; maisSeguidos = Math.max(maisSeguidos, seguidos);
      }
      const calado = (i - ultimo) * porBloco;
      if(inicio >= 0 && !falou() && calado > 0.6) inicio = -1;
      if(falou() && (calado > FALA_SILENCIO || (i - inicio) * porBloco > FALA_MAXIMO)) return true;
      return n * porBloco > espera && !(inicio >= 0 && calado < FALA_SILENCIO && n * porBloco < espera + FALA_MAXIMO);
    },
    // [primeiro, último) bloco para enviar, ou null se ninguém falou
    trecho(manual){
      let de;
      if(falou()) de = inicio - Math.ceil(0.5 / porBloco);
      // sem fala clara: manda a volta do som mais forte, se houver, e o reconhecimento decide
      else if(forte > (manual ? 0.002 : 0.012)) de = blocoForte - Math.ceil(1.5 / porBloco);
      else return null;
      de = Math.max(0, de);
      return [de, Math.min(n, de + Math.floor(5.5 / porBloco))];
    },
  };
}
