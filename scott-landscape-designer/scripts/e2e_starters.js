const { chromium } = require('./launch');
/* End-to-end check of the starter layouts: the choice in the project setup and in Arrange → Starter layout, how they fit
 * many lots and houses, working with a layout afterwards, saving and reopening, small screens, the Scott lab left alone.
 *   node scripts/e2e_starters.js [output-dir] */
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[starters] ok: ' : '[starters] FAIL: ') + m); };
const errs = [], reqs = [], KINDS = ['front', 'patio', 'kitchen', 'pollinator', 'privacy'];
async function open(b, w, h, o) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: h }, offline: true, acceptDownloads: true }, o)), p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  await p.goto(URL, { timeout: 30000 }); await p.waitForTimeout(300);
  p.st = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  p.scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height]; }, [x, y]);
  p.tap = async (x, y, o2) => { const [a, c] = await p.scr(x, y); await p.mouse.click(a, c, o2); await p.waitForTimeout(80); };
  p.setup = async () => { await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close(); }); await p.click('#bNew'); await p.click('[data-new="pro"]'); };
  p.step = (i) => p.click(`[data-step="${i}"]`);
  p.menu = async (i, id) => { await p.click(`[data-menu="${i}"]`); await p.click(`.menu.open [data-m="${id}"]`); await p.waitForTimeout(300); };
  p.starter = () => p.menu(3, 'starter');
  p.undo = async () => { await p.keyboard.press('Control+z'); await p.waitForTimeout(200); };
  p.toast = () => p.textContent('#toast');
  return p;
}
const same = (a, b) => { const k = (v) => (Array.isArray(v) ? v.map(k) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, k(v[q])])) : v); return JSON.stringify(k(a)) === JSON.stringify(k(b)); };
/* geometry of the saved design, in feet */
const inP = (q, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const segD = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(q[0] - a[0] - t * x, q[1] - a[1] - t * y); };
const edgeD = (q, P) => Math.min(...P.map((a, i) => segD(q, a, P[(i + 1) % P.length])));
const lotOf = (s) => s.site.lotPts || [[0, 0], [s.site.w, 0], [s.site.w, s.site.h], [0, s.site.h]];
const middle = (P) => { let a = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; }); return [x / 3 / a, y / 3 / a]; };
/* what is wrong with a layout: plants on the house, the paving or each other, outside the lot, in front of a door */
function faults(s) {
  const out = [], lot = lotOf(s), mine = s.items.filter((i) => i.sl), house = s.items.filter((i) => i.type === 'building'), paved = s.items.filter((i) => i.type === 'paveShape' || i.type === 'patio'), plants = mine.filter((i) => i.r && i.sp);
  for (const i of plants) {
    const q = [i.x, i.y], tree = /tree/.test(i.type);
    if (!inP(q, lot)) out.push(i.type + ' outside the lot');
    for (const h of house) if (inP(q, h.pts) || edgeD(q, h.pts) < (tree ? 4 : i.r * 0.6)) out.push(i.type + ' at the wall');
    for (const v of paved) if (inP(q, v.pts || [])) out.push(i.type + ' on the paving');
    for (const o of plants) if (o !== i && /tree/.test(o.type) === tree && Math.hypot(o.x - i.x, o.y - i.y) < (o.r + i.r) * (tree ? 0.55 : 0.75)) out.push(i.type + ' crowds ' + o.type);
    for (const h of house) for (const d of h.doors || []) { const a = h.pts[d.e], c = h.pts[(d.e + 1) % h.pts.length], x = a[0] + (c[0] - a[0]) * d.t, y = a[1] + (c[1] - a[1]) * d.t; if (Math.hypot(x - i.x, y - i.y) < (tree ? 3 : i.r * 0.9)) out.push(i.type + ' in a doorway'); }
  }
  for (const i of mine.filter((q) => q.pts && !/fence|lights|path/.test(q.type))) for (const q of i.pts) {
    if (!inP(q, lot) && edgeD(q, lot) > 0.6) out.push(i.type + ' over the property line');
    for (const h of house) if (inP(q, h.pts) && edgeD(q, h.pts) > 0.8) out.push(i.type + ' under the house');
  }
  return [...new Set(out)];
}

/* the outline of a drawn shape: its points, and where it is curved the curve between them (sharp at the points in the list) */
function outline(it) {
  const P = it.pts, N = P.length; if (!it.smooth) return P;
  const hard = new Set(Array.isArray(it.smooth) ? it.smooth : []), U = P.map((p, i) => { const q = P[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L, L]; });
  const D2 = P.map((p, i) => { const a = U[(i - 1 + N) % N], c = U[i]; if (hard.has(i)) return null; const x = a[0] * a[2] + c[0] * c[2], y = a[1] * a[2] + c[1] * c[2], L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
  return P.flatMap((p, i) => { const j = (i + 1) % N, q = P[j], h = U[i][2] / 3, a = D2[i] || U[i], e = D2[j] || U[i]; return [0, 1, 2, 3, 4, 5].map((k) => { const t = k / 6, u = 1 - t; return [0, 1].map((m) => u * u * u * p[m] + 3 * u * u * t * (p[m] + a[m] * h) + 3 * u * t * t * (q[m] - e[m] * h) + t * t * t * q[m]); }); });
}
const sizeOf = (P) => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const boxOf = (i) => { const r = (i.rot || 0) * Math.PI / 180; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const x = a * i.w / 2, y = c * i.h / 2; return [i.x + x * Math.cos(r) - y * Math.sin(r), i.y + x * Math.sin(r) + y * Math.cos(r)]; }); };
/* where one can walk: a grid of half a foot over the lot, open where nobody bumps into a wall, fence, bed, shrub or piece of furniture
 * with c ft to each side; squares that hang together get the same number. at(x, y, reach) is the number near a spot, big the largest */
