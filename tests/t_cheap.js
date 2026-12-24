// The cheaper replacements, the week's chicken top-up, and water in cups (Dec 24).
// - Canned sardines in place of the tuna, the plan's own low-fat yogurt (one whole big cup) in place of the qareesh, and
//   chicken breast with no capsule in place of the shrimp: each card, list and prep step names and weighs what is in use.
// - With one of them picked, the protein the week's replacements leave out comes back as chicken: every chicken piece
//   of the week is the same few grams bigger. Saturday's cutting, the bags, each card, its minutes, the list and the
//   week's balance all go by the bigger piece. A replacement picked after Saturday's bagging can't make a bagged piece
//   bigger: that week keeps its pieces.
// - Every water line says how much in cups as well as in bottles.
// The first part needs no browser; the second opens the page.
const path = require('path'), assert = require('assert');
const D = require(path.join(__dirname, '..', 'data', 'plan.json'));
const ENG = require(path.join(__dirname, '..', 'src', 'engine.js'));
ENG.init(D);
const strip = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const CHEAP = { tun: 'sar', qar: 'yog', shr: 'chkplain', sar: 'can', ora: 'apple' };
const arr = ENG.defaultArr();
function card(lang, d, bi, map, extra) {
  return ENG.dayBlock(lang, d, bi, Object.assign({ arr, perm: null, store: {}, subs: ENG.resolve(map) }, extra || {}));
}
function text(b) {
  const out = [strip(b.title), strip(b.kcal || '')];
  (b.body || []).forEach(x => {
    if (x.t === 'p') out.push(strip(x.html));
    if (x.t === 'ol' || x.t === 'ul') x.items.forEach(i => out.push(strip(i)));
    if (x.t === 'table') x.rows.forEach(r => out.push(r.map(strip).join(' | ')));
  });
  if (b.mk) b.mk.items.forEach(i => out.push(strip(i)));
  return out.join('\n');
}
function line(b, tag) {
  for (const e of b.body) if (e.t === 'table' && e.tags) { const i = e.tags.indexOf(tag); if (i >= 0) return e.rows[i].map(strip); }
  return null;
}
// every card of a week, every other meal, the first week's prep and both lists
function everything(lang, map, up, cook) {
  const subs = ENG.resolve(map), out = [];
  for (let d = 0; d < 7; d++) D.meta.days[d].blocks.forEach((mb, bi) => out.push(['day ' + d + '-' + bi, text(ENG.dayBlock(lang, d, bi, { arr, subs, up, cook: cook || {} }))]));
  for (const slot of ['B', 'L', 'D', 'S', 'O']) for (const A of ENG.altList(slot)) {
    const d = slot === 'S' || slot === 'O' ? 1 : ENG.HOME[slot][0], bi = slot === 'S' ? 4 : slot === 'O' ? 6 : D.sw.block[slot][d];
    out.push(['other meal ' + A.id, text(ENG.dayBlock(lang, d, bi, { arr, subs, up, alt: A.id }))]);
  }
  D[lang].before.blocks.forEach((_, bi) => out.push(['before ' + bi, text(ENG.beforeBlock(lang, bi, { subs, up, cook: cook || {} }))]));
  for (const key of ['first', 'weekly']) ENG.listGroups(lang, key, subs, null, up).forEach((g, gi) => out.push([key + ' list ' + gi, g.rows.map(r => r.map(strip).join(' | ')).join('\n')]));
  return out;
}
function week(map, up) {
  const subs = ENG.resolve(map), meals = [];
  for (let d = 0; d < 7; d++) D.meta.days[d].blocks.forEach((mb, bi) => {
    if (mb.cat !== 'meal') return;
    const m = { id: d + '-' + bi, d, bi, base: ENG.nutOf(ENG.dayBlock('en', d, bi, { arr, subs: {} }), {}), levers: [] };
    const cb = ENG.dayBlock('en', d, bi, { arr, subs, up }), slot = ENG.mkLever(d, bi, false);
    m.cur = ENG.nutOf(cb, subs);
    if (slot) m.levers = ENG.leversOf(cb, subs, slot, false, null);
    meals.push(m);
  });
  return ENG.balanceWeek(meals, 7, null, 0);
}
const P = D.nut.cols.indexOf('prot');

