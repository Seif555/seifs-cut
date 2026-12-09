// dill: replacements and the X
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
async function open(b, lang, extra) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([l, x]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(Object.assign({ v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, wt: { '2026-11-15': 105 } }, x || {})));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light' }));
    }
  }, [lang, extra]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date('2026-12-03T12:37:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs };
}
const T = s => s.replace(/\s+/g, ' ').trim();
async function dayCard(page, d, re, body) {
  await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(250);
  const card = body ? page.locator('#view li.tl details.card').filter({ hasText: body }).first() : page.locator('#view li.tl details.card').filter({ has: page.locator('summary .ttl', { hasText: re }) }).first();
  await card.evaluate(x => x.open = true); await page.waitForTimeout(100);
  return card;
}
async function dillRow(card, re) { return card.locator('ul.ing li').filter({ hasText: re }).first(); }
(async () => {
  const b = await chromium.launch();
  let o = await open(b, 'en');
  let card = await dayCard(o.page, 2, /salad/i);
  let row = await dillRow(card, /dill/i);
  console.log('Tue row:', T(await row.textContent()));
  assert.strictEqual(await row.locator('[data-act="rep"]').count(), 1, 'swap button');
  assert.strictEqual(await row.locator('[data-act="skip"]').count(), 1, 'X button');
  // the replacements
  await row.locator('[data-act="rep"]').click(); await o.page.waitForTimeout(300);
  const opts = await o.page.locator('[data-act="rep-pick"]').evaluateAll(xs => xs.map(x => x.querySelector('.o-t').textContent.trim() + ' — ' + (x.querySelector('.o-s') ? x.querySelector('.o-s').textContent.trim() : '')));
  console.log('choices:\n  ' + opts.join('\n  '));
  await o.page.locator('[data-act="rep-pick"][data-id="parsley"]').click(); await o.page.waitForTimeout(150);
  await o.page.locator('[data-act="rep-do"][data-scope="all"]').click(); await o.page.waitForTimeout(500);
  console.log('toast:', T(await o.page.locator('#toast').textContent()));
  card = await dayCard(o.page, 2, /salad/i);
  row = await dillRow(card, /parsley/i);
  console.log('Tue row now:', T(await row.textContent()));
  const steps = T(await card.locator('ol').first().textContent());
  assert.ok(/the parsley/.test(steps), 'step uses parsley'); console.log('step:', steps.slice(steps.indexOf('rub in') - 10, steps.indexOf('rub in') + 90));
  card = await dayCard(o.page, 5, /mackerel|sardines/i);
  console.log('Fri row:', T(await (await dillRow(card, /parsley/i)).textContent()));
  console.log('Fri step:', (s => s.slice(s.indexOf('rub in'), s.indexOf('rub in') + 80))(T(await card.locator('ol').first().textContent())));
  // the weekly list
  await o.page.locator('[data-act="tab"][data-v="groc"]').first().click(); await o.page.waitForTimeout(400);
  await o.page.evaluate(() => document.querySelectorAll('#view details').forEach(d => d.open = true));
  const groc = await o.page.locator('#view li').evaluateAll(xs => xs.map(x => x.textContent.replace(/\s+/g, ' ').trim()).filter(s => /parsley|dill/i.test(s)));
  console.log('groceries:', groc.join(' || '));
  assert.ok(groc.some(s => /Fresh parsley/.test(s) && /bunch/.test(s)), 'weekly list has the parsley');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // dried mint: no double mint in the cooler, nothing to buy
  o = await open(b, 'en', { sub: { perm: { dil: 'mint' }, wk: {}, meal: {} } });
  card = await dayCard(o.page, 2, /salad/i);
  console.log('mint row:', T(await (await dillRow(card, /mint/i)).textContent()));
  // the X
  card = await dayCard(o.page, 2, /salad/i);
  row = await dillRow(card, /mint/i);
  if (await row.locator('[data-act="skip"]').count()) { await row.locator('[data-act="skip"]').click(); await o.page.waitForTimeout(400); console.log('X toast:', T(await o.page.locator('#toast').textContent())); }
  else console.log('(no X on a future day: only on today and past days)');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // Arabic, fresh dill
  o = await open(b, 'ar', { sub: { perm: { dil: 'fresh' }, wk: {}, meal: {} } });
  card = await dayCard(o.page, 5, /ماكريل|سردين/);
  console.log('AR Fri row:', T(await (await dillRow(card, /شبت/)).textContent()));
  const as = T(await card.locator('ol').first().textContent()); console.log('AR step:', as.slice(as.indexOf('ادعكه'), as.indexOf('ادعكه') + 70));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