function ways(s, c) {
  const lot = lotOf(s), W = Math.ceil(Math.max(...lot.map((p) => p[0])) * 2), H = Math.ceil(Math.max(...lot.map((p) => p[1])) * 2), n = new Int32Array(W * H), size = [0], ob = [], gates = s.items.filter((i) => i.type === 'gate');
  for (const i of s.items) {
    if (i.bg || i.drift || i.hidden || /^(lawn|lawnShape|ground|paveShape|patio|path|lights|gate|umbrella)$/.test(i.type)) continue;
    if (i.r) ob.push({ c: [i.x, i.y], r: /tree/.test(i.type) ? 0.6 : i.r * 0.85 }); else if (i.type === 'fence' || i.type === 'wall') ob.push({ L: i.pts, fence: true }); else ob.push({ P: i.pts ? outline(i) : boxOf(i) });
  }
  for (const o of ob) { const q = o.P || o.L || [[o.c[0] - o.r, o.c[1] - o.r], [o.c[0] + o.r, o.c[1] + o.r]], xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); o.b = [Math.min(...xs) - c, Math.min(...ys) - c, Math.max(...xs) + c, Math.max(...ys) + c]; }
  const hit = (o, q) => (o.c ? Math.hypot(q[0] - o.c[0], q[1] - o.c[1]) < o.r + c : o.L ? o.L.slice(1).some((p, k) => segD(q, o.L[k], p) < c) : inP(q, o.P) || edgeD(q, o.P) < c);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = [i / 2 + 0.25, j / 2 + 0.25]; if (!inP(q, lot)) continue; const gate = gates.some((g) => Math.hypot(g.x - q[0], g.y - q[1]) < Math.max(1.2, g.w / 2 - 0.4)); n[j * W + i] = ob.some((o) => !(o.fence && gate) && q[0] > o.b[0] && q[0] < o.b[2] && q[1] > o.b[1] && q[1] < o.b[3] && hit(o, q)) ? 0 : -1; }
  for (let k = 0; k < W * H; k++) { if (n[k] !== -1) continue; const id = size.length, todo = [k]; n[k] = id; let a = 0; while (todo.length) { const e = todo.pop(), x = e % W, y = (e - x) / W; a++; for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (u >= 0 && v >= 0 && u < W && v < H && n[v * W + u] === -1) { n[v * W + u] = id; todo.push(v * W + u); } } size.push(a / 4); }
  const all = (f) => { const out = new Set(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (n[j * W + i] > 0 && f(i / 2 + 0.25, j / 2 + 0.25)) out.add(n[j * W + i]); return out; };
  return { big: size.indexOf(Math.max(...size)), size, all, at: (x, y, r) => all((a, d) => Math.hypot(a - x, d - y) < r) };
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([setupPart(b), dialogPart(b), fitPart(b, 0), fitPart(b, 1), nativePart(b), editPart(b), smallPart(b), labPart(b), wayPart(b), carryPart(b), refitPart(b), rulesPart(b)]);
  ok(!errs.length, errs.length ? 'console errors: ' + errs.slice(0, 4).join(' | ') : 'no console errors');
  ok(!reqs.length, reqs.length ? 'network requests: ' + reqs.slice(0, 3).join(' ') : 'no network requests');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

/* the Yard step of the project setup */
async function setupPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.fill('[data-pj="name"]', 'Garcia Residence'); await p.step(3); await p.waitForTimeout(150);
  ok(/4 Yard/.test(await p.textContent('.pjtabs')) && await p.locator('#pjPane [data-starter]').count() === 5, 'the Yard step of the setup offers five starter layouts');
  ok(await p.locator('#pjPane [data-starter]:checked').count() === 0 && !(await p.isVisible('#stStyle')) && /Optional/.test(await p.textContent('#stNote')), 'none is picked at first, and the step says it is optional');
  const parts = () => p.locator('#pjSheet svg path').count(), bare = await parts();
  await p.click('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(500);
  const front = await parts();
  ok(front > bare + 40 && await p.isVisible('#stStyle'), `a tick shows the layout in the preview at once (${bare} → ${front} shapes) and brings up the choice of plants`);
  const html = () => p.evaluate(() => document.querySelector('#pjSheet svg').innerHTML), one = await html();
  await p.click('#pjPane [data-planting="native"]'); await p.waitForTimeout(500);
  ok(await html() !== one && await p.getAttribute('[data-planting="native"]', 'aria-pressed') === 'true' && /South/.test(await p.textContent('#stWhat')), 'native plants change the preview and say what they are for');
  for (const k of ['patio', 'pollinator']) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
  await p.waitForTimeout(600); await p.screenshot({ path: D + 'starters-setup.png' });
  /* another lot after the choice: the layouts follow */
  await p.step(1); await p.click('[data-tile="corner"]'); await p.waitForTimeout(700);
  ok(await parts() > bare + 100, 'the layouts are fitted again when the lot is changed afterwards');
  await p.step(3); await p.click('#pjNext'); await p.waitForTimeout(700);
  const s = await p.st(), sl = new Set(s.items.map((i) => i.sl).filter(Boolean));
  ok(sl.size === 3 && ['front', 'patio', 'pollinator'].every((k) => sl.has(k)) && s.site.lotk.k === 'corner', `Create project puts the picked layouts on the plan: ${s.items.filter((i) => i.sl).length} items`);
  ok(/Layout added/.test(await p.toast()), 'and says so');
  const F = faults(s); ok(!F.length, 'nothing stands on the house, the paving, a neighbor or outside the lot' + (F.length ? ': ' + F.join(', ') : ''));
  await p.undo();
  const e = await p.st(); ok(!e.items.some((i) => i.sl) && e.items.some((i) => i.type === 'building'), 'undo takes the layout off and leaves the house and the driveway');
  await p.keyboard.press('Control+y'); await p.waitForTimeout(250);
  ok((await p.st()).items.filter((i) => i.sl).length === s.items.filter((i) => i.sl).length, 'redo brings it back');
  /* no house: the two that need one are off, with the reason */
  await p.setup(); await p.step(2); await p.click('[data-tile="none"]'); await p.step(3); await p.waitForTimeout(200);
  ok(await p.isDisabled('[data-starter="front"]') && await p.isDisabled('[data-starter="patio"]') && !(await p.isDisabled('[data-starter="pollinator"]')) && /need a house/.test(await p.textContent('#stNote')), 'without a house, front yard and patio garden are off and the step says why');
  await p.click('#pjPane .tile:has([data-starter="pollinator"])'); await p.waitForTimeout(300);
  ok(/need a house/.test(await p.textContent('#stNote')), 'the reason stays when another layout is picked');
  await p.step(1); await p.click('[data-tile="own"]'); await p.step(3); await p.waitForTimeout(150);
  ok(await p.locator('[data-starter]').count() === 0 && /Arrange → Starter layout/.test(await p.textContent('#pjPane')), 'for a lot drawn by hand the step points to the menu instead');
  await p.context().close();
}

/* Arrange → Starter layout on an open design */
async function dialogPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.click('#pjCreate'); await p.waitForTimeout(400);
  const kept = (await p.st()).items;
  ok(await p.isVisible('[data-img-act="starter"]'), 'an empty yard offers a layout under Properties');
  await p.click('[data-img-act="starter"]'); await p.waitForTimeout(600);
  ok(await p.isChecked('[data-starter="front"]') && /Adds .*shrubs/.test(await p.textContent('#stFacts')) && await p.locator('#stSheet svg').count() === 1, 'the dialog opens with a first layout in the picture: ' + (await p.textContent('#stFacts')));
  await p.click('.tile:has([data-starter="front"])'); await p.waitForTimeout(250);
  ok(await p.isDisabled('#stAdd') && /Pick one/.test(await p.textContent('#stNote')), 'with nothing ticked there is nothing to add');
  for (const k of ['patio', 'kitchen']) await p.click(`.tile:has([data-starter="${k}"])`);
  ok(await p.evaluate(() => new Set([...document.querySelectorAll('#dlgBody .picks .tile')].map((e) => getComputedStyle(e).outlineStyle)).size === 1), 'no layout has a frame as if it were chosen when the window opens with a mouse click');
  await p.click('[data-planting="easy"]'); await p.waitForTimeout(500); await p.screenshot({ path: D + 'starters-dialog.png' });
  await p.click('#stAdd'); await p.waitForTimeout(500);
  const s = await p.st(), mine = s.items.filter((i) => i.sl);
  ok(!(await p.evaluate(() => document.getElementById('dlg').open)) && mine.some((i) => i.sl === 'patio' && i.type === 'paveShape') && mine.some((i) => i.sl === 'kitchen' && i.rows) && /Layouts added/.test(await p.toast()), `both are added: a patio with furniture and beds of crops in rows (${mine.length} items)`);
  ok(kept.every((i) => s.items.some((q) => same(q, i))) && s.items.length === kept.length + mine.length, 'what was on the plan is still there');
  ok(mine.every((i) => i.type !== 'paveShape' || !i.ex) && !(await p.isVisible('[data-img-act="starter"]')), 'new paving counts as new, and the offer under Properties is gone');
  const F = faults(s); ok(!F.length, 'they fit' + (F.length ? ': ' + F.join(', ') : ''));
  /* the design check, by item: nothing it says is about the layout */
  await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(300);
  const said = await p.$$eval('#issues li', (l) => l.map((x) => x.textContent.replace(/Show$/, '')).filter((t) => !/Client wants|No problems/.test(t)));
  ok(!said.some((t) => /tree|shrub|bed|patio|walk|table|chair|grill|fire/i.test(t)), 'the design check finds nothing wrong with them' + (said.length ? ' (it says: ' + said.join(' | ').slice(0, 200) + ')' : ''));
  /* again: replaced, not doubled */
  await p.starter(); await p.waitForTimeout(500);
  ok(await p.locator('.tile', { hasText: 'On the plan' }).count() === 2, 'the dialog marks the layouts that are on the plan');
  for (const k of KINDS) if (await p.isChecked(`[data-starter="${k}"]`)) await p.click(`.tile:has([data-starter="${k}"])`);
  await p.click('.tile:has([data-starter="patio"])'); await p.click('[data-planting="classic"]'); await p.waitForTimeout(500);
  ok(/^Replace/.test((await p.textContent('#stAdd')).trim()) && /replaces the patio garden/.test(await p.textContent('#stNote')), 'picking one again says that it will be replaced');
  await p.click('#stAdd'); await p.waitForTimeout(400);
  const r = await p.st(), ids = new Set(s.items.map((i) => i.id));
  ok(r.items.filter((i) => i.sl === 'patio' && i.type === 'paveShape').length === s.items.filter((i) => i.sl === 'patio' && i.type === 'paveShape').length && r.items.filter((i) => i.sl === 'patio').every((i) => !ids.has(i.id)) && r.items.filter((i) => i.sl === 'kitchen').every((i) => ids.has(i.id)), 'the new patio garden takes the place of the old one, the kitchen garden stays');
  await p.undo();
  ok(same((await p.st()).items, s.items), 'undo brings the old one back, exactly');
  await p.starter(); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(same((await p.st()).items, s.items), 'closing the dialog changes nothing');
  /* the house moves: the layout stays, and the app says how to fit it again */
  const h = s.items.find((i) => i.type === 'building'), [x, y] = middle(h.pts);
  await p.tap(x, y); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(600);
  ok(/stays where it is/.test(await p.toast()), 'moving the house says that the layout stays and how to fit it again');
  /* with the Design layer off, a new layout would be on the plan but out of sight */
  await p.keyboard.press('Escape'); await p.click('[data-pane="pLayers"]'); await p.click('#tDesign'); await p.waitForTimeout(100);
  await p.starter(); await p.waitForTimeout(300); if (!(await p.isChecked('[data-starter="privacy"]'))) await p.click('.tile:has([data-starter="privacy"])'); await p.waitForTimeout(400); await p.click('#stAdd'); await p.waitForTimeout(400);
  ok(await p.isChecked('#tDesign') && await p.evaluate(() => document.getElementById('gDesign').style.display !== 'none'), 'adding a layout turns the Design layer back on');
  /* from the library */
  await p.keyboard.press('Escape'); await p.click('[data-libtab="garden"]'); await p.waitForTimeout(150);
  ok(/Starter layouts/i.test(await p.textContent('#libList')), 'the Garden tab of the library has a group for them');
  await p.context().close();
}

