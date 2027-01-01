/**
 * Folha que se curva ao virar: uma malha de tiras encadeadas, cada uma girando um pouco em relação à anterior, a partir da lombada.
 * As tiras são irmãs, pintadas da lombada para fora; cada uma avança 2px sob a seguinte, e assim não há emenda.
 */
interface Tira { frente: HTMLElement; costas: HTMLElement; largura: number; sombraFrente: HTMLElement[]; sombraCostas: HTMLElement[] }

const el = (classe: string, tag = 'div') => { const e = document.createElement(tag); e.className = classe; return e; };
const suave = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const OLHO = 2600, ATRASO = 0.34; // distância do olho (igual à perspectiva do CSS); quanto a borda se atrasa em relação à lombada

/** `sentido`: 1 vira para a frente, -1 para trás. `frente` e `costas` são as duas faces da folha. */
export function criarDobra(livro: HTMLElement, sentido: 1 | -1, uma: boolean, frente: HTMLElement, costas: HTMLElement) {
  const W = livro.clientWidth / (uma ? 1 : 2), N = uma ? 9 : 12, w = W / N, malha = el('malha'), sombra = el('sombra'), tiras: Tira[] = [];
  malha.inert = true;
  for (let i = 0; i < N; i++) {
    const ultima = i === N - 1, largura = w + (ultima ? 0 : 2), f = el('face'), c = el('face');
    const sombraFrente = [el('', 'i'), el('fim', 'i')], sombraCostas = [el('fim', 'i'), el('', 'i')];
    const pf = ultima ? frente : (frente.cloneNode(true) as HTMLElement), pc = ultima ? costas : (costas.cloneNode(true) as HTMLElement);
    for (const p of [pf, pc]) { p.style.width = `${W}px`; p.style.right = 'auto'; p.setAttribute('aria-hidden', 'true'); }
    pf.style.left = `${-i * w}px`;
    pc.style.left = `${-(W - i * w - largura)}px`;
    f.style.width = c.style.width = `${largura}px`;
    f.append(pf, ...sombraFrente);
    c.append(pc, ...sombraCostas);
    malha.append(f, c);
    tiras.push({ frente: f, costas: c, largura, sombraFrente, sombraCostas });
  }

  /** Desenha a folha no ponto `q` do giro, de 0 a 1. */
  const dobrar = (q: number) => {
    const ox = uma ? W / 2 : 0;
    let x = 0, z = 0;
    const angulo = (s: number) => { const f = suave(q * (1 + ATRASO) - ATRASO * (1 - s)); return Math.PI * (sentido > 0 ? f : 1 - f); };
    const naTela = (px: number, pz: number) => ox + ((px - ox) * OLHO) / (OLHO - pz);
    tiras.forEach((o, i) => {
      const a = angulo((i + 0.5) / N), x2 = x + Math.cos(a) * w, z2 = z + Math.sin(a) * w, deFrente = naTela(x2, z2) >= naTela(x, z);
      const giro = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${((-a * 180) / Math.PI).toFixed(3)}deg)`;
      o.frente.style.visibility = deFrente ? 'visible' : 'hidden';
      o.costas.style.visibility = deFrente ? 'hidden' : 'visible';
      if (deFrente) o.frente.style.transform = giro; else o.costas.style.transform = `${giro} translateX(${o.largura}px) rotateY(180deg)`;
      // sombra contínua: cada tira interpola entre os ângulos das suas duas bordas
      [i / N, (i + 1) / N].forEach((borda, j) => {
        const g = angulo(borda), sen = Math.sin(g), cos = Math.cos(g);
        if (deFrente) o.sombraFrente[j].style.opacity = (0.46 * sen * (0.55 + 0.45 * cos) + 0.04 * sen).toFixed(3);
        else o.sombraCostas[j].style.opacity = (0.5 * sen * (0.6 - 0.4 * cos)).toFixed(3);
      });
      x = x2; z = z2;
    });
    sombra.style.opacity = (Math.min(1, z / (W * 0.55)) * 0.8).toFixed(3);
    sombra.style.transform = `translateX(${((uma ? 0 : W) + x).toFixed(1)}px) scaleX(${x < 0 ? -1 : 1})`;
  };
  return { malha, sombra, dobrar };
}
