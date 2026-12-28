const { chromium } = require('./launch');
/* End-to-end check of the professional project setup: lot and house shapes, streets, the live preview, roofs and doors
 * under Properties, changing the lot later, drawing a lot and a house by hand, phone and small-screen fit, reopening,
 * windows that keep what was typed, messages that show inside an open window, and how far trees must stand from the buildings.
 *   node scripts/e2e_project.js [output-dir] */
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[project] ok: ' : '[project] FAIL: ') + m); };
const errs = [], reqs = [];
async function open(b, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, offline: true, acceptDownloads: true }), p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  await p.goto(URL); await p.waitForTimeout(300);
  p.st = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  p.scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height]; }, [x, y]);
  p.tap = async (x, y, o) => { const [a, c] = await p.scr(x, y); await p.mouse.click(a, c, o); };
  p.drag = async (from, to) => { const [a, c] = await p.scr(...from), [d, e] = await p.scr(...to); await p.mouse.move(a, c); await p.mouse.down(); await p.mouse.move((a + d) / 2, (c + e) / 2); await p.mouse.move(d, e, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(60); };
  p.setup = async () => { await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close(); }); await p.click('#bNew'); await p.click('[data-new="pro"]'); };
  p.step = (i) => p.click(`[data-step="${i}"]`);
  p.tile = async (k) => { await p.click(`[data-tile="${k}"]`); await p.waitForTimeout(30); };
  p.facts = async () => { await p.waitForTimeout(140); return (await p.textContent('#pjFacts')).replace(/,/g, ''); };
  return p;
}
const area = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const same = (a, b) => { const k = (v) => (Array.isArray(v) ? v.map(k) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, k(v[q])])) : v); return JSON.stringify(k(a)) === JSON.stringify(k(b)); };
const box = (P) => [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))];

