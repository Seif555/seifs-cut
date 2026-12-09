# Dec 4: going back. Any past day's meals can be marked from Progress (the Diet row opens the day's meals), and on the
# cards of this week and last week a line not had, another meal or a replacement can still be changed afterwards. The
# meals already had keep what they had; the difference is made up in the meals still ahead (last week: this week's).
import sys, os

SRC, DST = sys.argv[1], sys.argv[2]
FILES = ['index.html', 'Seifs-Cut-Plan.html', 'seifs-cut-artifact.html']


def patch(h):
    def rep(name, old, new, count=1):
        n = h_[0].count(old)
        if n != count:
            raise SystemExit('%s: found %d, want %d' % (name, n, count))
        h_[0] = h_[0].replace(old, new)

    h_ = [h]

    # ---------- the make-up: a week that is over and changed afterwards is shut ----------
    rep('mkWeek head',
        """  function mkWeek(k, noCarry) {
    var prev = addK(k, -7), carryOn = !noCarry && !!(state && state.mk && state.mk[prev]) && !holdOn(prev), wide = holdOn(k), skips = [], drops = {};
    var sig = mkSig(k) + (carryOn ? mkSig(prev) : '') + (noCarry ? '#' : '');""",
        """  // Dec 4: a week that is over and was changed afterwards is shut: every meal of it keeps what it was shown with
  // (state.mk[k].at is the week's end), and what it still owes, short or over, goes on to the week after it
  var WEEK_END = 10080;
  function mkShut(k) { var a = state && state.mk ? state.mk[k] : null; return !!(a && a.at >= WEEK_END); }
  function mkCarries(prev) { return !!(state && state.mk && state.mk[prev]) && (!holdOn(prev) || mkShut(prev)); }
  function mkWeek(k, noCarry) {
    var prev = addK(k, -7), carryOn = !noCarry && mkCarries(prev), wide = holdOn(k), skips = [], drops = {};
    var sig = mkSig(k) + (carryOn ? mkSig(prev) : '') + (noCarry ? '#' : '');""")
    rep('mkWeek carry',
        """    // what the week before could not make up any more (a change too late in that week) is made up here
    var carry = null;
    if (carryOn) {
      var P = mkWeek(prev, true);
      if (mkLeft(P)) { carry = P.resid; P.alts.forEach(""",
        """    // what the week before could not make up any more (a change too late in that week, or made after it) is made up here
    var carry = null;
    if (carryOn) {
      var P = mkWeek(prev, true), cv = mkCarryV(k);
      if (Math.abs(cv[0]) >= 1 || cv.some(function (x, i) { return i > 0 && x > 1e-6; })) { carry = { need: cv, kcal: cv[0] }; P.alts.forEach(""")
    rep('mkCarryV',
        """  // is something left over that this week's meals could not make up
  function mkLeft(W) {""",
        """  // Dec 4: what week k gets from the week before it (kcal over, then what each nutrient is short), or null. A shut week
  // keeps giving what it gave until it was shut (adj), so only a change made in it afterwards moves what this week makes up.
  function mkCarryV(k) {
    var prev = addK(k, -7);
    if (!mkCarries(prev)) return null;
    var P = mkWeek(prev, true), v = P.resid.need.slice(), adj = mkShut(prev) ? state.mk[prev].adj : null;
    v[0] = P.resid.kcal;
    if (adj) for (var i = 0; i < v.length; i++) v[i] += adj[i] || 0;
    return v;
  }
  // is something left over that this week's meals could not make up
  function mkLeft(W) {""")
    rep('normState mk adj', "b.mk[k] = { at: Math.round(a.at), fx: fx };",
        "b.mk[k] = { at: Math.round(a.at), fx: fx };\n      if (Array.isArray(a.adj) && a.adj.length === DATA.nut.cols.length && a.adj.every(function (x) { return isFinite(x); })) b.mk[k].adj = a.adj.map(Number);")

    rep('anchorMk',
        """  function anchorMk(before, touched) {
    var k = weekKeys().cur, c = clock(), now = c.dow * 1440 + c.m;
    var old = withState(before, function () { return mkWeek(k); });
    if (!(touched && touched.length) && mkSame(old, mkWeek(k))) return;
    var fx = {};
    old.meals.forEach(function (m) {
      if (m.start > now) return;
      var mo = old.byMeal[m.id] || null, v;""",
        """  // tk (Dec 4): the week of the touched meals. A change in last week, made afterwards, shuts it (shutWeek): its meals keep
  // what they had, and the difference goes on to this week's meals still ahead.
  function anchorMk(before, touched, tk) {
    var k = weekKeys().cur, c = clock(), now = c.dow * 1440 + c.m;
    shutWeek(addK(k, -7), before, tk === addK(k, -7) ? touched : null);
    if (tk && tk !== k) touched = null;
    var old = withState(before, function () { return mkWeek(k); }), nw = mkWeek(k);
    if (!(touched && touched.length) && mkSame(old, nw) && JSON.stringify(old.byMeal) === JSON.stringify(nw.byMeal)) return;
    var fx = mkFix(k, old, touched, now);
    if (!state.mk) state.mk = {};
    state.mk[k] = { at: now, fx: fx };
  }
  // Dec 4: last week is over. When a change made now moves what its meals had (a line not had, another meal, a
  // replacement or a day off the plan, marked afterwards), every meal of it keeps what it was shown with (the touched
  // ones: what they have now), and what that leaves short or over is made up in this week's meals still ahead.
  function shutWeek(k, before, touched) {
    var old = withState(before, function () { return mkWeek(k); }), nw = mkWeek(k);
    if (!(touched && touched.length) && mkSame(old, nw) && JSON.stringify(old.byMeal) === JSON.stringify(nw.byMeal)) return;
    var adj = mkShut(k) ? state.mk[k].adj || null : null;
    if (!mkShut(k)) {
      // shut now: what the week after it was getting from it stays as it was, so only this change moves that
      var nx = addK(k, 7), b2 = Object.assign({}, before), r0 = withState(before, function () { return mkCarryV(nx); });
      b2.mk = Object.assign({}, before.mk || {});
      b2.mk[k] = { at: WEEK_END, fx: mkFix(k, old, null, WEEK_END) };
      var r1 = withState(b2, function () { return mkCarryV(nx); }) || [];
      adj = r1.map(function (x, i) { return Math.round(((r0 ? r0[i] : 0) - x) * 100) / 100; });
    }
    var fx = mkFix(k, old, touched, WEEK_END);
    if (!state.mk) state.mk = {};
    state.mk[k] = { at: WEEK_END, fx: fx, adj: adj };
  }
  // what week k's meals that start by upTo keep: what they were shown with (old: the week before the change), or for a
  // touched one what it has now, with the make-up it had
  function mkFix(k, old, touched, upTo) {
    var fx = {};
    old.meals.forEach(function (m) {
      if (m.start > upTo) return;
      var mo = old.byMeal[m.id] || null, v;""")
    rep('anchorMk tail',
        """      fx[m.id] = { v: v.map(function (x) { return Math.round(x * 100) / 100; }), m: mo };
    });
    if (!state.mk) state.mk = {};
    state.mk[k] = { at: now, fx: fx };
  }""",
        """      fx[m.id] = { v: v.map(function (x) { return Math.round(x * 100) / 100; }), m: mo };
    });
    return fx;
  }""")

    # a line not had in a shut week: it is made up this week, so it is not "still short" there
    rep('skipHtml short',
        "var t = T_(), W = mkWeek(b._x.k), F = DATA.nut.cols, sh = W.short.filter(",
        "var t = T_(), W = mkWeek(b._x.k), F = DATA.nut.cols, sh = mkShut(b._x.k) ? [] : W.short.filter(")

    # ---------- the cards of this week and last week: everything can still be changed ----------
    rep('ctx old', "today: isToday, past: past, old: k < weekKeys().cur });", "today: isToday, past: past, old: k < addK(weekKeys().cur, -7) });")
    rep('past note', "esc(k < weekKeys().cur ? t.pastOld : t.pastNote)", "esc(k < addK(weekKeys().cur, -7) ? t.pastOld : t.pastNote)")

    # lines not had: from last week on, and taken back after the day too (before its lights out: "Had it later")
    rep('ing skips', "var skips = !!(rc && rc.meal && tb.kinds && tb.kinds.some(Boolean));",
        "var skips = !!(rc && rc.meal && !rc.old && tb.kinds && tb.kinds.some(Boolean));")
    rep('ing skip btn',
        "(skips && tb.kinds[ri] && !dk ? (sk ? (skipOpen(rc.k, rc.d) ? hadBtn(rc, tb.kinds[ri], p.name) : '') : skipBtn(rc, tb.kinds[ri], p.name, sk)) : '')",
        "(skips && tb.kinds[ri] && !dk ? (sk && skipOpen(rc.k, rc.d) ? hadBtn(rc, tb.kinds[ri], p.name) : skipBtn(rc, tb.kinds[ri], p.name, sk)) : '')")
    rep('skip handler',
        """      var bfS = clone(state), sk = b.getAttribute('data-w'), sd = +b.getAttribute('data-d'), sbi = +b.getAttribute('data-bi'), skey = b.getAttribute('data-key');
""",
        """      var bfS = clone(state), sk = b.getAttribute('data-w'), sd = +b.getAttribute('data-d'), sbi = +b.getAttribute('data-bi'), skey = b.getAttribute('data-key');
      if (!YMD.test(sk || '') || sk < addK(weekKeys().cur, -7)) return;   // Dec 4: too far back to be made up
""")
    rep('skip anchor', "anchorMk(bfS, sk === weekKeys().cur ? [sd + '-' + sbi] : null);", "anchorMk(bfS, [sd + '-' + sbi], sk);")
    # how many other places made it up (a card already had isn't among the changed ones)
    rep('skip toast', "toast(on ? t.skipDone(nm, Math.max(0, res.n - 1)) : t.skipUndone(nm));",
        "toast(on ? t.skipDone(nm, Object.keys(updatedSet).filter(function (u) { return u !== sk + '|' + sd + '|' + sbi; }).length) : t.skipUndone(nm));")

    # replacements: the week of the meal goes with it
    rep('rep anchor',
        "anchorMk(before, scope === 'line' ? (x.line.k === weekKeys().cur ? x.line.cards : null) : x && x.mk && x.k === weekKeys().cur ? [x.d + '-' + x.bi] : null);",
        "anchorMk(before, scope === 'line' ? x.line.cards : x && x.mk ? [x.d + '-' + x.bi] : null, scope === 'line' ? x.line.k : x && x.mk ? x.k : null);")

    # another meal: for any meal from last week on, one already had too
    rep('altCan',
        """  // can another meal still be picked: until that meal is over
  function altOpen(k, d, bi) {""",
        """  // Dec 4: another meal can be picked, or taken back, for any meal from last week on (since the plan began): for one
  // already had, the meals still ahead make up the difference
  function altCan(k, d, bi) {
    if (!YMD.test(k) || k < addK(weekKeys().cur, -7)) return false;
    return !(state && state.start && ymd(addDays(parseYmd(k), d)) < state.start);
  }
  // is that meal still ahead (what another meal needs is still to be bought): until that meal is over
  function altOpen(k, d, bi) {""")
    rep('altB', "ENG.altSlot(ctx.d, ctx.bi) && !ctx.old && altOpen(ctx.k, ctx.d, ctx.bi) && (b.alt || altAny(ctx.k, ctx.d, ctx.bi))",
        "ENG.altSlot(ctx.d, ctx.bi) && !ctx.old && altCan(ctx.k, ctx.d, ctx.bi) && (b.alt || altAny(ctx.k, ctx.d, ctx.bi))")
    rep('alt-x', "if (!ctx.old && altOpen(ctx.k, ctx.d, ctx.bi)) h += '<div class=\"row\"><button type=\"button\" class=\"btn sm\" data-act=\"alt-x\"",
        "if (!ctx.old && altCan(ctx.k, ctx.d, ctx.bi)) h += '<div class=\"row\"><button type=\"button\" class=\"btn sm\" data-act=\"alt-x\"")
    # a meal that is over: nothing to buy for it
    rep('altHtml extras', """    if (!ctx.past) {
      var ex = altExtra(ctx.k, ctx.d, ctx.bi, b.alt);""", """    if (altOpen(ctx.k, ctx.d, ctx.bi)) {
      var ex = altExtra(ctx.k, ctx.d, ctx.bi, b.alt);""")
    rep('pickAlt guard', "if (!YMD.test(k) || !sl || (id && !ENG.altDef(sl, id)) || !altOpen(k, d, bi)) return;",
        "if (!YMD.test(k) || !sl || (id && !ENG.altDef(sl, id)) || !altCan(k, d, bi)) return;")
    rep('pickAlt anchor', "anchorMk(bf, k === weekKeys().cur ? [d + '-' + bi] : null);", "anchorMk(bf, [d + '-' + bi], k);")
    # a meal already had: whatever was eaten can be picked, even past the week's limits (they are for planning)
    rep('altRanked any', "  function altRanked(k, d, bi) {", "  // (any, Dec 4: a meal already had: none is left out, it's what was eaten)\n  function altRanked(k, d, bi, any) {")
    rep('altRanked hold', "if (why.length) { held.push({ A: A, why: why }); return; }", "if (why.length && !any) { held.push({ A: A, why: why }); return; }")
    rep('alt sheet rank', "slot = ENG.altSlot(d, bi), rk = altRanked(k, d, bi);", "slot = ENG.altSlot(d, bi), rk = altRanked(k, d, bi, !altOpen(k, d, bi));")
    rep('alt sheet past',"var cur = altRaw(k, d, bi) || '', plan = blockAt(lang, k, d, bi, null, ''),",
        "var cur = altRaw(k, d, bi) || '', past = !altOpen(k, d, bi), plan = blockAt(lang, k, d, bi, null, ''),")
    rep('alt sheet opt',
        """      var b = blockAt(lang, k, d, bi, null, A.id), bk = parseInt(stripTags(b.kcal || ''), 10) || 0, ex = altExtra(k, d, bi, A.id, P);
      h += opt(A.id, b, stripTags(b.kcal || '') + (bk && pk && bk !== pk ? ' · ' + t.altKcal(bk - pk) : ''), ex.length ? t.altNeeds(altExtraText(ex)) : t.altAllIn);""",
        """      var b = blockAt(lang, k, d, bi, null, A.id), bk = parseInt(stripTags(b.kcal || ''), 10) || 0, ex = past ? [] : altExtra(k, d, bi, A.id, P);
      h += opt(A.id, b, stripTags(b.kcal || '') + (bk && pk && bk !== pk ? ' · ' + t.altKcal(bk - pk) : ''), past ? '' : ex.length ? t.altNeeds(altExtraText(ex)) : t.altAllIn);""")
    rep('alt sheet lede', "return h + '<p class=\"note mk-why\">' + esc(t.altLede) + '</p>';",
        "return h + '<p class=\"note mk-why\">' + esc(past ? t.altLedePast : t.altLede) + '</p>';")

    # ---------- Progress: the Diet row opens a day's meals ----------
    rep('diet row',
        """    // the diet: not quite followed (a tap), or off the plan (set on the day itself)
    h += '<span class="rl">' + esc(t.dietRow) + '</span>';
    for (i = 0; i < 7; i++) {
      var dd = addDays(W, i), dk = ymd(dd), ds = dietIs(dk), mc3 = mealCount(dk), fl = dietFlag(dk);
      if (ds === 'off') { h += '<span class="ex-none ex-off" title="' + esc(t.exOffDay) + '" aria-label="' + esc(t.dietAria(fmtDate(dd), ds)) + '">–</span>'; continue; }
      if (!fl && (mc3.off || mc3.part)) { h += '<span class="ex-c diet-c is-no meal-n' + (dk === todayK ? ' is-today' : '') + '" role="img" aria-label="' + esc(t.dietAriaM(fmtDate(dd), mc3.off, mc3.part)) + '">' + (mc3.off + mc3.part) + '</span>'; continue; }
      h += '<button type="button" class="ex-c diet-c' + (dk === todayK ? ' is-today' : '') + (fl ? ' is-no' : '') + '" data-act="diet" data-k="' + dk + '" aria-pressed="' + fl + '" aria-label="' +
        esc(t.dietAria(fmtDate(dd), fl ? 'part' : ds)) + '"' + (dk > todayK || (st0 && dk < st0) ? ' disabled' : dis) + '>' + ICON_X + '</button>';
    }
    var sel = exPickSel && exPickSel.k >= ymd(W) && exPickSel.k <= ymd(addDays(W, 6)) && exPickSel.k <= todayK ? exPickSel : null;
    if (sel) h += '</div><div class="ex-pick" role="group" aria-label="' + esc(exPickLbl(sel.k, sel.kind)) + '"><span class="log-t">' + esc(exPickLbl(sel.k, sel.kind)) + '</span>' + exChoiceHtml(sel.k, sel.kind, 'pick');""",
        """    // the diet (Dec 4): a day's box opens that day's meals under the grid, each one marked partly followed or not
    // followed, like a workout's box; a day off the plan is set on the day itself
    h += '<span class="rl">' + esc(t.dietRow) + '</span>';
    for (i = 0; i < 7; i++) {
      var dd = addDays(W, i), dk = ymd(dd), ds = dietIs(dk), mc3 = mealCount(dk), fl = dietFlag(dk), nm3 = mc3.off + mc3.part;
      if (ds === 'off') { h += '<span class="ex-none ex-off" title="' + esc(t.exOffDay) + '" aria-label="' + esc(t.dietAria(fmtDate(dd), ds)) + '">–</span>'; continue; }
      var dSel = !!(exPickSel && exPickSel.k === dk && exPickSel.kind === 'd');
      h += '<button type="button" class="ex-c diet-c' + (dk === todayK ? ' is-today' : '') + (dSel ? ' is-sel' : '') + (nm3 ? ' is-no meal-n' : fl ? ' is-no' : '') + '" data-act="ex-cyc" data-date="' + dk + '" data-kind="d" aria-expanded="' + dSel + '" aria-label="' +
        esc(nm3 ? t.dietAriaM(fmtDate(dd), mc3.off, mc3.part) : t.dietAria(fmtDate(dd), fl ? 'part' : ds)) + '"' + (dk > todayK || (st0 && dk < st0) ? ' disabled' : dis) + '>' + (nm3 ? nm3 : ICON_X) + '</button>';
    }
    var sel = exPickSel && exPickSel.k >= ymd(W) && exPickSel.k <= ymd(addDays(W, 6)) && exPickSel.k <= todayK && !(exPickSel.kind === 'd' && (offOn(exPickSel.k) || (st0 && exPickSel.k < st0))) ? exPickSel : null;
    if (sel && sel.kind === 'd') h += '</div>' + dietPickHtml(sel.k);
    else if (sel) h += '</div><div class="ex-pick" role="group" aria-label="' + esc(exPickLbl(sel.k, sel.kind)) + '"><span class="log-t">' + esc(exPickLbl(sel.k, sel.kind)) + '</span>' + exChoiceHtml(sel.k, sel.kind, 'pick');""")
    rep('dietPickHtml',
        """  function exPickLbl(k, kind) { var t = T_(); return fmtDate(parseYmd(k)) + ' · ' + (kind === 'b' ? t.exBike : t.exStr); }""",
        """  function exPickLbl(k, kind) { var t = T_(); return fmtDate(parseYmd(k)) + ' · ' + (kind === 'b' ? t.exBike : t.exStr); }
  // Dec 4: a day's meals under its week's grid on Progress, each one partly followed or not followed (the same marks as on
  // its card), for any day since the plan began; the whole day at once; and the way to that day's cards. (Left open:
  // exWeekHtml closes it.)
  function dietPickHtml(k) {
    var t = T_(), d = parseYmd(k), dow = d.getDay(), W = ymd(sundayOf(d)), dis = decided ? '' : ' disabled', lbl = fmtDate(d) + ' · ' + t.dietRow, rows = '';
    orderOf(dow).forEach(function (bi) {
      var mb = META.days[dow].blocks[bi];
      if (mb.cat !== 'meal' || !blockShown(W, dow, bi)) return;
      var b = blockAt(prefs.lang, W, dow, bi), mv = mealIs(k, bi), nm = mealLbl(k, dow, bi);
      if (b.hidden) return;
      var mbtn = function (v, l) {
        return '<button type="button" class="btn sm meal-b" data-act="meal" data-k="' + k + '" data-bi="' + bi + '" data-v="' + v + '" aria-pressed="' + (mv === v) + '"' + dis + '>' + (v === 2 ? ICON_X : ICON_PART) + '<span>' + esc(l) + '</span></button>';
      };
      rows += '<li><span class="dp-m"><b>' + esc(nm) + '</b> · ' + esc(shortTitle(stripTags(b.title))) + '</span><span class="card-tools" role="group" aria-label="' + esc(nm) + '">' + mbtn(1, t.mealPart) + mbtn(2, t.mealOff) + '</span></li>';
    });
    var fl = dietFlag(k), back = W >= addK(weekKeys().cur, -7);
    return '<div class="ex-pick diet-pick" role="group" aria-label="' + esc(lbl) + '"><span class="log-t">' + esc(lbl) + '</span><ul class="dp-list">' + rows + '</ul>' +
      '<div class="card-tools"><button type="button" class="btn sm meal-b" data-act="diet" data-k="' + k + '" aria-pressed="' + fl + '"' + dis + '>' + ICON_X + '<span>' + esc(t.dayDiet) + '</span></button></div>' +
      '<p class="note">' + esc(t.mealHint) + '</p>' + (back ? '<p class="note">' + esc(t.dpGo) + '</p>' : '') +
      '<div class="row"><button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + k + '">' + esc(t.openDay) + '</button></div>';
  }""")
    rep('ex-cyc focus', "pendingFocus = exPickSel ? '[data-act=\"ex\"][data-in=\"pick\"]' : retSel(b); render();",
        "pendingFocus = exPickSel ? (ckd === 'd' ? '.diet-pick [data-act=\"meal\"]' : '[data-act=\"ex\"][data-in=\"pick\"]') : retSel(b); render();")

    rep('css', """.ex-pick .card-tools { margin: 0; }""", """.ex-pick .card-tools { margin: 0; }
/* Dec 4: a day's meals under the grid on Progress, each marked partly followed or not followed */
.diet-pick .dp-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.diet-pick .dp-list li { display: grid; gap: 6px; }
.diet-pick .dp-m { font-size: 13.5px; line-height: 1.4; }
.diet-pick .dp-m b { font-weight: 600; }
.diet-pick .row { margin: 0; }""")

    # ---------- last week's one-off replacements stay a week more (its meals still show what was had, and can be changed) ----------
    rep('prune subs',
        """    Object.keys(s.sub.wk).forEach(function (k) { if (k < lastSat) delete s.sub.wk[k]; });
    Object.keys(s.sub.meal).forEach(function (k) { if (k.slice(0, 10) < cur) delete s.sub.meal[k]; });""",
        """    // (Dec 4: last week's one-off replacements stay a week more: its meals still show what was had, and can be changed)
    Object.keys(s.sub.wk).forEach(function (k) { if (k < ymd(addDays(sun, -8))) delete s.sub.wk[k]; });
    Object.keys(s.sub.meal).forEach(function (k) { if (k.slice(0, 10) < ymd(addDays(sun, -7))) delete s.sub.meal[k]; });""")
    rep('countOneOff',
        """  function countOneOff() {
    if (!state) return 0;
    var n = 0;
    ['wk', 'meal'].forEach(function (s) { Object.keys(state.sub[s]).forEach(function (k) { n += Object.keys(state.sub[s][k]).length; }); });
    return n;
  }""",
        """  // a one-off replacement still running: from this week's shopping on (last week's are kept as what was had)
  function oneOffLive(s, k) { var w = weekKeys().cur; return s === 'wk' ? k >= addK(w, -1) : k.slice(0, 10) >= w; }
  function countOneOff() {
    if (!state) return 0;
    var n = 0;
    ['wk', 'meal'].forEach(function (s) { Object.keys(state.sub[s]).forEach(function (k) { if (oneOffLive(s, k)) n += Object.keys(state.sub[s][k]).length; }); });
    return n;
  }""")
    rep('reset-oneoff', "      state.sub.wk = {}; state.sub.meal = {};\n      anchorMk(before);",
        "      ['wk', 'meal'].forEach(function (s) { Object.keys(state.sub[s]).forEach(function (k) { if (oneOffLive(s, k)) delete state.sub[s][k]; }); });\n      anchorMk(before);")
    rep('every week scope',
        """      Object.keys(sb.wk).forEach(function (k) { delIn(sb.wk, k, g); });
      Object.keys(sb.meal).forEach(function (k) { delIn(sb.meal, k, g); });""",
        """      Object.keys(sb.wk).forEach(function (k) { if (oneOffLive('wk', k)) delIn(sb.wk, k, g); });
      Object.keys(sb.meal).forEach(function (k) { if (oneOffLive('meal', k) || (x && k === x.mk)) delIn(sb.meal, k, g); });""")

    # ---------- words ----------
    rep('exSub en', "exSub: 'Tap a box to mark it: done, partly done or didn\\u2019t do it. Days off the plan show –.',",
        "exSub: 'Tap a box to mark it: a workout done, partly done or not done, and the diet meal by meal. Days off the plan show –.',")
    rep('exSub ar', "exSub: 'دوس على المربع عشان تعلّم عليه: خلص، اتعمل جزء منه، أو معملتوش. أيام برة الخطة عليها –.',",
        "exSub: 'دوس على المربع عشان تعلّم عليه: التمرين خلص، اتعمل جزء منه، أو معملتوش، والأكل وجبة وجبة. أيام برة الخطة عليها –.',")
    rep('wkEmpty en', "return 'Nothing marked on ' + days + ', so the workouts count as done. Tap a box to change one; meals are marked on their own cards in the Plan.'; },",
        "return 'Nothing marked on ' + days + ', so the workouts count as done. Tap a box to change one; a Diet box opens that day\\u2019s meals.'; },")
    rep('wkEmpty ar', "'، فالتمارين متحسوبة إنها اتعملت. دوس على المربع عشان تغيّر واحد؛ والأكل بيتعلّم في كروته في الخطة.'; },",
        "'، فالتمارين متحسوبة إنها اتعملت. دوس على المربع عشان تغيّر واحد؛ ومربع الأكل بيفتح وجبات اليوم ده.'; },")
    rep('pastNote en', """      pastNote: "This day is over. Tick what you did: the exercise, any line you didn't have, and a replacement you made for a meal.",""",
        """      pastNote: "This day is over, but you can still mark what happened: the exercise, how each meal went, a line you didn't have, another meal or a replacement. Meals you've already had stay as they were; any difference is made up in the meals still ahead.",""")
    rep('pastNote ar', "      pastNote: 'اليوم ده خلص. علّم اللي عملته: التمرين، وأي حاجة ماأكلتهاش، وأي بديل استخدمته في وجبة.',",
        "      pastNote: 'اليوم ده خلص، بس لسه تقدر تعلّم اللي حصل: التمرين، والوجبات مشيت إزاي، وأي حاجة ماأكلتهاش، أو وجبة تانية أو بديل. الوجبات اللي أكلتها خلاص بتفضل زي ما هي؛ وأي فرق بيتعوّض في الوجبات اللي لسه جاية.',")
    rep('pastOld en', """      pastOld: "This day is over. Tick what you did: the exercise, and any line you didn't have.",""",
        """      pastOld: "This day is over, but you can still mark the exercise and how each meal went. It's too far back for anything to be made up, so its meals stay as they are.",""")
    rep('pastOld ar', "      pastOld: 'اليوم ده خلص. علّم اللي عملته: التمرين، وأي حاجة ماأكلتهاش.',",
        "      pastOld: 'اليوم ده خلص، بس لسه تقدر تعلّم التمرين والوجبات مشيت إزاي. فات عليه وقت كتير ومبقاش فيه حاجة تتعوّض، فوجباته بتفضل زي ما هي.',")
    rep('altLedePast en', """      altLede: "Just this once.""", """      altLedePast: "Whatever it gave more or less of than the plan's meal is made up in the meals still ahead, this week or next week. Meals you've had since stay as they were.",
      altLede: "Just this once.""")
    rep('altLedePast ar', "      altLede: 'المرة دي بس.", "      altLedePast: 'أي حاجة كانت فيها أكتر أو أقل من وجبة الخطة بتتعوّض في الوجبات اللي لسه جاية، في نفس الأسبوع أو الأسبوع الجاي. والوجبات اللي أكلتها بعدها بتفضل زي ما هي.',\n      altLede: 'المرة دي بس.")
    rep('dpGo en', """      mealHint: "Partly followed:""", """      dpGo: 'Left part of a meal out, or had another meal? Open the day and change it on its card; the meals still ahead make up the difference.',
      mealHint: "Partly followed:""")
    rep('dpGo ar', "      mealHint: 'نص نص:", "      dpGo: 'سبت حاجة من وجبة، أو أكلت وجبة تانية؟ افتح اليوم وغيّرها في الكارت بتاعها؛ والوجبات اللي لسه جاية بتعوّض الفرق.',\n      mealHint: 'نص نص:")
    return h_[0]


os.makedirs(DST, exist_ok=True)
for f in FILES:
    h = open(os.path.join(SRC, f), encoding='utf-8').read()
    open(os.path.join(DST, f), 'w', encoding='utf-8').write(patch(h))
    print('patched', f)
