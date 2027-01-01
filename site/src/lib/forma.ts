/** Contagem e nome das estrofes de um poema, para o leitor e a tela do autor. */
import { plural, type Texto } from './acervo';
import { lerCorpo, textoPuro, type Estrofe } from './texto';

const NOMES: Record<number, [string, string]> = {
  2: ['dístico', 'dísticos'], 3: ['terceto', 'tercetos'], 4: ['quadra', 'quadras'], 6: ['sextilha', 'sextilhas'],
};

/** Linha só com o número da parte ("IV"): é rubrica, não verso. */
export const rubrica = (e: Estrofe) => e.length === 1 && /^([IVXLC]+|\d+)\.?$/.test(textoPuro(e[0]));

/** Estrofes de um texto em verso; na prosa, cada parágrafo tem uma só linha e o resultado é vazio. */
export function estrofesDe(texto: Texto): Estrofe[] {
  const { original } = lerCorpo(texto.body);
  const verso = texto.data.tipo === 'poema' || original.some((e) => e.length > 1);
  return verso ? original.filter((e) => !rubrica(e)) : [];
}

/** "quadra", "quadras", se todas as estrofes têm o mesmo tamanho e ele tem nome. */
export const especie = (estrofes: Estrofe[]) =>
  estrofes.length > 1 && estrofes.every((e) => e.length === estrofes[0].length) ? NOMES[estrofes[0].length] : undefined;
export const ehSoneto = (estrofes: Estrofe[]) => ['4,4,3,3', '4,4,4,2'].includes(estrofes.map((e) => e.length).join());

/** "25 quadras, 100 versos"; "Soneto: 4 estrofes, 14 versos"; "8 versos". */
export function contagem(estrofes: Estrofe[]) {
  const versos = plural(estrofes.flat().length, 'verso');
  if (estrofes.length === 1) return versos;
  const nomes: [string, string?] = especie(estrofes) ?? ['estrofe'];
  const conta = `${plural(estrofes.length, ...nomes)}, ${versos}`;
  return ehSoneto(estrofes) ? `Soneto: ${conta}` : conta;
}

export function romano(n: number) {
  const P: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of P) while (n >= v) { s += r; n -= v; }
  return s;
}
