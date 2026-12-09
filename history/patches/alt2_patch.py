"""Dec 3, late: "Another meal" for every meal of the day, with many more meals, and the week adjusting to it.

- Every meal card gets "Another meal": breakfasts, home lunches and dinners, and on office days the snack at the office and
  the dinner at home (when it is cooked that evening).
- 16 new meals (alt2_data.py) on top of the plan's own: shakshuka, an omelette with mushrooms, potatoes with eggs; green
  beans, peas and carrots, okra or zucchini with chicken and rice, kofta with tahini, chicken shawarma, tilapia with rice;
  yogurt with cucumber and eggs, vegetable soup, chicken salad; rayeb, almonds or a qareesh sandwich at the office.
- The list is in the order closest to the plan's meal (calories, protein, fat, fibre, what's in it). A meal that would make
  the week too much of something is left out, with why: more fish meals than the plan's week has, more than 3 cans of
  tuna, red meat more than twice. Meals already eaten count as eaten; a meal marked "didn't follow" doesn't count.
- Its closing lines (water, vitamin D3, "the last food of the day") are the ones of the meal it stands in for; a
  breakfast that cooks its eggs in the pan turns the egg boiler off at wake-up; another snack is what goes in the office
  bag; another office dinner drops "Rice on" before the bike.
- What it gives more or less of is made up in the other meals, this week or next (the make-up, as before).
- The Groceries page lists, for each other meal picked from today on, what to buy for it and what the plan's meal needed
  that it doesn't.

Usage: python3 alt2_patch.py IN.html OUT.html  (site, offline file and artifact page)
"""
import importlib.util, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('alt2_data', os.path.join(HERE, 'alt2_data.py'))
M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)

HEAD_EN = ['Ingredient', M.B('بالمصري'), 'How much', 'Grams']
HEAD_AR = ['المكون', 'الكمية', 'بالجرام']


def kcal_of(D, rows):
    F = D['nut']['foods']; ING = D['ing']; tot = 0.0
    for en, ar, tag, amt in rows:
        name = en[0]
        if name.startswith('Water'): continue      # the rice's water carries the rice tag, as on the plan's cards
        if tag:
            v = F.get(tag) or M.NEW_NUT[tag]
            g = amt / 3 if tag == 'ric' else amt
            tot += v[0] * (g if (ING.get(tag) or {}).get('unit') == 'pc' else g / 100)
        elif name.startswith('Egg'):
            tot += F['egg'][0] * int(en[2])
        elif name.startswith('Onion'):
            tot += F['oni'][0] * int(re.search(r'(\d+)', en[3]).group(1)) / 100
    return int(round(tot / 5.0) * 5)


def build(D, m):
    rows = m['rows']
    k = kcal_of(D, rows)
    out = {}
    for li, lang in enumerate(('en', 'ar')):
        body = []
        if m.get('portion'): body.append({'t': 'p', 'html': m['portion'][li]})
        if m.get('intro'): body.append({'t': 'p', 'html': m['intro'][li]})
        body.append({'t': 'table', 'head': HEAD_EN if lang == 'en' else HEAD_AR,
                     'rows': [r[li] for r in rows], 'tags': [r[2] for r in rows], 'amts': [r[3] for r in rows]})
        body.append({'t': 'ol', 'start': 1, 'items': [s[li] for s in m['steps']]})
        out[lang] = {'when': m['when'][li], 'label': '', 'title': m['title'][li],
                     'arName': M.B(m['title'][1]) if lang == 'en' else '', 'kcal': '%d kcal' % k if lang == 'en' else '%d سعر' % k,
                     'kcalNote': '', 'note': '', 'body': body}
    return out, k


