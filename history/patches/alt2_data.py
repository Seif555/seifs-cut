"""Dec 3: more meals to pick from, for every meal of the day. The data half of alt2_patch.py.

New foods (with their nutrition per 100 g), and 16 new meals in English and Egyptian Arabic, built the way the plan's own
cards are: an ingredient table (everyday measure and grams, tagged for the nutrition), and the steps in order.
"""

def B(s):
    return '<bdi lang="ar" dir="rtl">' + s + '</bdi>'

# ---------------------------------------------------------------- new foods
# per 100 g, in the order of nut.cols: kcal prot fat fib ca mg k fe zn vc ve va fol b12 o3 b1 b2 b3 b6 se vk
NEW_NUT = {
    'gbn': [31, 1.8, 0.2, 2.7, 37, 25, 211, 1.0, 0.24, 12.2, 0.41, 35, 33, 0, 0, 0.08, 0.1, 0.73, 0.14, 0.6, 43],
    'pea': [63, 3.5, 0.3, 3.8, 26, 18, 220, 1.0, 0.52, 13.2, 0.28, 397, 43, 0, 0, 0.19, 0.08, 1.59, 0.12, 0.6, 18.5],
    'okr': [33, 1.9, 0.2, 3.2, 82, 57, 299, 0.62, 0.58, 23, 0.27, 36, 60, 0, 0, 0.2, 0.06, 1.0, 0.22, 0.7, 31.3],
    'zuc': [17, 1.2, 0.3, 1.0, 16, 18, 261, 0.37, 0.32, 17.9, 0.12, 10, 24, 0, 0, 0.05, 0.14, 0.45, 0.16, 0.2, 4.3],
    'car': [41, 0.9, 0.2, 2.8, 33, 12, 320, 0.3, 0.24, 5.9, 0.66, 835, 19, 0, 0, 0.07, 0.06, 0.98, 0.14, 0.1, 13.2],
    'pep': [20, 0.9, 0.2, 1.7, 10, 10, 175, 0.34, 0.13, 80.4, 0.37, 18, 10, 0, 0, 0.06, 0.03, 0.48, 0.22, 0, 7.4],
    'pot': [77, 2.0, 0.1, 2.1, 12, 23, 425, 0.81, 0.3, 19.7, 0.01, 0, 15, 0, 0, 0.08, 0.03, 1.05, 0.3, 0.4, 2.0],
    'tpa': [82, 4.3, 0.5, 4.1, 36, 42, 1014, 2.98, 0.63, 21.9, 4.3, 76, 12, 0, 0, 0.06, 0.15, 3.08, 0.22, 5.3, 11.4],
    'bef': [176, 20.0, 10.0, 0, 12, 20, 321, 2.2, 4.8, 0, 0.2, 0, 7, 2.2, 0.02, 0.04, 0.15, 5.4, 0.37, 15, 1.0],
    'tah': [595, 17.0, 53.8, 9.3, 426, 95, 414, 8.95, 4.62, 0, 0.25, 3, 98, 0, 0, 1.22, 0.47, 5.45, 0.15, 34.4, 0],
    'til': [96, 20.1, 1.7, 0, 10, 27, 302, 0.6, 0.3, 0, 0.4, 0, 24, 1.6, 0.13, 0.04, 0.06, 3.9, 0.16, 42, 1.4],
}

def food(en, ar, k, y, pack=None, packA=None):
    o = {'en': en, 'ar': ar, 'k': k, 'y': y, 'f': {}, 'alts': [], 'noRep': True, 'noSkip': True}
    o['buy'] = {'pack': pack, 'packA': packA} if pack else {}
    return o

NEW_ING = {
    'gbn': food('Green beans, frozen', 'فاصوليا خضرا مجمدة', 31, 1.0, '400 g bags', 'أكياس 400 جرام'),
    'pea': food('Peas and carrots, frozen', 'بسلة وجزر مجمدين', 63, 1.0, '400 g bags', 'أكياس 400 جرام'),
    'okr': food('Okra, frozen (small)', 'بامية مجمدة (زيرو)', 33, 1.0, '400 g bags', 'أكياس 400 جرام'),
    'zuc': food('Zucchini', 'كوسة', 17, 1.0),
    'car': food('Carrot', 'جزر', 41, 1.0),
    'pep': food('Green pepper', 'فلفل أخضر رومي', 20, 1.0),
    'pot': food('Potato', 'بطاطس', 77, 1.0),
    'tpa': food('Tomato paste', 'صلصة طماطم', 82, 1.0, 'jars or sachets', 'برطمان أو أكياس'),
    'bef': food('Lean minced beef', 'لحمة مفرومة قليلة الدهن', 176, 0.75),
    'tah': food('Tahini', 'طحينة', 595, 1.0, 'jars', 'برطمان'),
    'til': food('Tilapia fillets, frozen', 'فيليه بلطي مجمد', 96, 0.8),
}

# ---------------------------------------------------------------- rows used by many meals (EN row, AR row, tag, amount)
def row(en, ar, how, howA, g, gA, tag=None, amt=None):
    return ([en, B(ar.split('،')[0] if tag is None else ar), how, g], [ar, howA, gA], tag, amt)

def R(enName, arTable, arName, how, howA, g, gA, tag=None, amt=None):
    """enName: the English line; arTable: the Arabic name shown in the English table; arName: the Arabic line"""
    return ([enName, B(arTable), how, g], [arName, howA, gA], tag, amt)

CHK = lambda gr: R('⟦chk.CBF⟧, from the fridge', '⟦chk.RFmA⟧', '⟦chk.RFA⟧، من التلاجة',
                   'the ⟦chk.#%d⟧ g ⟦chk.pc⟧' % gr, '⟦chk.pcA⟧ الـ⟦chk.#%d⟧ جرام' % gr, '⟦chk.#%d⟧ g' % gr, '⟦chk.#%d⟧ جرام' % gr, 'chk', gr)
RICE = [R('⟦ric.Nd⟧', '⟦ric.nA⟧', '⟦ric.NdA⟧', '40 g (3 level tablespoons, a little under ¼ measuring cup)',
          '40 جرام (3 معالق كبيرة مسطوحة، أقل شوية من ربع كوباية قياس)', '⟦ric.boxg⟧ g cooked', '⟦ric.boxg⟧ جرام مطبوخ', 'ric', 120),
        R('Water, for the rice', 'مية', 'مية للرز', '⟦ric.w1cup⟧', '⟦ric.w1cupA⟧', '⟦ric.w1⟧ g', '⟦ric.w1⟧ جرام', 'ric', 150)]
