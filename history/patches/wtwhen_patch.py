"""Nov 29: a weigh-in can be marked as in the morning (after the toilet) or later in the day.

Usage: python3 wtwhen_patch.py IN.html OUT.html
Applies the same text patch to the site (index.html), the offline file and the artifact page; every old snippet
must occur exactly once in the input.
"""
import sys

P = []
def rep(name, old, new):
    P.append((name, old, new))

# ---------- state ----------
rep('blankState',
    r"""wt: {}, ex: {}, ack: {}, bk: { adj: 0 }""",
    r"""wt: {}, wtAt: {}, ex: {}, ack: {}, bk: { adj: 0 }""")

rep('normState',
    r"""    if (s.wt && typeof s.wt === 'object') Object.keys(s.wt).forEach(function (k) { var v = +s.wt[k]; if (YMD.test(k) && ((v >= 30 && v <= 300) || v === 0)) b.wt[k] = Math.round(v * 100) / 100; });
""",
    r"""    if (s.wt && typeof s.wt === 'object') Object.keys(s.wt).forEach(function (k) { var v = +s.wt[k]; if (YMD.test(k) && ((v >= 30 && v <= 300) || v === 0)) b.wt[k] = Math.round(v * 100) / 100; });
    // when each weigh-in was (Nov 29): 'am' in the morning after the toilet, 'pm' later in the day; none = morning
    if (s.wtAt && typeof s.wtAt === 'object') Object.keys(s.wtAt).forEach(function (k) { if (YMD.test(k) && (s.wtAt[k] === 'am' || s.wtAt[k] === 'pm')) b.wtAt[k] = s.wtAt[k]; });
""")

rep('prune',
    r"""    Object.keys(s.wt).forEach(function (k) { if (s.wt[k] === 0 && k < oldP) delete s.wt[k]; });
""",
    r"""    Object.keys(s.wt).forEach(function (k) { if (s.wt[k] === 0 && k < oldP) delete s.wt[k]; });
    if (s.wtAt) Object.keys(s.wtAt).forEach(function (k) { if (!(s.wt[k] > 0) && k < oldP) delete s.wtAt[k]; });
""")

rep('merge',
    r"""    uni(m.wt, older.wt); uni(m.ex, older.ex);""",
    r"""    uni(m.wt, older.wt); if (!m.wtAt) m.wtAt = {}; uni(m.wtAt, older.wtAt || {}); uni(m.ex, older.ex);""")

