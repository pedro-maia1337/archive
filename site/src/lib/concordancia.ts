/**
 * Temas que são uma palavra, e não uma etiqueta da ficha: o texto entra se a palavra aparece nele, no original.
 * Procura a palavra, não a ideia: "olhar" fica de fora de olhos.
 */
import type { Texto } from './acervo';
import { lerCorpo, textoPuro } from './texto';

type Idioma = Texto['data']['idioma'];

/*
 * As formas da palavra em cada idioma, com plural, casos e grafia antiga (janella, relogio, náo).
 * São por idioma porque a mesma letra muda de sentido: "ore" é horas em italiano e minério em inglês.
 *
 * Ficam de fora, de propósito:
 * - pedaço de palavra ou de composto com hífen: "час" em "сейчас" (ver ANTES e DEPOIS);
 * - derivados que já são outra palavra: navegar, gondoleiro;
 * - pt "olho", do verbo olhar ("Olho a cada um os andrajos"): no singular, só depois de artigo ou possessivo;
 * - pt "nesta hora" e "nessa hora", que querem dizer "agora"; fr "de bonne heure" (cedo) e "tout à l'heure" (há pouco).
 *   As outras horas contam, mesmo sem relógio: "Horas" é a palavra do tema;
 * - pt "à flor" e fr "à fleur", que querem dizer "à superfície";
 * - it "ora", que quase sempre é "agora": só conta depois de artigo com apóstrofo;
 * - ru "цвет", a cor. "цветов" serve às duas palavras e entra como flor.
 */
export const PALAVRAS = ['janela', 'flor', 'olhos', 'horas', 'barco'] as const;
export type Palavra = (typeof PALAVRAS)[number];
const FORMAS: Record<Palavra, Record<Idioma, string>> = {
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

/** As palavras-tema que aparecem no original deste texto. */
export function palavrasDe({ body, data: { idioma } }: Texto): Palavra[] {
  const linhas = lerCorpo(body).original.flat().map(textoPuro);
  return PALAVRAS.filter((p) => {
    const re = new RegExp(`${ANTES}(?:${FORMAS[p][idioma]})${DEPOIS}`, 'iu');
    return linhas.some((l) => re.test(l));
  });
}
