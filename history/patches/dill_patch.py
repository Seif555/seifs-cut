"""Dec 3: dill gets replacements and an X, like the other ingredients.

Dried dill becomes a swappable ingredient ('dil'): fresh dill, fresh parsley or dried mint in its place (the swap button), or
"I didn't have it" (the X: it is only flavour, so nothing else changes). Its lines in Tuesday's dinner and Friday's lunch,
the step that uses it, the Thursday cooler's spice list and the first-week shopping list all follow the choice; fresh
herbs, bought each week, get a line on the weekly list.

Usage: python3 dill_patch.py IN.html OUT.html  (site, offline file and artifact page)
"""
import json, re, sys

DIL = {
    "en": "Dried dill", "ar": "شبت ناشف", "k": 253,
    "f": {
        "N": "Dried dill", "NA": "شبت ناشف", "th": "the dill", "thA": "الشبت",
        "t1": "1 teaspoon", "t1A": "معلقة صغيرة", "g1": "about 1 g", "g1A": "حوالي 1 جرام",
        "cool": "dill, ", "coolA": "شبت، ",
        "shop": "1 small pack (25 to 50 g)", "shopA": "باكو صغير (25 لـ50 جرام)", "wk": "", "wkA": ""
    },
    "alts": [
        {"id": "fresh", "en": "Fresh dill", "ar": "شبت فريش", "k": 43, "mode": "same", "wkBuy": True,
         "note": {"en": "Three times as much, chopped: 1 tablespoon (about 3 g) for each teaspoon of dried. Any greengrocer has a bunch; it keeps about a week in the fridge, wrapped in a damp paper towel.",
                  "ar": "تلات أضعاف الكمية، مفروم: معلقة كبيرة (حوالي 3 جرام) بدل كل معلقة صغيرة ناشف. أي خضري عنده حزمة؛ بتقعد حوالي أسبوع في التلاجة ملفوفة في منديل مبلول."},
         "f": {"N": "Fresh dill", "NA": "شبت فريش", "th": "the dill", "thA": "الشبت",
               "t1": "1 tablespoon, chopped", "t1A": "معلقة كبيرة مفرومة", "g1": "about 3 g", "g1A": "حوالي 3 جرام",
               "cool": "chopped dill (1 tablespoon, about 3 g, in a small bag), ", "coolA": "شبت مفروم (معلقة كبيرة، حوالي 3 جرام، في كيس صغير)، ",
               "shop": "1 small bunch", "shopA": "حزمة صغيرة", "wk": "1 small bunch (about 50 g)", "wkA": "حزمة صغيرة (حوالي 50 جرام)"}},
        {"id": "parsley", "en": "Fresh parsley", "ar": "بقدونس فريش", "k": 36, "mode": "same", "wkBuy": True,
         "note": {"en": "The easiest to find: any greengrocer has it. 1 tablespoon, chopped, for each teaspoon of dried dill. Milder than dill, and just as good with fish. A bunch keeps about a week in the fridge, wrapped in a damp paper towel.",
                  "ar": "الأسهل تلاقيه: أي خضري عنده. معلقة كبيرة مفرومة بدل كل معلقة صغيرة شبت ناشف. طعمه أخف من الشبت، وحلو مع السمك برضه. الحزمة بتقعد حوالي أسبوع في التلاجة ملفوفة في منديل مبلول."},
         "f": {"N": "Fresh parsley", "NA": "بقدونس فريش", "th": "the parsley", "thA": "البقدونس",
               "t1": "1 tablespoon, chopped", "t1A": "معلقة كبيرة مفرومة", "g1": "about 4 g", "g1A": "حوالي 4 جرام",
               "cool": "chopped parsley (1 tablespoon, about 4 g, in a small bag), ", "coolA": "بقدونس مفروم (معلقة كبيرة، حوالي 4 جرام، في كيس صغير)، ",
               "shop": "1 small bunch", "shopA": "حزمة صغيرة", "wk": "1 small bunch (about 50 g)", "wkA": "حزمة صغيرة (حوالي 50 جرام)"}},
        {"id": "mint", "en": "Dried mint", "ar": "نعناع ناشف", "k": 285, "mode": "same",
         "note": {"en": "Already in your kitchen. Half as much: dried mint is stronger than dill.",
                  "ar": "موجود عندك في المطبخ. نص الكمية: النعناع الناشف أقوى من الشبت."},
         "f": {"N": "Dried mint", "NA": "نعناع ناشف", "th": "the mint", "thA": "النعناع",
               "t1": "1/2 teaspoon", "t1A": "نص معلقة صغيرة", "g1": "under 1 g", "g1A": "أقل من 1 جرام",
               "cool": "", "coolA": "",
               "shop": "nothing more to buy: the dried mint on this list covers it", "shopA": "مش محتاج زيادة: النعناع الناشف اللي في اللستة يكفي", "wk": "", "wkA": ""}}
    ]
}
# per 100 g, in the order of nut.cols (kcal prot fat fib ca mg k fe zn vc ve va fol b12 o3 b1 b2 b3 b6 se vk). Never used
# while the dill lines carry no amount (herbs aren't counted), but a replacement always has its values.
NUT = {
    "dil": [253, 20, 4.4, 13.6, 1784, 451, 3308, 48.8, 3.3, 50, 0, 154, 0, 0, 0, 0.42, 0.28, 2.8, 1.7, 3, 0],
    "dil.fresh": [43, 3.5, 1.1, 2.1, 208, 55, 738, 6.6, 0.9, 85, 0, 386, 150, 0, 0, 0.06, 0.3, 1.6, 0.19, 0, 0],
    "dil.parsley": [36, 3, 0.8, 3.3, 138, 50, 554, 6.2, 1.1, 133, 0.75, 421, 152, 0, 0, 0.09, 0.1, 1.3, 0.09, 0.1, 1640],
    "dil.mint": [285, 20, 6, 30, 1488, 602, 1924, 87, 2, 0, 0, 1054, 530, 0, 0, 0.29, 1.42, 6.6, 2.58, 0, 0],
}

