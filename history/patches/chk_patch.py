"""Dec 3, late: chicken in place of the shrimp, done properly.

- Every chicken option in the shrimp's place (breast, breast on the bone, boneless thighs, a thigh or leg on the bone), each
  with an omega-3 capsule for the shrimp's omega-3 (counted in the nutrition).
- Whole pieces, seasoned the way the shrimp are, air-fried, sliced (the bone ones: meat off the bone). No cubes, no "spread
  them flat before you freeze it".
- Picked for one meal, or after that week's food was bagged (or with the food bought day by day), the chicken comes from the
  fridge: "from the fridge", "1 piece", no thawing. Picked before Saturday's bagging, it is bagged with the rest and
  defrosted in the microwave on the day, like Monday's chicken.

Usage: python3 chk_patch.py IN.html OUT.html  (site, offline file and artifact page)
"""
import json, re, sys

PILL_O3 = 0.3          # g EPA+DHA in one standard 1,000 mg fish-oil capsule
SHR_G, SHR_K = 200, 85  # the shrimp in the meal: 200 g frozen, 85 kcal per 100 g

def thaw(mins, bone):
    en = ': straight from the freezer into the microwave on the defrost setting for %s minutes, turning it once%s; then pat it dry%s' % (
        mins, ", until it's soft right through to the bone" if bone else '', ' and cut 2 deep slits down to the bone on each side' if bone else '')
    a, b = mins.split('–')
    ar = ': من الفريزر على طول في الميكروويف على وضع التسييح (الديفروست) من %s لـ %s دقايق، واقلبها مرة%s؛ وبعدين نشّفها%s' % (
        a, b, '، لحد ما تطري لحد العضم' if bone else '', ' واعمل شقّين عميقين لحد العضم في كل ناحية' if bone else '')
    return en, ar

def fresh(prep, prepA, how, howA):
    return {'prep': prep, 'prepA': prepA, 'src': ', from the fridge', 'srcA': '، من التلاجة', 'how': how, 'howA': howA,
            'satE': "Today's ⟦mol.n⟧ bag is the one from last week's freezer.",
            'satEA': 'كيس ⟦mol.ANA⟧ بتاع النهارده هو اللي من فريزر الأسبوع اللي فات.'}

PILL = {'pill': " Take 1 omega-3 capsule with this meal: it stands in for the shrimp's omega-3.",
        'pillA': ' خد كبسولة أوميجا 3 مع الأكل ده: بدل الأوميجا 3 اللي كانت في الجمبري.'}
CHK_WORDS = {'T': 'Chicken', 'n': 'chicken', 'n0A': 'فراخ', 'ANA': 'الفراخ', 'hA': 'ها', 'splitA': 'مقسومة'}

def chicken_alt(id_, en, ar, k, y, note, noteA, f, fr):
    ff = dict(CHK_WORDS); ff.update(PILL); ff.update(f)
    return {'id': id_, 'en': en, 'ar': ar, 'k': k, 'y': y, 'mode': 'kcal', 'note': {'en': note, 'ar': noteA}, 'f': ff, 'fresh': fr}

ALTS = []
t_en, t_ar = thaw('4–5', False)
ALTS.append(chicken_alt(
    'chicken', 'Chicken breast, with an omega-3 capsule', 'صدر فراخ، مع كبسولة أوميجا 3', 120, 0.72,
    "Molokhia with chicken is the classic. One whole piece, seasoned the way the shrimp are: about 15 minutes in the air fryer. Take 1 omega-3 capsule with the meal, for the shrimp's omega-3.",
    'الملوخية بالفراخ هي الأصل. حتة واحدة كاملة، متتبلة زي الجمبري: حوالي ربع ساعة في الإير فراير. خد كبسولة أوميجا 3 مع الأكل، بدل الأوميجا 3 اللي في الجمبري.',
    {'NS': 'Chicken breast, boneless, skinless (for the molokhia)', 'NSA': 'صدور فراخ مخلية من غير جلد (للملوخية)',
     'N': 'Chicken breast, boneless', 'NA': 'صدر فراخ مخلي',
     'them': 'it', 'toss': 'rub it all over with', 'tossA': 'ادعكها من الناحيتين',
     'prep': t_en, 'prepA': t_ar,
     'time': "14–16 minutes; flip it at 8 minutes. It's done when there's no pink in the thickest part. Let it rest 3 minutes, then slice it.",
     'timeA': 'من 14 لـ 16 دقيقة؛ اقلبها عند الدقيقة 8. تبقى استوت لما ميبقاش فيها أي لون وردي في أتخن حتة. سيبها ترتاح 3 دقايق، وبعدين قطّعها شرايح.',
     'wkM': ' (about 1½ breasts)', 'wkMA': ' (حوالي صدر ونص)'},
    fresh(': pat it dry', ': نشّفها', '1 piece', 'حتة واحدة')))
