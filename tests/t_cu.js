// no "Yesterday's workouts" card; past workouts are still changed from Progress
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
const HIS = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1,
  ex: { '2026-11-18': '', '2026-11-19': '', '2026-11-20': '', '2026-11-21': '', '2026-11-22': 'BS', '2026-11-24': 'BS', '2026-11-25': 'B', '2026-11-26': 'B', '2026-11-27': 'BS', '2026-11-29': 'BS', '2026-11-30': 'B' },
  exP: { '2026-11-18': { b: 0 }, '2026-11-27': { s: 0 } }, diet: { '2026-11-25': 1 }, meal: { '2026-11-27': { 1: 2 }, '2026-12-01': { 2: 2 } },
  off: { '2026-11-19': 1, '2026-11-20': 1, '2026-11-21': 1 }, wt: { '2026-11-15': 105.6, '2026-12-03': 102.5 } };
async function open(b, st, lang, view) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l, v]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: v, theme: 'light', ex: true }));
    }
  }, [st, lang, view]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date('2026-12-03T13:07:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => (await loc.textContent()).replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'ar']) {
    let o = await open(b, HIS, lang, 'plan');
    assert.strictEqual(await o.page.locator('.catchup').count(), 0, 'no card');
    const body = await txt(o.page.locator('#view'));
    assert.ok(!/Yesterday's workouts|تمارين امبارح/.test(body));
    assert.ok(await o.page.locator('#view li.cat-exercise').count() > 0, 'the day still has its workout cards');
    assert.deepStrictEqual(o.errs, []);
    await o.ctx.close();
    // Progress: Wednesday's bike (not marked: counted as done) taken back, and again
    o = await open(b, HIS, lang, 'prog');
    const wed = () => o.page.locator('[data-act="ex-cyc"][data-date="2026-12-02"][data-kind="b"]');
    assert.strictEqual(await wed().getAttribute('data-st'), 'auto');
    await wed().click(); await o.page.waitForTimeout(250);
    console.log(lang, 'picker:', await txt(o.page.locator('.ex-pick')));
    assert.strictEqual(await o.page.locator('.ex-pick [data-act="ex"]').count(), 1, 'Done is there on Progress');
    await o.page.locator('.ex-pick [data-act="ex-no"]').click(); await o.page.waitForTimeout(250);
    assert.strictEqual(await wed().getAttribute('data-st'), 'no');
    let s = await o.st(); assert.strictEqual(s.ex['2026-12-02'], 'B');
    await o.page.locator('.ex-pick [data-act="ex-part"]').click(); await o.page.waitForTimeout(250);
    assert.strictEqual(await wed().getAttribute('data-st'), 'part');
    await o.page.locator('.ex-pick [data-act="ex-part"]').click(); await o.page.waitForTimeout(250);
    assert.strictEqual(await wed().getAttribute('data-st'), 'auto', 'cleared: counted as done again');
    assert.deepStrictEqual(o.errs, []);
    await o.ctx.close();
  }
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