// ---------------------------------------------------------------- 1. the three replacements are there, in both languages
for (const [g, id] of [['tun', 'sar'], ['qar', 'yog'], ['shr', 'chkplain']]) {
  const a = ENG.altOf(g, id);
  assert.ok(a && a.en && a.ar && a.note && a.note.en && a.note.ar, g + '.' + id + ' has a name and a note in both languages');
  assert.strictEqual(a.top, 'chk', g + '.' + id + ' makes its protein up with chicken');
  assert.ok(Array.isArray(D.nut.foods[g + '.' + id]) && D.nut.foods[g + '.' + id].length === D.nut.cols.length, g + '.' + id + ' has its nutrition row');
}
assert.deepStrictEqual(D.nut.foods['tun.sar'], D.nut.foods['sar.can']);
assert.deepStrictEqual(D.nut.foods['qar.yog'], D.nut.foods.yog);
assert.deepStrictEqual(D.nut.foods['shr.chkplain'], D.nut.foods.chk, 'no capsule: plain chicken, with no omega-3 added');

// ---------------------------------------------------------------- 2. no top-up without one of them; minutes as the plan has them
assert.strictEqual(ENG.topUp({}), 0);
assert.strictEqual(ENG.topUp(ENG.resolve({ sar: 'can', tun: 'oil', qar: 'greek', ora: 'apple', shr: 'chicken' })), 0, 'the older replacements keep the make-up they had');
const sun = text(card('en', 0, 2, {})), mon = text(card('en', 1, 6, {})), tue = text(card('en', 2, 2, {}));
assert.ok(/air fryer at 200°C for 15–17 minutes; flip it at 8 minutes/.test(sun), sun);
assert.ok(/defrost setting for 5–6 minutes/.test(mon) && /air fryer at 200°C for 16–18 minutes; flip it at 9 minutes/.test(mon), mon);
assert.ok(/defrost setting for 4–5 minutes/.test(tue) && /air fryer at 200°C for 14–16 minutes; flip it at 8 minutes/.test(tue), tue);
const thuC = text(card('en', 4, 2, { shr: 'chicken' }));
assert.ok(/defrost setting for 4–5 minutes/.test(thuC) && /air fryer at 200°C for 14–16 minutes; flip it at 8 minutes/.test(thuC) && /omega-3 capsule/.test(thuC), thuC);
assert.ok(/من 15 لـ 17 دقيقة؛ اقلبها عند الدقيقة 8/.test(text(card('ar', 0, 2, {}))));

