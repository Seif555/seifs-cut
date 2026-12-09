// Dec 4 (evening): tapping Thursday on a Friday opens next Thursday; its meals carry yesterday's marks
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
const REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'real_state.json'), 'utf8'));
async function open(b, lang, time) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Africa/Cairo' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l]) => { if (!localStorage.getItem('seifcut.state.v1')) { localStorage.setItem('seifcut.state.v1', JSON.stringify(s)); localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light', ex: true })); } }, [REAL, lang]);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install({ time: new Date(time) });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const T = s => (s || '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch();
  let o = await open(b, 'en', '2026-12-04T18:36:00+02:00');
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(250);
  console.log('dayhead:', T(await o.page.locator('.dayhead').textContent()));
  assert.ok(/Thu, Dec 10 · next week/.test(T(await o.page.locator('.dayhead').textContent())));
  const card = o.page.locator('#tl-4-2');
  await card.evaluate(li => li.querySelector('details').open = true);
  const row = card.locator('.prev-log');
  console.log('row:', T(await row.textContent()));
  assert.ok(/^Yesterday, Thu, Dec 3: how it went/.test(T(await row.textContent())));
  await card.screenshot({ path: path.join(__dirname, 'out', 'shot_prev.png') });
  // breakfast: yesterday's mark shows
  assert.strictEqual(await o.page.locator('#tl-4-1 .prev-log [data-v="1"]').getAttribute('aria-pressed'), 'true');
  await row.locator('[data-v="2"]').click(); await o.page.waitForTimeout(300);
  let s = await o.st(); assert.strictEqual(s.meal['2026-12-03']['2'], 2, "yesterday's lunch: didn't follow");
  console.log('toast:', T(await o.page.locator('#toast').textContent()));
  assert.strictEqual(await o.page.locator('#tl-4-2 .prev-log [data-v="2"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(await o.page.locator('#tl-4-2 summary .dn').count(), 0, "next week's card isn't marked itself");
  // to yesterday's card itself
  await o.page.locator('#tl-4-2 .prev-log [data-act="goto-day"]').click(); await o.page.waitForTimeout(600);
  console.log('now:', T(await o.page.locator('.dayhead').textContent()), '| focus:', await o.page.evaluate(() => document.activeElement && document.activeElement.closest('li') && document.activeElement.closest('li').id + ' ' + document.activeElement.textContent));
  assert.ok(/Thu, Dec 3/.test(T(await o.page.locator('.dayhead').textContent())));
  assert.strictEqual(await o.page.locator('#tl-4-2 details').evaluate(d => d.open), true, 'open');
  assert.strictEqual(await o.page.locator('#tl-4-2 .meal-log:not(.prev-log) [data-v="2"]').getAttribute('aria-pressed'), 'true');
  // other tabs: Wednesday (this week's is over) has it, today and tomorrow don't
  await o.page.locator('[data-act="today"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.days .day[data-d="3"]').click(); await o.page.waitForTimeout(250);
  console.log('Wed:', T(await o.page.locator('#tl-3-6 .prev-log .log-t').textContent()));
  assert.ok(/^Wed, Dec 2: how it went/.test(T(await o.page.locator('#tl-3-6 .prev-log .log-t').textContent())));
  for (const d of [5, 6]) { await o.page.locator('.days .day[data-d="' + d + '"]').click(); await o.page.waitForTimeout(200); assert.strictEqual(await o.page.locator('.prev-log').count(), 0, 'day ' + d); }
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // Sunday: Saturday's tab carries yesterday's (last week's) marks
  o = await open(b, 'ar', '2026-12-06T10:00:00+02:00');
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('#tl-6-3').evaluate(li => li.querySelector('details').open = true);
  const sat = o.page.locator('#tl-6-3 .prev-log');
  console.log('AR Sat:', T(await sat.textContent()), '|| dayhead:', T(await o.page.locator('.dayhead').textContent()));
  assert.ok(/^امبارح، السبت 5 ديسمبر/.test(T(await sat.locator('.log-t').textContent())));
  await sat.locator('[data-v="1"]').click(); await o.page.waitForTimeout(300);
  s = await o.st(); assert.strictEqual(s.meal['2026-12-05']['3'], 1);
  await o.page.locator('#tl-6-3').evaluate(li => li.querySelector('details').open = true);
  await o.page.locator('#tl-6-3').screenshot({ path: path.join(__dirname, 'out', 'shot_prev_ar.png') });
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
