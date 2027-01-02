/**
 * Gera as artes do leitor a partir de arte/receitas.json.
 * Uso, na raiz do projeto: node arte/gerar.mjs [id do texto ... | temas | retratos [id do autor ...]]
 *
 * Cada texto tem as suas peças, em site/public/arte/textos/<autor>/<texto>/:
 *   topo.png      cena larga da placa, 1100×150 pontos
 *   lateral.png   gravura que invade a página, 300×435 pontos
 *   segunda.png   gravura ao lado da tradução ou da segunda metade (opcional)
 *   terceira.png … setima.png  outras, para texto longo ou com tradução (opcionais)
 *   ornamento.png figura pequena dos dois lados do título, 62 pontos de altura, já em pontos
 * As janelas da tela Temas vêm de `temas`, na receita: site/public/arte/gravuras/t-<tema>.png, 162×215 pontos.
 * Os retratos da tela do autor vêm de `retratos`: site/public/arte/retratos/<autor>.png, 300×344 pontos.
 * Uma peça pode ser só o endereço de outra, "autor/texto#lateral": o arquivo é o mesmo e não se repete no site.
 * Canal vermelho = tom; verde = recorte. 1 ponto = 2px na tela (site/src/lib/mar.ts).
 * Os originais são baixados uma vez para arte/originais/, que não vai para o Git: a receita guarda o endereço.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const sharp = createRequire(path.join(AQUI, '../site/package.json'))('sharp');
const ORIGINAIS = path.join(AQUI, 'originais'), SAIDA = path.join(AQUI, '../site/public/arte/textos');
const { obras, temas, retratos, textos: receitas } = JSON.parse(fs.readFileSync(path.join(AQUI, 'receitas.json'), 'utf8'));
const AGENTE = { 'User-Agent': 'acervo-art-fetch/1.0' };
fs.mkdirSync(ORIGINAIS, { recursive: true });

/** "ia:livro/n123" é uma página do Internet Archive; "wc:Nome do arquivo.jpg", um arquivo do Wikimedia Commons. */
const endereco = (fonte, largura) => {
  const [, tipo, resto] = fonte.match(/^(ia|wc):(.+)$/);
  if (tipo === 'ia') { const [livro, pagina] = resto.split('/'); return `https://archive.org/download/${livro}/page/${pagina}_w1600.jpg`; }
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(resto)}?width=${largura}`;
};
/** Origem de cada peça: a legenda e a obra de onde saiu, com o endereço da página ou do arquivo. */
function origens(r) {
  const lista = new Map();
  for (const peca of Object.keys(r)) {
    const { fonte, legenda } = r[peca], [, tipo, resto] = fonte.match(/^(ia|wc):(.+)$/), obra = r[peca].obra ?? obras[resto.split('/')[0]];
    if (!legenda || !obra) throw new Error(`${peca} sem legenda ou obra`);
    const link = tipo === 'ia' ? `https://archive.org/details/${resto.split('/')[0]}/page/${resto.split('/')[1]}` : `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(resto.replaceAll(' ', '_'))}`;
    const um = lista.get(obra) ?? { legendas: [], obra, link };
    if (!um.legendas.includes(legenda)) um.legendas.push(legenda);
    lista.set(obra, um);
  }
  return [...lista.values()];
}
const baixando = new Map();
function original(fonte) {
  const arquivo = path.join(ORIGINAIS, fonte.replace(/[^\p{L}\p{N}.-]+/gu, '_').slice(0, 140) + '.img');
  if (fs.existsSync(arquivo)) return arquivo;
  if (!baixando.has(fonte)) baixando.set(fonte, (async () => {
    for (let i = 0; i < 8; i++) {
      // o Commons recusa tamanho maior que o do arquivo: tenta os menores, que ele já tem prontos
      const r = await fetch(endereco(fonte, [1600, 1280, 960, 500][i % 4]), { headers: AGENTE, signal: AbortSignal.timeout(45000) }).catch(() => null);
      const corpo = r?.ok && (await r.arrayBuffer().catch(() => null)); // a folha grande pode passar do tempo no meio
      if (corpo) { fs.writeFileSync(arquivo, Buffer.from(corpo)); return arquivo; }
      await new Promise((ok) => setTimeout(ok, 1000 * (+(r?.headers.get('retry-after') ?? 0) || 3 * (i + 1))));
    }
    throw new Error(`Não baixou: ${fonte}`);
  })());
  return baixando.get(fonte);
}

