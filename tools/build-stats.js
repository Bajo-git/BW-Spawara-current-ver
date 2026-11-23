// Builds data/stats.json (item stats for the preview card and Porównaj) from the Bloodwars Build Planner's
// embedded database (<script id="bwdata"> in the planner page, saved as JSON) and data/r21.json.
// usage: node tools/build-stats.js path/to/bwdata.json
// Output: t (stat templates), it (bases), af (affixes), m (per sheet: app name -> database ids).
const fs = require('fs'), path = require('path');
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const R = require(path.join(__dirname, '..', 'data', 'r21.json'));
const norm = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
function inflect(n, g) {
  if (!n || /\s/.test(n)) return n; let stem, soft = false;
  if (/[kg]ie$/.test(n)) stem = n.slice(0, -2); else if (/i[ae]$/.test(n)) { stem = n.slice(0, -1); soft = true; }
  else if (/[kg]i$/.test(n)) stem = n.slice(0, -1); else if (/i$/.test(n)) { stem = n; soft = true; }
  else if (/[yae]$/.test(n)) stem = n.slice(0, -1); else return n;
  if (soft) return g === 'm' ? stem : g === 'f' ? stem + 'a' : stem + 'e';
  const kg = /[kg]$/.test(stem); return g === 'm' ? stem + (kg ? 'i' : 'y') : g === 'f' ? stem + 'a' : stem + (kg ? 'ie' : 'e');
}
const SLOTS = { 'Głowa': ['Hełm'], 'Klata': ['Zbroja'], 'Spodnie': ['Spodnie'], 'Pierścienie': ['Pierścień'], 'Amulety': ['Amulet'],
  'Biała 1h': ['Broń biała jednoręczna'], 'Biała 2h': ['Broń biała dwuręczna'],
  'Dystansowa': ['Broń dystansowa dwuręczna (lekka)', 'Broń dystansowa dwuręczna (ciężka)'],
  'Palna 1h': ['Broń palna jednoręczna'], 'Palna 2h': ['Broń palna dwuręczna'] };
// app spellings that differ from the game's: the sheet's typo and abbreviations
const BASE_ALIAS = { shurek: 'shuriken', 'karabin m.': 'karabin mysliwski', 'polautomat s.': 'polautomat snajperski', 'karabin s.': 'karabin snajperski', 'miotacz p.': 'miotacz plomieni' };
const AFF_ALIAS = { utwardzony: 'utwardzany' };
const trim = a => { a = a.slice(); while (a.length && (a[a.length - 1] == null || a[a.length - 1] === 0)) a.pop(); return a; };
const used = new Set(), usedA = new Set();
const m = Object.values(R).map(sh => {
  const slots = SLOTS[sh.name], items = D.items.filter(i => slots.includes(i.s));
  for (const it of items) { const w = (it.b['6']?.[4] || '').split(' ')[0]; it.gender = w === 'Dobra' ? 'f' : w === 'Dobre' ? 'n' : 'm'; }
  const B = sh.tables.base.parts.map(p => { const q = BASE_ALIAS[p] || p; const it = items.find(i => norm(i.n) === q); if (!it) throw 'base ' + p; used.add(it.id); return it.id; });
  const aff = (tk, k) => sh.tables[tk] ? sh.tables[tk].parts.map(p0 => {
    const p = AFF_ALIAS[p0] || p0, o = {};
    for (const s of slots) { const a = D.affixes.find(a => a.s === s && a.k === k && (norm(a.n) === p || norm(inflect(a.n, 'm')) === p)); if (a) { o[slots.indexOf(s)] = a.id; usedA.add(a.id); } }
    if (!Object.keys(o).length) throw tk + ' ' + p; return slots.length === 1 ? o[0] : [o[0] ?? null, o[1] ?? null];
  }) : null;
  return { B, P: aff('prefix', 'p'), S: aff('suffix', 's'), slots };
});
const it = {}, af = {};
for (const x of D.items) if (used.has(x.id)) {
  const b = {};
  for (const [k, e] of Object.entries(x.b)) { if (k.endsWith('L')) { if (+k.slice(0, -1) < 18) b[k] = trim([e[0], e[1], e[2], e[3]]); } else b[k] = trim([e[0], e[1], e[2], e[3], e[5]]); }
  it[x.id] = { n: x.n, s: x.s, w: x.k === 'weapon' ? 1 : 0, g: x.gender, b };
}
for (const a of D.affixes) if (usedA.has(a.id)) af[a.id] = { n: a.n, k: a.k, s: a.s, c: a.c.map(c => c ? trim([c[3].map(f => trim([f[0], f[1], f[2], f[3] ? 1 : 0])), c[4]]) : null) };
const out = { t: D.t, ra: D.ra, it, af, m: m.map(({ B, P, S, slots }) => ({ B, P, S, two: slots.length > 1 ? 1 : 0 })) };
const file = path.join(__dirname, '..', 'data', 'stats.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log('bases', Object.keys(it).length, 'affixes', Object.keys(af).length, 'bytes', fs.statSync(file).size);
