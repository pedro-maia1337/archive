/**
 * Noite, Só texto e tamanho da letra. Ficam guardados e valem em todas as telas.
 * Os valores são aplicados no <head> (Base.astro) antes da primeira pintura; aqui ficam só os controles.
 * Toda mudança dispara o evento "modo" em window: quem mede a página deve medir de novo.
 */
const raiz = document.documentElement;
const ler = (k: string) => { try { return localStorage.getItem('leitor.' + k); } catch { return null; } };
const gravar = (k: string, v: string) => { try { localStorage.setItem('leitor.' + k, v); } catch { /* sem armazenamento: vale só nesta página */ } };

const escala = () => +(raiz.style.getPropertyValue('--escala') || 1);
const marcar = () => {
  for (const [acao, ligado] of [['noite', raiz.dataset.modo === 'noite'], ['texto', raiz.classList.contains('so-texto')]] as const)
    for (const b of document.querySelectorAll(`[data-acao=${acao}]`)) b.setAttribute('aria-pressed', String(ligado));
};

document.addEventListener('click', (e) => {
  const acao = (e.target as Element).closest<HTMLElement>('[data-acao]')?.dataset.acao;
  if (acao === 'maior' || acao === 'menor') {
    const v = Math.min(1.5, Math.max(0.85, escala() + (acao === 'maior' ? 0.1 : -0.1))).toFixed(2);
    raiz.style.setProperty('--escala', v);
    gravar('escala', v);
  } else if (acao === 'noite') {
    if (raiz.dataset.modo === 'noite') delete raiz.dataset.modo; else raiz.dataset.modo = 'noite';
    gravar('noite', raiz.dataset.modo ? '1' : '0');
  } else if (acao === 'texto') {
    gravar('texto', raiz.classList.toggle('so-texto') ? '1' : '0');
  } else return;
  marcar();
  dispatchEvent(new Event('modo'));
});
// página restaurada do histórico: os modos podem ter mudado em outra tela
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  if (ler('noite') === '1') raiz.dataset.modo = 'noite'; else delete raiz.dataset.modo;
  raiz.classList.toggle('so-texto', ler('texto') === '1');
  raiz.style.setProperty('--escala', ler('escala') || '1');
  marcar();
  dispatchEvent(new Event('modo'));
});
marcar();
