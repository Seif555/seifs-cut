// Runs every test, one after another, against the page the build wrote (build first: python3 build.py).
//   node run.js              all of them
//   node run.js t_back t_mk  just these
// Each test opens the offline copy (dist/Seifs-Cut-Plan.html) in Chromium with a fixed clock, in English and Arabic,
// clicks through it and checks what it shows and saves. They run one at a time: several Chromiums at once make the
// page slow enough for a wait to time out.
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');

const page = path.join(__dirname, '..', 'dist', 'Seifs-Cut-Plan.html');
if (!fs.existsSync(page) || !fs.existsSync(path.join(__dirname, '..', 'index.html'))) {
  console.error('Build the page first: python3 build.py (in the folder above this one)');
  process.exit(2);
}
const pick = process.argv.slice(2).map(n => n.replace(/\.js$/, ''));
const all = fs.readdirSync(__dirname).filter(f => /^(t_.*|smoke)\.js$/.test(f)).map(f => f.replace(/\.js$/, '')).sort();
const tests = pick.length ? all.filter(n => pick.includes(n)) : all;
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });

const failed = [];
for (const name of tests) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, name + '.js')], { cwd: __dirname, encoding: 'utf8', timeout: 10 * 60 * 1000 });
  const ok = r.status === 0;
  // what each test printed goes to out/<name>.log, to look at when one fails
  fs.writeFileSync(path.join(__dirname, 'out', name + '.log'), (r.stdout || '') + (r.stderr || ''));
  console.log((ok ? 'pass ' : 'FAIL ') + name + '  (' + Math.round((Date.now() - t0) / 1000) + ' s)');
  if (!ok) { failed.push(name); console.log(((r.stderr || '') + (r.stdout || '')).trim().split('\n').slice(-12).map(l => '     ' + l).join('\n')); }
}
console.log(failed.length ? '\n' + failed.length + ' failed: ' + failed.join(', ') : '\nAll ' + tests.length + ' passed.');
process.exit(failed.length ? 1 : 0);
