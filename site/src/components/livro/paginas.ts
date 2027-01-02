/**
 * Divide o texto em páginas do tamanho da tela. Lê o <article class="manuscrito"> gerado no servidor.
 * Estrofe que não cabe é dividida entre versos; verso ou parágrafo maior que a página, entre palavras.
 * Cada pedaço de verso guarda data-n (número do verso) e data-c (caractere em que começa): é assim que a posição de leitura sobrevive a uma nova paginação.
 */
import { pontilhar } from './pontilhar';

interface Trecho { t: string; italico: boolean }
interface Verso { n: string; recuo: string; trechos: Trecho[]; tamanho: number; cortes: number[] }
interface Estrofe { modelo: HTMLElement; versos: Verso[]; prosa: boolean }
/** Lugar dentro de uma estrofe: verso e caractere. */
interface Ponto { v: number; c: number }
type Pagina = HTMLElement[];

const MIN_VERSOS = 2; // de cada lado de uma estrofe dividida
const ESTROFE_CURTA = 6; // até aqui a estrofe nunca se divide, se couber em uma página
const SOBRA_ACEITA = 0.25; // fração da página que pode ficar em branco para não dividir uma estrofe

const lerVerso = (e: HTMLElement): Verso => {
  const trechos = [...e.childNodes].map((n) => ({ t: n.textContent ?? '', italico: n.nodeName === 'I' }));
  const texto = trechos.map((p) => p.t).join('');
  return { n: e.dataset.n!, recuo: e.style.getPropertyValue('--recuo'), trechos, tamanho: texto.length, cortes: [...texto.matchAll(/\s+(?=\S)/g)].map((m) => m.index + m[0].length) };
};

/** O verso do caractere `de` ao `ate`, com os itálicos. */
const pedacoDeVerso = (v: Verso, de: number, ate: number) => {
  const s = document.createElement('span');
  s.className = 'verso';
  s.dataset.n = v.n; s.dataset.c = String(de);
  if (v.recuo) s.style.setProperty('--recuo', v.recuo);
  let i = 0;
  for (const p of v.trechos) {
    const t = p.t.slice(Math.max(0, de - i), Math.max(0, ate - i));
    i += p.t.length;
    if (!t) continue;
    if (p.italico) { const e = document.createElement('i'); e.textContent = t; s.append(e); } else s.append(t);
  }
  return s;
};

/** A estrofe de um ponto a outro. `ate` não entra. */
const pedaco = (e: Estrofe, de: Ponto, ate: Ponto) => {
  const p = e.modelo.cloneNode(false) as HTMLElement, comeco = !de.v && !de.c;
  if (!comeco) { p.classList.remove('cap', 'cap-so'); p.classList.add('segue'); }
  for (let v = de.v; v < e.versos.length && (v < ate.v || (v === ate.v && ate.c > 0)); v++)
    p.append(pedacoDeVerso(e.versos[v], v === de.v ? de.c : 0, v === ate.v ? ate.c : e.versos[v].tamanho));
  return p;
};

/** Maior índice de 0 a n-1 que passa no teste, ou -1. O teste vale até certo ponto e depois deixa de valer. */
const ultimoQue = (n: number, passa: (i: number) => boolean) => {
  let a = -1, b = n;
  while (b - a > 1) { const m = (a + b) >> 1; if (passa(m)) a = m; else b = m; }
  return a;
};

