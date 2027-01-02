/**
 * Gravuras em pontos (Bayer 8×8, 1 ponto = 2px). Portado de prototipos/telas/comum/pontos.js.
 * Usar pelo componente Gravura.astro. R = tom, G = recorte.
 * data-luz: sempre claro sobre escuro. data-foco: ponto que fica no centro quando há corte. data-pe: alinha ao pé.
 * data-onda="0.4": ondula abaixo dessa fração. data-estrelas: pontos claros piscam.
 * data-densidade="0..1": quantidade de tinta; muda aos poucos quando o atributo muda.
 */
const P = 2;
let M = [[0]];
for (let n = 1; n < 8; n *= 2)
  M = [...M.map((r) => [...r.map((v) => 4 * v), ...r.map((v) => 4 * v + 2)]), ...M.map((r) => [...r.map((v) => 4 * v + 3), ...r.map((v) => 4 * v + 1)])];
/** Limiares da trama 8×8, de 0 a 1, em linha. */
export const BAYER = Float32Array.from({ length: 64 }, (_, i) => (M[i >> 3][i & 7] + 0.5) / 64);

interface Arte { cv: HTMLCanvasElement; img: HTMLImageElement; dens: number; W: number; H: number; chave: string; tom?: Float32Array; corte?: Float32Array }

export function iniciarPontos() {
  const raiz = document.documentElement;
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  const artes = new Map<Element, Arte>();
  let t = 0;

  const medir = (a: Arte) => {
    const { cv, img } = a, W = Math.round(cv.clientWidth / P), H = Math.round(cv.clientHeight / P);
    if (!W || !H) return;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const o = document.createElement('canvas');
    o.width = W; o.height = H;
    const c = o.getContext('2d', { willReadFrequently: true })!;
    const s = Math.max(W / img.width, H / img.height), f = +(cv.dataset.foco ?? 0.5), w = img.width * s, h = img.height * s;
    const x = Math.min(0, Math.max(W - w, W / 2 - w * f)), y = cv.dataset.pe !== undefined ? H - h : 0;
    c.fillStyle = '#f00';
    c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = Math.abs(s - 1) > 0.02;
    c.drawImage(img, Math.round(x), Math.round(y), w, h);
    const d = c.getImageData(0, 0, W, H).data;
    a.tom = new Float32Array(W * H); a.corte = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { a.tom[i] = d[i * 4] / 255; a.corte[i] = d[i * 4 + 1] / 255; }
    a.W = W; a.H = H; a.chave = '';
    pintar(a);
  };

  const pintar = (a: Arte) => {
    const { cv, W, H, tom, corte } = a;
    if (!tom || !corte || !cv.clientWidth) return;
    const v = cv.getBoundingClientRect();
    if (v.bottom < -40 || v.top > innerHeight + 40) return;
    const luz = raiz.dataset.modo === 'noite' || cv.dataset.luz !== undefined;
    const onda = !parado.matches && cv.dataset.onda ? +cv.dataset.onda : 0, estrelas = !parado.matches && cv.dataset.estrelas !== undefined;
    const alvo = +(cv.dataset.densidade || 1);
    a.dens = parado.matches || Math.abs(alvo - a.dens) < 0.02 ? alvo : a.dens + (alvo - a.dens) * 0.3;
    const chave = [luz, onda || estrelas ? t : 0, a.dens.toFixed(2)].join();
    if (chave === a.chave) return;
    a.chave = chave;
    const c = cv.getContext('2d')!, im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer), cor = luz ? 0xffacbec9 : 0xff1d2423, K = a.dens;
    for (let y = 0; y < H; y++) {
      const q = onda ? Math.max(0, y / H - onda) : 0, dx = q ? Math.round(Math.sin(y / 9 + t * 0.42) * Math.min(2.2, q * 9)) : 0;
      for (let x = 0; x < W; x++) {
        const i = y * W + x, j = dx ? y * W + Math.min(W - 1, Math.max(0, x + dx)) : i, lim = BAYER[(y & 7) * 8 + (x & 7)];
        let g = Math.min(1, Math.max(0, (tom[j] - 0.5) * 1.25 + 0.57));
        if (estrelas && y < H * 0.52 && g > 0.62 && (x * 31 + y * 17 + t) % 23 < 5) g = 0.1;
        if (luz ? g * corte[i] * K > lim : (1 - g) * corte[i] * K > lim) d[i] = cor;
      }
    }
    c.putImageData(im, 0, 0);
  };

  const todas = () => artes.forEach(pintar);
  const ro = new ResizeObserver((es) => requestAnimationFrame(() => es.forEach((e) => { const a = artes.get(e.target); if (a) medir(a); })));
  // só baixa a gravura que está na tela ou perto dela: em Temas são mais de quarenta
  const perto = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { perto.unobserve(e.target); abrir(e.target as HTMLCanvasElement); } }), { rootMargin: '700px 0px' });
  const abrir = (cv: HTMLCanvasElement) => {
    const img = new Image();
    img.src = `/arte/${cv.dataset.pasta ?? 'gravuras'}/${cv.dataset.gravura}.png`;
    img.decode().then(() => {
      artes.set(cv, { cv, img, dens: +(cv.dataset.densidade || 1), W: 0, H: 0, chave: '' });
      ro.observe(cv);
    }, () => {});
  };
  for (const cv of document.querySelectorAll<HTMLCanvasElement>('canvas[data-gravura]')) perto.observe(cv);
  let pedido = 0;
  addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; todas(); }); }, { passive: true });
  addEventListener('modo', todas);
  setInterval(() => { if (!document.hidden) { t++; todas(); } }, 260);
}
