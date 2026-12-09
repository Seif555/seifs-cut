"""Dec 3: the week's make-up puts one more of a food the meal already has on that food's own line.

"Tomato | 1 | 120 g" plus "Tomato, extra | 1 | 120 g" read like an optional add-on; now it is "Tomato | 2 | 240 g". The same
for the fruit, the boiled egg and the can of tuna. A food the meal doesn't have (the cup of yogurt) gets a line under its
plain name, with no ", extra".

Usage: python3 mk_patch.py IN.html OUT.html  (site, offline file and artifact page; every old snippet occurs once)
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

rep('helper',
    """    function ri(t) { for (var i = 0; i < e.rows.length; i++) if (tagList(e.tags[i]).length === 1 && e.tags[i] === t && !/^(or |أو )/.test(plain(e.rows[i][0]))) return i; return -1; }""",
    """    function ri(t) { for (var i = 0; i < e.rows.length; i++) if (tagList(e.tags[i]).length === 1 && e.tags[i] === t && !/^(or |أو )/.test(plain(e.rows[i][0]))) return i; return -1; }
    // Dec 3: one more of a food this meal already has goes on that food's line ("2", not a second line "Tomato, extra",
    // which read like something optional): its amount (a plain count, or what how() makes of it) and its grams go up.
    // false: the line isn't written that way, so the food gets a line of its own.
    var hc = en ? 2 : 1, gc = en ? 3 : 2;
    function bumpRow(i, n, g, how) {
      var r = e.rows[i], h = plain(r[hc] || ''), m, nh = how ? how(h) : (m = /^(\\d+)$/.exec(h)) ? String(+m[1] + n) : null;
      if (nh == null) return false;
      r[hc] = nh;
      var gm = r.length > gc && g ? /(\\d+(?:\\.\\d+)?)/.exec(plain(r[gc] || '')) : null;
      if (gm) r[gc] = String(r[gc]).replace(gm[1], String(Math.round(+gm[1] + g)));
      return true;
    }""")

rep('fruit',
    """    if (mk.f > 0) {
      var more = moreOf(F(en ? '⟦ora.one⟧' : '⟦ora.oneA⟧'), lang);
      push(en ? [F('⟦ora.N⟧, extra'), B(F('⟦ora.NA⟧')), F('⟦ora.cnt⟧'), ''] : [F('⟦ora.NA⟧، زيادة'), F('⟦ora.cntA⟧'), ''], 'ora', 1, 'x-ora');
      items.push(M.fPlus(more)); ol.items.push(M.sFruit(more));
    }""",
    """    if (mk.f > 0) {
      var more = moreOf(F(en ? '⟦ora.one⟧' : '⟦ora.oneA⟧'), lang), io2 = ri('ora'), per = parseInt(plain(F(en ? '⟦ora.cnt⟧' : '⟦ora.cntA⟧')), 10) || 1;
      var og = io2 >= 0 && e.amts[io2] === 1 ? +((/(\\d+)/.exec(plain(e.rows[io2][gc] || '')) || [0, 0])[1]) : 0;
      var fw = io2 >= 0 ? plain(e.rows[io2][hc] || '') : '';
      if (io2 >= 0 && e.amts[io2] === 1 && bumpRow(io2, per, og)) { e.mkAdd[io2] += 1; items.push(M.cnt(F(en ? '⟦ora.N⟧' : '⟦ora.NA⟧'), plain(e.rows[io2][hc]), fw)); }
      else { push(en ? [F('⟦ora.N⟧'), B(F('⟦ora.NA⟧')), F('⟦ora.cnt⟧'), F('⟦ora.gw⟧')] : [F('⟦ora.NA⟧'), F('⟦ora.cntA⟧'), F('⟦ora.gwA⟧')], 'ora', 1, 'x-ora'); items.push(M.fPlus(more)); }
      ol.items.push(M.sFruit(more));
    }""")

rep('tomato',
    """      var tg = gramsOf('tom', subs.tom, ING.tom.pcg), tn = F(en ? '⟦tom.the⟧' : '⟦tom.oneA⟧');
      push(en ? [F('⟦tom.N⟧') + ', extra', B(F('⟦tom.oneA⟧')), '1', tg + ' g'] : [tn + ' زيادة', '1', tg + ' جرام'], 'tom', ING.tom.pcg, 'x-tom');
      items.push(M.tom(tn)); ol.items.push(M.sTom(tn, tg));""",
    """      var tg = gramsOf('tom', subs.tom, ING.tom.pcg), tn = F(en ? '⟦tom.the⟧' : '⟦tom.oneA⟧'), it2 = -1;
      // the line that can take it: one tomato (or what is in its place)
      for (var q2 = 0; q2 < e.rows.length; q2++) if (e.tags[q2] === 'tom' && e.amts[q2] === ING.tom.pcg && plain(e.rows[q2][hc]) === '1') { it2 = q2; break; }
      if (it2 >= 0 && bumpRow(it2, 1, tg)) { e.mkAdd[it2] += tg; items.push(M.cnt(F(en ? '⟦tom.N⟧' : '⟦tom.NA⟧'), '2', '1')); }
      else { push(en ? [F('⟦tom.N⟧'), B(F('⟦tom.oneA⟧')), '1', tg + ' g'] : [tn, '1', tg + ' جرام'], 'tom', ING.tom.pcg, 'x-tom'); items.push(M.tom(tn)); }
      ol.items.push(M.sTom(tn, tg));""")

rep('yogurt',
    """      push(en ? [F('⟦yog.N⟧, extra'), B(F('⟦yog.NA⟧')), F('⟦yog.cup⟧'), F('⟦yog.#150⟧') + ' g'] : [F('⟦yog.NA⟧، زيادة'), F('⟦yog.cupA⟧'), F('⟦yog.#150⟧') + ' جرام'], 'yog', 150, 'x-yog');""",
    """      push(en ? [F('⟦yog.N⟧'), B(F('⟦yog.NA⟧')), F('⟦yog.cup⟧'), F('⟦yog.#150⟧') + ' g'] : [F('⟦yog.NA⟧'), F('⟦yog.cupA⟧'), F('⟦yog.#150⟧') + ' جرام'], 'yog', 150, 'x-yog');""")

rep('egg',
    """      var n0 = ie >= 0 ? parseInt(plain(e.rows[ie][en ? 2 : 1]), 10) || 1 : 1;
      push(en ? ['Egg, extra', B('بيضة مسلوقة'), '1', ''] : ['بيضة مسلوقة زيادة', '1', ''], null, null, 'x-egg');
      items.push(M.egg); first.push(M.sEgg(n0 + 1));""",
    """      var n0 = ie >= 0 ? parseInt(plain(e.rows[ie][en ? 2 : 1]), 10) || 1 : 1;
      if (ie >= 0 && bumpRow(ie, 1, 50)) {
        // one egg becomes eggs: "Egg, from the egg boiler" -> "Eggs, ..."
        var er = e.rows[ie], arP = function (s) { return String(s).replace('بيضة مسلوقة', 'بيض مسلوق').replace(/^(<[^>]+>)?بيضة/, '$1بيض'); };
        if (en) { er[0] = String(er[0]).replace(/^Egg\\b(?!s)/, 'Eggs'); er[1] = arP(er[1]); } else er[0] = arP(er[0]);
        items.push(M.cnt(en ? 'Eggs' : 'بيض', String(n0 + 1), String(n0)));
      } else { push(en ? ['Egg', B('بيضة مسلوقة'), '1', 'about 50 g without the shell'] : ['بيضة مسلوقة', '1', 'حوالي 50 جرام من غير القشر'], null, null, 'x-egg'); items.push(M.egg); }
      first.push(M.sEgg(n0 + 1));""")

rep('tuna',
    """        var rt = e.rows[it], gtx = rt[rt.length - 1];
        push(en ? [F('⟦tun.N⟧, extra'), B(F('⟦tun.NA⟧')), '1 can', gtx] : [F('⟦tun.NA⟧، زيادة'), 'علبة', gtx], 'tun', e.amts[it], 'x-tun');
        items.push(M.tun); first.push(M.sTun);""",
    """        var rt = e.rows[it], gtx = rt[rt.length - 1], ta = e.amts[it];
        var cans = function (h) { return en ? (h === '1 can' ? '2 cans' : null) : (h === 'علبة' ? 'علبتين' : null); };
        if (typeof ta === 'number' && bumpRow(it, 0, ta, cans)) { e.mkAdd[it] += ta; items.push(M.cnt(F(en ? '⟦tun.N⟧' : '⟦tun.NA⟧'), en ? '2 cans' : 'علبتين', en ? '1 can' : 'علبة')); }
        else { push(en ? [F('⟦tun.N⟧'), B(F('⟦tun.NA⟧')), '1 can', gtx] : [F('⟦tun.NA⟧'), 'علبة', gtx], 'tun', ta, 'x-tun'); items.push(M.tun); }
        first.push(M.sTun);""")

# the card's summary of a changed count, like the ones for grams ("Qareesh: 75 g today instead of 100 g")
rep('mkt-en',
    """    en: { amt: function (n, now, was, m) { return n + ': ' + now + ' g' + (m ? ' (' + m + ')' : '') + ' today instead of ' + was + ' g'; },""",
    """    en: { amt: function (n, now, was, m) { return n + ': ' + now + ' g' + (m ? ' (' + m + ')' : '') + ' today instead of ' + was + ' g'; },
          cnt: function (n, now, was) { return n + ': ' + now + ' today instead of ' + was; },""")
rep('mkt-ar',
    """    ar: { amt: function (n, now, was, m) { return n + ': ' + now + ' جرام' + (m ? ' (' + m + ')' : '') + ' النهارده بدل ' + was + ' جرام'; },""",
    """    ar: { amt: function (n, now, was, m) { return n + ': ' + now + ' جرام' + (m ? ' (' + m + ')' : '') + ' النهارده بدل ' + was + ' جرام'; },
          cnt: function (n, now, was) { return n + ': ' + now + ' النهارده بدل ' + was; },""")

# what to buy for a card: a line of 2 cans of tuna is 2 cans
rep('needs',
    """            out.push({ id: t, n: t === 'mus' || t === 'ora' ? n : 1, g: gq ? +gq[1] : 0, frz: frz || t === 'shr' || t === 'mol' });""",
    """            out.push({ id: t, n: t === 'mus' || t === 'ora' || t === 'tun' ? n : 1, g: gq ? +gq[1] : 0, frz: frz || t === 'shr' || t === 'mol' });""")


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
