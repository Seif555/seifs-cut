// whole loaves only, and the mackerel bought raw (Dec 24). Engine only, no browser.
// - Half a frozen loaf doesn't break in two neatly, loaves differ in size, and the half left over is a nuisance: no meal
//   uses half a loaf, and when the week's make-up takes something out of a meal, it is the whole loaf, never half.
// - The supermarket's mackerel is sometimes salted, pickled or smoked (already cooked, very salty): the list asks for it
//   raw, and Friday's card says first what to do if it isn't, before any salt goes in or the air fryer comes on.
const path = require('path'), assert = require('assert');
const D = require(path.join(__dirname, '..', 'data', 'plan.json'));
const ENG = require(path.join(__dirname, '..', 'src', 'engine.js'));
ENG.init(D);
const strip = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const MY = { sar: 'can', tun: 'oil', qar: 'greek', ora: 'apple' };
const arr = ENG.defaultArr();
function card(lang, d, bi, map, extra) {
  return ENG.dayBlock(lang, d, bi, Object.assign({ arr, perm: null, store: {}, subs: ENG.resolve(map) }, extra || {}));
}
function text(b) {
  const out = [strip(b.title)];
  (b.body || []).forEach(x => {
    if (x.t === 'p') out.push(strip(x.html));
    if (x.t === 'ol' || x.t === 'ul') x.items.forEach(i => out.push(strip(i)));
    if (x.t === 'table') x.rows.forEach(r => out.push(r.map(strip).join(' | ')));
  });
  return out;
}
const HALF = /half a loaf|½ loaf|half the bread|نص رغيف|نص العيش|نص الرغيف/;

// 1. Friday's mackerel lunch: the check comes first, in both languages; not for tilapia or sardines
const first = strip(card('en', 5, 1, MY).body.find(x => x.t === 'ol').items[0]);
console.log('Fri, first step:', first);
assert.ok(/^First, look at the mackerel: it should be raw\. If it's salted, pickled or smoked, it's already cooked and very salty: leave out every bit of salt below, skip the air fryer, and eat about 80 g of it as it is/.test(first), first);
const ar = strip(card('ar', 5, 1, MY).body.find(x => x.t === 'ol').items[0]);
assert.ok(/^الأول بص على الماكريل: المفروض يكون ني\./.test(ar), ar);
for (const m of ['tilapia', 'sar']) {
  const s = text(card('en', 5, 1, Object.assign({}, MY, { mac: m })));
  assert.ok(!s.some(l => /First, look at the mackerel/.test(l)), m + ': no mackerel check');
}
// moved to another day, the meal keeps its check
const moved = ENG.swapArr(arr, 'L', 5, 4);
const mv = ENG.dayBlock('en', 4, 2, { arr: moved, perm: null, store: {}, subs: ENG.resolve(MY) });
if (/Mackerel/.test(strip(mv.title))) assert.ok(/^First, look at the mackerel/.test(strip(mv.body.find(x => x.t === 'ol').items[0])), 'moved lunch keeps the check');

// 2. the lists ask for it raw
for (const key of ['first', 'weekly']) {
  const row = ENG.listGroups('en', key, ENG.resolve(MY), {})[0].rows.map(r => r.map(strip).join(' | ')).find(s => /^Mackerel/.test(s));
  console.log(key + ':', row);
  assert.ok(/1 piece of 120 g, raw \(not salted, pickled or smoked\)$/.test(row), row);
  const rowA = ENG.listGroups('ar', key, ENG.resolve(MY), {})[0].rows.map(r => r.map(strip).join(' | ')).find(s => /^ماكريل/.test(s));
  assert.ok(/نيّة \(مش مملحة ولا مخللة ولا مدخنة\)/.test(rowA), rowA);
}

// 3. no half loaf on any card of the week, in any language, nor in the other meals or the snack bag
for (const lang of ['en', 'ar']) for (let d = 0; d < 7; d++) for (let bi = 0; bi < D[lang].days[d].blocks.length; bi++) {
  text(card(lang, d, bi, MY)).forEach(l => assert.ok(!HALF.test(l), lang + ' day ' + d + ' card ' + bi + ': ' + l));
}
for (const k of Object.keys(D.sw.blocks)) for (const lang of ['en', 'ar']) {
  const b = D.sw.blocks[k][lang];
  b.body.forEach(x => {
    const items = x.t === 'table' ? x.rows.map(r => r.join(' | ')) : x.items || [x.html || ''];
    items.forEach(s => { const f = strip(ENG.fill(s, lang, ENG.resolve(MY), {})); assert.ok(!HALF.test(f), k + ' ' + lang + ': ' + f); });
  });
}
Object.keys(D.sw.altmeals).forEach(slot => D.sw.altmeals[slot].forEach(a => { if (a.pack) ['en', 'ar'].forEach(lang => assert.ok(!HALF.test(strip(ENG.fill(a.pack[lang], lang, ENG.resolve(MY), {}))), a.id + ' pack')); }));
// the three that had half a loaf: a whole one now, and their calories with it
for (const [k, kc] of [['bshak', 600], ['bomlt', 615], ['sqar', 295]]) {
  const b = D.sw.blocks[k].en, tb = b.body.find(x => x.t === 'table'), i = tb.tags.indexOf('brd');
  assert.strictEqual(tb.amts[i], 90, k + ': a whole loaf');
  assert.strictEqual(parseInt(b.kcal, 10), kc, k + ' kcal');
  assert.ok(Math.abs(ENG.nutOf(JSON.parse(JSON.stringify(b)), ENG.resolve({}))[0] - kc) <= 3, k + ': label matches what is on the plate');
}

// 4. the week's make-up: the bread comes out whole, never half
const bf = card('en', 5, 0, MY, { mk: { b: 1 } }), bft = text(bf);
console.log('make-up, bread out:', bft.filter(l => /bread|Bread/.test(l)).join(' / '));
assert.ok(bft.some(l => /^Brown baladi bread, from the freezer \| .* \| none today/.test(l)), bft.join('\n'));
assert.ok(bft.some(l => l === 'Changed today: no bread with this meal; it stays in the freezer.'));
assert.ok(bft.includes('No bread with this meal today.') && !bft.some(l => /air fryer at 180°C for 3 minutes, or microwave/.test(l)), 'the warming step says so');
const bfa = text(card('ar', 5, 0, MY, { mk: { b: 1 } }));
assert.ok(bfa.some(l => /مش النهارده/.test(l)) && bfa.some(l => /^متغيّر النهارده: من غير عيش في الأكل ده؛ يفضل في الفريزر\.$/.test(l)), bfa.join('\n'));
const lev = ENG.leversOf(JSON.parse(JSON.stringify(D.en.days[5].blocks[0])), ENG.resolve(MY), 'B').find(l => l.t === 'b');
assert.ok(lev && Math.abs(lev.vec[0] + 90 * 2.6) < 1, 'the bread lever takes the whole 90 g loaf: ' + (lev && lev.vec[0]));
console.log('ok');