RICE_STEP = ('Rice first: rinse it in a sieve until the water runs clear. Small pot: the rice, the ⟦ric.w1⟧ g of water and a pinch of salt. Bring it to the boil, then turn the heat to the lowest and put the lid on: ⟦ric.t1⟧. Then turn it off and leave the lid on until you eat.',
             'الرز الأول: اغسله في المصفاية لحد ما المية تنزل صافية. في حلة صغيرة: الرز والـ⟦ric.w1⟧ جرام مية ورشة الملح. سيبها لحد ما تغلي، وبعدين وطّي النار على الآخر وغطّيها: ⟦ric.t1A⟧. وبعدين اطفي النار وسيب الغطا عليها لحد ما تاكل.')
ORA = R('⟦ora.N⟧', '⟦ora.NA⟧', '⟦ora.NA⟧', '⟦ora.cnt⟧', '⟦ora.cnt⟧', '⟦ora.gw⟧', '⟦ora.gwA⟧', 'ora', 1)
ORA_STEP = ('Eat the ⟦ora.the⟧ after the meal.', 'كُل ⟦ora.ANA⟧ بعد الأكل.')
TOM = R('⟦tom.N⟧', '⟦tom.NA⟧', '⟦tom.NA⟧', '1', '1', '⟦tom.#120⟧ g', '⟦tom.#120⟧ جرام', 'tom', 120)
CUC = R('⟦cuc.N⟧', '⟦cuc.NA⟧', '⟦cuc.NA⟧', '1', '1', '⟦cuc.#100⟧ g', '⟦cuc.#100⟧ جرام', 'cuc', 100)
OIL = lambda n: R('⟦oil.N⟧', '⟦oil.NA⟧', '⟦oil.NA⟧', '1 teaspoon' if n == 1 else '%d teaspoons' % n, 'معلقة صغيرة' if n == 1 else 'معلقتين صغيرين',
                  '%d g' % (5 * n), '%d جرام' % (5 * n), 'oil', 5 * n)
OIL2 = R('⟦oil.N⟧', '⟦oil.NA⟧', '⟦oil.NA⟧', '2 teaspoons: one for the fish, one for the salad', 'معلقتين صغيرين: واحدة للسمك وواحدة للسلطة', '10 g', '10 جرام', 'oil', 10)
GAR = lambda n, what='', whatA='': R('⟦gar.N⟧' + what, '⟦gar.NA⟧', '⟦gar.NA⟧' + whatA, '⟦gar.c%dc⟧' % n, '⟦gar.c%dcA⟧' % n, '%d g' % (3 * n), '%d جرام' % (3 * n), 'gar', 3 * n)
QAR = lambda g: R('⟦qar.N⟧', '⟦qar.NA⟧', '⟦qar.NA⟧', '⟦qar.@%d⟧' % g, '⟦qar.@%d⟧' % g, '⟦qar.#%d⟧ g' % g, '⟦qar.#%d⟧ جرام' % g, 'qar', g)
BRD_HALF = R('⟦brd.N⟧, from the freezer', '⟦brd.NA⟧', '⟦brd.NA⟧، من الفريزر', '⟦brd.half⟧', '⟦brd.halfA⟧', '45 g', '45 جرام', 'brd', 45)
BRD_ONE = R('⟦brd.N⟧, from the freezer', '⟦brd.NA⟧', '⟦brd.NA⟧، من الفريزر', '⟦brd.one⟧', '⟦brd.oneA⟧', '90 g', '90 جرام', 'brd', 90)
EGGS2 = R('Eggs', 'بيض', 'بيض', '2', '2', 'about 100 g without the shell', 'حوالي 100 جرام من غير القشر')
ONION = lambda how='1 small, chopped small', howA='صغيرة، متقطعة صغير': R('Onion', 'بصلة', 'بصلة', how, howA, 'about 70 g', 'حوالي 70 جرام')
LEMON = lambda n=1, what='', whatA='': R('Lemon' if n == 1 else 'Lemons', 'لمونة' if n == 1 else 'لمون', 'لمونة' if n == 1 else 'لمون',
                                       ('1' if n == 1 else '2') + what, ('1' if n == 1 else '2') + whatA, 'about %d g' % (30 * n), 'حوالي %d جرام' % (30 * n))
TPA = lambda n: R('Tomato paste', 'صلصة طماطم', 'صلصة طماطم', '1 tablespoon' if n == 1 else '2 tablespoons', 'معلقة كبيرة' if n == 1 else 'معلقتين كبار',
                  '%d g' % (15 * n), '%d جرام' % (15 * n), 'tpa', 15 * n)
