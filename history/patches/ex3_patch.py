"""Dec 3, late: the workouts get harder by the sessions actually done, one at a time, for the bike and the strength circuit
separately; every week of the plan can be changed on Progress.

- The bike moves up a week for every 7 rides done (a week of rides), the strength circuit for every 3 circuits (a week of
  them), counted day by day: yesterday's ride counts today, and a plan week that went by without them moves nothing.
  One done in part counts as half; one not marked counts as done (his rule); days off the plan add nothing. Two weeks or
  more without a single one bring that workout back down, one week for each full week of the break after the first,
  never below week 1. Each stops at the last week that changes anything (bike 8, strength 5), so a break always brings
  back numbers that are really easier.
- The workout's card says how many more to the next week's numbers; Progress says where each one stands.
- Earlier weeks on Progress open to their boxes, so week 1 can be marked too.

Usage: python3 ex3_patch.py IN.html OUT.html  (site, offline file and artifact page; every old snippet occurs once)
"""
import sys

P = []
def rep(name, old, new):
    P.append(('rep', name, old, new, None))
def span(name, start, end, new):
    """h[start:end] -> new; both markers once, start included, end kept"""
    P.append(('span', name, start, end, new))


span('train-core',
     """  // Dec 3: the bike's and the strength circuit's numbers go by the workouts done, not by the calendar. A plan week that""",
     """  // ---------- today's numbers only: the week tables""",
     """  // Dec 3 (late): the bike's and the strength circuit's numbers go by the sessions of that kind done, one at a time, not
  // by the calendar: every 7 rides (a week of the bike) or 3 strength circuits (a week of them) move them up a week, so a
  // ride done yesterday already counts today. One done in part counts as half; one not marked counts as done, as
  // everywhere on the page (days still ahead too: a day ahead shows the numbers it will have if every workout until then
  // happens); days off the plan add nothing. Two weeks or more without a single one (days off the plan included) bring
  // them back down, one week for each full week of the break after the first (4 weeks off: 3 weeks back), never below
  // week 1. They stop at the last week that changes anything (the bike's hard minutes come in week 8, the strength
  // circuit's harder versions in week 5), so a break always brings back numbers that are really easier.
  var trainMemo = null, TRAIN_TOP = { b: 8, s: 5 };
  function trainPer(kind) { var n = 0; for (var d = 0; d < 7; d++) if (dayKinds(d).indexOf(kind) >= 0) n++; return n || 1; }
  function trainInfo(kind, dateK) {
    if (!state || !state.start || !dateK) return null;
    var sig = JSON.stringify([state.start, state.ex || {}, state.exP || {}, state.off || {}]), key = kind + '|' + dateK;
    if (!trainMemo || trainMemo.sig !== sig) trainMemo = { sig: sig, v: {} };
    if (trainMemo.v[key]) return trainMemo.v[key];
    var s = parseYmd(state.start), cal = Math.max(1, weekNo(parseYmd(dateK)) || 1), per = trainPer(kind), top = TRAIN_TOP[kind] || 99;
    var got = 0, last = null, d, k, st, c, weeks = [];
    // the days without a session of this kind before day dd, since the last one: two weeks or more take weeks back
    function brk(dd) {
      var g = last ? diffDays(last, dd) - 1 : 0, n = g >= 14 ? Math.floor(g / 7) - 1 : 0, was = Math.floor(got / per);
      if (n > 0) got = Math.max(0, got - n * per);
      return { gap: g, back: was - Math.floor(got / per) };
    }
    for (d = s; (k = ymd(d)) < dateK; d = addDays(d, 1)) {
      if (offOn(k) || dayKinds(d.getDay()).indexOf(kind) < 0) continue;
      st = exSt(k, kind); c = st === 'no' ? 0 : st === 'part' ? 0.5 : 1;
      if (!c) continue;
      brk(d);
      got = Math.min(got + c, (top - 1) * per);
      last = d;
    }
    var now = brk(parseYmd(dateK)), tw = 1 + Math.floor(got / per);
    // each plan week already over, for the weigh-ins (a stall only counts after a week with most of its rides done)
    for (var i = 1; i < cal; i++) {
      var planned = 0, done = 0;
      for (var j = 0; j < 7; j++) {
        var dj = addDays(s, 7 * (i - 1) + j), kj = ymd(dj);
        if (offOn(kj) || dayKinds(dj.getDay()).indexOf(kind) < 0) continue;
        planned++;
        var sj = exSt(kj, kind);
        done += sj === 'no' ? 0 : sj === 'part' ? 0.5 : 1;
      }
      var need = Math.floor(planned / 2) + 1;
      weeks.push({ planned: planned, done: done, need: need, ok: planned > 0 && done >= need });
    }
    return (trainMemo.v[key] = { kind: kind, tw: tw, cal: cal, per: per, got: got, top: tw >= top, more: tw >= top ? 0 : tw * per - got,
      back: now.back, run: Math.floor(now.gap / 7), weeks: weeks, last: weeks.length ? weeks[weeks.length - 1] : null });
  }
  function trainWk(kind, dateK) { var o = trainInfo(kind, dateK); return o ? o.tw : null; }
  // under a workout's "this week" list: how many more to the next week's numbers (and a break that took some back)
  function trainNoteHtml(tr) {
    if (!tr) return '';
    var t = T_(), s = (tr.back ? t.trainBack(tr.back, tr.run, tr.kind) + ' ' : '') + (tr.top ? '' : t.trainRule(tr.kind, tr.per, tr.more, tr.tw + 1));
    return s ? '<p class="note train-note">' + esc(s.trim()) + '</p>' : '';
  }

""")

