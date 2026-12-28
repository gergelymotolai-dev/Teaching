const { chromium } = require('./launch');
/* The Scott Residence lab stays the way classes know it. fixtures/scott-lab.json holds a student design with one of nearly
 * everything, and what the app said about it before the starter layouts and the before and after view were added: every menu, the
 * library's Garden tab, the schedule, the cost, the design check, the Show tab, the Export dialog and the panels of single items.
 * This check opens the design and compares, word for word.
 *   node scripts/e2e_lab.js [output-dir]
 * After a change to the lab that is wanted: node scripts/e2e_lab.js --write puts what it says now into the fixture. */
const path = require('path'), fs = require('fs');
const FIX = path.resolve(__dirname, 'fixtures/scott-lab.json'), write = process.argv.includes('--write');
const URL = 'file://' + path.resolve(process.env.LAB_HTML || path.resolve(__dirname, '../dist/verdant-studio.html'));
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[lab] ok: ' : '[lab] FAIL: ') + m); };

/* what the app says about the design, part by part */
async function read(p) {
  const out = {}, text = (q) => p.evaluate((s) => { const e = document.querySelector(s), l = []; const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { if (c.data.trim()) l.push(c.data.trim().replace(/\s+/g, ' ')); } else if (c.nodeType === 1 && !/^(svg|script|style|option)$/i.test(c.tagName) && !c.hidden) walk(c); } }; walk(e); return l.join(' | '); }, q);
  for (const i of [0, 1, 2, 3, 4]) { await p.click(`[data-menu="${i}"]`); await p.waitForTimeout(60); out['menu ' + ['File', 'Edit', 'View', 'Arrange', 'Help'][i]] = await p.$$eval('.menu.open [data-m]', (l) => l.map((e) => e.textContent.trim().replace(/\s+/g, ' ')).join(' | ')); await p.keyboard.press('Escape'); }
  await p.click('[data-libtab="garden"]'); await p.waitForTimeout(120); out['library, Garden tab'] = await text('#libList'); await p.click('[data-libtab="plants"]');
  for (const [name, pane, box] of [['plant schedule', 'pSched', '#sched'], ['cost estimate', 'pCost', '#cost'], ['Show tab', 'pLayers', '#pLayers']]) { await p.click(`[data-pane="${pane}"]`); await p.waitForTimeout(180); out[name] = await text(box); }
  await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(200); out['design check'] = await text('#issues');
  await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(120);
  const ids = await p.$$eval('#objList [data-obj]', (l) => l.map((e) => e.dataset.obj));
  for (const id of ids) { await p.locator(`#objList [data-obj="${id}"]`).first().click(); await p.waitForTimeout(40); out['Properties of ' + id] = await text('#props'); }
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.click('#bExport'); await p.waitForTimeout(400); out['Export dialog'] = await p.$$eval('#dlg button', (l) => l.map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | ')); await p.keyboard.press('Escape');
  return out;
}

(async () => {
  const fix = JSON.parse(fs.readFileSync(FIX, 'utf8')), b = await chromium.launch(), errs = [], reqs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  await p.goto(URL, { timeout: 30000 }); await p.waitForTimeout(300);
  await p.setInputFiles('#fileIn', { name: 'scott.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fix.design)) }); await p.waitForTimeout(700);
  const n = await p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')).items.length);
  ok(n === fix.design.items.length, `the design opens with all its ${n} items`);
  const now = await read(p);
  if (write) { fs.writeFileSync(FIX, JSON.stringify({ design: fix.design, says: now }, null, 1) + '\n'); console.log('written: ' + Object.keys(now).length + ' parts'); await b.close(); return; }
  const props = [];
  for (const k of new Set([...Object.keys(fix.says), ...Object.keys(now)])) {
    const a = (fix.says[k] || '').split(' | '), c = (now[k] || '').split(' | '), same = fix.says[k] === now[k], diff = same ? '' : `: gone ${JSON.stringify(a.filter((x) => !c.includes(x)).slice(0, 6))}, new ${JSON.stringify(c.filter((x) => !a.includes(x)).slice(0, 6))}`;
    if (/^Properties of/.test(k)) { props.push(k); if (!same) ok(false, k + diff); } else ok(same, k + (same ? ' says what it always said' : diff));
  }
  ok(props.length === n, `the panels of all ${props.length} items were compared`);
  await p.screenshot({ path: path.join((process.argv[2] && !write ? process.argv[2] : (fs.mkdirSync(path.resolve(__dirname, '../test-output'), { recursive: true }), path.resolve(__dirname, '../test-output'))), 'lab.png') }).catch(() => {});
  ok(!errs.length, errs.length ? 'console errors: ' + errs.slice(0, 3).join(' | ') : 'no console errors'); ok(!reqs.length, 'no network requests');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
