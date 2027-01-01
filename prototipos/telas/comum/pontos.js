// Gravuras em pontos, na mesma técnica do leitor (Bayer 8x8, 1 ponto = 2 px), sem depender dos arquivos dele.
// <canvas data-gravura="navio">. R = tom, G = recorte.
// data-luz: sempre claro sobre escuro. data-foco="0.5": ponto da gravura que fica no centro da caixa quando há corte.
// data-onda="0.4": ondula abaixo dessa fração da altura. data-estrelas: pontos claros piscam devagar.
// data-densidade="0..1": quantidade de tinta; muda aos poucos quando o atributo muda.
{
  const P=2,raiz=document.documentElement,parado=matchMedia('(prefers-reduced-motion:reduce)');
  let M=[[0]];for(let n=1;n<8;n*=2)M=[...M.map(r=>[...r.map(v=>4*v),...r.map(v=>4*v+2)]),...M.map(r=>[...r.map(v=>4*v+3),...r.map(v=>4*v+1)])];
  const L=Float32Array.from({length:64},(_,i)=>(M[i>>3][i&7]+.5)/64);
  let t=0;const arte=[...document.querySelectorAll('canvas[data-gravura]')].map(cv=>({cv,G:GRAVURAS[cv.dataset.gravura],dens:+(cv.dataset.densidade||1)}));
  const medir=a=>{
    const{cv,img}=a,W=Math.round(cv.clientWidth/P),H=Math.round(cv.clientHeight/P);if(!W||!H)return;
    if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;
    const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d',{willReadFrequently:true});
    const s=Math.max(W/img.width,H/img.height),f=+(cv.dataset.foco??a.G.foco??.5),w=img.width*s,h=img.height*s;
    const x=Math.min(0,Math.max(W-w,W/2-w*f)),y=cv.dataset.pe!==undefined?H-h:0;
    c.fillStyle='#f00';c.fillRect(0,0,W,H);c.imageSmoothingEnabled=Math.abs(s-1)>.02;c.drawImage(img,Math.round(x),Math.round(y),w,h);
    const d=c.getImageData(0,0,W,H).data;a.g=new Float32Array(W*H);a.m=new Float32Array(W*H);for(let i=0;i<W*H;i++){a.g[i]=d[i*4]/255;a.m[i]=d[i*4+1]/255}
    a.W=W;a.H=H;a.chave='';pintar(a);
  };
  const pintar=a=>{
    const{cv,W,H,g,m}=a;if(!g||!cv.clientWidth)return;const v=cv.getBoundingClientRect();if(v.bottom<-40||v.top>innerHeight+40)return;
    const luz=raiz.dataset.modo==='noite'||cv.dataset.luz!==undefined,onda=!parado.matches&&cv.dataset.onda?+cv.dataset.onda:0,est=!parado.matches&&cv.dataset.estrelas!==undefined;
    const alvo=+(cv.dataset.densidade||1);a.dens=parado.matches||Math.abs(alvo-a.dens)<.02?alvo:a.dens+(alvo-a.dens)*.3;
    const chave=[luz,onda||est?t:0,a.dens.toFixed(2)].join();if(chave===a.chave)return;a.chave=chave;
    const x2=cv.getContext('2d'),im=x2.createImageData(W,H),d=new Uint32Array(im.data.buffer),cor=luz?0xffacbec9:0xff1d2423,K=a.dens;
    for(let y=0;y<H;y++){const q=onda?Math.max(0,y/H-onda):0,dx=q?Math.round(Math.sin(y/9+t*.42)*Math.min(2.2,q*9)):0;
      for(let x=0;x<W;x++){const i=y*W+x,j=dx?y*W+Math.min(W-1,Math.max(0,x+dx)):i,lim=L[(y&7)*8+(x&7)];
        let c=Math.min(1,Math.max(0,(g[j]-.5)*1.25+.57));
        if(est&&y<H*.52&&c>.62&&(x*31+y*17+t)%23<5)c=.1;
        if(luz?c*m[i]*K>lim:(1-c)*m[i]*K>lim)d[i]=cor}}
    x2.putImageData(im,0,0);
  };
  const todas=()=>arte.forEach(a=>a.img&&pintar(a));
  const ro=new ResizeObserver(es=>es.forEach(e=>medir(arte.find(a=>a.cv===e.target))));
  for(const a of arte){const i=new Image;i.src=a.G.src;i.decode().then(()=>{a.img=i;ro.observe(a.cv)})}
  let p=0;addEventListener('scroll',()=>{if(!p)p=requestAnimationFrame(()=>{p=0;todas()})},{passive:true});
  addEventListener('pontos',todas);setInterval(()=>{if(!document.hidden){t++;todas()}},260);
}
