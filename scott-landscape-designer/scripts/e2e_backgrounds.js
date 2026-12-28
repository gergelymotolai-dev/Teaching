/* End-to-end check of the yard background: one grass, flower bed or other surface under the whole yard, picked in the
 * top bar, the Build library or Properties. It stays at the bottom, follows the lot and never gets in the way.
 *   node scripts/e2e_backgrounds.js [output-dir] */
const { chromium } = require('./launch');
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
const FILE = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
(async () => {
  const b = await chromium.launch();
  const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[bg] ok: ' : '[bg] FAIL: ') + m); };
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(FILE); await p.waitForTimeout(500);
  // nothing repeats: slide a picture of the back yard over itself by one, two and three texture tiles each way; a repeat would match itself
  const repeats = (async () => {
    const bar = '#optCtx [data-bgpick]';
    const z = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, offline: true })).newPage(), calc = await b.newPage(); z.on('pageerror', (e) => errs.push(String(e)));
    await z.goto(FILE); await z.waitForTimeout(500);
    await z.addStyleTag({ content: '#toast{display:none!important}' });
    const like = async (tile) => {
      const clip = await z.evaluate(() => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number), X = (x) => r.left + (x - v[0]) / v[2] * r.width, Y = (y) => r.top + (y - v[1]) / v[3] * r.height; return { x: X(1), y: Y(1), width: X(81) - X(1), height: Y(41) - Y(1) }; });
      const png = (await z.screenshot({ clip })).toString('base64');
      return calc.evaluate(async ([png, tile]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, ft = W / 80, v = new Float32Array(W * H), k = 12;
        for (let i = 0; i < W * H; i++) v[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
        // take the slow tone changes (and the mowing stripes, which are meant to repeat) out: compare each point with the average around it, up and down
        const t = new Float32Array(W * H);
        for (let x = 0; x < W; x++) { let sum = 0, m = 0; for (let y = 0; y < k; y++) { sum += v[y * W + x]; m++; } for (let y = 0; y < H; y++) { t[y * W + x] = v[y * W + x] - sum / m; if (y + k < H) { sum += v[(y + k) * W + x]; m++; } if (y - k >= 0) { sum -= v[(y - k) * W + x]; m--; } } }
        let best = 0;
        for (let i = -3; i <= 3; i++) for (let j = 0; j <= 3; j++) {
          if (!j && i <= 0) continue;
          for (let ex = -1; ex <= 1; ex++) for (let ey = -1; ey <= 1; ey++) {
            const dx = Math.round(i * tile * ft) + ex, dy = Math.round(j * tile * ft) + ey; let ab = 0, aa = 0, bb = 0;
            for (let y = Math.max(0, -dy); y < H - Math.max(0, dy); y += 2) for (let x = Math.max(0, -dx); x < W - Math.max(0, dx); x += 2) { const a = t[y * W + x], b = t[(y + dy) * W + x + dx]; ab += a * b; aa += a * a; bb += b * b; }
            best = Math.max(best, ab / Math.sqrt(aa * bb));
          }
        }
        return Math.round(best * 100) / 100;
      }, [png, tile]);
    };
    const seen = [];
    for (const [v, tile] of [['mulch', 8], ['soil', 12], ['sand', 12], ['gravel', 6], ['flowers', 11], ['meadow', 12], ['cover', 9], ['woodland', 9], ['straw', 8], ['sp:zoja', 10]]) { await z.selectOption(bar, v); await z.waitForTimeout(150); seen.push([v, await like(tile)]); }
    ok(seen.every((q) => q[1] < 0.3), 'no background comes around again: likeness to itself one to three tiles away ' + seen.map((q) => q.join(' ')).join(', '));
    await z.evaluate(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M0,0H82V107H0Z'); p.setAttribute('fill', 'url(#ld-mulch)'); document.getElementById('gDesign').appendChild(p); });
    const plain = await like(8);
    ok(plain > 0.6, 'and that test does notice a plain repeated tile: ' + plain);
    const cuts = async (v, re) => { await z.selectOption(bar, v); await z.waitForTimeout(150); return z.evaluate((re) => { const f = new Set([...document.querySelectorAll('#gDesign [data-id] path')].map((x) => x.getAttribute('fill')).filter((x) => new RegExp(re).test(x))); return new Set([...f].map((x) => document.querySelector(x.slice(4, -1)).getAttribute('patternTransform'))).size; }, re); };
    ok(await cuts('mulch', '#ld-mulch-\\d') >= 7 && await cuts('flowers', '#gp-flowers-c\\d') >= 12, 'each patch takes the texture from its own place, at its own angle');
    // a lot of many acres: the broad light and dark of the lawn, whose tile covers 160 ft, must not come around either
    const acres = { version: 3, pid: 'acres', meta: { name: '', section: '', date: '' }, wants: [], items: [], site: { kind: 'custom', name: 'Acres', client: '', w: 1000, h: 1000, street: 'none', north: 0, streetName: '' } };
    await z.setInputFiles('#fileIn', { name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(acres)) }); await z.waitForTimeout(300);
    await z.selectOption(bar, 'sp:cyda'); await z.waitForTimeout(300);
    const broad = async () => {
      const clip = await z.evaluate(() => { const m = document.getElementById('plan').getScreenCTM(), X = (x) => m.a * x + m.e, Y = (y) => m.d * y + m.f; return { x: X(10), y: Y(10), width: X(990) - X(10), height: Y(900) - Y(10) }; }), png = (await z.screenshot({ clip })).toString('base64');
      return calc.evaluate(async (png) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode();
        const W = 245, H = Math.round(245 * im.height / im.width), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);   // 4 ft to a pixel
        const px = g.getImageData(0, 0, W, H).data, v = new Float32Array(W * H);
        for (let i = 0; i < W * H; i++) v[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
        for (let x = 0; x < W; x++) { let m = 0; for (let y = 0; y < H; y++) m += v[y * W + x] / H; for (let y = 0; y < H; y++) v[y * W + x] -= m; }   // the mowing stripes are meant to repeat
        let best = 0;
        for (const [dx, dy] of [[40, 0], [0, 40], [40, 40], [80, 0], [0, 80], [120, 0]]) { let ab = 0, aa = 0, bb = 0; for (let y = 0; y < H - dy; y++) for (let x = 0; x < W - dx; x++) { const a = v[y * W + x], b = v[(y + dy) * W + x + dx]; ab += a * b; aa += a * a; bb += b * b; } best = Math.max(best, ab / Math.sqrt(aa * bb)); }
        return Math.round(best * 100) / 100;
      }, png);
    };
    const own = await broad();
    await z.evaluate(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), q = p.cloneNode(); for (const [e, f] of [[p, '#69A83F'], [q, 'url(#ld-mottle)']]) { e.setAttribute('d', 'M0,0H1000V1000H0Z'); e.setAttribute('fill', f); document.getElementById('gDesign').appendChild(e); } });
    const tiled = await broad();
    ok(own < 0.3 && tiled > 0.6, `nor does the lawn of a 23-acre lot: likeness 160 ft away ${own} (a repeated tile: ${tiled})`);
  })();
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.getElementById('plan'), r = s.getBoundingClientRect(), vb = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - vb[0]) / vb[2] * r.width, r.top + (y - vb[1]) / vb[3] * r.height]; }, [x, y]);
  const click = async (x, y) => { const [a, c] = await scr(x, y); await p.mouse.click(a, c); await p.waitForTimeout(250); };
  const drag = async (q, r) => { const [a, c] = await scr(q[0], q[1]), [e, f] = await scr(r[0], r[1]); await p.mouse.move(a, c); await p.mouse.down(); await p.mouse.move((a + e) / 2, (c + f) / 2); await p.mouse.move(e, f); await p.mouse.up(); await p.waitForTimeout(250); };
  const items = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')))).items;
  const bar = '#optCtx [data-bgpick]', pick = async (v) => { await p.selectOption(bar, v); await p.waitForTimeout(250); };

  ok(await p.isVisible(bar) && await p.inputValue(bar) === '', 'the top bar offers a yard background; a new plan has none');
  await pick('sp:zoja');
  let I = await items();
  ok(I.length === 1 && I[0].type === 'lawnShape' && I[0].sp === 'zoja' && I[0].bg, 'picking a grass covers the yard with it');
  for (const v of ['mulch', 'flowers', 'cover', 'meadow', 'woodland', 'straw', 'soil', 'gravel', 'sand', 'pavers', 'concrete']) {
    await pick(v); I = await items();
    const drawn = await p.evaluate(() => { const g = document.querySelector('#gDesign [data-id]'); return g && g.querySelectorAll('path').length; });
    ok(I.length === 1 && I[0].type === 'ground' && I[0].finish === v && I[0].bg && drawn > 0, `${v} replaces the last background`);
  }
  // it stays out of the way
  await pick('mulch');
  await p.click('#rail [data-tool="dshrub"]'); await click(20, 20); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await drag([10, 10], [30, 30]);
  I = await items();
  ok(I.length === 2 && I[0].bg && I[0].pts[0][0] === 0 && /shrub/i.test(await p.textContent('#props')), 'dragging across it box-selects what is on top and does not move it');
  await click(70, 20);
  ok(/Yard background/.test(await p.textContent('#props')) && !(await p.$('#plan [data-h]')), 'clicking it selects it, with no drag handles');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600);
  ok((await items())[0].pts[0][0] === 0, 'arrow keys do not nudge it');
  await p.keyboard.press('Control+Shift+]'); await p.waitForTimeout(250);
  ok((await items())[0].bg, 'it cannot be brought in front of the plants');
  await p.selectOption('#props [data-f="bgpick"]', 'meadow'); await p.waitForTimeout(250);
  ok((await items())[0].finish === 'meadow', 'Properties can change it too');
  // materials, check, seasons, drafting, undo
  await p.keyboard.press('Escape');
  await p.click('[data-pane="pCost"]'); await p.waitForTimeout(200);
  ok(/Wildflower and native grass seed/.test(await p.textContent('#pCost')), 'the cost estimate prices the meadow');
  await pick('mulch'); ok(/Hardwood mulch/.test(await p.textContent('#pCost')), 'and the mulch for a flower bed');
  await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); await p.waitForTimeout(200);
  ok(!/Yard background/.test(await p.textContent('#issues')), 'the design check does not complain about it');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
  ok((await items())[0].finish === 'meadow', 'undo brings the last background back');
  await p.click('[data-pane="pLayers"]'); const m0 = await p.evaluate(() => document.querySelector('#gDesign [data-id]').innerHTML);
  await p.selectOption('#vmSeason', 'wi'); await p.waitForTimeout(400);
  ok(m0 !== await p.evaluate(() => document.querySelector('#gDesign [data-id]').innerHTML), 'the meadow changes with the season');
  await p.selectOption('#vmSeason', '');
  for (const st of ['color', 'bw', 'render']) { await p.click(`[data-style="${st}"]`); await p.waitForTimeout(250); await p.locator('.canvas').screenshot({ path: D + 'bg-' + st + '.png' }); }
  // library, reload, remove
  await p.click('[data-libtab="build"]'); await p.waitForTimeout(150); await p.click('[data-el="bg-gravel"]'); await p.waitForTimeout(250);
  ok((await items())[0].finish === 'gravel', 'the Build library has the same backgrounds');
  await p.reload(); await p.waitForTimeout(600);
  ok(await p.inputValue(bar) === 'gravel', 'it is still there after a reload');
  await click(70, 20); await p.click('#props [data-act="unbg"]'); await p.waitForTimeout(250);
  ok(!(await items())[0].bg && await p.locator('#plan [data-h]').count() >= 4, 'it can be turned into an ordinary shape with corner points');
  await p.keyboard.press('Control+z'); await p.waitForTimeout(200); await p.keyboard.press('Escape');
  await p.click('[data-el="bg-none"]'); await p.waitForTimeout(250);
  ok(!(await items()).some((i) => i.type === 'ground'), 'No background goes back to plain paper');
  // an own yard with a changed property line
  const own = { version: 3, meta: { name: '', section: '', date: '' }, site: { kind: 'custom', name: 'Test yard', client: '', w: 60, h: 80, street: 'bottom', north: 0 }, wants: [], items: [{ id: 'g', type: 'ground', finish: 'soil', bg: true, smooth: false, pts: [[0, 0], [10, 0], [10, 10]] }] };
  await p.evaluate((o) => localStorage.setItem('scottDesign.v1', JSON.stringify(o)), own);
  await p.evaluate(() => { window.onpagehide = null; });
  const q = await ctx.newPage(); q.on('pageerror', (e) => errs.push(String(e)));
  await q.addInitScript((o) => localStorage.setItem('scottDesign.v1', JSON.stringify(o)), own);
  await q.goto(FILE); await q.waitForTimeout(500);
  const box = await q.evaluate(() => { const r = document.querySelector('#gDesign [data-id="g"] path').getBBox(); return [r.width, r.height]; });
  ok(Math.round(box[0]) === 60 && Math.round(box[1]) === 80, 'in an own yard it always fills the property line');
  await repeats;
  ok(errs.length === 0, 'no console errors ' + errs.join(' | '));
  await b.close();
})();
