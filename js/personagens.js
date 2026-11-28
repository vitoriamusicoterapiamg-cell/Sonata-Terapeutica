// ---------- personagens desenhados (sprites) ----------
// Os personagens são as folhas de sprites da turminha (js/sprites-dados.js). Cada folha
// tem um "mapa de regiões" que diz quais pixels são pele, cabelo, roupa e calça; para
// trocar uma cor, cada pixel da região recebe o novo tom mantendo a luz e a sombra do
// desenho (a conta é feita no espaço de cor LAB: muda o tom, preserva os claros e escuros).
//
// Folha: 8 colunas × 4 linhas — linha 0 andar →, 1 andar ←, 2 pular →, 3 pular ←.
// Pulo: 0 parada, 1 preparação, 2 impulso, 3 subida, 4 auge, 5 descida, 6 aterrissagem, 7 parada.

const SPRITES = window.SONATA_SPRITES || {};
const REGIAO = {pele: 1, cabelo: 2, roupa: 3, calca: 4};
const ALTURA_PARADO = 101.5;      // altura do personagem parado na folha (todos iguais)

// ----- cores (sRGB ⇄ LAB) -----
function rgbParaLab(r, g, b){
  const lin = v=>{ v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const R = lin(r), G = lin(g), B = lin(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y =  R * 0.2126 + G * 0.7152 + B * 0.0722;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = t=> t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = f(x); y = f(y); z = f(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function labParaRgb(L, a, b){
  let y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
  const f = t=>{ const t3 = t * t * t; return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787; };
  x = f(x) * 0.95047; y = f(y); z = f(z) * 1.08883;
  const R =  x * 3.2406 + y * -1.5372 + z * -0.4986;
  const G =  x * -0.9689 + y * 1.8758 + z * 0.0415;
  const B =  x * 0.0557 + y * -0.2040 + z * 1.0570;
  const g = v=>{ v = v > 0.0031308 ? 1.055 * Math.pow(v, 1 / 2.4) - 0.055 : 12.92 * v; return Math.max(0, Math.min(255, Math.round(v * 255))); };
  return [g(R), g(G), g(B)];
}
function hexParaLab(hex){
  const n = parseInt(hex.replace('#', ''), 16);
  return rgbParaLab(n >> 16, (n >> 8) & 255, n & 255);
}

// ----- carregar um modelo (folha + mapa de regiões) -----
const modelosCarregados = {};
function carregarImagem(src){
  return new Promise((ok, erro)=>{ const im = new Image(); im.onload = ()=> ok(im); im.onerror = erro; im.src = src; });
}
function carregarModelo(id){
  if(!modelosCarregados[id]) modelosCarregados[id] = (async ()=>{
    const m = SPRITES[id];
    const [img, reg] = await Promise.all([carregarImagem(m.folha), carregarImagem(m.regioes)]);
    const w = img.width, h = img.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(img, 0, 0);
    const pixels = g.getImageData(0, 0, w, h);
    g.clearRect(0, 0, w, h); g.drawImage(reg, 0, 0);
    const r = g.getImageData(0, 0, w, h).data;
    const rotulos = new Uint8Array(w * h);
    const lab = new Float32Array(w * h * 3);
    // mediana de cada canal LAB por região (por histograma), usada como "cor base" da região
    const hist = {};
    for(let i = 0; i < w * h; i++){
      const rot = r[i * 4];
      if(!rot || pixels.data[i * 4 + 3] === 0) continue;
      rotulos[i] = rot;
      const v = rgbParaLab(pixels.data[i * 4], pixels.data[i * 4 + 1], pixels.data[i * 4 + 2]);
      lab[i * 3] = v[0]; lab[i * 3 + 1] = v[1]; lab[i * 3 + 2] = v[2];
      const hs = hist[rot] = hist[rot] || [new Uint32Array(101), new Uint32Array(256), new Uint32Array(256), 0];
      hs[0][Math.round(v[0])]++; hs[1][Math.round(v[1]) + 128]++; hs[2][Math.round(v[2]) + 128]++; hs[3]++;
    }
    const mediana = (hs, k, desloc)=>{ let s = 0; for(let i = 0; i < hs[k].length; i++){ s += hs[k][i]; if(s >= hs[3] / 2) return i - desloc; } return 0; };
    const base = {};
    for(const rot in hist) base[rot] = [mediana(hist[rot], 0, 0), mediana(hist[rot], 1, 128), mediana(hist[rot], 2, 128)];
    return {m, w, h, pixels, rotulos, lab, base};
  })();
  return modelosCarregados[id];
}

// ----- folha com as cores escolhidas -----
// aparencia: {modelo, pele, cabelo, roupa, calca}; cada cor é '#rrggbb' ou null (= cor original do desenho)
const folhasPintadas = new Map();
function folhaPintada(ap){
  const chave = [ap.modelo, ap.pele, ap.cabelo, ap.roupa, ap.calca].join('|');
  if(!folhasPintadas.has(chave)) folhasPintadas.set(chave, (async ()=>{
    const d = await carregarModelo(ap.modelo);
    const alvo = {};
    for(const nome in REGIAO) if(ap[nome] && d.base[REGIAO[nome]]) alvo[REGIAO[nome]] = hexParaLab(ap[nome]);
    const saida = new ImageData(new Uint8ClampedArray(d.pixels.data), d.w, d.h);
    const px = saida.data;
    for(let i = 0; i < d.w * d.h; i++){
      const rot = d.rotulos[i];
      if(!rot || !alvo[rot]) continue;
      const t = alvo[rot], b = d.base[rot];
      const rgb = labParaRgb(
        t[0] + (d.lab[i * 3] - b[0]),                 // claridade: mantém luz e sombra do desenho
        t[1] + (d.lab[i * 3 + 1] - b[1]) * 0.5,       // tom: segue a cor nova
        t[2] + (d.lab[i * 3 + 2] - b[2]) * 0.5);
      px[i * 4] = rgb[0]; px[i * 4 + 1] = rgb[1]; px[i * 4 + 2] = rgb[2];
    }
    const c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
    c.getContext('2d').putImageData(saida, 0, 0);
    return {canvas: c, m: d.m};
  })());
  return folhasPintadas.get(chave);
}

// ----- qual quadro mostrar -----
// estado: {noChao, vx, vy, olhando (1 ou -1), passo (avança enquanto anda), aterrissou (s restantes)}
function quadroDoPersonagem(e){
  const direita = e.olhando >= 0;
  if(!e.noChao){
    let q;
    if(e.vy < -450) q = 2;          // impulso
    else if(e.vy < -150) q = 3;     // subida
    else if(e.vy < 150) q = 4;      // auge
    else q = 5;                     // descida
    return [direita ? 2 : 3, q];
  }
  if(e.aterrissou > 0) return [direita ? 2 : 3, 6];
  if(Math.abs(e.vx) > 1) return [direita ? 0 : 1, 1 + Math.floor(e.passo * 1.1) % 7];
  return [direita ? 0 : 1, 0];
}

// Desenha um quadro com os pés em (x, yPes), com o personagem parado medindo `altura` px.
// Devolve onde ficou a mão da frente (para desenhar o que ele segura).
function desenharQuadroPersonagem(g, folha, linha, coluna, x, yPes, altura){
  const m = folha.m;
  const e = altura / ALTURA_PARADO;
  const w = m.largura * e, h = m.altura * e;
  const x0 = x - w / 2, y0 = yPes - m.pesY * e;
  g.drawImage(folha.canvas, coluna * m.largura, linha * m.altura, m.largura, m.altura, x0, y0, w, h);
  const mao = m.maos[linha * 8 + coluna];
  return {x: x0 + mao[0] * e, y: y0 + mao[1] * e};
}
