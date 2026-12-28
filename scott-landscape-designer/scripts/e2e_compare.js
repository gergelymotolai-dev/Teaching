const { chromium } = require('./launch');
/* End-to-end check of the before and after view: the window (slider, side by side, zoom, keyboard, touch), what each side
 * shows, "Already on the site" and "Will be removed", the yard before, the picture, the PDF and the page in the proposal.
 *   node scripts/e2e_compare.js [output-dir] */
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[compare] ok: ' : '[compare] FAIL: ') + m); };
const errs = [], reqs = [];
async function open(b, w, h, o) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: h }, offline: true, acceptDownloads: true }, o)), p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  await p.goto(URL, { timeout: 30000 }); await p.waitForTimeout(300);
  p.st = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  p.menu = async (i, id) => { await p.click(`[data-menu="${i}"]`); await p.click(`.menu.open [data-m="${id}"]`); await p.waitForTimeout(500); };
  p.show = () => p.menu(2, 'vba');
  p.isOpen = () => p.evaluate(() => document.getElementById('ba').open);
  p.scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height]; }, [x, y]);
  p.tapPlan = async (x, y) => { const [a, c] = await p.scr(x, y); await p.mouse.click(a, c); await p.waitForTimeout(120); };
  /* a new client project with layouts in it */
  p.project = async (kinds, name) => {
    await p.click('#bNew'); await p.click('[data-new="pro"]'); await p.fill('[data-pj="name"]', name || 'Garcia Residence'); await p.fill('[data-pj="client"]', 'Maria Garcia').catch(() => {});
    await p.click('[data-step="3"]'); for (const k of kinds) await p.click(`#pjPane .tile:has([data-starter="${k}"])`);
    await p.waitForTimeout(500); await p.click('#pjNext'); await p.waitForTimeout(700);
  };
  /* is this plant drawn on that side? */
  p.has = (side, i) => p.evaluate(([s, t]) => !!document.querySelector(`${s} g[transform="${t}"]`), [side, `translate(${i.x} ${i.y})`]);
  p.at = async () => +(await p.getAttribute('#baH', 'aria-valuenow'));
  return p;
}
const same = (a, b) => { const k = (v) => (Array.isArray(v) ? v.map(k) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, k(v[q])])) : v); return JSON.stringify(k(a)) === JSON.stringify(k(b)); };
/* a PNG's size and pixels (8 bit, no interlace: what a canvas gives) */
function png(file) {
  const f = fs.readFileSync(file), w = f.readUInt32BE(16), h = f.readUInt32BE(20), ch = f[25] === 6 ? 4 : 3, dat = [];
  for (let i = 8; i < f.length;) { const n = f.readUInt32BE(i); if (f.toString('latin1', i + 4, i + 8) === 'IDAT') dat.push(f.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const raw = zlib.inflateSync(Buffer.concat(dat)), st = w * ch, px = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const t = raw[y * (st + 1)], o = y * (st + 1) + 1;
    for (let x = 0; x < st; x++) { const a = x >= ch ? px[y * st + x - ch] : 0, b = y ? px[(y - 1) * st + x] : 0, c = x >= ch && y ? px[(y - 1) * st + x - ch] : 0, q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); px[y * st + x] = raw[o + x] + (t === 1 ? a : t === 2 ? b : t === 3 ? (a + b) >> 1 : t === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0); }
  }
  return { w, h, at: (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * ch; return [px[i], px[i + 1], px[i + 2]]; } };
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([windowPart(b), oldPart(b), groundPart(b), lawnPart(b), filesPart(b), labPart(b), smallPart(b)]);
  ok(!errs.length, errs.length ? 'console errors: ' + errs.slice(0, 4).join(' | ') : 'no console errors');
  ok(!reqs.length, reqs.length ? 'network requests: ' + reqs.slice(0, 3).join(' ') : 'no network requests');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

/* the window itself */
async function windowPart(b) {
  const p = await open(b, 1440, 900);
  await p.project([]);
  await p.show();
  ok(!(await p.isOpen()) && /Nothing new/.test(await p.textContent('#toast')), 'an empty yard has nothing to compare, and the app says so');
  await p.click('#bExport'); await p.waitForTimeout(300); await p.click('#exBa'); await p.waitForTimeout(250);
  ok(!(await p.isOpen()) && await p.evaluate(() => !document.getElementById('dlg').open) && /Nothing new/.test(await p.textContent('#toast')), 'from the Export dialog too: it closes, so the message can be read');
  await p.project(['front', 'patio', 'pollinator']);
  const s = await p.st(), plant = s.items.find((i) => i.sl && i.type === 'bshrub'), tree = s.items.find((i) => i.sl && /tree/.test(i.type));
  await p.show();
  ok(await p.isOpen() && /Garcia Residence/.test(await p.textContent('#baT')), 'View → Before and after opens the window with the project name');
  ok(!(await p.has('#baB', plant)) && !(await p.has('#baB', tree)) && await p.has('#baA', plant) && await p.has('#baA', tree), 'before shows the yard without the new plants, after shows them');
  const ids = await p.evaluate(() => { const all = [...document.querySelectorAll('[id]')].map((e) => e.id), twice = all.filter((x, i) => all.indexOf(x) !== i); const miss = [...document.querySelectorAll('#ba [clip-path],#ba [mask],#ba [fill^="url"],#ba [filter]')].flatMap((e) => ['clip-path', 'mask', 'fill', 'filter'].map((k) => (e.getAttribute(k) || '').match(/url\(#([^)]+)\)/)).filter(Boolean).map((m) => m[1])).filter((x) => !document.getElementById(x)); return { twice: [...new Set(twice)].slice(0, 5), miss: [...new Set(miss)].slice(0, 5) }; });
  ok(!ids.twice.length && !ids.miss.length, 'both drawings have ids of their own' + (ids.twice.length ? ': twice ' + ids.twice : '') + (ids.miss.length ? ': missing ' + ids.miss : ''));
  await p.screenshot({ path: D + 'compare-window.png' });
  /* the line: keyboard, mouse */
  ok(await p.evaluate(() => document.activeElement.id) === 'baH', 'the line has the focus');
  const a0 = await p.at(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); const a1 = await p.at(); await p.keyboard.press('Shift+ArrowLeft'); const a2 = await p.at();
  ok(a1 - a0 === 4 && a1 - a2 === 10, `arrow keys move it by 2, with Shift by 10 (${a0} → ${a1} → ${a2})`);
  await p.keyboard.press('Home'); const h0 = await p.at(); await p.keyboard.press('End');
  ok(h0 === 0 && await p.at() === 100 && await p.getAttribute('#baH', 'aria-valuetext') === 'All before', 'Home and End show all of one side');
  const box = await p.locator('#baB').boundingBox(), x4 = box.x + box.width * 0.4, y4 = box.y + box.height * 0.6;
  await p.mouse.move(box.x + box.width - 2, y4); await p.mouse.down(); await p.mouse.move(x4 + 90, y4); await p.mouse.move(x4, y4); await p.mouse.up();
  const clip = await p.evaluate(() => [document.getElementById('baB').style.clipPath, document.getElementById('baA').style.clipPath]);
  ok(Math.abs(await p.at() - 40) <= 1 && /inset\(0(px)? (59|60|61)/.test(clip[0]) && /(39|40|41)(\.\d+)?%\)/.test(clip[1]), `dragging moves the line under the pointer (${await p.at()}%)`);
  /* zoom and move */
  const w0 = await p.evaluate(() => document.querySelector('#baA svg').getBoundingClientRect().width);
  ok(await p.isDisabled('#baOut') && await p.isDisabled('#baAll'), 'zoom out and whole plan are off to start with');
  for (let i = 0; i < 4; i++) await p.click('#baIn'); await p.waitForTimeout(250);
  const w1 = await p.evaluate(() => document.querySelector('#baA svg').getBoundingClientRect().width);
  ok(w1 / w0 > 4.8 && w1 / w0 < 5.3 && !(await p.isDisabled('#baAll')), `zoom in enlarges both plans (${(w1 / w0).toFixed(2)}×)`);
  const pos = () => p.evaluate(() => ['#baA svg', '#baB svg'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; })), m0 = await pos();
  await p.mouse.move(x4 + 200, y4); await p.mouse.down(); await p.mouse.move(x4 + 140, y4 - 50); await p.mouse.up(); const m1 = await pos();
  ok(Math.abs(m1[0][0] - m0[0][0] + 60) <= 1 && Math.abs(m1[0][1] - m0[0][1] + 50) <= 1 && same(m1[0], m1[1]), `zoomed in, dragging moves both plans together (${m1[0][0] - m0[0][0]}, ${m1[0][1] - m0[0][1]} px)`);
  await p.focus('#baAll'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.activeElement.id) === 'baH' && await p.isDisabled('#baAll'), 'the whole plan again: the button switches itself off and the line takes the focus');
  /* side by side */
  await p.click('[data-bam="pair"]'); await p.waitForTimeout(150);
  const two = await p.evaluate(() => ['baB', 'baA'].map((k) => { const r = document.getElementById(k).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }));
  ok(!(await p.isVisible('#baH')) && Math.abs(two[0][2] - two[1][2]) <= 1 && Math.abs(two[0][3] - two[1][3]) <= 1 && (two[0][0] + two[0][2] <= two[1][0] || two[0][1] + two[0][3] <= two[1][1]) && await p.evaluate(() => !document.getElementById('baB').style.clipPath), 'side by side shows both whole plans at one size, not overlapping');
  await p.screenshot({ path: D + 'compare-pair.png' });
  /* the app's keys don't reach the plan behind it */
  await p.keyboard.press('Control+a'); await p.keyboard.press('Delete'); await p.keyboard.press('Control+z'); await p.waitForTimeout(150);
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok(!(await p.isOpen()) && await p.evaluate(() => document.getElementById('ba').innerHTML === ''), 'Escape closes it and the drawings are let go');
  ok(same((await p.st()).items, s.items), 'the design is just as it was');
  /* the other two ways in, and it remembers how it was used */
  await p.click('#bExport'); await p.waitForTimeout(300); await p.click('#exBa'); await p.waitForTimeout(500);
  ok(await p.isOpen() && !(await p.evaluate(() => document.getElementById('dlg').open)) && await p.getAttribute('[data-bam="pair"]', 'aria-pressed') === 'true', 'it opens from the Export dialog too, the way it was used last');
  await p.click('#baClose'); await p.waitForTimeout(200); await p.click('[data-pane="pLayers"]'); await p.click('#vmBa'); await p.waitForTimeout(500);
  ok(await p.isOpen(), 'and from the Show tab'); await p.click('#baClose');
  await p.context().close();
}

/* what is there already and what will go */
async function oldPart(b) {
  const p = await open(b, 1440, 900);
  await p.project(['front', 'patio', 'privacy']);
  const s = await p.st(), h = s.items.find((i) => i.type === 'building'), tree = s.items.find((i) => i.sl && /tree/.test(i.type)), shrub = s.items.find((i) => i.sl && i.type === 'bshrub' && i.sp !== tree.sp);
  const cost = async () => { await p.click('[data-pane="pCost"]'); await p.waitForTimeout(200); return p.textContent('#cost'); }, back = async () => { await p.click('[data-pane="pProps"]'); await p.waitForTimeout(80); };
  const total = (t) => +(t.match(/Estimated total\$([\d,]+)/) || [0, '0'])[1].replace(/,/g, '');
  const full = total(await cost()); await back();
  await p.tapPlan(tree.x, tree.y);
  ok(await p.isVisible('[data-f="exist"]') && !(await p.isVisible('[data-f="gone"]')), 'a plant has the box "Already on the site"; the one to remove it comes after that');
  await p.click('[data-f="exist"]'); await p.waitForTimeout(300);
  ok((await p.st()).items.find((i) => i.id === tree.id).ex === true, 'ticked, it is kept with the plant');
  const less = total(await cost()); ok(full > 0 && less < full, `it is left out of the cost: $${full} → $${less}`); await back();
  await p.show(); ok(await p.has('#baB', tree) && await p.has('#baA', tree) && !(await p.has('#baB', shrub)), 'an existing tree shows on both sides'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('[data-f="gone"]'); await p.waitForTimeout(300);
  ok(!(await p.isVisible(`#gDesign [data-id="${tree.id}"]`)) && /off the plan/i.test(await p.textContent('#props')), '"Will be removed" takes it off the plan and says where it still shows');
  await p.show(); ok(await p.has('#baB', tree) && !(await p.has('#baA', tree)), 'then it shows only before'); await p.screenshot({ path: D + 'compare-removed.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(150); ok(/before only/.test(await p.textContent('#pObjects')), 'the Layers list marks it "before only"');
  await p.click(`[data-ohide="${tree.id}"]`); await p.waitForTimeout(200); ok(!(await p.isChecked('[data-f="gone"]')) && !(await p.st()).items.find((i) => i.id === tree.id).gone, 'its eye there puts it back on the plan, and the box under Properties follows'); await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(250); const u = (await p.st()).items.find((i) => i.id === tree.id); ok(u.ex === true && !u.gone && !u.hidden, 'undo puts it back on the plan');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(250); ok(!(await p.st()).items.find((i) => i.id === tree.id).ex, 'and once more makes it new again');
  /* several at once, one of them locked: the box is about those that can change */
  const three = s.items.filter((i) => i.sl && i.type === 'bshrub').slice(0, 3); await p.tapPlan(three[0].x, three[0].y); await p.keyboard.press('Control+l'); await p.waitForTimeout(100);
  await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(100); for (const [k, i] of three.entries()) await p.locator(`#objList [data-obj="${i.id}"]`).first().click({ modifiers: k ? ['Shift'] : [] }); await p.waitForTimeout(150);
  const marks = async () => { const l = (await p.st()).items; return three.map((i) => (l.find((q) => q.id === i.id).ex ? 1 : 0)).join(''); };
  await p.click('[data-f="exist"]'); await p.waitForTimeout(200); const on3 = await marks(), tick = await p.isChecked('[data-f="exist"]'); await p.click('[data-f="exist"]'); await p.waitForTimeout(200);
  ok(on3 === '011' && tick && await marks() === '000', `a locked plant in a selection does not block the box for the others (${on3})`); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
  /* a house is there already unless its box is cleared */
  await back(); const c = h.pts.reduce((q, r) => [q[0] + r[0] / h.pts.length, q[1] + r[1] / h.pts.length], [0, 0]); await p.keyboard.press('Escape'); await p.tapPlan(c[0], c[1]);
  const roofs = () => p.evaluate(() => ['#baB', '#baA'].map((q) => document.querySelectorAll(q + ' svg path').length));
  await p.show(); const r1 = await roofs(); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(await p.isChecked('[data-f="exist"]'), 'a house counts as already there'); await p.click('[data-f="exist"]'); await p.waitForTimeout(300);
  await p.show(); const r2 = await roofs(); await p.keyboard.press('Escape');
  ok(r2[0] < r1[0] - 5 && r2[1] === r1[1], `cleared, it is a new house: gone from the before side only (${r1[0]} → ${r2[0]} shapes)`);
  /* kept in the file */
  const now = await p.st(), [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]); await dl.saveAs(D + 'compare.json');
  const q = await open(b, 1280, 800); await q.setInputFiles('#fileIn', D + 'compare.json'); await q.waitForTimeout(700);
  ok(same((await q.st()).items, now.items) && (await q.st()).items.find((i) => i.type === 'building').ex === false, 'saved and opened again, what is old and new is the same');
  await q.context().close(); await p.context().close();
  const g = await open(b, 1280, 800); await g.click('#bNew'); await g.click('[data-new="pro"]'); await g.click('[data-step="3"]'); await g.selectOption('[data-pj="fence"]', 'back'); await g.click('#pjPane .tile:has([data-starter="front"])'); await g.waitForTimeout(400); await g.click('#pjNext'); await g.waitForTimeout(600);
  const fence = (await g.st()).items.find((i) => i.type === 'fence'), gates = async () => (await g.st()).items.filter((i) => i.type === 'gate'), row = async (i) => { await g.click('[data-pane="pObjects"]'); await g.waitForTimeout(80); await g.locator(`#objList [data-obj="${i.id}"]`).first().click(); await g.click('[data-pane="pProps"]'); await g.waitForTimeout(80); };
  await row(fence); await g.click('[data-f="exist"]'); await g.waitForTimeout(200); const g1 = await gates(); await g.click('[data-f="gone"]'); await g.waitForTimeout(200); const g2 = await gates();
  ok(g1.length > 0 && g1.every((i) => i.ex) && g2.every((i) => i.gone), `the ${g1.length} gate in a fence goes with it, as already there and as removed`);
  const pipe = await g.st(); pipe.items.push({ id: 'irr1', type: 'spray', x: 20, y: 20, r: 10, arc: 360, dir: 0, ex: true }); await g.setInputFiles('#fileIn', { name: 'i.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pipe)) }); await g.waitForTimeout(600); await row({ id: 'irr1' });
  ok(await g.isChecked('[data-f="exist"]') && !(await g.locator('[data-f="gone"]').count()), 'a sprinkler has no "Will be removed": the before view never shows pipes');
  /* the name of a bed lies above the plants in it, as on the plan */
  const nb = await g.st(), bed = nb.items.find((i) => i.sl === 'front' && i.type === 'bedShape' && !i.drift); bed.label = 'Entry bed'; await g.setInputFiles('#fileIn', { name: 'n.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(nb)) }); await g.waitForTimeout(600); await g.show();
  const nm = await g.evaluate(() => ['#baB', '#baA'].map((q) => { const w = [...document.querySelectorAll(q + ' svg text')].filter((e) => /entry bed/i.test(e.textContent)), pl = [...document.querySelectorAll(q + ' svg g[transform^="translate"]')].pop(); return [w.length, w.length && pl ? !!(pl.compareDocumentPosition(w[0]) & 4) : null]; }));
  ok(nm[0][0] === 0 && nm[1][0] === 1 && nm[1][1] === true, 'the name of a new bed shows once, above the plants, and only after');
  await g.context().close();
}

/* the lawn a client project starts with: there already, or new sod that is paid for. The cost and the yard before must agree */
async function lawnPart(b) {
  const p = await open(b, 1280, 800), cost = async () => { await p.click('[data-pane="pCost"]'); await p.waitForTimeout(250); return p.textContent('#cost'); }, label = () => p.textContent('#baG');
  await p.click('#bNew'); await p.click('[data-new="pro"]'); await p.click('[data-step="3"]'); ok(await p.isChecked('[data-pj="bgold"]') && /Already on the site/.test(await p.textContent('#pjOld')), 'the setup of a client project takes the lawn as already there, and says so');
  await p.click('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(400); await p.click('#pjNext'); await p.waitForTimeout(600); const a = await p.st(), c1 = await cost(); await p.show();
  ok(a.items.find((i) => i.bg).ex === true && !/Zoysiagrass|Bermudagrass/.test(c1) && /grass/i.test(await label()), 'then the cost has no sod, and the yard before has grass'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  await p.selectOption('[data-bgpick]', 'sp:zoja').catch(() => {}); await p.waitForTimeout(300); const z = (await p.st()).items.find((i) => i.bg); ok(z.sp === 'zoja' && z.ex === true, 'another grass from the top bar is still the lawn that is there');
  await p.click('#bNew'); await p.click('[data-new="pro"]'); await p.click('[data-step="3"]'); await p.click('#pjOld'); await p.click('#pjPane .tile:has([data-starter="front"])'); await p.waitForTimeout(400); await p.click('#pjNext'); await p.waitForTimeout(600); const d = await p.st(), c2 = await cost(); await p.show();
  ok(!d.items.find((i) => i.bg).ex && d.before === 'soil' && /Zoysiagrass|Bermudagrass/.test(c2) && /soil/i.test(await label()), 'with the box cleared the sod is in the cost, and the yard before is bare soil: ' + await label()); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  await p.click('#bNew'); await p.click('[data-new="pro"]'); await p.click('[data-step="3"]'); await p.selectOption('[data-pj="bg"]', ''); await p.waitForTimeout(150); ok(!(await p.isVisible('#pjOld')), 'without a background there is nothing to tick'); await p.keyboard.press('Escape');
  await p.context().close();
}

/* the ground of the yard before */
async function groundPart(b) {
  const p = await open(b, 1280, 800);
  await p.project(['front', 'pollinator']);
  await p.show();
  const look = () => p.evaluate(() => document.querySelector('#baB svg').innerHTML.length), label = () => p.textContent('#baG');
  const grass = await look(); ok(/grass/i.test(await label()), 'the yard before has grass when the plan has a lawn: ' + await label());
  /* the lawn hidden with its eye: the yard before still has it */
  await p.keyboard.press('Escape'); const lawn = (await p.st()).items.find((i) => i.bg); await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(100); await p.click(`[data-ohide="${lawn.id}"]`); await p.waitForTimeout(200); await p.show();
  ok(Math.abs(await look() - grass) < 50, 'the yard before keeps its grass when the lawn is hidden on the plan'); await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(200); await p.show();
  await p.click('#baPan summary');
  ok(await p.isDisabled('[name="bag"][value="photo"]') && await p.locator('[name="bag"]').count() === 4, 'four choices for the ground; the photo is off while there is none');
  await p.click('[name="bag"][value="soil"]'); await p.waitForTimeout(400); const soil = await look(), t1 = await label(), v1 = (await p.st()).before;
  await p.click('[name="bag"][value="paper"]'); await p.waitForTimeout(400); const paper = await look(), t2 = await label();
  ok(/soil/i.test(t1) && v1 === 'soil' && /paper/i.test(t2) && paper < soil && paper < grass, 'bare soil and plain paper redraw the before side and are saved with the design');
  await p.keyboard.press('Escape'); ok(await p.isOpen() && !(await p.evaluate(() => document.getElementById('baPan').open)), 'Escape closes the list first');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
  ok((await p.st()).before === 'soil', 'undo takes back the last choice'); await p.show(); ok(/soil/i.test(await label()), 'and the window shows it'); await p.keyboard.press('Escape'); const s0 = await p.st();
  /* gravel over the whole yard: new, it is something to show; marked as there already, it is the ground of the yard before */
  const bare = await p.st(); bare.items = bare.items.filter((i) => !i.sl); delete bare.before; await p.setInputFiles('#fileIn', { name: 'bare.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bare)) }); await p.waitForTimeout(600);
  await p.click('[data-pane="pProps"]'); await p.keyboard.press('Escape'); await p.selectOption('[data-bgpick]', 'gravel'); await p.waitForTimeout(400); const gr = (await p.st()).items.find((i) => i.bg);
  await p.show(); ok(gr.finish === 'gravel' && await p.isOpen() && /grass/i.test(await label()), 'a new gravel yard is a change of its own; before it there was grass'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  await p.click('[data-pane="pObjects"]'); await p.waitForTimeout(80); await p.locator(`#objList [data-obj="${gr.id}"]`).first().click(); await p.click('[data-pane="pProps"]'); await p.waitForTimeout(80); await p.click('[data-f="exist"]'); await p.waitForTimeout(200);
  await p.show(); ok(!(await p.isOpen()) && /Nothing new/.test(await p.textContent('#toast')), 'marked as already there it is nothing new');
  const both = await p.st(); both.items.push(...s0.items.filter((i) => i.sl)); await p.setInputFiles('#fileIn', { name: 'both.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(both)) }); await p.waitForTimeout(600); await p.show();
  ok(/yard background/i.test(await label()) && await p.locator('[name="bag"]').count() === 5, 'and with a design on it, the gravel is the ground of the yard before: ' + await label()); await p.keyboard.press('Escape');
  /* a photo under the plan */
  const f = s0; f.site.img = { src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFUlEQVR4nGNkYGD4z8DAwMTAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', x: 0, y: 0, w: f.site.w, h: f.site.h, op: 0.5 }; f.before = 'photo';
  await p.setInputFiles('#fileIn', { name: 'photo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(f)) }); await p.waitForTimeout(700);
  await p.show();
  ok(/photo/i.test(await label()) && await p.locator('#baB image').count() >= 1 && await p.locator('#baB svg g[transform^="translate"]').count() === 0, 'with a photo under the plan, the photo itself is the yard before');
  ok(await p.evaluate(() => ['#baB', '#baA'].every((q) => [...document.querySelectorAll(q + ' text')].some((t) => /street/i.test(t.textContent)))), 'and the street stays on both sides'); await p.keyboard.press('Escape');
  /* a file made by hand: words that every object knows, and code hidden in the address of the photo */
  const evil = JSON.parse(JSON.stringify(f)); evil.before = 'constructor'; evil.site.img.src = 'data:image/png;base64,AAAA" onerror="window.__hit=1" x="';
  await p.setInputFiles('#fileIn', { name: 'evil.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(evil)) }); await p.waitForTimeout(700); await p.show(); await p.waitForTimeout(200);
  ok(await p.isOpen() && /grass/i.test(await label()) && !(await p.evaluate(() => window.__hit)) && !(await p.st()).site.img && !(await p.st()).before, 'a design file cannot bring in code or a yard that does not exist'); await p.keyboard.press('Escape');
  await p.context().close();
}

/* the picture, the sheet and the proposal */
async function filesPart(b) {
  const p = await open(b, 1440, 900);
  await p.project(['front', 'patio', 'kitchen', 'pollinator', 'privacy'], 'Garcia & Sons <Lot 7>');
  await p.show(); await p.keyboard.press('Home'); for (let i = 0; i < 5; i++) await p.keyboard.press('Shift+ArrowRight');
  const save = async (id, file) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(id)]); await d.saveAs(D + file); return d.suggestedFilename(); };
  const n1 = await save('#baPng', 'compare.png'), I = png(D + 'compare.png');
  ok(n1 === 'garcia-sons-lot-7-before-after.png' && Math.max(I.w, I.h) >= 2400 && Math.max(I.w, I.h) < 2700, `Save picture: ${n1}, ${I.w}×${I.h}`);
  await p.waitForTimeout(150); ok(/Picture saved/.test(await p.textContent('#ba #toast, #toast')) && await p.isEnabled('#baPng'), 'the window says that it is saved');
  /* the line is where it was on the screen: a white line in the middle of the picture, from top to bottom of the plan */
  let line = 0; for (let y = I.h * 0.1; y < I.h * 0.85; y += I.h * 0.05) { let hit = false; for (let x = I.w / 2 - 6; x <= I.w / 2 + 6; x++) { const c = I.at(x, y); if (c[0] > 250 && c[1] > 250 && c[2] > 250) hit = true; } if (hit) line++; }
  ok(line >= 14, 'the picture shows the line where it was set');
  const n2 = await save('#baPdf', 'compare.pdf'), pdf = fs.readFileSync(D + 'compare.pdf').toString('latin1'), mb = (pdf.match(/MediaBox\s*\[([^\]]+)\]/) || [0, ''])[1].trim().split(/\s+/).map(Number);
  ok(n2 === 'garcia-sons-lot-7-before-after.pdf' && Math.round(mb[2]) === 1224 && Math.round(mb[3]) === 792 && (pdf.match(/\/Type\s*\/Page\b/g) || []).length === 1, `Save PDF: one 17 × 11 in page (${mb[2]} × ${mb[3]} pt)`);
  /* where files can't be saved the picture comes in a window of its own, above this one, and so do its messages */
  await p.evaluate(() => { window.claude = {}; }); await p.click('#baPng'); await p.waitForSelector('#bJsonFb', { timeout: 30000 }); await p.click('#bJsonFb'); await p.click('#bCopy'); await p.waitForTimeout(150);
  const cp = await p.evaluate(() => { const t = document.getElementById('toast'), r = t.getBoundingClientRect(); t.style.pointerEvents = 'auto'; const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); t.style.pointerEvents = ''; return { text: t.textContent, seen: t.classList.contains('show') && top === t }; });
  ok(cp.seen && /Copied|copy it/.test(cp.text), 'a message can be seen above two open windows: ' + JSON.stringify(cp)); await p.click('#dlg [data-close]'); await p.waitForTimeout(100); await p.evaluate(() => { delete window.claude; });
  ok(await p.isOpen() && await p.evaluate(() => !!document.getElementById('toast').closest('#ba')), 'and stays in view when the upper one closes');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  /* a page of its own in the proposal */
  await p.click('[data-pane="pCost"]'); await p.waitForTimeout(250);
  ok(!(await p.isChecked('#estBa')), 'the proposal has no before and after page unless asked');
  const pages = async (file) => { await save('[data-cost="pdf"]', file); return (fs.readFileSync(D + file).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; }, c0 = await pages('compare-prop1.pdf');
  await p.click('#estBa'); await p.waitForTimeout(250); const c1 = await pages('compare-prop2.pdf');
  ok(c1 === c0 + 1 && (await p.st()).est.ba === true, `with the box ticked the proposal has one page more (${c0} → ${c1})`);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(250); ok(!((await p.st()).est || {}).ba && !(await p.isChecked('#estBa')), 'undo clears the box');
  await p.context().close();
}

/* the Scott lab has none of it: that design is the students' own work, and its screens stay as they were */
async function labPart(b) {
  const p = await open(b, 1440, 900), p0 = await p.evaluate(() => document.getElementById('gBase').innerHTML.length);
  await p.click('[data-libtab="plants"]'); await p.locator('#libList [data-sp], #lib [data-sp]').first().click(); await p.tapPlan(20, 100); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const s = await p.st(), seen = []; ok(s.items.length === 1, 'the Scott lab: one plant is placed');
  await p.click('[data-menu="2"]'); if (await p.locator('.menu.open [data-m="vba"]').count()) seen.push('View menu'); await p.keyboard.press('Escape');
  await p.click('#bExport'); await p.waitForTimeout(300); if (await p.locator('#exBa').count()) seen.push('Export dialog'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  await p.click('[data-pane="pLayers"]'); await p.waitForTimeout(100); if (await p.isVisible('#vmBa')) seen.push('Show tab');
  await p.click('[data-pane="pCost"]'); await p.waitForTimeout(200); if (await p.locator('#estBa').count()) seen.push('Cost tab');
  await p.click('[data-pane="pProps"]'); await p.keyboard.press('Escape'); await p.tapPlan(20, 100); await p.click('[data-f="exist"]'); await p.waitForTimeout(150); if (await p.locator('[data-f="gone"]').count()) seen.push('Properties'); await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  ok(!seen.length, 'there the before and after view is not offered anywhere' + (seen.length ? ': found in ' + seen.join(', ') : ''));
  ok(same((await p.st()).items, s.items) && await p.evaluate(() => document.getElementById('gBase').innerHTML.length) === p0, 'and the design and the base plan are as they were');
  await p.context().close();
}

/* laptop, tablet, phone upright and on its side */
async function smallPart(b) {
  for (const [w, h, o] of [[1280, 720], [768, 1024], [390, 844, { hasTouch: true, isMobile: true }], [844, 390, { hasTouch: true, isMobile: true }]]) {
    const p = await open(b, w, h), s = await (async () => { await p.context().close(); const q = await open(b, 1280, 800); await q.project(['front', 'patio']); const d = await q.st(); await q.context().close(); return d; })();
    const q = await open(b, w, h, o);
    await q.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(s)) }); await q.waitForTimeout(600);
    if (o) { await q.locator('[data-menu="2"]').tap().catch(() => {}); await q.locator('.menu.open [data-m="vba"]').tap().catch(() => {}); } else await q.show();
    if (!(await q.isOpen())) await q.evaluate(() => document.getElementById('vmBa').click());
    await q.waitForTimeout(600);
    const r = await q.evaluate(() => { const out = [...document.querySelectorAll('#ba button, #ba summary, #baStage, #baT')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map((e) => e.id || e.textContent.trim().slice(0, 20)), st = document.getElementById('baStage').getBoundingClientRect(), a = document.getElementById('baA').getBoundingClientRect(); return { open: document.getElementById('ba').open, out, stage: [st.width, st.height].map(Math.round), plan: Math.round(Math.max(a.width / st.width, a.height / st.height) * 100) }; });
    ok(r.open && !r.out.length && r.plan >= 90, `${w}×${h}: every button is on the screen and the plan fills the window (${r.stage.join('×')}, ${r.plan}%)` + (r.out.length ? ': off screen ' + r.out.join(', ') : ''));
    await q.screenshot({ path: `${D}compare-${w}.png` });
    await q.context().close();
  }
}
