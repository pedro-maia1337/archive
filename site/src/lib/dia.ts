/** Um texto por dia na tela inicial. Cada texto da fila tem uma página própria em /dia/, e o navegador busca a do dia. */
import { COM_ARTE_EXCLUSIVA, autorDe, textosPublicados, type Texto } from './acervo';
import { ehProsa, partesDoTitulo } from './leitor';
import { rubrica } from './forma';
import { lerCorpo, textoPuro, type Estrofe } from './texto';
import { arteDoTexto } from './artes';

/** Estrofe que representa o texto na abertura, quando não é a primeira. */
const ESCOLHIDA: Record<string, number> = { [COM_ARTE_EXCLUSIVA]: 6 };

/** Estrofe da abertura: inteira, curta e sem verso muito longo. Sem uma assim, o texto não entra na fila. */
export function epigrafeDe(texto: Texto): Estrofe | undefined {
  const { original } = lerCorpo(texto.body);
  const e = original.filter((x) => !rubrica(x))[(ESCOLHIDA[texto.id] ?? 1) - 1];
  return e && e.length >= 2 && e.length <= 6 && e.every((l) => textoPuro(l).length <= 64) ? e : undefined;
}

const resumo = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
};

/** Poemas na ordem dos dias, sem repetir até a fila acabar e sem repetir autor em dez dias. A ordem vem do id: é sempre a mesma. */
export async function filaDosDias(): Promise<Texto[]> {
  const espera = (await textosPublicados())
    .filter((t) => (t.id === COM_ARTE_EXCLUSIVA || arteDoTexto(t.id)) && !ehProsa(lerCorpo(t.body)) && partesDoTitulo(t.data.titulo).nome.length <= 40 && epigrafeDe(t))
    .sort((a, b) => resumo(a.id) - resumo(b.id));
  const fila: Texto[] = [];
  while (espera.length) {
    const recentes = new Set(fila.slice(-10).map(autorDe));
    fila.push(...espera.splice(Math.max(0, espera.findIndex((t) => !recentes.has(autorDe(t)))), 1));
  }
  return fila;
}

/** Lugar na fila do dia de hoje, no fuso de quem chama. A mesma conta está no script de index.astro. */
export function lugarDeHoje(total: number) {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % total;
}
