const D=require(process.argv[2]), R=require(process.argv[3]);
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ł/g,'l').replace(/Ł/g,'L').toLowerCase().trim();
const SLOT={"Głowa":["Hełm"],"Klata":["Zbroja"],"Spodnie":["Spodnie"],"Pierścienie":["Pierścień"],"Amulety":["Amulet"],"Biała 1h":["Broń biała jednoręczna"],"Biała 2h":["Broń biała dwuręczna"],"Dystansowa":["Broń dystansowa dwuręczna (lekka)","Broń dystansowa dwuręczna (ciężka)"],"Palna 1h":["Broń palna jednoręczna"],"Palna 2h":["Broń palna dwuręczna"]};
// inflect masc DB prefix names to compare with r21 (which uses the sheet's own gender)
const stem=n=>norm(n).replace(/(y|i|a|e|ie)$/,'');
const miss=[];let ok=0;
for(const k of Object.keys(R)){const sh=R[k];const slots=SLOT[sh.name];
  const items=D.items.filter(i=>slots.includes(i.s));
  for(const p of sh.tables.base.parts){const hit=items.find(i=>norm(i.n)===p)||items.find(i=>norm(i.n).startsWith(p.replace(/\.$/,'').split(' ')[0])&&(p.split(' ')[1]||'').replace('.','')===(norm(i.n).split(' ')[1]||'').slice(0,(p.split(' ')[1]||'').replace('.','').length));
    hit?ok++:miss.push(sh.name+" base "+p);}
  for(const [tk,kk] of [["prefix","p"],["suffix","s"]]){const t=sh.tables[tk];if(!t)continue;
    const affs=D.affixes.filter(a=>slots.includes(a.s)&&a.k===kk);
    for(const p of t.parts){const hit=affs.find(a=>norm(a.n)===p)||(kk==="p"&&affs.find(a=>stem(a.n)===stem(p)));
      hit?ok++:miss.push(sh.name+" "+tk+" "+p);}
    const names=new Set(t.parts.map(p=>p));const extra=affs.filter(a=>!t.parts.some(p=>norm(a.n)===p||(kk==="p"&&stem(a.n)===stem(p))));
    if(extra.length)console.log("DB-only",sh.name,tk,extra.map(a=>a.n).join(", "));
  }}
console.log("matched",ok,"missing",miss.length);console.log(miss.join("\n"));
