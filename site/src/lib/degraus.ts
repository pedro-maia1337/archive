/**
 * Texto em degraus: cada estrofe recua conforme o contorno da gravura que invade a página.
 * A figura traz data-contorno="0.24:0.91 0.42:0.88 1:1": até esta fração da altura, o desenho ocupa esta fração da largura.
 */
export function iniciarDegraus() {
  const secoes = [...document.querySelectorAll<HTMLElement>('.com-proa')].flatMap((secao) => {
    const figura = secao.querySelector<HTMLElement>('[data-contorno]');
    if (!figura) return [];
    const contorno = figura.dataset.contorno!.split(' ').map((p) => p.split(':').map(Number));
    return [{ secao, figura, contorno, blocos: [...secao.querySelectorAll<HTMLElement>('.estrofe, .traducao header')] }];
  });
  const recuar = () => secoes.forEach(({ secao, figura, contorno, blocos }) => {
    for (const b of blocos) b.style.marginLeft = '';
    const estilo = getComputedStyle(figura);
    if (estilo.position !== 'absolute' || estilo.display === 'none') return;
    const r = figura.getBoundingClientRect(), altura = r.height * 0.995, x0 = secao.getBoundingClientRect().left;
    for (const bloco of blocos) {
      const b = bloco.getBoundingClientRect(), de = (b.top - r.top) / altura, ate = (b.bottom - r.top) / altura;
      let largura = 0, topo = 0;
      for (const [y, l] of contorno) { if (ate > topo && de < y) largura = Math.max(largura, l); topo = y; }
      if (largura) bloco.style.marginLeft = `${Math.max(0, r.left + r.width * largura + 16 - x0)}px`;
    }
  });
  recuar();
  addEventListener('resize', recuar);
  addEventListener('modo', recuar);
  document.fonts.ready.then(recuar);
}
