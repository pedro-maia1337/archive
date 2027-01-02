/**
 * Busca, filtros e ordens do índice. A lista vem pronta do servidor, por título; aqui as fichas só mudam de grupo.
 * O estado fica no endereço (q, autor, tema, por): dá para voltar, recarregar e compartilhar.
 */
import { semAcento } from '../components/indice/ordem';
import { procurarNosVersos } from '../components/indice/versos';

const ORDENS = ['titulo', 'autor', 'tema', 'ano'];
const VAZIO = { q: '', autor: '', tema: '', por: 'titulo' };
type Estado = typeof VAZIO;

const tela = document.querySelector<HTMLElement>('main.indice')!;
const um = <E extends HTMLElement>(s: string) => tela.querySelector<E>(s)!;
const form = um<HTMLFormElement>('form'), q = um<HTMLInputElement>('input'), conta = um<HTMLOutputElement>('output');
const limpar = um<HTMLButtonElement>('[data-limpar]'), saida = um('.saida'), vazio = um('.vazio'), estante = um('.estante canvas');
const filtro = { autor: um<HTMLSelectElement>('[name=autor]'), tema: um<HTMLSelectElement>('[name=tema]') };

/** Na ordem do título, como saíram do servidor. */
const textos = [...saida.querySelectorAll('details')].map((ficha) => ({
  ficha,
  letra: ficha.closest('section')!.querySelector('h2')!.textContent,
  autor: ficha.dataset.autor!,
  ano: ficha.dataset.ano ?? '',
  temas: ficha.dataset.temas!.split('|'),
  busca: ficha.dataset.busca!,
}));
type Item = (typeof textos)[number];
const total = textos.length, rotuloTotal = conta.textContent;

let estado: Estado = { ...VAZIO };
/** Enquanto se digita, o endereço é corrigido no lugar: uma busca vale um só passo no histórico. */
let digitando = false;

/** Valor de um filtro no endereço. Aceita sem acento ou em maiúsculas; o que não existe é ignorado. */
const opcao = (s: HTMLSelectElement, v: string) =>
  [...s.options].find((o) => o.value && semAcento(o.value) === semAcento(v.trim()))?.value ?? '';

function lerEndereco(): Estado {
  const p = new URLSearchParams(location.search), v = (k: string) => p.get(k) ?? '';
  return {
    q: v('q').trim(),
    autor: opcao(filtro.autor, v('autor')),
    tema: opcao(filtro.tema, v('tema')),
    por: ORDENS.includes(v('por')) ? v('por') : 'titulo',
  };
}

function gravarEndereco(passo: boolean, ancora = '') {
  const p = new URLSearchParams();
  for (const k of ['q', 'autor', 'tema', 'por'] as const) if (estado[k].trim() !== VAZIO[k]) p.set(k, estado[k].trim());
  const url = location.pathname + (`${p}` && `?${p}`) + ancora;
  if (url === location.pathname + location.search + ancora) return;
  // o navegador limita a quantidade de trocas por minuto
  try { history[passo ? 'pushState' : 'replaceState'](null, '', url); } catch { /* a lista continua certa */ }
}

/** Grupos na ordem de exibição, cada um com os textos na ordem do título. */
function agrupar(itens: Item[]): [string, Item[]][] {
  if (estado.por === 'autor')
    return [...filtro.autor.options].map((o) => [o.text, itens.filter((t) => t.autor === o.value)]);
  if (estado.por === 'tema')
    return [...filtro.tema.options].filter((o) => o.value && (!estado.tema || o.value === estado.tema))
      .map((o) => [o.text, itens.filter((t) => t.temas.includes(o.value))]);
  const chave = estado.por === 'ano' ? (t: Item) => t.ano || 'Sem data' : (t: Item) => t.letra;
  const grupos = new Map<string, Item[]>();
  const ordem = estado.por === 'ano' ? [...itens].sort((a, b) => (+a.ano || 9999) - (+b.ano || 9999)) : itens;
  for (const t of ordem) grupos.set(chave(t), [...(grupos.get(chave(t)) ?? []), t]);
  return [...grupos];
}

