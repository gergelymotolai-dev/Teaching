/* ------------------------------------------------------------------ the tutorial
 * A guide over the real screen: each step lights up one part, says what it is for and offers one thing to try, which
 * is checked off when it has really happened. Nothing is blocked while it is open, and its card always sits on a panel
 * the step does not need, never on the plan. It opens by itself the first time the app runs in a browser (TOUR_KEY)
 * and from Help → Tutorial after that. Everything here is called from app.js, so its functions can be used freely. */
const TOUR_KEY = 'scottDesign.tour';
const TOUR_N = 8;   // numbered steps, between the welcome and the last card
let tour = null;
const tourSeen = () => { try { return !!localStorage.getItem(TOUR_KEY); } catch (e) { return false; } };
const tourSmall = () => innerWidth <= 1000;   // the stacked layout: the card becomes a sheet at the bottom
const tourTouch = () => matchMedia('(pointer: coarse)').matches;
/* a group of the dock: on a wide screen its panel and its row of tabs, which has no box of its own around both */
const dockGroup = (pane) => { const g = $(pane).closest('.dgroup'); return tourSmall() ? g : [[...g.querySelectorAll('.tabpane')].find((x) => !x.hidden), g.querySelector('.tabs')]; };

/* what the "Try it" checks compare */
const isPlantItem = (i) => !!(T[i.type] && T[i.type].plant), isOtherItem = (i) => !i.bg && !isPlantItem(i);
const canMove = (i) => !i.bg && !i.locked && !i.hidden;
const bgKey = () => { const it = bgItem(); return it ? it.finish || it.sp || '' : ''; };
const placeKey = (i) => JSON.stringify([i.x, i.y, i.pts]);
const kindKey = (i) => JSON.stringify(Object.assign({}, i, { x: 0, y: 0, pts: 0, rot: 0 }));
const changedSince = (key) => { const was = new Map(tour.at.items.map((i) => [i.id, key(i)])); return state.items.some((i) => !i.bg && was.has(i.id) && was.get(i.id) !== key(i)); };

/* t: title · p: text · ring: parts to outline (a list of elements shares one outline) · plan: keep the plan bright
 * side: the panel the card covers (dock or lib; default the middle) · on: prepares the step · tri: [what to try, done?]
 * needs: something on the plan to try it with · lib: the step uses the library (on small screens it is closed otherwise) */
