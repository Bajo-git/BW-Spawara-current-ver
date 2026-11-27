// Steps keep the combine window busy: in the game the result stays in the window, so every step after the
// first must use the previous step's result, unless it starts a new chain from two of your own items.
// Checks Przeróbka złomu in every category (default, Tylko duże, both directions) and route steps
// (Najszybsza, Optymalna) on the armoury fixture.
// usage: node tests/chain.js index.html
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 1000 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await pg.goto('file://' + path.resolve(process.argv[2])); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.fill('#pasteBox', fs.readFileSync(path.join(__dirname, 'fixtures', 'zbrojownia-kaliguli.txt'), 'utf8'));
  await pg.click('#pasteGo'); await pg.click('#pasteReplace');
  const base = await pg.evaluate(() => localStorage.getItem('bw-forge-v2'));
  // a step list read from the page: per step, the step numbers its ingredients come from
  const read = () => pg.$$eval('#result ol.steps', ols => ols.map(ol => [...ol.children].map(li => [...li.querySelectorAll('.combo > div:not(.plus):not(.arrow)')].slice(0, 2).map(d => { const m = d.textContent.match(/z kroku (\d+)/); return m ? +m[1] : 0; }))));
  const check = lists => { let n = 0, bad = 0; for (const L of lists) L.forEach((refs, i) => { n++; if (i && !refs.includes(i) && refs.some(Boolean)) bad++; }); return { n, bad }; };
  let total = 0, broken = 0;
  for (let cat = 0; cat < 10; cat++) for (const opt of [{}, { trashBig: true }, { trashDir: 'p' }, { trashDir: 's' }]) {
    await pg.evaluate(([b0, cat, opt]) => { const s = JSON.parse(b0); Object.assign(s, { cat, view: 'trash', trashBig: false, trashDir: '' }, opt); localStorage.setItem('bw-forge-v2', JSON.stringify(s)); }, [base, cat, opt]);
    await pg.reload(); await pg.click('#trashBtn'); await pg.waitForTimeout(150);
    const r = check(await read()); total += r.n; broken += r.bad;
    if (r.bad) console.log('trash', cat, JSON.stringify(opt), 'broken', r.bad);
  }
  console.log(`Przeróbka złomu: ${total} steps, ${broken} break the chain`);
  let rt = 0, rb = 0;
  for (const mode of ['fast', 'optimal']) {
    await pg.evaluate(([b0, mode]) => { const s = JSON.parse(b0); Object.assign(s, { cat: 1, view: 'find', mode, deep: false }); s['Klata'].target = { p: 'elfi', b: 'kolczuga', s: 'kaliguli', l: false }; localStorage.setItem('bw-forge-v2', JSON.stringify(s)); }, [base, mode]);
    await pg.reload(); await pg.click('#findBtn');
    await pg.waitForFunction(() => !document.querySelector('#result .searching'), null, { timeout: 180000 });
    const r = check(await read()); rt += r.n; rb += r.bad;
  }
  console.log(`routes: ${rt} steps, ${rb} break the chain`);
  console.log('errors', errs); await b.close(); process.exit(broken || rb || errs.length || !total || !rt ? 1 : 0);
})();