// ---------------------------------------------------------------- 3. the top-up: one number, on every piece, everywhere
const subs = ENG.resolve(CHEAP), up = ENG.topUp(subs);
console.log('top-up per piece:', up, 'g');
assert.ok(up >= 60 && up <= 150 && up % 5 === 0, 'a whole number of 5 g: ' + up);
assert.strictEqual(ENG.topUp(ENG.resolve(Object.assign({}, CHEAP, { chk: 'half' }))) > 0, true, 'still worked out when the plan\'s pieces are shared with beef');
const pcs = { sun: 200 + up, mon: 250 + up, tue: 150 + up, shr: 140 + up };
for (const lang of ['en', 'ar']) {
  const G = lang === 'en' ? ' g' : ' جرام';
  const S = card(lang, 0, 2, CHEAP, { up }), M = card(lang, 1, 6, CHEAP, { up }), T = card(lang, 2, 2, CHEAP, { up }), H = card(lang, 4, 2, CHEAP, { up }), A = card(lang, 6, 3, CHEAP, { up });
  assert.ok(line(S, 'chk').join(' ').includes(pcs.sun + G) && line(M, 'chk').join(' ').includes(pcs.mon + G) && line(T, 'chk').join(' ').includes(pcs.tue + G), lang + ': each card has its bigger piece');
  assert.ok(line(H, 'shr').join(' ').includes(pcs.shr + G) && line(A, 'shr').join(' ').includes(pcs.shr + G), lang + ': the chicken in place of the shrimp too');
  // the card says why, and its calories went up with the piece
  for (const [b, was] of [[S, 200], [M, 250], [T, 150], [H, 140]]) {
    assert.ok(b.mk && b.mk.items.some(x => x.includes(String(was + up)) && x.includes(String(was)) && x.includes(String(up))), lang + ': the card says the piece is bigger: ' + JSON.stringify(b.mk));
    assert.ok(b.mk.kcal > 0, lang + ': the calories it adds');
  }
  assert.strictEqual(parseInt(S.kcal, 10) - parseInt(card(lang, 0, 2, CHEAP).kcal, 10), Math.round(up * 1.2), lang + ': 120 kcal per 100 g of chicken more');
  // Saturday: the cutting and the bags
  const bag = text(card(lang, 6, 2, CHEAP, { up }));
  [pcs.sun, pcs.mon, pcs.tue, pcs.shr].forEach(g => assert.ok(bag.includes(String(g)), lang + ': Saturday bags the ' + g + ' g piece: ' + bag));
  assert.ok(!/\b(200|250|150|140) (g|جرام)/.test(bag.replace(/\d+ (g|جرام) ?(each|drained|كل)/g, '')), lang + ': no piece at its old weight on Saturday: ' + bag);
  // the lists
  for (const key of ['first', 'weekly']) {
    const g0 = ENG.listGroups(lang, key, subs, null, up)[0], rows = g0.rows.map(r => r.map(strip));
    assert.ok(rows[0][rows[0].length - 1].startsWith((850 + 4 * up) + G), lang + ' ' + key + ': the week\'s chicken: ' + rows[0]);
    assert.ok(rows[3][rows[3].length - 1].startsWith(2 * pcs.shr + G), lang + ' ' + key + ': the chicken for the molokhia: ' + rows[3]);
    assert.ok(g0.mk[0] && g0.mk[3], lang + ' ' + key + ': both lines say why they are more');
  }
}
// minutes follow the weight: longer than the plan's for the same piece, and never shorter for a heavier one
const mins = t => (/air fryer at 200°C for (\d+)–(\d+) minutes; flip it at (\d+)/.exec(t) || []).slice(1).map(Number);
const m0 = mins(text(card('en', 1, 6, {}))), m1 = mins(text(card('en', 1, 6, CHEAP, { up })));
assert.ok(m1.length === 3 && m1[0] > m0[0] && m1[1] === m1[0] + 2 && m1[2] >= m0[2], 'Monday\'s bigger piece cooks longer: ' + m0 + ' -> ' + m1);
const d0 = +(/defrost setting for (\d+)/.exec(text(card('en', 1, 6, {})))[1]), d1 = +(/defrost setting for (\d+)/.exec(text(card('en', 1, 6, CHEAP, { up })))[1]);
assert.ok(d1 > d0, 'and defrosts longer');
// a piece with its own minutes (thighs) keeps them, and its card says first to check the middle
const th = card('en', 0, 2, Object.assign({}, CHEAP, { chk: 'thigh' }), { up });
assert.ok(/^Changed this week: the piece is bigger/.test(strip(th.body.find(e => e.t === 'ol').items[0])), text(th));
assert.ok(!/^Changed this week: the piece is bigger/.test(strip(card('en', 0, 2, CHEAP, { up }).body.find(e => e.t === 'ol').items[0])), 'the plan\'s own breast has its minutes worked out: no such step');
// the soup's small piece of another dinner is bought for it: not one of the week's pieces
assert.ok(text(ENG.dayBlock('en', 0, 6, { arr, subs, up, alt: 'DV' })).includes('120 g'), 'the soup keeps its 120 g');

// ---------------------------------------------------------------- 4. with the top-up the week keeps its protein, within its calories
const W0 = week(CHEAP, 0), W1 = week(CHEAP, up);
const prot = W => (W.cur[P] + W.got[P]) / 7;
console.log('protein a day: plan', (W1.base[P] / 7).toFixed(1), '| replacements only', (W0.cur[P] / 7).toFixed(1), '| with the top-up', (W1.cur[P] / 7).toFixed(1), '| after the week\'s make-up', prot(W1).toFixed(1));
assert.ok(W0.cur[P] < W1.base[P] * 0.9, 'the replacements alone leave the week well short of protein');
assert.ok(Math.abs(W1.cur[P] - W1.base[P]) <= W1.base[P] * 0.01, 'the top-up alone puts it back, within 1%');
assert.deepStrictEqual(W1.short, [], 'nothing is left short: ' + W1.short);
assert.ok(Math.abs(W1.kcal) <= 70, 'the week stays at the plan\'s calories: ' + W1.kcal);
Object.keys(W1.byMeal).forEach(id => { const o = W1.byMeal[id]; assert.ok(!o.Q && !o.k && !o.e && !o.y, 'no extra yogurt, cans or eggs are needed for protein: ' + id + ' ' + JSON.stringify(o)); });

