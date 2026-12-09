"""Nov 29: an "every week" choice tapped by mistake can be taken back from the toast that follows it.

Usage: python3 everyundo_patch.py IN.html OUT.html
Same text patch for the site (index.html), the offline file and the artifact page; every old snippet must occur
exactly once in the input.
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

# the helper, next to finish(): whatever the choice changed goes back to how it was just before it
rep('helper',
    r"""  function finish(msg, act) {
""",
    r"""  // Nov 29: an "every week" choice tapped by mistake can be taken back from the toast that follows it. Whatever the
  // choice changed (the swaps, the replacements and the one-off ones it cleared, the week's make-up) goes back to how
  // it was just before the tap.
  var undoEvery = null;
  function everyUndo(before) {
    undoEvery = null;
    if (!before || !state) return null;
    var snap = {}, seen = {}, n = 0;
    Object.keys(before).concat(Object.keys(state)).forEach(function (k) {
      if (k === 'updated' || seen[k]) return;
      seen[k] = 1;
      if (JSON.stringify(before[k]) !== JSON.stringify(state[k])) { snap[k] = before[k]; n++; }
    });
    if (!n) return null;
    undoEvery = { id: 'u' + Date.now(), snap: snap };
    return { label: T_().undo, act: 'undo-every', attrs: { 'data-u': undoEvery.id } };
  }
  function finish(msg, act) {
""")

rep('swap',
    r"""    finish(t.swapped + ' ' + (r.list ? t.alsoUpdated(r.list) : t.nothingElse));
""",
    r"""    finish(t.swapped + ' ' + (r.list ? t.alsoUpdated(r.list) : t.nothingElse), scope === 'all' ? everyUndo(before) : null);
""")

rep('rep',
    r"""    var g = s.pick.ing, id = s.pick.id, x = s.ctx, t = T_();
    var r = repApply(g, id, scope, x);
    var a = ENG.altOf(g, id), what = a ? altName(a) : baseName(g);
    finish(t.repDone(what, scope === 'all' ? t.scopeAll : scope === 'week' ? (x.shop ? t.scopeShop : t.scopeWeek) : scope === 'line' ? x.line.label : t.scopeMeal, r.n));
""",
    r"""    var g = s.pick.ing, id = s.pick.id, x = s.ctx, t = T_(), b0 = scope === 'all' && state ? clone(state) : null;
    var r = repApply(g, id, scope, x);
    var a = ENG.altOf(g, id), what = a ? altName(a) : baseName(g);
    finish(t.repDone(what, scope === 'all' ? t.scopeAll : scope === 'week' ? (x.shop ? t.scopeShop : t.scopeWeek) : scope === 'line' ? x.line.label : t.scopeMeal, r.n), b0 ? everyUndo(b0) : null);
""")

rep('click',
    r"""    else if (a === 'rep-do') doRep(b.getAttribute('data-scope'));
""",
    r"""    else if (a === 'rep-do') doRep(b.getAttribute('data-scope'));
    else if (a === 'undo-every') {
      var u = undoEvery;
      if (!u || !state || b.getAttribute('data-u') !== u.id) return;
      undoEvery = null;
      Object.keys(u.snap).forEach(function (k) { if (u.snap[k] === undefined) delete state[k]; else state[k] = clone(u.snap[k]); });
      buyCache = null; updatedSet = {};
      commit(); render();
      toast(t.everyUndone);
    }
""")

rep('en',
    r"""      undo: 'Undo',
""",
    r"""      undo: 'Undo', everyUndone: 'Undone: everything is back to how it was.',
""")
rep('ar',
    r"""      undo: 'رجّعها',
""",
    r"""      undo: 'رجّعها', everyUndone: 'اتلغى: كل حاجة رجعت زي ما كانت.',
""")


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
