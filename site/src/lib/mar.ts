/**
 * Gravuras do leitor em pontos, ao vivo. Portado de prototipos/leitor/comum/mar.js.
 * <canvas data-mar="barco afogado navio">: a rolagem dissolve uma gravura na seguinte.
 * data-trilho: seletor do bloco cuja leitura comanda a dissolução. data-quieto: sem ondulação.
 * data-luz: sempre claro sobre escuro. data-largo: preenche a largura, com o centro da gravura no centro.
 * Imagens em /arte/bateau-ivre/, ou no caminho dado ("/arte/textos/autor/texto/topo"): R = tom, G = recorte.
 */
import { BAYER } from './pontos';

const P = 2;
const DIA = 0xff1d2423, LUZ = 0xffacbec9; // ABGR de #23241D e #C9BEAC

interface Quadro { tom: Float32Array; corte: Float32Array }
interface Arte { cv: HTMLCanvasElement; nomes: string[]; trilho: Element | null; quadros: Quadro[]; W: number; H: number; chave: string }

export function iniciarMar() {
  const raiz = document.documentElement;
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  const imagens = new Map<string, HTMLImageElement>();
  const artes: Arte[] = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-mar]')].map((cv) => ({
    cv, nomes: cv.dataset.mar!.split(' '), trilho: cv.dataset.trilho ? document.querySelector(cv.dataset.trilho) : null,
    quadros: [], W: 0, H: 0, chave: '',
  }));
  if (!artes.length) return;
  let t = 0;

  for (const nome of new Set(artes.flatMap((a) => a.nomes))) {
    const img = new Image();
    img.src = nome.startsWith('/') ? `${nome}.png` : `/arte/bateau-ivre/${nome}.png`;
    imagens.set(nome, img);
  }

  const medir = (a: Arte) => {
    const W = Math.round(a.cv.clientWidth / P), H = Math.round(a.cv.clientHeight / P);
    if (!W || !H) return;
    a.W = a.cv.width = W;
    a.H = a.cv.height = H;
    a.chave = '';
    const o = document.createElement('canvas');
    o.width = W; o.height = H;
    const c = o.getContext('2d', { willReadFrequently: true })!;
    a.quadros = a.nomes.map((nome) => {
      const img = imagens.get(nome)!;
      if (a.cv.dataset.largo !== undefined) {
        const s = Math.max(W / img.width, H / img.height);
        c.drawImage(img, (W - img.width * s) / 2, H - img.height * s, img.width * s, img.height * s);
      } else c.drawImage(img, 0, 0, W, H);
      const d = c.getImageData(0, 0, W, H).data, tom = new Float32Array(W * H), corte = new Float32Array(W * H);
      for (let i = 0; i < tom.length; i++) { tom[i] = d[i * 4] / 255; corte[i] = d[i * 4 + 1] / 255; }
      return { tom, corte };
    });
    pintar(a);
  };

  const pintar = (a: Arte) => {
    const { cv, W, H, quadros } = a;
    if (!quadros.length || !cv.clientWidth) return;
    const v = cv.getBoundingClientRect();
    if (v.bottom < -60 || v.top > innerHeight + 60) return;
    const r = (a.trilho ?? cv).getBoundingClientRect();
    const lido = Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / r.height));
    const f = lido * (quadros.length - 1), k = Math.min(Math.max(0, quadros.length - 2), Math.floor(f));
    const mistura = quadros.length > 1 ? Math.min(1, Math.max(0, (f - k - 0.3) / 0.4)) : 0;
    const luz = raiz.dataset.modo === 'noite' || cv.dataset.luz !== undefined;
    const onda = !parado.matches && cv.dataset.quieto === undefined;
    const chave = [lido.toFixed(3), onda ? t : 0, luz].join();
    if (chave === a.chave) return;
    a.chave = chave;

    const A = quadros[k], B = quadros[k + 1] ?? A, c = cv.getContext('2d')!;
    const im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer), cor = luz ? LUZ : DIA, denso = 0.1 - 0.14 * lido;
    for (let y = 0; y < H; y++) {
      const fundo = Math.max(0, y / H - 0.45), dx = onda ? Math.round(Math.sin(y / 11 + t * 0.5) * fundo * 3.2) : 0;
      for (let x = 0; x < W; x++) {
        const i = y * W + x, j = y * W + Math.min(W - 1, Math.max(0, x + dx));
        const q = BAYER[((y + 3) & 7) * 8 + ((x + 5) & 7)] < mistura ? B : A, lim = BAYER[(y & 7) * 8 + (x & 7)];
        const g = Math.min(1, Math.max(0, (q.tom[j] - 0.5) * 1.25 + 0.5 + denso)), m = q.corte[i];
        // dia: só a tinta é desenhada, o papel aparece; noite: só a luz
        if (luz ? g * 0.9 * m > lim : (1 - g) * m > lim) d[i] = cor;
      }
    }
    c.putImageData(im, 0, 0);
  };

  const todas = () => artes.forEach(pintar);
  Promise.all([...imagens.values()].map((i) => i.decode())).then(() => {
    const ro = new ResizeObserver((es) => es.forEach((e) => medir(artes.find((a) => a.cv === e.target)!)));
    artes.forEach((a) => ro.observe(a.cv));
  }, () => {});
  let pedido = 0;
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(() => { pedido = 0; todas(); }); }, { passive: true });
  addEventListener('modo', () => requestAnimationFrame(todas));
  setInterval(() => { if (!parado.matches && !document.hidden) { t++; todas(); } }, 260);
}