# ---------- what a weigh-in counts as ----------
rep('weighIns',
    r"""  function weighIns() {
    if (!state || !state.wt) return [];
    return Object.keys(state.wt).sort().filter(function (k) { return state.wt[k] > 0; }).map(function (k) { return { k: k, d: parseYmd(k), w: state.wt[k] }; });
  }
""",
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
""")

rep('weeklyOf',
    r"""  // one weigh-in per plan week: the first one of that week (Sunday's, unless it was missed)
  function weeklyOf(list) {
    var out = [], seen = {};
    list.forEach(function (e) { var wk = ymd(sundayOf(e.d)); if (!seen[wk]) { seen[wk] = 1; out.push(e); } });
    return out;
  }
""",
    r"""  // one weigh-in per plan week: the first one of that week (Sunday's, unless it was missed); Nov 29: the first one in
  // the morning if the week has one, so a Sunday weighed later in the day gives way to Monday morning's
  function weeklyOf(list) {
    var out = [], at = {};
    list.forEach(function (e) {
      var wk = ymd(sundayOf(e.d));
      if (!Object.prototype.hasOwnProperty.call(at, wk)) { at[wk] = out.length; out.push(e); }
      else if (out[at[wk]].pm && !e.pm) out[at[wk]] = e;
    });
    return out;
  }
""")

rep('weighCheck',
    r"""    return '<p class="wchk">' + ICON_CHECK + '<span>' + esc(txt) + '</span></p>';
""",
    r"""    // Nov 29: weighed later in the day, so it counts as 1 kg less, and tomorrow morning's weigh-in can take its place
    if (wtPm(today) && wk[wk.length - 1].k === today) txt += ' ' + t.chkPm;
    return '<p class="wchk">' + ICON_CHECK + '<span>' + esc(txt) + '</span></p>';
""")

# ---------- the weigh-in forms ----------
rep('formToday',
    r"""    if (todayOnly) return '<form class="wt-form" data-form="wt" data-date="' + def + '" novalidate><label class="fld">' + esc(thatDay ? t.wtThatDay : t.wtToday) + kgIn + '</label>' + btn +
""",
    r"""    // Nov 29: in the morning after the toilet, or later in the day: the last pick, else what that day was saved as, else morning
    var when = wtWhenHtml(todayOnly ? 'T' : 'P', wtPick ? wtPick === 'pm' : !!(cur > 0 && wtPm(def)), dis);
    if (todayOnly) return '<form class="wt-form" data-form="wt" data-date="' + def + '" novalidate><label class="fld">' + esc(thatDay ? t.wtThatDay : t.wtToday) + kgIn + '</label>' + when + btn +
""")

rep('formFull',
    r"""      '<label class="fld">' + esc(t.wtKg) + kgIn + '</label>' + btn + '</form>';
""",
    r"""      '<label class="fld">' + esc(t.wtKg) + kgIn + '</label>' + when + btn + '</form>';
""")

rep('wtWhenHtml',
    r"""  function tilesHtml(list) {
""",
    r"""  function wtWhenHtml(id, pm, dis) {
    var t = T_();
    return '<div class="fld wt-when"><span id="wtWhen' + id + '">' + esc(t.wtWhen) + '</span><div class="seg" role="group" aria-labelledby="wtWhen' + id + '">' +
      '<button type="button" data-act="wt-when" data-v="am" aria-pressed="' + !pm + '"' + dis + '>' + esc(t.wtAm) + '</button>' +
      '<button type="button" data-act="wt-when" data-v="pm" aria-pressed="' + pm + '"' + dis + '>' + esc(t.wtPm) + '</button></div></div>' +
      '<p class="note wt-pm"' + (pm ? '' : ' hidden') + '>' + esc(t.wtPmHint) + '</p>';
  }
  function tilesHtml(list) {
""")

# ---------- Progress: the tiles, the list, the chart ----------
rep('tileNow',
    r"""'<div class="tile"><span class="t-l">' + esc(t.wtNow) + '</span><span class="t-v">' + fmtKg(last.w) + unit + '</span><span class="t-d">' + esc(fmtDate(last.d)) + '</span></div>' +""",
    r"""'<div class="tile"><span class="t-l">' + esc(t.wtNow) + '</span><span class="t-v">' + (last.pm ? approx(last.w) : fmtKg(last.w)) + unit + '</span><span class="t-d">' + esc(fmtDate(last.d) + (last.pm ? ' · ' + t.wtPmD : '')) + '</span></div>' +""")

# the mark sits under the day, so the list keeps its four columns on a phone
rep('tableRow',
    r"""      rows += '<tr><td>' + esc(fmtDate(e.d)) + (sp.length ? '<small class="since">' + esc(t.since(sp)) + '</small>' : '') + '</td><td>' + fmtKg(e.w) + '</td><td>' + (ch == null ? '' : esc(signed(ch))) + '</td><td><button type="button" class="btn quiet sm" data-act="wt-del" """,
    r"""      rows += '<tr><td>' + esc(fmtDate(e.d)) +
        '<button type="button" class="wt-at' + (e.pm ? ' is-pm' : '') + '" data-act="wt-at" data-k="' + e.k + '" aria-label="' + esc(t.wtWhenAria(fmtDate(e.d), e.pm)) + '" title="' + esc(e.pm ? t.wtPm : t.wtAm) + '"' + dis + '>' + (e.pm ? ICON_MOON : ICON_SUN) + '<span>' + esc(e.pm ? t.wtPmS : t.wtAmS) + '</span></button>' +
        (sp.length ? '<small class="since">' + esc(t.since(sp)) + '</small>' : '') + '</td><td>' + (e.pm ? approx(e.w) + '<small class="scale">' + esc(t.wtScale(fmtKg(e.raw))) + '</small>' : fmtKg(e.w)) + '</td><td>' + (ch == null ? '' : esc(signed(ch))) + '</td><td><button type="button" class="btn quiet sm" data-act="wt-del" """)

rep('chartPt',
    r"""      s += '<circle class="pt" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(fmtDate(e.d) + ': ' + fmtKg(e.w) + ' ' + t.kg) + '" cx="'""",
    r"""      s += '<circle class="pt' + (e.pm ? ' pm' : '') + '" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(fmtDate(e.d) + ': ' + (e.pm ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg + (e.pm ? ', ' + t.wtLate(fmtKg(e.raw)) : '')) + '" cx="'""")

rep('chartTip',
    r"""      var b = document.createElement('b'); b.textContent = e ? fmtKg(e.w) + ' ' + t.kg : fmtDate(day); tip.appendChild(b);
      if (e) tip.appendChild(document.createTextNode(fmtDate(e.d)));
""",
    r"""      var b = document.createElement('b'); b.textContent = e ? (e.pm ? approx(e.w) : fmtKg(e.w)) + ' ' + t.kg : fmtDate(day); tip.appendChild(b);
      if (e) tip.appendChild(document.createTextNode(fmtDate(e.d)));
      if (e && e.pm) { var d1 = document.createElement('div'); d1.textContent = t.wtLate(fmtKg(e.raw)); tip.appendChild(d1); }
""")

# ---------- taps and saving ----------
rep('clicks',
    r"""      confirmTap('wt-del-' + wk, b, t.confirm, function () { if (state) { state.wt[wk] = 0; commit(); } render(); });
    }
""",
    r"""      confirmTap('wt-del-' + wk, b, t.confirm, function () { if (state) { state.wt[wk] = 0; commit(); } render(); });
    }
    else if (a === 'wt-when') {
      // in a weigh-in form: morning or later in the day, kept until the number is saved (Nov 29)
      wtPick = b.getAttribute('data-v') === 'pm' ? 'pm' : 'am';
      var wf = b.closest('form');
      if (wf) {
        $$('[data-act="wt-when"]', wf).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var wh = wf.querySelector('.wt-pm');
        if (wh) wh.hidden = wtPick !== 'pm';
      }
    }
    else if (a === 'wt-at') {
      // in the list of weigh-ins: mark an earlier one as in the morning or later in the day
      var wk2 = b.getAttribute('data-k');
      if (!state || !(state.wt[wk2] > 0)) return;
      if (!state.wtAt) state.wtAt = {};
      var pm2 = !wtPm(wk2);
      state.wtAt[wk2] = pm2 ? 'pm' : 'am';
      commit();
      pendingFocus = '[data-act="wt-at"][data-k="' + wk2 + '"]';
      render();
      toast(t.wtMarked(pm2, fmtDate(parseYmd(wk2)), fmtKg(state.wt[wk2] - WT_PM)));
    }
""")

rep('submit',
    r"""    kg = Math.round(kg * 100) / 100;
    state.wt[date] = kg;
    commit();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    render();
    toast(t.wtSaved(fmtKg(kg), fmtDate(parseYmd(date))));
""",
    r"""    kg = Math.round(kg * 100) / 100;
    state.wt[date] = kg;
    // in the morning after the toilet, or later in the day (Nov 29)
    var pm = !!f.querySelector('[data-act="wt-when"][data-v="pm"][aria-pressed="true"]');
    if (!state.wtAt) state.wtAt = {};
    state.wtAt[date] = pm ? 'pm' : 'am';
    wtPick = null;
    commit();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    render();
    toast(pm ? t.wtSavedPm(fmtKg(kg), fmtDate(parseYmd(date)), fmtKg(kg - WT_PM)) : t.wtSaved(fmtKg(kg), fmtDate(parseYmd(date))));
""")

# ---------- words ----------
rep('enThatDay', r"""wtThatDay: 'Weight that morning, kg'""", r"""wtThatDay: 'Weight that day, kg'""")
rep('enStrings',
    r"""      wtSaved: function (kg, date) { return 'Saved: ' + kg + ' kg on ' + date + '.'; },
""",
    r"""      wtSaved: function (kg, date) { return 'Saved: ' + kg + ' kg on ' + date + '.'; },
      // when the weigh-in was (Nov 29)
      wtWhen: 'When', wtAm: 'Morning, after the toilet', wtPm: 'Later in the day', wtAmS: 'Morning', wtPmS: 'Later', wtPmD: 'later in the day',
      wtPmHint: "Later in the day you weigh about a kilo more (the day's food and water), so this counts as 1 kg less. A morning weigh-in in the same week counts instead.",
      wtSavedPm: function (kg, date, adj) { return 'Saved: ' + kg + ' kg on ' + date + ', later in the day. It counts as ' + adj + ' kg.'; },
      wtMarked: function (pm, date, adj) { return pm ? date + ': later in the day, so it counts as ' + adj + ' kg.' : date + ': in the morning.'; },
      wtLate: function (raw) { return 'later in the day: ' + raw + ' on the scale'; },
      wtScale: function (raw) { return raw + ' on the scale'; },
      wtWhenAria: function (d, pm) { return d + ': ' + (pm ? 'later in the day' : 'in the morning') + '. Tap to change.'; },
      chkPm: 'It was later in the day, so it counts as 1 kg less. Weigh tomorrow morning after the toilet and enter it under Progress: that one counts for this week instead.',
""")
rep('arThatDay', r"""wtThatDay: 'الوزن الصبح اليوم ده بالكيلو'""", r"""wtThatDay: 'الوزن اليوم ده بالكيلو'""")
rep('arStrings',
    r"""      wtSaved: function (kg, date) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '.'; },
""",
    r"""      wtSaved: function (kg, date) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '.'; },
      wtWhen: 'إمتى', wtAm: 'الصبح بعد الحمام', wtPm: 'متأخر في اليوم', wtAmS: 'الصبح', wtPmS: 'متأخر', wtPmD: 'متأخر في اليوم',
      wtPmHint: 'متأخر في اليوم بتبقى أتقل حوالي كيلو (أكل اليوم وشربه)، فالوزن ده بيتحسب أقل بكيلو. ولو اتوزنت الصبح في نفس الأسبوع، وزن الصبح هو اللي بيتحسب.',
      wtSavedPm: function (kg, date, adj) { return 'اتسجّل: ' + kg + ' كيلو يوم ' + date + '، متأخر في اليوم. بيتحسب ' + adj + ' كيلو.'; },
      wtMarked: function (pm, date, adj) { return pm ? date + ': متأخر في اليوم، فبيتحسب ' + adj + ' كيلو.' : date + ': الصبح.'; },
      wtLate: function (raw) { return 'متأخر في اليوم: ' + raw + ' على الميزان'; },
      wtScale: function (raw) { return raw + ' على الميزان'; },
      wtWhenAria: function (d, pm) { return d + ': ' + (pm ? 'متأخر في اليوم' : 'الصبح') + '. دوس عشان تغيّره.'; },
      chkPm: 'الوزن ده كان متأخر في اليوم، فبيتحسب أقل بكيلو. اتوزن بكرة الصبح بعد الحمام واكتبه في التقدّم: وزن بكرة هو اللي هيتحسب للأسبوع ده.',
""")

# ---------- looks ----------
rep('css',
    r""".wt-table small.since { display: block; font-size: 11.5px; color: var(--warn); white-space: normal; max-width: 14em; line-height: 1.35; margin-top: 2px; }
""",
    r""".wt-table small.since { display: block; font-size: 11.5px; color: var(--warn); white-space: normal; max-width: 14em; line-height: 1.35; margin-top: 2px; }

/* When the weigh-in was (Nov 29): in the morning after the toilet, or later in the day (counts as 1 kg less) */
.wt-form .wt-when { flex: 1 1 100%; max-width: 460px; }
.wt-form .wt-when .seg { display: grid; grid-template-columns: 1fr 1fr; border-radius: 12px; }
.wt-form .wt-when .seg button { border-radius: 9px; padding: 7px 8px; white-space: normal; line-height: 1.3; text-align: center; }
.wt-form .wt-pm { flex-basis: 100%; margin: 0; max-width: 64ch; }
.wt-table .wt-at { display: flex; width: fit-content; align-items: center; gap: 4px; margin-top: 3px; padding: 1px 8px; padding-inline-start: 6px; border-radius: 999px; border: 1px dashed var(--line); background: transparent; color: var(--muted); font: inherit; font-size: 12px; line-height: 1.5; }
.wt-table .wt-at svg { width: 12px; height: 12px; flex: none; }
.wt-table .wt-at.is-pm { border-style: solid; border-color: color-mix(in srgb, var(--sleep) 50%, var(--line)); background: color-mix(in srgb, var(--sleep) 10%, var(--surface)); color: var(--sleep); font-weight: 600; }
.wt-table .wt-at:disabled { opacity: .45; cursor: default; }
.wt-table small.scale { display: block; font-size: 11.5px; color: var(--muted); margin-top: 2px; white-space: normal; max-width: 8em; line-height: 1.35; }
.chart .pt.pm { fill: var(--surface); stroke: var(--chart-1); stroke-width: 2; }
.chart .pt.pm:focus-visible { stroke: var(--ink); }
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