def transform(D):
    for g in M.NEW_ING:
        assert g not in D['ing'] and g not in D['nut']['foods'], g
    D['ing'].update(M.NEW_ING)
    D['nut']['foods'].update(M.NEW_NUT)
    SW = D['sw']
    kc = {}
    for m in M.MEALS:
        assert m['key'] not in SW['blocks']
        SW['blocks'][m['key']], kc[m['key']] = build(D, m)
    def entry(m, slot):
        e = {'id': M.IDS[m['key']], 'block': m['key'], 'mins': m['mins']}
        if m.get('rice'): e['rice'] = True
        if m.get('iw'): e['iw'] = m['iw']
        if slot == 'B': e['eggs'] = m.get('eggs', 0)
        if slot == 'S': e['pack'] = {'en': m['pack'][0], 'ar': m['pack'][1]}
        return e
    AM = SW['altmeals']
    AM['B'] = [{'id': 'O', 'r': 'O'}, {'id': 'Q', 'r': 'Q'}] + [entry(m, 'B') for m in M.MEALS if 'B' in m['slots']]
    AM['L'] = AM['L'] + [entry(m, 'L') for m in M.MEALS if 'L' in m['slots']]
    AM['D'] = AM['D'] + [entry(m, 'D') for m in M.MEALS if 'D' in m['slots']]
    AM['S'] = [entry(m, 'S') for m in M.MEALS if 'S' in m['slots']]
    AM['O'] = [entry(m, 'O') for m in M.MEALS if 'O' in m['slots']] + [{'id': 'CR', 'block': 'crice', 'rice': True, 'mins': 40}]
    for s in AM:
        ids = [a['id'] for a in AM[s]]
        assert len(ids) == len(set(ids)), (s, ids)
        assert all(re.match(r'^[A-Z][A-Z0-9]{0,3}$', i) for i in ids), ids
    # the start-at lines for a work-from-home lunch: a stew (s) and the fish (r)
    SW['intro']['en'].update({
        's0': 'Start at 2:20 PM with the rice, then back to work. At 2:40 PM, the rest; you eat at about 3:20 PM.',
        's4': 'Start at 2:30 PM with the rice, then back to work. At 2:50 PM, the rest; you eat at about 3:30 PM.',
        'r0': 'Start at 2:20 PM with the rice, then back to work. At 3:00 PM, the fish; you eat at about 3:20 PM.',
        'r4': 'Start at 2:30 PM with the rice, then back to work. At 3:10 PM, the fish; you eat at about 3:30 PM.'})
    SW['intro']['ar'].update({
        's0': 'ابدأ الساعة 2:20 الضهر بالرز، وبعدين ارجع لشغلك. الساعة 2:40 الضهر الباقي؛ هتاكل حوالي 3:20 العصر.',
        's4': 'ابدأ الساعة 2:30 الضهر بالرز، وبعدين ارجع لشغلك. الساعة 2:50 الضهر الباقي؛ هتاكل حوالي 3:30 العصر.',
        'r0': 'ابدأ الساعة 2:20 الضهر بالرز، وبعدين ارجع لشغلك. الساعة 3:00 العصر السمك؛ هتاكل حوالي 3:20 العصر.',
        'r4': 'ابدأ الساعة 2:30 الضهر بالرز، وبعدين ارجع لشغلك. الساعة 3:10 العصر السمك؛ هتاكل حوالي 3:30 العصر.'})
    # how much of these the plan's own week has: fish meals, cans of tuna; red meat, twice at most
    fish = tun = 0
    for d, day in enumerate(D['en']['days']):
        for bi, b in enumerate(day['blocks']):
            if D['meta']['days'][d]['blocks'][bi]['cat'] != 'meal': continue
            tags = set()
            for e in b['body']:
                if e['t'] == 'table' and e.get('tags'):
                    for tg in e['tags']:
                        if tg: tags.update(tg.split('+'))
            if tags & {'sar', 'mac', 'tun', 'shr'}: fish += 1
            if 'tun' in tags: tun += 1
    SW['caps'] = {'fish': fish, 'tun': tun, 'red': 2}
    return kc, SW['caps']


