/** Lê o corpo de um arquivo de conteudo/textos sem passar pelo Markdown, que perderia quebras e recuos. */

export interface Trecho { t: string; italico?: true }
export interface Linha {
  /** Número do verso (ou do parágrafo, na prosa), contado dentro da versão. */
  n: number;
  /** Espaços no começo da linha, na fonte. Mostrar como recuo, em `ch` ou `em`. */
  recuo: number;
  trechos: Trecho[];
}
/** Uma estrofe. Na prosa, cada parágrafo é uma estrofe de uma linha. */
export type Estrofe = Linha[];
export interface Corpo { original: Estrofe[]; traducao: Estrofe[] }

const italicos = (s: string): Trecho[] =>
  s.split(/(\*[^*]+\*)/).filter(Boolean)
    .map((p) => (/^\*[^*]+\*$/.test(p) ? { t: p.slice(1, -1), italico: true } : { t: p }));

function estrofes(s: string): Estrofe[] {
  let n = 0;
  return s.replace(/^\n+|\s+$/g, '').split(/\n\s*\n/).filter((e) => e.trim()).map((e) =>
    e.split('\n').filter((l) => l.trim()).map((l) => ({
      n: ++n, recuo: l.length - l.trimStart().length, trechos: italicos(l.trim()),
    })));
}

export function lerCorpo(corpo = ''): Corpo {
  const s = corpo.replace(/\r/g, '');
  const parte = (nome: string) =>
    s.match(new RegExp(`(?:^|\\n)## ${nome}[ \\t]*\\n([\\s\\S]*?)(?=\\n## |$)`))?.[1] ?? '';
  const original = estrofes(parte('Original'));
  if (!original.length) throw new Error('Texto sem a seção "## Original".');
  return { original, traducao: estrofes(parte('Tradução')) };
}

export const textoPuro = (l: Linha) => l.trechos.map((p) => p.t).join('');
