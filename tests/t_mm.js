// Several days marked at once (Dec 15): Progress -> "Mark several days": the days that can be picked, a whole week at
// once, what to mark, what is saved, the workouts' numbers after a break, Undo; the diet and one meal; Arabic
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
// the website's marks on Dec 15 (nothing marked after Dec 4; Dec 5 off the plan), no weigh-ins of his
const HIS = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, wt: { '2026-11-15': 105.6 },
  ex: { '2026-11-18': '', '2026-11-19': '', '2026-11-20': '', '2026-11-21': '', '2026-11-22': 'BS', '2026-11-24': 'BS', '2026-11-25': 'B', '2026-11-26': 'B', '2026-11-27': 'BS', '2026-11-29': 'BS', '2026-11-30': 'B', '2026-12-02': 'B', '2026-12-03': 'B', '2026-12-04': 'S' },
  exP: { '2026-11-18': { b: 0 }, '2026-11-27': { s: 0 } }, diet: { '2026-11-25': 1 }, meal: { '2026-11-27': { 1: 2 }, '2026-12-01': { 2: 2 }, '2026-12-03': { 1: 1, 2: 1 } },
  off: { '2026-11-19': 1, '2026-11-20': 1, '2026-11-21': 1, '2026-12-05': 1 } };
// the progress goes in on the first opening only (#seed): see BUILD.md
async function open(b, st, lang, view) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l, v]) => {
    if (location.hash !== '#seed') return;
    localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
    localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: v, theme: 'light', ex: true }));
  }, [st, lang, view]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date('2026-12-15T18:30:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE + '#seed'); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => ((await loc.textContent()) || '').replace(/\s+/g, ' ').trim();
const lines = async (loc) => (await loc.allTextContents()).map(s => s.replace(/\s+/g, ' ').trim());
const DAYS = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'];
(async () => {
  const b = await chromium.launch();
  let o = await open(b, HIS, 'en', 'prog'), p = o.page;
  const now = () => p.locator('.train-now li'), go = () => p.locator('[data-act="mm-do"]');
  const tap = async (sel) => { await p.locator(sel).click(); await p.waitForTimeout(80); };
  const set = (g, v) => tap('[data-act="mm-set"][data-g="' + g + '"][data-v="' + v + '"]');
  const day = (k) => tap('[data-act="mm-day"][data-k="' + k + '"]');
  const before = await lines(now());
  console.log('before:', before);
  assert.deepStrictEqual(before, ["Bike week 3's numbers. 4 more rides to week 4's.", "Strength week 2's numbers. 1 more circuit to week 3's."]);

  // 1. the sheet: the plan's weeks, days ahead can't be picked, days off the plan show –
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  assert.strictEqual(await txt(p.locator('#shT')), 'Mark several days');
  assert.ok(await go().isDisabled()); assert.strictEqual(await txt(go()), 'Mark the days');
  assert.strictEqual(await txt(p.locator('.mm-sel')), 'Pick at least one day.');
  assert.deepStrictEqual(await lines(p.locator('.mm-wk')), ['Nov 15', 'Nov 22', 'Nov 29', 'Dec 6', 'Dec 13']);
  assert.ok(await p.locator('[data-act="mm-day"][data-k="2026-12-16"]').isDisabled(), 'tomorrow');
  assert.ok(!(await p.locator('[data-act="mm-day"][data-k="2026-12-15"]').isDisabled()), 'today can be picked');
  assert.strictEqual(await p.locator('[data-act="mm-day"][data-k="2026-12-05"]').count(), 0, 'Dec 5 is off the plan');
  assert.strictEqual(await p.locator('.mm-off').count(), 4, 'Nov 19-21 and Dec 5');
  // a whole week by its name (again: none of it), then two more days
  await tap('[data-act="mm-week"][data-w="2026-12-06"]');
  assert.strictEqual(await txt(p.locator('.mm-sel .note')), '7 days picked');
  await tap('[data-act="mm-week"][data-w="2026-12-06"]');
  assert.strictEqual(await txt(p.locator('.mm-sel .note')), 'Pick at least one day.');
  await tap('[data-act="mm-week"][data-w="2026-12-06"]');
  await day('2026-12-13'); await day('2026-12-14');
  assert.strictEqual(await txt(p.locator('.mm-sel .note')), '9 days picked');
  assert.strictEqual(await p.locator('.mm-wk[data-w="2026-12-06"]').getAttribute('aria-pressed'), 'true');
  assert.ok(await go().isDisabled()); assert.ok(/Pick what to mark\./.test(await txt(p.locator('.mm-go'))));
  await set('b', 'no'); await set('s', 'no');
  assert.ok(/Only 4 of these days have one\./.test(await txt(p.locator('.mm-row').nth(1))), 'strength: Sun, Tue, Fri, Sun');
  assert.strictEqual(await txt(go()), 'Mark 9 days'); assert.ok(!(await go().isDisabled()));
  await p.locator('.sheet').screenshot({ path: path.join(__dirname, 'out', 'shot_mm.png') });
  await go().click(); await p.waitForTimeout(400);
  assert.strictEqual(await p.locator('.sheet').count(), 0, 'closed');
  console.log('toast:', await txt(p.locator('#toast')));
  assert.ok(/^Marked 9 days\.\s*Undo$/.test(await txt(p.locator('#toast'))));
  let s = await o.st();
  assert.deepStrictEqual(DAYS.map(k => s.ex[k]), ['BS', 'B', 'BS', 'B', 'B', 'BS', 'B', 'BS', 'B']);
  // 10 days without a ride (Dec 4's ride isn't marked, so it counts; Dec 5 is off the plan): a week back
  const after = await lines(now());
  console.log('after:', after);
  assert.deepStrictEqual(after, ["Bike week 1's numbers, brought back a week after 10 days without a ride. 6 more rides to week 2's.", "Strength week 1's numbers. 3 more circuits to week 2's."]);
  // Undo takes all of it back
  await p.locator('#toast [data-act="undo-every"]').click(); await p.waitForTimeout(300);
  s = await o.st();
  assert.deepStrictEqual(DAYS.map(k => s.ex[k]), DAYS.map(() => undefined));
  assert.deepStrictEqual(await lines(now()), before);
  // again, and today's bike on the Plan: week 1's 30 minutes
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  await tap('[data-act="mm-week"][data-w="2026-12-06"]'); await day('2026-12-13'); await day('2026-12-14');
  await set('b', 'no'); await set('s', 'no');
  await go().click(); await p.waitForTimeout(400);
  await tap('[data-act="tab"][data-v="plan"]'); await p.waitForTimeout(400);
  const bike = p.locator('#view li.cat-exercise details.card').filter({ has: p.locator('summary .ttl', { hasText: /^Bike/ }) }).first();
  await bike.evaluate(d => d.open = true);
  console.log('bike today:', await txt(bike.locator('.today-list')), '|', await txt(bike.locator('.train-note')));
  assert.ok(/Minutes 5 to 27\s*Level 2 at 55–65 RPM/.test(await txt(bike.locator('.today-list'))));
  assert.ok(/Whole ride\s*30 minutes/.test(await txt(bike.locator('.today-list'))));
  assert.ok(/^Brought back a week after 10 days without a ride\./.test(await txt(bike.locator('.train-note'))));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 2. Sunday Dec 13 and Monday Dec 14: the bike partly done (fewer minutes), the diet, breakfast partly followed and
  // dinner not followed (Monday's dinner at home after the office); only the meals those days have
  o = await open(b, HIS, 'en', 'prog'); p = o.page;
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  await day('2026-12-13'); await day('2026-12-14');
  await set('b', 'part');
  assert.strictEqual(await p.locator('[data-act="mm-why"][data-g="b"]').count(), 3, 'what fell short');
  await tap('[data-act="mm-why"][data-g="b"][data-r="time"]');
  await set('diet', 'part'); await set('B', '1'); await set('D', '2');
  assert.deepStrictEqual(await lines(p.locator('.mm-meal .mm-mt')), ['Breakfast', 'Lunch', 'Snack at the office', 'Dinner']);
  assert.ok(/Only 1 of these days has one\./.test(await txt(p.locator('.mm-meal').nth(1))), 'lunch: Sunday only');
  await go().click(); await p.waitForTimeout(400);
  s = await o.st();
  console.log('Dec 13:', s.ex['2026-12-13'], JSON.stringify(s.exP['2026-12-13']), s.diet['2026-12-13'], JSON.stringify(s.meal['2026-12-13']));
  assert.strictEqual(s.ex['2026-12-13'], 'b'); assert.strictEqual(s.ex['2026-12-14'], 'b');
  assert.deepStrictEqual(s.exP['2026-12-13'], { b: ['time'] }); assert.deepStrictEqual(s.exP['2026-12-14'], { b: ['time'] });
  assert.strictEqual(s.diet['2026-12-13'], 1); assert.strictEqual(s.diet['2026-12-14'], 1);
  assert.deepStrictEqual(s.meal['2026-12-13'], { 1: 1, 6: 2 }); assert.deepStrictEqual(s.meal['2026-12-14'], { 1: 1, 6: 2 });
  assert.strictEqual(await txt(p.locator('[data-act="ex-cyc"][data-date="2026-12-13"][data-kind="d"]')), '2', 'two meals marked');
  assert.strictEqual(await p.locator('[data-act="ex-cyc"][data-date="2026-12-14"][data-kind="b"]').getAttribute('data-st'), 'part');
  // "Followed it" takes Sunday's marks off, meals included
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  await day('2026-12-13'); await set('diet', 'ok');
  assert.ok(/also takes the meals’ marks off/.test(await txt(p.locator('.sheet'))));
  await go().click(); await p.waitForTimeout(400);
  s = await o.st();
  assert.strictEqual(s.diet['2026-12-13'], 0); assert.deepStrictEqual(s.meal['2026-12-13'], { 1: 0, 6: 0 });
  assert.strictEqual(s.diet['2026-12-14'], 1, 'Monday as it was');
  // "No mark" takes Monday's ride mark off
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  await day('2026-12-14'); await set('b', 'clr');
  assert.strictEqual(await p.locator('.mm-row').nth(1).locator('[data-act="mm-set"]:disabled').count(), 4, 'no strength on Monday');
  await go().click(); await p.waitForTimeout(400);
  s = await o.st();
  assert.strictEqual(s.ex['2026-12-14'], ''); assert.strictEqual(s.exP['2026-12-14'].b, 0);
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 3. Arabic
  o = await open(b, HIS, 'ar', 'prog'); p = o.page;
  assert.strictEqual(await txt(p.locator('[data-act="mm-open"]')), 'علّم على كذا يوم');
  await tap('[data-act="mm-open"]'); await p.waitForTimeout(200);
  assert.strictEqual(await txt(p.locator('#shT')), 'علّم على كذا يوم مرة واحدة');
  assert.strictEqual(await txt(p.locator('.mm-wk[data-w="2026-12-06"]')), '6 ديسمبر');
  await tap('[data-act="mm-week"][data-w="2026-12-06"]');
  assert.strictEqual(await txt(p.locator('.mm-sel .note')), '7 أيام متختارة');
  await set('b', 'no');
  assert.strictEqual(await txt(go()), 'علّم على 7 أيام');
  await go().click(); await p.waitForTimeout(400);
  console.log('AR toast:', await txt(p.locator('#toast')));
  assert.ok(/^اتعلّم على 7 أيام\.\s*رجّعها$/.test(await txt(p.locator('#toast'))));
  // Dec 13 and 14 not marked, so ridden: the week back came on Dec 13 (8 days after Dec 4), leaving 1 ride; with those
  // two, 3: 4 more to week 2
  console.log('AR now:', await lines(p.locator('.train-now li')));
  assert.strictEqual((await lines(p.locator('.train-now li')))[0], 'العجلة أرقام الأسبوع 1. فاضل 4 مرات وتوصل لأرقام الأسبوع 2.');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