t_en, t_ar = thaw('6–7', True)
ALTS.append(chicken_alt(
    'chkbone', 'Chicken breast on the bone, with an omega-3 capsule', 'صدر فراخ بالعضم، مع كبسولة أوميجا 3', 96, 0.58,
    "From home or bought on the bone: skin off, weighed with the bone (a fifth of it is bone, so more of it). About 25 minutes in the air fryer, then the meat comes off the bone. Take 1 omega-3 capsule with the meal, for the shrimp's omega-3.",
    'من البيت أو متشري بالعضم: من غير الجلد، ومتوزن بالعضم (خُمسه عضم، فالكمية أكتر). حوالي 25 دقيقة في الإير فراير، وبعدين اللحم يتشال من على العضم. خد كبسولة أوميجا 3 مع الأكل، بدل الأوميجا 3 اللي في الجمبري.',
    {'NS': 'Chicken breast on the bone (for the molokhia)', 'NSA': 'صدور فراخ بالعضم (للملوخية)',
     'N': 'Chicken breast on the bone, skin off', 'NA': 'صدر فراخ بالعضم من غير جلد',
     'them': 'it', 'toss': 'rub it all over with', 'tossA': 'ادعكها من الناحيتين',
     'prep': t_en, 'prepA': t_ar,
     'time': "24–27 minutes; flip it at 12 minutes. Check it at the bone: the meat right by the bone white, not pink, and the juice clear; if not, 5 more minutes. The molokhia waits for it with the lid on. Let it rest 3 minutes, then cut the meat off the bone and slice it.",
     'timeA': 'من 24 لـ 27 دقيقة؛ اقلبها عند الدقيقة 12. اتأكد عند العضم: اللحم اللي جنب العضم أبيض مش وردي، والعصارة رايقة؛ لو لسه، 5 دقايق كمان. الملوخية تستناها وعليها الغطا. سيبها ترتاح 3 دقايق، وبعدين شيل اللحم من على العضم وقطّعه شرايح.',
     'wkM': ' (about 1 breast)', 'wkMA': ' (حوالي صدر واحد)'},
    fresh(': pat it dry and cut 2 deep slits down to the bone on each side', ': نشّفها واعمل شقّين عميقين لحد العضم في كل ناحية', '1 piece', 'حتة واحدة')))
t_en, t_ar = thaw('4–5', False)
ALTS.append(chicken_alt(
    'chkthigh', 'Chicken thighs, boneless, with an omega-3 capsule', 'وراك فراخ مخلية، مع كبسولة أوميجا 3', 135, 0.75,
    "A little fattier than breast, so a little less of it, and juicier. About 17 minutes in the air fryer. Take 1 omega-3 capsule with the meal, for the shrimp's omega-3.",
    'فيها دهون أكتر شوية من الصدر، فالكمية أقل شوية، وطرية أكتر. حوالي 17 دقيقة في الإير فراير. خد كبسولة أوميجا 3 مع الأكل، بدل الأوميجا 3 اللي في الجمبري.',
    {'NS': 'Chicken thighs, boneless, skinless (for the molokhia)', 'NSA': 'وراك فراخ مخلية من غير جلد (للملوخية)',
     'N': 'Chicken thighs, boneless, skinless', 'NA': 'وراك فراخ مخلية من غير جلد',
     'them': 'them', 'toss': 'toss them with', 'tossA': 'قلّبها',
     'prep': t_en.replace('turning it once; then pat it dry', 'turning them once; then pat them dry'), 'prepA': t_ar,
     'time': "16–18 minutes; flip them at 9 minutes. They're done when there's no pink inside. Let them rest 3 minutes, then slice them.",
     'timeA': 'من 16 لـ 18 دقيقة؛ اقلبها عند الدقيقة 9. تبقى استوت لما ميبقاش فيها أي لون وردي جوه. سيبها ترتاح 3 دقايق، وبعدين قطّعها شرايح.',
     'wkM': ' (about 4 thighs)', 'wkMA': ' (حوالي 4 وراك)'},
    fresh(': pat them dry', ': نشّفها', '2 pieces', 'حتتين')))
