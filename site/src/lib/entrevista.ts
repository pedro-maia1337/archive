/** Lê um arquivo de conteudo/entrevistas: Markdown simples, com negrito, itálico, citação, lista, subtítulo e divisória. */

export interface Pedaco { t: string; tipo?: 'b' | 'i'; quebra?: true }
export interface Bloco { tipo: 'p' | 'h2' | 'citacao' | 'item' | 'divisoria'; pedacos: Pedaco[] }
export interface Conversa { original: Bloco[]; traducao: Bloco[] }

function pedacos(s: string): Pedaco[] {
  const saida: Pedaco[] = [];
  s.split('\n').forEach((linha, i) => {
    if (i) saida.push({ t: '', quebra: true });
    // "\*" e "\-" são caracteres comuns: trocados por um substituto enquanto se procuram os destaques
    const livre = linha.replace(/\\([*\-_])/g, (_, c) => (c === '*' ? '\uE000' : c));
    for (const p of livre.split(/(\*\*.+?\*\*|\*[^*]+\*)/).filter(Boolean)) {
      const b = p.match(/^\*\*(.+)\*\*$/), it = !b && p.match(/^\*([^*]+)\*$/);
      saida.push({ t: (b ? b[1].replace(/\*/g, '') : it ? it[1] : p).replaceAll('\uE000', '*'), tipo: b ? 'b' : it ? 'i' : undefined });
    }
  });
  return saida;
}

const simples = (s: string) => s.normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();

/** Legendas de fotos que não vieram com o texto. A frase em itálico que abre o arquivo não é legenda. */
const legenda = (bloco: string, i: number) =>
  /^\*[^*]+\*$/.test(bloco) && (i > 2 || /foto|©|legendado/i.test(bloco));

function blocos(s: string, titulo = ''): Bloco[] {
  return s.trim().split(/\n\s*\n/).map((b) => b.trim()).filter((b, i) => b && !legenda(b, i)).flatMap((b): Bloco[] => {
    if (b === '---') return [{ tipo: 'divisoria', pedacos: [] }];
    if (b.startsWith('## ')) return simples(b) === simples(titulo) ? [] : [{ tipo: 'h2', pedacos: pedacos(b.slice(3)) }];
    if (b.startsWith('>')) {
      const estrofes = b.split('\n').map((l) => l.replace(/^>\s?/, '').trimEnd()).join('\n').split(/\n{2,}/);
      return estrofes.filter((e) => e.trim()).map((e) => ({ tipo: 'citacao', pedacos: pedacos(e.trim()) }));
    }
    if (b.startsWith('- ')) return b.split(/\n(?=- )/).map((l) => ({ tipo: 'item', pedacos: pedacos(l.slice(2)) }));
    return [{ tipo: 'p', pedacos: pedacos(b.replace(/ {2,}\n/g, '\n')) }];
  });
}

/** Entrevista em outra língua traz "## Original" e "## Tradução"; as demais são um texto só. */
export function lerEntrevista(corpo = '', titulo = ''): Conversa {
  const s = corpo.replace(/\r/g, '').replace(/^\s*# .*\n/, '');
  const m = s.match(/^\s*## Original\n([\s\S]*?)\n## Tradução\n([\s\S]*)$/);
  return m ? { original: blocos(m[1]), traducao: blocos(m[2]) } : { original: blocos(s, titulo), traducao: [] };
}
