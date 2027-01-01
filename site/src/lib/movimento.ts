/**
 * Movimentos das gravuras do leitor. Cada texto escolhe os seus na receita (arte/receitas.json) pelo que acontece na obra.
 * Partículas são função do tempo, sem estado: a rolagem pode repintar sem adiantar a cena.
 * O tempo `q` anda em passos de 130 ms. Cada ponto mede 2px na tela.
 */
export const MOVIMENTOS = ['agua', 'estrelas', 'nevoa', 'balanco', 'luz', 'chuva', 'neve', 'folhas', 'petalas', 'brasas', 'areia', 'vento', 'aves', 'morcegos', 'cadentes'] as const;
export type Movimento = (typeof MOVIMENTOS)[number];

/** Número fixo de 0 a 1 para a partícula i e a propriedade k. */
const acaso = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const volta = (v: number, n: number) => ((v % n) + n) % n;

const desenho = (...linhas: string[]) => linhas.flatMap((l, y) => [...l].flatMap((c, x) => (c === '#' ? [[x - (l.length >> 1), y - (linhas.length >> 1)]] : [])));
const FOLHA = [desenho('..##.', '.####', '####.', '#....'), desenho('.#...', '#####', '.###.'), desenho('##...', '####.', '.####', '....#'), desenho('..#..', '.###.', '.###.', '..#..')];
const PETALA = [desenho('.##', '###', '#..'), desenho('##.', '###'), desenho('#..', '###', '.##'), desenho('.#.', '###')];
const AVE = [
  desenho('##.....##', '..##.##..', '....#....'),
  desenho('.........', '#########', '....#....'),
  desenho('....#....', '..#####..', '##.....##'),
  desenho('.........', '#########', '....#....'),
];
const MORCEGO = [
  desenho('#.......#', '##.#.#.##', '.#######.', '...###...'),
  desenho('...#.#...', '#########', '##.###.##', '....#....'),
  desenho('...#.#...', '..#####..', '.##.#.##.', '##.....##'),
  desenho('...#.#...', '#########', '##.###.##', '....#....'),
];

/** Os que desenham partículas; os outros mexem na própria gravura. */
export const SOLTOS: readonly Movimento[] = ['chuva', 'neve', 'folhas', 'petalas', 'brasas', 'areia', 'vento', 'aves', 'morcegos', 'cadentes'];