t_en, t_ar = thaw('6–7', True)
ALTS.append(chicken_alt(
    'chkleg', 'Chicken thigh or leg on the bone, with an omega-3 capsule', 'ورك فراخ بالعضم، مع كبسولة أوميجا 3', 95, 0.53,
    "From home or bought on the bone: skin off, weighed with the bone. Juicier than breast, with more bone, so more of it. About 28 minutes in the air fryer, then the meat comes off the bone. Take 1 omega-3 capsule with the meal, for the shrimp's omega-3.",
    'من البيت أو متشري بالعضم: من غير الجلد، ومتوزن بالعضم. أطرى من الصدر والعضم فيه أكتر، فالكمية أكتر. حوالي 28 دقيقة في الإير فراير، وبعدين اللحم يتشال من على العضم. خد كبسولة أوميجا 3 مع الأكل، بدل الأوميجا 3 اللي في الجمبري.',
    {'NS': 'Chicken thighs or legs on the bone (for the molokhia)', 'NSA': 'وراك فراخ بالعضم (للملوخية)',
     'N': 'Chicken thigh or leg on the bone, skin off', 'NA': 'ورك فراخ بالعضم من غير جلد',
     'them': 'it', 'toss': 'rub it all over with', 'tossA': 'ادعكها من الناحيتين',
     'prep': t_en, 'prepA': t_ar,
     'time': "26–30 minutes; flip it at 14 minutes. Check it at the bone: cut into the thickest part, right down to the bone; the meat there no longer pink and the juice clear; if not, 5 more minutes. The molokhia waits for it with the lid on. Let it rest 3 minutes, then cut the meat off the bone.",
     'timeA': 'من 26 لـ 30 دقيقة؛ اقلبها عند الدقيقة 14. اتأكد عند العضم: افتح أتخن حتة لحد العضم؛ اللحم اللي هناك ميبقاش وردي والعصارة رايقة؛ لو لسه، 5 دقايق كمان. الملوخية تستناها وعليها الغطا. سيبها ترتاح 3 دقايق، وبعدين شيل اللحم من على العضم.',
     'wkM': ' (about 2 thighs)', 'wkMA': ' (حوالي وركين)'},
    fresh(': pat it dry and cut 2 deep slits down to the bone on each side', ': نشّفها واعمل شقّين عميقين لحد العضم في كل ناحية', '1 piece', 'حتة واحدة')))

# the shrimp's own words for the new tokens (calamari and tilapia use them as they are)
SHR_F = {'src': ', ⟦sw.PdayE⟧ bag from the freezer', 'srcA': '، كيس ⟦sw.PdayA⟧ من الفريزر', 'how': '1 bag', 'howA': 'كيس',
         'them': 'them', 'toss': 'toss with', 'tossA': 'قلّب⟦shr.hA⟧', 'pill': '', 'pillA': '', 'splitA': 'مقسوم',
         'satE': "Today's ⟦shr.n⟧ bag and ⟦mol.n⟧ bag are the ones from last week's freezer.",
         'satEA': 'كيس ⟦shr.ANA⟧ وكيس ⟦mol.ANA⟧ بتوع النهارده هما اللي من فريزر الأسبوع اللي فات.'}

def o3_for(base_vec, k):
    v = list(base_vec)
    grams = SHR_G * SHR_K / k
    v[14] = round(v[14] + PILL_O3 * 100 / grams, 3)   # o3 column
    return v


