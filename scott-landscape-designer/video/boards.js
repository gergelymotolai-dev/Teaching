/* boards.js: full-window boards of the video, laid over the app inside its own page (so the drawing's patterns, fonts and controls are at hand):
 *   grid  = the eight yards with their numbers and names
 *   build = yard 1 growing from the empty lot, with the list of what is added
 *   recipe = one yard with the settings that make it, shown with the app's own controls */
const { SHOW } = require('./kit/yards.js');
const ALL = ['front', 'patio', 'kitchen', 'pollinator', 'privacy'];
const NAMES = ['Rectangle lot', 'Fenced back yard', 'Small lot', 'Corner lot', 'Cul-de-sac', 'Half an acre', 'Street at the top', 'Turned house'];
const STAGES = ['Empty lot', 'House and driveway', 'Front yard', 'Patio garden', 'Kitchen garden', 'Pollinator garden', 'Privacy planting'];
/* what is different from yard 1, by step of the setup. The last number = the word of the narration that names it; 9 = not named: these light up together after the last word */
const R = [null,
  { rows: [['Lot', [['north', 270, 1]]], ['Yard', [['sel', 'Fence', 'Around the back yard', 2]]]] },
  { rows: [['Lot', [['num', 'Width along the street (ft)', 55, 1], ['num', 'Depth (ft)', 100, 1], ['say', 'A warning shows here. It goes away in step 3.', 0, 490]]], ['House', [['num', 'Width (ft)', 30, 2], ['num', 'Depth (ft)', 34, 2], ['sel', 'Garage size', 'One car, 14 × 22 ft', 3]]]], note: 'Kitchen garden and Privacy planting don’t fit on this lot.' },
  { rows: [['Lot', [['lot', 'corner', 2]]], ['House', [['house', 'L', 1], ['say', 'The garage moves to the left side by itself.', 0]]], ['Yard', [['sel', 'Front walk', 'To the street', 9]]]] },
  { rows: [['Lot', [['lot', 'cul', 2]]], ['House', [['house', 'U', 1]]], ['Yard', [['sel', 'Fence', 'Around the back yard', 9]]]], note: 'Privacy planting doesn’t fit on this lot.' },
  { rows: [['Lot', [['num', 'Width along the street (ft)', 130, 1], ['num', 'Depth (ft)', 175, 1], ['north', 180, 9]]], ['House', [['house', 'H', 2], ['sel', 'Garage: where', 'Detached, back right', 3]]], ['Yard', [['sel', 'Front walk', 'To the street', 9]]]] },
  { rows: [['Lot', [['num', 'Width along the street (ft)', 170, 9], ['num', 'Depth (ft)', 100, 9], ['sel', 'Street is at the', 'Top of the page', 1]]], ['House', [['house', 'T', 2]]]] },
  { rows: [['Lot', [['num', 'Width along the street (ft)', 120, 9], ['num', 'Depth (ft)', 140, 9]]], ['House', [['sel', 'Garage: where', 'No garage', 1], ['num', 'Turn (°)', 15, 2]]]] },
];
const CSS = `#vb{position:fixed;inset:0;z-index:99999;background:#10241A;color:#fff;font-family:"Source Sans 3"}#vb *{box-sizing:border-box}
  #vb h1{font:600 34px/1.1 Oswald;letter-spacing:.05em;text-transform:uppercase;margin:0;color:#fff}#vb .sheet{background:#fff;border-radius:2px;display:block}
  #vb .g{position:absolute;inset:0;display:grid;grid-template-rows:auto 1fr;padding:18px 30px 12px}#vb .g header{display:flex;align-items:baseline;gap:20px;padding:0 4px 12px;border-bottom:3px solid #FFCE00;margin-bottom:12px}#vb .g header p{margin:0;font:500 24px/1 "Source Sans 3";color:#D5DED6}
  #vb .cells{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:10px 14px;min-height:0}#vb figure{margin:0;min-height:0;display:grid;grid-template-rows:1fr 30px;gap:3px;justify-items:center}#vb .pic{min-height:0;width:100%;height:100%;display:grid;place-items:center;overflow:hidden}
  #vb figcaption{font:600 22px/30px "Source Sans 3";color:#fff;white-space:nowrap}#vb figcaption b{font:600 25px/30px Oswald;color:#FFCE00;margin-right:9px}
  #vb figure.dim{opacity:.32}
  #vb .s{position:absolute;inset:0;display:grid;grid-template-columns:640px 1fr;gap:26px;padding:24px 28px 24px 34px}#vb .s .pic{height:681px}
  #vb .no{font:600 27px/1 Oswald;letter-spacing:.06em;text-transform:uppercase;color:#FFCE00;margin-bottom:6px}#vb .s h1{font-size:44px;padding-bottom:14px;border-bottom:3px solid #FFCE00;margin-bottom:18px}
  #vb ol{list-style:none;margin:0;padding:0}#vb ol li{font:600 31px/1 "Source Sans 3";padding:16px 18px;margin-bottom:8px;border-radius:3px;color:#8FA596;border:2px solid transparent;display:flex;gap:16px;align-items:center}#vb ol li::before{content:'';width:22px;height:22px;border-radius:2px;border:2.5px solid #577062;flex:none}
  #vb ol li.on{color:#fff}#vb ol li.on::before{background:#FFCE00;border-color:#FFCE00}#vb ol li.now{border-color:#FFCE00;background:#1B3A2A}
  #vb .row{display:grid;grid-template-columns:118px 1fr;gap:18px;padding:13px 0;border-bottom:1px solid #2C4A37;align-items:center}#vb .step{font:600 24px/42px "Source Sans 3";text-align:center;background:#4A4D44;box-shadow:inset 0 -3px 0 #FFCE00;border-radius:3px 3px 0 0;color:#fff;white-space:nowrap}
  #vb .ctl{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:center}#vb .c{border-radius:3px;outline:3px solid transparent;outline-offset:4px}#vb .c.now{outline-color:#FFCE00}
  #vb .c label{display:block;font:600 19px/1 "Source Sans 3";letter-spacing:.03em;text-transform:uppercase;color:#B9C6BC;margin-bottom:7px}
  #vb .v{font:500 24px/42px "Source Sans 3";background:#181917;border:1.5px solid #5B5E56;border-radius:3px;color:#fff;height:44px;padding:0 14px;white-space:nowrap;display:flex;justify-content:space-between;gap:22px}#vb .v.sel::after{content:'';width:12px;height:12px;border:solid #C9CCC2;border-width:0 3px 3px 0;transform:rotate(45deg);margin-top:11px}
  #vb .tl{display:flex;flex-direction:column;align-items:center;gap:2px;width:150px;padding:7px 4px 6px;border:2.5px solid #FFCE00;border-radius:4px;background:#3A3B34;font:600 21px/1.2 "Source Sans 3"}#vb .tl svg{width:70px;height:57px;fill:#5B5E54;stroke:#DADCD2;stroke-width:1.4;stroke-linejoin:round;stroke-linecap:round}#vb .tl svg .st{fill:none;stroke:#FFCE00;stroke-width:2}
  #vb .nq{display:inline-flex;border:1.5px solid #5B5E56;border-radius:3px;overflow:hidden}#vb .nq span{font:600 22px/42px "Source Sans 3";padding:0 14px;background:#2B2C29;color:#A9ACA2}#vb .nq span+span{border-left:1.5px solid #5B5E56}#vb .nq span.on{background:#4A4D44;color:#fff;box-shadow:inset 0 -3px 0 #FFCE00}
  #vb .vhint{font:500 22px/1.3 "Source Sans 3";color:#D5DED6;max-width:300px}
  #vb .foot{font:500 23px/1.42 "Source Sans 3";color:#fff;padding-top:14px}#vb .foot em{font-style:normal;color:#F2C94C;display:block;margin-top:4px}
  #vb .hold{position:absolute;left:34px;bottom:24px;font:600 25px/30px "Source Sans 3";color:#FFCE00;display:flex;gap:5px;align-items:center}#vb .hold i{width:7px;height:22px;background:#FFCE00;border-radius:1px}#vb .hold i+i{margin-right:9px}`;