rep('label',
    """    var wkLbl = function (n) { return tr && tr.tw !== tr.cal ? t.thisWeekT(n, tr.cal) : t.thisWeek(n); };""",
    """    var wkLbl = function (n) { return !tr ? t.thisWeek(n) : tr.top && tr.cal >= tr.tw ? t.thisWeek(tr.cal) : tr.tw !== tr.cal ? t.thisWeekT(n, tr.cal) : t.thisWeek(n); };""")

rep('prog-level',
    """    var h = '<section class="chart-card" aria-labelledby="exH"><div class="chart-h"><h3 id="exH" class="sec-t">' + esc(t.exSecT) + '</h3><span class="note">' + esc(t.exSub) + '</span></div>';
    [[sun, t.exThis], [addDays(sun, -7), t.exLast]].forEach(function (x) {""",
    """    var h = '<section class="chart-card" aria-labelledby="exH"><div class="chart-h"><h3 id="exH" class="sec-t">' + esc(t.exSecT) + '</h3><span class="note">' + esc(t.exSub) + '</span></div>';
    // Dec 3 (late): where the bike and the strength circuit stand today, from the sessions done
    var lv = '';
    ['b', 's'].forEach(function (kind) { var tr = trainInfo(kind, ymd(clock().day)); if (tr) lv += '<li><b>' + esc(kind === 'b' ? t.exBike : t.exStr) + '</b> ' + esc(t.trainNow(tr)) + '</li>'; });
    if (lv) h += '<ul class="train-now">' + lv + '</ul>';
    [[sun, t.exThis], [addDays(sun, -7), t.exLast]].forEach(function (x) {""")

rep('prog-older',
    """    var rows = '';
    for (var n = 2; n <= 9; n++) {
      var W = addDays(sun, -7 * n), nb = 0, ns = 0;
      for (var j = 0; j < 7; j++) {
        var dj = addDays(W, j), kj = ymd(dj);
        dayKinds(dj.getDay()).forEach(function (kind) { var sj = exSt(kj, kind); if (sj === 'done' || sj === 'part' || (!sj && exAuto(kj))) { if (kind === 'b') nb++; else ns++; } });
      }
      if (nb || ns) rows += '<li><span>' + esc(t.weekOf(fmtShort(W))) + '</span><span class="note">' + esc(t.exCount(nb, ns)) + '</span></li>';
    }
    if (rows) h += '<div class="ex-week"><span class="sub">' + esc(t.exEarlier) + '</span><ul class="ex-old">' + rows + '</ul></div>';""",
    """    // Dec 3 (late): the weeks before, each opening to its own boxes, so a workout of any week of the plan can be changed
    var olds = '';
    for (var n = 2; n <= 9; n++) {
      var W = addDays(sun, -7 * n), id = 'exw-' + ymd(W);
      if (!state || !state.start || ymd(addDays(W, 6)) < state.start) break;
      var ow = exWeekHtml(W, t.weekOf(fmtShort(W)));
      olds += '<details class="wt-all ex-oldw" data-open="' + id + '"' + (openSet[id] ? ' open' : '') + '><summary><span>' + esc(t.weekOf(fmtShort(W))) + '</span><span class="note">' + esc(t.exCount(ow.b, ow.s)) + CHEV + '</span></summary>' +
        '<div class="ex-oldb">' + ow.html + weekSlipsHtml(W) + '</div></details>';
    }
    if (olds) h += '<div class="ex-week"><span class="sub">' + esc(t.exEarlier) + '</span><div class="ex-old">' + olds + '</div></div>';""")

rep('css',
    """.ex-old { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.ex-old li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 10px; font-size: 14px; }""",
    """.ex-old { display: grid; gap: 2px; }
.ex-oldw > summary { font-weight: 400; }
.ex-oldw > summary .note { display: inline-flex; align-items: center; gap: 6px; }
.ex-oldb { display: grid; gap: 8px; padding: 6px 0 10px; }
/* Dec 3 (late): where each workout stands, on Progress */
.train-now { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 14px; }
.train-now b { font-weight: 600; }""")

