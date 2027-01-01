/** O que a tela de leitura tira dos dados de cada texto. Nada aqui é escrito à mão, salvo NOTAS. */
import { TEMAS, type Tema, type Texto } from './acervo';
import { temaDoTexto } from './arte';
import { ehSoneto, especie, rubrica } from './forma';
import { textoPuro, type Corpo, type Estrofe, type Linha } from './texto';

/** Notas aprovadas no protótipo. Texto sem nota mostra só a ficha. */
export const NOTAS: Record<string, { sobre: string[]; palavras: [termo: string, sentido: string][] }> = {
  'arthur-rimbaud/le-bateau-ivre': {
    sobre: [
      'Escrito em 1871, aos dezesseis anos, antes de Rimbaud ver o mar. Quem fala é o próprio barco: perde a tripulação, desce o rio e se entrega às águas.',
      'São vinte e cinco quadras em alexandrinos.',
    ],
    palavras: [
      ['haleurs', 'homens que puxam o barco da margem, à sirga'],
      ['falots', 'lanternas, aqui as do porto'],
      ['flâche', 'poça d’água, palavra regional das Ardenas'],
      ['pontons', 'velhos navios usados como prisão'],
    ],
  },
};

/** Prosa: cada bloco é um parágrafo longo, e não uma estrofe. */
export const ehProsa = ({ original }: Corpo) =>
  original.every((e) => e.length === 1) && original.some((e) => textoPuro(e[0]).length > 150);

export const totalDe = (estrofes: Estrofe[]) => estrofes.reduce((s, e) => s + e.length, 0);

const UNIDADES = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' ');
const DEZENAS = ' dez vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' ');
const CENTENAS = ' cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split(' ');
/** Número por extenso, até 999. */
export function extenso(n: number, feminino = false): string {
  if (n > 999) return String(n);
  if (n === 100) return 'cem';
  const partes: string[] = [], resto = n % 100;
  if (n > 100) partes.push(feminino ? CENTENAS[Math.floor(n / 100)].replace(/os$/, 'as') : CENTENAS[Math.floor(n / 100)]);
  if (resto >= 20) partes.push(DEZENAS[Math.floor(resto / 10)]);
  const u = resto >= 20 ? resto % 10 : resto;
  if (u || !partes.length) partes.push(feminino && u === 1 ? 'uma' : feminino && u === 2 ? 'duas' : UNIDADES[u]);
  return partes.join(' e ');
}

/** "Soneto", "Poema em vinte e cinco quadras", "Trecho em prosa": contado no próprio texto. */
export function forma(texto: Texto, corpo: Corpo): string {
  const inteiro = texto.data.extensao === 'integral';
  if (ehProsa(corpo)) return inteiro ? 'Texto em prosa' : 'Trecho em prosa';
  const estrofes = corpo.original.filter((e) => !rubrica(e));
  if (inteiro && ehSoneto(estrofes)) return 'Soneto';
  const nome = inteiro ? 'Poema' : 'Trecho', [, tipo] = especie(estrofes) ?? [];
  if (tipo) return `${nome} em ${extenso(estrofes.length, tipo.endsWith('as'))} ${tipo}`;
  const versos = totalDe(estrofes);
  return `${nome} em ${extenso(versos)} ${versos === 1 ? 'verso' : 'versos'}`;
}

export const temCirilico = (s: string) => /\p{Script=Cyrillic}/u.test(s);
/** Alguns textos russos têm o título em português na ficha. */
export const linguaDe = (s: string, idioma: Texto['data']['idioma']) => (idioma === 'ru' && !temCirilico(s) ? 'pt-BR' : idioma);

/** Separa o complemento entre parênteses, que entra menor: "Die Verwandlung" e "(abertura)". */
export function partesDoTitulo(titulo: string) {
  const [, nome, aparte] = titulo.match(/^(.+?)\s*(\([^)]*\))$/) ?? [, titulo, undefined];
  return { nome: nome!, aparte, aparteEmPortugues: /^\((abertura|versos?\b|trecho)/.test(aparte ?? '') };
}

/** Separa a letra capitular do primeiro verso; aspas e travessão que vêm antes ficam em `sinal`. */
export function inicial(linha: Linha) {
  const m = linha.trechos[0].t.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}]\p{M}*)\s*/u);
  return m ? { antes: m[0], sinal: m[1].trim(), letra: m[2] } : undefined;
}

/** Caracteres da linha mais longa ao lado da capitular: a coluna precisa caber a letra e esse verso. */
export const ladoDaCapitular = (estrofe: Estrofe) =>
  Math.max(...estrofe.slice(0, 4).map((l) => textoPuro(l).length + l.recuo * 1.1));

/** Temas com janela própria, começando pelo da gravura, e os demais, que levam ao índice filtrado. */
export function temasDe(texto: Texto) {
  const daArte = temaDoTexto(texto.id), da = new Set<string>(texto.data.temas);
  const janelas: Tema[] = TEMAS.filter((t) => t === daArte || da.has(t));
  return { janelas, outros: texto.data.temas.filter((t) => !(TEMAS as readonly string[]).includes(t)) };
}

export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const creditoTraducao = (tradutor: string) =>
  !tradutor ? '' : /^tradução/i.test(tradutor) ? maiuscula(tradutor) : `Tradução de ${tradutor}`;