def transform(D):
    shr = D['ing']['shr']
    for key in SHR_F:
        assert key not in shr['f'], key
    shr['f'].update(SHR_F)
    rest = [a for a in shr['alts'] if a['id'] != 'chicken']
    assert [a['id'] for a in rest] == ['calamari', 'tilapia'], [a['id'] for a in rest]
    shr['alts'] = ALTS + rest
    F = D['nut']['foods'],
    F = D['nut']['foods']
    assert D['nut']['cols'][14] == 'o3'
    F['shr.chicken'] = o3_for(F['chk'], 120)
    F['shr.chkbone'] = o3_for(F['chk.bone'], 96)
    F['shr.chkthigh'] = o3_for(F['chk.thigh'], 135)
    F['shr.chkleg'] = o3_for(F['chk.leg'], 95)
    for lang in ('en', 'ar'):
        for d, bi in ((4, 2), (6, 3)):
            b = D[lang]['days'][d]['blocks'][bi]
            rows = b['body'][2]['rows']; r = rows[0]
            if lang == 'en':
                assert r[0] in ('⟦shr.N⟧, ⟦sw.PdayE⟧ bag from the freezer', "⟦shr.N⟧, today's bag from the freezer"), r[0]
                assert r[2] == '1 bag'
                r[0] = '⟦shr.N⟧⟦shr.src⟧'; r[2] = '⟦shr.how⟧'
            else:
                assert r[0] in ('⟦shr.NA⟧، كيس ⟦sw.PdayA⟧ من الفريزر', '⟦shr.NA⟧، كيس النهارده من الفريزر'), r[0]
                assert r[1] == 'كيس'
                r[0] = '⟦shr.NA⟧⟦shr.srcA⟧'; r[1] = '⟦shr.howA⟧'
            it = b['body'][3]['items']
            if lang == 'en':
                old = 'Squeeze one lemon over them, then toss with the ⟦gar.cr2⟧'
                assert it[3].count(old) == 1, it[3]
                it[3] = it[3].replace(old, 'Squeeze one lemon over ⟦shr.them⟧, then ⟦shr.toss⟧ the ⟦gar.cr2⟧')
                assert it[6] == 'Plate: ⟦mol.n⟧ in a bowl with the ⟦shr.n⟧ on top, the rice and the salad beside it.', it[6]
                it[6] += '⟦shr.pill⟧'
            else:
                old = 'وبعدين قلّب⟦shr.hA⟧ مع'
                assert it[3].count(old) == 1, it[3]
                it[3] = it[3].replace(old, 'وبعدين ⟦shr.tossA⟧ مع')
                assert it[6] == 'الطبق: ⟦mol.ANA⟧ في طبق عميق و⟦shr.ANA⟧ فوقها، والرز والسلطة جنبها.', it[6]
                it[6] += '⟦shr.pillA⟧'
            if d == 6:
                p = b['body'][1]
                if lang == 'en':
                    old = "Today's ⟦shr.n⟧ bag and ⟦mol.n⟧ bag are the ones from last week's freezer."
                    assert p['html'].endswith(old), p['html']
                    p['html'] = p['html'][:-len(old)] + '⟦shr.satE⟧'
                else:
                    old = 'كيس ⟦shr.ANA⟧ وكيس ⟦mol.ANA⟧ بتوع النهارده هما اللي من فريزر الأسبوع اللي فات.'
                    assert p['html'].endswith(old), p['html']
                    p['html'] = p['html'][:-len(old)] + '⟦shr.satEA⟧'
    # the first Saturday's bagging (the "before you start" guide keeps its own words)
    it = D['ar']['before']['blocks'][1]['body'][0]['items']
    assert it[2].count('⟦shr.ANA⟧ مقسوم على كيسين 200 جرام') == 1
    it[2] = it[2].replace('⟦shr.ANA⟧ مقسوم على كيسين 200 جرام', '⟦shr.ANA⟧ ⟦shr.splitA⟧ على كيسين ⟦shr.#200⟧ جرام')
    it = D['en']['before']['blocks'][1]['body'][0]['items']
    assert it[2].count('the ⟦shr.n⟧ split into two 200 g bags') == 1
    it[2] = it[2].replace('the ⟦shr.n⟧ split into two 200 g bags', 'the ⟦shr.n⟧ split into two ⟦shr.#200⟧ g bags')


