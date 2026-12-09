# Dec 4 (evening): the Plan's day tabs show the coming days, so tapping Thursday on a Friday opens next Thursday, where
# there was nothing to mark. Now a meal on such a day also carries the marks of the same meal on the day this week (or
# yesterday) that is already over, with its date; "Open the day" takes you to that meal's own card. The date chip says
# "next week" on those days.
import sys, os

SRC, DST = sys.argv[1], sys.argv[2]
FILES = ['index.html', 'Seifs-Cut-Plan.html', 'seifs-cut-artifact.html']


def patch(h):
    h_ = [h]

    def rep(name, old, new, count=1):
        n = h_[0].count(old)
        if n != count:
            raise SystemExit('%s: found %d, want %d' % (name, n, count))
        h_[0] = h_[0].replace(old, new)

    # the date chip: next week's day says so
    rep('date chip', """<span class="chip">' + esc(fmtDate(date)) + '</span>' +
      (viewWk ?""", """<span class="chip">' + esc(fmtDate(date) + (k > weekKeys().cur ? ' · ' + t.nextWkChip : '')) + '</span>' +
      (viewWk ?""")
    # the day this week (or yesterday) that this tab's weekday already had
    rep('prevK', "    var isOff = offOn(dateK);\n", """    // Dec 4: a tab showing next week's day when this week's (or yesterday) is over: its meals' marks come here too
    var prevK = null, pk0 = ymd(addDays(date, -7));
    if (!navWk && !notStartedYet() && pk0 < todayK && (pk0 >= ymd(sundayOf(c.day)) || pk0 === ymd(addDays(c.day, -1))) && !(state && state.start && pk0 < state.start) && !offOn(pk0)) prevK = pk0;
    var isOff = offOn(dateK);
""")
    rep('ctx prevK', "today: isToday, past: past, old: k < addK(weekKeys().cur, -7) });",
        "today: isToday, past: past, old: k < addK(weekKeys().cur, -7), prevK: prevK });")
    rep('prev marks', """      if (mv) sum = sum.replace('<span class="cat">', '<span class="dn ' + (mv === 2 ? 'no' : 'part') + '">' + (mv === 2 ? ICON_X : ICON_PART) + esc(mv === 2 ? t.mealOffT : t.mealPartT) + '</span><span class="cat">');
    }
""", """      if (mv) sum = sum.replace('<span class="cat">', '<span class="dn ' + (mv === 2 ? 'no' : 'part') + '">' + (mv === 2 ? ICON_X : ICON_PART) + esc(mv === 2 ? t.mealOffT : t.mealPartT) + '</span><span class="cat">');
    }
    // Dec 4: next week's meal on a tab whose day this week (or yesterday) is over: that day's meal, marked from here
    else if (mb.cat === 'meal' && ctx.prevK) {
      var pk = ctx.prevK, pd = parseYmd(pk), pv = mealIs(pk, ctx.bi), dis5 = decided ? '' : ' disabled', pt = '';
      try { pt = stripTags(blockAt(prefs.lang, ymd(sundayOf(pd)), ctx.d, ctx.bi).title); } catch (e) { pt = ''; }
      var pbtn = function (v, lbl) {
        return '<button type="button" class="btn sm meal-b" data-act="meal" data-k="' + pk + '" data-bi="' + ctx.bi + '" data-v="' + v + '" aria-pressed="' + (pv === v) + '"' + dis5 + '>' + (v === 2 ? ICON_X : ICON_PART) + '<span>' + esc(lbl) + '</span></button>';
      };
      mealRow = '<div class="meal-log prev-log"><span class="log-t">' + esc(t.prevMealH(fmtDate(pd), pk === ymd(addDays(clock().day, -1)), pt && pt !== stripTags(b.title) ? shortTitle(pt) : '')) + '</span>' +
        '<div class="card-tools">' + pbtn(1, t.mealPart) + pbtn(2, t.mealOff) + '<button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + pk + '" data-bi="' + ctx.bi + '">' + esc(t.openDay) + '</button></div></div>';
    }
""")
    # "Open the day" from a meal: that meal's card, open, in view
    rep('goto-day bi', "      navWk = gw; selDay = gd.getDay(); selDayManual = true; prefs.view = 'plan'; savePrefs(); render(); window.scrollTo(0, 0);",
        """      navWk = gw; selDay = gd.getDay(); selDayManual = true; prefs.view = 'plan'; savePrefs();
      var gbi = b.getAttribute('data-bi');
      if (gbi != null && /^\\d+$/.test(gbi)) { openSet[selDay + '-' + gbi] = true; pendingFocus = '#tl-' + selDay + '-' + gbi + ' .meal-log [data-act="meal"]'; render(); scrollToBlock(+gbi); }
      else { render(); window.scrollTo(0, 0); }""")
    rep('css', """.meal-log .card-tools { margin: 0; }""", """.meal-log .card-tools { margin: 0; }
/* Dec 4: the same meal on the day already over (this week's, or yesterday), marked from next week's card */
.meal-log.prev-log { padding: 8px 10px; border: 1px dashed var(--line); border-radius: 10px; }""")
    rep('words en', "      mealH: 'How this meal went', mealPart: 'Partly followed',",
        "      prevMealH: function (date, yest, title) { return (yest ? 'Yesterday, ' : '') + date + (title ? ' (' + title + ')' : '') + ': how it went'; }, nextWkChip: 'next week',\n      mealH: 'How this meal went', mealPart: 'Partly followed',")
    rep('words ar', "      mealH: 'الوجبة دي مشيت إزاي', mealPart: 'مشيت عليها نص نص',",
        "      prevMealH: function (date, yest, title) { return (yest ? 'امبارح، ' : '') + date + (title ? ' (' + title + ')' : '') + ': مشيت إزاي'; }, nextWkChip: 'الأسبوع الجاي',\n      mealH: 'الوجبة دي مشيت إزاي', mealPart: 'مشيت عليها نص نص',")
    return h_[0]


os.makedirs(DST, exist_ok=True)
for f in FILES:
    h = open(os.path.join(SRC, f), encoding='utf-8').read()
    open(os.path.join(DST, f), 'w', encoding='utf-8').write(patch(h))
    print('patched', f)
