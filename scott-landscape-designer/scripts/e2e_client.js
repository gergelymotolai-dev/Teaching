/* End-to-end check of the editable client checklist.
 *   node scripts/e2e_client.js [output-dir] */
const { chromium } = require('./launch');
const path = require('path'), fs = require('fs');
const D = (process.argv[2] || path.resolve(__dirname, '../test-output')) + '/';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, m) => { if (!c) process.exitCode = 1; console.log((c ? '[client] ok: ' : '[client] FAIL: ') + m); };
  await p.goto('file://' + path.resolve(__dirname, '../dist/verdant-studio.html')); await p.waitForTimeout(500);
  const wants = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')))).wants;
  await p.click('[data-pane="pWants"]');
  ok((await p.$$('[data-want]')).length === 7, 'Scott lab starts with the seven wishes from the brief');
  // add
  await p.fill('#wantNew', 'Apple trees for the husband'); await p.press('#wantNew', 'Enter');
  let w = await wants();
  ok(w.length === 8 && w[7].t === 'Apple trees for the husband', 'add a wish with Enter');
  // edit by double-click
  await p.dblclick('[data-wedit="0"]'); await p.fill('#wantEdit', 'Wide sidewalk to the front door'); await p.press('#wantEdit', 'Enter');
  w = await wants();
  ok(w[0].t === 'Wide sidewalk to the front door', 'edit a wish by double-clicking it');
  // Esc cancels an edit
  await p.dblclick('[data-wedit="1"]'); await p.fill('#wantEdit', 'nope'); await p.press('#wantEdit', 'Escape');
  ok((await wants())[1].t === 'Recreation area', 'Esc cancels an edit');
  // reorder: move the new last wish up
  await p.hover('.want:nth-child(8)'); await p.click('[data-wact="up"][data-wi="7"]');
  w = await wants();
  ok(w[6].t === 'Apple trees for the husband', 'move a wish up');
  // remove
  await p.hover('.want:nth-child(2)'); await p.click('[data-wact="del"][data-wi="1"]');
  w = await wants();
  ok(w.length === 7 && !w.some((x) => x.t === 'Recreation area'), 'remove a wish');
  // check off, and the design check uses the edited list
  await p.check('[data-want="0"]');
  await p.click('[data-pane="pCheck"]'); await p.click('#bCheck');
  const txt = await p.textContent('#issues');
  ok(/Apple trees for the husband/.test(txt) && !/Wide sidewalk/.test(txt) && !/Recreation area/.test(txt), 'design check follows the edited list');
  ok(/\d\/7/.test(await p.textContent('#wantsBadge')), 'badge counts the edited list: ' + await p.textContent('#wantsBadge'));
  // undo brings a removed wish back
  await p.keyboard.press('Escape'); await p.click('.canvas', { position: { x: 5, y: 5 } });
  await p.click('#bUndo'); await p.click('#bUndo');
  ok((await wants()).some((x) => x.t === 'Recreation area'), 'undo restores a removed wish');
  // reset to the brief's list, keeping what was checked
  await p.click('[data-pane="pWants"]'); await p.click('#wantReset');
  w = await wants();
  ok(w.length === 7 && w[1].t === 'Recreation area', 'reset to the Scott family list');
  // a click as slow as a person's still counts when it leaves a wish that is being typed: the list is drawn again only afterwards
  const slow = async (sel) => { const r = await p.locator(sel).first().boundingBox(); await p.mouse.move(r.x + Math.min(r.width / 2, 30), r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(120); };
  await p.dblclick('[data-wedit="0"]'); await p.fill('#wantEdit', 'Typed, then a tick'); await slow('[data-want="3"]');
  w = await wants(); ok(w[0].t === 'Typed, then a tick' && w[3].d, 'a wish typed, then another one ticked: both count');
  await p.dblclick('[data-wedit="0"]'); await p.fill('#wantEdit', 'Typed, then Edit'); await p.hover('.want:nth-child(3)'); await slow('[data-wact="edit"][data-wi="2"]');
  ok((await wants())[0].t === 'Typed, then Edit' && await p.inputValue('#wantEdit') === w[2].t, 'a wish typed, then on to edit another one'); await p.press('#wantEdit', 'Escape');
  await p.dblclick('[data-wedit="0"]'); await p.fill('#wantEdit', 'Typed, then a new one'); await slow('#wantNew'); await p.keyboard.type('A swing'); await p.hover('.want:nth-child(2)'); await slow('[data-wact="down"][data-wi="1"]');
  ok((await wants())[0].t === 'Typed, then a new one' && await p.inputValue('#wantNew') === 'A swing', 'letters typed next go to the new wish, and stay there when the list changes'); await slow('#wantAdd');
  w = await wants(); ok(w.length === 8 && w[7].t === 'A swing' && await p.inputValue('#wantNew') === '', 'Add takes it');
  await p.dblclick('[data-wedit="4"]'); await p.fill('#wantEdit', 'Typed, then Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(80); await p.keyboard.press('Space'); await p.waitForTimeout(80);
  { const v = await wants(); ok(v[4].t === 'Typed, then Tab' && v[5].d !== w[5].d, 'with Tab the cursor goes on to the next wish, and Space ticks it'); }
  // an older design file with the fixed seven checkboxes still opens
  const old = D + 'old-format.json';
  fs.writeFileSync(old, JSON.stringify({ version: 1, meta: { name: 'Old' }, checklist: [true, false, true, false, false, false, false], items: [] }));
  await p.click('#bOpen'); await p.setInputFiles('#fileIn', old); await p.waitForTimeout(300);
  w = await wants();
  ok(w.length === 7 && w[0].d && !w[1].d && w[2].d, 'older files keep their checked wishes');
  ok(errs.length === 0, 'no console errors ' + errs.join(' | '));
  await b.close();
})();
