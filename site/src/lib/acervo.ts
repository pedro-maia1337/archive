import { getCollection, type CollectionEntry } from 'astro:content';
import { lerCorpo, textoPuro } from './texto';

export const SITE = 'Acervo literário';

export type Texto = CollectionEntry<'textos'>;
export type Autor = CollectionEntry<'autores'>;

/** Os sete temas que têm gravura feita à mão e servem de arte a textos sem arte própria. Todos os temas: lib/temas.ts. */
export const TEMAS = ['mar', 'noite', 'janela', 'flor', 'olhos', 'horas', 'barco'] as const;
export type Tema = (typeof TEMAS)[number];

export const LINGUA: Record<Texto['data']['idioma'], string> = {
  pt: 'português', fr: 'francês', en: 'inglês', es: 'espanhol', de: 'alemão', it: 'italiano', ru: 'russo',
};

/** Texto do dia: abre o início. É o único com arte exclusiva. */
export const TEXTO_DO_DIA = 'arthur-rimbaud/le-bateau-ivre';

/* Endereços: usar sempre estas funções, para nenhum link ser montado à mão. */
export const rota = {
  inicio: '/',
  autores: '/autores/',
  /** A tela abre nos poemas; /temas/ redireciona para cá. */
  temas: '/temas/poemas/',
  indice: '/indice/',
  /** `verso` é o número da linha (poema) ou do parágrafo (prosa) no original. */
  texto: (id: string, verso?: number) => `/leitura/${id}/${verso ? `#v${verso}` : ''}`,
  livro: (id: string, verso?: number) => `/leitura/${id}/livro/${verso ? `#v${verso}` : ''}`,
  autor: (id: string) => `/autores/${id}/`,
  entrevista: (id: string) => `/entrevistas/${id}/`,
  categoria: (categoria: string) => `/temas/${categoria}/`,
  /** Página de um tema dentro de uma categoria. `tema` é o endereço ("solidao"), não o nome. */
  tema: (categoria: string, tema: string) => `/temas/${categoria}/${tema}/`,
  /** Índice já filtrado. */
  busca: (f: { q?: string; autor?: string; tema?: string }) => `/indice/?${new URLSearchParams(f)}`,
};

export const autorDe = (texto: Texto) => texto.id.split('/')[0];

/**
 * Entrevistas que têm o texto em conteudo/entrevistas. As protegidas ficam fora do repositório:
 * em uma cópia sem esses arquivos, elas não aparecem.
 */
export async function entrevistasPublicadas() {
  const [fichas, textos] = await Promise.all([getCollection('entrevistas'), getCollection('conversas')]);
  const corpos = new Map(textos.map((t) => [t.id, t.body]));
  return fichas.flatMap((ficha) => {
    const corpo = ficha.data.arquivo && corpos.get(ficha.data.arquivo);
    return corpo ? [{ ficha, corpo }] : [];
  });
}

/** Só o que foi conferido com a fonte e pode ser publicado. */
export const textosPublicados = () =>
  getCollection('textos', ({ data }) => data.conferido && data.direitos !== 'protegido');

/** Autores com pelo menos um texto publicado. Falha se um texto não tiver ficha de autor. */
export async function autoresPublicados() {
  const [autores, textos] = await Promise.all([getCollection('autores'), textosPublicados()]);
  const fichas = new Set(autores.map((a) => a.id));
  for (const t of textos) if (!fichas.has(autorDe(t))) throw new Error(`Autor sem ficha: ${t.id}`);
  const comTexto = new Set(textos.map(autorDe));
  return autores.filter((a) => comTexto.has(a.id));
}

export type Entrevista = Awaited<ReturnType<typeof entrevistasPublicadas>>[number];

/** "olavo-bilac--joao-do-rio" → "olavo-bilac", igual ao id do autor quando ele também tem textos. */
export const entrevistadoDe = (id: string) => id.split('--')[0];

/** Primeiro verso ou primeira frase, sem cortar palavra. */
export function abertura(texto: Texto, max = 110) {
  const s = textoPuro(lerCorpo(texto.body).original[0][0]).trim();
  if (s.length <= max) return s;
  const c = s.slice(0, max);
  const fim = c.search(/[.?!](?=[^.?!]*$)/);
  return fim > 40 ? c.slice(0, fim + 1) : c.replace(/[\s,;:]*\s\S*$/, '') + ' …';
}

export const plural = (n: number, s: string, p = s + 's') => `${n} ${n === 1 ? s : p}`;

/** Ano de uma data da ficha ("1854-10-20", "c. 1524"); vazio se não houver. */
export const ano = (data: string) => data.match(/^(c\. )?\d{4}/)?.[0] ?? '';
