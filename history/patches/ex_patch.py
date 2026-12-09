"""Dec 3: workouts.

1. A workout that went by without a mark (he fell asleep) can be marked the next day without hunting for it: the Plan
   lists the last 7 days' unmarked workouts with Done / Partly done / Didn't do it. The boxes on Progress no longer cycle
   done -> partly -> didn't (one tap looked like "it assumed I biked"): a tap opens those three choices for that box.
2. The bike's and the strength circuit's numbers follow the workouts actually done, not the calendar: a week moves them up
   only when more than half of its sessions were done, and two weeks or more without any bring them back down.

Usage: python3 ex_patch.py IN.html OUT.html  (site, offline file and artifact page; every old snippet occurs once)
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

# ---------------------------------------------------------------- CSS
rep('css',
    """.ex-none { justify-self: center; width: 6px; height: 6px; border-radius: 50%; background: var(--line); }""",
    """.ex-none { justify-self: center; width: 6px; height: 6px; border-radius: 50%; background: var(--line); }
/* Dec 3: the box picked on Progress, and its three choices under the grid */
.ex-c.is-sel { outline: 2px solid var(--accent); outline-offset: 2px; }
.ex-pick { display: grid; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); }
.ex-pick .log-t, .catchup .cu-l { font-size: 13px; font-weight: 600; }
.ex-pick .card-tools, .catchup .card-tools { margin: 0; }
/* Dec 3: workouts that went by without a mark, on the Plan */
.catchup li { grid-template-columns: minmax(0, 1fr); gap: 6px; }
.catchup .note { margin: 0; }
.train-note { margin: 6px 0 0; }""")

# ---------------------------------------------------------------- the choices, the catch-up card, the grid's picked box
rep('fns',
    """  function exWeekHtml(W, label) {""",
    """  // Dec 3: Done / Partly done / Didn't do it for one workout, and what fell short when partly done (the same marks as the
  // workout's own card). where: 'cu' (the catch-up card on the Plan) or 'pick' (under the grid on Progress)
  function exChoiceHtml(k, kind, where) {
    var t = T_(), st = exSt(k, kind), dis = decided ? '' : ' disabled';
    function btn(act, on, icon, lbl, cls) {
      return '<button type="button" class="btn sm ' + cls + '" data-act="' + act + '" data-date="' + k + '" data-kind="' + kind + '" data-in="' + where + '" aria-pressed="' + on + '"' + dis + '>' + icon + '<span>' + esc(lbl) + '</span></button>';
    }
    var h = '<div class="card-tools">' + btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b') + btn('ex-part', st === 'part', ICON_PART, t.exPartBtn, 'ex-p') + btn('ex-no', st === 'no', ICON_X, t.exNoBtn, 'ex-n') + '</div>';
    if (st === 'part') {
      var why0 = exPart(k, kind) || [];
      h += '<div class="ex-why"><span class="log-t">' + esc(t.exWhyH) + '</span><div class="card-tools">' + EXWHY[kind].map(function (r) {
        return '<button type="button" class="btn sm ex-w" data-act="ex-why" data-date="' + k + '" data-kind="' + kind + '" data-in="' + where + '" data-r="' + r + '" aria-pressed="' + (why0.indexOf(r) >= 0) + '"' + dis + '>' + ICON_CHECK + '<span>' + esc(t.exWhy[r]) + '</span></button>';
      }).join('') + '</div></div>';
    }
    return h;
  }
  function exPickLbl(k, kind) { var t = T_(); return fmtDate(parseYmd(k)) + ' · ' + (kind === 'b' ? t.exBike : t.exStr); }
  // the box picked on Progress ({k, kind}), whose choices show under its week's grid
  var exPickSel = null;
  // Workouts of the last 7 days (not today: its own card) that went by without a mark. One marked here stays on the card,
  // showing what was picked, until the page is opened again.
  var catchKeep = {};
  function catchMark(b) { if (b.getAttribute('data-in') === 'cu') catchKeep[b.getAttribute('data-date') + '|' + b.getAttribute('data-kind')] = 1; }
  function catchUpHtml() {
    if (!state || !state.start || navWk || notStartedYet()) return '';
    var t = T_(), today = clock().day, lis = '';
    for (var i = 7; i >= 1; i--) {
      var d = addDays(today, -i), k = ymd(d);
      if (k < state.start || offOn(k)) continue;
      dayKinds(d.getDay()).forEach(function (kind) {
        if (exSt(k, kind) && !catchKeep[k + '|' + kind]) return;
        lis += '<li><span class="cu-l">' + esc(exPickLbl(k, kind)) + '</span>' + exChoiceHtml(k, kind, 'cu') + '</li>';
      });
    }
    if (!lis) return '';
    return '<section class="todo catchup" aria-labelledby="cuT"><h3 class="todo-t" id="cuT">' + esc(t.cuH) + '</h3><p class="note">' + esc(t.cuSub) + '</p><ul>' + lis + '</ul></section>';
  }
  function exWeekHtml(W, label) {""")

rep('grid-cell',
    """        h += '<button type="button" class="ex-c' + (k === todayK ? ' is-today' : '') + (est === 'no' ? ' is-no' : est === 'part' ? ' is-part' : '') + '" data-act="ex-cyc" data-date="' + k + '" data-kind="' + kind + '" data-st="' + est + '" aria-pressed="' + (est === 'part' ? 'mixed' : on) + '" aria-label="' +""",
    """        var isSel = !!(exPickSel && exPickSel.k === k && exPickSel.kind === kind);
        h += '<button type="button" class="ex-c' + (k === todayK ? ' is-today' : '') + (isSel ? ' is-sel' : '') + (est === 'no' ? ' is-no' : est === 'part' ? ' is-part' : '') + '" data-act="ex-cyc" data-date="' + k + '" data-kind="' + kind + '" data-st="' + est + '" aria-expanded="' + isSel + '" aria-pressed="' + (est === 'part' ? 'mixed' : on) + '" aria-label="' +""")

rep('grid-panel',
    """    return { html: h + '</div>', b: nb, s: ns };""",
    """    var sel = exPickSel && exPickSel.k >= ymd(W) && exPickSel.k <= ymd(addDays(W, 6)) && exPickSel.k <= todayK ? exPickSel : null;
    if (sel) h += '</div><div class="ex-pick" role="group" aria-label="' + esc(exPickLbl(sel.k, sel.kind)) + '"><span class="log-t">' + esc(exPickLbl(sel.k, sel.kind)) + '</span>' + exChoiceHtml(sel.k, sel.kind, 'pick');
    return { html: h + '</div>', b: nb, s: ns };""")

rep('plan-catchup',
    """    var h = todoHtml() + notesHtml() + buyBannerHtml();""",
    """    var h = todoHtml() + notesHtml() + buyBannerHtml() + catchUpHtml();""")

# handlers: a box on Progress picks it (a second tap closes it); the choices keep their place on the catch-up card
rep('h-ex',
    """    else if (a === 'ex') {
      // the card's "Mark as done": done, or not marked again
      if (!state) state = blankState();""",
    """    else if (a === 'ex') {
      // the card's "Mark as done": done, or not marked again
      if (!state) state = blankState();
      catchMark(b);""")
rep('h-no',
    """    else if (a === 'ex-no') {
      if (!state) state = blankState();""",
    """    else if (a === 'ex-no') {
      if (!state) state = blankState();
      catchMark(b);""")
rep('h-part',
    """      // Nov 27: done, but not all of it (what fell short is ticked under it); again: not marked
      if (!state) state = blankState();""",
    """      // Nov 27: done, but not all of it (what fell short is ticked under it); again: not marked
      if (!state) state = blankState();
      catchMark(b);""")
rep('h-why',
    """    else if (a === 'ex-why') {
      if (!state) state = blankState();""",
    """    else if (a === 'ex-why') {
      if (!state) state = blankState();
      catchMark(b);""")
rep('h-cyc',
    """    else if (a === 'ex-cyc') {
      // a box on Progress: not marked -> done -> partly done -> didn't -> not marked
      if (!state) state = blankState();
      var cst = b.getAttribute('data-st') || '', ck2 = b.getAttribute('data-date'), ckd = b.getAttribute('data-kind');
      var nst = cst === '' ? 'done' : cst === 'done' ? 'part' : cst === 'part' ? 'no' : '';
      exPut(ck2, ckd, nst === 'part' ? 'done' : nst);
      if (nst === 'part') exPartPut(ck2, ckd, []);
      commit(); pendingFocus = retSel(b); render();
    }""",
    """    else if (a === 'ex-cyc') {
      // a box on Progress (Dec 3): opens Done / Partly done / Didn't do it for it under the grid; again: closes them
      var ck2 = b.getAttribute('data-date'), ckd = b.getAttribute('data-kind');
      exPickSel = exPickSel && exPickSel.k === ck2 && exPickSel.kind === ckd ? null : { k: ck2, kind: ckd };
      pendingFocus = exPickSel ? '[data-act="ex"][data-in="pick"]' : retSel(b); render();
    }""")

# ---------------------------------------------------------------- 2. numbers that follow the workouts done
rep('train',
    """  // ---------- today's numbers only: the week tables become "this week" lists; the whole table sits behind "All weeks" ----------""",
    """  // Dec 3: the bike's and the strength circuit's numbers go by the workouts done, not by the calendar. A plan week that
  // is over moves them up one week only when more than half of its sessions of that kind were done (partly done counts as
  // half; not marked counts as not done). Two weeks or more in a row without a single session bring them back down, one
  // week for each of those weeks after the first (4 weeks off: 3 weeks back), never below week 1. A week's numbers come
  // from the weeks already over, so they don't change halfway through it.
  var trainMemo = null;
  function trainInfo(kind, dateK) {
    if (!state || !state.start || !dateK) return null;
    var sig = JSON.stringify([state.start, state.ex || {}, state.exP || {}, state.off || {}]), key = kind + '|' + dateK;
    if (!trainMemo || trainMemo.sig !== sig) trainMemo = { sig: sig, v: {} };
    if (trainMemo.v[key]) return trainMemo.v[key];
    var s = parseYmd(state.start), cal = Math.max(1, weekNo(parseYmd(dateK)) || 1), tw = 1, run = 0, weeks = [];
    for (var i = 1; i < cal; i++) {
      var planned = 0, done = 0;
      for (var j = 0; j < 7; j++) {
        var d = addDays(s, 7 * (i - 1) + j), k = ymd(d);
        if (offOn(k) || dayKinds(d.getDay()).indexOf(kind) < 0) continue;
        planned++;
        var st = exSt(k, kind);
        done += st === 'done' ? 1 : st === 'part' ? 0.5 : 0;
      }
      var need = Math.floor(planned / 2) + 1, ok = planned > 0 && done >= need;
      if (!done) run++;
      else { if (run >= 2) tw = Math.max(1, tw - (run - 1)); run = 0; if (ok) tw++; }
      weeks.push({ planned: planned, done: done, need: need, ok: ok });
    }
    var back = 0;
    if (run >= 2) { back = Math.min(tw - 1, run - 1); tw = Math.max(1, tw - (run - 1)); }
    return (trainMemo.v[key] = { kind: kind, tw: tw, cal: cal, weeks: weeks, run: run, back: back, last: weeks.length ? weeks[weeks.length - 1] : null });
  }
  function trainWk(kind, dateK) { var o = trainInfo(kind, dateK); return o ? o.tw : null; }
  // under a workout's "this week" list, when its numbers aren't the plan week's
  function trainNoteHtml(tr) {
    if (!tr || (tr.tw === tr.cal && !tr.back)) return '';
    var t = T_();
    return '<p class="note train-note">' + esc((tr.back ? t.trainBack(tr.back, tr.run, tr.kind) + ' ' : '') + t.trainRule(tr.kind, tr.last)) + '</p>';
  }
  // ---------- today's numbers only: the week tables become "this week" lists; the whole table sits behind "All weeks" ----------""")

rep('bumps',
    """    var wk = weeklyOf(list);
    for (var i = 1; i < wk.length; i++) { var a = paceAt(wk, i), b = paceAt(wk, i - 1); if (a && a.stalled && b && b.stalled) n++; }""",
    """    var wk = weeklyOf(list), tr = trainInfo('b', ymd(clock().day));
    for (var i = 1; i < wk.length; i++) {
      // Dec 3: a stalled weigh-in only counts when the week before it had most of its rides done: a harder ride is no
      // answer to rides that didn't happen
      var a = paceAt(wk, i), b = paceAt(wk, i - 1), pw = (weekNo(wk[i].d) || 0) - 1, wr = tr && pw >= 1 ? tr.weeks[pw - 1] : null;
      if (a && a.stalled && b && b.stalled && (!tr || (wr && wr.ok))) n++;
    }""")

rep('wt-sig',
    """  function weekTableHtml(tb, how, wk, steps) {
    var t = T_(), w = Math.max(1, wk || 1), li = function (a, b, cls) { return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><b class="tv">' + b + '</b></li>'; }, rows = '';""",
    """  function weekTableHtml(tb, how, wk, steps, tr) {
    var t = T_(), w = Math.max(1, wk || 1), li = function (a, b, cls) { return '<li' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><b class="tv">' + b + '</b></li>'; }, rows = '';
    // Dec 3: the numbers are the week the workouts done have reached (tr), which can be behind the plan week
    var wkLbl = function (n) { return tr && tr.tw !== tr.cal ? t.thisWeekT(n, tr.cal) : t.thisWeek(n); };""")
rep('wt-col',
    """      return '<div><div class="sub">' + esc(t.thisWeek(w)) + '</div><ul class="today-list">' + rows + '</ul>' + allWeeksHtml(tb) + '</div>';""",
    """      return '<div><div class="sub">' + esc(wkLbl(w)) + '</div><ul class="today-list">' + rows + '</ul>' + trainNoteHtml(tr) + allWeeksHtml(tb) + '</div>';""")
rep('wt-row',
    """    return '<div><div class="sub">' + esc(t.thisWeek(bt.week)) + '</div><ul class="today-list">' + rows + '</ul>' + adj + allWeeksHtml(tb) + '</div>';""",
    """    return '<div><div class="sub">' + esc(wkLbl(bt.week)) + '</div><ul class="today-list">' + rows + '</ul>' + trainNoteHtml(tr) + adj + allWeeksHtml(tb) + '</div>';""")
rep('body-call',
    """        else if (k === 'weekcols') h += weekTableHtml(e, 'col', ctx.wk);
        else if (k === 'weekrows') h += weekTableHtml(e, 'row', ctx.wk, allSteps);""",
    """        else if (k === 'weekcols') h += weekTableHtml(e, 'col', ctx.wk, null, ctx.train);
        else if (k === 'weekrows') h += weekTableHtml(e, 'row', ctx.wk, allSteps, ctx.train);""")
rep('card-ctx',
    """  function cardHtml(b, mb, id, flags, ctx) {
    var t = T_();""",
    """  function cardHtml(b, mb, id, flags, ctx) {
    var t = T_();
    // Dec 3: a workout's numbers are the week its kind of workout has reached, not the plan week
    var tr0 = mb.cat === 'exercise' && ctx.dateK ? trainInfo(exKind(ctx.d, ctx.bi), ctx.dateK) : null;
    if (tr0) { var c0 = {}; for (var p0 in ctx) c0[p0] = ctx[p0]; c0.wk = tr0.tw; c0.train = tr0; ctx = c0; }""")
rep('card-body',
    """bodyHtml(b.body, { wk: ctx.wk, shop: ctx.shop,""",
    """bodyHtml(b.body, { wk: ctx.wk, train: ctx.train, shop: ctx.shop,""")
rep('nownext-plan',
    """      flags = nowNext(selDay, c.m, weekNo(c.day));""",
    """      flags = nowNext(selDay, c.m, trainWk('b', ymd(c.day)) || weekNo(c.day));""")
rep('nownext-sig',
    """    var c = clock(), wk = weekNo(c.day), nn = nowNext(c.dow, c.m, wk);""",
    """    var c = clock(), wk = weekNo(c.day), nn = nowNext(c.dow, c.m, trainWk('b', ymd(c.day)) || wk);""")

# ---------------------------------------------------------------- words
rep('en-sub',
    """exSub: 'Tap a box once for done, again for partly done, again for didn\\u2019t, again to clear it (what fell short goes on the workout\\u2019s card). Days off the plan show –.',""",
    """exSub: 'Tap a box to mark it: done, partly done or didn\\u2019t do it. Days off the plan show –.',""")
rep('ar-sub',
    """exSub: 'دوس على المربع مرة يبقى خلص، ومرة كمان يبقى اتعمل جزء منه، ومرة كمان يبقى معملتوش، ومرة كمان يتمسح (إيه اللي نقص بتعلّمه في كارت التمرين). أيام برة الخطة عليها –.',""",
    """exSub: 'دوس على المربع عشان تعلّم عليه: خلص، اتعمل جزء منه، أو معملتوش. أيام برة الخطة عليها –.',""")
rep('en-words',
    """      weekOf: function (d) { return 'Week of ' + d; },""",
    """      weekOf: function (d) { return 'Week of ' + d; },
      cuH: 'Not marked yet', cuSub: 'These workouts went by without a mark. Tap what happened.',
      thisWeekT: function (n, cal) { return 'Week ' + n + "'s numbers (plan week " + cal + ')'; },
      trainRule: function (kind, last) {
        var what = kind === 'b' ? 'rides' : 'strength sessions';
        return 'They go up a week only after a week with more than half of its ' + what + ' done' +
          (last ? ' (last week: ' + halfN(last.done) + ' of ' + last.planned + ')' : '') + '. Two weeks or more without any bring them back down.';
      },
      trainBack: function (n, run, kind) { return 'Brought back ' + n + (n === 1 ? ' week' : ' weeks') + ' after ' + run + ' weeks without ' + (kind === 'b' ? 'a ride.' : 'a strength session.'); },""")
rep('ar-words',
    """      weekOf: function (d) { return 'أسبوع ' + d; },""",
    """      weekOf: function (d) { return 'أسبوع ' + d; },
      cuH: 'لسه ماعلّمتش عليهم', cuSub: 'التمارين دي عدّت من غير علامة. دوس على اللي حصل.',
      thisWeekT: function (n, cal) { return 'أرقام الأسبوع ' + n + ' (أسبوع الخطة ' + cal + ')'; },
      trainRule: function (kind, last) {
        var what = kind === 'b' ? 'مرات العجلة' : 'مرات تمرين القوة';
        return 'الأرقام دي بتزيد أسبوع بس بعد أسبوع عملت فيه أكتر من نص ' + what +
          (last ? ' (الأسبوع اللي فات: ' + halfN(last.done) + ' من ' + last.planned + ')' : '') + '. وأسبوعين أو أكتر من غير ولا مرة بيرجّعوها لورا.';
      },
      trainBack: function (n, run, kind) { return 'رجعت ' + arWeeks(n) + ' لورا بعد ' + arWeeks(run) + ' من غير ' + (kind === 'b' ? 'عجلة.' : 'تمرين قوة.'); },""")
# small number helpers for those words (2.5 -> 2½; Arabic week counts)
rep('helpers',
    """  var ICON_PART = """,
    """  function halfN(x) { return x % 1 ? (Math.floor(x) || '') + '½' : String(x); }
  function arWeeks(n) { return n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? n + ' أسابيع' : n + ' أسبوع'; }
  var ICON_PART = """)


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    bad = []
    for name, old, new in P:
        n = h.count(old)
        if n != 1:
            bad.append('%s: found %d times' % (name, n))
            continue
        h = h.replace(old, new)
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad))
        sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('patched %d places -> %s (%d bytes)' % (len(P), dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
