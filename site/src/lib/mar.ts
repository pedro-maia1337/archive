/**
 * Gravuras do leitor em pontos, ao vivo. Portado de prototipos/leitor/comum/mar.js.
 * <canvas data-mar="barco afogado navio">: a rolagem dissolve uma gravura na seguinte.
 * data-trilho: seletor do bloco cuja leitura comanda a dissolução. data-quieto: sem ondulação.
 * data-luz: sempre claro sobre escuro. data-largo: preenche a largura, com o centro da gravura no centro.
 * data-solta="topo esquerda": desfaz em pontos as beiras retas, quando a gravura não encosta na margem da página.
 * data-movimento="chuva neve": o que se move na cena (movimento.ts). data-brilho="0.5 0.3 0.4": centro e raio da luz.
 * Imagens em /arte/bateau-ivre/, ou no caminho dado ("/arte/textos/autor/texto/topo"): R = tom, G = recorte.
 */
import { balanco, claridade, nevoa, particulas, SOLTOS, type Brilho } from './movimento';
import { BAYER } from './pontos';

const P = 2;
const DIA = 0xff1d2423, LUZ = 0xffacbec9; // ABGR de #23241D e #C9BEAC

interface Quadro { tom: Float32Array; corte: Float32Array }
interface Arte { cv: HTMLCanvasElement; nomes: string[]; trilho: Element | null; quadros: Quadro[]; W: number; H: number; chave: string; quais: Set<string>; brilho?: Brilho; base?: Uint32Array }

export function iniciarMar() {
  const raiz = document.documentElement;
  const parado = matchMedia('(prefers-reduced-motion:reduce)');
  const imagens = new Map<string, HTMLImageElement>();
  const artes: Arte[] = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-mar]')].map((cv) => ({
    cv, nomes: cv.dataset.mar!.split(' '), trilho: cv.dataset.trilho ? document.querySelector(cv.dataset.trilho) : null,
    quadros: [], W: 0, H: 0, chave: '', quais: new Set(cv.dataset.movimento?.split(' ')),
    brilho: cv.dataset.brilho ? (([x, y, r]) => ({ x, y, r }))(cv.dataset.brilho.split(' ').map(Number)) : undefined,
  }));
  if (!artes.length) return;
  // q: passo das partículas, 130 ms; t: passo da água, o dobro
  let q = 0, t = 0;

  const baixar = (nome: string) => {
    const img = imagens.get(nome) ?? new Image();
    if (!imagens.has(nome)) { img.src = nome.startsWith('/') ? `${nome}.png` : `/arte/bateau-ivre/${nome}.png`; imagens.set(nome, img); }
    return img.decode();
  };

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
      const solta = a.cv.dataset.solta ?? '', topo = solta.includes('topo'), esquerda = solta.includes('esquerda');
      const suave = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
      for (let i = 0; i < tom.length; i++) {
        const x = i % W, y = (i / W) | 0;
        tom[i] = d[i * 4] / 255;
        corte[i] = (d[i * 4 + 1] / 255) * (topo ? suave((y + 5 * Math.sin(x / 19)) / 30) : 1) * (esquerda ? suave((x + 7 * Math.sin(y / 17) + 4 * Math.sin(y / 7)) / 34) : 1);
      }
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
    const vivo = !parado.matches, tem = (m: string) => vivo && a.quais.has(m);
    const onda = tem('agua') || (vivo && !a.quais.size && cv.dataset.quieto === undefined);
    const estrelas = tem('estrelas'), nevoeiro = tem('nevoa'), hastes = tem('balanco'), brilho = tem('luz') ? a.brilho : undefined;
    const soltas = SOLTOS.some(tem);
    const chave = [lido.toFixed(3), onda || estrelas || nevoeiro || hastes || brilho ? t : 0, luz].join();
    if (chave === a.chave && !soltas) return;
    const c = cv.getContext('2d')!, im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer), cor = luz ? LUZ : DIA;
    const placa = cv.dataset.largo !== undefined;
    const mostrar = () => {
      if (soltas) particulas(a.quais, d, W, H, q, cor, luz, placa ? undefined : quadros[k].corte);
      c.putImageData(im, 0, 0);
    };
    // a gravura só é refeita quando ela mesma muda; as partículas passam por cima
    if (chave === a.chave && a.base) { d.set(a.base); mostrar(); return; }
    a.chave = chave;

    const A = quadros[k], B = quadros[k + 1] ?? A, denso = 0.1 - 0.14 * lido;
    for (let y = 0; y < H; y++) {
      const fundo = Math.max(0, y / H - 0.45), dx = (onda ? Math.round(Math.sin(y / 11 + t * 0.5) * fundo * 3.2) : 0) + (hastes ? balanco(y, H, t) : 0);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, j = y * W + Math.min(W - 1, Math.max(0, x + dx));
        const f0 = BAYER[((y + 3) & 7) * 8 + ((x + 5) & 7)] < mistura ? B : A, lim = BAYER[(y & 7) * 8 + (x & 7)];
        // `onda` lê o recorte no lugar e as hastes o levam junto
        let g = (f0.tom[j] - 0.5) * 1.25 + 0.5 + denso;
        const m = f0.corte[hastes ? j : i];
        if (nevoeiro) g += nevoa(x, y, H, t);
        if (brilho) g += claridade(brilho, x, y, W, H, t);
        // cada ponto claro do céu apaga na sua vez
        if (estrelas && y < H * 0.62 && g > 0.55 && (x * 31 + y * 17 + t) % 29 < 5) g = 0.08;
        g = Math.min(1, Math.max(0, g));
        // dia: só a tinta é desenhada, o papel aparece; noite: só a luz
        if (luz ? g * 0.9 * m > lim : (1 - g) * m > lim) d[i] = cor;
      }
    }
    if (soltas) a.base = d.slice();
    mostrar();
  };

  const todas = () => artes.forEach(pintar);
  const ro = new ResizeObserver((es) => requestAnimationFrame(() => es.forEach((e) => medir(artes.find((a) => a.cv === e.target)!))));
  // texto longo tem muitas gravuras: cada uma é baixada pouco antes de aparecer
  const perto = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    perto.unobserve(e.target);
    Promise.all(artes.find((a) => a.cv === e.target)!.nomes.map(baixar)).then(() => ro.observe(e.target), () => {});
  }), { rootMargin: '1200px 0px' });
  artes.forEach((a) => perto.observe(a.cv));
  let pedido = 0;
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(() => { pedido = 0; todas(); }); }, { passive: true });
  addEventListener('modo', () => requestAnimationFrame(todas));
  setInterval(() => { if (!parado.matches && !document.hidden) { q++; t = q >> 1; todas(); } }, 130);
}
