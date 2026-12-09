"""Nov 30: a weigh-in later in the day comes off by Seif's own measured gap, not a flat kilo.

Usage: python3 wtgap_patch.py IN.html OUT.html
Same text patch for the site (index.html), the offline file and the artifact page; every old snippet must occur
exactly once in the input.
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

rep('css-comment',
    "/* When the weigh-in was (Nov 29): in the morning after the toilet, or later in the day (counts as 1 kg less) */",
    "/* When the weigh-in was (Nov 29): in the morning after the toilet, or later in the day (counts a little less) */")

rep('gap',
    r"""  // Nov 29: a weigh-in later in the day reads about a kilo high (the day's food and water are still in you), so it
  // counts as WT_PM kg less: w is what a weigh-in counts as, raw what the scale said, pm whether it was later in the day.
  var WT_PM = 1, wtPick = null;
  function wtPm(k) { return !!(state && state.wtAt && state.wtAt[k] === 'pm'); }
  function approx(w) { var x = '≈' + fmtKg(w); return prefs.lang === 'ar' ? '⁦' + x + '⁩' : x; }
  function weighIns() {
    if (!state || !state.wt) return [];
    return Object.keys(state.wt).sort().filter(function (k) { return state.wt[k] > 0; }).map(function (k) {
      var raw = state.wt[k], pm = wtPm(k);
      return { k: k, d: parseYmd(k), w: pm ? Math.round((raw - WT_PM) * 100) / 100 : raw, raw: raw, pm: pm };
    });
  }
""",
    r"""  // A weigh-in later in the day reads higher than that morning would have (the day's food and water are still in you),
  // so it counts as wtGap() kg less: w is what a weigh-in counts as, raw what the scale said, pm whether it was later in
  // the day, adj whether anything came off.
  // Nov 30: the gap is Seif's own, not a flat kilo (a flat kilo put 102.65 on the scale on Nov 29 at ≈101.65, under
  // mornings of 102.75 the day before and 103 the day after). Each later-in-the-day weigh-in with a morning one in the
  // 3 days before it and in the 3 days after it is one measured gap: the scale's number minus that day's morning weight
  // on the straight line between those two mornings. Mornings alone move about half a kilo from one day to the next, so
  // one gap is rough: WT_PM0 (a usual gap) counts as one more of them, and the average is kept between 0 and 1.5 kg,
  // to the nearest 0.05 kg like the scale.
  var WT_PM0 = 0.5, wtPick = null, wtGapMemo = null;
  function wtPm(k) { return !!(state && state.wtAt && state.wtAt[k] === 'pm'); }
  function approx(w) { var x = '≈' + fmtKg(w); return prefs.lang === 'ar' ? '⁦' + x + '⁩' : x; }
  function wtGap() {
    if (!state || !state.wt) return WT_PM0;
    var sig = JSON.stringify([state.wt, state.wtAt || {}]);
    if (wtGapMemo && wtGapMemo.sig === sig) return wtGapMemo.v;
    var ks = Object.keys(state.wt).filter(function (k) { return state.wt[k] > 0; }).sort(), sum = WT_PM0, n = 1;
    ks.forEach(function (k, i) {
      if (!wtPm(k)) return;
      var a = null, b = null, j;
      for (j = i - 1; j >= 0 && !a; j--) if (!wtPm(ks[j])) a = ks[j];
      for (j = i + 1; j < ks.length && !b; j++) if (!wtPm(ks[j])) b = ks[j];
      if (!a || !b) return;
      var d = parseYmd(k), da = diffDays(parseYmd(a), d), db = diffDays(d, parseYmd(b));
      if (da < 1 || da > 3 || db < 1 || db > 3) return;
      sum += state.wt[k] - (state.wt[a] + (state.wt[b] - state.wt[a]) * da / (da + db)); n++;
    });
    var v = Math.round(Math.max(0, Math.min(1.5, sum / n)) * 20) / 20;
    wtGapMemo = { sig: sig, v: v };
    return v;
  }
  // what raw kg on the scale later in the day counts as
  function wtCounts(raw) { return Math.round((raw - wtGap()) * 100) / 100; }
  // the gap in words (150 g; 1.2 kg from a kilo up), or '' when nothing comes off
  function wtGapTxt() {
    var g = wtGap(), en = prefs.lang === 'en';
    return !(g > 0) ? '' : g < 1 ? Math.round(g * 1000) + (en ? ' g' : ' جرام') : fmtKg(g) + (en ? ' kg' : ' كيلو');
  }
  function weighIns() {
    if (!state || !state.wt) return [];
    return Object.keys(state.wt).sort().filter(function (k) { return state.wt[k] > 0; }).map(function (k) {
      var raw = state.wt[k], pm = wtPm(k), w = pm ? wtCounts(raw) : raw;
      return { k: k, d: parseYmd(k), w: w, raw: raw, pm: pm, adj: pm && w !== raw };
    });
  }
