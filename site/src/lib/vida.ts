import { ano, type Autor, type Texto } from './acervo';

/** O que se lê em um marco. O título fica separado para levar o idioma dele. */
export interface Dizer { texto?: string; titulo?: string; lang?: string }
export interface Marco {
  ano: number;
  rotulo: string;
  dizeres: Dizer[];
  /** Lugar na grade da régua: coluna inicial, número de colunas e linha. */
  coluna: number;
  largura: number;
  linha: number;
  /** O texto termina na coluna do ano, em vez de começar nela. */
  fim: boolean;
}
export interface Vida {
  titulo: string;
  anos: { ano: number; tipo: '' | 'faixa' | 'texto' }[];
  marcos: Marco[];
}

/** Redação aprovada no protótipo. Nos outros autores, tudo sai da ficha e dos textos. */
const APROVADAS: Record<string, { titulo: string; nasce: string; morre: string; faixa: [number, number]; textos: Record<number, Dizer[]> }> = {
  'arthur-rimbaud': {
    titulo: 'Trinta e sete anos, cerca de cinco de poesia',
    nasce: 'Nasce em Charleville',
    morre: 'Morre em Marselha',
    faixa: [1869, 1874],
    textos: { 1871: [{ texto: 'Escreve ', titulo: 'Le Bateau ivre', lang: 'fr' }] },
  },
};

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const porExtenso = (n: number) =>
  n < 20 ? UNIDADES[n] : n < 100 ? DEZENAS[Math.floor(n / 10)] + (n % 10 ? ` e ${UNIDADES[n % 10]}` : '') : String(n);

/** Nomes em russo com título em português ("O mar em Oreanda") não levam lang="ru". */
export const idiomaDe = (s: string, idioma: Texto['data']['idioma']) =>
  idioma === 'pt' || (idioma === 'ru' && !/\p{Script=Cyrillic}/u.test(s)) ? undefined : idioma;

const numero = (data: string) => Number(data.match(/\d{4}/)?.[0]);
const exata = (data: string) => /^\d{4}-\d{2}-\d{2}$/.test(data);

function idade(nascimento: string, morte: string) {
  const anos = numero(morte) - numero(nascimento);
  if (!exata(nascimento) || !exata(morte)) return { anos, certa: false };
  return { anos: morte.slice(5) < nascimento.slice(5) ? anos - 1 : anos, certa: true };
}

/* Colunas que um marco ocupa. Conta com a régua mais estreita em que os marcos ficam lado a lado
   (920px, na tela de 1001px); na grade, um texto que passe disso quebra a linha e não invade o vizinho. */
const REGUA = 920;
const LETRA = 8.2;
const MAIOR = 250;
const dito = (d: Dizer) => (d.texto ?? '') + (d.titulo ?? '');
/** Largura em px: o texto em uma linha, até o limite; nunca menos que a maior palavra com a letra ampliada (1,5). */
const medir = (m: { rotulo: string; dizeres: Dizer[] }) => {
  const maior = (t: string[]) => Math.max(...t.map((s) => s.length)) * LETRA;
  const ditos = m.dizeres.map(dito);
  return Math.max(Math.min(MAIOR, maior(ditos)), maior([m.rotulo, ...ditos.flatMap((s) => s.split(' '))]) * 1.5) + 14;
};

function posicionar(marcos: Omit<Marco, 'coluna' | 'largura' | 'linha' | 'fim'>[], inicio: number, total: number): Marco[] {
  const ocupadas: [number, number][][] = [];
  const postos = marcos.map((m, i) => {
    const largura = Math.min(total, Math.ceil(medir(m) / (REGUA / total)));
    const col = m.ano - inicio + 1;
    const fim = i > 0 && (m.ano === inicio + total - 1 || col + largura - 1 > total);
    return { ...m, largura, fim, coluna: fim ? Math.max(1, col - largura + 1) : col, linha: 1 };
  });
  // nascimento e morte ficam com a primeira linha; os outros descem só se não couberem
  for (const m of [...new Set([postos[0], postos[postos.length - 1], ...postos])]) {
    const a = m.coluna, b = m.coluna + m.largura - 1;
    let l = 0;
    while (ocupadas[l]?.some(([c, d]) => a <= d && b >= c)) l++;
    (ocupadas[l] ??= []).push([a, b]);
    m.linha = l + 1;
  }
  return postos;
}

/** A régua da vida. Sem nascimento ou sem morte na ficha, não há régua. */
export function vidaDe(autor: Autor, textos: Texto[]): Vida | undefined {
  const { nascimento, morte } = autor.data;
  const n0 = numero(nascimento), n1 = numero(morte);
  if (!(n1 > n0)) return;
  const aprovada = APROVADAS[autor.id];

  const porAno = new Map<number, Dizer[]>([[n0, [{ texto: aprovada?.nasce ?? 'Nasce' }]]]);
  const juntar = (a: number, d: Dizer[]) => porAno.set(a, [...(porAno.get(a) ?? []), ...d]);
  const comTexto = new Set<number>();
  if (aprovada) {
    for (const [a, d] of Object.entries(aprovada.textos)) { juntar(+a, d); comTexto.add(+a); }
  } else {
    for (const { data: t } of textos) {
      if (t.ano === null || t.ano < n0 || t.ano > n1) continue;
      juntar(t.ano, [{ titulo: t.titulo, lang: idiomaDe(t.titulo, t.idioma) }]);
      comTexto.add(t.ano);
    }
  }
  juntar(n1, [{ texto: aprovada?.morre ?? 'Morre' }]);

  const total = n1 - n0 + 1;
  const rotulo = (a: number) => (a === n0 && ano(nascimento)) || (a === n1 && ano(morte)) || String(a);
  const marcos = [...porAno].sort(([a], [b]) => a - b).map(([a, dizeres]) => ({ ano: a, rotulo: rotulo(a), dizeres }));

  const { anos, certa } = idade(nascimento, morte);
  const conta = `${porExtenso(anos)} ${anos === 1 ? 'ano' : 'anos'} de vida`;
  const [f0, f1] = aprovada?.faixa ?? [Infinity, -Infinity];
  return {
    titulo: aprovada?.titulo ?? (certa ? conta[0].toUpperCase() + conta.slice(1) : `Cerca de ${conta}`),
    anos: Array.from({ length: total }, (_, i) => n0 + i)
      .map((a) => ({ ano: a, tipo: comTexto.has(a) ? 'texto' : a >= f0 && a <= f1 ? 'faixa' : '' })),
    marcos: posicionar(marcos, n0, total),
  };
}
