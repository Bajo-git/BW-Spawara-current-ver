// The single combine from two own items is always offered. Case from the user: target pajęczy · dowolna
// baza · celności with pajęcza apaszka celności and tytanowy łańcuch celności in the inventory; every mode
// missed apaszka + łańcuch = pajęczy krawat celności. Najszybsza must show it first, the others offer it,
// the swap buttons work and the pair saves as a plan.
// usage: node tests/pair.js index.html
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 1000 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await pg.goto('file://' + path.resolve(process.argv[2])); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  await pg.fill('#pasteBox', fs.readFileSync(path.join(__dirname, 'fixtures', 'zbrojownia-kaliguli.txt'), 'utf8') + '\nPajęcza Apaszka Celności\nTytanowy Łańcuch Celności');
  await pg.click('#pasteGo'); await pg.click('#pasteReplace');
  const base = await pg.evaluate(() => localStorage.getItem('bw-forge-v2'));
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  const run = async (mode, b0) => {
    await pg.evaluate(([b0, mode]) => { const s = JSON.parse(b0); Object.assign(s, { cat: 4, view: 'find', mode, deep: false }); s['Amulety'].target = { p: 'pajeczy', b: '*', s: 'celnosci', l: '0' }; localStorage.setItem('bw-forge-v2', JSON.stringify(s)); }, [b0 || base, mode]);
    await pg.reload(); await pg.click('#findBtn'); await pg.waitForFunction(() => !document.querySelector('#result .searching'), null, { timeout: 180000 });
    return (await pg.innerText('#result')).replace(/\s+/g, ' ');
  };
  const PAIR = /pajeczy\S* apaszka\S* celnosci\S* \+ tytanowy\S* lancuch\S* celnosci\S* daje pajeczy\S* krawat/;
  let t = await run('fast');
  ok(/^1 połączenie do pajeczy\S* krawat/.test(t) && PAIR.test(t), 'Najszybsza: the pair is the route');
  await pg.click('#pairSwap'); t = (await pg.innerText('#result')).replace(/\s+/g, ' ');
  ok(/Jest prostsza ścieżka/.test(t), 'Najszybsza: switch to the searched route and back is offered');
  for (const mode of ['optimal', 'cheap']) {
    t = await run(mode);
    ok(/Jest prostsza ścieżka/.test(t) && PAIR.test(t), `${mode}: the pair is offered`);
    await pg.click('#pairSwap'); t = (await pg.innerText('#result')).replace(/\s+/g, ' ');
    ok(/^1 połączenie do pajeczy\S* krawat/.test(t), `${mode}: Pokaż ją shows it`);
  }
  await pg.click('#lockPlan'); await pg.waitForTimeout(200);
  const plans = await pg.evaluate(() => JSON.parse(localStorage.getItem('bw-forge-v2'))['Amulety'].plans);
  ok(plans.length === 1 && plans[0].steps === 1, 'the pair saves as a 1-step plan');
  // not offered when the search already found a single combine from own items (target krawat)
  await pg.evaluate(b0 => { const s = JSON.parse(b0); Object.assign(s, { cat: 4, view: 'find', mode: 'fast' }); s['Amulety'].target = { p: 'pajeczy', b: 'krawat', s: 'celnosci', l: '0' }; localStorage.setItem('bw-forge-v2', JSON.stringify(s)); }, base);
  await pg.reload(); await pg.click('#findBtn'); await pg.waitForFunction(() => !document.querySelector('#result .searching'), null, { timeout: 180000 });
  ok(!(await pg.$('.altbox.pair')), 'no extra box when the search found the single combine itself');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? `${bad} failed` : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