TAH = R('Tahini', 'طحينة', 'طحينة', '1 tablespoon', 'معلقة كبيرة', '15 g', '15 جرام', 'tah', 15)
WATER = lambda g, cup, cupA, what='', whatA='': R('Water' + what, 'مية', 'مية' + whatA, cup, cupA, '%d g' % g, '%d جرام' % g)
SP = {
    'cumin1': R('Cumin', 'كمون', 'كمون', '1 teaspoon', 'معلقة صغيرة', 'about 2 g', 'حوالي 2 جرام'),
    'cumin½': R('Cumin', 'كمون', 'كمون', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 1 g', 'حوالي 1 جرام'),
    'pap1': R('Paprika', 'بابريكا', 'بابريكا', '1 teaspoon', 'معلقة صغيرة', 'about 2.5 g', 'حوالي 2.5 جرام'),
    'pap½': R('Paprika', 'بابريكا', 'بابريكا', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 1 g', 'حوالي 1 جرام'),
    'cor½': R('Ground coriander', 'كسبرة ناشفة', 'كسبرة ناشفة', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 1 g', 'حوالي 1 جرام'),
    'cor1': R('Ground coriander', 'كسبرة ناشفة', 'كسبرة ناشفة', '1 teaspoon', 'معلقة صغيرة', 'about 2 g', 'حوالي 2 جرام'),
    'pep½': R('Black pepper', 'فلفل إسود', 'فلفل إسود', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 1.5 g', 'حوالي 1.5 جرام'),
    'pep¼': R('Black pepper', 'فلفل إسود', 'فلفل إسود', '1/4 teaspoon', 'ربع معلقة صغيرة', 'under 1 g', 'أقل من 1 جرام'),
    'salt½': R('Salt', 'ملح', 'ملح', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 3 g', 'حوالي 3 جرام'),
    'salt¼': R('Salt', 'ملح', 'ملح', '1/4 teaspoon', 'ربع معلقة صغيرة', 'about 1.5 g', 'حوالي 1.5 جرام'),
    'sp': R('Salt and black pepper', 'ملح وفلفل إسود', 'ملح وفلفل إسود', 'a pinch each', 'رشة من كل واحد', 'under 1 g each', 'أقل من 1 جرام من كل واحد'),
    'thyme': R('Dried thyme', 'زعتر ناشف', 'زعتر ناشف', 'a pinch', 'رشة', 'under 1 g', 'أقل من 1 جرام'),
    'mint½': R('Dried mint', 'نعناع ناشف', 'نعناع ناشف', '1/2 teaspoon', 'نص معلقة صغيرة', 'under 1 g', 'أقل من 1 جرام'),
    'mintp': R('Dried mint, optional', 'نعناع ناشف', 'نعناع ناشف، لو حابب', 'a pinch', 'رشة', 'under 1 g', 'أقل من 1 جرام'),
    'sumac': R('Sumac', 'سماق', 'سماق', '1/2 teaspoon', 'نص معلقة صغيرة', 'about 1.5 g', 'حوالي 1.5 جرام'),
    'cin': R('Ground cinnamon', 'قرفة', 'قرفة', 'a pinch', 'رشة', 'under 1 g', 'أقل من 1 جرام'),
    'parsley': R('Fresh parsley, optional', 'بقدونس فريش', 'بقدونس فريش، لو حابب', 'a few sprigs, chopped', 'كام عود، متقطع', 'about 5 g', 'حوالي 5 جرام'),
}
BREAD_STEP = ('Bread: take half a loaf out of the freezer (it cuts easily while frozen) and warm it: 20 seconds in the microwave. The other half goes back in.',
              'العيش: طلّع نص رغيف من الفريزر (بيتقطع بسهولة وهو متلّج) وسخّنه 20 ثانية في الميكروويف. والنص التاني يرجع الفريزر.')
AIR = ('Air fryer on at 200°C to preheat for 3 minutes.', 'شغّل الإير فراير على 200 درجة يسخن 3 دقايق.')

def P(en, ar):
    return (en, ar)

# ---------------------------------------------------------------- the meals
# each: key, title (en, ar), portion (en, ar) or None, intro (en, ar) or None, when (en, ar), rows, steps, and what the
# picker needs: slots it is offered for, minutes, rice (lunch with rice first), iw (which "start at" line on a work day),
# eggs (how many the egg boiler does at wake-up for a breakfast), pack (the office bag's line, for a snack)
MEALS = []

def meal(**k):
    MEALS.append(k)


# ----- breakfasts
meal(key='bshak', slots=['B'], mins=20, eggs=0,
     title=('Shakshuka and ⟦qar.n⟧', 'شكشوكة و⟦qar.nA⟧'),
     portion=('<strong>Your portion, cooked:</strong> shakshuka about 400 g · ⟦qar.n⟧ ⟦qar.#100⟧ g.',
              '<strong>نصيبك بعد الطبخ:</strong> الشكشوكة حوالي 400 جرام · ⟦qar.ANA⟧ ⟦qar.#100⟧ جرام.'),
     intro=('It takes about 20 minutes.', 'بتاخد حوالي 20 دقيقة.'), when=('11:30 AM', '11:30 الصبح'),
     rows=[EGGS2,
           R('⟦tom.NP⟧', '⟦tom.NA⟧', '⟦tom.NA⟧', '2 medium', '2 وسط', '⟦tom.#240⟧ g', '⟦tom.#240⟧ جرام', 'tom', 240),
           R('Green pepper', 'فلفل أخضر رومي', 'فلفل أخضر رومي', '1', '1', 'about 120 g', 'حوالي 120 جرام', 'pep', 120),
           ONION('1 small', 'صغيرة'), OIL(1), SP['cumin½'], SP['sp'], QAR(100), BRD_HALF],
     steps=[P('Chop the onion and the pepper small, and dice the ⟦tom.thes⟧.', 'قطّع البصلة والفلفل صغير، وقطّع ⟦tom.ANA⟧ مكعبات صغيرة.'),
            P('Non-stick pan on medium with the ⟦oil.n⟧: the onion and pepper for 4–5 minutes, stirring, until soft.',
              'طاسة تيفال على نار متوسطة ب⟦oil.ANA⟧: البصل والفلفل 4–5 دقايق وانت بتقلّب، لحد ما يدبلوا.'),
            P('In go the ⟦tom.thes⟧, the cumin and a pinch of salt and pepper: 6–8 minutes, stirring now and then, until it is a thick sauce.',
              'ضيف ⟦tom.ANA⟧ والكمون ورشة ملح وفلفل: 6–8 دقايق، وقلّب كل شوية، لحد ما تبقى صلصة تقيلة.'),
            P('Make 2 hollows in the sauce with a spoon and crack an egg into each. Lid on, low heat, 4–6 minutes, until the whites are set.',
              'اعمل حفرتين في الصلصة بالمعلقة، واكسر بيضة في كل حفرة. غطّيها، على نار هادية، 4–6 دقايق لحد ما بياض البيض يستوي.'),
            BREAD_STEP,
            P('Plate: the shakshuka, the ⟦qar.n⟧ beside it, and the bread.', 'الطبق: الشكشوكة، و⟦qar.ANA⟧ جنبها، والعيش.')])

meal(key='bomlt', slots=['B'], mins=15, eggs=0,
     title=('Omelette with ⟦mus.m⟧ and onion', 'أومليت ب⟦mus.ANA⟧ والبصل'),
     portion=('<strong>Your portion, cooked:</strong> omelette about 300 g · ⟦qar.n⟧ ⟦qar.#100⟧ g.',
              '<strong>نصيبك بعد الطبخ:</strong> الأومليت حوالي 300 جرام · ⟦qar.ANA⟧ ⟦qar.#100⟧ جرام.'),
     intro=('It takes about 15 minutes.', 'بياخد حوالي 15 دقيقة.'), when=('11:30 AM', '11:30 الصبح'),
     rows=[EGGS2,
           R('⟦mus.N⟧', '⟦mus.NA⟧', '⟦mus.NA⟧', '⟦mus.oneSl⟧', '⟦mus.oneSlA⟧', '⟦mus.g1⟧', '⟦mus.g1A⟧', 'mus', 200),
           ONION(), OIL(1), SP['sp'], SP['thyme'], QAR(100), BRD_HALF, TOM, CUC],
     steps=[P('⟦mus.M⟧: ⟦mus.pan0⟧, ⟦mus.panD⟧.', '⟦mus.ANA⟧: ⟦mus.pan0A⟧، ⟦mus.panDA⟧.'),
            P('Turn it down to medium, and add the ⟦oil.n⟧ and the onion: 3–4 minutes, until soft.',
              'وطّي النار لمتوسطة، وضيف ⟦oil.ANA⟧ والبصل: 3–4 دقايق لحد ما يدبل.'),
            P('Beat the eggs in a bowl with a pinch of salt, pepper and thyme, and pour them over. Lid on, low heat, 3–4 minutes, until set on top. Fold it in half.',
              'اخفق البيض في طبق مع رشة ملح وفلفل وزعتر، وصبّه فوقهم. غطّيها، على نار هادية، 3–4 دقايق لحد ما يستوي من فوق. واقفله نصين.'),
            BREAD_STEP,
            P('Plate: the omelette, the ⟦qar.n⟧ beside it, and the ⟦tc.n⟧ sliced.', 'الطبق: الأومليت، و⟦qar.ANA⟧ جنبه، و⟦tc.A⟧ شرايح.')])

meal(key='bpot', slots=['B'], mins=20, eggs=0,
     title=('Potatoes with eggs, and ⟦qar.n⟧', 'بطاطس بالبيض و⟦qar.nA⟧'),
     portion=('<strong>Your portion, cooked:</strong> potatoes with eggs about 300 g · ⟦qar.n⟧ ⟦qar.#100⟧ g.',
              '<strong>نصيبك بعد الطبخ:</strong> البطاطس بالبيض حوالي 300 جرام · ⟦qar.ANA⟧ ⟦qar.#100⟧ جرام.'),
     intro=('It takes about 20 minutes.', 'بتاخد حوالي 20 دقيقة.'), when=('11:30 AM', '11:30 الصبح'),
     rows=[R('Potato', 'بطاطساية', 'بطاطساية', '1 medium', 'وسط', 'about 150 g', 'حوالي 150 جرام', 'pot', 150),
           EGGS2, ONION(), OIL(1), SP['cumin½'], SP['pap½'], SP['sp'], QAR(100), TOM, CUC],
     steps=[P('Peel the potato and dice it small (1 cm). Into a microwave bowl with 2 tablespoons of water (30 g), covered: 4 minutes on high, until just soft. Drain it.',
              'قشّر البطاطساية وقطّعها مكعبات صغيرة (1 سم). في طبق ميكروويف مع معلقتين كبار مية (30 جرام)، ومتغطية: 4 دقايق على أعلى درجة، لحد ما تطرى بالكاد. وصفّيها.'),
            P('Non-stick pan on medium with the ⟦oil.n⟧: the onion and the potato, 6–8 minutes, turning them now and then, until golden.',
              'طاسة تيفال على نار متوسطة ب⟦oil.ANA⟧: البصل والبطاطس 6–8 دقايق، وقلّبهم كل شوية، لحد ما يدهّبوا.'),
            P('Cumin, paprika and a pinch of salt and pepper over them. Beat the eggs and pour them in; stir gently for 2 minutes, until just set.',
              'رش الكمون والبابريكا ورشة ملح وفلفل. اخفق البيض وصبّه عليهم، وقلّب بالراحة دقيقتين لحد ما يستوي بالكاد.'),
            P('Plate: the potatoes and eggs, the ⟦qar.n⟧ beside them, and the ⟦tc.n⟧ sliced.', 'الطبق: البطاطس بالبيض، و⟦qar.ANA⟧ جنبهم، و⟦tc.A⟧ شرايح.'),
            P('No bread today: the potato is the starch.', 'مفيش عيش النهارده: البطاطس هي النشويات.')])

# ----- lunches (also the Monday and Wednesday dinners)
def stew(key, veg_rows, vegTitle, vegTitleA, simmer, simmerA, extra_first=None, portion_veg=('', ''), coriander=False):
    first = P('Stew: small pot on medium with the ⟦oil.n⟧: the onion, 3–4 minutes until soft, then the ⟦gar.cr2⟧' + (' and the coriander' if coriander else '') + ' for 1 minute.',
              'الطبيخ: حلة صغيرة على نار متوسطة ب⟦oil.ANA⟧: البصل 3–4 دقايق لحد ما يدبل، وبعدين ⟦gar.cr2A⟧' + (' والكسبرة' if coriander else '') + ' دقيقة.')
    meal(key=key, slots=['L', 'O'], mins=40, rice=True, iw='s',
         title=(vegTitle + ' with ⟦chk.c⟧ and rice', vegTitleA + ' ب⟦chk.AFA⟧ ورز'),
         portion=('<strong>Your portion, cooked:</strong> ' + portion_veg[0] + ' · ⟦chk.c⟧ about ⟦chk.%145⟧ g · ⟦ric.n⟧ ⟦ric.boxg⟧ g.',
                  '<strong>نصيبك بعد الطبخ:</strong> ' + portion_veg[1] + ' · ⟦chk.AFA⟧ حوالي ⟦chk.%145⟧ جرام · ⟦ric.ANA⟧ ⟦ric.boxg⟧ جرام.'),
         intro=('It takes about 40 minutes: the rice first, and 15 minutes later the rest.', 'بياخد حوالي 40 دقيقة: الرز الأول، وبعد 15 دقيقة الباقي.'),
         when=('2:20 PM', '2:20 الضهر'),
         rows=[CHK(200)] + veg_rows + [ONION(), GAR(2), TPA(2), WATER(250, 'about 1 measuring cup', 'حوالي كوباية قياس', ', for the stew', ' للطبيخ'), OIL(1),
                                     LEMON(1, ', for the ⟦chk.c⟧', ' لل⟦chk.FA⟧'), SP['pap1'], SP['cumin1'] if not coriander else SP['cor1'], SP['pep½'], SP['salt½']] + RICE + [ORA],
         steps=[RICE_STEP, first,
                P('Stir in the tomato paste for 1 minute, then ' + simmer[0], 'قلّب فيهم الصلصة دقيقة، وبعدين ' + simmerA[0]),
                P('While it cooks, the ⟦chk.c⟧: pat it dry and press the thick end flat with your palm. Squeeze the lemon over it, then rub in the paprika, ' + ('a pinch of salt' if coriander else 'the rest of the cumin, the rest of the salt') + ' and the rest of the pepper.',
                  'وهي بتستوى، ⟦chk.AFA⟧: نشّفها وافرد الحتة التخينة بكف إيدك. اعصر عليها اللمونة، وبعدين ادعكها بالبابريكا و' + ('رشة ملح' if coriander else 'باقي الكمون وباقي الملح') + ' وباقي الفلفل.'),
                P('⟦chk.C⟧ into the air fryer at 200°C for ⟦chk.tA⟧. ⟦chk.done⟧ ⟦chk.slice⟧', '⟦chk.AFA⟧ في الإير فراير على 200 درجة ⟦chk.tAA⟧. ⟦chk.doneA⟧ ⟦chk.sliceA⟧'),
                P('Plate: the rice, the ' + simmer[1] + ' beside it, and the sliced ⟦chk.c⟧ on top.', 'الطبق: الرز، و' + simmerA[1] + ' جنبه، وشرايح ⟦chk.AFA⟧ فوق.'),
                ORA_STEP])

stew('lgbn', [R('Green beans, frozen', 'فاصوليا خضرا مجمدة', 'فاصوليا خضرا مجمدة', 'half a 400 g bag', 'نص كيس 400 جرام', '200 g', '200 جرام', 'gbn', 200)],
     'Green beans', 'فاصوليا خضرا',
     ('the green beans straight from the freezer, the 250 g of water, half the cumin, half the salt and a pinch of pepper. Bring it to the boil, then lid on, low heat, 20–25 minutes, until the beans are soft and the sauce has thickened. The other half of the bag goes back in the freezer.', 'green beans'),
     ('الفاصوليا من الفريزر على طول، والـ250 جرام مية، ونص الكمون ونص الملح ورشة فلفل. سيبها لحد ما تغلي، وبعدين غطّيها ووطّي النار 20–25 دقيقة، لحد ما الفاصوليا تستوي والصلصة تتقل. ونص الكيس التاني يرجع الفريزر.', 'الفاصوليا'),
     portion_veg=('green beans in tomato about 350 g', 'الفاصوليا بالصلصة حوالي 350 جرام'))
stew('lpea', [R('Peas and carrots, frozen', 'بسلة وجزر مجمدين', 'بسلة وجزر مجمدين', '150 g, from a 400 g bag', '150 جرام، من كيس 400 جرام', '150 g', '150 جرام', 'pea', 150)],
     'Peas and carrots', 'بسلة وجزر',
     ('the peas and carrots straight from the freezer, the 250 g of water, half the cumin, half the salt and a pinch of pepper. Bring it to the boil, then lid on, low heat, 15–20 minutes, until the carrots are soft and the sauce has thickened. The rest of the bag goes back in the freezer.', 'peas and carrots'),
     ('البسلة والجزر من الفريزر على طول، والـ250 جرام مية، ونص الكمون ونص الملح ورشة فلفل. سيبها لحد ما تغلي، وبعدين غطّيها ووطّي النار 15–20 دقيقة، لحد ما الجزر يطرى والصلصة تتقل. وباقي الكيس يرجع الفريزر.', 'البسلة'),
     portion_veg=('peas and carrots in tomato about 300 g', 'البسلة بالجزر والصلصة حوالي 300 جرام'))
stew('lokr', [R('Okra, frozen (small)', 'بامية مجمدة (زيرو)', 'بامية مجمدة (زيرو)', 'half a 400 g bag', 'نص كيس 400 جرام', '200 g', '200 جرام', 'okr', 200)],
     'Okra', 'بامية',
     ('the okra straight from the freezer, the 250 g of water, the salt and a pinch of pepper. Bring it to the boil, then lid on, low heat, 20 minutes, until the okra is soft and the sauce has thickened. Stir it gently, so the okra stays whole. The other half of the bag goes back in the freezer.', 'okra'),
     ('البامية من الفريزر على طول، والـ250 جرام مية، والملح ورشة فلفل. سيبها لحد ما تغلي، وبعدين غطّيها ووطّي النار 20 دقيقة، لحد ما البامية تستوي والصلصة تتقل. قلّبها بالراحة عشان البامية تفضل صاحية. ونص الكيس التاني يرجع الفريزر.', 'البامية'),
     portion_veg=('okra in tomato about 350 g', 'البامية بالصلصة حوالي 350 جرام'), coriander=True)
stew('lzuc', [R('Zucchini', 'كوسة', 'كوسة', '2 medium, in 1 cm rounds', '2 وسط، حلقات 1 سم', 'about 300 g', 'حوالي 300 جرام', 'zuc', 300)],
     'Zucchini', 'كوسة',
     ('the zucchini, the 250 g of water, half the cumin, half the salt and a pinch of pepper. Bring it to the boil, then lid on, low heat, 12–15 minutes, until the zucchini is soft but not falling apart.', 'zucchini'),
     ('الكوسة، والـ250 جرام مية، ونص الكمون ونص الملح ورشة فلفل. سيبها لحد ما تغلي، وبعدين غطّيها ووطّي النار 12–15 دقيقة، لحد ما الكوسة تطرى من غير ما تتهرس.', 'الكوسة'),
     portion_veg=('zucchini in tomato about 380 g', 'الكوسة بالصلصة حوالي 380 جرام'))

TAHINI_STEP = lambda half: P('Tahini sauce: the tahini, the juice of ' + half + ', 2 tablespoons of water (30 g) and a pinch of salt: stir until smooth.',
                             'الطحينة: الطحينة وعصير ' + ('نص اللمونة' if half == 'half the lemon' else 'نص اللمونة التاني') + ' ومعلقتين كبار مية (30 جرام) ورشة ملح: قلّبهم لحد ما تبقى ناعمة.')
meal(key='lkof', slots=['L', 'O'], mins=25, rice=False,
     title=('Kofta with tahini and salad', 'كفتة بالطحينة وسلطة'),
     portion=('<strong>Your portion, cooked:</strong> kofta about 110 g · salad about 250 g · 1 loaf of bread.',
              '<strong>نصيبك بعد الطبخ:</strong> الكفتة حوالي 110 جرام · السلطة حوالي 250 جرام · رغيف عيش.'),
     intro=('It takes about 25 minutes.', 'بتاخد حوالي 25 دقيقة.'), when=('3:00 PM', '3:00 العصر'),
     rows=[R('Lean minced beef', 'لحمة مفرومة قليلة الدهن', 'لحمة مفرومة قليلة الدهن', '150 g', '150 جرام', '150 g', '150 جرام', 'bef', 150),
           ONION('1 small, grated', 'صغيرة، مبشورة'), SP['parsley'], SP['cumin½'], SP['pep¼'], SP['salt¼'], TAH,
           LEMON(1), TOM, CUC, BRD_ONE],
     steps=[AIR,
            P('Kofta: grate the onion and squeeze out its juice. In a bowl, mix the beef with the onion, the parsley, the cumin, pepper and salt. With wet hands, shape it into 4 fingers, about 2 cm thick.',
              'الكفتة: ابشر البصلة واعصرها من الميّة اللي فيها. في طبق، اخلط اللحمة مع البصل والبقدونس والكمون والفلفل والملح. وإيدك مبلولة، شكّلها 4 صوابع، تخن كل واحد حوالي 2 سم.'),
            P('Kofta into the air fryer at 200°C for 10–12 minutes; turn them at 6 minutes. They are done when there is no pink inside.',
              'الكفتة في الإير فراير على 200 درجة 10–12 دقيقة؛ اقلبها عند الدقيقة 6. تبقى استوت لما ميبقاش فيها أي لون وردي جوه.'),
            TAHINI_STEP('half the lemon'),
            P('Salad: chop the ⟦tc.n⟧ and squeeze the other half of the lemon over them, with a pinch of salt.',
              'السلطة: قطّع ⟦tc.A⟧، واعصر عليهم نص اللمونة التاني ورشة ملح.'),
            P('⟦brd.heat⟧', '⟦brd.heatA⟧'),
            P('Plate: the kofta with the tahini over it, the salad and the bread.', 'الطبق: الكفتة والطحينة عليها، والسلطة، والعيش.')])

meal(key='lshw', slots=['L', 'O'], mins=25, rice=False,
     title=('⟦chk.C⟧ shawarma with tahini', 'شاورما ⟦chk.FA⟧ بالطحينة'),
     portion=('<strong>Your portion, cooked:</strong> ⟦chk.c⟧ about ⟦chk.%145⟧ g · salad about 250 g · 1 loaf of bread.',
              '<strong>نصيبك بعد الطبخ:</strong> ⟦chk.AFA⟧ حوالي ⟦chk.%145⟧ جرام · السلطة حوالي 250 جرام · رغيف عيش.'),
     intro=('It takes about 25 minutes.', 'بتاخد حوالي 25 دقيقة.'), when=('3:00 PM', '3:00 العصر'),
     rows=[CHK(200), LEMON(1), GAR(2), SP['cumin½'], SP['pap1'], SP['cor½'], SP['cin'], SP['pep¼'], SP['salt¼'],
           ONION('1 small, in thin slices', 'صغيرة، شرايح رفيعة'), TAH, TOM, CUC, BRD_ONE],
     steps=[AIR,
            P('⟦chk.C⟧: pat it dry and press the thick end flat with your palm. Squeeze half the lemon over it, then rub in the ⟦gar.cr2⟧, the cumin, paprika, coriander, cinnamon, pepper and salt. It goes in straight away; no waiting.',
              '⟦chk.AFA⟧: نشّفها وافرد الحتة التخينة بكف إيدك. اعصر عليها نص اللمونة، وبعدين ادعكها ب⟦gar.cr2A⟧ والكمون والبابريكا والكسبرة والقرفة والفلفل والملح. تدخل على طول؛ من غير ما تستنى.'),
            P('⟦chk.C⟧ into the air fryer at 200°C for ⟦chk.tA⟧, with the onion slices around it for the last 8 minutes. ⟦chk.done⟧ ⟦chk.slice⟧ Thin slices, like shawarma.',
              '⟦chk.AFA⟧ في الإير فراير على 200 درجة ⟦chk.tAA⟧، وشرايح البصل حواليها في آخر 8 دقايق. ⟦chk.doneA⟧ ⟦chk.sliceA⟧ شرايح رفيعة زي الشاورما.'),
            TAHINI_STEP('the other half of the lemon'),
            P('Salad: chop the ⟦tc.n⟧, with a pinch of salt.', 'السلطة: قطّع ⟦tc.A⟧ مع رشة ملح.'),
            P('⟦brd.heat⟧', '⟦brd.heatA⟧'),
            P('Plate: the ⟦chk.c⟧ and onion with the tahini over them, the salad and the bread. Or roll it all up in the bread.',
              'الطبق: ⟦chk.AFA⟧ والبصل والطحينة عليهم، والسلطة، والعيش. أو لفّهم كلهم في العيش.')])

meal(key='lfish', slots=['L', 'O'], mins=40, rice=True, iw='r',
     title=('Tilapia with rice and salad', 'بلطي بالرز وسلطة'),
     portion=('<strong>Your portion, cooked:</strong> fish about 200 g · ⟦ric.n⟧ ⟦ric.boxg⟧ g.',
              '<strong>نصيبك بعد الطبخ:</strong> السمك حوالي 200 جرام · ⟦ric.ANA⟧ ⟦ric.boxg⟧ جرام.'),
     intro=('It takes about 40 minutes: the rice first, and 20 minutes later the fish.', 'بياخد حوالي 40 دقيقة: الرز الأول، وبعد 20 دقيقة السمك.'),
     when=('2:20 PM', '2:20 الضهر'),
     rows=[R('Tilapia fillets, frozen', 'فيليه بلطي مجمد', 'فيليه بلطي مجمد', 'about 2 fillets', 'حوالي 2 فيليه', '250 g', '250 جرام', 'til', 250),
           LEMON(2, ': one for the fish, one for the salad', ': واحدة للسمك وواحدة للسلطة'), GAR(2), SP['cumin1'], SP['pap1'], SP['pep¼'], SP['salt¼'],
           OIL2] + RICE + [TOM, CUC, ORA],
     steps=[RICE_STEP,
            P('Fish: straight from the freezer into the microwave on the defrost setting for 4–5 minutes, then pat it dry.',
              'السمك: من الفريزر على طول في الميكروويف على وضع التسييح (الديفروست) 4–5 دقايق، وبعدين نشّفه.'),
            P('Squeeze one lemon over it, then rub in the ⟦gar.cr2⟧, the cumin, paprika, pepper, salt and 1 teaspoon of the ⟦oil.n⟧.',
              'اعصر عليه لمونة، وبعدين ادعكه ب⟦gar.cr2A⟧ والكمون والبابريكا والفلفل والملح ومعلقة صغيرة من ⟦oil.ANA⟧.'),
            P('Into the air fryer at 200°C for 10–12 minutes. It is done when it flakes easily with a fork.',
              'في الإير فراير على 200 درجة 10–12 دقيقة. يبقى استوى لما يتفتفت بسهولة بالشوكة.'),
            P('Salad: chop the ⟦tc.n⟧, squeeze the second lemon over them, then add the other teaspoon of ⟦oil.n⟧ and a pinch of salt and pepper.',
              'السلطة: قطّع ⟦tc.A⟧، واعصر عليهم اللمونة التانية، وبعدين ضيف معلقة ⟦oil.ANA⟧ التانية ورشة ملح وفلفل.'),
            P('Plate: the rice, the fish on top, and the salad beside it.', 'الطبق: الرز، والسمك فوقه، والسلطة جنبه.'),
            ORA_STEP])

# ----- dinners
meal(key='dyog', slots=['D'], mins=15,
     title=('Yogurt with cucumber, eggs and ⟦qar.n⟧', 'زبادي بالخيار وبيض و⟦qar.nA⟧'),
     portion=None, intro=('Start the eggs at about 9:15 PM; it is ready in 15 minutes.', 'شغّل البيض حوالي 9:15 بالليل؛ بيجهز في 15 دقيقة.'),
     when=('9:30 PM', '9:30 بالليل'),
     rows=[R('⟦yog.N⟧', '⟦yog.NA⟧', '⟦yog.NA⟧', '⟦yog.cup⟧', '⟦yog.cupA⟧', '⟦yog.#150⟧ g', '⟦yog.#150⟧ جرام', 'yog', 150),
           R('⟦cuc.NP⟧', '⟦cuc.NPA⟧', '⟦cuc.NPA⟧', '2', '2', '⟦cuc.#200⟧ g', '⟦cuc.#200⟧ جرام', 'cuc', 200),
           GAR(1), SP['mint½'], SP['sp'], EGGS2, QAR(100), TOM],
     steps=[P('Egg boiler: water to the hard line of its measuring cup, 2 eggs in, switch it on. They are done in about 12 minutes.',
              'سلاقة البيض: مية لحد علامة السلق الجامد في الكوباية بتاعتها، حط بيضتين، وشغّلها. هيخلصوا في حوالي 12 دقيقة.'),
            P('While they cook: dice the 2 ⟦cuc.u2⟧ into the ⟦yog.n⟧, with the crushed garlic, the mint and a pinch of salt and pepper, and stir.',
              'وهما بيستووا: قطّع ⟦cuc.u2A⟧ مكعبات صغيرة في ال⟦yog.n0A⟧، مع التوم المهروس والنعناع ورشة ملح وفلفل، وقلّب.'),
            P('Peel the eggs and cut them in half. Slice the ⟦tom.the⟧.', 'قشّر البيض واقسمه نصين. وقطّع ⟦tom.ANA⟧ شرايح.'),
            P('Plate: the yogurt with cucumber in a bowl, and the eggs, the ⟦qar.n⟧ and the ⟦tom.the⟧ beside it.',
              'الطبق: الزبادي بالخيار في طبق عميق، والبيض و⟦qar.ANA⟧ و⟦tom.ANA⟧ جنبه.')])

meal(key='dvsoup', slots=['D'], mins=35,
     title=('Vegetable soup with ⟦chk.c⟧', 'شوربة خضار ب⟦chk.AFA⟧'),
     portion=('<strong>Your portion, cooked:</strong> about 700 g of soup.', '<strong>نصيبك بعد الطبخ:</strong> حوالي 700 جرام شوربة.'),
     intro=('It takes about 35 minutes: start it as soon as you are off the bike.', 'بتاخد حوالي 35 دقيقة: ابدأها أول ما تنزل من على العجلة.'),
     when=('9:30 PM', '9:30 بالليل'),
     rows=[CHK(120),
           R('Zucchini', 'كوسة', 'كوسة', '1 medium', 'وسط', 'about 150 g', 'حوالي 150 جرام', 'zuc', 150),
           R('Carrot', 'جزرة', 'جزرة', '1 medium', 'وسط', 'about 80 g', 'حوالي 80 جرام', 'car', 80),
           ONION(), TPA(1), OIL(1), WATER(500, 'about 2 measuring cups', 'حوالي 2 كوباية قياس'), SP['cumin½'], SP['pep¼'], SP['salt½'], LEMON(1)],
     steps=[P('Pot on medium with the ⟦oil.n⟧: the onion, 3 minutes.', 'حلة على نار متوسطة ب⟦oil.ANA⟧: البصل 3 دقايق.'),
            P('In go the ⟦chk.c⟧ whole, the 500 g of water, the salt, pepper and cumin. Bring it to the boil, then lid on, low heat, 15 minutes.',
              'ضيف ⟦chk.AFA⟧ زي ما هي، والـ500 جرام مية، والملح والفلفل والكمون. سيبها لحد ما تغلي، وبعدين غطّيها على نار هادية 15 دقيقة.'),
            P('Meanwhile, peel the carrot and dice it and the zucchini (1 cm). When the 15 minutes are up, in they go with the tomato paste: 12–15 minutes more, until the carrot is soft.',
              'وفي الوقت ده، قشّر الجزرة وقطّعها هي والكوسة مكعبات (1 سم). لما الـ15 دقيقة يخلصوا، ضيفهم مع الصلصة: 12–15 دقيقة كمان لحد ما الجزر يطرى.'),
            P('Take the ⟦chk.c⟧ out, pull the meat into shreds with 2 forks (off the bone, if it has one), and put it back.',
              'طلّع ⟦chk.AFA⟧، وقطّع اللحم فتافيت بشوكتين (وشيله من على العضم لو فيها عضم)، ورجّعه.'),
            P('Squeeze the lemon in and eat it hot.', 'اعصر اللمونة عليها وكُلها سخنة.')])

meal(key='dchsal', slots=['D'], mins=20,
     title=('⟦chk.C⟧ salad', 'سلطة ⟦chk.FA⟧'),
     portion=('<strong>Your portion, cooked:</strong> ⟦chk.c⟧ about ⟦chk.%110⟧ g · salad about 350 g.',
              '<strong>نصيبك بعد الطبخ:</strong> ⟦chk.AFA⟧ حوالي ⟦chk.%110⟧ جرام · السلطة حوالي 350 جرام.'),
     intro=('Cook it at about 9:10 PM; it takes 20 minutes.', 'اعملها حوالي 9:10 بالليل؛ بتاخد 20 دقيقة.'), when=('9:30 PM', '9:30 بالليل'),
     rows=[CHK(150), TOM, CUC, R('Green pepper', 'فلفل أخضر رومي', 'فلفل أخضر رومي', '1', '1', 'about 120 g', 'حوالي 120 جرام', 'pep', 120),
           LEMON(2, ': one for the ⟦chk.c⟧, one for the salad', ': واحدة لل⟦chk.FA⟧ وواحدة للسلطة'), OIL(1), SP['pap½'], SP['sumac'], SP['sp']],
     steps=[P('⟦chk.C⟧: pat it dry and press the thick end flat with your palm. Squeeze one lemon over it, then rub in the paprika and a pinch of salt and pepper.',
              '⟦chk.AFA⟧: نشّفها وافرد الحتة التخينة بكف إيدك. اعصر عليها لمونة، وبعدين ادعكها بالبابريكا ورشة ملح وفلفل.'),
            P('⟦chk.C⟧ into the air fryer at 200°C for ⟦chk.tE⟧. ⟦chk.done⟧ ⟦chk.slice⟧', '⟦chk.AFA⟧ في الإير فراير على 200 درجة ⟦chk.tEA⟧. ⟦chk.doneA⟧ ⟦chk.sliceA⟧'),
            P('Salad: chop the ⟦tc.n⟧ and the pepper into a bowl; squeeze the second lemon over them, then add the ⟦oil.n⟧, the sumac and a pinch of salt.',
              'السلطة: قطّع ⟦tc.A⟧ والفلفل في طبق؛ واعصر عليهم اللمونة التانية، وبعدين ضيف ⟦oil.ANA⟧ والسماق ورشة ملح.'),
            P('Plate: the sliced ⟦chk.c⟧ on top of the salad.', 'الطبق: شرايح ⟦chk.AFA⟧ فوق السلطة.')])

# ----- the office snack
meal(key='sray', slots=['S'], mins=0,
     title=('⟦ray.N⟧ and ⟦ora.an⟧', '⟦ray.n0A⟧ و⟦ora.oneA⟧'), portion=None, intro=None, when=('4:30 PM', '4:30 العصر'),
     rows=[R('⟦ray.N⟧', '⟦ray.NA⟧', '⟦ray.NA⟧', '⟦ray.!200⟧', '⟦ray.!200⟧', '⟦ray.#200⟧ g', '⟦ray.#200⟧ جرام', 'ray', 200), ORA],
     steps=[P('Drink the ⟦ray.n⟧, then eat the ⟦ora.the⟧.', 'اشرب ال⟦ray.n0A⟧، وبعدين كُل ⟦ora.ANA⟧.')],
     pack=('Pack: ⟦ray.#200⟧ g of ⟦ray.n⟧ (' + B('⟦ray.NA⟧') + ') in a small bottle with a tight lid, and ⟦ora.one⟧ (' + B('⟦ora.NA⟧') + ').',
           'جهّز: ⟦ray.#200⟧ جرام ⟦ray.n0A⟧ في إزازة صغيرة غطاها محكوم، و⟦ora.oneA⟧.'))
meal(key='salm', slots=['S'], mins=0,
     title=('A few ⟦alm.n⟧ and ⟦ora.an⟧', '⟦alm.nA⟧ و⟦ora.oneA⟧'), portion=None, intro=None, when=('4:30 PM', '4:30 العصر'),
     rows=[R('⟦alm.N⟧', '⟦alm.NA⟧', '⟦alm.NA⟧', '⟦alm.^15⟧', '⟦alm.^15⟧', '⟦alm.#15⟧ g', '⟦alm.#15⟧ جرام', 'alm', 15), ORA],
     steps=[P('Eat the ⟦alm.n⟧, then the ⟦ora.the⟧.', 'كُل ال⟦alm.nA⟧، وبعدين ⟦ora.ANA⟧.')],
     pack=('Pack: ⟦alm.#15⟧ g of ⟦alm.n⟧ (⟦alm.^15⟧) in a small bag, and ⟦ora.one⟧ (' + B('⟦ora.NA⟧') + ').',
           'جهّز: ⟦alm.#15⟧ جرام ⟦alm.nA⟧ (⟦alm.^15⟧) في كيس صغير، و⟦ora.oneA⟧.'))
meal(key='sqar', slots=['S'], mins=0,
     title=('⟦qar.T⟧ sandwich', 'ساندويتش ⟦qar.nA⟧'), portion=None, intro=None, when=('4:30 PM', '4:30 العصر'),
     rows=[BRD_HALF, R('⟦qar.N⟧', '⟦qar.NA⟧', '⟦qar.NA⟧', '⟦qar.@50⟧', '⟦qar.@50⟧', '⟦qar.#50⟧ g', '⟦qar.#50⟧ جرام', 'qar', 50), CUC, SP['sp'], SP['mintp']],
     steps=[P('Eat the sandwich.', 'كُل الساندويتش.')],
     pack=('Pack: a ⟦qar.n⟧ sandwich, made now: half a loaf from the freezer (it cuts easily while frozen), opened, with the ⟦qar.#50⟧ g of ⟦qar.n⟧, a pinch of pepper and mint, and the ⟦cuc.the⟧ sliced inside. Wrap it.',
           'جهّز: ساندويتش ⟦qar.nA⟧ تعمله دلوقتي: نص رغيف من الفريزر (بيتقطع بسهولة وهو متلّج)، تفتحه وتحط فيه الـ⟦qar.#50⟧ جرام ⟦qar.nA⟧ ورشة فلفل ونعناع و⟦cuc.ANA⟧ شرايح. ولفّه.'))

IDS = {'bshak': 'BS', 'bomlt': 'BM', 'bpot': 'BP', 'lgbn': 'LG', 'lpea': 'LP', 'lokr': 'LO', 'lzuc': 'LZ', 'lkof': 'LK', 'lshw': 'LW', 'lfish': 'LF', 'dyog': 'DY', 'dvsoup': 'DV', 'dchsal': 'DC', 'sray': 'SR', 'salm': 'SA', 'sqar': 'SQ'}
