// Cenário do modo livro em 1 bit: cada ponto é tinta ou preto.
// Velas em trama Bayer (pixelart1), fumaça e luz na mesa em grão (pixelart2), raios em bolinhas de tamanho variável (pixelart3).
// CENA.montar({P,uma,livro}) posiciona; CENA.quadro(segundos) desenha; CENA.velas guarda o estado de cada chama.
window.CENA=(()=>{
  const cv=document.getElementById('fundo'),cx=cv.getContext('2d');
  let M=[[0]];for(let n=1;n<8;n*=2)M=[...M.map(r=>[...r.map(v=>4*v),...r.map(v=>4*v+2)]),...M.map(r=>[...r.map(v=>4*v+3),...r.map(v=>4*v+1)])];
  const B=new Float32Array(M.flat().map(v=>(v+.5)/64)),G=new Float32Array(65536);{let s=9;for(let i=0;i<65536;i++){s=s*16807%2147483647;G[i]=s/2147483647}}
  const grao=(x,y)=>G[((y&255)<<8)|(x&255)];
  const PRETO=[11,11,10],OSSO=[240,229,190],AMBAR=[226,138,48],BRASA=[255,186,84],CLARO=[255,240,200],SALA=[104,82,58],GASTO=[38,37,33],FRIO=[126,136,148],SFRIO=[44,50,58];
  const mist=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  const velas=[0,1,2].map(i=>({i,acesa:true,f:1,luz:1,x:0,y:0,fumo:-9,s:i*37.7+3,a:24}));
  let W,H,P=2,C=6,im,base,sala,dono,LV,obj=[],uma=false,mesa=0,fagulhas=[];const fundo=new Image,moldes=[];
  // raios de cada vela: ângulo, comprimento, espessura e ondulação próprios
  for(const v of velas){let s=v.i*991+17;const R=()=>(s=s*16807%2147483647)/2147483647;R();v.raios=Array.from({length:11},(_,i)=>({a:(i+R()*.5)/11*6.283,l:.45+R()*.55,e:1.7+R()*2.3,w:(R()-.5)*.5,o:2+R()*5,p:R()*6,vai:0}))}
  const ruido=(t,s)=>(Math.sin(t*1.7+s)+Math.sin(t*3.1+s*2.3)*.6+Math.sin(t*7.3+s*1.7)*.35+Math.sin(t*12.7+s*.9)*.18)/2.13;
  const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};

  const montar=c=>{
    P=c.P;uma=c.uma;W=cv.width=Math.ceil(innerWidth/P);H=cv.height=Math.ceil(innerHeight/P);im=cx.createImageData(W,H);C=uma?4:5;
    const L=LV={x:c.livro.x/P,y:c.livro.y/P,w:c.livro.w/P,h:c.livro.h/P};mesa=uma?H:H-Math.round(64/P);
    // biblioteca ao fundo, só onde a luz alcança
    const g=tela(W,H),alto=uma?H*.5:mesa,s=Math.max(W/fundo.width,alto/fundo.height);g.drawImage(fundo,(W-fundo.width*s)/2,0,fundo.width*s,fundo.height*s);
    const d=g.getImageData(0,0,W,H).data;sala=new Float32Array(W*H);for(let i=0;i<W*H;i++)sala[i]=(i/W|0)<mesa?(d[i*4]/255)**1.5:0;
    // superfície preta gasta: riscos e lascas, mais densos nas bordas da tela
    base=new Uint8Array(W*H);let r=77;const R=()=>(r=r*16807%2147483647)/2147483647;
    for(let n=0;n<W*H/420;n++){const e=R()<.6,x=e?(R()<.5?R()**2*W*.14:W-R()**2*W*.14):R()*W,y=R()<.5?R()*H:(R()<.5?R()**2*H*.1:H-R()**2*H*.16),a=R()*6.3,l=R()<.2?4+R()*22:1+R()*3;for(let k=0;k<l;k++){const X=x+Math.cos(a)*k|0,Y=y+Math.sin(a)*k|0;if(X>=0&&Y>=0&&X<W&&Y<H&&R()<.75)base[Y*W+X]=1}}
    obj=[];fagulhas=[];
    const por=(v,m,cxo,topo,e,corte=1e9)=>{ // molde reduzido ao tamanho da tela
      const w=Math.round(m.w*e),h=Math.round(m.h*e),q=tela(w,h);q.imageSmoothingQuality='high';q.drawImage(m.img,0,0,w,h);const d=q.getImageData(0,0,w,h).data,o={v,x:Math.round(cxo-w/2),y:Math.round(topo-m.topo*e),w,h:Math.min(h,corte),r:new Float32Array(w*h),l:new Float32Array(w*h),a:new Uint8Array(w*h)};
      for(let i=0;i<w*h;i++){o.a[i]=d[i*4+3]>120?1:0;o.r[i]=d[i*4]/255;o.l[i]=d[i*4+1]/255}obj.push(o);v.x=Math.round(cxo);v.y=Math.round(topo+3*e)};
    const[pilar,castical,toco]=moldes;
    if(uma){const y=Math.round(L.y)+4;
      por(velas[0],pilar,W*.17,y-25,.62,46);por(velas[1],castical,W*.74,y-31,.95,52);por(velas[2],toco,W*.9,y-14,.58,40);velas.forEach((v,i)=>v.a=[19,18,14][i]);
    }else{
      const m=L.x,k=Math.min(1.35,m/82),D=L.x+L.w,pe=H-Math.round(16/P),alt=Math.min(k,(H-70)/250);
      const e1=Math.min(k*1.02,alt*1.1),e2=Math.min(k*.98,alt),e3=k*.74;
      por(velas[0],pilar,m*.47,pe-213*e1,e1);por(velas[1],castical,D+m*.36,pe-8*k-238*e2,e2);por(velas[2],toco,D+m*.71,pe-58*e3+4,e3);
      velas[0].a=36*k;velas[1].a=29*k;velas[2].a=27*k;
    }
    // só se pinta o que o livro não cobre; a folga deixa a cena chegar até a borda irregular das folhas
    const fx=(uma?16:36)/P,fy=22/P;
    dono=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)dono[y*W+x]=x>L.x+fx&&x<L.x+L.w-fx&&y>L.y+fy&&y<L.y+L.h-fy?1:0;
  };

  let d;const ponto=(x,y,c)=>{if(x<0||y<0||x>=W||y>=H)return;const q=(y*W+x)*4;d[q]=c[0];d[q+1]=c[1];d[q+2]=c[2]};
  const quadro=(t,parado)=>{
    if(!sala||!im)return;d=im.data;if(parado)t=3;
    const soma=velas.reduce((s,v)=>s+v.f,0)/3,cor=Math.min(1,soma*1.6),A=velas.filter(v=>v.f>.02),cSala=mist(SFRIO,SALA,cor),cVela=mist(FRIO,OSSO,cor);
    for(const v of A){v.cy=v.y-v.a*.5;v.r1=v.a*(uma?.66:.72);v.R=(uma?52:128)*(.82+.18*v.luz)*(.4+.6*v.f);if(!parado)for(const q of v.raios)q.vai=ruido(t*.35,q.p*3)*.07}
    for(let y=0,i=0;y<H;y++){const by=(y&7)*8;for(let x=0;x<W;x++,i++){
      const q=i*4;d[q+3]=255;if(dono[i])continue;let c=base[i]?GASTO:PRETO,L=.2*(1-cor);
      for(const v of A){const dx=x-v.x,dy=y-v.cy;L+=v.f*v.luz*.95/(1+(dx*dx+dy*dy)/(uma?900:2600))}
      if(y<mesa){if(sala[i]*L*(uma?.9:1.35)>.1+B[by+(x&7)]*.9)c=cSala}
      else for(const v of A){const e=((x-v.x)/(v.a*1.9))**2+((y-H+14/P*2)/(13))**2;if(e<1&&(1-e)*.62*v.f*v.luz>grao(x,y)){c=AMBAR;break}}
      d[q]=c[0];d[q+1]=c[1];d[q+2]=c[2];
    }}
    // raios em meio-tom: cada célula vira uma bolinha cujo raio é a luz que chega ali
    for(const v of A){const x0=Math.max(0,Math.floor((v.x-v.R)/C)),x1=Math.min(W/C,Math.ceil((v.x+v.R)/C)),y0=Math.max(0,Math.floor((v.cy-v.R)/C)),y1=Math.min(mesa/C,Math.ceil((v.cy+v.R)/C));
      for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
        const X=i*C+C/2,Y=j*C+C/2;if(dono[(Y|0)*W+(X|0)])continue;const dx=X-v.x,dy=Y-v.cy,r=Math.hypot(dx,dy*.86);if(r<v.r1||r>v.R)continue;
        const a=Math.atan2(dy,dx),u=(r-v.r1)/(v.R-v.r1);
        let raio=0;for(const q of v.raios){const k=a-q.a-q.w*Math.sin(u*q.o+q.p)-q.vai,da=Math.atan2(Math.sin(k),Math.cos(k));if(Math.abs(da)>1)continue;const perp=r*Math.sin(da),fim=1-u/q.l;if(fim>0)raio=Math.max(raio,Math.exp(-((perp/(q.e*(uma?.7:1)*(.5+fim*.6)))**2))*Math.min(1,fim*1.7+.12))}
        const I=v.f*v.luz*((1-u)**7*.3+raio*.95);
        const rr=Math.min(.6,Math.max(0,I)**.75*.6)*C;if(rr<.6)continue;const r2=rr*rr,k=Math.ceil(rr),c=I>.9?BRASA:AMBAR;
        for(let b=-k;b<=k;b++)for(let e=-k;e<=k;e++)if((b+.5)*(b+.5)+(e+.5)*(e+.5)<r2){const px=X+e|0,py=Y+b|0;if(px>=0&&px<W&&py>=0&&py<mesa&&!dono[py*W+px])ponto(px,py,c)}
      }}
    // velas: silhueta preta, volume em trama
    for(const o of obj){const f=o.v.f*o.v.luz,amb=.34+.5*cor;for(let j=0;j<o.h;j++){const Y=j+o.y;if(Y<0||Y>=H)continue;for(let i=0;i<o.w;i++){const n=j*o.w+i;if(!o.a[n])continue;const X=i+o.x;if(X<0||X>=W||dono[Y*W+X])continue;
      const g=o.r[n]*amb+o.l[n]*f*1.05;ponto(X,Y,g>.04+B[(Y&7)*8+(X&7)]*.86?(o.l[n]*f>.5?CLARO:cVela):PRETO)}}}
    for(const v of velas){
      const pav=Math.max(3,Math.round(v.a*.2));
      if(v.f>.05){ // chama: miolo cheio, borda que se desfaz em pontos
        const alt=v.a*v.f*(1+(parado?0:ruido(t*1.25,v.s)*.15)),larg=Math.max(2,v.a*.19)*(.72+.28*v.f),vento=parado?0:ruido(t*.9,v.s+9)*v.a*.17,b=v.y-pav*.35;
        for(let y=Math.floor(-alt*1.12);y<=2;y++){const h=Math.max(0,-y/alt),q=Math.min(1,h),w=larg*Math.pow(1-q,.68)*Math.min(1,.5+h*2.8)+1.2,m=v.x+vento*h*h+(parado?0:Math.sin(t*9+h*5+v.s)*h*v.a*.025);
          for(let x=Math.floor(m-w*1.5);x<=Math.ceil(m+w*1.5);x++){const u=Math.abs(x-m)/w,Y=Math.round(b+y),k=B[(Y&7)*8+(x&7)],e=1.28-u-Math.max(0,h-.8)*1.6;if(e<k*.62)continue;
            const nucleo=Math.hypot((x-m)/(w*.32),(h-.17)/.11);ponto(x,Y,nucleo<1&&nucleo<.45+k?[150,62,16]:u<.62-.25*h+k*.3?CLARO:BRASA)}}
      }
      for(let j=-1;j<pav;j++){const x=v.x+(j>pav*.6?1:0);ponto(x,v.y-j,v.f>.05&&j>pav*.5?[120,40,10]:[8,7,6]);if(v.a>20)ponto(x+1,v.y-j,[8,7,6])}
      if(v.f<=.05)for(let j=1;j<pav;j++)ponto(v.x-1,v.y-j,cVela);
      const q=t-v.fumo;if(q>=0&&q<4&&!parado){const sobe=v.a*3.4*Math.min(1,q*.8);for(let j=0;j<sobe;j++){const h=j/(v.a*3.4),m=v.x+Math.sin(h*8-t*2.2)*h*v.a*.34,w=1+h*v.a*.22,Y=v.y-pav-j;for(let x=Math.floor(m-w*2);x<=m+w*2;x++){const g=Math.exp(-(((x-m)/w)**2))*(1-h)*(1-q/4);if(g>grao(x,Y+(t*14|0))&&!dono[Math.max(0,Y)*W+x])ponto(x,Y,[214,208,190])}}}
    }
    if(!parado){
      if(A.length&&fagulhas.length<7&&Math.random()<.08){const v=A[Math.random()*A.length|0];fagulhas.push({x:v.x+Math.random()*4-2,y:v.y-v.a,n:t,d:1.6+Math.random()*1.8,s:Math.random()*9})}
      fagulhas=fagulhas.filter(p=>t-p.n<p.d);for(const p of fagulhas){const q=(t-p.n)/p.d;ponto(Math.round(p.x+Math.sin(t*2+p.s)*5*q),Math.round(p.y-q*H*.2),q<.5?CLARO:BRASA)}
    }
    cx.putImageData(im,0,0);
  };
  const carrega=(i,src)=>new Promise(r=>{i.onload=i.onerror=()=>r();i.src=src});
  return{velas,montar,quadro,ruido,get P(){return P},pronta:Promise.all([carrega(fundo,BIBLIOTECA),...MOLDES.map((m,i)=>{moldes[i]={...m,img:new Image};return carrega(moldes[i].img,m.src)})])};
})();
