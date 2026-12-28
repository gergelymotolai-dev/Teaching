/* does copying the settings of each card by hand, in the real window, give exactly the yard shown on the card? */
const { Stage } = require('./stage.js'), { SHOW, ALL, ids } = require('./boards.js');
const sel = (k, v) => async (p) => { await p.selectOption(`[data-pj="${k}"]`, v); }, num = (q, v) => async (p) => { await p.click(q); await p.keyboard.press('Control+a'); await p.keyboard.type(String(v), { delay: 30 }); }, tile = (k) => async (p) => { await p.click(`#pjPane [data-tile="${k}"]`); }, north = (d) => async (p) => { await p.click(`#pjPane [data-nq="${d}"]`); };
const DO = [[[], [], []],
  [[north(270)], [], [sel('fence', 'back')]],
  [[num('[data-lot="w"]', 55), num('[data-lot="d"]', 100)], [num('[data-house="w"]', 30), num('[data-house="d"]', 34), sel('cars', '1')], []],
  [[tile('corner')], [tile('L')], [sel('fwalk', 'street')]],
  [[tile('cul')], [tile('U')], [sel('fence', 'back')]],
  [[num('[data-lot="w"]', 130), num('[data-lot="d"]', 175), north(180)], [tile('H'), sel('garage', 'br')], [sel('fwalk', 'street')]],
  [[num('[data-lot="w"]', 170), num('[data-lot="d"]', 100), sel('street', 'top')], [tile('T')], []],
  [[num('[data-lot="w"]', 120), num('[data-lot="d"]', 140)], [sel('garage', 'none'), num('[data-pj="rot"]', 15)], []]];
(async () => {
  const S = await Stage.start('byhand', { dpr: 1 }), p = S.p, list = `(st) => st.items.map((i) => [i.type, i.sp || '', i.sl || '', Math.round((i.x || 0) * 10), Math.round((i.y || 0) * 10), Math.round((i.r || i.w || 0) * 10), i.rot || 0, JSON.stringify(i.pts || '')].join('|')).join('\\n')`;
  for (let i = 0; i < 8; i++) {
    await p.click('#bNew'); await p.click('[data-new="pro"]'); await p.fill('[data-pj="name"]', 'Yard ' + (i + 1)); await p.click('#pjNext');
    for (let k = 0; k < 3; k++) { for (const f of DO[i][k]) { await f(p); await p.waitForTimeout(150); } if (k < 2) await p.click('#pjNext'); }
    for (const q of ALL) await p.click(`#pjPane .tile:has([data-starter="${q}"])`);
    await p.waitForTimeout(700); const notes = await p.$$eval('#pjNotes li', (l) => l.map((e) => e.textContent)), facts = await p.textContent('#pjFacts');
    await p.click('#pjNext'); await p.waitForTimeout(400);
    const by = await S.ev_(`() => (${list})(state)`), card = await S.ev_(`(f) => { const B = buildProject(f, true); applyStarters(B.st, ${JSON.stringify(ALL)}, { style: 'classic', ids: f.ids + 's' }); return (${list})(B.st); }`, Object.assign({}, SHOW[i], { ids: ids(i) }));
    const a = by.split('\n'), b = card.split('\n'), d = a.filter((q) => !b.includes(q)).length + b.filter((q) => !a.includes(q)).length; await p.click('[data-pane="pCheck"]'); await p.click('#bCheck'); const chk = await p.$$eval('#issues li, #issues .ok, #issues p', (l) => l.map((e) => e.textContent.trim().slice(0, 90)));
    console.log(`yard ${i + 1}: ${a.length} items by hand, ${b.length} on the card, ${d} different | ${facts} | ${notes.join(' / ') || 'no notes'} | check: ${chk.join(' / ')}`);
    if (d) console.log('   ', a.filter((q) => !b.includes(q)).slice(0, 4), b.filter((q) => !a.includes(q)).slice(0, 4));
  }
  console.log(S.errs); await S.b.close();
})().catch((e) => { console.error(e); process.exit(1); });
