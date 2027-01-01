/**
 * Concordância da tela Temas: onde cada uma das sete palavras aparece nos textos, no original.
 * Procura a palavra, não a ideia: "onda", "océan" e "olhar" ficam de fora de mar e de olhos.
 */
import { TEMAS, textosPublicados, type Tema, type Texto } from './acervo';
import { lerCorpo, textoPuro, type Linha, type Trecho } from './texto';

type Idioma = Texto['data']['idioma'];

/*
 * As formas da palavra em cada idioma, com plural, casos e grafia antiga (janella, relogio, noute, náo).
 * São por idioma porque a mesma letra muda de sentido: "mare" é mar em italiano e égua em inglês.
 *
 * Ficam de fora, de propósito:
 * - pedaço de palavra ou de composto com hífen: "mar" em "marcado", "час" em "сейчас" (ver ANTES e DEPOIS);
 * - derivados que já são outra palavra: nächtlich, marée, navegar, gondoleiro;
 * - pt "olho", do verbo olhar ("Olho a cada um os andrajos"): no singular, só depois de artigo ou possessivo;
 * - pt "nesta hora" e "nessa hora", que querem dizer "agora"; fr "de bonne heure" (cedo) e "tout à l'heure" (há pouco).
 *   As outras horas contam, mesmo sem relógio: "Horas" é a palavra do tema;
 * - pt "à flor" e fr "à fleur", que querem dizer "à superfície";
 * - de "der See", o lago: "See" só conta quando a palavra anterior não é masculina;
 * - it "ora", que quase sempre é "agora": só conta depois de artigo com apóstrofo;
 * - ru "цвет", a cor. "цветов" serve às duas palavras e entra como flor.
 */
const FORMAS: Record<Tema, Record<Idioma, string>> = {
  mar: {
    pt: 'mar(?:es)?', es: 'mar(?:es)?', fr: 'mers?', it: 'mar[ei]', en: 'seas?',
    de: 'Meer(?:e|es|s|en)?|(?<!(?:im|am|dem|den|zum|vom|einem|einen) )See',
    ru: 'мор(?:е|я|ю|ем|ей|ям|ями|ях)',
  },
  noite: {
    pt: 'no[iu]tes?', es: 'noches?', fr: 'nuits?', it: 'nott[ei]', en: 'nights?',
    de: 'Nacht|Nächten?',
    ru: 'ноч(?:ь|и|ью|ей|ам|ами|ах)',
  },
  janela: {
    pt: 'janell?as?', es: 'ventanas?', fr: 'fen[êe]s?tres?', it: 'finestr[ae]', en: 'windows?',
    de: 'Fenster[sn]?',
    ru: 'ок(?:но|на|ну|ном|не|он|нам|нами|нах)',
  },
  flor: {
    pt: '(?<![àá] )fl[oô]r|fl[oô]res', es: 'flor(?:es)?', fr: '(?<!à )fleur|fleurs', it: 'fior[ei]', en: 'flowers?',
    de: 'Blumen?',
    ru: 'цвет(?:ок|ка|ку|ком|ке|ки|ков|ы|ов|ам|ами|ах)',
  },
  olhos: {
    pt: 'olhos|(?<=(?<!\\p{L})(?:o|um|do|no|ao|num|meu|teu|seu|cada) )olho', es: 'ojos?', fr: 'yeux|(?:œ|oe)il', it: 'occhio?', en: 'eyes?',
    de: 'Auge[ns]?',
    ru: 'глаз(?:а|у|ом|е|ам|ами|ах)?|оч(?:и|ей|ам|ами|ах)',
  },
  horas: {
    pt: 'rel[óo]gios?|p[êe]ndulas?|(?<!nes[ts]a )horas?', es: 'relojes|reloj|horas?',
    fr: 'horloges?|pendules?|(?<!de bonne |tout à l[’\'])heures?', it: 'orologi?o?|ore|(?<=l[’\']|un[’\'])ora', en: 'clocks?|hours?',
    de: 'Uhr(?:en)?|Stunden?',
    ru: 'час(?:а|у|ом|е|ы|ов|ам|ами|ах)?',
  },
  barco: {
    pt: 'barc[oa]s?|navios?|n[aá][uo]s?', es: 'barc[oa]s?|nav[íi]os?', fr: 'bateaux?|navires?|barques?', it: 'barc(?:a|he)|nav[ei]', en: 'ships?|boats?',
    de: 'Schiff(?:e|es|s|en)?|Boot(?:e|es|s|en)?',
    ru: 'корабл(?:ь|я|ю|[её]м|е|и|ей|ям|ями|ях)|лод(?:ка|ки|ке|ку|кой|кою|ок|кам|ками|ках)',
  },
};
const ANTES = '(?<![\\p{L}\\p{M}-])';
const DEPOIS = '(?![\\p{L}\\p{M}-])';

