/**
 * Cenário do modo livro em 1 bit: cada ponto é tinta ou preto. Portado de prototipos/leitor/comum/cena.js.
 * Velas em trama Bayer, fumaça e luz na mesa em grão, raios em bolinhas de tamanho variável.
 * montar() posiciona as velas em volta do livro; quadro() desenha; velas guarda o estado de cada chama.
 */
import moldes from './moldes.json';
import { BAYER } from './pontos';

type Cor = readonly number[];
interface Raio { a: number; l: number; e: number; w: number; o: number; p: number; vai: number }
export interface Vela {
  acesa: boolean;
  /** Força da chama, de 0 a 1; acompanha `acesa` aos poucos. */
  f: number;
  /** Tremor da luz, em torno de 1. */
  luz: number;
  /** Pavio, em pontos do cenário. */
  x: number; y: number;
  /** Altura da chama, em pontos. */
  a: number;
  /** Segundo em que foi apagada, para a fumaça. */
  fumo: number;
  /** Semente do tremor. */
  s: number;
  raios: Raio[];
  cy: number; r1: number; R: number;
}
interface Peca { v: Vela; x: number; y: number; w: number; h: number; tom: Float32Array; luz: Float32Array; corte: Uint8Array }
interface Caixa { x: number; y: number; w: number; h: number }

const PRETO = [11, 11, 10], OSSO = [240, 229, 190], AMBAR = [226, 138, 48], BRASA = [255, 186, 84], CLARO = [255, 240, 200];
const SALA = [104, 82, 58], GASTO = [38, 37, 33], FRIO = [126, 136, 148], SALA_FRIA = [44, 50, 58], PAVIO = [8, 7, 6], FUMACA = [214, 208, 190];

export const misturar = (a: Cor, b: Cor, k: number) => a.map((v, i) => v + (b[i] - v) * k);
/** Sequência pseudoaleatória fixa: o cenário é sempre o mesmo. */
const sorteio = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const ruido = (t: number, s: number) =>
  (Math.sin(t * 1.7 + s) + Math.sin(t * 3.1 + s * 2.3) * 0.6 + Math.sin(t * 7.3 + s * 1.7) * 0.35 + Math.sin(t * 12.7 + s * 0.9) * 0.18) / 2.13;

const GRAO = Float32Array.from({ length: 65536 }, sorteio(9));
const grao = (x: number, y: number) => GRAO[((y & 255) << 8) | (x & 255)];

const pincel = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
};
const carregar = (src: string) => new Promise<HTMLImageElement>((ok) => {
  const i = new Image();
  i.onload = i.onerror = () => ok(i);
  i.src = src;
});