CODE = [
    ('weekly-herbs',
     """      o.mk = o.rows.map(function () { return ''; });
      if (!ex || gi !== 0) return o;""",
     """      o.mk = o.rows.map(function () { return ''; });
      // Dec 3: fresh dill or parsley in place of the dried dill is bought every week, with the fresh food
      if (gi === 0 && key === 'weekly' && subs.dil && subs.dil.wkBuy) {
        if (!o.tags) o.tags = o.rows.map(function () { return null; });
        o.rows.push(en ? [fill('⟦dil.N⟧', lang, subs, {}), '<bdi lang="ar" dir="rtl">' + fill('⟦dil.NA⟧', lang, subs, {}) + '</bdi>', fill('⟦dil.wk⟧', lang, subs, {})] : [fill('⟦dil.NA⟧', lang, subs, {}), fill('⟦dil.wkA⟧', lang, subs, {})]);
        o.tags.push('dil'); o.chg.push(['dil']); o.mk.push('');
      }
      if (!ex || gi !== 0) return o;"""),
]


def fix_cell(row, i, old, new):
    assert row[i] == old, (row[i], old)
    row[i] = new


def transform(D):
    assert 'dil' not in D['ing']
    D['ing']['dil'] = DIL
    D['nut']['foods'].update(NUT)
    bd = '<bdi lang="ar" dir="rtl">'
    # the two meal lines
    for d, bi, ri in ((2, 6, 3), (5, 1, 4)):
        e = D['en']['days'][d]['blocks'][bi]['body'][2]
        r = e['rows'][ri]
        fix_cell(r, 0, 'Dried dill', '⟦dil.N⟧'); fix_cell(r, 1, bd + 'شبت ناشف</bdi>', bd + '⟦dil.NA⟧</bdi>')
        fix_cell(r, 2, '1 teaspoon', '⟦dil.t1⟧'); fix_cell(r, 3, 'about 1 g', '⟦dil.g1⟧')
        assert e['tags'][ri] is None; e['tags'][ri] = 'dil'
        a = D['ar']['days'][d]['blocks'][bi]['body'][2]
        r = a['rows'][ri]
        fix_cell(r, 0, 'شبت ناشف', '⟦dil.NA⟧'); fix_cell(r, 1, 'معلقة صغيرة', '⟦dil.t1A⟧'); fix_cell(r, 2, 'حوالي 1 جرام', '⟦dil.g1A⟧')
        assert a['tags'][ri] is None; a['tags'][ri] = 'dil'
    # the steps that use it: Friday's fish, and the sardines' own (Tuesday, and Friday with sardines)
    def en_step(s):
        assert s.count('the dill') == 1, s
        return s.replace('the dill', '⟦dil.th⟧')
    def ar_step(s):
        assert s.count('والشبت') == 1, s
        return s.replace('والشبت', 'و⟦dil.thA⟧')
    it = D['en']['days'][5]['blocks'][1]['body'][3]['items']; it[3] = en_step(it[3])
    it = D['ar']['days'][5]['blocks'][1]['body'][3]['items']; it[3] = ar_step(it[3])
    sar = D['ing']['sar']
    sar['f']['prepS'] = en_step(sar['f']['prepS']); sar['f']['prepSA'] = ar_step(sar['f']['prepSA'])
    for alt in sar['alts']:
        f = alt.get('f') or {}
        if 'prepS' in f: f['prepS'] = en_step(f['prepS'])
        if 'prepSA' in f: f['prepSA'] = ar_step(f['prepSA'])
    # Thursday's cooler: the spices
    r = D['en']['days'][4]['blocks'][5]['body'][0]['rows'][17]
    fix_cell(r, 2, 'dill, cumin, paprika, black pepper, salt, cinnamon, dried mint, sumac', '⟦dil.cool⟧cumin, paprika, black pepper, salt, cinnamon, dried mint, sumac')
    r = D['ar']['days'][4]['blocks'][5]['body'][0]['rows'][17]
    fix_cell(r, 1, 'شبت، كمون، بابريكا، فلفل إسود، ملح، قرفة، نعناع ناشف، سماق', '⟦dil.coolA⟧كمون، بابريكا، فلفل إسود، ملح، قرفة، نعناع ناشف، سماق')
    # the first-week shopping list
    g = D['en']['first']['groups'][1]
    r = g['rows'][10]
    fix_cell(r, 0, 'Dried dill', '⟦dil.N⟧'); fix_cell(r, 1, bd + 'شبت ناشف</bdi>', bd + '⟦dil.NA⟧</bdi>'); fix_cell(r, 2, '1 small pack (25 to 50 g)', '⟦dil.shop⟧')
    assert g['tags'][10] is None; g['tags'][10] = 'dil'
    g = D['ar']['first']['groups'][1]
    r = g['rows'][10]
    fix_cell(r, 0, 'شبت ناشف', '⟦dil.NA⟧'); fix_cell(r, 1, 'باكو صغير (25 لـ50 جرام)', '⟦dil.shopA⟧')
    assert g['tags'][10] is None; g['tags'][10] = 'dil'


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    m = re.search(r'(<script type="application/json" id="plan-data">)(.*?)(</script>)', h, re.S)
    D = json.loads(m.group(2).replace('<\\/', '</'))
    transform(D)
    js = json.dumps(D, ensure_ascii=False).replace('</', '<\\/')
    h = h[:m.start(2)] + js + h[m.end(2):]
    for name, old, new in CODE:
        n = h.count(old)
        if n != 1:
            print('NOT PATCHED: %s found %d times' % (name, n)); sys.exit(1)
        h = h.replace(old, new)
    open(dst, 'w', encoding='utf-8').write(h)
    print('dill -> %s (%d bytes)' % (dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
