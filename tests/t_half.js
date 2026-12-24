// the half can of ful and of chickpeas: the other half goes straight into the freezer in the can's liquid, and comes
// out with warm water on its day (Dec 24: drained and kept in the fridge, it went off before its second meal)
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
  await page.clock.install({ time: new Date('2026-12-24T09:37:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs };
}
const T = s => s.replace(/\s+/g, ' ').trim();
async function dayCard(page, d, re) {
  await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(250);
  const card = page.locator('#view li.tl details.card').filter({ has: page.locator('summary .ttl', { hasText: re }) }).first();
  await card.evaluate(x => x.open = true); await page.waitForTimeout(100);
  return T(await card.textContent());
}
(async () => {
  const b = await chromium.launch();
  // 1. the usual week, in English, with this weekend at the beach house (so Thursday has its cooler card)
  const BEACH = { buy: { mode: 'week', lead: 120, got: {}, beach: { '2026-12-20': 1 }, wkb: {}, rest: {} } };
  let o = await open(b, 'en', BEACH);
  let t = await dayCard(o.page, 2, /^Ful/);
  console.log('Tue breakfast:', t.slice(t.indexOf('Open the can'), t.indexOf('Open the can') + 230));
  assert.ok(/Spoon the other half into a small box with the liquid left in the can, close it, and put it straight in the freezer: it's Thursday's breakfast\./.test(t), t);
  t = await dayCard(o.page, 2, /chickpeas/i);
  assert.ok(/Spoon the other half into a small box with the liquid left in the can, close it, and put it straight in the freezer: it's Friday's lunch\./.test(t), t);
  t = await dayCard(o.page, 4, /^Ful/);
  console.log('Thu breakfast:', t.slice(t.indexOf('Take Tuesday'), t.indexOf('Take Tuesday') + 260));
  assert.ok(/Canned ful medames, Tuesday's other half, from the freezer/.test(t), t);
  assert.ok(/Take Tuesday's half can of ful out of the freezer\. Run warm water over the closed box for a few seconds so the frozen block slides out\. Rinse it in a sieve under warm water until it comes apart, then put it in a bowl\./.test(t), t);
  assert.ok(!/fridge|Microwave it in its box/.test(t), t);
  t = await dayCard(o.page, 4, /cooler/i);
  console.log('Thu cooler:', t.slice(t.indexOf("Tuesday's"), t.indexOf("Tuesday's") + 60));
  assert.ok(/Tuesday's chickpeas, from the freezer/.test(t) && /with the frozen things at the bottom/.test(t), t);
  t = await dayCard(o.page, 5, /chickpeas/i);
  console.log('Fri lunch:', t.slice(t.indexOf('Run warm water'), t.indexOf('Run warm water') + 230));
  assert.ok(/Canned chickpeas, Tuesday's other half, from the freezer/.test(t), t);
  assert.ok(/Run warm water over the closed small box for a few seconds so the frozen block slides out\. Rinse Tuesday's chickpeas in a sieve under warm water until they come apart\. Stir them into the stew for its last 5 minutes\./.test(t), t);
  assert.ok(!/fridge|Microwave the small box/.test(t), t);
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // 2. Arabic
  o = await open(b, 'ar');
  t = await dayCard(o.page, 2, /فول/);
  assert.ok(/النص التاني حطه بالمية اللي فاضلة في العلبة في علبة صغيرة، اقفلها، ودخّلها الفريزر على طول: ده فطار الخميس\./.test(t), t);
  t = await dayCard(o.page, 4, /فول/);
  console.log('Thu breakfast, Arabic:', t.slice(t.indexOf('طلّع نص علبة'), t.indexOf('طلّع نص علبة') + 200));
  assert.ok(/طلّع نص علبة الفول بتاع التلات من الفريزر\. حط العلبة وهي مقفولة تحت مية دافية ثواني عشان الحتة المتلّجة تطلع منها، وبعدين اغسل الفول في المصفاية بمية دافية لحد ما يتفكك، وحطه في طبق\./.test(t), t);
  t = await dayCard(o.page, 5, /حمص/);
  assert.ok(/حمص، النص التاني بتاع التلات، من الفريزر/.test(t), t);
  assert.ok(/وبعدين حط حمص التلات في المصفاية واغسله بمية دافية لحد ما الحبات تفك من بعض، وقلّبه في الصلصة في آخر 5 دقايق\./.test(t), t);
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // 3. the second ful breakfast moved to the next day (Wednesday): still the freezer, and Wednesday's card says so
  o = await open(b, 'en', { sw: { perm: { B: [0, 1, 2, 4, 3, 5, 6], L: [0, 1, 2, 3, 4, 5, 6], D: [0, 1, 2, 3, 4, 5, 6] }, wk: {}, todo: [] } });
  t = await dayCard(o.page, 2, /^Ful/);
  assert.ok(/put it straight in the freezer: it's Wednesday's breakfast\./.test(t), t);
  t = await dayCard(o.page, 3, /^Ful/);
  console.log('Wed breakfast (moved):', t.slice(t.indexOf('Take Tuesday'), t.indexOf('Take Tuesday') + 120));
  assert.ok(/Take Tuesday's half can of ful out of the freezer\. Run warm water over the closed box/.test(t), t);
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
