/* End-to-end check of the professional tools: dimensions and callouts, irrigation, low-voltage lighting and the
 * night view, seasons and growth stages, the sun and shade study, the cost estimate with proposal PDF and CSV,
 * and repeat / flip / group.
 *   node scripts/e2e_studio.js [output-dir] */
const { chromium } = require('./launch');
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const FILE = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
(async () => {
  const b = await chromium.launch();
  const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[studio] ok: ' : '[studio] FAIL: ') + m); };
  {   // the extra dock tab fits on a laptop screen, and the page still loads on a phone
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, offline: true })).newPage();
    await p.goto(FILE); await p.waitForTimeout(400);
    ok(await p.evaluate(() => [...document.querySelectorAll('aside.dock .tabs')].every((t) => t.scrollWidth <= t.clientWidth + 1)), 'at 1280×720 the dock tabs (with Cost) fit their rows');
    ok(await p.evaluate(() => { const rail = document.getElementById('rail').getBoundingClientRect(); return [...document.querySelectorAll('#rail .tool')].every((t) => t.getBoundingClientRect().bottom <= rail.bottom); }), 'at 1280×720 every tool on the rail is still visible');
    await p.context().close();
    const errs = [];
    const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, offline: true, hasTouch: true, isMobile: true })).newPage();
    m.on('pageerror', (e) => errs.push(String(e)));
    await m.goto(FILE); await m.waitForTimeout(500);
    ok(await m.locator('#vmSeason').count() === 1 && await m.locator('#cost').count() === 1 && !errs.length, 'phone layout loads with the new panels and no errors ' + errs.join(' | '));
    await m.context().close();
  }
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, offline: true, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) reqs.push(r.url()); });
  await p.goto(FILE); await p.waitForTimeout(500);
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), vb = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - vb[0]) / vb[2] * r.width, r.top + (y - vb[1]) / vb[3] * r.height]; }, [x, y]);
  const click = async (x, y) => { const [a, c] = await scr(x, y); await p.mouse.click(a, c); await p.waitForTimeout(400); };
  const dbl = async (x, y) => { const [a, c] = await scr(x, y); await p.mouse.dblclick(a, c); await p.waitForTimeout(400); };
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  const items = async () => (await saved()).items;
  const ofType = async (t) => (await items()).filter((i) => i.type === t);
  const esc = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(120); };
  const design = () => p.evaluate(() => document.getElementById('gDesign').innerHTML + document.getElementById('gNotes').innerHTML);
  const menu = async (i, id) => { await p.click(`[data-menu="${i}"]`); await p.click(`.menu.open [data-m="${id}"]`); await p.waitForTimeout(300); };
  const issues = async () => { await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(250); return p.textContent('#issues'); };

  // a small design to work on
  await p.click('[data-libtab="build"]'); await p.click('[data-el="lawnfill"]'); await p.waitForTimeout(400);
  await p.click('#rail [data-tool="dtree"]'); await click(14, 22); await esc();
  await p.click('#rail [data-tool="dshrub"]'); await click(40, 90); await click(58, 90); await esc();
  await p.click('#rail [data-tool="perennial"]'); await click(66, 82); await esc();

  // ---------------------------------------------------------------- dimensions and callouts
  const libCats = await p.$$eval('#libList .libcat', (els) => els.map((e) => e.textContent));
  ok(libCats.includes('Dimensions and notes') && libCats.includes('Irrigation'), 'Build tab has Dimensions and notes, and Irrigation');
  await p.click('[data-el="dim"]'); await click(34, 44); await click(59, 44);
  let dims = await ofType('dim');
  ok(dims.length === 1 && dims[0].pts.length === 2 && dims[0].pts[0][0] === 34 && dims[0].pts[1][0] === 59, 'a dimension takes two clicks and snaps to the house corners');
  ok((await design()).includes('25′'), 'the dimension reads 25′ off the plan');
  await click(14, 53); await click(34, 53);
  dims = await ofType('dim');
  ok(dims.length === 2 && (await design()).includes('20′'), 'the dimension tool stays on for a run of dimensions');
  await esc(); await esc();
  await p.click('[data-el="callout"]'); await click(14, 22); await click(27, 8);
  let co = (await ofType('callout'))[0];
  ok(co && co.text === '1 – Red maple', 'a callout names what its arrow points at: ' + (co && co.text));
  ok(await p.evaluate(() => { const el = document.querySelector('#props [data-f="text"]'); return !!el && document.activeElement === el; }), 'the callout text is ready to type over');
  await p.fill('#props [data-f="text"]', 'Shade for the patio'); await p.waitForTimeout(700);
  co = (await ofType('callout'))[0];
  ok(co.text === 'Shade for the patio' && (await design()).includes('Shade for the patio'), 'typing changes the callout on the plan');
  ok(await p.locator('#props [data-f="label"]').count() === 0, 'notes have no separate label field');
  await esc(); await esc();
  let out = await issues();
  ok(!/Dimension|Callout/.test(out), 'the design check ignores dimensions and notes');

  // ---------------------------------------------------------------- irrigation
  await p.click('[data-libtab="build"]');
  await p.click('[data-el="spray-half"]'); await click(46, 100); await click(70, 100); await esc();
  let heads = await ofType('spray');
  ok(heads.length === 2 && heads.every((h) => h.arc === 180 && h.r === 12), 'half-circle spray heads place one after another');
  out = await issues();
  ok(/sprinkler heads use about/.test(out) && /zone valve/.test(out), 'the check asks for a zone valve for the heads');
  ok(!/Spray head[^.]*outside the property line/.test(out), 'a head near the lot line is fine even though its spray crosses it');
  await p.click('[data-el="valve"]'); await click(36, 84); await esc();
  await p.click('[data-el="pipe-main"]'); await click(36, 84); await dbl(36, 96);
  await p.click('[data-el="pipe-lat"]'); await click(36, 96); await click(46, 100); await dbl(70, 100);
  await p.click('[data-el="drip"]'); await click(60, 78); await click(72, 78); await click(72, 86); await dbl(60, 86);
  await esc(); await esc();
  const pipes = await ofType('pipe');
  ok(pipes.length === 2 && pipes.filter((q) => q.main).length === 1 && (await ofType('drip')).length === 1 && (await ofType('valve')).length === 1, 'main line, lateral, drip zone and valve are on the plan');
  out = await issues();
  ok(!/sprinkler heads use about/.test(out), 'with a valve the irrigation tip goes away');
  await click(46, 100);
  ok(await p.locator('#props [data-f="arc"]').count() === 1 && await p.locator('#props [data-f="throw"]').count() === 1, 'a selected head shows pattern, direction and throw');
  await p.selectOption('#props [data-f="arc"]', '90'); await p.selectOption('#props [data-f="dir"]', '45');
  await p.fill('#props [data-f="throw"]', '15'); await p.waitForTimeout(700);
  heads = await ofType('spray');
  ok(heads.some((h) => h.arc === 90 && h.dir === 45 && h.r === 15), 'pattern, direction and throw can be changed');
  await esc();

  // ---------------------------------------------------------------- lighting and the night view
  await p.click('[data-libtab="living"]'); await p.waitForTimeout(200);
  ok((await p.$$eval('#libList .libcat', (els) => els.map((e) => e.textContent))).includes('Landscape lighting, low voltage'), 'Outdoor tab has low-voltage landscape lighting');
  await p.click('[data-el="plight"]'); await click(48, 84); await click(55, 92); await click(48, 100); await esc();
  await p.click('[data-el="spot"]'); await click(20, 30); await esc();
  out = await issues();
  ok(/need a low-voltage transformer/.test(out), 'fixtures without a transformer get a tip');
  await p.click('[data-el="xfmr"]'); await click(35, 81); await esc();
  await p.click('[data-el="wire"]'); await click(35, 81); await click(48, 84); await dbl(55, 92);
  await esc(); await esc();
  out = await issues();
  ok(!/need a low-voltage transformer/.test(out), 'with a transformer the lighting tip goes away');
  await click(35, 81);
  ok(/add up to 14 W/.test(await p.textContent('#props')), 'the transformer adds up the fixture watts (3 path lights and a spotlight = 14 W)');
  await p.selectOption('#props [data-f="cap"]', '150'); await p.waitForTimeout(300);
  ok((await ofType('xfmr'))[0].cap === 150, 'the transformer size can be picked');
  await esc();
  await p.click('[data-pane="pLayers"]'); await p.waitForTimeout(150);
  await p.check('#vmNight'); await p.waitForTimeout(400);
  let night = await p.evaluate(() => document.getElementById('gNight').innerHTML);
  ok(night.includes('nt-mask') && (night.match(/url\(#nt-hole\)/g) || []).length === 7, 'night view: a dark wash with a pool of light for each fixture and the porch lights');
  await p.screenshot({ path: D + 'studio-night.png' });
  await p.click('#styleSeg [data-style="color"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.getElementById('gNight').innerHTML) === '', 'the night wash is only drawn in the Rendered style');
  await p.click('#styleSeg [data-style="render"]'); await p.waitForTimeout(300);
  await p.uncheck('#vmNight'); await p.waitForTimeout(300);

  // ---------------------------------------------------------------- seasons and growth
  const summer = await design();
  await p.selectOption('#vmSeason', 'wi'); await p.waitForTimeout(500);
  const winter = await design();
  ok(winter !== summer && winter.includes('#5E4C3A') && winter.includes('#CDB47C'), 'winter: bare branches on the maple and a dormant bermudagrass lawn');
  await p.screenshot({ path: D + 'studio-winter.png' });
  await p.selectOption('#vmSeason', 'fa'); await p.waitForTimeout(400);
  const fall = await design();
  ok(fall !== summer && fall !== winter, 'fall draws differently from summer and winter');
  await p.selectOption('#vmSeason', ''); await p.waitForTimeout(400);
  ok(await design() === summer, 'back to "as designed" restores the plan exactly');
  const tree = (await ofType('dtree'))[0];
  await p.selectOption('#vmGrow', 'p'); await p.waitForTimeout(400);
  const young = await design();
  ok(young !== summer && young.includes(`<circle r="${tree.r}" fill="none"`), 'at planting: plants are drawn small inside a ring at their mature spread');
  ok((await ofType('dtree'))[0].r === tree.r, 'growth stages change the picture, not the design');
  await p.selectOption('#vmGrow', ''); await p.waitForTimeout(300);

  // ---------------------------------------------------------------- sun and shade study
  ok(summer.includes('ld-soft'), 'normally plants carry their fixed drawing shadow');
  await p.check('#vmSun'); await p.waitForTimeout(500);
  let sun = await p.evaluate(() => document.getElementById('gSun').innerHTML);
  ok(sun.includes('sun-mask') && !(await design()).includes('url(#ld-soft)'), 'sun study: real shadows replace the fixed ones');
  ok(/Sun \d+° above the horizon, in the south-west/.test(await p.textContent('#vmSunNote')), 'June 21 at 2 pm: the note gives the sun height and direction: ' + (await p.textContent('#vmSunNote')).slice(0, 50));
  await p.screenshot({ path: D + 'studio-sun.png' });
  const setHr = async (h) => { await p.evaluate((h) => { const el = document.getElementById('vmHr'); el.value = h; el.dispatchEvent(new Event('input', { bubbles: true })); }, h); await p.waitForTimeout(200); };
  await setHr(9);
  const sun9 = await p.evaluate(() => document.getElementById('gSun').innerHTML);
  ok(sun9 !== sun && /9:00 am/.test(await p.textContent('#vmHrText')), 'dragging the time slider moves the shadows');
  await setHr(6);
  ok(/sun is down/.test(await p.textContent('#vmSunNote')) && await p.evaluate(() => document.getElementById('gSun').innerHTML) === '', 'before sunrise there are no shadows');
  await setHr(14);
  await p.selectOption('#vmDay', 'dec'); await p.waitForTimeout(400);
  const sunDec = await p.evaluate(() => document.getElementById('gSun').innerHTML);
  ok(sunDec !== sun && sunDec.length > 100, 'December 21 casts different (longer) shadows');
  await p.selectOption('#vmDay', 'jun'); await p.waitForTimeout(300);
  await p.check('#vmMap'); await p.waitForTimeout(900);
  const shares = await p.$$eval('.sunkey b', (els) => els.map((e) => parseInt(e.textContent, 10)));
  ok(shares.length === 3 && Math.abs(shares[0] + shares[1] + shares[2] - 100) <= 2 && shares[0] > 40 && shares[1] > 0, 'sun map: share of the yard in full sun, part shade and shade: ' + shares.join(' / ') + ' %');
  ok((await p.evaluate(() => document.getElementById('gSun').innerHTML)).includes('#FFD84A'), 'the sun map is drawn over the yard');
  await p.screenshot({ path: D + 'studio-sunmap.png' });
  await p.uncheck('#vmMap'); await p.uncheck('#vmSun'); await p.waitForTimeout(400);
  ok(await design() === summer && await p.evaluate(() => document.getElementById('gSun').innerHTML) === '', 'turning the sun study off restores the plan');
  const vp = p.viewportSize(); await p.setViewportSize({ width: 1280, height: 620 }); await p.waitForTimeout(200);
  for (const [m, id] of [['vsun', 'vmSun'], ['vseason', 'vmSeason']]) {
    await p.evaluate(() => { document.getElementById('pLayers').scrollTop = 9999; }); await p.click('[data-menu="2"]'); await p.click(`.menu.open [data-m="${m}"]`); await p.waitForTimeout(250);
    ok(await p.evaluate((i) => { const e = document.getElementById(i), r = e.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return t === e || e.contains(t); }, id), `on a small laptop screen the View menu brings its setting into view (${id})`);
  }
  await p.uncheck('#vmSun'); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  for (const [m, id] of [['vsun', 'vmSun'], ['vseason', 'vmSeason']]) {
    await p.evaluate(() => scrollTo(0, 0)); await p.click('[data-menu="2"]'); await p.click(`.menu.open [data-m="${m}"]`); await p.waitForTimeout(250);
    ok(await p.evaluate((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, id), `and on a phone, where the settings stand below the plan (${id})`);
  }
  await p.evaluate(() => scrollTo(0, 0)); if (await p.isChecked('#vmSun')) await p.uncheck('#vmSun'); await p.evaluate(() => scrollTo(0, 0)); await p.setViewportSize(vp); await p.waitForTimeout(400);

  // ---------------------------------------------------------------- plan layers
  const count = () => p.evaluate(() => document.querySelectorAll('#gDesign > [data-id], #gNotes > [data-id]').length);
  const all = await count();
  await p.uncheck('#vmIrr'); await p.waitForTimeout(300);
  ok(await count() === all - 6, 'Irrigation layer off hides the heads, pipes, valve and drip zone');
  await p.uncheck('#vmDims'); await p.uncheck('#vmLtg'); await p.waitForTimeout(300);
  ok(await count() === all - 6 - 3 - 6, 'Dimensions and Lighting layers hide their items too');
  await p.click('[data-libtab="build"]'); await p.click('[data-el="dim"]'); await p.waitForTimeout(300);
  ok(await p.isChecked('#vmDims') && await count() === all - 12, 'picking the dimension tool turns its layer back on');
  await esc();
  await p.check('#vmIrr'); await p.check('#vmLtg'); await p.waitForTimeout(300);
  ok(await count() === all, 'all layers back on');

  // ---------------------------------------------------------------- cost estimate, proposal and spreadsheet
  await p.click('[data-pane="pCost"]'); await p.waitForTimeout(300);
  const costText = await p.textContent('#cost');
  ok(/Red maple/.test(costText) && /Pop-up spray heads/.test(costText) && /Path light/.test(costText) && /Estimated total/.test(costText), 'the Cost tab prices plants, irrigation and lighting');
  const total = async () => parseFloat((await p.textContent('#cost tr.tot td.n')).replace(/[$,]/g, ''));
  const t0 = await total();
  ok(await p.inputValue('#cost [data-price="p:acru"]') === '285' && t0 > 1000, 'starting prices are filled in (red maple $285), total ' + t0);
  await p.fill('#cost [data-price="p:acru"]', '400'); await p.press('#cost [data-price="p:acru"]', 'Tab'); await p.waitForTimeout(400);
  let s = await saved();
  const t1 = await total();
  ok(s.prices && s.prices['p:acru'] === 400 && Math.abs(t1 - t0 - 115 * 1.59) < 0.02, 'typing a price saves it with the design and updates the total (+$115 with labor and tax)');
  await p.fill('#cost [data-est="labor"]', '40'); await p.press('#cost [data-est="labor"]', 'Tab'); await p.waitForTimeout(400);
  s = await saved();
  ok(s.est.labor === 40 && await total() < t1, 'the labor percentage can be changed');
  /* a column of prices in one go: after a number the next field can be clicked, or reached with Tab, and what is typed goes there, not to the tools */
  const each = p.locator('#cost [data-price]'), N0 = (await items()).length, was3 = await Promise.all([0, 1, 2].map((i) => each.nth(i).inputValue()));
  await each.nth(0).click(); await p.keyboard.type('41'); await each.nth(1).click(); await p.waitForTimeout(80); await p.keyboard.type('15'); await p.keyboard.press('Tab'); await p.waitForTimeout(80); await p.keyboard.type('7.5'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(80); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(80);
  const got3 = await Promise.all([0, 1, 2].map((i) => each.nth(i).inputValue())), keys3 = await Promise.all([0, 1, 2].map((i) => each.nth(i).getAttribute('data-price'))); s = await saved();
  ok(got3[0] === '41' && got3[1] === '15' && +got3[2] > 8 && keys3.every((k, i) => String(s.prices[k]) === got3[i]), 'three prices typed one after the other, by click, by Tab, by the arrow keys: ' + got3);
  ok((await items()).length === N0 && await p.evaluate(() => document.querySelector('[data-tool="select"]').getAttribute('aria-pressed') === 'true'), 'and the digits picked no tool');
  await each.nth(0).click(); await p.keyboard.type('42'); const [csv1] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('[data-cost="csv"]')]); ok(!!csv1, 'a button right after a number works at the first click');
  await each.nth(0).click(); await p.keyboard.type('43'); await p.click('#bUndo'); await p.waitForTimeout(120); ok(await each.nth(0).inputValue() === '42', 'Undo right after a number takes that number back');
  for (let i = 0; i < 3; i++) { await each.nth(i).fill(was3[i]); await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
  const [dp] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-cost="pdf"]')]);
  await dp.saveAs(D + 'studio-proposal.pdf');
  ok(/-proposal\.pdf$/.test(dp.suggestedFilename()) && fs.readFileSync(D + 'studio-proposal.pdf').subarray(0, 5).toString() === '%PDF-' && fs.statSync(D + 'studio-proposal.pdf').size > 30000, 'the proposal saves as a PDF, offline');
  const [dc] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-cost="csv"]')]);
  await dc.saveAs(D + 'studio-estimate.csv');
  const csv = fs.readFileSync(D + 'studio-estimate.csv', 'utf8');
  ok(/"Red maple","2 in\. caliper, B&B","1","ea","400","400"/.test(csv) && /"Estimated total"/.test(csv), 'the spreadsheet (CSV) has the priced rows and the total');
  await p.click('[data-cost="reset"]'); await p.waitForTimeout(300);
  ok(await p.inputValue('#cost [data-price="p:acru"]') === '285', 'Reset puts the starting prices back');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(400);
  ok((await saved()).prices['p:acru'] === 400, 'a price change can be undone and redone like any edit');

  // ---------------------------------------------------------------- export with a presentation mode on
  await p.click('[data-pane="pLayers"]'); await p.selectOption('#vmSeason', 'fa'); await p.waitForTimeout(300);
  await p.click('#bExport'); await p.waitForTimeout(300);
  const [dpng] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-fmt="png"]')]);
  await dpng.saveAs(D + 'studio-sheet-fall.png');
  ok(fs.statSync(D + 'studio-sheet-fall.png').size > 50000, 'the sheet exports in the fall view');
  await esc(); await p.selectOption('#vmSeason', ''); await p.waitForTimeout(300);

  // ---------------------------------------------------------------- repeat, flip, group
  await esc(); await click(40, 90);
  ok(/Oakleaf hydrangea/.test(await p.textContent('#props')), 'a shrub is selected');
  await menu(3, 'repeat');
  ok(await p.inputValue('#rpSx') === '6', 'Repeat suggests the plant spacing (6 ft)');
  await p.fill('#rpN', '3'); await p.fill('#rpSx', '5'); await p.fill('#rpM', '2'); await p.fill('#rpSy', '5'); await p.fill('#rpA', '0');
  await p.click('#rpGo'); await p.waitForTimeout(400);
  let shrubs = await ofType('dshrub');
  const at = (x, y) => shrubs.some((q) => q.x === x && q.y === y);
  ok(shrubs.length === 7 && at(45, 90) && at(50, 90) && at(40, 95) && at(45, 95) && at(50, 95), 'Repeat 3 × 2 at 5 ft makes five evenly spaced copies');
  ok(/6 items selected/.test(await p.textContent('#props')), 'the original and its copies stay selected');
  await p.keyboard.press('Control+g'); await p.waitForTimeout(300);
  shrubs = await ofType('dshrub');
  ok(shrubs.filter((q) => q.grp).length === 6 && new Set(shrubs.filter((q) => q.grp).map((q) => q.grp)).size === 1, 'Ctrl+G groups the six shrubs');
  await esc(); await click(58, 90);
  ok(!/items selected/.test(await p.textContent('#props')), 'the shrub outside the group selects alone');
  await esc(); await click(50, 95);
  ok(/6 items selected/.test(await p.textContent('#props')), 'clicking one member selects the whole group');
  await menu(3, 'fliph'); await p.waitForTimeout(300);
  shrubs = await ofType('dshrub');
  ok(shrubs.filter((q) => q.grp).length === 6 && [40, 45, 50].every((x) => shrubs.filter((q) => q.grp && q.x === x).length === 2), 'flipping a symmetric group left to right keeps its footprint');
  await p.keyboard.press('Control+d'); await p.waitForTimeout(400);
  shrubs = await ofType('dshrub');
  ok(shrubs.length === 13 && new Set(shrubs.filter((q) => q.grp).map((q) => q.grp)).size === 2, 'a duplicated group is its own group');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(300);
  await esc(); await click(50, 95);
  await p.keyboard.press('Control+Shift+G'); await p.waitForTimeout(300);
  ok((await ofType('dshrub')).every((q) => !q.grp), 'Ctrl+Shift+G ungroups');
  await esc();
  // flip moves an aimed head's pattern with it
  await click(70, 100);
  await p.selectOption('#props [data-f="dir"]', '90'); await p.waitForTimeout(200);
  await menu(3, 'fliph');
  ok((await ofType('spray')).some((h) => h.dir === 270), 'flipping a head left to right turns its pattern from right to left');
  await esc();

  // ---------------------------------------------------------------- saved and reopened
  const before = await saved();
  await p.reload(); await p.waitForTimeout(700);
  await click(58, 90); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(900);
  const after = await saved();
  const strip = (st) => JSON.stringify(st.items.map((i) => [i.type, i.x, i.y, i.r, i.pts, i.arc, i.dir, i.cap, i.main, i.text, i.size, i.w, i.h]));
  ok(strip(after) === strip(before) && after.prices['p:acru'] === 400 && after.est.labor === 40, 'everything survives closing and reopening: notes, heads, fixtures, prices');
  ok(after.items.find((i) => i.type === 'steplight') === undefined && after.items.filter((i) => i.type === 'plight').every((i) => i.w === 1), 'fixture sizes are kept');
  await esc();
  await p.screenshot({ path: D + 'studio-plan.png' });

  ok(reqs.length === 0, `no network requests (${reqs.length})`);
  ok(errs.length === 0, 'no console errors ' + errs.join(' | '));
  await b.close();
})();
