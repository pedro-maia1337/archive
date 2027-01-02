/**
 * Modo livro: paginação, folha que vira e luz de velas. Portado de prototipos/leitor/comum/livro.js.
 * O texto vem do HTML da página; a divisão em páginas está em components/livro/paginas.ts.
 */
import { criarDobra } from '../components/livro/dobra';
import { criarPaginas } from '../components/livro/paginas';
import { criarCena, misturar, ruido } from './cena';

type Sentido = 1 | -1;
interface Giro {
  d: Sentido;
  /** Página de onde saiu, para o caso de a folha voltar. */
  de: number;
  /** Andamento, de 0 a 1. */
  q: number;
  /** -1 quando a folha foi solta e está voltando. */
  sinal: Sentido;
  /** Presa ao dedo ou ao mouse. */
  mao: boolean;
  dobrar: (q: number) => void;
}
interface Puxada { id: number; x: number; y: number; beira: -1 | 0 | 1; ultimoX: number; ultimoT: number; v: number; d: Sentido; puxa: boolean }

const achar = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const ler = (k: string) => { try { return localStorage.getItem(`livro.${k}`); } catch { return null; } };
const gravar = (k: string, v: string) => { try { localStorage.setItem(`livro.${k}`, v); } catch { /* sem armazenamento: vale só nesta página */ } };
const versoDoEndereco = () => +(location.hash.match(/^#v(\d+)$/)?.[1] ?? 0);

export async function abrirLivro() {
  const livro = achar('.livro'), calmo = matchMedia('(prefers-reduced-motion:reduce)');
  const voltar = achar<HTMLAnchorElement>('#voltar'), todas = achar('#todas'), ant = achar<HTMLButtonElement>('#ant'), prox = achar<HTMLButtonElement>('#prox');
  const posicao = `${livro.dataset.texto}.posicao`, leitor = voltar.href; // a posição é de cada texto; as velas são de todos
  const paginas = criarPaginas(livro);
  const fontes = ['400 18px "Old Standard TT"', 'italic 18px "Old Standard TT"', '700 18px "Old Standard TT"', '400 18px "Jacquard 24"'].map((f) => document.fonts.load(f));
  const [cena] = await Promise.all([criarCena(achar<HTMLCanvasElement>('#fundo')), paginas.prontas, Promise.allSettled(fontes)]);

  let pos = 0, uma = false, P = 2, giro: Giro | undefined, fila = 0;
  const existe = (n: number) => n >= 0 && n < paginas.total;

  /* ---------- páginas ---------- */
  const trocar = (...novas: HTMLElement[]) => {
    livro.querySelectorAll('.pagina, .malha, .sombra').forEach((e) => e.remove());
    achar('.pe').before(...novas);
  };
  const estatico = () => {
    giro = undefined;
    livro.classList.remove('virando');
    trocar(...(uma ? [paginas.folha('d', pos)] : [paginas.folha('e', pos), paginas.folha('d', pos + 1)]));
    rotulos();
  };
  const rotulos = () => {
    const ultima = paginas.total - paginas.passo(), f = pos / Math.max(1, ultima);
    // a pilha da esquerda cresce conforme a leitura avança
    livro.style.setProperty('--pe', `${26 - 22 * f}px`);
    livro.style.setProperty('--pd', `${uma ? 5 * f : 4 + 22 * f}px`);
    achar('#onde').textContent = uma ? `Página ${pos + 1} de ${paginas.total}` : `Páginas ${pos + 1} e ${pos + 2} de ${paginas.total}`;
    const foco = document.activeElement;
    ant.disabled = pos <= 0;
    prox.disabled = pos >= ultima;
    if (foco === ant && ant.disabled) prox.focus(); else if (foco === prox && prox.disabled) ant.focus();
    // sem virar página, a volta é ao verso exato de onde se saiu
    const h = versoDoEndereco(), v = h && paginas.paginaDe(`${h}:0`) === pos ? h : paginas.versoEm(pos);
    voltar.href = leitor + (v ? `#v${v}` : '');
    gravar(posicao, paginas.marcaEm(pos));
  };
  /** O verso do endereço só vale até virar a página; depois, recarregar abre onde se parou. */
  const esquecerVerso = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
  const irPara = (n: number) => { fila = 0; pos = n; esquecerVerso(); estatico(); };

  /* ---------- virar ---------- */
  // um só giro por vez; cliques durante o giro entram na fila e aceleram o atual
  const iniciar = (d: Sentido) => {
    const n = pos + d * paginas.passo();
    if (giro || !existe(n)) return false;
    const a = Math.min(pos, n), b = Math.max(pos, n), { folha } = paginas;
    const { malha, sombra, dobrar } = criarDobra(livro, d, uma, uma ? folha('d', a) : folha('d', a + 1), uma ? folha('e') : folha('e', b));
    trocar(...(uma ? [folha('d', b)] : [folha('e', a), folha('d', b + 1)]), sombra, malha);
    livro.classList.add('virando');
    giro = { d, de: pos, q: 0, sinal: 1, mao: false, dobrar };
    pos = n;
    rotulos();
    dobrar(0);
    return true;
  };
  const terminar = (virou: boolean) => {
    if (!virou) pos = giro!.de; else esquecerVerso();
    estatico();
    if (!fila) return;
    const d = Math.sign(fila) as Sentido;
    fila -= d;
    if (!iniciar(d)) fila = 0;
  };
  const andar = (dt: number) => {
    if (!giro || giro.mao) return;
    giro.q += giro.sinal * dt * (0.42 + 1.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, giro.q)))) * (fila ? 2.3 : 1.02);
    if (giro.q >= 1) terminar(true);
    else if (giro.q <= 0 && giro.sinal < 0) terminar(false);
    else giro.dobrar(giro.q);
  };
  const virar = (d: Sentido) => {
    if (calmo.matches) { const n = pos + d * paginas.passo(); if (existe(n)) irPara(n); return; }
    if (!giro) iniciar(d); else if (!giro.mao && Math.abs(fila + d) <= 3) fila += d;
  };

  /* ---------- medidas ---------- */
  const { velas } = cena, botoes = [...document.querySelectorAll<HTMLButtonElement>('.vela')];
  velas.forEach((v, i) => { v.acesa = ler(`vela${i}`) !== '0'; v.f = v.acesa ? 1 : 0; });
  const montar = (marca: string) => {
    const vw = innerWidth, vh = innerHeight;
    let em: number, w: number, h: number, y: number;
    uma = vw < 820 || vw / vh < 0.95 || vh < 480; // deitado no celular, duas páginas ficariam ilegíveis
    if (uma) {
      w = Math.min(vw - 36, 600); em = Math.min(19, Math.max(16, w / 22));
      y = vh < 480 ? 60 : 52 + Math.min(110, vh * 0.12); h = Math.min(vh - y - 20, w * 1.92);
    } else {
      const H = vh - 100;
      em = Math.min((vw - (vw > 1350 ? 400 : 296)) / 60, H / 34, 20);
      w = em * 60; h = Math.min(H, em * 43); y = 71 + (H - h) / 2;
    }
    const bl = uma ? 12 : vw > 1350 ? 62 : 46; // quanto as folhas soltas passam das páginas
    livro.classList.toggle('so-uma', uma);
    livro.style.setProperty('--em', `${em.toFixed(2)}px`);
    for (const [k, x] of Object.entries({ bl, lw: w, lh: h, ly: y })) livro.style.setProperty(`--${k}`, `${Math.round(x)}px`);

    P = vw > 2200 ? 3 : 2;
    cena.montar({ P, uma, livro: uma ? { x: (vw - w) / 2 - 8, y: y - 7, w: w + 22, h: h + 14 } : { x: (vw - w) / 2 - bl - 4, y: y - 9, w: w + 2 * bl + 8, h: h + 22 } });
    botoes.forEach((e, i) => {
      const v = velas[i], a = v.a * P;
      e.style.left = `${v.x * P}px`; e.style.top = `${v.y * P - a * 1.25}px`;
      e.style.width = `${Math.max(44, a * 0.95)}px`; e.style.height = `${a * 1.25 + (uma ? 40 : 110)}px`;
      e.style.zIndex = uma ? '0' : '3';
    });
    fila = 0;
    paginas.paginar(uma);
    pos = paginas.paginaDe(marca);
    estatico();
  };
  const marcaAtual = () => {
    const h = `${versoDoEndereco()}:0`;
    return versoDoEndereco() && paginas.paginaDe(h) === pos ? h : paginas.marcaEm(pos);
  };

  /* ---------- luz ---------- */
  // mapa de luz pequeno, ampliado pelo navegador: escurece tudo que está longe das velas
  const LW = 96, LH = 60, luz = achar<HTMLCanvasElement>('#luz');
  luz.width = LW; luz.height = LH;
  const lx = luz.getContext('2d')!, im = lx.createImageData(LW, LH);
  const iluminar = () => {
    const vw = innerWidth, vh = innerHeight, R = Math.max(vw, vh) * (uma ? 0.62 : 0.44), soma = velas.reduce((s, v) => s + v.f, 0) / 3;
    const fundo = misturar([10, 14, 26], [30, 12, 3], soma), peso = uma ? [1, 0.7, 0.55] : [1.05, 0.78, 0.6];
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const x = ((i + 0.5) / LW) * vw, y = ((j + 0.5) / LH) * vh, q = (j * LW + i) * 4;
      let L = 0;
      velas.forEach((v, k) => {
        if (v.f > 0.01) L += (peso[k] * v.f * v.luz) / (1 + (((x - v.x * P) ** 2 + ((y - v.y * P + 30) * 0.85) ** 2) / (R * R)) * 2.3);
      });
      const sombra = Math.max(0, (0.33 - 0.1 * Math.min(1, soma * 1.5)) * (1 - Math.min(1, L * 0.98)));
      const cor = sombra > 0 ? fundo : [255, 160, 50];
      im.data[q] = cor[0]; im.data[q + 1] = cor[1]; im.data[q + 2] = cor[2];
      im.data[q + 3] = 255 * (sombra > 0 ? sombra : Math.min(0.1, (L * 0.9 - 1) * 0.3));
    }
    lx.putImageData(im, 0, 0);
  };

  /* ---------- quadros ---------- */
  let ultimo = 0, ultimaCena = 0, pedido = 0;
  const pintarCena = (ms: number) => {
    const dt = Math.min(0.2, (ms - ultimaCena) / 1000), t = ms / 1000, parado = calmo.matches;
    ultimaCena = ms;
    for (const v of velas) {
      const alvo = v.acesa ? 1 : 0;
      v.f = parado ? alvo : v.f + (alvo - v.f) * Math.min(1, dt * (alvo ? 3.5 : 11));
      if (!alvo && v.f < 0.03) v.f = 0;
      v.luz = parado ? 1 : 1 + ruido(t * 1.15, v.s) * 0.13;
    }
    cena.quadro(t, parado);
    iluminar();
  };
  const quadro = (ms: number) => {
    pedido = calmo.matches ? 0 : requestAnimationFrame(quadro);
    if (document.hidden) return;
    andar(Math.min(0.05, Math.max(0, (ms - ultimo) / 1000)));
    ultimo = ms;
    // o cenário anda a 12 quadros por segundo; com folha no ar, a 8, para não disputar com ela
    if (!pedido || ms - ultimaCena >= (giro ? 125 : 83)) pintarCena(ms);
  };
  /** Com movimento reduzido não há quadros seguidos: desenha um a cada mudança. */
  const redesenhar = () => { if (!pedido) pedido = requestAnimationFrame(quadro); };
  calmo.addEventListener('change', () => { if (giro) irPara(pos); redesenhar(); });

  /* ---------- velas ---------- */
  const rotularVelas = () => {
    velas.forEach((v, i) => {
      botoes[i].setAttribute('aria-label', v.acesa ? 'Apagar esta vela' : 'Acender esta vela');
      botoes[i].title = v.acesa ? 'Apagar' : 'Acender';
      gravar(`vela${i}`, v.acesa ? '1' : '0');
    });
    todas.textContent = velas.some((v) => v.acesa) ? 'Apagar velas' : 'Acender velas';
    redesenhar();
  };
  const mudar = (i: number, acesa: boolean) => {
    if (velas[i].acesa && !acesa) velas[i].fumo = performance.now() / 1000;
    velas[i].acesa = acesa;
    rotularVelas();
  };
  botoes.forEach((e, i) => e.addEventListener('click', () => mudar(i, !velas[i].acesa)));
  todas.addEventListener('click', () => {
    const acender = !velas.some((v) => v.acesa);
    velas.forEach((_, i) => setTimeout(() => mudar(i, acender), calmo.matches ? 0 : i * 220));
  });

  /* ---------- gestos ---------- */
  ant.addEventListener('click', () => virar(-1));
  prox.addEventListener('click', () => virar(1));
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') virar(1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') virar(-1);
    else if (e.key === 'Home') irPara(0);
    else if (e.key === 'End') irPara(paginas.total - paginas.passo());
    else if (e.key === 'Escape') location.href = voltar.href;
    else return;
    e.preventDefault();
  });

  // puxar a folha: pela margem externa com o mouse, de qualquer ponto com o dedo
  let m: Puxada | undefined;
  const beira = (e: MouseEvent) => {
    const r = livro.getBoundingClientRect(), q = (e.clientX - r.left) / r.width, b = uma ? 0.14 : 0.085;
    return q > 1 - b ? 1 : q < b ? -1 : 0;
  };
  const emControle = (e: Event) => !!(e.target as Element).closest('button, a');
  livro.addEventListener('mousedown', (e) => { if (beira(e) && !emControle(e)) e.preventDefault(); });
  livro.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button || emControle(e)) return;
    const b = beira(e);
    if (e.pointerType === 'mouse' && !b) return;
    m = { id: e.pointerId, x: e.clientX, y: e.clientY, beira: b, ultimoX: e.clientX, ultimoT: e.timeStamp, v: 0, d: 1, puxa: false };
  });
  addEventListener('pointermove', (e) => {
    if (!m || e.pointerId !== m.id) {
      if (e.pointerType === 'mouse') livro.style.cursor = livro.contains(e.target as Node) && !emControle(e) && beira(e) ? 'grab' : '';
      return;
    }
    const dx = e.clientX - m.x, dy = e.clientY - m.y;
    if (!m.puxa) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * 1.2 || calmo.matches) return;
      const d = dx < 0 ? 1 : -1;
      if (giro || !iniciar(d)) { m = undefined; return; }
      giro!.mao = true;
      m.puxa = true; m.d = d;
      livro.style.cursor = 'grabbing';
      try { livro.setPointerCapture(m.id); } catch { /* o dedo já saiu da tela */ }
    }
    m.v = m.v * 0.6 + ((-(e.clientX - m.ultimoX) * m.d) / Math.max(1, e.timeStamp - m.ultimoT)) * 0.4;
    m.ultimoX = e.clientX; m.ultimoT = e.timeStamp;
    if (giro) { giro.q = Math.min(0.985, Math.max(0, (-dx * m.d) / (livro.clientWidth * (uma ? 0.95 : 0.88)))); giro.dobrar(giro.q); }
  });
  const soltar = (e: PointerEvent, cancelado: boolean) => {
    if (!m || e.pointerId !== m.id) return;
    const g = m, dx = e.clientX - g.x;
    m = undefined;
    livro.style.cursor = '';
    if (g.puxa) {
      if (e.timeStamp - g.ultimoT > 90) g.v = 0;
      if (giro) { giro.mao = false; giro.sinal = !cancelado && (giro.q > 0.34 || g.v > 0.45) && g.v > -0.3 ? 1 : -1; }
    } else if (cancelado) return;
    else if (calmo.matches && Math.abs(dx) > 45) virar(dx < 0 ? 1 : -1);
    else if (g.beira && Math.abs(dx) < 7 && Math.abs(e.clientY - g.y) < 7) virar(g.beira);
  };
  addEventListener('pointerup', (e) => soltar(e, false));
  addEventListener('pointercancel', (e) => soltar(e, true));

  /* ---------- início ---------- */
  const h = versoDoEndereco();
  document.documentElement.classList.add('livro-pronto'); // antes de medir: escondido, o livro não tem tamanho
  montar(h ? `${h}:0` : (ler(posicao) ?? ''));
  rotularVelas();
  addEventListener('hashchange', () => { const v = versoDoEndereco(); if (v) { giro = undefined; fila = 0; pos = paginas.paginaDe(`${v}:0`); estatico(); } });
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { montar(marcaAtual()); redesenhar(); }, 120); });
}
