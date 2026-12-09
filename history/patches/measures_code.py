"""Nov 29: the lines the engine and the page build themselves give both measures too.

Usage: python3 measures_code.py IN.html OUT.html   (run after measures_data.py)
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

# ---------------- engine: the cooler bag list, when the weekend's meals are not the usual ones
rep('fishM can',
    r"""row(POSS[acc.mDay] + ' ⟦sar.n2⟧', fn, '1 can', 'سمك ' + DAY_AR[acc.mDay] + ' (⟦sar.NA⟧)', 'علبة');""",
    r"""row(POSS[acc.mDay] + ' ⟦sar.n2⟧', fn, '1 can (about 125 g)', 'سمك ' + DAY_AR[acc.mDay] + ' (⟦sar.NA⟧)', 'علبة (حوالي 125 جرام)');""")
rep('fishM bag',
    r"""row(POSS[acc.mDay] + ' fish, from the freezer', fn, 'the bag', 'سمك ' + DAY_AR[acc.mDay] + ' (' + fn + ')، من الفريزر', 'الكيس');""",
    r"""row(POSS[acc.mDay] + ' fish, from the freezer', fn, 'the bag (' + (fs ? '⟦sar.#150⟧' : '⟦mac.#120⟧') + ' g)', 'سمك ' + DAY_AR[acc.mDay] + ' (' + fn + ')، من الفريزر', 'الكيس (' + (fs ? '⟦sar.#150⟧' : '⟦mac.#120⟧') + ' جرام)');""")
rep('fishS can',
    r"""row('⟦sar.N⟧', '⟦sar.nA⟧', '1 can', '⟦sar.NA⟧', 'علبة');""",
    r"""row('⟦sar.N⟧', '⟦sar.nA⟧', '1 can (about 125 g)', '⟦sar.NA⟧', 'علبة (حوالي 125 جرام)');""")
rep('fishS bag',
    r"""row('⟦sar.T⟧, from the freezer', '⟦sar.nA⟧', 'the bag', '⟦sar.nA⟧، من الفريزر', 'الكيس');""",
    r"""row('⟦sar.T⟧, from the freezer', '⟦sar.nA⟧', 'the bag (⟦sar.#150⟧ g)', '⟦sar.nA⟧، من الفريزر', 'الكيس (⟦sar.#150⟧ جرام)');""")
rep('shr',
    r"""    if (acc.shr) row('⟦shr.N⟧, from the freezer', '⟦shr.NA⟧', n2(acc.shr, '1 bag', 'bags', 'كيس', 'كيسين'), '⟦shr.NA⟧، من الفريزر', n2(acc.shr, '', '', 'كيس', 'كيسين'));""",
    r"""    var shg = acc.shr === 1 ? '⟦shr.#200⟧' : '⟦shr.#200+200⟧';
    if (acc.shr) row('⟦shr.N⟧, from the freezer', '⟦shr.NA⟧', n2(acc.shr, '1 bag', 'bags', 'كيس', 'كيسين') + ' (' + shg + ' g)', '⟦shr.NA⟧، من الفريزر', n2(acc.shr, '', '', 'كيس', 'كيسين') + ' (' + shg + ' جرام)');""")
rep('rdry',
    r"""    if (acc.rdry) row('⟦ric.Nd⟧', '⟦ric.nA⟧', acc.rdry + ' g', '⟦ric.NdA⟧', acc.rdry + ' جرام');""",
    r"""    var rt = Math.max(1, Math.round((acc.rdry || 0) / 13));
    if (acc.rdry) row('⟦ric.Nd⟧', '⟦ric.nA⟧', acc.rdry + ' g (' + rt + (rt === 1 ? ' level tablespoon)' : ' level tablespoons)'), '⟦ric.NdA⟧',
      acc.rdry + ' جرام (' + (rt === 1 ? 'معلقة كبيرة مسطوحة' : rt === 2 ? 'معلقتين كبار مسطوحين' : rt + ' معالق كبيرة مسطوحة') + ')');""")
rep('mol',
    r"""    if (acc.mol) row('⟦mol.N⟧, from the freezer', '⟦mol.NA⟧', n2(acc.mol, '1 bag', 'bags', 'كيس', 'كيسين'), '⟦mol.NA⟧، من الفريزر', n2(acc.mol, '', '', 'كيس', 'كيسين'));""",
    r"""    if (acc.mol) row('⟦mol.N⟧, from the freezer', '⟦mol.NA⟧', n2(acc.mol, '1 bag', 'bags', 'كيس', 'كيسين') + (acc.mol === 1 ? ' (400 g)' : ' (400 g each)'), '⟦mol.NA⟧، من الفريزر', n2(acc.mol, '', '', 'كيس', 'كيسين') + (acc.mol === 1 ? ' (400 جرام)' : ' (400 جرام كل كيس)'));""")
rep('chp open',
    r"""row('⟦chp.N⟧', '⟦chp.nA⟧ (علبة)', '1 can', '⟦chp.nA⟧ (علبة)', 'علبة');""",
    r"""row('⟦chp.N⟧', '⟦chp.nA⟧ (علبة)', '1 can (about 400 g; 240 g drained)', '⟦chp.nA⟧ (علبة)', 'علبة (حوالي 400 جرام، 240 جرام بعد التصفية)');""")
rep('chp half',
    r"""'⟦chp.nA⟧', 'the small box', '⟦chp.nA⟧ ' + DAY_AR[c.h1] + '، من ' + storeName(c.hstore, 'ar'), 'العلبة الصغيرة');""",
    r"""'⟦chp.nA⟧', 'the small box (120 g)', '⟦chp.nA⟧ ' + DAY_AR[c.h1] + '، من ' + storeName(c.hstore, 'ar'), 'العلبة الصغيرة (120 جرام)');""")
rep('ful open',
    r"""row('Canned ful medames', 'فول مدمس (علبة)', '1 can', 'فول مدمس (علبة)', 'علبة');""",
    r"""row('Canned ful medames', 'فول مدمس (علبة)', '1 can (about 400 g)', 'فول مدمس (علبة)', 'علبة (حوالي 400 جرام)');""")
rep('ful half',
    r"""'فول مدمس', 'the small box', 'نص علبة الفول بتاع ' + DAY_AR[c.f1] + '، من ' + storeName(c.fstore, 'ar'), 'العلبة الصغيرة');""",
    r"""'فول مدمس', 'the small box (200 g)', 'نص علبة الفول بتاع ' + DAY_AR[c.f1] + '، من ' + storeName(c.fstore, 'ar'), 'العلبة الصغيرة (200 جرام)');""")
rep('egg',
    r"""    if (acc.egg) row('Eggs', 'بيض', String(acc.egg), 'بيض', String(acc.egg));""",
    r"""    if (acc.egg) row('Eggs', 'بيض', acc.egg + ' (about ' + 60 * acc.egg + ' g in the shell)', 'بيض', acc.egg + ' (حوالي ' + 60 * acc.egg + ' جرام بالقشر)');""")
rep('len',
    r"""    if (acc.len) row('⟦len.N⟧', '⟦len.NA⟧', acc.len + ' g', '⟦len.NA⟧', acc.len + ' جرام');""",
    r"""    if (acc.len) row('⟦len.N⟧', '⟦len.NA⟧', acc.len + ' g (' + measure('len', subs.len || null, acc.len, 'en') + ')', '⟦len.NA⟧', acc.len + ' جرام (' + measure('len', subs.len || null, acc.len, 'ar') + ')');""")
rep('brd',
    r"""    if (acc.brd) row('⟦brd.N⟧, from the freezer', '⟦brd.NA⟧', acc.brd === 1 ? '⟦brd.one⟧' : '⟦brd.two⟧', '⟦brd.NA⟧، من الفريزر', acc.brd === 1 ? '⟦brd.oneA⟧' : '⟦brd.twoA⟧');""",
    r"""    if (acc.brd) row('⟦brd.N⟧, from the freezer', '⟦brd.NA⟧', (acc.brd === 1 ? '⟦brd.one⟧' : '⟦brd.two⟧') + ' (about ' + 90 * acc.brd + ' g)', '⟦brd.NA⟧، من الفريزر', (acc.brd === 1 ? '⟦brd.oneA⟧' : '⟦brd.twoA⟧') + ' (حوالي ' + 90 * acc.brd + ' جرام)');""")
rep('mus',
    r"""    if (acc.mus) row('⟦mus.N⟧', '⟦mus.NA⟧', acc.mus === 1 ? '⟦mus.one⟧' : acc.mus === 2 ? '⟦mus.two⟧' : acc.mus + ' × ⟦mus.one⟧', '⟦mus.NA⟧', acc.mus === 1 ? '⟦mus.oneA⟧' : acc.mus === 2 ? '⟦mus.twoA⟧' : acc.mus + ' × ⟦mus.oneA⟧');""",
    r"""    if (acc.mus) row('⟦mus.N⟧', '⟦mus.NA⟧', acc.mus === 1 ? '⟦mus.one⟧ (⟦mus.g1⟧)' : acc.mus === 2 ? '⟦mus.two⟧ (⟦mus.g2⟧)' : acc.mus + ' × ⟦mus.one⟧ (⟦mus.g1⟧ each)', '⟦mus.NA⟧',
      acc.mus === 1 ? '⟦mus.oneA⟧ (⟦mus.g1A⟧)' : acc.mus === 2 ? '⟦mus.twoA⟧ (⟦mus.g2A⟧)' : acc.mus + ' × ⟦mus.oneA⟧ (⟦mus.g1A⟧ كل واحدة)');""")
rep('tuna',
    r"""    if (acc.tuna) row('⟦tun.N⟧', '⟦tun.NA⟧', n2(acc.tuna, '1 can', 'cans', 'علبة', 'علبتين'), '⟦tun.NA⟧', n2(acc.tuna, '', '', 'علبة', 'علبتين'));""",
    r"""    if (acc.tuna) row('⟦tun.N⟧', '⟦tun.NA⟧', n2(acc.tuna, '1 can', 'cans', 'علبة', 'علبتين') + ' (about 130 g drained' + (acc.tuna > 1 ? ' each)' : ')'), '⟦tun.NA⟧',
      n2(acc.tuna, '', '', 'علبة', 'علبتين') + ' (حوالي 130 جرام مصفّية' + (acc.tuna > 1 ? ' كل علبة)' : ')'));""")
rep('tom alt',
    r"""    if ((tm || ts) && subs.tom) row('⟦tom.NP⟧', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfx⟧', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfxA⟧');""",
    r"""    if ((tm || ts) && subs.tom) row('⟦tom.NP⟧', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfx⟧ (about ' + (tm + ts) * (subs.tom.pcg || 120) + ' g)', '⟦tom.NA⟧', (tm + ts) + '⟦tom.sfxA⟧ (حوالي ' + (tm + ts) * (subs.tom.pcg || 120) + ' جرام)');""")
rep('tom',
    r"""    else if (tm || ts) row('⟦tom.NP⟧', '⟦tom.NA⟧', [tm ? tm + ' medium' : '', ts ? ts + ' small' : ''].filter(Boolean).join(' and '),
      '⟦tom.NA⟧', [tm ? tm + ' وسط' : '', ts ? ts + ' صغيرين' : ''].filter(Boolean).join(' و'));""",
    r"""    else if (tm || ts) row('⟦tom.NP⟧', '⟦tom.NA⟧', [tm ? tm + ' medium' : '', ts ? ts + ' small' : ''].filter(Boolean).join(' and ') + ' (about ' + (tm * 120 + ts * 100) + ' g)',
      '⟦tom.NA⟧', [tm ? tm + ' وسط' : '', ts ? ts + ' صغيرين' : ''].filter(Boolean).join(' و') + ' (حوالي ' + (tm * 120 + ts * 100) + ' جرام)');""")
rep('cuc',
    r"""    if (acc.cuc) row('⟦cuc.NP⟧', '⟦cuc.NPA⟧', String(acc.cuc), '⟦cuc.NPA⟧', String(acc.cuc));""",
    r"""    var cw = acc.cuc ? acc.cuc * ((subs.cuc && subs.cuc.pcg) || 100) : 0;
    if (acc.cuc) row('⟦cuc.NP⟧', '⟦cuc.NPA⟧', acc.cuc + ' (about ' + cw + ' g)', '⟦cuc.NPA⟧', acc.cuc + ' (حوالي ' + cw + ' جرام)');""")
rep('onion',
    r"""    if (om + os === 1) row('Onion', 'بصلة', om ? '1 medium' : '1 small', 'بصلة', om ? '1 وسط' : '1 صغيرة');""",
    r"""    if (om + os === 1) row('Onion', 'بصلة', om ? '1 medium (about 100 g)' : '1 small (about 70 g)', 'بصلة', om ? '1 وسط (حوالي 100 جرام)' : '1 صغيرة (حوالي 70 جرام)');""")
rep('onions',
    r"""    else if (om + os > 1) row('Onions', 'بصل', [om ? om + ' medium' : '', os ? os + ' small' : ''].filter(Boolean).join(' and '),
      'بصل', [om ? om + ' وسط' : '', os ? os + ' صغيرين' : ''].filter(Boolean).join(' و'));""",
    r"""    else if (om + os > 1) row('Onions', 'بصل', [om ? om + ' medium' : '', os ? os + ' small' : ''].filter(Boolean).join(' and ') + ' (about ' + (om * 100 + os * 70) + ' g)',
      'بصل', [om ? om + ' وسط' : '', os ? os + ' صغيرين' : ''].filter(Boolean).join(' و') + ' (حوالي ' + (om * 100 + os * 70) + ' جرام)');""")
rep('garlic',
    r"""    else if (acc.gar) row('Garlic', 'توم', acc.gar + (acc.gar === 1 ? ' clove' : ' cloves'), 'توم', acc.gar === 1 ? 'فص' : acc.gar + ' فصوص');""",
    r"""    else if (acc.gar) row('Garlic', 'توم', acc.gar + (acc.gar === 1 ? ' clove' : ' cloves') + ' (about ' + acc.gar * 3 + ' g)', 'توم', (acc.gar === 1 ? 'فص' : acc.gar + ' فصوص') + ' (حوالي ' + acc.gar * 3 + ' جرام)');""")
rep('lemons',
    r"""    if (acc.lem) row('Lemons', 'لمون', String(acc.lem), 'لمون', String(acc.lem));""",
    r"""    if (acc.lem) row('Lemons', 'لمون', acc.lem + ' (about ' + acc.lem * 30 + ' g)', 'لمون', acc.lem + ' (حوالي ' + acc.lem * 30 + ' جرام)');""")
rep('fruit',
    r"""    if (acc.ora) row(acc.ora === 1 ? '⟦ora.N⟧' : '⟦ora.NP⟧', acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cnt⟧' : '⟦ora.cnt' + acc.ora + '⟧',
      acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cntA⟧' : '⟦ora.cnt' + acc.ora + '⟧');""",
    r"""    if (acc.ora) row(acc.ora === 1 ? '⟦ora.N⟧' : '⟦ora.NP⟧', acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cnt⟧ (⟦ora.gw⟧)' : '⟦ora.cnt' + acc.ora + '⟧ (⟦ora.gw⟧ a serving)',
      acc.ora === 1 ? '⟦ora.NA⟧' : '⟦ora.NPA⟧', acc.ora === 1 ? '⟦ora.cntA⟧ (⟦ora.gwA⟧)' : '⟦ora.cnt' + acc.ora + '⟧ (⟦ora.gwA⟧ للحصة)');""")
rep('yog',
    r"""    if (acc.yog) row('⟦yog.N⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cup⟧' : acc.yog + ' × ⟦yog.cup⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cupA⟧' : acc.yog + ' × ⟦yog.cupA⟧');""",
    r"""    if (acc.yog) row('⟦yog.N⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cupg⟧' : acc.yog + ' × ⟦yog.cupg⟧', '⟦yog.NA⟧', acc.yog === 1 ? '⟦yog.cupgA⟧' : acc.yog + ' × ⟦yog.cupgA⟧');""")
rep('oil',
    r"""    if (oil) row('⟦oil.N⟧', '⟦oil.NA⟧', oil + ' g, in the small bottle', '⟦oil.NA⟧', oil + ' جرام، في الإزازة الصغيرة');""",
    r"""    if (oil) row('⟦oil.N⟧', '⟦oil.NA⟧', oil + ' g (' + tsp(oil / 5, 'en') + '), in the small bottle', '⟦oil.NA⟧', oil + ' جرام (' + tsp(oil / 5, 'ar') + ')، في الإزازة الصغيرة');""")

# ---------------- page: the day-by-day lines and the rest of the week
rep('buyParts counts',
    r"""    if ((x.id === 'sar' || x.id === 'mac') && x.frz) note = t.buyFishBag;
""",
    r"""    // Nov 29: what is bought by count says what it weighs too (cans: how big)
    if (x.id === 'egg') amt = withWt(amt, n * 60);
    else if (x.id === 'brd') amt = withWt(amt, 90 * n);
    else if (x.id === 'mus') amt = withWt(amt, 200 * n);
    else if (x.id === 'tun') amt += en ? ' (about 130 g drained' + (n > 1 ? ' each)' : ')') : ' (حوالي 130 جرام مصفّية' + (n > 1 ? ' كل علبة)' : ')');
    else if (x.id === 'ful') amt += en ? ' (about 400 g' + (n > 1 ? ' each)' : ')') : ' (حوالي 400 جرام' + (n > 1 ? ' كل علبة)' : ')');
    else if (x.id === 'chp') amt += en ? ' (about 400 g' + (n > 1 ? ' each' : '') + '; 240 g drained)' : ' (حوالي 400 جرام' + (n > 1 ? ' كل علبة' : '') + '، 240 جرام بعد التصفية)';
    if ((x.id === 'sar' || x.id === 'mac') && x.frz) note = t.buyFishBag;
""")
rep('lists counts',
    r"""      setW('ora', num('ora') * fruitW(subs));
""",
    r"""      setW('ora', num('ora') * fruitW(subs));
      setW('egg', num('egg') * 60);
      var tnr = rows[ENG.BUY.tun.row];
      if (tnr && !/\(/.test(stripTags(tnr[tnr.length - 1]))) tnr[tnr.length - 1] += prefs.lang === 'en' ? ' (about 130 g drained each)' : ' (حوالي 130 جرام مصفّية كل علبة)';
""")


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    bad = []
    for name, old, new in P:
        n = h.count(old)
        if n != 1:
            bad.append('%s: found %d times' % (name, n)); continue
        h = h.replace(old, new)
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad)); sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('patched %d places -> %s' % (len(P), dst))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
