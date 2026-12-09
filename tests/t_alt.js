// "Another meal" for every meal: the new meals, the order, what is left out and why, and what follows the pick
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
const BASE = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, ex: {}, wt: { '2026-11-15': 105.6 } };
async function open(b, st, lang, view, at) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l, v]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: v, theme: 'light', ex: true }));
    }
  }, [st, lang, view || 'plan']);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(at || '2026-12-03T23:30:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => (await loc.textContent()).replace(/\s+/g, ' ').trim();
async function day(page, d) { await page.locator('.days [data-d="' + d + '"]').click(); await page.waitForTimeout(250); }
function card(page, re) { return page.locator('#view li[class*="cat-"]').filter({ has: page.locator('.cat', { hasText: re }) }).first(); }
async function opened(page, re) { const c = card(page, re); await c.locator('details').first().evaluate(d => d.open = true); await page.waitForTimeout(100); return c; }
async function sheetOpts(page) {
  return page.locator('#sheet [data-act="alt-pick"]').evaluateAll(els => els.map(e => (e.getAttribute('data-id') || 'plan') + ' | ' + e.querySelector('.o-t').textContent.trim() + ' | ' + (e.querySelector('.o-s') || {}).textContent));
}
async function pick(page, re, id) {
  const c = await opened(page, re);
  await c.locator('[data-act="alt"]').click(); await page.waitForTimeout(300);
  const o = await sheetOpts(page);
  const held = await page.locator('#sheet .alt-held').count() ? await txt(page.locator('#sheet .alt-held')) : '';
  if (id) { await page.locator('#sheet [data-act="alt-pick"][data-id="' + id + '"]').click(); await page.waitForTimeout(400); }
  else { await page.locator('#sheet .sh-x').click(); await page.waitForTimeout(200); }
  return { o, held };
}
(async () => {
  const b = await chromium.launch();
  let o = await open(b, BASE, 'en');
  // every meal on a week ahead has the button: Monday (office day) and Sunday
  await day(o.page, 1);
  const monBtns = await o.page.locator('#view li.cat-meal').evaluateAll(els => els.map(e => (e.querySelector('.cat') || {}).textContent + ': ' + !!e.querySelector('[data-act="alt"]')));
  console.log('Monday:', monBtns);
  assert.deepStrictEqual(monBtns, ['Breakfast at home: true', 'Snack at the office: true', 'Dinner at home: true']);
  // Monday breakfast: the plan's other breakfasts and the new ones, the egg boiler follows
  let r = await pick(o.page, /^Breakfast at home$/, 'BS');
  r.o.forEach(x => console.log('  B option', x));
  assert.ok(r.o.some(x => /^BS \| Shakshuka/.test(x)) && r.o.some(x => /^BM \| Omelette with mushrooms/.test(x)) && r.o.some(x => /^O \| Oats bowl/.test(x)));
  assert.ok(!r.o.some(x => /^Q \|/.test(x)), "not the plan's own breakfast that day");
  let bk = await opened(o.page, /^Breakfast at home$/);
  console.log('breakfast now:', await txt(bk.locator('summary .ttl')), '|', await txt(bk.locator('summary .kcal')));
  const wake = await txt(o.page.locator('#view li.cat-wake').first());
  console.log('wake card:', wake.slice(0, 160));
  assert.ok(/^9:00 AMWake up/.test(wake.replace(/\s/g, '')) || /Wake up/.test(wake));
  assert.ok(!/Egg boiler/.test(wake), 'no eggs to boil: the shakshuka cooks them');
  // the snack: another snack is what goes in the office bag
  r = await pick(o.page, /^Snack at the office$/, 'SQ');
  r.o.forEach(x => console.log('  S option', x));
  let sn = await opened(o.page, /^Snack at the office$/);
  console.log('snack:', await txt(sn.locator('summary .ttl')), '| steps:', (await sn.locator('ol li').allTextContents()).join(' / '));
  assert.ok(/Nothing else to eat until dinner/.test(await txt(sn)), "the snack's own closing lines");
  const bag = await opened(o.page, /^$/).catch(() => null);
  const bagTxt = await txt(o.page.locator('#view li.cat-prep').filter({ hasText: /Pack the office bag/ }).first());
  console.log('bag:', bagTxt.slice(0, 260));
  assert.ok(/a qareesh sandwich, made now/.test(bagTxt) && !/big cup of low-fat yogurt/.test(bagTxt));
  // the office dinner: green beans, no "Rice on" before the bike
  r = await pick(o.page, /^Dinner at home$/, 'LG');
  r.o.forEach(x => console.log('  O option', x));
  let dn = await opened(o.page, /^Dinner at home$/);
  const dnTxt = await txt(dn);
  console.log('office dinner:', await txt(dn.locator('summary .ttl')), '|', (await dn.locator('ol li').allTextContents()).map(s => s.slice(0, 60)).join(' / '));
  assert.ok(/It takes about 40 minutes to cook\./.test(dnTxt));
  assert.ok(/That's all the food for today\./.test(dnTxt) && /second bottle should be empty/.test(dnTxt));
  assert.strictEqual(await o.page.locator('#view li').filter({ hasText: /^.*Rice on/ }).count(), 0, 'no "Rice on" before the bike');
  // Sunday lunch (chicken): fish is left out (7 fish meals already), with why
  await day(o.page, 0);
  r = await pick(o.page, /^Lunch$/, null);
  r.o.forEach(x => console.log('  Sun L option', x));
  console.log('  held:', r.held);
  assert.ok(!r.o.some(x => /Tilapia|Shrimp/.test(x)), 'no fish');
  assert.ok(/Shrimp, molokhia and rice and Tilapia with rice and salad \(this week already has 7 fish meals/.test(r.held) && /swap days instead/.test(r.held));
  assert.ok(r.o.some(x => /^LG \| Green beans with chicken and rice/.test(x)) && r.o.some(x => /^LK \| Kofta/.test(x)));
  // kofta twice is fine, a third time is left out
  await pick(o.page, /^Lunch$/, 'LK');
  await day(o.page, 2);
  await pick(o.page, /^Lunch$/, 'LK');
  await day(o.page, 0);
  r = await pick(o.page, /^Dinner$/, null);
  console.log('  Sun D held:', r.held);
  await day(o.page, 1);
  r = await pick(o.page, /^Dinner at home$/, null);
  console.log('  Mon O held:', r.held);
  assert.ok(/Kofta with tahini and salad \(red meat already twice this week\)/.test(r.held));
  // Thursday (this week): the shrimp lunch can be another fish
  await day(o.page, 6);
  r = await pick(o.page, /^Lunch$/, null);
  assert.ok(r.o.some(x => /^LF \| Tilapia/.test(x)), 'fish for fish is fine');
  // the order: the closest to the plan's meal first
  console.log('  Sat L order:', r.o.map(x => x.split(' | ')[0]).join(' '));
  assert.deepStrictEqual(o.errs, []);
  // Groceries: what to buy for the meals picked, and what isn't needed
  await o.page.locator('[data-act="tab"][data-v="groc"]').first().click(); await o.page.waitForTimeout(500);
  const ab = o.page.locator('.alt-buy');
  console.log('groceries:', (await txt(ab)).slice(0, 900));
  assert.ok(/For the other meals you picked/.test(await txt(ab)));
  assert.ok(/Green beans, frozen[^·]*· 200 g \(sold in 400 g bags\)/.test(await txt(ab)));
  assert.ok(/Lean minced beef[^·]*· 150 g/.test(await txt(ab)) && /Tahini[^·]*· 15 g/.test(await txt(ab)));
  await ab.screenshot({ path: path.join(__dirname, 'out', 'shot_altbuy.png') });
  assert.deepStrictEqual(o.errs, []);
  const s = await o.st();
  console.log('state.alt:', JSON.stringify(s.alt));
  await o.ctx.close();

  // Arabic: the sheet and a new meal
  o = await open(b, BASE, 'ar');
  await day(o.page, 2);
  r = await pick(o.page, /^الغدا$/, 'LO');
  r.o.slice(0, 5).forEach(x => console.log('  AR option', x));
  const lo = await opened(o.page, /^الغدا$/);
  console.log('AR okra:', await txt(lo.locator('summary .ttl')), '|', (await lo.locator('ol li').allTextContents()).map(s => s.slice(0, 70)).join(' / '));
  assert.ok(/بامية بالفراخ ورز/.test(await txt(lo.locator('summary .ttl'))));
  assert.ok(/ابدأ الساعة 2:20 الضهر بالرز/.test(await txt(lo)));
  assert.deepStrictEqual(o.errs, []);
  await lo.screenshot({ path: path.join(__dirname, 'out', 'shot_okra_ar.png') });
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