/* every lot and house shape, every street side, all five layouts at once */
async function fitPart(b, half) {
  const p = await open(b, 1280, 800), seen = [], bad = [];
  const cases = [['rect', 'rect', 'bottom', 'right'], ['corner', 'L', 'bottom', 'left'], ['cul', 'T', 'bottom', 'right'], ['wedge', 'U', 'left', 'left'], ['L', 'H', 'top', 'right'], ['flag', 'Z', 'right', 'left'], ['quad', 'L', 'bottom', 'none'], ['rect', 'U', 'left', 'none']].filter((_, i) => i % 2 === half);
  for (const [lot, house, street, garage] of cases) {
    await p.setup(); await p.step(1); await p.click(`[data-tile="${lot}"]`); await p.selectOption('[data-pj="street"]', street);
    if (lot === 'L' || lot === 'rect') { await p.fill('[data-lot="w"]', '140'); await p.fill('[data-lot="d"]', '170'); }
    await p.step(2); await p.click(`[data-tile="${house}"]`); await p.selectOption('[data-pj="garage"]', garage);
    if (house === 'U') await p.fill('[data-pj="rot"]', '15');
    await p.step(3); for (const k of KINDS) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
    await p.waitForTimeout(700); await p.click('#pjNext'); await p.waitForTimeout(600);
    const s = await p.st(), got = KINDS.filter((k) => s.items.some((i) => i.sl === k)), f = faults(s), n = s.items.filter((i) => i.sl).length;
    seen.push(`${lot}/${house} ${n}`);
    if (f.length || got.length < 3 || n < 25) bad.push(`${lot}/${house}/${street}: ${n} items, ${got.join(' ')} ${f.join(', ')}`);
    if (lot === 'cul') await p.screenshot({ path: D + 'starters-cul.png' });
  }
  ok(!bad.length, `all five on different lots, houses and street sides fit (${seen.join(', ')})` + (bad.length ? ': ' + bad.join(' | ') : ''));
  await p.context().close();
}

