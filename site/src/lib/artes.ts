/** Artes próprias de cada texto: medidas e origens escritas por arte/gerar.mjs a partir de arte/receitas.json. */
import dados from './artes.json';
import type { Movimento } from './movimento';

/** O que se move na gravura e, para a luz, o centro e o raio dela. */
interface Viva { movimento?: Movimento[]; brilho?: number[]; /** Peça emprestada de outro texto: "autor/texto/lateral". */ de?: string }
export interface Figura extends Viva { alt: string; w: number; h: number; alcance: number[] }
export interface ArteDoTexto {
  topo: { alt: string; agua?: boolean } & Viva;
  lateral: Figura;
  segunda?: Figura;
  terceira?: Figura;
  ornamento?: { w: number; h: number };
  origens: { legendas: string[]; obra: string; link: string }[];
}

export const arteDoTexto = (id: string) => (dados as unknown as Record<string, ArteDoTexto | undefined>)[id];
/** Endereço da peça, sem a extensão. */
export const arquivoDaArte = (id: string, nome: string, peca?: { de?: string }) => `/arte/textos/${peca?.de ?? `${id}/${nome}`}`;

/** Alcance do desenho, faixa a faixa, no formato que os degraus leem. */
export const contornoDe = ({ alcance }: Figura) =>
  alcance.map((l, i) => `${((i + 1) / alcance.length).toFixed(3)}:${l}`).join(' ');

/** Atributos que o canvas lê em mar.ts. Sem movimento na receita, a gravura fica parada. */
export const vivaDe = ({ movimento, brilho, agua }: Viva & { agua?: boolean }) => {
  const quais = [...(agua ? ['agua'] : []), ...(movimento ?? [])];
  return { 'data-quieto': quais.length ? undefined : '', 'data-movimento': quais.join(' ') || undefined, 'data-brilho': brilho?.join(' ') };
};