(async () => {
  const b = await chromium.launch();
  await Promise.all([setupPart(b), planPart(b), handPart(b), fitPart(b), windowPart(b), trunkPart(b)]);
  ok(!errs.length, errs.length ? 'console errors: ' + errs.slice(0, 4).join(' | ') : 'no console errors');
  ok(!reqs.length, reqs.length ? 'network requests: ' + reqs.slice(0, 3).join(' ') : 'no network requests');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

/* the setup screen: every lot, every house, every street side */
async function setupPart(b) {
  const p = await open(b, 1440, 900);
  await p.click('#bNew');
  ok(await p.locator('[data-new]').count() === 3 && await p.isVisible('[data-new="scott"]') && await p.isVisible('[data-new="custom"]'), 'New design offers the Scott lab, a professional project and your own yard');
  await p.click('[data-new="pro"]');
  ok(/1 Project/.test(await p.textContent('.pjtabs')) && !(await p.isVisible('#pjBack')) && await p.locator('#pjSheet svg').count() === 1, 'the setup opens on its first step with a live preview');
  await p.step(1);
  const lots = { rect: 12350, corner: 13602, wedge: 12350, L: 14550, flag: 16200, quad: 11073 }, got = {};
  for (const k of Object.keys(lots)) { await p.tile(k); got[k] = +(await p.facts()).match(/Lot (\d+)/)[1]; }
  ok(Object.keys(lots).every((k) => Math.abs(got[k] - lots[k]) <= 25), 'every lot shape has the right area: ' + JSON.stringify(got));
  await p.tile('cul');
  const cul = await p.facts();
  ok(/R 50/.test(await p.textContent('#pjSheet')), 'a cul-de-sac lot is marked with its 50 ft radius (' + cul.match(/Lot \d+/)[0] + ' sq ft)');
  await p.tile('rect'); await p.fill('[data-lot="w"]', '100'); await p.fill('[data-lot="d"]', '150');
  ok(/Lot 15000 sq ft \(0.34 acre\)/.test(await p.facts()), 'typed lot sizes redraw the preview: 100 × 150 = 15,000 sq ft, 0.34 acre');
  await p.tile('corner');
  ok(await p.inputValue('[data-lot="w"]') === '100' && await p.inputValue('[data-lot="d"]') === '150', 'sizes you typed are kept when you try another lot shape');
  await p.step(2);
  ok(await p.inputValue('[data-pj="garage"]') === 'left', 'on a corner lot the garage starts on the side away from the second street');
  const houses = { rect: 1500, L: 1808, T: 2032, U: 2464, H: 2700, Z: 1800 }, sizes = {};
  for (const k of Object.keys(houses)) { await p.tile(k); sizes[k] = +(await p.facts()).match(/House (\d+)/)[1]; }
  ok(Object.keys(houses).every((k) => sizes[k] === houses[k]), 'every house shape has the right footprint: ' + JSON.stringify(sizes));
  await p.selectOption('[data-pj="cars"]', '3');
  ok(/Garage 864/.test(await p.facts()), 'a three-car garage is 36 × 24 ft');
  await p.fill('[data-house="w"]', '150'); await p.waitForTimeout(150);
  ok(/crosses the property line/.test(await p.textContent('#pjNotes')), 'a house that is too wide for the lot gives a warning');
  /* street sides: the driveway and the front door follow the street */
  for (const side of ['top', 'left', 'right', 'bottom']) {
    await p.setup(); await p.step(1); await p.tile('rect'); await p.selectOption('[data-pj="street"]', side);
    await p.click('#pjCreate'); await p.waitForTimeout(120);
    const s = await p.st(), drive = box(s.items.find((i) => i.nm === 'Driveway').pts), W = s.site.w, H = s.site.h, h = s.items.find((i) => i.label === 'HOUSE'), d = h.doors[0], a = h.pts[d.e], c = h.pts[(d.e + 1) % h.pts.length], B = box(h.pts), mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const reach = { top: drive[1] < 0, left: drive[0] < 0, right: drive[2] > W, bottom: drive[3] > H }[side], faces = { top: mid[1] === B[1], left: mid[0] === B[0], right: mid[0] === B[2], bottom: mid[1] === B[3] }[side];
    ok(reach && faces && (side === 'left' || side === 'right' ? W === 130 && H === 95 : W === 95 && H === 130), `street on the ${side}: the lot turns with it, and the driveway and front door face the street`);
  }
  /* company details are remembered for the next project */
  await p.setup(); await p.fill('[data-pj="company"]', 'Oak Hill Landscapes'); await p.fill('[data-pj="contact"]', '555-0100'); await p.fill('[data-pj="designer"]', 'Pat Lee'); await p.click('#pjCreate'); await p.waitForTimeout(100);
  await p.reload(); await p.waitForTimeout(300); await p.setup();
  ok(await p.inputValue('[data-pj="company"]') === 'Oak Hill Landscapes' && await p.inputValue('[data-pj="contact"]') === '555-0100', 'company and contact are filled in for the next project');
  await p.context().close();
}

/* a corner-lot project from start to finish, then its building and lot settings */
async function planPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup();
  await p.fill('[data-pj="name"]', 'Garcia front yard'); await p.fill('[data-pj="client"]', 'Maria Garcia'); await p.fill('[data-pj="address"]', '12 Elm St.'); await p.fill('[data-pj="company"]', 'Oak Hill Landscapes');
  await p.click('#pjNext'); await p.tile('corner'); await p.fill('[data-pj="streetName"]', 'Elm Street'); await p.fill('[data-pj="streetName2"]', 'Oak Avenue');
  await p.click('#pjNext'); await p.tile('L');
  await p.click('#pjNext'); await p.selectOption('[data-pj="fence"]', 'back');
  await p.screenshot({ path: D + 'project-setup.png' });
  await p.click('#pjNext'); await p.waitForTimeout(300);
  let s = await p.st();
  const kind = (t) => s.items.filter((i) => i.type === t), get = (l) => s.items.find((i) => i.label === l);
  ok(s.site.pro && s.site.lotk.k === 'corner' && s.site.street2 === 'right' && s.site.walk && s.site.name === 'Garcia front yard' && s.site.client === 'Maria Garcia' && s.title.address === '12 Elm St.' && s.title.company === 'Oak Hill Landscapes', 'the project keeps its lot shape, both streets, the client and the title block');
  ok(s.items[0].bg && get('HOUSE') && get('GARAGE') && s.items.some((i) => i.nm === 'Driveway') && s.items.some((i) => i.nm === 'Front walk') && kind('fence').length === 1 && kind('gate').length === 1, 'it starts with a lawn, house, garage, driveway, front walk, and a fenced back yard with a gate');
  ok(/ELM STREET/.test(await p.innerHTML('#gBase')) && /OAK AVENUE/.test(await p.innerHTML('#gBase')), 'both streets are named on the plan');
  ok(await p.textContent('#bExport .bl') === 'Export plan' && !(await p.isVisible('#fSection')), 'a client project has no lab section, and its button says “Export plan”');
  const fileName = async () => { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]); return d.suggestedFilename(); };
  const mine = await fileName(); await p.fill('#fName', 'Zoë O’Neil'); const still = await fileName(); await p.fill('#fName', s.meta.name || '');
  ok(mine === 'garcia-front-yard.json' && still === mine, `its files go by the project name (${mine}, ${still})`);
  await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(100);
  ok(!/property line/.test(await p.textContent('#issues')), 'the design check lets the driveway and walk cross to the street');
  await p.click('[data-pane="pSched"]');
  ok(!/Driveway|Concrete/i.test(await p.textContent('#pSched')), 'the driveway that is already there stays out of the schedule');
  await p.screenshot({ path: D + 'project-plan.png' });
  /* the house under Properties */
  const mid = (P) => { const B = box(P); return [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2]; };
  await p.click('#zFit'); let H = get('HOUSE'); await p.tap(...mid(H.pts.slice(0, 2).concat([[H.pts[0][0] + 10, H.pts[0][1] + 10]])));
  await p.waitForTimeout(80);
  ok(await p.locator('[data-bs="w"]').count() === 1, 'selecting the house shows its sizes');
  const was = box(H.pts);
  await p.fill('[data-bs="w"]', '64'); await p.press('[data-bs="w"]', 'Tab'); await p.waitForTimeout(80); s = await p.st(); H = get('HOUSE'); let now = box(H.pts);
  ok(now[2] - now[0] === 64 && Math.abs(now[0] - was[0]) < 0.2 && Math.abs(now[3] - was[3]) < 0.2, 'typing a new width resizes the house from its front left corner');
  { const d0 = await p.inputValue('[data-bs="d"]'), w0 = await p.locator('[data-doorw]').evaluateAll((l) => l.map((e) => e.value)); await p.click('[data-bs="w"]'); await p.keyboard.type('60'); await p.click('[data-bs="d"]'); await p.waitForTimeout(80); await p.keyboard.type('33'); await p.locator('[data-doorw]').nth(0).click(); await p.waitForTimeout(80); await p.keyboard.type('4'); await p.locator('[data-doorw]').nth(1).click(); await p.waitForTimeout(80); await p.keyboard.type('9'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); s = await p.st(); H = get('HOUSE'); const q = box(H.pts);
    ok(q[2] - q[0] === 60 && q[3] - q[1] === 33 && H.doors.slice(0, 2).map((d) => d.w).join() === '4,9' && await p.evaluate(() => document.querySelector('[data-tool="select"]').getAttribute('aria-pressed') === 'true'), `width, depth and door widths typed one after the other, a click from field to field: ${q[2] - q[0]} × ${q[3] - q[1]}, doors ${H.doors.map((d) => d.w)}`);
    for (const [k, v] of [['[data-bs="w"]', '64'], ['[data-bs="d"]', d0]]) { await p.fill(k, v); await p.press(k, 'Tab'); await p.waitForTimeout(80); } for (const i of [0, 1]) { await p.locator('[data-doorw]').nth(i).fill(w0[i]); await p.keyboard.press('Enter'); await p.waitForTimeout(80); } s = await p.st(); H = get('HOUSE'); now = box(H.pts); }
  const roofBefore = await p.locator(`#gDesign [data-id="${H.id}"]`).innerHTML();
  await p.selectOption('[data-bf="roof"]', 'gable'); await p.selectOption('[data-bf="rcol"]', 'charcoal'); await p.selectOption('[data-bf="floors"]', '2'); s = await p.st(); H = get('HOUSE');
  ok(H.roof === 'gable' && H.rcol === 'charcoal' && H.floors === 2 && await p.locator(`#gDesign [data-id="${H.id}"]`).innerHTML() !== roofBefore, 'roof shape, roof color and stories change');
  await p.selectOption('[data-bf="k"]', 'U'); s = await p.st(); H = get('HOUSE');
  ok(H.pts.length === 8 && H.plan.k === 'U', 'the house can become another shape');
  const doors = H.doors.length;
  await p.click('[data-dooradd="door"]'); s = await p.st(); H = get('HOUSE');
  ok(H.doors.length === doors + 1, 'a door can be added');
  const D0 = H.doors[H.doors.length - 1], a = H.pts[D0.e], c = H.pts[(D0.e + 1) % 8], at = [a[0] + (c[0] - a[0]) * D0.t, a[1] + (c[1] - a[1]) * D0.t], B = box(H.pts);
  await p.drag(at, [B[0] - 1, (B[1] + B[3]) / 2]); s = await p.st(); H = get('HOUSE');
  const D1 = H.doors[H.doors.length - 1], a1 = H.pts[D1.e], c1 = H.pts[(D1.e + 1) % 8];
  ok(Math.abs(a1[0] - B[0]) < 0.1 && Math.abs(c1[0] - B[0]) < 0.1, 'dragging its gold dot slides the door around the corner to another wall');
  await p.click(`[data-doordel="${H.doors.length - 1}"]`); s = await p.st();
  ok(get('HOUSE').doors.length === doors, 'a door can be removed');
  await p.fill('[data-bturn]', '15'); await p.click('[data-bturnby]'); s = await p.st(); H = get('HOUSE');
  ok(Math.abs(Math.atan2(H.pts[1][1] - H.pts[0][1], H.pts[1][0] - H.pts[0][0]) * 180 / Math.PI - 15) < 0.4 && await p.locator('[data-bs="w"]').count() === 1, 'the house turns by 15° and keeps its size fields');
  await p.keyboard.press('Escape');
  /* what is already there */
  await p.click('#zFit'); const drv = s.items.find((i) => i.nm === 'Driveway'); await p.tap(...mid(drv.pts)); await p.waitForTimeout(80);
  ok(await p.isChecked('[data-f="exist"]'), 'the driveway is marked as already on the site');
  await p.uncheck('[data-f="exist"]'); await p.click('[data-pane="pSched"]');
  ok(/Concrete/i.test(await p.textContent('#pSched')), 'marked as new, it is counted in the schedule');
  /* another lot, same design */
  const before = JSON.stringify((await p.st()).items.filter((i) => !i.bg));
  await p.click('[data-menu="0"]'); await p.click('[data-m="lotshape"]'); await p.waitForTimeout(80);
  ok(await p.locator('.pjtabs').count() === 0 && await p.getAttribute('[data-tile="corner"]', 'aria-pressed') === 'true', 'Change the lot shape opens on the shape in use');
  await p.tile('cul'); await p.click('#pjSaveLot'); await p.waitForTimeout(150); s = await p.st();
  ok(s.site.cul && s.site.lotk.k === 'cul' && !s.site.street2 && JSON.stringify(s.items.filter((i) => !i.bg)) === before && Math.abs(area(s.items[0].pts) - area(s.site.lotPts)) < 1, 'the lot becomes a cul-de-sac, everything placed stays, and the lawn fits the new line');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(100); s = await p.st();
  ok(s.site.lotk.k === 'corner' && s.site.street2 === 'right', 'undo brings the old lot back');
  /* fence the whole lot */
  const F0 = kind('fence').length; await p.click('[data-menu="3"]'); await p.click('[data-m="fencelot"]'); await p.waitForTimeout(100); s = await p.st();
  const f = kind('fence').pop(), P = s.site.lotPts, B2 = box(P);
  ok(kind('fence').length === F0 + 1 && !f.pts.some((q, i) => i && ((q[0] === B2[2] && f.pts[i - 1][0] === B2[2]) || (q[1] === B2[3] && f.pts[i - 1][1] === B2[3]))), 'fencing the property line leaves both street sides of a corner lot open');
  /* ready-made buildings */
  await p.click('[data-libtab="build"]'); await p.click('[data-el="house-T"]'); await p.tap(40, 20); await p.waitForTimeout(120); s = await p.st();
  const T = s.items.filter((i) => i.type === 'building').pop();
  ok(T.plan.k === 'T' && T.pts.length === 8 && Math.abs(mid(T.pts)[0] - 40) < 0.6, 'a ready-made T-shaped house is set down from the Build library with one click');
  await p.keyboard.press('Delete');
  /* export and reopen */
  await p.click('#bExport'); await p.waitForTimeout(500);
  ok(/Export the plan/.test(await p.textContent('#dlgBody h3')) && await p.inputValue('[data-title="company"]') === 'Oak Hill Landscapes', 'the export sheet starts with the project’s title block');
  const sheet = await p.evaluate(() => decodeURIComponent(document.getElementById('exPreview').src.split(',').slice(1).join(',')));
  ok(/GARCIA FRONT YARD/.test(sheet) && /ELM STREET/.test(sheet) && !/SCOTT|AGPS/.test((sheet.match(/>[^<>]+</g) || []).join(' ')), 'the sheet shows the project and its streets, and nothing from the lab');
  await p.keyboard.press('Escape');
  const saved = await p.st(); await p.reload(); await p.waitForTimeout(400);
  ok(same((await p.st()).items, saved.items) && same((await p.st()).site, saved.site), 'reopened, the project is exactly the same');
  await p.click('[data-menu="0"]'); await p.click('[data-m="mine"]');
  ok(/Client project/.test(await p.textContent('#dlgBody')), 'My designs lists it as a client project');
  await p.context().close();
}

