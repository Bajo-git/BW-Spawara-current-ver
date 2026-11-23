process.env.BWDATA=process.env.BWDATA||'/home/claude/work/preview/bwdata.json';
const {parse,compute,D,inflect}=require('./stats.js');const fs=require('fs');
const names=JSON.parse(fs.readFileSync('preview/names.json'));
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase().trim();
const sheetItems=names.filter(n=>{try{const st=parse(n);return D.items.find(i=>i.id===st.item).s==='Amulet'}catch(e){return false}});
function pack(st){const c=compute(st);
  const g={base:[],p:[],s:[],set:[]};for(const l of c.lines)(l.set?g.set:g[l.src]).push(l.text);
  return {q:c.quality,head:c.head.map(h=>({k:h.k,v:h.v,b:h.b??null})),base:g.base,p:g.p,s:g.s,set:g.set,req:c.req};}
function entry(full,known){const st=parse(full);const c=compute(st);
  const e={id:norm(full).replace(/[^a-z0-9]+/g,'-'),full,leg:c.leg||!!st.leg,pre:c.prefix,base:c.base,suf:c.suffix,cat:c.cat,known:known?st.cls:null};
  if(known)e.at={[st.cls]:pack(st)};else{e.at={};for(let k=0;k<30;k++)e.at[k]=pack({...st,cls:k});}
  e.app={p:norm(inflect(c.prefix,'m')),b:norm(c.base),s:norm(c.suffix)};e.legMax=e.leg;return e;}
// ascii (from app) -> full name using the item's own gender inflection
function fromAscii(a){const leg=/^LEGENDARNY/.test(a);const w=a.replace(/^LEGENDARNY/,'').trim();
  const owned=sheetItems.find(n=>{const st=parse(n);const c=compute(st);return (c.leg===leg||!!st.leg===leg)&&norm([inflect(c.prefix,'m'),c.base,c.suffix].filter(Boolean).join(' '))===w;});
  if(owned)return {full:owned,known:true};
  // build a name: try every prefix/base/suffix combo for amulets
  for(const it of D.items.filter(i=>i.s==='Amulet'))for(const p of D.affixes.filter(x=>x.s==='Amulet'&&x.k==='p'))for(const s of D.affixes.filter(x=>x.s==='Amulet'&&x.k==='s')){
    const st={item:it.id,cls:0,leg,p:p.id,s:s.id};const c=compute(st);
    if(norm([inflect(c.prefix,'m'),c.base,c.suffix].join(' '))===w)return {full:(leg?'Legendarny ':'')+[c.prefix,c.base,c.suffix].join(' '),known:false};}
  throw 'unmapped '+a;}
const steps=JSON.parse(process.argv[2]);
const inv=sheetItems.slice(0,9).map(n=>entry(n,true));
const out={inv,steps:steps.map(s=>s.map(a=>{const r=fromAscii(a);return entry(r.full,r.known).id;})),pool:{}};
for(const s of steps)for(const a of s){const r=fromAscii(a);const e=entry(r.full,r.known);out.pool[e.id]=e;}
for(const e of inv)out.pool[e.id]=e;out.inv=inv.map(e=>e.id);
fs.writeFileSync('preview/mock.json',JSON.stringify(out));console.log(Object.keys(out.pool).length,'items',fs.statSync('preview/mock.json').size,'bytes');
console.log(out.inv,out.steps);
