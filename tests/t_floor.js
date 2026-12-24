// The week's make-up never takes a day under the plan's lightest day (Dec 24). Engine only, no browser.
// The week was balanced as one sum: with some replacements the bread came off both office days and the food that put
// the protein back went on Thursday, so some days ended far lighter than any day of the plan. With dayFloor a day may
// end no lighter than the plan's lightest day (less a small tolerance); without it the result is what it always was.
const path = require('path'), assert = require('assert');
const D = require(path.join(__dirname, '..', 'data', 'plan.json'));
const ENG = require(path.join(__dirname, '..', 'src', 'engine.js'));
ENG.init(D);
const arr = ENG.defaultArr(), TOL = 25;
function week(map, floor) {
  const subs = ENG.resolve(map), up = ENG.topUp(subs), meals = [];
  for (let d = 0; d < 7; d++) D.meta.days[d].blocks.forEach((mb, bi) => {
    if (mb.cat !== 'meal') return;
    const m = { id: d + '-' + bi, d, bi, base: ENG.nutOf(ENG.dayBlock('en', d, bi, { arr, subs: {} }), {}), levers: [] };
    const cb = ENG.dayBlock('en', d, bi, { arr, subs, up }), slot = ENG.mkLever(d, bi, false);
    m.cur = ENG.nutOf(cb, subs);
    if (slot) m.levers = ENG.leversOf(cb, subs, slot, false, null);
    meals.push(m);
  });
  const r = floor == null ? ENG.balanceWeek(meals, 7, null, 0) : ENG.balanceWeek(meals, 7, null, 0, { dayFloor: floor });
  const plan = [0, 0, 0, 0, 0, 0, 0], got = [0, 0, 0, 0, 0, 0, 0];
  meals.forEach(m => { plan[m.d] += m.base[0]; got[m.d] += m.cur[0] + (r.addV[m.id] ? r.addV[m.id][0] : 0); });
  return { r, plan, got };
}
const SETS = {
  'as written': {},
  'saved choices': { sar: 'can', tun: 'oil', qar: 'greek', ora: 'apple' },
  'saved choices, canned mushrooms': { sar: 'can', tun: 'oil', qar: 'greek', ora: 'apple', mus: 'canned' },
  'cheaper set': { tun: 'sar', qar: 'yog', shr: 'chkplain', sar: 'can', ora: 'apple' },
  'thighs': { shr: 'chkthigh', chk: 'thigh' }, 'on the bone': { chk: 'bone', qar: 'regular', yog: 'greek' },
  'half and half': { chk: 'half', shr: 'half', qar: 'greek0', mus: 'peppers' }, 'sardines for mackerel': { mac: 'sar', sar: 'can', tun: 'oil' },
  'greek yogurt': { qar: 'greek' }, 'sardines for tuna': { tun: 'sar' }
};
let lifted = 0;
Object.keys(SETS).forEach(name => {
  const old = week(SETS[name], null), off = week(SETS[name], false), on = week(SETS[name], true);
  const low = Math.min.apply(null, on.plan);
  // 1. without the option nothing moves
  assert.strictEqual(JSON.stringify(off.r.byMeal), JSON.stringify(old.r.byMeal), name + ': the option off changes nothing');
  // 2. with it, no day ends under the plan's lightest day
  on.got.forEach((v, d) => assert.ok(v >= low - TOL - 0.5, name + ': day ' + d + ' ends under the plan\'s lightest day'));
  // 3. the protein is still put back
  assert.ok(on.r.short.indexOf('prot') < 0, name + ': protein is not left short');
  if (Math.min.apply(null, old.got) < low - TOL - 0.5) lifted++;
});
// the sets that used to end a day under the plan's lightest day are the reason for this test
assert.ok(lifted >= 5, 'several sets used to end a day under the plan\'s lightest day (' + lifted + ')');
// 4. the bread stays on a day that has no room to lose it
const on = week(SETS['saved choices'], true).r.byMeal;
assert.ok(!(on['1-1'] && on['1-1'].b), "Monday's breakfast keeps its bread");
console.log('ok: ' + Object.keys(SETS).length + ' sets, ' + lifted + ' of them lifted');
