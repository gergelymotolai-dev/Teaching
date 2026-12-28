/* The program with its insides within reach: page.evaluate(() => vs('buildProject(…)')) runs code in the program's own scope.
 * open() makes a copy of dist/verdant-studio.html with that one door added (work/program.html), opens it in Chromium and
 * returns { b, p, errs }: the browser, the page and everything that went wrong on it. */
const fs = require('fs'), path = require('path'), APP = path.join(__dirname, '../../'), WORK = path.join(__dirname, '../work/');
async function open(opt) {
  const { chromium } = require(APP + 'scripts/launch.js');
  const html = fs.readFileSync(APP + 'dist/verdant-studio.html', 'utf8'), at = html.lastIndexOf('\n})();'), file = WORK + 'program.html', own = file + '.' + process.pid;
  if (at < 0) throw new Error('the end of the program is not where it was');
  fs.mkdirSync(WORK, { recursive: true }); fs.writeFileSync(own, html.slice(0, at) + '\nwindow.vs = (code) => eval(code);' + html.slice(at)); fs.renameSync(own, file);   // several chapters can be recorded at once
  const b = await chromium.launch(), c = await b.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, offline: true }, opt || {})), p = await c.newPage(), errs = [];
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 700))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 500)); });
  await p.goto('file://' + file); await p.waitForTimeout(250);
  return { b, p, errs };
}
module.exports = { open };
