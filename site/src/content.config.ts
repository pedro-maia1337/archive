// O conteúdo fica fora do site, em ../conteudo. O formato está descrito em BUSCAR.md.
import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const semExtensao = ({ entry }: { entry: string }) => entry.replace(/\.md$/, '');

const autores = defineCollection({
  loader: glob({ base: '../conteudo/autores', pattern: '*.md', generateId: semExtensao }),
  schema: z.object({
    nome: z.string().min(1),
    nascimento: z.string(),
    morte: z.string(),
    pais: z.string(),
    movimento: z.string(),
    heteronimo_de: z.string().optional(),
    link: z.string(),
  }),
});

// id: "arthur-rimbaud/le-bateau-ivre"; a primeira parte é o id do autor
const textos = defineCollection({
  loader: glob({ base: '../conteudo/textos', pattern: '*/*.md', generateId: semExtensao }),
  schema: z.object({
    titulo: z.string().min(1),
    autor: z.string().min(1),
    obra: z.string(),
    ano: z.number().int().nullable(),
    idioma: z.enum(['pt', 'fr', 'en', 'de', 'es', 'it', 'ru']),
    tipo: z.enum(['poema', 'trecho', 'citacao']),
    extensao: z.enum(['integral', 'trecho']),
    temas: z.array(z.string()),
    motivos: z.array(z.string()),
    tom: z.string(),
    fonte: z.string().min(1),
    link: z.string(),
    tradutor: z.string(),
    direitos: z.enum(['protegido', 'licenciado']).optional(),
    conferido: z.boolean(),
  }),
});

// fichas das entrevistas; o texto fica em ../conteudo/entrevistas, no arquivo indicado em `arquivo`
const entrevistas = defineCollection({
  loader: file('../conteudo/entrevistas.json'),
  schema: z.object({
    entrevistado: z.string().min(1),
    entrevistador: z.string(),
    titulo: z.string(),
    onde: z.string(),
    /** "1968-09-21", "1965-01", "1996" ou vazio. */
    data: z.string().regex(/^(\d{4}(-\d\d){0,2})?$/),
    /** De onde veio o texto. Só aparece no site nas que estão em domínio público. */
    link: z.url(),
    /** Sem arquivo, a entrevista ainda não tem texto e não aparece. */
    arquivo: z.string().regex(/^[a-z0-9-]+\.md$/).optional(),
    direitos: z.literal('dominio-publico').optional(),
  }),
});

const conversas = defineCollection({
  loader: glob({ base: '../conteudo/entrevistas', pattern: '*.md', generateId: ({ entry }) => entry }),
});

export const collections = { autores, textos, entrevistas, conversas };
