# Dec 4 (evening, 2): the workouts get the same as the meals. On a tab showing next week's day while this week's (or
# yesterday) is over, the bike and the strength circuit carry that day's session too: done, partly done (with what fell
# short) or not done, with its date, and the way to that day's card.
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

    rep('prev workout', """      else if (ctx.past && exAuto(dk)) sum = sum.replace('<span class="cat">', '<span class="dn auto">' + ICON_CHECK + esc(t.exAutoT) + '</span><span class="cat">');
    }
""", """      else if (ctx.past && exAuto(dk)) sum = sum.replace('<span class="cat">', '<span class="dn auto">' + ICON_CHECK + esc(t.exAutoT) + '</span><span class="cat">');
    }
    // Dec 4: next week's workout on a tab whose day this week (or yesterday) is over: that day's session, marked from here
    else if (mb.cat === 'exercise' && ctx.prevK) {
      var xk0 = ctx.prevK;
      mealRow = '<div class="meal-log prev-log"><span class="log-t">' + esc(t.prevMealH(fmtDate(parseYmd(xk0)), xk0 === ymd(addDays(clock().day, -1)), '')) + '</span>' +
        exChoiceHtml(xk0, exKind(ctx.d, ctx.bi), 'prev') +
        '<div class="card-tools"><button type="button" class="btn quiet sm" data-act="goto-day" data-k="' + xk0 + '" data-bi="' + ctx.bi + '">' + esc(t.openDay) + '</button></div></div>';
    }
""")
    # not marked: it counts as done, said here too
    rep('auto note', "if (where === 'pick' && !st && exAuto(k)) h += ", "if ((where === 'pick' || where === 'prev') && !st && exAuto(k)) h += ")
    # "Open the day" from a workout: its card, open, focus on its buttons
    rep('goto focus', """      if (gbi != null && /^\\d+$/.test(gbi)) { openSet[selDay + '-' + gbi] = true; pendingFocus = '#tl-' + selDay + '-' + gbi + ' .meal-log [data-act="meal"]'; render(); scrollToBlock(+gbi); }""",
        """      if (gbi != null && /^\\d+$/.test(gbi)) {
        openSet[selDay + '-' + gbi] = true; render();
        // its own marks, in view: a meal's are at the top of its card, a workout's at the end
        var gEl = $('#tl-' + selDay + '-' + gbi + ' .meal-log [data-act="meal"]') || $('#tl-' + selDay + '-' + gbi + ' [data-act="ex"]');
        if (gEl) { try { gEl.focus({ preventScroll: true }); } catch (e) { } try { gEl.scrollIntoView({ block: 'center' }); } catch (e) { gEl.scrollIntoView(); } }
        else scrollToBlock(+gbi);
      }""")
    rep('prev-log css', """.meal-log.prev-log { padding: 8px 10px; border: 1px dashed var(--line); border-radius: 10px; }""",
        """.meal-log.prev-log { padding: 8px 10px; border: 1px dashed var(--line); border-radius: 10px; }
.prev-log .ex-why .card-tools, .prev-log > .card-tools { margin: 0; }
.prev-log .note { margin: 0; }""")
    return h_[0]


os.makedirs(DST, exist_ok=True)
for f in FILES:
    h = open(os.path.join(SRC, f), encoding='utf-8').read()
    open(os.path.join(DST, f), 'w', encoding='utf-8').write(patch(h))
    print('patched', f)
