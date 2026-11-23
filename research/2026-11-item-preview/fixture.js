const {parse,compute}=require('./stats.js');
const txt=require('fs').readFileSync(process.argv[2],'utf8').split('\n');
let ok=0,bad=[];const names=[];
for(let i=2;i<txt.length;i++)if(/^SPRZEDAJ/.test(txt[i])){names.push(txt[i-2].replace(/^Wartość.*$/,'').trim());}
for(const n of names){try{compute(parse(n));ok++;}catch(e){bad.push(n+' :: '+e);}}
console.log('items',names.length,'ok',ok);console.log(bad.join('\n'));
require('fs').writeFileSync(process.argv[3],JSON.stringify(names));
