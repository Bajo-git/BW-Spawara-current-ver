const D=require(process.env.BWDATA||process.argv[2]); const L=+(process.env.BWLVL||process.argv[3])||80;
const T=D.t, ITEMS=D.items, RA=D.ra;
const TIERS=['Zwykły','Dobry','Doskonały','Epicki','Starożytny'];
for(const it of ITEMS){const w=(it.b['6']?.[4]||'').split(' ')[0];it.gender=w==='Dobra'?'f':w==='Dobre'?'n':'m';}
function inflect(n,g){if(!n||/\s/.test(n))return n;let stem,soft=false;
 if(/[kg]ie$/.test(n))stem=n.slice(0,-2);else if(/i[ae]$/.test(n)){stem=n.slice(0,-1);soft=true;}
 else if(/[kg]i$/.test(n))stem=n.slice(0,-1);else if(/i$/.test(n)){stem=n;soft=true;}
 else if(/[yae]$/.test(n))stem=n.slice(0,-1);else return n;
 if(soft)return g==='m'?stem:g==='f'?stem+'a':stem+'e';const kg=/[kg]$/.test(stem);
 return g==='m'?stem+(kg?'i':'y'):g==='f'?stem+'a':stem+(kg?'ie':'e');}
const LOC={defFlat:'obrona przedmiotu {}',defPct:'obrona przedmiotu {} %',defLvl:'obrona przedmiotu zwiększona o {} na każde {} poziomy postaci',dmg:'obrażenia broni {}',dmgMin:'obrażenia minimalne {}',dmgMax:'obrażenia maksymalne {}',dmgLvl:'obrażenia zwiększone o {} na każde {} poziomy postaci'};
const LOCAL=new Set(Object.values(LOC));const ATT='ilość ataków na rundę: {}';
const LVL_RE=/\{\} na każde \{\} poziom\S* postaci/;
const low=s=>s.toLowerCase();
function parse(full){let w=full.replace(/\s*\(\+(\d)\)\s*$/,'');const plus=+(full.match(/\(\+(\d)\)/)||[0,0])[1];
 let leg=false;if(/^Legendarn\S+ /.test(w)){leg=true;w=w.replace(/^\S+ /,'');}
 let tier=0;const tw=['Dobr','Doskonał','Epick','Starożytn'];const m=w.match(/^(\S+) /);
 if(m){const i=tw.findIndex(t=>m[1].startsWith(t));if(i>=0){tier=i+1;w=w.slice(m[0].length);}}
 // find base
 let best=null;for(const it of ITEMS){const i=low(w).indexOf(low(it.n));if(i>=0&&(!best||it.n.length>best.it.n.length))best={it,i};}
 const it=best.it;const pre=w.slice(0,best.i).trim(), suf=w.slice(best.i+it.n.length).trim();
 const p=pre?D.affixes.find(a=>a.s===it.s&&a.k==='p'&&low(inflect(a.n,it.gender))===low(pre)):null;
 const s=suf?D.affixes.find(a=>a.s===it.s&&a.k==='s'&&low(a.n)===low(suf)):null;
 if(pre&&!p)throw 'no prefix '+pre+' in '+full; if(suf&&!s)throw 'no suffix '+suf+' in '+full;
 return {item:it.id,cls:tier*6+plus,leg,p:p?.id,s:s?.id};}
