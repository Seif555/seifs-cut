// chicken in place of the shrimp: every chicken option with an omega-3 capsule, whole pieces, from the fridge when fresh
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
const BASE = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, ex: {}, wt: { '2026-11-15': 105.6 } };
async function open(b, st, lang, at) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light', ex: true }));
    }
  }, [st, lang]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(at || '2026-12-03T23:30:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => (await loc.textContent()).replace(/\s+/g, ' ').trim();
async function day(page, d) { await page.locator('.days [data-d="' + d + '"]').click(); await page.waitForTimeout(250); }
async function lunch(page) {
  const c = page.locator('#view li.cat-meal details.card').filter({ has: page.locator('.cat', { hasText: /^(Lunch|الغدا)$/ }) }).first();
  await c.evaluate(d => d.open = true); await page.waitForTimeout(100); return c;
}
(async () => {
  const b = await chromium.launch();
  // 1. Saturday's lunch, chicken picked for just this meal
  let o = await open(b, BASE, 'en');
  await day(o.page, 6);
  let c = await lunch(o.page);
  console.log('title:', await txt(c.locator('summary .ttl')));
  await c.locator('[data-act="rep"][data-ings*="shr"]').first().click(); await o.page.waitForTimeout(300);
  const sheet = o.page.locator('#sheet');
  const opts = await sheet.locator('[data-act="rep-pick"]').evaluateAll(els => els.map(e => e.getAttribute('data-id') + ': ' + e.textContent.replace(/\s+/g, ' ').trim()));
  opts.forEach(x => console.log('  option', x));
  const ids = await sheet.locator('[data-act="rep-pick"]').evaluateAll(els => els.map(e => e.getAttribute('data-id')));
  assert.deepStrictEqual(ids.filter(x => x !== 'orig'), ['chicken', 'chkplain', 'chkbone', 'chkthigh', 'chkleg', 'calamari', 'tilapia', 'beef', 'half']);
  const sheetTxt = (await sheet.locator('[data-act="rep-pick"]').evaluateAll(els => els.filter(e => /^(chicken|chk)/.test(e.getAttribute('data-id'))).map(e => e.textContent))).join(' ');
  assert.ok(!/cube|before you freeze|spread them flat|freezer/i.test(sheetTxt), 'no cubes or freezing in the chicken notes');
  assert.ok(/omega-3 capsule/.test(sheetTxt));
  await sheet.locator('[data-act="rep-pick"][data-id="chicken"]').click(); await o.page.waitForTimeout(250);
  await sheet.locator('[data-act="rep-do"][data-scope="meal"]').click(); await o.page.waitForTimeout(400);
  c = await lunch(o.page);
  const body = await txt(c);
  console.log('title now:', await txt(c.locator('summary .ttl')));
  const row = await c.locator('.card-body tr, .card-body li').filter({ hasText: /^Chicken breast, boneless/ }).first().textContent().catch(() => '');
  console.log('row:', row.replace(/\s+/g, ' ').trim());
  const steps = await c.locator('ol.steps li').allTextContents();
  steps.forEach((s, i) => console.log('  step', i + 1, s.replace(/\s+/g, ' ').trim()));
  assert.ok(/Chicken breast, boneless, from the fridge/.test(body), 'from the fridge');
  assert.ok(/1 piece/.test(body));
  assert.ok(/14[0-5] g/.test(body), 'about 140 g of chicken for the 200 g of shrimp');
  assert.ok(/the chicken: pat it dry\. Squeeze one lemon over it, then rub it all over with/.test(body));
  assert.ok(/Chicken into the air fryer at 200°C for 14–16 minutes; flip it at 8 minutes/.test(body));
  assert.ok(/Take 1 omega-3 capsule with this meal/.test(body));
  assert.ok(/Today's molokhia bag is the one from last week's freezer\./.test(body), "Saturday's intro: no chicken bag");
  assert.ok(!/cube|bag from the freezer|straight from the freezer/i.test(body.replace(/molokhia bag/g, '')), body);
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 2. Arabic, the bone-in breast for just this meal
  o = await open(b, Object.assign({}, BASE, { sub: { perm: {}, wk: {}, meal: { '2026-11-29|6-3': { shr: 'chkbone' } } } }), 'ar');
  await day(o.page, 6);
  c = await lunch(o.page);
  let ab = await txt(c);
  console.log('AR title:', await txt(c.locator('summary .ttl')));
  (await c.locator('ol.steps li').allTextContents()).forEach((s, i) => console.log('  AR step', i + 1, s.replace(/\s+/g, ' ').trim()));
  assert.ok(/صدر فراخ بالعضم من غير جلد، من التلاجة/.test(ab), ab);
  assert.ok(/الفراخ: نشّفها واعمل شقّين عميقين لحد العضم في كل ناحية\. اعصر عليها لمونة، وبعدين ادعكها من الناحيتين مع/.test(ab));
  assert.ok(/خد كبسولة أوميجا 3 مع الأكل ده/.test(ab));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 3. every week, picked now (after this week's bagging): this Saturday fresh; next Thursday from Saturday's freezer bag
  const perm = Object.assign({}, BASE, { sub: { perm: { shr: 'chkleg' }, wk: {}, meal: {}, at: { '*|shr': Date.parse('2026-12-03T23:00:00+02:00') } } });
  o = await open(b, perm, 'en', '2026-12-04T10:00:00+02:00');   // Friday: the Thursday tab is next Thursday
  await day(o.page, 6);
  c = await lunch(o.page); let t6 = await txt(c);
  assert.ok(/Chicken thigh or leg on the bone, skin off, from the fridge/.test(t6), t6);
  assert.ok(/26–30 minutes; flip it at 14 minutes/.test(t6));
  // Saturday's bagging for next week: the chicken in two bags
  const bag = o.page.locator('#view li.cat-prep details.card').filter({ hasText: /bag the meat and fish/ }).first();
  await bag.evaluate(d => d.open = true);
  const bt = await txt(bag);
  console.log('bagging:', bt.slice(bt.indexOf('Into the freezer'), bt.indexOf('Into the freezer') + 400));
  assert.ok(/the chicken split into two 1[78]\d g bags \(Thursday's lunch and next Saturday's lunch\)/.test(bt));
  // next Thursday: Thursday's bag from the freezer, defrosted in the microwave
  await day(o.page, 4);
  c = await lunch(o.page); let t4 = await txt(c);
  (await c.locator('ol.steps li').allTextContents()).forEach((s, i) => console.log('  Thu step', i + 1, s.replace(/\s+/g, ' ').trim()));
  assert.ok(/Chicken thigh or leg on the bone, skin off, Thursday's bag from the freezer/.test(t4), t4);
  assert.ok(/the chicken: straight from the freezer into the microwave on the defrost setting for 6–7 minutes, turning it once, until it's soft right through to the bone; then pat it dry and cut 2 deep slits/.test(t4));
  assert.ok(!/cube/i.test(t4));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 4. the "Another meal" lunch with chicken in place of the shrimp (fresh), and the shrimp itself unchanged
  o = await open(b, BASE, 'en');
  await day(o.page, 6);
  c = await lunch(o.page); let ts = await txt(c);
  assert.ok(/Peeled shrimp, today's bag from the freezer/.test(ts) && /1 bag/.test(ts) && /Squeeze one lemon over them, then toss with/.test(ts) && /Today's shrimp bag and molokhia bag are the ones from last week's freezer\./.test(ts), ts);
  assert.ok(!/omega-3/.test(ts));
  await o.ctx.close();
  o = await open(b, BASE, 'ar');
  await day(o.page, 6);
  c = await lunch(o.page); ts = await txt(c);
  assert.ok(/جمبري مقشر، كيس النهارده من الفريزر/.test(ts) && /اعصر عليه لمونة، وبعدين قلّبه مع/.test(ts), ts);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
