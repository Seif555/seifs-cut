const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'real_state.json'), 'utf8'));
(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const file of ['dist/Seifs-Cut-Plan.html', 'index.html']) for (const time of ['2026-12-04T17:40:00+02:00', '2026-12-05T15:00:00+02:00', '2026-12-06T09:00:00+02:00', '2026-12-13T12:00:00+02:00']) for (const lang of ['en', 'ar']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.route(/\/api\//, r => r.abort());
    await ctx.addInitScript(([s, l]) => { if (!localStorage.getItem('seifcut.state.v1')) { localStorage.setItem('seifcut.state.v1', JSON.stringify(s)); localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light', ex: true })); } }, [REAL, lang]);
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.clock.install({ time: new Date(time) });
    await page.goto('file://' + path.join(__dirname, '..', file)); await page.waitForTimeout(600);
    for (const v of ['plan', 'groc', 'out', 'prog']) {
      const tab = page.locator('[data-act="tab"][data-v="' + v + '"]');
      if (await tab.count()) { await tab.first().click(); await page.waitForTimeout(250); }
      if (v === 'plan') for (let i = 0; i < 2; i++) { const p = page.locator('[data-act="wk-prev"]'); if (await p.count() && !(await p.isDisabled())) { await p.click(); await page.waitForTimeout(150); } }
      if (v === 'prog') { const c = page.locator('[data-act="ex-cyc"][data-kind="d"]:not([disabled])'); const n = await c.count(); for (let i = 0; i < Math.min(n, 4); i++) { await c.nth(i).click(); await page.waitForTimeout(120); } }
    }
    if (errs.length) { bad++; console.log(file, time, lang, errs); }
    await ctx.close();
  }
  console.log(bad ? 'ERRORS' : 'smoke OK');
  await b.close();
})();
