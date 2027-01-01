// Busca, filtros e quatro ordens do índice. O estado fica no endereço: dá para voltar e compartilhar.
{
  const id=s=>document.getElementById(s),P=new URLSearchParams(location.search),norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const pt=(a,b)=>a.localeCompare(b,'pt'),T=ACERVO.textos,temas=[...new Set(T.flatMap(t=>t.temas))].sort(pt),autores=ACERVO.autores.filter(a=>T.some(t=>t.autor===a.id));
  const ORD=[['titulo','título'],['autor','autor'],['tema','tema'],['ano','ano']];
  const e={q:P.get('q')||'',autor:P.get('autor')||'',tema:P.get('tema')||'',por:ORD.some(o=>o[0]===P.get('por'))?P.get('por'):'titulo'};
  // artigos iniciais não contam na ordem alfabética, como nos índices impressos
  const chave=s=>norm(s).replace(/^(le|la|les|l['’]|o|a|os|as|un|une|um|uma|the|der|die|das|el|los|las)[\s]+/,'').replace(/^l['’]/,'');
  const palha=new Map(T.map(t=>[t,norm([t.titulo,nomeAutor(t),t.obra,t.ano,t.temas.join(' '),t.motivos.join(' '),lingua[t.idioma]||t.idioma].join(' '))]));
  id('ordem').append(...ORD.map(([k,r])=>$('button',{type:'button','data-por':k},r)));
  id('autor').append($('option',{value:''},'todos'),...autores.sort((a,b)=>pt(a.nome,b.nome)).map(a=>$('option',{value:a.id},a.nome)));
  id('tema').append($('option',{value:''},'todos'),...temas.map(t=>$('option',{value:t},t)));
  const linha=t=>$('details',{id:t.id},$('summary',{class:'pont'},pont($('b',{lang:t.idioma},t.titulo),$('span',{},e.por==='autor'?(t.ano||''):nomeAutor(t)+(t.ano&&e.por!=='ano'?', '+t.ano:'')))),
    $('div',{class:'ficha'},$('blockquote',{lang:t.idioma},t.versos?t.inicio.map(v=>$('span',{},v)):$('span',{},abertura(t,220))),
      $('div',{class:'dados'},$('p',{class:'ler'},t.leitor?[$('a',{href:t.leitor},'Ler na página'),' / ',$('a',{href:t.livro},'Abrir o livro')]:'Leitor em preparo'),
        $('p',{},$('i',{lang:t.idioma},t.obra),`. ${t.extensao==='integral'?'Texto integral':'Trecho'}, em ${lingua[t.idioma]||t.idioma}.`),
        $('p',{class:'temas'},t.temas.flatMap((x,i)=>[i?', ':'',$('button',{type:'button','data-tema':x},x)])),
        t.link?$('p',{},$('a',{href:t.link,rel:'noopener'},'Ver a fonte')):null)));
  const mostrar=()=>{
    const ps=norm(e.q).split(/\s+/).filter(Boolean),A=T.filter(t=>(!e.autor||t.autor===e.autor)&&(!e.tema||t.temas.includes(e.tema))&&ps.every(p=>palha.get(t).includes(p)));
    const g=new Map(),poe=(k,t)=>g.has(k)?g.get(k).push(t):g.set(k,[t]);
    for(const t of[...A].sort((a,b)=>e.por==='ano'?(a.ano||9e3)-(b.ano||9e3):pt(chave(a.titulo),chave(b.titulo)))){
      if(e.por==='titulo')poe(chave(t.titulo)[0].toUpperCase(),t);else if(e.por==='autor')poe(nomeAutor(t),t);else if(e.por==='ano')poe(String(t.ano||'Sem data'),t);
      else for(const x of t.temas)if(!e.tema||x===e.tema)poe(x,t)}
    const ks=[...g.keys()];if(e.por==='autor'||e.por==='tema')ks.sort(pt);
    id('saida').replaceChildren(...(ks.length?ks.map(k=>$('section',{class:'grupo'+(e.por==='titulo'?'':' largo')},$('h2',{},k),$('div',{},g.get(k).map(linha)))):[$('p',{class:'vazio'},'Nada com esses termos.')]));
    id('conta').textContent=A.length===T.length?plural(T.length,'texto'):`${A.length} de ${plural(T.length,'texto')}`;
    id('limpar').hidden=!(e.q||e.autor||e.tema);
    for(const b of id('ordem').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.por===e.por);
    if(document.activeElement!==id('q'))id('q').value=e.q;id('autor').value=e.autor;id('tema').value=e.tema;
    // a estante rareia conforme a busca estreita
    document.querySelector('.estante canvas').dataset.densidade=(.12+.88*A.length/T.length).toFixed(2);dispatchEvent(new Event('pontos'));
    const u=new URLSearchParams(Object.entries(e).filter(([k,v])=>v&&!(k==='por'&&v==='titulo')));try{history.replaceState(null,'',location.pathname+(u.size?'?'+u:'')+location.hash)}catch{}
  };
  id('q').addEventListener('input',v=>{e.q=v.target.value;mostrar()});
  for(const k of['autor','tema'])id(k).addEventListener('change',v=>{e[k]=v.target.value;mostrar()});
  id('f').addEventListener('submit',v=>v.preventDefault());
  id('limpar').addEventListener('click',()=>{e.q=e.autor=e.tema='';id('q').value='';mostrar();id('q').focus()});
  document.addEventListener('click',v=>{const o=v.target.closest('[data-por]'),t=v.target.closest('[data-tema]');if(o){e.por=o.dataset.por;mostrar()}if(t){e.tema=t.dataset.tema;mostrar();scrollTo(0,0)}});
  mostrar();
  const abrir=()=>{const d=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(d?.tagName==='DETAILS'){d.open=true;d.scrollIntoView({block:'center'})}};abrir();addEventListener('hashchange',abrir);
}
