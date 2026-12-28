/* chapters.js: what happens on the screen in each chapter. node chapters.js start lot ...   (one after the other; several at once in separate calls)
 * 'check' goes on from 'change', 'show' from 'check', 'seven' and 'end' from 'show'. */
const { Stage, VO, V } = require('./stage.js'), B = require('./boards.js'), fs = require('fs');
const tile = (k) => `#pjPane .tile:has([data-starter="${k}"])`;
const C = {
  /* ------------------------------------------------------------------ 0 Eight yards */
  async intro(S) {
    S.hide(true, 0); const HEAD = 'How to make these yard designs', SUB = 'Verdant Studio tutorial';
    await B.grid(S, HEAD, SUB); await S.shot(4800);
    S.wait(0.7); S.say('01', 0.7); S.end(0.55);
    /* yard 1 builds itself up while the voice tells how */
    await B.build(S, 0); await S.shot(3800, 0.4); S.wait(0.35); S.say('02', 0.3);
    const v = VO['02'], t0 = S.line.t, step = 0.86; let t = t0 + v.caps[1].t0 + 0.75;
    for (let k = 1; k < 7; k++) { S.until(k === 1 ? t : t += k === 2 ? 1.0 : step); await B.build(S, k); await S.shot(k === 1 ? 900 : 500, 0.35); }
    S.end(1.0); S.until(t + 1.7);
    await B.grid(S, HEAD, SUB, [1, 2, 3, 4, 5, 6, 7]); await S.shot(1500, 0.4); S.wait(0.2); S.say('02b', 0.2);
    { const q = await B.cell(S, 0); await S.ring([q[0] - 1, q[1] + 1, q[2] + 2, q[3] + 32], { at: S.cue(1) - 0.05, d: 2.0 }); }   // the yard with its name
    S.until(S.cue(2) - 0.2); await B.grid(S, HEAD, SUB, [0]); await S.shot(900, 0.35);
    await S.done(1.3);
  },
  /* ------------------------------------------------------------------ 1 Start a project */
  async start(S) {
    const p = S.p; await p.waitForTimeout(900); await S.shot(); S.wait(0.6);
    S.say('03', 0.6); S.note('file', 1150, 730, { at: S.T + 0.2, d: 5.4 });
    await S.ring('[data-tour="skip"]', { at: S.cue(1) - 0.1, d: 1.2 }); await S.click('[data-tour="skip"]', { at: S.cue(1) + 0.75, wait: 500 });
    await S.cam('T', { at: S.cue(2) - 0.55, d: 0.6 }); await S.ring('#bNew', { at: S.cue(2) + 0.05, d: 1.6 }); await S.to('#bNew', { at: S.cue(2) + 0.5 }); await S.click('#bNew', { at: S.lineEnd + 0.35, wait: 400 });
    await S.cam('N'); S.note('lab', 46, 404, { at: S.T + 0.1, d: 6.3 }); S.wait(0.5);
    S.say('04', 0.4); await S.ring('[data-new="pro"]', { at: S.cue(1) - 0.05, d: 1.6 }); await S.to('[data-new="pro"]', { at: S.cue(1) + 0.9, off: [0.62, 0.93] }); { const q = await S.rect('[data-new="pro"] small'); await S.ring([q[0], q[1] + 3, q[2], q[3] - 6], { at: S.line.t + S.line.v.caps[1].t0 + 0.45, d: 2.2 }); }
    await S.click('[data-new="pro"]', { at: S.lineEnd + 0.45, wait: 60, off: [0.62, 0.93] }); S.n--; S.ev.pop();   // the picture is taken again below, with the ids all chapters share
    await S.ids(); S.last = ''; await S.shot(700); await S.cam('C'); S.wait(0.7);
    S.say('05', 0.6); await S.type('[data-pj="name"]', 'Garcia Residence', { at: S.cue(1) + 0.05, rest: 0.1, cps: 20 }); await S.type('[data-pj="client"]', 'Maria Garcia', { at: S.cue(2) + 0.05, rest: 0.1, cps: 20 }); await S.type('[data-pj="designer"]', 'Dana Reed', { at: S.cue(3) + 0.05, rest: 0.1, cps: 18 });
    await S.done(0.9);
  },
  /* ------------------------------------------------------------------ 2 The lot */
  async lot(S) {
    const p = S.p; S.pos = [860, 560]; await S.setup(0); await p.evaluate(() => document.activeElement.blur()); await S.cam('D'); await S.shot(700); S.wait(0.6);
    S.say('06', 0.6); await S.click('#pjNext', { at: S.cue(1) + 0.4, wait: 500 });
    await S.click('[data-tile="wedge"]', { at: S.cue(2) + 0.55, wait: 700 }); await S.click('[data-tile="cul"]', { at: S.cue(3) + 0.35, wait: 700 }); await S.click('[data-tile="rect"]', { at: S.cue(4) + 0.45, wait: 700 }); S.end(0.6);
    S.say('07', 0.7); await S.type('[data-lot="w"]', '95', { at: S.cue(1) + 0.15, rest: 0.1, cps: 7, after: 300 }); { const q = await S.small(47.5, -3.5); await S.ring([q[0] - 14, q[1] - 9, 28, 18], { d: 1.5 }); }
    await S.type('[data-lot="d"]', '130', { at: S.cue(2) + 0.35, rest: 0.1, cps: 7, after: 300 }); { const q = await S.small(97.4, 65); await S.ring([q[0] - 9, q[1] - 17, 18, 34], { d: 1.5 }); }
    S.end(0.7); S.wait(0.6); await S.blur();
    S.say('08', 0.5); await S.ring('#pjPane .field:has([data-pj="street"])', { at: S.cue(1) - 0.1, d: 1.5 }); await S.pick('[data-pj="street"]', 'bottom', { at: S.cue(1) + 0.3, rows: 5, look: 0.25, rest: 0.25 });
    await S.ring('#pjPane .northpick .seg', { at: S.cue(2) + 0.1, d: 2.0 }); await S.to('#pjPane [data-nq="0"]', { at: Math.max(S.T + 0.5, S.cue(2) + 0.6) }); S.note('small', 1180, 290, { at: S.cue(2) + 0.9, d: 3.6 });
    await S.done(1.5);
  },
  /* ------------------------------------------------------------------ 3 The house */
  async house(S) {
    const p = S.p; await S.setup(1); await p.waitForTimeout(500); S.pos = await S.spot('#pjNext'); await p.mouse.move(...S.pos); await p.evaluate(() => document.activeElement.blur()); await S.cam('D'); await S.shot(500); S.wait(0.6);
    S.say('09', 0.6); await S.click('#pjNext', { at: S.cue(1) + 0.3, wait: 500 });
    await S.ring('#pjPane .tiles', { at: S.cue(2) - 0.05, d: 1.4 }); await S.click('[data-tile="rect"]', { at: S.cue(2) + 0.75, wait: 300, keep: true });
    const around = async (...l) => { const R = []; for (const q of l) { const a = await S.rect(`#pjPane label:has(${q}), #pjPane .field:has(${q})`), b = await S.rect('#pjPane ' + q); R.push([a[0], a[1], a[0] + a[2], b[1] + b[3]]); } const x = Math.min(...R.map((r) => r[0])), y = Math.min(...R.map((r) => r[1])); return [x, y, Math.max(...R.map((r) => r[2])) - x, Math.max(...R.map((r) => r[3])) - y]; };   // the fields with their labels, no more
    await S.ring(await around('[data-house="w"]', '[data-house="d"]'), { at: S.cue(3) - 0.02, d: 1.3 }); await S.ring(await around('[data-pj="roof"]', '[data-pj="rcol"]', '[data-pj="floors"]'), { at: S.cue(4) - 0.02, d: 1.3 }); await S.ring(await around('[data-pj="garage"]', '[data-pj="cars"]'), { at: S.cue(5) - 0.02, d: 1.7 });
    S.end(0.9);
    S.say('10', 0.6); await S.ring(await S.smallRect(60, 105, 25, 32), { at: S.cue(1), d: 1.5, pad: 1 }); await S.ring(await S.smallRect(33, 104.5, 31, 7), { at: S.cue(2), d: 1.6, pad: 2 });
    await S.done(1.4);
  },
  /* ------------------------------------------------------------------ 4 The yard */
  async yard(S) {
    const p = S.p; await S.setup(2); await p.waitForTimeout(500); S.pos = await S.spot('#pjNext'); await p.mouse.move(...S.pos); await p.evaluate(() => document.activeElement.blur()); await S.cam('D'); await S.shot(500); S.wait(0.6);
    S.say('11', 0.6); await S.click('#pjNext', { at: S.cue(1) + 0.3, wait: 500 }); await S.to(tile('front'), { at: S.T + 1.15, off: [0.84, 0.3] }); await S.ring('#pjPane .tiles', { at: S.cue(2), d: 1.7 }); await S.ring('#pjPane .tiles', { at: S.cue(3) - 0.05, d: 1.3 }); S.end(0.2);
    const add = async (id, k, area, hold) => { S.say(id, 1.0); await S.to(tile(k), { at: S.line.t + 0.62, off: [0.84, 0.3] }); await S.click(tile(k), { at: S.cue(1) + 0.2, wait: 1700, off: [0.84, 0.3] }); await S.ring(await S.smallRect(...area), { at: S.T + 0.35, d: 1.7, pad: 1 }); S.end(hold); };
    await add('12', 'front', [1, 97.5, 93, 31.8], 1.0); await add('13', 'patio', [2.5, 25, 56.5, 50], 1.0); await add('14', 'kitchen', [66.5, 0.5, 28.5, 28.5], 0.9); await add('15', 'pollinator', [0, 2.2, 50, 32.8], 0.9); await add('16', 'privacy', [77, 26.5, 16, 45], 1.2);
    S.say('17', 0.9); await S.ring('#pjPane .seg:has([data-planting])', { at: S.line.t + 0.05, d: 1.7 }); await S.to('[data-planting="native"]', { at: S.line.t + 1.1 }); S.note('fit', 1069, 752, { at: S.cue(1) + 0.7, d: 5.4 });
    for (const [i, k] of [[1, 'native'], [2, 'easy'], [3, 'classic']]) { await S.to(`[data-planting="${k}"]`, { at: S.cue(i) + 0.15 }); await S.click(`[data-planting="${k}"]`, { at: S.cue(i) + 0.4, wait: 2300, x: 0.25 }); }
    S.end(1.0); S.say('18', 0.9); S.note('back', 440, 790, { at: S.line.t + 0.1, d: 3.0 }); await S.ring('#pjNext', { at: S.cue(1) - 0.05, d: 1.5 }); await S.to('#pjNext', { at: S.cue(1) + 0.75 });
    await S.click('#pjNext', { at: S.lineEnd + 0.4, wait: 1900 }); await S.cam('W'); S.wait(0.5); await S.to([905, 560], { hover: false });
    await S.done(3.4);
  },
  /* ------------------------------------------------------------------ 5 Make it your own */
  async change(S) {
    const p = S.p; await S.yard1(); S.pos = [845, 632]; await p.mouse.move(...S.pos); await S.shot(300); S.wait(0.6);
    S.say('19', 0.6); await S.to(await S.plan(38, 62), { at: S.cue(1) - 0.05 }); S.note('touch', 8, 806, { at: S.cue(1) + 0.2, d: 4.6 }); await S.wheel(-700, { at: S.cue(1) + 0.15, d: 1.5 });
    await S.ring('#zFit', { at: S.cue(2) - 0.05, d: 1.5 }); await S.to('#zFit', { at: S.cue(2) + 0.6 }); await S.click('#zFit', { at: S.cue(2) + 1.1, wait: 700 }); S.end(0.7);
    /* a plant and what the panel says */
    await S.cam('F', { d: 0.8, go: true }); S.say('20', 0.3); S.note('labempty', 884, 600, { at: S.line.t + 0.4, d: 6.4 }); await S.click(await S.plan(15.3, 40.7), { at: S.cue(1) + 0.35, wait: 500 }); await S.ring('#props .spcard, #props .plantcard, #props .card', { at: S.cue(2) + 0.1, d: 3.6 }); S.end(0.8);
    S.say('21', 0.8); await S.ring('#props .field:has([data-f="sp"])', { at: S.cue(1) - 0.05, d: 1.3 }); await S.pick('#props [data-f="sp"]', 'ceca', { at: S.cue(1) + 0.55, rows: 11, look: 0.6, rest: 0.5, wait: 900 }); S.end(1.0); S.wait(1.1);
    /* move a plant, reshape its bed */
    S.say('22', 0.7); { const a = await S.plan(85.4, 43.3), b = await S.plan(78.4, 44); await S.drag(a, b, { at: S.cue(1) + 0.1, d: 1.2 }); }
    await S.click(await S.plan(88.5, 43.5), { at: Math.max(S.T + 0.6, S.cue(2) + 0.25), wait: 450 });
    { const a = await S.plan(78.7, 42.5), b = await S.plan(70.2, 43.6); await S.drag(a, b, { at: Math.max(S.T + 0.6, S.cue(3)), d: 1.4 }); } S.wait(1.3); S.end(0.8); await S.key('Escape', { wait: 200 });
    /* add a tree: near the garage, on purpose; the next chapter finds it */
    await S.cam('G', { d: 0.8, go: true }); S.say('23', 0.3); await S.type('#libSearch', 'crape', { at: S.cue(1) + 0.1, rest: 0.1, cps: 9, after: 300 });
    await S.click('#libList [data-sp="lain"]', { at: Math.max(S.T + 0.5, S.cue(2) + 0.3), wait: 350, off: [0.6, 0.5] }); await S.click(await S.plan(72, 72.5), { at: S.cue(3) + 0.9, wait: 900 }); S.end(0.8);
    /* another one, and away again */
    const keyNote = (n, at) => S.note(n, Math.round(S.pos[0] * 1920 / 1072 + 46), Math.round(S.pos[1] * 1920 / 1072 - 20), { at, d: 1.5 });
    S.say('24', 0.8); await S.click(await S.plan(56, 40), { at: S.cue(1) + 0.45, wait: 900 }); keyNote('esc', S.cue(2) + 0.1); await S.key('Escape', { at: S.cue(2) + 0.45 });
    await S.to(await S.plan(58.5, 45), { at: S.line.t + S.line.v.caps[2].t0 + 0.3 }); await S.click(await S.plan(56, 40), { at: S.line.t + S.line.v.caps[2].t0 + 1.45, wait: 500 }); keyNote('del', S.cue(3) + 0.05); await S.key('Delete', { at: S.cue(3) + 0.4, wait: 700 });
    await S.ring('#bUndo', { at: S.cue(4) - 0.05, d: 1.7 }); await S.to('#bUndo', { at: S.cue(4) + 0.75, off: [0.53, 0.85] }); S.end(0.9);
    /* the other tabs of the library, as they open */
    await S.click([321, 155], { wait: 400 }); if (await p.inputValue('#libSearch')) throw new Error('the search is not cleared'); await S.blur(200); S.wait(0.3);
    const tab = async (t, at) => { await S.ring(`[data-libtab="${t}"]`, { at: at - 0.6, d: 1.0 }); await S.click(`[data-libtab="${t}"]`, { at, wait: 1100, off: [0.5, 0.95] }); };
    /* how far to turn the wheel until this group of the list stands at the top */
    const far = (name) => p.evaluate((t) => { const l = document.getElementById('libList'), h = [...l.querySelectorAll('.libcat')].find((e) => e.textContent.toLowerCase().startsWith(t)); return Math.round(h.nextElementSibling.getBoundingClientRect().top - h.offsetHeight - l.getBoundingClientRect().top); }, name);
    S.say('25', 0.5); await tab('build', S.cue(1) + 0.1); await S.to([190, 430], { d: 0.45, hover: false }); await S.wheel(await far('walls'), { at: S.T + 0.1, d: 0.9 }); await tab('living', S.cue(2) + 0.1); await tab('garden', S.cue(3) + 0.1); await S.to([190, 430], { d: 0.45, hover: false }); await S.wheel(await far('vegetable'), { at: S.T + 0.1, d: 0.5 }); S.end(1.4); S.wait(0.6);
    S.say('26', 0.6); S.note('nostart', 44, 805, { at: S.line.t + 0.2, d: 4.6 }); await S.click('[data-menu="3"]', { at: S.cue(1) + 0.35, wait: 300 }); await S.ring('.menu.open [data-m="starter"]', { at: S.cue(2) - 0.05, d: 1.5 }); await S.to('.menu.open [data-m="starter"]', { at: S.cue(2) + 0.55 }); await S.click('.menu.open [data-m="starter"]', { at: S.cue(2) + 1.05, wait: 1500 }); await S.cam('W');
    await S.ring('#dlgBody .tiles', { at: S.cue(3) - 0.05, d: 2.0 }); await S.ring('#stAdd', { at: S.cue(4) - 0.05, d: 1.5 }); S.note('esc', 1700, 430, { at: S.cue(5) + 0.05, d: 1.5 }); await S.key('Escape', { at: S.cue(5) + 0.6, wait: 500 }); S.end(0.9);
    await p.click('[data-libtab="plants"]'); await S.keep('change');
    await S.done(1.0);
  },
  /* ------------------------------------------------------------------ 6 Check it */
  async check(S) {
    const p = S.p; await S.load('change'); S.pos = [980, 560]; await p.mouse.move(...S.pos); await S.cam('H'); await S.shot(300); S.wait(0.6);
    S.say('27', 0.6); await S.ring('[data-pane="pCheck"]', { at: S.cue(1) - 0.05, d: 1.2 }); await S.click('[data-pane="pCheck"]', { at: S.cue(1) + 0.55, wait: 400 }); await S.ring('#bCheck', { at: S.cue(2) - 0.05, d: 1.2 }); await S.click('#bCheck', { at: S.cue(2) + 0.6, wait: 500 }); S.end(0.7);
    S.say('28', 0.5); await S.ring('#issues', { at: S.line.t + 0.05, d: 5.0 }); { const a = await S.planRect(72 - 8, 72.5 - 8, 16, 16); await S.ring(a, { at: S.cue(1), d: 2.4 }); } S.end(0.9);
    S.say('29', 0.6); await S.click('[data-issue="0"]', { at: S.cue(1) + 0.3, wait: 900 }); { const a = await S.plan(72, 72.5), b = await S.plan(62.5, 58.5); await S.drag(a, b, { at: Math.max(S.T + 0.6, S.cue(2) + 0.1), d: 1.5 }); } S.end(0.8); S.wait(0.8);
    S.say('30', 0.6); await S.click('[data-pane="pCheck"]', { at: S.cue(1) + 0.4, wait: 500 }); await S.ring('#issues', { at: S.cue(2), d: 2.0 }); S.end(1.4);
    /* the whole yard comes back while the view stands still; then the next tab */
    await p.keyboard.press('Escape'); await p.click('#zFit'); await S.shot(600, 0.3); S.wait(0.45);
    S.say('31', 0.3); await S.ring('[data-pane="pSched"]', { at: S.cue(1) - 0.05, d: 1.0 }); await S.click('[data-pane="pSched"]', { at: S.cue(1) + 0.6, wait: 500 }); await S.cam('F'); await S.to('[data-pane="pSched"]', { at: S.T + 0.95 }); { const q = await S.rect('#sched'); await S.ring([q[0] + q[2] - 44, 196, 40, 314], { at: S.T + 0.1, d: 1.7 }); }
    await S.click('[data-pane="pCost"]', { at: S.cue(2) + 0.45, wait: 500 }); { const q = await S.rect('#cost [data-price]'); await S.ring([q[0] + 5, q[1] + 1, q[2] - 6, 522 - q[1]], { at: S.line.t + S.line.v.caps[2].t0 - 0.1, d: 2.6 }); }
    S.end(0.9); await S.keep('check'); await S.done(1.3);
  },
  /* ------------------------------------------------------------------ 7 Show it and save it */
  async show(S) {
    const p = S.p; await S.load('check'); S.pos = [640, 300]; await p.mouse.move(...S.pos); await S.cam('G'); await S.shot(300); S.wait(0.6);
    S.say('32', 0.6); S.note('noba', 44, 805, { at: S.line.t + 0.2, d: 4.6 }); await S.click('[data-menu="2"]', { at: S.cue(1) + 0.45, wait: 300 }); await S.ring('.menu.open [data-m="vba"]', { at: S.cue(2) - 0.05, d: 1.4 }); await S.to('.menu.open [data-m="vba"]', { at: S.cue(2) + 0.7 }); await S.click('.menu.open [data-m="vba"]', { at: S.cue(2) + 1.35, wait: 2600 }); await S.cam('W');
    { const h = await S.spot('#baH'), y = h[1]; const wave = (u) => [h[0] + (u < 0.36 ? -185 * E(u / 0.36) : u < 0.78 ? -185 + 370 * E((u - 0.36) / 0.42) : 185 - 185 * E((u - 0.78) / 0.22)), y]; function E(v) { return v * v * (3 - 2 * v); } await S.drag([h[0], y], [h[0], y], { at: Math.max(S.T + 0.5, S.cue(3) + 0.1), d: 4.2, n: 126, path: wave }); }
    S.end(0.5); S.wait(0.3); await S.ring('[data-bam="pair"]', { d: 1.0 }); S.note('pair', 352, 240, { at: S.T, d: 4.1 }); await S.click('[data-bam="pair"]', { at: S.T + 0.9, wait: 1500 }); S.wait(2.9);
    /* the keys of the plants on the plan */
    S.say('33', 0.3); await S.ring('#baClose', { at: S.cue(1) - 0.25, d: 1.0 }); await S.click('#baClose', { at: S.cue(1) + 0.3, wait: 900 }); await S.cam('G'); await S.click('[data-menu="2"]', { at: S.cue(2) + 0.3, wait: 300 }); await S.ring('.menu.open [data-m="vtags"]', { at: S.cue(3) - 0.05, d: 1.4 }); await S.to('.menu.open [data-m="vtags"]', { at: S.cue(3) + 0.5 }); await S.click('.menu.open [data-m="vtags"]', { at: S.cue(3) + 0.95, wait: 700 });
    await S.cam([596, 176, 506, 256], { pad: 0, max: 3.5, at: S.cue(4) + 0.1, d: 0.7 }); S.end(1.9);
    /* the sheet */
    await S.cam('T', { d: 0.8, go: true }); S.say('34', 0.2); S.note('labexp', 430, 800, { at: S.line.t + 0.05, d: 6.9 }); await S.ring('#bExport', { at: S.cue(1) - 0.05, d: 1.2 }); await S.click('#bExport', { at: S.cue(1) + 0.6, wait: 1700 }); await S.cam('X'); await p.evaluate(() => document.activeElement.blur()); S.last = ''; S.n--; { const k = S.ev.findLastIndex((e) => e.k === 'shot'); S.ev.splice(k, 1); } await S.shot(150);
    await S.ring('[data-fmt="pdf"]', { at: S.cue(2) - 0.05, d: 1.5 }); await S.to('[data-fmt="pdf"]', { at: S.cue(2) + 0.6 });
    const pdf = p.waitForEvent('download', { timeout: 60000 }); await S.click('[data-fmt="pdf"]', { at: S.lineEnd + 0.45, wait: 10, lag: 0 }); await (await pdf).saveAs(V + 'sheet/plan.pdf'); await p.evaluate(() => document.activeElement.blur()); S.last = ''; await S.shot(450); await S.ring('#dlg .toast', { at: S.T + 0.15, d: 1.6 }); S.wait(2.1);
    /* the sheet itself: the app's own picture of it, over the open window */
    const png = p.waitForEvent('download', { timeout: 60000 }); await p.click('[data-fmt="png"]'); await (await png).saveAs(V + 'sheet/plan.png'); await p.mouse.move(...S.pos); await p.waitForTimeout(4200);
    const sheet = async (html, x) => { await p.evaluate(({ h, src }) => { let e = document.getElementById('vs'); if (!e) { e = document.createElement('dialog'); e.id = 'vs'; e.style.cssText = 'position:fixed;inset:0;margin:0;border:0;padding:0;width:100vw;height:100vh;max-width:none;max-height:none;background:#10241A;overflow:hidden;outline:0'; e.innerHTML = `<img src="${src}">`; document.body.appendChild(e); e.showModal(); } const i = e.firstChild; i.style.cssText = 'position:absolute;display:block;box-shadow:0 6px 26px rgba(0,0,0,.5);' + h; return i.decode(); }, { h: html, src: 'data:image/png;base64,' + fs.readFileSync(V + 'sheet/plan.png').toString('base64') }); await S.shot(600, x); };
    S.hide(true); await sheet('height:689px;top:20px;left:50%;transform:translateX(-50%)', 0.4); await S.cam('W'); S.note('pdf', 110, 330, { at: S.T + 0.4, d: 3.6 }); S.wait(0.5);
    S.say('35', 0.6); S.until(S.cue(1) - 0.35); await sheet('width:1240px;left:100px;bottom:20px', 0.5); S.end(2.0);
    await p.evaluate(() => { const e = document.getElementById('vs'); e.close(); e.remove(); document.activeElement.blur(); }); await S.shot(500, 0.35); await S.cam('X'); S.hide(false); S.wait(0.35);
    /* back in the program: the window is still open */
    S.say('36', 0.4); S.note('esc', 1314, 789, { at: S.cue(1) + 0.05, d: 1.4 }); await S.key('Escape', { at: S.cue(1) + 0.75, wait: 400 }); await S.cam('W'); await S.blur(); await S.cam('T', { at: S.T + 0.45, d: 0.6 });
    await S.ring('#bSave', { at: S.cue(2) - 0.05, d: 1.1 }); const js = p.waitForEvent('download', { timeout: 20000 }); await S.click('#bSave', { at: S.cue(2) + 0.65, wait: 60 }); await (await js).saveAs(V + 'sheet/plan.json'); S.last = ''; await S.shot(350); await S.cam('W', { at: S.T + 0.25, d: 0.6 }); S.note('json', 600, 690, { at: S.T + 0.9, d: 4.4 });
    await S.ring('#bOpen', { at: S.cue(3) - 0.05, d: 1.7 }); await p.evaluate(() => 0); await S.keep('show'); await S.done(2.4);
  },
  /* ------------------------------------------------------------------ 8 The other seven yards */
  async seven(S) {
    const p = S.p; await S.load('show'); S.hide(true, 0);
    await B.grid(S, 'The other seven yards', 'The same four steps, other choices', [0]); await S.shot(4500); S.wait(0.5); S.say('37', 0.6);
    S.until(S.line.t + S.line.v.caps[1].t0 - 0.15); await B.off(S); S.pos = [980, 90]; await S.shot(500, 0.3); await S.cam('T'); S.hide(false, S.T + 0.1); await S.ring('#bNew', { at: S.cue(1) - 0.05, d: 0.75 }); await S.click('#bNew', { at: S.cue(1) + 0.35, wait: 400 }); await S.cam('N');
    await S.ring('[data-new="pro"]', { at: S.cue(2) - 0.05, d: 1.6 }); await S.to('[data-new="pro"]', { at: S.cue(2) + 0.65, off: [0.62, 0.93] }); await p.evaluate(() => document.getElementById('dlg').close());   // the card comes over it
    /* one yard: the lot and the house first, then the gardens come in; each setting lights up at its word */
    const yard = async (i, id, gap, hold, first) => {
      if (first) S.until(first); S.hide(true); await B.recipe(S, i, {}); await S.shot(1500, 0.35); await S.cam('W');
      S.until(S.T + 0.55); S.say(id, gap); const v = S.line.v, at = Object.entries(v.cues).map(([k, t]) => [+k, S.line.t + t]).sort((a, b) => a[1] - b[1]);
      const grow = S.line.t + 0.35; let done = false;
      for (const [k, t] of at) { if (!done && t - 0.1 > grow + 0.3) { S.until(grow); await B.recipe(S, i, { done: true }); await S.shot(900, 0.5); done = true; } S.until(t - 0.08); await B.recipe(S, i, { done: true, now: k }); await S.shot(done ? 450 : 900, done ? 0.15 : 0.5); done = true; }
      S.until(S.lineEnd + 0.55); const rest = JSON.stringify(B.R[i].rows).includes(',9]'); if (rest) { await B.recipe(S, i, { done: true, now: 9 }); await S.shot(400, 0.15); S.wait(1.35); }
      await B.recipe(S, i, { done: true }); await S.shot(400, 0.2); S.end(hold);
    };
    await yard(1, '38', 0.9, 2.2, S.cue(3) - 0.05); await yard(2, '39', 0.5, 1.6);
    /* where the notes are: the real window with yard 3 filled in */
    await B.off(S); await S.ev_(`(f) => { showProject({ fields: f }); }`, Object.assign({}, { name: 'Yard 3', client: 'Maria Garcia', designer: 'Dana Reed', house: { k: 'rect', w: 30, d: 34 }, cars: '1', gw: 14, gd: 22, lot: { k: 'rect', w: 55, d: 100 }, ids: 'v3-', step: 3, pick: { on: B.ALL.slice(), style: 'classic' } })); await p.evaluate(() => document.activeElement.blur());
    S.T += 0.05; await S.shot(2600, 0.35); await S.cam('D'); S.wait(0.35); S.say('40', 0.6); { const q = await S.rect('#pjNotes'); await S.ring([q[0], q[1] + 4.5, q[2], q[3] - 4.5], { at: S.cue(1) - 0.05, d: 2.6 }); } /* not through the line above */ S.end(2.0); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await S.p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) throw new Error('the window is still open'); });
    await yard(3, '41', 0.5, 2.8); await yard(4, '42', 0.5, 2.8); await yard(5, '43', 0.5, 2.5); await yard(6, '44', 0.5, 2.6); await yard(7, '45', 0.5, 2.6);
    await S.done(0.4);
  },
  /* ------------------------------------------------------------------ 9 Your turn */
  async end(S) {
    const p = S.p; await S.load('show'); S.pos = [600, 330]; await p.mouse.move(...S.pos); await S.cam('G'); await S.shot(300); S.wait(0.6);
    S.say('46', 0.6); await S.click('[data-menu="4"]', { at: S.cue(1) + 0.35, wait: 300 }); await S.ring('.menu.open [data-m="tour"]', { at: S.cue(2) - 0.05, d: 1.3 }); await S.to('.menu.open [data-m="tour"]', { at: S.cue(2) + 0.6 });
    S.until(S.cue(3) - 0.15); await p.keyboard.press('Escape'); S.hide(true); await B.grid(S, 'Now make your own', 'Stuck? In the program: Help, then Tutorial'); await S.shot(4500, 0.5); await S.cam('W');
    await S.done(4.0);
  },
};
module.exports = { C };
if (require.main === module) (async () => {
  fs.mkdirSync(V + 'sheet', { recursive: true });
  for (const k of process.argv.slice(2)) { const S = await Stage.start(k, { tour: k === 'start' }); try { await C[k](S); } catch (e) { console.log('STOP', k, 'at', S.T.toFixed(1), String(e.stack || e).split('\n').slice(0, 6).join('\n')); await S.p.screenshot({ path: V + `try/stop_${k}.png` }); await S.b.close(); process.exitCode = 1; } }
})();
