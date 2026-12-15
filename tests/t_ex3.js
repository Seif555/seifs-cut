// the workouts get harder by the sessions done, bike and strength apart; earlier weeks can be changed on Progress
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
// his state on Dec 3 (from the site), Wednesday's bike marked "didn't do it"
const HIS = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1,
  ex: { '2026-11-18': '', '2026-11-19': '', '2026-11-20': '', '2026-11-21': '', '2026-11-22': 'BS', '2026-11-24': 'BS', '2026-11-25': 'B', '2026-11-26': 'B', '2026-11-27': 'BS', '2026-11-29': 'BS', '2026-11-30': 'B', '2026-12-02': 'B' },
  exP: { '2026-11-18': { b: 0 }, '2026-11-27': { s: 0 } }, diet: { '2026-11-25': 1 }, meal: { '2026-11-27': { 1: 2 }, '2026-12-01': { 2: 2 }, '2026-12-03': { 1: 1 } },
  off: { '2026-11-19': 1, '2026-11-20': 1, '2026-11-21': 1 }, wt: { '2026-11-15': 105.6, '2026-12-02': 103, '2026-12-03': 102.5 } };
async function open(b, st, lang, view, when) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l, v]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: v, theme: 'light', ex: true }));
    }
  }, [st, lang, view]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(when || '2026-12-03T22:05:00+02:00') });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => (await loc.textContent()).replace(/\s+/g, ' ').trim();
