// Dec 4: going back. Progress's Diet row opens a day's meals; this week's and last week's cards can still be changed
// afterwards; meals already had keep what they had, the meals still ahead make up the difference.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
const REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'real_state.json'), 'utf8'));
const clone = x => JSON.parse(JSON.stringify(x));
async function open(b, st, lang, view, time) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l, v]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: v, theme: 'light', ex: true }));
    }
  }, [st, lang, view]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(time) });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const T = s => (s || '').replace(/\s+/g, ' ').trim();
const txt = async (loc) => T(await loc.textContent());
// every meal card of the day on show: id -> its make-up lines (and its "didn't have" box)
async function mkOf(page) {
  return page.$$eval('#view li.tl.cat-meal', lis => {
    const o = {};
    lis.forEach(li => { const m = li.querySelector('.chg.mk ul'); o[li.id] = m ? m.textContent.replace(/\s+/g, ' ').trim() : ''; });
    return o;
  });
}
async function weekMk(page, label) {
  const all = {};
  for (let d = 0; d < 7; d++) {
    await page.locator('.days .day[data-d="' + d + '"]').click(); await page.waitForTimeout(120);
    Object.assign(all, await mkOf(page));
  }
  return all;
}
(async () => {
  const b = await chromium.launch();
  const FRI = '2026-12-04T17:40:00+02:00';

  // ---------- Progress: the Diet row ----------
  let o = await open(b, clone(REAL), 'en', 'prog', FRI);
  const thu = o.page.locator('[data-act="ex-cyc"][data-date="2026-12-03"][data-kind="d"]');
  assert.strictEqual(await txt(thu), '1', "Thursday's box: one meal marked");
  await thu.click(); await o.page.waitForTimeout(250);
  const pick = o.page.locator('.diet-pick');
  console.log('picker:', await txt(pick));
  assert.ok(/^Thu, Dec 3 · Diet/.test(await txt(pick.locator('.log-t'))));
  const rows = await pick.locator('.dp-m').allTextContents();
  console.log('rows:', rows.map(T));
  assert.strictEqual(rows.length, 3);
  assert.ok(/^Breakfast · Ful and/.test(T(rows[0])) && /^Lunch · /.test(T(rows[1])) && /^Dinner · Tuna salad/.test(T(rows[2])));
  assert.strictEqual(await pick.locator('[data-act="meal"][data-bi="1"][data-v="1"]').getAttribute('aria-pressed'), 'true', 'breakfast: partly followed, as marked');
  assert.strictEqual(await o.page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-act')), 'meal', 'focus moves into the picker');
  await pick.locator('[data-act="meal"][data-bi="2"][data-v="2"]').click(); await o.page.waitForTimeout(250);
  let s = await o.st();
  assert.strictEqual(s.meal['2026-12-03']['2'], 2, "lunch: didn't follow");
  console.log('toast:', await txt(o.page.locator('#toast')));
  assert.strictEqual(await txt(thu), '2');
  assert.strictEqual(await o.page.locator('.diet-pick').count(), 1, 'stays open');
  assert.strictEqual(await o.page.locator('.diet-pick [data-act="meal"][data-bi="2"][data-v="2"]').getAttribute('aria-pressed'), 'true');
  // the whole day, and back
  await o.page.locator('.diet-pick [data-act="diet"]').click(); await o.page.waitForTimeout(250);
  s = await o.st(); assert.strictEqual(s.diet['2026-12-03'], 1);
  await o.page.locator('.diet-pick [data-act="diet"]').click(); await o.page.waitForTimeout(250);
  s = await o.st(); assert.strictEqual(s.diet['2026-12-03'], 0);
  // take lunch's mark off again
  await o.page.locator('.diet-pick [data-act="meal"][data-bi="2"][data-v="2"]').click(); await o.page.waitForTimeout(250);
  s = await o.st(); assert.strictEqual(s.meal['2026-12-03']['2'], 0);
  await o.page.locator('.ex-week').first().screenshot({ path: path.join(__dirname, 'out', 'shot_dietpick.png') });
  // the same box again: closed
  await thu.click(); await o.page.waitForTimeout(250);
  assert.strictEqual(await o.page.locator('.diet-pick').count(), 0);
  // a day with nothing marked, and today: an empty box that opens; tomorrow: not yet
  const wed = o.page.locator('[data-act="ex-cyc"][data-date="2026-12-02"][data-kind="d"]');
  assert.strictEqual(await txt(wed), '');
  assert.strictEqual(await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-05"][data-kind="d"]').isDisabled(), true, 'tomorrow');
  assert.strictEqual(await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-04"][data-kind="d"]').isDisabled(), false, 'today');
  // last week: Saturday's lunch
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-11-28"][data-kind="d"]').click(); await o.page.waitForTimeout(250);
  console.log('Sat rows:', (await o.page.locator('.diet-pick .dp-m').allTextContents()).map(T));
  await o.page.locator('.diet-pick [data-act="meal"][data-bi="3"][data-v="1"]').click(); await o.page.waitForTimeout(250);
  s = await o.st(); assert.strictEqual(s.meal['2026-11-28']['3'], 1);
  assert.strictEqual(await txt(o.page.locator('[data-act="ex-cyc"][data-date="2026-11-28"][data-kind="d"]')), '1');
  // a workout's box still opens its own picker (and closes the meals)
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-02"][data-kind="b"]').click(); await o.page.waitForTimeout(250);
  assert.strictEqual(await o.page.locator('.diet-pick').count(), 0);
  assert.ok(/Wed, Dec 2 · Bike/.test(await txt(o.page.locator('.ex-pick .log-t'))));
  // two weeks back (in its own fold): an office day, off days
  await o.page.locator('details.ex-oldw').first().evaluate(d => d.open = true); await o.page.waitForTimeout(150);
  const off = await o.page.locator('details.ex-oldw').first().locator('.ex-grid .ex-off').count();
  console.log('2 weeks back: off boxes', off);
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-11-16"][data-kind="d"]').click(); await o.page.waitForTimeout(250);
  console.log('Mon Nov 16:', (await o.page.locator('.diet-pick .dp-m').allTextContents()).map(T), '|| note:', await txt(o.page.locator('.diet-pick .note')));
  assert.ok(!/Open the day and change it/.test(await txt(o.page.locator('.diet-pick .note'))), 'too far back: no word about changing the cards');
  // the way to the day's cards
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-03"][data-kind="d"]').click(); await o.page.waitForTimeout(250);
  assert.ok(/Open the day and change it on its card/.test(await txt(o.page.locator('.diet-pick'))));
  await o.page.locator('.diet-pick [data-act="goto-day"]').click(); await o.page.waitForTimeout(400);
  console.log('opened:', await txt(o.page.locator('.dayhead')), '||', await txt(o.page.locator('.past-note')));
  assert.ok(/Thu, Dec 3/.test(await txt(o.page.locator('.dayhead'))));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // ---------- yesterday's cards (this week): another meal, a line not had and taken back ----------
  o = await open(b, clone(REAL), 'en', 'plan', FRI);
  await o.page.locator('[data-act="wk-prev"]').click(); await o.page.waitForTimeout(250);
  const before = await weekMk(o.page);
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(200);
  const lunch = o.page.locator('#tl-4-2');
  assert.strictEqual(await lunch.locator('[data-act="alt"]').count(), 1, 'another meal for yesterday');
  assert.ok((await lunch.locator('[data-act="rep"]').count()) > 0, 'replacements');
  await lunch.evaluate(li => li.querySelector('details').open = true);
  await lunch.locator('[data-act="alt"]').click(); await o.page.waitForTimeout(400);
  const sh = await txt(o.page.locator('#sheet .sheet'));
  console.log('sheet:', sh.slice(0, 400));
  assert.ok(!/shopping list/i.test(sh), 'nothing to buy for a meal already had');
  assert.ok(/made up in the meals still ahead/.test(sh));
  const altId = await o.page.locator('#sheet [data-act="alt-pick"]').nth(1).getAttribute('data-id');
  await o.page.locator('#sheet [data-act="alt-pick"]').nth(1).click(); await o.page.waitForTimeout(500);
  console.log('toast:', await txt(o.page.locator('#toast')));
  s = await o.st();
  assert.strictEqual(s.alt['2026-11-29|4-2'].id, altId);
  console.log('anchor:', s.mk['2026-11-29'].at, Object.keys(s.mk['2026-11-29'].fx).join(','));
  assert.strictEqual(s.mk['2026-11-29'].at, 5 * 1440 + 17 * 60 + 40);
  const after = await weekMk(o.page);
  const NOW = 5 * 1440 + 17 * 60 + 40, M = (id) => { const [d, bi] = id.slice(3).split('-').map(Number); return [d, bi]; };
  const WIN = { '0-1': 690, '0-2': 900, '0-6': 1290, '1-1': 630, '1-4': 990, '1-6': 1260, '2-1': 690, '2-2': 900, '2-6': 1290, '3-1': 630, '3-4': 990, '3-6': 1230, '4-1': 690, '4-2': 870, '4-4': 1290, '5-0': 300, '5-1': 960, '5-4': 1260, '6-0': 300, '6-3': 960, '6-5': 1260 };
  Object.keys(after).forEach(id => {
    const [d, bi] = M(id), st = d * 1440 + WIN[d + '-' + bi];
    if (st <= NOW && id !== 'tl-4-2') assert.strictEqual(after[id], before[id], 'already had, unchanged: ' + id);
    if (after[id] !== before[id]) console.log('  changed', id, '|', before[id], '=>', after[id]);
  });
  // a line not had yesterday, and taken back (the day is over: no "Had it later", just the undo)
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(200);
  const bf = o.page.locator('#tl-4-1');
  await bf.evaluate(li => li.querySelector('details').open = true);
  const x0 = bf.locator('button.skip[data-act="skip"]').first(), key = await x0.getAttribute('data-key');
  await x0.click(); await o.page.waitForTimeout(400);
  console.log('skip toast:', await txt(o.page.locator('#toast')));
  s = await o.st(); assert.ok(s.skip['2026-11-29|4-1'].x.indexOf(key) >= 0);
  const und = o.page.locator('#tl-4-1 [data-act="skip"][data-key="' + key + '"]');
  assert.strictEqual(await und.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(await o.page.locator('#tl-4-1 .had').count(), 0, 'not "Had it later" for a day that is over');
  await und.click(); await o.page.waitForTimeout(400);
  s = await o.st(); assert.ok(s.skip['2026-11-29|4-1'].x.indexOf(key) < 0, 'taken back');
  console.log('undo toast:', await txt(o.page.locator('#toast')));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // ---------- Sunday: yesterday is last week ----------
  const SUN = '2026-12-06T11:00:00+02:00';
  o = await open(b, clone(REAL), 'en', 'plan', SUN);
  // this week before anything changes
  const cur0 = await weekMk(o.page);
  await o.page.locator('[data-act="wk-prev"]').click(); await o.page.waitForTimeout(250);
  console.log('nav:', await txt(o.page.locator('.wknav')));
  const last0 = await weekMk(o.page);
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(200);
  console.log('Sat past note:', await txt(o.page.locator('.past-note')));
  const din = o.page.locator('#tl-6-5');
  await din.evaluate(li => li.querySelector('details').open = true);
  assert.strictEqual(await din.locator('[data-act="alt"]').count(), 1, "another meal for last week's Saturday");
  assert.ok((await din.locator('[data-act="rep"]').count()) > 0, "replacements for last week's Saturday");
  const sx = din.locator('button.skip[data-act="skip"]').first(), skey2 = await sx.getAttribute('data-key'), sname = await sx.getAttribute('data-name');
  await sx.click(); await o.page.waitForTimeout(500);
  console.log('skip toast:', await txt(o.page.locator('#toast')));
  s = await o.st();
  assert.strictEqual(s.mk['2026-11-29'].at, 10080, 'last week shut');
  assert.strictEqual(Object.keys(s.mk['2026-11-29'].fx).length, 21, 'every meal of it');
  assert.ok(/Made up in [1-9]/.test(await txt(o.page.locator('#toast'))), 'made up somewhere ahead');
  const last1 = await weekMk(o.page);
  Object.keys(last1).forEach(id => assert.strictEqual(last1[id], last0[id], 'last week keeps what it had: ' + id));
  console.log("Saturday's dinner now:", await txt(din.locator('.skp-box')));
  // this week: the meals still ahead make it up, the reason named
  await o.page.locator('[data-act="wk-next"]').click(); await o.page.waitForTimeout(250);
  const cur1 = await weekMk(o.page);
  const moved = Object.keys(cur1).filter(id => cur1[id] !== cur0[id]);
  console.log('this week changed:', moved.map(id => id + ': ' + cur1[id]));
  assert.ok(moved.length > 0, 'this week makes it up');
  moved.forEach(id => { const [d, bi] = M(id); assert.ok(d * 1440 + WIN[d + '-' + bi] > 660, 'only meals still ahead: ' + id); });
  await o.page.locator('.days .day[data-d="' + M(moved[0])[0] + '"]').click(); await o.page.waitForTimeout(200);
  const why = await txt(o.page.locator('#' + moved[0] + ' .chg.mk .note'));
  console.log('why:', why);
  assert.ok(new RegExp('Saturday').test(why), 'says why');
  // taken back: last week stays shut, this week back to what it had
  await o.page.locator('[data-act="wk-prev"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#tl-6-5').evaluate(li => li.querySelector('details').open = true);
  await o.page.locator('#tl-6-5 [data-act="skip"][data-key="' + skey2 + '"]').click(); await o.page.waitForTimeout(500);
  await o.page.locator('[data-act="wk-next"]').click(); await o.page.waitForTimeout(250);
  const cur2 = await weekMk(o.page);
  Object.keys(cur2).forEach(id => assert.strictEqual(cur2[id], cur0[id], 'back as it was: ' + id));
  // another meal for last week's Friday lunch
  await o.page.locator('[data-act="wk-prev"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.days .day[data-d="5"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#tl-5-1').evaluate(li => li.querySelector('details').open = true);
  await o.page.locator('#tl-5-1 [data-act="alt"]').click(); await o.page.waitForTimeout(400);
  await o.page.locator('#sheet [data-act="alt-pick"]').nth(1).click(); await o.page.waitForTimeout(500);
  console.log('alt toast:', await txt(o.page.locator('#toast')));
  s = await o.st(); assert.ok(s.alt['2026-11-29|5-1'] && s.alt['2026-11-29|5-1'].id);
  const last2 = await weekMk(o.page);
  Object.keys(last2).forEach(id => { if (id !== 'tl-5-1') assert.strictEqual(last2[id], last0[id], 'last week keeps what it had: ' + id); });
  // a replacement made at last week's Saturday lunch, just that meal
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#tl-6-3').evaluate(li => li.querySelector('details').open = true);
  const before3 = await weekMk(o.page);
  await o.page.locator('.days .day[data-d="6"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#tl-6-3').evaluate(li => li.querySelector('details').open = true);
  await o.page.locator('#tl-6-3 [data-act="rep"]').first().click(); await o.page.waitForTimeout(400);
  console.log('rep sheet:', (await txt(o.page.locator('#sheet .sheet'))).slice(0, 300));
  await o.page.locator('#sheet [data-act="rep-pick"]').nth(1).click(); await o.page.waitForTimeout(250);
  await o.page.locator('#sheet [data-act="rep-do"][data-scope="meal"]').click(); await o.page.waitForTimeout(500);
  console.log('rep toast:', await txt(o.page.locator('#toast')));
  s = await o.st(); console.log('sub.meal:', JSON.stringify(s.sub.meal));
  assert.ok(Object.keys(s.sub.meal).some(k => k.indexOf('2026-11-29|6-3') === 0 || /2026-11-29/.test(k)), 'the meal keeps its replacement');
  const last3 = await weekMk(o.page);
  Object.keys(last3).forEach(id => { if (id !== 'tl-6-3') assert.strictEqual(last3[id], before3[id], 'last week keeps what it had: ' + id); });
  // a day of last week marked off the plan afterwards: last week's other days keep what they had
  await o.page.locator('.days .day[data-d="3"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('.off-sw [data-act="off"]').click(); await o.page.waitForTimeout(500);
  s = await o.st(); assert.strictEqual(s.off['2026-12-02'], 1);
  const last4 = await weekMk(o.page);
  Object.keys(last4).forEach(id => { if (!/^tl-3-/.test(id)) assert.strictEqual(last4[id], last3[id], 'other days keep what they had: ' + id); });
  await o.page.locator('.days .day[data-d="3"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#view [data-act="off"][data-v="0"]').click(); await o.page.waitForTimeout(500);
  // the sheet for a meal already had: nothing left out for the week's limits
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(200);
  await o.page.locator('#tl-4-2').evaluate(li => li.querySelector('details').open = true);
  await o.page.locator('#tl-4-2 [data-act="alt"]').click(); await o.page.waitForTimeout(400);
  assert.strictEqual(await o.page.locator('#sheet .alt-held').count(), 0, 'nothing held back for a meal already had');
  console.log('past sheet options:', await o.page.locator('#sheet [data-act="alt-pick"]').count());
  await o.page.locator('#sheet [data-act="sheet-close"]').click(); await o.page.waitForTimeout(200);
  // two weeks back: marks only
  await o.page.locator('[data-act="wk-prev"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.days .day[data-d="4"]').click(); await o.page.waitForTimeout(200);
  console.log('2 weeks back:', await txt(o.page.locator('.dayhead')), '||', await txt(o.page.locator('.past-note')));
  assert.strictEqual(await o.page.locator('#view li.cat-meal [data-act="skip"]').count(), 0, 'no lines to change');
  assert.strictEqual(await o.page.locator('#view li.cat-meal [data-act="alt"]').count(), 0);
  assert.strictEqual(await o.page.locator('#view li.cat-meal [data-act="rep"]').count(), 0);
  assert.ok((await o.page.locator('#view li.cat-meal [data-act="meal"]').count()) > 0, 'marks still');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // ---------- Arabic ----------
  o = await open(b, clone(REAL), 'ar', 'prog', FRI);
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-03"][data-kind="d"]').click(); await o.page.waitForTimeout(250);
  console.log('AR picker:', await txt(o.page.locator('.diet-pick')));
  console.log('AR sub:', await txt(o.page.locator('#exH + .note')));
  await o.page.locator('.ex-week').first().screenshot({ path: path.join(__dirname, 'out', 'shot_dietpick_ar.png') });
  await o.page.locator('.diet-pick [data-act="goto-day"]').click(); await o.page.waitForTimeout(400);
  console.log('AR past note:', await txt(o.page.locator('.past-note')));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
