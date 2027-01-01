// Modo livro: paginação, folha que vira e luz de velas.
{
  const $=s=>document.querySelector(s),cena=$('.cena'),livro=$('.livro'),calmo=matchMedia('(prefers-reduced-motion:reduce)');
  const guarda=(k,v)=>{try{if(v===undefined)return localStorage.getItem('livro.'+k);localStorage.setItem('livro.'+k,v)}catch{return null}};
  const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e};

  /* ---------- conteúdo ---------- */
  const estrofe=i=>{const p=el('p','estrofe'+(i?'':' cap'));p.lang='fr';p.dataset.v=i*4+1;
    POEMA[i].forEach((t,k)=>{const s=el('span','verso');if(!i&&!k){const c=el('span','letra');c.textContent=t[0];s.append(c,t.slice(1))}else s.textContent=t;p.append(s)});return p};
  // prancha de página inteira, com a renda roendo a imagem
  const prancha=(n,alt,leg='')=>({so:1,e:el('figure','prancha',`<div><img src="comum/arte/pr-${n}.webp" alt="${alt}"></div>`+(leg?`<figcaption>${leg}</figcaption>`:''))});
  const minis='<div class="minis" aria-hidden="true"><img src="comum/arte/mini-1.png" alt=""><img src="comum/arte/mini-2.png" alt=""><img src="comum/arte/mini-3.png" alt=""></div>';
  const blocos=()=>[
    prancha('barco','Barco pequeno arrastado por um redemoinho, coberto em parte por renda'),
    {so:1,e:el('div','rosto','<h1 lang="fr">Le Bateau<br>ivre</h1><p class="aut">Arthur Rimbaud<i>1871</i></p><div class="cols"><div class="nota"><p>Rimbaud escreveu este poema em 1871, aos dezesseis anos, antes de ver o mar.</p><p>Quem fala é o próprio barco: perde a tripulação, desce o rio e se entrega às águas.</p><p>São vinte e cinco quadras em alexandrinos.</p></div>'+minis+'</div><img class="polvo" src="comum/arte/polvo-sepia.webp" alt="">')},
    ...POEMA.slice(0,13).map((_,i)=>({nova:!i,e:estrofe(i)})),
    prancha('afogado','Corpos à deriva sob nuvens e gaivotas, com renda sobre o céu'),
    ...POEMA.slice(13).map((_,i)=>({nova:!i,e:estrofe(i+13)})),
    prancha('navio','Navio que afunda, metade já sob a água, com renda no fundo do mar','Texto: <i>Œuvres</i>, Mercure de France, Paris, 1958. Gravuras de Hildibrand, Hetzel, Paris, 1871. Poema e gravuras em domínio público.')
  ];
  // imagens decodificadas antes, para a folha não engasgar ao virar
  const prontas=['pr-barco.webp','pr-afogado.webp','pr-navio.webp','pr-proa.webp','polvo-sepia.webp','pagina-e.webp','pagina-d.webp','mini-1.png','mini-2.png','mini-3.png'].map(n=>{const i=new Image;i.src='comum/arte/'+n;i.decode().catch(()=>{});return i});
  let paginas=[],pos=0,uma=false,giro=null,fila=0;
  const folha=(lado,n)=>{const p=el('section','pagina '+lado),t=el('div','miolo-texto');p.append(t);if(n!==undefined&&paginas[n]){t.append(...paginas[n].map(e=>e.cloneNode(true)));const par=uma?n%2===0:lado==='e',f=el('div','cabeco '+(par?'par':'impar'),par?`<b>${n+1}</b><span>Arthur Rimbaud</span>`:`<span>Le Bateau ivre</span><b>${n+1}</b>`);p.append(f)}return p};

  const paginar=()=>{
    const prova=folha('d');prova.style.visibility='hidden';livro.append(prova);const t=prova.firstChild,cabe=()=>t.scrollHeight<=t.clientHeight+1;
    paginas=[];let atual=null;
    const fecha=()=>{if(atual?.length){ // sobra de página: três miniaturas ao pé, se couberem com folga
      const m=el('div','pe-minis',minis);t.append(m);if(cabe())atual.push(m);paginas.push(atual)}atual=null;t.replaceChildren()};
    for(const b of blocos()){
      if(b.so){fecha();paginas.push([b.e]);continue}
      if(b.nova)fecha();
      atual??=[];t.append(b.e);
      if(!cabe()&&atual.length){b.e.remove();fecha();atual=[];t.append(b.e)}
      atual.push(b.e);
    }
    fecha();if(!uma&&paginas.length%2)paginas.splice(paginas.length-1,0,[prancha('proa','Proa de um veleiro sobre um polvo gigante, com renda no céu').e]);
    prova.remove();
  };
  const passo=()=>uma?1:2;
  const versoDe=i=>{for(let k=i;k<paginas.length;k++)for(const e of paginas[k])if(e.dataset?.v)return +e.dataset.v;return 97};
  const paginaDo=v=>{let r=0;paginas.forEach((p,i)=>p.forEach(e=>{if(e.dataset?.v&&+e.dataset.v<=v)r=i}));return uma?r:r-r%2};

  const estatico=()=>{
    livro.classList.remove('virando');
    livro.querySelectorAll('.pagina,.malha').forEach(e=>e.remove());livro.querySelectorAll('.sombra').forEach(e=>e.remove());
    livro.append(...(uma?[folha('d',pos)]:[folha('e',pos),folha('d',pos+1)]));rotulos();
  };
  const rotulos=()=>{
    const f=pos/Math.max(1,paginas.length-passo());livro.style.setProperty('--pe',(26-22*f)+'px');livro.style.setProperty('--pd',uma?5*f+'px':(4+22*f)+'px');
    $('#onde').textContent=uma?`${pos+1} de ${paginas.length}`:`${pos+1}–${pos+2} de ${paginas.length}`;
    $('#ant').disabled=pos<=0;$('#prox').disabled=pos+passo()>=paginas.length;
    const v=versoDe(pos),h=+(location.hash.match(/^#v(\d+)$/)||[])[1];
    // sem virar página, a volta é ao verso exato de onde se saiu
    $('#voltar').href='leitor.html'+(h&&paginaDo(h)===pos?'#v'+h:pos>1?'#v'+v:'');guarda('verso',pos?v:0);guarda('pos0',pos<2?pos:'');
  };
  /* ---------- folha que se curva ----------
     A folha é uma malha de tiras encadeadas: cada tira gira um pouco em relação à anterior, a partir da lombada.
     Há um só giro por vez; cliques durante o giro entram na fila e aceleram o atual. */
  const suave=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const iniciar=d=>{
    const n=pos+d*passo();if(giro||n<0||n>=paginas.length)return false;
    const a=Math.min(pos,n),b=Math.max(pos,n),W=livro.clientWidth/(uma?1:2),N=uma?9:12,w=W/N,malha=el('div','malha'),tiras=[];
    const frente=uma?folha('d',a):folha('d',a+1),costas=uma?folha('e'):folha('e',b);
    // as tiras são irmãs, pintadas da lombada para fora; cada uma avança 2px sob a seguinte, e assim não há emenda
    for(let i=0;i<N;i++){
      const wf=w+(i<N-1?2:0),f=el('div','face'),c=el('div','face'),sf=[el('i'),el('i','fim')],sc=[el('i','fim'),el('i')];
      const pf=i<N-1?frente.cloneNode(true):frente,pc=i<N-1?costas.cloneNode(true):costas;
      for(const p of[pf,pc]){p.style.width=W+'px';p.style.right='auto';p.setAttribute('aria-hidden','true')}
      pf.style.left=-i*w+'px';pc.style.left=-(W-i*w-wf)+'px';f.style.width=c.style.width=wf+'px';
      f.append(pf,...sf);c.append(pc,...sc);malha.append(f,c);tiras.push({f,c,wf,sf,sc});
    }
    livro.querySelectorAll('.pagina').forEach(e=>e.remove());
    const som=el('div','sombra');livro.append(...(uma?[folha('d',b)]:[folha('e',a),folha('d',b+1)]),som,malha);
    livro.classList.add('virando');giro={d,de:pos,n,q:0,sinal:1,mao:false,tiras,som,W,w,N};pos=n;rotulos();dobrar();return true;
  };
  const dobrar=()=>{
    const{d,q,tiras,som,W,w,N}=giro,k=.34,olho=2600,ox=uma?W/2:0;let x=0,z=0;
    const em=s=>{const f=suave(q*(1+k)-k*(1-s));return Math.PI*(d>0?f:1-f)},tela=(x,z)=>ox+(x-ox)*olho/(olho-z);
    tiras.forEach((o,i)=>{
      const a=em((i+.5)/N),x2=x+Math.cos(a)*w,z2=z+Math.sin(a)*w,T=`translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(-a*180/Math.PI).toFixed(3)}deg)`,ve=tela(x2,z2)>=tela(x,z);
      o.f.style.visibility=ve?'visible':'hidden';o.c.style.visibility=ve?'hidden':'visible';
      if(ve)o.f.style.transform=T;else o.c.style.transform=T+` translateX(${o.wf}px) rotateY(180deg)`;
      // sombra contínua: cada tira interpola entre os ângulos das suas duas bordas
      [i/N,(i+1)/N].forEach((e,j)=>{const g=em(e),sn=Math.sin(g),cs=Math.cos(g);if(ve)o.sf[j].style.opacity=(.46*sn*(.55+.45*cs)+.04*sn).toFixed(3);else o.sc[j].style.opacity=(.5*sn*(.6-.4*cs)).toFixed(3)});
      x=x2;z=z2;
    });
    const alto=Math.min(1,z/(W*.55)),meio=uma?0:W;som.style.opacity=(alto*.8).toFixed(3);
    som.style.transform=`translateX(${(meio+x).toFixed(1)}px) scaleX(${x<0?-1:1})`;
  };
  const terminar=ok=>{const g=giro;giro=null;if(!ok)pos=g.de;estatico();if(fila){const f=Math.sign(fila);fila-=f;if(!iniciar(f))fila=0}};
  const andar=dt=>{
    if(!giro||giro.mao)return;
    giro.q+=giro.sinal*dt*(.42+1.5*Math.sin(Math.PI*Math.min(1,Math.max(0,giro.q))))*(fila?2.3:1.02);
    if(giro.q>=1)terminar(true);else if(giro.q<=0&&giro.sinal<0)terminar(false);else dobrar();
  };
  const virar=d=>{
    if(calmo.matches){const n=pos+d*passo();if(n>=0&&n<paginas.length){pos=n;estatico()}return}
    if(giro){if(!giro.mao&&Math.abs(fila+d)<=3)fila+=d;return}
    iniciar(d);
  };

  /* ---------- medidas ---------- */
  const velas=CENA.velas,botoes=[...document.querySelectorAll('.vela')];
  velas.forEach((v,i)=>{v.acesa=guarda('vela'+i)!=='0';v.f=v.acesa?1:0});
  const montar=()=>{
    const vw=innerWidth,vh=innerHeight,v=paginas.length?versoDe(pos):null,antes=pos;uma=vw<820||vw/vh<.95;
    let em,w,h,y;
    if(uma){w=Math.min(vw-36,600);em=Math.min(19,Math.max(16,w/22));y=52+Math.min(110,vh*.12);h=vh-y-20;h=Math.min(h,w*1.92)}
    else{const H=vh-100;em=Math.min((vw-(vw>1350?400:296))/60,H/34,20);w=em*60;h=Math.min(H,em*43);y=71+(H-h)/2}
    livro.classList.toggle('so-uma',uma);
    const bl=uma?12:vw>1350?62:46;livro.style.setProperty('--bl',bl+'px');
    for(const[k,x]of Object.entries({em,lw:w,lh:h,ly:y}))livro.style.setProperty('--'+k,(k==='em'?x.toFixed(2):Math.round(x))+'px');
    const PX=vw>2200?3:2;giro=null;fila=0;CENA.montar({P:PX,uma,livro:uma?{x:(vw-w)/2-8,y:y-7,w:w+22,h:h+14}:{x:(vw-w)/2-bl-4,y:y-9,w:w+2*bl+8,h:h+22}});
    botoes.forEach((e,i)=>{const v=velas[i],a=v.a*PX;e.style.left=v.x*PX+'px';e.style.top=(v.y*PX-a*1.25)+'px';e.style.width=Math.max(44,a*.95)+'px';e.style.height=a*1.25+(uma?40:110)+'px';e.style.zIndex=uma?0:3});
    paginar();pos=v===null?0:antes<2?Math.min(antes,paginas.length-1):paginaDo(v);if(!uma)pos-=pos%2;
    estatico();
  };

  /* ---------- luz ---------- */
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  // mapa de luz pequeno, ampliado: escurece tudo que está longe das velas
  const luz=$('#luz'),lx=luz.getContext('2d'),LW=96,LH=60;luz.width=LW;luz.height=LH;const im=lx.createImageData(LW,LH);
  const iluminar=()=>{
    const vw=innerWidth,vh=innerHeight,R=Math.max(vw,vh)*(uma?.62:.44),soma=velas.reduce((s,v)=>s+v.f,0)/3,PX=CENA.P;
    const fundo=mix([10,14,26],[30,12,3],soma),peso=uma?[1,.7,.55]:[1.05,.78,.6];
    for(let j=0;j<LH;j++)for(let i=0;i<LW;i++){
      const x=(i+.5)/LW*vw,y=(j+.5)/LH*vh;let L=0;
      velas.forEach((v,k)=>{if(v.f>.01){const d=((x-v.x*PX)**2+((y-v.y*PX+30)*.85)**2)/(R*R);L+=peso[k]*v.f*v.luz/(1+d*2.3)}});
      const a=Math.max(0,(.33-.1*Math.min(1,soma*1.5))*(1-Math.min(1,L*.98))),q=(j*LW+i)*4;const c=a>0?fundo:[255,160,50],o=a>0?a:Math.min(.1,(L*.9-1)*.3);im.data[q]=c[0];im.data[q+1]=c[1];im.data[q+2]=c[2];im.data[q+3]=255*o;
    }
    lx.putImageData(im,0,0);
  };
  let ult=0,ultCena=0;
  const quadro=(ms,forcar)=>{
    if(!forcar&&!calmo.matches)requestAnimationFrame(quadro);if(document.hidden&&!forcar)return;
    const dt=Math.min(.05,Math.max(0,(ms-ult)/1000));ult=ms;andar(dt);
    // o cenário de bits anda a 12 quadros por segundo; com folha no ar, a 8, para não disputar com ela
    if(!forcar&&ms-ultCena<(giro?125:83))return;
    const dc=Math.min(.2,(ms-ultCena)/1000),t=ms/1000,p=calmo.matches;ultCena=ms;
    for(const v of velas){const alvo=v.acesa?1:0;v.f=p?alvo:v.f+(alvo-v.f)*Math.min(1,dc*(alvo?3.5:11));if(!alvo&&v.f<.03)v.f=0;v.luz=p?1:1+CENA.ruido(t*1.15,v.s)*.13}
    CENA.quadro(t,p);iluminar();
  };
  const estadoVelas=()=>{velas.forEach((v,i)=>{botoes[i].setAttribute('aria-label',v.acesa?'Apagar esta vela':'Acender esta vela');botoes[i].title=v.acesa?'Apagar':'Acender';guarda('vela'+i,v.acesa?'1':'0')});
    const alguma=velas.some(v=>v.acesa);$('#todas').textContent=alguma?'Apagar velas':'Acender velas';if(calmo.matches)quadro(performance.now(),1)};
  const mudar=(v,a)=>{if(v.acesa&&!a)v.fumo=performance.now()/1000;v.acesa=a};
  botoes.forEach((e,i)=>e.addEventListener('click',()=>{mudar(velas[i],!velas[i].acesa);estadoVelas()}));
  $('#todas').addEventListener('click',()=>{const a=!velas.some(v=>v.acesa);velas.forEach((v,i)=>setTimeout(()=>{mudar(v,a);estadoVelas()},calmo.matches?0:i*220))});

  /* ---------- gestos ---------- */
  $('#ant').addEventListener('click',()=>virar(-1));$('#prox').addEventListener('click',()=>virar(1));
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(['ArrowRight','PageDown'].includes(e.key))virar(1);else if(['ArrowLeft','PageUp'].includes(e.key))virar(-1);
    else if(e.key==='Home'||e.key==='End'){giro=null;fila=0;pos=e.key==='Home'?0:paginas.length-passo();estatico()}else if(e.key==='Escape')location.href=$('#voltar').href;else return;e.preventDefault()});
  // puxar a folha: pela margem externa com o mouse, de qualquer ponto com o dedo
  let m=null;const beira=e=>{const r=livro.getBoundingClientRect(),q=(e.clientX-r.left)/r.width,b=uma?.14:.085;return q>1-b?1:q<b?-1:0};
  livro.addEventListener('mousedown',e=>{if(beira(e))e.preventDefault()});
  livro.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button||e.target.closest('button'))return;const b=beira(e);if(e.pointerType==='mouse'&&!b)return;m={id:e.pointerId,x:e.clientX,y:e.clientY,b,ux:e.clientX,ut:e.timeStamp,v:0,puxa:false}});
  addEventListener('pointermove',e=>{
    if(!m||e.pointerId!==m.id){if(e.pointerType==='mouse')livro.style.cursor=livro.contains(e.target)&&beira(e)?'grab':'';return}
    const dx=e.clientX-m.x,dy=e.clientY-m.y;
    if(!m.puxa){if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy)*1.2||calmo.matches)return;const d=dx<0?1:-1;if(giro||!iniciar(d)){m=null;return}giro.mao=true;m.puxa=true;m.d=d;livro.style.cursor='grabbing';try{livro.setPointerCapture(m.id)}catch{}}
    const dt=Math.max(1,e.timeStamp-m.ut);m.v=m.v*.6+(-(e.clientX-m.ux)*m.d/dt)*.4;m.ux=e.clientX;m.ut=e.timeStamp;
    if(giro){giro.q=Math.min(.985,Math.max(0,-dx*m.d/(livro.clientWidth*(uma?.95:.88))));dobrar()}
  });
  const soltar=(e,cancela)=>{if(!m||e.pointerId!==m.id)return;const g=m;m=null;livro.style.cursor='';
    if(g.puxa){if(e.timeStamp-g.ut>90)g.v=0;if(giro){giro.mao=false;giro.sinal=!cancela&&(giro.q>.34||g.v>.45)&&g.v>-.3?1:-1}return}
    const dx=e.clientX-g.x;if(cancela)return;
    if(calmo.matches&&Math.abs(dx)>45)return virar(dx<0?1:-1);
    if(g.b&&Math.abs(dx)<7&&Math.abs(e.clientY-g.y)<7)virar(g.b)};
  addEventListener('pointerup',e=>soltar(e,false));addEventListener('pointercancel',e=>soltar(e,true));
  let sono;const acorda=()=>{cena.classList.remove('quieto');clearTimeout(sono);sono=setTimeout(()=>cena.classList.add('quieto'),3500)};
  for(const e of['pointermove','keydown','pointerdown'])addEventListener(e,acorda,{passive:true});acorda();

  const inicio=()=>{montar();const h=+(location.hash.match(/^#v(\d+)$/)||[])[1],g=+guarda('verso');
    if(h)pos=paginaDo(h);else if(guarda('pos0'))pos=Math.min(1,+guarda('pos0'));else if(g)pos=paginaDo(g);if(!uma)pos-=pos%2;estatico();estadoVelas();quadro(performance.now(),calmo.matches);};
  Promise.all([CENA.pronta,...['400 18px "Old Standard TT"','italic 18px "Old Standard TT"','400 18px "Jacquard 24"','400 18px "Pixelify Sans"'].map(f=>document.fonts.load(f))]).then(inicio,inicio);
  let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{montar();if(calmo.matches)quadro(performance.now(),1)},120)});
}