// ---------------------------------------------------------------- 5. what each replacement reads like
for (const lang of ['en', 'ar']) {
  const en = lang === 'en';
  // sardines in the tuna's dinner
  const U = card(lang, 4, 4, CHEAP), ut = text(U);
  assert.strictEqual(strip(U.title), en ? 'Sardine salad' : 'سلطة سردين');
  assert.ok(en ? /Canned sardines in oil \| .* \| 1 can \| 90 g drained/.test(ut) && /put the sardines on top/.test(ut) && /squeeze out as much oil as you can/.test(ut)
    : /سردين معلب بالزيت \| علبة \| 90 جرام مصفّية/.test(ut) && /وحط السردين فوقهم/.test(ut), ut);
  assert.ok(!/tuna|تونة/i.test(ut), lang + ': no tuna left on the card: ' + ut);
  assert.strictEqual(strip(card(lang, 4, 4, {}).title), en ? 'Tuna salad' : 'سلطة تونة', 'the plan\'s own dinner is as it was');
  assert.ok(text(card(lang, 4, 4, {})).includes(en ? '130 g drained' : '130 جرام مصفّية'));
  // one more can, when the week asks for it: the can in use
  const U2 = text(card(lang, 4, 4, CHEAP, { mk: { k: 1, kcal: 187 } }));
  assert.ok(en ? /2 cans of sardines, not 1/.test(U2) && /180 g drained/.test(U2) : /علبتين سردين بدل علبة/.test(U2) && /وحط السردين كله فوق/.test(U2), U2);
  assert.ok(en ? /2 cans of tuna, not 1/.test(text(card(lang, 4, 4, {}, { mk: { k: 1, kcal: 151 } }))) : /علبتين تونة بدل علبة/.test(text(card(lang, 4, 4, {}, { mk: { k: 1, kcal: 151 } }))));
  // yogurt where the qareesh was: one whole big cup, whatever the qareesh weighed
  let cups = 0;
  for (let d = 0; d < 7; d++) D.meta.days[d].blocks.forEach((mb, bi) => {
    const r = mb.cat === 'meal' ? line(card(lang, d, bi, CHEAP), 'qar') : null;
    if (!r) return;
    cups++;
    assert.ok(r.join(' | ').includes(en ? 'Low-fat yogurt' : 'زبادي لايت') && r.includes(en ? '1 big cup' : 'علبة كبيرة') && r.includes(en ? '150 g' : '150 جرام'), lang + ' ' + d + '-' + bi + ': ' + r.join(' | '));
  });
  assert.strictEqual(cups, 8, 'eight meals had qareesh');
  const wk = ENG.listGroups(lang, 'weekly', subs, null, up)[0].rows.map(r => r.map(strip));
  assert.ok(wk[6][wk[6].length - 1].startsWith(en ? '8 big cups of 150 g' : '8 علب كبيرة، 150 جرام العلبة'), wk[6].join(' | '));
  assert.ok(wk[5][wk[5].length - 1].startsWith(en ? '3 cans of 125 g (about 90 g drained each)' : '3 علب 125 جرام (حوالي 90 جرام مصفّية كل علبة)'), wk[5].join(' | '));
  assert.ok(ENG.listGroups(lang, 'weekly', {}, null)[0].rows[5].map(strip).pop() === (en ? '3 cans' : '3 علب'), 'the plan\'s tuna line is as it was');
  // one more can on the list keeps what follows the count
  const ex = ENG.listGroups(lang, 'weekly', subs, { tun: 1 }, up)[0].rows[5].map(strip).pop();
  assert.ok(ex.startsWith(en ? '4 cans of 125 g' : '4 علب 125 جرام'), ex);
  // chicken with no capsule
  const H = text(card(lang, 4, 2, CHEAP, { up }));
  assert.ok(!/capsule|كبسولة/.test(H), lang + ': no capsule: ' + H);
  assert.ok(/capsule|كبسولة/.test(text(card(lang, 4, 2, { shr: 'chicken' }))), 'the choice with the capsule still has it');
}

