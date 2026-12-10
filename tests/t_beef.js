// lean beef (Dec 10): in place of the chicken or the shrimp, or for half of it, one meal at a time; red meat in the
// week's count; never offered from a shopping list, never kept for a whole week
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
async function repSheet(page, c, ing) {
  await c.locator('[data-act="rep"][data-ings*="' + ing + '"]').first().click(); await page.waitForTimeout(300);
  return page.locator('#sheet');
}
const ids = sh => sh.locator('[data-act="rep-pick"]').evaluateAll(els => els.map(e => e.getAttribute('data-id')));
async function pickMeal(page, sh, id) {
  await sh.locator('[data-act="rep-pick"][data-id="' + id + '"]').click(); await page.waitForTimeout(250);
  const scopes = await sh.locator('[data-act="rep-do"]').evaluateAll(els => els.map(e => e.getAttribute('data-scope')));
  const note = await txt(sh.locator('.scopes + .note').first()).catch(() => '');
  await sh.locator('[data-act="rep-do"][data-scope="meal"]').click(); await page.waitForTimeout(450);
  return { scopes, note };
}
const steps = async c => (await c.locator('ol.steps li').allTextContents()).map(s => s.replace(/\s+/g, ' ').trim());
(async () => {
  const b = await chromium.launch();
  // 1. Monday's dinner (next week): lean beef for just this meal
  let o = await open(b, BASE, 'en');
  await day(o.page, 1);
  let c = await opened(o.page, /^Dinner at home$/);
  assert.ok(/^Chicken, rice and/.test(await txt(c.locator('summary .ttl'))));
  const kcal0 = await txt(c.locator('summary .kcal'));
  let sh = await repSheet(o.page, c, 'chk');
  const list = await ids(sh);
  console.log('chicken options:', list.join(' '));
  assert.deepStrictEqual(list, ['orig', 'turkey', 'thigh', 'bone', 'leg', 'beef', 'half']);
  const halfOpt = await txt(sh.locator('[data-act="rep-pick"][data-id="half"]'));
  console.log('half option:', halfOpt);
  assert.ok(/Half the chicken, lean beef for the other half/.test(halfOpt) && /This meal: 250 g \(about 1¼ breasts\), half of it yours · lean beef 115 g/.test(halfOpt), halfOpt);
  let p = await pickMeal(o.page, sh, 'beef');
  console.log('scopes:', p.scopes, '|', p.note);
  assert.deepStrictEqual(p.scopes, ['meal'], 'one meal at a time');
  assert.ok(/one meal at a time/.test(p.note));
  c = await opened(o.page, /^Dinner at home$/);
  let body = await txt(c);
  console.log('title:', await txt(c.locator('summary .ttl')), '|', await txt(c.locator('summary .kcal')));
  (await steps(c)).slice(0, 3).forEach((s, i) => console.log('  step', i + 1, s));
  assert.ok(/^Beef, rice and mushrooms/.test(await txt(c.locator('summary .ttl'))));
  assert.strictEqual(await txt(c.locator('summary .kcal')), kcal0, 'the same calories');
  assert.ok(/Lean beef, from the freezer/.test(body) && /230 g/.test(body) && /beef about 175 g/.test(body), body);
  assert.ok(/13–15 minutes; flip it at 7 minutes/.test(body) && /a little pink is fine/.test(body) && /across the grain/.test(body));
  assert.ok(/Lean beef instead of Chicken breast\. Topside/.test(body), 'the replaced box, with the note');
  let st = await o.st();
  const mk = Object.keys(st.sub.meal).filter(k => /\|1-6$/.test(k))[0];
  assert.ok(mk && st.sub.meal[mk].chk === 'beef' && !Object.keys(st.sub.perm).length && !Object.keys(st.sub.wk).length, JSON.stringify(st.sub));
  // 2. the same meal: half the chicken, lean beef for the other half
  sh = await repSheet(o.page, c, 'chk');
  await pickMeal(o.page, sh, 'half');
  c = await opened(o.page, /^Dinner at home$/);
  body = await txt(c);
  const rows = await c.locator('ul.ing li').allTextContents();
  console.log('title:', await txt(c.locator('summary .ttl')));
  rows.slice(0, 3).forEach(r => console.log('  row', r.replace(/\s+/g, ' ').trim()));
  (await steps(c)).slice(0, 3).forEach((s, i) => console.log('  step', i + 1, s));
  assert.ok(/^Chicken and beef, rice and mushrooms/.test(await txt(c.locator('summary .ttl'))));
  assert.strictEqual(await txt(c.locator('summary .kcal')), kcal0);
  assert.ok(/chicken about 90 g · beef about 85 g · brown rice 120 g \(about ⅔ measuring cup, or 6 heaped tablespoons\) · mushrooms about 100 g \(about ⅔ measuring cup\)/.test(body), body);
  assert.ok(/^Chicken breast, from the freezer.*the whole piece is cooked; half of it is yours.*250 g/.test(rows[0].replace(/\s+/g, ' ').trim()), rows[0]);
  assert.ok(/^Lean beef \(topside\), fat cut off.*in place of half the chicken.*115 g.*about 5 small pieces/.test(rows[1].replace(/\s+/g, ' ').trim()), rows[1]);
  assert.ok(/Cut the beef into 3 cm cubes: with a pinch of salt and pepper, they go in beside it for the last 10 minutes \(already cooked at home: the last 4\)/.test(body));
  assert.ok(/half of it goes on this plate, with the beef\. The other half isn't in today's plan/.test(body));
  st = await o.st();
  assert.strictEqual(st.sub.meal[mk].chk, 'half');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 3. the week's shopping list: no lean beef there (it's never bought for a whole week)
  o = await open(b, BASE, 'en', 'groc');
  const gb = o.page.locator('[data-act="rep"][data-ings="chk"]').first();
  assert.ok(await gb.count(), 'the chicken line has its button');
  await gb.click(); await o.page.waitForTimeout(300);
  const gl = await ids(o.page.locator('#sheet'));
  console.log('from the list:', gl.join(' '));
  assert.ok(!gl.includes('beef') && !gl.includes('half') && gl.includes('turkey'));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 4. red meat: two meals with beef this week, so the kofta is left out of "Another meal"
  const two = Object.assign({}, BASE, { sub: { perm: {}, wk: {}, meal: { '2026-12-06|0-2': { chk: 'beef' }, '2026-12-06|2-2': { chk: 'half' } } } });
  o = await open(b, two, 'en');
  await day(o.page, 1);
  c = await opened(o.page, /^Dinner at home$/);
  await c.locator('[data-act="alt"]').click(); await o.page.waitForTimeout(300);
  const held = await o.page.locator('#sheet .alt-held').count() ? await txt(o.page.locator('#sheet .alt-held')) : '';
  console.log('held:', held);
  assert.ok(/Kofta with tahini and salad \(red meat already twice this week\)/.test(held), held);
  await o.page.locator('#sheet .sh-x').click(); await o.page.waitForTimeout(200);
  await day(o.page, 0);
  c = await opened(o.page, /^Lunch$/);
  assert.ok(/^Beef on mushrooms and onion/.test(await txt(c.locator('summary .ttl'))));
  assert.ok(/Lean beef \(topside\), fat cut off, from the fridge/.test(await txt(c)));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 5. Saturday's shrimp lunch: lean beef in place of the shrimp, with the omega-3 capsule
  o = await open(b, BASE, 'en');
  await day(o.page, 6);
  c = await opened(o.page, /^Lunch$/);
  sh = await repSheet(o.page, c, 'shr');
  const sl = await ids(sh);
  console.log('shrimp options:', sl.join(' '));
  assert.deepStrictEqual(sl.slice(-2), ['beef', 'half']);
  await pickMeal(o.page, sh, 'beef');
  c = await opened(o.page, /^Lunch$/);
  body = await txt(c);
  (await steps(c)).forEach((s, i) => { if (/beef|Beef/.test(s)) console.log('  step', i + 1, s); });
  assert.ok(/^Beef, molokhia and/.test(await txt(c.locator('summary .ttl'))));
  assert.ok(/Lean beef \(topside\), fat cut off, from home/.test(body) && /about 5 cubes of 3 cm/.test(body) && /130 g/.test(body) && /beef about 100 g/.test(body), body);
  assert.ok(/the beef: thawed first if it was frozen/.test(body) && /Beef into the air fryer at 200°C for 9–11 minutes/.test(body));
  assert.ok(/Take 1 omega-3 capsule with this meal/.test(body) && /Today's molokhia bag is the one from last week's freezer\./.test(body));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 6. Arabic: half the shrimp, lean beef for the other half
  o = await open(b, Object.assign({}, BASE, { sub: { perm: {}, wk: {}, meal: { '2026-11-29|6-3': { shr: 'half' } } } }), 'ar');
  await day(o.page, 6);
  c = await opened(o.page, /^الغدا$/);
  body = await txt(c);
  console.log('AR title:', await txt(c.locator('summary .ttl')));
  (await steps(c)).forEach((s, i) => { if (/اللحمة|لحمة/.test(s)) console.log('  AR step', i + 1, s); });
  assert.ok(/^جمبري ولحمة بالملوخية/.test(await txt(c.locator('summary .ttl'))));
  assert.ok(/الجمبري حوالي 65 جرام · اللحمة حوالي 50 جرام/.test(body) && /نص الكيس؛ والباقي يرجع الفريزر/.test(body) && /بدل نص الجمبري/.test(body), body);
  assert.ok(/اعصر عليهم لمونة، وبعدين قلّبهم مع/.test(body) && /واللحمة فوقها هي كمان\. خد كبسولة أوميجا 3/.test(body));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 7. saved for every week or a whole week (not something this page does): not kept
  o = await open(b, Object.assign({}, BASE, { sub: { perm: { chk: 'beef' }, wk: { '2026-12-05': { shr: 'half' } }, meal: {} } }), 'en');
  await day(o.page, 0);
  c = await opened(o.page, /^Lunch$/);
  assert.ok(/^Chicken on mushrooms and onion/.test(await txt(c.locator('summary .ttl'))));
  st = await o.st();
  assert.ok(!st.sub.perm.chk && !(st.sub.wk['2026-12-05'] || {}).shr, JSON.stringify(st.sub));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
