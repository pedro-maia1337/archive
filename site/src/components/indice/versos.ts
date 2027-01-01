/**
 * "Nos versos": o termo procurado dentro dos textos que a busca por título, autor e tema não trouxe.
 * Usa o índice do Pagefind, que só existe no site construído e só é carregado na primeira busca.
 */
import { semAcento } from './ordem';

interface Ancora { id: string; text: string }
interface Pagina { url: string; anchors: Ancora[] }
interface Pagefind { search(termo: string): Promise<{ results: { data(): Promise<Pagina> }[] } | null> }
/** Um verso (ou parágrafo, na prosa) com as posições das palavras encontradas. */
interface Ocorrencia { id: string; palavras: string[]; marcas: Set<number>; termos: number }

const ESPERA = 300, MINIMO = 3, POR_TEXTO = 3, JANELA = 11;

let carga: Promise<Pagefind | null> | undefined;
const carregar = () => (carga ??= (async () => {
  if (import.meta.env.DEV) return null;
  const endereco = '/pagefind/pagefind.js';
  try { return (await import(/* @vite-ignore */ endereco)) as Pagefind; } catch { return null; }
})());

const caixa = document.querySelector<HTMLElement>('.indice .versos')!;
const lista = caixa.querySelector('ul')!, aviso = document.querySelector<HTMLElement>('[data-aviso-versos]')!;
let pedido = 0, espera = 0;

const miolo = (s: string) => s.match(/[\p{L}\p{N}](?:.*[\p{L}\p{N}])?/u)?.[0] ?? '';