// ---------------------------------------------------------------- 6. nothing unfinished anywhere: no token left, no number missing
for (const lang of ['en', 'ar']) for (const [map, u] of [[CHEAP, up], [CHEAP, 0], [Object.assign({}, CHEAP, { chk: 'bone' }), up], [{ qar: 'yog' }, ENG.topUp(ENG.resolve({ qar: 'yog' }))], [{ tun: 'sar', chk: 'half', shr: 'half' }, 40]])
  for (const cook of [{}, { mon: 'ahead', wed: 'ahead' }]) everything(lang, map, u, cook).forEach(([where, t]) => {
    assert.ok(!/⟦|⟧|undefined|NaN/.test(t), lang + ' ' + where + ' ' + JSON.stringify(map) + ': something unfilled: ' + t.slice(0, 600));
    assert.ok(!/for {2}minutes|at {2}minutes|من {2}لـ|\(\)| {2}g\b/.test(t), lang + ' ' + where + ': a number is missing: ' + t.slice(0, 600));
  });

// ---------------------------------------------------------------- 7. water: cups as well as the bottle, on every line that has an amount
for (const lang of ['en', 'ar']) {
  const cup = lang === 'en' ? /cups?\b/ : /كوباي/;
  for (let d = 0; d < 7; d++) {
    const w = D[lang].days[d].water;
    assert.ok(cup.test(strip(w.head)) && /12/.test(strip(w.head)), lang + ' day ' + d + ': the day\'s water in cups: ' + strip(w.head));
    w.fills.forEach(f => assert.ok(cup.test(strip(f)), lang + ' day ' + d + ': each bottle in cups: ' + strip(f)));
    D.meta.days[d].blocks.forEach((mb, bi) => {
      const b = ENG.dayBlock(lang, d, bi, { arr, subs: {} });
      (b.body || []).forEach(e => (e.items || []).forEach(x => {
        const s = strip(x);
        if (/^(Water: |Fill the big water bottle|At 2:00 PM the water bottle|Put the water bottle|المية: |املا إزازة المية|الساعة 2:00 الضهر إزازة المية|حط إزازة المية)/.test(s)) assert.ok(cup.test(s), lang + ' ' + d + '-' + bi + ': no cups in: ' + s);
      }));
    });
  }
}
console.log('engine part: ok');

