import type { Tema } from './acervo';
import medidas from './gravuras.json';
import temas from './temas.json';

export type Gravura = keyof typeof medidas;
export interface Medida { w: number; h: number; foco?: number; agua?: number; contorno?: number[] }
/** Medidas em pontos. Cada ponto ocupa 2px na tela. */
export const GRAVURAS: Record<Gravura, Medida> = medidas;

const HETZEL = 'Vingt mille lieues sous les mers, Hetzel, Paris, 1871';
/** Descrição e origem de cada gravura, para o texto alternativo e o rodapé. Origem completa: prototipos/telas/ficha-de-arte.yaml */
export const FICHA: Record<Gravura, { alt: string; origem: string }> = {
  navio: { alt: 'Navio de três mastros que afunda, metade já sob a linha da água', origem: HETZEL },
  aristo: { alt: 'Aristolóquia em flor, com folhas e gavinhas', origem: 'Kerner von Marilaun, The Natural History of Plants, Londres, 1895–1896' },
  bulbos: { alt: 'Plantas de bulbo com folhas longas e flores', origem: 'Liliiflorae, em Kerner von Marilaun, The Natural History of Plants, Blackie & Son, Londres, 1895–1896' },
  estante: { alt: 'Estantes de livros até o teto', origem: 'A biblioteca do Nautilus, em ' + HETZEL },
  rimbaud: { alt: 'Retrato de Arthur Rimbaud, rosto inclinado e cabelo escuro', origem: 'Félix Vallotton, para Le Livre des masques, de Remy de Gourmont, Mercure de France, Paris, 1896' },
  't-mar': { alt: 'Barco de remos arrastado por ondas altas', origem: HETZEL },
  't-noite': { alt: 'Homem de manto observa as estrelas com um instrumento', origem: 'Flammarion, Les Étoiles, Paris, 1882' },
  't-janela': { alt: 'Duas pessoas diante de um vidro, com um nadador do outro lado', origem: HETZEL },
  't-flor': { alt: 'Cravo aberto, com botão e folhas', origem: 'Vick’s Flower and Vegetable Garden, Rochester, 1878' },
  't-olhos': { alt: 'Estudos de olhos de um curso de desenho', origem: 'Pinet, Nouveau cours de dessin, Namur, ano XII (1803)' },
  't-horas': { alt: 'Dois homens diante de uma parede de relógios', origem: HETZEL },
  't-barco': { alt: 'Proa de veleiro sobre um polvo gigante', origem: HETZEL },
};

/**
 * Imagem concreta de cada obra que tem gravura entre os sete temas.
 * Sem entrada aqui, a obra não tem gravura que a represente: a tela fica só tipográfica.
 */
const TEMA_DO_TEXTO: Record<string, Tema> = {
  'alberto-caeiro/o-tejo-e-mais-belo': 'barco',
  'alphonsus-de-guimaraens/ismalia': 'noite',
  'alvaro-de-campos/tabacaria': 'janela',
  'anton-tchekhov/o-mar-em-oreanda': 'mar',
  'arthur-rimbaud/le-bateau-ivre': 'barco',
  'castro-alves/o-gondoleiro-do-amor': 'barco',
  'cesario-verde/de-tarde': 'flor',
  'charles-baudelaire/a-une-passante': 'olhos',
  'charles-baudelaire/l-albatros': 'barco',
  'cruz-e-sousa/sinfonias-do-ocaso': 'noite',
  'dante-alighieri/inferno-canto-i': 'noite',
  'edgar-allan-poe/a-dream-within-a-dream': 'mar',
  'fiodor-dostoievski/noites-brancas': 'noite',
  'florbela-espanca/fanatismo': 'olhos',
  'florbela-espanca/languidez': 'flor',
  'goncalves-dias/cancao-do-exilio': 'noite',
  'john-keats/la-belle-dame-sans-merci': 'flor',
  'johann-wolfgang-von-goethe/erlkonig': 'noite',
  'machado-de-assis/circulo-vicioso': 'janela',
  'machado-de-assis/olhos-de-ressaca': 'olhos',
  'mario-de-sa-carneiro/quasi': 'mar',
  'olavo-bilac/via-lactea-xiii': 'janela',
  'rainer-maria-rilke/der-panther': 'olhos',
  'rainer-maria-rilke/herbsttag': 'horas',
  'ricardo-reis/as-rosas-amo-dos-jardins-de-adonis': 'flor',
  'william-blake/the-tyger': 'noite',
  'william-shakespeare/sonnet-18': 'flor',
};
export const temaDoTexto = (id: string): Tema | undefined => TEMA_DO_TEXTO[id];
export const gravuraDoTema = (tema: Tema): Gravura => `t-${tema}`;

/** Gravura de um tema, pelo endereço ("solidao"): as sete feitas à mão e as geradas por arte/gerar.mjs. */
export function janelaDoTema(slug: string): { nome: string; alt: string; origem: string; link?: string } {
  const nome = `t-${slug}`, ficha = FICHA[nome as Gravura] ?? temas[slug as keyof typeof temas];
  if (!ficha) throw new Error(`Tema sem gravura: ${slug}. Acrescente em "temas", em arte/receitas.json.`);
  return { nome, ...ficha };
}
