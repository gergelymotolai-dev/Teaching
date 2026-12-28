/* End-to-end check of the tutorial: it opens on the first start only, every step points at a part that shows and checks
 * off what was tried, the card stays off the plan, Back / Skip / Clear, Help → Tutorial, the keyboard, small screens.
 * node scripts/e2e_tutorial.js [outdir] */
const path = require('path');
const { chromium } = require('./launch');
const APP = 'file://' + path.resolve(__dirname, '../dist/verdant-studio.html');
const OUT = process.argv[2];
let bad = 0;
const ok = (c, m) => { console.log(`[tutorial] ${c ? 'ok' : 'FAIL'}: ${m}`); if (!c) { bad++; process.exitCode = 1; } };
const errs = [], reqs = [];

async function open(b, w, h, more) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: h }, offline: true, tour: true }, more)), p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) reqs.push(r.url()); });
  p.st = () => p.evaluate(() => JSON.parse(localStorage.getItem('scottDesign.v1')));
  p.at = (x, y) => p.evaluate(([a, c]) => { const m = document.getElementById('plan').getScreenCTM(); return [m.a * a + m.e, m.d * c + m.f]; }, [x, y]);
  /* what the card says and where it is, and where the outlines are */
  p.tour = () => p.evaluate(() => {
    const c = document.querySelector('.tourcard');
    if (!c) return null;
    const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; }, t = c.querySelector('.tourtry');
    return { at: document.getElementById('tourAt').textContent, h: c.querySelector('h2').textContent, text: c.querySelector('.tourtext').textContent, done: !!t && t.classList.contains('done'), tri: t && t.textContent,
      card: box(c), over: c.scrollHeight - c.clientHeight, plan: box(document.querySelector('.canvas')), rings: [...document.querySelectorAll('.tourdim > g rect')].map(box),
      buttons: [...c.querySelectorAll('.tournav button')].filter((q) => !q.hidden).map((q) => q.textContent), focus: document.activeElement.dataset.tour || '' };
  });
  p.go = async (what) => { await p[more && more.hasTouch ? 'tap' : 'click'](`.tournav [data-tour="${what || 'next'}"]`); await p.waitForTimeout(60); return p.tour(); };
  p.done = async () => { for (let i = 0; i < 20; i++) { const t = await p.tour(); if (t && t.done) return t; await p.waitForTimeout(60); } return p.tour(); };
  await p.goto(APP, { timeout: 30000 }); await p.waitForTimeout(400);
  return p;
}
const inside = (q, w, h) => q.x >= 0 && q.y >= 0 && q.r <= w + 0.5 && q.b <= h + 0.5;
const offPlan = (t) => Math.min(t.card.r, t.plan.r) - Math.max(t.card.x, t.plan.x) < 16;

