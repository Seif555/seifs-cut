// Dec 4 (evening, 2): the bike on the Thursday tab carries yesterday's session too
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
  let o = await open(b, 'en', '2026-12-04T18:48:00+02:00');
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(250);
  const bike = o.page.locator('#tl-4-3');
  await bike.evaluate(li => li.querySelector('details').open = true);
  const row = bike.locator('.prev-log');
  console.log('bike row:', T(await row.textContent()));
  assert.ok(/^Yesterday, Thu, Dec 3: how it went/.test(T(await row.textContent())));
  assert.ok(/Not marked, so it counts as done/.test(T(await row.textContent())));
  // partly done, and what fell short
  await row.locator('[data-act="ex-part"]').click(); await o.page.waitForTimeout(300);
  let s = await o.st(); console.log('ex:', s.ex['2026-12-03'], JSON.stringify(s.exP['2026-12-03']), '| toast:', T(await o.page.locator('#toast').textContent()));
  assert.ok(/b/.test(s.ex['2026-12-03']) && Array.isArray(s.exP['2026-12-03'].b));
  const why = o.page.locator('#tl-4-3 .prev-log [data-act="ex-why"]');
  console.log('reasons:', (await why.allTextContents()).map(T));
  await why.first().click(); await o.page.waitForTimeout(300);
  s = await o.st(); console.log('exP:', JSON.stringify(s.exP['2026-12-03']));
  assert.strictEqual(s.exP['2026-12-03'].b.length, 1);
  assert.strictEqual(await o.page.locator('#tl-4-3 summary .dn').count(), 0, "next week's card isn't marked itself");
  await o.page.locator('#tl-4-3').screenshot({ path: path.join(__dirname, 'out', 'shot_prev_bike.png') });
  // didn't do it
  await o.page.locator('#tl-4-3 .prev-log [data-act="ex-no"]').click(); await o.page.waitForTimeout(300);
  s = await o.st(); assert.strictEqual(s.ex['2026-12-03'].indexOf('B') >= 0, true);
  // to yesterday's bike itself: its buttons in view
  await o.page.locator('#tl-4-3 .prev-log [data-act="goto-day"]').click(); await o.page.waitForTimeout(600);
  const f = await o.page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { id: a.closest('li') && a.closest('li').id, act: a.getAttribute('data-act'), top: r.top, h: innerHeight }; });
  console.log('now:', T(await o.page.locator('.dayhead').textContent()), JSON.stringify(f));
  assert.ok(/Thu, Dec 3/.test(T(await o.page.locator('.dayhead').textContent())));
  assert.strictEqual(f.id, 'tl-4-3'); assert.ok(f.top > 0 && f.top < f.h, 'in view');
  assert.strictEqual(await o.page.locator('#tl-4-3 [data-act="ex-no"]').getAttribute('aria-pressed'), 'true');
  // Wednesday's tab: strength and bike both
  await o.page.locator('[data-act="today"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.days .day[data-d="3"]').click(); await o.page.waitForTimeout(250);
  console.log('Wed rows:', (await o.page.locator('#view li.cat-exercise .prev-log .log-t').allTextContents()).map(T));
  assert.ok((await o.page.locator('#view li.cat-exercise .prev-log').count()) >= 1);
  // today and tomorrow: none
  for (const d of [5, 6]) { await o.page.locator('.days .day[data-d="' + d + '"]').click(); await o.page.waitForTimeout(200); assert.strictEqual(await o.page.locator('.prev-log').count(), 0, 'day ' + d); }
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // Arabic, Sunday: Saturday's bike
  o = await open(b, 'ar', '2026-12-06T10:00:00+02:00');
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(250);
  const sb = o.page.locator('#view li.cat-exercise').first();
  await sb.evaluate(li => li.querySelector('details').open = true);
  console.log('AR Sat bike:', T(await sb.locator('.prev-log').textContent()));
  assert.ok(/^امبارح، السبت 5 ديسمبر/.test(T(await sb.locator('.prev-log .log-t').textContent())));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
