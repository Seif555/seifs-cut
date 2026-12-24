/* Swap + replacement engine for Seif's Cut. Pure functions over the templated plan data. */
var ENG = (function () {
  'use strict';
  var D, ING, SW;
  var POSS = ["Sunday's", "Monday's", "Tuesday's", "Wednesday's", "Thursday's", "Friday's", "Saturday's"];
  var DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY_AR = ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  var WFH = { 0: 1, 2: 1, 4: 1 }, OFF = { 5: 1, 6: 1 };
  var HOME = { B: [0, 1, 2, 3, 4, 5, 6], L: [0, 2, 4, 5, 6], D: [0, 2, 4, 5, 6] };
  var SLOT = /⟦([a-z]+)\.([^⟧]+)⟧/g;

  function init(data) { D = data; ING = data.ing; SW = data.sw; markKinds(); }
  // What each ingredient line is, the same in both languages (worked out from the English lines once): the key for
  // "I didn't have it". A tagged line is its ingredient; plain food lines get a kind; spices, salt and water get none.
  function kindOf(name, tag) {
    name = plain(name);
    if (/^or /.test(name) || /^Water\b/.test(name)) return null;
    if (tag) { var tl0 = tagList(tag), tj = tl0.join('+'); if (tl0.length === 1 && ING[tl0[0]] && ING[tl0[0]].noSkip) return null; return tj === 'tom+cuc' ? 'salad' : tj; }
    if (/^Eggs?\b/.test(name)) return 'egg';
    if (/^Tomato and cucumber/.test(name)) return 'salad';
    if (/^Tomato(es)?\b/.test(name)) return 'tom';
    if (/^Cucumbers?\b/.test(name)) return 'cuc';
    if (/^Canned ful/.test(name)) return 'ful';
    if (/^Lentil soup/.test(name)) return 'soup';
    if (/^Onions?\b/.test(name)) return 'oni';
    if (/^Lemons?\b/.test(name)) return 'lem';
    if (/^Garlic\b/.test(name)) return 'gar';
    if (/^Almonds\b/.test(name)) return 'alm';
    return null;
  }
  function kindsOf(e) {
    var seen = {};
    return e.rows.map(function (r, i) {
      var k = kindOf(r[0], e.tags && e.tags[i]);
      if (!k) return null;
      seen[k] = (seen[k] || 0) + 1;
      return seen[k] > 1 ? k + '#' + seen[k] : k;
    });
  }
  function markPair(en, ar) {
    if (!en || !en.body) return;
    en.body.forEach(function (e, ti) {
      if (e.t !== 'table' || plain(e.head[0]) !== 'Ingredient') return;
      e.kinds = kindsOf(e);
      var a = ar && ar.body && ar.body[ti];
      if (a && a.t === 'table' && a.rows.length === e.rows.length) a.kinds = e.kinds.slice();
    });
  }
  function markKinds() {
    D.en.days.forEach(function (day, d) { day.blocks.forEach(function (b, bi) { markPair(b, D.ar.days[d].blocks[bi]); }); });
    if (D.en.before) D.en.before.blocks.forEach(function (b, bi) { markPair(b, D.ar.before.blocks[bi]); });
    Object.keys(SW.blocks || {}).forEach(function (k) { markPair(SW.blocks[k].en, SW.blocks[k].ar); });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---------------------------------------------------------------- alternatives
  function altOf(ing, id) {
    if (!ING[ing] || !id) return null;
    var a = ING[ing].alts;
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  function resolve(map) { // {ing: altId} -> {ing: alt}
    var out = {};
    for (var k in map) if (map.hasOwnProperty(k)) { var a = altOf(k, map[k]); if (a) out[k] = a; }
    return out;
  }
  function r5(x) { return Math.max(5, Math.round(x / 5) * 5); }
  // weighed to 5 g, or to the gram (nuts)
  function rnd(ing, x) { var q = (ING[ing] && ING[ing].rnd) || 5; return q === 5 ? r5(x) : Math.max(q, Math.round(x / q) * q); }
  function factor(ing, alt) { return alt && (alt.mode === 'kcal' || alt.mode === 'cups') ? ING[ing].k / alt.k : 1; }
  // cups: whole cups only (Greek yogurt in place of qareesh), as close to the calories as whole cups get, at least one
  // (Dec 24) alt.max: never more than that many cups for one line (one big cup of low-fat yogurt where the plan has qareesh)
  function wholeCups(ing, alt, g) { var n = Math.max(1, Math.round(g * factor(ing, alt) / alt.g)); return (alt.max ? Math.min(alt.max, n) : n) * alt.g; }
  // Nov 26: piece for piece (a pepper or a carrot for each tomato or cucumber): the same number of pieces, at the new piece's weight
  function pieces(ing, g) { return Math.max(1, Math.round(g / (ING[ing].pcg || g || 1))); }
  function scaled(ing, alt, g) {
    if (alt && alt.mode === 'piece') return pieces(ing, g) * alt.pcg;
    if (alt && alt.mode === 'unit') return alt.g;
    if (alt && alt.mode === 'cups') return wholeCups(ing, alt, g);
    return alt && alt.mode === 'kcal' ? rnd(ing, g * factor(ing, alt)) : g;
  }
  function cooked(ing, alt, c) {
    // Dec 10: part of the piece ("part": half the chicken, lean beef for the other half): the piece is cooked whole and
    // the plate gets its share of it
    if (alt && alt.mode === 'part') return r5(c * alt.share);
    if (alt && alt.mode === 'unit') return alt.g;
    if (alt && alt.mode === 'cups') return wholeCups(ing, alt, c);
    if (!alt || alt.mode !== 'kcal') return c;
    var y0 = ING[ing].y || 1, y1 = alt.y || y0;
    return r5(c * factor(ing, alt) * y1 / y0);
  }
  // Dec 10: what shares the plate with a food only partly eaten (alt.plus: lean beef for the other half, by calories):
  // grams of it, raw and cooked, for the plan's amount of that food
  function plusRate(ing, alt) { return alt && alt.plus ? (1 - alt.share) * ING[ing].k / alt.plus.k : 0; }
  function plusRaw(ing, alt, base) { return r5(base * plusRate(ing, alt)); }
  function plusCooked(ing, alt, base) { return r5(base * plusRate(ing, alt) * alt.plus.y); }
  // "#150+150", "@150+150": each part scaled on its own (a meal's whole cups), then added up
  function partsOf(ing, alt, rest) { return rest.split('+').reduce(function (a, x) { return a + scaled(ing, alt, +x); }, 0); }
  // how many, for nuts and seeds: "about 12" (almonds), "about 7 halves" (walnuts), "about 1½ level tablespoons" (seeds:
  // Dec 10, level said out loud, as a heaped spoon of seeds is half as much again)
  function countOf(ing, alt, g, lang) {
    var en = lang === 'en', tbg = alt ? alt.tbg : ING[ing].tbg, pcw = alt ? alt.pcw : ING[ing].pcw;
    if (tbg) {
      var q = Math.max(0.5, Math.round(g / tbg * 2) / 2), w = Math.floor(q), h = q > w;
      if (en) return 'about ' + (w || '') + (h ? '½' : '') + ' level tablespoon' + (q > 1 ? 's' : '');
      var hs = h ? ' ونص' : '';
      if (!w) return 'حوالي نص معلقة كبيرة مسطوحة';
      return 'حوالي ' + (w === 1 ? 'معلقة كبيرة' + hs + '، مسطوحة' : w === 2 ? 'معلقتين كبار' + hs + '، مسطوحين' : w + ' معالق كبيرة' + hs + '، مسطوحة');
    }
    var n = Math.max(1, Math.round(g / (pcw || 1)));
    if (en) return 'about ' + n + field(ing, 'cntU', alt);
    return 'حوالي ' + n + ' ' + (n >= 3 && n <= 10 ? field(ing, 'cntUAp', alt) || field(ing, 'cntUA', alt) : field(ing, 'cntUA', alt));
  }
  function tbsp(g, lang, approx) {
    var n = Math.round(g / 12.5) / 2;
    if (!approx) return lang === 'en' ? n + ' heaped tablespoons' : n + ' معالق كبيرة مليانة';
    var w = Math.floor(n), h = n - w >= 0.5;
    if (lang === 'en') return 'about ' + (w ? w : '') + (h ? '½' : '') + ' heaped tablespoon' + (n > 1 ? 's' : '');
    var ns = h ? ' ونص' : '';
    if (w <= 1) return 'حوالي معلقة' + ns + ' كبيرة مليانة';
    if (w === 2) return 'حوالي معلقتين' + ns + ' كبار مليانين';
    return 'حوالي ' + w + ' معالق' + ns + ' كبيرة مليانة';
  }
  function glass(g, lang, approx) {
    var r = g / 200;
    // two glasses or more (a week's list): to the half glass
    if (r >= 1.75) {
      var q = Math.round(r * 2) / 2, w = Math.floor(q), h = q > w, ex = !approx && !h && Math.abs(r - q) < 0.06;
      if (lang === 'en') return (ex ? '' : 'about ') + w + (h ? '½' : '') + ' glasses';
      var wa = w === 2 ? 'كوبايتين' : w + (w <= 10 ? ' كوبايات' : ' كوباية');
      return (ex ? '' : 'حوالي ') + wa + (h ? ' ونص' : '');
    }
    if (!approx || (r > 0.88 && r <= 1.12)) return lang === 'en' ? '1 glass' : 'كوباية';
    if (r <= 0.88) return lang === 'en' ? 'a little under 1 glass' : 'أقل من كوباية بشوية';
    if (r <= 1.25) return lang === 'en' ? 'a little over 1 glass' : 'كوباية وشوية';
    if (r <= 1.45) return lang === 'en' ? 'about 1⅓ glasses' : 'حوالي كوباية وتلت';
    return lang === 'en' ? 'about 1½ glasses' : 'حوالي كوباية ونص';
  }
  var GCUP = 170;
  // alt (Dec 24): the yogurt in use, for its cup's size (alt.g) and what its cup is called (alt.cupW: "big cup")
  function cups(g, lang, whole, alt) {
    var per = (alt && alt.g) || GCUP, W = alt && alt.cupW;
    // whole cups are counted, not guessed: "1 cup", "2 cups"
    if (whole) {
      var c = Math.max(1, Math.round(g / per));
      if (W) return lang === 'en' ? c + ' ' + W.en[c > 1 ? 1 : 0] : c === 1 ? W.ar[0] : c === 2 ? W.ar[1] : c + ' ' + (c <= 10 ? W.ar[2] : W.ar[0]);
      if (lang === 'en') return c + ' cup' + (c > 1 ? 's' : '');
      return c === 1 ? 'علبة' : c === 2 ? 'علبتين' : c + (c <= 10 ? ' علب' : ' علبة');
    }
    var q = Math.max(0.25, Math.round(g / per * 4) / 4), w = Math.floor(q), fr = q - w;
    if (lang === 'en') return 'about ' + (w || '') + (fr === 0.25 ? '¼' : fr === 0.5 ? '½' : fr === 0.75 ? '¾' : '') + ' cup' + (q > 1 ? 's' : '');
    var fa = fr === 0.25 ? 'ربع' : fr === 0.5 ? 'نص' : fr === 0.75 ? 'تلت ربع' : '';
    if (!w) return 'حوالي ' + fa + ' علبة';
    var wa = w === 1 ? 'علبة' : w === 2 ? 'علبتين' : w + (w <= 10 ? ' علب' : ' علبة');
    return 'حوالي ' + wa + (fa ? ' و' + fa : '');
  }
  // a weight as a kitchen measure (for the replacement sheet and the lists): spoons, glasses, cups, how many
  function measure(ing, alt, g, lang) {
    var en = lang === 'en', n;
    if (!(g > 0)) return '';
    if (ing === 'qar') return isGreek('qar', alt) ? cups(g, lang, alt.mode === 'cups', alt) : tbsp(g, lang, true);
    if (ing === 'yog') return isGreek('yog', alt) ? cups(g, lang, true) : alt && alt.id === 'rayeb' ? glass(g, lang, true) : whole(g / 150, lang, ['cup', 'cups', 'علبة', 'علبتين', 'علب']);
    if (ing === 'ray') return glass(g, lang, true);
    if (ing === 'alm') return countOf('alm', alt, g, lang);
    if (ing === 'gar') { if (alt) return tsp(g / 6, lang); n = Math.max(1, Math.round(g / 3)); return en ? n + (n === 1 ? ' clove' : ' cloves') : n === 1 ? 'فص' : n + (n <= 10 ? ' فصوص' : ' فص'); }
    if (ing === 'oat') { n = Math.max(1, Math.round(g / 10)); return en ? 'about ' + n + ' heaped tablespoons' : 'حوالي ' + n + ' معالق كبيرة مليانة'; }
    if (ing === 'len') { n = Math.max(1, Math.round(g / 17)); return en ? 'about ' + n + ' heaped tablespoons' : 'حوالي ' + n + ' معالق كبيرة مليانة'; }
    // Nov 25: the rest, so every choice in a replacement sheet says it in things you can count or scoop
    var id = alt ? alt.id : '';
    if (ing === 'chk' || (ing === 'shr' && (id === 'chicken' || id === 'chkplain'))) {
      if (id === 'turkey' || id === 'beef') return '';   // sold as one piece of any size: weighed
      if (id === 'thigh') return approx(g / 100, lang, ['thigh', 'thighs', 'ورك', 'وركين', 'وراك']);
      // a breast or a leg is cut to the plan's piece: about how much of one
      n = g / (id === 'bone' ? 250 : id === 'leg' ? 255 : 200);
      var lg = id === 'leg';
      if (en) return 'about ' + frac(n, true) + ' ' + (n > 1.1 ? (lg ? 'legs' : 'breasts') : (lg ? 'leg' : 'breast'));
      var q = Math.max(0.25, Math.round(n * 4) / 4), w = Math.floor(q), r = q - w, fa = r === 0.25 ? 'ربع' : r === 0.5 ? 'نص' : r === 0.75 ? 'تلت ارباع' : '';
      var one = lg ? 'ورك' : 'صدر', two = lg ? 'وركين' : 'صدرين', few = lg ? 'وراك' : 'صدور';
      return 'حوالي ' + (w === 0 ? fa + ' ' + one : (w === 1 ? one : w === 2 ? two : w + ' ' + few) + (fa ? ' و' + fa : ''));
    }
    if (ing === 'sar' && !id) return approx(g / 33, lang, ['fish', 'fish', 'سمكة', 'سمكتين', 'سمكات'], true);
    if (ing === 'sar' && (id === 'can' || id === 'spicy')) return whole(g / 90, lang, ['can', 'cans', 'علبة', 'علبتين', 'علب']);
    if ((ing === 'sar' || ing === 'mac' || ing === 'shr') && id === 'tilapia') return approx(g / 120, lang, ['fillet', 'fillets', 'حتة فيليه', 'حتتين فيليه', 'حتت فيليه']);
    if (ing === 'mol') return whole(g / 400, lang, ['bag of 400 g', 'bags of 400 g', 'كيس 400 جرام', 'كيسين 400 جرام', 'أكياس 400 جرام']);
    if (ing === 'tun') return whole(g / 120, lang, ['can', 'cans', 'علبة', 'علبتين', 'علب']);
    if (ing === 'brd') {
      if (id === 'toast') return whole(g / 30, lang, ['slice', 'slices', 'شريحة', 'شريحتين', 'شرايح']);
      if (id === 'fino') return whole(g / 45, lang, ['small roll', 'small rolls', 'عيشة فينو صغيرة', 'عيشتين فينو صغيرين', 'عيش فينو صغير']);
      return approx(g / 90, lang, ['loaf', 'loaves', 'رغيف', 'رغيفين', 'أرغفة']);
    }
    if (ing === 'chp') { n = g / 160; return en ? 'about ' + frac(n, true) + ' cup' : 'حوالي ' + frac(n, false) + ' كوباية'; }
    if (ing === 'mus') {
      if (id === 'canned') return whole(g / 230, lang, ['can (400 g with the liquid)', 'cans (400 g each with the liquid)', 'علبة (400 جرام بالمية)', 'علبتين (400 جرام بالمية)', 'علب (400 جرام بالمية)']);
      if (id === 'peppers') return whole(g / 200, lang, ['large pepper', 'large peppers', 'فلفلاية كبيرة', 'فلفلايتين كبار', 'فلفلايات كبار']);
      return whole(g / 200, lang, ['pack of 200 g', 'packs of 200 g', 'علبة 200 جرام', 'علبتين 200 جرام', 'علب 200 جرام']);
    }
    if (ing === 'ric') {
      // Dec 10: raw rice by the heaped tablespoon (about 20 g), not the level one
      if (g <= 70) return heapedRice(g, lang, true);
      n = g / 185; return en ? 'about ' + frac(n, true) + ' measuring cup' : 'حوالي ' + frac(n, false) + ' كوباية قياس';
    }
    if (ing === 'oil') return tsp(g / 5, lang);
    // Nov 26: tomatoes and cucumbers, and what replaces them, by the piece
    if (ing === 'tom' || ing === 'cuc') {
      var pc = (alt || ING[ing]).pcg || 100;
      return whole(g / pc, lang, [field(ing, 'u1', alt), field(ing, 'u2', alt), field(ing, 'u1A', alt), field(ing, 'u2A', alt), field(ing, 'u3A', alt)]);
    }
    return '';
  }
  // raw rice in heaped tablespoons (about 20 g each), to the half spoon: "about 2 heaped tablespoons"
  function heapedRice(g, lang, about) {
    var q = Math.max(0.5, Math.round(g / 20 * 2) / 2), w = Math.floor(q), h = q > w, ab = about ? (lang === 'en' ? 'about ' : 'حوالي ') : '';
    if (lang === 'en') return ab + (w || '') + (h ? '½' : '') + ' heaped tablespoon' + (q > 1 ? 's' : '');
    var hs = h ? ' ونص' : '';
    if (!w) return ab + 'نص معلقة كبيرة مليانة';
    return ab + (w === 1 ? 'معلقة كبيرة مليانة' + hs : w === 2 ? 'معلقتين كبار مليانين' + hs : w + ' معالق كبيرة مليانة' + hs);
  }
  // 0.75 -> "¾", 1.5 -> "1½"; Arabic "تلت ارباع", "واحدة ونص"
  function frac(x, en) {
    var q = Math.max(0.25, Math.round(x * 4) / 4), w = Math.floor(q), r = q - w;
    if (en) return (w || '') + (r === 0.25 ? '¼' : r === 0.5 ? '½' : r === 0.75 ? '¾' : '') || '1';
    var fa = r === 0.25 ? 'ربع' : r === 0.5 ? 'نص' : r === 0.75 ? 'تلت ارباع' : '';
    return w ? w + (fa ? ' و' + fa : '') : fa;
  }
  // about N pieces, to the nearest half (fish: whole ones); u = [one, many, one (Arabic), two, 3-10]
  function approx(x, lang, u, wholeOnly) {
    var q = wholeOnly ? Math.max(1, Math.round(x)) : Math.max(0.5, Math.round(x * 2) / 2), w = Math.floor(q), h = q > w;
    if (lang === 'en') return 'about ' + (w || '') + (h ? '½' : '') + ' ' + (q > 1 ? u[1] : u[0]);
    var t = w === 0 ? 'نص ' + u[2] : w === 1 ? u[2] : w === 2 ? u[3] : w + ' ' + (w <= 10 ? u[4] : u[2]);
    return 'حوالي ' + t + (h && w > 0 ? ' ونص' : '');
  }
  function whole(x, lang, u) {
    var n = Math.max(1, Math.round(x));
    if (lang === 'en') return n + ' ' + (n === 1 ? u[0] : u[1]);
    return n === 1 ? u[2] : n === 2 ? u[3] : n + ' ' + (n <= 10 ? u[4] : u[2]);
  }
  // yogurt by the cup: Greek yogurt, or (Dec 24) any yogurt that stands in for the qareesh in whole cups
  function isGreek(ing, alt) { return !!(alt && (ing === 'qar' || ing === 'yog') && (/^greek/.test(alt.id) || (ing === 'qar' && alt.mode === 'cups'))); }
  function cupsShop(g, per, lang, alt) {
    var n = Math.max(1, Math.round(g / per)), W = alt && alt.cupW;
    if (W) return lang === 'en' ? n + ' ' + W.en[n === 1 ? 0 : 1] + ' of ' + per + ' g' : (n === 1 ? W.ar[0] : n === 2 ? W.ar[1] : n + ' ' + (n <= 10 ? W.ar[2] : W.ar[0])) + '، ' + per + ' جرام العلبة';
    if (lang === 'en') return n + (n === 1 ? ' cup of ' : ' cups of ') + per + ' g';
    return (n === 1 ? 'علبة' : n === 2 ? 'علبتين' : n + (n <= 10 ? ' علب' : ' علبة')) + '، ' + per + ' جرام العلبة';
  }
  // ---- Dec 24: the week's chicken top-up. When the replacements in use leave the week short of protein and one of them
  // says to make that up with chicken (alt.top), every chicken piece of the week is the same few grams bigger (add.up,
  // worked out by topUp): the plan's own pieces, and the piece of a chicken that stands in for the shrimp (alt.up).
  function upOn(ing, alt) { return ing === 'chk' ? !(alt && (alt.plus || alt.mode === 'part')) : ing === 'shr' ? !!(alt && alt.up) : false; }
  // how many of the week's pieces an amount written "200" or "200+250+250+150" stands for (0: it is not one of them)
  var UP_RAW = { chk: { 150: 1, 200: 1, 250: 1 }, shr: { 200: 1 } }, UP_COOKED = { chk: { 110: 1, 145: 1, 180: 1 }, shr: { 130: 1 } };
  function upParts(ing, rest, set) {
    var ps = String(rest).split('+'), S = (set || UP_RAW)[ing];
    if (!S) return 0;
    for (var i = 0; i < ps.length; i++) if (!S[ps[i]]) return 0;
    return ps.length;
  }
  // Air-fryer and defrost minutes by the piece's weight: the plan's own numbers at 150, 200 and 250 g (and at 400 g for
  // two pieces defrosted together), and on from there for a bigger piece. "cnt": about how many breasts that weight is.
  function fryLo(g) { return Math.round(11 + g / 50); }
  function dfrLo(g) { return Math.round(2.6 + g / 90); }
  var BYW = /^(fryLo|fryHi|fry|flip|dfrLo|dfrHi|dfr|cnt)(\d+(?:\+\d+)*)$/;
  function byWeight(kind, g, lang) {
    if (kind === 'cnt') return measure('chk', null, g, lang);
    var f = fryLo(g), d = dfrLo(g);
    return kind === 'fry' ? f + '–' + (f + 2) : kind === 'fryLo' ? String(f) : kind === 'fryHi' ? String(f + 2) : kind === 'flip' ? String(Math.ceil((f + 1) / 2))
      : kind === 'dfr' ? d + '–' + (d + 1) : kind === 'dfrLo' ? String(d) : String(d + 1);
  }
  // "about 4½ breasts", for the week's chicken on Saturday's list (a breast is one side of a chicken, about 200 g)
  function breasts(g, lang) {
    var q = Math.max(0.5, Math.ceil(g / 200 * 2 - 0.15) / 2), w = Math.floor(q), h = q > w;
    if (lang === 'en') return 'about ' + (w || '') + (h ? '½' : '') + ' ' + (q > 1 ? 'breasts' : 'breast');
    return 'حوالي ' + (w === 0 ? 'نص صدر' : w === 1 ? 'صدر' + (h ? '' : ' واحد') : w === 2 ? 'صدرين' : w + ' صدور') + (h && w > 0 ? ' ونص' : '');
  }
  function shopW(g, lang) {
    if (g >= 1000) { var kg = (Math.ceil(g / 100) / 10).toFixed(1).replace(/\.0$/, ''); return lang === 'en' ? kg + ' kg' : kg + ' كيلو'; }
    var gg = Math.ceil(g / 50) * 50;
    return lang === 'en' ? gg + ' g' : gg + ' جرام';
  }
  function field(ing, f, alt) {
    if (alt && alt.f && alt.f[f] != null) return alt.f[f];
    var v = ING[ing] && ING[ing].f[f];
    return v == null ? '' : v;
  }
  // Nov 26: "the tomato and cucumber" with what is in their place; once, when both are the same vegetable ("the carrots")
  var TC = { N: ['n', ' and ', 'PN', 1], n: ['n', ' and ', 'Pn'], NA: ['NA', ' و', 'PNA'], A: ['ANA', ' و', 'PA'], AP: ['ANPA', ' و', 'PAP'],
    two: ['two', ', ', 'Ptwo'], twoA: ['twoA', '، ', 'PtwoA'] };
  function pairOf(f, subs) {
    var p = TC[f], a = subs && subs.tom, b = subs && subs.cuc;
    if (!p) return '';
    if (a && b && a.id === b.id && b.f[p[2]]) return b.f[p[2]];
    var x = field('tom', p[0], a) + p[1] + field('cuc', p[0], b);
    return p[3] ? x.charAt(0).toUpperCase() + x.slice(1) : x;
  }
  // title (Dec 10): a card's title or Arabic name, where a replacement can name itself its own way ("C^": "Chicken and
  // beef" in the title, "Chicken" in the steps)
  function fill(s, lang, subs, sw, add, title) {
    if (typeof s !== 'string' || s.indexOf('⟦') < 0) return s;
    for (var pass = 0; pass < 5 && s.indexOf('⟦') >= 0; pass++) {
      s = s.replace(SLOT, function (m, ing, f) {
        if (ing === 'sw') { var v = sw && sw[f] != null ? sw[f] : SW.swDefault[f]; return v == null ? '' : v; }
        if (ing === 'tc') return pairOf(f, subs);
        if (!ING[ing]) return m;
        var alt = subs ? subs[ing] : null, c = f.charAt(0), rest = f.slice(1), ad = add && add[ing] || 0;
        // (Dec 24) the week's chicken top-up, on each of the week's pieces
        var up = add && add.up && upOn(ing, alt) ? add.up : 0, bw;
        if ((ing === 'chk' || ing === 'shr') && (bw = BYW.exec(f))) {
          var ws = bw[2].split('+');
          return byWeight(bw[1], ws.reduce(function (a, x) { return a + +x; }, 0) + up * ws.length, lang);
        }
        if (up && ing === 'chk' && (f === 'wkCnt' || f === 'wkCntA')) return alt ? '' : (lang === 'en' ? ', ' : '، ') + breasts(850 + 4 * up, lang);
        // Dec 10: "+180", after a food's cooked weight: the cooked weight of what shares the plate with it (" · beef
        // about 85 g"); nothing when nothing does
        if (c === '+') {
          if (!alt || !alt.plus) return '';
          var pc = plusCooked(ing, alt, +rest / (ING[ing].y || 1));
          return lang === 'en' ? ' · ' + alt.plus.c.en + ' about ' + pc + ' g' : ' · ' + alt.plus.c.ar + ' حوالي ' + pc + ' جرام';
        }
        if (title && alt && alt.f && alt.f[f + '^'] != null) return alt.f[f + '^'];
        if (c === '#') return String(partsOf(ing, alt, rest) + ad + (up ? up * upParts(ing, rest) : 0));
        if (c === '%') return String(cooked(ing, alt, +rest) + (up && upParts(ing, rest, UP_COOKED) ? r5(up * ((alt && alt.y) || ING[ing].y || 1)) : 0));
        if (c === '@') return isGreek(ing, alt) ? cups(partsOf(ing, alt, rest) + ad, lang, alt.mode === 'cups', alt) : tbsp(partsOf(ing, alt, rest) + ad, lang, !!(alt && alt.mode === 'kcal'));
        if (c === '!') return glass(partsOf(ing, alt, rest) + ad, lang, !!(alt && alt.mode === 'kcal') || !!ad);
        if (c === '^') return countOf(ing, alt, partsOf(ing, alt, rest) + ad, lang);
        // a week of Greek yogurt in whole cups is bought by the cup
        if (c === '~') return alt && alt.mode === 'cups' ? cupsShop(partsOf(ing, alt, rest) + ad, alt.g, lang, alt) : shopW(partsOf(ing, alt, rest) + ad, lang);
        if (ad && ing === 'ray' && f === 'bowl') return String(+field(ing, f, alt) + ad);
        return field(ing, f, alt);
      });
    }
    return s;
  }
  function fillBlock(b, lang, subs, sw, add) {
    var o = clone(b);
    ['when', 'label', 'title', 'arName', 'kcal', 'kcalNote', 'note', 'gap'].forEach(function (k) { if (o[k]) o[k] = fill(o[k], lang, subs, sw, add, k === 'title' || k === 'arName'); });
    o.body.forEach(function (e) {
      if (e.t === 'p') e.html = fill(e.html, lang, subs, sw, add);
      else if (e.t === 'ol' || e.t === 'ul') e.items = e.items.map(function (x) { return fill(x, lang, subs, sw, add); });
      else if (e.t === 'table') {
        e.head = e.head.map(function (x) { return fill(x, lang, subs, sw, add); });
        e.rows = e.rows.map(function (r) { return r.map(function (x) { return fill(x, lang, subs, sw, add); }); });
      }
    });
    return o;
  }
  function tagList(t) { return t ? (Array.isArray(t) ? t : [t]) : []; }
  // remove rows a dropOil replacement makes redundant, mark changed rows, adjust kcal
  function applyRows(b, lang, subs) {
    var delta = 0, dropOil = false, hasTun = false;
    b.body.forEach(function (e) {
      if (e.t !== 'table' || !e.tags) return;
      e.tags.forEach(function (t) { if (tagList(t).indexOf('tun') >= 0) hasTun = true; });
    });
    if (hasTun && subs.tun && subs.tun.dropOil) dropOil = true;
    b.body.forEach(function (e) {
      if (e.t !== 'table' || !e.tags) return;
      var keep = [], tags = [], amts = [], chg = [], kinds = [];
      e.rows.forEach(function (r, ri) {
        var tl = tagList(e.tags[ri]);
        if (dropOil && tl.length === 1 && tl[0] === 'oil') { delta -= 40; return; }
        var changed = [], orRow = /^(or |أو )/.test(plain(r[0]));
        tl.forEach(function (t) {
          var alt = subs[t];
          if (!alt) return;
          changed.push(t);
          var amt = e.amts ? e.amts[ri] : null;
          if (amt && typeof amt === 'object') amt = amt[t];
          if (!amt || orRow) return;
          if (alt.mode === 'same') delta += ING[t].unit === 'pc' ? (alt.k - ING[t].k) * amt : (alt.k - ING[t].k) * amt / 100;
          else if (alt.mode === 'unit') delta += (alt.k * alt.g - ING[t].k * amt) / 100;
          else if (alt.mode === 'cups' || alt.mode === 'piece') delta += (alt.k * scaled(t, alt, amt) - ING[t].k * amt) / 100;
        });
        keep.push(r); tags.push(e.tags[ri]); amts.push(e.amts ? e.amts[ri] : null); chg.push(changed); kinds.push(e.kinds ? e.kinds[ri] : null);
        // Dec 10: a food only partly eaten (half the chicken, lean beef for the other half): its line says so in place of
        // "instead of …" (a last cell after the usual ones), and what shares the plate gets a line of its own under it
        if (!orRow) tl.forEach(function (t) {
          var a = subs[t], amt = e.amts ? e.amts[ri] : null;
          if (amt && typeof amt === 'object') amt = amt[t];
          if (!a || !a.plus || !amt) return;
          var en = lang === 'en', g = plusRaw(t, a, amt), n = Math.max(1, Math.round(g / 25));
          var how = en ? 'about ' + n + ' small piece' + (n > 1 ? 's' : '') : 'حوالي ' + (n === 1 ? 'حتة صغيرة' : n === 2 ? 'حتتين صغيرين' : n + ' حتت صغيرة');
          if (a.was) r.push(a.was[lang]);
          keep.push(en ? [a.plus.n.en, '<bdi lang="ar" dir="rtl">' + a.plus.n.ar + '</bdi>', how, g + ' g', a.plus.was.en] : [a.plus.n.ar, how, g + ' جرام', a.plus.was.ar]);
          tags.push(null); amts.push(null); chg.push([]); kinds.push(null);
        });
      });
      e.rows = keep; e.tags = tags; e.amts = amts; e.chg = chg;
      if (e.kinds) e.kinds = kinds;
    });
    b.kcalDelta = Math.round(delta);
    if (b.kcal && b.kcalDelta) {
      var m = /^(\d+)/.exec(b.kcal);
      if (m) b.kcal = b.kcal.replace(m[1], String(+m[1] + b.kcalDelta));
    }
    return b;
  }

  // ---------------------------------------------------------------- swaps
  function ident() { return [0, 1, 2, 3, 4, 5, 6]; }
  function defaultArr() { return { B: ident(), L: ident(), D: ident() }; }
  function normArr(a) {
    var o = defaultArr();
    if (!a) return o;
    ['B', 'L', 'D'].forEach(function (s) {
      var x = a[s];
      if (!Array.isArray(x) || x.length !== 7) return;
      var ok = x.slice().sort().join() === '0,1,2,3,4,5,6';
      for (var d = 0; d < 7 && ok; d++) if (HOME[s].indexOf(d) < 0 && x[d] !== d) ok = false;
      if (ok) o[s] = x.slice();
    });
    return o;
  }
  function recipeAt(slot, d, arr) { var src = arr[slot][d]; return SW.def[slot][src]; }
  function daysOf(slot, arr, rs) {
    var out = [];
    for (var d = 0; d < 7; d++) if (HOME[slot].indexOf(d) >= 0 && rs.indexOf(recipeAt(slot, d, arr)) >= 0) out.push(d);
    return out;
  }
  function storeName(x, lang) { return lang === 'en' ? x : (x === 'fridge' ? 'التلاجة' : 'الفريزر'); }
  function swCtx(arr, store) {
    store = store || {};
    var c = {}, f = daysOf('B', arr, ['F']), h = daysOf('L', arr, ['S', 'M']);
    var cd = daysOf('L', arr, ['C'])[0], kd = daysOf('D', arr, ['K'])[0];
    c.f1 = f[0]; c.f2 = f[1]; c.h1 = h[0]; c.h2 = h[1]; c.cd = cd; c.kd = kd;
    // Dec 24: the other half of the can of ful or chickpeas goes straight into the freezer in the can's liquid, however
    // soon its second meal is: drained and kept in the fridge, it went off before then. A warm rinse frees it on the
    // day (no microwave: Friday's lunch is at the beach house). A "fridge" is only ever read from an older page's week.
    c.fstore = store.F || 'freezer';
    c.hstore = store.H || 'freezer';
    c.cstore = store.C || (cd === 0 ? 'fridge' : 'freezer');
    c.FstoreE = c.fstore; c.FstoreA = storeName(c.fstore, 'ar'); c.FnextE = POSS[f[1]]; c.FnextA = DAY_AR[f[1]];
    c.FprevE = POSS[f[0]]; c.FprevA = DAY_AR[f[0]];
    c.FtipE = c.fstore === 'freezer' ? SW.swDefault.FtipE : 'Tip it into a sieve, rinse it, and put it in a bowl.';
    c.FtipA = c.fstore === 'freezer' ? SW.swDefault.FtipA : 'صفّيه في المصفاية واغسله، وحطه في طبق.';
    c.HstoreE = c.hstore; c.HstoreA = storeName(c.hstore, 'ar'); c.HnextE = POSS[h[1]]; c.HnextA = DAY_AR[h[1]];
    c.HprevE = POSS[h[0]]; c.HprevA = DAY_AR[h[0]];
    c.HtipE = c.hstore === 'freezer' ? SW.swDefault.HtipE : 'Tip ⟦sw.HprevE⟧ ⟦chp.n⟧ into a sieve and rinse them.';
    c.HtipA = c.hstore === 'freezer' ? SW.swDefault.HtipA : 'صفّي ⟦chp.nA⟧ ⟦sw.HprevA⟧ في المصفاية و⟦chp.washA⟧';
    c.CstoreE = c.cstore; c.CstoreA = storeName(c.cstore, 'ar');
    c.KdayE = POSS[kd]; c.KdayA = DAY_AR[kd];
    // Nov 25: the 150 g chicken piece is the S lunch's (Tuesday's by default). At Tuesday's 7 PM card it is still in the
    // freezer only when that lunch was moved to later in the week.
    var sd = daysOf('L', arr, ['S'])[0];
    c.S150E = sd > 2 ? ' Leave the ⟦chk.#150⟧ g ⟦chk.pc⟧ in the freezer for ' + POSS[sd] + ' lunch.' : '';
    c.S150A = sd > 2 ? ' سيب ⟦chk.pcA⟧ الـ⟦chk.#150⟧ جرام في الفريزر لغدا ' + DAY_AR[sd] + '.' : '';
    return c;
  }
  function dayBlockRaw(lang, ref) { return D[lang].days[ref[0]].blocks[ref[1]]; }
  function firstOl(b) { for (var i = 0; i < b.body.length; i++) if (b.body[i].t === 'ol') return b.body[i]; return null; }
  function firstTable(b) { for (var i = 0; i < b.body.length; i++) if (b.body[i].t === 'table') return b.body[i]; return null; }
  function introIdx(b) {
    for (var i = 0; i < b.body.length; i++) if (b.body[i].t === 'p' && !/^<strong>/.test(b.body[i].html)) return i;
    return -1;
  }
  function slotBlock(lang, slot, d, arr, c) {
    var r = recipeAt(slot, d, arr), src = arr[slot][d], ref = SW.ref[r], b, sw = {};
    if (slot === 'B') {
      if (r === 'F') {
        b = clone(dayBlockRaw(lang, d === c.f1 ? ref.open : ref.half));
        // on a day off the breakfast card also carries the egg step and the "fill the bottle" step
        if (OFF[d]) firstOl(b).items.unshift(SW.eggOff[lang]['1'], SW.waterFill[lang]);
      } else b = clone(dayBlockRaw(lang, OFF[d] ? ref.off : ref.wk));
    } else if (slot === 'L') {
      if (r === 'P') {
        b = clone(dayBlockRaw(lang, OFF[d] ? ref.off : ref.wk));
        sw.PdayE = d === 4 ? "Thursday's" : "today's"; sw.PdayA = d === 4 ? 'الخميس' : 'النهارده';
        if (d === 5) { var pi = introIdx(b); b.body[pi] = { t: 'p', html: SW.intro[lang].off.replace('{n}', SW.cookMins.P) }; }
        else if (WFH[d] && d !== 4) { var pj = introIdx(b); if (pj >= 0) b.body[pj] = { t: 'p', html: SW.intro[lang].p0 }; }
      } else {
        b = clone(dayBlockRaw(lang, ref.home));
        var home = ref.home[0];
        if (home !== d) {
          var ii = introIdx(b);
          var txt = WFH[d] ? SW.intro[lang].wfh : SW.intro[lang].off.replace('{n}', SW.cookMins[r]) + (d === 6 ? SW.intro[lang].sat : '');
          if (ii >= 0) b.body[ii] = { t: 'p', html: txt };
        }
        if (r === 'S' || r === 'M') {
          var role = d === c.h1 ? 'open' : 'half', native = r === 'S' ? 'open' : 'half';
          if (role !== native) {
            var fr = SW.chp[role][lang], tb = firstTable(b), ol = firstOl(b), cur = SW.chp[native][lang];
            var ri = tb.tags.indexOf('chp');
            tb.rows[ri] = fr.row.slice();
            ol.items[cur.si] = fr.step;
          }
        }
        if (r === 'C' && c.cstore === 'freezer') firstOl(b).items.splice(1, 0, SW.defrostC[lang]);
      }
    } else {
      if (r === 'L') b = clone(d === 0 ? dayBlockRaw(lang, ref.home) : SW.blocks.lnow[lang]);
      else if (r === 'K') b = clone(dayBlockRaw(lang, ref.home));   // the sardine salad, made at dinner time on any day
      else b = clone(dayBlockRaw(lang, ref.home));
    }
    var orig = D[lang].days[d].blocks[SW.block[slot][d]];
    b.when = orig.when; b.label = orig.label;
    // a work-from-home lunch is at its usual time, but the shrimp lunch starts 40 minutes earlier, with the rice
    if (slot === 'L' && WFH[d] && SW.lunchAt) b.when = (r === 'P' ? SW.riceAt : SW.lunchAt)[lang][String(d)] || b.when;
    b.recipe = r; b.slot = slot; b.src = src; b.swapped = src !== d;
    b.sw = sw;
    return b;
  }

  // ---------------------------------------------------------------- another meal, for one lunch or dinner at home (Nov 22)
  function altDef(slot, id) {
    var L = SW.altmeals && SW.altmeals[slot];
    if (!L || !id) return null;
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  }
  function altList(slot) { return (SW.altmeals && SW.altmeals[slot]) || []; }
  // the replacements another meal is made with ({shr: chicken}); "fresh": bought for that meal, not from Saturday's freezer bags
  function altSubs(slot, id) {
    var A = altDef(slot, id), out = A && A.subs ? resolve(A.subs) : {};
    ((A && A.fresh) || []).forEach(function (g) {
      var a = out[g];
      if (a && a.fresh) { a = clone(a); a.f = Object.assign({}, a.f, a.fresh); out[g] = a; }
    });
    return out;
  }
  // Dec 3: a replacement bought (or taken from home) fresh for its meal, not bagged on Saturday: its "fresh" words
  function freshen(subs, keys) {
    (keys || []).forEach(function (g) { var a = subs[g]; if (a && a.fresh) { a = clone(a); a.f = Object.assign({}, a.f, a.fresh); subs[g] = a; } });
    return subs;
  }
  // the arrangement with recipe r on day d, the rest of the week as it is
  function withRecipe(arr, slot, d, r) {
    var a = { B: arr.B.slice(), L: arr.L.slice(), D: arr.D.slice() };
    for (var e = 0; e < 7; e++) if (SW.def[slot][e] === r) { a[slot][d] = e; break; }
    return a;
  }
  function altBlock(lang, slot, d, arr, store, A, bi) {
    var b, c;
    if (A.block) {
      b = clone(SW.blocks[A.block][lang]); c = swCtx(arr, store);
      var orig = D[lang].days[d].blocks[bi != null ? bi : SW.block[slot][d]], own = b.when, ii = introIdx(b), intro = null;
      b.when = orig.when; b.label = orig.label;
      if (slot === 'L' && WFH[d]) {
        // a lunch with rice starts with the rice, earlier (Thursday 10 minutes later than Sunday and Tuesday)
        var at = A.rice ? SW.riceAt : SW.lunchAt;
        if (at) b.when = at[lang][String(d)] || orig.when;
        intro = A.rice ? SW.intro[lang][(A.iw || 'c') + (d === 4 ? '4' : '0')] : SW.intro[lang].wfh;
      }
      // a meal on a day off, or a dinner later than the time it was written for: how long it takes, not "start now"
      else if (slot === 'L' || (own && orig.when !== own)) intro = SW.intro[lang].off.replace('{n}', String(A.mins || 30));
      if (intro && ii >= 0) b.body[ii] = { t: 'p', html: intro };
      // Dec 3: the closing lines (water, vitamin D3, "the last food of the day") are those of the meal it stands in for,
      // and so is a day off's "fill the water bottle" at breakfast
      var ol = firstOl(b), ool = firstOl(orig);
      if (ol && ool) {
        var TAIL = lang === 'en' ? /^(Water: |Vitamin D3|No bread\. This is the last food|Nothing else to eat until|That's all the food for today)/
          : /^(المية: |فيتامين د٣|مفيش عيش\. ده آخر أكل|مفيش أكل تاني لحد|ده كل أكل النهارده)/;
        var HEAD = lang === 'en' ? /^Fill the big water bottle/ : /^املا إزازة المية الكبيرة/;
        ol.items = ool.items.filter(function (x) { return HEAD.test(x); }).concat(ol.items.filter(function (x) { return !TAIL.test(x); }), ool.items.filter(function (x) { return TAIL.test(x); }));
      }
      b.slot = slot; b.sw = {};
    } else {
      var a2 = withRecipe(arr, slot, d, A.r);
      c = swCtx(a2, store);
      b = slotBlock(lang, slot, d, a2, c);
      if (slot === 'L' && OFF[d]) { var io = introIdx(b); if (io >= 0) b.body[io] = { t: 'p', html: SW.intro[lang].off.replace('{n}', SW.cookMins[A.r] || 30) }; }
      // lines that name what Saturday bagged for the plan's day ("today's bag from the freezer"): just the food and how much
      var tb = A.rows ? firstTable(b) : null;
      if (tb && tb.tags) tb.rows.forEach(function (r, ri) {
        var fx = A.rows[tb.tags[ri]];
        if (fx && fx[lang]) { r[0] = fx[lang][0]; r[r.length - 2] = fx[lang][1]; }
      });
    }
    b.alt = A.id; b.recipe = A.id; b.src = d; b.swapped = false;
    return { b: b, c: c };
  }

  // ---------------------------------------------------------------- generated prep text
  function lab(d, lang, ver) {
    if (lang === 'en') return ver === 'sat' && d === 0 ? "tomorrow's" : ver === 'sat' && d === 6 ? "next Saturday's" : POSS[d];
    return ver === 'sat' && d === 0 ? 'بكرة' : ver === 'sat' && d === 6 ? 'السبت الجاي' : DAY_AR[d];
  }
  // the fridge and freezer steps of Saturday's bagging (and the first Saturday's). cook: that week's office-day dinners,
  // {mon, wed}: 'ahead' (cooked the evening before, so Monday's piece waits in the fridge) or 'same'
  function baggingSteps(lang, arr, ver, subs, cook) {
    var canS = !!(subs && subs.sar && subs.sar.mode === 'unit'), monA = !!(cook && cook.mon === 'ahead'), wedA = !!(cook && cook.wed === 'ahead');
    var cd = daysOf('L', arr, ['C'])[0], sd = daysOf('L', arr, ['S'])[0], md = daysOf('L', arr, ['M'])[0];
    var p = daysOf('L', arr, ['P']), kd = daysOf('D', arr, ['K'])[0], sat = ver === 'sat', out = [];
    if (lang === 'en') {
      var fr = [];
      if (cd === 0) fr.push('the ⟦chk.#200⟧ g ⟦chk.pc⟧ (' + lab(0, 'en', ver) + ' lunch)');
      if (monA) fr.push("one ⟦chk.#250⟧ g ⟦chk.pc⟧ (Monday's box, cooked " + (sat ? 'tomorrow evening' : 'Sunday evening') + ')');
      var fz = [];
      if (!monA) fz.push("one ⟦chk.#250⟧ g ⟦chk.pc⟧ (Monday's dinner)");
      fz.push('the other ⟦chk.#250⟧ g ⟦chk.pc⟧ (' + (wedA ? 'Tuesday evening' : "Wednesday's dinner") + ')');
      if (sd != null) fz.push('the ⟦chk.#150⟧ g ⟦chk.pc⟧ (' + lab(sd, 'en', ver) + ' lunch)');
      if (cd !== 0) fz.push('the ⟦chk.#200⟧ g ⟦chk.pc⟧ (' + lab(cd, 'en', ver) + ' lunch)');
      if (!canS && kd != null) fz.push('the ⟦sar.n2⟧ (' + lab(kd, 'en', ver) + ' dinner)');
      if (!(canS && sarFish(subs))) fz.push('the ⟦mac.n⟧ (' + lab(md, 'en', ver) + ' lunch)');
      fz.push('the ⟦shr.n⟧ split into two ⟦shr.#200⟧ g bags (' + lab(p[0], 'en', ver) + ' lunch and ' + lab(p[1], 'en', ver) + ' lunch)');
      if (fr.length) out.push(fr.length > 1 ? 'Into the fridge, each in its own bag: ' + fr.join(' and ') + '.' : 'Into the fridge, in its own bag: ' + fr[0] + '.');
      out.push('Into the freezer, each in its own bag: ' + fz.join(', ') + ', and ⟦brd.bag⟧. The 2 bags of ⟦mol.n⟧ go in as they are.');
    } else {
      var fa = [];
      if (cd === 0) fa.push('⟦chk.pcA⟧ الـ⟦chk.#200⟧ جرام (غدا ' + lab(0, 'ar', ver) + ')');
      if (monA) fa.push('⟦chk.pcA⟧ ⟦chk.#250⟧ جرام (علبة الاتنين، هتتطبخ ' + (sat ? 'بكرة بالليل' : 'الحد بالليل') + ')');
      var za = [];
      if (!monA) za.push('⟦chk.pcA⟧ ⟦chk.#250⟧ جرام (عشا الاتنين)');
      za.push('⟦chk.pcA⟧ الـ⟦chk.#250⟧ جرام ⟦chk.otherA⟧ (' + (wedA ? 'التلات بالليل' : 'عشا الأربع') + ')');
      if (sd != null) za.push('⟦chk.pcA⟧ الـ⟦chk.#150⟧ جرام (غدا ' + lab(sd, 'ar', ver) + ')');
      if (cd !== 0) za.push('⟦chk.pcA⟧ الـ⟦chk.#200⟧ جرام (غدا ' + lab(cd, 'ar', ver) + ')');
      if (!canS && kd != null) za.push('⟦sar.ANA⟧ (عشا ' + lab(kd, 'ar', ver) + ')');
      if (!(canS && sarFish(subs))) za.push('⟦mac.ANA⟧ (غدا ' + lab(md, 'ar', ver) + ')');
      za.push('⟦shr.ANA⟧ ⟦shr.splitA⟧ على كيسين ⟦shr.#200⟧ جرام (غدا ' + lab(p[0], 'ar', ver) + ' وغدا ' + lab(p[1], 'ar', ver) + ')');
      if (fa.length) out.push(fa.length > 1 ? 'في التلاجة، كل حتة في كيس لوحدها: ' + fa.join(' و') + '.' : 'في التلاجة، في كيس لوحدها: ' + fa[0] + '.');
      out.push('في الفريزر، كل حاجة في كيس لوحدها: ' + za[0] + za.slice(1).map(function (x) { return '، و' + x; }).join('') + '، و⟦brd.bagA⟧. كيسين ⟦mol.ANA⟧ يدخلوا الفريزر زي ما هما.');
    }
    return out;
  }
  // the card is: cut the chicken, [into the fridge], into the freezer, [anything after]
  function withBagging(b, lang, arr, ver, subs, cook) {
    var ol = firstOl(b);
    ol.items = [ol.items[0]].concat(baggingSteps(lang, arr, ver, subs, cook), ol.items.slice(3));
    return b;
  }

  // Monday's dinner cooked another way after the food was bought: the chicken is where the shopping put it.
  // Cooked on Monday from the piece bagged for Sunday evening: it is in the fridge, no defrosting.
  function chkFromFridge(b, lang) {
    var e = ingTable(b), ol = firstOl(b), en = lang === 'en';
    if (e) e.rows.forEach(function (r, i) { if (e.tags && e.tags[i] === 'chk') r[0] = r[0].replace(en ? ', from the freezer' : '، من الفريزر', en ? ', from the fridge' : '، من التلاجة'); });
    if (ol) ol.items = ol.items.map(function (x) {
      return /defrost setting|التسييح/.test(x) ? (en ? '⟦chk.C⟧: the ⟦chk.#250⟧ g ⟦chk.pc⟧, from the fridge.' : '⟦chk.AFA⟧: ⟦chk.pcA⟧ الـ⟦chk.#250⟧ جرام، من التلاجة.') : x;
    });
    return b;
  }
  // Cooked on Sunday evening from the piece bagged for Monday: it is in the freezer, so it is defrosted first
  function chkFromFreezer(b, lang) {
    var e = ingTable(b), ol = firstOl(b), en = lang === 'en';
    if (e) e.rows.forEach(function (r, i) { if (e.tags && e.tags[i] === 'chk') r[0] = r[0].replace(en ? ', from the fridge' : '، من التلاجة', en ? ', from the freezer' : '، من الفريزر'); });
    if (ol) {
      ol.items = ol.items.map(function (x) {
        return x.replace(/^Soup first, because it takes longest\. /, 'While it defrosts, start the soup, because it takes longest. ')
          .replace(/^الشوربة الأول، عشان هي اللي بتاخد أطول وقت\. /, 'والفراخ بتسيح، ابدأ الشوربة، عشان هي اللي بتاخد أطول وقت. ')
          .replace(/^The ⟦chk\.c⟧: pat it dry/, 'Pat it dry').replace(/^⟦chk\.AFA⟧: نشّفها/, 'نشّفها');
      });
      ol.items.unshift(en ? '⟦chk.C⟧: the ⟦chk.#250⟧ g ⟦chk.pc⟧, straight from the freezer into the microwave on the defrost setting for ⟦chk.def2⟧ minutes, turning it once.'
        : '⟦chk.AFA⟧: ⟦chk.pcA⟧ الـ⟦chk.#250⟧ جرام من الفريزر على طول في الميكروويف على وضع التسييح (الديفروست) ⟦chk.def2A⟧ دقايق، واقلبها مرة.');
    }
    return b;
  }

  // ---------------------------------------------------------------- beach cooler (Thursday night)
  var SPICES = [['dill', 'dill', 'شبت'], ['cumin', 'cumin', 'كمون'], ['paprika', 'paprika', 'بابريكا'], ['pepper', 'black pepper', 'فلفل إسود'],
    ['salt', 'salt', 'ملح'], ['cinnamon', 'cinnamon', 'قرفة'], ['mint', 'dried mint', 'نعناع ناشف'], ['sumac', 'sumac', 'سماق'],
    ['coriander', 'ground coriander', 'كسبرة ناشفة'], ['turmeric', 'turmeric', 'كركم'], ['thyme', 'dried thyme', 'زعتر ناشف'], ['chili', 'chili', 'شطة']];
  function packOf(r, role) {
    var sp1 = ['dill', 'cumin', 'paprika', 'pepper', 'salt'];
    switch (r) {
      case 'Q': return { qar: [150], egg: 2, brd: 1, tomM: 1, cuc: 1, sp: ['pepper', 'mint'] };
      case 'O': return { qar: [150], egg: 1, ray: [200], oat: 40, alm: 15, sp: ['cinnamon', 'pepper'] };
      case 'F': return { ful: role, egg: 1, qar: [100], tomM: 1, cuc: 1, lem: 1, gar: 1, oil: 5, sp: ['cumin', 'salt', 'chili'] };
      case 'C': return { chkC: 1, mus: 1, onM: 1, gar: 5, lem: 2, tomM: 1, cuc: 1, ora: 1, oil: 10, sp: ['cumin', 'paprika', 'pepper', 'salt'] };
      case 'S': return { chkK: 1, chp: role, onS: 2, gar: 5, mus: 2, tomS: 2, cuc: 1, lem: 1, sp: ['paprika', 'cumin', 'thyme', 'pepper', 'salt'] };
      case 'M': return { fishM: 1, chp: role, onS: 1, gar: 5, mus: 1, tomS: 2, cuc: 1, lem: 1, ora: 1, sp: sp1 };
      case 'P': return { shr: 1, rdry: 40, mol: 1, gar: 6, lem: 2, tomM: 1, cuc: 1, ora: 1, oil: 10, sp: ['coriander', 'paprika', 'cumin', 'pepper', 'salt'] };
      case 'U': return { tuna: 1, tomM: 1, cuc: 1, lem: 1, yog: 1, sp: ['sumac', 'salt', 'pepper'] };
      case 'L': return { len: 50, onS: 1, gar: 2, qar: [100], tomM: 1, cuc: 1, lem: 1, oil: 5, sp: ['cumin', 'turmeric', 'pepper', 'salt'] };
      case 'K': return { fishS: 1, gar: 2, lem: 2, tomM: 1, cuc: 1, oil: 5, sp: ['dill', 'cumin', 'pepper', 'salt'] };
    }
    return {};
  }
  function addPack(acc, p, extra) {
    for (var k in p) {
      if (!p.hasOwnProperty(k)) continue;
      if (k === 'sp') p.sp.forEach(function (s) { acc.sp[s] = 1; });
      else if (k === 'qar' || k === 'ray') acc[k] = (acc[k] || []).concat(p[k]);
      else if (k === 'ful' || k === 'chp') { if (acc[k] !== 'open') acc[k] = p[k]; }
      else acc[k] = (acc[k] || 0) + p[k];
    }
    if (extra) for (var e in extra) acc[e] = extra[e];
    return acc;
  }
  // teaspoons, to the half: "1½ teaspoons" / "معلقة صغيرة ونص"
  function tsp(n, lang) {
    var q = Math.max(0.5, Math.round(n * 2) / 2), w = Math.floor(q), h = q > w;
    if (lang === 'en') return (w || '') + (h ? '½' : '') + ' teaspoon' + (q > 1 ? 's' : '');
    if (!w) return 'نص معلقة صغيرة';
    return (w === 1 ? 'معلقة صغيرة' : w === 2 ? 'معلقتين صغيرين' : w + ' معالق صغيرة') + (h ? ' ونص' : '');
  }
  function packRows(acc, lang, c, subs) {
    var en = lang === 'en', rows = [], B = function (s) { return '<bdi lang="ar" dir="rtl">' + s + '</bdi>'; };
    function row(nEn, bdiAr, aEn, nAr, aAr) { rows.push(en ? [nEn, B(bdiAr), aEn] : [nAr, aAr]); }
    function n2(n, one, many, oneA, twoA) { return en ? (n === 1 ? one : n + ' ' + many) : (n === 1 ? oneA : n === 2 ? twoA : n + ' ' + oneA); }
    // Nov 27: the mackerel lunch's one fish (sardines when they replace the mackerel; canned ones are a can, not frozen)
    var fs = sarFish(subs), fc = fs && subs.sar && subs.sar.mode === 'unit', fn = fs ? '⟦sar.nA⟧' : '⟦mac.nA⟧';
    if (acc.fishM && fc) row(POSS[acc.mDay] + ' ⟦sar.n2⟧', fn, '1 can (about 125 g)', 'سمك ' + DAY_AR[acc.mDay] + ' (⟦sar.NA⟧)', 'علبة (حوالي 125 جرام)');
    else if (acc.fishM) row(POSS[acc.mDay] + ' fish, from the freezer', fn, 'the bag (' + (fs ? '⟦sar.#150⟧' : '⟦mac.#120⟧') + ' g)', 'سمك ' + DAY_AR[acc.mDay] + ' (' + fn + ')، من الفريزر', 'الكيس (' + (fs ? '⟦sar.#150⟧' : '⟦mac.#120⟧') + ' جرام)');
    if (acc.fishS && subs.sar && subs.sar.mode === 'unit') row('⟦sar.N⟧', '⟦sar.nA⟧', '1 can (about 125 g)', '⟦sar.NA⟧', 'علبة (حوالي 125 جرام)');
    else if (acc.fishS) row('⟦sar.T⟧, from the freezer', '⟦sar.nA⟧', 'the bag (⟦sar.#150⟧ g)', '⟦sar.nA⟧، من الفريزر', 'الكيس (⟦sar.#150⟧ جرام)');
    if (acc.chkC) row('⟦chk.CB⟧, the ⟦chk.#200⟧ g ⟦chk.pc⟧, from the freezer', '⟦chk.RFmA⟧', '1', '⟦chk.RFmA⟧، ⟦chk.pcA⟧ الـ⟦chk.#200⟧ جرام، من الفريزر', '1');
    if (acc.chkK) row('⟦chk.CB⟧, the ⟦chk.#150⟧ g ⟦chk.pc⟧, from the freezer', '⟦chk.RFmA⟧', '1', '⟦chk.RFmA⟧، ⟦chk.pcA⟧ الـ⟦chk.#150⟧ جرام، من الفريزر', '1');
    var shg = acc.shr === 1 ? '⟦shr.#200⟧' : '⟦shr.#200+200⟧';
    if (acc.shr) row('⟦shr.N⟧, from the freezer', '⟦shr.NA⟧', n2(acc.shr, '1 bag', 'bags', 'كيس', 'كيسين') + ' (' + shg + ' g)', '⟦shr.NA⟧، من الفريزر', n2(acc.shr, '', '', 'كيس', 'كيسين') + ' (' + shg + ' جرام)');
    if (acc.rdry) row('⟦ric.Nd⟧', '⟦ric.nA⟧', acc.rdry + ' g (' + heapedRice(acc.rdry, 'en') + ')', '⟦ric.NdA⟧', acc.rdry + ' جرام (' + heapedRice(acc.rdry, 'ar') + ')');
    if (acc.mol) row('⟦mol.N⟧, from the freezer', '⟦mol.NA⟧', n2(acc.mol, '1 bag', 'bags', 'كيس', 'كيسين') + (acc.mol === 1 ? ' (400 g)' : ' (400 g each)'), '⟦mol.NA⟧، من الفريزر', n2(acc.mol, '', '', 'كيس', 'كيسين') + (acc.mol === 1 ? ' (400 جرام)' : ' (400 جرام كل كيس)'));
    if (acc.chp === 'open') row('⟦chp.N⟧', '⟦chp.nA⟧ (علبة)', '1 can (about 400 g; 240 g drained)', '⟦chp.nA⟧ (علبة)', 'علبة (حوالي 400 جرام، 240 جرام بعد التصفية)');
    if (acc.chp === 'half') row(POSS[c.h1] + ' ⟦chp.n⟧, from the ' + c.hstore, '⟦chp.nA⟧', 'the small box (120 g)', '⟦chp.nA⟧ ' + DAY_AR[c.h1] + '، من ' + storeName(c.hstore, 'ar'), 'العلبة الصغيرة (120 جرام)');
    if (acc.ful === 'open') row('Canned ful medames', 'فول مدمس (علبة)', '1 can (about 400 g)', 'فول مدمس (علبة)', 'علبة (حوالي 400 جرام)');
    if (acc.ful === 'half') row(POSS[c.f1] + ' half can of ful, from the ' + c.fstore, 'فول مدمس', 'the small box (200 g)', 'نص علبة الفول بتاع ' + DAY_AR[c.f1] + '، من ' + storeName(c.fstore, 'ar'), 'العلبة الصغيرة (200 جرام)');
    if (acc.qar) { var qj = acc.qar.join('+'); row('⟦qar.N⟧', '⟦qar.NA⟧', '⟦qar.#' + qj + '⟧ g (⟦qar.@' + qj + '⟧)', '⟦qar.NA⟧', '⟦qar.#' + qj + '⟧ جرام (⟦qar.@' + qj + '⟧)'); }
    if (acc.egg) row('Eggs', 'بيض', acc.egg + ' (about ' + 60 * acc.egg + ' g in the shell)', 'بيض', acc.egg + ' (حوالي ' + 60 * acc.egg + ' جرام بالقشر)');
    if (acc.ray) { var rj = acc.ray.join('+'); row('⟦ray.N⟧', '⟦ray.NA⟧', '⟦ray.#' + rj + '⟧ g (⟦ray.!' + rj + '⟧)', '⟦ray.NA⟧', '⟦ray.#' + rj + '⟧ جرام (⟦ray.!' + rj + '⟧)'); }
    if (acc.oat) row('⟦oat.N⟧', '⟦oat.NA⟧', acc.oat + ' g (' + Math.round(acc.oat / 10) + ' heaped tablespoons)', '⟦oat.NA⟧', acc.oat + ' جرام (' + Math.round(acc.oat / 10) + ' معالق كبيرة مليانة)');
    if (acc.alm) row('⟦alm.N⟧', '⟦alm.NA⟧', '⟦alm.#' + acc.alm + '⟧ g (⟦alm.^' + acc.alm + '⟧)', '⟦alm.NA⟧', '⟦alm.#' + acc.alm + '⟧ جرام (⟦alm.^' + acc.alm + '⟧)');
    if (acc.len) row('⟦len.N⟧', '⟦len.NA⟧', acc.len + ' g (' + measure('len', subs.len || null, acc.len, 'en') + ')', '⟦len.NA⟧', acc.len + ' جرام (' + measure('len', subs.len || null, acc.len, 'ar') + ')');
    if (acc.brd) row('⟦brd.N⟧, from the freezer', '⟦brd.NA⟧', (acc.brd === 1 ? '⟦brd.one⟧' : '⟦brd.two⟧') + ' (about ' + 90 * acc.brd + ' g)', '⟦brd.NA⟧، من الفريزر', (acc.brd === 1 ? '⟦brd.oneA⟧' : '⟦brd.twoA⟧') + ' (حوالي ' + 90 * acc.brd + ' جرام)');
    if (acc.mus) row('⟦mus.N⟧', '⟦mus.NA⟧', acc.mus === 1 ? '⟦mus.one⟧ (⟦mus.g1⟧)' : acc.mus === 2 ? '⟦mus.two⟧ (⟦mus.g2⟧)' : acc.mus + ' × ⟦mus.one⟧ (⟦mus.g1⟧ each)', '⟦mus.NA⟧',
      acc.mus === 1 ? '⟦mus.oneA⟧ (⟦mus.g1A⟧)' : acc.mus === 2 ? '⟦mus.twoA⟧ (⟦mus.g2A⟧)' : acc.mus + ' × ⟦mus.oneA⟧ (⟦mus.g1A⟧ كل واحدة)');
    if (acc.tuna) row('⟦tun.N⟧', '⟦tun.NA⟧', n2(acc.tuna, '1 can', 'cans', 'علبة', 'علبتين') + ' (about ⟦tun.#130⟧ g drained' + (acc.tuna > 1 ? ' each)' : ')'), '⟦tun.NA⟧',
      n2(acc.tuna, '', '', 'علبة', 'علبتين') + ' (حوالي ⟦tun.#130⟧ جرام مصفّية' + (acc.tuna > 1 ? ' كل علبة)' : ')'));
    // Nov 26: with a pepper or a carrot in place of the tomatoes, the same number of them
    var tm = acc.tomM || 0, ts = acc.tomS || 0;
    if ((tm || ts) && subs.tom) row('⟦tom.NP⟧', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfx⟧ (about ' + (tm + ts) * (subs.tom.pcg || 120) + ' g)', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfxA⟧ (حوالي ' + (tm + ts) * (subs.tom.pcg || 120) + ' جرام)');
    else if (tm || ts) row('⟦tom.NP⟧', '⟦tom.NA⟧', [tm ? tm + ' medium' : '', ts ? ts + ' small' : ''].filter(Boolean).join(' and ') + ' (about ' + (tm * 120 + ts * 100) + ' g)',
      '⟦tom.NA⟧', [tm ? tm + ' وسط' : '', ts ? ts + ' صغيرين' : ''].filter(Boolean).join(' و') + ' (حوالي ' + (tm * 120 + ts * 100) + ' جرام)');
    var cw = acc.cuc ? acc.cuc * ((subs.cuc && subs.cuc.pcg) || 100) : 0;
    if (acc.cuc) row('⟦cuc.NP⟧', '⟦cuc.NPA⟧', acc.cuc + ' (about ' + cw + ' g)', '⟦cuc.NPA⟧', acc.cuc + ' (حوالي ' + cw + ' جرام)');
    var om = acc.onM || 0, os = acc.onS || 0;
    if (om + os === 1) row('Onion', 'بصلة', om ? '1 medium (about 100 g)' : '1 small (about 70 g)', 'بصلة', om ? '1 وسط (حوالي 100 جرام)' : '1 صغيرة (حوالي 70 جرام)');
    else if (om + os > 1) row('Onions', 'بصل', [om ? om + ' medium' : '', os ? os + ' small' : ''].filter(Boolean).join(' and ') + ' (about ' + (om * 100 + os * 70) + ' g)',
      'بصل', [om ? om + ' وسط' : '', os ? os + ' صغيرين' : ''].filter(Boolean).join(' و') + ' (حوالي ' + (om * 100 + os * 70) + ' جرام)');
    if (acc.gar && subs.gar) row('⟦gar.N⟧', '⟦gar.NA⟧', acc.gar * 3 + ' g (' + tsp(acc.gar / 2, 'en') + ')', '⟦gar.NA⟧', acc.gar * 3 + ' جرام (' + tsp(acc.gar / 2, 'ar') + ')');
    else if (acc.gar) row('Garlic', 'توم', acc.gar + (acc.gar === 1 ? ' clove' : ' cloves') + ' (about ' + acc.gar * 3 + ' g)', 'توم', (acc.gar === 1 ? 'فص' : acc.gar + ' فصوص') + ' (حوالي ' + acc.gar * 3 + ' جرام)');
    if (acc.lem) row('Lemons', 'لمون', acc.lem + ' (about ' + acc.lem * 30 + ' g)', 'لمون', acc.lem + ' (حوالي ' + acc.lem * 30 + ' جرام)');
    if (acc.ora) row(acc.ora === 1 ? '⟦ora.N⟧' : '⟦ora.NP⟧', acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cnt⟧ (⟦ora.gw⟧)' : '⟦ora.cnt' + acc.ora + '⟧ (⟦ora.gw⟧ a serving)',
      acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cntA⟧ (⟦ora.gwA⟧)' : '⟦ora.cnt' + acc.ora + '⟧ (⟦ora.gwA⟧ للحصة)');
    if (acc.yog) row('⟦yog.N⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cupg⟧' : acc.yog + ' × ⟦yog.cupg⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cupgA⟧' : acc.yog + ' × ⟦yog.cupgA⟧');
    var oil = acc.oil || 0;
    if (oil) row('⟦oil.N⟧', '⟦oil.NA⟧', oil + ' g (' + tsp(oil / 5, 'en') + '), in the small bottle', '⟦oil.NA⟧', oil + ' جرام (' + tsp(oil / 5, 'ar') + ')، في الإزازة الصغيرة');
    var sp = SPICES.filter(function (s) { return acc.sp[s[0]]; });
    if (sp.length) row('Spices', 'بهارات', sp.map(function (s) { return s[1]; }).join(', '), 'بهارات', sp.map(function (s) { return s[2]; }).join('، '));
    return rows;
  }
  function coolerSig(arr, c) {
    return [recipeAt('B', 5, arr), recipeAt('L', 5, arr), recipeAt('D', 5, arr), recipeAt('B', 6, arr), recipeAt('L', 6, arr), recipeAt('D', 6, arr),
      c.h1, c.hstore, c.f1, c.f2, c.fstore].join('|');
  }
  var DEFAULT_COOLER = null;
  function coolerBlock(b, lang, arr, c, subs) {
    if (DEFAULT_COOLER == null) DEFAULT_COOLER = coolerSig(defaultArr(), swCtx(defaultArr(), {}));
    if (coolerSig(arr, c) === DEFAULT_COOLER) return b;
    function roleOf(slot, d) {
      var r = recipeAt(slot, d, arr);
      if (r === 'F') return d === c.f1 ? 'open' : 'half';
      if (r === 'S' || r === 'M') return d === c.h1 ? 'open' : 'half';
      return null;
    }
    var main = { sp: {} }, rest = { sp: {} };
    [['B', 5], ['L', 5], ['D', 5], ['B', 6]].forEach(function (x) {
      var r = recipeAt(x[0], x[1], arr);
      addPack(main, packOf(r, roleOf(x[0], x[1])), r === 'M' ? { mDay: x[1] } : null);
    });
    [['L', 6], ['D', 6]].forEach(function (x) {
      var r = recipeAt(x[0], x[1], arr);
      addPack(rest, packOf(r, roleOf(x[0], x[1])), r === 'M' ? { mDay: x[1] } : null);
    });
    // a can opened on Friday at the beach already covers Saturday's half
    if (main.chp && rest.chp) delete rest.chp;
    if (main.ful && rest.ful) delete rest.ful;
    var tb = firstTable(b), ol = firstOl(b);
    tb.rows = packRows(main, lang, c, subs);
    tb.tags = tb.rows.map(function () { return null; }); tb.amts = tb.rows.map(function () { return null; });
    var extra = packRows(rest, lang, c, subs).map(function (r) {
      return lang === 'en' ? r[0] + ' (' + r[2] + ')' : r[0] + ' (' + r[1] + ')';
    });
    ol.items[0] = lang === 'en' ? "Pack everything in the table into the cooler bag, with the frozen things at the bottom. It covers all of Friday and Saturday's breakfast."
      : 'حط كل حاجة في الجدول في شنطة التلج (الكولمان)، والحاجات المجمدة تحت خالص. ده بيكفي الجمعة كلها وفطار السبت.';
    ol.items[2] = lang === 'en' ? "If you'll still be at the beach for Saturday's lunch and dinner, also pack: " + extra.join(', ') + '.'
      : 'لو هتفضل في البحر لغدا وعشا السبت، ضيف كمان: ' + extra.join('، ') + '.';
    b.generated = true;
    return b;
  }

  // ---------------------------------------------------------------- the mackerel lunch's fish (Nov 27)
  // The plan's mackerel lunch offered "mackerel or sardines" on its card and on the list. It names one fish now: the
  // mackerel (or what replaces it), or the sardines when the mackerel is replaced by them ("sar": the week's sardines,
  // fresh or canned, as their own line says), with their own line, steps and calories.
  function sarFish(subs) { return !!(subs && subs.mac && subs.mac.id === 'sar'); }
  var OR_FISH = [', or more ⟦sar.n2⟧', ', or ⟦sar.orAmt⟧', '، أو ⟦sar.nA⟧ زيادة', '، أو ⟦sar.orAmtA⟧'];
  function noOrFish(x) { OR_FISH.forEach(function (p) { x = String(x).split(p).join(''); }); return x; }
  var FISH_TXT = [
    // [both, mackerel, sardines]
    ['⟦mac.T⟧ or ⟦sar.n2⟧', '⟦mac.T⟧', '⟦sar.T⟧'],
    ['⟦mac.nA⟧ أو ⟦sar.nA⟧', '⟦mac.nA⟧', '⟦sar.nA⟧'],
    ['⟦mac.n⟧ about ⟦mac.%90⟧ g, or ⟦sar.n2⟧ about ⟦sar.%110⟧ g', '⟦mac.n⟧ about ⟦mac.%90⟧ g', '⟦sar.n2⟧ about ⟦sar.%110⟧ g'],
    ['⟦mac.ANA⟧ حوالي ⟦mac.%90⟧ جرام، أو ⟦sar.ANA⟧ حوالي ⟦sar.%110⟧ جرام', '⟦mac.ANA⟧ حوالي ⟦mac.%90⟧ جرام', '⟦sar.ANA⟧ حوالي ⟦sar.%110⟧ جرام'],
    ['the fish straight from the freezer, no thawing: rinse off the ice and pat it dry. Squeeze the lemon over it, then rub in the ⟦gar.cr2⟧, the dill, 1/2 teaspoon cumin, 1/4 teaspoon pepper and 1/4 teaspoon salt.⟦sar.friS⟧',
     'the fish straight from the freezer, no thawing: rinse off the ice and pat it dry. Squeeze the lemon over it, then rub in the ⟦gar.cr2⟧, the dill, 1/2 teaspoon cumin, 1/4 teaspoon pepper and 1/4 teaspoon salt.', '⟦sar.prepS⟧'],
    ['السمك من الفريزر على طول من غير تسييح: اغسل التلج من عليه ونشّفه. اعصر عليه اللمونة، وبعدين ادعكه ب⟦gar.cr2A⟧ والشبت ونص معلقة الكمون وربع معلقة الفلفل وربع معلقة الملح.⟦sar.friSA⟧',
     'السمك من الفريزر على طول من غير تسييح: اغسل التلج من عليه ونشّفه. اعصر عليه اللمونة، وبعدين ادعكه ب⟦gar.cr2A⟧ والشبت ونص معلقة الكمون وربع معلقة الفلفل وربع معلقة الملح.', '⟦sar.prepSA⟧'],
    ["Fish into the air fryer at 200°C: ⟦mac.n⟧ for ⟦mac.min⟧ minutes⟦sar.friFry⟧; flip halfway. It's done when the flesh flakes.",
     "Fish into the air fryer at 200°C for ⟦mac.min⟧ minutes; flip halfway. It's done when the flesh flakes.", '⟦sar.cook⟧'],
    ['السمك في الإير فراير على 200 درجة: ⟦mac.ANA⟧ ⟦mac.min⟧ دقيقة⟦sar.friFryA⟧؛ اقلبه في النص. يبقى استوى لما اللحم يتفتفت بسهولة.',
     'السمك في الإير فراير على 200 درجة ⟦mac.min⟧ دقيقة؛ اقلبه في النص. يبقى استوى لما اللحم يتفتفت بسهولة.', '⟦sar.cookA⟧']
  ];
  function oneFish(b, lang, subs) {
    var sar = sarFish(subs), can = sar && subs.sar && subs.sar.mode === 'unit', en = lang === 'en';
    function txt(x) { FISH_TXT.forEach(function (p) { x = String(x).split(p[0]).join(p[sar ? 2 : 1]); }); return x; }
    (b.body || []).forEach(function (e) {
      if (e.t !== 'table' || !e.tags) return;
      e.rows.forEach(function (r, ri) {
        var tl = tagList(e.tags[ri]).join();
        // a list line: "Mackerel, or more sardines"
        if (tl === 'mac') for (var c = 0; c < r.length; c++) r[c] = noOrFish(r[c]);
        // the beach cooler: "Friday's fish (mackerel or sardines), from the freezer"; canned sardines are a can, not frozen
        if (tl === 'mac,sar' && !/^(or |أو )/.test(r[0])) {
          for (var k = 0; k < r.length; k++) r[k] = txt(r[k]);
          if (can) {
            if (en) { r[0] = r[0].replace(/^(\w+'s) fish, from the freezer$/, '$1 ⟦sar.n2⟧'); r[2] = '1 can'; }
            else { r[0] = r[0].replace('(⟦sar.nA⟧)، من الفريزر', '(⟦sar.NA⟧)'); r[1] = 'علبة'; }
          }
        }
      });
    });
    var e = ingTable(b);
    if (!e || !e.tags) return b;
    var im = e.tags.indexOf('mac'), is = e.tags.indexOf('sar');
    if (im < 0 || is < 0 || !/^(or |أو )/.test(e.rows[is][0])) return b;
    // the meal itself: one line, its title, portion and steps
    var drop = sar ? im : is, macAmt = e.amts ? e.amts[im] : null, sarAmt = e.amts ? e.amts[is] : null;
    if (sar) {
      e.rows[is][0] = e.rows[is][0].replace(/^or ⟦sar\.nc⟧/, '⟦sar.N⟧').replace(/^أو /, '');
      // its swap button picks the fish (mackerel, sardines...) or the kind of sardines; the amounts of both, for the sheet
      e.repFish = true;
      if (e.amts) e.amts[is] = { mac: macAmt, sar: sarAmt };
    }
    ['rows', 'tags', 'amts', 'kinds', 'chg', 'sk', 'skp'].forEach(function (k) { if (Array.isArray(e[k]) && e[k].length > drop) e[k].splice(drop, 1); });
    ['title', 'arName'].forEach(function (k) { if (b[k]) b[k] = txt(b[k]); });
    b.body.forEach(function (x) {
      if (x.t === 'p') x.html = txt(x.html);
      else if (x.t === 'ol' || x.t === 'ul') x.items = x.items.map(txt);
    });
    delete b.kcalNote;
    // Dec 24: the supermarket's mackerel is sometimes salted, pickled or smoked: already cooked, and very salty. Cooked
    // and salted again by the steps, it came out burnt and far too salty. The card says first what to do if so.
    if (!sar && !(subs && subs.mac)) { var olF = firstOl(b); if (olF) olF.items.unshift(en ? '⟦mac.rawChk⟧' : '⟦mac.rawChkA⟧'); }
    // the sardines' calories: the plan's sardine version of this lunch (636), and the week's kind of sardines on top
    if (sar && b.kcal) {
      var k0 = parseInt(b.kcal, 10);
      b.kcal = String(b.kcal).replace(/^\d+/, ING.sar.f.friK);
      b.fishDK = +ING.sar.f.friK - k0;   // what the sardines change against the plan's mackerel, for "Changed here"
    }
    return b;
  }
  // after the calories are worked out: the sardines' line says it replaced the mackerel, and the change counts from it
  function fishAfter(b) {
    if (b.fishDK == null) return b;
    var e = ingTable(b);
    if (e && e.tags && e.chg) e.tags.forEach(function (t, i) { if (t === 'sar') e.chg[i] = ['mac'].concat((e.chg[i] || []).filter(function (g) { return g !== 'mac'; })); });
    b.kcalDelta = (b.kcalDelta || 0) + b.fishDK;
    delete b.fishDK;
    return b;
  }

  // ---------------------------------------------------------------- resolve one block of the week
  // opts: {arr (this week), perm (next week, for Saturday bagging), store, subs (resolved map) }
  function slotOf(d, bi) {
    for (var s in SW.block) if (SW.block[s][d] === bi && SW.def[s][d]) return s;
    return null;
  }
  // Dec 3: the list another meal is picked from: the plan's breakfast, lunch and dinner slots, and on office days the
  // snack at the office (S) and the dinner at home (O)
  function altSlot(d, bi) {
    var s = slotOf(d, bi);
    if (s) return s;
    if ((d === 1 || d === 3) && bi === 4) return 'S';
    if ((d === 1 || d === 3) && bi === 6) return 'O';
    return null;
  }
  // the 7 PM card that cooks only the next day's office box: it has no dinner to be ready for
  var BOX_GAP = { en: '<strong>Timing:</strong> Any time before the strength circuit; it takes about 25 minutes.',
                  ar: '<strong>التوقيت:</strong> في أي وقت قبل تمارين القوة؛ بياخد حوالي 25 دقيقة.' };
  function dayBlock(lang, d, bi, opts) {
    var arr = opts.arr, c = swCtx(arr, opts.store), slot = slotOf(d, bi), b, sw = c, mk = opts.mk || null, cook = opts.cook || {}, boxOnly = false;
    var subs = opts.subs || {}, aslot = altSlot(d, bi), A = aslot && opts.alt ? altDef(aslot, opts.alt) : null;
    if (A) {
      var ab = altBlock(lang, aslot, d, arr, opts.store, A, bi);
      b = ab.b; sw = Object.assign({}, ab.c, b.sw);
      if (A.subs) subs = Object.assign({}, subs, altSubs(aslot, A.id));
    }
    else if (slot) { b = slotBlock(lang, slot, d, arr, c); sw = Object.assign({}, c, b.sw); }
    else {
      b = clone(D[lang].days[d].blocks[bi]);
      var cat = D.meta.days[d].blocks[bi].cat;
      if (cat === 'wake') {
        // Dec 3: another breakfast boils its own number of eggs; one that cooks them in the pan turns the egg boiler off
        var r = recipeAt('B', d, arr), WA = opts.wakeAlt ? altDef('B', opts.wakeAlt) : null;
        var e0 = WA ? (WA.r ? SW.eggs[WA.r] : WA.eggs || 0) : SW.eggs[r], ne = e0 + (WA ? 0 : opts.eggPlus || 0);
        if (!ne) {
          firstOl(b).items.shift(); b.noGap = true;
          b.title = lang === 'en' ? b.title.replace(/, egg (boiler )?on/, '') : b.title.replace('، شغّل البيض،', '،').replace(' وشغّل البيض', '');
        } else {
          firstOl(b).items[0] = SW.egg[lang][String(ne)] || SW.egg[lang][String(e0)];
          if (opts.eggPlus && !WA) b.mkWake = MKT[lang].wake(ne);
        }
      }
      // Sunday's and Tuesday's 7 PM card cooks that evening's dinner, and the next day's office dinner when that is cooked
      // the evening before; with neither, there is nothing to cook at 7 PM
      else if (d === 0 && bi === 3) {
        var hasL = recipeAt('D', 0, arr) === 'L' && !opts.sunAlt, o = b;
        if (cook.mon === 'ahead') { b = clone(hasL ? SW.blocks.a_sun7[lang] : SW.blocks.sunbox[lang]); b.when = o.when; boxOnly = !hasL; if (cook.monP) b = chkFromFreezer(b, lang); }
        else if (!hasL) b.hidden = true;
      }
      else if (d === 2 && bi === 3) {
        // Nov 25: Tuesday's dinner (K) is the sardine salad, made at dinner time; nothing for it at 7 PM
        var hasK = false, o2 = b;
        if (cook.wed === 'ahead') { b = clone(hasK ? SW.blocks.a_tue7[lang] : SW.blocks.tuebox[lang]); b.when = o2.when; boxOnly = !hasK; }
        else if (!hasK) b.hidden = true;
      }
      // the office bag and the dinner at home, when the dinner was cooked the evening before
      else if ((d === 1 || d === 3) && (bi === 2 || bi === 6) && cook[d === 1 ? 'mon' : 'wed'] === 'ahead') {
        var o3 = b; b = clone(SW.blocks['a_' + (d === 1 ? 'mon' : 'wed') + bi][lang]); b.when = o3.when;
      }
      else if (d === 1 && bi === 6 && cook.monP) b = chkFromFridge(b, lang);
      // Dec 3: another office dinner cooks its own rice after the bike; another snack is what goes in the office bag
      else if ((d === 1 || d === 3) && bi === 8 && opts.riceAlt) b.hidden = true;
      else if (d === 6 && bi === 2) b = withBagging(b, lang, opts.perm || arr, 'sat', opts.subs, opts.cookNext);
      else if (d === 4 && bi === 5) b = coolerBlock(b, lang, arr, c, opts.subs || {});
      if ((d === 1 || d === 3) && bi === 2 && opts.snackAlt) {
        var SA = altDef('S', opts.snackAlt), bo = firstOl(b);
        if (SA && SA.pack && bo) bo.items = bo.items.map(function (x) { return /^(Pack: ⟦yog\.bag⟧|جهّز: ⟦yog\.bagA⟧)/.test(x) ? SA.pack[lang] : x; });
      }
    }
    var fruitSteps = [];
    if (mk) {
      var ol0 = firstOl(b);
      if (ol0) ol0.items.forEach(function (x, i) { if (x === 'Eat the ⟦ora.the⟧ after the meal.' || x === 'كُل ⟦ora.ANA⟧ بعد الأكل.') fruitSteps.push(i); });
    }
    // (Dec 24) opts.up: the week's chicken top-up, grams on each of the week's chicken pieces (see topUp)
    var up = Math.max(0, +opts.up || 0);
    var add = mk || up ? { qar: mk ? (mk.q || 0) * 25 + (mk.Q || 0) * qStep(subs) : 0, ray: mk ? (mk.r || 0) * 50 : 0, up: up } : null;
    var g0 = b.noGap ? null : boxOnly ? BOX_GAP[lang] : D[lang].days[d].blocks[bi].gap;
    if (g0) b.gap = g0; else delete b.gap;
    b = oneFish(b, lang, subs);
    var out = fishAfter(applyRows(fillBlock(b, lang, subs, sw, add), lang, subs));
    if (mk) out = applyMk(out, lang, subs, mk, fruitSteps);
    if (up) out = applyUp(out, lang, subs, up);
    if ((opts.skip && opts.skip.length) || (opts.drop && opts.drop.length)) out = applySkip(out, lang, d, bi, subs !== (opts.subs || {}) ? Object.assign({}, opts, { subs: subs }) : opts);
    // what another meal is made with isn't a replacement of the plan's ("instead of shrimp" on a day without shrimp)
    if (A && A.subs) out.body.forEach(function (e) { if (e.chg) e.chg = e.chg.map(function (l) { return (l || []).filter(function (g) { return !A.subs[g]; }); }); });
    return out;
  }
  // "I didn't have it": the lines stay on the card, struck through, and count for nothing; the calories they would have
  // given come off the card (worked out on the English card, the same for both languages)
  // the foods in one line: a line made earlier (the soup, the salad) or a plate of two (chicken and mushrooms) has more than one
  function partsOfKind(k) {
    var base = String(k).replace(/#\d+$/, '');
    return base === 'salad' ? ['tom', 'cuc'] : base === 'soup' ? ['len', 'oni', 'gar'] : base.split('+');
  }
  // Nov 22: opts.drop, the foods not bought this week: their lines are not had either (a line with other foods in it
  // keeps those: e.sk marks whole lines, e.dk those of them that weren't bought, e.skp the foods taken out of a line)
  function applySkip(b, lang, d, bi, opts) {
    var e = ingTable(b), any = false, anyP = false, skip = opts.skip || [], drop = opts.drop || [];
    if (!e || !e.kinds) return b;
    e.sk = []; e.dk = []; e.skp = [];
    e.kinds.forEach(function (k, i) {
      var on = !!(k && skip.indexOf(k) >= 0), dk = 0, part = null;
      if (k && !on && drop.length && !/^x-/.test(k)) {
        var ps = partsOfKind(k), hit = ps.filter(function (g) { return drop.indexOf(g) >= 0; });
        if (hit.length && hit.length === ps.length) { on = true; dk = 1; }
        else if (hit.length) { part = hit; anyP = true; }
      }
      if (on) any = true;
      e.sk[i] = on ? 1 : 0; e.dk[i] = dk; e.skp[i] = part;
    });
    if (!any && !anyP) { delete e.sk; delete e.dk; delete e.skp; return b; }
    var en = lang === 'en' ? b : dayBlock('en', d, bi, opts), ee = ingTable(en), v = nzero();
    if (ee && ee.sk) ee.rows.forEach(function (r, ri) {
      if (ee.sk[ri]) addRow(v, ee, ri, opts.subs || {});
      else if (ee.skp && ee.skp[ri]) addRow(v, ee, ri, opts.subs || {}, ee.skp[ri]);
    });
    var kc = Math.round(v[0]);
    if (kc && b.kcal) { var m = /^(\d+)/.exec(b.kcal); if (m) b.kcal = b.kcal.replace(m[1], String(Math.max(0, +m[1] - kc))); }
    function user(i) { return e.sk[i] && !e.dk[i]; }
    b.skip = { keys: e.kinds.filter(function (k, i) { return user(i); }), names: e.rows.filter(function (r, i) { return user(i); }).map(function (r) { return plain(r[0]); }), kcal: -kc, v: v };
    if (drop.length) b.drop = { foods: drop.slice(), names: e.rows.filter(function (r, i) { return e.dk[i] || e.skp[i]; }).map(function (r) { return plain(r[0]); }) };
    return b;
  }
  function beforeBlock(lang, bi, opts) {
    var b = clone(D[lang].before.blocks[bi]);
    if (bi === 1) b = withBagging(b, lang, opts.perm || defaultArr(), 'before', opts.subs, opts.cook);
    return applyRows(fillBlock(b, lang, opts.subs || {}, {}, opts.up > 0 ? { up: +opts.up } : null), lang, opts.subs || {});
  }
  // ---- Dec 24: the chicken top-up on a card. Its chicken line counts for more (mkAdd, as the week's make-up does), the
  // card's calories go up with it, and the card says why the piece is bigger. A piece whose minutes are its replacement's
  // own (thighs, on the bone) gets a first step: cook as written, then check the middle.
  var UPT = {
    en: { item: function (n, now, was, up) { return n + ': ' + now + ' g, not ' + was + ' g. Every chicken piece is ' + up + ' g bigger this week, for the protein your replacements leave out.'; },
          step: function (now) { return 'Changed this week: the piece is bigger (' + now + ' g). Cook it as the steps below say, then cut into the thickest part: if it is still pink, give it 2–3 more minutes.'; } },
    ar: { item: function (n, now, was, up) { return n + ': ' + now + ' جرام، مش ' + was + ' جرام. كل حتة فراخ أكبر بـ' + up + ' جرام الأسبوع ده، عشان تعوّض البروتين اللي البدايل نقّصته.'; },
          step: function (now) { return 'متغيّر الأسبوع ده: الحتة أكبر (' + now + ' جرام). اطبخها زي الخطوات اللي تحت، وبعدين اقطع في أتخن حتة: لو لسه لونها وردي، سيبها 2–3 دقايق كمان.'; } }
  };
  // how many of the week's pieces a line's amount stands for (the 7 PM card that cooks two pieces has both in one line)
  function upCount(g, amt) { return upParts(g, g === 'chk' && amt === 400 ? '250+150' : String(amt)); }
  function applyUp(b, lang, subs, up) {
    var e = ingTable(b), ol = firstOl(b), en = lang === 'en', T = UPT[lang], items = [], steps = [], dk = 0;
    if (!e || !e.tags) return b;
    e.tags.forEach(function (t, ri) {
      var tl = tagList(t), g = tl[0], alt = subs[g], amt = e.amts ? e.amts[ri] : null;
      if (tl.length !== 1 || !upOn(g, alt) || typeof amt !== 'number' || /^(or |أو )/.test(plain(e.rows[ri][0]))) return;
      var n = upCount(g, amt);
      if (!n) return;
      var was = gramsOf(g, alt, amt), now = was + up * n;
      if (!e.mkAdd) e.mkAdd = e.rows.map(function () { return 0; });
      e.mkAdd[ri] = (e.mkAdd[ri] || 0) + up * n;
      dk += up * n * (alt ? alt.k : ING[g].k) / 100;
      items.push(T.item(fill(g === 'chk' ? (en ? '⟦chk.CB⟧' : '⟦chk.RFsA⟧') : (en ? '⟦shr.N⟧' : '⟦shr.NA⟧'), lang, subs, {}), now, was, up));
      // minutes that follow the weight: the plan's own breast, and a breast in place of the shrimp
      var byW = g === 'chk' ? !(alt && alt.f && alt.f.tA != null) : /⟦shr\.fry/.test((alt && alt.f && alt.f.time) || '');
      if (!byW) steps.push(T.step(now));
    });
    if (!items.length) return b;
    if (ol && steps.length) ol.items = steps.concat(ol.items);
    dk = Math.round(dk);
    if (dk && b.kcal) { var m = /^(\d+)/.exec(b.kcal); if (m) b.kcal = b.kcal.replace(m[1], String(+m[1] + dk)); }
    b.mk = b.mk ? { items: items.concat(b.mk.items), kcal: (b.mk.kcal || 0) + dk } : { items: items, kcal: dk };
    b.up = up;
    return b;
  }
  // How many grams bigger each of the week's chicken pieces is, for these replacements (resolved, the whole week's):
  // 0 unless one of them makes the protein up with chicken (alt.top). What the plan's own week loses in protein with
  // them, shared evenly over its chicken pieces, to the nearest 5 g. The week's make-up (balanceWeek) sees the pieces
  // as they then are, and makes up what is left with its own steps.
  var upCache = {};
  function topUp(subs) {
    subs = subs || {};
    var gs = Object.keys(subs).filter(function (g) { return subs[g]; }).sort();
    if (!gs.some(function (g) { return subs[g].top === 'chk'; })) return 0;
    var key = gs.map(function (g) { return g + '.' + subs[g].id; }).join();
    if (upCache[key] != null) return upCache[key];
    var arr = defaultArr(), P = D.nut.cols.indexOf('prot'), F = D.nut.foods, short = 0, per = 0;
    for (var d = 0; d < 7; d++) D.meta.days[d].blocks.forEach(function (mb, bi) {
      if (mb.cat !== 'meal') return;
      var b1 = dayBlock('en', d, bi, { arr: arr, subs: subs }), e = ingTable(b1);
      short += nutOf(dayBlock('en', d, bi, { arr: arr, subs: {} }), {})[P] - nutOf(b1, subs)[P];
      if (e && e.tags) e.tags.forEach(function (t, ri) {
        var tl = tagList(t), g = tl[0], amt = e.amts ? e.amts[ri] : null, f = F[foodOf(g, subs)];
        if (tl.length !== 1 || !upOn(g, subs[g]) || typeof amt !== 'number' || !f || /^or /.test(plain(e.rows[ri][0]))) return;
        per += upCount(g, amt) * f[P] / 100;
      });
    });
    var x = short > 0 && per > 0 ? Math.round(short / per / 5) * 5 : 0;
    return (upCache[key] = x < 10 ? 0 : Math.min(150, x));
  }
  // ex: the week's balancing on top of the usual amounts ({qar: g, ray: g, yog: cups, tom: n, ora: servings, alm: g}).
  // o.mk[ri] says why a line has more (or less) this week.
  var MKL = {
    en: { g: function (n) { return Math.abs(n) + ' g ' + (n > 0 ? 'more' : 'less') + ' this week, to balance a replacement'; },
          n: function (n) { return Math.abs(n) + ' ' + (n > 0 ? 'more' : 'fewer') + ' this week, to balance a replacement'; },
          alm: 'This week only, to balance a replacement' },
    ar: { g: function (n) { return Math.abs(n) + ' جرام ' + (n > 0 ? 'زيادة' : 'أقل') + ' الأسبوع ده، عشان يعوّض بديل'; },
          n: function (n) { return Math.abs(n) + ' ' + (n > 0 ? 'زيادة' : 'أقل') + ' الأسبوع ده، عشان يعوّض بديل'; },
          alm: 'الأسبوع ده بس، عشان يعوّض بديل' }
  };
  // up (Dec 24): the week's chicken top-up, grams on each piece
  function listGroups(lang, key, subs, ex, up) {
    up = Math.max(0, +up || 0);
    var L = D[lang][key], en = lang === 'en', M = MKL[lang], add = ex || up ? { qar: (ex && ex.qar) || 0, ray: (ex && ex.ray) || 0, alm: (ex && ex.alm) || 0, up: up } : null;
    return L.groups.map(function (g, gi) {
      var o = clone(g);
      o.rows = o.rows.map(function (r, ri) { var mac = tagList(g.tags && g.tags[ri]).join() === 'mac'; return r.map(function (x) { return fill(mac ? noOrFish(x) : x, lang, subs, {}, gi === 0 ? add : null); }); });
      o.chg = o.rows.map(function (r, ri) { return tagList(g.tags && g.tags[ri]).filter(function (t) { return subs[t]; }); });
      o.mk = o.rows.map(function () { return ''; });
      // Dec 3: fresh dill or parsley in place of the dried dill is bought every week, with the fresh food
      if (gi === 0 && key === 'weekly' && subs.dil && subs.dil.wkBuy) {
        if (!o.tags) o.tags = o.rows.map(function () { return null; });
        o.rows.push(en ? [fill('⟦dil.N⟧', lang, subs, {}), '<bdi lang="ar" dir="rtl">' + fill('⟦dil.NA⟧', lang, subs, {}) + '</bdi>', fill('⟦dil.wk⟧', lang, subs, {})] : [fill('⟦dil.NA⟧', lang, subs, {}), fill('⟦dil.wkA⟧', lang, subs, {})]);
        o.tags.push('dil'); o.chg.push(['dil']); o.mk.push('');
      }
      if (up && gi === 0) o.rows.forEach(function (r, ri) {
        var tl = tagList(g.tags && g.tags[ri]), n = tl[0] === 'chk' ? 4 : tl[0] === 'shr' ? 2 : 0;
        if (n && tl.length === 1 && upOn(tl[0], subs[tl[0]])) o.mk[ri] = M.g(up * n);
      });
      if (!ex || gi !== 0) return o;
      var almDone = false;
      o.rows.forEach(function (r, ri) {
        var t = tagList(g.tags && g.tags[ri])[0], ac = r.length - 1, nm = plain(r[0]), m;
        if (t === 'qar' && ex.qar) o.mk[ri] = M.g(ex.qar);
        else if (t === 'ray' && ex.ray) o.mk[ri] = M.g(ex.ray);
        else if (t === 'yog' && ex.yog) {
          if ((m = /^(\d+) g$/.exec(r[ac])) || (m = /^(\d+) جرام$/.exec(r[ac]))) r[ac] = (+m[1] + 150 * ex.yog) + (en ? ' g' : ' جرام');
          else if ((m = /^(\d+) (علبة|علب)/.exec(r[ac]))) { var nc = +m[1] + ex.yog; r[ac] = r[ac].replace(m[0], nc + ' ' + (nc > 2 && nc < 11 ? 'علب' : 'علبة')); }
          else if ((m = /^(\d+) /.exec(r[ac]))) r[ac] = r[ac].replace(m[0], (+m[1] + ex.yog) + ' ');
          o.mk[ri] = M.n(ex.yog);
        } else if (t === 'alm' && ex.alm) { o.mk[ri] = M.g(ex.alm); almDone = true; } else if (t === 'ora' && ex.ora) {
          var per = +field('ora', 'cnt', subs.ora) || 1;
          if (/^\d+$/.test(r[ac])) { r[ac] = String((6 + ex.ora) * per); o.mk[ri] = M.n(ex.ora * per); }
        } else if (!t && ex.egg && (nm === 'Eggs' || nm === 'بيض')) {
          if (/^\d+$/.test(r[ac])) { r[ac] = String(+r[ac] + ex.egg); o.mk[ri] = M.n(ex.egg); }
        } else if (t === 'tun' && ex.tun) {
          // (Dec 24: what comes after the count stays: "3 cans of 125 g (about 90 g drained each)")
          if ((m = /^(\d+) cans?(?= |$)/.exec(r[ac]))) { var ncn = +m[1] + ex.tun; r[ac] = ncn + (ncn === 1 ? ' can' : ' cans') + r[ac].slice(m[0].length); o.mk[ri] = M.n(ex.tun); }
          else if ((m = /^(\d+) (علبة|علب)(?= |$)/.exec(r[ac]))) { var nca = +m[1] + ex.tun; r[ac] = nca + ' ' + (nca > 2 && nca < 11 ? 'علب' : 'علبة') + r[ac].slice(m[0].length); o.mk[ri] = M.n(ex.tun); }
        } else if (t === 'tom' && ex.tom && subs.tom) {
          var tn = ING.tom.wkN + ex.tom;
          r[ac] = tn + field('tom', en ? 'sfx' : 'sfxA', subs.tom) + (en ? ', about ' : '، حوالي ') + shopW(tn * subs.tom.pcg, lang);
          o.mk[ri] = M.n(ex.tom);
        } else if (t === 'tom' && ex.tom) {
          if ((m = /^(\d+) medium and (\d+) small, about ([\d.]+) kg$/.exec(r[ac])))
            r[ac] = (+m[1] + ex.tom) + ' medium and ' + m[2] + ' small, about ' + (+m[3] + 0.12 * ex.tom).toFixed(1) + ' kg';
          else if ((m = /^(\d+) وسط و(\d+) صغيرين، حوالي ([\d.]+) كيلو$/.exec(r[ac])))
            r[ac] = (+m[1] + ex.tom) + ' وسط و' + m[2] + ' صغيرين، حوالي ' + (+m[3] + 0.12 * ex.tom).toFixed(1) + ' كيلو';
          o.mk[ri] = M.n(ex.tom);
        }
      });
      if (ex.alm && !almDone) {
        o.rows.push(en ? [fill('⟦alm.N⟧', lang, subs, {}), '<bdi lang="ar" dir="rtl">' + fill('⟦alm.NA⟧', lang, subs, {}) + '</bdi>', ex.alm + ' g'] : [fill('⟦alm.NA⟧', lang, subs, {}), ex.alm + ' جرام']);
        o.tags.push(null); o.chg.push([]); o.mk.push(M.alm);
      }
      return o;
    });
  }
  function listIntro(lang, key, subs) { return D[lang][key].intro.map(function (x) { return fill(x, lang, subs, {}); }); }

  // ---------------------------------------------------------------- buying day by day
  // How each line of the weekly list is bought when the week is not bought in one go. row: its line in the weekly list.
  // each: bought for the day it is used, only what that day needs. The other three are bought once, when first needed:
  // the shrimp is one frozen bag for two lunches, garlic is sold by the head, and the almonds are a few grams that keep.
  var BUY = { chk: { row: 0, each: 1 }, sar: { row: 1, each: 1 }, mac: { row: 2, each: 1 }, shr: { row: 3 }, mol: { row: 4, each: 1 }, tun: { row: 5, each: 1 },
    qar: { row: 6, each: 1 }, egg: { row: 7, each: 1 }, ray: { row: 8, each: 1 }, yog: { row: 9, each: 1 }, brd: { row: 10, each: 1 }, ful: { row: 11, each: 1 },
    chp: { row: 12, each: 1 }, mus: { row: 13, each: 1 }, tom: { row: 14, each: 1 }, cuc: { row: 15, each: 1 }, oni: { row: 16, each: 1 }, gar: { row: 17 },
    lem: { row: 18, each: 1 }, ora: { row: 19, each: 1 }, alm: { row: 20 } };
  // rows that only point at something cooked, opened or packed earlier are not purchases
  var MADE = /cooked \w+ evening|made at \d|other half|in the glass box|the salad box|already on the box|the small bottle/;
  function plain(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, '').trim(); }
  // b: a card resolved in ENGLISH (dayBlock('en', ...)). Returns what has to be in the house for it:
  // [{id, n, sz ('m'|'s' for tomatoes and onions), pcs (chicken pieces in g), frz (the card takes it from the freezer)}]
  function needsOf(b) {
    var out = [];
    (b.body || []).forEach(function (e) {
      if (e.t !== 'table' || plain(e.head[0]) !== 'Ingredient') return;
      e.rows.forEach(function (r, ri) {
        var name = plain(r[0]), how = plain(r[2]), tl = tagList(e.tags && e.tags[ri]);
        if (e.sk && e.sk[ri]) return;
        if (MADE.test(name) || MADE.test(how) || tl.length > 1 || /^Water\b/.test(name)) return;
        var n = parseInt(how, 10) || 1, t = tl[0], frz = /from the freezer/.test(name);
        if (t) {
          if (t === 'ric' || t === 'oat' || t === 'len' || t === 'oil') return;      // kitchen basics
          if (/^or /.test(name)) return;                                             // "or sardines": the other choice on the mackerel day
          if (t === 'chk') {
            var pcs = (how.match(/\d+(?= g)/g) || []).map(Number);
            if (!pcs.length) return;
            out.push({ id: 'chk', n: pcs.reduce(function (a, x) { return a + x; }, 0), pcs: pcs, frz: frz });
          } else if (BUY[t]) {
            var gq = /(\d+)\s*g\b/.exec(plain(r[3] || ''));
            var amtG = e.amts ? e.amts[ri] : null;
            if (t === 'gar') { out.push({ id: 'gar', n: Math.max(1, Math.round((typeof amtG === 'number' ? amtG : 3) / 3)) }); return; }
            if (t === 'tom') { out.push({ id: 'tom', n: n, sz: /small/.test(how) ? 's' : 'm' }); return; }
            if (t === 'cuc') { out.push({ id: 'cuc', n: n }); return; }
            out.push({ id: t, n: t === 'mus' || t === 'ora' || t === 'tun' ? n : 1, g: gq ? +gq[1] : 0, frz: frz || t === 'shr' || t === 'mol' });
          } else if (ING[t] && ING[t].buy) {
            var gq9 = /(\d+)\s*g\b/.exec(plain(r[3] || ''));
            out.push({ id: t, n: 1, g: gq9 ? +gq9[1] : 0, gen: 1 });
          }
          return;
        }
        if (/^Eggs?\b/.test(name)) out.push({ id: 'egg', n: n });
        else if (/^Tomato(es)?\b/.test(name)) out.push({ id: 'tom', n: n, sz: /small/.test(how) ? 's' : 'm' });
        else if (/^Cucumbers?\b/.test(name)) out.push({ id: 'cuc', n: n });
        else if (/^Onions?\b/.test(name)) out.push({ id: 'oni', n: n, sz: /small/.test(how) ? 's' : 'm' });
        else if (/^Garlic\b/.test(name)) out.push({ id: 'gar', n: n });
        else if (/^Lemons?\b/.test(name)) out.push({ id: 'lem', n: n });
        else if (/^Canned ful medames/.test(name)) out.push({ id: 'ful', n: 1 });
        else if (/^Almonds\b/.test(name) || (e.kinds && e.kinds[ri] === 'x-alm')) { var ga = /(\d+)\s*g\b/.exec(plain(r[3] || '')); out.push({ id: 'alm', n: 1, g: ga ? +ga[1] : 10 }); }
      });
    });
    return out;
  }


  // ---------------------------------------------------------------- nutrition: what a card gives, and balancing the week
  // When something is replaced, the week keeps the plan's protein, vitamins and minerals (and its calories) by changing
  // other home meals: a little more or less qareesh or rayeb, a tomato, a cup of yogurt or a piece of fruit more, fruit or
  // no bread at one meal, or a few almonds. Office lunches are packed the evening before, and Friday and Saturday's food goes
  // in the beach cooler, so those never change.
  function nzero() { return D.nut.cols.map(function () { return 0; }); }
  function nadd(v, key, mult) { var f = D.nut.foods[key]; if (!f || !mult) return; for (var i = 0; i < v.length; i++) v[i] += f[i] * mult; }
  function foodOf(t, subs) { var a = subs && subs[t]; return a ? t + '.' + a.id : t; }
  function gramsOf(t, alt, amt) { return alt && (alt.mode === 'kcal' || alt.mode === 'unit' || alt.mode === 'cups' || alt.mode === 'piece') ? scaled(t, alt, amt) : amt; }
  function ingTable(b) {
    for (var i = 0; i < b.body.length; i++) { var e = b.body[i]; if (e.t === 'table' && /^(Ingredient|المكون)$/.test(plain(e.head[0]))) return e; }
    return null;
  }
  // what one card (resolved in ENGLISH) puts on the plate, in the columns of D.nut.cols
  function nutOf(b, subs) {
    var v = nzero(), e = ingTable(b);
    subs = subs || {};
    if (!e) return v;
    e.rows.forEach(function (r, ri) { if (!(e.sk && e.sk[ri])) addRow(v, e, ri, subs); });
    return v;
  }
  // one line of an English ingredient table, added to v
  function addRow(v, e, ri, subs, only) {
    var r = e.rows[ri], ex = !only && e.skp ? e.skp[ri] : null;
    function want(g) { return only ? only.indexOf(g) >= 0 : !(ex && ex.indexOf(g) >= 0); }
    (function () {
      var name = plain(r[0]);
      if (/^or /.test(name) || /^Water\b/.test(name)) return;
      var tl = tagList(e.tags && e.tags[ri]), amt = e.amts ? e.amts[ri] : null, plus = e.mkAdd ? e.mkAdd[ri] || 0 : 0;
      if (tl.length) {
        tl.forEach(function (t) {
          var a = amt && typeof amt === 'object' ? amt[t] : amt;
          if (!a || !want(t)) return;
          var g = gramsOf(t, subs[t], a) + (tl.length === 1 ? plus : 0);
          if (t === 'ric') g = g / 3;                                  // rice boxes are weighed cooked: 120 g cooked is 40 g dry
          nadd(v, foodOf(t, subs), ING[t].unit === 'pc' ? g : g / 100);
        });
        if (/onion-garlic/.test(name)) { if (want('oni')) nadd(v, 'oni', 0.7); if (want('gar')) nadd(v, 'gar', 0.06); }
        return;
      }
      if (only || ex) {
        // the two lines made of several foods: the salad, and the soup made at 7 PM
        if (/^Tomato and cucumber/.test(name)) { if (want('tom')) nadd(v, 'tom', 1.2); if (want('cuc')) nadd(v, 'cuc', 1.0); return; }
        if (/^Lentil soup/.test(name)) {
          var lm0 = /(\d+) g lentils/.exec(plain(r[3] || ''));
          if (want('len')) nadd(v, foodOf('len', subs), (lm0 ? +lm0[1] : 50) / 100);
          if (want('oni')) nadd(v, 'oni', 0.7); if (want('gar')) nadd(v, 'gar', 0.06);
          return;
        }
        if (only) return;
      }
      var how = plain(r[2]), gm = /(\d+)\s*g\b/.exec(plain(r[3] || '')), n = parseInt(how, 10) || 1, g0 = gm ? +gm[1] : 0;
      if (/^Eggs?\b/.test(name)) nadd(v, 'egg', n);
      else if (/^Tomato and cucumber/.test(name)) { nadd(v, 'tom', 1.2); nadd(v, 'cuc', 1.0); }
      else if (/^Tomato(es)?\b/.test(name)) nadd(v, 'tom', (g0 || n * (/small/.test(how) ? 100 : 120)) / 100);
      else if (/^Cucumbers?\b/.test(name)) nadd(v, 'cuc', (g0 || n * 100) / 100);
      else if (/^Onions?\b/.test(name)) nadd(v, 'oni', (g0 || n * (/small/.test(how) ? 70 : 100)) / 100);
      else if (/^Garlic\b/.test(name)) nadd(v, 'gar', (g0 || n * 3) / 100);
      else if (/^Lemons?\b/.test(name)) nadd(v, 'lem', n);
      else if (/^Canned ful medames/.test(name)) nadd(v, 'ful', (g0 || 200) / 100);
      else if (/^Almonds\b/.test(name) || (e.kinds && e.kinds[ri] === 'x-alm')) nadd(v, foodOf('alm', subs), g0 / 100);
      else if (/^Lentil soup/.test(name)) {
        var lm = /(\d+) g lentils/.exec(plain(r[3] || ''));
        nadd(v, foodOf('len', subs), (lm ? +lm[1] : 50) / 100); nadd(v, 'oni', 0.7); nadd(v, 'gar', 0.06);
      }
    })();
    return v;
  }
  // What a home card can change, one step at a time: q = 25 g qareesh, r = 50 g rayeb, t = 1 tomato, f = 1 fruit,
  // b = no bread at this meal, y = 1 cup of yogurt (breakfast and dinner), a = 10 g almonds (breakfast), e = 1 more boiled egg
  // (breakfast), k = 1 more can of tuna (the tuna salad). s: +1 adds, -1 takes away.
  function leversOf(b, subs, slot, wide, drop) {
    var out = [], e = ingTable(b), F = D.nut.foods, hasY = false, no = function (g) { return !!(drop && drop.indexOf(g) >= 0); };
    subs = subs || {};
    if (!e) return out;
    function vec(key, mult) { return F[key].map(function (x) { return x * mult; }); }
    e.rows.forEach(function (r, ri) {
      var name = plain(r[0]), tl = tagList(e.tags && e.tags[ri]);
      if (tl[0] === 'yog') hasY = true;
      if ((e.sk && e.sk[ri]) || /^or /.test(name) || /^Water\b/.test(name) || tl.length > 1) return;
      if (!tl.length) {
        if (name === 'Tomato' && plain(r[2]) === '1') out.push({ t: 't', s: 1, cap: 1, cost: 1.5, vec: vec('tom', 1.2) });
        else if (slot === 'B' && /^Eggs?\b/.test(name) && !/extra/.test(name)) out.push({ t: 'e', s: 1, cap: 1, cost: 1.5, vec: vec('egg', 1) });
        return;
      }
      var t = tl[0], amt = e.amts ? e.amts[ri] : null, key = foodOf(t, subs);
      if (t === 'yog' || (t === 'qar' && isGreek('qar', subs.qar))) hasY = true;   // Greek yogurt in place of qareesh is the meal's yogurt
      if (!amt || typeof amt === 'object') return;
      var g = gramsOf(t, subs[t], amt);
      // a food picked as a replacement is never cut down to fit in something else: that would undo the choice
      // Nov 26: the tomato line (one tomato, or what is in its place) can take one more
      if (t === 'tom') { if (amt === ING.tom.pcg && plain(r[2]) === '1' && !(e.kinds && e.kinds[ri] === 'x-tom')) out.push({ t: 't', s: 1, cap: 1, cost: 1.5, vec: vec(key, g / 100) }); }
      else if (t === 'qar' && subs.qar && subs.qar.mode === 'cups') {
        out.push({ t: 'Q', s: 1, cap: 1, cost: 1.6, vec: vec(key, subs.qar.g / 100) });
      } else if (t === 'qar') {
        out.push({ t: 'q', s: 1, cap: wide ? 5 : 3, cost: 1, vec: vec(key, 0.25) });
        var dq = subs.qar ? 0 : Math.min(2, Math.floor((g - 50) / 25));
        if (dq > 0) out.push({ t: 'q', s: -1, cap: dq, cost: 1.2, vec: vec(key, -0.25) });
      } else if (t === 'ray') {
        out.push({ t: 'r', s: 1, cap: wide ? 3 : 2, cost: 1, vec: vec(key, 0.5) });
        var dr = subs.ray ? 0 : Math.min(2, Math.floor((g - 100) / 50));
        if (dr > 0) out.push({ t: 'r', s: -1, cap: dr, cost: 1.2, vec: vec(key, -0.5) });
      } else if (t === 'tun' && slot === 'D') out.push({ t: 'k', s: 1, cap: 1, cost: 2, vec: vec(key, g / 100) });
      // Dec 24: never half a loaf (a frozen loaf doesn't break in two neatly): the meal goes without its bread
      else if (t === 'brd' && g >= 80) out.push({ t: 'b', s: -1, cap: 1, cost: 2.5, vec: vec(key, -g / 100) });
      else if (t === 'oil' && g >= 5 && !/already on|small bottle/.test(plain(r[2]))) out.push({ t: 'o', s: -1, cap: 1, cost: 2, vec: vec(key, -0.05) });
      else if (t === 'ora') {
        out.push({ t: 'f', s: 1, cap: 1, cost: 2, vec: vec(key, 1) });
        out.push({ t: 'f', s: -1, cap: 1, cost: 2, vec: vec(key, -1) });
      }
    });
    if ((slot === 'B' || slot === 'D') && !hasY && !no('yog')) out.push({ t: 'y', s: 1, cap: 1, cost: 2, vec: vec(foodOf('yog', subs), subs && subs.yog && subs.yog.mode === 'unit' ? subs.yog.g / 100 : 1.5) });
    if (slot === 'B' && !no('alm')) out.push({ t: 'a', s: 1, cap: wide ? 3 : 2, cost: 2.5, vec: vec(foodOf('alm', subs), 0.1) });
    return out;
  }
  // How much each nutrient has to go up for the week (<= 0: nothing), and what a shortfall costs. Floors: the plan's own
  // level, or a day's need where the plan is above it (protein always stays at the plan's level). 3% slack: the values are
  // approximate, and a few percent is noise.
  // protein is counted closely (1%): the plan is built around it; the vitamin and mineral values are rougher (3%)
  var SLACK = 0.03, KTOL = 35;
  function slackOf(col) { return col === 'prot' ? 0.01 : SLACK; }
  function needOf(base, cur, days) {
    var cols = D.nut.cols, tg = D.nut.target, need = [0], pen = [0], floor = [0];
    for (var i = 1; i < cols.length; i++) {
      var f = tg[cols[i]] != null ? Math.min(base[i], tg[cols[i]] * days) : base[i];
      // protein first: what a replacement takes away in protein is always put back (an egg, a can of tuna), even if the
      // calories go up a little; vitamins and minerals are balanced within the calories
      floor.push(f); need.push(f * (1 - slackOf(cols[i])) - cur[i]); pen.push(f > 0 ? (cols[i] === 'prot' ? 10 : 1) * 2000 / f : 0);
    }
    return { need: need, pen: pen, floor: floor };
  }
  // Pick whole steps of the levers: LP relaxation (simplex with Bland's rule), then rounding and a local search.
  // e: kcal over the plan now; tol: kcal allowed either way; kpen: cost per kcal beyond tol.
  // seed (Dec 9): the steps the same levers had before something came on top (extra food). The search also starts from
  // them, and what it finds that way is kept unless starting afresh is clearly better: the cards then change only where
  // a change pays, not because the search happened to end somewhere else.
  // dayf (Dec 24): {gap: each day's calories over the plan before any step, lim: how far below its plan each day may
  // end, pen: cost per kcal below that}. With it, a step is never taken off a day that is already as light as the
  // plan's lightest day: what a replacement adds is taken off the days that got more, or stays.
  function solveMk(levers, need, pen, e, tol, kpen, seed, dayf) {
    var J = levers.length;
    if (!J) return [];
    var NI = []; for (var i0 = 1; i0 < need.length; i0++) NI.push(i0);
    var N = NI.length, cS = J, cT = J + N, cU1 = J + 2 * N, cU2 = cU1 + 1, cV1 = cU1 + 2, cV2 = cU1 + 3, cY1 = cU1 + 4, cY2 = cU1 + 5, cW = cU1 + 6;
    var C = cW + J, T = [], basis = [], cost = [], c, r;
    for (c = 0; c <= C; c++) cost.push(0);
    levers.forEach(function (l, j) { cost[j] = l.cost; });
    NI.forEach(function (n, k) { cost[cS + k] = pen[n]; });
    cost[cU2] = kpen; cost[cV2] = kpen;
    function row() { var a = []; for (var q = 0; q <= C; q++) a.push(0); return a; }
    function flip(a) { for (var q = 0; q <= C; q++) a[q] = -a[q]; }
    NI.forEach(function (n, k) {
      var a = row();
      levers.forEach(function (l, j) { a[j] = l.vec[n]; });
      a[cS + k] = 1; a[cT + k] = -1; a[C] = need[n];
      if (need[n] >= 0) basis.push(cS + k); else { flip(a); basis.push(cT + k); }
      T.push(a);
    });
    var ak = row();
    levers.forEach(function (l, j) { ak[j] = l.vec[0]; });
    ak[cU1] = -1; ak[cU2] = -1; ak[cV1] = 1; ak[cV2] = 1; ak[C] = -e;
    if (-e >= 0) basis.push(cV2); else { flip(ak); basis.push(cU2); }
    T.push(ak);
    var b1 = row(); b1[cU1] = 1; b1[cY1] = 1; b1[C] = tol; T.push(b1); basis.push(cY1);
    var b2 = row(); b2[cV1] = 1; b2[cY2] = 1; b2[C] = tol; T.push(b2); basis.push(cY2);
    levers.forEach(function (l, j) { var a = row(); a[j] = 1; a[cW + j] = 1; a[C] = l.cap; T.push(a); basis.push(cW + j); });
    var R = T.length;
    for (var it = 0; it < 4000; it++) {
      var isB = {}, enter = -1;
      for (r = 0; r < R; r++) isB[basis[r]] = 1;
      for (c = 0; c < C && enter < 0; c++) {
        if (isB[c]) continue;
        var rc = cost[c];
        for (r = 0; r < R; r++) if (T[r][c]) rc -= cost[basis[r]] * T[r][c];
        if (rc < -1e-9) enter = c;
      }
      if (enter < 0) break;
      var leave = -1, best = Infinity;
      for (r = 0; r < R; r++) {
        var a = T[r][enter];
        if (a > 1e-9) {
          var ratio = T[r][C] / a;
          if (ratio < best - 1e-12 || (Math.abs(ratio - best) <= 1e-12 && basis[r] < basis[leave])) { best = ratio; leave = r; }
        }
      }
      if (leave < 0) break;
      var pv = T[leave][enter], L = T[leave];
      for (c = 0; c <= C; c++) L[c] /= pv;
      for (r = 0; r < R; r++) {
        if (r === leave) continue;
        var f = T[r][enter];
        if (f) { var Tr = T[r]; for (c = 0; c <= C; c++) if (L[c]) Tr[c] -= f * L[c]; }
      }
      basis[leave] = enter;
    }
    var x = levers.map(function () { return 0; });
    basis.forEach(function (b, rr) { if (b < J) x[b] = T[rr][C]; });
    // every card that changes at all costs a little more, so the changes gather on fewer cards
    function objective(xs) {
      var tot = need.map(function () { return 0; }), fsum = 0, seen = {};
      levers.forEach(function (l, j) {
        if (!xs[j]) return;
        fsum += l.cost * xs[j];
        if (l.g != null && !seen[l.g]) { seen[l.g] = 1; fsum += 1.5; }
        for (var q = 0; q < tot.length; q++) tot[q] += l.vec[q] * xs[j];
      });
      NI.forEach(function (n) { var sh = need[n] - tot[n]; if (sh > 0) fsum += pen[n] * sh; });
      var dev = Math.abs(e + tot[0]); if (dev > tol) fsum += kpen * (dev - tol);
      if (dayf) {
        var dk = dayf.gap.slice();
        levers.forEach(function (l, j) { if (xs[j] && l.day != null) dk[l.day] += l.vec[0] * xs[j]; });
        for (var dn = 0; dn < dk.length; dn++) if (dayf.lim[dn] != null && dk[dn] < -dayf.lim[dn]) fsum += dayf.pen * (-dayf.lim[dn] - dk[dn]);
      }
      return fsum;
    }
    function whole(v, j) { return Math.max(0, Math.min(levers[j].cap, Math.round(v))); }
    // local search: one step up or down, or one step moved from one lever to another (changes xi; returns what it costs)
    function search(xi) {
      var now = objective(xi);
      for (var k = 0; k < 200; k++) {
        var best2 = now, mv = null;
        for (var j = 0; j < J; j++) for (var dd = -1; dd <= 1; dd += 2) {
          var nv = xi[j] + dd;
          if (nv < 0 || nv > levers[j].cap) continue;
          xi[j] = nv; var fv = objective(xi); xi[j] -= dd;
          if (fv < best2 - 1e-9) { best2 = fv; mv = [j, dd]; }
        }
        if (!mv) {
          for (var p = 0; p < J && !mv; p++) {
            if (!xi[p]) continue;
            for (var q2 = 0; q2 < J; q2++) {
              if (q2 === p || xi[q2] >= levers[q2].cap) continue;
              xi[p]--; xi[q2]++; var fv2 = objective(xi); xi[p]++; xi[q2]--;
              if (fv2 < best2 - 1e-9) { best2 = fv2; mv = [p, -1, q2]; }
            }
          }
        }
        if (!mv) break;
        xi[mv[0]] += mv[1]; if (mv.length > 2) xi[mv[2]] += 1; now = best2;
      }
      return now;
    }
    var xi = x.map(whole), fa = search(xi);
    if (seed && seed.length === J) {
      var xs = seed.map(whole), fb = search(xs);
      if (fb <= fa + 3) return xs;
    }
    return xi;
  }
  // meals: [{id, d, base (nutrients of the plan's card), cur (with the replacements), levers}], days: how many days the meals
  // cover. carry: what an earlier week could not make up ({need: [...], kcal}).
  // extra (Dec 9): calories eaten on top of the plan that week (food that is on no card); the meals still ahead give less
  // for them, as far as the protein, vitamins and minerals allow.
  // Returns {byMeal: {id: {q, r, t, f, b, y, a, kcal}}, addV: {id: nutrients the changes add}, short: [columns still short],
  // kcal: calories over the plan after the changes, resid: what is left for the next week}.
  // opt.dayFloor (Dec 24): no day may end lighter than the plan's lightest day (less DAY_TOL). The week was balanced as
  // one sum before: with some replacements that took the bread off both office days and put eggs and yogurt on
  // Thursday, so Monday and Wednesday ended well under the plan's own lightest day. With the floor a day that falls
  // under it gets food back, and what a replacement adds is taken off the days that have room, or stays in the week.
  var DAY_TOL = 25, DAY_PEN = 3;
  function balanceWeek(meals, days, carry, extra, opt) {
    var base = nzero(), cur = nzero(), levers = [], owner = [], dBase = {}, dGap = {};
    meals.forEach(function (m) {
      for (var i = 0; i < base.length; i++) { base[i] += m.base[i]; cur[i] += m.cur[i]; }
      dBase[m.d] = (dBase[m.d] || 0) + m.base[0]; dGap[m.d] = (dGap[m.d] || 0) + m.cur[0] - m.base[0];
      (m.levers || []).forEach(function (l) {
        // a tiny preference for later meals, so ties go to the end of the week
        levers.push({ t: l.t, s: l.s, cap: l.cap, cost: l.cost + 0.002 * (6 - m.d), vec: l.vec, g: m.id, day: m.d }); owner.push(m.id);
      });
    });
    var dayf = null;
    if (opt && opt.dayFloor) {
      var dks = Object.keys(dBase), low = Math.min.apply(null, dks.map(function (d) { return dBase[d]; }));
      dayf = { gap: [], lim: [], pen: DAY_PEN };
      for (var dq = 0; dq < 7; dq++) { dayf.gap.push(dGap[dq] || 0); dayf.lim.push(dBase[dq] != null ? dBase[dq] - low + DAY_TOL : null); }
    }
    var xk = Math.max(0, +extra || 0), nd = needOf(base, cur, days), e = cur[0] - base[0] + (carry && carry.kcal || 0) + xk;
    if (carry && carry.need) for (var c = 1; c < nd.need.length; c++) if (carry.need[c] > 0) nd.need[c] += carry.need[c];
    // (Dec 9) What came on top: this week's extra food, and the calories of an earlier week's that it passed on. The week
    // is solved without it first, and with it from there, so only what pays for it changes.
    var xin = xk + Math.max(0, carry && carry.xk || 0), x0 = xin > 0 ? solveMk(levers, nd.need, nd.pen, e - xin, KTOL, 1, null, dayf) : null;
    var x = solveMk(levers, nd.need, nd.pen, e, KTOL, 1, x0, dayf), byMeal = {}, addV = {}, got = nzero();
    levers.forEach(function (l, j) {
      if (!x[j]) return;
      var o = byMeal[owner[j]] || (byMeal[owner[j]] = { q: 0, Q: 0, r: 0, t: 0, f: 0, b: 0, o: 0, y: 0, a: 0, e: 0, k: 0, kcal: 0 });
      var av = addV[owner[j]] || (addV[owner[j]] = nzero());
      o[l.t] += l.s * x[j];
      for (var i = 0; i < got.length; i++) { got[i] += l.vec[i] * x[j]; av[i] += l.vec[i] * x[j]; }
    });
    Object.keys(byMeal).forEach(function (id) {
      var o = byMeal[id];
      o.kcal = Math.round(addV[id][0]);
      if (!o.q && !o.Q && !o.r && !o.t && !o.f && !o.b && !o.o && !o.y && !o.a && !o.e && !o.k) { delete byMeal[id]; delete addV[id]; }
    });
    var short = [], cols = D.nut.cols, rest = nzero();
    for (var i = 1; i < cols.length; i++) {
      var left = nd.need[i] - got[i];
      if (left > 0.01 * nd.floor[i]) { short.push(cols[i]); rest[i] = left; }
    }
    var kc = e + got[0], P = cols.indexOf('prot');
    // (Dec 9) How much of what came on top the changes could not take out: the difference to the week without it
    var xleft = 0;
    if (x0) {
      var g0 = 0;
      levers.forEach(function (l, j) { g0 += l.vec[0] * x0[j]; });
      xleft = Math.max(0, Math.min(xin, kc - (e - xin + g0)));
    }
    // a few dozen calories over is not worth moving into next week; nor are calories that came with putting protein back
    // (Dec 9: of those, only what is left of the food eaten on top of the plan moves on)
    // (Dec 24) with the day floor, calories a replacement adds that no day has room to give back stay in the week:
    // they would be left over again every week, so they are not passed on either
    var mv = kc > 0 && (nd.need[P] > 0 || dayf) ? Math.min(xleft, xk) : kc;
    rest[0] = Math.abs(mv) > 2 * KTOL ? mv : 0;
    return { byMeal: byMeal, addV: addV, short: short, kcal: Math.round(kc), resid: { need: rest, kcal: rest[0] }, floor: nd.floor, base: base, cur: cur, got: got, extra: xk, xleft: xleft };
  }
  // the phrases for a card's changes; F fills the ingredient names for the language
  var MKT = {
    en: { amt: function (n, now, was, m) { return n + ': ' + now + ' g' + (m ? ' (' + m + ')' : '') + ' today instead of ' + was + ' g'; },
          cnt: function (n, now, was) { return n + ': ' + now + ' today instead of ' + was; },
          brd: function (n) { return n + ': none today'; }, fPlus: function (more) { return more; }, fMinus: function (the) { return 'No ' + the + ' today'; },
          tom: function (n) { return '1 more ' + n; }, alm: function (g, c, n) { return 'Add ' + g + ' g ' + n + ' (' + c + ')'; }, yog: function (bag) { return 'Add ' + bag; },
          sAlm: function (g, c, n) { return 'Changed: eat the ' + g + ' g of ' + n + ' (' + c + ') with this meal.'; },
          sAlmMore: function (g, c, was, n) { return 'Changed: use ' + g + ' g of ' + n + ' today (' + c + '), not ' + was + ' g.'; },
          sTom: function (n, g) { return 'Changed: slice 1 more ' + n + ' (about ' + g + ' g) and eat it with this meal.'; },
          sFruit: function (more) { return 'Changed: eat ' + more + ' after the meal.'; },
          sYog: function (bag) { return 'Changed: also have ' + bag + ' with this meal.'; },
          oil: function (n) { return n + ': 1 teaspoon (5 g) less'; },
          sOil: function (n, left) { return left ? 'Changed today: only 1 teaspoon (5 g) of ' + n + '; the salad goes without it.' : 'Changed today: no ' + n + ' in this meal; skip it in the steps below.'; },
          sOilDone: function (n, left) { return left ? 'Changed today: only 1 teaspoon (5 g) of ' + n + ', for the cooking; the salad goes without it (the steps below already say so).' : 'Changed today: no ' + n + ' in this meal (the steps below already leave it out).'; },
          sBrd: 'Changed today: no bread with this meal; it stays in the freezer.',
          egg: '1 more boiled egg', tun: function (n) { return '1 more can of ' + n; },
          sEgg: function (n) { return n === 2 ? 'Changed today: 2 eggs, not 1. Both go in the egg boiler when you wake up; peel both.' : 'Changed today: ' + n + ' eggs, not ' + (n - 1) + '. All ' + n + ' go in the egg boiler when you wake up; peel them all.'; },
          sTun: function (n) { return 'Changed today: 2 cans of ' + n + ', not 1. Open and drain both the same way, and put all of it on top.'; },
          wake: function (n) { return n + ' eggs in the egg boiler today, not ' + (n - 1) + ': the extra one is for breakfast'; } },
    ar: { amt: function (n, now, was, m) { return n + ': ' + now + ' جرام' + (m ? ' (' + m + ')' : '') + ' النهارده بدل ' + was + ' جرام'; },
          cnt: function (n, now, was) { return n + ': ' + now + ' النهارده بدل ' + was; },
          brd: function (n) { return n + ': مش النهارده'; }, fPlus: function (more) { return more; }, fMinus: function (the) { return 'من غير ' + the + ' النهارده'; },
          tom: function (n) { return n + ' زيادة'; }, alm: function (g, c, n) { return 'زوّد ' + g + ' جرام ' + n + ' (' + c + ')'; }, yog: function (bag) { return 'زوّد ' + bag; },
          sAlm: function (g, c, n) { return 'متغيّر: كُل الـ' + g + ' جرام ' + n + ' (' + c + ') مع الأكل ده.'; },
          sAlmMore: function (g, c, was, n) { return 'متغيّر: استخدم ' + g + ' جرام ' + n + ' النهارده (' + c + ')، مش ' + was + ' جرام.'; },
          sTom: function (n, g) { return 'متغيّر: قطّع ' + n + ' زيادة (حوالي ' + g + ' جرام) وكُلها مع الأكل ده.'; },
          sFruit: function (more) { return 'متغيّر: كُل ' + more + ' بعد الأكل.'; },
          sYog: function (bag) { return 'متغيّر: خد مع الأكل ده كمان ' + bag + '.'; },
          oil: function (n) { return n + ': معلقة صغيرة (5 جرام) أقل'; },
          sOil: function (n, left) { return left ? 'متغيّر النهارده: معلقة صغيرة بس (5 جرام) ' + n + '؛ والسلطة من غيره.' : 'متغيّر النهارده: من غير ' + n + ' في الأكل ده؛ اتخطاه في الخطوات اللي تحت.'; },
          sOilDone: function (n, left) { return left ? 'متغيّر النهارده: معلقة صغيرة بس (5 جرام) ' + n + ' للطبخ؛ والسلطة من غيره (الخطوات اللي تحت مكتوبة كده).' : 'متغيّر النهارده: من غير ' + n + ' في الأكل ده (الخطوات اللي تحت من غيره).'; },
          sBrd: 'متغيّر النهارده: من غير عيش في الأكل ده؛ يفضل في الفريزر.',
          egg: 'بيضة مسلوقة زيادة', tun: function (n) { return 'علبة ' + n + ' زيادة'; },
          sEgg: function (n) { return n === 2 ? 'متغيّر النهارده: بيضتين بدل بيضة. الاتنين يدخلوا سلاقة البيض أول ما تصحى؛ وقشّر الاتنين.' : 'متغيّر النهارده: ' + n + ' بيضات بدل ' + (n - 1 === 2 ? 'بيضتين' : n - 1) + '. كلهم يدخلوا سلاقة البيض أول ما تصحى؛ وقشّرهم كلهم.'; },
          sTun: function (n, all) { return 'متغيّر النهارده: علبتين ' + n + ' بدل علبة. افتح وصفّي الاتنين بنفس الطريقة، وحط ' + all + ' فوق.'; },
          wake: function (n) { return (n === 2 ? 'بيضتين' : n + ' بيضات') + ' في سلاقة البيض النهارده بدل ' + (n - 1 === 1 ? 'بيضة' : n - 1 === 2 ? 'بيضتين' : n - 1) + ': الزيادة للفطار'; } }
  };
  // "1 orange" -> "1 more orange"; "2 small mandarins" -> "2 more small mandarins"; Arabic: "برتقانة" -> "برتقانة زيادة"
  // the steps without the oil (or, with saladOnly, without the salad's): each way a step puts it in, said without it
  // pair: how this card says the tomato and cucumber (or what is in their place), to tell the salad's steps
  function noOil(items, name, lang, saladOnly, pair) {
    var N = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), R = function (x) { return new RegExp(x.replace(/N/g, N)); };
    var cook = lang === 'en' ? [
      [R(' Take the pan off the heat and stir in 1 teaspoon of the N\\.'), ''],
      [R(" When it's done, take it off the heat and stir in 1 teaspoon of the N\\."), ''],
      [R(', salt, chili and N\\.'), ', salt and chili.'],
      [R(', and the other teaspoon of N over the top\\.'), '.']
    ] : [
      [R(' شيل الطاسة من على النار وقلّب فيها معلقة صغيرة من N\\.'), ''],
      [R(' لما تخلص، شيلها من على النار وقلّب فيها معلقة صغيرة من N\\.'), ''],
      [R(' والشطة وN\\.'), ' والشطة.'],
      [R('، ومعلقة N التانية من فوق\\.'), '.']
    ];
    var salad = lang === 'en' ? [
      [R('then add the other teaspoon of N and a pinch of salt and pepper'), 'then add a pinch of salt and pepper'],
      [R('and put the N and a pinch of salt over them'), 'and put a pinch of salt over them'],
      [R('then add the N, salt and pepper'), 'then add salt and pepper'],
      [R('add the other teaspoon of N, a pinch of salt and pepper,'), 'add a pinch of salt and pepper,'],
      [R('then add 1 teaspoon of the N, salt and pepper'), 'then add salt and pepper']
    ] : [
      [R('، وبعدين ضيف معلقة N التانية ورشة ملح وفلفل\\.'), '، وبعدين ضيف رشة ملح وفلفل.'],
      [R('، وحط عليهم N ورشة ملح\\.'), '، وحط عليهم رشة ملح.'],
      [R('، وبعدين ضيف N والملح والفلفل\\.'), '، وبعدين ضيف الملح والفلفل.'],
      [R('، وضيف معلقة N التانية ورشة ملح وفلفل وعصير'), '، وضيف رشة ملح وفلفل وعصير'],
      [R('، وبعدين ضيف معلقة صغيرة من N والملح والفلفل\\.'), '، وبعدين ضيف الملح والفلفل.']
    ];
    var rules = saladOnly ? salad : salad.concat(cook), head = lang === 'en' ? /^Salad:/ : /^السلطة:/;
    pair = pair || (lang === 'en' ? ['tomato and cucumber'] : ['الطماطم والخيارة']);
    var isSalad = { test: function (x) { return head.test(x) || pair.some(function (p) { return p && x.indexOf(p) >= 0; }); } };
    var out = items.map(function (x) { var y = x; rules.forEach(function (r) { y = y.replace(r[0], r[1]); }); return y; });
    // done when no step that should have lost the oil still has it
    var ok = out.every(function (x) { return x.indexOf(name) < 0 || (saladOnly && !isSalad.test(x)); });
    return { items: out, ok: ok };
  }
  function moreOf(one, lang) { return lang === 'en' ? String(one).replace(/^(\d+) /, '$1 more ') : one + ' زيادة'; }
  function qStep(subs) { return subs && subs.qar && subs.qar.mode === 'cups' ? subs.qar.g : 0; }
  // put one meal's share of the balancing on its card
  function applyMk(b, lang, subs, mk, fruitSteps) {
    var M = MKT[lang], en = lang === 'en', e = ingTable(b), ol = firstOl(b), items = [], F = function (x) { return fill(x, lang, subs, {}); };
    var B = function (x) { return '<bdi lang="ar" dir="rtl">' + x + '</bdi>'; };
    if (!e || !ol) return b;
    if (!e.chg) e.chg = e.rows.map(function () { return []; });
    if (!e.kinds) e.kinds = e.rows.map(function () { return null; });
    e.mkAdd = e.rows.map(function () { return 0; });
    var first = [];
    function ri(t) { for (var i = 0; i < e.rows.length; i++) if (tagList(e.tags[i]).length === 1 && e.tags[i] === t && !/^(or |أو )/.test(plain(e.rows[i][0]))) return i; return -1; }
    // Dec 3: one more of a food this meal already has goes on that food's line ("2", not a second line "Tomato, extra",
    // which read like something optional): its amount (a plain count, or what how() makes of it) and its grams go up.
    // false: the line isn't written that way, so the food gets a line of its own.
    var hc = en ? 2 : 1, gc = en ? 3 : 2;
    function bumpRow(i, n, g, how) {
      var r = e.rows[i], h = plain(r[hc] || ''), m, nh = how ? how(h) : (m = /^(\d+)$/.exec(h)) ? String(+m[1] + n) : null;
      if (nh == null) return false;
      r[hc] = nh;
      var gm = r.length > gc && g ? /(\d+(?:\.\d+)?)/.exec(plain(r[gc] || '')) : null;
      if (gm) r[gc] = String(r[gc]).replace(gm[1], String(Math.round(+gm[1] + g)));
      return true;
    }
    function push(row, tag, amt, kind) { e.rows.push(row); e.tags.push(tag); e.amts.push(amt); e.chg.push(tag && subs[tag] ? [tag] : []); e.mkAdd.push(0); e.kinds.push(kind); }
    function measOf(t, g) {
      if (t === 'qar') return isGreek('qar', subs.qar) ? cups(g, lang, subs.qar.mode === 'cups') : tbsp(g, lang, true);
      return t === 'ray' ? glass(g, lang, true) : '';
    }
    function amtItem(t, step, n) {
      var i = ri(t); if (i < 0) return;
      var was = gramsOf(t, subs[t], e.amts[i]);
      e.mkAdd[i] = n * step;
      items.push(M.amt(F(en ? '⟦' + t + '.N⟧' : '⟦' + t + '.NA⟧'), was + n * step, was, measOf(t, was + n * step)));
    }
    if (mk.q) amtItem('qar', 25, mk.q);
    if (mk.Q) amtItem('qar', qStep(subs), mk.Q);
    if (mk.r) amtItem('ray', 50, mk.r);
    if (mk.b) {
      var ib = ri('brd');
      if (ib >= 0) {
        var amt = e.amts[ib] || 90, rowB = e.rows[ib], heat = F(en ? '⟦brd.heat⟧' : '⟦brd.heatA⟧');
        e.mkAdd[ib] = -amt;
        rowB[en ? 2 : 1] = en ? 'none today' : 'مش النهارده';
        if (rowB.length > (en ? 3 : 2)) rowB[en ? 3 : 2] = '';
        // its warming step says so in place (same place, so the fruit steps' places still hold)
        ol.items = ol.items.map(function (x) { return x === heat ? (en ? 'No bread with this meal today.' : 'من غير عيش في الأكل ده النهارده.') : x; });
        items.push(M.brd(F(en ? '⟦brd.N⟧' : '⟦brd.NA⟧')));
        first.push(M.sBrd);
      }
    }
    if (mk.o) {
      var io = ri('oil');
      if (io >= 0) {
        var oa = e.amts[io] || 5, left = Math.max(0, oa - 5), rowO = e.rows[io];
        e.mkAdd[io] = left - oa;
        rowO[en ? 2 : 1] = left ? (en ? '1 teaspoon' : 'معلقة صغيرة') : (en ? 'none today' : 'مش النهارده');
        if (rowO.length > (en ? 3 : 2)) rowO[en ? 3 : 2] = left ? left + (en ? ' g' : ' جرام') : '';
        // Nov 25: the steps leave it out themselves (the salad's when a teaspoon is left for the cooking); only if a step
        // can't be rewritten does the note still say to skip it
        var oName = F(en ? '⟦oil.n⟧' : '⟦oil.ANA⟧'), cut = noOil(ol.items, oName, lang, left > 0, en ? [F('⟦tc.n⟧')] : [F('⟦tc.A⟧'), F('⟦tc.AP⟧')]);
        ol.items = cut.items;
        items.push(M.oil(F(en ? '⟦oil.N⟧' : '⟦oil.NA⟧'))); first.push(cut.ok ? M.sOilDone(F(en ? '⟦oil.n⟧' : '⟦oil.NA⟧'), left) : M.sOil(F(en ? '⟦oil.n⟧' : '⟦oil.NA⟧'), left));
      }
    }
    if (mk.f < 0) {
      items.push(M.fMinus(F(en ? '⟦ora.the⟧' : '⟦ora.ANA⟧')));
      var keep = [], tags = [], amts = [], chg = [], add2 = [], kd = [];
      e.rows.forEach(function (r, i) { if (e.tags[i] === 'ora') return; keep.push(r); tags.push(e.tags[i]); amts.push(e.amts[i]); chg.push(e.chg[i]); add2.push(e.mkAdd[i]); kd.push(e.kinds[i]); });
      e.rows = keep; e.tags = tags; e.amts = amts; e.chg = chg; e.mkAdd = add2; e.kinds = kd;
      ol.items = ol.items.filter(function (x, i) { return fruitSteps.indexOf(i) < 0; });
    }
    if (mk.f > 0) {
      var more = moreOf(F(en ? '⟦ora.one⟧' : '⟦ora.oneA⟧'), lang), io2 = ri('ora'), per = parseInt(plain(F(en ? '⟦ora.cnt⟧' : '⟦ora.cntA⟧')), 10) || 1;
      var og = io2 >= 0 && e.amts[io2] === 1 ? +((/(\d+)/.exec(plain(e.rows[io2][gc] || '')) || [0, 0])[1]) : 0;
      var fw = io2 >= 0 ? plain(e.rows[io2][hc] || '') : '';
      if (io2 >= 0 && e.amts[io2] === 1 && bumpRow(io2, per, og)) { e.mkAdd[io2] += 1; items.push(M.cnt(F(en ? '⟦ora.N⟧' : '⟦ora.NA⟧'), plain(e.rows[io2][hc]), fw)); }
      else { push(en ? [F('⟦ora.N⟧'), B(F('⟦ora.NA⟧')), F('⟦ora.cnt⟧'), F('⟦ora.gw⟧')] : [F('⟦ora.NA⟧'), F('⟦ora.cntA⟧'), F('⟦ora.gwA⟧')], 'ora', 1, 'x-ora'); items.push(M.fPlus(more)); }
      ol.items.push(M.sFruit(more));
    }
    if (mk.t) {
      // the tomato, or what is in its place this week (a pepper, a carrot)
      var tg = gramsOf('tom', subs.tom, ING.tom.pcg), tn = F(en ? '⟦tom.the⟧' : '⟦tom.oneA⟧'), it2 = -1;
      // the line that can take it: one tomato (or what is in its place)
      for (var q2 = 0; q2 < e.rows.length; q2++) if (e.tags[q2] === 'tom' && e.amts[q2] === ING.tom.pcg && plain(e.rows[q2][hc]) === '1') { it2 = q2; break; }
      if (it2 >= 0 && bumpRow(it2, 1, tg)) { e.mkAdd[it2] += tg; items.push(M.cnt(F(en ? '⟦tom.N⟧' : '⟦tom.NA⟧'), '2', '1')); }
      else { push(en ? [F('⟦tom.N⟧'), B(F('⟦tom.oneA⟧')), '1', tg + ' g'] : [tn, '1', tg + ' جرام'], 'tom', ING.tom.pcg, 'x-tom'); items.push(M.tom(tn)); }
      ol.items.push(M.sTom(tn, tg));
    }
    if (mk.y) {
      var bag = F(en ? '⟦yog.bag⟧' : '⟦yog.bagA⟧');
      push(en ? [F('⟦yog.N⟧'), B(F('⟦yog.NA⟧')), F('⟦yog.cup⟧'), F('⟦yog.#150⟧') + ' g'] : [F('⟦yog.NA⟧'), F('⟦yog.cupA⟧'), F('⟦yog.#150⟧') + ' جرام'], 'yog', 150, 'x-yog');
      items.push(M.yog(bag)); ol.items.push(M.sYog(bag));
    }
    if (mk.a) {
      // the nuts in use (almonds, or what replaces them): 10 g more a step
      var ia = e.kinds.indexOf('alm'), an = F(en ? '⟦alm.n⟧' : '⟦alm.nA⟧');
      if (ia >= 0) {
        var ra = e.rows[ia], gc = en ? 3 : 2, was = +((/(\d+)/.exec(plain(ra[gc] || '')) || [0, 0])[1]), tot = was + mk.a * 10, nt = countOf('alm', subs.alm, tot, lang);
        e.mkAdd[ia] = mk.a * 10;
        ra[gc] = tot + (en ? ' g' : ' جرام'); ra[gc - 1] = nt;
        items.push(M.amt(F(en ? '⟦alm.N⟧' : '⟦alm.NA⟧'), tot, was, nt)); ol.items.push(M.sAlmMore(tot, nt, was, an));
      } else {
        var ga = mk.a * 10, na = countOf('alm', subs.alm, ga, lang);
        push(en ? [F('⟦alm.N⟧'), B(F('⟦alm.NA⟧')), na, ga + ' g'] : [F('⟦alm.NA⟧'), na, ga + ' جرام'], null, null, 'x-alm');
        items.push(M.alm(ga, na, an)); ol.items.push(M.sAlm(ga, na, an));
      }
    }
    if (mk.e) {
      // the extra egg is boiled with the others when you wake up (the wake-up card says how many go in)
      var ie = -1;
      for (var q = 0; q < e.rows.length; q++) if ((en ? /^Eggs?\b/ : /^بيض/).test(plain(e.rows[q][0]))) { ie = q; break; }
      var n0 = ie >= 0 ? parseInt(plain(e.rows[ie][en ? 2 : 1]), 10) || 1 : 1;
      if (ie >= 0 && bumpRow(ie, 1, 50)) {
        // one egg becomes eggs: "Egg, from the egg boiler" -> "Eggs, ..."
        var er = e.rows[ie], arP = function (s) { return String(s).replace('بيضة مسلوقة', 'بيض مسلوق').replace(/^(<[^>]+>)?بيضة/, '$1بيض'); };
        if (en) { er[0] = String(er[0]).replace(/^Egg\b(?!s)/, 'Eggs'); er[1] = arP(er[1]); } else er[0] = arP(er[0]);
        items.push(M.cnt(en ? 'Eggs' : 'بيض', String(n0 + 1), String(n0)));
      } else { push(en ? ['Egg', B('بيضة مسلوقة'), '1', 'about 50 g without the shell'] : ['بيضة مسلوقة', '1', 'حوالي 50 جرام من غير القشر'], null, null, 'x-egg'); items.push(M.egg); }
      first.push(M.sEgg(n0 + 1));
    }
    if (mk.k) {
      var it = ri('tun');
      if (it >= 0) {
        var rt = e.rows[it], gtx = rt[rt.length - 1], ta = e.amts[it];
        var cans = function (h) { return en ? (h === '1 can' ? '2 cans' : null) : (h === 'علبة' ? 'علبتين' : null); };
        // (Dec 24) the can in use: its own drained weight and its own name (canned sardines in place of the tuna)
        var tg = typeof ta === 'number' ? gramsOf('tun', subs.tun, ta) : 0, tn = F(en ? '⟦tun.n⟧' : '⟦tun.n0A⟧');
        if (typeof ta === 'number' && bumpRow(it, 0, tg, cans)) { e.mkAdd[it] += tg; items.push(M.cnt(F(en ? '⟦tun.N⟧' : '⟦tun.NA⟧'), en ? '2 cans' : 'علبتين', en ? '1 can' : 'علبة')); }
        else { push(en ? [F('⟦tun.N⟧'), B(F('⟦tun.NA⟧')), '1 can', gtx] : [F('⟦tun.NA⟧'), 'علبة', gtx], 'tun', ta, 'x-tun'); items.push(M.tun(tn)); }
        first.push(M.sTun(tn, F('⟦tun.allA⟧')));
      }
    }
    if (first.length) ol.items = first.concat(ol.items);
    var dk = Math.round(mk.kcal || 0);
    if (dk && b.kcal) {
      var m = /^(\d+)/.exec(b.kcal);
      if (m) b.kcal = b.kcal.replace(m[1], String(+m[1] + dk));
    }
    b.mk = { items: items, kcal: dk };
    return b;
  }
  // which home cards can change: breakfast Sunday to Thursday, and lunch and dinner on the home days before the beach
  function mkLever(d, bi, wide) {
    var s = slotOf(d, bi);
    if (s === 'B') return d <= 4 ? 'B' : null;
    if ((s === 'L' || s === 'D') && (d === 0 || d === 2 || d === 4 || (wide && d === 6))) return s;
    return null;
  }
  // the whole week's changes on the shopping list: {qar: g, ray: g, yog: cups, tom: n, ora: servings, alm: g, egg: n, tun: cans}
  // subs (Dec 24): the week's replacements, for the size of the cup that stands in for the qareesh
  function mkExtras(byMeal, subs) {
    var x = { qar: 0, ray: 0, yog: 0, tom: 0, ora: 0, alm: 0, egg: 0, tun: 0 }, any = false;
    Object.keys(byMeal || {}).forEach(function (id) {
      var o = byMeal[id];
      x.qar += (o.q || 0) * 25 + (o.Q || 0) * (qStep(subs) || GCUP); x.ray += (o.r || 0) * 50; x.yog += o.y || 0; x.tom += o.t || 0; x.ora += o.f || 0; x.alm += (o.a || 0) * 10;
      x.egg += o.e || 0; x.tun += o.k || 0;
    });
    Object.keys(x).forEach(function (k) { if (x[k]) any = true; });
    return any ? x : null;
  }

  // swap partners for a meal: other days in the slot with a different recipe
  function partners(slot, d, arr) {
    var r = recipeAt(slot, d, arr), out = [];
    if (!SW.def[slot][d]) return out;
    HOME[slot].forEach(function (e) { if (e !== d && recipeAt(slot, e, arr) !== r) out.push(e); });
    return out;
  }
  function swapArr(arr, slot, a, b) {
    var o = { B: arr.B.slice(), L: arr.L.slice(), D: arr.D.slice() }, t = o[slot][a];
    o[slot][a] = o[slot][b]; o[slot][b] = t;
    return o;
  }
  function recipeInfo(lang, slot, d, arr) { // title + kcal of the meal that day, for lists
    var b = oneFish(slotBlock(lang, slot, d, arr, swCtx(arr, {})), lang, {});
    return { title: fill(b.title, lang, {}, {}), kcal: b.kcal, recipe: b.recipe };
  }

  return {
    init: init, fill: fill, resolve: resolve, altOf: altOf, scaled: scaled, factor: factor, dayBlock: dayBlock, beforeBlock: beforeBlock,
    listGroups: listGroups, listIntro: listIntro, defaultArr: defaultArr, normArr: normArr, recipeAt: recipeAt, partners: partners,
    swapArr: swapArr, swCtx: swCtx, slotOf: slotOf, altSlot: altSlot, recipeInfo: recipeInfo, daysOf: daysOf, HOME: HOME,
    POSS: POSS, DAY_EN: DAY_EN, DAY_AR: DAY_AR, cups: cups, isGreek: isGreek, ING: function () { return ING; }, needsOf: needsOf, BUY: BUY,
    nutOf: nutOf, leversOf: leversOf, balanceWeek: balanceWeek, solveMk: solveMk, nzero: nzero, mkLever: mkLever, mkExtras: mkExtras,
    altDef: altDef, altList: altList, altSubs: altSubs, freshen: freshen, measure: measure, countOf: countOf, glass: glass, tbsp: tbsp, partsOfKind: partsOfKind,
    plusRaw: plusRaw, topUp: topUp
  };
})();
if (typeof module !== 'undefined') module.exports = ENG;
