/* End-to-end check of bed shapes, mixed planting beds, freeform beds and your own plants.
 *   node scripts/e2e_beds.js [output-dir] */
const { chromium } = require('./launch');
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, offline: true, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[beds] ok: ' : '[beds] FAIL: ') + m); };
  await p.goto('file://' + path.resolve(__dirname, '../dist/verdant-studio.html')); await p.waitForTimeout(500);
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), vb = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - vb[0]) / vb[2] * r.width, r.top + (y - vb[1]) / vb[3] * r.height]; }, [x, y]);
  const click = async (x, y) => { const [a, c] = await scr(x, y); await p.mouse.click(a, c); };
  const items = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')))).items;
  const st = async () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));

  // 1. a square bed: pick Rectangle in the top bar before placing, and switch a placed bed back and forth
  await p.click('[data-tool="perennial"]');
  ok(await p.isVisible('#optCtx [data-prefform="rect"]'), 'bed shape buttons show in the top bar');
  await p.click('#optCtx [data-prefform="rect"]'); await click(20, 30);
  let bed = (await items())[0];
  ok(bed.form === 'rect', 'new bed is a rectangle');
  await p.click('#optCtx [data-setform="oval"]');
  ok((await items())[0].form === undefined || (await items())[0].form === 'oval', 'top bar changes the selected bed to an oval');
  await p.click('#optCtx [data-setform="rect"]');
  ok((await items())[0].form === 'rect', 'and back to a rectangle');
  // 2. mix plants: drag a plant from the library onto the bed, + button adds another, shares are editable
  await p.fill('#libSearch', 'coneflower');
  const src = await (await p.$('[data-sp="ecpu"]')).boundingBox(); const [bx0, by0] = await scr(20, 30);
  await p.mouse.move(src.x + 30, src.y + 20); await p.mouse.down(); await p.mouse.move(bx0, by0, { steps: 12 }); await p.mouse.up();
  await p.fill('#libSearch', '');
  await p.click('[data-act="mixadd"]');
  bed = (await items())[0];
  ok(bed.mix && bed.mix.length === 3, 'drag onto the bed adds the plant; bed holds: ' + (bed.mix || []).map((m) => m.sp).join(', '));
  await p.fill('[data-mixw="0"]', '60'); await p.press('[data-mixw="0"]', 'Tab');
  await p.click('[data-mixw="0"]'); await p.keyboard.type('50'); await p.click('[data-mixw="1"]'); await p.waitForTimeout(80); await p.keyboard.type('30'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); bed = (await items())[0];
  ok(bed.mix[1].w === 30 && bed.mix.reduce((q, m) => q + m.w, 0) === 100 && await p.evaluate(() => document.querySelector('[data-tool="select"]').getAttribute('aria-pressed') === 'true'), 'two shares typed one after the other, a click from one to the next: ' + bed.mix.map((m) => m.w));
  await p.fill('[data-mixw="0"]', '60'); await p.press('[data-mixw="0"]', 'Tab'); await p.waitForTimeout(80);
  await p.selectOption('[data-mix="2"]', 'limu');
  bed = (await items())[0];
  ok(bed.mix[0].w === 60 && bed.mix[2].sp === 'limu', 'share and plant changed in the bed editor');
  /* a share typed, then a press on another thing on the plan: the share belongs to the bed that was selected */
  await p.click('[data-tool="bshrub"]'); await click(50, 25); await p.keyboard.press('Escape'); await click(20, 30); await p.click('[data-mixw="0"]'); await p.keyboard.type('70');
  { const [sx, sy] = await scr(50, 25); await p.mouse.move(sx, sy); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(120); }
  ok((await items())[0].mix[0].w === 70 && /spread/i.test(await p.textContent('#props')), 'a share typed, then a click on a shrub: the bed has the share, the shrub is selected: ' + (await items())[0].mix.map((m) => m.w));
  await p.keyboard.press('Delete'); await p.waitForTimeout(80); ok((await items()).length === 1, 'and Delete takes the shrub'); await click(20, 30);
  await p.click('[data-mixdel="1"]');
  ok((await items())[0].mix.length === 2, 'remove a plant from the bed');
  // 3. misshapen: make it freeform and drag a corner
  await p.click('[data-act="freeform"]');
  bed = (await items())[0];
  ok(bed.type === 'bedShape' && bed.pts.length === 4 && bed.mix.length === 2, 'freeform keeps the plants and gives 4 corners');
  const h0 = await p.$('[data-h="v1"]'); const bx = await h0.boundingBox();
  await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down();
  const [tx, ty] = await scr(bed.pts[1][0] + 6, bed.pts[1][1] - 5); await p.mouse.move(tx, ty, { steps: 6 }); await p.mouse.up();
  const moved = (await items())[0].pts[1];
  ok(Math.abs(moved[0] - (bed.pts[1][0] + 6)) < 1.1, 'drag a corner to reshape the bed');
  // 4. your own plants
  await p.keyboard.press('Escape');
  await p.click('#libAddPlant');
  await p.fill('#cpCn', 'Coral bells'); await p.fill('#cpBn', 'Heuchera villosa'); await p.selectOption('#cpT', 'perennial');
  await p.fill('#cpW', '1.5'); await p.fill('#cpH', '1.5'); await p.fill('#cpSpc', '1.25'); await p.check('[data-cpsun="S"]');
  await p.evaluate(() => { const c = document.getElementById('cpC'); c.value = '#7A2F4F'; });
  await p.click('#cpSave');
  let s = await st();
  const coral = s.customPlants && s.customPlants.find((c) => c.cn === 'Coral bells');
  ok(coral && coral.t === 'perennial' && coral.c === '#7a2f4f', 'add your own perennial');
  ok(await p.isVisible(`[data-sp="${coral.id}"] .yours`), 'library marks it YOURS');
  await p.click('#libAddPlant');
  await p.fill('#cpCn', 'Pawpaw'); await p.fill('#cpBn', 'Asimina triloba'); await p.selectOption('#cpT', 'dtree'); await p.fill('#cpW', '20'); await p.fill('#cpH', '25');
  await p.click('#cpSave');
  s = await st();
  const pawpaw = s.customPlants.find((c) => c.cn === 'Pawpaw');
  // plant the pawpaw, and add coral bells to the bed
  await p.click(`[data-sp="${pawpaw.id}"]`); await click(60, 25); await p.keyboard.press('Escape');
  const tree = (await items()).find((i) => i.sp === pawpaw.id);
  ok(tree && tree.type === 'dtree' && tree.r === 10, 'your own tree is planted at its 20 ft spread');
  await click(18, 30);
  await p.hover(`[data-sp="${coral.id}"]`); await p.click('#libInfo [data-lib-act="bed"]');
  bed = (await items()).find((i) => i.type === 'bedShape');
  ok(bed.mix.some((m) => m.sp === coral.id), 'your own plant goes into the selected bed');
  // clicking a plant with a tree selected starts planting; it does not swap the selected tree
  await click(60, 25);
  await p.click('[data-sp="acsa"]');
  ok((await items()).find((i) => i.id === tree.id).sp === pawpaw.id && await p.evaluate(() => document.querySelector('[data-tool="dtree"]').getAttribute('aria-pressed') === 'true'), 'clicking a plant starts planting and leaves the selected tree alone');
  // 4b. a double click plants one tree, not two on one spot; the search takes the spellings people use
  const n4 = (await items()).length; { const [x, y] = await scr(60, 45); await p.mouse.dblclick(x, y); await p.waitForTimeout(500); } ok((await items()).length === n4 + 1, 'a double click on the plan plants one tree');
  await p.mouse.click(...await scr(60, 45)); await p.waitForTimeout(60); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Escape'); ok((await items()).length === n4, 'a later click on the same spot counts again (both undone)');
  await p.click('#zFit'); await p.waitForTimeout(150); await p.click('[data-tool="dshrub"]'); { const [x, y] = await scr(55, 92), [x2] = await scr(57, 92); for (let i = 0; i < 6; i++) { await p.mouse.click(x + i * (x2 - x), y); await p.waitForTimeout(150); } ok((await items()).length === n4 + 6, `six quick clicks 2 ft apart plant six shrubs, at ${(x2 - x).toFixed(1)} px each (${(await items()).length - n4})`); }
  await p.keyboard.press('Escape'); for (let i = 0; i < 6; i++) await p.keyboard.press('Control+z'); await p.waitForTimeout(60); ok((await items()).length === n4, 'all six undone');
  const finds = async (t) => { await p.click('#libTitle, .lib h2').catch(() => 0); await p.click('#libSearch'); await p.keyboard.type(t); await p.waitForTimeout(80); return p.$$eval('#libList [data-sp] .pn b', (l) => l.map((e) => e.textContent)); };
  for (const [t, want] of [['crepe myrtle', 'Crape myrtle'], ['crapemyrtle', 'Crape myrtle'], ['black eyed susan', 'Black-eyed Susan'], ['giant green', "Arborvitae 'Green Giant'"], ['quercus', 'Willow oak'], ['azaleas', 'Encore azalea'], ['knock out roses', 'Knock Out rose'], ['tomatoes', 'Tomato'], ['blueberries', 'Rabbiteye blueberry'], ['peas', 'English pea'], ['peach', 'Peach']]) { const l = await finds(t); ok(l.includes(want) && l.length < 5, `“${t}” finds ${want}, and typing replaced the search before (${l.length})`); }
  await p.fill('#libSearch', '');
  // 5. draw a misshapen bed directly
  await p.keyboard.press('Escape'); await p.click('[data-tool="annual"]'); await p.click('#optCtx [data-drawbed]');
  ok(await p.evaluate(() => document.querySelector('[data-tool="bedShape"]').getAttribute('aria-pressed') === 'true'), '"Draw any shape" switches to the draw-a-bed tool');
  for (const [x, y] of [[40, 85], [52, 84], [56, 92], [47, 97], [41, 93]]) { await click(x, y); await p.waitForTimeout(420); }
  await p.keyboard.press('Enter');
  const drawn = (await items()).find((i) => i.type === 'bedShape' && i.pts.length === 5);
  ok(!!drawn, 'draw a five-sided bed');
  // 6. schedule lists every plant, including your own
  await p.click('[data-pane="pSched"]');
  const sched = await p.textContent('#sched');
  ok(/Coral bells/.test(sched) && /Pawpaw/.test(sched) && /Black-eyed Susan/.test(sched) && /Liriope/.test(sched), 'schedule lists mixed and custom plants');
  await p.click('#zFit'); await p.click('[data-pane="pLayers"]'); await p.click('label:has(#tTypes)'); await p.click('[data-pane="pObjects"]');
  await p.screenshot({ path: D + 'beds-ui.png' });
  // 6a. plant tags: one for each plant and bed, above everything, none on top of another; a click on a tag picks its plant
  const tags = () => p.evaluate(() => { const l = [...document.querySelectorAll('#gTags > [data-id]')], box = l.map((e) => { const r = e.querySelector('rect'); return ['x', 'y', 'width', 'height'].map((k) => +r.getAttribute(k)); }); let on = 0; box.forEach((a, i) => box.slice(0, i).forEach((b) => { if (Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 0.02 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 0.02) on++; })); return { ids: l.map((e) => e.getAttribute('data-id')), text: l.map((e) => [...e.querySelectorAll('text')].map((t) => t.textContent)), on }; });
  const tg = await tags(), all0 = await items(), planted = all0.filter((i) => !i.hidden && ['perennial', 'annual', 'groundcover', 'bedShape', 'dtree', 'etree', 'bshrub', 'dshrub'].includes(i.type) && (i.type !== 'bedShape' || i.sp || (i.mix || []).length));
  ok(planted.length > 2 && planted.every((i) => tg.ids.includes(i.id)) && tg.ids.length === planted.length, `every plant and planted bed has its tag (${tg.ids.length} of ${planted.length})`);
  ok(tg.on === 0, 'no tag covers another');
  ok(all0.filter((i) => (i.mix || []).length > 1).every((i) => tg.text[tg.ids.indexOf(i.id)].join(' · ').split(' · ').length === i.mix.length), 'a mixed bed names all of its plants');
  const t0 = await p.evaluate(() => { const g = document.querySelector('#gTags > [data-id]'), r = g.getBoundingClientRect(); return [g.getAttribute('data-id'), (r.left + r.right) / 2, (r.top + r.bottom) / 2]; });
  await p.keyboard.press('Escape'); await p.mouse.click(t0[1], t0[2]); await p.waitForTimeout(120);
  ok(await p.evaluate(() => document.querySelectorAll('#gOver [data-h]').length > 0) && await p.locator('#props .props-h').count() > 0, 'a click on a tag selects its plant or bed');
  // 6a2. the name of a bed lies above the plants in it, and a click on it takes the bed
  await p.keyboard.press('Escape'); await p.click('[data-pane="pLayers"]'); await p.click('label:has(#tTypes)'); await p.click('[data-pane="pObjects"]');
  const named = all0.find((i) => i.type === 'bedShape' && i.pts.length === 5), mid = [named.pts.reduce((s, q) => s + q[0], 0) / 5, named.pts.reduce((s, q) => s + q[1], 0) / 5];
  await click(named.pts[0][0] + 1.2, named.pts[0][1] + 1.2); await p.fill('#props [data-f="label"]', 'Butterfly bed'); await p.keyboard.press('Tab'); await p.keyboard.press('Escape');
  await p.click('[data-tool="bshrub"]'); await click(mid[0], mid[1]); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  const word = () => p.evaluate((id) => { const t = document.querySelector(`#gWords [data-id="${id}"] text`), r = t && t.getBoundingClientRect(), x = r && (r.left + r.right) / 2, y = r && (r.top + r.bottom) / 2, top = r && document.elementFromPoint(x, y); return t ? { text: t.textContent, over: top === t, x, y, n: document.querySelectorAll(`#plan [data-id="${id}"] text`).length } : null; }, named.id);
  let wd = await word(); ok(wd && wd.text === 'Butterfly bed' && wd.over && wd.n === 1, 'the name of a bed lies above a shrub planted on that spot: ' + JSON.stringify(wd));
  await p.mouse.click(wd.x, wd.y); await p.waitForTimeout(100); ok(await p.inputValue('#props [data-f="label"]').catch(() => '') === 'Butterfly bed', 'a click on the name takes the bed');
  await p.check('#props [data-f="locked"]'); await p.waitForTimeout(80); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(wd.x, wd.y); await p.waitForTimeout(100); ok(/shrub/i.test(await p.textContent('#props .props-h').catch(() => '')), 'the name of a locked bed lets the click through to the shrub under it: ' + await p.textContent('#props').then((t) => t.slice(0, 40)));
  await p.keyboard.press('Escape'); await p.evaluate((id) => document.querySelector(`#objList [data-obj="${id}"] [data-olock], #objList [data-obj="${id}"] [data-lock]`)?.click(), named.id); await p.waitForTimeout(80);
  /* notes and text above the names, on the plan and on the sheet */
  const under = async (id) => p.evaluate((k) => { const t = document.querySelector(`#gNotes [data-id="${k}"] text`), r = t && t.getBoundingClientRect(), q = r && document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!q && q.closest('[data-id]').dataset.id === k; }, id);
  const n6 = (await items()).map((i) => i.id); await p.click('[data-libtab="build"]'); await p.click('[data-el="dim"]'); await p.waitForTimeout(100); { const at = [(wd.x), (wd.y)]; await p.mouse.click(at[0] - 60, at[1]); await p.waitForTimeout(400); await p.mouse.click(at[0] + 60, at[1]); await p.waitForTimeout(400); } await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  const dm = (await items()).find((i) => !n6.includes(i.id)); ok(dm && dm.type === 'dim' && await under(dm.id), 'a dimension across the bed lies above its name'); for (let i = 0; dm && i < 4 && (await items()).some((q) => q.id === dm.id); i++) { await p.keyboard.press('Control+z'); await p.waitForTimeout(60); } await p.click('[data-libtab="plants"]');
  await p.keyboard.press('Escape');

  // 6b. stacking: a raised bed placed in the middle of a flower bed, brought to the front
  await p.keyboard.press('Escape');
  const newest = async (before) => (await items()).find((i) => !before.includes(i.id));
  let ids0 = (await items()).map((i) => i.id);
  await p.click('[data-tool="annual"]'); await p.click('#optCtx [data-prefform="rect"]'); await click(60, 80);
  const raised = await newest(ids0);
  await p.selectOption('#optCtx [data-setedge]', 'wood');
  ok((await items()).find((i) => i.id === raised.id).edge === 'wood', 'raised wood edge from the top bar');
  ids0 = (await items()).map((i) => i.id);
  await p.click('[data-tool="perennial"]'); await p.click('#optCtx [data-prefform="oval"]'); await click(60, 80);
  const big = await newest(ids0);
  await p.fill('[data-f="w"]', '24'); await p.press('[data-f="w"]', 'Tab'); await p.fill('[data-f="h"]', '14'); await p.press('[data-f="h"]', 'Tab'); await p.waitForTimeout(600);
  let order = (await items()).map((i) => i.id);
  ok(order.indexOf(big.id) > order.indexOf(raised.id), 'the newer flower bed starts on top of the raised bed');
  // pick the raised bed in the Layers list and bring it forward
  await p.click(`[data-obj="${raised.id}"]`); await p.click('[data-act="fwd"]');
  order = (await items()).map((i) => i.id);
  ok(order.indexOf(raised.id) > order.indexOf(big.id), 'Bring forward puts the raised bed over the flower bed');
  await p.keyboard.press('Control+['); order = (await items()).map((i) => i.id);
  ok(order.indexOf(raised.id) < order.indexOf(big.id), 'Ctrl+[ sends it back under');
  // drag it above the flower bed in the Layers list
  const from = await (await p.$(`[data-obj="${raised.id}"]`)).boundingBox(), to = await (await p.$(`[data-obj="${big.id}"]`)).boundingBox();
  await p.mouse.move(from.x + 40, from.y + from.height / 2); await p.mouse.down();
  await p.mouse.move(to.x + 40, to.y + 4, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(200);
  order = (await items()).map((i) => i.id);
  ok(order.indexOf(raised.id) > order.indexOf(big.id), 'drag in the Layers list restacks it on top');
  await p.click('[data-pane="pSched"]');
  ok(/Raised bed wall, wood timbers/.test(await p.textContent('#sched')), 'takeoff lists the raised bed wall');
  await p.click('#zFit'); await p.screenshot({ path: D + 'raised-ui.png' });
  // 6c. a plant of your own with an and-sign, down to its key: the sheet still comes out with the tags on
  await p.keyboard.press('Escape'); await p.click('#libAddPlant'); const light = await p.evaluate(() => [...document.querySelectorAll('#dlgBody [data-cpsun], #cpNoFl')].map((e) => { const r = e.getBoundingClientRect(), l = e.closest('label').getBoundingClientRect(); return r.width < 20 && l.height < 32; }));
  ok(light.length === 4 && light.every(Boolean), 'the window for an own plant shows Full sun, Part shade, Shade and No flowers as small boxes with their words beside them');
  await p.fill('#cpCn', 'Salt & pepper'); await p.fill('#cpBn', '& Sons'); await p.selectOption('#cpT', 'dshrub');
  for (const q of await p.$$('[data-cpsun]')) if (await q.isChecked()) await q.uncheck(); await p.click('#cpSave'); await p.waitForTimeout(80); ok(/light/.test(await p.textContent('#toast')) && !((await st()).customPlants || []).some((c) => c.cn === 'Salt & pepper'), 'without any light it is not saved, and the window says why: ' + await p.textContent('#toast')); await p.check('[data-cpsun="P"]'); await p.click('#cpSave');
  const amp = (await st()).customPlants.find((c) => c.cn === 'Salt & pepper'); await p.click(`[data-sp="${amp.id}"]`); await click(66, 96); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.click('[data-pane="pLayers"]'); if (!(await p.isChecked('#tTypes'))) await p.click('label:has(#tTypes)'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => [...document.querySelectorAll('#gTags text')].some((t) => t.textContent.includes('&'))), 'its key has the and-sign');
  await p.click('#bExport'); await p.waitForTimeout(200);
  const [amps] = await Promise.all([p.waitForEvent('download', { timeout: 40000 }).catch(() => null), p.click('[data-fmt="png"]')]); ok(!!amps, 'and the sheet is saved'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.click('[data-pane="pObjects"]');

  // 7. save and reopen: custom plants and mixed beds come back
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]);
  const jp = D + 'beds.json'; await dl.saveAs(jp);
  await p.click('#bClear'); await p.click('#bClearYes');
  await p.click('#bOpen'); await p.setInputFiles('#fileIn', jp); await p.waitForTimeout(300);
  s = await st();
  ok(s.customPlants.length === 3 && s.items.find((i) => i.type === 'bedShape' && i.mix && i.mix.some((m) => m.sp === coral.id)), 'save and reopen keeps your plants and mixed beds');
  await p.click('#bExport'); await p.waitForTimeout(400);
  const [dp] = await Promise.all([p.waitForEvent('download'), p.click('[data-fmt="png"]')]); await dp.saveAs(D + 'beds-sheet.png');
  ok(fs.statSync(D + 'beds-sheet.png').size > 50000, 'export with mixed beds');
  ok(errs.length === 0, 'no console errors ' + errs.join(' | '));
  await b.close();
})();
