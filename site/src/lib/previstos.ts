/**
 * Autores previstos: os nomes de BUSCAR.md que ainda não têm texto publicado, na ordem e nos grupos de lá.
 * O arquivo entra por import (e não por fs) para o caminho valer igual em `astro dev` e em `astro build`.
 */
import { getCollection } from 'astro:content';
import buscar from '../../../BUSCAR.md?raw';
import { autoresPublicados } from './acervo';

export interface Grupo { titulo: string; nomes: string[] }

const TITULO: Record<string, string> = { Brasil: 'Brasil', Portugal: 'Portugal', Outros: 'Outras línguas' };
const TRECHO = 'Em trecho curto, com link para a obra';

const falha = (motivo: string): never => {
  throw new Error(`BUSCAR.md mudou de formato: ${motivo}. Ajuste o arquivo ou a leitura em site/src/lib/previstos.ts.`);
};

/** "Camões, Cesário Verde,\n  Fernando Pessoa e heterônimos" → nomes soltos. */
function separar(lista: string, grupo: string) {
  const nomes = lista.replace(/\s+/g, ' ').split(',')
    .map((n) => n.trim().replace(/ e heterônimos$/, '')).filter(Boolean);
  if (!nomes.length) falha(`o grupo "${grupo}" está vazio`);
  const estranho = nomes.find((n) => !/^\p{Lu}[\p{L}'’. -]{1,50}$/u.test(n));
  if (estranho) falha(`"${estranho}", no grupo "${grupo}", não parece nome de autor`);
  return nomes;
}

export function lerPrevistos(arquivo: string): Grupo[] {
  const secao = arquivo.replace(/\r/g, '').match(/(?:^|\n)## Autores\n([\s\S]*?)(?=\n## |$)/)?.[1]
    ?? falha('falta a seção "## Autores"');
  const [integral, trecho] = ['Texto integral', 'Trecho curto'].map((nome) =>
    secao.match(new RegExp(`\\*\\*${nome}[^\\n]*\\n([\\s\\S]*?)(?=\\n\\*\\*|$)`))?.[1]
      ?? falha(`falta a parte "**${nome}**"`));
  const itens = (s: string) => `\n${s.trim()}`.split('\n- ').slice(1);

  const grupos = itens(integral).map((item) => {
    const [, nome, lista] = item.match(/^([^:,]+): ([\s\S]+)$/) ?? falha(`esperava "- Grupo: nomes", veio "- ${item}"`);
    return { nome, titulo: TITULO[nome] ?? nome, nomes: separar(lista, nome) };
  });
  for (const nome of Object.keys(TITULO))
    if (!grupos.some((g) => g.nome === nome)) falha(`falta o grupo "${nome}"`);

  const curtos = itens(trecho).flatMap((item) => separar(item, 'Trecho curto'));
  if (!curtos.length) falha('a parte "**Trecho curto**" não tem nomes');
  return [...grupos.map(({ titulo, nomes }) => ({ titulo, nomes })), { titulo: TRECHO, nomes: curtos }];
}

const palavras = (nome: string) =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u)
    .filter((p) => p && !/^(d[aeo]s?|e|von|van)$/.test(p));

/** O nome mais curto cabe no outro, na mesma ordem: "Camões" e "Luís de Camões", "Poe" e "Edgar Allan Poe". */
export function mesmoAutor(a: string, b: string) {
  const [curto, longo] = [palavras(a), palavras(b)].sort((x, y) => x.length - y.length);
  let i = 0;
  for (const p of longo) if (p === curto[i]) i++;
  return curto.length > 0 && i === curto.length;
}

/** Quem está em BUSCAR.md ou tem ficha, mas ainda sem texto publicado. Grupos vazios não voltam. */
export async function autoresEmPreparo(): Promise<Grupo[]> {
  const publicados = await autoresPublicados(), ids = new Set(publicados.map((a) => a.id));
  const vistos = publicados.map((a) => a.data.nome);
  const novo = (nome: string) => !vistos.some((v) => mesmoAutor(v, nome)) && vistos.push(nome) > 0;

  const grupos = lerPrevistos(buscar).map((g) => ({ titulo: g.titulo, nomes: g.nomes.filter(novo) }));
  // ficha sem texto publicado e fora de BUSCAR.md: entra no grupo do país
  for (const { id, data } of await getCollection('autores')) {
    if (ids.has(id) || !novo(data.nome)) continue;
    const titulo = TITULO[data.pais] ?? TITULO.Outros;
    grupos.find((g) => g.titulo === titulo)!.nomes.push(data.nome);
  }
  return grupos.filter((g) => g.nomes.length);
}
