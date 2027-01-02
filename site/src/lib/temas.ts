/** Tela Temas: as categorias e os temas de cada uma. */
import { chaveDoTitulo } from '../components/indice/ordem';
import { ano, autoresPublicados, autorDe, entrevistasPublicadas, rota, textosPublicados, type Texto } from './acervo';
import { PALAVRAS, palavrasDe } from './concordancia';
import { maiuscula, temasDe } from './leitor';
import { lerCorpo } from './texto';

export const CATEGORIAS = {
  poemas: { nome: 'Poemas', um: 'poema', varios: 'poemas', sobre: 'Poemas inteiros.' },
  fragmentos: { nome: 'Fragmentos', um: 'fragmento', varios: 'fragmentos', sobre: 'Partes de poemas longos e citações.' },
  prosa: { nome: 'Prosa', um: 'texto', varios: 'textos', sobre: 'Contos curtos e passagens de romances, cartas e ensaios.' },
  entrevistas: { nome: 'Entrevistas', um: 'entrevista', varios: 'entrevistas', sobre: 'Conversas com escritores e artistas, na íntegra.' },
} as const;
export type Categoria = keyof typeof CATEGORIAS;

export interface Item { titulo: string; idioma?: Texto['data']['idioma']; href: string; quem: string; ano: string; nota?: string }
export interface Tema { slug: string; nome: string; itens: Item[] }

export const enderecoDoTema = (tema: string) =>
  tema.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Prosa é o que não está em versos; pelo formato, porque o "Inferno" é um trecho, mas em versos. */
export function categoriaDe({ body, data }: Texto): Exclude<Categoria, 'entrevistas'> {
  if (data.tipo === 'citacao') return 'fragmentos';
  if (data.tipo === 'trecho' && lerCorpo(body).original.every((e) => e.length === 1)) return 'prosa';
  return data.extensao === 'integral' ? 'poemas' : 'fragmentos';
}

const pt = new Intl.Collator('pt');
const chave = (i: Item) => chaveDoTitulo(i.titulo, i.idioma ?? 'pt');

/** As entrevistas não têm temas: vêm todas em `itens`. */
async function montar(): Promise<{ id: Categoria; nome: string; total: number; temas: Tema[]; itens: Item[] }[]> {
  const [textos, autores, entrevistas] = await Promise.all([textosPublicados(), autoresPublicados(), entrevistasPublicadas()]);
  const nomeDo = new Map(autores.map((a) => [a.id, a.data.nome]));
  const grupos = Object.fromEntries(Object.keys(CATEGORIAS).map((c) => [c, new Map<string, Tema>()])) as Record<Categoria, Map<string, Tema>>;
  const total: Record<Categoria, number> = { poemas: 0, fragmentos: 0, prosa: 0, entrevistas: entrevistas.length };
  const por = (c: Categoria, slug: string, nome: string, item: Item) => {
    const tema = grupos[c].get(slug) ?? { slug, nome, itens: [] };
    tema.itens.push(item);
    grupos[c].set(slug, tema);
  };

  for (const t of textos) {
    const c = categoriaDe(t), { titulo, idioma, ano } = t.data;
    total[c]++;
    const item = { titulo, idioma, href: rota.texto(t.id), quem: nomeDo.get(autorDe(t))!, ano: ano ? `${ano}` : '' };
    for (const tema of new Set([...temasDe(t), ...palavrasDe(t)])) por(c, enderecoDoTema(tema), maiuscula(tema), item);
  }
  const conversas = entrevistas.map(({ ficha: { id, data: e } }): Item => ({
    titulo: e.entrevistado, href: rota.entrevista(id), ano: ano(e.data), quem: '',
    nota: [maiuscula([e.titulo && `“${e.titulo}”`, e.entrevistador && `por ${e.entrevistador}`].filter(Boolean).join(', ')), e.onde].filter(Boolean).join('. '),
  })).sort((a, b) => pt.compare(a.titulo, b.titulo) || a.ano.localeCompare(b.ano));

  return (Object.keys(CATEGORIAS) as Categoria[]).map((id) => ({
    id, nome: CATEGORIAS[id].nome, total: total[id], itens: id === 'entrevistas' ? conversas : [],
    // os temas com mais textos vêm primeiro
    temas: [...grupos[id].values()]
      .map((t) => ({ ...t, itens: t.itens.sort((a, b) => pt.compare(chave(a), chave(b))) }))
      .sort((a, b) => b.itens.length - a.itens.length || pt.compare(a.nome, b.nome)),
  }));
}
let pronto: ReturnType<typeof montar> | undefined;
/** Uma vez por build: a página de cada tema usa o mesmo mapa. Em desenvolvimento, refaz para ver o conteúdo novo. */
export const categorias = () => (import.meta.env.DEV ? montar() : (pronto ??= montar()));

/** Temas que entram pela palavra, e não pela ficha. */
export const ehPalavra = (slug: string) => (PALAVRAS as readonly string[]).includes(slug);
