// O conteúdo fica fora do site, em ../conteudo. O formato está descrito em BUSCAR.md.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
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

export const collections = { autores, textos };
