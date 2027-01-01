/** Artes próprias de cada texto: medidas e origens escritas por arte/gerar.mjs a partir de arte/receitas.json. */
import dados from './artes.json';

export interface Figura { alt: string; w: number; h: number; alcance: number[] }
export interface ArteDoTexto {
  topo: { alt: string; agua?: boolean };
  lateral: Figura;
  segunda?: Figura;
  terceira?: Figura;
  ornamento?: { w: number; h: number };
  origens: { legendas: string[]; obra: string; link: string }[];
}

export const arteDoTexto = (id: string) => (dados as unknown as Record<string, ArteDoTexto | undefined>)[id];
export const pastaDaArte = (id: string) => `/arte/textos/${id}`;

/** Alcance do desenho, faixa a faixa, no formato que os degraus leem. */
export const contornoDe = ({ alcance }: Figura) =>
  alcance.map((l, i) => `${((i + 1) / alcance.length).toFixed(3)}:${l}`).join(' ');