// ---------------------------------------------------------------- 8. in the page
const { chromium } = require('playwright');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
// Sunday Dec 6, 2026 starts a week; its food was bagged on Saturday Dec 5 at 2:00 PM
const PICKED_BEFORE = Date.parse('2026-12-01T10:00:00+02:00'), PICKED_AFTER = Date.parse('2026-12-08T10:00:00+02:00');
async function open(b, perm, at, lang, now) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo', locale: 'en-GB' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(([p, a, l]) => {
    if (!localStorage.getItem('seifcut.state.v1')) {
      const t = {}; Object.keys(p).forEach(g => { t['*|' + g] = a; });
      localStorage.setItem('seifcut.state.v1', JSON.stringify({ v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, sub: { perm: p, wk: {}, meal: {}, at: t }, wt: { '2026-11-15': 105.6 } }));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light' }));
    }
  }, [perm, at, lang]);
  const page = await ctx.newPage(), errs = [];
  await page.clock.install({ time: new Date(now) });
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|URL scheme "file" is not supported/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(FILE); await page.waitForTimeout(700);
  return { ctx, page, errs };
}
const T = async loc => (await loc.textContent()).replace(/\s+/g, ' ').trim();
async function dayText(page, d) {
  await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelectorAll('#view details.card').forEach(x => { x.open = true; }));
  await page.waitForTimeout(150);
  return T(page.locator('#view'));
}
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'ar']) {
    const en = lang === 'en', G = en ? ' g' : ' جرام';
    // a) picked before Saturday's bagging: this week's pieces are the bigger ones, on the cards and on Saturday's own card
    let o = await open(b, CHEAP, PICKED_BEFORE, lang, '2026-12-08T12:00:00+02:00');
    let sunT = await dayText(o.page, 0), monT = await dayText(o.page, 1), thuT = await dayText(o.page, 4);
    assert.ok(sunT.includes(pcs.sun + G) && monT.includes(pcs.mon + G) && thuT.includes(pcs.shr + G), lang + ': the page\'s cards have the bigger pieces');
    assert.ok(new RegExp(en ? 'Every chicken piece is ' + up + ' g bigger this week' : 'كل حتة فراخ أكبر بـ' + up + ' جرام الأسبوع ده').test(sunT), lang + ': and say why');
    assert.ok(en ? /Sardine salad/.test(thuT) && /1 big cup/.test(monT) : /سلطة سردين/.test(thuT) && /علبة كبيرة/.test(monT), lang + ': the sardine dinner and the cup of yogurt');
    assert.ok(!/⟦|undefined|NaN/.test(sunT + monT + thuT), lang + ': nothing unfilled on the page');
    const satT = await dayText(o.page, 6);
    [200, 250, 150].forEach(g => assert.ok(satT.includes(String(g + up)), lang + ': Saturday cuts the ' + (g + up) + ' g piece for next week'));
    // the shopping list: the week's chicken with the top-up
    await o.page.locator('[data-act="tab"][data-v="groc"]').first().click(); await o.page.waitForTimeout(400);
    const list = await T(o.page.locator('#view'));
    assert.ok(list.includes(String(850 + 4 * up).replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : '')) || list.includes(String(850 + 4 * up)), lang + ': the list has the week\'s chicken: ' + (850 + 4 * up) + ' in ' + list.slice(0, 500));
    assert.ok(en ? /8 big cups of 150 g/.test(list) && /3 cans of 125 g/.test(list) : /8 علب كبيرة/.test(list) && /3 علب 125 جرام/.test(list), lang + ': yogurt and sardines on the list');
    assert.deepStrictEqual(o.errs, [], o.errs.join('; '));
    await o.ctx.close();
    // b) picked on Tuesday, after that week's food was bagged: the days still ahead this week keep the pieces as they
    // were cut (Wednesday's dinner, and Thursday's chicken, bought for that lunch); next Saturday cuts the bigger ones,
    // and the Sunday tab, which shows next week's Sunday by now, already has its bigger piece
    o = await open(b, CHEAP, PICKED_AFTER, lang, '2026-12-08T12:00:00+02:00');
    const wedT = await dayText(o.page, 3), thu2 = await dayText(o.page, 4);
    assert.ok(!wedT.includes(pcs.mon + G) && wedT.includes('250' + G), lang + ': Wednesday\'s piece is the one that was bagged');
    assert.ok(!thu2.includes(pcs.shr + G) && thu2.includes('140' + G), lang + ': Thursday\'s chicken is not made bigger either');
    assert.ok(!/bigger this week|أكبر بـ/.test(wedT + thu2), lang + ': and no card says it is');
    const sat2 = await dayText(o.page, 6);
    [200, 250, 150].forEach(g => assert.ok(sat2.includes(String(g + up)), lang + ': next week is cut bigger: ' + (g + up)));
    sunT = await dayText(o.page, 0);
    assert.ok(sunT.includes(pcs.sun + G), lang + ': next Sunday has its bigger piece');
    assert.deepStrictEqual(o.errs, [], o.errs.join('; '));
    await o.ctx.close();
    // c) water in cups on the page
    o = await open(b, {}, PICKED_BEFORE, lang, '2026-12-08T12:00:00+02:00');
    const tu = await dayText(o.page, 2);
    assert.ok(en ? /12 cups of 250 g/.test(tu) && /First bottle \(6 cups\)/.test(tu) : /12 كوباية/.test(tu) && /أول إزازة \(6 كوبايات\)/.test(tu), lang + ': the day\'s water in cups');
    assert.deepStrictEqual(o.errs, [], o.errs.join('; '));
    await o.ctx.close();
  }
  await b.close();
  console.log('page part: ok');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
