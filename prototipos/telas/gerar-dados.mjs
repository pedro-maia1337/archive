// Lê conteudo/ e BUSCAR.md e escreve comum/dados.js. Uso: node gerar-dados.mjs
// Nenhum texto literário é digitado aqui: tudo vem dos arquivos.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const aqui=path.dirname(fileURLToPath(import.meta.url)),R=path.join(aqui,'../../'),C=R+'conteudo/';
const ler=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const ficha=t=>{const m=t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);if(!m)return null;const o={};for(const l of m[1].split('\n')){const k=l.match(/^(\w+):\s*(.*)$/);if(!k)continue;let v=k[2].trim();
  if(/^["[]/.test(v)){try{v=JSON.parse(v)}catch{v=v.replace(/^"|"$/g,'')}}else{v=v.replace(/\s+#.*$/,'');v=v==='true'?true:v==='false'?false:v==='null'||v===''?null:/^-?\d+$/.test(v)?+v:v}o[k[1]]=v}return{o,corpo:m[2]}};
const LEITOR={'le-bateau-ivre':['../leitor/leitor.html','../leitor/livro.html']};

// Imagens: a palavra, em cada idioma do acervo. \p{L} evita pegar pedaço de palavra.
const IMAGENS={
  mar:['mar(?:es)?','mers?','seas?','mare'],
  noite:['noites?','nuits?','nights?','noches?','notte'],
  janela:['janelas?','fen[êe]tres?','windows?','ventanas?'],
  flor:['flor(?:es)?','fleurs?','flowers?','fior[ei]'],
  olhos:['olhos','yeux','œil','eyes?','ojos?','occhi[o]?'],
  horas:['rel[óo]gios?','p[êe]ndulas?','horas?','horloges?','heures?','clocks?','hours?'],
  barco:['barcos?','navios?','naus?','bateaux?','navires?','ships?','boats?']};
const B='(?<![\\p{L}-])',F='(?![\\p{L}])';

const textos=[],conc=Object.fromEntries(Object.keys(IMAGENS).map(k=>[k,[]]));
for(const a of fs.readdirSync(C+'textos'))for(const f of fs.readdirSync(C+'textos/'+a).filter(f=>f.endsWith('.md')).sort()){
  const r=ficha(ler(`${C}textos/${a}/${f}`));if(!r||!r.o.titulo)continue;const{o,corpo}=r,id=f.slice(0,-3);
  if(!o.conferido||o.direitos==='protegido')continue;  // só entra o que foi conferido com a fonte e pode ser publicado
  const orig=(corpo.match(/## Original\n([\s\S]*?)(?=\n## Tradução|$)/)?.[1]||'').trim();
  const linhas=orig.split('\n').map(l=>l.replace(/\s+$/,'')).filter(l=>l.trim()),verso=o.tipo!=='trecho';
  const estrofes=orig.split(/\n\s*\n/).map(e=>e.split('\n'));
  textos.push({id,autor:a,titulo:o.titulo,obra:o.obra||'',ano:o.ano,idioma:o.idioma,tipo:o.tipo,extensao:o.extensao,temas:o.temas||[],motivos:o.motivos||[],tom:o.tom||'',fonte:o.fonte||'',link:o.link||'',
    inicio:verso?estrofes[0]:[linhas[0]],versos:verso?linhas.length:0,leitor:LEITOR[id]?.[0]||'',livro:LEITOR[id]?.[1]||'',
    ...(id==='le-bateau-ivre'?{estrofes:estrofes.map(e=>e[0]),epigrafe:estrofes[5]}:{})});
  for(const[k,ps]of Object.entries(IMAGENS)){const re=new RegExp(`${B}(?:${ps.join('|')})${F}`,'giu');
    linhas.forEach((l,i)=>{for(const m of l.matchAll(re)){let e=l.slice(0,m.index),d=l.slice(m.index+m[0].length);
      {if(e.length>44)e='… '+e.slice(-44).replace(/^\S*\s/,'');if(d.length>(verso?56:45))d=d.slice(0,verso?56:45).replace(/\s\S*$/,'')+' …'}
      conc[k].push([e,m[0],d,id,verso?i+1:0])}})}
}
const autores=fs.readdirSync(C+'autores').filter(f=>f.endsWith('.md')).map(f=>{const{o,corpo}=ficha(ler(C+'autores/'+f));return{id:f.slice(0,-3),nome:o.nome,nascimento:o.nascimento||'',morte:o.morte||'',pais:o.pais||'',movimento:o.movimento||'',heteronimo:o.heteronimo_de||'',link:o.link||'',bio:corpo.trim()}}).filter(a=>textos.some(t=>t.autor===a.id)); // sem texto conferido, o autor segue em "em preparo"

// Autores previstos: só os nomes de BUSCAR.md, na ordem e nos grupos de lá
const bus=ler(R+'BUSCAR.md'),sec=bus.match(/## Autores\n([\s\S]*?)\n## /)[1],lista=s=>s.replace(/\s+/g,' ').replace(/ e heterônimos/,'').split(/,\s*/).map(x=>x.trim()).filter(Boolean);
const g={};for(const k of['Brasil','Portugal','Outros'])g[k]=lista(sec.match(new RegExp(`- ${k}: ([\\s\\S]*?)(?=\\n- |\\n\\n|$)`))[1]);
g.Trecho=lista(sec.match(/\*\*Trecho curto[\s\S]*?\n- ([\s\S]*?)$/)[1]);

fs.writeFileSync(path.join(aqui,'comum/dados.js'),'// Gerado por gerar-dados.mjs a partir de conteudo/ e BUSCAR.md. Não editar à mão.\nconst ACERVO='+JSON.stringify({textos,autores,previstos:g,concordancia:conc},null,1)+';\n');
console.log(textos.length,'textos,',autores.length,'autores;',Object.entries(conc).map(([k,v])=>k+' '+v.length).join(', '));
for(const[k,v]of Object.entries(conc))for(const l of v.slice(0,40))console.log(k.padEnd(8),l[3].slice(0,16).padEnd(17),l[4],(l[0].slice(-40)+'['+l[1]+']'+l[2].slice(0,40)));
console.log(g);
