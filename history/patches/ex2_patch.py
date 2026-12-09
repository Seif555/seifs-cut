"""Dec 3, second pass: a workout nobody marked counts as DONE (he assumes it; only "didn't do it" needs saying).

- The numbers going up count unmarked workouts as done.
- The Plan's card becomes "Yesterday's workouts": yesterday's unmarked workouts, counted as done, with Partly done and
  Didn't do it to take it back the next day.
- Progress shows an unmarked past workout as done (a lighter tick), counts it, and says so; a past day's card says
  "Counted as done".

Usage: python3 ex2_patch.py IN.html OUT.html  (site, offline file and artifact page; every old snippet occurs once)
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

rep('css',
    """.ex-c.is-sel { outline: 2px solid var(--accent); outline-offset: 2px; }""",
    """.ex-c.is-sel { outline: 2px solid var(--accent); outline-offset: 2px; }
/* not marked on a past day: counted as done, a lighter tick than one marked */
.ex-c.is-auto { color: var(--accent); border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); background: color-mix(in srgb, var(--accent) 10%, var(--surface)); }
.k .dn.auto { background: transparent; border: 1px dashed color-mix(in srgb, var(--accent) 60%, transparent); }
.ex-pick .note { margin: 0; }""")

rep('choice',
    """  function exChoiceHtml(k, kind, where) {
    var t = T_(), st = exSt(k, kind), dis = decided ? '' : ' disabled';""",
    """  // a past day of the plan, not off it: a workout there that nobody marked counts as done (as everywhere on the page)
  function exAuto(k) { return k < ymd(clock().day) && !!(state && state.start) && k >= state.start && !offOn(k); }
  function exChoiceHtml(k, kind, where, noDone) {
    var t = T_(), st = exSt(k, kind), dis = decided ? '' : ' disabled';""")
rep('choice-btns',
    """    var h = '<div class="card-tools">' + btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b') + btn('ex-part', st === 'part', ICON_PART, t.exPartBtn, 'ex-p') + btn('ex-no', st === 'no', ICON_X, t.exNoBtn, 'ex-n') + '</div>';""",
    """    var h = '<div class="card-tools">' + (noDone ? '' : btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b')) + btn('ex-part', st === 'part', ICON_PART, t.exPartBtn, 'ex-p') + btn('ex-no', st === 'no', ICON_X, t.exNoBtn, 'ex-n') + '</div>';
    if (where === 'pick' && !st && exAuto(k)) h += '<p class="note">' + esc(t.exAutoNote) + '</p>';""")

rep('catchup',
    """  // Workouts of the last 7 days (not today: its own card) that went by without a mark. One marked here stays on the card,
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
    }""",
    """  // Yesterday's workouts that weren't marked count as done; this card is where a "didn't do it" (or "only part of it")
  // forgotten last night is said the next day. One changed here stays on the card, showing what was picked, until the
  // page is opened again.
  var catchKeep = {};
  function catchMark(b) { if (b.getAttribute('data-in') === 'cu') catchKeep[b.getAttribute('data-date') + '|' + b.getAttribute('data-kind')] = 1; }
  function catchUpHtml() {
    if (!state || !state.start || navWk || notStartedYet()) return '';
    var t = T_(), d = addDays(clock().day, -1), k = ymd(d), lis = '';
    if (k >= state.start && !offOn(k)) {
      dayKinds(d.getDay()).forEach(function (kind) {
        if (exSt(k, kind) && !catchKeep[k + '|' + kind]) return;
        lis += '<li><span class="cu-l">' + esc(exPickLbl(k, kind)) + '</span>' + exChoiceHtml(k, kind, 'cu', true) + '</li>';
      });
    }""")

rep('grid-st',
    """        var est = exSt(k, kind), on = est === 'done' || est === 'part';""",
    """        var est = exSt(k, kind), auto = !est && exAuto(k), on = est === 'done' || est === 'part' || auto;""")
rep('grid-btn',
    """(isSel ? ' is-sel' : '') + (est === 'no' ? ' is-no' : est === 'part' ? ' is-part' : '') + '" data-act="ex-cyc" data-date="' + k + '" data-kind="' + kind + '" data-st="' + est + '" aria-expanded="' + isSel + '" aria-pressed="' + (est === 'part' ? 'mixed' : on) + '" aria-label="' +
          esc(t.exAria(kind === 'b' ? t.exBike : t.exStr, fmtDate(date), est, est === 'part' ? exWhyText(exPart(k, kind)) : '')) + '"'""",
    """(isSel ? ' is-sel' : '') + (auto ? ' is-auto' : '') + (est === 'no' ? ' is-no' : est === 'part' ? ' is-part' : '') + '" data-act="ex-cyc" data-date="' + k + '" data-kind="' + kind + '" data-st="' + (auto ? 'auto' : est) + '" aria-expanded="' + isSel + '" aria-pressed="' + (est === 'part' ? 'mixed' : est === 'done') + '" aria-label="' +
          esc(t.exAria(kind === 'b' ? t.exBike : t.exStr, fmtDate(date), auto ? 'auto' : est, est === 'part' ? exWhyText(exPart(k, kind)) : '')) + '"'""")
rep('older-weeks',
    """      for (var j = 0; j < 7; j++) { var v = exGet(ymd(addDays(W, j))); if (v.indexOf('b') >= 0) nb++; if (v.indexOf('s') >= 0) ns++; }""",
    """      for (var j = 0; j < 7; j++) {
        var dj = addDays(W, j), kj = ymd(dj);
        dayKinds(dj.getDay()).forEach(function (kind) { var sj = exSt(kj, kind); if (sj === 'done' || sj === 'part' || (!sj && exAuto(kj))) { if (kind === 'b') nb++; else ns++; } });
      }""")

rep('card-chip',
    """      else if (no) sum = sum.replace('<span class="cat">', '<span class="dn no">' + ICON_X + esc(t.exNoT) + '</span><span class="cat">');""",
    """      else if (no) sum = sum.replace('<span class="cat">', '<span class="dn no">' + ICON_X + esc(t.exNoT) + '</span><span class="cat">');
      else if (ctx.past && exAuto(dk)) sum = sum.replace('<span class="cat">', '<span class="dn auto">' + ICON_CHECK + esc(t.exAutoT) + '</span><span class="cat">');""")

rep('train',
    """  // is over moves them up one week only when more than half of its sessions of that kind were done (partly done counts as
  // half; not marked counts as not done). Two weeks or more in a row without a single session bring them back down, one""",
    """  // is over moves them up one week only when more than half of its sessions of that kind were done (partly done counts as
  // half; one not marked counts as done, as everywhere on the page). Two weeks or more in a row without a single session
  // bring them back down, one""")
rep('train-count',
    """        done += st === 'done' ? 1 : st === 'part' ? 0.5 : 0;""",
    """        done += st === 'no' ? 0 : st === 'part' ? 0.5 : 1;""")

# words
rep('en-aria',
    """: st === 'part' ? 'partly done' + (why ? ' (' + why + ')' : '') : 'not marked'); },""",
    """: st === 'part' ? 'partly done' + (why ? ' (' + why + ')' : '') : st === 'auto' ? 'not marked, counted as done' : 'not marked'); },""")
rep('ar-aria',
    """: st === 'part' ? 'اتعمل جزء منه' + (why ? ' (' + why + ')' : '') : 'مش متعلّم'); },""",
    """: st === 'part' ? 'اتعمل جزء منه' + (why ? ' (' + why + ')' : '') : st === 'auto' ? 'مش متعلّم، متحسوب إنه اتعمل' : 'مش متعلّم'); },""")
rep('en-empty',
    """      wkEmpty: function (days) { return 'Nothing marked on ' + days + '. Tap a box to fill in a workout; meals are marked on their own cards in the Plan.'; },""",
    """      wkEmpty: function (days) { return 'Nothing marked on ' + days + ', so the workouts count as done. Tap a box to change one; meals are marked on their own cards in the Plan.'; },
      exAutoNote: 'Not marked, so it counts as done.', exAutoT: 'Counted as done',""")
rep('ar-empty',
    """      wkEmpty: function (days) { return 'مفيش حاجة متعلّمة يوم ' + days + '. دوس على المربع عشان تعلّم تمرين؛ والأكل بيتعلّم في كروته في الخطة.'; },""",
    """      wkEmpty: function (days) { return 'مفيش حاجة متعلّمة يوم ' + days + '، فالتمارين متحسوبة إنها اتعملت. دوس على المربع عشان تغيّر واحد؛ والأكل بيتعلّم في كروته في الخطة.'; },
      exAutoNote: 'مش متعلّم، فمتحسوب إنه اتعمل.', exAutoT: 'متحسوب إنه اتعمل',""")
rep('en-cu',
    """      cuH: 'Not marked yet', cuSub: 'These workouts went by without a mark. Tap what happened.',""",
    """      cuH: "Yesterday's workouts", cuSub: "Not marked, so they count as done. Didn't do one, or only part of it? Change it here.",""")
rep('ar-cu',
    """      cuH: 'لسه ماعلّمتش عليهم', cuSub: 'التمارين دي عدّت من غير علامة. دوس على اللي حصل.',""",
    """      cuH: 'تمارين امبارح', cuSub: 'مش متعلّمة، فمتحسوبة إنها اتعملت. معملتش واحد، أو عملت جزء منه بس؟ غيّره من هنا.',""")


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