/* a lot and a house drawn by hand, over a survey photo, and the own-yard route to the same setup */
async function handPart(b) {
  const p = await open(b, 1440, 900);
  await p.setup(); await p.step(1); await p.tile('own'); await p.step(2); await p.tile('own'); await p.step(3);
  const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 500; const g = c.getContext('2d'); g.fillStyle = '#9A9'; g.fillRect(0, 0, 400, 500); return c.toDataURL('image/png').split(',')[1]; });
  await p.setInputFiles('#pjFile', { name: 'survey.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await p.click('#pjNext'); await p.waitForSelector('#goScale'); await p.click('#goScale');
  await p.drag([20, 100], [80, 100]); await p.fill('#scaleLen', '60'); await p.click('#scaleOk'); await p.waitForTimeout(80);
  ok(/property line/i.test(await p.textContent('#hint')), 'after the photo is scaled, the property line is next');
  const L = [[5, 5], [112, 12], [104, 98], [60, 140], [10, 130]];
  for (const q of L) { await p.tap(...q); await p.waitForTimeout(30); }
  await p.tap(...L[0]); await p.waitForTimeout(150);
  let s = await p.st();
  ok(s.site.lotPts && s.site.lotPts.length === 5 && Math.abs(area(s.site.lotPts) - area(L)) < 60, 'the property line is drawn corner by corner: ' + Math.round(area(s.site.lotPts)) + ' sq ft');
  ok(/building|house/i.test(await p.textContent('#hint')), 'then the house');
  const Q = [[30, 40], [70, 44], [66, 80], [48, 78], [47, 66], [28, 64]];
  for (const q of Q) { await p.tap(...q); await p.waitForTimeout(30); }
  await p.tap(...Q[0]); await p.waitForTimeout(150); s = await p.st();
  const h = s.items.find((i) => i.type === 'building');
  ok(h && h.pts.length === 6 && h.label === 'HOUSE' && await p.locator(`#gDesign [data-id="${h.id}"] path[fill^="url(#"]`).count() > 0, 'a house of any outline gets a real roof');
  ok(await p.locator('[data-bf="roof"]').count() === 1 && await p.locator('[data-bs]').count() === 0, 'its roof can be changed under Properties');
  await p.click('[data-dooradd="door"]'); s = await p.st(); const e0 = s.items.find((i) => i.type === 'building').doors[0];
  const mid0 = await p.evaluate((id) => document.querySelectorAll(`#gDesign [data-id="${id}"] g[transform*="rotate"] path`).length, h.id);
  ok(mid0 > 0, 'and doors');
  await p.keyboard.press('Escape');
  /* cancelling half way leaves a usable design */
  await p.setup(); await p.step(1); await p.tile('own'); await p.click('#pjCreate'); await p.waitForTimeout(120); await p.tap(20, 20); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(80); s = await p.st();
  ok(!s.site.lotPts && s.site.w === 120, 'Escape while drawing the lot leaves the starting rectangle');
  await p.click('[data-menu="0"]'); await p.click('[data-m="site"]'); await p.click('#nfDraw');
  ok(/property line/i.test(await p.textContent('#hint')), 'and the property line can be drawn later from the lot settings');
  await p.keyboard.press('Escape');
  /* from the own-yard form */
  await p.click('#bNew'); await p.click('[data-new="custom"]'); await p.fill('#nfName', 'Mill Street'); await p.fill('#nfW', '88'); await p.fill('#nfH', '140'); await p.click('#nfShapes'); await p.waitForTimeout(80);
  ok(await p.inputValue('[data-lot="w"]') === '88' && await p.inputValue('[data-lot="d"]') === '140', 'your own yard can use the same shapes, starting from the sizes you typed');
  await p.tile('wedge'); await p.click('#pjCreate'); await p.waitForTimeout(120); s = await p.st();
  ok(!s.site.pro && s.site.lotk.k === 'wedge' && s.site.name === 'Mill Street' && await p.textContent('#bExport .bl') === 'Export to turn in', 'it stays a student design');
  await p.context().close();
}

/* small screens, and the Scott lab as it was */
async function fitPart(b) {
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const p = await open(b, w, h);
    ok(!(await p.st()) || !(await p.st()).site, `${w}×${h}: the app still opens on the Scott lab`);
    await p.setup();
    for (let i = 0; i < 4; i++) {
      await p.step(i); await p.waitForTimeout(60);
      const r = await p.evaluate(() => { const d = document.getElementById('dlg'), R = d.getBoundingClientRect(), nx = document.getElementById('pjNext'), wide = [...d.querySelectorAll('input,select,button,.pjsheet')].some((e) => { const q = e.getBoundingClientRect(); return q.width && (q.right > R.right + 1 || q.left < R.left - 1); }); nx.scrollIntoView({ block: 'nearest' }); const n = nx.getBoundingClientRect(); return { in: R.left >= 0 && R.right <= innerWidth && R.height <= innerHeight, wide, next: n.bottom <= innerHeight && n.top >= 0 }; });
      ok(r.in && !r.wide && r.next, `${w}×${h}: step ${i + 1} fits, and Next can be reached`);
      if (i === 2) await p.screenshot({ path: `${D}project-${w}.png` });
    }
    await p.click('#pjNext'); await p.waitForTimeout(200);
    ok((await p.st()).site.pro, `${w}×${h}: the project is created`);
    await p.context().close();
  }
}