/* puts the pictures of the given yards into the page once: vs-scope function, kept in window.__pic */
async function pics(S, want) {
  await S.p.evaluate(({ want, css }) => {
    window.__pic = window.__pic || {}; if (!document.getElementById('vbcss')) { const s = document.createElement('style'); s.id = 'vbcss'; s.textContent = css; document.head.appendChild(s); }
    const draw = vs(`(f, kinds, ids, pre) => { const B = buildProject(Object.assign({}, f, { ids }), true); if (kinds.length) applyStarters(B.st, kinds, { style: 'classic', ids: ids + 's' }); const P = planSmall(B.st), F = P.F; return { svg: withMade('<svg class="sheet" viewBox="' + [F.x, F.y, F.w, F.h].join(' ') + '"><defs></defs>' + ownIds(P.svg, pre) + '</svg>'), r: F.w / F.h, F }; }`);
    for (const [key, f, kinds, ids] of want) if (!window.__pic[key]) window.__pic[key] = draw(f, kinds, ids, key + '-');
    /* a picture as large as its box allows */
    window.__fit = (el) => { for (const q of el.querySelectorAll('.pic')) { const s = q.querySelector('svg.sheet'); if (!s) continue; const b = s.viewBox.baseVal, r = b.width / b.height, W = q.clientWidth, H = q.clientHeight, k = Math.min(W / r, H); s.setAttribute('width', k * r); s.setAttribute('height', k); } };
    window.__board = (html) => { let e = document.getElementById('vb'); if (!e) { e = document.createElement('div'); e.id = 'vb'; document.body.appendChild(e); } e.style.display = ''; e.innerHTML = html; window.__fit(e); };
  }, { want, css: CSS });
}
const key = (i, k) => `y${i + 1}${k}`, ids = (i) => `v${i + 1}-`;
/* the first yard, stage by stage: 0 = the empty lot, 1 = house, 2..6 = one more layout each */
const stageOf = (k) => (k === 0 ? [Object.assign({}, SHOW[0], { hk: 'none', garage: 'none', drive: false, fwalk: '' }), []] : [SHOW[0], ALL.slice(0, k - 1)]);
async function grid(S, head, sub, dim) {
  await pics(S, SHOW.map((f, i) => [key(i, ''), f, ALL, ids(i)]));
  await S.p.evaluate(({ N, head, sub, dim }) => window.__board(`<div class="g"><header><h1>${head}</h1><p>${sub}</p></header><div class="cells">${N.map((t, i) => `<figure class="${dim && dim.includes(i) ? 'dim' : ''}"><div class="pic">${window.__pic['y' + (i + 1)].svg}</div><figcaption><b>${i + 1}</b>${t}</figcaption></figure>`).join('')}</div></div>`), { N: NAMES, head, sub, dim });
}
async function build(S, k) {
  await pics(S, STAGES.map((_, j) => [key(0, 's' + j), ...stageOf(j), ids(0)]));
  await S.p.evaluate(({ L, k }) => window.__board(`<div class="s"><div><div class="no">Yard 1</div><h1>Rectangle lot</h1><ol>${L.map((t, i) => `<li class="${i <= k ? 'on' : ''} ${i === k ? 'now' : ''}">${t}</li>`).join('')}</ol></div><div class="pic">${window.__pic['y1s' + k].svg}</div></div>`), { L: STAGES, k });
}
/* done: false = only the lot and the house. lit: the cues named so far; now: the cue being named */
async function recipe(S, i, o) {
  await pics(S, [[key(i, 'b'), SHOW[i], [], ids(i)], [key(i, ''), SHOW[i], ALL, ids(i)]]);
  await S.p.evaluate(({ i, name, r, o }) => {
    const lt = vs('(k) => lotTile(k)'), ht = vs('(k) => houseTile(k)'), ln = vs('(k) => LOTS[k].name'), hn = vs('(k) => HOUSES[k].name');
    const c = (cue, h) => `<div class="c${o.now !== undefined && cue && cue === o.now ? ' now' : ''}" data-cue="${cue}">${h}</div>`, no = { Lot: 2, House: 3, Yard: 4 };
    const one = ([k, a, b, d]) => (k === 'num' ? c(d, `<label>${a}</label><div class="v" style="min-width:112px">${b}</div>`) : k === 'sel' ? c(d, `<label>${a}</label><div class="v sel">${b}</div>`) : k === 'lot' ? c(b, `<div class="tl">${lt(a)}<span>${ln(a)}</span></div>`) : k === 'house' ? c(b, `<div class="tl">${ht(a)}<span>${hn(a)}</span></div>`)
      : k === 'north' ? c(b, `<label>North</label><div class="nq">${[[0, '↑ Up'], [90, '→ Right'], [180, '↓ Down'], [270, '← Left']].map(([q, l]) => `<span class="${q === a ? 'on' : ''}">${l}</span>`).join('')}</div>`) : `<div class="vhint"${d ? ` style="max-width:${d}px"` : ''}>${a}</div>`);
    window.__board(`<div class="s"><div><div class="no">Yard ${i + 1}</div><h1>${name}</h1>${r.rows.map(([st, L]) => `<div class="row"><div class="step">${no[st]} ${st}</div><div class="ctl">${L.map(one).join('')}</div></div>`).join('')}<div class="foot">In step 1, type a project name and a client.<br>In step 4, turn on all five starter layouts.<br>Leave everything else as it is.${r.note ? `<em>${r.note}</em>` : ''}</div><div class="hold"><i></i><i></i>Pause here to copy the settings.</div></div><div class="pic">${window.__pic['y' + (i + 1) + (o.done ? '' : 'b')].svg}</div></div>`);
  }, { i, name: NAMES[i], r: R[i], o: o || {} });
}
const off = (S) => S.p.evaluate(() => { const e = document.getElementById('vb'); if (e) e.style.display = 'none'; });
/* where yard i is on the board, in window pixels */
const cell = (S, i) => S.p.evaluate((i) => { const b = document.querySelectorAll('#vb figure')[i].querySelector('svg').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }, i);
module.exports = { R, grid, build, recipe, off, cell, pics, NAMES, STAGES, ALL, SHOW, key, ids };
if (require.main === module) (async () => {
  const { Stage } = require('./stage.js'), S = await Stage.start('boards', { dpr: 1 }), t = Date.now(), pic = (f) => S.p.screenshot({ path: `try/b_${f}.png` });
  await grid(S, 'How to make these yard designs', 'Verdant Studio tutorial'); await S.p.waitForTimeout(4200); await pic('grid');
  await build(S, 4); await S.p.waitForTimeout(300); await pic('build');
  for (const i of [1, 2, 3, 4, 5, 6, 7]) { await recipe(S, i, { done: true, now: i < 3 ? 1 : 9 }); await S.p.waitForTimeout(500); await pic('r' + (i + 1)); }
  console.log(S.errs, Date.now() - t, 'ms'); await S.b.close();
})();
