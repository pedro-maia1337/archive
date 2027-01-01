/** Comparação de textos do índice. Sem dependência do Astro: serve à página e ao navegador. */

/** Minúsculas, sem acentos, com apóstrofo simples: "L’Été" e "l'ete" ficam iguais. */
export const semAcento = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`]/g, "'").replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss');

const CIRILICO = /\p{Script=Cyrillic}/u;

/** Há títulos em português para textos em russo ("O mar em Oreanda"): o alfabeto decide. */
export const linguaDoTitulo = (titulo: string, idioma: string) =>
  idioma === 'ru' && !CIRILICO.test(titulo) ? 'pt' : idioma;

// "la" e "le" também em inglês: "La Belle Dame sans Merci"
const ARTIGOS: Record<string, RegExp> = {
  pt: /^(os?|as?|uns?|umas?|um)\s+/,
  fr: /^(l['’]\s*|(le|la|les|une?)\s+)/,
  en: /^(the|an?|la|le)\s+/,
  de: /^(der|die|das|eine?)\s+/,
  es: /^(el|los?|las?|un[ao]?s?)\s+/,
  it: /^((l|un)['’]\s*|(il|lo|la|i|gli|le|un[ao]?)\s+)/,
};

/**
 * Chave alfabética: o artigo inicial não conta, como nos índices impressos.
 * Os acentos só saem depois do artigo, para "À une passante" não perder a preposição.
 */
export function chaveDoTitulo(titulo: string, idioma: string) {
  const s = titulo.toLowerCase().replace(/^[^\p{L}\p{N}]+/u, '');
  const artigo = ARTIGOS[linguaDoTitulo(titulo, idioma)];
  return semAcento((artigo && s.replace(artigo, '')) || s);
}