/* the whole tutorial with everything tried, on a computer */
async function desk(b) {
  const p = await open(b, 1440, 900);
  let t = await p.tour();
  ok(t && t.h === 'Welcome to Verdant Studio' && /Scott Residence/.test(t.text) && t.buttons.join() === 'Skip tutorial,Start', 'the tutorial opens by itself on the first start');
  ok(t.focus === 'next' && await p.getAttribute('.tourcard', 'aria-labelledby') === 'tourT', 'the keyboard starts on its Start button');
  await p.keyboard.press('Enter'); t = await p.tour();
  ok(t.at === 'Step 1 of 8' && t.focus === 'next', 'Enter starts it and the keyboard stays on Next');
  if (OUT) await p.screenshot({ path: OUT + '/tutorial-1.png' });
  await p.selectOption('#optCtx [data-bgpick]', { index: 1 }); t = await p.done();
  ok(t.done && /^Done:/.test(t.tri) && (await p.st()).items[0].bg, 'step 1: a yard background is checked off');

  t = await p.go();
  ok(t.at === 'Step 2 of 8' && t.focus === '' && !t.done, 'after a mouse click the keyboard goes back to the plan');
  await p.click('#libList [data-sp="ceca"]'); await p.mouse.click(...await p.at(18, 26)); t = await p.done();
  ok(t.done && (await p.st()).items.some((i) => i.type === 'dtree'), 'step 2: a planted tree is checked off');
  if (OUT) await p.screenshot({ path: OUT + '/tutorial-2.png' });
  await p.keyboard.press('Escape');
  ok(await p.getAttribute('[data-tool="select"]', 'aria-pressed') === 'true' && !!(await p.tour()), 'Esc stops planting and leaves the tutorial open');

  t = await p.go();
  ok(await p.getAttribute('[data-libtab="living"]', 'aria-selected') === 'true' && t.rings.length === 1, 'step 3 opens the furniture in the library');
  await p.click('[data-el="sofa"]'); await p.mouse.click(...await p.at(60, 24)); t = await p.done();
  ok(t.done, 'step 3: a placed sofa is checked off');

  t = await p.go();
  ok(!t.done && t.rings.length === 2 && !/practice/.test(t.text), 'step 4 outlines the arrow tool and Undo');
  const [x, y] = await p.at(60, 24); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 40, y + 25, { steps: 4 }); await p.mouse.up(); t = await p.done();
  ok(t.done && (await p.st()).items.find((i) => i.type === 'sofa').x < 58, 'step 4: a moved sofa is checked off');

  t = await p.go();
  ok(await p.locator('#props [data-f="w"]').count() === 1 && !t.done, 'step 5 shows the properties of something on the plan');
  await p.fill('#props [data-f="w"]', '9'); await p.keyboard.press('Tab'); t = await p.done();
  ok(t.done, 'step 5: a changed size is checked off');

  t = await p.go();
  const c = [(t.plan.x + t.plan.r) / 2, (t.plan.y + t.plan.b) / 2];
  await p.mouse.move(...c); for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -240); await p.waitForTimeout(350);
  ok(!(await p.tour()).done, 'step 6 waits for the way back to the whole plan');
  await p.keyboard.down(' '); await p.mouse.down(); await p.mouse.move(c[0] + 30, c[1] + 10, { steps: 3 }); await p.mouse.up(); await p.keyboard.up(' ');
  ok((await p.tour()).at === 'Step 6 of 8', 'holding Space to pan does not press the tutorial\'s buttons');
  await p.click('#zFit'); t = await p.done();
  ok(t.done, 'step 6: zooming in and showing the whole plan is checked off');

  await p.go(); await p.click('#bCheck'); t = await p.done();
  ok(t.done && await p.locator('#issues li').count() > 0, 'step 7: the design check is checked off');
  t = await p.go();
  ok(t.at === 'Step 8 of 8' && t.rings.length === 2 && !t.tri, 'step 8 outlines Save and Export');
  t = await p.go('back');
  ok(t.at === 'Step 7 of 8' && t.done, 'Back keeps what was checked off');
  await p.go(); t = await p.go();
  ok(t.h === 'You are ready to design' && t.buttons.join() === 'Clear what I tried,Back,Keep it', 'the end offers to keep or clear what was tried');
  if (OUT) await p.screenshot({ path: OUT + '/tutorial-end.png' });
  await p.fill('#fName', 'Ada'); await p.click('[data-tour="clear"]'); await p.waitForTimeout(100);
  let s = await p.st();
  ok(s.items.length === 0 && s.meta.name === 'Ada' && !(await p.tour()), 'clearing takes back the tries and nothing else');
  ok(await p.getAttribute('[data-libtab="plants"]', 'aria-selected') === 'true' && await p.isVisible('#clientList') && await p.locator('.touring').count() === 0, 'the panels are back as they were');
  await p.click('#bUndo'); s = await p.st();
  ok(s.items.length === 3, 'Undo brings the tries back');

  await p.reload(); await p.waitForTimeout(300);
  ok(!(await p.tour()), 'it does not open again on the next start');
  await p.click('[data-menu="4"]'); await p.click('[data-m="tour"]'); t = await p.tour();
  ok(t && t.at === 'Tutorial' && /Scott Residence/.test(t.text), 'Help → Tutorial opens it again');
  for (let i = 0; i < 9; i++) t = await p.go();
  ok(t.buttons.join() === 'Back,Start designing', 'with nothing tried the end just closes');
  await p.go(); ok(!(await p.tour()) && (await p.st()).items.length === 3, 'and leaves the design alone');
  await p.context().close();
}

