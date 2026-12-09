"""Nov 29: every ingredient gives both an everyday measure (spoons, cups, pieces, cans) and its weight in grams.

Transforms the plan data (the JSON in <script id="plan-data">) of one page.
Usage: python3 measures_data.py IN.html OUT.html
"""
import json, math, re, sys

# ---------------------------------------------------------------- helpers
def num_txt(x):
    s = ('%.1f' % x).rstrip('0').rstrip('.')
    return s

def g_txt(g, ar=False, each=False):
    """grams for small amounts: 'under 1 g' / 'about 2.5 g'"""
    if g < 1:
        return ('أقل من 1 جرام' + (' من كل واحد' if each else '')) if ar else ('under 1 g' + (' each' if each else ''))
    v = math.floor(g * 2 + 0.5) / 2
    return ('حوالي %s جرام' % num_txt(v) + (' من كل واحد' if each else '')) if ar else ('about %s g' % num_txt(v) + (' each' if each else ''))

def about(g, ar=False):
    return ('حوالي %d جرام' % g) if ar else ('about %d g' % g)

# grams in one level teaspoon, and in a pinch
SPICES = [
    (r'^Salt and black pepper', None),
    (r'^Ground cinnamon', 2.6), (r'^Black pepper', 2.3), (r'^Cumin', 2.1), (r'^Paprika', 2.3), (r'^Turmeric', 3.0),
    (r'^Dried mint', 0.5), (r'^Dried thyme', 1.0), (r'^Dried dill', 1.0), (r'^Ground coriander', 1.8), (r'^Sumac', 2.5),
    (r'^Salt', 6.0),
]
def spice_density(name):
    for pat, dens in SPICES:
        if re.match(pat, name): return pat, dens
    return None, None

def frac(s):
    if '/' in s:
        a, b = s.split('/'); return int(a) / int(b)
    return float(s)

def spice_grams(name, how):
    pat, dens = spice_density(name)
    if pat is None: return None
    salt = pat == r'^Salt'
    pinch = 0.4 if salt else 0.15
    if pat == r'^Salt and black pepper':
        assert how == 'a pinch each', how
        return ('each', 0.3)
    tsp = 0.0; pinches = 0
    m = re.match(r'(\d+(?:/\d+)?) teaspoons?', how)
    if m: tsp = frac(m.group(1))
    if re.search(r'(^|plus )a pinch\b', how): pinches += 1
    m2 = re.search(r'(\d+) pinches', how)
    if m2: pinches += int(m2.group(1))
    assert tsp or pinches, (name, how)
    return ('one', tsp * dens + pinches * pinch)

def plain(s):
    return re.sub(r'<[^>]+>', '', s).strip()