/** Receita com os endereços trocados pela peça de verdade; `de` guarda de quem ela é. */
const peca = (v) => {
  if (typeof v !== 'string') return v;
  const [id, nome] = v.split('#'), outra = receitas[id]?.[nome];
  if (!outra) throw new Error(`peça desconhecida: ${v}`);
  return typeof outra === 'string' ? peca(outra) : { ...outra, de: `${id}/${nome}` };
};
const resolvida = (r) => Object.fromEntries(Object.entries(r).map(([nome, v]) => [nome, peca(v)]));
const limitar = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => { const x = limitar(v); return x * x * (3 - 2 * x); };

/** Tira o papel e o filete das beiras laterais: a cena se repete em espelho e a beira viraria uma coluna clara. */
async function semBeira(img) {
  const { data, info: { width: w, height: h, channels: c } } = await img.clone().greyscale().raw().toBuffer({ resolveWithObject: true });
  const papel = (x) => { // coluna clara e lisa em quase toda a altura
    const v = Array.from({ length: h }, (_, y) => data[(y * w + x) * c]).sort((a, b) => a - b);
    return v[Math.floor(h / 2)] > 140 && v[Math.floor(h * 0.95)] - v[Math.floor(h * 0.15)] < 30;
  };
  let a = 0, b = w - 1;
  while (a < w * 0.2 && papel(a)) a++;
  while (b > w * 0.8 && papel(b)) b--;
  const folga = Math.round(w * 0.012);
  return sharp(await img.extract({ left: a + folga, top: 0, width: b - a + 1 - 2 * folga, height: h }).toBuffer());
}

/** Apaga rótulos impressos dentro do desenho. Cada traço é uma linha em frações da imagem inteira: [grossura, [x, y], …]. */
async function semLetras(img, tracos, width, height) {
  const fundo = await img.clone().median(Math.round(height / 45) | 1).blur(1.2).toBuffer();
  const svg = `<svg width="${width}" height="${height}">${tracos.map(([g, ...p]) => `<path fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="${g * height}" d="M${p.map(([x, y]) => `${x * width} ${y * height}`).join('L')}"/>`).join('')}</svg>`;
  const mancha = await sharp(fundo).ensureAlpha().composite([{ input: Buffer.from(svg), blend: 'dest-in' }]).png().toBuffer();
  return sharp(await img.composite([{ input: mancha }]).png().toBuffer());
}

/** Recorta (frações da imagem), gira, espelha e reduz. Devolve o tom de 0 a 1, com preto e branco esticados. */
async function tons(r, W, H, encaixe, emenda = false) {
  let img = sharp(await original(r.fonte)).rotate().flatten({ background: '#fff' });
  const { width, height } = await sharp(await img.toBuffer()).metadata();
  img = sharp(await img.toBuffer());
  if (r.apaga) img = await semLetras(img, r.apaga, width, height);
  const [x, y, w, h] = r.corte ?? [0, 0, 1, 1];
  img = img.extract({ left: Math.round(x * width), top: Math.round(y * height), width: Math.round(w * width), height: Math.round(h * height) });
  if (r.gira) img = sharp(await img.rotate(r.gira, { background: '#fff' }).toBuffer());
  if (r.vira) img = sharp(await img.flop().toBuffer());
  if (emenda) img = await semBeira(img);
  const { data, info } = await img.greyscale().resize({ width: W, height: H, fit: encaixe, background: '#fff', position: r.posicao ?? 'centre', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.7 }).raw().toBuffer({ resolveWithObject: true });
  const passo = info.channels, t = new Float32Array(info.width * info.height);
  for (let i = 0; i < t.length; i++) t[i] = data[i * passo] / 255;
  const o = [...t].sort((a, b) => a - b), [pe, pd] = r.niveis ?? [0.02, 0.9], preto = o[Math.floor(pe * (o.length - 1))], branco = Math.max(preto + 0.05, o[Math.floor(pd * (o.length - 1))]);
  for (let i = 0; i < t.length; i++) { const v = limitar((t[i] - preto) / (branco - preto)) ** (r.gama ?? 1); t[i] = (r.inverte ? 1 - v : v) * (r.teto ?? 1); }
  return { t, W: info.width, H: info.height };
}

/** Papel branco ligado à borda vira transparente: isola bicho, planta ou objeto. */
function semPapel({ t, W, H }, limiar) {
  const m = new Float32Array(W * H).fill(1), pilha = [];
  // tom médio da vizinhança, para a hachura não virar papel
  const md = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < W && b < H) { s += t[b * W + a]; n++; } }
    md[y * W + x] = s / n;
  }
  const por = (x, y) => { const i = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && m[i] && md[i] > limiar) { m[i] = 0; pilha.push(i); } };
  for (let x = 0; x < W; x++) { por(x, 0); por(x, H - 1); }
  for (let y = 0; y < H; y++) { por(0, y); por(W - 1, y); }
  while (pilha.length) { const i = pilha.pop(), x = i % W, y = (i / W) | 0; por(x + 1, y); por(x - 1, y); por(x, y + 1); por(x, y - 1); }
  return m;
}

