// a real week with replacements: the cards the make-up adjusts, and what their lines say
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'ar']) for (const perm of [{ ora: 'apple' }, { ora: 'banana', tom: 'carrot' }, { tun: 'oil', yog: 'greek0', alm: 'peanut' }]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Africa/Cairo' });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(([p, l]) => {
      localStorage.setItem('seifcut.state.v1', JSON.stringify({ v: 1, mode: 'ongoing', start: '2026-11-15', seedV: 3, updated: 1, sub: { perm: p, wk: {}, meal: {} }, wt: { '2026-11-15': 105 } }));
      localStorage.setItem('seifcut.prefs.v1', JSON.stringify({ lang: l, view: 'plan', theme: 'light' }));
    }, [perm, lang]);
    const page = await ctx.newPage(), errs = [];
    await page.clock.install({ time: new Date('2026-11-29T09:00:00+02:00') });
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('file://' + path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html')); await page.waitForTimeout(600);
    const seen = [];
    for (let d = 0; d < 7; d++) {
      await page.locator('[data-act="day"][data-d="' + d + '"]').first().click(); await page.waitForTimeout(150);
      const rows = await page.evaluate(() => [...document.querySelectorAll('#view li.tl')].filter(li => li.querySelector('.upd.mkx')).map(li => {
        const t = li.querySelector('.ttl').textContent.trim();
        const ing = [...li.querySelectorAll('ul.ing li')].map(x => x.querySelector('.ing-name > span').textContent.trim() + ' = ' + x.querySelector('.ing-amt').textContent.replace(/\s+/g, ' ').trim());
        const mk = [...li.querySelectorAll('.chg.mk li')].map(x => x.textContent.trim());
        return t + '\n      mk: ' + mk.join(' / ') + '\n      ' + ing.filter(s => /Tomato|Egg|Tuna|Orange|Apple|Banana|Carrot|yogurt|Yogurt|طماطم|بيض|تونة|برتقان|تفاح|موز|جزر|زبادي/.test(s)).join('\n      ');
      }));
      rows.forEach(r => seen.push('Day ' + (d + 1) + ': ' + r));
    }
    console.log('=== ' + lang + ' ' + JSON.stringify(perm) + (errs.length ? ' ERRORS ' + errs.join('; ') : ''));
    seen.forEach(s => console.log('  ' + s));
    const all = seen.join('\n');
    assert.ok(!/, extra|، زيادة|زيادة \|/.test(all), 'no "extra" lines');
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