async function exCard(page, re) {
  const card = page.locator('#view li.cat-exercise details.card').filter({ has: page.locator('.today-list') }).filter({ has: page.locator('summary .ttl', { hasText: re }) }).first();
  await card.evaluate(d => d.open = true); return card;
}
async function numbers(page, re) {
  const c = await exCard(page, re);
  const lbl = await txt(c.locator('.card-body .sub').first()), n = c.locator('.train-note');
  return { lbl, note: (await n.count()) ? await txt(n) : '' };
}
async function day(page, d) { await page.locator('.days [data-d="' + d + '"]').click(); await page.waitForTimeout(250); }
const ADD = (k, n) => { const d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
(async () => {
  const b = await chromium.launch();
  // 1. his numbers today: 7 rides (Nov 15-18, 23, 28, Dec 1): week 2. Circuits: Nov 15 and 17, then 13 days without one
  // (Dec 15: a week or more takes a week back), then Dec 1: week 1
  let o = await open(b, HIS, 'en', 'plan');
  let x = await numbers(o.page, /^Bike/);
  console.log('Thu bike:', x);
  assert.strictEqual(x.lbl, "Week 2's numbers (plan week 3)");
  assert.strictEqual(x.note, "These go up a week for every 7 rides you do: 7 more to week 3's numbers.");
  // days ahead count the rides before them as done (Wednesday's easy ride too): Tue Dec 8 has 12, Sun Dec 6 has 10
  await day(o.page, 2); x = await numbers(o.page, /^Bike/); console.log('Tue bike:', x);
  assert.ok(/2 more to week 3's numbers/.test(x.note));
  await day(o.page, 0); x = await numbers(o.page, /^Bike/); console.log('Sun bike:', x);
  assert.ok(/4 more to week 3's/.test(x.note));
  // Sun Dec 6: Dec 1 and Fri Dec 4 (a day ahead, counted as done): 2 circuits
  x = await numbers(o.page, /^Strength/); console.log('Sun strength:', x);
  assert.strictEqual(x.lbl, "Week 1's numbers (plan week 4)");
  assert.strictEqual(x.note, "These go up a week for every 3 strength circuits you do: 1 more to week 2's numbers.");
  // Fri Dec 4: only Dec 1's circuit before it
  await day(o.page, 5); x = await numbers(o.page, /^Strength/); console.log('Fri strength:', x);
  assert.ok(/2 more to week 2's/.test(x.note));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 2. Progress: where each stands; week 1 opens and can be changed
  o = await open(b, HIS, 'en', 'prog');
  const now = o.page.locator('.train-now');
  console.log('progress:', await txt(now));
  assert.deepStrictEqual((await now.locator('li').allTextContents()).map(s => s.replace(/\s+/g, ' ').trim()),
    ["Bike week 2's numbers. 7 more rides to week 3's.", "Strength week 1's numbers. 2 more circuits to week 2's."]);
  const olds = o.page.locator('.ex-oldw');
  assert.strictEqual(await olds.count(), 1, 'only week 1 is before last week');
  console.log('earlier:', await txt(olds.locator('summary')));
  assert.ok(/Week of Nov 15/.test(await txt(olds.locator('summary'))) && /Bike 4 of 7 · Strength 2 of 3/.test(await txt(olds.locator('summary'))));
  await olds.locator('summary').click(); await o.page.waitForTimeout(200);
  const mon = () => o.page.locator('[data-act="ex-cyc"][data-date="2026-11-16"][data-kind="b"]');
  assert.strictEqual(await mon().getAttribute('data-st'), 'auto');
  await mon().click(); await o.page.waitForTimeout(250);
  assert.strictEqual(await o.page.locator('.ex-oldw').getAttribute('open'), '', 'stays open after the redraw');
  console.log('picker:', await txt(o.page.locator('.ex-pick')));
  await o.page.locator('.ex-pick [data-act="ex-no"]').click(); await o.page.waitForTimeout(250);
  let s = await o.st(); assert.strictEqual(s.ex['2026-11-16'], 'B');
  assert.strictEqual(await mon().getAttribute('data-st'), 'no');
  console.log('progress now:', await txt(now));
  assert.ok(/Bike week 1's numbers\. 1 more ride to week 2's\./.test(await txt(now)), '6 rides: week 1');
  // the strength circuit on Tuesday Dec 1 (the one after the break) only partly done: ½ circuit, 2½ more
  await o.page.locator('[data-act="ex-cyc"][data-date="2026-12-01"][data-kind="s"]').click(); await o.page.waitForTimeout(250);
  await o.page.locator('.ex-pick [data-act="ex-part"]').click(); await o.page.waitForTimeout(250);
  console.log('progress now:', await txt(now));
  assert.ok(/Strength week 1's numbers\. 2½ more circuits to week 2's\./.test(await txt(now)));
  await o.page.locator('.ex-old').screenshot({ path: path.join(__dirname, 'out', 'shot_week1.png') });
  await now.screenshot({ path: path.join(__dirname, 'out', 'shot_now.png') });
  assert.deepStrictEqual(o.errs, []);
  // and the Plan follows: today's bike is week 1's
  // (Dec 15: by the Plan tab, not a reload: in the test browser a reload can lose what was saved just before it)
  await o.page.locator('[data-act="tab"][data-v="plan"]').click(); await o.page.waitForTimeout(500);
  x = await numbers(o.page, /^Bike/); console.log('Thu bike after:', x);
  assert.strictEqual(x.lbl, "Week 1's numbers (plan week 3)");
  assert.ok(/1 more to week 2's numbers/.test(x.note));
  assert.ok(/30/.test(await txt((await exCard(o.page, /^Bike/)).locator('.today-list .tot'))), '30 minutes, week 1');
  await o.ctx.close();

  // 3. Arabic
  o = await open(b, HIS, 'ar', 'plan');
  x = await numbers(o.page, /العجلة/); console.log('AR bike:', x);
  assert.strictEqual(x.note, 'الأرقام دي بتزيد أسبوع مع كل 7 مرات تركب فيهم العجلة: فاضل 7 مرات وتوصل لأرقام الأسبوع 3.');
  await day(o.page, 0); x = await numbers(o.page, /القوة/); console.log('AR strength:', x);
  assert.strictEqual(x.note, 'الأرقام دي بتزيد أسبوع مع كل 3 مرات تعمل فيهم تمرين القوة: فاضل مرة وتوصل لأرقام الأسبوع 2.');
  await o.ctx.close();
  o = await open(b, HIS, 'ar', 'prog');
  console.log('AR progress:', await txt(o.page.locator('.train-now')));
  assert.ok(/العجلة أرقام الأسبوع 2\. فاضل 7 مرات وتوصل لأرقام الأسبوع 3\./.test(await txt(o.page.locator('.train-now'))));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 4. 4 weeks of rides (not marked), 4 weeks off, then 4 rides: 28 - 3 weeks back = 7, + 4 = 11: week 2, 3 more
  const ex = {}; for (let i = 28; i < 56; i++) ex[ADD('2026-10-04', i)] = 'BS';
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-10-04', seedV: 3, updated: 1, ex: ex, wt: { '2026-10-04': 105 } }, 'en', 'plan');
  x = await numbers(o.page, /^Bike/); console.log('back from 4 weeks off:', x);
  assert.strictEqual(x.lbl, "Week 2's numbers (plan week 9)");
  assert.strictEqual(x.note, "These go up a week for every 7 rides you do: 3 more to week 3's numbers.");
  await o.ctx.close();

  // 5. still in the break: 32 days without a ride (Nov 1 - Dec 2): 3 weeks back, said so
  const ex2 = {}; for (let i = 28; i < 60; i++) ex2[ADD('2026-10-04', i)] = 'BS';
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-10-04', seedV: 3, updated: 1, ex: ex2, wt: { '2026-10-04': 105 } }, 'en', 'plan');
  x = await numbers(o.page, /^Bike/); console.log('in the break:', x);
  assert.strictEqual(x.lbl, "Week 2's numbers (plan week 9)");
  assert.strictEqual(x.note, "Brought back 3 weeks after 4 weeks without a ride. These go up a week for every 7 rides you do: 7 more to week 3's numbers.");
  await o.ctx.close();
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-10-04', seedV: 3, updated: 1, ex: ex2, wt: { '2026-10-04': 105 } }, 'en', 'prog');
  console.log('in the break, progress:', await txt(o.page.locator('.train-now')));
  assert.ok(/Strength week 2's numbers, brought back 3 weeks after 4 weeks without a circuit\. 3 more circuits to week 3's\./.test(await txt(o.page.locator('.train-now'))));
  console.log('earlier weeks:', await o.page.locator('.ex-oldw').count());
  assert.strictEqual(await o.page.locator('.ex-oldw').count(), 7, 'every week of the plan before last week (Oct 4 - Nov 15)');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 6. everything done for 12 weeks: the bike tops out at week 8 (plan week 13), no note
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-09-06', seedV: 3, updated: 1, ex: {}, wt: { '2026-09-06': 105 } }, 'en', 'plan');
  x = await numbers(o.page, /^Bike/); console.log('top:', x);
  assert.strictEqual(x.lbl, 'This week (week 13)'); assert.strictEqual(x.note, '');
  const bk = await exCard(o.page, /^Bike/);
  console.log('top bike rows:', await txt(bk.locator('.today-list')));
  assert.ok(/At minutes 15, 25, 35 and 45/.test(await txt(bk.locator('.today-list'))), "week 8's hard minutes");
  await o.ctx.close();
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-09-06', seedV: 3, updated: 1, ex: {}, wt: { '2026-09-06': 105 } }, 'en', 'prog');
  console.log('top progress:', await txt(o.page.locator('.train-now')));
  assert.ok(/Bike week 8's numbers, the last step up\.\s*Strength week 5's numbers, the last step up\./.test(await txt(o.page.locator('.train-now'))));
  await o.ctx.close();

  // 8. (Dec 15) a week without a ride takes a week back: rides Nov 8 - Dec 2 (25; a plan from Nov 8 has none of the
  // first days the page fills in), none Dec 3-9 (7 days), Thursday Dec 10: 18 rides, week 3, 3 more
  const ex8 = {}; for (let i = 25; i < 32; i++) ex8[ADD('2026-11-08', i)] = 'B';
  const st8 = { v: 1, mode: 'ongoing', start: '2026-11-08', seedV: 3, updated: 1, ex: ex8, wt: { '2026-11-08': 106 } };
  o = await open(b, st8, 'en', 'plan', '2026-12-10T10:00:00+02:00');
  x = await numbers(o.page, /^Bike/); console.log('7 days without a ride:', x);
  assert.strictEqual(x.lbl, "Week 3's numbers (plan week 5)");
  assert.strictEqual(x.note, "Brought back a week after 7 days without a ride. These go up a week for every 7 rides you do: 3 more to week 4's numbers.");
  assert.ok(/40/.test(await txt((await exCard(o.page, /^Bike/)).locator('.today-list .tot'))), '40 minutes, week 3');
  await o.ctx.close();
  o = await open(b, st8, 'ar', 'prog', '2026-12-10T10:00:00+02:00');
  console.log('AR, 7 days:', await txt(o.page.locator('.train-now')));
  assert.ok(/العجلة أرقام الأسبوع 3، رجعت أسبوع لورا بعد 7 أيام من غير عجلة\. فاضل 3 مرات وتوصل لأرقام الأسبوع 4\./.test(await txt(o.page.locator('.train-now'))));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  // 9. six days without one take nothing back: rides Nov 8 - Dec 3 (26), none Dec 4-9: week 4, 2 more
  const ex9 = {}; for (let i = 26; i < 32; i++) ex9[ADD('2026-11-08', i)] = 'B';
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-11-08', seedV: 3, updated: 1, ex: ex9, wt: { '2026-11-08': 106 } }, 'en', 'plan', '2026-12-10T10:00:00+02:00');
  x = await numbers(o.page, /^Bike/); console.log('6 days without a ride:', x);
  assert.strictEqual(x.lbl, "Week 4's numbers (plan week 5)");
  assert.strictEqual(x.note, "These go up a week for every 7 rides you do: 2 more to week 5's numbers.");
  await o.ctx.close();

  // 7. a new plan: week 1, both
  o = await open(b, { v: 1, mode: 'ongoing', start: '2026-12-03', seedV: 3, updated: 1, ex: {}, wt: { '2026-12-03': 102 } }, 'en', 'plan');
  x = await numbers(o.page, /^Bike/); console.log('first day:', x);
  assert.strictEqual(x.lbl, 'This week (week 1)'); assert.ok(/7 more to week 2's/.test(x.note));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