/** Polígono em frações da peça, com a borda esfumada em pontos. */
async function poligono(pontos, W, H, borda = 5) {
  const svg = `<svg width="${W}" height="${H}"><path fill="#fff" d="M${pontos.map(([x, y]) => `${(x * W).toFixed(1)} ${(y * H).toFixed(1)}`).join('L')}Z"/></svg>`;
  const { data, info } = await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite([{ input: Buffer.from(svg) }]).blur(borda).raw().toBuffer({ resolveWithObject: true });
  return Float32Array.from({ length: W * H }, (_, i) => data[i * info.channels] / 255);
}

const gravar = (arquivo, t, m, W, H) => {
  const b = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) { b[i * 3] = Math.round(t[i] * 255); b[i * 3 + 1] = Math.round(m[i] * 255); }
  return sharp(b, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(arquivo);
};

/** Cena da placa: ocupa a largura toda por espelhamento e se desfaz para cima. `largura` = pontos da cena antes de repetir. */
async function topo(r, arquivo) {
  const W = 1100, H = 150, L = r.largura ?? 550, a = await tons(r, L, H, 'cover', !r.sozinho && !r.isola);
  const t = new Float32Array(W * H), m = new Float32Array(W * H), solto = r.isola ? semPapel(a, r.isola) : null;
  const inicio = Math.floor((W - L) / 2), ceu = r.ceu ?? 0.45;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let u = x - inicio; const volta = Math.floor(u / L); u = ((u % L) + L) % L; if (volta & 1) u = L - 1 - u;
    const i = y * W + x, j = y * L + u;
    t[i] = a.t[j];
    // grade: barras claras na frente da cena, a cada `grade` pontos
    if (r.grade && x % r.grade < 4) t[i] = [0.55, 1, 0.8, 0.3][x % r.grade];
    // beira de cima irregular, para o horizonte não virar uma faixa reta
    const rugas = 0.05 * Math.sin(x / 31) + 0.04 * Math.sin(x / 13 + 2) + 0.03 * Math.sin(x / 71 + 1);
    let v = suave((y / H - rugas - 0.03) / ceu);
    if (solto) v = solto[j] * (r.sozinho && volta ? 0 : 1);
    else if (r.sozinho) v *= suave(Math.min(x - inicio, inicio + L - x) / Math.min(70, L / 6));
    m[i] = v;
  }
  await gravar(arquivo, t, m, W, H);
}

/** Gravura de página. Sem `contorno` nem `isola`, a borda direita e a de baixo se desfazem. Devolve até onde o desenho vai, faixa a faixa. */
async function lateral(r, arquivo) {
  const W = r.largura ?? 300, H = r.altura ?? 435, a = await tons(r, W, H, r.isola ? 'contain' : 'cover');
  let m = r.isola ? semPapel(a, r.isola) : new Float32Array(W * H).fill(1);
  if (r.limpa) semCiscos(m, W, H); // tira a legenda e as letras impressas em volta da gravura
  if (r.contorno) { const p = await poligono(r.contorno, W, H); m = m.map((v, i) => v * p[i]); }
  else if (!r.isola) m = m.map((v, i) => {
    const x = i % W, y = (i / W) | 0, rugas = 7 * Math.sin(y / 17) + 5 * Math.sin(y / 41 + 1) + 4 * Math.sin(y / 7);
    return v * suave((W - 4 - x + rugas - 10) / 34) * suave((H - 2 - y + 5 * Math.sin(x / 23)) / 26) * (r.topoSolto ? suave((y + 5 * Math.sin(x / 19)) / 30) : 1) * (r.livre ? suave((x + rugas) / 34) : 1);
  });
  if (arquivo) await gravar(arquivo, a.t, m, W, H);
  const faixas = 29, alcance = [];
  for (let f = 0; f < faixas; f++) {
    let fim = 0;
    for (let y = Math.floor(f * H / faixas); y < Math.floor((f + 1) * H / faixas); y++)
      for (let x = W - 1; x > fim; x--) if (m[y * W + x] > 0.12) { fim = x + 1; break; }
    alcance.push(+(fim / W).toFixed(2));
  }
  return { w: W, h: H, alcance };
}