/* the native choice keeps its word, in sun and in shade: only plants of the region */
const NATIVE = 'acru quph qush ceca cofl amar magg juvi ilvn itvi hyqu caam vaas muca pavi scsc chla syno baau phpa ecpu soru lisp ruhi astu cove phsu pedi pymu modi eupu cyda'.split(' ');
async function nativePart(b) {
  const p = await open(b, 1280, 800), odd = new Set(), seen = new Set(), twice = [];
  for (const [lot, house, street, north] of [['rect', 'rect', 'bottom', '90'], ['corner', 'L', 'left', '0'], ['cul', 'U', 'top', '200'], ['rect', 'H', 'bottom', '180']]) {
    await p.setup(); await p.step(1); await p.click(`[data-tile="${lot}"]`); await p.selectOption('[data-pj="street"]', street); await p.fill('#pjNorth', north);
    await p.step(2); await p.click(`[data-tile="${house}"]`); await p.step(3);
    for (const k of ['front', 'patio', 'pollinator', 'privacy']) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
    await p.click('#pjPane [data-planting="native"]'); await p.waitForTimeout(500);
    twice.push(...await p.evaluate(() => { const l = [...document.querySelectorAll('[id]')].map((e) => e.id); return l.filter((k, i) => l.indexOf(k) !== i); })); await p.click('#pjNext'); await p.waitForTimeout(500);
    for (const i of (await p.st()).items.filter((q) => q.sl)) for (const sp of (i.mix || (i.sp ? [i] : [])).map((m) => m.sp)) { seen.add(sp); if (!NATIVE.includes(sp)) odd.add(sp); }
  }
  ok(!odd.size && seen.size > 15, `"Native plants" brings native plants only, in sun and in shade (${seen.size} kinds)` + (odd.size ? ': ' + [...odd].join(', ') : ''));
  ok(!twice.length, 'the preview shares no clip path with the plan behind it: after a corner lot, a cul-de-sac was cut with the old sidewalk' + (twice.length ? ': ' + twice.slice(0, 4) : ''));
  /* a privacy planting that finds room for one or two evergreens says so */
  await p.setup(); await p.step(3); for (const k of KINDS) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
  for (const style of ['classic', 'native', 'easy']) {
    await p.click(`#pjPane [data-planting="${style}"]`); await p.waitForTimeout(600); const said = await p.textContent('#pjNotes');
    const off = await p.evaluate(() => { const b = document.getElementById('pjSheet'), v = b.querySelector('svg').viewBox.baseVal; return Math.abs(v.width / v.height - b.clientWidth / b.clientHeight); });
    ok(off < 0.01, `${style}: the preview fills its box, with or without a note under it (${off.toFixed(3)})`);
    if (style !== 'classic') { await p.click('#pjNext'); await p.waitForTimeout(500); const n = (await p.st()).items.filter((i) => i.sl === 'privacy' && (i.type === 'etree' || i.type === 'bshrub')).length; ok(/only (one|two) evergreen/.test(said) === (n > 0 && n < 3), `${style}: ${n} evergreen${n === 1 ? '' : 's'} for privacy, and the note says ${said ? '“' + said + '”' : 'nothing'}`); await p.setup(); await p.step(3); for (const k of KINDS) await p.click(`#pjPane .tile:has([data-starter="${k}"])`); }
  }
  await p.context().close();
}

/* working with a layout like with anything else on the plan */
async function editPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.fill('[data-pj="name"]', 'Edit Test'); await p.step(3);
  for (const k of ['front', 'pollinator']) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
  await p.waitForTimeout(500); await p.click('#pjNext'); await p.waitForTimeout(700);
  const s = await p.st(), by = (f) => s.items.filter((i) => i.sl && f(i));
  /* a shrub: click, move with the arrows, delete, undo */
  const shrub = by((i) => i.type === 'bshrub')[0];
  await p.tap(shrub.x, shrub.y);
  ok(await p.locator('#gOver [data-h]').count() >= 1 && /spread/i.test(await p.textContent('#props')), 'a click on a shrub of the layout selects that shrub');
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(([id, x]) => Math.abs(JSON.parse(localStorage.getItem('scottDesign.v1')).items.find((i) => i.id === id).x - x) > 0.01, [shrub.id, shrub.x], { timeout: 5000 }).catch(() => {});   // a nudge is saved a moment later
  ok(Math.abs((await p.st()).items.find((i) => i.id === shrub.id).x - shrub.x - 1) < 0.06, 'it moves like any other plant');
  await p.keyboard.press('Delete'); await p.waitForTimeout(250);
  ok(!(await p.st()).items.some((i) => i.id === shrub.id), 'and can be deleted');
  await p.undo(); await p.undo(); await p.keyboard.press('Escape');
  /* a bed: its handles are far enough apart to use */
  const beds = by((i) => i.type === 'bedShape' && !i.drift), gaps = beds.flatMap((i) => i.pts.map((q, k) => { const r = i.pts[(k + 1) % i.pts.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]); }));
  ok(beds.length > 0 && beds.every((i) => i.pts.length <= 40) && gaps.filter((g) => g < 1.2).length <= gaps.length * 0.12, `beds have few points to drag: ${beds.map((i) => i.pts.length).join(', ')}`);
  /* its edge: a click on the choice it has does nothing, and straight and back gives the same bed (the curves keep their sharp corners at the walls) */
  const big = beds[0], pull = async (i) => { await p.keyboard.press('Escape'); await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(80); await p.locator(`#objList [data-obj="${i.id}"]`).first().click(); await p.waitForTimeout(120); }, bed = async (i) => (await p.st()).items.find((q) => q.id === i.id), shape = () => p.evaluate((id) => document.querySelector(`#gDesign [data-id="${id}"] path`).getAttribute('d'), big.id);
  await pull(big); const d0 = await shape(); await p.click('[data-setsmooth="curved"]'); await p.waitForTimeout(150); const same1 = await shape() === d0 && same(await bed(big), big);
  await p.click('[data-setsmooth="straight"]'); await p.waitForTimeout(150); const d1 = await shape(); await p.click('[data-setsmooth="curved"]'); await p.waitForTimeout(150);
  ok(same1 && d1 !== d0 && await shape() === d0 && same(await bed(big), big), 'Curved, Straight and Curved again leave a bed as the layout drew it');
  /* a planting inside a bed takes its ground and edge from the bed below, so it has no edge of its own */
  const drift = by((i) => i.drift && i.pts)[0];
  ok(!!drift && by((i) => i.drift).every((i) => i.sp || (i.mix && i.mix.length)), 'the plantings inside a bed are items of their own, with real plants');
  await pull(drift); await p.click('[data-pane="pProps"]'); while (await p.locator('#props [data-mixdel]').count() > 1) { await p.locator('#props [data-mixdel]').last().click(); await p.waitForTimeout(80); }
  await p.selectOption('#props [data-mix="0"]', 'saro'); await p.waitForTimeout(200);
  ok((await bed(drift)).sp === 'saro' && !/Rows run/.test(await p.textContent('#props')) && await p.evaluate((id) => !document.querySelector(`#gDesign [data-id="${id}"]`).innerHTML.includes('ld-soil'), drift.id), 'a planting changed to an herb stays a planting in the mulch: no dug rows');
  while (!same((await p.st()).items, s.items)) { const n0 = JSON.stringify((await p.st()).items); await p.undo(); if (JSON.stringify((await p.st()).items) === n0) break; }
  ok(same((await p.st()).items, s.items), 'undo takes all of it back');
  await p.click('[data-pane="pSched"]'); await p.waitForTimeout(200);
  const sched = await p.textContent('#sched');
  ok(/shrub/i.test(sched) && /perennial/i.test(sched), 'the plant schedule lists what the layout brought');
  /* saved and opened again: the same design */
  const now = await p.st();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]); await dl.saveAs(D + 'starters.json');
  const q = await open(b, 1280, 800);
  await q.setInputFiles('#fileIn', D + 'starters.json'); await q.waitForTimeout(700);
  const back = await q.st();
  ok(same(back.items, now.items), `saved and opened again it is the same design (${back.items.length} items)`);
  await q.starter(); await q.waitForTimeout(400);
  ok(await q.locator('.tile', { hasText: 'On the plan' }).count() === 2, 'and the app still knows which layouts are on it');
  await q.context().close(); await p.context().close();
}