const palavrasDe = (s: string) => semAcento(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** O Pagefind não liga "coração" a "corações": a outra forma é procurada à parte. */
const outroNumero = (termos: string[]) => termos.map((t) =>
  /ao$/.test(t) ? t.replace(/ao$/, 'oes') : /oes$/.test(t) ? t.replace(/oes$/, 'ao') : /al$/.test(t) ? t.replace(/al$/, 'ais') : t.replace(/ais$/, 'al')).join(' ');

/** A palavra, seu singular e os plurais: "mares" acha "mar"; "canção" acha "canções". */
function formas(t: string) {
  const f = new Set([t, t + 's', t + 'es', t.replace(/ao$/, 'oes'), t.replace(/oes$/, 'ao'), t.replace(/al$/, 'ais'), t.replace(/ais$/, 'al')]);
  for (const r of [/s$/, /es$/]) { const p = t.replace(r, ''); if (p.length >= MINIMO) f.add(p); }
  return f;
}

type Aceita = (palavra: string) => boolean;

/**
 * O Pagefind junta palavras de mesmo radical ("velas" traz "velhos"), o que aqui vira ruído.
 * Vale a palavra exata, se ela existir em algum texto; senão, a que começa como a digitada.
 */
function criterios(termos: string[], paginas: Pagina[]): Aceita[] {
  const todas = new Set(paginas.flatMap((p) => p.anchors.filter(eLinha).flatMap((a) => palavrasDe(a.text))));
  return termos.map((t) => {
    const f = formas(t), exata = [...f].some((x) => todas.has(x));
    return (p) => (exata ? f.has(p) : p.startsWith(t));
  });
}

/** Só versos e parágrafos têm id numerado (v12, t12). */
const eLinha = (a: Ancora) => /^[a-z]\d+$/.test(a.id);

/** As linhas da página com os termos, na ordem do texto. Vazio se faltar algum termo. */
function ocorrencias(pagina: Pagina, criterio: Aceita[]): Ocorrencia[] {
  const saida: Ocorrencia[] = [], vistos = new Set<number>();
  for (const { id, text } of pagina.anchors.filter(eLinha)) {
    const palavras = text.trim().split(/\s+/), marcas = new Set<number>(), termos = new Set<number>();
    palavras.forEach((palavra, i) => {
      const partes = palavrasDe(palavra);
      criterio.forEach((aceita, k) => { if (partes.some(aceita)) { marcas.add(i); termos.add(k); vistos.add(k); } });
    });
    if (marcas.size) saida.push({ id, palavras, marcas, termos: termos.size });
  }
  return vistos.size === criterio.length ? saida : [];
}

/** As linhas que reúnem mais termos, de volta à ordem do texto. */
const melhores = (os: Ocorrencia[]) =>
  [...os].sort((a, b) => b.termos - a.termos).slice(0, POR_TEXTO).sort((a, b) => os.indexOf(a) - os.indexOf(b));

function linha(ficha: HTMLDetailsElement, o: Ocorrencia) {
  const a = document.createElement('a');
  a.href = `${ficha.dataset.leitor}#${o.id}`;
  // "v12" é o original; outros números são da tradução, em português
  if (/^v\d+$/.test(o.id)) a.lang = ficha.querySelector('blockquote')!.lang;
  // parágrafo longo: só o que cerca a primeira ocorrência
  const meio = Math.min(...o.marcas), longo = o.palavras.length > 2 * JANELA + 4;
  const de = longo ? Math.max(0, meio - JANELA) : 0, ate = longo ? Math.min(o.palavras.length, meio + JANELA + 1) : o.palavras.length;
  if (de > 0) a.append('… ');
  for (let i = de; i < ate; i++) {
    const p = o.palavras[i], m = miolo(p);
    if (i > de) a.append(' ');
    if (!o.marcas.has(i) || !m) { a.append(p); continue; }
    const marca = document.createElement('mark'), k = p.indexOf(m);
    marca.textContent = m;
    a.append(p.slice(0, k), marca, p.slice(k + m.length));
  }
  if (ate < o.palavras.length) a.append(' …');
  return a;
}

function item(ficha: HTMLDetailsElement, os: Ocorrencia[]) {
  const li = document.createElement('li'), p = document.createElement('p');
  p.className = 'pont';
  p.append(...[...ficha.querySelector('summary')!.children].map((e) => e.cloneNode(true)));
  li.append(p, ...melhores(os).map((o) => linha(ficha, o)));
  const resto = os.length - POR_TEXTO;
  if (resto > 0) {
    const s = document.createElement('small');
    s.textContent = `e mais ${resto} ${resto === 1 ? 'passagem' : 'passagens'} no mesmo texto`;
    li.append(s);
  }
  return li;
}

/** Procura em `fichas` e avisa se achou. Uma chamada nova cancela a anterior. */
export function procurarNosVersos(termo: string, fichas: HTMLDetailsElement[], avisar: (achou: boolean) => void) {
  const meu = ++pedido;
  clearTimeout(espera);
  const termos = palavrasDe(termo);
  const mostrar = (itens: HTMLElement[]) => {
    lista.replaceChildren(...itens);
    caixa.hidden = !itens.length;
    const texto = itens.length ? `Nos versos: ${itens.length} ${itens.length === 1 ? 'texto' : 'textos'}.` : '';
    if (aviso.textContent !== texto) aviso.textContent = texto;
    avisar(itens.length > 0);
  };
  if (!fichas.length || !termos.some((t) => t.length >= MINIMO)) return mostrar([]);

  espera = window.setTimeout(async () => {
    try {
      const pagefind = await carregar(), buscas = new Set([termos.join(' '), outroNumero(termos)]);
      const respostas = await Promise.all([...buscas].map((b) => pagefind?.search(b)));
      const paginas = await Promise.all(respostas.flatMap((r) => r?.results ?? []).map((r) => r.data()));
      if (meu !== pedido) return;
      const porEndereco = new Map(paginas.map((p) => [new URL(p.url, location.origin).pathname, p]));
      const criterio = criterios(termos, paginas);
      mostrar(fichas.flatMap((f) => {
        const pagina = porEndereco.get(f.dataset.leitor!), os = pagina ? ocorrencias(pagina, criterio) : [];
        return os.length ? [item(f, os)] : [];
      }));
    } catch {
      if (meu === pedido) mostrar([]); // índice ausente ou incompleto: o grupo não aparece
    }
  }, ESPERA);
}