const fmt=(t,v)=>{let i=0;return t.replace(/\{\}/g,()=>{const x=v[i++];return x==null?'':x;});};
const sgn=v=>v>0?'+'+v:String(v);
function compute(st,Lv=L){const it=ITEMS.find(i=>i.id===st.item);const cls=st.cls,leg=!!st.leg&&cls<18;
 const e=it.b[cls+(leg?'L':'')]||it.b[String(cls)];let [dmin,dmax,def,feats]=e;const lines=[];
 for(const f of feats)lines.push({t:T[f[0]],v:f.slice(1),src:'base',set:false});
 const affs={};for(const [k,id] of [['p',st.p],['s',st.s]]){const a=D.affixes.find(x=>x.id===id);if(!a)continue;affs[k]=a;const c=a.c[cls];if(!c)continue;
  for(const f of c[3])lines.push({t:T[f[0]],v:[f[1],f[2]].filter(x=>x!=null),src:k,set:!!f[3]});}
 const fl=(t,src)=>lines.filter(l=>l.t===t&&!l.set&&(src?src(l):true));
 const lvlAdj=l=>l.v[0]*(Math.floor(Lv/l.v[1])-Math.floor(80/l.v[1]));const lvlVal=l=>l.v[0]*Math.floor(Lv/l.v[1]);const isAff=l=>l.src!=='base';
 const base={def,dmin,dmax};
 if(def!=null){def+=fl(LOC.defLvl,l=>!isAff(l)).reduce((s,l)=>s+lvlAdj(l),0);const pct=fl(LOC.defPct,isAff).reduce((s,l)=>s+l.v[0],0);
  const flat=fl(LOC.defFlat,isAff).reduce((s,l)=>s+l.v[0],0)+fl(LOC.defLvl,isAff).reduce((s,l)=>s+lvlVal(l),0);def=Math.ceil(def*(100+pct)/100-1e-9)+flat;}
 if(dmin!=null){const baseAdj=fl(LOC.dmgLvl,l=>!isAff(l)).reduce((s,l)=>s+lvlAdj(l),0);
  const both=baseAdj+fl(LOC.dmg,isAff).reduce((s,l)=>s+l.v[0],0)+fl(LOC.dmgLvl,isAff).reduce((s,l)=>s+lvlVal(l),0);
  dmax=dmax+both+fl(LOC.dmgMax,isAff).reduce((s,l)=>s+l.v[0],0);dmin=Math.min(dmin+both+fl(LOC.dmgMin,isAff).reduce((s,l)=>s+l.v[0],0),dmax);}
 const attacks=it.k==='weapon'?Math.max(1,lines.filter(l=>l.t===ATT&&!l.set).reduce((s,l)=>s+l.v[0],0)):null;
 // requirements
 const b=it.b[String(cls)];const req={};for(const [i,v] of b[5]||[])req[RA[i]]=(req[RA[i]]||0)+v;
 for(const a of Object.values(affs)){const c=a.c[cls];if(c)for(const [i,v] of c[4]||[])req[RA[i]]=(req[RA[i]]||0)+v;}
 for(const k of Object.keys(req)){req[k]=Math.max(0,req[k]);if(leg)req[k]=Math.ceil(req[k]*0.8-1e-9);if(!req[k])delete req[k];}
 const out=lines.filter(l=>!LOCAL.has(l.t)&&l.t!==ATT).map(l=>{let text;
   if(LVL_RE.test(l.t)&&l.v.length===2){text=l.t.replace(LVL_RE,'').replace(/\s+$/,'')+' '+sgn(l.v[0]*Math.floor(Lv/l.v[1]))+` (${sgn(l.v[0])} / ${l.v[1]} poz.)`;}
   else text=l.v.length?fmt(l.t,l.v.map((x,i)=>i===0&&typeof x==='number'?sgn(x):x)):l.t;
   return {src:l.src,set:l.set,text:text.replace(/\s+%/,' %')};});
 const head=[];if(def!=null)head.push({k:'Obrona',v:String(def),b:base.def});if(dmin!=null)head.push({k:'Obrażenia',v:`${dmin}–${dmax}`});if(attacks)head.push({k:'Ataki',v:String(attacks)});
 const pn=affs.p?inflect(affs.p.n,it.gender):'';
 return {base:it.n,cat:it.cat,prefix:pn,suffix:affs.s?.n||'',leg,quality:TIERS[Math.floor(cls/6)]+(cls%6?' +'+cls%6:''),cls,head,lines:out,req:Object.entries(req).map(([k,v])=>({k,v})),price:b[6]};}
module.exports={parse,compute,D,inflect};
if(require.main===module){const names=process.argv.slice(4);for(const n of names){const st=parse(n);console.log(n,JSON.stringify(compute(st),null,0));}}