/** Tira as ilhas pequenas da máscara (menos de 4% da maior): restos de outro desenho em volta da figura. */
function semCiscos(m, W, H) {
  const visto = new Uint8Array(m.length), ilhas = [];
  for (let i = 0; i < m.length; i++) if (m[i] > 0.5 && !visto[i]) {
    const ilha = [i]; visto[i] = 1;
    for (let k = 0; k < ilha.length; k++) {
      const x = ilha[k] % W, y = (ilha[k] / W) | 0;
      for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) {
        const j = b * W + a; if (m[j] > 0.5 && !visto[j]) { visto[j] = 1; ilha.push(j); }
      }
    }
    ilhas.push(ilha);
  }
  const maior = Math.max(...ilhas.map((l) => l.length));
  for (const l of ilhas) if (l.length < maior * 0.04) for (const i of l) m[i] = 0;
}

/** Figura pequena já em pontos, na cor do filete. */
async function ornamento(r, arquivo) {
  const H = 62, a = await tons(r, r.largura ?? 62, H, 'inside'), p = r.contorno && (await poligono(r.contorno, a.W, a.H, 1));
  let m = r.sombra || r.isola === 0 ? new Float32Array(a.t.length).fill(1) : semPapel(a, r.isola ?? 0.86);
  // sombra: só o que é mais escuro que o limiar, em silhueta clara
  if (r.sombra) { m = m.map((_, i) => +(a.t[i] < r.sombra)); a.t.fill(1); }
  if (p) m = m.map((v, i) => v * p[i]);
  semCiscos(m, a.W, a.H);
  let n = [[0]];
  for (let k = 1; k < 8; k *= 2) n = [...n.map((l) => [...l.map((v) => 4 * v), ...l.map((v) => 4 * v + 2)]), ...n.map((l) => [...l.map((v) => 4 * v + 3), ...l.map((v) => 4 * v + 1)])];
  const b = Buffer.alloc(a.W * a.H * 4);
  for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
    const i = y * a.W + x, g = limitar((a.t[i] - 0.5) * 1.2 + 0.6);
    if (m[i] > 0.5 && g > (n[y & 7][x & 7] + 0.5) / 64) b.set([0xcd, 0xc5, 0xa4, 255], i * 4);
  }
  const { info } = await sharp(b, { raw: { width: a.W, height: a.H, channels: 4 } }).trim({ threshold: 1 }).png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true }).then(async (o) => { fs.writeFileSync(arquivo, o.data); return o; });
  return { w: info.width, h: info.height };
}

const medidas = path.join(AQUI, '../site/src/lib/artes.json');
const saida = fs.existsSync(medidas) ? JSON.parse(fs.readFileSync(medidas, 'utf8')) : {};
const pedidos = process.argv.slice(2), soRetratos = pedidos[0] === 'retratos', ids = Object.keys(receitas).filter((id) => !soRetratos && (!pedidos.length || pedidos.some((p) => p !== 'temas' && id.includes(p))));
let falhas = 0;

