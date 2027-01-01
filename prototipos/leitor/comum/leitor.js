// Comportamento comum: monta os versos, controla tamanho, "só texto" e noite.
{
  const raiz=document.documentElement,g=(k,v)=>{try{if(v===undefined)return localStorage.getItem('leitor.'+k);localStorage.setItem('leitor.'+k,v)}catch{return null}};

  for(const alvo of document.querySelectorAll('[data-de]')){
    alvo.lang='fr';
    for(let e=+alvo.dataset.de;e<=+alvo.dataset.ate;e++){
      const p=document.createElement('p');p.className='estrofe';
      POEMA[e-1].forEach((t,i)=>{
        const n=(e-1)*4+i+1,s=document.createElement('span');s.className='verso';s.id='v'+n;
        if(n%10===0)s.dataset.n=n;
        if(n===1&&alvo.dataset.capitular!==undefined){
          // a capitular é desenhada no HTML; a letra continua no texto para leitores de tela e cópia
          const c=document.createElement('span');c.className='letra';c.textContent=t[0];s.append(c,t.slice(1));
        }else s.textContent=t;
        p.append(s);
      });
      alvo.append(p);
    }
  }

  const aplicar=()=>{
    const noite=g('noite')==='1',texto=g('texto')==='1',esc=+(g('escala')||1);
    noite?raiz.dataset.modo='noite':delete raiz.dataset.modo;
    document.body.classList.toggle('so-texto',texto);
    raiz.style.setProperty('--escala',esc);
    for(const b of document.querySelectorAll('[data-acao=noite]'))b.setAttribute('aria-pressed',noite);
    for(const b of document.querySelectorAll('[data-acao=texto]'))b.setAttribute('aria-pressed',texto);
    dispatchEvent(new Event('leitor'));
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-acao]')?.dataset.acao;if(!a)return;
    if(a==='maior'||a==='menor')g('escala',Math.min(1.5,Math.max(.85,+(g('escala')||1)+(a==='maior'?.1:-.1))).toFixed(2));
    else g(a,g(a)==='1'?'0':'1');
    aplicar();
  });
  aplicar();
  if(location.hash)document.querySelector(location.hash)?.scrollIntoView();
}
