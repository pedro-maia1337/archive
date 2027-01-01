import { getCollection, type CollectionEntry } from 'astro:content';

export const SITE = 'Acervo literário';

/** Os sete temas com imagem, na ordem da tela de Temas. */
export const TEMAS = ['mar', 'noite', 'janela', 'flor', 'olhos', 'horas', 'barco'] as const;

export const autorDe = (texto: CollectionEntry<'textos'>) => texto.id.split('/')[0];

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