/** Caracteres mostrados de cada lado da palavra; o que passar disso vira reticências. */
const MAX_ANTES = 44;
const MAX_DEPOIS = { verso: 56, prosa: 45 };

export interface Achado {
  /** Id do texto, para `rota.texto(id, n)`. */
  id: string;
  titulo: string;
  idioma: Idioma;
  /** Número do verso ou, na prosa, do parágrafo. */
  n: number;
  prosa: boolean;
  antes: Trecho[];
  palavra: Trecho[];
  depois: Trecho[];
}

/** Recorta a linha entre duas posições do texto puro, sem perder os itálicos. */
function fatia(trechos: Trecho[], ini: number, fim: number): Trecho[] {
  let pos = 0;
  return trechos.flatMap((p) => {
    const t = p.t.slice(Math.max(0, ini - pos), Math.max(0, fim - pos));
    pos += p.t.length;
    return t ? [{ ...p, t }] : [];
  });
}

const espaco = (c: string | undefined) => c === undefined || /\s/.test(c);

function achado({ trechos }: Linha, ini: number, fim: number, maxDepois: number) {
  const s = trechos.map((p) => p.t).join('');
  let a = Math.max(0, ini - MAX_ANTES);
  while (a > 0 && a < ini && !espaco(s[a - 1])) a++;
  let d = Math.min(s.length, fim + maxDepois);
  while (d < s.length && d > fim && !espaco(s[d])) d--;
  return {
    antes: [...(a > 0 ? [{ t: '… ' }] : []), ...fatia(trechos, a, ini)],
    palavra: fatia(trechos, ini, fim),
    depois: [...fatia(trechos, fim, d), ...(d < s.length ? [{ t: ' …' }] : [])],
  };
}

/** Todos os achados de cada tema, por autor e por texto, na ordem da leitura. Uma linha com a palavra duas vezes aparece duas vezes. */
export async function concordancia(): Promise<Record<Tema, Achado[]>> {
  const textos = (await textosPublicados()).sort((a, b) => (a.id < b.id ? -1 : 1));
  const lidos = textos.map(({ id, body, data: { titulo, idioma, tipo } }) => {
    const { original } = lerCorpo(body);
    // pelo formato, e não só pelo campo `tipo`: o "Inferno" é um trecho, mas em versos
    return { id, titulo, idioma, prosa: tipo !== 'poema' && original.every((e) => e.length === 1), linhas: original.flat() };
  });
  const buscar = (tema: Tema) => lidos.flatMap(({ linhas, ...texto }) => {
    const re = new RegExp(`${ANTES}(?:${FORMAS[tema][texto.idioma]})${DEPOIS}`, 'giu');
    return linhas.flatMap((l) => [...textoPuro(l).matchAll(re)].map((m) => ({
      ...texto, n: l.n, ...achado(l, m.index, m.index + m[0].length, MAX_DEPOIS[texto.prosa ? 'prosa' : 'verso']),
    })));
  });
  return Object.fromEntries(TEMAS.map((t) => [t, buscar(t)])) as Record<Tema, Achado[]>;
}
