// Confere quando o microfone começa e para, com as 100 palavras gravadas em situações difíceis: node testes/escuta.mjs
// Precisa do ffmpeg.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const app = new URL('../app/', import.meta.url), falaEscuta = vm.runInNewContext(readFileSync(new URL('fala-escuta.js', app), 'utf8') + 'falaEscuta');
const TAXA = 48000, BLOCO = 2048, porBloco = BLOCO / TAXA;
const frases = ['agora-e-a-sua-vez', 'muito-bem', 'o-que-e-isso', 'vamos-tentar-mais-uma-vez', 'voce-ganhou-uma-nota-musical'];
const sons = readdirSync(new URL('voz/', app)).filter(f => f.endsWith('.mp3') && !f.includes('-devagar') && !frases.includes(f.slice(0, -4))).map(f => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', fileURLToPath(new URL('voz/' + f, app)), '-f', 'f32le', '-ac', '1', '-ar', String(TAXA), '-'], { maxBuffer: 1e8 });
  const w = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), pico = w.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  let de = 0, ate = w.length; while (Math.abs(w[de]) < pico * 0.06) de++; while (Math.abs(w[ate - 1]) < pico * 0.06) ate--;
  return { f, w: w.map(x => x / pico), de: de / TAXA, ate: ate / TAXA };
});
assert.equal(sons.length, 100);
let semente = 1; const ruido = () => { semente = semente * 16807 % 2147483647; return semente / 1073741823.5 - 1; };
const casos = { 'sala quieta': {}, 'fala muito baixa': { volume: 0.06, fundo: 0.001 }, 'sala com ruído': { fundo: 0.02 }, 'zeros no começo e ruído': { fundo: 0.02, zeros: 3 }, 'toque na tela': { toque: 0.3 },
  'dois toques': { toque: 0.3, toques: 2 }, 'fala logo ao ligar': { espera: 0.05 }, 'demora para falar': { espera: 5.5 }, 'silêncio digital até a fala': { fundo: 0, espera: 1.5 },
  // como no tablet: o volume automático deixa o fundo da sala alto
  'fundo alto': { fundo: 0.09, volume: 1, tolera: 10 }, 'fundo alto e demora': { fundo: 0.09, volume: 1, espera: 5, tolera: 10 },
  // o caso mais difícil: a palavra vai inteira, mas às vezes o microfone espera até o fim
  'fundo alto e fala logo': { fundo: 0.09, volume: 1, espera: 0.05, tolera: 50 } };
for (const [nome, { volume = 0.5, fundo = 0.003, zeros = 0, toque = 0, toques = 1, espera = 2, tolera = 2 }] of Object.entries(casos)) {
  const ruins = []; let demorou = 0;
  for (const { f, w, de, ate } of sons) {
    const x = Float32Array.from({ length: TAXA * 13 }, () => ruido() * fundo * 1.7);
    x.fill(0, 0, zeros * BLOCO);
    for (let t = 0; toque && t < toques; t++) for (let i = 0; i < TAXA * 0.12; i++) x[Math.round(TAXA * (0.2 + t * 0.5)) + i] += toque * ruido() * Math.exp(-i / TAXA / 0.04);
    w.forEach((v, i) => { x[Math.round(espera * TAXA) + i] += v * volume; });
    const e = falaEscuta(porBloco, 7); let n = 0;
    for (; (n + 1) * BLOCO <= x.length;) { let s = 0; for (let j = n * BLOCO; j < (n + 1) * BLOCO; j++) s += x[j] * x[j]; n++; if (e.bloco(Math.sqrt(s / BLOCO))) break; }
    const t = e.trecho(false); if (n * porBloco - espera - ate > 1.6) demorou++;
    if (!t || t[0] * porBloco > espera + de + 0.02 || t[1] * porBloco < espera + ate - 0.05) ruins.push(f);
    if (t) assert((t[1] - t[0]) * porBloco <= 5.6);
  }
  console.log(`${nome}: ${100 - ruins.length} de 100 inteiras, ${demorou} demoraram para desligar`, ruins.join(' '));
  assert(!ruins.length && demorou <= tolera, nome);
}
const quieto = falaEscuta(porBloco, 7); let n = 0; while (!quieto.bloco(0.002 + 0.0005 * Math.sin(n))) n++;
assert.equal(quieto.trecho(false), null); assert(n * porBloco < 7.1); console.log('ninguém falou: não envia nada');