function mostrar() {
  const palavras = semAcento(estado.q).split(/\s+/).filter(Boolean);
  const noFiltro = textos.filter((t) => (!estado.autor || t.autor === estado.autor) && (!estado.tema || t.temas.includes(estado.tema)));
  const achados = noFiltro.filter((t) => palavras.every((p) => t.busca.includes(p)));

  const usadas = new Set<Element>();
  const secoes = agrupar(achados).filter(([, ts]) => ts.length).map(([titulo, ts]) => {
    const s = document.createElement('section'), h = document.createElement('h2'), lista = document.createElement('div');
    s.className = estado.por === 'titulo' ? 'grupo' : 'grupo largo';
    if (estado.por !== 'autor') h.className = 'gotica';
    h.textContent = titulo;
    lista.append(...ts.map(({ ficha }) => {
      if (!usadas.has(ficha)) { usadas.add(ficha); return ficha; }
      // por tema, o texto aparece em mais de um grupo: a repetição não leva o id
      const copia = ficha.cloneNode(true) as HTMLDetailsElement;
      copia.removeAttribute('id');
      copia.open = false;
      return copia;
    }));
    s.append(h, lista);
    return s;
  });
  saida.dataset.por = estado.por;
  saida.replaceChildren(...secoes);

  conta.textContent = achados.length === total ? rotuloTotal : `${achados.length} de ${rotuloTotal}`;
  limpar.hidden = !(estado.q || estado.autor || estado.tema);
  vazio.hidden = achados.length > 0;
  if (q.value.trim() !== estado.q.trim()) q.value = estado.q;
  filtro.autor.value = estado.autor;
  filtro.tema.value = estado.tema;
  for (const b of form.querySelectorAll<HTMLElement>('[data-por]')) b.setAttribute('aria-pressed', String(b.dataset.por === estado.por));

  // a estante rareia conforme a busca estreita
  const densidade = (0.12 + (0.88 * achados.length) / total).toFixed(2);
  if (densidade !== estante.dataset.densidade) {
    estante.dataset.densidade = densidade;
    dispatchEvent(new Event('modo'));
  }

  const fora = new Set(achados);
  procurarNosVersos(estado.q, noFiltro.filter((t) => !fora.has(t)).map((t) => t.ficha), (ha) => { vazio.hidden = ha || achados.length > 0; });
}

function mudar(parte: Partial<Estado>) {
  const digitou = 'q' in parte && parte.q !== '';
  estado = { ...estado, ...parte };
  gravarEndereco(!(digitou && digitando));
  digitando = digitou;
  mostrar();
}

/** #autor/texto abre a ficha. Se um filtro a esconde, o pedido da ficha vale mais. */
function abrirFicha() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* endereço malformado */ }
  const ficha = textos.find((t) => t.ficha.id === id)?.ficha;
  if (!ficha) return;
  if (!ficha.isConnected) {
    estado = { ...VAZIO, por: estado.por };
    gravarEndereco(false, location.hash);
    mostrar();
  }
  ficha.open = true;
  ficha.scrollIntoView({ block: 'center' });
}

q.addEventListener('input', () => mudar({ q: q.value }));
q.addEventListener('change', () => { digitando = false; });
filtro.autor.addEventListener('change', () => mudar({ autor: filtro.autor.value }));
filtro.tema.addEventListener('change', () => mudar({ tema: filtro.tema.value }));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  digitando = false;
  if (matchMedia('(pointer: coarse)').matches) q.blur(); // recolhe o teclado do celular
});
limpar.addEventListener('click', () => { mudar({ q: '', autor: '', tema: '' }); q.focus(); });
tela.addEventListener('click', (e) => {
  const alvo = e.target as Element;
  const por = alvo.closest<HTMLElement>('button[data-por]')?.dataset.por, tema = alvo.closest<HTMLElement>('a[data-tema]')?.dataset.tema;
  if (por) mudar({ por });
  if (tema && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    mudar({ tema });
    filtro.tema.focus({ preventScroll: true }); // o link clicado mudou de lugar
    scrollTo(0, 0);
  }
});
addEventListener('popstate', () => {
  const novo = lerEndereco();
  digitando = false;
  if (JSON.stringify(novo) !== JSON.stringify(estado)) { estado = novo; mostrar(); }
  abrirFicha();
});

estado = lerEndereco();
gravarEndereco(false, location.hash); // tira do endereço o que não vale
mostrar();
document.documentElement.classList.remove('indice-espera');
abrirFicha();