rep('ar-times',
    """function arWeeks(n) { return n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? n + ' أسابيع' : n + ' أسبوع'; }""",
    """function arWeeks(n) { return n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? n + ' أسابيع' : n + ' أسبوع'; }
  // times, halves included: مرة، مرتين، 3 مرات، نص مرة، مرة ونص، مرتين ونص
  function arTimes(x) { var w = Math.floor(x), h = x % 1 ? ' ونص' : ''; return w === 0 ? (h ? 'نص مرة' : '0 مرة') : (w === 1 ? 'مرة' : w === 2 ? 'مرتين' : w <= 10 ? w + ' مرات' : w + ' مرة') + h; }""")

rep('en-rule',
    """      trainRule: function (kind, last) {
        var what = kind === 'b' ? 'rides' : 'strength sessions';
        return 'They go up a week only after a week with more than half of its ' + what + ' done' +
          (last ? ' (last week: ' + halfN(last.done) + ' of ' + last.planned + ')' : '') + '. Two weeks or more without any bring them back down.';
      },
      trainBack: function (n, run, kind) { return 'Brought back ' + n + (n === 1 ? ' week' : ' weeks') + ' after ' + run + ' weeks without ' + (kind === 'b' ? 'a ride.' : 'a strength session.'); },""",
    """      trainRule: function (kind, per, more, next) {
        return 'These go up a week for every ' + per + (kind === 'b' ? ' rides' : ' strength circuits') + ' you do: ' + halfN(more) + ' more to week ' + next + "'s numbers.";
      },
      trainBack: function (n, run, kind) { return 'Brought back ' + n + (n === 1 ? ' week' : ' weeks') + ' after ' + run + ' weeks without ' + (kind === 'b' ? 'a ride.' : 'a strength circuit.'); },
      trainNow: function (tr) {
        var n = tr.more, what = tr.kind === 'b' ? (n > 1 ? 'rides' : 'ride') : (n > 1 ? 'circuits' : 'circuit');
        return 'week ' + tr.tw + "'s numbers" + (tr.back ? ', brought back ' + tr.back + (tr.back === 1 ? ' week' : ' weeks') + ' after ' + tr.run + ' weeks without ' + (tr.kind === 'b' ? 'a ride' : 'a circuit') : '') +
          (tr.top ? ', the last step up.' : '. ' + halfN(n) + ' more ' + what + ' to week ' + (tr.tw + 1) + "'s.");
      },""")

rep('ar-rule',
    """      trainRule: function (kind, last) {
        var what = kind === 'b' ? 'مرات العجلة' : 'مرات تمرين القوة';
        return 'الأرقام دي بتزيد أسبوع بس بعد أسبوع عملت فيه أكتر من نص ' + what +
          (last ? ' (الأسبوع اللي فات: ' + halfN(last.done) + ' من ' + last.planned + ')' : '') + '. وأسبوعين أو أكتر من غير ولا مرة بيرجّعوها لورا.';
      },""",
    """      trainRule: function (kind, per, more, next) {
        return 'الأرقام دي بتزيد أسبوع مع كل ' + per + (kind === 'b' ? ' مرات تركب فيهم العجلة' : ' مرات تعمل فيهم تمرين القوة') + ': فاضل ' + arTimes(more) + ' وتوصل لأرقام الأسبوع ' + next + '.';
      },
      trainNow: function (tr) {
        return 'أرقام الأسبوع ' + tr.tw + (tr.back ? '، رجعت ' + arWeeks(tr.back) + ' لورا بعد ' + arWeeks(tr.run) + ' من غير ' + (tr.kind === 'b' ? 'عجلة' : 'تمرين قوة') : '') +
          (tr.top ? '، وده آخر مستوى.' : '. فاضل ' + arTimes(tr.more) + ' وتوصل لأرقام الأسبوع ' + (tr.tw + 1) + '.');
      },""")


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    bad = []
    for kind, name, a, b, c in P:
        if kind == 'rep':
            n = h.count(a)
            if n != 1:
                bad.append('%s: found %d times' % (name, n)); continue
            h = h.replace(a, b)
        else:
            n1, n2 = h.count(a), h.count(b)
            if n1 != 1 or n2 != 1:
                bad.append('%s: markers found %d / %d times' % (name, n1, n2)); continue
            i = h.index(a); j = h.index(b)
            if j < i:
                bad.append('%s: end before start' % name); continue
            h = h[:i] + c + h[j:]
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad))
        sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('patched %d places -> %s (%d bytes)' % (len(P), dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
