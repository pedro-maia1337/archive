// Comum às telas: barra, modos (as mesmas chaves do leitor), letras que flutuam, ajudantes.
const $=(t,a={},...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a))v===true?e.setAttribute(k,''):v===false||v==null||e.setAttribute(k,v);e.append(...f.flat().filter(x=>x!=null));return e};
const AUTOR=Object.fromEntries(ACERVO.autores.map(a=>[a.id,a])),TEXTO=Object.fromEntries(ACERVO.textos.map(t=>[t.id,t]));
const nomeAutor=t=>AUTOR[t.autor]?.nome||t.autor,lingua={pt:'português',fr:'francês',en:'inglês',es:'espanhol',de:'alemão',it:'italiano',ru:'russo'};
const pont=(...x)=>{const u=x.pop();return[...x,$('span',{class:'fio','aria-hidden':'true'}),u]};
const plural=(n,s,p=s+'s')=>n+' '+(n===1?s:p);
// verso ou primeira frase, sem cortar palavra
const abertura=(t,max=110)=>{const s=t.inicio[0];if(s.length<=max)return s;const c=s.slice(0,max),f=c.search(/[.?!](?=[^.?!]*$)/);return f>40?c.slice(0,f+1):c.replace(/[\s,;:]*\s\S*$/,'')+' …'};
// rota de cada texto: leitor, se já existe; senão a ficha no índice
const rota=t=>t.leitor||'indice.html#'+t.id;

{
  const raiz=document.documentElement,g=(k,v)=>{try{if(v===undefined)return localStorage.getItem('leitor.'+k);localStorage.setItem('leitor.'+k,v)}catch{return null}};
  const pag=document.body.dataset.tela,atual=(p)=>pag===p?'page':null;
  document.querySelector('.barra').append(
    $('nav',{class:'links','aria-label':'Principal'},$('a',{href:'../leitor/leitor.html'},'Leitura'),$('a',{href:'autores.html','aria-current':atual('autores')||(pag==='autor'?'true':null)},'Autores'),$('a',{href:'temas.html','aria-current':atual('temas')},'Temas'),$('a',{href:'indice.html','aria-current':atual('indice')},'Índice')),
    $('a',{class:'marca',href:'inicio.html','aria-current':atual('inicio')},'Acervo literário.'),
    $('div',{class:'controles'},...[['menor','A−','Diminuir o texto'],['maior','A+','Aumentar o texto'],['texto','Só texto'],['noite','Noite']].map(([a,r,l])=>$('button',{type:'button','data-acao':a,'aria-label':l},r))));
  for(const h of document.querySelectorAll('[data-deriva]')){let n=0;const t=h.textContent,d=$('span',{'aria-hidden':'true'});t.split(' ').forEach((p,k)=>{if(k)d.append(' ');d.append($('span',{class:'pal'},[...p].map(c=>$('i',{style:'--i:'+n++},c))))});
    h.setAttribute('aria-label',t);h.replaceChildren(d)}
  const aplicar=()=>{const noite=g('noite')==='1',texto=g('texto')==='1';
    noite?raiz.dataset.modo='noite':delete raiz.dataset.modo;document.body.classList.toggle('so-texto',texto);raiz.style.setProperty('--escala',+(g('escala')||1));
    document.querySelector('[data-acao=noite]').setAttribute('aria-pressed',noite);document.querySelector('[data-acao=texto]').setAttribute('aria-pressed',texto);
    dispatchEvent(new Event('pontos'));dispatchEvent(new Event('modo'))};
  document.addEventListener('click',e=>{const a=e.target.closest('[data-acao]')?.dataset.acao;if(!a)return;
    if(a==='maior'||a==='menor')g('escala',Math.min(1.5,Math.max(.85,+(g('escala')||1)+(a==='maior'?.1:-.1))).toFixed(2));else g(a,g(a)==='1'?'0':'1');aplicar()});
  aplicar();
}