""")

rep('chk',
    r"""    // Nov 29: weighed later in the day, so it counts as 1 kg less, and tomorrow morning's weigh-in can take its place
    if (wtPm(today) && wk[wk.length - 1].k === today) txt += ' ' + t.chkPm;
""",
    r"""    // Nov 29: weighed later in the day, so it counts a little less (Nov 30: by Seif's own gap), and tomorrow morning's
    // weigh-in can take its place
    if (wtPm(today) && wk[wk.length - 1].k === today) txt += ' ' + t.chkPm(wtGapTxt());
""")

rep('hint',
    r"""'<p class="note wt-pm"' + (pm ? '' : ' hidden') + '>' + esc(t.wtPmHint) + '</p>';""",
    r"""'<p class="note wt-pm"' + (pm ? '' : ' hidden') + '>' + esc(t.wtPmHint(wtGapTxt())) + '</p>';""")

rep('toast-mark',
    r"""toast(t.wtMarked(pm2, fmtDate(parseYmd(wk2)), fmtKg(state.wt[wk2] - WT_PM)));""",
    r"""toast(t.wtMarked(pm2, fmtDate(parseYmd(wk2)), wtGap() > 0 ? fmtKg(wtCounts(state.wt[wk2])) : ''));""")

rep('toast-save',
    r"""toast(pm ? t.wtSavedPm(fmtKg(kg), fmtDate(parseYmd(date)), fmtKg(kg - WT_PM)) : t.wtSaved(fmtKg(kg), fmtDate(parseYmd(date))));""",
    r"""toast(pm ? t.wtSavedPm(fmtKg(kg), fmtDate(parseYmd(date)), wtGap() > 0 ? fmtKg(wtCounts(kg)) : '') : t.wtSaved(fmtKg(kg), fmtDate(parseYmd(date))));""")

# the "≈" and "on the scale" only when something actually came off
rep('tile', "(last.pm ? approx(last.w) : fmtKg(last.w))", "(last.adj ? approx(last.w) : fmtKg(last.w))")
rep('table', """(e.pm ? approx(e.w) + '<small class="scale">'""", """(e.adj ? approx(e.w) + '<small class="scale">'""")
rep('aria', "': ' + (e.pm ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg", "': ' + (e.adj ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg")
rep('tip', "b.textContent = e ? (e.pm ? approx(e.w) : fmtKg(e.w))", "b.textContent = e ? (e.adj ? approx(e.w) : fmtKg(e.w))")

# words: English
rep('en-hint',
    '''      wtPmHint: "Later in the day you weigh about a kilo more (the day's food and water), so this counts as 1 kg less. A morning weigh-in in the same week counts instead.",''',
    '''      wtPmHint: function (g) { return g ? "Later in the day the scale reads a little higher (the day's food and water). Going by your own weigh-ins that's about " + g + ' for now, so this counts as ' + g + ' less. A morning weigh-in in the same week counts instead.' : 'Going by your own weigh-ins, later in the day reads no higher than your mornings for now, so this counts as it is. A morning weigh-in in the same week counts instead.'; },''')
rep('en-saved',
    """      wtSavedPm: function (kg, date, adj) { return 'Saved: ' + kg + ' kg on ' + date + ', later in the day. It counts as ' + adj + ' kg.'; },""",
    """      wtSavedPm: function (kg, date, adj) { return 'Saved: ' + kg + ' kg on ' + date + ', later in the day.' + (adj ? ' It counts as ' + adj + ' kg.' : ''); },""")
rep('en-marked',
    """      wtMarked: function (pm, date, adj) { return pm ? date + ': later in the day, so it counts as ' + adj + ' kg.' : date + ': in the morning.'; },""",
    """      wtMarked: function (pm, date, adj) { return pm ? date + ': later in the day' + (adj ? ', so it counts as ' + adj + ' kg.' : '.') : date + ': in the morning.'; },""")
rep('en-chk',
    """      chkPm: 'It was later in the day, so it counts as 1 kg less. Weigh tomorrow morning after the toilet and enter it under Progress: that one counts for this week instead.',""",
    """      chkPm: function (g) { return 'It was later in the day' + (g ? ', so it counts as about ' + g + ' less' : '') + '. Weigh tomorrow morning after the toilet and enter it under Progress: that one counts for this week instead.'; },""")

# words: Egyptian Arabic
rep('ar-hint',
    """      wtPmHint: 'متأخر في اليوم بتبقى أتقل حوالي كيلو (أكل اليوم وشربه)، فالوزن ده بيتحسب أقل بكيلو. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.',""",
    """      wtPmHint: function (g) { return g ? 'متأخر في اليوم الميزان بيقرا أعلى شوية (أكل اليوم وشربه). على حسب أوزانك انت، الفرق ده حوالي ' + g + ' دلوقتي، فالوزن ده بيتحسب أقل بـ' + g + '. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.' : 'على حسب أوزانك انت لحد دلوقتي، الوزن متأخر في اليوم مش أعلى من أوزان الصبح، فبيتحسب زي ما هو. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.'; },""")
rep('ar-saved',
    """      wtSavedPm: function (kg, date, adj) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '، متأخر في اليوم. بيتحسب ' + adj + ' كيلو.'; },""",
    """      wtSavedPm: function (kg, date, adj) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '، متأخر في اليوم.' + (adj ? ' بيتحسب ' + adj + ' كيلو.' : ''); },""")
rep('ar-marked',
    """      wtMarked: function (pm, date, adj) { return pm ? date + ': متأخر في اليوم، فبيتحسب ' + adj + ' كيلو.' : date + ': الصبح.'; },""",
    """      wtMarked: function (pm, date, adj) { return pm ? date + ': متأخر في اليوم' + (adj ? '، فبيتحسب ' + adj + ' كيلو.' : '.') : date + ': الصبح.'; },""")
rep('ar-chk',
    """      chkPm: 'الوزن ده كان متأخر في اليوم، فبيتحسب أقل بكيلو. اتوزن بكرة الصبح بعد الحمام واكتبه في التقدّم: وزن بكرة هو اللي هيتحسب للأسبوع ده.',""",
    """      chkPm: function (g) { return 'الوزن ده كان متأخر في اليوم' + (g ? '، فبيتحسب أقل بحوالي ' + g : '') + '. اتوزن بكرة الصبح بعد الحمام واكتبه في التقدّم: وزن بكرة هو اللي هيتحسب للأسبوع ده.'; },""")


def main(src, dst):
    h = open(src, encoding='utf-8').read()
    bad = []
    for name, old, new in P:
        n = h.count(old)
        if n != 1:
            bad.append('%s: found %d times' % (name, n))
            continue
        h = h.replace(old, new)
    if 'WT_PM ' in h or 'WT_PM)' in h:
        bad.append('WT_PM still used somewhere')
    if bad:
        print('NOT PATCHED:\n  ' + '\n  '.join(bad))
        sys.exit(1)
    open(dst, 'w', encoding='utf-8').write(h)
    print('patched %d places -> %s (%d bytes)' % (len(P), dst, len(h.encode('utf-8'))))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
