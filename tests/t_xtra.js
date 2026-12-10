// food eaten on top of the plan (Dec 9): added with its calories under "How today went". It marks no meal; the meals
// still ahead give less for it, what the week can't take goes to the week after, and Progress shows it.
// Before anything is saved, a step shows the meals that would change, with the choice: add it and adjust the meals, add
// it and leave the meals as they are, or not at all.
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const PAGE = 'file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
const CLEAN = { v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, wt: { '2026-11-15': 105, '2026-11-29': 103.5 } };

async function open(b, lang, when, state) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/\/api\//, r => r.abort());
  await ctx.addInitScript(([s, l]) => {
    // the starting progress goes in on the first opening only (#seed): a reload keeps what the page saved
    if (location.hash !== '#seed' || localStorage.getItem('seifcut.state.v1')) return;
    localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
    localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light' }));
  }, [state || CLEAN, lang]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(when) });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(PAGE + '#seed'); await page.waitForTimeout(700);
  return { ctx, page, errs };
}
// The page opened again, as after a reload. (Dec 10: in the test browser the seeding script above sometimes finds the
// saved progress empty when a file:// page loads again, even a blank page with no script of ours, and then put the
// starting progress back over what the page had saved. So it seeds only on the first opening, and this opens the
// page again without #seed.)
async function again(ctx, page) {
  await page.goto(PAGE); await page.waitForTimeout(700);
  return page;
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1')));
// every meal card of the week on screen: its calories, and whether it says Adjusted (and why)
async function week(page) {
  const out = [];
  for (let d = 0; d < 7; d++) {
    await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(120);
    const rows = await page.evaluate(() => [...document.querySelectorAll('#view li.tl')].filter(li => li.querySelector('.kcal')).map(li => ({
      kcal: +(li.querySelector('.kcal').textContent.match(/\d+/) || [0])[0],
      adj: !!li.querySelector('.upd.mkx'),
      head: li.querySelector('.chg.mk .sub') ? li.querySelector('.chg.mk .sub').textContent : '',
      why: li.querySelector('.chg.mk .note') ? li.querySelector('.chg.mk .note').textContent : ''
    })));
    rows.forEach(r => out.push(Object.assign({ d }, r)));
  }
  await page.locator('[data-act="day"][data-d="' + (await page.evaluate(() => new Date().getDay())) + '"]').first().click(); await page.waitForTimeout(120);
  return out;
}
const total = rows => rows.reduce((a, r) => a + r.kcal, 0);
// as far as the step that shows what it would change
async function ask(page, kcal, name) {
  await page.locator('[data-act="xt-add"]').first().click(); await page.waitForTimeout(200);
  await page.locator('#xtKcal').fill(String(kcal));
  if (name) await page.locator('#xtName').fill(name);
  await page.locator('#sheet button[type="submit"]').click(); await page.waitForTimeout(500);
}
// that step: the meals it lists (dk: each one's calories against now; next: a meal of next week) and its choices
const preview = page => page.evaluate(() => ({
  open: !!document.querySelector('#sheet .xt-pv-btns'),
  rows: [...document.querySelectorAll('#sheet .pv-r')].map(li => ({ dk: +li.getAttribute('data-dk'), next: li.hasAttribute('data-next'), text: li.textContent })),
  none: !!document.querySelector('#sheet .xt-pv-none'),
  sum: document.querySelector('#sheet .xt-pv-sum') ? document.querySelector('#sheet .xt-pv-sum').textContent : '',
  hold: !!document.querySelector('#sheet [data-act="xt-go"][data-hold]')
}));
const GO = '[data-act="xt-go"]:not([data-hold])', HOLD = '[data-act="xt-go"][data-hold]';
async function add(page, kcal, name, hold) {
  await ask(page, kcal, name);
  await page.locator(hold ? HOLD : GO).click(); await page.waitForTimeout(400);
}
const none = async page => { const x = (await saved(page)).xtra; return !x || !Object.keys(x).length; };

(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'ar']) {
    // ---- Sunday before breakfast, a plan with no replacements: the week itself makes 400 kcal up
    let { ctx, page, errs } = await open(b, lang, '2026-12-06T05:00:00+02:00');
    const before = await week(page);
    assert.ok(before.length >= 15 && !before.some(r => r.adj), lang + ': a plain week to start with');
    // the sheet: the calories are asked for first, and nothing is saved without them
    await page.locator('[data-act="xt-add"]').first().click(); await page.waitForTimeout(200);
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'xtKcal', lang + ': the calories field has the focus');
    await page.locator('#sheet button[type="submit"]').click(); await page.waitForTimeout(200);
    assert.ok(await page.locator('#sheet .sheet').count(), lang + ': the sheet stays open without calories');
    assert.ok(/5000/.test(await page.locator('#toast').textContent()), lang + ': it says what to enter');
    assert.ok(await none(page), lang + ': nothing saved yet');
    await page.locator('#xtName').fill('Konafa'); await page.locator('#xtKcal').fill('400');
    await page.locator('#sheet button[type="submit"]').click(); await page.waitForTimeout(500);
    // first what it would change: the meals, the choices, and still nothing saved
    let pv = await preview(page);
    assert.ok(pv.open && pv.rows.length >= 2 && !pv.none, lang + ': it first shows the meals that would change');
    assert.ok(pv.rows.every(r => r.dk && !/undefined|NaN/.test(r.text)), lang + ': each with its calories: ' + JSON.stringify(pv.rows));
    assert.ok(pv.hold && pv.sum.length > 10, lang + ': with the choice to leave the meals as they are, and what the plan says');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'shT', lang + ': the focus is on that step\'s heading');
    assert.ok(await none(page), lang + ': nothing saved while it shows');
    // back to the number: what was typed is still there
    await page.locator('[data-act="xt-back"]').click(); await page.waitForTimeout(200);
    assert.strictEqual(await page.locator('#xtKcal').inputValue(), '400', lang + ': back: the calories are still there');
    assert.strictEqual(await page.locator('#xtName').inputValue(), 'Konafa', lang + ': and the name');
    await page.locator('#sheet button[type="submit"]').click(); await page.waitForTimeout(500);
    // not eating it: the sheet closes, nothing is saved and no meal changes
    await page.locator('[data-act="xt-no"]').click(); await page.waitForTimeout(300);
    assert.strictEqual(await page.locator('#sheet .sheet').count(), 0, lang + ': "not eating it" closes the sheet');
    assert.ok((await page.locator('#toast').textContent()).length > 5, lang + ': and says so');
    assert.ok(await none(page), lang + ': nothing saved');
    assert.ok(!(await week(page)).some(r => r.adj), lang + ': and no meal changed');
    // again, and this time added with the meals adjusted
    await ask(page, 400, 'Konafa');
    pv = await preview(page);
    await page.locator(GO).click(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('#sheet .sheet').count(), 0, lang + ': the sheet closes');
    let st = await saved(page), day = st.xtra['2026-12-06'], ids = Object.keys(day);
    assert.strictEqual(ids.length, 1); assert.deepStrictEqual(day[ids[0]], { n: 'Konafa', k: 400 });
    // no meal and no day gets marked for it
    assert.ok(!Object.keys(st.meal || {}).length && !Object.keys(st.diet || {}).length, lang + ': no meal or day marked');
    const log = await page.locator('.day-log').innerText();
    assert.ok(/Konafa/.test(log) && /400/.test(log) && !/undefined|NaN/.test(log), lang + ': listed under how the day went: ' + log);
    assert.ok((await page.locator('.xt-sum').innerText()).length > 20, lang + ': and what the plan does about it');
    const after = await week(page), adj = after.filter(r => r.adj);
    console.log(lang, 'week', total(before), '->', total(after), 'adjusted cards', adj.length, '|', await page.locator('.xt-sum').innerText());
    assert.ok(adj.length >= 2, lang + ': meals still ahead are adjusted');
    assert.ok(total(before) - total(after) >= 300 && total(before) - total(after) <= 470, lang + ': the week gives about that much less: ' + (total(before) - total(after)));
    // what the step before said is what happened: the same number of meals, the same calories
    const said = pv.rows.filter(r => !r.next);
    assert.strictEqual(adj.length, said.length, lang + ': as many meals changed as it listed');
    assert.strictEqual(total(after) - total(before), said.reduce((a, r) => a + r.dk, 0), lang + ': by the calories it listed');
    assert.ok(adj.every(r => /400/.test(r.why)), lang + ': each adjusted card says it is because of the 400 kcal');
    if (lang === 'en') assert.ok(adj.every(r => /extra food/.test(r.head)), 'en: and that it makes up for extra food');
    // Progress: the legend, the bar on the chart, the lists
    await page.locator('[data-act="tab"][data-v="prog"]').first().click(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('#wtChart rect.xt').count(), 1, lang + ': one bar on the chart');
    assert.ok(await page.locator('.chart-lg .sw-xt').count(), lang + ': the legend names it');
    assert.ok(/400/.test(await page.locator('.note.stick').innerText()), lang + ': counted since the start');
    assert.ok(/Konafa/.test(await page.locator('.wk-slips').first().innerText()), lang + ': in the week\'s day-by-day list');
    // a reload reads it back; junk beside it is dropped
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('seifcut.state.v1')); s.xtra['2026-12-06'].bad = { n: 'x', k: 100 }; s.xtra['2026-12-06'].xjunk1 = { n: 'x', k: 0 }; s.xtra['2026-12-06'].xjunk2 = { n: 'x', k: 99999 }; s.xtra.nonsense = { xabcd1: { k: 5 } }; localStorage.setItem('seifcut.state.v1', JSON.stringify(s)); });
    page = await again(ctx, page);
    await page.locator('[data-act="tab"][data-v="plan"]').first().click(); await page.waitForTimeout(300);
    assert.strictEqual(await page.locator('.xt-list li').count(), 1, lang + ': still one after a reload');
    // taken off again (a second tap confirms): the week is the plan's own again
    await page.locator('[data-act="xt-del"]').first().click(); await page.waitForTimeout(150);
    assert.strictEqual(await page.locator('.xt-list li').count(), 1, lang + ': one tap does not remove it');
    await page.locator('[data-act="xt-del"]').first().click(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('.xt-list li').count(), 0, lang + ': removed');
    st = await saved(page);
    assert.strictEqual(st.xtra['2026-12-06'][ids[0]], 0, lang + ': kept as taken off, so another device can\'t bring it back');
    assert.deepStrictEqual(Object.keys(st.xtra['2026-12-06']), ids, lang + ': and the junk is gone');
    assert.ok(!st.xtra.nonsense);
    const back = await week(page);
    assert.ok(!back.some(r => r.adj) && total(back) === total(before), lang + ': the week is as planned again');
    // added with the meals left as they are: it shows on the day and on Progress, and no meal changes for it
    await add(page, 400, 'Konafa', true);
    st = await saved(page);
    const held = Object.keys(st.xtra['2026-12-06']).filter(id => st.xtra['2026-12-06'][id]);
    assert.strictEqual(held.length, 1); assert.deepStrictEqual(st.xtra['2026-12-06'][held[0]], { n: 'Konafa', k: 400, h: 1 });
    assert.ok(/400/.test(await page.locator('.xt-sum').innerText()), lang + ': the day says its calories stay on top');
    assert.ok(!(await week(page)).some(r => r.adj), lang + ': left as they are: no meal is adjusted');
    page = await again(ctx, page);
    assert.strictEqual(await page.locator('.xt-list li').count(), 1, lang + ': still there after a reload');
    assert.ok(!(await week(page)).some(r => r.adj), lang + ': and still no meal adjusted');
    await page.locator('[data-act="tab"][data-v="prog"]').first().click(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('#wtChart rect.xt').count(), 1, lang + ': Progress shows it all the same');
    assert.deepStrictEqual(errs, [], lang + ': no page errors');
    await ctx.close();

    // ---- Saturday night, after the last meal: next week's meals make it up
    ({ ctx, page, errs } = await open(b, lang, '2026-12-12T23:30:00+02:00'));
    await ask(page, 500, '');
    const pvS = await preview(page);
    assert.ok(pvS.rows.length >= 2 && pvS.rows.every(r => r.next), lang + ': the step before says it is next week\'s meals that would change');
    await page.locator(GO).click(); await page.waitForTimeout(400);
    const sum = await page.locator('.xt-sum').innerText();
    st = await saved(page);
    assert.ok(st.mk && st.mk['2026-12-06'], lang + ': the week is closed at that moment, so it passes the calories on');
    const next = [];
    for (let d = 0; d < 6; d++) {   // the days of this week that are over show next week's cards
      await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(120);
      (await page.evaluate(() => [...document.querySelectorAll('#view li.tl')].filter(li => li.querySelector('.upd.mkx')).map(li => li.querySelector('.chg.mk .note') ? li.querySelector('.chg.mk .note').textContent : ''))).forEach(w => next.push(w));
    }
    console.log(lang, 'saturday night:', sum, '| next week adjusted cards', next.length);
    assert.ok(next.length >= 2 && next.every(w => /500/.test(w)), lang + ': next week\'s meals give less, and say why');
    assert.deepStrictEqual(errs, [], lang + ': no page errors');
    await ctx.close();
  }

  // ---- a day off the plan: nothing of that day is made up, so its extra food doesn't count either (English only)
  {
    const { ctx, page, errs } = await open(b, 'en', '2026-12-06T05:00:00+02:00');
    await add(page, 400, 'Konafa');
    assert.ok((await week(page)).some(r => r.adj));
    await page.locator('[data-act="off"][data-v="1"]').first().click(); await page.waitForTimeout(400);
    assert.ok(!(await week(page)).some(r => r.adj), 'off the plan: no meal is adjusted for it');
    await page.locator('[data-act="off"][data-v="0"]').first().click(); await page.waitForTimeout(400);
    assert.ok((await week(page)).some(r => r.adj), 'back on the plan: it counts again');
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  }
  // ---- a day of last week, added on Wednesday afternoon: last week is over, so the meals left this week give less for
  // it, and what they can't take stays (it moves on one week only). English only.
  {
    const { ctx, page, errs } = await open(b, 'en', '2026-12-09T14:00:00+02:00');
    for (let i = 0; i < 2; i++) { await page.locator('[data-act="wk-prev"]').first().click(); await page.waitForTimeout(200); }
    await page.locator('[data-act="day"][data-d="6"]').first().click(); await page.waitForTimeout(200);
    await page.locator('[data-act="xt-add"][data-k="2026-12-05"]').click(); await page.waitForTimeout(200);
    await page.locator('#xtKcal').fill('400');
    await page.locator('#sheet button[type="submit"]').click(); await page.waitForTimeout(500);
    const pvL = await preview(page);
    assert.ok(pvL.rows.length >= 1 && pvL.rows.every(r => !r.next && r.dk < 0), 'last week: the meals left this week would give less: ' + JSON.stringify(pvL.rows));
    assert.ok(/Don't add it/.test(await page.locator('[data-act="xt-no"]').innerText()), 'last week: the way out is "Don\'t add it"');
    await page.locator(GO).click(); await page.waitForTimeout(400);
    const stL = await saved(page);
    assert.ok(stL.xtra['2026-12-05'] && stL.mk && stL.mk['2026-11-29'], 'last week: saved on its day, and last week is closed so it passes the calories on');
    const sumL = await page.locator('.xt-sum').innerText();
    console.log('last week:', sumL);
    assert.ok(/400/.test(sumL) && /stays on top/.test(sumL), 'last week: its day says what became of the 400 kcal: ' + sumL);
    assert.deepStrictEqual(errs, []);
    await ctx.close();
  }
  await b.close();
  console.log('ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