# ---------------------------------------------------------------- the data
def transform(D):
    changes = []
    def setcell(row, i, old, new, where):
        assert row[i] == old, (where, row[i], old)
        row[i] = new
        changes.append(where)

    I = D['ing']
    def setf(g, alt, key, val):
        if alt is None: I[g]['f'][key] = val
        else:
            a = [x for x in I[g]['alts'] if x['id'] == alt][0]
            a.setdefault('f', {})[key] = val

    # new per-replacement fields: what a piece or a portion weighs
    FRUIT = {None: (200, '1.2 kg', '1.2 كيلو'), 'apple': (170, '1 kg', '1 كيلو'), 'banana': (120, '700 g', '700 جرام'),
             'guava': (120, '700 g', '700 جرام'), 'mandarin': (160, '1 kg', '1 كيلو'), 'plum': (120, '700 g', '700 جرام')}
    for alt, (g1, w6, w6a) in FRUIT.items():
        setf('ora', alt, 'gw', 'about %d g' % g1); setf('ora', alt, 'gwA', 'حوالي %d جرام' % g1)
        setf('ora', alt, 'gw6', w6); setf('ora', alt, 'gw6A', w6a)
    for alt, v in {None: '440', 'rpep': '480', 'gpep': '480', 'carrot': '240'}.items(): setf('tom', alt, 'coolg', v)
    for alt, v in {None: '300', 'carrot': '180', 'gpep': '360'}.items(): setf('cuc', alt, 'g3', v)
    setf('gar', None, 'cl5g', ' (about 15 g)'); setf('gar', None, 'cl5gA', ' (حوالي 15 جرام)')
    setf('gar', 'frozen', 'cl5g', ''); setf('gar', 'frozen', 'cl5gA', '')
    setf('gar', None, 'shopW', ', about 120 g'); setf('gar', None, 'shopWA', '، حوالي 120 جرام')
    setf('gar', 'frozen', 'shopW', ''); setf('gar', 'frozen', 'shopWA', '')
    setf('ric', None, 'boxc', 'about ⅔ measuring cup, cooked'); setf('ric', None, 'boxcA', 'حوالي تلتين كوباية قياس، مطبوخ')
    setf('yog', None, 'cupg', '⟦yog.cup⟧ (⟦yog.#150⟧ g)'); setf('yog', None, 'cupgA', '⟦yog.cupA⟧ (⟦yog.#150⟧ جرام)')
    setf('yog', 'rayeb', 'cupg', '⟦yog.cup⟧'); setf('yog', 'rayeb', 'cupgA', '⟦yog.cupA⟧')
    setf('yog', 'rayeb', 'shop', '750 g (almost 4 glasses)'); setf('yog', 'rayeb', 'shopA', '750 جرام (حوالي 4 كوبايات)')
    setf('brd', 'toast', 'shop', '1 pack (9 slices for the week, about 270 g)'); setf('brd', 'toast', 'shopA', 'باكو (9 شرايح للأسبوع، حوالي 270 جرام)')
    setf('brd', 'fino', 'shop', '6 small rolls (about 270 g)'); setf('brd', 'fino', 'shopA', '6 عيشات فينو صغيرين (حوالي 270 جرام)')
    setf('mac', 'tilapia', 'shopAmt', '⟦mac.#120⟧ g of fillets (about 2 fillets)'); setf('mac', 'tilapia', 'shopAmtA', '⟦mac.#120⟧ جرام فيليه (حوالي 2 فيليه)')
    # the week's chicken, shrimp and qareesh in things you can count
    for alt, en, ar in [(None, ', about 4½ breasts', '، حوالي 4 صدور ونص'), ('turkey', ', 1 piece', '، حتة واحدة'),
                        ('thigh', ', about 7 pieces', '، حوالي 7 حتت'), ('bone', ', about 4½ breasts', '، حوالي 4 صدور ونص'),
                        ('leg', ', about 4½ legs', '، حوالي 4 وراك ونص')]:
        setf('chk', alt, 'wkCnt', en); setf('chk', alt, 'wkCntA', ar)
    for alt, en, ar in [(None, ' (1 bag of 400 g, or 2 of 200 g)', ' (كيس 400 جرام، أو كيسين 200 جرام)'), ('calamari', ' (1 bag)', ' (كيس)'),
                        ('tilapia', ' (about 3 fillets)', ' (حوالي 3 فيليه)'), ('chicken', ' (about 1½ breasts)', ' (حوالي صدر ونص)')]:
        setf('shr', alt, 'wkM', en); setf('shr', alt, 'wkMA', ar)
    for alt, en, ar in [(None, ' (about 4½ tubs of 250 g)', ' (حوالي 4 علب ونص، 250 جرام العلبة)'), ('regular', ' (about 3 tubs of 250 g)', ' (حوالي 3 علب، 250 جرام العلبة)'),
                        ('greek5', '', ''), ('greek', '', ''), ('greek0', '', '')]:
        setf('qar', alt, 'wkM', en); setf('qar', alt, 'wkMA', ar)

    # every ingredient table, English and Arabic side by side (same tables, same rows)
    def tables(lang):
        out = []
        for d, day in enumerate(D[lang]['days']):
            for bi, b in enumerate(day['blocks']):
                for ei, e in enumerate(b.get('body', [])):
                    if e.get('t') == 'table': out.append((('day', d, bi, ei), e))
        for k, b in D[lang]['ahead'].items():
            for ei, e in enumerate(b.get('body', [])):
                if e.get('t') == 'table': out.append((('ahead', k, ei), e))
        for k, b in D[lang]['altmeals'].items():
            for ei, e in enumerate(b.get('body', [])):
                if e.get('t') == 'table': out.append((('alt', k, ei), e))
        # the swap engine's own copies: the boxes cooked the evening before, another meal just this once, cook-ahead days
        for k, bl in D['sw']['blocks'].items():
            for ei, e in enumerate(bl[lang].get('body', [])):
                if e.get('t') == 'table': out.append((('sw', k, ei), e))
        return out
    # another meal just this once: the shrimp (or chicken) line of the molokhia lunch, where it isn't from a freezer bag
    for am in D['sw']['altmeals']['L']:
        if am['id'] == 'P':
            assert am['rows']['shr']['en'][1] == '' and am['rows']['shr']['ar'][1] == ''
            am['rows']['shr']['en'][1] = '1 bag'; am['rows']['shr']['ar'][1] = 'كيس'; changes.append('altmeal P')
        if am['id'] == 'CM':
            assert am['rows']['shr']['en'][1] == '' and am['rows']['shr']['ar'][1] == ''
            am['rows']['shr']['en'][1] = 'about ¾ of a breast'; am['rows']['shr']['ar'][1] = 'حوالي تلت أرباع صدر'; changes.append('altmeal CM')
    setf('gar', 'frozen', 'shop', 'about 100 g (about 5 tablespoons) from your freezer (none to buy)')
    setf('gar', 'frozen', 'shopA', 'حوالي 100 جرام (حوالي 5 معالق كبيرة) من الفريزر (مش محتاج تشتري)')
    TE, TA = tables('en'), tables('ar')
    assert len(TE) == len(TA)
    for (pe, te), (pa, ta) in zip(TE, TA):
        assert pe == pa and len(te['rows']) == len(ta['rows'])
        head = plain(te['head'][0])
        for i, (re_, ra) in enumerate(zip(te['rows'], ta['rows'])):
            where = '%s r%d' % (pe, i)
            if head == 'Ingredient':
                name, how, gr = plain(re_[0]), re_[2], re_[3]
                if gr.strip():
                    # the cooked soup and the rice from the pot: what that is in spoons and cups too
                    if name == 'Lentil soup, made at 7:00 PM':
                        setcell(re_, 2, 'the whole pot', 'the whole pot (made from 3 heaped tablespoons of lentils, about ¼ measuring cup)', where)
                        setcell(re_, 3, '50 g lentils', 'about ⟦len.cooked⟧ g cooked (from 50 g of lentils)', where)
                        setcell(ra, 1, 'الحلة كلها', 'الحلة كلها (معمولة من 3 معالق كبيرة مليانة عدس، حوالي ربع كوباية قياس)', where)
                        setcell(ra, 2, '50 جرام عدس', 'حوالي ⟦len.cooked⟧ جرام مطبوخة (من 50 جرام عدس)', where)
                    elif re.match(r'^⟦ric\.N⟧, from the pot$', re_[0]) and how == 'the pot':
                        setcell(re_, 2, 'the pot', 'the pot (⟦ric.boxc⟧)', where)
                        setcell(ra, 1, 'الحلة', 'الحلة (⟦ric.boxcA⟧)', where)
                    elif re_[0] == '⟦qar.N⟧' and how == '⟦qar.#100⟧ g':
                        setcell(re_, 2, '⟦qar.#100⟧ g', '⟦qar.@100⟧', where)
                        setcell(ra, 1, '⟦qar.#100⟧ جرام', '⟦qar.@100⟧', where)
                    elif name == 'Qareesh cheese' and how == '100 g':
                        setcell(re_, 2, '100 g', '4 heaped tablespoons', where)
                        setcell(ra, 1, '100 جرام', '4 معالق كبيرة مليانة', where)
                    continue
                sg = spice_grams(name, how)
                if sg:
                    kind, g = sg
                    setcell(re_, 3, '', g_txt(g, False, kind == 'each'), where)
                    setcell(ra, 2, '', g_txt(g, True, kind == 'each'), where)
                elif re.match(r'^Eggs?\b', name):
                    n = int(how)
                    setcell(re_, 3, '', 'about %d g without the shell' % (50 * n), where)
                    setcell(ra, 2, '', 'حوالي %d جرام من غير القشر' % (50 * n), where)
                elif re.match(r'^Lemons?\b', name):
                    n = int(re.match(r'(\d+)', how).group(1))
                    setcell(re_, 3, '', about(30 * n), where)
                    setcell(ra, 2, '', about(30 * n, True), where)
                elif re_[0] == '⟦ora.N⟧' and how == '⟦ora.cnt⟧':
                    setcell(re_, 3, '', '⟦ora.gw⟧', where)
                    setcell(ra, 2, '', '⟦ora.gwA⟧', where)
                elif name == 'Orange' and how == '1':
                    setcell(re_, 3, '', 'about 200 g', where)
                    setcell(ra, 2, '', 'حوالي 200 جرام', where)
                elif name == 'Chili, optional':
                    pass   # to taste: no amount to give
                else:
                    raise SystemExit('no rule for %s: %r' % (where, re_))
            elif head == 'Item':
                name, amt = plain(re_[0]), re_[2]
                cooler = pe[:3] == ('day', 4, 5)
                if cooler:
                    rules = {
                        "Friday's fish, from the freezer": ('the bag', 'the bag (⟦mac.#120⟧ g ⟦mac.n⟧)', 'الكيس', 'الكيس (⟦mac.#120⟧ جرام ⟦mac.nA⟧)'),
                        "Tuesday's ⟦chp.n⟧, from the fridge": ('the small box', 'the small box (120 g)', 'العلبة الصغيرة', 'العلبة الصغيرة (120 جرام)'),
                        'Eggs': ('3', '3 (about 180 g in the shell)', '3', '3 (حوالي 180 جرام بالقشر)'),
                        '⟦brd.N⟧, from the freezer': ('⟦brd.one⟧', '⟦brd.one⟧ (about 90 g)', '⟦brd.oneA⟧', '⟦brd.oneA⟧ (حوالي 90 جرام)'),
                        '⟦mus.N⟧': ('⟦mus.one⟧', '⟦mus.one⟧ (⟦mus.g1⟧)', '⟦mus.oneA⟧', '⟦mus.oneA⟧ (⟦mus.g1A⟧)'),
                        '⟦tun.N⟧': ('1 can', '1 can (about 130 g drained)', 'علبة', 'علبة (حوالي 130 جرام مصفّية)'),
                        '⟦tom.NP⟧': ('⟦tom.cool⟧', '⟦tom.cool⟧ (about ⟦tom.coolg⟧ g)', '⟦tom.coolA⟧', '⟦tom.coolA⟧ (حوالي ⟦tom.coolg⟧ جرام)'),
                        '⟦cuc.NP⟧': ('3', '3 (about ⟦cuc.g3⟧ g)', '3', '3 (حوالي ⟦cuc.g3⟧ جرام)'),
                        'Onion': ('1 small', '1 small (about 70 g)', '1 صغيرة', '1 صغيرة (حوالي 70 جرام)'),
                        '⟦gar.N⟧': ('⟦gar.cl5⟧', '⟦gar.cl5⟧⟦gar.cl5g⟧', '⟦gar.cl5A⟧', '⟦gar.cl5A⟧⟦gar.cl5gA⟧'),
                        'Lemons': ('2', '2 (about 60 g)', '2', '2 (حوالي 60 جرام)'),
                        '⟦ora.N⟧': ('⟦ora.cnt⟧', '⟦ora.cnt⟧ (⟦ora.gw⟧)', '⟦ora.cnt⟧', '⟦ora.cnt⟧ (⟦ora.gwA⟧)'),
                        '⟦yog.N⟧': ('⟦yog.cup⟧', '⟦yog.cupg⟧', '⟦yog.cupA⟧', '⟦yog.cupgA⟧'),
                    }
                else:
                    rules = {
                        '⟦shr.NS⟧': ('⟦shr.#200+200⟧ g', '⟦shr.#200+200⟧ g⟦shr.wkM⟧', '⟦shr.#200+200⟧ جرام', '⟦shr.#200+200⟧ جرام⟦shr.wkMA⟧'),
                        '⟦tun.N⟧': ('3 cans', '3 cans (about 130 g drained each)', '3 علب', '3 علب (حوالي 130 جرام مصفّية كل علبة)'),
                        '⟦qar.N⟧': ('⟦qar.~150+150+150+150+150+100+100+100⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧⟦qar.wkM⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧⟦qar.wkMA⟧'),
                        'Eggs': ('10', '10 (about 600 g)', '10', '10 (حوالي 600 جرام)'),
                        'Canned ful medames': ('1 can', '1 can (about 400 g)', 'علبة', 'علبة (حوالي 400 جرام)'),
                        '⟦chp.N⟧': ('1 can', '1 can (about 400 g; 240 g drained)', 'علبة', 'علبة (حوالي 400 جرام، 240 جرام بعد التصفية)'),
                        'Onions': ('1 medium and 4 small', '1 medium and 4 small, about 400 g', '1 وسط و4 صغيرين', '1 وسط و4 صغيرين، حوالي 400 جرام'),
                        '⟦gar.N⟧': ('⟦gar.shop⟧', '⟦gar.shop⟧⟦gar.shopW⟧', '⟦gar.shopA⟧', '⟦gar.shopA⟧⟦gar.shopWA⟧'),
                        'Lemons': ('20 small baladi lemons', '20 small baladi lemons, about 600 g', '20 لمونة بلدي صغيرة', '20 لمونة بلدي صغيرة، حوالي 600 جرام'),
                        '⟦ora.NP⟧': ('⟦ora.cnt6⟧', '⟦ora.cnt6⟧, about ⟦ora.gw6⟧', '⟦ora.cnt6⟧', '⟦ora.cnt6⟧، حوالي ⟦ora.gw6A⟧'),
                    }
                    if re_[0] == '⟦chk.CBF⟧':
                        old = re_[2]
                        new = old.replace('⟧ g (⟦chk.into⟧', '⟧ g⟦chk.wkCnt⟧ (⟦chk.into⟧', 1)
                        assert new != old; setcell(re_, 2, old, new, where)
                        olda = ra[1]; newa = olda.replace('⟧ جرام (⟦chk.intoA⟧', '⟧ جرام⟦chk.wkCntA⟧ (⟦chk.intoA⟧', 1)
                        assert newa != olda; setcell(ra, 1, olda, newa, where)
                        continue
                r = rules.get(re_[0]) or rules.get(name)
                if r:
                    setcell(re_, 2, r[0], r[1], where)
                    setcell(ra, 1, r[2], r[3], where)

    # the Groceries tab's lists: the week's food (both lists) and the first week's kitchen basics. The eggs, tuna and
    # fruit lines are left as they are here: the week's make-up changes their counts by matching the bare count, and
    # the page adds their weights after that (as it does for the onions, garlic and lemons)
    for key in ('first', 'weekly'):
        GE, GA = D['en'][key]['groups'], D['ar'][key]['groups']
        rows_e, rows_a = GE[0]['rows'], GA[0]['rows']
        food = {
            3: ('⟦shr.#200+200⟧ g', '⟦shr.#200+200⟧ g⟦shr.wkM⟧', '⟦shr.#200+200⟧ جرام', '⟦shr.#200+200⟧ جرام⟦shr.wkMA⟧'),
            6: ('⟦qar.~150+150+150+150+150+100+100+100⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧⟦qar.wkM⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧', '⟦qar.~150+150+150+150+150+100+100+100⟧⟦qar.wkMA⟧'),
            11: ('1 can', '1 can (about 400 g)', 'علبة', 'علبة (حوالي 400 جرام)'),
            12: ('1 can', '1 can (about 400 g; 240 g drained)', 'علبة', 'علبة (حوالي 400 جرام، 240 جرام بعد التصفية)'),
        }
        for i, (o_e, n_e, o_a, n_a) in food.items():
            setcell(rows_e[i], 2, o_e, n_e, '%s food r%d' % (key, i))
            setcell(rows_a[i], 1, o_a, n_a, '%s food r%d' % (key, i))
        if key == 'first':
            be, ba = GE[1]['rows'], GA[1]['rows']
            for re_, ra in zip(be, ba):
                n = plain(re_[0])
                if re_[2] == '1 bottle':
                    setcell(re_, 2, '1 bottle', '1 bottle (about 1 liter, 900 g)', 'first basics ' + n); setcell(ra, 1, 'إزازة', 'إزازة (حوالي لتر، 900 جرام)', 'first basics ' + n)
                elif re_[2] == '1 pack':
                    setcell(re_, 2, '1 pack', '1 pack (about 1 kg)', 'first basics ' + n); setcell(ra, 1, 'كيس', 'كيس (حوالي 1 كيلو)', 'first basics ' + n)
                elif re_[2] == '1 small pack':
                    setcell(re_, 2, '1 small pack', '1 small pack (25 to 50 g)', 'first basics ' + n); setcell(ra, 1, 'باكو صغير', 'باكو صغير (25 لـ50 جرام)', 'first basics ' + n)
    return changes


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    m = re.search(r'(<script type="application/json" id="plan-data">)(.*?)(</script>)', h, re.S)
    assert m, 'no plan data'
    raw = m.group(2)
    D = json.loads(raw)
    assert json.dumps(D, ensure_ascii=False).replace('</', '<\\/') == raw, 'unexpected serialization'
    ch = transform(D)
    new = json.dumps(D, ensure_ascii=False).replace('</', '<\\/')
    h = h[:m.start(2)] + new + h[m.end(2):]
    open(dst, 'w', encoding='utf-8').write(h)
    print('%d cells changed -> %s' % (len(ch), dst))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