/** Janelas dos temas: só a gravura recortada, sem máscara. A ficha de cada uma vai para temas.json. */
if (!pedidos.length || pedidos.includes('temas')) {
  const fichas = {};
  for (const [tema, r] of Object.entries(temas)) {
    try {
      const W = 162, H = 215, { t } = await tons(r, W, H, 'cover');
      await gravar(path.join(SAIDA, `../gravuras/t-${tema}.png`), t, new Float32Array(W * H).fill(1), W, H);
      const [{ obra, link }] = origens({ tema: r });
      fichas[tema] = { alt: r.alt, origem: `${r.legenda}. ${obra}`, link };
    } catch (e) { falhas++; console.error('tema', tema, e.message); }
  }
  fs.writeFileSync(path.join(AQUI, '../site/src/lib/temas.json'), JSON.stringify(fichas, null, 1) + '\n');
  console.log(`${Object.keys(fichas).length} de ${Object.keys(temas).length} temas gerados.`);
}
/** Retrato: o rosto enquadrado por `rosto` = [x do centro, y do alto da cabeça, altura até o queixo], em frações da imagem. */
async function retrato(r, arquivo) {
  const W = 300, H = 344, { width, height } = await sharp(await sharp(await original(r.fonte)).rotate().toBuffer()).metadata();
  const [cx, alto, rosto] = r.rosto, h = Math.min(height, (rosto * height) / 0.6), w = Math.min(width, (h * W) / H), hh = (w * H) / W;
  const dentro = (v, max) => Math.min(Math.max(0, v), max);
  const x = dentro(cx * width - w / 2, width - w), y = dentro(alto * height - hh * 0.13, height - hh);
  const { t } = await tons({ niveis: [0.02, 0.97], ...r, corte: [x / width, y / height, w / width, hh / height] }, W, H, 'cover');
  // meio-tom conforme a luz do rosto: fotografia escura clareia, desenho claro ganha corpo
  if (!r.gama) {
    let soma = 0, n = 0;
    for (let j = Math.round(H * 0.22); j < H * 0.66; j++) for (let i = Math.round(W * 0.3); i < W * 0.7; i++) { soma += t[j * W + i]; n++; }
    const g = Math.min(1.4, Math.max(0.5, Math.log(0.62) / Math.log(limitar(soma / n) || 0.01)));
    for (let i = 0; i < t.length; i++) t[i] **= g;
  }
  // a borda se desfaz em pontos, irregular, para o retrato não virar uma caixa
  const m = new Float32Array(W * H).map((_, i) => {
    const px = i % W, py = (i / W) | 0, rx = 6 * Math.sin(py / 17) + 4 * Math.sin(py / 41 + 1), ry = 5 * Math.sin(px / 23) + 3 * Math.sin(px / 9);
    return suave((Math.min(px, W - 1 - px) + rx - 6) / 42) * suave((Math.min(py * 1.5, H - 1 - py) + ry - 4) / 38);
  });
  await gravar(arquivo, t, m, W, H);
}
if (!pedidos.length || soRetratos) {
  const pasta = path.join(SAIDA, '../retratos'), ficha = path.join(AQUI, '../site/src/lib/retratos.json'), fichas = {};
  fs.mkdirSync(pasta, { recursive: true });
  const quais = Object.keys(retratos).filter((id) => pedidos.length < 2 || pedidos.slice(1).includes(id));
  for (const id of quais) try { await retrato(retratos[id], path.join(pasta, `${id}.png`)); } catch (e) { falhas++; console.error('retrato', id, e.message); }
  for (const [id, { fonte, legenda }] of Object.entries(retratos))
    if (fs.existsSync(path.join(pasta, `${id}.png`))) fichas[id] = { legenda, link: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fonte.slice(3).replaceAll(' ', '_'))}` };
  fs.writeFileSync(ficha, JSON.stringify(fichas, null, 1) + '\n');
  console.log(`${Object.keys(fichas).length} de ${Object.keys(retratos).length} retratos prontos.`);
}
/** Um texto: as peças, as medidas e as origens. */
async function umTexto(id) {
  const pasta = path.join(SAIDA, id);
  fs.mkdirSync(pasta, { recursive: true });
  try {
    const r = resolvida(receitas[id]);
    const viva = ({ movimento, brilho, de }) => ({ movimento, brilho, de });
    const um = { topo: { alt: r.topo.alt, agua: r.topo.agua, ...viva(r.topo) }, origens: origens(r) };
    if (!r.topo.de) await topo(r.topo, path.join(pasta, 'topo.png'));
    // da peça emprestada só saem as medidas; o arquivo já é do outro texto
    um.lateral = { alt: r.lateral.alt, ...viva(r.lateral), ...(await lateral({ livre: r.lateral.de && !/lateral$/.test(r.lateral.de), ...r.lateral }, r.lateral.de ? null : path.join(pasta, 'lateral.png'))) };
    for (const p of ['segunda', 'terceira', 'quarta', 'quinta', 'sexta', 'setima']) if (r[p]) um[p] = { alt: r[p].alt, ...viva(r[p]), ...(await lateral({ livre: true, ...r[p] }, r[p].de ? null : path.join(pasta, `${p}.png`))) };
    if (r.ornamento) um.ornamento = await ornamento(r.ornamento, path.join(pasta, 'ornamento.png'));
    saida[id] = um;
  } catch (e) { falhas++; console.error(id, e.message); }
}
// poucos por vez: o Internet Archive recusa muitos pedidos juntos
const fila = [...ids];
await Promise.all(Array.from({ length: 10 }, async () => { while (fila.length) await umTexto(fila.shift()); }));
for (const id of ids) for (const p of Object.values(saida[id] ?? {})) if (p?.de && !fs.existsSync(path.join(SAIDA, `${p.de}.png`))) { falhas++; console.error(id, `falta a peça ${p.de}`); }
fs.writeFileSync(medidas, JSON.stringify(Object.fromEntries(Object.entries(saida).filter(([id]) => receitas[id]).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n');
console.log(`${ids.length - falhas} de ${ids.length} textos gerados.`);
if (falhas) process.exitCode = 1;