const TOUR = [
  {
    /* a design opened or started while the welcome is up (tour.own): the card steps aside, to the panels, and leaves the plan free */
    get t() { return tour && tour.own ? 'Your design is open' : 'Welcome to Verdant Studio'; },
    p: () => tour.own ? '<p>Eight short steps show you the main parts, here on your own plan.</p><p>There is no hurry: the tutorial is always in the <b>Help</b> menu.</p>' : '<p>Eight short steps show you the main parts. The app keeps working while the tutorial is open, so try things on the plan as you go.</p>' +
      (isScott() && !state.items.length ? '<p>This plan is the <b>Scott Residence</b> lab. <b>New</b>, at the top, starts a professional project for a client, or your own yard or garden.</p>'
        : `<p>You have <b>${esc(projName())}</b> open. <b>New</b>, at the top, starts another design: the Scott lab, a professional project or your own yard.</p>`),
    ring: () => (tour.own ? [] : [$('bNew')]),
    get plan() { return !!(tour && tour.own); }, get side() { return tour && tour.own ? 'dock' : undefined; },
  },
  {
    t: 'Start with the ground',
    p: () => '<p>The <b>yard background</b> covers the whole yard in one go: grass, a flower bed, mulch, gravel and more. It follows the property line and stays under everything you add.</p>',
    ring: () => [$('optCtx')], plan: true, side: 'dock',
    tri: [() => (tour.at.bg ? 'Switch to another background' : 'Choose a background'), () => !!bgKey() && bgKey() !== tour.at.bg],
  },
  {
    t: 'Place your plants',
    p: (tap) => (tap ? '<p>Tap a plant in the library, then tap the plan where it goes. Keep tapping to plant more, and tap the arrow tool when you are done.</p>'
      : '<p>Click a plant in the library, then click the plan where it goes. Keep clicking to plant more, and press Esc when you are done. Dragging a plant onto the plan works too.</p>') +
      '<p>Search by name, or show only what suits full sun, part shade or shade.</p>',
    on: () => { toggleLib(true); setLibTab('plants'); }, lib: true,
    ring: () => [view.lib ? $('lib') : viewport], plan: true, side: 'dock',
    tri: [() => 'Put a tree or a shrub on the plan', () => state.items.filter(isPlantItem).length > tour.at.plants],
  },
  {
    t: 'Add beds, patios and furniture',
    p: (tap) => `<p><b>Build</b> has patios, walks, fences, walls, sheds and houses. <b>Outdoor</b> has furniture, fire pits, pools, ponds and lights. <b>Garden</b> has vegetable beds, trellises and teaching areas.</p><p>For a fence, a walk or any shape, ${tap ? 'tap each corner and double-tap the last one' : 'click each corner and double-click the last one'}.</p>`,
    on: () => { toggleLib(true); setLibTab('living'); $('libList').scrollTop = 0; }, lib: true,
    ring: () => [view.lib ? $('lib') : viewport], plan: true, side: 'dock',
    tri: [() => 'Add something from one of these three', () => state.items.filter(isOtherItem).length > tour.at.other],
  },
  {
    t: 'Move, resize and undo',
    p: (tap) => `<p>With the arrow tool, ${tap ? 'tap' : 'click'} something to select it. Drag it to move it, pull its white handle to resize it, and turn furniture, beds and patios with the gold one.</p><p><b>Undo</b>, at the top, takes back any step.</p>`,
    ring: () => [document.querySelector('[data-tool="select"]'), [$('bUndo'), $('bRedo')]], plan: true, side: 'dock',
    tri: [() => 'Drag something to a new spot', () => changedSince(placeKey)], needs: true,
  },
  {
    t: 'Change the details',
    p: () => '<p><b>Properties</b> shows the size, plant, material and color of whatever is selected.</p><p><b>Layers</b> lists everything on the plan. Drag a row up to put it on top, or use its lock and eye to lock it or hide it.</p>',
    on: () => { showTab('pProps'); showTab('pObjects'); if (!sel.length) { const it = [...state.items].reverse().find(canMove); if (it) select(it.id); } },
    ring: () => (tourSmall() ? [dockGroup('pProps')] : [dockGroup('pProps'), dockGroup('pObjects')]), plan: true, side: 'lib',
    tri: [() => 'Change the size or the kind of something', () => changedSince(kindKey)], needs: true,
  },
  {
    t: 'Get around the plan',
    p: (tap) => (tap ? '<p>Pinch to zoom, and drag an empty spot to move the plan. The buttons in the corner zoom in, zoom out and show the whole plan.</p>'
      : '<p>Turn the mouse wheel to zoom where you point, and hold Space while you drag to move the plan. The buttons in the corner zoom in, zoom out and show the whole plan.</p>') +
      '<p><b>Style</b>, at the top, turns the same plan into a clean line drawing.</p>',
    ring: () => (tourSmall() ? [document.querySelector('.zoom')] : [document.querySelector('.zoom'), $('styleSeg'), dockGroup('pNav')]), plan: true, side: 'lib',
    tri: [() => 'Zoom in, then show the whole plan again', () => { const f = fitK(); if (view.k > f * 1.12) tour.near = true; return !!tour.near && view.k <= f * 1.03; }],
  },
  {
    t: 'Check your design',
    p: () => '<p><b>Check my design</b> looks for trees too close to the house or the power lines, things outside the property line and plants in the wrong light.</p><p><b>Client</b> keeps the wish list, <b>Schedule</b> counts every plant and material, and <b>Cost</b> prices them.</p>',
    on: () => { showTab('pCheck'); $('bCheck').addEventListener('click', () => { if (tour) tour.checked = true; }, { once: true }); },
    ring: () => [dockGroup('pCheck')], plan: true, side: 'lib',
    tri: [() => 'Press Check my design', () => !!tour.checked],
  },
  {
    t: 'Save and export',
    p: () => '<p>Your design saves itself in this browser after every change. Find it again under <b>File → My designs</b>.</p><p><b>Save</b> gives you a file to keep or to open on another computer. <b>Export</b> makes the finished sheet as a PDF or a picture.</p>',
    ring: () => [$('bSave'), $('bExport')], side: 'dock',
  },
  {
    t: 'You are ready to design',
    p: () => '<p>The tutorial is under <b>Help</b> whenever you want it again, next to the keyboard shortcuts and the guide to the professional tools: dimensions, irrigation, lighting and costs.</p>' +
      (tourTried() ? '<p>Keep what you tried on the plan, or clear it and start fresh.</p>' : ''),
    ring: () => [document.querySelector('[data-menu="4"]')],
  },
];
const tourTried = () => state.pid === tour.pid && JSON.stringify(state.items) !== tour.base;

