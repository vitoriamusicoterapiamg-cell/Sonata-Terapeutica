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

// ----- imagens de cada modelo -----
const imagensModelo = {};
function carregarImagem(src){
  return new Promise((ok, erro)=>{ const im = new Image(); im.onload = ()=> ok(im); im.onerror = erro; im.src = src; });
}
function carregarModelo(id){
  if(!imagensModelo[id]){
    const m = SPRITES[id];
    imagensModelo[id] = Promise.all([carregarImagem(m.folha), carregarImagem(m.regioes)]).then(([folha, regioes])=> ({m, folha, regioes}));
  }
  return imagensModelo[id];
}

// Pinta um retângulo da folha (a folha inteira ou um quadro só) com as cores escolhidas.
// aparencia: {modelo, pele, cabelo, roupa, calca}; cada cor é '#rrggbb' ou null (= cor do desenho).
// A "cor base" de cada região vem pronta (tools/sprites/exportar_jogo.py).
async function pintar(ap, x, y, w, h){
  const d = await carregarModelo(ap.modelo);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true});
  g.drawImage(d.folha, x, y, w, h, 0, 0, w, h);
  const alvo = {};
  for(const nome in REGIAO) if(ap[nome] && d.m.base[REGIAO[nome]]) alvo[REGIAO[nome]] = hexParaLab(ap[nome]);
  if(Object.keys(alvo).length === 0) return c;          // sem troca de cor: o desenho como é
  const img = g.getImageData(0, 0, w, h), px = img.data;
  const r = document.createElement('canvas'); r.width = w; r.height = h;
  const gr = r.getContext('2d', {willReadFrequently: true});
  gr.drawImage(d.regioes, x, y, w, h, 0, 0, w, h);
  const rot = gr.getImageData(0, 0, w, h).data;
  for(let i = 0; i < w * h; i++){
    const rotulo = rot[i * 4];
    const contorno = rotulo > 10;               // traço do contorno da região (região + 10)
    const t = alvo[contorno ? rotulo - 10 : rotulo];
    if(!t || px[i * 4 + 3] === 0) continue;
    const v = rgbParaLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    let rgb;
    if(contorno){
      // contorno: continua escuro como no desenho, só tingido com a cor nova
      rgb = labParaRgb(v[0], t[1] * 0.45, t[2] * 0.45);
    } else {
      const b = d.m.base[rotulo];
      rgb = labParaRgb(
        t[0] + (v[0] - b[0]),                   // claridade: mantém luz e sombra do desenho
        t[1] + (v[1] - b[1]) * 0.5,             // tom: segue a cor nova
        t[2] + (v[2] - b[2]) * 0.5);
    }
    px[i * 4] = rgb[0]; px[i * 4 + 1] = rgb[1]; px[i * 4 + 2] = rgb[2];
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Guarda só as últimas folhas pintadas (cada uma ocupa alguns MB de memória).
function guardaRecentes(limite){
  const mapa = new Map();
  return (chave, criar)=>{
    if(mapa.has(chave)){ const v = mapa.get(chave); mapa.delete(chave); mapa.set(chave, v); return v; }
    const v = criar(); mapa.set(chave, v);
    while(mapa.size > limite) mapa.delete(mapa.keys().next().value);
    return v;
  };
}
const folhasRecentes = guardaRecentes(3), retratosRecentes = guardaRecentes(30);
const chaveAparencia = ap=> [ap.modelo, ap.pele, ap.cabelo, ap.roupa, ap.calca].join('|');

// Folha inteira pintada (para o jogo): {canvas, m}
function folhaPintada(ap){
  return folhasRecentes(chaveAparencia(ap), ()=>{
    const m = SPRITES[ap.modelo];
    return pintar(ap, 0, 0, m.largura * 8, m.altura * 4).then(canvas=> ({canvas, m}));
  });
}
// Só o quadro "parado, olhando para a direita" pintado (para retratos e miniaturas): {canvas, m}
function retratoPintado(ap){
  return retratosRecentes(chaveAparencia(ap), ()=>{
    const m = SPRITES[ap.modelo];
    return pintar(ap, 0, 0, m.largura, m.altura).then(canvas=> ({canvas, m}));
  });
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
function desenharQuadroPersonagem(g, folha, linha, coluna, x, yPes, altura){
  const m = folha.m;
  const e = altura / m.alturaParado;
  const w = m.largura * e, h = m.altura * e;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(folha.canvas, coluna * m.largura, linha * m.altura, m.largura, m.altura, x - w / 2, yPes - m.pesY * e, w, h);
}