export function criarPaginas(livro: HTMLElement) {
  const manuscrito = livro.querySelector<HTMLElement>('.manuscrito')!;
  const modelo = (s: string) => livro.querySelector<HTMLTemplateElement>(`template[${s}]`)?.content.firstElementChild as HTMLElement | undefined;
  const reserva = modelo('data-reserva'), sobra = modelo('data-sobra');
  const { titulo = '', autor = '', lang } = livro.dataset;
  const blocos = ([...manuscrito.children] as HTMLElement[]).map((e): HTMLElement | Estrofe =>
    e.matches('.estrofe') ? { modelo: e, versos: [...e.querySelectorAll<HTMLElement>('.verso')].map(lerVerso), prosa: e.classList.contains('prosa') } : e);
  manuscrito.remove();

  // decodificadas antes, para a folha não engasgar ao virar
  const gravuras = new Map<string, HTMLImageElement>();
  const decodificar = (src: string) => { const i = new Image(); i.src = src; return i.decode().then(() => i, () => i); };
  const nomes = blocos.flatMap((b) => (b instanceof HTMLElement && b.dataset.gravura ? [b.dataset.gravura] : []));
  const prontas = Promise.all([
    ...nomes.map((n) => decodificar(`/arte/gravuras/${n}.png`).then((i) => gravuras.set(n, i))),
    ...['e', 'd'].map((l) => decodificar(`/arte/livro/pagina-${l}.webp`)),
  ]);
  const imagens = [manuscrito, reserva, sobra].flatMap((e) => [...(e?.querySelectorAll('img') ?? [])].map((i) => {
    const leve = i.closest('picture')?.querySelector('source');
    return leve && matchMedia(leve.media).matches ? leve.srcset : i.src;
  }));
  // as pranchas vêm depois do que o livro precisa para abrir
  const mantidas: HTMLImageElement[] = [];
  prontas.then(() => { for (const src of new Set(imagens)) { const i = new Image(); i.src = src; i.decode().catch(() => {}); mantidas.push(i); } });

  let paginas: Pagina[] = [], uma = false;

  /** Uma página pronta para entrar no livro; sem `n`, ou fora do livro, só o papel. */
  const folha = (lado: 'e' | 'd', n?: number) => {
    const p = document.createElement('section'), t = document.createElement('div');
    p.className = `pagina ${lado}`;
    t.className = 'miolo-texto';
    p.append(t);
    const pagina = n === undefined ? undefined : paginas[n];
    if (n === undefined || !pagina) return p;
    p.setAttribute('aria-label', `Página ${n + 1}${pagina.length ? '' : ', em branco'}`);
    if (!pagina.length) return p; // folha de guarda: sem cabeço, como nos livros
    t.append(...pagina.map((e) => e.cloneNode(true)));
    const c = document.createElement('div'), num = document.createElement('b'), nome = document.createElement('span');
    c.className = 'cabeco';
    num.textContent = String(n + 1);
    const par = uma ? n % 2 === 0 : lado === 'e';
    nome.textContent = par ? autor : titulo;
    if (!par && lang) nome.lang = lang;
    c.append(...(par ? [num, nome] : [nome, num]));
    p.append(c);
    return p;
  };

  const prova = (lado: 'e' | 'd') => {
    const p = folha(lado);
    p.style.visibility = 'hidden';
    livro.append(p);
    return { p, t: p.firstElementChild as HTMLElement };
  };

  /** Desenha a gravura no tamanho exato da prancha. */
  const gravar = (figura: HTMLElement) => {
    const img = gravuras.get(figura.dataset.gravura!), { p, t } = prova(uma ? 'd' : 'e');
    t.append(figura);
    const caixa = figura.firstElementChild as HTMLElement, s = getComputedStyle(caixa);
    const folga = parseFloat(s.paddingLeft) * 2 + 2; // mais o fio de 1px em volta da imagem
    if (img?.width) caixa.replaceChildren(pontilhar(img, caixa.clientWidth - folga, caixa.clientHeight - folga, +(figura.dataset.foco ?? 0.5)));
    figura.remove();
    p.remove();
  };

  /** Título longo diminui até caber na largura e em pouco menos de metade da folha. */
  const ajustarRosto = (rosto: HTMLElement) => {
    const { p, t } = prova('d'), h = rosto.querySelector('h2')!;
    h.style.fontSize = '';
    t.append(rosto);
    const topo = rosto.getBoundingClientRect().top, max = rosto.clientHeight * 0.46;
    let corpo = parseFloat(getComputedStyle(h).fontSize);
    while (corpo > 20 && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > max || h.getBoundingClientRect().top < topo + 12)) h.style.fontSize = `${(corpo *= 0.95)}px`;
    rosto.remove();
    p.remove();
  };

  const paginar = (emUma: boolean) => {
    uma = emUma;
    paginas = [];
    const { p, t } = prova('d');
    // a página esquerda é um pouco mais estreita: mede-se do lado em que o texto vai ficar
    const noLado = () => { p.className = `pagina ${uma || paginas.length % 2 ? 'd' : 'e'}`; return t; };
    const cabe = () => noLado().scrollHeight <= t.clientHeight;
    let atual: Pagina = [];
    const fechar = (fim = false) => {
      if (atual.length) {
        // três miniaturas ao pé, se couberem com folga
        const m = sobra?.cloneNode(true) as HTMLElement | undefined;
        if (m) { t.append(m); if (cabe()) atual.push(m); }
        paginas.push(atual);
      }
      atual = [];
      if (!fim) t.replaceChildren();
    };
    const entra = (e: HTMLElement) => { t.append(e); const ok = cabe(); e.remove(); return ok; };
    const altura = (e: HTMLElement) => { noLado().append(e); const h = e.offsetHeight; e.remove(); return h; };
    const por = (e: HTMLElement) => { t.append(e); atual.push(e); };

    const correr = (e: Estrofe) => {
      const fim: Ponto = { v: e.versos.length, c: 0 };
      let de: Ponto = { v: 0, c: 0 };
      // se o primeiro verso já ocupa a altura da capitular, só ele fica sem o recuo de verso quebrado
      e.modelo.classList.remove('cap-so');
      if (e.modelo.matches('.cap')) {
        const s = noLado().appendChild(pedaco(e, de, fim)), v = s.firstElementChild as HTMLElement;
        e.modelo.classList.toggle('cap-so', v.offsetHeight > parseFloat(getComputedStyle(v).lineHeight) * 1.5);
        s.remove();
      }
      for (;;) {
        const resto = pedaco(e, de, fim);
        if (entra(resto)) return por(resto);
        const usado = atual.length ? atual[atual.length - 1].offsetTop + atual[atual.length - 1].offsetHeight : 0;
        const livre = 1 - usado / t.clientHeight, faltam = e.versos.length - de.v;
        if (atual.length && altura(resto) <= t.clientHeight && (e.prosa ? livre < 0.1 : faltam <= ESTROFE_CURTA || livre < SOBRA_ACEITA)) { fechar(); continue; }

        // entre versos, sem deixar um sozinho de um lado ou do outro
        let ate: Ponto | undefined;
        const inteiros = ultimoQue(faltam - 1, (i) => entra(pedaco(e, de, { v: de.v + i + 1, c: 0 }))) + 1;
        const k = Math.min(inteiros, faltam - MIN_VERSOS);
        if (k >= MIN_VERSOS) ate = { v: de.v + k, c: 0 };
        else if (!e.prosa && atual.length) { fechar(); continue; }
        else if (inteiros) ate = { v: de.v + inteiros, c: 0 };
        else {
          // entre palavras: nem uma linha só no pé desta página, nem uma só no alto da próxima
          const v = e.versos[de.v], cortes = v.cortes.filter((c) => c > de.c);
          const linha = altura(pedaco(e, { v: de.v, c: v.cortes[0] ?? 0 }, { v: de.v, c: v.cortes[1] ?? v.tamanho })); // uma palavra
          const corte = (i: number) => pedaco(e, de, { v: de.v, c: cortes[i] });
          let i = ultimoQue(cortes.length, (n) => entra(corte(n)));
          if (i >= 0) {
            const alto = altura(corte(i));
            if (atual.length && alto < linha * 1.6) { fechar(); continue; }
            if (alto > linha * 2.6 && altura(pedaco(e, { v: de.v, c: cortes[i] }, { v: de.v + 1, c: 0 })) < linha * 1.6)
              i = ultimoQue(i + 1, (n) => altura(corte(n)) <= alto - linha * 0.6);
          } else if (atual.length) { fechar(); continue; }
          // nem uma palavra cabe em página vazia: avança assim mesmo, para não travar nem perder texto
          ate = cortes.length ? { v: de.v, c: cortes[Math.max(0, i)] } : { v: de.v + 1, c: 0 };
        }
        por(pedaco(e, de, ate));
        fechar();
        de = ate;
        if (de.v >= e.versos.length) return;
      }
    };

    if (!uma && blocos[0] instanceof HTMLElement && blocos[0].matches('.rosto')) paginas.push([]); // sem prancha, a folha de rosto fica à direita de uma guarda
    for (const b of blocos) {
      if (!(b instanceof HTMLElement)) { correr(b); continue; }
      if (b.matches('.fonte-texto')) { terminarComFonte(b); continue; }
      fechar();
      if (b.dataset.gravura) gravar(b);
      if (b.matches('.rosto')) ajustarRosto(b);
      paginas.push([b]);
    }
    fechar();
    if (!uma && paginas.length % 2) { if (reserva) paginas.splice(paginas.length - 1, 0, [reserva]); else paginas.push([]); }
    p.remove();

    /** A fonte vai ao pé da última página do texto, se couber e fechar o par; se não, tem página própria. */
    function terminarComFonte(fonte: HTMLElement) {
      fonte.classList.remove('ao-pe');
      t.append(fonte);
      const aoPe = cabe() && (uma || paginas.length % 2 === 1);
      const limite = aoPe ? t.clientHeight - fonte.offsetHeight : t.clientHeight;
      fonte.remove();
      // texto de uma página só: desce um pouco, para não ficar colado no alto
      const primeiro = atual[0], unica = !paginas.some((q) => q.some((x) => x.matches('.estrofe')));
      if (primeiro && unica) {
        const ultimo = atual[atual.length - 1], livre = limite - ultimo.offsetTop - ultimo.offsetHeight;
        if (livre > t.clientHeight * 0.3) primeiro.style.marginTop = `${Math.round(livre * 0.34)}px`;
      }
      if (aoPe) { fonte.classList.add('ao-pe'); atual.push(fonte); fechar(); }
      else { fechar(); paginas.push([fonte]); }
    }
  };

  const marcas = (p: Pagina) => p.flatMap((e) => (e.dataset.marca ? [e.dataset.marca] : [...e.querySelectorAll<HTMLElement>('.verso')].map((v) => `${v.dataset.n}:${v.dataset.c}`)));
  const passo = () => (uma ? 1 : 2);
  const versoDa = (marca: string) => (/^\d/.test(marca) ? marca.split(':').map(Number) : undefined);

  return {
    prontas, mantidas, folha, paginar, passo,
    get total() { return paginas.length; },
    /** Marca do que abre a página (ou o par): "12:0", verso e caractere, ou o nome da prancha. */
    marcaEm: (i: number) => paginas.slice(i, i + passo()).flatMap(marcas)[0] ?? '',
    /** Página de uma marca; 0 se ela não existir. */
    paginaDe(marca: string) {
      const alvo = versoDa(marca);
      let r = 0;
      paginas.forEach((p, i) => {
        for (const m of marcas(p)) {
          const a = versoDa(m);
          if (alvo && a ? a[0] < alvo[0] || (a[0] === alvo[0] && a[1] <= alvo[1]) : m === marca) r = i;
        }
      });
      return uma ? r : r - (r % 2);
    },
    /** Verso para onde voltar no leitor: o primeiro à vista ou, depois do fim, o primeiro da última estrofe. 0 antes do texto. */
    versoEm(i: number) {
      const versos = (ps: Pagina[]) => ps.flatMap(marcas).map(versoDa).filter((v) => v !== undefined).map((v) => v[0]);
      if (!versos(paginas.slice(0, i + passo())).length) return 0;
      const ultima = blocos.findLast((b) => !(b instanceof HTMLElement)) as Estrofe;
      return versos(paginas.slice(i))[0] ?? +ultima.versos[0].n;
    },
  };
}
export type Paginas = ReturnType<typeof criarPaginas>;