/* skipping, the practice tree, a design of one's own, and the keyboard only */
async function more(b) {
  const p = await open(b, 1280, 720);
  await p.keyboard.press('Escape');
  ok(!(await p.tour()), 'Esc closes the welcome');
  await p.reload(); await p.waitForTimeout(300); ok(!(await p.tour()), 'a skipped tutorial stays closed');
  await p.click('#libClose');
  await p.click('[data-menu="4"]'); await p.click('[data-m="tour"]');
  let t, fits = true, off = true, seen = true;
  for (let i = 1; i <= 8; i++) { t = await p.go(); await p.waitForTimeout(30); if (!inside(t.card, 1280, 720) || t.over > 1) fits = false; if (!offPlan(t)) off = false; if (!t.rings.length || t.rings.some((r) => !inside(r, 1280, 720))) seen = false; if (i === 4) break; }
  ok(/practice/.test(t.text), 'an empty plan gets a tree to practice on');
  await p.click('[data-tour="tree"]'); let s = await p.st(); const tree = s.items[0];
  ok(s.items.length === 1 && tree.x > tree.r && tree.x < 82 - tree.r && tree.y > tree.r - 0.1 && tree.y + tree.r < 54, 'it stands in the yard, clear of the house: ' + [tree.x, tree.y, tree.r].join(' '));
  t = await p.tour(); ok(!t.done && !/practice/.test(t.text), 'and is not yet checked off');
  const [x, y] = await p.at(tree.x, tree.y); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 30, y, { steps: 3 }); await p.mouse.up();
  ok((await p.done()).done, 'moving it is');
  for (let i = 5; i <= 8; i++) { t = await p.go(); await p.waitForTimeout(30); if (!inside(t.card, 1280, 720) || t.over > 1) fits = false; if (!offPlan(t)) off = false; if (!t.rings.length || t.rings.some((r) => !inside(r, 1280, 720))) seen = false; }
  ok(fits, 'every card fits a 1280 × 720 screen'); ok(off, 'and stays off the plan'); ok(seen, 'and every step outlines something that shows');
  await p.go('skip');
  ok(!(await p.tour()) && await p.isHidden('#lib') && (await p.st()).items.length === 1, 'skipping half way keeps the plan and puts the library back');

  /* a first start that goes straight to a project of one's own: the card steps aside and leaves the new plan free */
  const f = await open(b, 1440, 760); await f.click('#bNew'); await f.click('[data-new="pro"]'); await f.click('#pjNext'); await f.click('#pjNext'); await f.click('#pjNext'); await f.click('#pjNext'); await f.waitForTimeout(700);
  let own = await f.tour(); ok(own && own.h === 'Your design is open' && !/Scott/.test(own.text) && offPlan(own) && !own.rings.length, 'after a new project the welcome speaks of that one and does not cover it');
  own = await f.go(); ok(own.at === 'Step 1 of 8' && offPlan(own), 'and the steps start from there'); await f.context().close();
  await p.click('#bNew'); await p.click('[data-new="custom"]'); await p.fill('#nfName', '<i>Elm</i> & Oak'); await p.click('#nfCreate'); await p.waitForTimeout(200);
  await p.keyboard.press('Escape'); await p.click('[data-menu="4"]'); await p.click('[data-m="tour"]'); t = await p.tour();
  ok(t.text.includes('You have <i>Elm</i> & Oak open'), 'the welcome names the design that is open');
  for (let i = 0; i < 10 && await p.tour(); i++) await p.keyboard.press('Enter');
  ok(!(await p.tour()), 'the whole tutorial works with Enter alone');
  await p.context().close();
}

/* a phone: the card is a sheet at the bottom and the library makes room for the plan */
async function phone(b, w, h) {
  const p = await open(b, w, h, { hasTouch: true, isMobile: true });
  let t = await p.tour(), fits = true, seen = true;
  const look = () => { if (!inside(t.card, w, h) || t.card.b - t.card.y > h * 0.53) fits = false; if (!t.rings.length || t.rings.some((r) => r.y < 0 || r.y > t.card.y - 20)) seen = false; };
  look(); t = await p.go(); look(); t = await p.go(); look();
  ok(/^Tap/.test(t.text.replace(t.h, '')), `${w} px: the words fit a touch screen`);
  const rows = await p.evaluate((y) => [...document.querySelectorAll('#libList .plant')].filter((r) => { const q = r.getBoundingClientRect(), l = document.getElementById('libList').getBoundingClientRect(); return q.top >= l.top && q.bottom <= Math.min(l.bottom, y); }).length, t.card.y);
  ok(rows >= 2, `${w} px: plants to pick show above the card (${rows})`);
  if (OUT) await p.screenshot({ path: `${OUT}/tutorial-${w}.png` });
  await p.tap('#libList [data-sp="acru"]'); await p.waitForTimeout(350); t = await p.tour();
  ok(await p.isHidden('#lib') && t.rings[0] && t.rings[0].y < t.card.y - 100, `${w} px: picking a plant closes the library and points at the plan`);
  const q = await p.at(20, 22); ok(q[1] > 0 && q[1] < t.card.y, `${w} px: the back yard shows above the card`);
  await p.touchscreen.tap(...q); t = await p.done(); ok(t.done, `${w} px: the planted tree is checked off`);
  for (let i = 3; i <= 8; i++) { t = await p.go(); await p.waitForTimeout(300); t = await p.tour(); look(); if (i > 3 && await p.isVisible('#lib')) fits = false; }
  ok(fits, `${w} px: every card fits`); ok(seen, `${w} px: every step shows what it is about`);
  t = await p.go(); await p.tap('[data-tour="clear"]'); await p.waitForTimeout(100);
  ok(!(await p.tour()) && !(await p.st()).items.length && await p.isHidden('#lib'), `${w} px: cleared and closed`);
  await p.context().close();
}

(async () => {
  const b = await chromium.launch();
  await Promise.all([desk(b), more(b), phone(b, 390, 844), phone(b, 768, 1024)]);
  ok(!reqs.length, 'no network requests'); ok(!errs.length, 'no console errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (bad) console.log(bad + ' failed');
})().catch((e) => { console.error('[tutorial] FAIL:', e); process.exit(1); });