CODE = [
    # ---------------------------------------------------------------- engine
    ('eng-altslot',
     """  function slotOf(d, bi) {
    for (var s in SW.block) if (SW.block[s][d] === bi && SW.def[s][d]) return s;
    return null;
  }""",
     """  function slotOf(d, bi) {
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
  }"""),
    ('eng-export',
     """swapArr: swapArr, swCtx: swCtx, slotOf: slotOf,""",
     """swapArr: swapArr, swCtx: swCtx, slotOf: slotOf, altSlot: altSlot,"""),
    ('eng-dayblock-alt',
     """    var subs = opts.subs || {}, A = slot && opts.alt ? altDef(slot, opts.alt) : null;
    if (A) {
      var ab = altBlock(lang, slot, d, arr, opts.store, A);
      b = ab.b; sw = Object.assign({}, ab.c, b.sw);
      if (A.subs) subs = Object.assign({}, subs, altSubs(slot, A.id));
    }""",
     """    var subs = opts.subs || {}, aslot = altSlot(d, bi), A = aslot && opts.alt ? altDef(aslot, opts.alt) : null;
    if (A) {
      var ab = altBlock(lang, aslot, d, arr, opts.store, A, bi);
      b = ab.b; sw = Object.assign({}, ab.c, b.sw);
      if (A.subs) subs = Object.assign({}, subs, altSubs(aslot, A.id));
    }"""),
    ('eng-wake',
     """      if (cat === 'wake') {
        var r = recipeAt('B', d, arr), ne = SW.eggs[r] + (opts.eggPlus || 0);
        firstOl(b).items[0] = SW.egg[lang][String(ne)] || SW.egg[lang][String(SW.eggs[r])];
        if (opts.eggPlus) b.mkWake = MKT[lang].wake(ne);
      }""",
     """      if (cat === 'wake') {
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
      }"""),
    ('eng-office',
     """      else if (d === 6 && bi === 2) b = withBagging(b, lang, opts.perm || arr, 'sat', opts.subs, opts.cookNext);
      else if (d === 4 && bi === 5) b = coolerBlock(b, lang, arr, c, opts.subs || {});
    }""",
     """      // Dec 3: another office dinner cooks its own rice after the bike; another snack is what goes in the office bag
      else if ((d === 1 || d === 3) && bi === 8 && opts.riceAlt) b.hidden = true;
      else if (d === 6 && bi === 2) b = withBagging(b, lang, opts.perm || arr, 'sat', opts.subs, opts.cookNext);
      else if (d === 4 && bi === 5) b = coolerBlock(b, lang, arr, c, opts.subs || {});
      if ((d === 1 || d === 3) && bi === 2 && opts.snackAlt) {
        var SA = altDef('S', opts.snackAlt), bo = firstOl(b);
        if (SA && SA.pack && bo) bo.items = bo.items.map(function (x) { return /^(Pack: ⟦yog\\.bag⟧|جهّز: ⟦yog\\.bagA⟧)/.test(x) ? SA.pack[lang] : x; });
      }
    }"""),
    ('eng-altblock-sig',
     """  function altBlock(lang, slot, d, arr, store, A) {
    var b, c;
    if (A.block) {
      b = clone(SW.blocks[A.block][lang]); c = swCtx(arr, store);
      var orig = D[lang].days[d].blocks[SW.block[slot][d]], own = b.when, ii = introIdx(b), intro = null;""",
     """  function altBlock(lang, slot, d, arr, store, A, bi) {
    var b, c;
    if (A.block) {
      b = clone(SW.blocks[A.block][lang]); c = swCtx(arr, store);
      var orig = D[lang].days[d].blocks[bi != null ? bi : SW.block[slot][d]], own = b.when, ii = introIdx(b), intro = null;"""),
    ('eng-altblock-intro',
     """        intro = A.rice ? SW.intro[lang][d === 4 ? 'c4' : 'c0'] : SW.intro[lang].wfh;""",
     """        intro = A.rice ? SW.intro[lang][(A.iw || 'c') + (d === 4 ? '4' : '0')] : SW.intro[lang].wfh;"""),
    ('eng-altblock-tail',
     """      if (intro && ii >= 0) b.body[ii] = { t: 'p', html: intro };
      b.slot = slot; b.sw = {};""",
     """      if (intro && ii >= 0) b.body[ii] = { t: 'p', html: intro };
      // Dec 3: the closing lines (water, vitamin D3, "the last food of the day") are those of the meal it stands in for,
      // and so is a day off's "fill the water bottle" at breakfast
      var ol = firstOl(b), ool = firstOl(orig);
      if (ol && ool) {
        var TAIL = lang === 'en' ? /^(Water: |Vitamin D3|No bread\\. This is the last food|Nothing else to eat until|That's all the food for today)/
          : /^(المية: |فيتامين د٣|مفيش عيش\\. ده آخر أكل|مفيش أكل تاني لحد|ده كل أكل النهارده)/;
        var HEAD = lang === 'en' ? /^Fill the big water bottle/ : /^املا إزازة المية الكبيرة/;
        ol.items = ool.items.filter(function (x) { return HEAD.test(x); }).concat(ol.items.filter(function (x) { return !TAIL.test(x); }), ool.items.filter(function (x) { return TAIL.test(x); }));
      }
      b.slot = slot; b.sw = {};"""),
    # a new food on the list of what a card needs (bought for that meal: its name and grams)
    ('eng-needs',
     """            out.push({ id: t, n: t === 'mus' || t === 'ora' || t === 'tun' ? n : 1, g: gq ? +gq[1] : 0, frz: frz || t === 'shr' || t === 'mol' });
          }
          return;""",
     """            out.push({ id: t, n: t === 'mus' || t === 'ora' || t === 'tun' ? n : 1, g: gq ? +gq[1] : 0, frz: frz || t === 'shr' || t === 'mol' });
          } else if (ING[t] && ING[t].buy) {
            var gq9 = /(\\d+)\\s*g\\b/.exec(plain(r[3] || ''));
            out.push({ id: t, n: 1, g: gq9 ? +gq9[1] : 0, gen: 1 });
          }
          return;"""),
    # the new foods have no replacements and no "I didn't have it": the meal is made of them
    ('eng-kind',
     """    if (tag) { var tj = tagList(tag).join('+'); return tj === 'tom+cuc' ? 'salad' : tj; }""",
     """    if (tag) { var tl0 = tagList(tag), tj = tl0.join('+'); if (tl0.length === 1 && ING[tl0[0]] && ING[tl0[0]].noSkip) return null; return tj === 'tom+cuc' ? 'salad' : tj; }"""),

    # ---------------------------------------------------------------- the page
    ('ing-rep',
     """      var chg = tb.chg && tb.chg[ri] ? tb.chg[ri] : [], tags = reps ? tg0.filter(function (g) { return !(rc.own && rc.own[g]); }) : [];""",
     """      var chg = tb.chg && tb.chg[ri] ? tb.chg[ri] : [], tags = reps ? tg0.filter(function (g) { return !(rc.own && rc.own[g]) && !(ING[g] && ING[g].noRep); }) : [];"""),
    ('blockat-al',
     """    var al = !meal ? null : altOv !== undefined ? (altOv && ENG.altDef(ENG.slotOf(d, bi), altOv) ? altOv : null) : altAt(k, d, bi, x.arr);""",
     """    var al = !meal ? null : altOv !== undefined ? (altOv && ENG.altDef(ENG.altSlot(d, bi), altOv) ? altOv : null) : altAt(k, d, bi, x.arr);"""),
    ('blockat-opts',
     """      tueAlt: d === 2 && bi === 3 && !!altAt(k, 2, SWD.block.D[2], x.arr) });""",
     """      tueAlt: d === 2 && bi === 3 && !!altAt(k, 2, SWD.block.D[2], x.arr),
      wakeAlt: cat === 'wake' && SWD.block.B[d] != null ? altAt(k, d, SWD.block.B[d], x.arr) : null,
      riceAlt: (d === 1 || d === 3) && bi === 8 && !!altAt(k, d, 6, x.arr),
      snackAlt: (d === 1 || d === 3) && bi === 2 ? altAt(k, d, 4, x.arr) : null });"""),
    ('altraw',
     """    if (!x || !x.id || !(sl = ENG.slotOf(d, bi)) || !ENG.altDef(sl, x.id)) return null;""",
     """    if (!x || !x.id || !(sl = ENG.altSlot(d, bi)) || !ENG.altDef(sl, x.id)) return null;"""),
    ('altchoices',
     """  function altChoices(k, d, bi) {
    var sl = ENG.slotOf(d, bi), arr = arrFor(k), r = sl ? ENG.recipeAt(sl, d, arr) : null, map = ctxFor(k, d, bi, arr).map, seen = {}, out = [];
    if (!sl || (sl !== 'L' && sl !== 'D')) return out;
    seen[stripTags(blockAt('en', k, d, bi, null, '').title)] = 1;
    ENG.altList(sl).forEach(function (A) {
      if (A.r === r && !A.subs) return;
      if (A.r === r && Object.keys(A.subs).every(function (g) { return map[g] === A.subs[g]; })) return;""",
     """  // Dec 3: every meal has others (the office dinner when it is cooked that evening, not the box from the evening before)
  function altAny(k, d, bi) {
    var sl = ENG.altSlot(d, bi);
    if (!sl || (sl === 'O' && cookFor(k)[d === 1 ? 'mon' : 'wed'] === 'ahead')) return false;
    return ENG.altList(sl).length > 0;
  }
  function altChoices(k, d, bi) {
    var sl = ENG.altSlot(d, bi), arr = arrFor(k), r = sl && SWD.def[sl] ? ENG.recipeAt(sl, d, arr) : null, map = ctxFor(k, d, bi, arr).map, seen = {}, out = [];
    if (!altAny(k, d, bi)) return out;
    seen[stripTags(blockAt('en', k, d, bi, null, '').title)] = 1;
    ENG.altList(sl).forEach(function (A) {
      if (A.r && A.r === r && !A.subs) return;
      if (A.r && A.r === r && Object.keys(A.subs).every(function (g) { return map[g] === A.subs[g]; })) return;"""),
    ('altranked',
     """  // can another meal still be picked: until that meal is over
  function altOpen(k, d, bi) {""",
     """  // Dec 3: what a meal is made of that a week can have too much of: fish (more fish meals than the plan's week has),
  // tuna (cans) and red meat
  var GROUP_FISH = { sar: 1, mac: 1, tun: 1, shr: 1, til: 1 }, NOT_FISH = { 'shr.chicken': 1, 'shr.chkbone': 1, 'shr.chkthigh': 1, 'shr.chkleg': 1 };
  function mealGroups(b, map, A) {
    var g = { fish: 0, tun: 0, red: 0 }, subs = Object.assign({}, map || {}, (A && A.subs) || {});
    (b.body || []).forEach(function (e) {
      if (e.t !== 'table' || !e.tags) return;
      e.tags.forEach(function (tg) {
        tagList(tg).forEach(function (t) {
          if (GROUP_FISH[t] && !NOT_FISH[subs[t] ? t + '.' + subs[t] : t]) g.fish = 1;
          if (t === 'tun') g.tun = 1;
          if (t === 'bef') g.red = 1;
        });
      });
    });
    return g;
  }
  // the week's meals as they are (eaten, picked, replaced), without one of them; a meal not followed doesn't count
  function weekGroups(k, skipD, skipBi) {
    var tot = { fish: 0, tun: 0, red: 0 };
    for (var d = 0; d < 7; d++) {
      if (offDay(k, d)) continue;
      var dk = ymd(addDays(parseYmd(k), d));
      META.days[d].blocks.forEach(function (mb, bi) {
        if (mb.cat !== 'meal' || (d === skipD && bi === skipBi) || mealIs(dk, bi) === 2) return;
        var b = blockAt('en', k, d, bi), al = b.alt ? ENG.altDef(ENG.altSlot(d, bi), b.alt) : null, g = mealGroups(b, b._x.map, al);
        tot.fish += g.fish; tot.tun += g.tun; tot.red += g.red;
      });
    }
    return tot;
  }
  function tagSet(b) {
    var o = {};
    (b.body || []).forEach(function (e) { if (e.t === 'table' && e.tags) e.tags.forEach(function (tg) { tagList(tg).forEach(function (t) { if (t !== 'oil' && t !== 'gar') o[t] = 1; }); }); });
    return o;
  }
  // the other meals in the order closest to the plan's (calories, protein, fat, fibre, what's in it), and the ones left
  // out because, with the rest of the week, they would make it too much of something
  function altRanked(k, d, bi) {
    var sl = ENG.altSlot(d, bi), x = ctxFor(k, d, bi), subs = ENG.resolve(x.map), caps = SWD.caps || {}, wk = weekGroups(k, d, bi);
    var plan = blockAt('en', k, d, bi, null, ''), pv = ENG.nutOf(plan, subs), pt = tagSet(plan), ok = [], held = [];
    altChoices(k, d, bi).forEach(function (A) {
      var b = blockAt('en', k, d, bi, null, A.id), g = mealGroups(b, x.map, A), why = [];
      ['fish', 'tun', 'red'].forEach(function (n) { if (g[n] && caps[n] != null && wk[n] + 1 > caps[n]) why.push(n); });
      if (why.length) { held.push({ A: A, why: why }); return; }
      var v = ENG.nutOf(b, Object.assign({}, subs, A.subs ? ENG.altSubs(sl, A.id) : {})), ct = tagSet(b), both = 0, all = {};
      Object.keys(pt).concat(Object.keys(ct)).forEach(function (t) { all[t] = 1; });
      Object.keys(ct).forEach(function (t) { if (pt[t]) both++; });
      var s = Math.abs(v[0] - pv[0]) / Math.max(pv[0], 100) + 1.2 * Math.abs(v[1] - pv[1]) / Math.max(pv[1], 10) +
        0.4 * Math.abs(v[2] - pv[2]) / Math.max(pv[2], 8) + 0.3 * Math.abs(v[3] - pv[3]) / Math.max(pv[3], 4) - 0.5 * both / Math.max(1, Object.keys(all).length);
      ok.push({ A: A, s: s });
    });
    ok.sort(function (a, b) { return a.s - b.s; });
    return { ok: ok.map(function (o) { return o.A; }), held: held, caps: caps };
  }
  // Dec 3: what the other meals picked from today on need: to buy (not on the list), and what the plan's meal needed and
  // they don't
  function altBuyHtml() {
    if (!state || !state.alt) return '';
    var t = T_(), en = prefs.lang === 'en', wk = weekKeys(), ks = [wk.cur, wk.next], items = [];
    Object.keys(state.alt).sort().forEach(function (key) {
      var m = /^(\\d{4}-\\d{2}-\\d{2})\\|(\\d)-(\\d+)$/.exec(key);
      if (!m || ks.indexOf(m[1]) < 0) return;
      var k = m[1], d = +m[2], bi = +m[3], id = altRaw(k, d, bi);
      if (!id || offDay(k, d) || !altOpen(k, d, bi)) return;
      var ex = altExtra(k, d, bi, id), sp = altExtra(k, d, bi, '', altNeedMap(k, d, bi, id)), b = blockAt(prefs.lang, k, d, bi);
      if (!ex.length && !sp.length) return;
      var li = function (x) { return '<li>' + esc(x.name) + (en && x.ar ? ' <bdi class="ar" lang="ar" dir="rtl">' + esc(x.ar) + '</bdi>' : '') + (x.amt ? ' · ' + esc(x.amt) : '') + '</li>'; };
      items.push('<li><b>' + esc(fmtDate(addDays(parseYmd(k), d)) + ' · ' + t.slot[ENG.altSlot(d, bi)]) + ':</b> ' + esc(stripTags(b.title)) +
        (ex.length ? '<p class="note">' + esc(t.altBuyTo) + '</p><ul>' + ex.map(li).join('') + '</ul>' : '') +
        (sp.length ? '<p class="note">' + esc(t.altBuyNo) + '</p><ul>' + sp.map(li).join('') + '</ul>' : '') + '</li>');
    });
    return items.length ? '<section class="chart-card alt-buy" aria-labelledby="abH"><h3 class="sec-t" id="abH">' + esc(t.altBuyH) + '</h3><ul class="ab">' + items.join('') + '</ul></section>' : '';
  }
  // can another meal still be picked: until that meal is over
  function altOpen(k, d, bi) {"""),
    ('altextra-sort',
     """    var A = altNeedMap(k, d, bi, id), P = plan || altNeedMap(k, d, bi, ''), t = T_(), out = [];
    Object.keys(A).sort(function (a, b) { return ENG.BUY[A[a].id].row - ENG.BUY[A[b].id].row; }).forEach(function (nk) {
      var a = A[nk], p = P[nk] || { n: 0, g: 0, m: 0, s: 0 }, id2 = a.id;
      var x = { k: k, id: id2, own: true, map: a.map, alt: a.map[id2] || '', n: 0, g: 0, m: 0, s: 0, pcs: [], frz: false, night: false };""",
     """    var A = altNeedMap(k, d, bi, id), P = plan || altNeedMap(k, d, bi, ''), t = T_(), out = [], en0 = prefs.lang === 'en';
    function row9(nk) { var b9 = ENG.BUY[A[nk].id]; return b9 ? b9.row : 100; }
    Object.keys(A).sort(function (a, b) { return row9(a) - row9(b); }).forEach(function (nk) {
      var a = A[nk], p = P[nk] || { n: 0, g: 0, m: 0, s: 0 }, id2 = a.id;
      var x = { k: k, id: id2, own: true, map: a.map, alt: a.map[id2] || '', n: 0, g: 0, m: 0, s: 0, pcs: [], frz: false, night: false };
      // Dec 3: a food the plan's list never has (green beans, tahini...): its name and grams, and how it is sold
      if (!ENG.BUY[id2]) {
        var gx = a.g - p.g, gi = ING[id2] || {}, pk = gi.buy && (en0 ? gi.buy.pack : gi.buy.packA);
        if (gx > 0 && gi.en) out.push({ name: en0 ? gi.en : gi.ar, ar: en0 ? gi.ar : '', amt: gx + (en0 ? ' g' : ' جرام') + (pk ? (en0 ? ' (sold in ' + pk + ')' : ' (بيتباع ' + pk + ')') : '') });
        return;
      }"""),
    ('mkweek-slot',
     """      if (al) altMeals.push({ d: d, bi: bi, slot: ENG.slotOf(d, bi), id: al });""",
     """      if (al) altMeals.push({ d: d, bi: bi, slot: ENG.altSlot(d, bi), id: al });"""),
    ('card-alt-btn',
     """    var altB = mb.cat === 'meal' && (b.slot === 'L' || b.slot === 'D') && SWD.def[b.slot][ctx.d] && !ctx.old && altOpen(ctx.k, ctx.d, ctx.bi) && (b.alt || altChoices(ctx.k, ctx.d, ctx.bi).length) ?""",
     """    var altB = mb.cat === 'meal' && ENG.altSlot(ctx.d, ctx.bi) && !ctx.old && altOpen(ctx.k, ctx.d, ctx.bi) && (b.alt || altAny(ctx.k, ctx.d, ctx.bi)) ?"""),
    ('sheet-slot',
     """    var t = T_(), lang = prefs.lang, en = lang === 'en', s = sheet, k = s.k, d = s.d, bi = s.bi, slot = ENG.slotOf(d, bi);""",
     """    var t = T_(), lang = prefs.lang, en = lang === 'en', s = sheet, k = s.k, d = s.d, bi = s.bi, slot = ENG.altSlot(d, bi), rk = altRanked(k, d, bi);"""),
    ('sheet-list',
     """    altChoices(k, d, bi).forEach(function (A) {
      var b = blockAt(lang, k, d, bi, null, A.id), bk = parseInt(stripTags(b.kcal || ''), 10) || 0, ex = altExtra(k, d, bi, A.id, P);
      h += opt(A.id, b, stripTags(b.kcal || '') + (bk && pk && bk !== pk ? ' · ' + t.altKcal(bk - pk) : ''), ex.length ? t.altNeeds(altExtraText(ex)) : t.altAllIn);
    });
    return h + '</div><p class="note mk-why">' + esc(t.altLede) + '</p>';""",
     """    rk.ok.forEach(function (A) {
      var b = blockAt(lang, k, d, bi, null, A.id), bk = parseInt(stripTags(b.kcal || ''), 10) || 0, ex = altExtra(k, d, bi, A.id, P);
      h += opt(A.id, b, stripTags(b.kcal || '') + (bk && pk && bk !== pk ? ' · ' + t.altKcal(bk - pk) : ''), ex.length ? t.altNeeds(altExtraText(ex)) : t.altAllIn);
    });
    h += '</div>';
    if (rk.held.length) {
      // one line for each reason: "shrimp, molokhia and rice and tilapia with rice (this week already has 7 fish meals...)"
      var byWhy = {}, order = [];
      rk.held.forEach(function (o) {
        var n = ['tun', 'red', 'fish'].filter(function (x) { return o.why.indexOf(x) >= 0; })[0];
        if (!byWhy[n]) { byWhy[n] = []; order.push(n); }
        byWhy[n].push(stripTags(blockAt(lang, k, d, bi, null, o.A.id).title));
      });
      h += '<p class="note alt-held">' + esc(t.altHeld(order.map(function (n) { return joinList(byWhy[n]) + ' (' + t.altWhy(n, rk.caps[n]) + ')'; }))) + '</p>';
    }
    return h + '<p class="note mk-why">' + esc(t.altLede) + '</p>';"""),
    ('pickalt-slot',
     """    var sl = ENG.slotOf(d, bi), t = T_();""",
     """    var sl = ENG.altSlot(d, bi), t = T_();"""),
    ('click-alt',
     """      if (!YMD.test(awk) || !ENG.slotOf(adw, abi)) return;""",
     """      if (!YMD.test(awk) || !ENG.altSlot(adw, abi)) return;"""),
    ('groc',
     """    var t = T_(), c = clock(), lang = prefs.lang, h = '<h2>' + esc(t.groc) + '</h2>' + buyModeHtml();""",
     """    var t = T_(), c = clock(), lang = prefs.lang, h = '<h2>' + esc(t.groc) + '</h2>' + buyModeHtml() + altBuyHtml();"""),
    ('css',
     """.train-now { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 14px; }""",
     """.train-now { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 14px; }
/* Dec 3: what to buy for the other meals picked */
.alt-buy .ab { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; font-size: 14px; }
.alt-buy .ab ul { margin: 4px 0 0; padding-inline-start: 18px; }
.alt-buy .note { margin: 6px 0 0; }
.alt-held { margin-top: 10px; }"""),
    ('swapb',
     """    var swapB = b.slot && SWD.def[b.slot][ctx.d] && !ctx.past && !b.alt ?""",
     """    var swapB = b.slot && SWD.def[b.slot] && SWD.def[b.slot][ctx.d] && !ctx.past && !b.alt ?"""),
    # the wake-up card's "breakfast can be as soon as the egg is done": not when no egg is boiled
    ('wake-gap',
     """    var g0 = boxOnly ? BOX_GAP[lang] : D[lang].days[d].blocks[bi].gap;""",
     """    var g0 = b.noGap ? null : boxOnly ? BOX_GAP[lang] : D[lang].days[d].blocks[bi].gap;"""),
    # another office dinner cooks its own rice: no "Rice on" card before the bike
    ('rice-shown',
     """    if (d === 6 && bi === 2) return !buyDay();
    return true;""",
     """    if (d === 6 && bi === 2) return !buyDay();
    if ((d === 1 || d === 3) && bi === 8 && altAt(k, d, 6)) return false;
    return true;"""),
    ('en-made', """altMade: 'The difference is made up in your other home meals this week.'""", """altMade: 'The difference is made up in your other meals, later this week or next week.'"""),
    ('ar-made', """altMade: 'الفرق بيتعوّض في باقي أكل البيت الأسبوع ده.'""", """altMade: 'الفرق بيتعوّض في باقي أكلك، بعدها في نفس الأسبوع أو الأسبوع الجاي.'"""),
    # words
    ('en-slot', """      slot: { B: 'breakfast', L: 'lunch', D: 'dinner' },""", """      slot: { B: 'breakfast', L: 'lunch', D: 'dinner', S: 'snack', O: 'dinner' },"""),
    ('ar-slot', """      slot: { B: 'فطار', L: 'غدا', D: 'عشا' },""", """      slot: { B: 'فطار', L: 'غدا', D: 'عشا', S: 'تصبيرة', O: 'عشا' },"""),
    ('en-lede',
     """      altLede: "Just this once. Whatever it gives more or less of than the plan's meal is made up in your other home meals that week. The shopping list stays as the plan has it.",""",
     """      altLede: "Just this once. Whatever it gives more or less of than the plan's meal is made up in your other meals, later this week or next week. What it needs that isn't on your shopping list is on the Groceries page.",
      altHeld: function (list) { return "Not offered this week, so the week doesn't get too much of it: " + list.join('; ') + '. To have it today anyway, swap days instead.'; },
      altWhy: function (n, cap) { return n === 'fish' ? 'this week already has ' + cap + ' fish meals, as many as the plan gives a week' : n === 'tun' ? 'already ' + cap + ' cans of tuna this week' : 'red meat already ' + (cap === 2 ? 'twice' : cap + ' times') + ' this week'; },
      altBuyH: 'For the other meals you picked', altBuyTo: 'Also buy:', altBuyNo: "No need to buy for it, the plan's meal needed it:","""),
    ('ar-lede',
     """      altLede: 'المرة دي بس. أي حاجة فيها أكتر أو أقل من وجبة الخطة بتتعوّض في باقي أكل البيت في نفس الأسبوع. ولستة المشتريات بتفضل زي ما الخطة عاملاها.',""",
     """      altLede: 'المرة دي بس. أي حاجة فيها أكتر أو أقل من وجبة الخطة بتتعوّض في باقي أكلك، بعدها في نفس الأسبوع أو الأسبوع الجاي. واللي محتاجه ومش في لستة المشتريات موجود في صفحة المشتريات.',
      altHeld: function (list) { return 'مش متاحة الأسبوع ده، عشان الأسبوع مياخدش منها أكتر من اللازم: ' + list.join('؛ ') + '. لو عايزها النهارده برضه، بدّل الأيام بدالها.'; },
      altWhy: function (n, cap) { return n === 'fish' ? 'الأسبوع ده فيه ' + cap + ' وجبات سمك، قد اللي الخطة بتديه في الأسبوع' : n === 'tun' ? 'فيه ' + cap + ' علب تونة الأسبوع ده' : 'اللحمة الحمرا اتاكلت ' + (cap === 2 ? 'مرتين' : cap + ' مرات') + ' الأسبوع ده'; },
      altBuyH: 'للوجبات التانية اللي اخترتها', altBuyTo: 'اشتري كمان:', altBuyNo: 'مش محتاج تشتري ليها، ده كان لوجبة الخطة:',"""),
    ('en-keep',
     """      altKeep: "The shopping list doesn't change: the plan's food for this meal is still on it.",""",
     """      altKeep: "It's on the Groceries page too, with what the plan's meal needed that this one doesn't.","""),
    ('ar-keep',
     """      altKeep: 'لستة المشتريات مش بتتغير: أكل وجبة الخطة لسه عليها.',""",
     """      altKeep: 'وهي في صفحة المشتريات كمان، مع اللي كان لوجبة الخطة ومش محتاجه للوجبة دي.',"""),
]


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    m = re.search(r'(<script type="application/json" id="plan-data">)(.*?)(</script>)', h, re.S)
    D = json.loads(m.group(2).replace('<\\/', '</'))
    kc, caps = transform(D)
    js = json.dumps(D, ensure_ascii=False).replace('</', '<\\/')
    h = h[:m.start(2)] + js + h[m.end(2):]
    bad = []
    for name, old, new in CODE:
        n = h.count(old)
        if n != 1:
            bad.append('%s: found %d times' % (name, n)); continue
        h = h.replace(old, new)
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad)); sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('alternatives -> %s (%d bytes); caps %s' % (dst, len(h.encode('utf-8')), caps))
    print('  kcal: ' + ', '.join('%s %d' % (k, v) for k, v in kc.items()))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
