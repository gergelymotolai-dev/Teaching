/* End-to-end check of the toolbar fit, Build and Outdoor living libraries, surfaces, fence styles,
 * tree opacity, property-line shape and drawing scale.
 *   node scripts/e2e_living.js [output-dir] */
const { chromium } = require('./launch');
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const FILE = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
(async () => {
  const b = await chromium.launch();
  const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[living] ok: ' : '[living] FAIL: ') + m); };

  // 1. every tool fits on a laptop screen
  {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, offline: true })).newPage();
    await p.goto(FILE); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const rail = document.getElementById('rail').getBoundingClientRect(); const f = document.querySelector('[data-tool="fence"]').getBoundingClientRect(); return { bottom: rail.bottom, fence: f.bottom, all: [...document.querySelectorAll('#rail .tool')].every((t) => t.getBoundingClientRect().bottom <= rail.bottom) }; });
    ok(r.fence <= r.bottom && r.all, 'at 1280×720 the fence tool and every other tool are on screen');
    for (const w of [1280, 1024]) {
      await p.setViewportSize({ width: w, height: 720 }); await p.waitForTimeout(250);
      ok(await p.evaluate(() => [...document.querySelectorAll('.libtabs button')].every((b) => b.scrollWidth <= b.clientWidth)), `at ${w} px every library tab label fits its tab`);
    }
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.click('[data-openlib="' + await p.evaluate(() => document.querySelector('[data-libtab][aria-selected="true"]').dataset.libtab) + '"]'); await p.waitForTimeout(250);
    const lay = await p.evaluate(() => ({ lib: getComputedStyle(document.getElementById('lib')).display, stage: document.getElementById('stage').getBoundingClientRect().width, dock: document.querySelector('aside.dock').getBoundingClientRect().width }));
    ok(lay.lib === 'none' && lay.stage > 800 && lay.dock < 320, `with the library closed the plan keeps the room (plan ${Math.round(lay.stage)} px, panels ${Math.round(lay.dock)} px)`);
    await p.context().close();
  }

  // 1b. laptop screens: the bars keep to one row each, and every panel of the dock opens where it can be seen
  await Promise.all([[1440, 900], [1366, 768], [1280, 720], [1280, 590], [1024, 700]].map(async ([w, h]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, offline: true })).newPage(), at = `${w}×${h}: `;
    await p.goto(FILE); await p.waitForTimeout(300);
    const items = [];
    for (let i = 0; i < 12; i++) items.push({ id: 't' + i, type: 'dtree', x: 8 + 5 * i, y: 12, r: 3, sp: 'acru' }, { id: 'b' + i, type: 'perennial', x: 6 + 5 * i, y: 95, w: 4, h: 3, rot: 0, sp: 'mepu' });
    items.push({ id: 'fence', type: 'fence', style: 'split', height: 4, pts: [[6, 30], [30, 30]] });
    await p.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 3, pid: 'lap', meta: { name: 'Pat', section: '', date: '' }, items, wants: [] })) }); await p.waitForTimeout(400);
    const bars = await p.evaluate(() => { const top = document.querySelector('header.top'), opt = document.querySelector('.optbar'), end = (e) => e.getBoundingClientRect().right; return { top: top.offsetHeight, opt: opt.offsetHeight, right: Math.max(end(document.getElementById('bExport')), end(document.getElementById('styleSeg')), end(document.querySelector('aside.dock'))), left: document.querySelector('.brand').getBoundingClientRect().left }; });
    ok(bars.top <= 40 && bars.opt <= 40 && bars.right <= w && bars.left >= 0, at + `both bars keep to one row and nothing is cut off (${bars.top} and ${bars.opt} px high)`);
    const rows = () => p.evaluate(() => { const d = document.querySelector('aside.dock').getBoundingClientRect(); return [...document.querySelectorAll('aside.dock .tabs')].filter((t) => { const r = t.getBoundingClientRect(); return r.top >= d.top - 1 && r.bottom <= d.bottom + 1; }).length; });
    let seen = await rows() === 4, open = true;
    for (const pane of ['pSched', 'pCheck', 'pCost', 'pProps', 'pLayers', 'pWants', 'pHist', 'pObjects']) {
      await p.evaluate((q) => document.querySelector(`[data-pane="${q}"]`).click(), pane); await p.waitForTimeout(30);
      const v = await p.evaluate((q) => { const e = document.getElementById(q), r = e.getBoundingClientRect(), t = [...document.querySelectorAll('aside.dock .tabs')], i = t.findIndex((x) => x.querySelector(`[data-pane="${q}"]`)), top = t[i].getBoundingClientRect().bottom, end = t[i + 1] ? t[i + 1].getBoundingClientRect().top : document.querySelector('aside.dock').getBoundingClientRect().bottom; return { first: r.top - top, room: Math.min(r.bottom, end) - Math.max(r.top, top), h: r.height }; }, pane);
      if (Math.abs(v.first) > 2 || v.room < Math.min(v.h, 180) - 2) { open = false; console.log('   ', at, pane, JSON.stringify(v)); }
      if (await rows() !== 4) seen = false;
    }
    ok(seen, at + 'all four rows of panel tabs stay on screen');
    /* a switch of the Show tab, also one that was below the edge, does not push the program up out of the window */
    await p.click('[data-pane="pLayers"]'); const sw = await p.$$('#pLayers label.layer'); let still = true; for (const l of sw) if (await l.isVisible()) { await l.click(); await l.click(); if (await p.evaluate(() => document.scrollingElement.scrollTop || document.scrollingElement.scrollHeight > innerHeight)) still = false; }
    ok(still && sw.length > 8, at + `the ${sw.length} switches of the Show tab leave the program where it is`);
    ok(open, at + 'a click on any tab shows its panel from the top');
    await p.evaluate(() => { document.querySelector('[data-pane="pCheck"]').click(); document.getElementById('bCheck').click(); }); await p.waitForTimeout(60);
    ok(await p.evaluate(() => { const r = document.querySelector('#issues').firstElementChild.getBoundingClientRect(), d = document.querySelector('aside.dock').getBoundingClientRect(), n = document.getElementById('issues').getBoundingClientRect(); return r.top >= d.top && r.top + Math.min(24, r.height) <= d.bottom + 1 && n.height > 0; }), at + 'the result of the design check comes into view');
    await p.evaluate(() => { document.getElementById('libList').scrollTop = 500; const t = [...document.querySelectorAll('[data-libtab]')].find((x) => x.getAttribute('aria-selected') !== 'true'); t.click(); });
    ok(await p.evaluate(() => document.getElementById('libList').scrollTop) === 0, at + 'another library tab starts at its top');
    if (h !== 720) return p.context().close();
    // the outline and the lines of a selection do not catch the click: grab a tree at its center, where the line to its handle starts, and a fence right on its line
    const pt = (x, y) => p.evaluate(([x, y]) => { const m = document.getElementById('plan').getScreenCTM(); return [m.a * x + m.e, m.d * y + m.f]; }, [x, y]), item = (id) => p.evaluate((id) => JSON.parse(localStorage.getItem('scottDesign.v1')).items.find((i) => i.id === id), id);
    const pull = async (x, y) => { const [a, c] = await pt(x, y); await p.mouse.click(a, c); await p.waitForTimeout(400); await p.mouse.move(a, c); await p.mouse.down(); await p.mouse.move(a + 30, c + 30, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(80); };
    await pull(63, 12); const t = await item('t11'); await pull(24, 30); const f = await item('fence');
    ok(t.x > 66 && t.y > 15 && t.r === 3, `a selected tree moves when it is grabbed at its center (${t.x}, ${t.y})`);
    ok(f.pts.length === 2 && f.pts[0][1] > 33 && f.pts[1][1] === f.pts[0][1], `and a fence when it is grabbed on its line (${JSON.stringify(f.pts)})`);
    await p.context().close();
  }));

  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, offline: true, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(FILE); await p.waitForTimeout(500);
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), vb = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - vb[0]) / vb[2] * r.width, r.top + (y - vb[1]) / vb[3] * r.height]; }, [x, y]);
  const click = async (x, y) => { const [a, c] = await scr(x, y); await p.mouse.click(a, c); };
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  const items = async () => (await st()).items;
  const newest = async (before) => (await items()).find((i) => !before.includes(i.id));

  // 2. Build tab: fence styles and patio surfaces
  await p.click('[data-libtab="build"]');
  ok(await p.isVisible('[data-el="fence-picket"]') && await p.isVisible('[data-el="patio-brick"]') && await p.isVisible('[data-el="patio-flagstone"]'), 'Build tab lists fence styles and patio surfaces');
  let ids = (await items()).map((i) => i.id);
  await p.click('[data-el="fence-picket"]');
  for (const [x, y] of [[4, 60], [4, 90], [14, 100]]) { await click(x, y); await p.waitForTimeout(420); }
  await p.keyboard.press('Enter');
  const fence = await newest(ids);
  ok(fence && fence.type === 'fence' && fence.style === 'picket', 'picket fence drawn from the Build tab');
  await p.click('#optCtx [data-setfence="iron"]');
  ok((await items()).find((i) => i.id === fence.id).style === 'iron', 'top bar changes the selected fence to metal');
  ids = (await items()).map((i) => i.id);
  await p.click('[data-el="patio-brick"]'); await click(62, 30);
  const patio = await newest(ids);
  ok(patio.type === 'patio' && patio.finish === 'brick', 'brick patio placed from the Build tab');
  await p.click('#optCtx [data-setfinish="flagstone"]');
  ok((await items()).find((i) => i.id === patio.id).finish === 'flagstone', 'top bar changes the patio to flagstone');
  ids = (await items()).map((i) => i.id); await p.click('[data-el="patio-brick"]'); await click(40, 20); const brick = await newest(ids); await p.keyboard.press('Escape');
  await p.click('[data-pane="pSched"]'); await p.waitForTimeout(250);
  const pics = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#sched tr')].filter((r) => r.querySelector('svg') && /paving/.test(r.textContent)).map((r) => [r.textContent.replace(/\d.*/, '').trim(), r.querySelector('svg').innerHTML.replace(/(ld-[a-z]+)-\d+/g, '$1').replace(/#md-\d+/g, '')])));
  ok(Object.keys(pics).length === 2 && new Set(Object.values(pics)).size === 2, 'the schedule shows a picture of its own for each surface: ' + Object.keys(pics).join(', '));
  await p.click('[data-pane="pObjects"]'); await click(40, 20); await p.keyboard.press('Delete'); ok(!(await items()).some((i) => i.id === brick.id), 'the second patio is taken away again');
  { /* so has every kind of fence, gate, string light and trellis, in each drawing style */
    const q = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(), I = []; await q.goto(FILE); await q.waitForTimeout(300);
    ['privacy', 'picket', 'split', 'chain', 'iron'].forEach((s, i) => I.push({ id: 'f' + i, type: 'fence', style: s, height: 4, pts: [[3 + i * 15, 6], [14 + i * 15, 6]] }, { id: 'g' + i, type: 'gate', style: s, ownStyle: true, leaves: 1, x: 9 + i * 15, y: 12, w: 4, h: 2 }));
    ['bistro', 'fairy'].forEach((s, i) => I.push({ id: 'l' + i, type: 'lights', style: s, pts: [[3 + i * 30, 18], [25 + i * 30, 18]] })); ['grape', 'muscadine', 'berry', 'bean', 'tomato', 'espalier'].forEach((s, i) => I.push({ id: 't' + i, type: 'trellis', style: s, pts: [[3 + i * 12.5, 24], [14 + i * 12.5, 24]] }));
    await q.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 3, pid: 'pics', meta: { name: 'Pat', section: '', date: '' }, items: I, wants: [] })) }); await q.waitForTimeout(500); await q.click('[data-pane="pSched"]'); await q.waitForTimeout(500);
    for (const [style, kinds] of [['render', [/fence/, /gate/, /lights/, /trellis|weave|wires/]], ['bw', [/fence/, /lights/]]]) { await q.click(`#styleSeg [data-style="${style}"]`); await q.waitForTimeout(400);
      const rows = await q.evaluate(() => [...document.querySelectorAll('#sched tr')].filter((r) => r.querySelector('svg')).map((r) => [r.textContent.trim().slice(0, 40), r.querySelector('svg').innerHTML.replace(/#md-\d+/g, '')]));
      const n = kinds.map((k) => { const l = rows.filter((r) => k.test(r[0]) && !/^Trellis posts/.test(r[0])); return [l.length, new Set(l.map((r) => r[1])).size]; }); ok(n.every((v, i) => v[0] === v[1] && v[0] === (style === 'bw' ? [5, 2] : [5, 5, 2, 6])[i]), `each has its own picture in the schedule (${style}): ` + JSON.stringify(n)); }
    await q.context().close(); }

  // 3. Outdoor living: click to place, drag to place
  await p.click('[data-libtab="living"]');
  for (const k of ['table_round', 'sofa', 'umbrella', 'pergola', 'grill', 'firepit', 'pool', 'hottub', 'playset', 'swing', 'trampoline', 'bench']) ok(await p.isVisible(`[data-el="${k}"]`), `Outdoor living lists ${k}`);
  ids = (await items()).map((i) => i.id);
  await p.click('[data-el="firepit"]'); await click(20, 20);
  ok((await newest(ids)).type === 'firepit', 'fire pit placed by clicking');
  ids = (await items()).map((i) => i.id);
  await p.locator('[data-el="hottub"]').scrollIntoViewIfNeeded();
  const src = await (await p.$('[data-el="hottub"]')).boundingBox(); const [tx, ty] = await scr(70, 90);
  await p.mouse.move(src.x + 30, src.y + 20); await p.mouse.down(); await p.mouse.move(tx, ty, { steps: 12 }); await p.mouse.up();
  ok((await newest(ids)).type === 'hottub', 'hot tub placed by dragging from the library');
  await p.waitForTimeout(200);
  for (const [k, x, y] of [['pool', 30, 30], ['table_round', 62, 30], ['playset', 12, 90], ['grill', 70, 40], ['umbrella', 62, 30]]) { await p.click(`[data-el="${k}"]`); await click(x, y); }
  await p.click('[data-pane="pSched"]');
  const sched = await p.textContent('#sched');
  ok(/Swimming pool/.test(sched) && /Hot tub/.test(sched) && /Play set/.test(sched) && /Fire pit/.test(sched), 'takeoff lists pool, hot tub, play set and fire pit');

  // 4. tree opacity: per tree, and see-through canopies for all
  await p.click('[data-libtab="plants"]');
  ids = (await items()).map((i) => i.id);
  await p.click('[data-sp="acsa"]'); await click(62, 30); await p.keyboard.press('Escape');
  const tree = await newest(ids);
  await click(62, 30 - 12);   // select the tree by its canopy edge
  await p.evaluate(() => { const r = document.querySelector('[data-f="op"]'); r.value = 40; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.waitForFunction((id) => (JSON.parse(localStorage.getItem('scottDesign.v1')).items.find((i) => i.id === id) || {}).op === 0.4, tree.id, { timeout: 5000 }).catch(() => {});   // saved a moment after the last change, later on a busy machine
  ok((await items()).find((i) => i.id === tree.id).op === 0.4, 'opacity slider makes the tree 40% opaque');
  ok(await p.evaluate((id) => document.querySelector(`[data-id="${id}"]`).getAttribute('opacity') === '0.4', tree.id), 'the canopy draws at 40%');
  ids = (await items()).map((i) => i.id); await p.click('[data-libtab="plants"]'); await p.click('[data-sp="acsa"]'); await click(20, 30); await p.keyboard.press('Escape'); const tree2 = await newest(ids);
  await p.click('[data-pane="pLayers"]'); await p.click('label:has(#tSee)');
  const see = await p.evaluate((l) => l.map((id) => document.querySelector(`#gDesign [data-id="${id}"]`).getAttribute('opacity')), [tree.id, tree2.id]);
  ok(see[0] === '0.4' && see[1] === '0.5', 'see-through canopies: every tree at half strength, one with an opacity of its own keeps it: ' + see);

  // 5. own yard: reshape the property line and pick a scale
  await p.click('#bNew'); await p.click('[data-new="custom"]'); await p.fill('#nfName', 'Shape Test'); await p.fill('#nfClient', 'Test Client');
  await p.click('#nfCreate'); await p.waitForTimeout(500);
  await p.click('[data-menu="0"]'); await p.click('[data-m="lotedit"]');
  ok(await p.isVisible('#optCtx [data-lotdone]'), 'property line edit mode with a Done button');
  const h1 = await (await p.$('[data-h="lv1"]')).boundingBox(); const [nx, ny] = await scr(85, -10);
  await p.mouse.move(h1.x + h1.width / 2, h1.y + h1.height / 2); await p.mouse.down(); await p.mouse.move(nx, ny, { steps: 8 }); await p.mouse.up();
  let site = (await st()).site;
  ok(site.lotPts && Math.abs(site.lotPts[1][0] - 85) < 1 && Math.abs(site.lotPts[1][1] + 10) < 1, 'drag a corner of the property line');
  const m = await (await p.$('[data-h="lm2"]')).boundingBox();
  await p.mouse.move(m.x + m.width / 2, m.y + m.height / 2); await p.mouse.down(); await p.mouse.move(m.x + 60, m.y + 40, { steps: 6 }); await p.mouse.up();
  site = (await st()).site;
  ok(site.lotPts.length === 5, 'add a corner by dragging a blue dot (5 corners)');
  await p.click('#optCtx [data-lotdone]');
  await p.fill('#fName', 'Pat Student');
  await p.click('#bExport'); await p.waitForTimeout(300);
  await p.selectOption('#exScale', '30'); await p.waitForTimeout(400);
  ok((await st()).site.scale === 30 && /1 in = 30 ft/.test(await p.textContent('#dlgBody')), 'choose 1 in = 30 ft for the sheet');
  await p.selectOption('#exScale', '8'); await p.waitForTimeout(400);
  ok(/bigger than the sheet/.test(await p.textContent('#dlgBody')), 'warning when the lot does not fit at 1 in = 8 ft');
  await p.selectOption('#exScale', ''); await p.waitForTimeout(400);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-fmt="png"]')]); await dl.saveAs(D + 'living-sheet.png');
  ok(fs.statSync(D + 'living-sheet.png').size > 40000, 'export with a reshaped lot');

  // 6. a number typed, then one click somewhere else, as slow as a person's: it counts, though the number is taken over while the button is down and the panels are drawn again
  {
    const q = await (await b.newContext({ viewport: { width: 1440, height: 1500 }, offline: true })).newPage(); q.on('pageerror', (e) => errs.push(String(e)));
    await q.goto(FILE); await q.waitForTimeout(300);
    const file = { version: 3, pid: 'one', meta: { name: 'Pat', section: '', date: '' }, wants: [{ t: 'A swing', d: false }], items: [{ id: 'a', type: 'shed', x: 14, y: 20, w: 10, h: 8, rot: 0, style: 'gable' }, { id: 'b', type: 'patio', x: 50, y: 20, w: 16, h: 14, rot: 0 }, { id: 'c', type: 'deck', x: 66, y: 34, w: 10, h: 10, rot: 0 }] };
    await q.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await q.waitForTimeout(400);
    const its = () => q.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('scottDesign.v1')).items.map((i) => [i.id, i])));
    const slow = async (sel) => { const r = await q.locator(sel).first().boundingBox(); await q.mouse.move(r.x + Math.min(r.width / 2, 40), r.y + r.height / 2); await q.mouse.down(); await q.waitForTimeout(90); await q.mouse.up(); await q.waitForTimeout(120); };
    const type = async (v) => { await q.click('#objList [data-obj="a"] .on'); await q.click('[data-pane="pProps"]'); await q.click('#props [data-f="w"]'); await q.keyboard.type(String(v)); };
    await type(11); await slow('#objList [data-obj="c"] .on'); ok((await its()).a.w === 11 && /deck/i.test(await q.textContent('#props .props-h')), 'a width typed, then a row of the Layers: that row is taken');
    await type(12); await slow('#objList [data-olock="b"]'); ok((await its()).b.locked === true, 'then the lock of a row');
    await type(13); await slow('#optCtx [data-setshed="barn"]'); ok((await its()).a.style === 'barn' && (await its()).a.w === 13, 'then a button of the options bar');
    await q.click('[data-pane="pCheck"]'); await q.click('#bCheck'); await type(14); await slow('#issues li:last-child [data-issue]'); ok(await q.isVisible('#pWants') && (await its()).a.w === 14, 'then Show in the design check');
    await type(15); await q.keyboard.press('Tab'); await q.keyboard.press('Control+z'); await q.waitForTimeout(100); ok((await its()).a.w === 14, 'after Tab, Ctrl+Z takes the number back');
    const where = () => q.evaluate(() => { const e = document.activeElement; return e.dataset.f || e.tagName; }), tool = () => q.evaluate(() => document.querySelector('.tool[aria-pressed="true"]').dataset.tool), enter = async (v) => { await q.keyboard.type(String(v)); await q.keyboard.press('Enter'); await q.waitForTimeout(80); };
    ok(await where() === 'h', 'and the cursor stays in the field Tab led to: ' + await where()); await enter(9); ok((await its()).a.h === 9 && await tool() === 'select', 'so the digits typed next go there and pick no tool');
    await q.click('#props [data-f="x"]'); await enter(25); await q.keyboard.press('Control+z'); await q.waitForTimeout(100); ok((await its()).a.x === 14, 'after Enter, Ctrl+Z takes the whole number back, not its last digit: ' + (await its()).a.x);
    await q.focus('#props [data-f="shstyle"]'); const y0 = (await its()).a.y; for (let i = 0; i < 2; i++) { await q.keyboard.press('ArrowDown'); await q.waitForTimeout(100); }
    ok((await its()).a.y === y0 && (await its()).a.style === 'green' && await where() === 'shstyle', 'a list under Properties by arrow keys: the cursor stays in it, the shed where it is');
    await q.context().close();
    /* a finger leaves a field later than a mouse: only after it is up again */
    const m = await (await b.newContext({ viewport: { width: 1024, height: 1366 }, offline: true, hasTouch: true, isMobile: true })).newPage(); m.on('pageerror', (e) => errs.push(String(e)));
    await m.goto(FILE); await m.waitForTimeout(300); await m.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await m.waitForTimeout(400);
    await m.tap('#objList [data-obj="a"] .on'); await m.tap('[data-pane="pProps"]'); await m.tap('#props [data-f="w"]'); await m.keyboard.type('16'); await m.tap('#objList [data-olock="b"]'); await m.waitForTimeout(150);
    const t = await m.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')).items); ok(t.find((i) => i.id === 'a').w === 16 && t.find((i) => i.id === 'b').locked === true, 'on a tablet: a width typed, then a tap on the lock of a row in Layers');
    await m.context().close();
  }

  // 7. the key of the sheet with fifteen materials: two columns, letters one can read, nothing on top of anything else; the white fence shows on the white paper
  {
    const q = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); q.on('pageerror', (e) => errs.push(String(e)));
    const line = (type, i, o) => Object.assign({ id: 'k' + i, type, pts: [[4, 24 + i * 4], [16, 24 + i * 4]] }, o), box = (type, i, o) => Object.assign({ id: 'k' + i, type, x: 60, y: 8 + i * 7, w: 6, h: 5, rot: 0 }, o);
    const items = [line('fence', 1, { style: 'privacy', height: 6 }), line('fence', 2, { style: 'picket', height: 4 }), line('fence', 3, { style: 'iron', height: 5 }), line('wall', 4, { style: 'brick', height: 1.5 }), line('wall', 5, { style: 'stone', height: 3 }), line('lights', 6, { style: 'bistro' }), line('trellis', 7, { style: 'grape' }),
      box('patio', 0, { finish: 'stone' }), box('patio', 1, { finish: 'gravel' }), box('deck', 2), box('shed', 3), box('veg', 9), box('wood', 10)];
    await q.goto(FILE); await q.waitForTimeout(300); await q.setInputFiles('#fileIn', { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 3, pid: 'key', meta: { name: 'Pat', section: '', date: '' }, wants: [], items })) }); await q.waitForTimeout(400);
    await q.click('#bExport'); await q.waitForTimeout(700);
    const k = await q.evaluate(() => {
      const src = document.getElementById('exPreview').src, d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1056px;height:1632px'; d.innerHTML = decodeURIComponent(src.slice(src.indexOf(',') + 1)); document.getElementById('dlg').appendChild(d);
      const all = [...d.querySelectorAll('text')], top = all.find((e) => e.textContent === 'MATERIALS & SYMBOLS'), y0 = +top.getAttribute('y'), rows = all.filter((e) => +e.getAttribute('x') >= 688 && +e.getAttribute('y') > y0 && +e.getAttribute('y') < 1476), o = d.getBoundingClientRect();
      const r = rows.map((e) => { const c = e.getBoundingClientRect(); return [c.left - o.left, c.top - o.top + c.height * 0.2, c.right - o.left, c.bottom - o.top - c.height * 0.2, e.textContent]; }), on = [];
      r.forEach((u, i) => r.slice(0, i).forEach((v) => { if (Math.min(u[2], v[2]) - Math.max(u[0], v[0]) > 0.5 && Math.min(u[3], v[3]) - Math.max(u[1], v[1]) > 0.5) on.push(u[4] + ' / ' + v[4]); }));
      return { n: rows.length, small: Math.min(...rows.map((e) => +e.getAttribute('font-size') * 0.75)), cols: new Set(rows.filter((e) => e.getAttribute('text-anchor') !== 'end').map((e) => e.getAttribute('x'))).size, right: Math.max(...r.map((c) => c[2])), low: Math.max(...r.map((c) => c[3])), on, edge: d.querySelectorAll('g[stroke="#7E8478"]').length };
    });
    ok(k.n >= 28 && k.cols === 2 && k.small > 4.2 && k.right < 1009 && k.low < 1468 && !k.on.length && k.edge === 1, `the key of the sheet with ${k.n / 2} materials: ${k.cols} columns, letters of ${k.small.toFixed(1)} points, nothing on top of anything else ${k.on.slice(0, 3).join(', ')}`);
    await q.context().close();
  }
  ok(errs.length === 0, 'no console errors ' + errs.join(' | '));
  await b.close();
})();