/** Pinta as partículas sobre a gravura já em pontos. `luz`: cena clara no escuro; `corte`: recorte da gravura, para nada sair dela. */
export function particulas(quais: Set<string>, d: Uint32Array, W: number, H: number, q: number, cor: number, luz: boolean, corte?: Float32Array) {
  const por = (x: number, y: number, tinta: boolean) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    if (!corte || corte[i] > 0.6) d[i] = tinta ? cor : 0;
  };
  /** Ponto de luz: no escuro é desenhado; no papel, é o que fica sem tinta. */
  const claro = (x: number, y: number) => por(x, y, luz);
  /** Figura com um ponto de folga em volta, para se destacar da trama. Na placa ela é clara; na página, tinta. */
  const figura = (f: number[][], x: number, y: number) => {
    const tinta = !corte || !luz;
    x = Math.floor(x); y = Math.floor(y);
    for (const [a, b] of f) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) por(x + a + i, y + b + j, !tinta);
    for (const [a, b] of f) por(x + a, y + b, tinta);
  };
  const quantas = (area: number, menos = 4) => Math.max(menos, Math.round((W * H) / area));

  if (quais.has('chuva')) for (let i = quantas(620); i--;) {
    const v = 7 + acaso(i, 1) * 5, n = 5 + acaso(i, 2) * 6, y = volta(acaso(i, 3) * 999 + q * v, H + 20) - 10, x = volta(acaso(i, 4) * W - y * 0.28, W);
    for (let k = 0; k < n; k++) claro(x - k * 0.28, y + k);
  }
  if (quais.has('neve')) for (let i = quantas(330); i--;) {
    const perto = acaso(i, 1), y = volta(acaso(i, 2) * 999 + q * (0.45 + perto * 0.9), H + 4) - 2;
    const x = volta(acaso(i, 3) * W + Math.sin(q * 0.05 + i) * (3 + perto * 5) + q * 0.18, W);
    claro(x, y);
    if (perto > 0.55) { claro(x + 1, y); claro(x, y + 1); claro(x + 1, y + 1); }
  }
  for (const [nome, formas, area] of [['folhas', FOLHA, 5200], ['petalas', PETALA, 4300]] as const) if (quais.has(nome)) for (let i = quantas(area, 7); i--;) {
    const y = volta(acaso(i, 1) * 999 + q * (0.5 + acaso(i, 2) * 0.55), H + 16) - 8, fase = q * 0.09 + acaso(i, 5) * 6;
    figura(formas[volta(Math.floor(fase * 0.9 + i), formas.length)], volta(acaso(i, 3) * W + Math.sin(fase) * 11 + q * 0.3, W + 12) - 6, y + Math.cos(fase * 2) * 2);
  }
  if (quais.has('brasas')) for (let i = quantas(1300, 10); i--;) {
    const vida = volta(acaso(i, 1) + q * (0.006 + acaso(i, 2) * 0.008), 1);
    if (acaso(i, Math.floor(q / 2) % 97) < vida * 0.8) continue;
    const x = acaso(i, 3) * W + Math.sin(vida * 9 + i) * 7, y = H * (1 - vida * 0.95);
    claro(x, y);
    if (vida < 0.4) { claro(x + 1, y); claro(x, y - 1); }
  }
  if (quais.has('areia')) for (let i = quantas(520); i--;) {
    const fundo = acaso(i, 1) ** 2, y = H * (1 - fundo * 0.55) + Math.sin(q * 0.08 + i) * 2, x = volta(acaso(i, 2) * W + q * (1.6 + acaso(i, 3) * 2.6), W + 8) - 4;
    for (let k = 1 + acaso(i, 4) * 4; k-- > 0;) claro(x - k, y);
  }
  if (quais.has('vento')) for (let i = quantas(900); i--;) {
    const v = 4 + acaso(i, 1) * 5, n = 8 + acaso(i, 2) * 16, x = volta(acaso(i, 3) * W + q * v, W + 30) - 4, y = acaso(i, 4) * H;
    for (let k = 0; k < n; k++) if ((k + i) % 5) claro(x - k, y + Math.sin((x - k) / 26 + i) * 5);
  }
  // estrelas cadentes: cada uma risca o céu por dois segundos e some por uns dez
  if (quais.has('cadentes')) for (let i = Math.max(3, Math.round(W / 110)); i--;) {
    const q0 = q + acaso(i, 1) * 90, ciclo = Math.floor(q0 / 90), passo = q0 % 90;
    if (passo > 18) continue;
    const x = acaso(i, ciclo % 50 + 2) * W + passo * 4, y = acaso(i, ciclo % 50 + 60) * H * 0.35 + passo * 1.8;
    for (let k = 0; k < Math.min(passo * 3, 22, (18 - passo) * 6); k++) claro(x - k * 1.1, y - k * 0.5);
  }
  if (quais.has('morcegos')) for (let i = Math.max(3, Math.round(W / 130)); i--;) {
    const x = volta(acaso(i, 1) * W + q * (1.1 + acaso(i, 2)) * (i % 2 ? 1 : -1), W + 30) - 15;
    figura(MORCEGO[volta(Math.floor(q * 0.8 + i), 4)], x, H * (0.12 + acaso(i, 3) * 0.4) + Math.sin(q * 0.16 + i * 2) * 9 + Math.sin(q * 0.37 + i) * 4);
  }
  if (quais.has('aves')) for (let i = Math.max(5, Math.round(W / 62)); i--;) {
    const x = volta(acaso(i, 1) * W + q * (0.55 + acaso(i, 2) * 0.35), W + 30) - 15;
    const y = H * (0.1 + acaso(i, 3) * 0.42) + Math.sin(q * 0.04 + i * 2) * 5;
    figura(AVE[volta(Math.floor(q * 0.45 + i * 1.7), 4)], x, y);
  }
}

export interface Brilho { x: number; y: number; r: number }
/** Deslocamento horizontal da linha y: as hastes balançam presas pelo pé. */
export const balanco = (y: number, H: number, t: number) => Math.round(Math.sin(t * 0.24 + y / 95) * (1 - y / H) ** 1.3 * 4);
/** Quanto a névoa clareia o ponto, em faixas que correm devagar. */
export const nevoa = (x: number, y: number, H: number, t: number) => {
  const alto = Math.sin(Math.min(1, y / H) * Math.PI);
  return alto * 0.3 * Math.max(0, Math.sin(x / 47 + y / 23 - t * 0.07) + 0.6 * Math.sin(x / 19 - y / 13 + t * 0.045));
};
/** Claridade que treme em volta de uma chama ou da lua. */
export const claridade = ({ x, y, r }: Brilho, px: number, py: number, W: number, H: number, t: number) => {
  const k = 1 - Math.hypot(px - x * W, py - y * H) / (r * H);
  return k <= 0 ? 0 : k * (0.2 + 0.13 * Math.sin(t * 0.9) + 0.09 * Math.sin(t * 2.3 + 1));
};
