/** Gravura de tema em pontos sépia, para a prancha. Cada ponto mede 2px, como no resto do site; o papel aparece entre eles. */
import { BAYER } from '../../lib/pontos';

const P = 2, TINTA = 0xff141f2f; // #2f1f14, em ABGR
const prontas = new Map<string, string>();

/** Devolve uma imagem do tamanho pedido (em px de tela, múltiplo de 2). É <img>, e não canvas, porque a folha que vira clona a página. */
export function pontilhar(gravura: HTMLImageElement, largura: number, altura: number, foco: number) {
  const W = Math.floor(largura / P), H = Math.floor(altura / P), chave = `${gravura.src} ${W} ${H}`;
  if (!prontas.has(chave)) {
    const tela = document.createElement('canvas');
    tela.width = W; tela.height = H;
    const c = tela.getContext('2d', { willReadFrequently: true })!;
    // a redução ou ampliação é feita no cinza, antes da trama: os pontos ficam sempre nítidos
    const s = Math.max(W / gravura.width, H / gravura.height), w = gravura.width * s, h = gravura.height * s;
    c.imageSmoothingQuality = 'high';
    c.drawImage(gravura, Math.min(0, Math.max(W - w, W / 2 - w * foco)), (H - h) / 2, w, h);
    const im = c.getImageData(0, 0, W, H), px = im.data, cor = new Uint32Array(px.buffer);
    for (let i = 0; i < W * H; i++) {
      const tom = Math.min(1, Math.max(0, (px[i * 4] / 255 - 0.5) * 1.25 + 0.57)), corte = px[i * 4 + 1] / 255;
      const y = (i / W) | 0, x = i - y * W;
      cor[i] = (1 - tom) * corte > BAYER[(y & 7) * 8 + (x & 7)] ? TINTA : 0;
    }
    c.putImageData(im, 0, 0);
    prontas.set(chave, tela.toDataURL());
  }
  const img = new Image();
  img.style.width = `${W * P}px`;
  img.style.height = `${H * P}px`;
  img.src = prontas.get(chave)!;
  img.alt = '';
  return img;
}