function startTour() {
  if (tour) endTour();
  closeMenus();
  if (dlg.open) closeDialog();
  const box = document.createElement('div');
  box.id = 'tour';
  box.innerHTML = `<svg class="tourdim" aria-hidden="true"><defs><mask id="tourMask"><rect width="100%" height="100%" fill="#fff"/><g></g></mask></defs><rect width="100%" height="100%" fill="#0B0D0A" fill-opacity="0.52" mask="url(#tourMask)"/><g></g></svg>
    <section class="tourcard" role="dialog" aria-modal="false" aria-labelledby="tourT"><div class="tourtop"><span id="tourAt"></span><span class="tourbar" aria-hidden="true">${'<i></i>'.repeat(TOUR_N)}</span></div>
      <div class="tourtext" aria-live="polite"></div><div class="tournav"><button type="button" class="skip" data-tour="skip">Skip tutorial</button><button type="button" data-tour="back">Back</button><button type="button" class="go" data-tour="next">Next</button></div></section>`;
  document.body.appendChild(box);
  tour = { i: 0, did: {}, pid: state.pid, base: JSON.stringify(state.items), lib: view.lib, tab: libTab, panes: [...document.querySelectorAll('[data-pane]')].map((b) => b.dataset.pane).filter(tabOpen), box, card: box.querySelector('.tourcard') };
  document.body.classList.add('touring');
  tour.card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tour]');
    if (!b) return;
    if (e.detail) b.blur();   // after a mouse click the keyboard goes back to the plan: Space pans, letters pick tools
    ({ skip: () => endTour(), back: () => tourGo(tour.i - 1), next: () => (tour.i + 1 < TOUR.length ? tourGo(tour.i + 1) : endTour()), clear: () => { tourClear(); endTour(); }, tree: tourTree })[b.dataset.tour]();
  });
  tour.card.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (!tour.i || tour.i === TOUR.length - 1)) { e.stopPropagation(); endTour(); } });
  tour.timer = setInterval(tourTick, 250);
  addEventListener('resize', tourTick); addEventListener('scroll', tourTick, { passive: true });
  tourGo(0);
  tour.card.querySelector('.go').focus({ preventScroll: true });
}
function endTour() {
  if (!tour) return;
  const was = tour;
  clearInterval(was.timer); removeEventListener('resize', tourTick); removeEventListener('scroll', tourTick);
  was.box.remove(); document.body.classList.remove('touring');
  tour = null;
  try { localStorage.setItem(TOUR_KEY, 'done'); } catch (e) { /* it opens again next time */ }
  if (tool !== 'select') setTool('select');
  was.panes.forEach(showTab);
  if (libTab !== was.tab) setLibTab(was.tab);
  if (view.lib !== was.lib) toggleLib(was.lib);
}
/* everything placed or changed since the tutorial began goes; the wish list, the names and the settings stay */
function tourClear() {
  setTool('select'); sel = [];
  state.items = JSON.parse(tour.base);
  renderAll(); renderOptCtx(); commit('Clear what I tried in the tutorial');
  toast('The plan is back to how it was. Undo brings your tries back.');
}
/* something to practice on when the plan is still empty: a small tree at the roomiest spot of the yard */
function tourTree() {
  const L = lot(), houses = buildingPolys(), sp = PLANT_BY_ID.ceca;
  let best = null;
  for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) {
    const p = [L.x1 + (L.x2 - L.x1) * i / 14, L.y1 + (L.y2 - L.y1) * j / 14];
    if (!inPoly(p, L.poly)) continue;
    const room = Math.min(sp.w / 2 + 6, ...L.poly.map((a, k) => segDist(p, a, L.poly[(k + 1) % L.poly.length])), ...houses.map((h) => polyDist(p, h.poly)));
    if (!best || room > best.room + 0.01) best = { p, room };
  }
  const it = Object.assign(newItem('dtree', (best || { p: [(L.x1 + L.x2) / 2, (L.y1 + L.y2) / 2] }).p.map(Math.round)), { sp: sp.id, r: Math.max(4, Math.min(sp.w / 2, best ? best.room : 8)) });
  addItem(it); sel = [it.id];
  renderPlan(); renderProps(); commit('Place ' + sp.cn);
  tour.at.items = clone(state.items);
  tourFill(); tourTick();
}
function tourGo(i) {
  const s = TOUR[i];
  tour.i = i; tour.seen = '';
  if (tool !== 'select') setTool('select');
  if (tourSmall() && !s.lib && view.lib) toggleLib(false);
  if (s.on) s.on();
  tour.at = { items: clone(state.items), bg: bgKey(), plants: state.items.filter(isPlantItem).length, other: state.items.filter(isOtherItem).length };
  tour.near = false;
  tourFill();
  tourTick();
}
/* the card's words and buttons for the current step */
function tourFill() {
  const { i, card } = tour, s = TOUR[i], last = i === TOUR.length - 1, mid = i > 0 && !last, tried = last && tourTried();
  const done = !!tour.did[i], stuck = s.needs && !done && !state.items.some(canMove);
  $('tourAt').textContent = mid ? `Step ${i} of ${TOUR_N}` : 'Tutorial';
  card.querySelectorAll('.tourbar i').forEach((b, k) => b.classList.toggle('on', k < i));
  card.querySelector('.tourtext').innerHTML = `<h2 id="tourT">${s.t}</h2>${s.p(tourTouch())}` + (s.tri ? `<div class="tourtry${done ? ' done' : ''}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="m6 10.4 2.7 2.7L14 7.6"/></svg><span><b>${done ? 'Done:' : 'Try it:'}</b> ${s.tri[0]()}${stuck ? '<button type="button" data-tour="tree">Add a tree to practice on</button>' : ''}</span></div>` : '');
  const [skip, back, next] = card.querySelectorAll('.tournav button');
  skip.hidden = last && !tried; skip.dataset.tour = last ? 'clear' : 'skip'; skip.textContent = last ? 'Clear what I tried' : 'Skip tutorial';
  back.hidden = i === 0;
  next.textContent = i === 0 ? 'Start' : last ? (tried ? 'Keep it' : 'Start designing') : 'Next';
}
/* the part of an element that shows: its box, cut by the window and by the panels that scroll it */
function seenBox(el) {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  let x1 = Math.max(0, r.left), y1 = Math.max(0, r.top), x2 = Math.min(innerWidth, r.right), y2 = Math.min(innerHeight, r.bottom);
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowY === 'visible') continue;
    const q = p.getBoundingClientRect();
    x1 = Math.max(x1, q.left); y1 = Math.max(y1, q.top); x2 = Math.min(x2, q.right); y2 = Math.min(y2, q.bottom);
  }
  return x2 - x1 > 4 && y2 - y1 > 4 ? [x1, y1, x2, y2] : null;
}
/* four times a second, and when the window changes: is the try done, and is everything still where the outline says? */
function tourTick() {
  if (!tour) return;
  const { i, card, box } = tour, s = TOUR[i], small = tourSmall();
  if (i === 0 && state.pid !== tour.pid) { Object.assign(tour, { own: true, pid: state.pid, base: JSON.stringify(state.items), seen: '' }); tourFill(); }
  if (s.tri && !tour.did[i] && s.tri[1]()) { tour.did[i] = true; tourFill(); }
  else if (card.querySelector('[data-tour="tree"]') && state.items.some(canMove)) { tour.at.items = clone(state.items); tourFill(); }
  const parts = s.ring().filter(Boolean).map((a) => (Array.isArray(a) ? a : [a]));
  /* bring the part into view once per step (and when it changes: on a phone, from the library to the plan) */
  const first = parts[0] && parts[0][0];
  if (first && tour.shown !== i + '/' + (first.id || first.className)) { tour.shown = i + '/' + (first.id || first.className); tourPlace(small); tourReveal(first, small); }
  tourPlace(small);
  const holes = parts.map((els) => els.map(seenBox).filter(Boolean)).filter((b) => b.length).map((b) => [Math.min(...b.map((q) => q[0])), Math.min(...b.map((q) => q[1])), Math.max(...b.map((q) => q[2])), Math.max(...b.map((q) => q[3]))]);
  const plan = s.plan ? seenBox(viewport) : null, key = JSON.stringify([holes, plan, innerWidth, innerHeight]);
  if (key === tour.seen) return;
  tour.seen = key;
  const rect = (b, g, more) => { const x = Math.max(1, b[0] - g), y = Math.max(1, b[1] - g); return `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.min(innerWidth - 1, b[2] + g) - x)}" height="${n(Math.min(innerHeight - 1, b[3] + g) - y)}" ${more}/>`; };
  const [cut, rings] = box.querySelectorAll('g');
  cut.innerHTML = (plan ? rect(plan, 0, 'fill="#000"') : '') + holes.map((b) => rect(b, 3, 'rx="5" fill="#000"')).join('');
  rings.innerHTML = holes.map((b) => rect(b, 3, 'rx="5" fill="none" stroke="#FFCE00" stroke-width="2"')).join('');
}
function tourReveal(el, small) {
  if (!small) { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
  const r = el.getBoundingClientRect(), room = innerHeight - tour.card.offsetHeight - 20;
  if (r.top < 8 || r.bottom > room) scrollTo(0, Math.max(0, scrollY + r.top - Math.max(8, (room - r.height) / 2)));
}
function tourPlace(small) {
  const { card, i } = tour, s = TOUR[i], st = {}, put = (k, v) => { if (card.style[k] !== v) card.style[k] = v; };
  if (small) Object.assign(st, { left: '8px', right: '8px', top: 'auto', bottom: '8px', width: 'auto', maxHeight: '52vh' });
  else {
    const c = viewport.getBoundingClientRect(), p = s.side === 'dock' ? document.querySelector('.dock') : s.side === 'lib' ? $('lib') : null, r = p && p.getBoundingClientRect();
    const w = !s.side ? Math.min(400, c.width - 24) : r.width ? Math.max(262, r.width - 16) : 270;
    const x = !s.side ? c.left + (c.width - w) / 2 : r.width ? r.left + 8 : c.left + 12;
    put('width', n(w) + 'px'); put('maxHeight', 'none');
    const y = !s.side ? Math.max(c.top + 12, c.top + (c.height - card.offsetHeight) * 0.42) : (r.width ? r.top : c.top) + 8;
    Object.assign(st, { left: n(Math.min(x, innerWidth - w - 8)) + 'px', right: 'auto', top: n(y) + 'px', bottom: 'auto', width: n(w) + 'px', maxHeight: n(innerHeight - y - 8) + 'px' });
  }
  for (const k in st) put(k, st[k]);
  const h = small ? card.offsetHeight + 16 + 'px' : '';
  if (document.body.style.getPropertyValue('--tour-h') !== h) { if (h) document.body.style.setProperty('--tour-h', h); else document.body.style.removeProperty('--tour-h'); }
}