/* one can still walk everywhere: around the house, onto the patio, to the garden gate and up the path of the pollinator garden */
async function wayPart(b) {
  const p = await open(b, 1280, 800), bad = [], seen = [];
  const cases = [['default lot', {}], ['north to the left, fence', { north: '270', fence: 'back' }], ['small lot', { w: 55, d: 100, hw: 30, hd: 34, cars: '1' }], ['corner lot', { lot: 'corner', house: 'L' }], ['half an acre', { w: 130, d: 175, house: 'H', garage: 'br', north: '180' }], ['house turned', { w: 120, d: 140, rot: '15', garage: 'none' }]];
  for (const [name, o] of cases) {
    await p.setup(); await p.step(1); if (o.lot) await p.click(`[data-tile="${o.lot}"]`); if (o.w) { await p.fill('[data-lot="w"]', '' + o.w); await p.fill('[data-lot="d"]', '' + o.d); } if (o.north) await p.fill('#pjNorth', o.north);
    await p.step(2); if (o.house) await p.click(`[data-tile="${o.house}"]`); if (o.hw) { await p.fill('[data-house="w"]', '' + o.hw); await p.fill('[data-house="d"]', '' + o.hd); } if (o.garage) await p.selectOption('[data-pj="garage"]', o.garage); if (o.cars) await p.selectOption('[data-pj="cars"]', o.cars); if (o.rot) await p.fill('[data-pj="rot"]', o.rot);
    await p.step(3); if (o.fence) await p.selectOption('[data-pj="fence"]', o.fence); for (const k of KINDS) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
    await p.waitForTimeout(500); await p.click('#pjNext'); await p.waitForTimeout(500);
    const s = await p.st(), w = ways(s, 1.1), home = s.items.filter((i) => i.type === 'building').flatMap((i) => i.pts.map((q) => q[1])), front = Math.max(...home), back = Math.min(...home), say = (m) => bad.push(name + ': ' + m);
    /* from the lawn in front to the lawn behind, on one's own lot */
    const F = w.all((x, y) => y > front + 1), B = w.all((x, y) => y < back - 1); if (![...F].some((k) => B.has(k) && w.size[k] > 200)) say('no way around the house');
    const patio = s.items.find((i) => i.nm === 'Patio'), gate = s.items.find((i) => i.type === 'gate' && i.sl === 'kitchen'), plot = s.items.find((i) => i.sl === 'kitchen' && i.type === 'paveShape'), path = s.items.find((i) => i.nm === 'Garden path'), bed = s.items.find((i) => i.nm === 'Pollinator bed');
    const main = [...B].sort((a, c) => w.size[c] - w.size[a])[0];
    if (patio && !w.all((x, y) => inP([x, y], outline(patio))).has(main)) say('the patio is closed in');
    if (gate) { const m = middle(plot.pts), r = (gate.rot || 0) * Math.PI / 180, out = [-Math.sin(r), Math.cos(r)], d = (gate.x - m[0]) * out[0] + (gate.y - m[1]) * out[1] > 0 ? 2.6 : -2.6; if (!w.at(gate.x + out[0] * d, gate.y + out[1] * d, 1.3).has(main)) say('the garden gate is blocked'); }
    if (path) { const O = outline(path), c = [0, 1].map((k) => O.reduce((q, r) => q + r[k], 0) / O.length), far = O.slice().sort((q, r) => Math.hypot(r[0] - c[0], r[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])), u = far[0], v = far.find((q) => Math.hypot(q[0] - u[0], q[1] - u[1]) > 2.5); if (!bed || !w.at((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 2.6).has(main)) say('the path leads nowhere'); }   // its mouth is the end away from the seat
    seen.push([patio && 'patio', gate && 'gate', path && 'path'].filter(Boolean).length);
  }
  ok(!bad.length && seen.filter((k) => k === 3).length >= 4, `with all five layouts one can walk around the house, onto the patio, to the garden gate and to the path (${cases.length} yards)` + (bad.length ? ': ' + bad.join(' | ') : ''));
  await p.context().close();
}

/* a bed of a layout takes what is planted in it along */
async function carryPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.fill('[data-pj="name"]', 'Carry Test'); await p.step(3); for (const k of ['front', 'pollinator', 'privacy']) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
  await p.waitForTimeout(500); await p.click('#pjNext'); await p.waitForTimeout(600);
  const s = await p.st(), pick = async (i) => { await p.keyboard.press('Escape'); await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(80); await p.locator(`#objList [data-obj="${i.id}"]`).first().click(); await p.waitForTimeout(100); };
  const bed = s.items.find((i) => i.nm === 'Pollinator bed'), O = outline(bed), stands = s.items.filter((i) => i !== bed && i.sl && !(i.type === 'bedShape' && !i.drift) && (i.pts ? i.pts.filter((q) => inP(q, O)).length > i.pts.length / 2 : inP([i.x, i.y], O))), on = new Set(stands.map((i) => i.id));
  const shift = (a, c) => [c.pts ? c.pts[0][0] - a.pts[0][0] : c.x - a.x, c.pts ? c.pts[0][1] - a.pts[0][1] : c.y - a.y].map((v) => Math.round(v * 10) / 10).join(), after = async () => { const m = new Map((await p.st()).items.map((i) => [i.id, i])); return s.items.map((i) => [i, m.get(i.id)]); };
  await pick(bed); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(600);
  const mv = await after(), by = (i, c) => shift(i, c).split(',').map(Number), odd = mv.filter(([i, c]) => { const [dx, dy] = by(i, c); return Math.abs(dx) > 0.11 || Math.abs(dy - (i === bed || on.has(i.id) ? 1 : 0)) > 0.11; }).map(([i, c]) => (i.nm || i.type) + ' ' + shift(i, c)); ok(stands.length > 8 && !odd.length, `a bed moved with the arrow keys takes the ${stands.length} plantings and things in it along, and nothing else` + (odd.length ? ': ' + odd.join(' | ') : ''));
  await p.undo(); ok(same((await p.st()).items, s.items), 'undo puts all of it back');
  await p.keyboard.press('Control+d'); await p.waitForTimeout(400);
  const dup = (await p.st()).items.filter((i) => !s.items.some((q) => q.id === i.id)); ok(dup.length === stands.length + 1 && dup.every((i) => !i.sl), `Duplicate copies the bed with what stands in it (${dup.length} items), as a planting of one's own`); await p.undo();
  await pick(bed); await p.keyboard.press('Delete'); await p.waitForTimeout(300);
  const left = (await p.st()).items; ok(left.length === s.items.length - stands.length - 1 && /with everything planted in it/.test(await p.toast()), 'Delete takes the bed and its plantings, and says so'); await p.undo();
  ok(same((await p.st()).items, s.items), 'and undo brings them back');
  /* a tree in a bed: it moves along, and stays when the bed is deleted */
  const lawn = s.items.filter((i) => i.type === 'bedShape' && !i.drift && i.sl === 'privacy').find((q) => s.items.some((i) => /tree/.test(i.type) && inP([i.x, i.y], outline(q))));
  if (lawn) { const trees = s.items.filter((i) => /tree/.test(i.type) && inP([i.x, i.y], outline(lawn))); await pick(lawn); await p.keyboard.press('Delete'); await p.waitForTimeout(300); const l = (await p.st()).items; ok(trees.every((t) => l.some((i) => i.id === t.id)) && /tree/.test(await p.toast()), 'trees in a deleted bed stay on the plan'); await p.undo(); }
  /* a planting: the bed under it is one click away */
  const drift = stands.find((i) => i.drift); await pick(drift); await p.click('[data-pane="pProps"]'); await p.click('#props [data-act="bedunder"]'); await p.waitForTimeout(150);
  ok(/Pollinator bed/i.test(await p.inputValue('#props [data-f="nm"], #props [data-f="name"]').catch(() => '')) || await p.evaluate((id) => !!document.querySelector(`#objList [data-obj="${id}"][aria-selected="true"]`), bed.id), '"Select the bed under it" goes from a planting to its bed');
  /* the points of a curved bed: one put in and one taken out leave its sharp corners where they were */
  await p.keyboard.press('Escape'); const big = s.items.filter((i) => i.sl === 'front' && i.type === 'bedShape' && !i.drift).sort((x, y) => sizeOf(outline(y)) - sizeOf(outline(x)))[0]; await pick(big); await p.waitForTimeout(150);
  const sharp = (i) => i.smooth.map((k) => i.pts[k].join()).join(' '), handle = async (h) => { const e = await p.locator(`#gOver [data-h="${h}"]`).first().boundingBox(); return [e.x + e.width / 2, e.y + e.height / 2]; };
  const soft = big.pts.findIndex((q, k) => !big.smooth.includes(k) && !big.smooth.includes((k + 1) % big.pts.length) && Math.hypot(q[0] - big.pts[(k + 1) % big.pts.length][0], q[1] - big.pts[(k + 1) % big.pts.length][1]) > 4), [hx, hy] = await handle('m' + soft);
  await p.mouse.move(hx, hy); await p.mouse.down(); await p.mouse.move(hx + 3, hy + 9, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(300);
  const one = (await p.st()).items.find((i) => i.id === big.id); ok(Array.isArray(big.smooth) && one.pts.length === big.pts.length + 1 && sharp(one) === sharp(big), `a point added to a curved bed is part of the curve, its ${big.smooth.length} sharp corners stay sharp`);
  const [ax, ay] = await handle('p' + (soft + 1)).catch(() => handle('v' + (soft + 1))).catch(() => [0, 0]); if (ax) { await p.keyboard.down('Alt'); await p.mouse.click(ax, ay); await p.keyboard.up('Alt'); await p.waitForTimeout(300); const two = (await p.st()).items.find((i) => i.id === big.id); ok(two.pts.length === big.pts.length && sharp(two) === sharp(big), 'and one taken out (Alt-click) as well'); }
  const q = await open(b, 1280, 800), now = await p.st(); await q.setInputFiles('#fileIn', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(now)) }); await q.waitForTimeout(600);
  ok(same((await q.st()).items, now.items), 'the sharp corners are kept in the file');
  /* files of the first version said "corners" in one word */
  const old = JSON.parse(JSON.stringify(s)), ob = old.items.find((i) => i.id === big.id); ob.smooth = 'corners'; await q.setInputFiles('#fileIn', { name: 'o.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) }); await q.waitForTimeout(600);
  ok(Array.isArray((await q.st()).items.find((i) => i.id === big.id).smooth), 'a design saved by the first version of the layouts opens too'); await q.context().close();
  while (!same((await p.st()).items, s.items)) { const n0 = JSON.stringify((await p.st()).items); await p.undo(); if (JSON.stringify((await p.st()).items) === n0) break; }
  /* swap a shrub from the library: point at a plant, press the button on its card */
  const shrub = s.items.find((i) => i.sl === 'front' && i.type === 'bshrub' && i.sp !== 'abgr'); await pick(shrub); await p.fill('#libSearch', 'abelia'); await p.waitForTimeout(200);
  await p.hover('#libList [data-sp="abgr"]'); await p.waitForTimeout(350); await p.click('#libInfo [data-lib-act="swap"]'); await p.waitForTimeout(300);
  ok((await p.st()).items.find((i) => i.id === shrub.id).sp === 'abgr' && /Changed to/.test(await p.toast()), 'a selected shrub is swapped for one from the library'); await p.undo();
  await pick(shrub); await p.click('#libList [data-sp="abgr"]'); await p.waitForTimeout(150); const still = await p.isVisible('#libInfo [data-lib-act="swap"]'); if (still) await p.click('#libInfo [data-lib-act="swap"]'); await p.waitForTimeout(250);
  ok(still && (await p.st()).items.find((i) => i.id === shrub.id).sp === 'abgr', 'also after a click on the plant in the list'); await p.keyboard.press('Escape'); await p.undo(); await p.fill('#libSearch', '');
  ok(same((await p.st()).items, s.items), 'the plan is as it was');
  /* a plant added to a bed that has plantings in it goes where there is mulch: fewer of them than in the same bed without plantings */
  const count = async () => { await p.click('[data-pane="pSched"]'); await p.waitForTimeout(200); const m = (await p.textContent('#sched')).match(/Daylily[^0-9]*?[^×]*?(\d+)/); return m ? +m[1] : 0; }, bare = JSON.parse(JSON.stringify(s)), full = JSON.parse(JSON.stringify(s));
  for (const d of [bare, full]) Object.assign(d.items.find((i) => i.id === bed.id), { sp: 'hesd' }); bare.items = bare.items.filter((i) => !on.has(i.id)); for (const d of [bare, full]) d.items = d.items.filter((i) => d.items.length && (i.id === bed.id || i.sl !== 'front') );
  const qty = []; for (const d of [full, bare]) { await p.setInputFiles('#fileIn', { name: 'm.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await p.waitForTimeout(500); await p.click('[data-pane="pSched"]'); await p.waitForTimeout(250); qty.push(+(await p.$$eval('#sched tr, #sched li, #sched .row', (l) => { const e = l.find((x) => /Hemerocallis/.test(x.textContent)); return e ? (e.textContent.match(/(\d+)\s*$/) || e.textContent.match(/(\d+)(?!.*\d)/) || [0, 0])[1] : 0; }))); }
  ok(qty[0] > 0 && qty[0] < qty[1] * 0.85, `a plant added to such a bed fills only the open mulch (${qty[0]} instead of ${qty[1]})`);
  await p.context().close();
}

/* the front door without a front walk, privacy planting on a narrow lot, sprinklers under a new patio, the first tick for a pollinator garden */
async function rulesPart(b) {
  const p = await open(b, 1280, 800), bad = [];
  for (const house of ['rect', 'L', 'T']) {
    await p.setup(); await p.step(2); await p.click(`[data-tile="${house}"]`); await p.step(3); await p.selectOption('[data-pj="fwalk"]', ''); await p.click('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(400); await p.click('#pjNext'); await p.waitForTimeout(500);
    const s = await p.st(), w = ways(s, 1.25), h = s.items.find((i) => i.type === 'building' && (i.doors || []).some((d) => d.k === 'door')), d = h.doors.find((q) => q.k === 'door'), a = h.pts[d.e], c = h.pts[(d.e + 1) % h.pts.length], x = a[0] + (c[0] - a[0]) * d.t, y = a[1] + (c[1] - a[1]) * d.t, m = middle(h.pts);
    const lawn = w.all((u, v) => v > Math.max(...h.pts.map((q) => q[1])) + 12); if (s.items.some((i) => i.type === 'path') || ![...w.at(x, y + (y > m[1] ? 3 : -3), 1.6)].some((k) => lawn.has(k) && w.size[k] > 300)) bad.push(house);
  }
  ok(!bad.length, 'without a front walk the front bed leaves a way out of the front door' + (bad.length ? ': closed in for ' + bad.join(', ') : ''));
  /* an ordinary city lot: planting along the lines, and still a back yard */
  await p.setup(); await p.step(1); await p.fill('[data-lot="w"]', '50'); await p.fill('[data-lot="d"]', '120'); await p.step(2); await p.fill('[data-house="w"]', '34'); await p.fill('[data-house="d"]', '38'); await p.selectOption('[data-pj="garage"]', 'none'); await p.step(3); await p.click('#pjPane .tile:has([data-starter="privacy"])'); await p.waitForTimeout(400); await p.click('#pjNext'); await p.waitForTimeout(500);
  const n = await p.st(), top = Math.min(...n.items.find((i) => i.type === 'building').pts.map((q) => q[1])), planted = n.items.filter((i) => i.sl && i.type === 'bedShape' && !i.drift).reduce((q, i) => q + sizeOf(outline(i)), 0), share = planted / (50 * top);
  const ever = n.items.filter((i) => i.sl && /etree|bshrub/.test(i.type)).length; ok(ever >= 3 && share > 0.15 && share < 0.55, `privacy planting on a 50 ft lot leaves a lawn: ${ever} evergreens, and beds on ${Math.round(share * 100)}% of the back yard`);
  /* sprinklers and lights that end up under a new patio are named */
  await p.setup(); await p.click('#pjCreate'); await p.waitForTimeout(400); const s = await p.st(), wall = Math.min(...s.items.filter((i) => i.type === 'building').flatMap((i) => i.pts.map((q) => q[1])));
  for (let x = 20; x <= 64; x += 6) s.items.push({ id: 'sp' + x, type: 'spray', x, y: wall - 9, r: 12, arc: 360, dir: 0, ex: true }); s.items.push({ id: 'pl1', type: 'plight', x: 38, y: wall - 6, w: 1, h: 1, r: 5, rot: 0, ex: true });
  await p.setInputFiles('#fileIn', { name: 'irr.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(s)) }); await p.waitForTimeout(500); await p.starter(); for (const k of KINDS) if (await p.isChecked(`[data-starter="${k}"]`) !== (k === 'patio')) await p.click(`#dlg .tile:has([data-starter="${k}"])`); await p.waitForTimeout(500);
  const note = await p.textContent('#stNotes'); ok(/Patio garden: \d sprinkler heads? .*(is|are) under the new paving\. Move (it|them)\./.test(note), 'the dialog says which sprinklers and lights end up under the new patio: ' + note); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  /* a design started as a pollinator garden */
  await p.click('#bNew'); await p.click('[data-new="custom"]'); await p.selectOption('#nfKind', 'pollinator'); await p.waitForTimeout(150); await p.click('#nfCreate'); await p.waitForTimeout(500); await p.starter(); await p.waitForTimeout(400);
  const on = await p.$$eval('#dlg [data-starter]:checked', (l) => l.map((e) => e.dataset.starter).join()); ok(on === 'pollinator', `a pollinator garden opens the dialog with the pollinator layout ticked (${on})`);
  await p.context().close();
}

/* a layout is fitted again after the house was moved; one that no longer fits stays as it is; the sheet of a full yard stays readable */
async function refitPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.fill('[data-pj="name"]', 'Refit Test'); await p.fill('[data-pj="client"]', 'A client'); await p.fill('[data-pj="designer"]', 'A designer'); await p.step(3);
  /* the keyboard alone: Enter ticks a tile */
  await p.focus('#pjPane [data-starter="front"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  ok(await p.isChecked('#pjPane [data-starter="front"]') && await p.isVisible('#pjNext'), 'Enter ticks a layout instead of leaving the setup');
  for (const k of ['patio', 'kitchen', 'pollinator', 'privacy']) await p.click(`#pjPane .tile:has([data-starter="${k}"])`); await p.waitForTimeout(600); await p.click('#pjNext'); await p.waitForTimeout(700);
  const s = await p.st(), house = s.items.filter((i) => i.type === 'building');
  /* the sheet: every plant is listed, in letters one can read */
  await p.click('#bExport'); await p.waitForTimeout(700);
  const sheet = await p.evaluate(() => { const src = document.getElementById('exPreview').src, d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1056px;height:1632px;z-index:9999'; d.innerHTML = decodeURIComponent(src.slice(src.indexOf(',') + 1)); document.getElementById('dlg').appendChild(d); const v = d.querySelector('svg'), vb = v.getAttribute('viewBox').split(' ').map(Number), inch = vb[2] / 11, t = [...v.querySelectorAll('text')].filter((e) => e.textContent.trim() && e.getBoundingClientRect().width), size = (e) => { let f = +getComputedStyle(e).fontSize.replace('px', ''), m = e.getCTM(), o = v.getCTM(); return f * Math.hypot(m.a, m.b) / Math.hypot(o.a, o.b); }; const out = { n: t.length, small: Math.min(...t.map(size)) / inch * 72, who: t.sort((a, b) => size(a) - size(b))[0].textContent.slice(0, 40) }; d.remove(); return out; }).catch((e) => ({ n: 0, small: 0, who: e.message.slice(0, 200) }));
  ok(sheet && sheet.n > 60 && sheet.small >= 4.4, `on the 11×17 sheet of a yard with all five layouts the smallest letters are ${sheet.small.toFixed(1)} points (${sheet.who}; ${sheet.n} texts)`);
  await p.screenshot({ path: D + 'starters-sheet.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  /* plant tags on a yard this full: each plant and bed has one, none lies on another, and the sheet has them, too */
  await p.click('[data-menu="2"]'); await p.click('.menu.open [data-m="vtags"]'); await p.waitForTimeout(250);
  const tg = await p.evaluate(() => { const l = [...document.querySelectorAll('#gTags > [data-id]')], box = l.map((e) => { const r = e.querySelector('rect'); return ['x', 'y', 'width', 'height'].map((k) => +r.getAttribute(k)); }), on = []; box.forEach((a, i) => box.slice(0, i).forEach((b, j) => { if (Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 0.02 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 0.02) on.push(l[i].textContent + ' / ' + l[j].textContent); })); return { n: l.length, on, ids: l.map((e) => e.getAttribute('data-id')) }; });
  ok(tg.n > 40 && !tg.on.length && s.items.filter((i) => ['dtree', 'etree', 'bshrub', 'dshrub'].includes(i.type)).every((i) => tg.ids.includes(i.id)), `${tg.n} plant tags, none on top of another` + (tg.on.length ? ': ' + tg.on.slice(0, 4).join(', ') : ''));
  await p.click('#bExport'); await p.waitForTimeout(500); ok(await p.evaluate(() => { const src = document.getElementById('exPreview').src, d = new DOMParser().parseFromString(decodeURIComponent(src.slice(src.indexOf(',') + 1)), 'image/svg+xml'); return [...d.querySelectorAll('text')].filter((t) => t.textContent.includes(' · ') && t.getAttribute('font-size') === '1.15').length; }) > 5, 'and they are on the sheet'); await p.keyboard.press('Escape');
  await p.click('[data-menu="2"]'); await p.click('.menu.open [data-m="vtags"]'); await p.waitForTimeout(150); ok(await p.evaluate(() => !document.querySelector('#gTags > *')), 'and off again');
  /* the house moves 3 ft back: the dialog opens with the two that belong to it */
  const [x, y] = middle(house[0].pts); await p.tap(x, y); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowUp'); await p.waitForTimeout(600); await p.keyboard.press('Escape'); await p.starter(); await p.waitForTimeout(500);
  const on = await p.$$eval('#dlg [data-starter]:checked', (l) => l.map((e) => e.dataset.starter).join()); ok(on === 'front,patio' && /^Replace/.test((await p.textContent('#stAdd')).trim()), `after the house was moved the dialog offers to fit front yard and patio again (${on})`);
  await p.click('#stAdd'); await p.waitForTimeout(500); const f = faults(await p.st()); ok(!f.length, 'and they fit the house at its new place' + (f.length ? ': ' + f.join(', ') : ''));
  /* the yard is full of small pools: the kitchen garden finds no place any more and stays */
  const d = await p.st(), plot = d.items.find((i) => i.sl === 'kitchen' && i.type === 'paveShape'), B = lotOf(d), wd = Math.max(...B.map((q) => q[0])), hg = Math.max(...B.map((q) => q[1])); for (let x = 5; x < wd; x += 11) for (let y = 5; y < hg; y += 11) if (plot) d.items.push({ id: 'big' + x + '-' + y, type: 'pool', x, y, w: 5, h: 5, rot: 0 });
  await p.setInputFiles('#fileIn', { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await p.waitForTimeout(600); const had = (await p.st()).items.filter((i) => i.sl === 'kitchen').length;
  await p.starter(); await p.waitForTimeout(400); for (const k of KINDS) if (await p.isChecked(`[data-starter="${k}"]`) !== (k === 'kitchen')) await p.click(`#dlg .tile:has([data-starter="${k}"])`); await p.waitForTimeout(500);
  const note = await p.textContent('#stNote') + await p.textContent('#dlg'); if (await p.isEnabled('#stAdd')) await p.click('#stAdd'); else await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const left = (await p.st()).items.filter((i) => i.sl === 'kitchen'); ok(left.length === had && /stays/.test(note), `a layout that would no longer fit is not taken away, and the dialog says that it stays (${left.length} of ${had} items)`);
  await p.context().close();
}

/* laptop, tablet and phone */
async function smallPart(b) {
  for (const [w, h, o] of [[1280, 720], [768, 1024], [390, 844, { hasTouch: true, isMobile: true }]]) {
    const p = await open(b, w, h, o), press = (q) => (o ? p.locator(q).tap() : p.locator(q).click());
    const fits = () => p.evaluate(() => { const d = document.getElementById('dlg'), R = d.getBoundingClientRect(); return { in: R.left >= -1 && R.right <= innerWidth + 1 && R.top >= -1 && R.bottom <= innerHeight + 1, wide: [...d.querySelectorAll('label.tile,button,.seg,.pjsheet')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > R.right + 1 || q.left < R.left - 1); }).length }; });
    await p.setup(); await p.step(3); await p.waitForTimeout(150); await press('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(600);
    const a = await fits(), cut = await p.$$eval('#pjPane .tile', (l) => l.filter((t) => t.scrollWidth > t.clientWidth + 1).length);
    ok(a.in && !a.wide && !cut, `${w}×${h}: the layouts fit the setup screen`);
    if (w === 390) await p.screenshot({ path: D + 'starters-phone.png' });
    await p.locator('#pjNext').scrollIntoViewIfNeeded(); await press('#pjNext'); await p.waitForTimeout(700);
    ok((await p.st()).items.some((i) => i.sl === 'front'), `${w}×${h}: the project is created with the layout`);
    await p.context().close();
  }
}

/* the Scott lab stays as it is */
async function labPart(b) {
  const p = await open(b, 1440, 900), before = JSON.stringify(await p.st());
  ok(!(await p.isVisible('[data-img-act="starter"]')), 'the Scott lab does not offer ready-made layouts');
  await p.click('[data-menu="3"]'); await p.waitForTimeout(120);
  ok(await p.locator('.menu.open [data-m]').count() > 8 && await p.locator('.menu.open [data-m="starter"]').count() === 0, 'there the menu does not have them');
  await p.keyboard.press('Escape'); await p.click('[data-libtab="garden"]'); await p.waitForTimeout(150);
  ok(!/Starter layouts/i.test(await p.textContent('#libList')) && JSON.stringify(await p.st()) === before, 'and the library group is left out');
  await p.context().close();
}