/* what was typed in a window is not lost to a stray click or one Escape; messages show in the window that is open; the Export window keeps its title, message and buttons in view */
async function windowPart(b) {
  const p = await open(b, 1440, 729), isOpen = () => p.evaluate(() => document.getElementById('dlg').open);
  const msg = () => p.evaluate(() => { const t = document.getElementById('toast'), r = t.getBoundingClientRect(); t.style.pointerEvents = 'auto'; const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); t.style.pointerEvents = ''; return { text: t.textContent, seen: t.classList.contains('show') && top === t, home: !t.closest('dialog') }; });
  await p.setup(); await p.keyboard.press('Escape'); await p.waitForTimeout(80); ok(!(await isOpen()), 'Escape closes a setup in which nothing was entered');
  await p.setup(); await p.mouse.click(4, 400); await p.waitForTimeout(80); ok(!(await isOpen()), 'so does a click beside it');
  await p.setup(); await p.fill('[data-pj="name"]', 'Garcia residence'); await p.mouse.click(4, 400); await p.waitForTimeout(80); let m = await msg();
  ok(await isOpen() && /Cancel/.test(m.text) && m.seen, 'once something is typed a click beside the window keeps it open and says so in the window: ' + JSON.stringify(m));
  const f = await p.locator('[data-pj="name"]').boundingBox(); await p.mouse.move(f.x + 80, f.y + 10); await p.mouse.down(); await p.mouse.move(6, f.y + 14, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(80);
  ok(await isOpen() && await p.inputValue('[data-pj="name"]') === 'Garcia residence', 'marking the text of a field may end outside the window');
  await p.keyboard.press('Escape'); await p.waitForTimeout(80); m = await msg(); ok(await isOpen() && /again/.test(m.text) && m.seen, 'Escape asks once more');
  await p.keyboard.press('Escape'); await p.waitForTimeout(120); m = await msg(); ok(!(await isOpen()) && m.home, 'a second Escape closes it'); ok(!m.seen, 'and the question goes with the window');
  await p.setup(); await p.fill('[data-pj="name"]', 'Garcia residence'); await p.click('#dlg [data-close]'); ok(!(await isOpen()), 'Cancel closes at once');
  await p.setup(); await p.fill('[data-pj="name"]', 'Garcia residence'); await p.fill('[data-pj="designer"]', 'Maria Lopez'); await p.click('#pjCreate'); await p.waitForTimeout(250);
  for (const [w, h] of [[1440, 729], [1366, 657]]) {
    await p.setViewportSize({ width: w, height: h }); await p.click('#bExport'); await p.waitForTimeout(250);
    const see = () => p.evaluate(() => Object.fromEntries([['title', '#dlgBody h3'], ['message', '#dlgBody .err'], ['pdf', '[data-fmt="pdf"]'], ['close', '#dlg [data-close]'], ['client', '[data-title="client"]']].map(([k, q]) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(), t = r && document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return [k, !!t && (e.contains(t) || t === e) && r.top >= 0 && r.bottom <= innerHeight]; })));
    let v = await see(); ok(v.title && v.pdf && v.close && v.client, `${w}×${h}: the Export window shows its title, the export buttons and Close: ` + JSON.stringify(v));
    if (w === 1440) {
      await p.click('[data-fmt="pdf"]'); await p.waitForTimeout(200); v = await see(); ok(v.message && v.client && /Fill in the client/.test(await p.textContent('#dlgBody .err')), 'the message about the missing client can be seen');
      await p.fill('[data-title="client"]', 'The Garcia family');
    }
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-fmt="pdf"]')]); await d.path(); await p.waitForTimeout(250); m = await msg(); v = await see();
    ok(m.text === 'PDF saved' && m.seen && v.close && !v.message, `${w}×${h}: “PDF saved” shows in the window, and does not cover Close: ` + JSON.stringify(m));
    if (w === 1440) await p.screenshot({ path: D + 'project-export.png' });
    await p.click('#dlg [data-close]'); await p.waitForTimeout(80); ok((await msg()).home, 'the message goes back to the plan when the window closes');
  }
  /* a window that leads to the next one: what was typed goes along */
  await p.click('#bNew'); await p.click('[data-new="custom"]'); await p.fill('#nfW', '88'); await p.click('#nfShapes'); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok(await isOpen(), 'the setup opened from the short form still knows that something was typed'); await p.keyboard.press('Escape'); await p.waitForTimeout(120);
  for (const [btn, then] of [['#nfLot', 'the lot shapes'], ['#nfShape', 'dragging the corners'], ['#nfDraw', 'drawing a property line']]) {
    await p.click('[data-menu="0"]'); await p.click('.menu.open [data-m="site"]'); await p.fill('#nfName', 'Before ' + then); await p.click(btn); await p.waitForTimeout(400); ok((await p.st()).site.name === 'Before ' + then, 'a name typed under Lot and project settings is kept before ' + then);
    if (await isOpen()) { await p.keyboard.press('Escape'); await p.waitForTimeout(80); } else await p.click('[data-tool="select"]'); if (await isOpen()) await p.keyboard.press('Escape');
  }
  /* a double click does what one click does: it neither closes the window that it opened nor skips a step nor takes a layout out again */
  await p.dblclick('#bNew'); await p.waitForTimeout(150); ok(await isOpen(), 'a double click on New opens the window and leaves it open');
  const quick = async (sel, k, gap) => { const r = await p.locator(sel).first().boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.mouse.move(x, y); for (let i = 1; i <= k; i++) { await p.mouse.down({ clickCount: i }); await p.mouse.up({ clickCount: i }); if (i < k) await p.waitForTimeout(gap); } await p.waitForTimeout(150); };
  await p.keyboard.press('Escape'); await p.waitForTimeout(600); await quick('#bNew', 3, 110); ok(await isOpen(), 'so does a triple click');
  await p.click('[data-new="pro"]'); await p.waitForTimeout(200); const stepNo = () => p.evaluate(() => [...document.querySelectorAll('#dlgBody [data-step]')].findIndex((e) => e.getAttribute('aria-current') || e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on')));
  await p.dblclick('#pjNext'); await p.waitForTimeout(250); ok(await stepNo() === 1, 'on Next it goes one step on, not two (step ' + (await stepNo() + 1) + ')');
  await p.click('[data-step="0"]'); await p.waitForTimeout(700); await quick('#pjNext', 3, 110); ok(await stepNo() === 1, 'three quick clicks go one step on as well (step ' + (await stepNo() + 1) + ')');
  await p.click('[data-step="0"]'); await p.waitForTimeout(700); await quick('#pjNext', 3, 380); ok(await stepNo() === 2, 'but someone who clicks on briskly does get on (step ' + (await stepNo() + 1) + ')'); await p.click('[data-step="1"]'); await p.waitForTimeout(700);
  /* one click into a number marks it, so typing replaces it; also when the field was reached with Tab before */
  await p.click('[data-lot="w"]'); await p.keyboard.type('55'); await p.keyboard.press('Tab'); await p.waitForTimeout(120); await p.click('[data-lot="d"]'); await p.waitForTimeout(60); await p.keyboard.type('100'); await p.keyboard.press('Tab'); await p.waitForTimeout(120);
  const wd = [await p.inputValue('[data-lot="w"]'), await p.inputValue('[data-lot="d"]')]; ok(wd.join() === '55,100', 'one click into the width and one into the depth, and the typed numbers replace the old ones: ' + wd);
  await p.click('[data-lot="w"]'); await p.waitForTimeout(40); await p.click('[data-lot="w"]'); await p.keyboard.press('End'); await p.keyboard.press('Backspace'); await p.keyboard.type('8'); ok(await p.inputValue('[data-lot="w"]') === '58', 'the second click sets the cursor, to change one digit');
  await p.click('[data-step="3"]'); await p.waitForTimeout(250); await p.dblclick('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(250); ok(await p.isChecked('[data-starter="front"]'), 'a layout stays ticked after a double click'); await p.click('#dlg [data-close]');
  await p.dblclick('[data-menu="2"]'); await p.waitForTimeout(100); ok(await p.locator('.menu.open').count() === 1, 'a menu stays open after a double click'); await p.keyboard.press('Escape');
  await p.click('#libList ~ * >> text=Add your own plant').catch(() => p.click('text=Add your own plant')); await p.click('#cpSave'); await p.waitForTimeout(120); m = await msg(); ok(m.seen && /name/.test(m.text), 'what a form still needs is said in its window: ' + m.text);
  await p.context().close();
}

/* the design check: a trunk stands 15 ft from a side of the buildings and 12 ft from an outside corner */
async function trunkPart(b) {
  const p = await open(b, 1440, 900), at = (q, u, d) => { const L = Math.hypot(u[0], u[1]); return [q[0] + u[0] / L * d, q[1] + u[1] / L * d]; };
  const spots = async (what, list, drawn) => {   // drawn: buildings as people draw them, in place of what is there
    const s = await p.st(), one = s.items.find((i) => i.type === 'building'); if (drawn) s.items = drawn.map((d, i) => ({ id: 'b' + i, type: 'building', pts: d.pts, smooth: !!d.smooth, roof: one.roof, label: '' }));
    s.items = s.items.filter((i) => i.type !== 'dtree').concat(list.map(([label, [x, y]], i) => ({ id: 'tr' + i, type: 'dtree', sp: 'lain', x, y, r: 7.5, label })));
    await p.setInputFiles('#fileIn', { name: 'trees.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(s)) }); await p.waitForTimeout(500);
    await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(150); const txt = await p.textContent('#issues');
    for (const [label, , want] of list) { const got = (txt.match(new RegExp(`“${label}”: the trunk is only ([\\d.]+) ft from the building`)) || [])[1] || ''; ok(got === want, `${what}, trunk ${label}: ${got ? 'only ' + got + ' ft' : 'fine'}${got === want ? '' : ', should be ' + (want || 'fine')}`); }
  };
  const poly = async (l) => (await p.st()).items.find((i) => i.label === l).pts;
  await p.setup(); await p.fill('[data-pj="name"]', 'Trees'); await p.click('#pjCreate'); await p.waitForTimeout(200);
  const H = box(await poly('HOUSE')), G = box(await poly('GARAGE')), mid = (H[0] + H[2]) / 2;
  ok(H[2] === G[0] && H[3] === G[3] && G[1] > H[1] + 3, 'the garage stands against the house and continues its front wall');
  await spots('house and garage', [
    ['off the corner', at([H[0], H[1]], [-1, -1], 13), ''], ['off the garage corner', at([G[2], G[3]], [1, 1], 13), ''], ['at 11.97 ft', at([H[0], H[3]], [-1, 1], 11.97), ''], ['too near the corner', at([H[0], H[3]], [-1, 1], 11.4), '11.4'],
    ['four feet along the wall', [H[0] + 4, H[1] - 13], ''], ['six feet along the wall', [H[0] + 6, H[1] - 13], '13.0'], ['behind the house', [mid, H[1] - 13], '13.0'], ['at 14.97 ft', [mid, H[1] - 14.97], ''],
    ['where the garage begins', [G[0], G[3] + 13], '13.0'], ['at the inward corner', [G[0] + 13, G[1] - 13], '13.0'], ['on the roof', [mid, (H[1] + H[3]) / 2], '0.0']]);
  await p.setup(); await p.fill('[data-pj="name"]', 'Turned'); await p.step(2); await p.selectOption('[data-pj="garage"]', 'none'); await p.fill('[data-pj="rot"]', '15'); await p.press('[data-pj="rot"]', 'Tab'); await p.click('#pjCreate'); await p.waitForTimeout(200);
  const T = await poly('HOUSE'), c = [0, 1].map((k) => T.reduce((s, q) => s + q[k], 0) / T.length), wall = [0, 1].map((k) => (T[0][k] + T[1][k]) / 2), out = [wall[0] - c[0], wall[1] - c[1]];
  ok(T.length === 4 && Math.abs(T[0][1] - T[1][1]) > 5 && Math.abs(T[0][0] - T[1][0]) > 5, 'the house is turned');
  await spots('turned house', [['off the corner', at(T[2], [T[2][0] - c[0], T[2][1] - c[1]], 12.5), ''], ['too near the corner', at(T[2], [T[2][0] - c[0], T[2][1] - c[1]], 11), '11.0'], ['at the wall', at(wall, out, 13), '13.0'], ['far enough', at(wall, out, 15.2), '']]);
  const rect = (x, y, X, Y) => [[x, y], [X, y], [X, Y], [x, Y]];
  await spots('one click too many on a straight wall', [['off the corner', [26, 21], ''], ['four feet along the wall', [39, 17], ''], ['at the wall', [50, 17], '13.0']], [{ pts: [[35, 30], [37, 30], [65, 30], [65, 50], [35, 50]] }]);
  await spots('garage half a foot beside the house', [['in front of the joint', [55.2, 78], '13.0'], ['off the garage corner', at([79.5, 65], [1, 1], 13), '']], [{ pts: rect(5, 35, 55, 65) }, { pts: rect(55.5, 41, 79.5, 65) }]);
  await spots('curved building', [['too near', [60.5, 40], '12.5'], ['far enough', [63.5, 40], '']], [{ pts: [[48, 43], [43, 48], [37, 48], [32, 43], [32, 37], [37, 32], [43, 32], [48, 37]], smooth: true }]);
  await spots('step of two feet', [['in front of it', [51, 78], '12.0'], ['off the far corner', at([5, 66], [-1, 1], 13), '']], [{ pts: [[5, 35], [79, 35], [79, 64], [55, 64], [55, 66], [5, 66]] }]);
  await p.context().close();
}