CODE = [
    # Saturday's bagging, in Arabic: the chicken is feminine
    ('bag-ar',
     """      za.push('⟦shr.ANA⟧ مقسوم على كيسين ⟦shr.#200⟧ جرام (غدا '""",
     """      za.push('⟦shr.ANA⟧ ⟦shr.splitA⟧ على كيسين ⟦shr.#200⟧ جرام (غدا '"""),
    # the engine: a replacement's "fresh" words
    ('eng-freshen',
     """  // the arrangement with recipe r on day d, the rest of the week as it is""",
     """  // Dec 3: a replacement bought (or taken from home) fresh for its meal, not bagged on Saturday: its "fresh" words
  function freshen(subs, keys) {
    (keys || []).forEach(function (g) { var a = subs[g]; if (a && a.fresh) { a = clone(a); a.f = Object.assign({}, a.f, a.fresh); subs[g] = a; } });
    return subs;
  }
  // the arrangement with recipe r on day d, the rest of the week as it is"""),
    ('eng-export',
     """    altDef: altDef, altList: altList, altSubs: altSubs, measure: measure,""",
     """    altDef: altDef, altList: altList, altSubs: altSubs, freshen: freshen, measure: measure,"""),
    # which replacements on a card are fresh
    ('ctx',
     """    return { k: k, d: d, bi: bi, arr: arr, store: storeFor(k), shopK: S, mk: mk, map: subMap(S, mk), next: addK(k, 7) };""",
     """    return { k: k, d: d, bi: bi, arr: arr, store: storeFor(k), shopK: S, mk: mk, map: subMap(S, mk), fresh: shop ? [] : subFresh(S, mk), next: addK(k, 7) };"""),
    ('subfresh',
     """  // a week's meals use what was bought the Saturday before; Saturday's shopping and bagging use that day's shop""",
     """  // Dec 3: a replacement is bought (or taken from home) fresh for its meal, not bagged with Saturday's food, when it was
  // picked for that one meal (or one line of the list), picked for the week or for good after that week's food was bagged
  // (Saturday's bagging), or when the food is bought day by day. Its card says so: from the fridge, no thawing.
  function bagCut(S) { var bl = META.days[6].blocks[2]; return tsAt(parseYmd(S), bl && bl.win ? bl.win[0] : 840); }
  function subFresh(S, mk) {
    var s = state && state.sub, out = [];
    if (!s) return out;
    var m = (mk && s.meal[mk]) || {}, w = s.wk[S] || {}, at = s.at || {}, cut = bagCut(S), eff = Object.assign({}, s.perm, w, m);
    Object.keys(eff).forEach(function (g) {
      if (!eff[g] || eff[g] === 'orig') return;
      if (m[g] != null || buyDay()) { out.push(g); return; }
      var t = w[g] != null ? at[S + '|' + g] : at['*|' + g];
      if (t && t > cut) out.push(g);
    });
    return out;
  }
  // a week's meals use what was bought the Saturday before; Saturday's shopping and bagging use that day's shop"""),
    ('blockat',
     """    var b = ENG.dayBlock(lang, d, bi, { arr: x.arr, perm: arrFor(x.next), store: x.store, subs: ENG.resolve(x.map), mk: mk,""",
     """    var b = ENG.dayBlock(lang, d, bi, { arr: x.arr, perm: arrFor(x.next), store: x.store, subs: ENG.freshen(ENG.resolve(x.map), x.fresh), mk: mk,"""),
    # when a replacement for the week, or for good, was picked
    ('rep-at',
     """    anchorMk(before, scope === 'line' ? (x.line.k === weekKeys().cur ? x.line.cards : null) : x && x.mk && x.k === weekKeys().cur ? [x.d + '-' + x.bi] : null);""",
     """    if (scope === 'all' || scope === 'week') { if (!sb.at) sb.at = {}; sb.at[(scope === 'all' ? '*' : x.shopK) + '|' + g] = Date.now(); }
    anchorMk(before, scope === 'line' ? (x.line.k === weekKeys().cur ? x.line.cards : null) : x && x.mk && x.k === weekKeys().cur ? [x.d + '-' + x.bi] : null);"""),
    ('norm-at',
     """        var m = cleanMap(x[s][k], true);
        if (Object.keys(m).length) o[s][k] = m;
      });
    });
    return o;""",
     """        var m = cleanMap(x[s][k], true);
        if (Object.keys(m).length) o[s][k] = m;
      });
    });
    if (x.at && typeof x.at === 'object') Object.keys(x.at).forEach(function (k) {
      var v = +x.at[k];
      if (/^(\\*|\\d{4}-\\d{2}-\\d{2})\\|[a-z]{2,4}$/.test(k) && v > 0) { if (!o.at) o.at = {}; o.at[k] = v; }
    });
    return o;"""),
]


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    m = re.search(r'(<script type="application/json" id="plan-data">)(.*?)(</script>)', h, re.S)
    D = json.loads(m.group(2).replace('<\\/', '</'))
    transform(D)
    js = json.dumps(D, ensure_ascii=False).replace('</', '<\\/')
    h = h[:m.start(2)] + js + h[m.end(2):]
    bad = []
    for name, old, new in CODE:
        n = h.count(old)
        if n != 1:
            bad.append('%s: found %d times' % (name, n)); continue
        h = h.replace(old, new)
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad)); sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('chicken -> %s (%d bytes)' % (dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
