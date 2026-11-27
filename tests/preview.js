// Item preview card, quality from the paste, łatwość, quality of combine results, Porównaj.
// usage: node tests/preview.js index.html
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [];
  const pg = await b.newPage({ viewport: { width: 1440, height: 950 } });
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await pg.goto('file://' + path.resolve(process.argv[2]));
  await pg.evaluate(() => localStorage.clear()); await pg.reload();
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  await pg.fill('#pasteBox', fs.readFileSync(path.join(__dirname, 'fixtures', 'zbrojownia-kaliguli.txt'), 'utf8'));
  await pg.click('#pasteGo'); await pg.click('#pasteReplace');
  await pg.click('.tabs button >> nth=4'); await pg.waitForTimeout(200); // Amulety
  const store = await pg.evaluate(() => JSON.parse(localStorage.getItem('bw-forge-v2')));
  const am = store['Amulety'].inv, kn = am.reduce((a, x) => a + (x.q || []).length, 0), all = am.reduce((a, x) => a + x.n, 0);
  ok(kn === all, `amulets: quality known for ${kn} of ${all} copies`);
  const pk = am.find(x => x.p === 'przebiegly' && x.b === 'amulet' && x.s === 'wladzy' && x.l);
  ok(pk && pk.q.includes(17), 'Legendarny Doskonały Przebiegły Amulet Władzy (+5) stored as class 17');
  ok(await pg.locator('#invList .qchip').count() > 10, 'quality chips in the inventory');
  // hover card
  const row = pg.locator('#invList .inv-name .item').filter({ hasText: 'przebiegly' }).first();
  await row.hover(); await pg.waitForSelector('.pv:not([hidden]) .icard', { timeout: 2000 });
  const card = await pg.$eval('.pv', e => e.innerText);
  ok(/Przebiegły/.test(card) && /Amulet/.test(card) && /Władzy/.test(card), 'card shows the Polish name');
  ok(/Doskonały \+5/.test(card) && /z wklejki/.test(card), 'card shows the pasted quality');
  ok(/POZIOM \d+/.test(card), 'card shows requirements');
  const lvl = +card.match(/POZIOM (\d+)/)[1];
  await pg.mouse.move(5, 5); await pg.waitForTimeout(400);
  ok(await pg.$eval('.pv', e => e.hidden), 'card hides when the mouse leaves');
  // łatwość
  await pg.fill('#easeIn', '20'); await pg.press('#easeIn', 'Enter'); await pg.locator('#easeIn').blur();
  await row.hover(); await pg.waitForSelector('.pv:not([hidden]) .icard');
  const lvl2 = +(await pg.$eval('.pv', e => e.innerText)).match(/POZIOM (\d+)/)[1];
  ok(lvl2 === Math.ceil(lvl * 0.8 - 1e-9), `łatwość 20%: POZIOM ${lvl} -> ${lvl2}`);
  await pg.mouse.move(5, 5); await pg.waitForTimeout(400);
  // trash upgrade: result quality = worse ingredient, pick changes it
  await pg.click('button.nav[data-view=trash]'); await pg.click('#trashBtn'); await pg.waitForTimeout(300);
  const res = pg.locator('ol.steps li >> nth=0').locator('.combo > div').nth(4).locator('.item');
  await res.click(); await pg.waitForSelector('.pv:not([hidden]) .icard');
  ok(/gorszy składnik/.test(await pg.$eval('.pv', e => e.innerText)), 'combine result offers a quality picker');
  const before = await pg.$eval('.pv .ic-q', e => e.textContent);
  await pg.click('.pv [data-qc]:has-text("Zwykły")'); const after = await pg.$eval('.pv .ic-q', e => e.textContent);
  ok(before !== after && /^Zwykły/.test(after), `picked quality: ${before} -> ${after}`);
  await pg.keyboard.press('Escape');
  // manual plan editable cards: no card
  // route found and saved: picked quality is kept with the plan
  await pg.click('button.nav[data-view=find]'); await pg.waitForTimeout(200);
  // Porównaj
  await pg.click('button.nav[data-view=compare]'); await pg.waitForSelector('.cmpgrid');
  await pg.selectOption('#cmpCat', '4'); await pg.waitForTimeout(100);
  await pg.click('[data-cpick^="B|"] >> nth=3');
  const tbl = await pg.$eval('table.cmpt', e => e.textContent);
  ok(/Statystyka/.test(tbl) && /POZIOM/.test(tbl), 'Porównaj shows a stat table with requirements');
  await pg.selectOption('[data-cf="A|t"]', '4');
  ok(/Starożytny/.test(await pg.$eval('.cmpcol[data-side=A] .ic-q', e => e.textContent)), 'Porównaj: quality set by hand');
  await pg.reload(); await pg.waitForSelector('.cmpgrid');
  ok(/Starożytny/.test(await pg.$eval('.cmpcol[data-side=A] .ic-q', e => e.textContent)), 'Porównaj is remembered');
  const inv2 = await pg.evaluate(() => JSON.parse(localStorage.getItem('bw-forge-v2'))['Amulety'].inv.length);
  ok(inv2 === am.length, 'Porównaj does not touch the inventory');
  // Epicki and Starożytny: silver E and purple S next to the name, tier-coloured chips; Porównaj offers every tier
  await pg.click('button.nav[data-view=find]');
  await pg.fill('#pasteBox', 'Epicka Elfia Kolczuga Kaliguli (+2)\nStarożytna Łuskowa Kolczuga Złodzieja'); await pg.click('#pasteGo'); await pg.click('#pasteAdd');
  await pg.click('.tabs button >> nth=1'); await pg.waitForTimeout(200);
  const ep = pg.locator('#invList li').filter({ hasText: 'kaliguli' }).filter({ has: pg.locator('.tierb') }).first();
  ok(await ep.locator('.tierb.t3').textContent() === 'E' && await ep.locator('.qchip.t3').textContent() === 'Epicki +2', 'Epicki: silver E and chip');
  const an = pg.locator('#invList li').filter({ hasText: 'zlodzieja' }).filter({ has: pg.locator('.tierb.t4') }).first();
  ok(await an.count() === 1 && await an.locator('.qchip.t4').textContent() === 'Starożytny', 'Starożytny: purple S and chip');
  await pg.click('button.nav[data-view=compare]'); await pg.waitForSelector('.cmpgrid');
  if (!(await pg.isChecked('[data-cf="A|l"]'))) await pg.check('[data-cf="A|l"]');
  ok(await pg.locator('[data-cf="A|t"] option').count() === 5, 'Porównaj: legendary keeps all five tiers');
  await pg.selectOption('[data-cf="A|t"]', '4');
  ok(!(await pg.$('.cmpcol[data-side=A] .icard .leg')), 'legendary at Starożytny shows no legendary bonus');
  // Epicki / Starożytny never enter crafting: the same items as ordinary copies combine, as Epicki they don't
  const trashSteps = async text => {
    await pg.evaluate(() => { localStorage.setItem('bw-forge-v2', JSON.stringify({ cat: 1, view: 'trash' })); }); await pg.reload();
    await pg.fill('#pasteBox', text); await pg.click('#pasteGo'); if (await pg.$('#pasteReplace')) await pg.click('#pasteReplace');
    await pg.click('#trashBtn'); await pg.waitForTimeout(200); return pg.locator('#result ol.steps > li').count();
  };
  const plain = fs.readFileSync(path.join(__dirname, 'fixtures', 'zbrojownia-kaliguli.txt'), 'utf8');
  const high = plain.replace(/(Dobr[yae]|Doskonał[yae]) /g, 'Epicka ');
  const nPlain = await trashSteps(plain), nHigh = await trashSteps(high), inSteps = await pg.locator('#result ol.steps .tierb').count();
  ok(nPlain > nHigh && inSteps === 0, `Przeróbka złomu (Klata): ${nPlain} steps from the paste, ${nHigh} once its Dobry/Doskonały copies are Epicki, none of them in a step`);
  const nHighInv = await pg.evaluate(() => JSON.parse(localStorage.getItem('bw-forge-v2'))['Klata'].inv.filter(x => x.e).length);
  await pg.click('button.nav[data-view=find]');
  ok(await pg.locator('#invList li .pill.high').count() === nHighInv && nHighInv > 0 && await pg.locator('#invList li:has(.pill.high) [draggable=true]').count() === 0, 'Epicki rows: "poza łączeniem", not draggable');
  // added by hand as legendary + Epicki: E wins over L
  await pg.click('.addbox summary'); await pg.selectOption('#add-l', '1'); await pg.selectOption('#add-e', '3'); await pg.click('#addBtn');
  const last = pg.locator('#invList li').last();
  ok(await last.locator('.tierb.t3').count() === 1 && await last.locator('.leg').count() === 0, 'legendary + Epicki added by hand shows E, not L');
  // phone: tap opens a bottom sheet
  const ph = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  ph.on('pageerror', e => errs.push(e.message));
  await ph.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await ph.goto('file://' + path.resolve(process.argv[2]));
  await ph.evaluate(s => localStorage.setItem('bw-forge-v2', s), JSON.stringify({ ...store, view: 'find', cat: 4 })); await ph.reload();
  await ph.click('.mnav [data-mv=inv]'); await ph.tap('#invList .inv-name .item >> nth=0');
  await ph.waitForSelector('.pv.sheet:not([hidden]) .icard', { timeout: 2000 }).then(() => ok(true, 'phone: tap opens the sheet'), () => ok(false, 'phone: tap opens the sheet'));
  await ph.click('[data-pvclose]'); ok(await ph.$eval('.pv', e => e.hidden), 'phone: Zamknij closes it');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(bad ? `${bad} failed` : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
