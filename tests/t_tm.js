// A workout at another time of its day (Dec 15): the "Another time" sheet on the bike and strength cards, the card's new
// place and words, the cards around it, the Now/Next line, what is saved, back to the usual time; an office day; Friday
// in Arabic; saved values that make no sense
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', process.argv[2] || 'Seifs-Cut-Plan.html');
// a plan from Nov 8 (none of the first days the page fills in for a plan from Nov 15), nothing marked
const BASE = { v: 1, mode: 'ongoing', start: '2026-11-08', seedV: 3, updated: 1, wt: { '2026-11-08': 106 } };
// the progress goes in on the first opening only (#seed): see BUILD.md
async function open(b, st, lang, when) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([s, l]) => {
    if (location.hash !== '#seed') return;
    localStorage.setItem('seifcut.state.v1', JSON.stringify(s));
    localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light', ex: true, wake: true }));
  }, [st, lang]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(when) });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE + '#seed'); await page.waitForTimeout(700);
  return { ctx, page, errs, st: () => page.evaluate(() => JSON.parse(localStorage.getItem('seifcut.state.v1'))) };
}
const txt = async (loc) => ((await loc.textContent()) || '').replace(/\s+/g, ' ').trim();
const order = (p) => p.evaluate(() => [...document.querySelectorAll('#view ol.timeline > li')].map(li => li.id.replace('tl-', '')));
// a card's time (the first thing on it), its timing line, its steps
const when = (p, id) => txt(p.locator('#tl-' + id + ' summary .k > span').first());
const gap = (p, id) => txt(p.locator('#tl-' + id + ' summary .gap'));
const body = (p, id) => p.locator('#tl-' + id + ' .card-body').evaluate(e => e.textContent.replace(/\s+/g, ' '));
async function pick(p, id, v) {
  await p.locator('#tl-' + id + ' details.card').evaluate(d => d.open = true);
  await p.locator('#tl-' + id + ' [data-act="tm"]').click(); await p.waitForTimeout(250);
  const opts = (await p.locator('.sheet .opt .o-t').allTextContents()).map(s => s.replace(/\s+/g, ' ').trim());
  const usual = await txt(p.locator('.sheet .opt .o-s').first());
  if (v) { await p.locator('[data-act="tm-pick"][data-v="' + v + '"]').click(); await p.waitForTimeout(400); }
  return { opts, usual };
}
(async () => {
  const b = await chromium.launch();
  // 1. Tuesday Dec 15 at 8:25 PM: the bike after dinner
  let o = await open(b, BASE, 'en', '2026-12-15T20:25:00+02:00'), p = o.page;
  assert.deepStrictEqual(await order(p), ['2-0', '2-1', '2-2', '2-4', '2-5', '2-6', '2-7']);
  assert.strictEqual(await txt(p.locator('.status .flag')), 'Now'); assert.strictEqual(await p.locator('.status').getAttribute('data-b'), '5', 'the bike, now');
  let x = await pick(p, '2-5', null);
  console.log('Tuesday bike sheet:', x);
  assert.strictEqual(await txt(p.locator('#shT')), 'Bike: another time');
  assert.deepStrictEqual(x.opts, ['Its usual time Now', 'Before breakfast', 'After breakfast', 'After lunch', 'After dinner']);
  assert.strictEqual(x.usual, '8:20 PM');
  await p.locator('[data-act="tm-pick"][data-v="din"]').click(); await p.waitForTimeout(400);
  console.log('toast:', await txt(p.locator('#toast')));
  assert.strictEqual(await txt(p.locator('#toast')), 'Bike moved to after dinner on Tue, Dec 15. The meals stay as they are.');
  let s = await o.st();
  assert.deepStrictEqual(s.exAt, { '2026-12-15': { b: 'din' } });
  assert.deepStrictEqual(await order(p), ['2-0', '2-1', '2-2', '2-4', '2-6', '2-5', '2-7']);
  assert.strictEqual(await when(p, '2-5'), '1½ to 2 hours after dinner');
  assert.ok(/Another time/.test(await txt(p.locator('#tl-2-5 summary .k'))), 'its chip');
  assert.strictEqual(await gap(p, '2-5'), 'At least 1½ hours after dinner, and at least 1 hour before lights out.');
  assert.strictEqual(await txt(p.locator('#tl-2-5 [data-act="tm"]')), 'Change the time');
  assert.strictEqual(await gap(p, '2-4'), 'At least 1½ hours after lunch, and dinner can come straight after.');
  assert.strictEqual(await gap(p, '2-6'), 'Any time after the strength circuit (no need to wait), and at least 2 hours before lights out.');
  assert.ok((await body(p, '2-6')).includes('Start cooking at about 9:10 PM; you eat in about 20 minutes.'), 'dinner at 9:30 PM');
  assert.strictEqual(await gap(p, '2-7'), 'At least 2 hours after dinner, and 1 hour after the bike.');
  // no clock time: at 8:25 PM it is no longer "now", dinner is next
  assert.strictEqual(await txt(p.locator('.status .flag')), 'Next'); assert.strictEqual(await p.locator('.status').getAttribute('data-b'), '6');
  await p.locator('#tl-2-5').screenshot({ path: path.join(__dirname, 'out', 'shot_tm.png') });
  // back to its usual time
  x = await pick(p, '2-5', null);
  assert.deepStrictEqual(x.opts, ['Its usual time', 'Before breakfast', 'After breakfast', 'After lunch', 'After dinner Now']);
  await p.locator('[data-act="tm-pick"][data-v="usual"]').click(); await p.waitForTimeout(400);
  assert.strictEqual(await txt(p.locator('#toast')), 'Bike back at its usual time on Tue, Dec 15.');
  s = await o.st();
  assert.deepStrictEqual(s.exAt, { '2026-12-15': { b: '' } });
  assert.deepStrictEqual(await order(p), ['2-0', '2-1', '2-2', '2-4', '2-5', '2-6', '2-7']);
  assert.strictEqual(await when(p, '2-5'), '8:20 PM');
  assert.strictEqual(await gap(p, '2-6'), 'Any time after the bike (no need to wait), and at least 2 hours before lights out.');
  assert.strictEqual(await p.locator('.status').getAttribute('data-b'), '5');

  // 2. Monday (the tab shows Dec 21): an office day, so no "after lunch"; the bike before breakfast
  await p.locator('.days [data-d="1"]').click(); await p.waitForTimeout(300);
  x = await pick(p, '1-5', 'wake');
  console.log('Monday bike sheet:', x);
  assert.deepStrictEqual(x.opts, ['Its usual time Now', 'Before breakfast', 'After breakfast', 'After dinner']);
  assert.strictEqual(x.usual, 'When you get home');
  assert.strictEqual(await txt(p.locator('#toast')), 'Bike moved to before breakfast on Mon, Dec 21. The meals stay as they are.');
  s = await o.st();
  assert.deepStrictEqual(s.exAt['2026-12-21'], { b: 'wake' });
  assert.deepStrictEqual(await order(p), ['1-0', '1-5', '1-1', '1-2', '1-3', '1-4', '1-8', '1-6', '1-7']);
  assert.strictEqual(await when(p, '1-5'), 'Before breakfast');
  assert.strictEqual(await gap(p, '1-5'), 'Before breakfast is fine: drink a glass of water (about 250 g) first, and breakfast can come straight after.');
  assert.strictEqual(await gap(p, '1-4'), 'At least 3 hours after breakfast.', 'the office snack');
  assert.strictEqual(await when(p, '1-8'), 'When you get home', 'rice on');
  assert.ok((await body(p, '1-8')).includes('The rice looks after itself.') && !(await body(p, '1-8')).includes('Now the bike'));
  assert.strictEqual(await when(p, '1-6'), 'Before 11:00 PM', 'dinner at home');
  assert.strictEqual(await gap(p, '1-6'), 'At least 2 hours before lights out.');
  assert.ok((await body(p, '1-6')).includes('Start cooking as soon as you get home; you eat in about 25 minutes.'));
  assert.strictEqual(await gap(p, '1-7'), 'At least 2 hours after dinner.');
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 3. Arabic, Friday Dec 18: the strength circuit after dinner; the bike keeps its place, after lunch
  o = await open(b, BASE, 'ar', '2026-12-15T12:00:00+02:00'); p = o.page;
  await p.locator('.days [data-d="5"]').click(); await p.waitForTimeout(300);
  x = await pick(p, '5-3', null);
  assert.strictEqual(x.usual, 'على طول بعد تمارين القوة', "the bike's usual time on Friday");
  await p.locator('[data-act="sheet-close"]').click(); await p.waitForTimeout(200);
  x = await pick(p, '5-2', 'din');
  console.log('Friday strength sheet (AR):', x);
  assert.deepStrictEqual(x.opts, ['في ميعادها العادي دلوقتي', 'قبل الفطار', 'بعد الفطار', 'بعد العشا']);
  assert.strictEqual(x.usual, 'بعد الغدا بساعة ونص لساعتين');
  assert.strictEqual(await txt(p.locator('#toast')), 'تمارين القوة اتنقلت بعد العشا، الجمعة 18 ديسمبر. الأكل زي ما هو.');
  assert.deepStrictEqual(await order(p), ['5-0', '5-1', '5-3', '5-4', '5-2', '5-5']);
  assert.strictEqual(await when(p, '5-2'), 'بعد العشا بساعة ونص لساعتين');
  assert.strictEqual(await gap(p, '5-2'), 'على الأقل ساعة ونص بعد العشا، وعلى الأقل ساعة قبل النوم.');
  assert.strictEqual(await when(p, '5-3'), 'بعد الغدا بساعة ونص لساعتين');
  assert.strictEqual(await gap(p, '5-3'), 'على الأقل ساعة ونص بعد الغدا، والعشا ممكن ييجي على طول بعدها.');
  assert.strictEqual(await gap(p, '5-1'), 'على الأقل 3 ساعات بعد الفطار، وعلى الأقل ساعة ونص قبل العجلة.', 'lunch');
  assert.ok(/وقت تاني/.test(await txt(p.locator('#tl-5-2 summary .k'))));
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();

  // 4. saved values that make no sense are dropped; "after lunch" on an office day is left alone
  const odd = Object.assign({}, BASE, { exAt: { '2026-12-15': { b: 'xyz', s: 'lun' }, 'not-a-day': { b: 'din' }, '2026-12-21': { b: 'lun' } } });
  o = await open(b, odd, 'en', '2026-12-15T12:00:00+02:00'); p = o.page;
  assert.deepStrictEqual(await order(p), ['2-0', '2-1', '2-2', '2-4', '2-5', '2-6', '2-7']);
  assert.strictEqual(await when(p, '2-4'), '1½ to 2 hours after lunch', 'the circuit after lunch');
  assert.strictEqual(await when(p, '2-5'), '8:20 PM', 'the bike where it was');
  assert.strictEqual(await gap(p, '2-5'), 'At least 1½ hours after lunch, and dinner can come straight after.');
  await p.locator('.days [data-d="1"]').click(); await p.waitForTimeout(300);
  assert.strictEqual(await when(p, '1-5'), 'When you get home');
  assert.ok(!/Another time/.test(await txt(p.locator('#tl-1-5 summary .k'))));
  // a change saves the progress as the page read it
  await p.locator('.days [data-d="2"]').click(); await p.waitForTimeout(300);
  await pick(p, '2-4', 'usual');
  s = await o.st();
  assert.deepStrictEqual(s.exAt, { '2026-12-15': { s: '' }, '2026-12-21': { b: 'lun' } });
  assert.deepStrictEqual(o.errs, []);
  await o.ctx.close();
  await b.close();
  console.log('OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
