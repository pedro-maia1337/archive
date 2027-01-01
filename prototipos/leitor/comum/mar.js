// Arte em pontos, ao vivo. <canvas data-mar="barco afogado navio"> : a rolagem dissolve uma gravura na seguinte.
// data-trilho (opcional): seletor do bloco cuja leitura comanda a dissolução. data-quieto: sem ondulação.
// data-luz: sempre claro sobre escuro. data-largo: preenche a largura, com o centro da gravura no centro.
{
  const P=2,parado=matchMedia('(prefers-reduced-motion:reduce)'),raiz=document.documentElement;
  let M=[[0]];for(let n=1;n<8;n*=2)M=[...M.map(r=>[...r.map(v=>4*v),...r.map(v=>4*v+2)]),...M.map(r=>[...r.map(v=>4*v+3),...r.map(v=>4*v+1)])];
  let t=0;
  const arte=[...document.querySelectorAll('canvas[data-mar]')].map(cv=>({cv,nomes:cv.dataset.mar.split(' '),trilho:document.querySelector(cv.dataset.trilho||null),q:[],chave:''}));
  const imgs={};for(const a of arte)for(const n of a.nomes)if(!imgs[n]){imgs[n]=new Image;imgs[n].src=RECORTES[n]}
  const medir=a=>{
    const W=Math.round(a.cv.clientWidth/P),H=Math.round(a.cv.clientHeight/P);if(!W||!H)return;
    a.W=a.cv.width=W;a.H=a.cv.height=H;a.chave='';
    const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d',{willReadFrequently:true});
    a.q=a.nomes.map(n=>{const I=imgs[n];if(a.cv.dataset.largo!==undefined){const s=Math.max(W/I.width,H/I.height);c.drawImage(I,(W-I.width*s)/2,H-I.height*s,I.width*s,I.height*s)}else c.drawImage(I,0,0,W,H);const d=c.getImageData(0,0,W,H).data,g=new Float32Array(W*H),m=new Float32Array(W*H);for(let i=0;i<g.length;i++){g[i]=d[i*4]/255;m[i]=d[i*4+1]/255}return{g,m}});
    pintar(a);
  };
  const pintar=a=>{
    const{cv,W,H,q}=a;if(!q.length||!cv.clientWidth)return;
    const v=cv.getBoundingClientRect();if(v.bottom<-60||v.top>innerHeight+60)return;
    const r=(a.trilho||cv).getBoundingClientRect(),prog=Math.min(1,Math.max(0,(innerHeight*.5-r.top)/r.height));
    const f=prog*(q.length-1),k=Math.min(Math.max(0,q.length-2),Math.floor(f)),mist=q.length>1?Math.min(1,Math.max(0,(f-k-.3)/.4)):0;
    const noite=raiz.dataset.modo==='noite'||cv.dataset.luz!==undefined,onda=!parado.matches&&cv.dataset.quieto===undefined;
    const chave=[prog.toFixed(3),onda?t:0,noite].join();if(chave===a.chave)return;a.chave=chave;
    const A=q[k],B=q[k+1]||A,cor=noite?[0xc9,0xbe,0xac]:[0x23,0x24,0x1d],x2=cv.getContext('2d'),im=x2.createImageData(W,H),d=im.data,denso=.10-.14*prog;
    for(let y=0;y<H;y++){
      const fundo=Math.max(0,y/H-.45),dx=onda?Math.round(Math.sin(y/11+t*.5)*fundo*3.2):0;
      for(let x=0;x<W;x++){
        const i=y*W+x,j=y*W+Math.min(W-1,Math.max(0,x+dx)),s=(M[(y+3)&7][(x+5)&7]+.5)/64<mist?B:A,lim=(M[y&7][x&7]+.5)/64;
        const g=Math.min(1,Math.max(0,(s.g[j]-.5)*1.25+.5+denso)),m=s.m[i];
        // dia: só a tinta é desenhada, o papel aparece; noite: só a luz
        if(noite?g*.9*m>lim:(1-g)*m>lim){d[i*4]=cor[0];d[i*4+1]=cor[1];d[i*4+2]=cor[2];d[i*4+3]=255}
      }
    }
    x2.putImageData(im,0,0);
  };
  const todas=()=>arte.forEach(pintar);
  Promise.all(Object.values(imgs).map(i=>i.decode())).then(()=>{const ro=new ResizeObserver(es=>es.forEach(e=>medir(arte.find(a=>a.cv===e.target))));arte.forEach(a=>ro.observe(a.cv))});
  let pedido=0;addEventListener('scroll',()=>{if(!pedido)pedido=requestAnimationFrame(()=>{pedido=0;todas()})},{passive:true});
  addEventListener('leitor',()=>requestAnimationFrame(todas));
  setInterval(()=>{if(!parado.matches&&!document.hidden){t++;todas()}},260);
}
