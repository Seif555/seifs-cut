"""Dec 3, late: no "Yesterday's workouts" card on the Plan.

He leaves a workout unmarked when he did it and goes back himself when he didn't (Progress, or the day's own card), so a
card asking about yesterday every morning is clutter. The card, its words, its styles and its bookkeeping go; marking a
past workout stays where it was (the boxes on Progress, and the day's card when the Plan is taken back to that week).

Usage: python3 cu_patch.py IN.html OUT.html  (site, offline file and artifact page; every old snippet occurs as counted)
"""
import sys

P = []
def rep(name, old, new, n=1):
    P.append((name, old, new, n))

rep('plan-call',
    """    var h = todoHtml() + notesHtml() + buyBannerHtml() + catchUpHtml();""",
    """    var h = todoHtml() + notesHtml() + buyBannerHtml();""")

rep('card',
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
    }
    if (!lis) return '';
    return '<section class="todo catchup" aria-labelledby="cuT"><h3 class="todo-t" id="cuT">' + esc(t.cuH) + '</h3><p class="note">' + esc(t.cuSub) + '</p><ul>' + lis + '</ul></section>';
  }
""",
    "")
rep('marks', """      catchMark(b);\n""", "", 4)

rep('choice-doc',
    """  // workout's own card). where: 'cu' (the catch-up card on the Plan) or 'pick' (under the grid on Progress)""",
    """  // workout's own card). where: 'pick' (under the grid on Progress)""")
rep('choice-sig',
    """  function exChoiceHtml(k, kind, where, noDone) {""",
    """  function exChoiceHtml(k, kind, where) {""")
rep('choice-btn',
    """(noDone ? '' : btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b'))""",
    """btn('ex', st === 'done', ICON_CHECK, t.exDoneT, 'ex-b')""")

rep('en-words', """      cuH: "Yesterday's workouts", cuSub: "Not marked, so they count as done. Didn't do one, or only part of it? Change it here.",\n""", "")
rep('ar-words', """      cuH: 'تمارين امبارح', cuSub: 'مش متعلّمة، فمتحسوبة إنها اتعملت. معملتش واحد، أو عملت جزء منه بس؟ غيّره من هنا.',\n""", "")

rep('css-1', """.ex-pick .log-t, .catchup .cu-l { font-size: 13px; font-weight: 600; }""", """.ex-pick .log-t { font-size: 13px; font-weight: 600; }""")
rep('css-2', """.ex-pick .card-tools, .catchup .card-tools { margin: 0; }""", """.ex-pick .card-tools { margin: 0; }""")
rep('css-3', """/* Dec 3: workouts that went by without a mark, on the Plan */
.catchup li { grid-template-columns: minmax(0, 1fr); gap: 6px; }
.catchup .note { margin: 0; }
""", "")


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    bad = []
    for name, old, new, n in P:
        c = h.count(old)
        if c != n:
            bad.append('%s: found %d times, expected %d' % (name, c, n))
            continue
        h = h.replace(old, new)
    for left in ('catchUpHtml', 'catchMark', 'catchKeep', 'cuH', 'cuSub', '.catchup', 'noDone'):
        if left in h:
            bad.append('still in the page: ' + left)
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad))
        sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('patched %d places -> %s (%d bytes)' % (len(P), dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
