"""Nov 29: fresh produce on the shopping lists says about what it weighs, not only how many.

Usage: python3 produce_wt_patch.py IN.html OUT.html
Same text patch for the site (index.html), the offline file and the artifact page; every old snippet must occur
exactly once in the input.
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

# helpers, just before buyParts
rep('helpers',
    r"""  // name, amount and "when it arrives" for one line of the list
  function buyParts(x) {
""",
    r"""  // Nov 29: fresh produce is bought by weight, so its lines say about what it weighs as well as how many. Grams a piece
  // as bought (the nutrition uses the same onions; a pepper or a carrot in place of tomatoes or cucumbers has its own)
  var PCW = { tomM: 120, tomS: 100, cuc: 100, oniM: 100, oniS: 70, gar: 40, lem: 30, ora: 200, apple: 170, banana: 120, guava: 120, mandarin: 80, plum: 60 };
  function wtTxt(g) {
    var en = prefs.lang === 'en';
    if (g >= 1000) return (Math.round(g / 100) / 10).toFixed(1).replace(/\.0$/, '') + (en ? ' kg' : ' كيلو');
    return (g >= 300 ? Math.round(g / 50) * 50 : Math.max(10, Math.round(g / 10) * 10)) + (en ? ' g' : ' جرام');
  }
  // "17 medium and 4 small" -> "17 medium and 4 small, about 2.4 kg" (left alone if it already gives a weight)
  function withWt(amt, g) {
    var s = stripTags(amt);
    if (!(g > 0) || /\d\s*(kg|g)\b|كيلو|جرام/.test(s)) return amt;
    return amt + (prefs.lang === 'en' ? ', about ' : '، حوالي ') + wtTxt(g);
  }
  function fruitW(subs) { return PCW[subs && subs.ora ? subs.ora.id : 'ora'] || 0; }
  // name, amount and "when it arrives" for one line of the list
  function buyParts(x) {
""")

rep('tomCucAlt',
    r"""    } else if ((x.id === 'tom' || x.id === 'cuc') && subs[x.id]) {
      amt = n + f('⟦' + x.id + '.sfx' + sfx + '⟧');
    } else if (x.id === 'tom' || x.id === 'oni') {
      amt = en ? [x.m ? x.m + ' medium' : '', x.s ? x.s + ' small' : ''].filter(Boolean).join(' and ')
        : [x.m ? x.m + ' وسط' : '', x.s ? arSm(x.s) : ''].filter(Boolean).join(' و');
    } else if (x.id === 'cuc' || x.id === 'egg' || x.id === 'ora') amt = String(n);
""",
    r"""    } else if ((x.id === 'tom' || x.id === 'cuc') && subs[x.id]) {
      amt = withWt(n + f('⟦' + x.id + '.sfx' + sfx + '⟧'), n * (subs[x.id].pcg || 0));
    } else if (x.id === 'tom' || x.id === 'oni') {
      amt = en ? [x.m ? x.m + ' medium' : '', x.s ? x.s + ' small' : ''].filter(Boolean).join(' and ')
        : [x.m ? x.m + ' وسط' : '', x.s ? arSm(x.s) : ''].filter(Boolean).join(' و');
      amt = withWt(amt, x.id === 'tom' ? x.m * PCW.tomM + x.s * PCW.tomS : x.m * PCW.oniM + x.s * PCW.oniS);
    } else if (x.id === 'egg') amt = String(n);
    else if (x.id === 'cuc') amt = withWt(String(n), n * PCW.cuc);
    else if (x.id === 'ora') amt = withWt(String(n), n * fruitW(subs));
""")

rep('lem',
    r"""    else if (x.id === 'lem') amt = en ? (n === 1 ? '1 small baladi lemon' : n + ' small baladi lemons') : (n === 1 ? 'لمونة بلدي صغيرة' : n + ' لمونة بلدي صغيرة');
""",
    r"""    else if (x.id === 'lem') amt = withWt(en ? (n === 1 ? '1 small baladi lemon' : n + ' small baladi lemons') : (n === 1 ? 'لمونة بلدي صغيرة' : n + ' لمونة بلدي صغيرة'), n * PCW.lem);
""")

# the weekly and first-week lists: onions, garlic, lemons and fruit get a weight too (tomatoes and cucumbers have one).
# Done after the line signatures are taken, so a line already ticked stays ticked.
rep('lists',
    r"""    g.forEach(function (o, gi) { o.sig = ge[gi].rows.map(function (r) { return stripTags(r[0]) + '|' + stripTags(r[r.length - 1]); }); });
    return g;
  }
""",
    r"""    g.forEach(function (o, gi) { o.sig = ge[gi].rows.map(function (r) { return stripTags(r[0]) + '|' + stripTags(r[r.length - 1]); }); });
    var rows = g[0] && g[0].rows;
    if (rows) {
      var cell = function (id) { var r = rows[ENG.BUY[id].row]; return r ? stripTags(r[r.length - 1]) : ''; };
      var setW = function (id, grams) { var r = rows[ENG.BUY[id].row]; if (r) r[r.length - 1] = withWt(r[r.length - 1], grams); };
      var num = function (id) { var m = /\d+/.exec(cell(id)); return m ? +m[0] : 0; };
      var om = /(\d+)\s*(medium|وسط)/.exec(cell('oni')), os = /(\d+)\s*(small|صغير)/.exec(cell('oni'));
      setW('oni', (om ? +om[1] : 0) * PCW.oniM + (os ? +os[1] : 0) * PCW.oniS);
      if (!subs.gar) setW('gar', num('gar') * PCW.gar);
      setW('lem', num('lem') * PCW.lem);
      setW('ora', num('ora') * fruitW(subs));
    }
    return g;
  }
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