export async function criarCena(tela: HTMLCanvasElement) {
  const cx = tela.getContext('2d')!;
  const [fundo, ...imagens] = await Promise.all([carregar('/arte/livro/biblioteca.webp'), ...moldes.map((m) => carregar(`/arte/livro/molde-${m.nome}.webp`))]);

  const velas: Vela[] = [0, 1, 2].map((i) => {
    const r = sorteio(i * 991 + 17);
    r();
    return {
      acesa: true, f: 1, luz: 1, x: 0, y: 0, a: 24, fumo: -9, s: i * 37.7 + 3, cy: 0, r1: 0, R: 0,
      // ângulo, comprimento, espessura e ondulação de cada raio
      raios: Array.from({ length: 11 }, (_, k) => ({ a: ((k + r() * 0.5) / 11) * 6.283, l: 0.45 + r() * 0.55, e: 1.7 + r() * 2.3, w: (r() - 0.5) * 0.5, o: 2 + r() * 5, p: r() * 6, vai: 0 })),
    };
  });

  let W = 0, H = 0, P = 2, celula = 5, mesa = 0, uma = false;
  let im: ImageData, d: Uint8ClampedArray, sala: Float32Array, riscos: Uint8Array, coberto: Uint8Array;
  let pecas: Peca[] = [], fagulhas: { x: number; y: number; n: number; d: number; s: number }[] = [];

  /** Molde da vela reduzido ao tamanho da tela, com o topo da cera em `topo`. */
  const por = (i: number, centro: number, topo: number, e: number, corte = Infinity) => {
    const m = moldes[i], v = velas[i], w = Math.round(m.w * e), h = Math.round(m.h * e), q = pincel(w, h);
    q.imageSmoothingQuality = 'high';
    q.drawImage(imagens[i], 0, 0, w, h);
    const px = q.getImageData(0, 0, w, h).data;
    const o: Peca = { v, x: Math.round(centro - w / 2), y: Math.round(topo - m.topo * e), w, h: Math.min(h, corte), tom: new Float32Array(w * h), luz: new Float32Array(w * h), corte: new Uint8Array(w * h) };
    for (let n = 0; n < w * h; n++) { o.corte[n] = px[n * 4 + 3] > 120 ? 1 : 0; o.tom[n] = px[n * 4] / 255; o.luz[n] = px[n * 4 + 1] / 255; }
    pecas.push(o);
    v.x = Math.round(centro); v.y = Math.round(topo + 3 * e);
  };

  const montar = (c: { P: number; uma: boolean; livro: Caixa }) => {
    P = c.P; uma = c.uma;
    W = tela.width = Math.ceil(innerWidth / P); H = tela.height = Math.ceil(innerHeight / P);
    im = cx.createImageData(W, H); d = im.data; celula = uma ? 4 : 5;
    const L: Caixa = { x: c.livro.x / P, y: c.livro.y / P, w: c.livro.w / P, h: c.livro.h / P };
    mesa = uma ? H : H - Math.round(64 / P);

    // biblioteca ao fundo, só onde a luz alcança
    const g = pincel(W, H), alto = uma ? H * 0.5 : mesa, s = Math.max(W / (fundo.width || 1), alto / (fundo.height || 1));
    g.drawImage(fundo, (W - fundo.width * s) / 2, 0, fundo.width * s, fundo.height * s);
    const px = g.getImageData(0, 0, W, H).data;
    sala = new Float32Array(W * H);
    for (let i = 0; i < W * mesa; i++) sala[i] = (px[i * 4] / 255) ** 1.5;

    // superfície preta gasta: riscos e lascas, mais densos nas bordas da tela
    riscos = new Uint8Array(W * H);
    const r = sorteio(77);
    for (let n = 0; n < (W * H) / 420; n++) {
      const x = r() < 0.6 ? (r() < 0.5 ? r() ** 2 * W * 0.14 : W - r() ** 2 * W * 0.14) : r() * W;
      const y = r() < 0.5 ? r() * H : r() < 0.5 ? r() ** 2 * H * 0.1 : H - r() ** 2 * H * 0.16;
      const a = r() * 6.3, l = r() < 0.2 ? 4 + r() * 22 : 1 + r() * 3;
      for (let k = 0; k < l; k++) {
        const X = (x + Math.cos(a) * k) | 0, Y = (y + Math.sin(a) * k) | 0;
        if (X >= 0 && Y >= 0 && X < W && Y < H && r() < 0.75) riscos[Y * W + X] = 1;
      }
    }

    pecas = []; fagulhas = [];
    if (uma) { // três tocos atrás do livro, acima da página
      const y = Math.round(L.y) + 4;
      por(0, W * 0.17, y - 25, 0.62, 46); por(1, W * 0.74, y - 31, 0.95, 52); por(2, W * 0.9, y - 14, 0.58, 40);
      [19, 18, 14].forEach((a, i) => { velas[i].a = a; });
    } else { // uma à esquerda, duas à direita
      const m = L.x, k = Math.min(1.35, m / 82), D = L.x + L.w, pe = H - Math.round(16 / P), alt = Math.min(k, (H - 70) / 250);
      const e1 = Math.min(k * 1.02, alt * 1.1), e2 = Math.min(k * 0.98, alt), e3 = k * 0.74;
      por(0, m * 0.47, pe - 213 * e1, e1); por(1, D + m * 0.36, pe - 8 * k - 238 * e2, e2); por(2, D + m * 0.71, pe - 58 * e3 + 4, e3);
      [36, 29, 27].forEach((a, i) => { velas[i].a = a * k; });
    }

    // só se pinta o que o livro não cobre; a folga deixa a cena chegar até a borda irregular das folhas
    const fx = (uma ? 16 : 36) / P, fy = 22 / P;
    coberto = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      coberto[y * W + x] = x > L.x + fx && x < L.x + L.w - fx && y > L.y + fy && y < L.y + L.h - fy ? 1 : 0;
  };

  const ponto = (x: number, y: number, c: Cor) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const q = (y * W + x) * 4;
    d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2];
  };
  const trama = (x: number, y: number) => BAYER[(y & 7) * 8 + (x & 7)];

  const pintarFundo = (acesas: Vela[], cor: number) => {
    const cSala = misturar(SALA_FRIA, SALA, cor), alcance = uma ? 900 : 2600, ganho = uma ? 0.9 : 1.35;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const q = i * 4;
      d[q + 3] = 255;
      if (coberto[i]) continue;
      let c: Cor = riscos[i] ? GASTO : PRETO;
      if (y < mesa) {
        if (sala[i]) {
          let L = 0.2 * (1 - cor);
          for (const v of acesas) { const dx = x - v.x, dy = y - v.cy; L += (v.f * v.luz * 0.95) / (1 + (dx * dx + dy * dy) / alcance); }
          if (sala[i] * L * ganho > 0.1 + trama(x, y) * 0.9) c = cSala;
        }
      } else for (const v of acesas) {
        const e = ((x - v.x) / (v.a * 1.9)) ** 2 + ((y - H + (14 / P) * 2) / 13) ** 2;
        if (e < 1 && (1 - e) * 0.62 * v.f * v.luz > grao(x, y)) { c = AMBAR; break; }
      }
      d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2];
    }
  };

  /** Raios em meio-tom: cada célula vira uma bolinha cujo raio é a luz que chega ali. */
  const pintarRaios = (v: Vela) => {
    const C = celula, x0 = Math.max(0, Math.floor((v.x - v.R) / C)), x1 = Math.min(W / C, Math.ceil((v.x + v.R) / C));
    const y0 = Math.max(0, Math.floor((v.cy - v.R) / C)), y1 = Math.min(mesa / C, Math.ceil((v.cy + v.R) / C));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const X = i * C + C / 2, Y = j * C + C / 2;
      if (coberto[(Y | 0) * W + (X | 0)]) continue;
      const dx = X - v.x, dy = Y - v.cy, r = Math.hypot(dx, dy * 0.86);
      if (r < v.r1 || r > v.R) continue;
      const a = Math.atan2(dy, dx), u = (r - v.r1) / (v.R - v.r1);
      let raio = 0;
      for (const q of v.raios) {
        const k = a - q.a - q.w * Math.sin(u * q.o + q.p) - q.vai, da = Math.atan2(Math.sin(k), Math.cos(k)), fim = 1 - u / q.l;
        if (Math.abs(da) > 1 || fim <= 0) continue;
        const largura = q.e * (uma ? 0.7 : 1) * (0.5 + fim * 0.6);
        raio = Math.max(raio, Math.exp(-(((r * Math.sin(da)) / largura) ** 2)) * Math.min(1, fim * 1.7 + 0.12));
      }
      const I = v.f * v.luz * ((1 - u) ** 7 * 0.3 + raio * 0.95), rr = Math.min(0.6, Math.max(0, I) ** 0.75 * 0.6) * C;
      if (rr < 0.6) continue;
      const k = Math.ceil(rr), c = I > 0.9 ? BRASA : AMBAR;
      for (let b = -k; b <= k; b++) for (let e = -k; e <= k; e++) if ((b + 0.5) ** 2 + (e + 0.5) ** 2 < rr * rr) {
        const px = (X + e) | 0, py = (Y + b) | 0;
        if (px >= 0 && px < W && py >= 0 && py < mesa && !coberto[py * W + px]) ponto(px, py, c);
      }
    }
  };

  /** Cera: silhueta preta, volume em trama. */
  const pintarPeca = (o: Peca, cor: number) => {
    const f = o.v.f * o.v.luz, ambiente = 0.34 + 0.5 * cor, cVela = misturar(FRIO, OSSO, cor);
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
      const n = j * o.w + i, X = i + o.x, Y = j + o.y;
      if (!o.corte[n] || X < 0 || Y < 0 || X >= W || Y >= H || coberto[Y * W + X]) continue;
      const g = o.tom[n] * ambiente + o.luz[n] * f * 1.05;
      ponto(X, Y, g > 0.04 + trama(X, Y) * 0.86 ? (o.luz[n] * f > 0.5 ? CLARO : cVela) : PRETO);
    }
  };

  const pintarChama = (v: Vela, t: number, parado: boolean, cor: number) => {
    const pavio = Math.max(3, Math.round(v.a * 0.2));
    if (v.f > 0.05) { // miolo cheio, borda que se desfaz em pontos
      const alt = v.a * v.f * (1 + (parado ? 0 : ruido(t * 1.25, v.s) * 0.15)), larg = Math.max(2, v.a * 0.19) * (0.72 + 0.28 * v.f);
      const vento = parado ? 0 : ruido(t * 0.9, v.s + 9) * v.a * 0.17, base = v.y - pavio * 0.35;
      for (let y = Math.floor(-alt * 1.12); y <= 2; y++) {
        const h = Math.max(0, -y / alt), w = larg * Math.pow(1 - Math.min(1, h), 0.68) * Math.min(1, 0.5 + h * 2.8) + 1.2;
        const m = v.x + vento * h * h + (parado ? 0 : Math.sin(t * 9 + h * 5 + v.s) * h * v.a * 0.025);
        for (let x = Math.floor(m - w * 1.5); x <= Math.ceil(m + w * 1.5); x++) {
          const u = Math.abs(x - m) / w, Y = Math.round(base + y), k = trama(x, Y);
          if (1.28 - u - Math.max(0, h - 0.8) * 1.6 < k * 0.62) continue;
          const nucleo = Math.hypot((x - m) / (w * 0.32), (h - 0.17) / 0.11);
          ponto(x, Y, nucleo < 1 && nucleo < 0.45 + k ? [150, 62, 16] : u < 0.62 - 0.25 * h + k * 0.3 ? CLARO : BRASA);
        }
      }
    }
    for (let j = -1; j < pavio; j++) {
      ponto(v.x + (j > pavio * 0.6 ? 1 : 0), v.y - j, v.f > 0.05 && j > pavio * 0.5 ? [120, 40, 10] : PAVIO);
      if (v.a > 20) ponto(v.x + (j > pavio * 0.6 ? 2 : 1), v.y - j, PAVIO);
    }
    if (v.f <= 0.05) { const c = misturar(FRIO, OSSO, cor); for (let j = 1; j < pavio; j++) ponto(v.x - 1, v.y - j, c); }

    const q = t - v.fumo; // fumaça, por quatro segundos
    if (q < 0 || q >= 4 || parado) return;
    for (let j = 0; j < v.a * 3.4 * Math.min(1, q * 0.8); j++) {
      const h = j / (v.a * 3.4), m = v.x + Math.sin(h * 8 - t * 2.2) * h * v.a * 0.34, w = 1 + h * v.a * 0.22, Y = v.y - pavio - j;
      for (let x = Math.floor(m - w * 2); x <= m + w * 2; x++) {
        const g = Math.exp(-(((x - m) / w) ** 2)) * (1 - h) * (1 - q / 4);
        if (g > grao(x, Y + ((t * 14) | 0)) && !coberto[Math.max(0, Y) * W + x]) ponto(x, Y, FUMACA);
      }
    }
  };

  const pintarFagulhas = (acesas: Vela[], t: number) => {
    if (acesas.length && fagulhas.length < 7 && Math.random() < 0.08) {
      const v = acesas[(Math.random() * acesas.length) | 0];
      fagulhas.push({ x: v.x + Math.random() * 4 - 2, y: v.y - v.a, n: t, d: 1.6 + Math.random() * 1.8, s: Math.random() * 9 });
    }
    fagulhas = fagulhas.filter((p) => t - p.n < p.d);
    for (const p of fagulhas) {
      const q = (t - p.n) / p.d;
      ponto(Math.round(p.x + Math.sin(t * 2 + p.s) * 5 * q), Math.round(p.y - q * H * 0.2), q < 0.5 ? CLARO : BRASA);
    }
  };

  /** Desenha o instante `t`, em segundos. Parado: sem tremor, fumaça nem fagulhas. */
  const quadro = (t: number, parado: boolean) => {
    if (!im) return;
    if (parado) t = 3;
    const cor = Math.min(1, (velas.reduce((s, v) => s + v.f, 0) / 3) * 1.6), acesas = velas.filter((v) => v.f > 0.02);
    for (const v of acesas) {
      v.cy = v.y - v.a * 0.5;
      v.r1 = v.a * (uma ? 0.66 : 0.72);
      v.R = (uma ? 52 : 128) * (0.82 + 0.18 * v.luz) * (0.4 + 0.6 * v.f);
      if (!parado) for (const q of v.raios) q.vai = ruido(t * 0.35, q.p * 3) * 0.07;
    }
    pintarFundo(acesas, cor);
    acesas.forEach(pintarRaios);
    for (const o of pecas) pintarPeca(o, cor);
    for (const v of velas) pintarChama(v, t, parado, cor);
    if (!parado) pintarFagulhas(acesas, t);
    cx.putImageData(im, 0, 0);
  };

  return { velas, montar, quadro };
}
export type Cena = Awaited<ReturnType<typeof criarCena>>;
