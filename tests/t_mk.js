// the make-up's extras: on the food's own line (2 tomatoes), not a second "Tomato, extra" line
const { chromium } = require('playwright');
const path = require('path'), assert = require('assert');
(async () => {
  const b = await chromium.launch();
  for (const dir of ['../dist']) {
    const page = await (await b.newContext()).newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.goto('file://' + path.join(__dirname, dir, 'Seifs-Cut-Plan.html')); await page.waitForTimeout(500);
    const out = await page.evaluate(() => {
      const strip = s => String(s).replace(/<[^>]+>/g, '');
      const res = [];
      // every home meal, with every extra the make-up can give it
      for (let d = 0; d < 7; d++) for (let bi = 0; bi < 12; bi++) {
        let blk; try { blk = ENG.dayBlock('en', d, bi, { arr: ENG.defaultArr(), store: {} }); } catch (e) { continue; }
        if (!blk || !blk.body) continue;
        for (const lang of ['en', 'ar']) {
          let x; try { x = ENG.dayBlock(lang, d, bi, { arr: ENG.defaultArr(), store: {}, mk: { t: 1, f: 1, e: 1, k: 1, y: 1 } }); } catch (e) { res.push(d + '-' + bi + ' ' + lang + ' ERROR ' + e.message); continue; }
          const tb = (x.body || []).find(e => e.t === 'table' && e.mkAdd);
          if (!tb) continue;
          const rows = tb.rows.map((r, i) => strip(r[0]) + ' | ' + r.slice(lang === 'en' ? 2 : 1).map(strip).join(' | ') + (tb.mkAdd[i] ? '  [+' + tb.mkAdd[i] + ']' : ''))
            .filter(s => /Tomato|Egg|Tuna|Orange|yogurt|طماطم|بيض|تونة|برتقان|زبادي/i.test(s));
          res.push(d + '-' + bi + ' ' + lang + ': ' + rows.join('  //  '));
        }
      }
      return res;
    });
    console.log('=== the page');
    out.forEach(x => console.log(x));
  }
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
