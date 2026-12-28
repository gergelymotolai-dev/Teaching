/* Verdant Studio — landscape design app (Scott Residence lab, AGPS 1024): state, tools, panels, export.
 * World units are FEET: x runs right from the north property line, y runs down from the back (east) line.
 * Concatenated after plants.js and render.js by scripts/build.py. CORE comes from data/core.json. */

/* ------------------------------------------------------------------ constants */
const $ = (id) => document.getElementById(id);
const PX = 9.6, X0 = 120, Y0 = 128;
const CORE_T = `scale(${1 / PX}) translate(${-X0},${-Y0})`;
const LOT = { w: 82, h: 111 };
const FIT = { x: -6, y: -6, w: 94, h: 129 };
const HOUSE = [[34, 44], [59, 44], [59, 47], [75, 47], [75, 74], [34, 74]];
const GARAGE = [[14, 53], [34, 53], [34, 80], [14, 80]];
const DRIVE = { x1: 16, x2: 32, y1: 80, y2: 107 };
const WIRES = [
  { name: 'the overhead power line', a: [0.6, 1.6], b: [81.4, 1.6], h: 15 },
  { name: 'the service drop to the house', a: [81.4, 1.6], b: [74.6, 47], h: 12 },
];
const SNAP_PTS = [[0, 0], [82, 0], [82, 111], [0, 111], ...HOUSE, ...GARAGE, [16, 80], [32, 80], [16, 107], [32, 107], [50, 74], [53, 74], [52, 44], [55, 44], [65, 47], [72, 47]];
const STORE_KEY = 'scottDesign.v1';
const INDEX_KEY = 'ldProjects';
const PROJ_KEY = (id) => 'ldProject.' + id;
const NORTHS = { left: 'Left', up: 'Up', right: 'Right', down: 'Down' };
/* north = degrees clockwise from the top of the page (0 up, 90 right, 180 down, 270 left) */
const NORTH_DEG = { up: 0, right: 90, down: 180, left: 270 };
const ARROW_STYLES = { classic: 'Classic', simple: 'Simple arrow with N', rose: 'Compass rose' };
const toNorthDeg = (v) => (typeof v === 'string' && v in NORTH_DEG ? NORTH_DEG[v] : (Number.isFinite(+v) ? (((Math.round(+v) % 360) + 360) % 360) : 0));
const northDeg = () => (isScott() ? 270 : toNorthDeg(state.site.north));
const arrowStyle = () => (state.title && ARROW_STYLES[state.title.arrow] ? state.title.arrow : 'classic');
function northWords(d) { const k = Object.keys(NORTH_DEG).find((x) => NORTH_DEG[x] === d); return k ? `${NORTHS[k]} (${d}°)` : `${d}° clockwise from the top of the page`; }
/* north arrow symbol centred on (cx,cy) with radius R (any units); N letters stay upright */
function northSymbol(cx, cy, R, deg, style) {
  const k = R / 30, rad = deg * Math.PI / 180, up = (d) => [n(cx + Math.sin(rad) * d * k), n(cy - Math.cos(rad) * d * k)];
  const g = (body) => `<g transform="translate(${n(cx)} ${n(cy)}) rotate(${deg}) scale(${n(k * 1000) / 1000})">${body}</g>`;
  const letter = (d, size) => { const [x, y] = up(d); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="700" font-size="${n(size * k)}" fill="${INK}">N</text>`; };
  if (style === 'simple') return g(`<path d="M0,24V-12" stroke="${INK}" stroke-width="2.6"/><path d="M0,-26L-9,-8L0,-12L9,-8Z" fill="${INK}"/>`) + letter(36, 15);
  if (style === 'rose') return g(`<circle r="17" fill="none" stroke="${INK}" stroke-width="1"/><path d="M0,-28L5,-5L0,0Z" fill="${INK}"/><path d="M0,-28L-5,-5L0,0Z" fill="#fff" stroke="${INK}" stroke-width="0.8"/>` +
    `<path d="M0,20L4,4L0,0L-4,4Z M20,0L4,-4L0,0L4,4Z M-20,0L-4,-4L0,0L-4,4Z" fill="#fff" stroke="${INK}" stroke-width="0.8"/>`) + letter(37, 12);
  return g(`<circle r="30" fill="#fff" fill-opacity="0.85" stroke="${INK}" stroke-width="1.2"/><path d="M0,-26L-10,20L0,11Z" fill="${INK}"/><path d="M0,-26L10,20L0,11Z" fill="#fff" stroke="${INK}"/>`);
}
const STREETS = { bottom: 'Bottom', top: 'Top', left: 'Left', right: 'Right', none: 'No street' };
const VIEW_KEY = 'scottDesign.v3.view';
const WANTS = [
  'Sidewalk to the front door',
  'Recreation area',
  'Outdoor sitting and entertaining area with partial shade',
  'Privacy on the patio and from the busy street on the west side',
  'Flower gardens, front and back',
  'Small vegetable garden',
  'Wood stockpile area',
];
const NS = 'http://www.w3.org/2000/svg';
const KEYS = {
  select: 'V', hand: 'H', label: 'T', measure: 'M',
  dtree: '1', etree: '2', bshrub: '3', dshrub: '4', perennial: '5', annual: '6', groundcover: '7', bedShape: 'B',
  lawn: 'L', lawnShape: 'N', patio: 'P', paveShape: 'O', deck: 'K', path: 'W', fence: 'F', wall: 'R', veg: 'G', wood: 'S', birdbath: 'Y',
  bubble: 'U', arrow: 'A', building: 'Q',
};
const LINE_ICO = {
  select: '<path d="M5 3l14 8-6 1.6L10 19z"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10.5V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v6"/><path d="M8 12.5 6.6 11a1.6 1.6 0 0 0-2.3 2.2L8 18c1.5 2 3 3 5.5 3H14a5 5 0 0 0 5-5v-4.5a1.5 1.5 0 0 0-3 0"/>',
  label: '<path d="M5 6V4h14v2"/><path d="M12 4v16"/><path d="M9 20h6"/>',
  measure: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  lotline: '<path d="M4 7 17 4l3 13-11 3z" stroke-dasharray="3 2"/><circle cx="4" cy="7" r="1.6"/><circle cx="17" cy="4" r="1.6"/>',
  lotedit: '<path d="M4 6 18 4l2 13-12 3z" stroke-dasharray="3 2"/><circle cx="4" cy="6" r="1.6"/><circle cx="18" cy="4" r="1.6"/><circle cx="20" cy="17" r="1.6"/><circle cx="8" cy="20" r="1.6"/>',
  imgscale: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M6 15 18 9"/><circle cx="6" cy="15" r="1.5"/><circle cx="18" cy="9" r="1.5"/>',
  buildlib: '<path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/>',
  gardenlib: '<path d="M12 21V11"/><path d="M12 13c-4 0-6-2.4-6-6 4 0 6 2.4 6 6z"/><path d="M12 11c0-3.4 1.8-5.6 5.6-5.6 0 3.4-1.8 5.6-5.6 5.6z"/><path d="M5 21h14"/>',
  livinglib: '<path d="M4 13h16v4H4z"/><path d="M6 17v3M18 17v3M6 13V9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/><path d="M12 3v2"/>',
  library: '<path d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M4 19a2 2 0 0 1 2-2h12"/><path d="M12 7c-2 0-3 1.4-3 3 2 0 3-1.4 3-3zm0 0c2 0 3 1.4 3 3-2 0-3-1.4-3-3zm0 0v6"/>',
};
const BASIC_NAMES = { select: 'Select / move', hand: 'Hand (pan)', label: 'Text label', measure: 'Measure', imgscale: 'Set image scale', lotedit: 'Edit property line' };
const TIPS = {
  select: 'Click to select, Shift-click to add. Drag empty space to box-select. Alt-drag copies.',
  hand: 'Drag to move around the plan. Hold Space for the hand from any tool.',
  label: 'Click the plan to add a text label.', measure: 'Drag to measure a distance in feet.',
  dtree: 'Pick a species in the library, then click to plant. Drawn at mature spread.', etree: 'Conifers and evergreen trees for screens and windbreaks.',
  bshrub: 'Holly, boxwood, azalea and other evergreen shrubs.', dshrub: 'Hydrangea, rose, beautyberry and other shrubs that drop leaves.',
  perennial: 'Perennial bed: oval, rectangle or rounded (pick at the top), or draw any shape.', annual: 'Annual bed for seasonal color: oval, rectangle or rounded, or draw any shape.', groundcover: 'Ground cover bed: oval, rectangle or rounded, or draw any shape.',
  bedShape: 'Draw any bed outline: click each point, double-click or click the first point to close.',
  lawn: 'Rectangle of lawn. Pick the grass in the library.', lawnShape: 'Draw a curved lawn edge point by point.',
  patio: 'Rectangle patio. Choose stone, pavers, brick or concrete.', paveShape: 'Draw any paved shape point by point.',
  deck: 'Wood deck.', path: 'Click each corner of the walk, double-click to finish.', fence: 'Click each corner of the fence, double-click to finish. Pick the style (privacy, picket, split rail, chain link, metal) under Properties, or use Arrange → Fence the property line.',
  pondShape: 'Draw a natural pond: click around the edge, then the first dot to close.', stream: 'Click along the course of the stream, double-click to finish. Click near a pond or another stream and the point snaps onto it, so the water joins up. Set its width under Properties.',
  shed: 'Click to place the shed, then turn it with the yellow dot so the doors (the ramp end) face where you want them. Drag the corner dot to resize.',
  stairs: 'Click to place steps, then turn them with the yellow dot so the top points uphill. Drag the corner dot for width and length; longer steps climb higher.',
  trellis: 'Click each end post of the trellis, double-click to finish. Pick grape, muscadine, blackberry, bean, tomato or espalier at the top.',
  gate: 'Click on or near a fence: the gate sets into the fence line, takes its style, and the fence opens for it.',
  wall: 'Click each corner of the wall, double-click to finish. Pick retaining block, fieldstone, seat wall, brick or timber at the top; Curved makes a smooth arc.',
  lights: 'String lights: click each pole or hook, double-click to finish. Bistro or fairy bulbs at the top.',
  veg: 'Raised vegetable garden.', wood: 'Firewood stockpile.', birdbath: 'Bird bath or feeder. The kids birdwatch.',
  bubble: 'Use-area bubble for the functional diagram.', arrow: 'Circulation arrow: click points, double-click to finish.',
  building: 'Draw a house, garage or shed outline: click each corner, then click the first corner to close.',
};
const RAIL = [
  ['select', 'hand', 'label', 'measure'],
  ['dtree', 'etree', 'bshrub', 'dshrub'],
  ['perennial', 'annual', 'groundcover', 'bedShape'],
  ['building', 'lawn', 'lawnShape', 'patio', 'paveShape', 'path', 'fence', 'wall'],
  ['bubble', 'arrow'],
];

/* ------------------------------------------------------------------ state */
const FAR = 2000, BIG = 600;       // lots go up to 2,000 ft a side; a single rectangle up to 600 ft
let idSeq = 0;
const uid = () => 'i' + Date.now().toString(36) + (idSeq++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
const scottWants = () => WANTS.map((t) => ({ t, d: false }));
function blankState() { return { version: 3, pid: uid(), meta: { name: '', section: '', date: '' }, wants: scottWants(), items: [] }; }
const isScott = () => !state.site;
function lotPoly() {
  if (isScott()) return [[0, 0], [82, 0], [82, 111], [0, 111]];
  const st = state.site;
  return Array.isArray(st.lotPts) && st.lotPts.length >= 3 ? st.lotPts : [[0, 0], [st.w, 0], [st.w, st.h], [0, st.h]];
}
/* lot bounds; w/h are the far edges (the lot usually starts at 0,0) */
function lot() {
  const P = lotPoly(), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
  const x1 = Math.min(...xs), y1 = Math.min(...ys), x2 = Math.max(...xs), y2 = Math.max(...ys);
  return { x1, y1, x2, y2, w: x2, h: y2, poly: P };
}
const SCALES = [8, 10, 20, 30, 40, 50, 60, 100];
const projName = () => (isScott() ? 'Scott Residence' : (state.site.name || 'My yard'));
const clientName = () => (isScott() ? 'The Scott family' : (state.site.client || ''));
function fitRect() {
  if (isScott()) return FIT;
  const L = lot(), room = streetRoom(state.site), x = L.x1 - room.left, y = L.y1 - room.top;
  return { x, y, w: L.x2 + room.right - x, h: L.y2 + room.bottom - y };
}
/* what prints in the title block and sheet header. The Scott lab has defaults; an own-yard design prints only what the student typed */
const LAB_TITLE = { project: 'Scott Residence', client: 'The Scott family', company: 'AGPS 1024 · Arkansas Tech University' };
const TITLE_KEYS = ['project', 'client', 'address', 'company', 'contact'];
function titleInfo() {
  const t = state.title || {}, m = state.meta;
  const base = isScott() ? { project: t.project || LAB_TITLE.project, client: t.client ?? LAB_TITLE.client, company: t.company ?? LAB_TITLE.company }
    : { project: state.site.name || '', client: state.site.client || '', company: t.company || '' };
  return Object.assign(base, { address: t.address || '', contact: t.contact || '', designer: m.name || '', section: m.section || '', date: m.date || '' });
}
function setTitleField(k, v) {
  v = String(v).slice(0, 80);
  if (k === 'designer') state.meta.name = v;
  else if (k === 'section') state.meta.section = v;
  else if (k === 'date') state.meta.date = v;
  else if (!isScott() && k === 'project') state.site.name = v;
  else if (!isScott() && k === 'client') state.site.client = v;
  else { state.title = state.title || {}; state.title[k] = v; }
}
function wantList() { if (!Array.isArray(state.wants)) state.wants = []; return state.wants; }
function buildingPolys() {
  const b = isScott() ? [{ poly: HOUSE, name: 'house' }, { poly: GARAGE, name: 'garage' }] : [];
  for (const it of state.items) if (it.type === 'building' && !it.hidden) b.push({ poly: it.pts, name: it.label ? it.label.toLowerCase() : 'building', id: it.id, floors: it.floors || 1, smooth: it.smooth });
  return b;
}
let state = blankState();
let sel = [];                      // selected ids
let tool = 'select';
const curSp = Object.assign({}, SP_DEFAULT);
let libSp = SP_DEFAULT.dtree;      // species shown in the library info card
const view = { cx: 41, cy: 58, k: 6, site: false, util: false, grid: false, diagram: true, design: true, tags: false, base: true, style: 'render', snap: true, lib: true, floor: false, img: true, season: '', grow: '', night: false, sun: false, sunDay: 'jun', sunHr: 14, sunMap: false, dims: true, ltg: true, irr: true };
let hist = [], hIdx = -1, commitTimer = null, pendingLabel = 'Edit';
let checkRun = false;
let draft = null, hover = null, measure = null, marquee = null, snapMark = null, snapPond = false, snapGuide = [], stateRev = 0;
let clip = [], clipN = 0, pasteN = 0;   // clipN: how many of them were selected; the rest stands in a copied bed
const toolPreset = { wall: { style: 'seat', height: 1.5, width: 1.5 } };
const bedFormPref = { perennial: 'oval', annual: 'oval', groundcover: 'round' };
const drawSmooth = { bedShape: true, lawnShape: true, paveShape: false, wall: false, lights: false, pondShape: true, stream: true };
const lastFence = { style: 'privacy', height: 6 };
const byId = (id) => state.items.find((i) => i.id === id);
const selItems = () => sel.map(byId).filter(Boolean);
const single = () => (sel.length === 1 ? byId(sel[0]) || null : null);
const waterItems = () => state.items.filter((i) => i.type === 'pondShape' || i.type === 'stream');
/* where grass can't grow on the base plan: lawns are clipped to stay off these, so one lawn can cover the whole yard */
const DRIVE_POLY = (() => {   // the driveway with its flare to the street, as drawn on the base plan
  const q = (p0, p1, p2) => [0.2, 0.4, 0.6, 0.8, 1].map((t) => [(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]]);
  return [[16, 80], [32, 80], [32, 103.5], ...q([32, 103.5], [32, 108.5], [36.5, 112]), [11.5, 112], ...q([11.5, 112], [16, 108.5], [16, 103.5])];
})();
const keepOut = () => (isScott() ? [HOUSE, GARAGE, DRIVE_POLY, [[0, 107], [82, 107], [82, 110.5], [0, 110.5]]] : []);
const turfClipDefs = () => `<clipPath id="turfClip"><path clip-rule="evenodd" d="M-600,-600H900V900H-600Z${keepOut().map((p) => ptsD(p) + 'Z').join('')}"/></clipPath>`;
const drawOpts = (extra) => Object.assign({ u: 0.125, items: state.items, render: view.style === 'render', color: view.style !== 'bw', tags: view.tags, seeTrees: view.seeTrees, water: waterItems(), gates: state.items.filter((i) => i.type === 'gate' && !i.hidden), turfClip: isScott(), season: view.style === 'render' ? view.season : '', grow: view.grow, night: view.night && view.style === 'render', turfShadow: isScott() && view.style === 'render' && !view.floor && !view.sun ? `${ptsD(HOUSE)}Z${ptsD(GARAGE)}Z` : '' }, extra || {});

/* ------------------------------------------------------------------ history */
/* An imported site photo can be half a megabyte of text. Undo keeps up to 100 snapshots, so each snapshot holds
 * a short token for the photo and the photo itself is kept once. */
const imgPool = new Map();
function imgToken(src) {
  let h = 5381;
  for (let i = 0; i < src.length; i += Math.max(1, Math.floor(src.length / 4000))) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
  const tok = `\u0001img:${src.length}:${h}`;
  imgPool.set(tok, src);
  return tok;
}
function snapshot() {
  const im = state.site && state.site.img;
  if (!im || typeof im.src !== 'string' || im.src.length < 4000) return JSON.stringify(state);
  const src = im.src;
  im.src = imgToken(src);
  try { return JSON.stringify(state); } finally { im.src = src; }
}
function fromSnapshot(s) {
  const st = JSON.parse(s), im = st.site && st.site.img;
  if (im && imgPool.has(im.src)) im.src = imgPool.get(im.src);
  return st;
}
/* the full text of a snapshot, photo included, for saving */
const fullText = (s) => (imgPool.size && s.indexOf('\\u0001img:') >= 0 ? JSON.stringify(fromSnapshot(s)) : s);
function commit(label) {
  if (tidyBg()) renderPlan();
  clearTimeout(commitTimer); commitTimer = null; stateRev++;
  const s = snapshot();
  if (hist[hIdx] && hist[hIdx].s === s) return;
  hist = hist.slice(0, hIdx + 1);
  hist.push({ s, label: label || pendingLabel || 'Edit' });
  if (hist.length > 100) hist.shift();
  hIdx = hist.length - 1;
  autosave(s);
  renderSide();
}
function commitSoon(label) { pendingLabel = label || 'Edit'; clearTimeout(commitTimer); commitTimer = setTimeout(() => commit(pendingLabel), 450); renderSide(true); }
function flush() { if (commitTimer) commit(pendingLabel); }
function jumpTo(i) {
  flush();
  if (i < 0 || i >= hist.length || i === hIdx) return;
  hIdx = i; restore(hist[hIdx].s);
}
function undo() { flush(); if (hIdx <= 0) { toast('Nothing to undo'); return; } toast('Undo ' + hist[hIdx].label); jumpTo(hIdx - 1); }
function redo() { flush(); if (hIdx >= hist.length - 1) { toast('Nothing to redo'); return; } jumpTo(hIdx + 1); toast('Redo ' + hist[hIdx].label); }
function restore(s) {
  stateRev++;
  state = fromSnapshot(s);
  registerCustom(state.customPlants);
  sel = sel.filter((id) => byId(id));
  autosave(s);
  syncMeta(); renderAll();
}
let storageWarned = false;
function readIndex() { try { return JSON.parse(localStorage.getItem(INDEX_KEY) || '{}') || {}; } catch (e) { return {}; } }
/* Every change saves the current design at once. Its copy in My designs (and the list entry) follows a moment
 * later, so a burst of edits writes the big copy once; `now` forces it (switching designs, closing the page). */
let projPending = null, projTimer = 0;
function storageFull(e) { if (!storageWarned && e && /quota|storage/i.test(String(e.name) + e.message)) { storageWarned = true; toast('Browser storage is full. Use Save to keep a design file.'); } }
function flushProj() {
  clearTimeout(projTimer); projTimer = 0;
  const p = projPending;
  projPending = null;
  if (!p) return;
  try {
    localStorage.setItem(PROJ_KEY(p.pid), p.text);
    const idx = readIndex();
    idx[p.pid] = p.entry;
    localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
  } catch (e) { storageFull(e); }
}
function autosave(s, now) {
  const text = fullText(s);
  try { localStorage.setItem(STORE_KEY, text); } catch (e) { storageFull(e); }
  projPending = { pid: state.pid, text, entry: { name: projName(), kind: isScott() ? 'scott' : state.site.pro ? 'pro' : 'custom', t: Date.now(), n: state.items.length, by: state.meta.name || '' } };
  if (now) flushProj(); else { clearTimeout(projTimer); projTimer = setTimeout(flushProj, 700); }
}
/* nothing typed or drawn is lost if the tab is closed or put in the background mid-edit */
addEventListener('pagehide', () => { try { flush(); flushProj(); } catch (e) { /* closing anyway */ } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { flush(); flushProj(); } catch (e) { /* ignore */ } } });
function saveView() {
  try { localStorage.setItem(VIEW_KEY, JSON.stringify({ site: view.site, grid: view.grid, diagram: view.diagram, design: view.design, tags: view.tags, base: view.base, style: view.style, snap: view.snap, lib: view.lib, floor: view.floor, img: view.img, util: view.util, seeTrees: view.seeTrees, libTab })); } catch (e) { /* ignore */ }
}

/* ------------------------------------------------------------------ validation */
/* is this text one of the names in a table? (every object also has names of its own, like `constructor`) */
const inTable = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
function numOr(v, min, max, def) {
  const x = typeof v === 'number' ? v : parseFloat(v);
  if (!Number.isFinite(x)) { if (def === undefined) throw new Error('bad number'); return def; }
  return clamp(x, min, max);
}
function cleanState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error("This file isn't a Scott Residence design file.");
  if (!Array.isArray(raw.items)) throw new Error("This file doesn't have a list of design items, so it isn't a Scott Residence design file.");
  if (raw.items.length > 3000) throw new Error('This file has too many items to open.');
  const st = blankState();
  const m = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
  for (const k of ['name', 'section', 'date']) st.meta[k] = typeof m[k] === 'string' ? m[k].slice(0, 80) : '';
  if (raw.title && typeof raw.title === 'object') { st.title = {}; for (const k of TITLE_KEYS) if (typeof raw.title[k] === 'string') st.title[k] = raw.title[k].slice(0, 80); if (ARROW_STYLES[raw.title.arrow]) st.title.arrow = raw.title.arrow; }
  const cleanWants = (w) => w.slice(0, 40).filter((x) => x && typeof x.t === 'string' && x.t.trim()).map((x) => ({ t: x.t.slice(0, 120), d: !!x.d }));
  /* older Scott files kept a fixed list of seven checkboxes; turn it into the editable list */
  st.wants = Array.isArray(raw.wants) ? cleanWants(raw.wants) : WANTS.map((t, i) => ({ t, d: Array.isArray(raw.checklist) && !!raw.checklist[i] }));
  if (typeof raw.pid === 'string' && /^[\w-]{1,40}$/.test(raw.pid)) st.pid = raw.pid;
  if (raw.site && typeof raw.site === 'object') {
    const r = raw.site;
    let w, h;
    try { w = numOr(r.w, 10, 2000); h = numOr(r.h, 10, 2000); } catch (e) { throw new Error('The lot size in this file is missing or not a number.'); }
    st.site = { kind: 'custom', name: typeof r.name === 'string' ? r.name.slice(0, 60) : 'My yard', client: typeof r.client === 'string' ? r.client.slice(0, 60) : '',
      w, h, street: STREETS[r.street] ? r.street : 'bottom', north: r.north === undefined ? 0 : toNorthDeg(r.north), streetName: typeof r.streetName === 'string' ? r.streetName.slice(0, 40) : '' };
    if (Array.isArray(r.lotPts) && r.lotPts.length >= 3 && r.lotPts.length <= 60) {
      try { st.site.lotPts = r.lotPts.map((q) => [numOr(q[0], -2000, 4000), numOr(q[1], -2000, 4000)]); } catch (e) { /* keep the rectangle */ }
    }
    if (SCALES.includes(+r.scale)) st.site.scale = +r.scale;
    cleanSite(st.site, r);
    const im = r.img;
    if (im && typeof im === 'object' && typeof im.src === 'string' && im.src.length < 6e6 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(im.src)) {
      try { st.site.img = { src: im.src, x: numOr(im.x, -2000, 4000), y: numOr(im.y, -2000, 4000), w: numOr(im.w, 1, 6000), h: numOr(im.h, 1, 6000), op: numOr(im.op, 0.05, 1, 0.6) }; } catch (e) { /* drop a broken image */ }
    }
    if (!Array.isArray(raw.wants)) st.wants = [];
  }
  st.customPlants = cleanCustomPlants(raw.customPlants);
  const localCustom = Object.fromEntries(st.customPlants.map((c) => [c.id, c]));
  const findSp = (id) => (PLANT_BY_ID[id] && !PLANT_BY_ID[id].custom ? PLANT_BY_ID[id] : localCustom[id]);
  const seen = new Set();
  raw.items.forEach((r, i) => {
    const where = `Item ${i + 1}`;
    if (!r || typeof r !== 'object') throw new Error(`${where} in the file is damaged.`);
    const t = T[r.type];
    if (!t || r.type === 'lotline') throw new Error(`${where} has a type this tool doesn't know ("${String(r.type).slice(0, 30)}").`);
    let id = typeof r.id === 'string' && r.id ? r.id.slice(0, 40) : uid();
    if (seen.has(id)) id = uid();
    seen.add(id);
    const it = { id, type: r.type };
    try {
      if (t.kind === 'line' || t.kind === 'shape') {
        const min = t.kind === 'shape' ? 3 : 2;
        if (!Array.isArray(r.pts) || r.pts.length < min || r.pts.length > 500) throw 0;
        it.pts = r.pts.map((p) => { if (!Array.isArray(p)) throw 0; return [numOr(p[0], -FAR, 2 * FAR), numOr(p[1], -FAR, 2 * FAR)]; });
        if (r.type === 'path') it.width = numOr(r.width, 1, 30, 4);
        if (r.type === 'stream') { it.width = numOr(r.width, 1, 20, 3); it.smooth = r.smooth === undefined ? true : !!r.smooth; }
        if (t.kind === 'shape') {
          const sharp = (v) => (v === 'corners' ? cornersOf(it.pts) : Array.isArray(v) ? [...new Set(v.filter((i) => Number.isInteger(i) && i >= 0 && i < it.pts.length))].sort((a, b) => a - b) : null), was = sharp(r.curve);
          it.smooth = r.smooth === undefined ? !!t.d.smooth : sharp(r.smooth) || !!r.smooth;
          if (was && !it.smooth) it.curve = was;
        }
      } else {
        it.x = numOr(r.x, -FAR, 2 * FAR); it.y = numOr(r.y, -FAR, 2 * FAR);
        if (t.kind === 'circle') it.r = numOr(r.r, 0.25, 60, t.d.r);
        if (t.kind === 'box') { it.w = numOr(r.w, 1, BIG, t.d.w); it.h = numOr(r.h, 1, BIG, t.d.h); it.rot = numOr(r.rot, -360, 360, 0); }
        if (t.kind === 'text') { it.text = typeof r.text === 'string' ? r.text.slice(0, 200) : 'Label'; it.size = numOr(r.size, 0.5, 20, 2); }
      }
    } catch (e) { throw new Error(`${where} (${t.name.toLowerCase()}) has a missing or bad position or size.`); }
    if (typeof r.label === 'string' && r.label && t.kind !== 'text') it.label = r.label.slice(0, 120);
    if (r.type === 'bubble') it.zone = ZONES[r.zone] ? r.zone : 'private';
    if (r.type === 'building') cleanBuilding(it, r);
    if (typeof r.nm === 'string' && r.nm) it.nm = r.nm.slice(0, 40);
    if (r.ex === true || (r.ex === false && r.type === 'building')) it.ex = r.ex;
    if (r.drift === true && r.type === 'bedShape') it.drift = true;
    if (inTable(STARTERS, r.sl)) it.sl = r.sl;
    if (r.type === 'patio' || r.type === 'paveShape') it.finish = FINISHES[r.finish] ? r.finish : t.d.finish;
    if (r.type === 'ground') it.finish = GROUNDS[r.finish] ? r.finish : 'mulch';
    if (r.bg === true && (r.type === 'ground' || r.type === 'lawnShape') && !st.items.some((i) => i.bg)) it.bg = true;
    if (r.type === 'path') it.finish = PATH_FINISHES[r.finish] ? r.finish : 'concrete';
    if (r.type === 'fence') { it.style = FENCE_STYLES[r.style] ? r.style : 'privacy'; it.height = numOr(r.height, 2, 12, FENCE_HEIGHT[it.style]); }
    if (r.type === 'stairs') it.style = STAIR_STYLES[r.style] ? r.style : 'stone';
    if (r.type === 'trellis') { it.style = TRELLIS[r.style] ? r.style : 'grape'; it.width = TRELLIS[it.style].cw; }
    if (r.type === 'marker') it.num = clamp(Math.round(numOr(r.num, 1, 99, 1)), 1, 99);
    if (r.type === 'gpumpkin' && r.cover) it.cover = true;
    if (r.type === 'shed') { it.style = SHED_STYLES[r.style] ? r.style : 'gable'; it.roof = SHED_ROOFS[r.roof] ? r.roof : 'shingle'; }
    if (r.type === 'gate') { it.style = FENCE_STYLES[r.style] ? r.style : 'privacy'; it.leaves = r.leaves === 2 ? 2 : 1; it.h = 2; it.w = clamp(it.w, 2, 24); if (r.flip) it.flip = true; if (r.hinge === 'r') it.hinge = 'r'; if (r.ownStyle) it.ownStyle = true; }
    if (r.type === 'wall') { it.style = WALL_STYLES[r.style] ? r.style : 'seat'; it.height = numOr(r.height, 0.5, 12, WALL_HEIGHT[it.style]); it.width = WALL_W[it.style]; it.smooth = !!r.smooth; }
    if (r.type === 'lights') { it.style = LIGHT_STYLES[r.style] ? r.style : 'bistro'; it.smooth = !!r.smooth; }
    const cats = spCats(r.type);
    if (cats.length) {
      const sp = findSp(r.sp);
      if (sp && cats.includes(sp.t)) it.sp = sp.id;
      else if (r.type !== 'bedShape') it.sp = t.d.sp;
      if (isBedType(r.type) && typeof r.rows === 'boolean') it.rows = r.rows;
      if (isBedType(r.type) && Array.isArray(r.mix)) {
        const mix = r.mix.slice(0, 12).map((m) => m && findSp(m.sp) && cats.includes(findSp(m.sp).t) ? { sp: m.sp, w: numOr(m.w, 1, 100, 1) } : null).filter(Boolean);
        if (mix.length > 1) { it.mix = mix; it.sp = mix[0].sp; }
      }
    }
    if (['perennial', 'annual', 'groundcover'].includes(r.type) && ['oval', 'rect', 'round'].includes(r.form)) it.form = r.form;
    if (isBedType(r.type) && EDGES[r.edge]) it.edge = r.edge;
    if (Number.isFinite(+r.op) && +r.op >= 0.1 && +r.op < 1) it.op = Math.round(+r.op * 100) / 100;
    if (r.locked) it.locked = true;
    if (r.hidden) it.hidden = true;
    if (st.site && r.gone === true && r.hidden && (it.ex === true || (it.type === 'building' && it.ex !== false))) it.gone = true;
    proClean(it, r);
    st.items.push(it);
  });
  if (!(raw.version >= 3)) st.items = st.items.map((it, i) => [it, i]).sort((a, b) => (T[a[0].type].band - T[b[0].type].band) || (a[1] - b[1])).map(([it]) => it);
  if (inTable(BEFORE_GROUND, raw.before)) st.before = raw.before;
  proCleanState(st, raw);
  return st;
}

/* ------------------------------------------------------------------ plan SVG */
const svg = $('plan');
svg.setAttribute('xmlns', NS);
svg.innerHTML = DEFS +
  `<defs id="turfDefs"></defs><rect id="sheetShade" fill="#000" fill-opacity="0.28"/><rect id="sheetRect" fill="#fff"/>` +
  `<g id="gImg" pointer-events="none"></g><g id="gBase" pointer-events="none"></g><g id="gGrid" pointer-events="none"></g><g id="gDesign"></g><g id="gSun" pointer-events="none"></g><g id="gWords"></g><g id="gNotes"></g><g id="gTags"></g>` +
  `<g id="gSite" pointer-events="none"></g>` +
  `<g id="gDiagram"></g><g id="gNight" pointer-events="none"></g><g id="gOver"></g>`;
const gImg = $('gImg'), gBase = $('gBase'), gGrid = $('gGrid'), gSite = $('gSite'), gDesign = $('gDesign'), gDiagram = $('gDiagram'), gNotes = $('gNotes'), gOver = $('gOver');
const css = document.createElement('style');
css.textContent = `
#plan.sel [data-id]{cursor:move}
#plan [data-h]{cursor:grab}
#plan [data-h^="m"]{cursor:copy}
#plan.place{cursor:crosshair}
#plan.hand,#plan.space,#plan.space [data-id],#plan.hand [data-id]{cursor:grab}
#plan.panning,#plan.panning [data-id]{cursor:grabbing}
.dlg .btnrow{margin-top:12px}
.dlg .warn{background:#3A3320;border:1px solid #8A7428;color:#F5E3A3;padding:8px 10px;border-radius:3px}
.dlg .err{background:#3D2320;border:1px solid #8E4338;color:#F6C2B9;padding:8px 10px;border-radius:3px}
.dlg .fmt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.dlg .fmt.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.dlg .fmt .btn{flex-direction:column;justify-content:center;min-height:60px;text-align:center;font-size:13px}
.dlg .fmt .btn small{font-weight:400;color:var(--muted);font-size:12px}
.dlg .fmt .btn.gold small{color:#3D3300}
.dlg .newpick .btn{padding:10px 8px;gap:4px}
.dlg .preview{background:#1A1B19;border:1px solid #000;padding:12px;border-radius:2px;margin-bottom:10px}
.dlg .preview img{max-height:46vh;background:#fff;margin:0 auto}
.dlg .keys{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}
.dlg .keys div{display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:3px 0}
.props-h{display:flex;align-items:center;gap:8px;font-family:var(--display);font-weight:500;font-size:14px;margin:0 0 10px;text-transform:uppercase;letter-spacing:.05em}
.props-h .chip{width:28px;height:24px}.props-h .chip svg{width:26px;height:22px}
.mixrow{display:flex;align-items:center;gap:5px;margin-bottom:5px}
.sw6{width:14px;height:14px;border-radius:2px;flex:none;outline:1px solid #000}
.obj .grip{display:grid;place-items:center;width:14px;color:var(--dim)}
.obj .grip svg{width:14px;height:14px;stroke:currentColor;stroke-width:3;stroke-linecap:round}
.obj{touch-action:none;cursor:grab}
.obj.dragging{opacity:.5}
.obj.dropline{box-shadow:inset 0 2px 0 var(--gold)}
.obj.dropline.below{box-shadow:inset 0 -2px 0 var(--gold)}
.objhead{display:flex;justify-content:space-between;gap:8px;padding:6px 10px 4px;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);background:#262724}
.objhead span{font-weight:400;letter-spacing:0;text-transform:none}
.dlg .northrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dlg .northrow>input{width:76px;height:30px;padding:3px 7px;border:1px solid var(--line-2);border-radius:2px;background:var(--well);color:var(--text);font-size:15px}
.dlg .northpick{display:flex;align-items:center;gap:10px;flex:1 1 100%}
.dlg .northpick>svg{width:56px;height:56px;flex:none;background:#fff;border-radius:3px}
.dlg .northpick .seg button{height:26px;padding:0 8px;white-space:nowrap;font-size:12px}
.dlg .northpick .seg{flex-wrap:nowrap}
.dlg .exgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
.dlg .exf{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 12px}.dlg .exf .field:has([data-title="address"]){grid-column:1/-1}
#dlg .toast{position:fixed}
@media (min-width:641px) and (min-height:540px){   /* a tall window: its title, its message and its buttons stay in view, only the middle scrolls */
  dialog.framed[open]{overflow:hidden;max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px)}
  .framed .dlg{display:flex;flex-direction:column;max-height:calc(100vh - 26px);max-height:calc(100dvh - 26px)}
  .framed .dlg>*{flex:none}
  .framed .dlg>.exgrid{flex:0 1 auto;min-height:0;overflow-y:auto;margin:0 -10px 0 -3px;padding:0 10px 2px 3px}
  .framed .dlg>.fmt{margin-top:0;border-top:1px solid var(--line-2);padding-top:12px}
  .framed .dlg>.btnrow{justify-content:flex-end;margin-top:0}.framed .dlg>.btnrow .btn{flex:0 0 132px}
  #dlg.framed .toast{position:absolute;left:18px;bottom:13px;transform:none;max-width:calc(100% - 180px)}   /* beside Close, under the button that was clicked */
}
.dlg .exgrid .preview img{max-height:48vh}
.dlg [aria-invalid="true"]{border-color:#E0705F !important;box-shadow:0 0 0 1px #E0705F}
@media (max-width:640px){.dlg .exgrid{grid-template-columns:1fr}.dlg .fmt.four{grid-template-columns:1fr 1fr}}
.shapeseg button{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;white-space:nowrap}
.shapeseg svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#optCtx{display:flex;align-items:center;gap:8px;flex:none}
#optCtx .edgesel{height:24px;padding:0 6px;border:1px solid var(--line-2);border-radius:3px;background:#2B2C29;color:var(--text);font-size:12px}
@media (min-width:1001px){#optCtx[hidden]{display:none}}
.optnote{font-size:12px;color:var(--dim);white-space:nowrap}
.dragghost{position:fixed;z-index:80;pointer-events:none;display:none;align-items:center;gap:8px;padding:4px 10px 4px 4px;background:#111210;border:1px solid #4A4C46;border-radius:3px;color:var(--text);font-size:13px;transform:translate(-20%,-50%);box-shadow:0 6px 18px rgba(0,0,0,.45);opacity:.92}
.dragghost.show{display:flex}
.dragghost.over{border-color:var(--gold)}
.dragghost .thumb{width:36px;height:36px;border-radius:3px;background:#F4F3EE;display:grid;place-items:center}
.dragghost .thumb svg{width:34px;height:34px}
.libhow{margin:0;padding:7px 10px;font-size:12px;color:var(--muted);border-bottom:1px solid #22231F}
.mixrow .chip{width:26px;height:24px;border-radius:2px;background:#F4F3EE}.mixrow .chip svg{width:24px;height:22px}
.mixrow select{flex:1;min-width:0;height:28px;padding:3px 6px;border:1px solid var(--line-2);border-radius:2px;background:var(--well);color:var(--text)}
.mixrow input{width:52px;height:28px;padding:3px 5px;border:1px solid var(--line-2);border-radius:2px;background:var(--well);color:var(--text)}
.yours{font-family:var(--display);font-size:9.5px;font-weight:600;letter-spacing:.08em;color:#1A1A1A;background:var(--gold);border-radius:2px;padding:0 4px;margin-left:4px;vertical-align:1px}
.plant .pn .yours{display:inline-block;font-size:9.5px;color:#1A1A1A}
.dlg .sunpick{display:flex;gap:14px;flex-wrap:wrap}.dlg .sunpick label{display:flex;gap:5px;align-items:center;font-size:14px;text-transform:none;letter-spacing:0;color:var(--text);font-weight:400}
.dlg input[type=color]{height:30px;padding:2px;width:100%}
.dlg .field input[type=checkbox]{width:15px;height:15px;padding:0;margin:0;flex:none;accent-color:var(--green-hi)}
.dlg .field label.check{align-items:center;font-size:14px;text-transform:none;letter-spacing:0;color:var(--text)}
.want{display:flex;align-items:flex-start;gap:4px}
.want .check{flex:1;min-width:0}
.want .wb{display:flex;opacity:0;transition:opacity .12s}
.want:hover .wb,.want:focus-within .wb{opacity:1}
@media (hover:none){.want .wb{opacity:1}}
.want .iconbtn{width:22px;height:22px}
.want .iconbtn svg{width:13px;height:13px}
.wedit{flex:1;min-width:0;height:28px;padding:3px 7px;border:1px solid var(--line-2);border-radius:2px;background:var(--well);color:var(--text)}
@media (max-width:560px){.dlg .fmt,.dlg .fmt.four{grid-template-columns:1fr}.dlg .keys{grid-template-columns:1fr}}
`;
document.head.appendChild(css);

/* ------------------------------------------------------------------ view / zoom / rulers */
const OVER = 160;   // px of plan drawn beyond each edge of the viewport (matches #plan in the template)
const viewport = svg.parentElement;
let sizeCache = null;
function size() {
  if (!sizeCache) {
    const r = viewport.getBoundingClientRect();
    sizeCache = { W: Math.max(1, r.width), H: Math.max(1, r.height), L: r.left, T: r.top };
    requestAnimationFrame(() => { sizeCache = null; });
  }
  return sizeCache;
}
addEventListener('scroll', () => { sizeCache = null; }, true);
addEventListener('resize', () => { sizeCache = null; });
let baked = null, bakeTimer = 0;
/* draw the plan sharp at the current view */
function bakeView() {
  clearTimeout(bakeTimer); bakeTimer = 0;
  const { W, H } = size();
  /* a fixed pixel size: a percentage-sized SVG is re-laid out, all of it, by every layout pass anywhere on the page */
  const pw = n(W + 2 * OVER) + 'px', ph = n(H + 2 * OVER) + 'px';
  if (svg.style.width !== pw) svg.style.width = pw;
  if (svg.style.height !== ph) svg.style.height = ph;
  const vb = `${n(view.cx - (W / 2 + OVER) / view.k)} ${n(view.cy - (H / 2 + OVER) / view.k)} ${n((W + 2 * OVER) / view.k)} ${n((H + 2 * OVER) / view.k)}`;
  if (svg.getAttribute('viewBox') !== vb) svg.setAttribute('viewBox', vb);
  if (svg.style.transform) svg.style.transform = '';
  baked = { cx: view.cx, cy: view.cy, k: view.k, W, H };
}
/* live = part of a pan / zoom gesture: move the drawn plan with a GPU transform and redraw sharp once the gesture pauses */
function applyView(live) {
  const { W, H } = size();
  let slid = false;
  if (live && baked && baked.W === W && baked.H === H) {
    const s = view.k / baked.k, tx = (baked.cx - view.cx) * view.k, ty = (baked.cy - view.cy) * view.k;
    const covered = (W / 2 + OVER) * s - Math.abs(tx) >= W / 2 && (H / 2 + OVER) * s - Math.abs(ty) >= H / 2;
    if (covered && s > 0.45 && s < 2.6) {
      svg.style.transform = s === 1 && !tx && !ty ? '' : `translate(${n(tx)}px,${n(ty)}px) scale(${Math.round(s * 1e4) / 1e4})`;
      clearTimeout(bakeTimer); bakeTimer = setTimeout(bakeView, 140);
      slid = true;
    }
  }
  if (!slid) bakeView();
  renderOverlay(); renderRulers(); renderNavRect();
  const z = `Zoom <b>${Math.round(view.k / PX * 100)}%</b>`;
  if ($('sbZoom').innerHTML !== z) $('sbZoom').innerHTML = z;
}
function settleView() { if (bakeTimer) bakeView(); }
function fitK() { const { W, H } = size(), F = fitRect(); return Math.min(W / F.w, H / F.h) * 0.96; }
function fit() { const F = fitRect(); view.k = fitK(); view.cx = F.x + F.w / 2; view.cy = F.y + F.h / 2; applyView(); }
function toWorld(cx, cy) { const { W, H, L, T: Tp } = size(); return [view.cx + (cx - L - W / 2) / view.k, view.cy + (cy - Tp - H / 2) / view.k]; }
function zoomAt(sx, sy, f, live) {
  const p = toWorld(sx, sy), { W, H, L, T: Tp } = size();
  view.k = clamp(view.k * f, fitK() * 0.4, 160);
  view.cx = p[0] - (sx - L - W / 2) / view.k; view.cy = p[1] - (sy - Tp - H / 2) / view.k;
  applyView(live);
}
function zoomCenter(f) { const { W, H, L, T: Tp } = size(); zoomAt(L + W / 2, Tp + H / 2, f); }
function zoomActual() { view.k = PX; applyView(); }
function centerOn(p) { view.cx = p[0]; view.cy = p[1]; if (view.k < fitK() * 1.6) view.k = fitK() * 1.6; applyView(); }
function rulerMarks(len, w0, k, vertical) {
  const major = [1, 2, 5, 10, 20, 50].find((s) => s * k >= 56) || 50;
  const minor = major / (major % 5 === 0 ? 5 : 2);
  let d = '', txt = '';
  for (let v = Math.ceil(w0 / minor) * minor; (v - w0) * k <= len; v += minor) {
    const px = n((v - w0) * k) + 0.5;
    const isMaj = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    const L = isMaj ? 20 : (Math.abs(v / (major / 2) - Math.round(v / (major / 2))) < 1e-6 ? 8 : 5);
    d += vertical ? `M${20 - L},${px}H20` : `M${px},${20 - L}V20`;
    if (isMaj) { const lab = Math.round(v * 10) / 10; txt += vertical ? `<text x="9" y="${px + 3}" transform="rotate(-90 9 ${px + 3})">${lab}</text>` : `<text x="${px + 3}" y="9">${lab}</text>`; }
  }
  return `<path d="${d}" stroke="#7D8077" stroke-width="1" fill="none"/><g fill="#A9ACA2" font-size="9" font-family="'Source Sans 3',Arial,sans-serif">${txt}</g>` +
    `<line id="${vertical ? 'rlCur' : 'rtCur'}" ${vertical ? 'x1="0" x2="20"' : 'y1="0" y2="20"'} stroke="#FFCE00" stroke-width="1" visibility="hidden"/>`;
}
let rulerRaf = 0, rulerKey = '';
function renderRulers() {   // at most once a frame, and only when the view really changed
  if (rulerRaf) return;
  rulerRaf = requestAnimationFrame(() => {
    rulerRaf = 0;
    const top = $('rulerTop'), left = $('rulerLeft');
    if (!top || !top.clientWidth) return;
    const { W, H } = size(), key = [W, H, n(view.cx), n(view.cy), view.k].join(',');
    if (key === rulerKey) return;
    rulerKey = key;
    top.innerHTML = rulerMarks(W, view.cx - W / 2 / view.k, view.k, false);
    left.innerHTML = rulerMarks(H, view.cy - H / 2 / view.k, view.k, true);
  });
}
function trackCursor(p) {
  const { W, H } = size(), rt = $('rtCur'), rl = $('rlCur');
  if (p) {
    $('sbXY').innerHTML = `X <b>${p[0].toFixed(1)}</b> ft &nbsp; Y <b>${p[1].toFixed(1)}</b> ft`;
    const x = n((p[0] - (view.cx - W / 2 / view.k)) * view.k) + 0.5, y = n((p[1] - (view.cy - H / 2 / view.k)) * view.k) + 0.5;
    if (rt) { rt.setAttribute('x1', x); rt.setAttribute('x2', x); rt.setAttribute('visibility', 'visible'); }
    if (rl) { rl.setAttribute('y1', y); rl.setAttribute('y2', y); rl.setAttribute('visibility', 'visible'); }
  } else {
    $('sbXY').innerHTML = 'X <b>—</b> &nbsp; Y <b>—</b>';
    if (rt) rt.setAttribute('visibility', 'hidden');
    if (rl) rl.setAttribute('visibility', 'hidden');
  }
}

/* ------------------------------------------------------------------ navigator */
const nav = $('nav');
nav.innerHTML = `<svg id="navSvg" preserveAspectRatio="xMidYMid meet" pointer-events="none">` +
  `<rect id="navBg" fill="#fff"/>` +
  '<g id="navBase"></g><g id="navItems"></g></svg>' +
  '<div id="navRect"></div>';
/* each item as a flat footprint in its own color: enough to find your way, cheap to redraw */
function navColor(it) {
  const t = T[it.type], sp = PLANT_BY_ID[it.sp];
  if (it.type === 'lawn' || it.type === 'lawnShape') return (sp && sp.c) || '#7DAA5B';
  if (it.type === 'ground') return { mulch: '#7A5236', flowers: '#A8697A', cover: '#5E9A48', meadow: '#94AA58', woodland: '#8A6A44', straw: '#A9764A', soil: '#5E4634' }[it.finish] || (GROUNDS[it.finish] || GROUNDS.mulch).tint;
  if (t.plant && !t.bed) return (sp && sp.c) || t.tint || '#5E9C6B';
  if (isBedType(it.type)) return '#6B4A32';
  if (it.type === 'pondShape' || it.type === 'stream' || /^pool/.test(it.type) || it.type === 'hottub') return '#4F9FC4';
  if (it.type === 'building') return '#B9B3A8';
  if (it.type === 'fence' || it.type === 'wall') return '#7A5B3C';
  if (it.type === 'lights') return '#E0B23A';
  if (layerOf(it) === 'diagram') return '#C98A2B';
  return t.tint || '#B8B0A0';
}
function navBaseMarkup() {
  const L = lot();
  let s = `<path d="${ptsD(L.poly)}Z" fill="#F4F2EA" stroke="#55584F" stroke-width="0.5" stroke-dasharray="2 1"/>`;
  if (isScott()) s += '<rect x="-6" y="112" width="94" height="9" fill="#DAD8D2"/><rect x="0" y="107" width="82" height="3.5" fill="#E6E3DB"/><path d="M16,80H32V107H16Z" fill="#E6E3DB"/>';
  for (const b of buildingPolys()) if (!b.id) s += `<path d="${ptsD(b.poly)}Z" fill="#B9B3A8" stroke="#3A3A36" stroke-width="0.5"/>`;
  return s;
}
function navMarkup() {
  let s = '';
  for (const it of state.items) {
    if (it.hidden || T[it.type].sys || T[it.type].note || !(layerOf(it) === 'design' ? view.design && proShown(it) : view.diagram)) continue;
    const t = T[it.type], c = navColor(it), dia = layerOf(it) === 'diagram';
    if (t.kind === 'circle') s += `<circle cx="${n(it.x)}" cy="${n(it.y)}" r="${n(it.r)}" fill="${c}"${t.tree ? ' fill-opacity="0.8"' : ''}/>`;
    else if (t.kind === 'box') s += dia ? `<ellipse cx="${n(it.x)}" cy="${n(it.y)}" rx="${n(it.w / 2)}" ry="${n(it.h / 2)}" fill="none" stroke="${c}" stroke-width="0.6" transform="rotate(${n(it.rot || 0)} ${n(it.x)} ${n(it.y)})"/>` : `<rect x="${n(it.x - it.w / 2)}" y="${n(it.y - it.h / 2)}" width="${n(it.w)}" height="${n(it.h)}" rx="${isBedType(it.type) && bedForm(it) === 'oval' ? n(Math.min(it.w, it.h) / 2) : 0.3}" fill="${c}" transform="rotate(${n(it.rot || 0)} ${n(it.x)} ${n(it.y)})"/>`;
    else if (t.kind === 'shape') s += `<path d="${shapeD(it.pts, it.smooth)}" fill="${c}"/>`;
    else if (t.kind === 'line') s += `<path d="${ptsD(it.pts)}" fill="none" stroke="${c}" stroke-width="${n(Math.max(0.8, it.width || 0))}" stroke-linejoin="round"/>`;
  }
  return s;
}
let navKey = '', navBaseKey = '', navTimer = 0;
function renderNav() {   // off the critical path: redrawn shortly after the plan settles
  clearTimeout(navTimer);
  navTimer = setTimeout(() => { const el = $('navItems'); if (!el || !nav.clientWidth) return; const s = navMarkup(), b = navBaseMarkup(); if (b !== navBaseKey) { navBaseKey = b; $('navBase').innerHTML = b; } if (s !== navKey) { navKey = s; el.innerHTML = s; } renderNavRect(); }, 120);
}
/* where the navigator's drawing sits inside its box: scale (px per ft) and offsets */
function navFrame() {
  const F = fitRect(), w = nav.clientWidth, h = nav.clientHeight, vw = F.w + 4, vh = F.h + 4;
  const s = Math.min(w / vw, h / vh) || 1;
  return { s, ox: (w - vw * s) / 2 - (F.x - 2) * s, oy: (h - vh * s) / 2 - (F.y - 2) * s };
}
/* the red view box is its own little layer, so moving it never repaints the navigator drawing */
function renderNavRect() {
  const r = $('navRect');
  if (!r || !nav.clientWidth) return;
  const { W, H } = size(), f = navFrame();
  const w = Math.max(4, W / view.k * f.s), h = Math.max(4, H / view.k * f.s);
  r.style.width = n(w) + 'px'; r.style.height = n(h) + 'px';
  r.style.transform = `translate(${n(f.ox + (view.cx - W / 2 / view.k) * f.s)}px,${n(f.oy + (view.cy - H / 2 / view.k) * f.s)}px)`;
}
function navTo(e) {
  const r = nav.getBoundingClientRect(), f = navFrame();
  view.cx = (e.clientX - r.left - f.ox) / f.s; view.cy = (e.clientY - r.top - f.oy) / f.s;
  applyView(true);
}
nav.addEventListener('pointerdown', (e) => { nav.setPointerCapture(e.pointerId); navTo(e); nav.dataset.drag = '1'; });
nav.addEventListener('pointermove', (e) => { if (nav.dataset.drag) navTo(e); });
nav.addEventListener('pointerup', () => { delete nav.dataset.drag; settleView(); });


/* ------------------------------------------------------------------ base plan: Scott lab house or the student's own lot */
const HOUSE_IDX = CORE.base.findIndex((e) => e.startsWith('<polygon'));
const isNoteText = (e) => /<text[^>]*>(DRIVEWAY|PUBLIC SIDEWALK)<\/text>/.test(e);
const BASE_LOT = CORE.base.slice(0, HOUSE_IDX).filter((e) => !isNoteText(e)).join(''), BASE_FLOOR = CORE.base.slice(HOUSE_IDX).join('');
const BASE_NOTES = CORE.base.slice(0, HOUSE_IDX).filter(isNoteText).join('');
/* core.json site layer: 0-13 lot dimensions, 14-46 overhead electric, service drop and underground line, 47+ elevations */
const UTIL_FROM = CORE.site.findIndex((e) => /<line[^>]*y1="143\.4"/.test(e)), UTIL_TO = CORE.site.findIndex((e) => /FF EL\./.test(e));
const SITE_UTIL = CORE.site.slice(UTIL_FROM, UTIL_TO).join('');
const SITE_NOTES = CORE.site.slice(0, UTIL_FROM).concat(CORE.site.slice(UTIL_TO)).join('');
/* hip roof on a rectangle: faces shaded as if lit from the south (page right) */
function hipRoof(x1, y1, x2, y2, o) {
  const w = x2 - x1, h = y2 - y1;
  if (o.render) return `<g transform="translate(${x1} ${y1})">${roofSkin(roofOf([[0, 0], [w, 0], [w, h], [0, h]], 'hip'), 'tan', ROOF_COLORS.tan[1])}</g>`;
  const r = Math.min(w, h) / 2, R1 = [x1 + r, y1 + r], R2 = w >= h ? [x2 - r, y1 + r] : [x1 + r, y2 - r];
  return `<rect x="${n(x1)}" y="${n(y1)}" width="${n(w)}" height="${n(h)}" fill="${o.color ? '#EFEEE9' : '#fff'}"/><path d="M${n(R1[0])},${n(R1[1])}L${n(R2[0])},${n(R2[1])}M${n(x1)},${n(y1)}L${n(R1[0])},${n(R1[1])}M${n(x2)},${n(y1)}L${n(w >= h ? R2[0] : R1[0])},${n(w >= h ? R2[1] : R1[1])}M${n(x1)},${n(y2)}L${n(w >= h ? R1[0] : R2[0])},${n(w >= h ? R1[1] : R2[1])}M${n(x2)},${n(y2)}L${n(R2[0])},${n(R2[1])}" stroke="${INK}" stroke-width="0.14" fill="none"/>`;
}
/* the Scott house in the Rendered style: the same plan as the line drawing, with shingles, a brick chimney and real equipment */
function scottHouse() {
  const K = new Laid(), R = (x0, y0, x1, y1) => wound([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), o = { render: true }, rng = rngFor('scott'), sh = (q, k) => softShade(K, q, k);
  let s = castShadow(`${ptsD(HOUSE)}Z${ptsD(GARAGE)}Z`, 1.8, 1, 0.34) + hipRoof(14, 53, 34, 80, o) +
    `<g transform="translate(34 44)">${roofSkin({ faces: [{ n: [0, -1], pts: [[0, 0], [25, 0], [25, 3.1], [0, 3.1]] }], lines: [], walls: [[0, 0], [25, 0], [25, 3.1], [0, 3.1]] }, 'tan', ROOF_COLORS.tan[1])}</g>` + hipRoof(34, 47, 75, 74, o);   // the rear bay tucks in under the main roof
  const ch = R(75.05, 57, 76.65, 63); sh(ch, 1.1); K.fill(1, ch, '#7E4334');                                             // chimney: a ring of bricks, a crown, two flues
  for (const [x0, y0, x1, y1] of [[75.05, 57, 76.65, 57.36], [75.05, 62.64, 76.65, 63]]) for (let i = 0; i < 2; i++) K.fill(2, R(x0 + i * 0.8 + 0.02, y0 + 0.02, x0 + i * 0.8 + 0.78, y1 - 0.02), ['#A65D47', '#985240', '#B26B53'][Math.floor(rng() * 3)]);
  for (const x of [75.05, 76.29]) for (let i = 0; i < 7; i++) K.fill(2, R(x + 0.02, 57.38 + i * 0.754, x + 0.34, 57.38 + i * 0.754 + 0.72), ['#A65D47', '#985240', '#B26B53'][Math.floor(rng() * 3)]);
  const crown = R(75.41, 57.38, 76.29, 62.62); K.fill(3, crown, '#B8B1A4'); K.rim(4, crown, 0.08);
  for (const y of [58.6, 61.4]) { const f = R(75.55, y - 0.55, 76.15, y + 0.55); K.fill(5, f, '#B4714F'); K.rim(6, f, 0.09); K.fill(6, inset(f, 0.12), '#2A211C'); }
  const ac = R(76.4, 50.6, 78.8, 53), gas = R(70.3, 74.45, 71.7, 75.45), fan = [77.6, 51.8];                               // A/C unit and gas meter: things to screen with plants
  sh(ac, 0.9); K.fill(1, ac, '#8E9492'); K.fill(2, inset(ac, 0.06), '#C9CDCA'); K.rim(3, ac, 0.1);
  K.dot(4, fan, '#767D7B', 2); K.dot(5, fan, '#3A403F', 1.84);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, f = (r, t) => [fan[0] + r * Math.cos(a + t), fan[1] + r * Math.sin(a + t)]; K.fill(6, [f(0.15, 0), f(0.82, 0.12), f(0.86, 0.62), f(0.2, 0.9)], '#6B7371'); }
  K.dot(7, fan, '#9AA19F', 0.42); K.dot(8, [fan[0] + 0.04, fan[1] - 0.04], '#C6CBC8', 0.2);
  for (const r of [0.32, 0.5, 0.68, 0.86]) K.add(9, 'fill="none" stroke="#DDE1DE" stroke-width="0.035" stroke-opacity="0.85"', `M${fan[0] - r},${fan[1]}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`);
  sh(gas, 0.7); K.fill(1, gas, '#7F8583'); K.fill(2, inset(gas, 0.05), '#A9AFAC'); K.rim(3, gas, 0.08); K.line(4, [[70.5, 75.25], [71.5, 75.25]], '#C2A24B', 0.12); K.dot(5, [71, 74.85], '#E9ECE8', 0.42); K.line(6, [[71, 74.85], [71.12, 74.74]], '#3A3F3E', 0.05);
  s += K.out();
  const door = (k, x, y, w, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${doorLook(k, w, a)}</g>`;
  return s + door('door', 51.5, 74, 3, 180) + door('door', 53.5, 44, 3, 0) + door('slide', 68.5, 47, 7, 0) + door('garage', 24, 80, 16, 180) + door('side', 20.5, 53, 3, 0);
}
function cleanHouse(o) {
  const ink = '#222', paper = '#fff', lab = (x, y, t, fs, w) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="${w || 600}" font-size="${fs}" letter-spacing="0.05em" fill="${INK}" paint-order="stroke" stroke="${o.render ? '#E6E1D8' : '#fff'}" stroke-width="${n(fs * 0.3)}" stroke-linejoin="round">${t}</text>`;
  const names = lab(54.5, 57.2, 'SCOTT RESIDENCE', 1.6) + lab(24, 66.5, 'GARAGE', 1.5);
  if (o.render) return scottHouse() + names;
  let s = hipRoof(14, 53, 34, 80, o) + hipRoof(34, 47, 75, 74, o);   // garage; house, main block
  s += `<path d="M34,44H59V47H34Z" fill="${o.color ? '#EFEEE9' : '#fff'}" stroke="${INK}" stroke-width="0.14"/>`;  // rear bay
  s += `<rect x="75" y="57" width="1.6" height="6" fill="${paper}" stroke="${ink}" stroke-width="0.15"/>`;   // chimney
  s += `<path d="${ptsD(GARAGE)}Z" fill="none" stroke="${ink}" stroke-width="0.34"/><path d="${ptsD(HOUSE)}Z" fill="none" stroke="${ink}" stroke-width="0.4" stroke-linejoin="miter"/>`;
  // doors: openings in the wall with a stoop, so students can see where walks must go
  const gap = (x1, y1, x2, y2) => `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${paper}"/>`;
  s += gap(50, 73.7, 53, 74.3) + `<rect x="49.5" y="74.3" width="4" height="2.2" rx="0.2" fill="${paper}" stroke="${ink}" stroke-width="0.1"/>`;
  s += gap(52, 43.7, 55, 44.3) + `<rect x="51.5" y="41.5" width="4" height="2.2" rx="0.2" fill="${paper}" stroke="${ink}" stroke-width="0.1"/>`;
  s += gap(65, 46.7, 72, 47.3) + `<path d="M65,46.85H72M65,47.15H72" stroke="${ink}" stroke-width="0.09"/>`;
  s += gap(19, 52.7, 22, 53.3) + gap(16, 79.7, 32, 80.3) + `<path d="M16,80H32" stroke="${ink}" stroke-width="0.12" stroke-dasharray="0.8 0.5"/>`;
  // A/C and gas meter: things to screen with plants
  s += `<rect x="76.4" y="50.6" width="2.4" height="2.4" fill="#fff" stroke="${ink}" stroke-width="0.12"/><path d="M76.4,50.6L78.8,53M78.8,50.6L76.4,53" stroke="${ink}" stroke-width="0.07"/>`;
  s += `<rect x="70.3" y="74.45" width="1.4" height="1" fill="#fff" stroke="${ink}" stroke-width="0.12"/>`;
  return s + names;
}
/* small notes on the clean house; they live on the Notes & labels layer */
function houseNotes() {
  const lab = (x, y, t, fs) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="500" font-size="${fs}" letter-spacing="0.05em" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="${n(fs * 0.3)}" stroke-linejoin="round">${t}</text>`;
  return lab(54.5, 58.9, '2-STORY', 1) + lab(51.5, 77.4, 'FRONT DOOR', 0.85) + lab(53.5, 40.6, 'BACK DOOR', 0.85) + lab(68.5, 45.6, 'SLIDING DOORS', 0.85) + lab(80.2, 51.8, 'A/C', 0.85) + lab(71, 76.3, 'GAS', 0.75);
}
function customBase(o) {
  const yet = state.site.lotk && state.site.lotk.k === 'own' && !state.site.lotPts;   // the property line is still to be drawn
  return roadMarkup(o) + `<path d="${ptsD(lotPoly())}Z" fill="none" stroke="${INK}" stroke-width="0.19"${yet ? ' stroke-opacity="0.35" stroke-dasharray="1.2 1.2"' : ' stroke-dasharray="2.7 0.5 0.4 0.5 0.4 0.5"'} stroke-linejoin="round"/>`;
}
function northArrow(x, y, size) {
  const st = arrowStyle();
  return northSymbol(x, y, size, northDeg(), st) + (st === 'classic' ? `<text x="${n(x)}" y="${n(y + size * 1.45)}" text-anchor="middle" font-family="${FONT}" font-size="${n(size * 0.42)}" font-weight="600" letter-spacing="0.08em" fill="${INK}">NORTH</text>` : '');
}
function customSite() {
  const L = lot();
  const dim = (x1, y1, x2, y2, label, vert) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return `<path d="M${n(x1)},${n(y1)}L${n(x2)},${n(y2)}" stroke="${INK}" stroke-width="0.09"/>` +
      (vert ? `<path d="M${n(x1 - 0.7)},${n(y1)}h1.4M${n(x2 - 0.7)},${n(y2)}h1.4" stroke="${INK}" stroke-width="0.09"/>` : `<path d="M${n(x1)},${n(y1 - 0.7)}v1.4M${n(x2)},${n(y2 - 0.7)}v1.4" stroke="${INK}" stroke-width="0.09"/>`) +
      `<text x="${n(mx)}" y="${n(my)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-size="1.5" font-weight="500" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="0.8"${vert ? ` transform="rotate(-90 ${n(mx)} ${n(my)})"` : ''}>${label}</text>`;
  };
  const ftl = (v) => `${Math.floor(v)}'-${Math.round((v % 1) * 12)}"`;
  const sw = state.site.street;
  if (state.site.lotPts) {
    /* each side's length, outside the line; along a street it goes inside, clear of the sidewalk and the curb */
    const on = streetSides(state.site, L.poly);
    let t = '';
    for (const e of lotSides(L.poly)) {
      if (e.len < 2) continue;
      let ang = e.ang * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const k = on[L.poly.findIndex((q) => dist(q, e.a) < 0.01)] ? -1.6 : 1.6, tx = e.mid[0] + e.out[0] * k, ty = e.mid[1] + e.out[1] * k;
      t += `<text x="${n(tx)}" y="${n(ty)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-size="1.4" font-weight="500" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="0.7" transform="rotate(${n(ang)} ${n(tx)} ${n(ty)})">${e.r ? `R ${ftl(e.r)}` : ftl(e.len)}</text>`;
    }
    return t + northArrow(L.x2 - 4, L.y1 + 5, 2.4);
  }
  return dim(0, sw === 'top' ? L.h + 3.5 : -3.5, L.w, sw === 'top' ? L.h + 3.5 : -3.5, ftl(L.w)) + dim(sw === 'left' ? L.w + 3.5 : -3.5, 0, sw === 'left' ? L.w + 3.5 : -3.5, L.h, ftl(L.h), true) +
    northArrow(sw === 'right' ? 4 : L.w - 4, sw === 'top' ? L.h - 5 : 5, 2.4);
}
function imageMarkup() {
  const im = !isScott() && state.site.img;
  return im ? `<image href="${im.src}" x="${n(im.x)}" y="${n(im.y)}" width="${n(im.w)}" height="${n(im.h)}" opacity="${im.op}" preserveAspectRatio="none"/>` : '';
}
function baseMarkup(o) {
  if (!isScott()) return customBase(o);
  const paved = o.render ? streetLook('M-5,112H87V121H-5Z', 'M-5,112H87', [-5, 112, 87, 121]) +
    `<rect x="0" y="107" width="82" height="3.5" fill="url(#ld-concrete)" stroke="#77736A" stroke-width="0.1"/>${unrepeat('concrete', 'M0,107H82V110.5H0Z', [0, 107, 82, 110.5], o, 'walk')}<path d="${ptsD(DRIVE_POLY)}Z" fill="url(#ld-concrete)" stroke="#77736A" stroke-width="0.12"/>${unrepeat('concrete', ptsD(DRIVE_POLY) + 'Z', bbOf(DRIVE_POLY), o, 'drive')}` +
    `<text x="41" y="117.3" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="2" letter-spacing="0.3em" fill="#2A2A28">${esc((CORE.base.find((e) => /letter-spacing="0.3em"/.test(e)) || '').replace(/<[^>]+>/g, '') || 'STREET')}</text>` : '';
  return `<g transform="${CORE_T}">${BASE_LOT}${view.floor ? BASE_FLOOR : ''}</g>` + paved + (view.floor ? '' : cleanHouse(o));
}
function siteMarkup() {
  if (!isScott()) return view.site ? customSite() : '';
  let s = '';
  if (view.util) s += `<g transform="${CORE_T}">${SITE_UTIL}</g>`;
  if (view.site) s += `<g transform="${CORE_T}">${SITE_NOTES}${view.floor ? '' : BASE_NOTES}</g>` + (view.floor ? '' : houseNotes());
  return s;
}
let baseKey = '', overKey = '';
function renderBase() {
  const o = drawOpts();
  const key = [isScott() ? 'scott' : JSON.stringify(Object.assign({}, state.site, { img: state.site.img ? [state.site.img.x, state.site.img.y, state.site.img.w, state.site.img.op, state.site.img.src.length] : 0 })), view.style, view.floor, view.site, view.util, SUN_MODE].join('|');
  if (key === baseKey) return;
  baseKey = key;
  gBase.innerHTML = baseMarkup(o);
  $('turfDefs').innerHTML = turfClipDefs();
  gSite.innerHTML = siteMarkup();
  gImg.innerHTML = imageMarkup();
  const F = fitRect(), r = $('sheetRect'), rs = $('sheetShade');
  r.setAttribute('x', F.x - 2); r.setAttribute('y', F.y - 2); r.setAttribute('width', F.w + 4); r.setAttribute('height', F.h + 4);
  rs.setAttribute('x', F.x - 1.5); rs.setAttribute('y', F.y - 1.3); rs.setAttribute('width', F.w + 4); rs.setAttribute('height', F.h + 4);
  const ns = $('navSvg'), nb = $('navBg');
  ns.setAttribute('viewBox', `${F.x - 2} ${F.y - 2} ${F.w + 4} ${F.h + 4}`);
  nb.setAttribute('x', F.x - 2); nb.setAttribute('y', F.y - 2); nb.setAttribute('width', F.w + 4); nb.setAttribute('height', F.h + 4);
  $('tImgRow').hidden = isScott() || !state.site.img;
  $('tFloorRow').hidden = !isScott();
  $('tUtilRow').hidden = !isScott();
  const t = esc(projName());
  document.querySelector('header.top h1').innerHTML = `Verdant Studio<span>${t}</span>`;
  document.title = `${projName()} · Verdant Studio`;
  const pro = !isScott() && !!state.site.pro;
  $('fSection').parentElement.hidden = pro;
  $('bExport').querySelector('.bl').textContent = pro ? 'Export plan' : 'Export to turn in';
  $('sbScale').textContent = `1 in = ${sheetFrame().scale} ft on 11×17`;
}

/* ------------------------------------------------------------------ rendering */
function gridMarkup() {
  let d = '';
  const L = lot();
  const gx0 = Math.floor(L.x1 / 10) * 10, gy0 = Math.floor(L.y1 / 10) * 10;
  for (let x = gx0; x <= L.x2; x += 10) d += `M${x},${gy0}V${L.y2}`;
  for (let y = gy0; y <= L.y2; y += 10) d += `M${gx0},${y}H${L.x2}`;
  return `<path d="${d}" stroke="#4F86B3" stroke-opacity="0.6" stroke-width="0.07" fill="none"/>`;
}
/* the items array is the stacking order, bottom first; students can restack freely */
function sortedItems(layer) { return state.items.filter((it) => layerOf(it) === layer); }
/* a new item starts at a sensible height: above everything of its own kind or lower (a lawn stays under trees) */
function addItem(it) {
  const b = T[it.type].band, L = layerOf(it);
  let at = 0;
  state.items.forEach((x, i) => { if (layerOf(x) !== L || T[x.type].band <= b) at = i + 1; });
  state.items.splice(at, 0, it);
  return it;
}
/* copies go right above their originals */
function addCopies(copies, originals) {
  copies.forEach((c, i) => {
    const o = originals[i] ? state.items.indexOf(originals[i]) : -1;
    if (o >= 0) state.items.splice(o + 1, 0, c); else addItem(c);
  });
}
/* one item's markup; a symbol that fails to draw becomes a marked box instead of taking the whole plan down */
function safeDraw(it, o) {
  try { return drawItem(it, o); } catch (err) {
    if (!drawFails.has(it.id)) { drawFails.add(it.id); console.warn('Could not draw', it.type, it.id, err); }
    const b = (() => { try { return bbox(it); } catch (e2) { return { x1: 0, y1: 0, x2: 4, y2: 4 }; } })();
    return `<g data-id="${esc(it.id)}"><rect x="${n(b.x1)}" y="${n(b.y1)}" width="${n(Math.max(1, b.x2 - b.x1))}" height="${n(Math.max(1, b.y2 - b.y1))}" fill="#F6C2B9" fill-opacity="0.5" stroke="#B23A2B" stroke-width="${n(o.u * 1.5)}" stroke-dasharray="0.6 0.4"/></g>`;
  }
}
const drawFails = new Set();
/* keep a layer's DOM in step with its items, touching only what changed: unchanged symbols keep their nodes
 * (so placing one plant no longer rebuilds the other two hundred) */
const drawn = { design: new Map(), notes: new Map(), diagram: new Map(), words: new Map(), tags: new Map() };
const parseBox = document.createElementNS(NS, 'g');
function syncLayer(g, cache, next) {   // next: [id, markup] of everything in the layer, from the bottom up
  const want = new Set(next.map((x) => x[0]));
  const have = new Map();
  for (const el of [...g.children]) { const id = el.getAttribute('data-id'); if (id === null || !want.has(id) || have.has(id)) { el.remove(); if (id !== null && !want.has(id)) cache.delete(id); } else have.set(id, el); }
  let ref = g.firstElementChild;
  for (const [id, html] of next) {
    let el = have.get(id);
    if (!el || cache.get(id) !== html) {
      parseBox.innerHTML = html;
      const fresh = parseBox.firstElementChild;
      if (!fresh) continue;
      if (el) { el.replaceWith(fresh); if (el === ref) ref = fresh; }
      el = fresh; cache.set(id, html);
    }
    if (el === ref) ref = ref.nextElementSibling; else g.insertBefore(el, ref);
  }
  for (const id of [...cache.keys()]) if (!want.has(id)) cache.delete(id);
}
function renderPlan() {
  tidyBg();
  const o = drawOpts({ hit: true, words: true });
  const show = (g, cache, items) => syncLayer(g, cache, items.map((it) => [it.id, safeDraw(it, o)])), l = sortedItems('design').filter(proShown);
  show(gDesign, drawn.design, l.filter((it) => !isNote(it)));
  show(gNotes, drawn.notes, l.filter(isNote));
  show(gDiagram, drawn.diagram, sortedItems('diagram'));
  renderWords(o);
  renderNav();
  renderBase();
  gBase.style.display = view.base ? '' : 'none';
  gSite.style.display = '';
  gImg.style.display = view.img ? '' : 'none';
  gGrid.innerHTML = view.grid ? gridMarkup() : '';
  gDesign.style.display = gNotes.style.display = view.design ? '' : 'none';
  gDiagram.style.display = view.diagram ? '' : 'none';
  gBase.style.filter = gSite.style.filter = view.style === 'bw' ? 'grayscale(1)' : '';
  renderProOverlays();
  renderOverlay();
}
/* the names and the plant tags, above the plan */
function renderWords(o) {
  const l = view.design ? sortedItems('design').filter(proShown) : [];
  syncLayer($('gWords'), drawn.words, l.filter(hasWord).map((it) => [it.id, wordDraw(it, o)]));
  syncLayer($('gTags'), drawn.tags, o.tags ? tagList(l, o) : []);
}
/* fast path while dragging: redraw only the items that changed */
function renderItems(ids) {
  const o = drawOpts({ hit: true, words: true });
  if (ids.some((id) => { const it = byId(id); return it && (it.type === 'pondShape' || it.type === 'stream'); })) ids = [...new Set(ids.concat(o.water.map((w) => w.id)))];   // a stream and its pond redraw together
  if (ids.some((id) => { const it = byId(id); return it && it.type === 'gate'; })) ids = [...new Set(ids.concat(state.items.filter((i) => i.type === 'fence').map((i) => i.id)))];   // a gate moves the opening in its fence
  for (const id of ids) {
    const it = byId(id), el = svg.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!it || !el) continue;
    const html = safeDraw(it, o), cache = drawn[isNote(it) ? 'notes' : layerOf(it)];
    if (cache.get(id) === html) continue;
    el.outerHTML = html; cache.set(id, html);
  }
  renderWords(o);
  if (view.sun || view.night) renderProOverlays();
  renderOverlay();
}
function itemPoly(it) {
  const t = T[it.type];
  if (t.kind === 'circle') { const out = []; for (let k = 0; k < 16; k++) out.push([it.x + it.r * Math.cos(k * Math.PI / 8), it.y + it.r * Math.sin(k * Math.PI / 8)]); return out; }
  if (t.kind === 'box') return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorldPt(it, [a * it.w / 2, b * it.h / 2]));
  if (t.kind === 'shape') return shapePoly(it.pts, it.smooth);
  if (t.kind === 'line') { const w = (it.width || 0.6) / 2; return it.pts.flatMap((p) => [[p[0] - w, p[1] - w], [p[0] + w, p[1] + w]]); }
  const w = Math.max(2, (it.text || '').length * it.size * 0.33), h = it.size * 0.65;
  return [[it.x - w, it.y - h], [it.x + w, it.y + h]];
}
function bbox(it) {
  const p = itemPoly(it), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}
function handle(x, y, h, k, fill, r) {
  return `<circle data-h="${h}" cx="${n(x)}" cy="${n(y)}" r="${n((r || 6) / k)}" fill="${fill || '#fff'}" stroke="#2C7BC0" stroke-width="${n(1.6 / k)}"/>`;
}
function renderOverlay() {
  const k = view.k, sw = n(1.4 / k), SEL = '#2C7BC0';
  let s = '';
  const items = selItems().filter((it) => !it.hidden && (layerOf(it) === 'design' ? view.design && proShown(it) : view.diagram));
  const one = items.length === 1 ? items[0] : null;
  for (const it of items) {
    const t = T[it.type], dash = `stroke-dasharray="${n(5 / k)} ${n(3 / k)}"`, col = it.locked ? '#9A9D94' : SEL;
    if (t.kind === 'circle') s += `<circle cx="${n(it.x)}" cy="${n(it.y)}" r="${n(it.r + 3 / k)}" fill="none" stroke="${col}" stroke-width="${sw}" ${dash}/>`;
    else if (t.kind === 'box') {
      const pad = 3 / k, w = it.w / 2 + pad, h = it.h / 2 + pad;
      s += `<path d="${ptsD([[-w, -h], [w, -h], [w, h], [-w, h]].map((p) => toWorldPt(it, p)))}Z" fill="none" stroke="${col}" stroke-width="${sw}" ${dash}/>`;
    } else if (t.kind === 'line') s += `<path d="${ptsD(it.pts)}" fill="none" stroke="${col}" stroke-width="${sw}" ${dash}/>`;
    else if (t.kind === 'shape') s += `<path d="${shapeD(it.pts, it.smooth)}" fill="none" stroke="${col}" stroke-width="${sw}" ${dash}/>` + (it.smooth ? `<path d="${ptsD(it.pts)}Z" fill="none" stroke="${col}" stroke-opacity="0.45" stroke-width="${n(1 / k)}"/>` : '');
    else { const b = bbox(it); s += `<rect x="${n(b.x1 - 3 / k)}" y="${n(b.y1 - 3 / k)}" width="${n(b.x2 - b.x1 + 6 / k)}" height="${n(b.y2 - b.y1 + 6 / k)}" fill="none" stroke="${col}" stroke-width="${sw}" ${dash}/>`; }
  }
  if (items.length > 1) {
    const bs = items.map(bbox), x1 = Math.min(...bs.map((b) => b.x1)), y1 = Math.min(...bs.map((b) => b.y1)), x2 = Math.max(...bs.map((b) => b.x2)), y2 = Math.max(...bs.map((b) => b.y2));
    s += `<rect x="${n(x1 - 6 / k)}" y="${n(y1 - 6 / k)}" width="${n(x2 - x1 + 12 / k)}" height="${n(y2 - y1 + 12 / k)}" fill="none" stroke="${SEL}" stroke-width="${n(1 / k)}"/>`;
  }
  if (one && !one.locked && !one.bg) {
    const t = T[one.type];
    if (t.kind === 'circle') {
      const a = -Math.PI / 4;
      s += `<line x1="${n(one.x)}" y1="${n(one.y)}" x2="${n(one.x + one.r * Math.cos(a))}" y2="${n(one.y + one.r * Math.sin(a))}" stroke="${SEL}" stroke-width="${n(1 / k)}"/>` + handle(one.x + one.r * Math.cos(a), one.y + one.r * Math.sin(a), 'r', k);
    } else if (t.kind === 'box') {
      const h = one.h / 2 + 3 / k, top = toWorldPt(one, [0, -h]), rh = toWorldPt(one, [0, -h - 24 / k]), sz = toWorldPt(one, [one.w / 2, one.h / 2]);
      s += `<line x1="${n(top[0])}" y1="${n(top[1])}" x2="${n(rh[0])}" y2="${n(rh[1])}" stroke="${SEL}" stroke-width="${n(1 / k)}"/>` + handle(sz[0], sz[1], 'size', k) + handle(rh[0], rh[1], 'rot', k, '#FFCE00');
    } else if (t.kind === 'line' || t.kind === 'shape') {
      const P = one.pts, N = P.length, segs = t.kind === 'shape' ? N : N - 1;
      for (let i = 0; i < segs; i++) { const a = P[i], b = P[(i + 1) % N]; s += handle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'm' + i, k, '#2C7BC0', 3.5); }
      P.forEach((p, i) => { s += handle(p[0], p[1], 'v' + i, k, '#fff', 5.5); });
      if (one.type === 'building') (one.doors || []).forEach((d, i) => { const q = doorAt(one, d); s += handle(q.x, q.y, 'd' + i, k, '#FFCE00', 5); });
    }
  }
  if (hover && T[tool] && T[tool].kind !== 'line' && T[tool].kind !== 'shape' && !draft) {
    s += `<g opacity="0.55" pointer-events="none">${drawItem(Object.assign(newItem(tool, hover), { id: 'ghost' }), drawOpts({ tags: false }))}</g>`;
  }
  if (hover && !draft && tool === 'building' && toolPreset.building && toolPreset.building.plan) {
    const pl = housePlan(toolPreset.building.plan), at = view.snap ? hover.map((v) => Math.round(v * 2) / 2) : hover;
    s += `<g opacity="0.55" pointer-events="none">${drawItem(Object.assign({ id: 'ghost', type: 'building', pts: houseOutline(pl).map((q) => [at[0] + q[0] - pl.w / 2, at[1] + q[1] - pl.d / 2]) }, toolPreset.building.more || {}), drawOpts({ tags: false }))}</g>`;
  }
  if (draft) {
    const pts = draft.pts.concat(hover ? [hover] : []);
    const t = T[draft.type];
    if (pts.length >= 2) {
      const g = Object.assign({ id: 'draft', type: draft.type, pts, width: t.d.width, finish: t.d.finish, sp: curSp[draft.type] || t.d.sp }, t.kind === 'line' ? toolPreset[draft.type] || {} : {}, draft.type === 'fence' ? lastFence : {}, { smooth: drawSmooth[draft.type] ?? t.d.smooth });
      if (t.kind === 'shape' && pts.length < 3) s += `<path d="${ptsD(pts)}" stroke="${SEL}" stroke-width="${sw}" fill="none" pointer-events="none"/>`;
      else s += `<g opacity="0.7" pointer-events="none">${drawItem(g, drawOpts({ tags: false }))}</g>`;
    }
    draft.pts.forEach((p, i) => { s += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n((i === 0 && t.kind === 'shape' ? 6 : 4) / k)}" fill="${i === 0 ? '#fff' : SEL}" stroke="${SEL}" stroke-width="${n(1.5 / k)}" pointer-events="none"/>`; });
  }
  if (tool === 'lotedit' && !isScott()) {
    const P = lotPoly(), N = P.length;
    s += `<path d="${ptsD(P)}Z" fill="rgba(44,123,192,.06)" stroke="${SEL}" stroke-width="${n(2 / k)}" stroke-dasharray="${n(6 / k)} ${n(4 / k)}"/>`;
    for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; s += handle((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'lm' + i, k, '#2C7BC0', 4); }
    P.forEach((q, i) => { s += handle(q[0], q[1], 'lv' + i, k, '#fff', 7); });
  }
  for (const g of snapGuide) s += `<line x1="${n(g.a[0])}" y1="${n(g.a[1])}" x2="${n(g.b[0])}" y2="${n(g.b[1])}" stroke="#E08A00" stroke-width="${n((g.dash ? 1.1 : 2.4) / k)}"${g.dash ? ` stroke-dasharray="${n(5 / k)} ${n(4 / k)}"` : ' stroke-opacity="0.85"'} pointer-events="none"/>`;
  if (snapMark && snapPond) s += `<circle cx="${n(snapMark[0])}" cy="${n(snapMark[1])}" r="${n(7 / k)}" fill="#2E86B8" fill-opacity="0.25" stroke="#2E86B8" stroke-width="${n(2 / k)}" pointer-events="none"/>`;
  else if (snapMark) s += `<rect x="${n(snapMark[0] - 5 / k)}" y="${n(snapMark[1] - 5 / k)}" width="${n(10 / k)}" height="${n(10 / k)}" fill="none" stroke="#E08A00" stroke-width="${n(1.6 / k)}" transform="rotate(45 ${n(snapMark[0])} ${n(snapMark[1])})" pointer-events="none"/>`;
  if (marquee) {
    const x = Math.min(marquee.a[0], marquee.b[0]), y = Math.min(marquee.a[1], marquee.b[1]);
    s += `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.abs(marquee.b[0] - marquee.a[0]))}" height="${n(Math.abs(marquee.b[1] - marquee.a[1]))}" fill="rgba(44,123,192,.1)" stroke="${SEL}" stroke-width="${n(1 / k)}" stroke-dasharray="${n(4 / k)} ${n(3 / k)}" pointer-events="none"/>`;
  }
  if (measure) {
    const { a, b } = measure, d = dist(a, b), fs = 13 / k;
    s += `<g pointer-events="none"><line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="#D2452F" stroke-width="${n(2 / k)}" stroke-dasharray="${n(6 / k)} ${n(3 / k)}"/>`;
    s += `<circle cx="${n(a[0])}" cy="${n(a[1])}" r="${n(3.5 / k)}" fill="#D2452F"/><circle cx="${n(b[0])}" cy="${n(b[1])}" r="${n(3.5 / k)}" fill="#D2452F"/>`;
    if (d > 0.2) s += `<text x="${n((a[0] + b[0]) / 2)}" y="${n((a[1] + b[1]) / 2 - 8 / k)}" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" fill="#8E2414" paint-order="stroke" stroke="#fff" stroke-width="${n(4 / k)}" stroke-linejoin="round">${n(r1(d))} FT (${ftIn(d)})</text>`;
    s += '</g>';
  }
  if (s !== overKey) { overKey = s; gOver.innerHTML = s; }
  statusSel();
}
function nameOf(it) {
  if (it.bg) return 'Yard background: ' + bgName(it);
  const sp = spOf(it), base = it.nm ? it.nm : sp && T[it.type].plant ? sp.cn : it.type === 'trellis' ? TRELLIS[trellisStyle(it)].name.replace(/ \(.*\)$/, '') : it.type === 'marker' ? `Tour station ${it.num || 1}` : T[it.type].name;
  if (it.label && it.type === 'building') return it.label === it.label.toUpperCase() ? it.label[0] + it.label.slice(1).toLowerCase() : it.label;
  if (it.label) return `${base} “${it.label}”`;
  if (it.type === 'marker' || it.nm) return base;
  if (it.drift && it.type === 'bedShape' && sp) { const names = bedMix(it).map((m) => m.sp.cn); return names.slice(0, 2).join(', ') + (names.length > 2 ? '…' : ''); }   // a drift goes by its plants
  const same = state.items.filter((i) => i.type === it.type && (i.sp || '') === (it.sp || ''));
  return same.length > 1 ? `${base} ${same.indexOf(it) + 1}` : base;
}
function areaOf(it) {
  const t = T[it.type];
  if (t.kind === 'shape') return polyArea(shapePoly(it.pts, it.smooth));
  if (t.kind === 'box') return it.type === 'bubble' || (isScott() && (it.type === 'perennial' || it.type === 'annual')) ? Math.PI * it.w * it.h / 4 : isBedType(it.type) && !isScott() ? bedArea(it) : it.w * it.h;   // the Scott lab keeps the way it always counted, so classes stay comparable
  if (it.type === 'path') return polyLen(it.pts) * it.width;
  if (it.type === 'stream') return polyLen(it.smooth ? wallLine(it) : it.pts) * it.width;
  return 0;
}
function statusSel() {
  const el = $('sbSel');
  const items = selItems();
  if (!items.length) { el.textContent = draft ? `Drawing ${T[draft.type].name.toLowerCase()} · ${draft.pts.length} point${draft.pts.length === 1 ? '' : 's'}` : 'Nothing selected'; return; }
  if (items.length > 1) { el.textContent = `${items.length} items selected`; return; }
  const it = items[0], t = T[it.type];
  let s = nameOf(it) + (it.locked ? ' (locked)' : '');
  if (t.kind === 'circle') s += ` · ${n(it.r * 2)} ft spread · at ${it.x.toFixed(1)}, ${it.y.toFixed(1)}`;
  if (t.kind === 'box') s += ` · ${n(it.w)} × ${n(it.h)} ft · ${Math.round(areaOf(it))} sq ft${it.rot ? ` · ${it.rot}°` : ''}`;
  if (t.kind === 'shape') s += ` · ${Math.round(areaOf(it))} sq ft · ${it.pts.length} points`;
  if (t.kind === 'line') s += ` · ${polyLen(it.pts).toFixed(1)} ft long`;
  el.textContent = s;
}

/* ------------------------------------------------------------------ tool rail */
function toolName(tl) { return T[tl] ? T[tl].name : BASIC_NAMES[tl]; }
function toolIcon(tl) { return LINE_ICO[tl] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${LINE_ICO[tl]}</svg>` : iconSVG(tl, view.style, curSp[tl]); }
function renderRail() {
  let h = RAIL.map((grp) => `<div class="grp">${grp.map((tl) => {
    const line = !!LINE_ICO[tl];
    return `<button type="button" class="tool${line ? ' line' : ''}" data-tool="${tl}" aria-pressed="${tool === tl}" aria-label="${esc(toolName(tl))} (${KEYS[tl]})" aria-keyshortcuts="${KEYS[tl]}">${line ? toolIcon(tl) : `<span class="chip">${toolIcon(tl)}</span>`}<span class="key" aria-hidden="true">${KEYS[tl]}</span></button>`;
  }).join('')}</div>`).join('');
  h += `<div class="grp"><button type="button" class="tool line" data-openlib="plants" aria-label="Plant library">${toolIcon('library')}</button><button type="button" class="tool line" data-openlib="build" aria-label="Build library: fences, patios, walks">${toolIcon('buildlib')}</button><button type="button" class="tool line" data-openlib="living" aria-label="Outdoor living library: furniture, pools, play, fire">${toolIcon('livinglib')}</button><button type="button" class="tool line" data-openlib="garden" aria-label="Garden library: vegetable beds, giant pumpkins, trellises, pollinators, teaching">${toolIcon('gardenlib')}</button></div>`;
  $('rail').innerHTML = h;
  $('rail').querySelectorAll('[data-tool]').forEach((b) => {
    b.addEventListener('click', () => setTool(b.dataset.tool));
    bindTip(b, () => `<b>${esc(toolName(b.dataset.tool))}</b> &nbsp;<kbd>${KEYS[b.dataset.tool]}</kbd><small>${esc(TIPS[b.dataset.tool] || '')}</small>`);
  });
  const LIBTIP = { garden: ['Garden', 'Vegetable beds and row plots, giant pumpkin patch, grape and berry trellises, pollinator beds and bee houses, hoop house, compost, rain barrels, outdoor classroom, signs and tour markers.'], plants: ['Plant library', 'Trees, shrubs, perennials, vegetables and herbs, pollinator plants, grasses and your own plants.'], build: ['Build', 'Fences and gates, sheds, steps, walls (retaining, stone, seat, brick, timber), patios by surface, walks, decks, sheds, vegetable garden, firewood, bird bath.'], living: ['Outdoor living', 'Furniture, umbrellas, pergola, grill, kitchen, fire pits, pools, hot tub, ponds and streams, play set, swings, trampoline, string lights.'] };
  $('rail').querySelectorAll('[data-openlib]').forEach((b) => {
    b.addEventListener('click', () => { const tab = b.dataset.openlib; if (view.lib && libTab === tab) toggleLib(false); else { if (!view.lib) toggleLib(true); setLibTab(tab); } markLibButtons(); });
    bindTip(b, () => `<b>${LIBTIP[b.dataset.openlib][0]}</b><small>${LIBTIP[b.dataset.openlib][1]}</small>`);
  });
  markLibButtons();
}
const tipEl = $('tip');
function bindTip(b, html) {
  const show = () => {
    if (matchMedia('(pointer: coarse)').matches) return;
    const r = b.getBoundingClientRect(), below = innerWidth <= 1000;
    tipEl.innerHTML = html();
    tipEl.style.left = (below ? Math.min(r.left, innerWidth - 260) : r.right + 8) + 'px';
    tipEl.style.top = (below ? r.bottom + 6 : r.top) + 'px';
    tipEl.classList.add('show');
  };
  b.addEventListener('mouseenter', show); b.addEventListener('focus', show);
  b.addEventListener('mouseleave', hideTip); b.addEventListener('blur', hideTip);
}
function hideTip() { tipEl.classList.remove('show'); }
function hintFor(tl) {
  const t = T[tl], touch = matchMedia('(pointer: coarse)').matches, click = touch ? 'Tap' : 'Click';
  if (tl === 'select') return touch ? 'Tap to select. Drag to pan, pinch to zoom.' : 'Click to select, Shift-click to add more, drag empty space to box-select. Alt-drag copies. Right-click for more.';
  if (tl === 'hand') return 'Drag to move around the plan.';
  if (tl === 'measure') return 'Drag between two points to measure the distance in feet.';
  if (tl === 'lotline') return `${click} each corner of the property line in order. ${click} the first corner again${touch ? '' : ', or double-click,'} to finish.`;
  if (tl === 'building' && toolPreset.building && toolPreset.building.plan) return `${click} the plan where the middle of the building goes. Then set its size, roof and doors under Properties.`;
  if (tl === 'lotedit') return 'Drag the white corners to reshape the property line. Drag a blue dot to add a corner; Alt-click a corner to remove it. Esc or Done when finished.';
  if (tl === 'imgscale') return 'Drag along something on the image whose length you know, like a lot line or a house wall. Then type its real length.';
  if (tl === 'label') return `${click} where the label should go, then type it in Properties.`;
  if (tl === 'dim') return draft && draft.pts.length ? `${click} the other end of the dimension.` : `${click} the two ends of what you want to dimension. Ends snap to corners and edges.`;
  if (tl === 'callout') return draft && draft.pts.length ? `${click} where the note's text should sit.` : `${click} the thing the note points at, then where the text should sit.`;
  if (t.kind === 'line' || t.kind === 'shape') {
    if (draft && draft.pts.length) return `${click} the next point. ${touch ? 'Double-tap' : 'Double-click or press Enter'} to finish${t.kind === 'shape' ? ', or click the first point to close' : ''}. Backspace removes the last point. Esc cancels.`;
    return `${click} the plan to start the ${t.name.replace(' (draw)', '').toLowerCase()} outline. Snap is ${view.snap ? 'on' : 'off'}.`;
  }
  const sp = PLANT_BY_ID[curSp[tl]];
  if (t.stay && t.sys) return `${click} to place a ${t.name.toLowerCase()}. Keep ${touch ? 'tapping' : 'clicking'} to add more; Esc when done.`;
  if (t.stay) return `${click} to plant ${sp ? sp.cn : t.name.toLowerCase()} (${sp ? sp.w : t.d.r * 2} ft mature spread). Keep ${touch ? 'tapping' : 'clicking'} to add more. Esc when done.`;
  if (bedFormPref[tl]) return `${click} the plan to place the bed${sp ? ` of ${sp.cn.toLowerCase()}` : ''}. Pick its shape with the buttons on the left of this bar.`;
  return `${click} the plan to place the ${t.name.toLowerCase()}${sp ? ` of ${sp.cn.toLowerCase()}` : ''}. Drag its corner dot to resize.`;
}
function setTool(tl, keepPreset) {
  if (draft && tl !== tool) finishDraft();
  if (!keepPreset) for (const k of ['annual', 'perennial', 'groundcover', 'bedShape', 'building']) delete toolPreset[k];   // a ready-made plot from the Garden tab is placed once; after that the bed tools start plain again
  tool = tl;
  if (tl !== 'measure') measure = null;
  if (T[tl]) {
    const L = layerOf({ type: tl });
    if (L === 'design' && !view.design) { view.design = true; $('tDesign').checked = true; renderPlan(); toast('Design layer turned on'); }
    if (L === 'diagram' && !view.diagram) { view.diagram = true; $('tDiagram').checked = true; renderPlan(); toast('Functional diagram turned on'); }
    if (!proShown({ type: tl })) { view[T[tl].note ? 'dims' : T[tl].sys === 'irr' ? 'irr' : 'ltg'] = true; renderViewModes(); renderPlan(); toast('That layer was off, so it was turned back on'); }
    const cats = spCats(tl);
    if (cats.length && curSp[tl] && PLANT_BY_ID[curSp[tl]]) { libSp = curSp[tl]; if (!cats.includes(libCat) && libCat !== 'all' && catOf(PLANT_BY_ID[libSp]) !== libCat) libCat = cats[0]; renderLib(); }
  }
  document.querySelectorAll('[data-tool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tool === tl ? 'true' : 'false'));
  svg.classList.toggle('sel', tl === 'select');
  svg.classList.toggle('hand', tl === 'hand');
  svg.classList.toggle('place', tl !== 'select' && tl !== 'hand');
  $('hint').textContent = hintFor(tl);
  renderOptCtx();
  const sp = PLANT_BY_ID[curSp[tl]];
  $('optTool').innerHTML = `<span class="chip${LINE_ICO[tl] ? ' line' : ''}">${toolIcon(tl)}</span>${esc(toolName(tl))}${sp && T[tl] && T[tl].plant ? ` <small>${esc(sp.cn)}</small>` : ''}`;
  if (!T[tl]) hover = null;
  renderOverlay();
}

/* ------------------------------------------------------------------ plant library */
let libCat = 'all', libSun = '', libQ = '', libPol = false;
function sunDots(sun) {
  return `<span class="sun" title="${sun.split('/').map((s) => SUN_NAMES[s]).join(', ')}">${sun.split('/').map((s) => `<i class="${s.toLowerCase()}"></i>`).join('')}</span>`;
}
function plantThumb(sp) {
  if (sp.t === 'perennial' || sp.t === 'annual' || sp.t === 'groundcover') return iconSVG('bedShape', 'render', sp.id);
  return iconSVG(sp.t === 'turf' ? 'lawnShape' : sp.t, 'render', sp.id);
}
/* <optgroup>s of the plants an item can hold, grouped like the library (vegetables and grasses get their own groups) */
function plantOptions(cats, sel0) {
  return LIB_CATS.map(([k, name]) => { const rows = PLANTS.filter((q) => cats.includes(q.t) && catOf(q) === k); return rows.length ? `<optgroup label="${name}">${rows.map((q) => `<option value="${q.id}" ${sel0 === q.id ? 'selected' : ''}>${esc(q.cn)}${q.custom ? ' (yours)' : ''}</option>`).join('')}</optgroup>` : ''; }).join('');
}
const SEASONS = { sp: 'spring', su: 'summer', fa: 'fall' };
const bloomText = (sp) => (sp.bl || '').split('/').filter((x) => SEASONS[x]).map((x) => SEASONS[x]).join(', ');
function speciesInfo(sp) {
  return `<b>${esc(sp.cn)}</b> <span style="font-family:var(--display);font-size:11px;border:1px solid #6B6F64;border-radius:2px;padding:0 4px;margin-left:4px">${PLANT_CODE[sp.id]}</span><br><i>${esc(sp.bn)}</i>
    <dl>${sp.t === 'turf' ? '' : `<dt>Mature size</dt><dd>${sp.w} ft wide × ${sp.h} ft tall</dd>`}<dt>Light</dt><dd>${sp.sun.split('/').map((s) => SUN_NAMES[s]).join(', ')}</dd><dt>Hardiness</dt><dd>${!sp.z ? '—' : sp.z === 'annual' ? 'Annual' : 'USDA zones ' + sp.z}</dd>${sp.spc ? `<dt>Spacing</dt><dd>${sp.spc < 1 ? Math.round(sp.spc * 12) + ' in.' : sp.spc + ' ft'} apart${sp.row ? `, rows ${sp.row} ft apart` : ''}</dd>` : ''}${sp.sea ? `<dt>Season</dt><dd>${sp.sea === 'cool' ? 'Cool season: spring and fall' : 'Warm season: after the last frost'}</dd>` : ''}${sp.yl ? `<dt>Yield</dt><dd>about ${sp.yl} lb per plant</dd>` : ''}${sp.pol ? `<dt>Pollinators</dt><dd>blooms in ${bloomText(sp)}</dd>` : ''}${sp.host ? `<dt>Host plant</dt><dd>${esc(sp.host)} caterpillars feed on it</dd>` : ''}</dl><p>${esc(sp.note || '')}</p>` +
    libActions(sp) + (sp.custom ? `<div class="btnrow" style="margin-top:6px"><button type="button" class="btn" data-cp-edit="${sp.id}">Edit</button><button type="button" class="btn danger" data-cp-del="${sp.id}">Delete</button></div>` : '');
}
function libActions(sp) {
  const one = single(), ok = one && !one.locked && spCats(one.type).includes(sp.t);
  let h = `<button type="button" class="btn gold" data-lib-act="plant" data-id="${sp.id}">Plant it</button>`;
  if (ok && isBedType(one.type)) h += `<button type="button" class="btn" data-lib-act="bed" data-id="${sp.id}">Add to selected bed</button>`;
  else if (ok && one.sp !== sp.id) h += `<button type="button" class="btn" data-lib-act="swap" data-id="${sp.id}">Swap selected for this</button>`;
  return `<div class="btnrow" style="margin-top:6px">${h}</div>`;
}
function renderLibControls() {
  $('libCat').innerHTML = `<option value="all">All plants (${PLANTS.length})</option>` + LIB_CATS.map(([k, name]) => `<option value="${k}">${name} (${PLANTS.filter((p) => catOf(p) === k).length})</option>`).join('');
  $('libTags').innerHTML = `<button type="button" data-pol aria-pressed="${libPol}" title="Plants that feed bees, butterflies and hummingbirds">Pollinator plants (${PLANTS.filter((p) => p.pol).length})</button>`;
  $('libSun').innerHTML = [['', 'Any light'], ['F', 'Full sun'], ['P', 'Part shade'], ['S', 'Shade']].map(([k, l]) => `<button type="button" data-sun="${k}" aria-pressed="${libSun === k}">${l}</button>`).join('');
}
/* the plant search takes the words in any order, with or without hyphens and spaces, crepe for crape and roses for rose */
const plainWords = (t) => t.toLowerCase().replace(/crepe/g, 'crape').replace(/[^a-z0-9]+/g, ' ').trim();
const singular = (w) => (w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/(o|x|ss|ch|sh)es$/, '$1').replace(/([^su])s$/, '$1'));
function plantFinder(text) {
  const words = plainWords(text).split(' '), ones = words.map((w) => singular(w) + ' '), run = singular(words.join(''));   // peas finds pea, not peach: one of them has to end a word
  return (p) => { const t = plainWords(`${p.cn} ${p.bn} ${p.note || ''}`) + ' '; return words.every((w, i) => t.includes(w) || t.includes(ones[i])) || (run.length > 5 && t.replace(/ /g, '').includes(run)); };
}
function renderLib() {
  $('lib').classList.toggle('collapsed', !view.lib);
  if (typeof markLibButtons === 'function') markLibButtons();
  if (!view.lib) return;
  if (libTab !== 'plants') { renderCatalog(); return; }
  $('libCat').value = libCat;
  $('libSun').querySelectorAll('[data-sun]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sun === libSun));
  const found = plantFinder(libQ);
  $('libTags').querySelectorAll('[data-pol]').forEach((b) => b.setAttribute('aria-pressed', libPol));
  const list = PLANTS.filter((p) => (libCat === 'all' || catOf(p) === libCat) && (!libPol || p.pol) && (!libSun || p.sun.includes(libSun)) && found(p));
  let h = '';
  for (const [cat, name] of LIB_CATS) {
    const rows = list.filter((p) => catOf(p) === cat);
    if (!rows.length) continue;
    h += `<div class="libcat">${name}</div>`;
    h += rows.map((p) => `<button type="button" class="plant" data-sp="${p.id}" aria-pressed="${libSp === p.id}"><span class="thumb">${plantThumb(p)}</span><span class="pn"><b>${esc(p.cn)}${p.custom ? ' <span class="yours">YOURS</span>' : ''}</b><i>${esc(p.bn)}</i><span>${p.t === 'turf' ? 'Lawn grass' : `${p.w}′ W × ${p.h}′ H`} ${sunDots(p.sun)} ${p.z ? `<span>Z ${esc(p.z)}</span>` : ''}</span></span></button>`).join('');
  }
  $('libList').innerHTML = h ? '<p class="libhow">Click a plant, then click the plan. Or drag it onto the plan, or onto a bed to add it.</p>' + h : '<p class="muted" style="padding:12px">No plants match. Try another search or light setting.</p>';
  const sp = PLANT_BY_ID[libSp];
  libShown = null;
  $('libInfo').innerHTML = sp ? speciesInfo(sp) : '';
}
function toggleLib(force) { view.lib = force === undefined ? !view.lib : force; renderLib(); saveView(); requestAnimationFrame(applyView); }
/* on small screens the library lies between the toolbar and the plan: once something is picked it closes, so the plan is there to tap */
function closeDrawer() {
  if (innerWidth > 1000 || !view.lib) return;
  toggleLib(false);
  const rail = $('rail');
  if (rail.getBoundingClientRect().top < 0) rail.scrollIntoView({ block: 'start' });
}
/* clicking a plant always starts planting it; dragging drops it on the plan (or into the bed under the pointer) */
function bedTypeFor(sp, drop) {
  if (sp.t === 'turf') return !drop && tool === 'lawnShape' ? 'lawnShape' : 'lawn';
  if (['perennial', 'annual', 'groundcover'].includes(sp.t)) return !drop && tool === 'bedShape' ? 'bedShape' : sp.t;
  return sp.t;
}
function pickPlant(id) {
  const sp = PLANT_BY_ID[id];
  if (!sp) return;
  libSp = id;
  const type = bedTypeFor(sp, false), one = single(), bed = one && isBedType(one.type), takes = one && !one.locked && spCats(one.type).includes(sp.t) && (bed || one.sp !== id);
  curSp[type] = id;
  if (sel.length && !takes) select(null);   // a selected item that can take this plant stays selected: the card offers to swap or add it
  renderLib(); renderRail(); setTool(type); closeDrawer();
  toast((T[type].kind === 'shape' ? `Click around the plan to draw a bed of ${sp.cn}` : `Click the plan to plant ${sp.cn}`) + (takes ? bed ? ', or add it to the selected bed: see its card.' : ', or swap the selected plant for it: see its card.' : T[type].kind === 'shape' ? '' : T[type].stay ? '. Keep clicking for more; Esc when done.' : '.'));
}
function addToBed(bed, sp) {
  const mix = mixOf(bed);
  if (mix.some((m) => m.sp === sp.id)) { toast(`${sp.cn} is already in this bed`); return; }
  mix.push({ sp: sp.id, w: mix.length ? Math.round(100 / (mix.length + 1)) : 100 });
  balance(mix, mix.length - 1); setMix(bed, mix); renderItems([bed.id]); renderProps(); commit('Add ' + sp.cn + ' to bed');
  toast(`Added ${sp.cn} to the bed`);
}
function swapPlant(it, sp) {
  it.sp = sp.id;
  if (T[it.type].kind === 'circle') it.r = Math.max(0.5, sp.w / 2);
  renderPlan(); renderProps(); commit('Change plant to ' + sp.cn); toast(`Changed to ${sp.cn}`);
}
function dropPlant(id, cx, cy) {
  const sp = PLANT_BY_ID[id];
  if (!sp) return;
  libSp = id;
  const el = document.elementFromPoint(cx, cy), hit = el && el.closest && el.closest('#plan [data-id]');
  const target = hit ? byId(hit.getAttribute('data-id')) : null;
  if (target && !target.locked && isBedType(target.type) && spCats(target.type).includes(sp.t)) { addToBed(target, sp); select(target.id); renderLib(); return; }
  if (target && !target.locked && (target.type === 'lawn' || target.type === 'lawnShape') && sp.t === 'turf') { swapPlant(target, sp); renderLib(); return; }
  const type = bedTypeFor(sp, true), p = toWorld(cx, cy);
  curSp[type] = id;
  if (tool !== 'select') setTool('select');
  const it = newItem(type, view.snap ? [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2] : p);
  addItem(it); sel = [it.id];
  renderProps(); renderPlan(); renderLib(); commit('Place ' + sp.cn);
  toast(`${sp.cn} planted`);
}
let libDrag = null, libNoClick = false;
const ghostEl = document.createElement('div');
ghostEl.className = 'dragghost'; ghostEl.setAttribute('aria-hidden', 'true');
document.body.appendChild(ghostEl);
$('libList').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-sp],[data-el]');
  if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
  libDrag = { id: b.dataset.sp || b.dataset.el, el: !!b.dataset.el, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse', pid: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  const d = libDrag;
  if (!d || e.pointerId !== d.pid) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on) {
    if (d.touch ? Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) : Math.hypot(dx, dy) > 6) {
      d.on = true;
      if (d.el) { const en = ENTRY[d.id]; ghostEl.innerHTML = `<span class="thumb">${entryThumb(en)}</span>${esc(en.name)}`; }
      else { const sp = PLANT_BY_ID[d.id]; ghostEl.innerHTML = `<span class="thumb">${plantThumb(sp)}</span>${esc(sp.cn)}`; }
      ghostEl.classList.add('show');
    } else if (d.touch && Math.abs(dy) > 12) libDrag = null;   // vertical swipe scrolls the list
    if (!d.on) return;
  }
  e.preventDefault();
  ghostEl.style.left = e.clientX + 'px'; ghostEl.style.top = e.clientY + 'px';
  const r = viewport.getBoundingClientRect(), over = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  ghostEl.classList.toggle('over', over);
  if (over) trackCursor(toWorld(e.clientX, e.clientY));
});
function endLibDrag(e, cancel) {
  const d = libDrag;
  if (!d || e.pointerId !== d.pid) return;
  libDrag = null;
  ghostEl.classList.remove('show', 'over');
  if (!d.on) return;
  libNoClick = true; setTimeout(() => { libNoClick = false; }, 50);
  if (cancel) return;
  const r = viewport.getBoundingClientRect();
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { if (d.el) dropEntry(d.id, e.clientX, e.clientY); else dropPlant(d.id, e.clientX, e.clientY); }
  else toast('Drop it on the plan');
}
document.addEventListener('pointerup', (e) => endLibDrag(e, false));
document.addEventListener('pointercancel', (e) => endLibDrag(e, true));
$('libList').addEventListener('click', (e) => {
  if (libNoClick) return;
  const el = e.target.closest('[data-el]');
  if (el) { useEntry(el.dataset.el); return; }
  const b = e.target.closest('[data-sp]');
  if (b) pickPlant(b.dataset.sp);
});
let libTimer = 0;
function renderLibInfo(id) { const sp = PLANT_BY_ID[id || libShown || libSp]; $('libInfo').innerHTML = sp ? speciesInfo(sp) : ''; }
let libShown = null;
/* the card shows the plant the pointer rests on, and keeps it: passing over others on the way to its buttons changes nothing */
$('libList').addEventListener('mouseover', (e) => { const b = e.target.closest('[data-sp]'); clearTimeout(libTimer); if (b && !libDrag && b.dataset.sp !== libShown) libTimer = setTimeout(() => { libShown = b.dataset.sp; renderLibInfo(libShown); }, 150); });
$('libList').addEventListener('mouseleave', () => clearTimeout(libTimer));
$('libAddPlant').addEventListener('click', () => showPlantForm());
$('libInfo').addEventListener('click', (e) => {
  const act = e.target.closest('[data-lib-act]');
  if (act) {
    const sp = PLANT_BY_ID[act.dataset.id], one = single();
    if (act.dataset.libAct === 'plant') pickPlant(sp.id);
    if (act.dataset.libAct !== 'plant' && one) { libSp = sp.id; if (tool !== 'select') setTool('select'); (act.dataset.libAct === 'bed' ? addToBed : swapPlant)(one, sp); renderLib(); }
    return;
  }
  const ed = e.target.closest('[data-cp-edit]'), del = e.target.closest('[data-cp-del]');
  if (ed) showPlantForm(ed.dataset.cpEdit);
  if (del) deleteCustomPlant(del.dataset.cpDel);
});
$('libSearch').addEventListener('input', (e) => { libQ = e.target.value; renderLib(); });
$('libCat').addEventListener('change', (e) => { libCat = e.target.value; renderLib(); });
$('libTags').addEventListener('click', (e) => { if (e.target.closest('[data-pol]')) { libPol = !libPol; renderLib(); } });
$('libSun').addEventListener('click', (e) => { const b = e.target.closest('[data-sun]'); if (b) { libSun = b.dataset.sun; renderLib(); } });
$('libClose').addEventListener('click', () => toggleLib(false));
$('libClose').title = 'Hide plant library';

/* ------------------------------------------------------------------ dock tabs */
document.querySelectorAll('[data-tabs]').forEach((g) => {
  g.querySelectorAll('[role="tab"]').forEach((b) => b.addEventListener('click', () => { showTab(b.dataset.pane); revealPane(b.dataset.pane); }));
});
function showTab(pane) {
  const b = document.querySelector(`[data-pane="${pane}"]`);
  if (!b) return;
  const g = b.closest('[data-tabs]');
  g.querySelectorAll('[role="tab"]').forEach((x) => { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); $(x.dataset.pane).hidden = x !== b; });
  if (pane === 'pHist') renderHist();
  if (pane === 'pObjects') renderObjects();
  if (pane === 'pSched') renderSched();
  if (pane === 'pCost') renderCost();
}
/* scroll the dock so an opened panel can be seen: on a laptop it may start below the edge */
function revealPane(pane) { if (innerWidth > 1000) $(pane).scrollIntoView({ block: 'nearest' }); }
/* the Show tab with one of its settings in view, for the menu entries that lead there */
function showControl(id) {
  showTab('pLayers'); revealPane('pLayers');
  const p = $('pLayers'); p.scrollTop += $(id).getBoundingClientRect().top - p.getBoundingClientRect().top - 22;
  if (innerWidth <= 1000) $(id).scrollIntoView({ block: 'center' });   // there the panels stand below the plan
}
const tabOpen = (pane) => !$(pane).hidden;

/* ------------------------------------------------------------------ properties */
const fld = (label, input) => `<div class="field"><label>${label}</label>${input}</div>`;
const numIn = (f, v, min, max, step, aria) => `<input type="number" data-f="${f}" value="${n(v)}" min="${min}" max="${max}" step="${step}" inputmode="decimal" aria-label="${aria}">`;
const ALIGN_ICO = {
  left: '<path d="M4 3v18"/><rect x="7" y="6" width="10" height="4"/><rect x="7" y="14" width="6" height="4"/>',
  hcenter: '<path d="M12 3v18"/><rect x="6" y="6" width="12" height="4"/><rect x="8" y="14" width="8" height="4"/>',
  right: '<path d="M20 3v18"/><rect x="7" y="6" width="10" height="4"/><rect x="11" y="14" width="6" height="4"/>',
  top: '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="10"/><rect x="14" y="7" width="4" height="6"/>',
  vmiddle: '<path d="M3 12h18"/><rect x="6" y="6" width="4" height="12"/><rect x="14" y="8" width="4" height="8"/>',
  bottom: '<path d="M3 20h18"/><rect x="6" y="7" width="4" height="10"/><rect x="14" y="11" width="4" height="6"/>',
  disth: '<path d="M3 4v16M21 4v16"/><rect x="9" y="8" width="6" height="8"/>',
  distv: '<path d="M4 3h16M4 21h16"/><rect x="8" y="9" width="8" height="6"/>',
};
const ALIGN_NAMES = { left: 'Align left edges', hcenter: 'Align centers', right: 'Align right edges', top: 'Align top edges', vmiddle: 'Align middles', bottom: 'Align bottom edges', disth: 'Distribute across', distv: 'Distribute down' };
function speciesCard(sp) {
  return `<div class="spcard"><span class="thumb">${plantThumb(sp)}</span><div><b>${esc(sp.cn)}</b><i>${esc(sp.bn)}</i>
    <small>${sp.t === 'turf' ? 'Lawn grass' : `Mature ${sp.w}′ W × ${sp.h}′ H`} · ${sp.sun.split('/').map((s) => SUN_NAMES[s]).join(', ')} · ${sp.z === 'annual' ? 'Annual' : 'Zones ' + sp.z}</small><small>${esc(sp.note)}</small></div></div>`;
}
/* No panel is drawn anew under a click. What was typed is taken over as soon as the pointer goes down somewhere else; a panel drawn at that moment takes away the button or field that is being clicked, so the click is lost, and the digits typed next pick tools. The same goes for the Tab key.
 * So the drawing waits until the click is over, and the cursor stays in the field it went to. The drawing of a panel with buttons or fields starts with: if (waits(box, draw)) return; */
let left = null, held = null, keyed = false;   // the field that is being left, what the pointer is down on, and whether the last thing used was the keyboard
const waiting = new Map(), DOWN = ['pointerdown', 'mousedown'], UP = ['pointerup', 'mouseup', 'pointercancel', 'keydown'];   // a finger leaves the field only with the mousedown that follows its pointerup; the list of a select keeps the end of a click to itself
const fieldKey = (el) => el.id || [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + '=' + a.value).join();
for (const ev of [...DOWN, ...UP]) document.addEventListener(ev, (e) => { held = DOWN.includes(ev) ? e.target : null; keyed = ev === 'keydown'; }, true);
document.addEventListener('change', (e) => { const t = e.target; left = t.type === 'number' || (keyed && /^(select-one|checkbox)$/.test(t.type)) ? t : null; if (t === held && t.tagName === 'SELECT') held = null; }, true);
window.addEventListener('change', (e) => { left = null; if (e.target.type === 'number') e.target.defaultValue = e.target.value; });   // taken over: from now on undo means the plan, not the digits
/* the cursor goes back into a field that was drawn anew */
function backIn(box, key, cursor) {
  const el = key && [...box.querySelectorAll('input,select,textarea,button')].find((q) => fieldKey(q) === key);
  if (!el || el === document.activeElement) return;
  el.focus({ preventScroll: true });
  if (el.type === 'number') { el.select(); if (cursor) cursorIn = el; }
}
function waits(box, draw) {
  if (!(left && box.contains(left)) && !(held && box.contains(held))) { waiting.delete(draw); return false; }
  const mine = {}, byHand = held;
  waiting.set(draw, mine);
  const go = () => setTimeout(() => {
    if (waiting.get(draw) !== mine) return;   // drawn meanwhile
    const at = box.contains(document.activeElement) ? document.activeElement : null, k = at && fieldKey(at), cursor = at === cursorIn;
    if (byHand && at && at.tagName === 'SELECT') { at.addEventListener('blur', go, { once: true }); return; }   // its list is open
    draw(); backIn(box, k, cursor);
  });
  if (held) { const up = () => { UP.forEach((ev) => document.removeEventListener(ev, up, true)); go(); }; UP.forEach((ev) => document.addEventListener(ev, up, true)); } else go();
  return true;
}
function renderProps() {
  renderOptCtx();
  const P = $('props'), items = selItems();
  if (waits(P, renderProps)) return;
  if (!items.length) {
    P.innerHTML = `<p class="muted">Pick a tool on the left, or a plant in the library, and click the plan to place it.</p>
      <p class="muted" style="margin-top:8px">Click anything you placed to move, resize or change it. Drag across empty space to select several. Right-click for more.</p>` + starterCard() + imageCard();
    return;
  }
  if (items.length > 1) {
    P.innerHTML = `<p class="props-h">${items.length} items selected</p>
      <div class="fieldlabel" style="margin-bottom:4px">Align &amp; distribute</div>
      <div class="alignbar">${Object.entries(ALIGN_ICO).map(([k, ico]) => `<button type="button" data-align="${k}" title="${ALIGN_NAMES[k]}" aria-label="${ALIGN_NAMES[k]}"><svg viewBox="0 0 24 24">${ico}</svg></button>`).join('')}</div>
      <div class="btnrow"><button type="button" class="btn" data-act="dup">Duplicate</button><button type="button" class="btn" data-act="lock">${items.every((i) => i.locked) ? 'Unlock' : 'Lock'}</button><button type="button" class="btn danger" data-act="del">Delete</button></div>` + oldBoxes(items);
    P.querySelectorAll('[data-some]').forEach((b) => { b.indeterminate = true; });
    return;
  }
  const it = items[0], t = T[it.type], sp = spOf(it), dis = it.locked ? ' disabled' : '';
  let h = `<p class="props-h"><span class="chip">${iconSVG(it.type, view.style, it.sp)}</span>${esc(t.name)}</p>`;
  const cats = spCats(it.type);
  if (it.bg) h += fld('Yard background', bgPicker('data-f="bgpick"', dis)) + `<p class="muted" style="margin:-4px 0 8px">Covers the whole yard under everything else and follows the property line.</p><div class="btnrow" style="margin-bottom:10px"><button type="button" class="btn" data-act="unbg"${dis}>Make it a shape I can edit</button></div>`;
  if (isBedType(it.type)) {
    const mix = bedMix(it);
    const opts = (sel0) => plantOptions(cats, sel0), inRows = bedRowsOn(it);
    h += `<div class="fieldlabel" style="margin-bottom:4px">Plants in this bed</div>`;
    h += mix.map((m, i) => `<div class="mixrow"><span class="chip">${plantThumb(m.sp)}</span><select data-mix="${i}" aria-label="Plant ${i + 1}"${dis}>${opts(m.sp.id)}</select>${mix.length > 1 ? `<input type="number" data-mixw="${i}" value="${Math.round(m.w * 100)}" min="1" max="100" aria-label="Share of the bed in percent"${dis}><span class="muted">%</span>` : ''}<button type="button" class="iconbtn" data-mixdel="${i}" aria-label="Remove ${esc(m.sp.cn)} from the bed"${dis || (mix.length === 1 && (it.type !== 'bedShape' || it.drift)) ? ' disabled style="visibility:hidden"' : ''}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`).join('');
    const on = standsIn(it, state.items), room = on.length && mix.length ? freeCounts(it, state.items) : null;
    if (it.drift) h += `<p class="muted" style="margin-bottom:6px">Plants only, in the mulch of the bed under them.</p>${bedUnder(it) ? '<div class="btnrow" style="margin-bottom:6px"><button type="button" class="btn" data-act="bedunder">Select the bed under it</button></div>' : ''}`;
    if (on.length) h += `<p class="muted" style="margin-bottom:6px">Everything planted in this bed goes along when you move, copy or delete it. Click a plant on the plan to change just that one.${room ? (room.some((q) => q) ? '' : ' There is no open mulch left between them for the plants above.') : ' Plants you add here fill the open mulch between them.'}</p>`;
    else if (!mix.length) h += '<p class="muted" style="margin-bottom:6px">Mulch only. Add plants, or place trees and shrubs on top of it.</p>';
    h += `<div class="btnrow" style="margin-bottom:6px"><button type="button" class="btn" data-act="mixadd"${dis}>+ Add a plant to this bed</button></div>`;
    if (!it.drift) h += `<label class="check" style="margin-bottom:6px"><input type="checkbox" data-f="rows" ${inRows ? 'checked' : ''}${dis}> Plant in rows (vegetable garden)</label>`;
    h += `<p class="muted" style="margin-bottom:10px">${inRows ? 'Rows run the long way of the bed, each crop at its own row spacing. ' : mix.length > 1 ? 'Plants are set out in natural drifts by their share. ' : ''}Tip: drag a plant from the library onto this bed to add it.</p>`;
    if (mix.length === 1) h += speciesCard(mix[0].sp);
    if (!it.drift) h += fld('Edge', `<select data-f="edge" aria-label="Bed edge"${dis}><option value="">None (flat bed)</option>${Object.entries(EDGES).map(([k, l]) => `<option value="${k}" ${it.edge === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
    if (it.type !== 'bedShape') h += fld('Bed shape', `<select data-f="form" aria-label="Bed shape"${dis}>${[['oval', 'Oval'], ['rect', 'Rectangle (square corners)'], ['round', 'Rounded rectangle']].map(([k, l]) => `<option value="${k}" ${bedForm(it) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
  } else if (cats.length) {
    if (sp) h += speciesCard(sp);
    const opts = (it.type === 'bedShape' ? '<option value="">Mulch only (no plants)</option>' : '') +
      plantOptions(cats, it.sp);
    h += fld(it.type.startsWith('lawn') ? 'Grass' : 'Plant', `<select data-f="sp" aria-label="Plant"${dis}>${opts}</select>`);
  }
  if (t.kind === 'circle') h += `<div class="row3">${t.sys ? fld('Throw ft', numIn('throw', it.r, 3, 60, 1, 'Throw radius in feet')) : fld(it.type === 'birdbath' ? 'Size ft' : 'Spread ft', numIn('spread', it.r * 2, 0.5, 120, 0.5, 'Spread in feet'))}${fld('X ft', numIn('x', it.x, -FAR, 2 * FAR, 0.5, 'X position'))}${fld('Y ft', numIn('y', it.y, -FAR, 2 * FAR, 0.5, 'Y position'))}</div>`;
  if (t.kind === 'box') {
    h += `<div class="row3">${fld('Width ft', numIn('w', it.w, 1, BIG, 0.5, 'Width in feet'))}${fld('Length ft', numIn('h', it.h, 1, BIG, 0.5, 'Length in feet'))}${fld('Rotate °', numIn('rot', it.rot || 0, -360, 360, 5, 'Rotation in degrees'))}</div>`;
    h += `<div class="row2">${fld('X ft', numIn('x', it.x, -FAR, 2 * FAR, 0.5, 'X position'))}${fld('Y ft', numIn('y', it.y, -FAR, 2 * FAR, 0.5, 'Y position'))}</div>`;
  }
  if (FREEFORM[it.type]) h += `<div class="btnrow" style="margin-bottom:10px"><button type="button" class="btn" data-act="freeform"${dis}>Make freeform (drag corners to any shape)</button></div>`;
  if (it.type === 'building' && !it.smooth) h += buildingProps(it, dis);
  if (t.kind === 'shape' && !it.bg) h += `<label class="check" style="margin-bottom:8px"><input type="checkbox" data-f="smooth" ${it.smooth ? 'checked' : ''}${dis}> Smooth curved edge</label><p class="muted" style="margin-bottom:8px">${Math.round(areaOf(it))} sq ft${it.drift ? '' : ` · ${polyLen(shapePoly(it.pts, it.smooth), true).toFixed(0)} ft of edging`}. Drag the white dots to reshape; drag a blue dot to add a point; Alt-click a point to remove it.</p>`;
  if (it.type === 'bubble') h += fld('Zone', `<select data-f="zone" aria-label="Zone"${dis}>${Object.entries(ZONES).map(([k, z]) => `<option value="${k}" ${it.zone === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select>`);
  if (it.type === 'patio' || it.type === 'paveShape') h += fld('Surface', `<select data-f="finish" aria-label="Surface"${dis}>${Object.entries(FINISHES).map(([k, z]) => `<option value="${k}" ${(it.finish || t.d.finish) === k ? 'selected' : ''}>${z}</option>`).join('')}</select>`);
  if (it.type === 'path') h += `<div class="row2">${fld('Width ft', numIn('width', it.width || 4, 1, 30, 0.5, 'Path width in feet'))}${fld('Surface', `<select data-f="finish" aria-label="Surface"${dis}>${Object.entries(PATH_FINISHES).map(([k, z]) => `<option value="${k}" ${(it.finish || 'concrete') === k ? 'selected' : ''}>${z}</option>`).join('')}</select>`)}</div>`;
  if (it.type === 'fence') {
    h += `<div class="row2">${fld('Fence style', `<select data-f="fstyle" aria-label="Fence style"${dis}>${Object.entries(FENCE_STYLES).map(([k, z]) => `<option value="${k}" ${(it.style || 'privacy') === k ? 'selected' : ''}>${z.replace(' fence', '')}</option>`).join('')}</select>`)}${fld('Height', `<select data-f="fheight" aria-label="Fence height"${dis}>${[3, 4, 5, 6, 8].map((v) => `<option value="${v}" ${(it.height || 6) === v ? 'selected' : ''}>${v} ft</option>`).join('')}</select>`)}</div>`;
    h += `<p class="muted" style="margin-bottom:8px">${{ privacy: 'Solid boards: blocks views and noise. Good for the busy street side and around the patio.', picket: 'Low and open: marks the edge of a front yard.', split: 'Rustic and open: marks a line without blocking views.', chain: 'See-through and low cost: keeps pets and kids in.', iron: 'Open and formal: lets light and views through.' }[it.style || 'privacy']}</p>`;
  }
  if (T[it.type].garden) {
    if (it.type === 'marker') h += fld('Station number', numIn('num', it.num || 1, 1, 99, 1, 'Station number'));
    if (it.type === 'gpumpkin') h += `<label class="check" style="margin-bottom:6px"><input type="checkbox" data-f="gcover" ${it.cover ? 'checked' : ''}${dis}> Shade tent over the fruit</label>`;
    h += `<p class="muted" style="margin-bottom:8px">${esc(GARDEN_T[it.type].tip)}${it.type === 'gpumpkin' ? ` This patch is ${Math.round(it.w * it.h).toLocaleString()} sq ft.` : ''}</p>`;
  }
  if (it.type === 'trellis') {
    const tc = trellisCounts(it), T0 = TRELLIS[trellisStyle(it)];
    h += fld('Trellis', `<select data-f="tstyle" aria-label="Trellis kind"${dis}>${Object.entries(TRELLIS).map(([k, z]) => `<option value="${k}" ${trellisStyle(it) === k ? 'selected' : ''}>${z.name}</option>`).join('')}</select>`);
    h += `<p class="muted" style="margin-bottom:8px">${esc(T0.note)} This run: ${tc.posts} posts and ${tc.vines} ${T0.crop.toLowerCase()}.</p>`;
  }
  if (it.type === 'shed') {
    h += `<div class="row2">${fld('Building', `<select data-f="shstyle" aria-label="Shed kind"${dis}>${Object.entries(SHED_STYLES).map(([s2, z]) => `<option value="${s2}" ${(it.style || 'gable') === s2 ? 'selected' : ''}>${z}</option>`).join('')}</select>`)}${it.style === 'green' ? '' : fld('Roof', `<select data-f="shroof" aria-label="Roof"${dis}>${Object.entries(SHED_ROOFS).map(([s2, z]) => `<option value="${s2}" ${(it.roof || 'shingle') === s2 ? 'selected' : ''}>${z}</option>`).join('')}</select>`)}</div>`;
    h += `<p class="muted" style="margin-bottom:8px">${n(it.w)} × ${n(it.h)} ft, ${Math.round(it.w * it.h)} sq ft. The doors are at the end with the ramp; turn the ${it.style === 'green' ? 'greenhouse' : 'shed'} with the yellow dot. Check local rules for how close a shed may sit to the property line (often 5 ft).</p>`;
  }
  if (it.type === 'stairs') {
    const k = stairSteps(it);
    h += fld('Material', `<select data-f="sstyle" aria-label="Step material"${dis}>${Object.entries(STAIR_STYLES).map(([s2, z]) => `<option value="${s2}" ${(it.style || 'stone') === s2 ? 'selected' : ''}>${z}</option>`).join('')}</select>`);
    h += `<p class="muted" style="margin-bottom:8px">${k} steps, each about ${Math.round(it.h / k * 12)} in. deep. At 6 in. a step they climb about ${ftIn(k * 0.5)}. Make the steps longer for a taller slope. The top is the end the arrow points to in Color line and B&W; use the yellow dot to turn them uphill.</p>`;
  }
  if (it.type === 'gate') {
    h += `<div class="row2">${fld('Gate', `<select data-f="gleaves" aria-label="Gate kind"${dis}>${Object.entries(GATE_KINDS).map(([k, z]) => `<option value="${k}" ${(it.leaves || 1) === +k ? 'selected' : ''}>${z}</option>`).join('')}</select>`)}${fld('Style', `<select data-f="gstyle" aria-label="Gate style"${dis}><option value="">Match the fence</option>${Object.entries(FENCE_STYLES).map(([k, z]) => `<option value="${k}" ${it.ownStyle && it.style === k ? 'selected' : ''}>${z.replace(' fence', '')}</option>`).join('')}</select>`)}</div>`;
    h += `<label class="check"><input type="checkbox" data-f="gflip" ${it.flip ? 'checked' : ''}${dis}> Swing to the other side</label>${(it.leaves || 1) === 1 ? `<label class="check"><input type="checkbox" data-f="ghinge" ${it.hinge === 'r' ? 'checked' : ''}${dis}> Hinge on the other post</label>` : ''}<p class="muted" style="margin:6px 0 8px">Width is the clear opening: 3 to 4 ft for a walk gate, 10 to 12 ft for a mower or vehicle. Drag it along a fence to move the opening.</p>`;
  }
  if (it.type === 'wall') {
    h += `<div class="row2">${fld('Wall', `<select data-f="wstyle" aria-label="Wall style"${dis}>${Object.entries(WALL_STYLES).map(([k, z]) => `<option value="${k}" ${it.style === k ? 'selected' : ''}>${z}</option>`).join('')}</select>`)}${fld('Height', `<select data-f="wheight" aria-label="Wall height"${dis}>${WALL_HEIGHTS.map((v) => `<option value="${v}" ${(it.height || 1.5) === v ? 'selected' : ''}>${ftIn(v)}</option>`).join('')}</select>`)}</div>`;
    h += `<label class="check" style="margin-bottom:8px"><input type="checkbox" data-f="smooth" ${it.smooth ? 'checked' : ''}${dis}> Curved wall</label><p class="muted" style="margin-bottom:8px">${WALL_NOTE[it.style] || ''} ${WALL_W[it.style] * 12} in. thick.</p>`;
  }
  if (it.type === 'stream') h += `<div class="row2">${fld('Width ft', numIn('width', it.width || 3, 1, 20, 0.5, 'Stream width in feet'))}${fld('Course', `<label class="check"><input type="checkbox" data-f="smooth" ${it.smooth ? 'checked' : ''}${dis}> Curved</label>`)}</div><p class="muted" style="margin-bottom:8px">A shallow stream over gravel with rocky banks. Run it downhill into a pond for a recirculating water feature.</p>`;
  if (it.type === 'pondShape') h += `<p class="muted" style="margin-bottom:8px">Natural pond with a boulder edge, water lilies and rushes. Keep it 2 ft deep or more for fish, and away from big trees (leaves).</p>`;
  if (it.type === 'lights') {
    h += fld('Bulbs', `<select data-f="lstyle" aria-label="Light style"${dis}>${Object.entries(LIGHT_STYLES).map(([k, z]) => `<option value="${k}" ${it.style === k ? 'selected' : ''}>${z}</option>`).join('')}</select>`);
    h += `<label class="check" style="margin-bottom:8px"><input type="checkbox" data-f="smooth" ${it.smooth ? 'checked' : ''}${dis}> Draped (curved)</label><p class="muted" style="margin-bottom:8px">${lightBulbs(it)} bulbs. The dark dots are the poles or hooks they hang from; place them over a patio, pergola or along a fence.</p>`;
  }
  h += proProps(it, dis);
  if (t.kind === 'line') h += `<p class="muted" style="margin-bottom:8px">${polyLen(it.pts).toFixed(1)} ft long. Drag a white dot to move a corner, a blue dot to add one.</p>`;
  if (t.kind === 'text') { h += fld('Text', `<input type="text" data-f="text" value="${esc(it.text || '')}" maxlength="200" aria-label="Label text"${dis}>`); h += fld('Text size ft', numIn('size', it.size, 0.5, 20, 0.25, 'Text size')); }
  else if (!t.note) h += fld(it.type === 'bubble' ? 'Label (blank shows the zone)' : 'Label', `<input type="text" data-f="label" value="${esc(it.label || '')}" placeholder="${t.tree ? 'e.g. Shade for patio' : 'Optional'}" maxlength="120" aria-label="Label"${dis}>`);
  h += `<div class="field"><label>Opacity ${Math.round((it.op ?? 1) * 100)}%${T[it.type].tree ? ' · lower it to see what is under the canopy' : ''}</label><input type="range" data-f="op" min="10" max="100" step="5" value="${Math.round((it.op ?? 1) * 100)}" aria-label="Opacity"${dis} style="height:auto;padding:0"></div>`;
  h += oldBoxes([it]);
  h += `<label class="check" style="margin:2px 0 10px"><input type="checkbox" data-f="locked" ${it.locked ? 'checked' : ''}> Lock (can't be moved or changed)</label>`;
  h += `<div class="btnrow"><button type="button" class="btn" data-act="dup">Duplicate</button><button type="button" class="btn" data-act="fwd" title="Bring forward (Ctrl+])">Forward</button><button type="button" class="btn" data-act="bwd" title="Send backward (Ctrl+[)">Backward</button><button type="button" class="btn" data-act="front" title="Bring to front (Ctrl+Shift+])">To front</button><button type="button" class="btn" data-act="back" title="Send to back (Ctrl+Shift+[)">To back</button><button type="button" class="btn danger" data-act="del"${dis}>Delete</button></div>`;
  P.innerHTML = h;
  if (it.locked) P.querySelectorAll('input[type="number"]').forEach((i) => { i.disabled = true; });
}
function syncPropsValues() {
  const it = single();
  if (!it) return;
  const set = (f, v) => { const el = $('props').querySelector(`[data-f="${f}"]`); if (el && document.activeElement !== el) el.value = el.defaultValue = n(v); };
  const k = T[it.type].kind;
  if (k === 'circle') { set('spread', it.r * 2); set('throw', it.r); set('x', it.x); set('y', it.y); }
  if (k === 'box') { set('w', it.w); set('h', it.h); set('rot', it.rot || 0); set('x', it.x); set('y', it.y); }
}
for (const ev of ['input', 'change', 'click']) $('props').addEventListener(ev, buildingEvent);
$('props').addEventListener('input', (e) => {
  const f = e.target.dataset.f, it = single();
  if (!f || !it || it.locked) return;
  const v = e.target.value, num = parseFloat(v), ok = Number.isFinite(num);
  switch (f) {
    case 'spread': if (ok) it.r = clamp(num / 2, 0.25, 60); break;
    case 'throw': if (ok) it.r = clamp(num, 3, 60); break;
    case 'x': if (ok) it.x = clamp(num, -FAR, 2 * FAR); break;
    case 'y': if (ok) it.y = clamp(num, -FAR, 2 * FAR); break;
    case 'w': if (ok) it.w = clamp(num, 1, BIG); break;
    case 'h': if (ok) it.h = clamp(num, 1, BIG); break;
    case 'rot': if (ok) it.rot = num % 360; break;
    case 'width': if (ok) it.width = clamp(num, 1, 30); break;
    case 'size': if (ok) it.size = clamp(num, 0.5, 20); break;
    case 'num': if (ok) it.num = clamp(Math.round(num), 1, 99); break;
    case 'text': it.text = v.slice(0, 200); break;
    case 'label': if (v) it.label = v.slice(0, 120); else delete it.label; break;
    case 'op': { if (ok) { if (num >= 100) delete it.op; else it.op = clamp(num, 10, 100) / 100; } const lb = e.target.closest('.field').querySelector('label'); if (lb) lb.firstChild.textContent = `Opacity ${Math.round((it.op ?? 1) * 100)}%`; break; }
    default: return;
  }
  renderItems([it.id]);
  commitSoon(f === 'label' || f === 'text' ? 'Edit label' : 'Edit ' + ({ spread: 'size', w: 'size', h: 'size', rot: 'rotation', x: 'position', y: 'position', op: 'opacity', num: 'number' }[f] || f));
});
$('props').addEventListener('change', (e) => {
  const it0 = single();
  if (it0 && !it0.locked && (e.target.dataset.mix !== undefined || e.target.dataset.mixw !== undefined)) {
    const mix = mixOf(it0), i = +(e.target.dataset.mix ?? e.target.dataset.mixw);
    if (!mix[i]) return;
    if (e.target.dataset.mix !== undefined) mix[i].sp = e.target.value; else { mix[i].w = clamp(parseFloat(e.target.value) || 1, 1, 100); balance(mix, i); }
    setMix(it0, mix); renderItems([it0.id]); renderProps(); commit('Change bed plants'); return;
  }
  const f = e.target.dataset.f, it = single();
  if (f === 'exist' || f === 'gone') { oldChange(f, e.target.checked); return; }
  if (!f || !it) return;
  const v = e.target.value;
  if (f === 'locked') { if (e.target.checked) it.locked = true; else delete it.locked; renderProps(); renderPlan(); commit(it.locked ? 'Lock' : 'Unlock'); return; }
  if (it.locked) return;
  if (f === 'bgpick') { pickBackground(e.target.value); return; }
  if (f === 'sp') {
    const sp = PLANT_BY_ID[v];
    if (sp) { it.sp = sp.id; if (T[it.type].kind === 'circle') it.r = Math.max(0.5, sp.w / 2); } else delete it.sp;
    renderPlan(); renderProps(); commit('Change plant'); return;
  }
  if (f === 'rows') { it.rows = e.target.checked; renderItems([it.id]); renderProps(); renderOptCtx(); commit(it.rows ? 'Plant in rows' : 'Plant in drifts'); return; }
  if (f === 'smooth') { setSmooth(it, e.target.checked); renderItems([it.id]); renderProps(); commit(it.smooth ? 'Smooth edge' : 'Straight edge'); return; }
  if (f === 'zone') { it.zone = ZONES[v] ? v : 'private'; renderItems([it.id]); commit('Change zone'); return; }
  if (f === 'finish') { it.finish = v; renderItems([it.id]); commit('Change surface'); return; }
  if (f === 'form') { it.form = v; renderItems([it.id]); commit('Change bed shape'); return; }
  if (f === 'edge') { if (EDGES[v]) it.edge = v; else delete it.edge; renderItems([it.id]); renderOptCtx(); commit(v ? 'Raise bed' : 'Remove bed edge'); return; }
  if (f === 'fstyle') { it.style = FENCE_STYLES[v] ? v : 'privacy'; it.height = FENCE_HEIGHT[it.style]; Object.assign(lastFence, { style: it.style, height: it.height }); syncGates(); renderPlan(); renderProps(); commit('Change fence style'); return; }
  if (f === 'tstyle') { it.style = TRELLIS[v] ? v : 'grape'; it.width = TRELLIS[it.style].cw; toolPreset.trellis = { style: it.style, width: it.width }; renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change trellis'); return; }
  if (f === 'gcover') { if (e.target.checked) it.cover = true; else delete it.cover; renderItems([it.id]); commit('Pumpkin shade tent'); return; }
  if (f === 'shstyle') { it.style = SHED_STYLES[v] ? v : 'gable'; renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change shed'); return; }
  if (f === 'shroof') { it.roof = SHED_ROOFS[v] ? v : 'shingle'; renderItems([it.id]); renderOptCtx(); commit('Change shed roof'); return; }
  if (f === 'sstyle') { it.style = STAIR_STYLES[v] ? v : 'stone'; toolPreset.stairs = Object.assign(toolPreset.stairs || {}, { style: it.style }); renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change step material'); return; }
  if (f === 'gleaves') { it.leaves = +v === 2 ? 2 : 1; if (it.leaves === 2 && it.w < 6) it.w = 10; if (it.leaves === 1 && it.w > 8) it.w = 4; renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change gate'); return; }
  if (f === 'gstyle') { if (FENCE_STYLES[v]) { it.style = v; it.ownStyle = true; } else { delete it.ownStyle; gateSnap(it); } renderItems([it.id]); renderProps(); commit('Change gate style'); return; }
  if (f === 'gflip') { if (e.target.checked) it.flip = true; else delete it.flip; renderItems([it.id]); commit('Flip gate swing'); return; }
  if (f === 'ghinge') { if (e.target.checked) it.hinge = 'r'; else delete it.hinge; renderItems([it.id]); commit('Move gate hinge'); return; }
  if (f === 'wstyle') { setWallStyle(it, v); renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change wall'); return; }
  if (f === 'wheight') { it.height = +v || 1.5; toolPreset.wall.height = it.height; renderItems([it.id]); commit('Change wall height'); return; }
  if (f === 'lstyle') { it.style = LIGHT_STYLES[v] ? v : 'bistro'; toolPreset.lights = { style: it.style }; renderItems([it.id]); renderProps(); renderOptCtx(); commit('Change lights'); return; }
  if (f === 'fheight') { it.height = +v || 6; lastFence.height = it.height; renderItems([it.id]); commit('Change fence height'); return; }
  if (proField(it, f, v, e)) return;
  flush();
});
$('props').addEventListener('click', (e) => {
  const md = e.target.closest('[data-mixdel]'), it0 = single();
  if (md && it0 && !it0.locked) { const mix = mixOf(it0); mix.splice(+md.dataset.mixdel, 1); balance(mix); setMix(it0, mix); renderItems([it0.id]); renderProps(); commit('Remove plant from bed'); return; }
  const al = e.target.closest('[data-align]');
  if (al) { align(al.dataset.align); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  ({ dup: duplicate, del: removeSel, front: () => reorder(2), fwd: () => reorder(1), bwd: () => reorder(-1), back: () => reorder(-2), lock: toggleLock, mixadd: mixAdd, bedunder: () => { const b = single() && bedUnder(single()); if (b) select(b.id); }, freeform: makeFreeform, unbg: () => { const b = single(); if (!b || !b.bg) return; delete b.bg; renderPlan(); renderProps(); renderOverlay(); commit('Make background a shape'); toast('Drag the corner points to reshape it'); } })[a.dataset.act]();
});

/* ------------------------------------------------------------------ selection and edits */
function setSel(ids) {
  flush();
  sel = withGroups(ids.filter((id) => byId(id)));
  renderProps(); renderOverlay(); if (view.lib) renderLibInfo();
  markObjSel();
}
function markObjSel() { if (tabOpen('pObjects')) for (const r of $('objList').querySelectorAll('[data-obj]')) { const on = sel.includes(r.dataset.obj); if ((r.getAttribute('aria-selected') === 'true') !== on) r.setAttribute('aria-selected', on); } }
const select = (id) => setSel(id ? [id] : []);
const editable = () => selItems().filter((i) => !i.locked && !i.bg);
/* What goes along with each item: a bed that has plantings in it, as the starter layouts make them, carries everything standing in it
 * when it is moved, copied or deleted. The selection stays what was clicked. */
function loads(items) { const has = new Set(items.map((i) => i.id)); return items.map((b) => standsIn(b, state.items).filter((i) => !i.locked && !has.has(i.id) && has.add(i.id))); }
const withLoads = (items) => items.concat(...loads(items));
const bedUnder = (drift) => state.items.slice().reverse().find((b) => !b.hidden && standsIn(b, [drift]).length);
function removeSel() {
  const items = selItems().filter((i) => !i.locked);
  if (!items.length) { if (sel.length) toast('Unlock it first'); return; }
  const load = [].concat(...loads(items)), more = load.filter((i) => !T[i.type].tree), trees = load.length - more.length, all = items.concat(more), one = items.length === 1 ? items[0] : null;
  const ids = new Set(all.map((i) => i.id)), name = one && (one.drift ? nameOf(one) : T[one.type].name);
  state.items = state.items.filter((i) => !ids.has(i.id));
  sel = sel.filter((id) => !ids.has(id));
  renderProps(); renderPlan(); commit(!one ? `Delete ${all.length} items` : 'Delete ' + (one.drift ? 'planting' : name.toLowerCase()));
  toast((!one ? `${all.length} items deleted` : more.length ? 'Bed deleted with everything planted in it' : `${name} deleted`) + (trees ? `. The tree${trees > 1 ? 's stay' : ' stays'}.` : ''));
}
function moveItem(it, dx, dy) {
  if (it.pts) it.pts = it.pts.map((p) => [r1(p[0] + dx), r1(p[1] + dy)]);
  else { it.x = r1(it.x + dx); it.y = r1(it.y + dy); }
}
function cloneItems(items, dx, dy) { const gmap = {}; return items.map((it) => { const c = clone(it); c.id = uid(); delete c.locked; delete c.bg; delete c.sl; if (c.grp) c.grp = gmap[c.grp] = gmap[c.grp] || uid(); moveItem(c, dx, dy); return c; }); }
function duplicate() {
  const items = selItems(), all = withLoads(items);
  if (!items.length) return;
  const copies = cloneItems(all, 3, 3);
  addCopies(copies, all);
  sel = copies.slice(0, items.length).map((c) => c.id);
  renderProps(); renderPlan(); commit('Duplicate');
}
function copySel(cut) {
  const items = selItems();
  if (!items.length) return;
  const all = withLoads(items).filter((i, k) => !cut || k < items.length || !T[i.type].tree);   // a cut leaves the trees in a bed standing
  clip = clone(all); clipN = items.length; pasteN = 0;
  if (cut) removeSel(); else toast(items.length === 1 && all.length > 1 ? 'Bed copied with everything planted in it' : `Copied ${all.length} item${all.length > 1 ? 's' : ''}`);
}
function paste() {
  if (!clip.length) { toast('Nothing to paste'); return; }
  pasteN++;
  const copies = cloneItems(clip, 2 * pasteN, 2 * pasteN);
  addCopies(copies, clip.map((c) => byId(c.id)));
  sel = copies.slice(0, clipN).map((c) => c.id);
  renderProps(); renderPlan(); commit('Paste');
}
/* curved or straight edges; false when they are so already. A curve that keeps some corners sharp comes back the same after straight */
function setSmooth(it, on) {
  if (!!it.smooth === on) return false;
  if (on) { it.smooth = it.curve || true; delete it.curve; } else { if (Array.isArray(it.smooth)) it.curve = it.smooth; it.smooth = false; }
  return true;
}
/* those corners go by point number: d = 1 after a point was put in at i, -1 after point i was taken out */
function sharpShift(it, i, d) { for (const k of ['smooth', 'curve']) if (Array.isArray(it[k])) it[k] = it[k].filter((c) => d > 0 || c !== i).map((c) => (c >= i ? c + d : c)); }
function selectAll() { setSel(state.items.filter((i) => !i.locked && !i.bg && !i.hidden && (layerOf(i) === 'design' ? view.design && proShown(i) : view.diagram)).map((i) => i.id)); }
/* dir: 2 to front, 1 forward, -1 backward, -2 to back. Forward/backward step past the next item that overlaps it */
function reorder(dir) {
  const items = selItems().filter((i) => !i.locked);
  if (!items.length) return;
  const ids = new Set(items.map((i) => i.id));
  const overlaps = (a2, b2) => { const p2 = bbox(a2), q = bbox(b2); return p2.x1 < q.x2 && p2.x2 > q.x1 && p2.y1 < q.y2 && p2.y2 > q.y1; };
  if (Math.abs(dir) === 2) {
    const rest = state.items.filter((i) => !ids.has(i.id));
    state.items = dir > 0 ? rest.concat(items) : items.concat(rest);
  } else {
    const order = items.slice().sort((x, y) => (state.items.indexOf(y) - state.items.indexOf(x)) * dir);
    for (const it of order) {
      const arr = state.items, i = arr.indexOf(it);
      let j = i + dir;
      while (j >= 0 && j < arr.length && (ids.has(arr[j].id) || layerOf(arr[j]) !== layerOf(it) || !overlaps(arr[j], it))) j += dir;
      if (j < 0 || j >= arr.length) { j = dir > 0 ? arr.length - 1 : 0; while (j !== i && layerOf(arr[j]) !== layerOf(it)) j -= dir; }
      if (j === i) continue;
      arr.splice(i, 1); arr.splice(j, 0, it);
    }
  }
  renderPlan(); renderObjects(); commit({ 2: 'Bring to front', 1: 'Bring forward', '-1': 'Send backward', '-2': 'Send to back' }[dir]);
}
function toggleLock() {
  const items = selItems();
  if (!items.length) return;
  const lock = !items.every((i) => i.locked);
  items.forEach((i) => { if (lock) i.locked = true; else delete i.locked; });
  renderProps(); renderPlan(); commit(lock ? 'Lock' : 'Unlock');
  toast(lock ? 'Locked' : 'Unlocked');
}
function rotate90() {
  const items = editable().filter((i) => T[i.type].kind === 'box');
  if (!items.length) { toast('Select a rectangle or oval to rotate'); return; }
  items.forEach((i) => { i.rot = (((i.rot || 0) + 90 + 180) % 360) - 180; });
  renderPlan(); renderProps(); commit('Rotate 90°');
}
function align(mode) {
  const items = editable();
  if (items.length < 2) return;
  const bs = items.map(bbox), load = loads(items), move = (i, dx, dy) => [items[i]].concat(load[i]).forEach((it) => moveItem(it, dx, dy));
  const X1 = Math.min(...bs.map((b) => b.x1)), X2 = Math.max(...bs.map((b) => b.x2)), Y1 = Math.min(...bs.map((b) => b.y1)), Y2 = Math.max(...bs.map((b) => b.y2));
  if (mode === 'disth' || mode === 'distv') {
    if (items.length < 3) { toast('Select three or more to distribute'); return; }
    const ax = mode === 'disth' ? 0 : 1;
    const order = items.map((it, i) => ({ i, c: ax ? (bs[i].y1 + bs[i].y2) / 2 : (bs[i].x1 + bs[i].x2) / 2 })).sort((a, b) => a.c - b.c);
    const first = order[0].c, step = (order[order.length - 1].c - first) / (order.length - 1);
    order.forEach((o, i) => { const d = first + step * i - o.c; move(o.i, ax ? 0 : d, ax ? d : 0); });
  } else {
    items.forEach((it, i) => {
      const b = bs[i];
      const dx = { left: X1 - b.x1, right: X2 - b.x2, hcenter: (X1 + X2) / 2 - (b.x1 + b.x2) / 2 }[mode] || 0;
      const dy = { top: Y1 - b.y1, bottom: Y2 - b.y2, vmiddle: (Y1 + Y2) / 2 - (b.y1 + b.y2) / 2 }[mode] || 0;
      move(i, dx, dy);
    });
  }
  renderPlan(); commit(ALIGN_NAMES[mode]);
}

/* ------------------------------------------------------------------ placing and drawing */
function newItem(type, p) {
  const t = T[type];
  const it = Object.assign({ id: uid(), type }, clone(t.d));
  if (spCats(type).length) { if (PLANT_BY_ID[curSp[type]]) it.sp = curSp[type]; else delete it.sp; }
  if (type === 'fence') Object.assign(it, lastFence);
  if (toolPreset[type]) Object.assign(it, clone(toolPreset[type]));
  if (Array.isArray(it.mix) && it.mix.length) it.sp = it.mix[0].sp;
  if ((t.kind === 'shape' || t.kind === 'line') && drawSmooth[type] !== undefined) it.smooth = drawSmooth[type];
  if (t.kind === 'line' || t.kind === 'shape') return it;
  it.x = r1(p[0]); it.y = r1(p[1]);
  if (t.kind === 'circle' && t.plant && PLANT_BY_ID[it.sp]) it.r = Math.max(0.5, PLANT_BY_ID[it.sp].w / 2);
  if (bedFormPref[type] && bedFormPref[type] !== (type === 'groundcover' ? 'round' : 'oval') && !(toolPreset[type] && toolPreset[type].form)) it.form = bedFormPref[type];
  if (type === 'marker') it.num = 1 + Math.max(0, ...state.items.filter((x) => x.type === 'marker').map((x) => +x.num || 0));
  if (t.kind === 'box') it.rot = 0;
  if (t.kind === 'text') it.text = 'Label';
  return it;
}
/* snapping: corners of other items and of the base plan within 10 px, else the 1 ft grid */
/* a stream point near a pond lands exactly on the pond's edge, so the stream runs into it (works even with Snap off) */
function pondSnap(p, exceptId) {
  const tol = Math.max(5, 30 / view.k);
  let best = null, bd = tol;
  for (const it of state.items) {   // another stream: land on its centre line, so this one runs into it
    if (it.type !== 'stream' || it.hidden || it.id === exceptId) continue;
    const r = nearestOnLine(p, streamLine(it)), lim = Math.max(tol * 0.6, (it.width || 3) / 2 + 1);
    if (r.d < bd && r.d < lim) { bd = r.d; best = r.q; }
  }
  for (const it of state.items) {
    if (it.type !== 'pondShape' || it.hidden) continue;
    const poly = shapePoly(it.pts, it.smooth), r = nearestOnPoly(p, poly), d = inPoly(p, poly) ? 0 : r.d;
    if (d < bd || (inPoly(p, poly) && bd > 0)) { bd = d; best = r.q; }
  }
  return best;
}
/* everything a point can snap to: corners, and the edges of the lot, the house, the driveway and other objects.
 * Built once per edit (the plan doesn't change while a point is being placed) and reused for every mouse move. */
let snapGeo = null;
function snapGeometry(exceptId) {
  if (snapGeo && snapGeo.except === exceptId && snapGeo.rev === stateRev) return snapGeo;
  const pts = [], segs = [];
  const ring = (poly) => { for (let i = 0; i < poly.length; i++) segs.push([poly[i], poly[(i + 1) % poly.length]]); };
  const run = (line) => { for (let i = 1; i < line.length; i++) segs.push([line[i - 1], line[i]]); };
  const L = lot();
  ring(L.poly);
  if (isScott()) {
    pts.push(...SNAP_PTS); ring(HOUSE); ring(GARAGE);
    run([[DRIVE.x1, DRIVE.y1], [DRIVE.x1, DRIVE.y2]]); run([[DRIVE.x2, DRIVE.y1], [DRIVE.x2, DRIVE.y2]]); run([[0, 107], [82, 107]]);
  } else pts.push(...L.poly);
  for (const it of state.items) {
    if (it.id === exceptId || it.hidden || !(layerOf(it) === 'design' ? view.design && proShown(it) : view.diagram)) continue;
    const k = T[it.type].kind;
    if (k === 'shape') { pts.push(...it.pts); ring(shapePoly(it.pts, it.smooth)); }
    else if (k === 'line') {
      pts.push(...it.pts);
      const line = it.smooth ? wallLine(it) : it.pts;
      if (it.width > 1) { run(offsetLine(line, it.width / 2)); run(offsetLine(line, -it.width / 2)); } else run(line);
    } else if (k === 'box') {
      const poly = itemPoly(it);
      pts.push(...poly, [it.x, it.y]);
      if (isBedType(it.type) && bedForm(it) === 'oval') { const o = []; for (let i = 0; i < 32; i++) { const a = Math.PI * i / 16; o.push(toWorldPt(it, [it.w / 2 * Math.cos(a), it.h / 2 * Math.sin(a)])); } ring(o); } else if (!T[it.type].furn || /^pool|hottub|sandbox|pergola/.test(it.type)) ring(poly);
    } else if (k === 'circle') pts.push([it.x, it.y]);
  }
  snapGeo = { except: exceptId, rev: stateRev, pts, segs };
  return snapGeo;
}
function snapPt(p, exceptId, type) {
  snapMark = null; snapPond = false; snapGuide = [];
  if (type === 'stream') { const q = pondSnap(p, exceptId); if (q) { snapMark = q; snapPond = true; return [q[0], q[1]]; } }
  if (!view.snap) return p;
  const tol = 10 / view.k, G = snapGeometry(exceptId || null);
  const cand = draft ? G.pts.concat(draft.pts) : G.pts;
  // 1. a corner
  let best = null, bd = tol;
  for (const c of cand) { const d = dist(c, p); if (d < bd) { bd = d; best = c; } }
  if (best) { snapMark = best; return [best[0], best[1]]; }
  // 2. an edge: land on it, and show which one
  let seg = null, q = null; bd = tol * 0.8;
  for (const s of G.segs) {
    const a = s[0], b = s[1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    if (!L2) continue;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(p[0] - x, p[1] - y);
    if (d < bd) { bd = d; seg = s; q = [x, y]; }
  }
  if (seg) { snapMark = q; snapGuide = [{ a: seg[0], b: seg[1] }]; return q; }
  // 3. in line with a nearby corner, across or up and down; otherwise the 1 ft grid
  const out = [Math.round(p[0]), Math.round(p[1])], at = tol * 0.6;
  let bx = null, by = null, dxb = at, dyb = at;
  for (const c of cand) {
    if (dist(c, p) > 80) continue;
    const ex = Math.abs(c[0] - p[0]), ey = Math.abs(c[1] - p[1]);
    if (ex < dxb || (ex < at && bx && Math.abs(ex - dxb) < 1e-6 && ey < Math.abs(bx[1] - p[1]))) { dxb = ex; bx = c; }
    if (ey < dyb || (ey < at && by && Math.abs(ey - dyb) < 1e-6 && ex < Math.abs(by[0] - p[0]))) { dyb = ey; by = c; }
  }
  if (bx) out[0] = bx[0];
  if (by) out[1] = by[1];
  if (bx) snapGuide.push({ a: bx, b: out, dash: true });
  if (by) snapGuide.push({ a: by, b: out, dash: true });
  return out;
}
function gateSnap(it) {
  let best = null, bd = 3.5;
  for (const f of state.items) {
    if (f.type !== 'fence' || f.hidden) continue;
    for (let i = 1; i < f.pts.length; i++) {
      const a = f.pts[i - 1], b = f.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 0.5) continue;
      const half = Math.min(0.5, it.w / 2 / L);   // keep the whole opening on this run when it fits
      const t = clamp(((it.x - a[0]) * dx + (it.y - a[1]) * dy) / (L * L), half, 1 - half), q = [a[0] + dx * t, a[1] + dy * t], d = dist(q, [it.x, it.y]);
      if (d < bd) { bd = d; best = { q, ang: Math.atan2(dy, dx) * 180 / Math.PI, f }; }
    }
  }
  if (!best) return false;
  it.x = Math.round(best.q[0] * 100) / 100; it.y = Math.round(best.q[1] * 100) / 100; it.rot = Math.round(best.ang * 10) / 10;
  if (!it.ownStyle) it.style = best.f.style || 'privacy';
  return true;
}
/* gates that follow their fence's style pick up a change to it */
function syncGates() { for (const g of state.items) if (g.type === 'gate' && !g.ownStyle && !g.locked) gateSnap(g); }
let lastPut = { t: 0, p: [0, 0] };
function placeAt(p, near = 5) {
  const t = T[tool], now = performance.now();
  if (!t || t.kind === 'line' || t.kind === 'shape') return;
  if (t.stay && now - lastPut.t < 380 && dist(p, lastPut.p) * view.k < near) return;   // a double click plants once, not two trees on one spot
  lastPut = { t: now, p };
  if (view.snap) p = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2];
  const it = newItem(tool, p);
  if (it.type === 'gate') toast(gateSnap(it) ? 'Gate set into the fence. It takes the fence\'s style; drag it along the fence to move the opening.' : 'Drag the gate onto a fence and it snaps into the line.');
  addItem(it);
  sel = [it.id];
  const label = 'Place ' + (spOf(it) && t.plant ? spOf(it).cn : t.name.toLowerCase());
  if (!t.stay) setTool('select');
  renderProps(); renderPlan(); commit(label);
  if (t.kind === 'text') { const inp = $('props').querySelector('[data-f="text"]'); if (inp) { inp.focus(); inp.select(); } }
}
let lastTap = { t: 0, x: 0, y: 0 };
function polyClick(p, sx, sy) {
  const now = performance.now();
  const dbl = draft && now - lastTap.t < 380 && Math.hypot(sx - lastTap.x, sy - lastTap.y) < 12;
  lastTap = { t: now, x: sx, y: sy };
  if (dbl) { finishDraft(); return; }
  const t = T[tool];
  if (draft && t.kind === 'shape' && draft.pts.length >= 3 && dist(draft.pts[0], p) < 10 / view.k) { finishDraft(); return; }
  p = snapPt(p, null, tool);
  if (!draft) draft = { type: tool, pts: [] };
  const last = draft.pts[draft.pts.length - 1];
  if (!last || dist(last, p) > 0.3) draft.pts.push([r1(p[0]), r1(p[1])]);
  if (T[tool].note && draft.pts.length === 2) { finishDraft(); return; }
  $('hint').textContent = hintFor(tool);
  renderOverlay();
}
function finishDraft() {
  const d = draft;
  draft = null; snapMark = null; snapGuide = [];
  if (!d) return;
  const t = T[d.type], min = t.kind === 'shape' ? 3 : 2;
  if (d.pts.length < min) { renderOverlay(); $('hint').textContent = hintFor(tool); toast(`Needs at least ${min} points`); return; }
  if (d.type === 'lotline') { setLotLine(d.pts); return; }
  const it = newItem(d.type, null);
  it.pts = d.pts;
  if (it.type === 'building') buildingDrawn(it);
  proNewLine(it);
  addItem(it);
  sel = [it.id];
  if (d.type === 'dim') $('hint').textContent = hintFor(tool); else setTool('select');   // dimensions come in runs: the tool stays on until Esc
  renderProps(); renderPlan(); commit('Draw ' + t.name.replace(' (draw)', '').toLowerCase());
  if (d.type === 'callout') { showTab('pProps'); const tx = $('props').querySelector('[data-f="text"]'); if (tx && !matchMedia('(pointer: coarse)').matches) { tx.focus(); tx.select(); } }
}
function cancelDraft() { draft = null; snapMark = null; snapGuide = []; $('hint').textContent = hintFor(tool); renderOverlay(); }

/* ------------------------------------------------------------------ pointer input */
const pointers = new Map();
let drag = null, pinch = null, spaceDown = false;
madeBusy = () => !!(drag || pinch);   // objects.js sharpens its pictures between gestures
/* If a step ever throws, don't leave the plan stuck mid-drag: drop the gesture, redraw, and say so (a few times at most). */
let crashes = 0;
function recover(err) {
  crashes++;
  drag = null; pinch = null; marquee = null; pointers.clear(); snapMark = null; snapGuide = [];
  try { svg.classList.remove('panning'); bakeView(); renderPlan(); } catch (e) { /* the next edit redraws */ }
  if (crashes <= 3) { console.warn('Verdant Studio recovered from an error:', err); toast('That step hit a problem, so it was skipped. Your design is safe: try again, or use Undo.'); }
}
addEventListener('error', (e) => { if (e.error) recover(e.error); });
addEventListener('unhandledrejection', (e) => recover(e.reason));
svg.addEventListener('pointerdown', (e) => {
  closeMenus();
  const at = document.activeElement;
  if (at && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) at.blur();   // takes over what is typed there while the thing it belongs to is still selected
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    if (drag && drag.moved && (drag.mode === 'move' || drag.mode === 'handle')) commit(drag.label);
    drag = null; marquee = null;
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    return;
  }
  if (pointers.size > 2) return;
  e.preventDefault();
  const p = toWorld(e.clientX, e.clientY);
  const startPan = () => ({ mode: 'pan', sx: e.clientX, sy: e.clientY, cx: view.cx, cy: view.cy });
  if (e.button === 1 || spaceDown || tool === 'hand') { drag = startPan(); svg.classList.add('panning'); return; }
  if (tool === 'select') {
    const hEl = e.target.closest('[data-h]');
    const iEl = e.target.closest('[data-id]');
    const one = single();
    if (hEl && one && !one.locked) {
      const h = hEl.getAttribute('data-h');
      if (h[0] === 'v' && e.altKey) { removeVertex(one, +h.slice(1)); return; }
      if (h[0] === 'm') { const i = +h.slice(1); if (one.doors) doorsAfterAdd(one, i, 0.5); one.pts.splice(i + 1, 0, [r1(p[0]), r1(p[1])]); sharpShift(one, i + 1, 1); drag = { mode: 'handle', h: 'v' + (i + 1), moved: true, label: 'Add point' }; renderOverlay(); return; }
      drag = { mode: 'handle', h, moved: false, label: { r: 'Resize', size: 'Resize', rot: 'Rotate' }[h] || (h[0] === 'd' ? 'Move door' : 'Move point') };
      return;
    }
    const it = iEl ? byId(iEl.getAttribute('data-id')) : null;
    if (it && !it.locked && !it.bg) {   // the yard background never moves: dragging over it works like empty paper, clicking it selects it
      if (e.shiftKey) { setSel(sel.includes(it.id) ? sel.filter((x) => x !== it.id && !(it.grp && (byId(x) || {}).grp === it.grp)) : sel.concat(it.id)); return; }
      if (!sel.includes(it.id)) select(it.id);
      const own = editable().length;
      let moving = withLoads(editable()), copied = false;
      if (e.altKey) {   // Alt-drag copies
        const origs = moving; moving = cloneItems(origs, 0, 0); addCopies(moving, origs); sel = moving.slice(0, own).map((c) => c.id); copied = true; renderPlan(); renderProps();
      }
      const a0 = moving[0] ? (moving[0].pts ? moving[0].pts[0] : [moving[0].x, moving[0].y]) : p;
      drag = { mode: 'move', start: p, orig: moving.map((m) => clone(m)), moved: false, copied, sx: e.clientX, sy: e.clientY, label: copied ? 'Copy' : 'Move', anchor: a0 };
      return;
    }
    if (e.pointerType === 'touch') { if (!e.shiftKey) select(null); drag = startPan(); return; }
    drag = { mode: 'marquee', base: e.shiftKey ? sel.slice() : [], bg: it && it.bg && !it.locked && !e.shiftKey ? it.id : null };
    marquee = { a: p, b: p };
    return;
  }
  if (tool === 'lotedit' && !isScott()) {
    const hEl = e.target.closest('[data-h]'), h = hEl && hEl.getAttribute('data-h');
    if (!state.site.lotPts) state.site.lotPts = lotPoly().map((q) => q.slice());
    const P = state.site.lotPts;
    if (h && h.startsWith('lv') && e.altKey) { if (P.length > 3) { P.splice(+h.slice(2), 1); baseKey = ''; renderBase(); renderOverlay(); commit('Remove property corner'); } else toast('A lot needs at least 3 corners'); return; }
    if (h && h.startsWith('lm')) { const i = +h.slice(2); P.splice(i + 1, 0, [r1(p[0]), r1(p[1])]); drag = { mode: 'lot', i: i + 1, moved: true }; renderOverlay(); return; }
    if (h && h.startsWith('lv')) { drag = { mode: 'lot', i: +h.slice(2), moved: false }; return; }
    drag = startPan(); svg.classList.add('panning'); return;
  }
  if (tool === 'measure' || tool === 'imgscale') { const q = tool === 'measure' ? snapPt(p) : p; measure = { a: q, b: q }; drag = { mode: 'measure' }; renderOverlay(); return; }
  drag = Object.assign(startPan(), { mode: 'tap', p });
});
function removeVertex(it, i) {
  const min = T[it.type].kind === 'shape' ? 3 : 2;
  if (it.pts.length <= min) { toast(`Needs at least ${min} points`); return; }
  it.pts.splice(i, 1); sharpShift(it, i, -1);
  if (it.doors) doorsAfterCut(it, i);
  renderItems([it.id]); renderProps(); commit('Delete point');
}
svg.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    view.cx -= (m[0] - pinch.m[0]) / view.k; view.cy -= (m[1] - pinch.m[1]) / view.k;
    if (pinch.d > 0) zoomAt(m[0], m[1], d / pinch.d, true); else applyView(true);
    pinch = { d, m };
    return;
  }
  const p = toWorld(e.clientX, e.clientY);
  trackCursor(p);
  if (!drag) {
    if (e.pointerType === 'mouse' && (T[tool] || draft)) {
      hover = draft || (T[tool] && (T[tool].kind === 'line' || T[tool].kind === 'shape')) ? snapPt(p, null, draft ? draft.type : tool) : p;
      renderOverlay();
    }
    return;
  }
  const it = single();
  switch (drag.mode) {
    case 'pan':
      view.cx = drag.cx - (e.clientX - drag.sx) / view.k; view.cy = drag.cy - (e.clientY - drag.sy) / view.k;
      svg.classList.add('panning'); applyView(true);
      break;
    case 'tap':
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.mode = 'pan';
      else if (e.pointerType === 'mouse') { hover = p; renderOverlay(); }
      break;
    case 'marquee': {
      marquee.b = p;
      const x1 = Math.min(marquee.a[0], p[0]), x2 = Math.max(marquee.a[0], p[0]), y1 = Math.min(marquee.a[1], p[1]), y2 = Math.max(marquee.a[1], p[1]);
      const hit = state.items.filter((i) => !i.locked && !i.bg && !i.hidden && (layerOf(i) === 'design' ? view.design && proShown(i) : view.diagram)).filter((i) => { const b = bbox(i); return b.x1 < x2 && b.x2 > x1 && b.y1 < y2 && b.y2 > y1; }).map((i) => i.id);
      sel = [...new Set(drag.base.concat(hit))];
      renderOverlay();
      break;
    }
    case 'move': {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 3) break;
      drag.moved = true;
      let dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      if (view.snap && !e.ctrlKey) { const a = drag.anchor; dx = Math.round((a[0] + dx) * 2) / 2 - a[0]; dy = Math.round((a[1] + dy) * 2) / 2 - a[1]; }
      for (const o of drag.orig) { const cur = byId(o.id); if (!cur) continue; if (o.pts) cur.pts = o.pts.map((q) => [r1(q[0] + dx), r1(q[1] + dy)]); else { cur.x = r1(o.x + dx); cur.y = r1(o.y + dy); if (cur.type === 'gate' && drag.orig.length === 1) { cur.rot = o.rot || 0; gateSnap(cur); } } }
      renderItems(drag.orig.map((o) => o.id)); syncPropsValues();
      break;
    }
    case 'handle': {
      if (!it) break;
      drag.moved = true;
      const h = drag.h;
      if (h === 'r') it.r = clamp(r1(dist([it.x, it.y], p)), 0.25, 60);
      else if (h === 'size') { const l = toLocal(it, p); it.w = clamp(r1(Math.abs(l[0]) * 2), 1, BIG); it.h = clamp(r1(Math.abs(l[1]) * 2), 1, BIG); }
      else if (h === 'rot') {
        let a = Math.atan2(p[1] - it.y, p[0] - it.x) * 180 / Math.PI + 90;
        a = e.shiftKey || view.snap ? Math.round(a / 15) * 15 : Math.round(a);
        if (a > 180) a -= 360;
        it.rot = a;
      } else if (h[0] === 'd') { if (it.doors && it.doors[+h.slice(1)]) slideDoor(it, +h.slice(1), p);
      } else if (h[0] === 'v') { const i = +h.slice(1); if (it.pts[i]) { const q = snapPt(p, it.id, it.type); it.pts[i] = [r1(q[0]), r1(q[1])]; } }
      renderItems([it.id]); syncPropsValues();
      break;
    }
    case 'measure': measure.b = tool === 'measure' ? snapPt(p) : p; renderOverlay(); break;
    case 'lot': {
      const q = view.snap && !e.ctrlKey ? [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2] : [r1(p[0]), r1(p[1])];
      state.site.lotPts[drag.i] = q; drag.moved = true;
      baseKey = ''; renderBase(); renderOverlay(); trackCursor(q); renderOptCtx();
      break;
    }
  }
});
function endPointer(e, cancelled) {
  pointers.delete(e.pointerId);
  try { svg.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (pinch) { if (pointers.size < 2) pinch = null; drag = null; return; }
  const d = drag;
  drag = null;
  svg.classList.remove('panning');
  if (d && d.mode === 'pan') settleView();
  if (!d) return;
  if ((d.mode === 'move' || d.mode === 'handle') && (d.moved || d.copied)) { snapMark = null; snapGuide = []; renderPlan(); commit(d.label); renderProps(); if (d.moved && !d.copied) starterStays(selItems()); }
  if (d.mode === 'marquee') { const m = marquee, still = m && !cancelled && dist(m.a, m.b) * view.k < 4; marquee = null; setSel(still ? (d.bg ? [d.bg] : d.base) : sel); }
  if (d.mode === 'lot' && d.moved) { syncLotSize(); commit('Edit property line'); }
  if (d.mode === 'measure' && tool === 'imgscale' && !cancelled) askScale();
  if (d.mode === 'tap' && !cancelled) {
    const t = T[tool];
    if (tool === 'building' && toolPreset.building && toolPreset.building.plan) placeBuilding(d.p); else if (t && (t.kind === 'line' || t.kind === 'shape')) polyClick(d.p, e.clientX, e.clientY); else placeAt(d.p, e.pointerType === 'mouse' ? 5 : 12);   // a finger comes down farther from where it was
  }
}
svg.addEventListener('pointerup', (e) => endPointer(e, false));
svg.addEventListener('pointercancel', (e) => endPointer(e, true));
svg.addEventListener('pointerleave', (e) => { trackCursor(null); if (e.pointerType === 'mouse' && !drag) { hover = null; renderOverlay(); } });
svg.addEventListener('dblclick', (e) => { e.preventDefault(); if (draft) finishDraft(); });
svg.addEventListener('wheel', (e) => {
  e.preventDefault();
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  zoomAt(e.clientX, e.clientY, Math.exp(-dy * 0.0015), true);
}, { passive: false });
$('zIn').addEventListener('click', () => zoomCenter(1.3));
$('zOut').addEventListener('click', () => zoomCenter(1 / 1.3));
$('zFit').addEventListener('click', fit);
if (window.ResizeObserver) new ResizeObserver(() => { sizeCache = null; applyView(); }).observe(viewport); else window.addEventListener('resize', () => applyView());

/* ------------------------------------------------------------------ menus (menu bar and right-click) */
const ctx = $('ctx');
function menuButtons(items) {
  return items.filter((m) => !m.not || !m.not()).map((m) => {
    if (m === '-') return '<hr>';
    const en = m.en ? m.en() : true, ck = m.ck ? m.ck() : null;
    return `<button type="button" role="${ck === null ? 'menuitem' : 'menuitemcheckbox'}" data-m="${esc(m.id)}"${ck === null ? '' : ` aria-checked="${ck}"`}${en ? '' : ' disabled'}>${esc(m.l)}${m.k ? `<kbd>${m.k}</kbd>` : ''}</button>`;
  }).join('');
}
const hasSel = () => sel.length > 0;
const MI = {};
function mi(id, l, act, opts) { MI[id] = Object.assign({ id, l, act }, opts || {}); return MI[id]; }
const MENUS = [
  ['File', [mi('new', 'New design…', () => showNew(), { k: 'Ctrl+Alt+N' }), mi('mine', 'My designs…', () => showMine()), mi('open', 'Open design file…', () => showOpen(), { k: 'Ctrl+O' }), mi('save', 'Save design file', () => saveDesign(), { k: 'Ctrl+S' }), '-',
    mi('site', 'Lot and project settings…', () => showSiteSettings(), { en: () => !isScott() }), mi('lotshape', 'Change the lot shape…', () => showProject({ edit: true }), { en: () => !isScott() }), mi('lotedit', 'Edit property line shape', () => editLot(), { en: () => !isScott() }), mi('img', 'Import trace image…', () => pickImage(), { en: () => !isScott() }), '-',
    mi('export', 'Export to turn in…', () => $('bExport').click(), { k: 'Ctrl+E' }), mi('cost', 'Cost estimate and proposal…', () => { showTab('pCost'); const c = $('pCost'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }), mi('clear', 'Start over (clear this plan)…', () => $('bClear').click())]],
  ['Edit', [mi('undo', 'Undo', undo, { k: 'Ctrl+Z', en: () => hIdx > 0 }), mi('redo', 'Redo', redo, { k: 'Ctrl+Y', en: () => hIdx < hist.length - 1 }), '-',
    mi('cut', 'Cut', () => copySel(true), { k: 'Ctrl+X', en: hasSel }), mi('copy', 'Copy', () => copySel(false), { k: 'Ctrl+C', en: hasSel }), mi('paste', 'Paste', paste, { k: 'Ctrl+V', en: () => clip.length > 0 }),
    mi('dup', 'Duplicate', duplicate, { k: 'Ctrl+D', en: hasSel }), mi('del', 'Delete', removeSel, { k: 'Del', en: hasSel }), '-',
    mi('all', 'Select all', selectAll, { k: 'Ctrl+A' }), mi('none', 'Deselect', () => select(null), { k: 'Esc', en: hasSel })]],
  ['View', [mi('zin', 'Zoom in', () => zoomCenter(1.3), { k: 'Ctrl +' }), mi('zout', 'Zoom out', () => zoomCenter(1 / 1.3), { k: 'Ctrl −' }), mi('zfit', 'Fit plan', fit, { k: 'Ctrl+0' }), mi('z100', 'Actual print size', zoomActual, { k: 'Ctrl+1' }), '-',
    mi('srender', 'Rendered plan', () => setStyle('render'), { ck: () => view.style === 'render' }), mi('scolor', 'Color line drafting', () => setStyle('color'), { ck: () => view.style === 'color' }), mi('sbw', 'Black & white drafting', () => setStyle('bw'), { ck: () => view.style === 'bw' }), '-',
    mi('vgrid', '10 ft grid', () => toggleView('tGrid'), { ck: () => view.grid }), mi('vsite', 'Notes & labels', () => toggleView('tSite'), { ck: () => view.site }), mi('vutil', 'Utility lines', () => toggleView('tUtil'), { ck: () => view.util, en: isScott }), mi('vtags', 'Plant tags', () => toggleView('tTypes'), { ck: () => view.tags }), mi('vdiag', 'Functional diagram', () => toggleView('tDiagram'), { ck: () => view.diagram }),
    mi('vnight', 'Night view (landscape lighting)', () => setViewMode('night', !view.night), { ck: () => view.night }), mi('vsun', 'Sun and shade study', () => { setViewMode('sun', !view.sun); if (view.sun) showControl('vmSun'); }, { ck: () => view.sun }), mi('vseason', 'Seasons and plant growth…', () => showControl('vmSeason')), mi('vba', 'Before and after…', () => showCompare(), { not: isScott }),
    mi('vfloor', 'House floor plan detail', () => toggleView('tFloor'), { ck: () => view.floor, en: isScott }),
    mi('vsnap', 'Snap', () => { $('optSnap').checked = !view.snap; $('optSnap').dispatchEvent(new Event('change')); }, { ck: () => view.snap }), mi('vlib', 'Plant library', () => toggleLib(), { ck: () => view.lib })]],
  ['Arrange', [mi('front', 'Bring to front', () => reorder(2), { k: 'Ctrl+Shift+]', en: hasSel }), mi('fwd', 'Bring forward', () => reorder(1), { k: 'Ctrl+]', en: hasSel }),
    mi('bwd', 'Send backward', () => reorder(-1), { k: 'Ctrl+[', en: hasSel }), mi('back', 'Send to back', () => reorder(-2), { k: 'Ctrl+Shift+[', en: hasSel }), '-',
    ...Object.keys(ALIGN_NAMES).map((k) => mi('al-' + k, ALIGN_NAMES[k], () => align(k), { en: () => editable().length > (k.startsWith('dist') ? 2 : 1) })), '-',
    mi('starter', 'Starter layout…', () => showStarters(), { not: isScott }), mi('fencelot', 'Fence the property line', () => fenceLot(), {}), mi('filllawn', 'Fill the yard with lawn', () => fillLawn(), {}), mi('yardbg', 'Yard background: grass, flower bed…', () => { toggleLib(true); setLibTab('build'); $('libList').scrollTop = 0; }, {}), '-',
    mi('repeat', 'Repeat in a row or grid…', () => repeatDialog(), { en: hasSel }), mi('fliph', 'Flip left to right', () => flipSel('h'), { en: hasSel }), mi('flipv', 'Flip top to bottom', () => flipSel('v'), { en: hasSel }),
    mi('group', 'Group', () => groupSel(true), { k: 'Ctrl+G', en: () => sel.length > 1 }), mi('ungroup', 'Ungroup', () => groupSel(false), { k: 'Ctrl+Shift+G', en: () => selItems().some((i) => i.grp) }), '-',
    mi('rot90', 'Rotate 90°', rotate90, { en: hasSel }), mi('lock', 'Lock / unlock', toggleLock, { k: 'Ctrl+L', en: hasSel })]],
  ['Help', [mi('tour', 'Tutorial', () => startTour()), mi('keys', 'Keyboard shortcuts', showKeys, { k: '?' }), mi('brief', 'Project brief', showBrief), mi('proguide', 'Professional tools: where to find them', () => showProGuide()), mi('about', 'About this tool', showAbout)]],
];
function renderMenubar() {
  $('menubar').innerHTML = MENUS.map(([name], i) => `<div><button type="button" aria-haspopup="menu" aria-expanded="false" data-menu="${i}">${name}</button><div class="menu" role="menu" id="menu${i}"></div></div>`).join('');
  $('menubar').querySelectorAll('[data-menu]').forEach((b) => {
    b.addEventListener('click', (e) => { e.stopPropagation(); const open = b.getAttribute('aria-expanded') === 'true'; closeMenus(); if (!open) openMenu(+b.dataset.menu); });
    b.addEventListener('mouseenter', () => { if (document.querySelector('.menu.open') && b.getAttribute('aria-expanded') !== 'true') { closeMenus(); openMenu(+b.dataset.menu); } });
  });
}
function openMenu(i) {
  const m = $('menu' + i), b = document.querySelector(`[data-menu="${i}"]`);
  m.innerHTML = menuButtons(MENUS[i][1]);
  m.classList.add('open'); b.setAttribute('aria-expanded', 'true');
  const r = m.getBoundingClientRect();
  if (r.right > innerWidth) m.style.left = (innerWidth - r.right - 4) + 'px';
}
function closeMenus() {
  document.querySelectorAll('.menu.open').forEach((m) => { m.classList.remove('open'); m.style.left = ''; });
  document.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  ctx.classList.remove('open');
}
const CTX_EXTRA = {};
document.addEventListener('click', (e) => {
  const b = e.target.closest('.menu [data-m], .ctx [data-m]');
  if (b) { const m = MI[b.dataset.m] || CTX_EXTRA[b.dataset.m]; closeMenus(); if (m) m.act(); return; }
  if (!e.target.closest('.menubar') && !e.target.closest('.ctx')) closeMenus();
});
svg.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (tool !== 'select') { if (draft) finishDraft(); return; }
  const hEl = e.target.closest('[data-h]'), iEl = e.target.closest('[data-id]');
  let items;
  const one = single();
  if (hEl && one && hEl.getAttribute('data-h')[0] === 'v') {
    const i = +hEl.getAttribute('data-h').slice(1);
    CTX_EXTRA.delpt = { id: 'delpt', l: 'Delete this point', act: () => removeVertex(one, i) };
    items = [CTX_EXTRA.delpt, '-', MI.del];
  } else if (iEl) {
    const it = byId(iEl.getAttribute('data-id'));
    if (it && !sel.includes(it.id)) select(it.id);
    const s = single();
    CTX_EXTRA.smooth = { id: 'smooth', l: 'Smooth curved edge', ck: () => !!(s && s.smooth), act: () => { const x = single(); if (x) { setSmooth(x, !x.smooth); renderItems([x.id]); renderProps(); commit(x.smooth ? 'Smooth edge' : 'Straight edge'); } } };
    CTX_EXTRA.hide = { id: 'hide', l: 'Hide', act: () => { selItems().forEach((i) => { i.hidden = true; }); setSel([]); renderPlan(); commit('Hide'); toast('Hidden. Show it again from the Objects tab.'); } };
    items = [MI.cut, MI.copy, MI.paste, MI.dup, MI.del, '-', MI.front, MI.fwd, MI.bwd, MI.back, '-', MI.rot90, MI.lock, CTX_EXTRA.hide];
    if (s && T[s.type].kind === 'shape') items.push('-', CTX_EXTRA.smooth);
  } else {
    items = [MI.paste, MI.all, '-', MI.zfit, MI.z100];
  }
  ctx.innerHTML = menuButtons(items);
  ctx.classList.add('open');
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.min(e.clientX, innerWidth - r.width - 4) + 'px';
  ctx.style.top = Math.min(e.clientY, innerHeight - r.height - 4) + 'px';
});

/* ------------------------------------------------------------------ keyboard */
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (document.querySelector('dialog[open]')) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  /* in a list, a checkbox or a number just as it was drawn there is nothing typed to take back: undo means the plan */
  const nothing = tag === 'select' || (tag === 'input' && (/^(checkbox|radio|range|color)$/.test(e.target.type) || (e.target.type === 'number' && e.target.value === e.target.defaultValue)));
  if (e.key === 'Escape') {
    if (document.querySelector('.menu.open') || ctx.classList.contains('open')) { closeMenus(); return; }
    if (typing) { e.target.blur(); return; }
    if (draft) cancelDraft();
    else if (tool !== 'select') setTool('select');
    else if (measure) { measure = null; renderOverlay(); }
    else select(null);
    return;
  }
  if (mod && k === 's') { e.preventDefault(); saveDesign(); return; }
  if (mod && e.altKey && k === 'n') { e.preventDefault(); showNew(); return; }
  if (mod && k === 'o') { e.preventDefault(); showOpen(); return; }
  if (mod && k === 'e') { e.preventDefault(); $('bExport').click(); return; }
  if (typing && !(nothing && mod && (k === 'z' || k === 'y'))) return;
  if (e.key === ' ' && !(e.target.closest && e.target.closest('button,a,summary,label'))) {
    e.preventDefault();
    if (!spaceDown) { spaceDown = true; svg.classList.add('space'); }
    return;
  }
  if (mod) {
    const acts = { z: () => (e.shiftKey ? redo() : undo()), y: redo, d: duplicate, c: () => copySel(false), x: () => copySel(true), v: paste, a: selectAll, l: toggleLock, g: () => groupSel(!e.shiftKey),
      '=': () => zoomCenter(1.3), '+': () => zoomCenter(1.3), '-': () => zoomCenter(1 / 1.3), 0: fit, 1: zoomActual, ']': () => reorder(e.shiftKey ? 2 : 1), '[': () => reorder(e.shiftKey ? -2 : -1), '}': () => reorder(2), '{': () => reorder(-2) };
    if (acts[k]) { e.preventDefault(); acts[k](); if (typing && !e.target.isConnected) backIn(document, fieldKey(e.target)); }
    return;
  }
  if (e.key === 'Enter' && draft) { e.preventDefault(); finishDraft(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (draft) { e.preventDefault(); draft.pts.pop(); if (!draft.pts.length) draft = null; renderOverlay(); return; }
    if (sel.length) { e.preventDefault(); removeSel(); }
    return;
  }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key] && sel.length) {
    e.preventDefault();
    const s = e.shiftKey ? 5 : (e.altKey ? 0.1 : 1), items = withLoads(editable());
    items.forEach((it) => moveItem(it, arrows[e.key][0] * s, arrows[e.key][1] * s));
    renderItems(items.map((i) => i.id)); syncPropsValues(); commitSoon('Nudge'); starterStays(items);
    return;
  }
  if (e.key === '?') { showKeys(); return; }
  if (!e.altKey && e.key.length === 1) {
    const hit = Object.entries(KEYS).find(([, v]) => v === e.key.toUpperCase());
    if (hit) { e.preventDefault(); setTool(hit[0]); }
  }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceDown = false; svg.classList.remove('space'); } });
window.addEventListener('blur', () => { spaceDown = false; svg.classList.remove('space'); });

/* ------------------------------------------------------------------ design check */
/* a spot well inside an item: its center, or for a bed that bends around a corner the middle of its widest part */
function heartOf(it) {
  const c = itemCenter(it);
  if (T[it.type].kind !== 'shape') return c;
  const P = itemPoly(it), b = bbOf(P);
  if (inPoly(c, P)) return c;
  let best = c, wide = 0;
  for (let k = 1; k < 16; k++) {
    const y = b[1] + (b[3] - b[1]) * k / 16, xs = [];
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y)) xs.push(P[i][0] + (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]));
    xs.sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i += 2) if (xs[i] - xs[i - 1] > wide) { wide = xs[i] - xs[i - 1]; best = [(xs[i] + xs[i - 1]) / 2, y]; }
  }
  return best;
}
/* How far a trunk must stand from the buildings, as the lab handout says: 15 ft from a side, 12 ft from a corner. A corner is one that sticks out of all the
   buildings together. Where a garage continues a wall, where two walls meet inward and all round a curved building, the 15 ft count. A trunk in front of the
   last 5 ft of a wall still stands at the corner. Distances count as the message shows them, to a tenth of a foot. */
const AT_SIDE = 15, AT_CORNER = 12, CORNER_REACH = 5;
/* the outlines without points that repeat or lie on a straight wall, and which corners stick out: less than 160 degrees of building around them, both 1 ft away (a round wall has none) and 3 ft away (nor has a gap or a step of a foot) */
function trunkWalls(bldg) {
  const out = (q, R) => { let n = 0; for (let k = 0; k < 36; k++) { const a = (k + 0.4) * Math.PI / 18, s = [q[0] + R * Math.cos(a), q[1] + R * Math.sin(a)]; if (bldg.some((b) => inPoly(s, b.poly))) n++; } return n < 16; };
  return bldg.map((b) => {
    const P = b.poly.slice();
    for (let i = 0; i < P.length && P.length > 3;) if (segDist(P[i], P[(i || P.length) - 1], P[(i + 1) % P.length]) < 0.12) P.splice(i, 1); else i++;
    return { P, corner: P.map((q) => !b.smooth && out(q, 1) && out(q, 3)) };
  });
}
/* null where a trunk stands well, else the distance to name. side: it is meant from a side, because a corner that is far enough is nearer */
function trunkTooClose(p, walls) {
  const ft = (v) => Math.round(v * 10) / 10;
  let bad = Infinity, front = Infinity, near = Infinity;
  for (const { P, corner } of walls) {
    if (inPoly(p, P)) return { d: 0, side: false };
    P.forEach((a, i) => {
      const j = (i + 1) % P.length, c = P[j], L = dist(a, c), t = L ? ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / L : -1, da = ft(dist(p, a)), d = ft(segDist(p, a, c));
      near = Math.min(near, d);
      if (da < (corner[i] ? AT_CORNER : AT_SIDE)) bad = Math.min(bad, da);
      if (t < 0 || t > L) return;   // not in front of this wall
      front = Math.min(front, d);
      if (d < ((corner[i] && t <= CORNER_REACH) || (corner[j] && L - t <= CORNER_REACH) ? AT_CORNER : AT_SIDE)) bad = Math.min(bad, d);
    });
  }
  if (bad === Infinity) return null;
  bad = Math.min(bad, front);
  return { d: bad, side: bad > near };
}
function runCheck() {
  checkRun = true;
  if (waits($('issues'), runCheck)) return;
  const issues = [];
  const bldg = buildingPolys(), walls = trunkWalls(bldg), L = lot(), scott = isScott();
  const trees = state.items.filter((i) => T[i.type].tree && !i.hidden);
  for (const it of state.items) {
    if (it.hidden) continue;
    const t = T[it.type], sp = spOf(it);
    if (t.tree) {
      const p = [it.x, it.y];
      for (const b of bldg) if (polyDist(p, b.poly) < it.r) issues.push({ id: it.id, msg: `${nameOf(it)}: the canopy hangs over the ${b.name} roof. Move it out or choose a smaller tree.` });
      const close = trunkTooClose(p, walls);
      if (close) issues.push({ id: it.id, msg: `${nameOf(it)}: the trunk is only ${close.d.toFixed(1)} ft from the ${close.side ? 'side of the ' : ''}${scott ? 'house' : 'building'}. Keep trees 15–20 ft from the side and 12–15 ft from a corner.` });
      for (const w of scott ? WIRES : []) {
        if (segDist(p, w.a, w.b) < it.r) issues.push({ id: it.id, msg: `${nameOf(it)}: the canopy reaches ${w.name}${sp && sp.h > w.h ? `, and it grows ${sp.h} ft tall (the wire is ${w.h} ft up)` : ''}. Move it, or use a small tree under 25 ft.${view.util ? '' : ' Turn on View → Utility lines to see the wires.'}` });
      }
    }
    if (layerOf(it) !== 'design' || t.kind === 'text' || t.note) continue;
    const fp = t.kind === 'line' ? it.pts : t.sys && t.kind === 'circle' ? [[it.x, it.y]] : itemPoly(it);   // a sprinkler's throw may cross the line; the head may not
    const paving = it.type === 'paveShape' || it.type === 'path';
    if (fp.some((q) => polyDist(q, L.poly) > 0.1 && !(paving && reachesStreet(q)))) issues.push({ id: it.id, msg: `${nameOf(it)} goes outside the property line.` });
    if (t.kind !== 'line' && !t.sys && it.type !== 'building' && it.type !== 'lawn' && it.type !== 'lawnShape' && it.type !== 'ground') {
      const [cx, cy] = heartOf(it);
      if (scott && cx > DRIVE.x1 && cx < DRIVE.x2 && cy > DRIVE.y1 && cy < DRIVE.y2) issues.push({ id: it.id, msg: `${nameOf(it)} sits on the driveway.` });
      else if (!t.tree) { const b = bldg.find((q) => q.id !== it.id && inPoly([cx, cy], q.poly)); if (b) issues.push({ id: it.id, msg: `${nameOf(it)} sits on top of the ${b.name}.` }); }
    }
  }
  for (let i = 0; i < trees.length; i++) for (let j = i + 1; j < trees.length; j++) {
    const a = trees[i], b = trees[j], d = dist([a.x, a.y], [b.x, b.y]);
    if (d < (a.r + b.r) * 0.55) issues.push({ id: b.id, msg: `${nameOf(a)} and ${nameOf(b)} are only ${d.toFixed(0)} ft apart. At full size they will crowd each other.` });
  }
  /* a pollinator planting should have something in bloom in every season */
  {
    const polSp = new Map();
    for (const it of state.items) { if (it.hidden || layerOf(it) !== 'design') continue; const list = isBedType(it.type) ? bedMix(it).map((m) => m.sp) : [spOf(it)]; for (const sp of list) if (sp && sp.pol && sp.bl) polSp.set(sp.id, sp); }
    if ([...polSp.values()].filter((sp) => scott || !sp.v).length >= 3) {   // a few herbs among the vegetables are not a pollinator planting
      const ideas = { sp: 'wild blue indigo, foxglove beardtongue or redbud', su: 'coneflower, bee balm or milkweed', fa: 'goldenrod, New England aster or anise hyssop' };
      for (const [k, name] of Object.entries(SEASONS)) if (![...polSp.values()].some((sp) => sp.bl.split('/').includes(k))) issues.push({ tip: true, msg: `Pollinators: nothing in the design blooms in ${name}. Add ${ideas[k]} so bees and butterflies have food all season.` });
    }
  }
  proCheck(issues);
  wantList().forEach((w, i) => { if (!w.d) issues.push({ want: i, msg: `Client wants: “${w.t}” isn't checked off yet.` }); });
  const ul = $('issues');
  const probs = issues.filter((s) => s.want === undefined && !s.tip).length;
  $('checkBadge').textContent = issues.length ? String(issues.length) : '✓';
  if (!issues.length) { ul.innerHTML = '<li class="ok"><span class="dot"></span><span>No problems found. Nice work.</span></li>'; return; }
  ul.innerHTML = (probs ? '' : '<li class="ok"><span class="dot"></span><span>The plan itself passes. Finish the client list.</span></li>') + issues.map((s, i) =>
    `<li class="${s.want !== undefined || s.tip ? 'note' : ''}"><span class="dot"></span><span>${esc(s.msg)}</span>${s.tip ? '' : `<button type="button" data-issue="${i}">Show</button>`}</li>`).join('');
  ul.querySelectorAll('[data-issue]').forEach((b) => b.addEventListener('click', () => {
    const s = issues[+b.dataset.issue];
    if (s.id) {
      const it = byId(s.id);
      if (!it) return;
      if (tool !== 'select') setTool('select');
      if (layerOf(it) === 'design' && !view.design) { view.design = true; $('tDesign').checked = true; renderPlan(); }
      select(it.id); centerOn(itemCenter(it)); showTab('pProps');
    } else {
      showTab('pWants');
      const cb = $('clientList').querySelector(`[data-want="${s.want}"]`);
      if (cb) cb.focus();
    }
  }));
}
$('bCheck').addEventListener('click', () => { flush(); runCheck(); revealPane('pCheck'); });

/* ------------------------------------------------------------------ schedule and takeoff */
/* the grass of a lawn that actually shows: its outline less the house, driveway and sidewalk, and less whatever
 * sits on top of it (beds, paving, decks, pools, ponds, buildings, other lawns). Counted on a fine grid. */
const COVERS = (it) => { const t = T[it.type]; return !t.sys && !t.note && t.kind !== 'text' && t.kind !== 'circle' && it.type !== 'fence' && it.type !== 'gate' && it.type !== 'lights' && it.type !== 'trellis' && !(t.furn && !/^pool|hottub|sandbox|gpumpkin|hoophouse|sqfoot|keyhole|herbspiral|threesis|classroom|compost/.test(it.type)) && layerOf(it) === 'design'; };
/* the part of a surface that shows, in square feet: its outline less the buildings of the lab's plan and whatever lies on top of it
 * (over: which items count) */
function lawnNet(it, over) {
  const poly = itemPoly(it), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const gross = areaOf(it), step = clamp(Math.sqrt(Math.max(1, (x2 - x1) * (y2 - y1))) / 90, 0.2, 1);
  const holes = keepOut().slice();
  const idx = state.items.indexOf(it);
  const lines = [], apart = (o) => { const b = bbox(o), w = (o.width || 0) / 2; return b.x1 - w > x2 || b.x2 + w < x1 || b.y1 - w > y2 || b.y2 + w < y1; };
  for (const o of state.items.slice(idx + 1)) {
    if (o.hidden || !(over || COVERS)(o) || apart(o)) continue;
    if (T[o.type].kind === 'line') { if (o.width) lines.push({ pts: o.smooth ? wallLine(o) : o.pts, w: o.width / 2 }); } else holes.push(itemPoly(o));
  }
  if (!holes.length && !lines.length) return gross;
  const boxes = holes.map((h) => { const hx = h.map((p) => p[0]), hy = h.map((p) => p[1]); return [Math.min(...hx), Math.min(...hy), Math.max(...hx), Math.max(...hy)]; });
  let inside = 0, open = 0;
  for (let y = y1 + step / 2; y < y2; y += step) for (let x = x1 + step / 2; x < x2; x += step) {
    const p = [x, y];
    if (!inPoly(p, poly)) continue;
    inside++;
    let covered = false;
    for (let i = 0; i < holes.length && !covered; i++) { const b = boxes[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inPoly(p, holes[i])) covered = true; }
    for (let i = 0; i < lines.length && !covered; i++) { const L = lines[i]; for (let k = 1; k < L.pts.length; k++) if (segDist(p, L.pts[k - 1], L.pts[k]) < L.w) { covered = true; break; } }
    if (!covered) open++;
  }
  return inside ? gross * open / inside : gross;
}
/* one lawn over the whole yard, at the bottom of the stack: beds, patios and walks sit on it, and the house,
 * driveway and sidewalk stay clear, so nobody has to trace the grass around everything */
/* ---- the yard background: one lawn or ground surface under everything, always the shape of the lot ---- */
const bgItem = () => state.items.find((i) => i.bg) || null;
const bgPts = () => (isScott() ? [[0, 0], [82, 0], [82, 107], [0, 107]] : lotPoly()).map((p) => [r1(p[0]), r1(p[1])]);
const bgName = (it) => (it.type === 'ground' ? (GROUNDS[it.finish] || GROUNDS.mulch).name : ((spOf(it) || PLANT_BY_ID.cyda).cn));
/* keeps the background at the bottom and fitted to the property line; true when it had to change something */
function tidyBg() {
  const it = bgItem();
  if (!it) return false;
  let ch = false;
  if (state.items[0] !== it) { state.items = [it].concat(state.items.filter((i) => i !== it)); ch = true; }
  const pts = bgPts();
  if (JSON.stringify(it.pts) !== JSON.stringify(pts)) { it.pts = pts; ch = true; }
  return ch;
}
/* pick: 'sp:<turf id>', a key of GROUNDS, or '' for plain paper */
function setBackground(pick) {
  const pts = bgPts(), js = JSON.stringify(pts), turf = pick.startsWith('sp:') ? PLANT_BY_ID[pick.slice(3)] : null;
  let it = bgItem() || state.items.find((i) => i.type === 'lawnShape' && !i.smooth && JSON.stringify(i.pts) === js);   // a whole-yard lawn from an older design counts
  if (it && it.locked) { toast('The background is locked. Unlock it first.'); renderOptCtx(); return null; }
  if (!turf && !GROUNDS[pick]) {
    if (!it) return null;
    state.items = state.items.filter((i) => i !== it); sel = sel.filter((id) => id !== it.id);
    renderPlan(); renderProps(); commit('Remove yard background'); toast('Background removed');
    return null;
  }
  if (!view.design) { view.design = true; $('tDesign').checked = true; }
  const next = { id: it ? it.id : uid(), type: turf ? 'lawnShape' : 'ground', pts, smooth: false, bg: true };
  if (turf) { next.sp = turf.id; curSp.lawnShape = turf.id; } else next.finish = pick;
  if (it) { for (const k of ['label', 'op', 'hidden']) if (it[k] !== undefined && k !== 'hidden') next[k] = it[k]; if (it.ex && turf && it.type === 'lawnShape') next.ex = true; state.items[state.items.indexOf(it)] = next; } else state.items.unshift(next);
  if (tool !== 'select') setTool('select');
  renderPlan(); renderProps(); commit('Yard background: ' + bgName(next).toLowerCase());
  return next;
}
function bgPicker(attr, dis, pick) {
  const it = bgItem(), cur = pick !== undefined ? pick : !it ? '' : it.type === 'ground' ? it.finish : 'sp:' + it.sp, op = (v, l) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const some = (ks) => ks.map((k) => op(k, GROUNDS[k].name)).join('');
  return `<select class="edgesel" ${attr} aria-label="Yard background"${dis || ''}>${op('', 'None (plain paper)')}<optgroup label="Grass">${PLANTS.filter((q) => q.t === 'turf').map((q) => op('sp:' + q.id, q.cn)).join('')}</optgroup><optgroup label="Beds and planting">${some(['mulch', 'flowers', 'cover', 'meadow', 'soil'])}</optgroup><optgroup label="Loose and paved">${some(['woodland', 'straw', 'gravel', 'sand', 'pavers', 'concrete'])}</optgroup></select>`;
}
function pickBackground(v) {
  const it = setBackground(v);
  closeDrawer();
  if (it) toast(`${bgName(it)} under the whole yard. Everything else sits on top of it.`);
}
function fillLawn() {
  const old = bgItem();
  if (old && old.type === 'lawnShape') { setTool('select'); select(old.id); toast('The yard already has a lawn over all of it'); return; }
  const it = setBackground('sp:' + (PLANT_BY_ID[curSp.lawnShape] ? curSp.lawnShape : T.lawnShape.d.sp));
  if (!it) return;
  sel = [it.id];
  setTool('select'); renderPlan(); renderProps(); showTab('pProps');
  toast(isScott() ? 'Lawn added under everything. It stays off the house, driveway and sidewalk; beds and patios sit on top.' : 'Lawn added under everything. Beds, patios and buildings sit on top of it.');
}
function takeoff() {
  const plants = {}, mats = {}, lab = isScott();   // the lab counts the way it always did, so classes stay comparable
  const addM = (key, name, type, qty, unit, extra, look) => { mats[key] = mats[key] || { key, name, type, qty: 0, unit, extra: 0, look }; mats[key].qty += qty; mats[key].extra += extra || 0; };
  for (const it of state.items) {
    if (layerOf(it) !== 'design' || it.hidden || it.ex || T[it.type].note) continue;
    const t = T[it.type], sp = spOf(it), a = it.type === 'lawn' || it.type === 'lawnShape' || it.type === 'ground' ? lawnNet(it) : !lab && ((it.type === 'bedShape' && !it.drift) || it.type === 'paveShape' || it.type === 'patio') ? lawnNet(it, (o) => COVERS(o) && !o.drift) : areaOf(it);
    if (isBedType(it.type)) {
      const rows = bedRowsOn(it), fit = lab ? null : rows ? rowCounts(it, state.items) : freeCounts(it, state.items);
      bedMix(it).forEach((m, i) => {
        const qty = fit ? fit[i] : Math.max(1, Math.round(rows ? a * m.w / (Math.max(0.5, m.sp.row || m.sp.spc || 1.5) * (m.sp.spc || 1.5)) : a * m.w / ((m.sp.spc || 1.5) ** 2 * 0.866)));
        if (!qty && !rows) return;   // no room for it between the plantings in the bed
        const row = plants[m.sp.id] = plants[m.sp.id] || { sp: m.sp, qty: 0, area: 0, approx: true };
        row.area += a * m.w; row.qty += Math.max(1, qty);
      });
    } else if (sp) {
      const row = plants[sp.id] = plants[sp.id] || { sp, qty: 0, area: 0, approx: false };
      if (t.kind === 'circle') row.qty += 1;
      else { row.area += a; if (sp.t !== 'turf') { row.qty += Math.max(1, Math.round(a / ((sp.spc || 1.5) ** 2 * 0.866))); row.approx = true; } }
    }
    if (isBedType(it.type) && EDGES[it.edge]) addM('edge-' + it.edge, EDGES[it.edge].replace('Raised: ', 'Raised bed wall, ').replace(' (flat)', ''), 'bedShape', bedPerimeter(it), 'lin ft', 0, { sp: '', edge: it.edge });
    if (isBedType(it.type) && !it.drift && !bedRowsOn(it) && !(bedMix(it).length === 1 && bedMix(it)[0].sp.t === 'groundcover')) addM('mulch', 'Hardwood mulch, 3 in. deep', 'bedShape', a, 'sq ft', a * 0.25 / 27, { sp: '' });
    if (it.type === 'patio' || it.type === 'paveShape') addM('pave-' + it.finish, `${FINISHES[it.finish] || 'Paving'} paving`, 'paveShape', a, 'sq ft', 0, { finish: it.finish });
    if (it.type === 'ground') {
      const g = GROUNDS[it.finish] || GROUNDS.mulch;
      if (it.finish === 'mulch' || it.finish === 'flowers') addM('mulch', 'Hardwood mulch, 3 in. deep', 'bedShape', a, 'sq ft', a * 0.25 / 27, { sp: '' });
      if (FINISHES[it.finish]) addM('pave-' + it.finish, `${FINISHES[it.finish]} paving`, 'paveShape', a, 'sq ft', 0, { finish: it.finish });
      else if (it.finish !== 'mulch') addM('ground-' + it.finish, { flowers: 'Mixed flowers, planted 18 in. apart', cover: 'Ground cover plants', meadow: 'Wildflower and native grass seed', woodland: 'Leaf litter / leaf mulch', straw: 'Pine straw', soil: 'Tilled garden soil with compost', sand: 'Sand' }[it.finish] || g.name, 'ground', a, 'sq ft', 0, { finish: it.finish });
    }
    if (it.type === 'deck') addM('deck', 'Wood deck', 'deck', a, 'sq ft');
    if (it.type === 'path') addM('path-' + it.finish, `${PATH_FINISHES[it.finish] || 'Concrete'} walk`, 'path', polyLen(it.pts), 'lin ft', a, { finish: it.finish });
    if (it.type === 'fence') { const fs = it.style || 'privacy'; addM('fence-' + fs + (it.height || 6), `${it.height || FENCE_HEIGHT[fs]} ft ${FENCE_STYLES[fs].toLowerCase()}`, 'fence', fenceRuns(it, { gates: state.items.filter((g) => g.type === 'gate' && !g.hidden) }).reduce((s2, r) => s2 + polyLen(r), 0), 'lin ft', 0, { style: fs }); }
    if (it.type === 'shed') addM('shed-' + it.style + it.w + 'x' + it.h, `${SHED_STYLES[it.style] || 'Shed'}, ${n(it.w)} × ${n(it.h)} ft`, 'shed', 1, 'ea', 0, { style: it.style, roof: it.roof });
    if (it.type === 'stairs') addM('stairs-' + it.style + it.w, `${STAIR_STYLES[it.style] || 'Steps'}, ${n(it.w)} ft wide`, 'stairs', stairSteps(it), 'steps', 0, { style: it.style });
    if (it.type === 'gate') addM('gate-' + (it.leaves || 1) + it.style + it.w, `${n(it.w)} ft ${(it.leaves || 1) === 2 ? 'double' : 'single'} gate, ${(FENCE_STYLES[it.style] || 'wood').replace(' fence', '').toLowerCase()}`, 'gate', 1, 'ea', 0, { style: it.style, leaves: it.leaves || 1 });
    if (it.type === 'wall') addM('wall-' + it.style + it.height, `${WALL_STYLES[it.style] || 'Garden wall'}, ${ftIn(it.height || 1.5)} tall`, 'wall', polyLen(wallLine(it)), 'lin ft', 0, { style: it.style });
    if (it.type === 'pondShape') { addM('pond', 'Natural pond (liner, water area)', 'pondShape', a, 'sq ft'); addM('pondrock', 'Boulder edging for pond', 'pondShape', polyLen(shapePoly(it.pts, it.smooth), true), 'lin ft'); }
    if (it.type === 'stream') addM('stream', `Stream bed, ${it.width || 3} ft wide`, 'stream', polyLen(it.smooth ? wallLine(it) : it.pts), 'lin ft', a);
    if (it.type === 'lights') addM('lights-' + it.style, `${LIGHT_STYLES[it.style] || 'String lights'} (${lightBulbs(it)} bulbs)`, 'lights', polyLen(wallLine(it)), 'lin ft', 0, { style: it.style });
    if (it.type === 'veg') addM('veg', 'Raised vegetable beds', 'veg', a, 'sq ft');
    if (it.type === 'wood') addM('wood', 'Firewood stockpile', 'wood', 1, 'ea');
    if (it.type === 'birdbath') addM('bird', 'Bird bath / feeder', 'birdbath', 1, 'ea');
    if (it.type === 'pool' || it.type === 'pool_kidney' || it.type === 'poolShape') {
      const wa = it.type === 'poolShape' ? a : it.type === 'pool' ? (it.w - 2.4) * (it.h - 2.4) : (it.w - 2.4) * (it.h - 2.4) * 0.8;
      addM('pool', 'Swimming pool (water area)', it.type, wa, 'sq ft');
    } else if (t.furn) addM('furn-' + it.type, t.name, it.type, 1, 'ea');
    proTakeoff(it, addM, a);
    if (it.type === 'trellis') { const tc = trellisCounts(it), st = trellisStyle(it), look = { style: st }; addM('trellis-' + st, TRELLIS[st].name, 'trellis', tc.len, 'lin ft', 0, look); addM('trellis-posts', 'Trellis posts', 'trellis', tc.posts, 'ea', 0, look); addM('trellis-crop-' + st, TRELLIS[st].crop, 'trellis', tc.vines, 'ea', 0, look); }
  }
  const order = LIB_CATS.map((c) => c[0]);
  const plantRows = Object.values(plants).sort((a, b) => order.indexOf(catOf(a.sp)) - order.indexOf(catOf(b.sp)) || a.sp.cn.localeCompare(b.sp.cn));
  return { plants: plantRows, mats: Object.values(mats) };
}
const fmtQty = (r) => (r.sp.t === 'turf' ? `${Math.round(r.area).toLocaleString()} sq ft` : `${r.approx ? '≈' : ''}${r.qty}`);
const fmtMat = (m) => `${Math.round(m.qty).toLocaleString()} ${m.unit}${m.unit === 'sq ft' && m.extra ? ` (${m.extra.toFixed(1)} cu yd)` : ''}${m.unit === 'lin ft' && m.extra ? ` (${Math.round(m.extra)} sq ft)` : ''}`;
function renderSched() {
  const { plants, mats } = takeoff();
  if (!plants.length && !mats.length) { $('sched').innerHTML = '<p class="muted">Nothing placed yet. The plant schedule and material takeoff build themselves as you design.</p>'; return; }
  let h = '<table class="sched"><thead><tr><th>Key</th><th>Plant</th><th style="text-align:right">Qty</th></tr></thead><tbody>';
  let lastCat = '';
  for (const r of plants) {
    if (catOf(r.sp) !== lastCat) { lastCat = catOf(r.sp); h += `<tr class="grp"><td colspan="3">${LIB_CATS.find((c) => c[0] === lastCat)[1]}</td></tr>`; }
    h += `<tr><td><span class="code">${PLANT_CODE[r.sp.id]}</span></td><td>${esc(r.sp.cn)}<i>${esc(r.sp.bn)}${r.sp.t === 'turf' ? '' : ` · ${r.sp.w}′×${r.sp.h}′`}</i></td><td class="n">${fmtQty(r)}${r.sp.yl ? `<i style="display:block;font-style:normal;color:var(--muted);font-size:11px">about ${Math.round(r.qty * r.sp.yl).toLocaleString()} lb</i>` : ''}</td></tr>`;
  }
  const crops = plants.filter((r) => r.sp.yl), pol = plants.filter((r) => r.sp.pol && r.sp.bl);
  if (crops.length) h += `<tr class="grp"><td colspan="3">Harvest estimate</td></tr><tr><td></td><td>All crops in a good year<i>Home-garden averages; real yields vary a lot</i></td><td class="n">≈ ${Math.round(crops.reduce((s2, r) => s2 + r.qty * r.sp.yl, 0)).toLocaleString()} lb</td></tr>`;
  if (pol.length) {
    const has = (k) => pol.filter((r) => r.sp.bl.split('/').includes(k));
    h += '<tr class="grp"><td colspan="3">Bloom calendar for pollinators</td></tr>' + Object.entries(SEASONS).map(([k, name]) => { const list = has(k); return `<tr><td>${list.length ? '●' : '○'}</td><td>${name[0].toUpperCase() + name.slice(1)}<i>${list.length ? esc(list.map((r) => r.sp.cn).join(', ')) : 'Nothing blooming yet'}</i></td><td class="n">${list.length || '—'}</td></tr>`; }).join('');
    const hosts = plants.filter((r) => r.sp.host);
    if (hosts.length) h += `<tr><td>●</td><td>Caterpillar host plants<i>${esc(hosts.map((r) => `${r.sp.cn} (${r.sp.host})`).join(', '))}</i></td><td class="n">${hosts.length}</td></tr>`;
  }
  if (mats.length) {
    h += '<tr class="grp"><td colspan="3">Materials</td></tr>';
    h += mats.map((m) => `<tr><td><span class="chip" style="width:26px;height:20px">${iconSVG(m.type, view.style, null, m.look)}</span></td><td>${esc(m.name)}</td><td class="n">${fmtMat(m)}</td></tr>`).join('');
  }
  $('sched').innerHTML = h + '</tbody></table><p class="muted" style="margin-top:8px">≈ bed counts come from the plant spacing. Mulch volume is for 3 in. deep.</p>';
}

/* ------------------------------------------------------------------ objects and history panels */
const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.1A11 11 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.8M6.2 6.3C3.6 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4.3-1"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const UNLOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>';
function renderObjects() {
  $('objBadge').textContent = state.items.length || '';
  if (!tabOpen('pObjects') || waits($('objList'), renderObjects)) return;
  const rowHtml = (it) => `<div class="obj" data-obj="${esc(it.id)}" aria-selected="${sel.includes(it.id)}" role="option" tabindex="0" title="Drag up or down to restack. Alt+arrow keys also move it.">
    <span class="grip" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span>
    <span class="chip">${iconSVG(it.type, view.style, it.sp)}</span><span class="on">${esc(nameOf(it))}${it.gone ? ' <small>before only</small>' : ''}</span>
    <button type="button" class="ob${it.locked ? ' on1' : ''}" data-olock="${esc(it.id)}" aria-label="${it.locked ? 'Unlock' : 'Lock'}">${it.locked ? LOCK : UNLOCK}</button>
    <button type="button" class="ob" data-ohide="${esc(it.id)}" aria-label="${it.hidden ? 'Show' : 'Hide'}">${it.hidden ? EYE_OFF : EYE}</button></div>`;
  const dia = sortedItems('diagram').reverse(), des = sortedItems('design').reverse();
  const head = (t) => `<div class="objhead">${t}<span>top of the list = drawn on top</span></div>`;
  $('objList').innerHTML = dia.length + des.length
    ? (dia.length ? head('Functional diagram') + dia.map(rowHtml).join('') : '') + (des.length ? head('Design') + des.map(rowHtml).join('') : '') + '<p class="muted" style="padding:6px 12px 10px">Drag a row up or down to put it over or under other things.</p>'
    : '<p class="muted" style="padding:12px">Nothing placed yet.</p>';
}
/* drag a row in the Layers list to restack it */
let rowDrag = null, objNoClick = false;
$('objList').addEventListener('pointerdown', (e) => {
  const r = e.target.closest('[data-obj]');
  if (!r || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
  rowDrag = { id: r.dataset.obj, y: e.clientY, on: false, el: r, pid: e.pointerId };
});
document.addEventListener('pointermove', (e) => {
  const d = rowDrag;
  if (!d || e.pointerId !== d.pid) return;
  if (!d.on && Math.abs(e.clientY - d.y) < 6) return;
  if (!d.on) d.el.classList.add('dragging');
  d.on = true;
  e.preventDefault();
  const it = byId(d.id);
  const rows = [...$('objList').querySelectorAll('[data-obj]')].filter((x) => x !== d.el && layerOf(byId(x.dataset.obj)) === layerOf(it));
  $('objList').querySelectorAll('.dropline').forEach((x) => x.classList.remove('dropline', 'below'));
  let target = null, below = false;
  for (const x of rows) { const bb = x.getBoundingClientRect(); if (e.clientY < bb.top + bb.height / 2) { target = x; break; } }
  if (!target && rows.length) { target = rows[rows.length - 1]; below = true; }
  if (target) { target.classList.add('dropline'); if (below) target.classList.add('below'); }
  d.target = target && target.dataset.obj; d.below = below;
});
function endRowDrag(e, cancel) {
  const d = rowDrag;
  if (!d || e.pointerId !== d.pid) return;
  rowDrag = null;
  if (!d.on) return;
  objNoClick = true; setTimeout(() => { objNoClick = false; }, 50);
  if (cancel || !d.target) { renderObjects(); return; }
  const it = byId(d.id), arr = state.items;
  arr.splice(arr.indexOf(it), 1);
  const t = arr.indexOf(byId(d.target));
  /* the list is top-first and the array bottom-first: dropping above row X puts it just after X in the array */
  arr.splice(d.below ? t : t + 1, 0, it);
  sel = [it.id];
  renderPlan(); renderProps(); renderObjects(); commit('Restack');
}
document.addEventListener('pointerup', (e) => endRowDrag(e, false));
document.addEventListener('pointercancel', (e) => endRowDrag(e, true));
$('objList').addEventListener('click', (e) => {
  if (objNoClick) return;
  const lk = e.target.closest('[data-olock]'), hd = e.target.closest('[data-ohide]'), row = e.target.closest('[data-obj]');
  if (lk) { const it = byId(lk.dataset.olock); if (it.locked) delete it.locked; else it.locked = true; renderPlan(); renderObjects(); renderProps(); commit(it.locked ? 'Lock' : 'Unlock'); return; }
  if (hd) { const it = byId(hd.dataset.ohide); if (it.gone) setGone([it], false); else if (it.hidden) delete it.hidden; else it.hidden = true; renderPlan(); renderObjects(); renderProps(); commit(it.hidden ? 'Hide' : 'Show'); return; }
  if (row) {
    const id = row.dataset.obj;
    if (e.shiftKey) setSel(sel.includes(id) ? sel.filter((x) => x !== id) : sel.concat(id)); else select(id);
    const it = byId(id);
    if (it && !it.hidden) centerOn(itemCenter(it));
  }
});
$('objList').addEventListener('keydown', (e) => {
  if (!e.target.dataset || !e.target.dataset.obj) return;
  if (e.key === 'Enter') e.target.click();
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    const id = e.target.dataset.obj;
    select(id); reorder(e.key === 'ArrowUp' ? 1 : -1);
    const again = $('objList').querySelector(`[data-obj="${CSS.escape(id)}"]`); if (again) again.focus();
  }
});
function renderHist() {
  if (!tabOpen('pHist') || waits($('histList'), renderHist)) return;
  $('histList').innerHTML = hist.map((h, i) => `<button type="button" class="hist${i === hIdx ? ' cur' : ''}${i > hIdx ? ' future' : ''}" data-hist="${i}"><span class="hn">${i + 1}</span>${esc(i === 0 ? 'Open' : h.label)}</button>`).reverse().join('');
}
$('histList').addEventListener('click', (e) => { const b = e.target.closest('[data-hist]'); if (b) { jumpTo(+b.dataset.hist); renderHist(); } });

/* ------------------------------------------------------------------ side refresh */
function renderSide(light) {
  if (!light) { if (tabOpen('pSched')) renderSched(); if (tabOpen('pCost')) renderCost(); renderObjects(); renderHist(); }
  if (checkRun) runCheck();
  $('bUndo').disabled = hIdx <= 0;
  $('bRedo').disabled = hIdx >= hist.length - 1;
  $('bUndo').title = hIdx > 0 ? `Undo ${hist[hIdx].label} (Ctrl+Z)` : 'Undo (Ctrl+Z)';
  $('sbCount').textContent = `${state.items.length} item${state.items.length === 1 ? '' : 's'}`;
  const wl = wantList();
  $('wantsBadge').textContent = wl.length ? `${wl.filter((w) => w.d).length}/${wl.length}` : '';
}

/* ------------------------------------------------------------------ layers, style, meta, client list */
const TOGGLES = { tSee: 'seeTrees', tSite: 'site', tUtil: 'util', tGrid: 'grid', tDiagram: 'diagram', tDesign: 'design', tTypes: 'tags', tBase: 'base', tFloor: 'floor', tImg: 'img' };
for (const [id, key] of Object.entries(TOGGLES)) {
  $(id).addEventListener('change', (e) => {
    view[key] = e.target.checked;
    if (key === 'design' || key === 'diagram') setSel(sel.filter((s) => { const it = byId(s); return it && (layerOf(it) === 'design' ? view.design && proShown(it) : view.diagram); }));
    renderPlan(); saveView();
  });
}
function toggleView(id) { $(id).checked = !$(id).checked; $(id).dispatchEvent(new Event('change')); }
function setStyle(s) {
  view.style = s;
  $('styleSeg').querySelectorAll('[data-style]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.style === s));
  renderPlan(); renderRail(); setTool(tool); renderProps(); renderSide(); saveView();
}
$('styleSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-style]'); if (b) setStyle(b.dataset.style); });
$('optSnap').addEventListener('change', (e) => { view.snap = e.target.checked; $('hint').textContent = hintFor(tool); saveView(); toast(view.snap ? 'Snap on' : 'Snap off'); });
const META = { fName: 'name', fSection: 'section', fDate: 'date' };
function syncMeta() { for (const [id, k] of Object.entries(META)) $(id).value = state.meta[k] || ''; renderClient(true); }
for (const [id, k] of Object.entries(META)) {
  $(id).setAttribute('maxlength', 80);
  $(id).addEventListener('input', (e) => { state.meta[k] = e.target.value.slice(0, 80); commitSoon('Edit title block'); });
}
/* client checklist: an editable list on every design (the Scott lab starts with the brief's seven) */
const IC = {
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', del: '<path d="M6 6l12 12M18 6 6 18"/>',
};
let editingWant = -1;
/* fresh: the list of another design */
function renderClient(fresh) {
  if (fresh !== true && waits($('clientList'), renderClient)) return;
  const wl = wantList(), last = wl.length - 1, typed = fresh !== true && $('wantNew') ? $('wantNew').value : '', at = $('clientList').contains(document.activeElement) ? fieldKey(document.activeElement) : '';
  const btn = (act, i, label, dis) => `<button type="button" class="iconbtn" data-wact="${act}" data-wi="${i}" aria-label="${label}" title="${label}"${dis ? ' disabled style="visibility:hidden"' : ''}><svg viewBox="0 0 24 24">${IC[act]}</svg></button>`;
  let h = wl.map((w, i) => editingWant === i
    ? `<div class="want"><input class="wedit" id="wantEdit" value="${esc(w.t)}" maxlength="120" aria-label="Edit wish"><button type="button" class="btn" data-wact="save" data-wi="${i}" tabindex="-1">Save</button></div>`
    : `<div class="want"><label class="check"><input type="checkbox" data-want="${i}" ${w.d ? 'checked' : ''}> <span data-wedit="${i}" title="Double-click to edit">${esc(w.t)}</span></label>
       <span class="wb">${btn('up', i, 'Move up', i === 0)}${btn('down', i, 'Move down', i === last)}${btn('edit', i, 'Edit')}${btn('del', i, 'Remove')}</span></div>`).join('');
  if (!wl.length) h += `<p class="muted" style="margin:4px 0 8px">${isScott() ? 'The list is empty.' : 'List what the owner wants from the yard.'} Add each wish below, then check it off when it is on the plan.</p>`;
  h += `<div class="want" style="margin-top:6px"><input class="wedit" id="wantNew" placeholder="${isScott() ? 'Add a wish, e.g. Apple trees' : 'e.g. Shade for the patio'}" maxlength="120" aria-label="New wish"><button type="button" class="btn" id="wantAdd">Add</button></div>`;
  const changed = isScott() && (wl.length !== WANTS.length || wl.some((w, i) => w.t !== WANTS[i]));
  if (changed) h += `<button type="button" class="btn" id="wantReset" style="margin-top:8px">Reset to the Scott family's list</button>`;
  $('clientList').innerHTML = h; $('wantNew').value = typed;
  const add = () => { const v = $('wantNew').value.trim(); if (!v) return; wl.push({ t: v.slice(0, 120), d: false }); $('wantNew').value = ''; renderClient(); commit('Add client want'); $('wantNew').focus(); };
  $('wantAdd').addEventListener('click', add);
  $('wantNew').addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
  if ($('wantReset')) $('wantReset').addEventListener('click', () => {
    const done = new Set(wl.filter((w) => w.d).map((w) => w.t));
    state.wants = WANTS.map((t) => ({ t, d: done.has(t) })); renderClient(); commit('Reset client list');
  });
  const ed = $('wantEdit');
  if (ed) {
    ed.focus(); ed.select();
    ed.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveWant(); if (e.key === 'Escape') { e.stopPropagation(); editingWant = -1; renderClient(); } });
    ed.addEventListener('blur', () => setTimeout(() => { if (editingWant !== -1 && ed.isConnected) saveWant(); }, 0));
  } else backIn($('clientList'), at);
}
function saveWant() {
  const ed = $('wantEdit'), i = editingWant;
  editingWant = -1;
  if (!ed || i < 0) { renderClient(); return; }
  const v = ed.value.trim();
  if (v && v !== state.wants[i].t) { state.wants[i].t = v.slice(0, 120); renderClient(); commit('Edit client want'); } else renderClient();
}
$('clientList').addEventListener('change', (e) => {
  const i = e.target.dataset.want;
  if (i === undefined) return;
  wantList()[+i].d = e.target.checked;
  commit(e.target.checked ? 'Check off client want' : 'Uncheck client want');
});
$('clientList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-wact]');
  if (!b) return;
  e.preventDefault();
  const i = +b.dataset.wi, wl = wantList();
  if (editingWant !== -1) saveWant();
  if (b.dataset.wact === 'save') return;
  if (b.dataset.wact === 'edit') { editingWant = i; renderClient(); return; }
  if (b.dataset.wact === 'del') { wl.splice(i, 1); renderClient(); commit('Remove client want'); return; }
  const j = b.dataset.wact === 'up' ? i - 1 : i + 1;
  if (j < 0 || j >= wl.length) return;
  [wl[i], wl[j]] = [wl[j], wl[i]]; renderClient(); commit('Reorder client wants');
  const again = $('clientList').querySelector(`[data-wact="${b.dataset.wact}"][data-wi="${j}"]`); if (again && !again.disabled) again.focus();
});
$('clientList').addEventListener('dblclick', (e) => {
  const t = e.target.closest('[data-wedit]');
  if (!t) return;
  e.preventDefault(); if (editingWant !== -1) saveWant(); editingWant = +t.dataset.wedit; renderClient();
});


/* ------------------------------------------------------------------ dialog, toast */
const dlg = $('dlg');
let dlgTyped = false, dlgAsked = 0, dlgDown = null;
function openDialog(html) {
  closeMenus(); dlg.classList.remove('wide', 'framed'); dlgTyped = false; dlgAsked = 0;
  $('dlgBody').innerHTML = html;
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  const first = $('dlgBody').querySelector('[autofocus]') || $('dlgBody').querySelector('button');
  if (first) first.focus();
}
function closeDialog() { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } }
/* A window with a Cancel button throws away what was entered in it: once there is something to lose, a click beside the window no longer closes it, and Escape asks once more.
 * A click counts as beside the window only when it was pressed there, too: marking the text of a field can end outside */
const dlgHolds = () => dlgTyped && !$('dlgBody').querySelector('.stdlg') && [...$('dlgBody').querySelectorAll('[data-close]')].some((b) => b.textContent.trim() === 'Cancel');   // the ticks of a starter layout are no loss
for (const ev of ['input', 'change']) dlg.addEventListener(ev, () => { dlgTyped = true; });
dlg.addEventListener('pointerdown', (e) => { dlgDown = e.target; });
dlg.addEventListener('click', (e) => {
  if (e.target.closest('[data-tile],[data-planting],[data-nq]')) dlgTyped = true;
  if (e.target.closest('[data-close]')) closeDialog();
  else if (e.target === dlg && dlgDown === dlg) { if (dlgHolds()) toast('Click Cancel to close this window without saving.', true); else closeDialog(); }
});
dlg.addEventListener('cancel', (e) => {
  if (e.target !== dlg || !dlgHolds() || Date.now() - dlgAsked < 6000) return;
  e.preventDefault(); dlgAsked = Date.now(); toast('Press Esc again to close this window. What you entered will be lost.', true);
});
/* a preview is as heavy as the plan and its parts have the plan's ids: it goes when its dialog is closed */
dlg.addEventListener('close', () => { if (dlg.open) return; dlg.querySelectorAll('.pjsheet').forEach((e) => { e.innerHTML = ''; }); if (dlg.contains($('toast'))) { if ($('toast').dataset.win) $('toast').classList.remove('show'); toastHome(); } });
/* the first click into a number, or into the plant search, marks what is there, so typing replaces it; the next click sets the cursor. A drag over the digits marks those */
let pressed = {}, cursorIn = null, took = 0;
document.addEventListener('pointerdown', (e) => { pressed = { on: document.activeElement, x: e.clientX, y: e.clientY }; }, true);
document.addEventListener('focusout', () => { cursorIn = null; });
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.type === 'number' || t.id === 'libSearch') {
    if (t !== cursorIn && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 4) { t.select(); if (t === pressed.on) setTimeout(() => { if (document.activeElement === t) t.select(); }); }   // reached with Tab before: there the browser sets its cursor only after the click
    cursorIn = t;
  }
  /* the second click of a double click would undo the first: close the window that New has just opened, skip a step of the setup, untick a layout, close a menu */
  const more = e.detail === 2 || (e.detail > 2 && e.timeStamp - took < 600);   // and the third, but not every click of someone who clicks on quickly
  if (more && (t === dlg || t.closest('#pjNext,.tile,[data-menu]'))) { e.stopPropagation(); e.preventDefault(); } else took = e.timeStamp;
}, true);
let toastTimer;
/* a message has to be inside a window that covers the app, or the window covers the message */
const toastBox = $('toast').parentElement;
function toastHome() { (baOpen() ? baEl : toastBox).appendChild($('toast')); }
/* win: the message is about the open window and goes away with it */
function toast(msg, win) {
  const t = $('toast'), box = dlg.open ? dlg : baOpen() ? baEl : toastBox;
  if (t.parentElement !== box) box.appendChild(t);
  t.textContent = msg; t.dataset.win = win ? '1' : ''; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), Math.max(2200, String(msg).length * 60));   // long enough to read
}
function showKeys() {
  const rows = [['Select / move', 'V'], ['Hand (pan)', 'H or hold Space'], ['Text label', 'T'], ['Measure', 'M'], ['Trees and shrubs', '1 2 3 4'], ['Beds', '5 6 7, B to draw'],
    ['Lawn', 'L, N to draw'], ['Patio / paving', 'P, O to draw'], ['Deck · walk · fence', 'K · W · F'], ['Veg garden · wood · bird bath', 'G · S · Y'], ['Bubble · arrow', 'U · A'],
    ['Undo / redo', 'Ctrl+Z / Ctrl+Y'], ['Cut / copy / paste', 'Ctrl+X / C / V'], ['Duplicate', 'Ctrl+D or Alt-drag'], ['Select all', 'Ctrl+A'], ['Lock', 'Ctrl+L'], ['Group / ungroup', 'Ctrl+G / Ctrl+Shift+G'],
    ['Forward / backward', 'Ctrl+] / Ctrl+['], ['To front / to back', 'Ctrl+Shift+] / ['], ['Restack', 'drag rows in the Layers tab'], ['Nudge', 'Arrows (Shift 5 ft, Alt 0.1 ft)'], ['Constrain drag', 'Shift while dragging'], ['Finish a line or shape', 'Enter or double-click'],
    ['Zoom', 'Wheel, Ctrl + / −'], ['Fit / print size', 'Ctrl+0 / Ctrl+1'], ['Save / open / export', 'Ctrl+S / O / E']];
  openDialog(`<h3>Keyboard shortcuts</h3><div class="keys">${rows.map(([a, b]) => `<div><span>${a}</span><kbd>${b}</kbd></div>`).join('')}</div><div class="btnrow"><button type="button" class="btn" data-close autofocus>Close</button></div>`);
}
function showBrief() {
  if (!isScott()) {
    const st = state.site;
    openDialog(`<h3>${esc(projName())}</h3><table><tr><td><b>Client</b></td><td>${esc(st.client || '—')}</td></tr><tr><td><b>Lot</b></td><td>${st.lotPts ? `${lotPoly().length}-sided` : `${n(st.w)} × ${n(st.h)} ft`} (${Math.round(polyArea(lotPoly())).toLocaleString()} sq ft)</td></tr>
      <tr><td><b>Street side</b></td><td>${STREETS[st.street]}</td></tr><tr><td><b>North points</b></td><td>${northWords(toNorthDeg(st.north))}</td></tr></table>
      <div class="btnrow"><button type="button" class="btn" id="bBriefEdit">Change settings…</button><button type="button" class="btn" data-close autofocus>Close</button></div>`);
    $('bBriefEdit').addEventListener('click', showSiteSettings);
    return;
  }
  openDialog(`<h3>The Scott family</h3>
    <table><tr><td><b>Husband, 40</b></td><td>Gardens; likes fruit trees, especially apple; plays with the kids in the yard; cookouts.</td></tr>
    <tr><td><b>Wife, 40</b></td><td>Vegetable and flower gardening; loves to cook and host small dinners.</td></tr>
    <tr><td><b>Twin boys 15, daughter 13</b></td><td>Sports and an open lawn; love nature, especially birdwatching.</td></tr></table>
    <p style="margin-top:12px"><b>Site:</b> two-story traditional house. Busy street on the west side. Cold winds from the north, hot winds from the south. Overhead electric along the back (east) line at 15 ft with a 12 ft service drop. Underground line from the southwest corner of the house to the street, 2 ft deep. Russellville, USDA zone 7b.</p>
    <div class="btnrow"><button type="button" class="btn" data-close autofocus>Close</button></div>`);
}
function showAbout() {
  openDialog(`<h3>Verdant Studio</h3><p>Landscape design software for AGPS 1024 Principles of Plant Science, Arkansas Tech University. Design the Scott family's yard on the real base plan at true scale, then export an 11×17 design plan to turn in.</p>
    <p class="muted">${PLANTS.length} plants in the library, chosen for central Arkansas. Your work saves in this browser automatically; use Save to keep a file.</p><div class="btnrow"><button type="button" class="btn" data-close autofocus>Close</button></div>`);
}

/* ------------------------------------------------------------------ files */
/* the name of a saved file: a client project goes by its project name; the Scott lab and a student's own yard end with the student's name */
function slug() {
  const cut = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, ''), who = cut(state.meta.name);
  if (isScott()) return 'scott-design' + (who ? '-' + who : '');
  return (cut(titleInfo().project) || 'landscape-design') + (who && !state.site.pro ? '-' + who : '');
}
let dlCap;
async function downloadsCap() {
  if (dlCap !== undefined) return dlCap;
  dlCap = null;
  try { if (window.claude && window.claude.use) dlCap = (await window.claude.use('downloads')) || null; } catch (e) { dlCap = null; }
  return dlCap;
}
async function saveBlob(filename, blob) {
  const dl = await downloadsCap();
  if (dl) {
    try { await dl.save({ filename, data: blob }); return 'saved'; } catch (e) { return e && e.code === 'declined' ? 'declined' : 'fallback'; }
  }
  if (window.claude) return 'fallback';
  let framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  try {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return framed ? 'framed' : 'saved';
  } catch (e) { return 'fallback'; }
}
const designJSON = () => JSON.stringify(state, null, 1);
function jsonFallback(note) {
  openDialog(`<h3>Copy your design file</h3><p>${note || "Your browser didn't let this page save a file."} Copy the text below into a new file named <b>${esc(slug())}.json</b>. To reopen it, use Open and paste it back in.</p>
    <textarea id="jsonOut" readonly aria-label="Design file text">${esc(designJSON())}</textarea>
    <div class="btnrow"><button type="button" class="btn gold" id="bCopy">Copy</button><button type="button" class="btn" data-close>Close</button></div>`);
  $('bCopy').addEventListener('click', () => copyText($('jsonOut')));
}
async function copyText(ta) {
  try { await navigator.clipboard.writeText(ta.value); toast('Copied'); return; } catch (e) { /* fall through */ }
  ta.focus(); ta.select();
  try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Select the text and copy it'); }
}
async function saveDesign() {
  flush();
  const r = await saveBlob(slug() + '.json', new Blob([designJSON()], { type: 'application/json' }));
  if (r === 'saved') toast('Design file saved'); else if (r === 'declined') toast('Save canceled'); else jsonFallback(r === 'framed' ? FRAMED_NOTE : undefined);
}
const FRAMED_NOTE = "If the download didn't start, the page you opened this from (like Blackboard) may be blocking it. Download the HTML file and open it from your computer or USB drive, or use this instead.";
$('bSave').addEventListener('click', saveDesign);
function loadState(st, msg) { switchTo(st, msg); }
function openFromText(text) {
  let raw;
  try { raw = JSON.parse(text); } catch (e) { throw new Error("This doesn't look like a design file. Design files end in .json and come from Save."); }
  return cleanState(raw);
}
function showOpen(err) {
  openDialog(`<h3>Open a design file</h3>${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}
    <p>Choose a <b>.json</b> design file you saved earlier. It replaces the plan on screen (you can undo).</p>
    <div class="btnrow" style="margin-bottom:12px"><button type="button" class="btn gold" id="bPick" autofocus>Choose file…</button></div>
    <p class="muted">Or paste the design file text here:</p><textarea id="jsonIn" aria-label="Paste design file text"></textarea>
    <div class="btnrow"><button type="button" class="btn" id="bPaste">Open pasted text</button><button type="button" class="btn" data-close>Cancel</button></div>`);
  $('bPick').addEventListener('click', () => { $('fileIn').value = ''; $('fileIn').click(); });
  $('bPaste').addEventListener('click', () => {
    const v = $('jsonIn').value.trim();
    if (!v) { showOpen('Paste the design file text first.'); return; }
    try { const st = openFromText(v); closeDialog(); loadState(st, 'Design opened'); } catch (e) { showOpen(e.message); }
  });
}
$('bOpen').addEventListener('click', () => showOpen());
$('fileIn').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 5e6) throw new Error('That file is too big to be a design file.');
    const st = openFromText(await f.text());
    closeDialog(); loadState(st, `Opened ${f.name}`);
  } catch (err) { showOpen(err.message); }
});
$('bClear').addEventListener('click', () => {
  openDialog(`<h3>Start over?</h3><p>This removes everything you placed and clears the client checklist. Your name, section and date stay. You can undo it.</p>
    <div class="btnrow"><button type="button" class="btn" data-close autofocus>Keep my design</button><button type="button" class="btn danger" id="bClearYes">Clear the plan</button></div>`);
  $('bClearYes').addEventListener('click', () => {
    closeDialog();
    state.items = []; wantList().forEach((w) => { w.d = false; }); sel = []; draft = null;
    renderAll(); commit('Start over'); toast('Plan cleared. Undo brings it back.');
  });
});
$('bUndo').addEventListener('click', undo);
$('bRedo').addEventListener('click', redo);

/* ------------------------------------------------------------------ export sheet (11x17 at 96 px/in) */
/* where the plan goes on the 11x17 sheet: the lab plan is fixed at 1 in = 10 ft; a custom lot gets the
 * largest standard engineering scale that fits the plan area */
function sheetFrame() {
  if (isScott()) return { s: PX, ox: X0, oy: Y0, scale: 10, fits: true };
  const F = fitRect(), AW = 960, AH = 1210;
  const fitsAt = (sc) => F.w * 96 / sc <= AW && F.h * 96 / sc <= AH;
  const auto = [10, 20, 30, 40, 50, 60, 80, 100, 200, 400].find(fitsAt) || 400;
  const scale = state.site.scale || auto;
  const k = 96 / scale;
  return { s: k, ox: 48 + (AW - F.w * k) / 2 - F.x * k, oy: 84 + (AH - F.h * k) / 2 - F.y * k, scale, fits: fitsAt(scale), auto };
}
/* everything drawn on the plan, bottom to top, as it is shown now (layers, season, sun study, night view) */
function planLayers(o) {
  const ov = proOverlays();
  let s = '';
  if (view.img) s += imageMarkup();
  if (view.base) s += `<g${view.style === 'bw' ? ' filter="url(#gray)"' : ''}>${baseMarkup(o)}</g>`;
  if (view.grid) s += gridMarkup();
  if (view.design) { const l = sortedItems('design').filter(proShown), q = Object.assign({}, o, { words: true }); s += stackItems(l, q, ov.sun) + (o.tags ? tagLayer(l, q) : ''); }
  s += siteMarkup();
  if (view.diagram) s += sortedItems('diagram').map((it) => drawItem(it, o)).join('');
  return s + ov.night;
}
/* what the sheet says about the view it was printed in */
function viewCaption() {
  const out = [];
  if (view.season && view.style === 'render') out.push(SEASON_NAMES[view.season] + ' view');
  if (view.grow) out.push('Plants ' + (view.grow === 'p' ? 'at planting' : 'about 5 years after planting'));
  if (view.sun) out.push(`Sun study: ${SUN_DAYS[view.sunDay][0].split(',')[0]}, ${hrText(view.sunHr)}` + (view.sunMap ? ' · yellow = full sun, orange = part shade, blue = shade' : ''));
  if (view.night && view.style === 'render') out.push('Night lighting');
  return out.join(' · ');
}
/* a long plant list takes free paper from the plan's part of the sheet, and the plan moves up; the lab's sheet stays as it is */
function scheduleRise(fr) {
  if (isScott() || !view.design) return 0;
  const { plants, mats } = takeoff(), need = Math.max(Math.ceil(plants.length / (plants.length > 9 ? 2 : 1)) * 15, mats.length * 19 - 8);
  return clamp(need - 116, 0, Math.max(0, 1210 - fitRect().h * fr.s));
}
function sheetSVG() {
  const fr = sheetFrame(), rise = scheduleRise(fr);
  fr.oy -= rise / 2;
  const o = drawOpts({ u: 0.125 * PX / fr.s });
  const SW = 1056, SH = 1632;
  const fontCss = ($('fontFaces') || {}).textContent || '';
  let s = `<svg xmlns="${NS}" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}"><style>${fontCss}</style>${DEFS}<rect width="${SW}" height="${SH}" fill="#fff"/>`;
  s += `<defs><clipPath id="planClip"><rect x="40" y="78" width="976" height="1222"/></clipPath><filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>${turfClipDefs()}</defs>`;
  const ti = titleInfo(), client = ti.client, pname = ti.project || 'Landscape design';
  s += `<text x="48" y="66" font-family="${FONT}" font-weight="700" font-size="26" fill="${GREEN}"${pname.length > 34 ? ' textLength="620" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(pname.toUpperCase())} — DESIGN PLAN${client ? `<tspan dx="14" font-weight="500" font-size="14" fill="#4A4A4A" letter-spacing="0.08em">· CLIENT: ${esc(client.toUpperCase())}</tspan>` : ''}</text>`;
  s += `<g clip-path="url(#planClip)"><g transform="translate(${n(fr.ox)} ${n(fr.oy)}) scale(${n(fr.s * 1000) / 1000})">`;
  s += planLayers(o) + '</g></g>';
  const cap = viewCaption();
  if (cap) s += `<text x="52" y="98" font-family="${FONT}" font-weight="600" font-size="12" letter-spacing="0.1em" fill="${view.night && view.style === 'render' ? '#fff' : GREEN}"${view.night && view.style === 'render' ? '' : ' paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"'}>${esc(cap.toUpperCase())}</text>`;
  s += sheetSchedule(1312 - rise) + titleBlock(1476, fr.scale);
  return withMade(s + '</svg>');
}
/* how wide a text comes out in the sheet's body font, so columns can make room for it; squeeze() narrows one that is too long */
let sheetPen;
function textWidth(str, size, style) {
  if (sheetPen === undefined) sheetPen = document.createElement('canvas').getContext('2d');
  if (!sheetPen) return String(str).length * size * 0.48;
  sheetPen.font = `${style || ''} 100px 'Source Sans 3', Arial, sans-serif`;
  return sheetPen.measureText(str).width * size / 100;
}
const squeeze = (str, w, size, style) => (textWidth(str, size, style) > w ? ` textLength="${n(w)}" lengthAdjust="spacingAndGlyphs"` : '');
function sheetSchedule(KY) {
  const { plants, mats } = view.design ? takeoff() : { plants: [], mats: [] };
  const tx = (x, y, str, size, extra) => `<text x="${n(x)}" y="${n(y)}" font-family="${FONT}" font-size="${n(size)}" ${extra || ''}>${esc(str)}</text>`;
  const body = (x, y, str, size, extra) => `<text x="${n(x)}" y="${n(y)}" font-family="'Source Sans 3', Arial, sans-serif" font-size="${n(size)}" ${extra || ''}>${esc(str)}</text>`;
  let s = tx(48, KY, 'PLANT SCHEDULE', 14, `font-weight="600" letter-spacing="0.1em" fill="${INK}"`) + `<line x1="48" y1="${KY + 10}" x2="652" y2="${KY + 10}" stroke="${INK}"/>`;
  s += tx(688, KY, 'MATERIALS & SYMBOLS', 14, `font-weight="600" letter-spacing="0.1em" fill="${INK}"`) + `<line x1="688" y1="${KY + 10}" x2="1008" y2="${KY + 10}" stroke="${INK}"/>`;
  const avail = 1462 - (KY + 34);
  if (!plants.length) s += body(48, KY + 32, 'No plants placed yet.', 11, 'fill="#4A4A4A"');
  else {
    const twoCol = plants.length > 9, three = !isScott() && avail / Math.ceil(plants.length / 2) < 9.5;   // no free paper left and very many plants: a third column takes the place of the botanical names
    const perCol = twoCol ? Math.ceil(plants.length / (three ? 3 : 2)) : plants.length;
    const rh = Math.min(15, avail / perCol), fs = Math.min(10.5, rh * 0.72);
    const head = (x, y, str) => tx(x, y, str, 8.5, 'fill="#4A4A4A" letter-spacing="0.08em"');
    const nx = Math.max(twoCol ? 96 : 84, 42 + Math.max(...plants.map((r) => textWidth(fmtQty(r), fs, '700'))));   // the names start after the longest quantity
    (three ? [[48, 0], [252, 1], [456, 2]] : twoCol ? [[48, 0], [356, 1]] : [[48, 0]]).forEach(([cx, ci]) => {
      const y0 = KY + 26;
      s += head(cx, y0, 'KEY') + head(cx + 34, y0, 'QTY') + head(cx + nx, y0, twoCol ? 'PLANT' : 'COMMON NAME');
      if (!twoCol) s += head(cx + 250, y0, 'BOTANICAL NAME') + head(cx + 470, y0, 'SIZE (W × H)') + head(cx + 555, y0, 'LIGHT');
      plants.slice(ci * perCol, (ci + 1) * perCol).forEach((r, i) => {
        const y = KY + 34 + i * rh + rh * 0.7, sp = r.sp;
        s += `<rect x="${cx}" y="${n(y - fs * 0.95)}" width="26" height="${n(fs * 1.3)}" rx="2" fill="#fff" stroke="${INK}" stroke-width="0.8"/>` + tx(cx + 13, y, PLANT_CODE[sp.id], fs * 0.92, `font-weight="600" text-anchor="middle" fill="${INK}"`);
        s += body(cx + 34, y, fmtQty(r), fs, `font-weight="700" fill="${INK}"`);
        if (twoCol) {
          s += body(cx + nx, y, sp.cn, fs, `fill="${INK}"${squeeze(sp.cn, 194 - nx, fs)}`) + (three ? '' : body(cx + 200, y, sp.bn, fs * 0.88, `font-style="italic" fill="#4A4A4A"${squeeze(sp.bn, 94, fs * 0.88, 'italic')}`));
        } else {
          s += body(cx + nx, y, sp.cn, fs, `fill="${INK}"${squeeze(sp.cn, 242 - nx, fs)}`) + body(cx + 250, y, sp.bn, fs, `font-style="italic" fill="${INK}"${squeeze(sp.bn, 210, fs, 'italic')}`);
          s += body(cx + 470, y, sp.t === 'turf' ? 'Lawn' : `${sp.w}′ × ${sp.h}′`, fs, `fill="${INK}"`) + body(cx + 555, y, sp.sun.split('/').map((x) => ({ F: 'Sun', P: 'Part', S: 'Shade' }[x])).join('/'), fs, `fill="${INK}"`);
        }
      });
    });
  }
  const extras = mats.map((m) => ({ type: m.type, name: m.name, q: fmtMat(m), look: m.look }));
  const types = new Set(state.items.filter((i) => !i.hidden && (layerOf(i) === 'design' ? view.design && proShown(i) : view.diagram)).map((i) => i.type));
  if (types.has('bubble')) extras.push({ type: 'bubble', name: 'Use area (functional diagram)', q: '' });
  if (types.has('arrow')) extras.push({ type: 'arrow', name: 'Circulation', q: '' });
  if (!extras.length) s += body(688, KY + 32, 'No hardscape placed yet.', 11, 'fill="#4A4A4A"');
  const need = Math.max(1, ...extras.map((m) => textWidth(m.name, 1) * 0.85 + textWidth(m.q, 1, '700')));
  const [one, two] = [1, 2].map((c) => { const per = Math.max(1, Math.ceil(extras.length / c)), h = Math.min(22, (avail + 8) / per); return { per, h, w: c > 1 ? 152 : 320, fs: Math.min(10.5, h * 0.55, c > 1 ? 110 / need : 99) }; });
  const li = extras.length > 9 && two.fs > one.fs ? two : one;   // many materials: two columns, where that makes the letters larger
  extras.forEach((m, i) => {
    const x = 688 + Math.floor(i / li.per) * 168, y = KY + 20 + (i % li.per) * li.h, h = Math.min(18, li.h - 3), fs = li.fs, mid = y + li.h / 2;
    s += iconAt(m.type, x + 12, mid, 24, h, view.style, null, m.look);
    s += body(x + 32, mid + fs * 0.35, m.name, fs, `fill="${INK}"${squeeze(m.name, li.w - 42 - textWidth(m.q, fs, '700'), fs)}`) + body(x + li.w, mid + fs * 0.35, m.q, fs, `font-weight="700" text-anchor="end" fill="${INK}"`);
  });
  return s;
}
function titleBlock(TY, scale) {
  scale = scale || 10;
  const TH = 108;
  const tx = (x, y, str, size, extra) => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" ${extra || ''}>${esc(str)}</text>`;
  let s = `<rect x="48" y="${TY}" width="960" height="${TH}" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="48" y="${TY}" width="320" height="${TH}" fill="${GREEN}"/>`;
  const ti = titleInfo(), title = (ti.project || 'LANDSCAPE DESIGN').toUpperCase();
  s += tx(68, TY + 40, title, 30, `font-weight="700" fill="#fff"${title.length > 15 ? ' textLength="282" lengthAdjust="spacingAndGlyphs"' : ''}`) + tx(68, TY + 61, 'DESIGN PLAN', 14, 'font-weight="600" fill="#FFCE00" letter-spacing="0.12em"');
  s += `<rect x="68" y="${TY + 70}" width="56" height="3" fill="#FFCE00"/>`;
  const fit = (str, w, px) => (str.length * px > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : '');
  const line3 = (ti.company || ti.address).toUpperCase();
  if (line3) s += tx(68, TY + 89, line3, 11, `fill="#fff" letter-spacing="0.06em"${fit(line3, 282, 7)}`);
  if (ti.contact) s += tx(68, TY + 102, ti.contact, 9.5, `fill="#D7E3DA" letter-spacing="0.04em"${fit(ti.contact, 282, 5.6)}`);
  const L1 = 388, R2 = 648, mid = (L1 + R2) / 2, half = (R2 - L1 - 20) / 2;
  const lab = (x, y, str) => tx(x, y, str, 11, 'fill="#4A4A4A" letter-spacing="0.08em"');
  const val = (x, y, str, w) => (str ? `<text x="${x}" y="${y}" font-family="'Source Sans 3', Arial, sans-serif" font-size="15" font-weight="600" fill="${INK}"${fit(String(str), w, 7.6)}>${esc(str)}</text>` : '');
  const box = (x, y, label, value, w) => lab(x, y, label) + `<line x1="${x}" y1="${y + 26}" x2="${x + w}" y2="${y + 26}" stroke="${INK}"/>` + val(x + 3, y + 21, value, w - 6);
  s += box(L1, TY + 22, 'CLIENT', ti.client, half) + box(mid + 10, TY + 22, 'DESIGNER', ti.designer, half);
  s += isScott() ? box(L1, TY + 70, 'LAB SECTION', ti.section, half) : box(L1, TY + 70, 'PROJECT ADDRESS', ti.address, half);
  s += box(mid + 10, TY + 70, 'DATE', ti.date, half);
  s += `<line x1="668" y1="${TY}" x2="668" y2="${TY + TH}" stroke="${INK}" stroke-width="1.2"/><line x1="888" y1="${TY}" x2="888" y2="${TY + TH}" stroke="${INK}" stroke-width="1.2"/>`;
  const gx = scale < 50 ? 688 : 682;   // three digits at the end of the bar need more room
  s += lab(gx, TY + 22, 'SCALE IN FEET');
  for (const [a, b, fl] of [[0, 0.5, 1], [0.5, 1, 0], [1, 2, 1]]) s += `<rect x="${n(gx + a * 96)}" y="${TY + 46}" width="${n((b - a) * 96)}" height="8" fill="${fl ? INK : '#fff'}" stroke="${INK}"/>`;
  for (const v of [0, 0.5, 1, 2]) s += tx(n(gx + v * 96), TY + 40, String(v * scale), 11, `text-anchor="middle" fill="${INK}"`);
  s += tx(gx, TY + 78, `1 IN = ${scale} FT`, 13, `font-weight="600" fill="${INK}"`) + tx(gx, TY + 96, 'WHEN PRINTED ON 11×17', 11, 'fill="#4A4A4A"');
  const nx = 948, ny = TY + 62;
  s += tx(nx, TY + 22, 'NORTH', 11, 'text-anchor="middle" fill="#4A4A4A" letter-spacing="0.08em"');
  s += northSymbol(nx, ny + (arrowStyle() === 'classic' ? 0 : 4), arrowStyle() === 'classic' ? 30 : 28, northDeg(), arrowStyle());
  return s;
}
const SHEET_SCALE = 3;  // 3168 x 4896 px (~288 dpi); stays under the iOS canvas pixel limit
/* a drawing as an image; some browsers refuse a very long data address, so a second way is tried before giving up */
async function svgImage(text, sorry) {
  const load = (src) => new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error(sorry)); img.src = src; });
  try { return await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)); } catch (e) { /* the second way */ }
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
  try { return await load(url); } finally { URL.revokeObjectURL(url); }
}
async function sheetCanvas() {
  const img = await svgImage(sheetSVG(), 'The sheet could not be drawn.'), c = document.createElement('canvas');
  c.width = 1056 * SHEET_SCALE; c.height = 1632 * SHEET_SCALE;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const canvasBlob = (c, type, q) => new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('The image could not be made.'))), type, q));
let jspdfP;
function loadJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (!jspdfP) {
    jspdfP = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';  // only if the bundled copy is missing
      sc.onload = () => (window.jspdf && window.jspdf.jsPDF ? res(window.jspdf.jsPDF) : rej(new Error('PDF maker did not load')));
      sc.onerror = () => { jspdfP = null; rej(new Error('PDF maker did not load')); };
      document.head.appendChild(sc);
    });
  }
  return jspdfP;
}
function pngFallback(dataUrl, note, what = 'sheet') {
  openDialog(`<h3>Save your ${what}</h3><p>${esc(note || "This page isn't allowed to save files here.")} Right-click the ${what} and choose <b>Save image as</b> (on a phone or tablet, press and hold it).</p>
    <img src="${dataUrl}" alt="Your ${what === 'sheet' ? 'design plan sheet' : what}"><div class="btnrow"><button type="button" class="btn" id="bJsonFb">Copy design file instead</button><button type="button" class="btn" data-close>Close</button></div>`);
  $('bJsonFb').addEventListener('click', () => jsonFallback());
}
async function doExport(fmt, btn) {
  flush();
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Working…'; }
  try {
    if (fmt === 'json') { await saveDesign(); return; }
    const c = await sheetCanvas();
    if (fmt === 'png') {
      const r = await saveBlob(slug() + '.png', await canvasBlob(c, 'image/png'));
      if (r === 'saved') toast('PNG saved'); else if (r === 'declined') toast('Save canceled'); else pngFallback(c.toDataURL('image/png'), r === 'framed' ? FRAMED_NOTE : undefined);
      return;
    }
    let jsPDF;
    try { jsPDF = await loadJsPDF(); } catch (e) { pngFallback(c.toDataURL('image/png'), "The PDF maker couldn't load (are you offline?). You can turn in the PNG instead."); return; }
    const pdf = new jsPDF({ unit: 'in', format: [11, 17], orientation: 'portrait', compress: true });
    pdf.setProperties({ creator: 'Verdant Studio', title: projName() + ' — Design Plan', subject: isScott() ? 'AGPS 1024 design project' : 'Landscape design plan', author: state.meta.name || '' });
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 11, 17, undefined, 'FAST');
    const r = await saveBlob(slug() + '.pdf', pdf.output('blob'));
    if (r === 'saved') toast('PDF saved'); else if (r === 'declined') toast('Save canceled'); else pngFallback(c.toDataURL('image/png'), r === 'framed' ? FRAMED_NOTE : "This page can't save a PDF here.");
  } catch (e) {
    openDialog(`<h3>Export didn't work</h3><p class="err">${esc(e.message || 'Something went wrong.')}</p><p>Try again, or save the design file and ask your instructor.</p><div class="btnrow"><button type="button" class="btn" data-close>Close</button></div>`);
  } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; }
  }
}
const TITLE_FIELDS = [
  ['project', 'Project name', 'e.g. Garcia Backyard', true], ['client', 'Client', 'e.g. Maria Garcia', true],
  ['address', 'Project address', 'e.g. 1204 Oak St., Russellville, AR', false], ['designer', 'Designer', 'Your name', true],
  ['company', 'Company or school', 'e.g. Green Leaf Landscapes', false], ['contact', 'Phone or email', 'Optional', false],
  ['section', 'Lab section', 'e.g. 02', false], ['date', 'Date', 'mm/dd/yyyy', false],
];
function exportDialog(err) {
  flush();
  const ti = titleInfo(), own = !isScott();
  const fields = TITLE_FIELDS.filter(([k]) => (own ? k !== 'section' : true));
  const missing = own ? fields.filter(([k, , , req]) => req && !String(ti[k]).trim()).map(([k]) => k) : [];
  const open = wantList().filter((w) => !w.d).length;
  openDialog(`<h3>${own && state.site.pro ? 'Export the plan' : 'Export to turn in'}</h3>
    ${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}
    <div class="exgrid"><div>
      <div class="fieldlabel" style="margin-bottom:6px">Title block${own ? ' <span class="muted" style="text-transform:none;letter-spacing:0">(fields with * are needed)</span>' : ''}</div>
      ${own ? '<div class="exf">' : ''}${fields.map(([k, l, ph, req]) => fld(`${l}${own && req ? ' *' : ''}`, `<input data-title="${k}" value="${esc(ti[k])}" placeholder="${esc(ph)}" maxlength="80"${missing.includes(k) && err ? ' aria-invalid="true"' : ''}>`)).join('')}${own ? '</div>' : ''}
      ${own ? '' : '<div class="btnrow" style="margin-bottom:10px"><button type="button" class="btn" id="titleReset">Reset to the Scott lab title</button></div>'}
      <div class="fieldlabel" style="margin:4px 0 6px">North arrow</div>
      ${fld('Arrow style', `<select id="exArrow">${Object.entries(ARROW_STYLES).map(([k, l]) => `<option value="${k}" ${arrowStyle() === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${own ? `<div class="northrow"><span class="muted">North points</span><input id="exNorth" type="number" min="0" max="359" step="1" value="${northDeg()}" aria-label="North angle in degrees"><span class="muted">° clockwise from the top of the page</span>${northControl('ex', northDeg())}</div>`
    : `<div class="northrow"><svg id="exNPrev" viewBox="-44 -46 88 88" aria-hidden="true" style="width:56px;height:56px;background:#fff;border-radius:3px">${northSymbol(0, 0, 30, 270, arrowStyle())}</svg><p class="muted" style="margin:0">North points left on the Scott lab plan: the busy street is on the west side, as in the client brief. For your own yard, use New → My own yard and set any direction.</p></div>`}
    </div><div>
      <div class="preview"><img id="exPreview" src="" alt="Preview of your 11 by 17 design plan sheet"></div>
      ${own ? `<div class="field"><label>Scale</label><select id="exScale"><option value="">Auto: 1 in = ${sheetFrame().auto} ft (fits the sheet)</option>${SCALES.map((v) => `<option value="${v}" ${state.site.scale === v ? 'selected' : ''}>1 in = ${v} ft</option>`).join('')}</select></div>` : ''}
      ${own && !sheetFrame().fits ? `<p class="warn">At 1 in = ${sheetFrame().scale} ft the lot is bigger than the sheet, so the edges are cut off. Pick a larger number or Auto.</p>` : ''}
      <p class="muted">Prints at 1 in = ${sheetFrame().scale} ft on 11×17 with the plant schedule and material takeoff, in the plan style and layers you have on now.</p>
      ${open ? `<p class="warn">${open} client want${open > 1 ? 's are' : ' is'} not checked off yet.</p>` : ''}
    </div></div>
    <div class="fmt${own ? ' four' : ''}"><button type="button" class="btn gold" data-fmt="pdf" autofocus>PDF<small>11×17 sheet</small></button>
      <button type="button" class="btn" data-fmt="png">PNG image<small>3168×4896 px</small></button>
      ${own ? '<button type="button" class="btn" id="exBa">Before and after<small>picture or 11×17 PDF</small></button>' : ''}
      <button type="button" class="btn" data-fmt="json">Design file<small>.json to reopen later</small></button></div>
    <div class="btnrow"><button type="button" class="btn" data-close>Close</button></div>`);
  dlg.classList.add('framed');
  const refresh = () => { $('exPreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sheetSVG()); };
  refresh();
  let t0;
  $('dlgBody').querySelectorAll('[data-title]').forEach((inp) => inp.addEventListener('input', () => {
    setTitleField(inp.dataset.title, inp.value); inp.removeAttribute('aria-invalid');
    for (const [id, k] of Object.entries(META)) if (document.activeElement !== $(id)) $(id).value = state.meta[k] || '';
    baseKey = ''; renderBase();
    commitSoon('Edit title block'); clearTimeout(t0); t0 = setTimeout(refresh, 300);
  }));
  if ($('exScale')) $('exScale').addEventListener('change', (e) => {
    if (SCALES.includes(+e.target.value)) state.site.scale = +e.target.value; else delete state.site.scale;
    commit('Change drawing scale'); exportDialog();
  });
  $('exArrow').addEventListener('change', (e) => {
    state.title = state.title || {}; state.title.arrow = e.target.value;
    baseKey = ''; renderBase(); commit('Change north arrow style'); refresh();
    const pv = $('exNPrev'); if (pv) pv.innerHTML = northSymbol(0, 0, 30, northDeg(), arrowStyle());
  });
  if ($('exNorth')) $('exNorth').addEventListener('input', (e) => {
    state.site.north = toNorthDeg(e.target.value);
    baseKey = ''; renderBase(); commitSoon('Change north direction'); clearTimeout(t0); t0 = setTimeout(refresh, 250);
  });
  if ($('titleReset')) $('titleReset').addEventListener('click', () => { if (state.title) for (const k of ['project', 'client', 'company']) delete state.title[k]; commit('Reset title block'); exportDialog(); });
  const first = err && $('dlgBody').querySelector('[aria-invalid="true"]');
  if (first) { first.focus({ preventScroll: true }); dlg.scrollTop = 0; } else if (own && missing.length) $('dlgBody').querySelector(`[data-title="${missing[0]}"]`).focus();
  if (own) $('exBa').addEventListener('click', () => showCompare());
  $('dlgBody').querySelectorAll('[data-fmt]').forEach((b) => b.addEventListener('click', () => {
    const need = own ? TITLE_FIELDS.filter(([k, , , req]) => req && !String(titleInfo()[k]).trim()).map(([, l]) => l.toLowerCase()) : [];
    if (need.length && b.dataset.fmt !== 'json') { exportDialog(`Fill in the ${need.join(', ').replace(/, ([^,]*)$/, ' and $1')} for the title block first.`); return; }
    $('dlgBody').querySelectorAll('.err').forEach((q) => q.remove());   // what it asked for is there now
    doExport(b.dataset.fmt, b);
  }));
}
$('bExport').addEventListener('click', () => exportDialog());

/* ------------------------------------------------------------------ boot */
function renderAll() {
  stateRev++;
  renderClient(); renderProps(); renderViewModes(); renderPlan(); renderSide();
  $('hint').textContent = hintFor(tool);
}
for (const ev of ['change', 'input']) $('viewModes').addEventListener(ev, viewModeEvent);
$('viewModes').addEventListener('click', (e) => { if (e.target.closest('#vmBa')) showCompare(); });
for (const ev of ['change', 'click']) $('cost').addEventListener(ev, costEvent);



/* ------------------------------------------------------------------ projects: new design, my designs, own-yard settings */
function switchTo(st, msg) {
  flush(); autosave(snapshot(), true);
  state = st; sel = []; draft = null; measure = null; checkRun = false; baseKey = '';
  registerCustom(state.customPlants); renderLib();
  $('issues').innerHTML = ''; $('checkBadge').textContent = '';
  hist = [{ s: snapshot(), label: 'Open' }]; hIdx = 0;
  syncMeta(); setTool('select'); renderAll(); fit(); autosave(snapshot(), true);
  if (msg) toast(msg);
}
/* the lot of an open design that was made from a shape: its size and street side are changed with that shape */
const shapedLot = (st) => !!(st && st.lotk && st.lotk.k !== 'rect' && st.lotk.k !== 'own' && lotFits(st));
function siteFields(st) {
  const fixed = shapedLot(st) ? ' disabled' : '';
  st = st || { name: 'My yard', client: '', w: 75, h: 120, street: 'bottom', north: 0, streetName: '' };
  const opt = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('');
  return `<div class="row2">${fld('Project name', `<input id="nfName" value="${esc(st.name)}" maxlength="60">`)}${fld('Client / owner', `<input id="nfClient" value="${esc(st.client)}" maxlength="60" placeholder="Optional">`)}</div>
    <div class="row2">${fld('Lot width (ft)', `<input id="nfW" type="number" min="10" max="2000" step="0.5" value="${n(st.w)}"${fixed}>`)}${fld('Lot depth (ft)', `<input id="nfH" type="number" min="10" max="2000" step="0.5" value="${n(st.h)}"${fixed}>`)}</div>
    <div class="field"><label>North arrow</label><div class="northrow"><span class="muted">North points</span><input id="nfNorth" type="number" min="0" max="359" step="1" value="${toNorthDeg(st.north)}" aria-label="North angle in degrees"><span class="muted">° clockwise from the top of the page</span>${northControl('nf', toNorthDeg(st.north))}</div></div>
    ${fld('Drawing scale', `<select id="nfScale"><option value="">Auto (largest that fits 11×17)</option>${SCALES.map((v) => `<option value="${v}" ${st.scale === v ? 'selected' : ''}>1 in = ${v} ft</option>`).join('')}</select>`)}
    <div class="row2">${fld('Street side', `<select id="nfStreet"${fixed}>${opt(STREETS, st.street)}</select>`)}${fld('Street name', `<input id="nfStreetName" value="${esc(st.streetName || '')}" maxlength="40" placeholder="Optional">`)}</div>
    <label class="check" style="margin:0 0 8px"><input type="checkbox" id="nfWalk" ${st.walk ? 'checked' : ''}> Public sidewalk along the street</label>`;
}
function readSiteFields() {
  const w = parseFloat($('nfW').value), h = parseFloat($('nfH').value);
  if (!$('nfW').disabled && !(w >= 10 && w <= 2000 && h >= 10 && h <= 2000)) throw new Error('Enter a lot width and depth between 10 and 2,000 ft.');
  return { kind: 'custom', name: $('nfName').value.trim().slice(0, 60) || 'My yard', client: $('nfClient').value.trim().slice(0, 60), w, h, street: $('nfStreet').value, north: toNorthDeg($('nfNorth').value), scale: SCALES.includes(+$('nfScale').value) ? +$('nfScale').value : undefined, streetName: $('nfStreetName').value.trim().slice(0, 40), ...($('nfWalk').checked ? { walk: true } : {}) };
}
/* starting checklists for the kinds of site a design can be for (the list stays fully editable) */
const BRIEFS = {
  home: { name: 'A home landscape', note: 'A yard around a house. You write the client checklist yourself.', wants: [] },
  teach: { name: 'A teaching / demonstration garden', site: 'Demonstration garden', note: 'A garden that shows practices to visitors or a class. Starts with a checklist you can edit.', wants: ['Demonstration plots that each show one practice', 'Wide, firm paths a group can walk (5 ft or more)', 'A gathering spot or outdoor classroom', 'Signs and numbered tour stations', 'Raised beds, with at least one at waist height', 'Compost area', 'Water within a hose length of every bed', 'A pollinator planting', 'Tool storage'] },
  veg: { name: 'A vegetable production garden', site: 'Production garden', note: 'A garden grown for harvest. The schedule estimates plant counts and yield.', wants: ['Full sun for the crop beds (8 hours)', 'Row plots or beds with paths between them', 'Cool-season and warm-season crops', 'Trellis for vining crops', 'Water source and irrigation', 'Compost bins', 'Season extension: hoop house or cold frame', 'Wash and pack or potting area', 'Fence to keep deer and rabbits out'] },
  pollinator: { name: 'A pollinator garden', site: 'Pollinator garden', note: 'Habitat for bees and butterflies. The design check looks for bloom in spring, summer and fall.', wants: ['Something in bloom spring, summer and fall', 'Native plants in drifts of three or more', 'Milkweed for monarch caterpillars', 'Other caterpillar host plants', 'A shallow water or puddling spot', 'Nesting places: bare ground, stems, a bee house', 'Shelter from wind', 'A sign explaining the planting'] },
  community: { name: 'A community or school garden', site: 'Community garden', note: 'Shared plots for many gardeners.', wants: ['Individual plots of the same size', 'A shared tool shed', 'Compost bins', 'Water spigots within reach of every plot', 'An accessible raised bed', 'Seating and shade', 'A fence and gate', 'A sign at the entrance'] },
};
function showNew(err) {
  openDialog(`<h3>New design</h3>${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}
    <p class="muted">Your current design is kept in this browser. Find it again under File → My designs.</p>
    <div class="fmt newpick"><button type="button" class="btn" data-new="scott">Scott Residence lab<small>The AGPS 1024 project on the real base plan</small></button>
      <button type="button" class="btn" data-new="pro">Professional project<small>For a client: any lot shape, any house shape</small></button>
      <button type="button" class="btn" data-new="custom">My own yard or garden<small>A home lot, a teaching or production garden</small></button></div>
    <div id="newForm" hidden>${fld('What are you designing?', `<select id="nfKind">${Object.entries(BRIEFS).map(([k, b]) => `<option value="${k}">${b.name}</option>`).join('')}</select>`)}<p class="muted" id="nfKindNote" style="margin:-4px 0 8px">${BRIEFS.home.note}</p>${siteFields()}
      <p class="muted" style="margin:0 0 8px">Want other lot and house shapes, or a ready-made layout to start from? <button type="button" class="btn" id="nfShapes">Open the full setup…</button></p>
      <label class="check" style="margin:2px 0 8px"><input type="checkbox" id="nfHouse" checked> Start with a house outline (you can reshape it, or draw more buildings with the Building tool)</label>
      <div class="row2" id="nfHouseBox">${fld('House width along the street (ft)', '<input id="nfHW" type="number" min="5" max="500" value="40">')}${fld('House depth (ft)', '<input id="nfHD" type="number" min="5" max="500" value="30">')}
        ${fld('Setback from the street (ft)', '<input id="nfHS" type="number" min="0" max="1000" value="25">')}${fld('From the side lot line (ft)', '<input id="nfHX" type="number" min="0" max="1000" value="15">')}</div>
      <label class="check" style="margin:2px 0 8px"><input type="checkbox" id="nfFence"> Fence the property line (not the street side) with a
        <select id="nfFenceStyle" style="height:24px;margin-left:4px;background:var(--well);color:var(--text);border:1px solid var(--line-2);border-radius:2px">${Object.entries(FENCE_STYLES).map(([k, z]) => `<option value="${k}">${z.replace(' fence', '').toLowerCase()}</option>`).join('')}</select> fence</label>
      ${fld('Photo or plat to trace (optional)', '<input id="nfImg" type="file" accept="image/png,image/jpeg,image/webp" style="height:auto;padding:5px">')}
      <p class="muted">A screenshot of your yard from Google Maps or a copy of your property survey works well. You set its scale after it loads.</p>
      <div class="btnrow"><button type="button" class="btn gold" id="nfCreate">Create design</button><button type="button" class="btn" data-close>Cancel</button></div></div>`);
  $('dlgBody').querySelector('[data-new="scott"]').addEventListener('click', () => {
    const st = blankState(); st.meta = Object.assign({}, state.meta); st.customPlants = clone(state.customPlants || []);
    closeDialog(); switchTo(st, 'New Scott Residence design');
  });
  $('dlgBody').querySelector('[data-new="pro"]').addEventListener('click', () => showProject());
  $('dlgBody').querySelector('[data-new="custom"]').addEventListener('click', (e) => { $('newForm').hidden = false; $('dlgBody').querySelectorAll('[data-new]').forEach((b) => b.classList.toggle('gold', b === e.currentTarget)); $('nfName').focus(); $('nfName').select(); });
  $('nfShapes').addEventListener('click', () => {
    const typed = dlgTyped, v = (id) => $(id).value, num = (id, d) => (parseFloat(v(id)) > 0 ? parseFloat(v(id)) : d), side = v('nfStreet') === 'left' || v('nfStreet') === 'right', w = num('nfW', 75), h = num('nfH', 120), house = $('nfHouse').checked;
    const own = (id, was) => (house && v(id) !== was && parseFloat(v(id)) >= 0 ? parseFloat(v(id)) : null), sx = own('nfHX', '15');   // where the house stands, if that was changed; the setup counts from the left seen from the street
    showProject({ own: true, fields: { step: 1, kind: v('nfKind'), name: v('nfName') === 'My yard' ? '' : v('nfName'), client: v('nfClient'), lot: lotPlan({ k: 'rect', w: side ? h : w, d: side ? w : h }), street: v('nfStreet'), streetName: v('nfStreetName'), walk: $('nfWalk').checked, north: v('nfNorth'), hk: house ? 'rect' : 'none', house: housePlan({ k: 'rect', w: num('nfHW', 40), d: num('nfHD', 30) }), setback: own('nfHS', '25'), side: sx === null || !/top|right/.test(v('nfStreet')) ? sx : Math.max(0, (side ? h : w) - sx - num('nfHW', 40)), garage: 'none', fence: $('nfFence').checked ? 'all' : '', fstyle: v('nfFenceStyle'), file: ($('nfImg').files && $('nfImg').files[0]) || null } });
    dlgTyped = typed;   // the setup holds what was entered here
  });
  $('nfHouse').addEventListener('change', (e) => { $('nfHouseBox').hidden = !e.target.checked; });
  $('nfKind').addEventListener('change', (e) => { const b = BRIEFS[e.target.value]; $('nfKindNote').textContent = b.note; $('nfHouse').checked = e.target.value === 'home'; $('nfHouseBox').hidden = !$('nfHouse').checked; if (b.site && /^(My yard|.* garden)?$/.test($('nfName').value.trim())) $('nfName').value = b.site; });
  $('nfCreate').addEventListener('click', () => {
    let site;
    try { site = readSiteFields(); } catch (e) { toast(e.message); return; }
    const st = blankState(); st.meta = Object.assign({}, state.meta); st.site = site; st.wants = (BRIEFS[$('nfKind').value] || BRIEFS.home).wants.map((t) => ({ t, d: false })); st.customPlants = clone(state.customPlants || []);
    if ($('nfHouse').checked) {
      const hw = +$('nfHW').value || 40, hd = +$('nfHD').value || 30, sb = +$('nfHS').value || 0, sx = +$('nfHX').value || 0;
      const box = { bottom: [sx, site.h - sb - hd, sx + hw, site.h - sb], top: [sx, sb, sx + hw, sb + hd], left: [sb, sx, sb + hd, sx + hw], right: [site.w - sb - hd, sx, site.w - sb, sx + hw], none: [sx, sb, sx + hw, sb + hd] }[site.street];
      const [x1, y1, x2, y2] = box.map(r1), P = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], e = { bottom: 2, top: 0, left: 3, right: 1, none: 2 }[site.street];
      st.items.push({ id: uid(), type: 'building', pts: P, smooth: false, label: 'HOUSE', plan: housePlan({ k: 'rect', w: x2 - x1, d: y2 - y1 }), doors: [{ k: 'door', e, t: 0.5, w: 3 }] });
    }
    if ($('nfFence').checked) {
      const fs = $('nfFenceStyle').value;
      for (const run of lotRuns(site, [[0, 0], [site.w, 0], [site.w, site.h], [0, site.h]])) st.items.push({ id: uid(), type: 'fence', pts: run.map((p) => [r1(p[0]), r1(p[1])]), style: fs, height: FENCE_HEIGHT[fs] });
    }
    const file = $('nfImg').files && $('nfImg').files[0];
    closeDialog(); switchTo(st, `New design: ${site.name}`);
    if (file) loadImageFile(file);
  });
}
function showSiteSettings() {
  if (isScott()) return;
  openDialog(`<h3>Lot and project settings</h3>${siteFields(state.site)}${shapedLot(state.site) ? `<p class="muted" style="margin:0 0 8px">Lot shape: ${LOTS[state.site.lotk.k].name.toLowerCase()}. Use “Change the lot shape” for its sizes and street side.</p>` : ''}<div class="btnrow" style="margin-bottom:6px"><button type="button" class="btn" id="nfLot">Change the lot shape…</button><button type="button" class="btn" id="nfShape">Drag the corners…</button><button type="button" class="btn" id="nfDraw">Draw a new property line…</button></div><div class="btnrow"><button type="button" class="btn gold" id="nfSave" autofocus>Save settings</button><button type="button" class="btn" data-close>Cancel</button></div>`);
  const then = (go) => () => { if (dlgTyped) { $('nfSave').click(); if (dlg.open) return; } go(); };   // what was entered here is saved first
  $('nfShape').addEventListener('click', then(() => editLot()));
  $('nfLot').addEventListener('click', then(() => showProject({ edit: true })));
  $('nfDraw').addEventListener('click', then(() => drawLot()));
  $('nfSave').addEventListener('click', () => {
    let site;
    try { site = readSiteFields(); } catch (e) { toast(e.message); return; }
    const was = state.site;
    if (was.img) site.img = was.img;
    for (const k of ['pro', 'cul', 'lotk']) if (was[k] !== undefined) site[k] = was[k];
    if (OUTWARD[was.street2] && OUTWARD[site.street] && Math.abs(OUTWARD[was.street2][0]) !== Math.abs(OUTWARD[site.street][0])) { site.street2 = was.street2; if (was.streetName2) site.streetName2 = was.streetName2; }
    if (site.lotk && site.lotk.k === 'rect') { const side = site.street === 'left' || site.street === 'right'; site.lotk = lotPlan({ k: 'rect', w: side ? site.h : site.w, d: side ? site.w : site.h }); }
    if (state.site.lotPts) { const L = lot(), fx = site.w / (L.x2 || 1), fy = site.h / (L.y2 || 1); site.lotPts = state.site.lotPts.map((q) => [r1(q[0] * fx), r1(q[1] * fy)]); }
    state.site = site; closeDialog(); baseKey = ''; renderPlan(); fit(); commit('Change lot settings');
  });
}
function showMine() {
  flushProj();
  const idx = readIndex(), rows = Object.entries(idx).sort((a, b) => b[1].t - a[1].t);
  const when = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  openDialog(`<h3>My designs</h3><p class="muted">Designs are kept in this browser on this computer. Use Save to keep a file you can move to another computer.</p>
    <table>${rows.map(([id, r]) => `<tr><td><b>${esc(r.name)}</b>${id === state.pid ? ' <span class="muted">(open now)</span>' : ''}<br><span class="muted">${r.kind === 'scott' ? 'Scott Residence lab' : r.kind === 'pro' ? 'Client project' : 'Own yard'} · ${r.n} item${r.n === 1 ? '' : 's'} · ${when(r.t)}</span></td>
      <td style="text-align:right;white-space:nowrap">${id === state.pid ? '' : `<button type="button" class="btn" data-open="${esc(id)}">Open</button> <button type="button" class="btn danger" data-del="${esc(id)}">Delete</button>`}</td></tr>`).join('')}</table>
    <div class="btnrow"><button type="button" class="btn gold" id="mineNew">New design…</button><button type="button" class="btn" data-close autofocus>Close</button></div>`);
  $('mineNew').addEventListener('click', () => showNew());
  $('dlgBody').querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    let st;
    try { st = cleanState(JSON.parse(localStorage.getItem(PROJ_KEY(b.dataset.open)))); st.pid = b.dataset.open; } catch (e) { toast("That design couldn't be read."); return; }
    closeDialog(); switchTo(st, `Opened ${projNameOf(st)}`);
  }));
  $('dlgBody').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Really delete?'; return; }
    try { localStorage.removeItem(PROJ_KEY(b.dataset.del)); const i2 = readIndex(); delete i2[b.dataset.del]; localStorage.setItem(INDEX_KEY, JSON.stringify(i2)); } catch (e) { /* ignore */ }
    showMine();
  }));
}
const projNameOf = (st) => (st.site ? st.site.name : 'Scott Residence');

/* ------------------------------------------------------------------ trace image */
function pickImage() {
  if (isScott()) return;
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp';
  inp.addEventListener('change', () => { if (inp.files && inp.files[0]) loadImageFile(inp.files[0]); });
  inp.click();
}
function loadImageFile(file) {
  if (!/^image\//.test(file.type)) { toast('Choose a PNG or JPG image'); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const max = 1800, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const L = lot();
    state.site.img = { src: c.toDataURL('image/jpeg', 0.82), x: 0, y: 0, w: L.w, h: r1(L.w * c.height / c.width), op: 0.6 };
    view.img = true; $('tImg').checked = true;
    baseKey = ''; renderPlan(); renderProps(); commit('Import trace image');
    openDialog(`<h3>Set the image scale</h3><p>The image is placed across your lot, but not at true scale yet.</p>
      <ol><li>Click <b>Set scale</b>.</li><li>Drag along something in the image whose length you know: a lot line from your survey, or a house wall you measured.</li><li>Type its real length in feet.</li></ol>
      <p class="muted">Then drag the X and Y boxes under Properties to line the image up with your lot. Turn the image off in the Show tab before you export, if you like.</p>
      <div class="btnrow"><button type="button" class="btn gold" id="goScale" autofocus>Set scale</button><button type="button" class="btn" data-close>Later</button></div>`);
    $('goScale').addEventListener('click', () => { closeDialog(); select(null); setTool('imgscale'); });
    if (jobs.length) $('dlgBody').querySelector('[data-close]').addEventListener('click', () => setTimeout(nextJob, 0));
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("That image couldn't be opened"); };
  img.src = url;
}
function askScale() {
  const { a, b } = measure, dd = dist(a, b);
  if (dd < 0.5) { toast('Drag a longer line'); return; }
  openDialog(`<h3>How long is that line?</h3><p>The line you drew is ${dd.toFixed(1)} ft on the plan right now.</p>
    ${fld('Real length (ft)', `<input id="scaleLen" type="number" min="0.5" step="0.1" value="${n(dd)}" autofocus>`)}
    <div class="btnrow"><button type="button" class="btn gold" id="scaleOk">Apply</button><button type="button" class="btn" data-close>Cancel</button></div>`);
  $('scaleLen').select();
  const apply = () => {
    const L = parseFloat($('scaleLen').value), im = state.site.img;
    if (!(L > 0) || !im) return;
    const f = L / dd;
    im.x = r1(a[0] + (im.x - a[0]) * f); im.y = r1(a[1] + (im.y - a[1]) * f); im.w = r1(im.w * f); im.h = r1(im.h * f);
    closeDialog(); measure = null; setTool('select'); baseKey = ''; renderPlan(); renderProps(); commit('Set image scale');
    if (jobs.length) nextJob(); else toast('Image scaled. Line it up with the X and Y boxes under Properties.');
  };
  $('scaleOk').addEventListener('click', apply);
  $('scaleLen').addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
}
function imageCard() {
  const im = !isScott() && state.site.img;
  if (!im) return isScott() ? '' : `<div class="spcard" style="margin-top:12px;display:block"><b>Trace image</b><p class="muted" style="margin:4px 0 8px">Trace the yard from a Google Maps screenshot or a property survey.</p><button type="button" class="btn" data-img-act="add">Import image…</button></div>`;
  return `<div class="spcard" style="margin-top:12px;display:block"><b>Trace image</b>
    <div class="field" style="margin-top:6px"><label>Opacity</label><input type="range" data-img="op" min="0.1" max="1" step="0.05" value="${im.op}" aria-label="Image opacity" style="height:auto;padding:0"></div>
    <div class="row3">${fld('X ft', `<input type="number" data-img="x" step="0.5" value="${n(im.x)}">`)}${fld('Y ft', `<input type="number" data-img="y" step="0.5" value="${n(im.y)}">`)}${fld('Width ft', `<input type="number" data-img="w" min="1" step="0.5" value="${n(im.w)}">`)}</div>
    <div class="btnrow"><button type="button" class="btn" data-img-act="scale">Set scale…</button><button type="button" class="btn" data-img-act="replace">Replace…</button><button type="button" class="btn danger" data-img-act="remove">Remove</button></div></div>`;
}
$('props').addEventListener('input', (e) => {
  const f = e.target.dataset.img, im = !isScott() && state.site.img;
  if (!f || !im) return;
  const v = parseFloat(e.target.value);
  if (!Number.isFinite(v)) return;
  if (f === 'op') im.op = clamp(v, 0.1, 1);
  if (f === 'x') im.x = v;
  if (f === 'y') im.y = v;
  if (f === 'w' && v >= 1) { im.h = r1(im.h * v / im.w); im.w = v; }
  baseKey = ''; renderBase(); commitSoon('Adjust trace image');
});
$('props').addEventListener('click', (e) => {
  const b = e.target.closest('[data-img-act]');
  if (!b) return;
  const act = b.dataset.imgAct;
  if (act === 'starter') showStarters();
  if (act === 'add' || act === 'replace') pickImage();
  if (act === 'scale') setTool('imgscale');
  if (act === 'remove') { delete state.site.img; baseKey = ''; renderPlan(); renderProps(); commit('Remove trace image'); }
});
$('bNew').addEventListener('click', () => showNew());



/* a fence along every lot line except the street sides; it can be reshaped afterward */
function fenceLot(style) {
  const scott = isScott();
  const runs = scott ? [[[0, 107], [0, 0], [82, 0], [82, 107]]] : lotRuns(state.site, lotPoly());
  const its = runs.map((pts) => addItem(Object.assign({ id: uid(), type: 'fence', pts: pts.map((p) => [r1(p[0]), r1(p[1])]) }, lastFence, style ? { style, height: FENCE_HEIGHT[style] } : {})));
  if (!view.design) { view.design = true; $('tDesign').checked = true; }
  sel = its.map((it) => it.id);
  setTool('select'); renderPlan(); renderProps(); showTab('pProps'); commit('Fence the property line');
  toast('Fence added along the property line. Pick its style under Properties.');
}

/* ------------------------------------------------------------------ mixed beds and freeform conversion */
function mixOf(it) { return bedMix(it).map((m) => ({ sp: m.sp.id, w: Math.round(m.w * 100) })); }
/* keep shares adding up to 100%: the share at index keep stays, the others scale to fill the rest */
function balance(mix, keep) {
  if (mix.length < 2) { mix.forEach((m) => { m.w = 100; }); return mix; }
  const fixed = keep === undefined ? 0 : clamp(Math.round(mix[keep].w), 1, 100 - (mix.length - 1));
  const others = mix.map((m, i) => i).filter((i) => i !== keep);
  const rest = 100 - fixed, sum = others.reduce((a, i) => a + Math.max(1, mix[i].w), 0) || 1;
  let left = rest;
  others.forEach((i, k) => { const v = k === others.length - 1 ? left : Math.max(1, Math.round(Math.max(1, mix[i].w) * rest / sum)); mix[i].w = Math.max(1, v); left -= mix[i].w; });
  if (keep !== undefined) mix[keep].w = fixed;
  return mix;
}
function setMix(it, mix) {
  mix = mix.filter((m) => PLANT_BY_ID[m.sp]);
  if (mix.length > 1) { it.mix = mix; it.sp = mix[0].sp; }
  else { delete it.mix; if (mix.length) it.sp = mix[0].sp; else if (it.type === 'bedShape') delete it.sp; }
}
function mixAdd() {
  const it = single();
  if (!it || it.locked) return;
  const mix = mixOf(it), have = new Set(mix.map((m) => m.sp));
  const pick = ['ecpu', 'ruhi', 'hesd', 'limu', 'caro', 'peat', 'cove', 'phpa'].find((id) => !have.has(id)) || PLANTS.find((p) => ['perennial', 'annual', 'groundcover'].includes(p.t) && !have.has(p.id)).id;
  mix.push({ sp: pick, w: mix.length ? Math.round(100 / (mix.length + 1)) : 100 });
  balance(mix, mix.length - 1); setMix(it, mix); renderItems([it.id]); renderProps(); commit('Add plant to bed');
  const s2 = $('props').querySelector(`[data-mix="${mix.length - 1}"]`); if (s2) s2.focus();
}
const FREEFORM = { perennial: 'bedShape', annual: 'bedShape', groundcover: 'bedShape', lawn: 'lawnShape', patio: 'paveShape' };
function makeFreeform() {
  const it = single();
  if (!it || it.locked || !FREEFORM[it.type]) return;
  const out = isBedType(it.type) ? bedOutlinePts(it) : (it.type === 'lawn'
    ? (() => { const rx = it.w / 2, ry = it.h / 2, r = Math.min(3, it.w / 4, it.h / 4); return { pts: [[-rx + r, -ry], [rx - r, -ry], [rx, -ry + r], [rx, ry - r], [rx - r, ry], [-rx + r, ry], [-rx, ry - r], [-rx, -ry + r]], smooth: false }; })()
    : { pts: [[-it.w / 2, -it.h / 2], [it.w / 2, -it.h / 2], [it.w / 2, it.h / 2], [-it.w / 2, it.h / 2]], smooth: false });
  const nu = { id: it.id, type: FREEFORM[it.type], pts: out.pts.map((p) => toWorldPt(it, p).map(r1)), smooth: out.smooth };
  for (const k of ['sp', 'mix', 'label', 'finish', 'locked', 'edge']) if (it[k] !== undefined) nu[k] = clone(it[k]);
  if (nu.type === 'paveShape' && !nu.finish) nu.finish = 'stone';
  state.items[state.items.indexOf(it)] = nu;
  renderPlan(); renderProps(); commit('Make freeform');
  toast('Now drag the white corner dots to reshape it. Drag a blue dot to add a corner.');
}

/* ------------------------------------------------------------------ your own plants (saved with the design) */
const PLANT_FORMS = { dtree: 'maple', etree: 'column', bshrub: 'shrub', dshrub: 'shrub' };
function cleanCustomPlants(list) {
  if (!Array.isArray(list)) return [];
  const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const str = (v, n2) => (typeof v === 'string' ? v.trim().slice(0, n2) : '');
  return list.slice(0, 60).filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && /^u[\w-]{1,40}$/.test(c.id) && str(c.cn, 60) && CATS.some((k) => k[0] === c.t && c.t !== 'turf')).map((c) => {
    const sun = typeof c.sun === 'string' ? c.sun.split('/').filter((x) => SUN_NAMES[x]).join('/') : '';
    const num = (v, a, b, d) => { const x = parseFloat(v); return Number.isFinite(x) ? clamp(x, a, b) : d; };
    const out = { id: c.id, t: c.t, cn: str(c.cn, 60), bn: str(c.bn, 80), w: num(c.w, 0.25, 120, 3), h: num(c.h, 0.1, 200, 3), sun: sun || 'F', z: str(c.z, 20), c: hex(c.c, '#5E8C3E'), note: str(c.note, 200) };
    const fl = hex(c.fl, ''); if (fl) out.fl = fl;
    if (['perennial', 'annual', 'groundcover'].includes(c.t)) out.spc = num(c.spc, 0.25, 10, 1.5);
    return out;
  });
}
function registerCustom(list) {
  for (let i = PLANTS.length - 1; i >= 0; i--) if (PLANTS[i].custom) { delete PLANT_BY_ID[PLANTS[i].id]; delete PLANT_CODE[PLANTS[i].id]; PLANTS.splice(i, 1); }
  const used = new Set(Object.values(PLANT_CODE));
  for (const c0 of list || []) {
    const c = Object.assign({}, c0, { custom: true, f: c0.f || PLANT_FORMS[c0.t] });
    PLANTS.push(c); PLANT_BY_ID[c.id] = c;
    const words = (c.bn || c.cn).replace(/[×'"]/g, '').split(/\s+/).filter(Boolean);
    let code = ((words[0] || 'X')[0] + ((words[1] || words[0] || 'X')[words[1] ? 0 : 1] || 'X')).toUpperCase(), k = 2;
    while (used.has(code)) code = ((words[0] || 'X')[0] + (words[1] || words[0] || 'X').slice(0, k++)).toUpperCase() + (k > 6 ? k : '');
    used.add(code); PLANT_CODE[c.id] = code;
  }
}
function showPlantForm(editId) {
  const cur = editId ? (state.customPlants || []).find((c) => c.id === editId) : null;
  const c = cur || { t: libCat !== 'all' && libCat !== 'turf' ? libCat : 'perennial', cn: '', bn: '', w: 2, h: 2, sun: 'F', z: '', c: '#5E8C3E', fl: '#D9558F', spc: 1.5, note: '' };
  const types = CATS.filter((k) => k[0] !== 'turf');
  openDialog(`<h3>${cur ? 'Edit your plant' : 'Add your own plant'}</h3>
    <p class="muted">Add a plant that isn't in the library. It is saved with this design, shows up in the library marked YOURS, and is listed in the plant schedule.</p>
    <div class="row2">${fld('Common name', `<input id="cpCn" value="${esc(c.cn)}" maxlength="60" placeholder="e.g. Coral bells" autofocus>`)}${fld('Botanical name', `<input id="cpBn" value="${esc(c.bn)}" maxlength="80" placeholder="e.g. Heuchera villosa">`)}</div>
    <div class="row2">${fld('Type', `<select id="cpT">${types.map(([k, l]) => `<option value="${k}" ${c.t === k ? 'selected' : ''}>${l.replace(/s$/, '').replace(/ses$/, 's')}</option>`).join('')}</select>`)}${fld('Hardiness zones', `<input id="cpZ" value="${esc(c.z)}" maxlength="20" placeholder="e.g. 4–9">`)}</div>
    <div class="row3">${fld('Mature spread (ft)', `<input id="cpW" type="number" min="0.25" max="120" step="0.25" value="${c.w}">`)}${fld('Mature height (ft)', `<input id="cpH" type="number" min="0.1" max="200" step="0.25" value="${c.h}">`)}${fld('Spacing in beds (ft)', `<input id="cpSpc" type="number" min="0.25" max="10" step="0.25" value="${c.spc || 1.5}">`)}</div>
    <div class="field"><label>Light</label><div class="sunpick">${Object.entries(SUN_NAMES).map(([k, l]) => `<label><input type="checkbox" data-cpsun="${k}" ${c.sun.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></div>
    <div class="row3">${fld('Leaf color', `<input id="cpC" type="color" value="${c.c}">`)}${fld('Flower or berry color', `<input id="cpFl" type="color" value="${c.fl || '#D9558F'}">`)}<div class="field"><label>&nbsp;</label><label class="check"><input type="checkbox" id="cpNoFl" ${cur && !c.fl ? 'checked' : ''}> No flowers</label></div></div>
    ${fld('Note (why you chose it)', `<input id="cpNote" value="${esc(c.note)}" maxlength="200" placeholder="e.g. Shade-tolerant color under the maple">`)}
    <div class="btnrow"><button type="button" class="btn gold" id="cpSave">${cur ? 'Save changes' : 'Add plant'}</button><button type="button" class="btn" data-close>Cancel</button></div>`);
  $('cpSave').addEventListener('click', () => {
    const cn = $('cpCn').value.trim();
    if (!cn) { toast('Give the plant a common name'); $('cpCn').focus(); return; }
    const sun = [...$('dlgBody').querySelectorAll('[data-cpsun]')].filter((x) => x.checked).map((x) => x.dataset.cpsun).join('/');
    if (!sun) { toast('Tick at least one kind of light'); return; }
    const raw = { id: cur ? cur.id : 'u' + uid(), t: $('cpT').value, cn, bn: $('cpBn').value, w: $('cpW').value, h: $('cpH').value, sun, z: $('cpZ').value, c: $('cpC').value, fl: $('cpNoFl').checked ? '' : $('cpFl').value, spc: $('cpSpc').value, note: $('cpNote').value };
    const [plant] = cleanCustomPlants([raw]);
    if (!plant) { toast("That plant couldn't be saved"); return; }
    state.customPlants = (state.customPlants || []).filter((x) => x.id !== plant.id).concat(plant);
    registerCustom(state.customPlants);
    closeDialog();
    if (cur) { state.items.forEach((it) => { if (it.sp === plant.id && T[it.type].kind === 'circle' && T[it.type].plant) it.r = Math.max(0.5, plant.w / 2); }); }
    libSp = plant.id; libCat = 'all'; libQ = ''; $('libSearch').value = '';
    renderLib(); renderPlan(); renderProps(); commit(cur ? 'Edit your plant' : 'Add your own plant');
    const lb = $('libList').querySelector(`[data-sp="${plant.id}"]`); if (lb) lb.scrollIntoView({ block: 'nearest' });
    toast(cur ? 'Plant updated' : `${plant.cn} added to the library. Click it, then click the plan to place it.`);
  });
}
function deleteCustomPlant(id) {
  const n2 = state.items.filter((it) => it.sp === id || (it.mix || []).some((m) => m.sp === id)).length;
  if (n2) { toast(`Remove it from the plan first: it is used ${n2} time${n2 > 1 ? 's' : ''}`); return; }
  state.customPlants = (state.customPlants || []).filter((c) => c.id !== id);
  registerCustom(state.customPlants);
  if (libSp === id) libSp = SP_DEFAULT.dtree;
  renderLib(); commit('Delete your plant'); toast('Plant deleted');
}

/* ------------------------------------------------------------------ options bar: shape choices for beds, lawns and paving */
const SHAPE_ICO = {
  oval: '<ellipse cx="12" cy="12" rx="9" ry="6"/>', rect: '<rect x="3" y="6" width="18" height="12"/>', round: '<rect x="3" y="6" width="18" height="12" rx="4"/>',
  draw: '<path d="M4 16c2-6 5-9 9-9 4 0 7 3 7 6s-3 5-7 5c-3 0-4 2-9-2z"/><circle cx="4" cy="16" r="1.4"/><circle cx="13" cy="7" r="1.4"/><circle cx="20" cy="13" r="1.4"/>',
  curved: '<path d="M4 17C4 7 20 7 20 17"/>', straight: '<path d="M4 17 9 7h6l5 10"/>', free: '<path d="M5 18 4 8l7-3 9 4-2 9z"/><circle cx="5" cy="18" r="1.4"/><circle cx="4" cy="8" r="1.4"/><circle cx="11" cy="5" r="1.4"/><circle cx="20" cy="9" r="1.4"/><circle cx="18" cy="18" r="1.4"/>',
};
const segBtn = (k, label, on, data) => `<button type="button" ${data}="${k}" aria-pressed="${on}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${SHAPE_ICO[k]}</svg><span>${label}</span></button>`;
const SURF_TYPES = { patio: FINISHES, paveShape: FINISHES, path: PATH_FINISHES };
const swatch = (f) => `<svg viewBox="0 0 6 6" aria-hidden="true" class="sw6"><rect width="6" height="6" fill="${f === 'mulch' ? 'url(#ld-mulch)' : `url(#ld-${f})`}"/></svg>`;
function surfaceChips(cur, data) {
  return `<span class="optlabel">Surface</span><div class="seg shapeseg">${Object.entries(SURF_TYPES[data.type]).map(([k, l]) => `<button type="button" ${data.attr}="${k}" aria-pressed="${cur === k}" title="${l}">${swatch(k)}<span>${l.replace('Concrete pavers', 'Pavers')}</span></button>`).join('')}</div>`;
}
const WALL_HEIGHTS = [1, 1.5, 2, 2.5, 3, 4, 5, 6];
const WALL_NOTE = { block: 'Interlocking concrete block: holds back soil on a slope; cap units on top.', stone: 'Dry-stacked fieldstone: a natural low wall to define an area or edge a bed.', seat: 'Stone wall with a flat cap, about 18 in. tall: extra seating around a patio or fire pit.', brick: 'Brick with a rowlock cap: formal, matches a brick house.', timber: 'Landscape timbers: a simple low retaining wall for a slope or raised area.' };
function setWallStyle(it, v) { it.style = WALL_STYLES[v] ? v : 'seat'; it.height = WALL_HEIGHT[it.style]; it.width = WALL_W[it.style]; toolPreset.wall = { style: it.style, height: it.height, width: it.width }; }
const lightBulbs = (it) => Math.max(1, Math.floor(polyLen(wallLine(it)) / (it.style === 'fairy' ? 0.5 : 2)));
const curveSeg = (on, attr) => `<span class="optlabel">Run</span><div class="seg shapeseg">${segBtn('curved', 'Curved', on, attr)}${segBtn('straight', 'Straight', !on, attr)}</div>`;
function wallChips(cur, height, attr) {
  return `<span class="optlabel">Wall</span><div class="seg shapeseg">${Object.entries(WALL_STYLES).map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}" title="${l}"><span>${{ block: 'Retaining', stone: 'Fieldstone', seat: 'Seat wall', brick: 'Brick', timber: 'Timber' }[k]}</span></button>`).join('')}</div>` +
    `<select class="edgesel" data-wheight aria-label="Wall height">${WALL_HEIGHTS.map((v) => `<option value="${v}" ${height === v ? 'selected' : ''}>${ftIn(v)} tall</option>`).join('')}</select>`;
}
function lightChips(cur, attr) { return `<span class="optlabel">Lights</span><div class="seg shapeseg">${Object.entries(LIGHT_STYLES).map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}" title="${l}"><span>${k === 'fairy' ? 'Fairy' : 'Bistro'}</span></button>`).join('')}</div>`; }
function fenceChips(cur, height, attr) {
  return `<span class="optlabel">Fence</span><div class="seg shapeseg">${Object.entries(FENCE_STYLES).map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}" title="${l}"><span>${l.replace(' fence', '').replace('Metal (wrought iron)', 'Metal').replace('Wood privacy', 'Privacy').replace('White picket', 'Picket')}</span></button>`).join('')}</div>` +
    `<select class="edgesel" data-fheight aria-label="Fence height">${[3, 4, 5, 6, 8].map((v) => `<option value="${v}" ${height === v ? 'selected' : ''}>${v} ft tall</option>`).join('')}</select>`;
}
function renderOptCtx() {
  const box = $('optCtx');
  if (!box || waits(box, renderOptCtx)) return;
  const one = single();
  let h = '';
  if (tool === 'select' && ((one && one.bg) || !sel.length)) {
    h = `<span class="optlabel">Yard background</span>${bgPicker('data-bgpick')}`;
  } else if (one && !one.locked && SURF_TYPES[one.type] && tool === 'select') {
    h = surfaceChips(one.finish || T[one.type].d.finish, { type: one.type, attr: 'data-setfinish' }) + (FREEFORM[one.type] ? `<div class="seg shapeseg">${segBtn('free', 'Freeform', false, 'data-freeform')}</div>` : '');
  } else if (one && !one.locked && one.type === 'fence' && tool === 'select') {
    h = fenceChips(one.style || 'privacy', one.height || 6, 'data-setfence');
  } else if (tool === 'lotedit') {
    h = `<div class="seg shapeseg"><button type="button" data-lotdone><span>Done</span></button><button type="button" data-lotrect><span>Back to a rectangle</span></button></div><span class="optnote">${lotPoly().length} corners · ${Math.round(polyArea(lotPoly())).toLocaleString()} sq ft</span>`;
  } else if (SURF_TYPES[tool]) {
    h = surfaceChips((toolPreset[tool] && toolPreset[tool].finish) || T[tool].d.finish, { type: tool, attr: 'data-preffinish' }) +
      (drawSmooth[tool] !== undefined ? `<span class="optlabel">Edges</span><div class="seg shapeseg">${segBtn('curved', 'Curved', drawSmooth[tool], 'data-drawsmooth')}${segBtn('straight', 'Straight', !drawSmooth[tool], 'data-drawsmooth')}</div>` : '');
  } else if (one && !one.locked && one.type === 'shed' && tool === 'select') {
    h = `<span class="optlabel">Shed</span><div class="seg shapeseg">${Object.entries(SHED_STYLES).map(([k, l]) => `<button type="button" data-setshed="${k}" aria-pressed="${(one.style || 'gable') === k}" title="${l}"><span>${{ gable: 'Gable', barn: 'Barn', lean: 'Lean-to', green: 'Greenhouse' }[k]}</span></button>`).join('')}</div>` +
      (one.style === 'green' ? '' : `<select class="edgesel" data-shedroof aria-label="Roof">${Object.entries(SHED_ROOFS).map(([k, l]) => `<option value="${k}" ${(one.roof || 'shingle') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
  } else if (one && !one.locked && one.type === 'stairs' && tool === 'select') {
    h = `<span class="optlabel">Steps</span><div class="seg shapeseg">${Object.entries(STAIR_STYLES).map(([k, l]) => `<button type="button" data-setstairs="${k}" aria-pressed="${(one.style || 'stone') === k}" title="${l}"><span>${{ stone: 'Stone', concrete: 'Concrete', brick: 'Brick', wood: 'Wood', timber: 'Timber' }[k]}</span></button>`).join('')}</div><span class="optnote">${stairSteps(one)} steps · climbs about ${ftIn(stairSteps(one) * 0.5)}</span>`;
  } else if (one && !one.locked && one.type === 'gate' && tool === 'select') {
    h = `<span class="optlabel">Gate</span><div class="seg shapeseg"><button type="button" data-setgate="1" aria-pressed="${(one.leaves || 1) === 1}"><span>Single</span></button><button type="button" data-setgate="2" aria-pressed="${one.leaves === 2}"><span>Double</span></button></div><div class="seg shapeseg"><button type="button" data-gateflip><span>Swing other way</span></button>${(one.leaves || 1) === 1 ? '<button type="button" data-gatehinge><span>Hinge other side</span></button>' : ''}</div>`;
  } else if (one && !one.locked && (one.type === 'wall' || one.type === 'lights') && tool === 'select') {
    h = (one.type === 'wall' ? wallChips(one.style, one.height, 'data-setwall') : lightChips(one.style, 'data-setlights')) + curveSeg(!!one.smooth, 'data-setsmooth');
  } else if ((one && !one.locked && one.type === 'trellis' && tool === 'select') || tool === 'trellis') {
    const cur = tool === 'trellis' ? (toolPreset.trellis || {}).style || 'grape' : trellisStyle(one);
    h = `<span class="optlabel">Trellis</span><div class="seg shapeseg">${Object.keys(TRELLIS).map((k) => `<button type="button" data-settrellis="${k}" aria-pressed="${cur === k}" title="${TRELLIS[k].name}"><span>${{ grape: 'Grape', muscadine: 'Muscadine', berry: 'Blackberry', bean: 'Bean / pea', tomato: 'Tomato', espalier: 'Espalier' }[k]}</span></button>`).join('')}</div>`;
  } else if (tool === 'wall' || tool === 'lights') {
    h = (tool === 'wall' ? wallChips(toolPreset.wall.style, toolPreset.wall.height, 'data-prefwall') : lightChips((toolPreset.lights || {}).style || 'bistro', 'data-preflights')) + curveSeg(drawSmooth[tool], 'data-drawsmooth');
  } else if (tool === 'fence') {
    h = fenceChips(lastFence.style, lastFence.height, 'data-preffence');
  } else if (one && !one.locked && ['perennial', 'annual', 'groundcover'].includes(one.type) && tool === 'select') {
    h = `<span class="optlabel">Bed shape</span><div class="seg shapeseg">${['oval', 'rect', 'round'].map((k) => segBtn(k, { oval: 'Oval', rect: 'Rectangle', round: 'Rounded' }[k], bedForm(one) === k, 'data-setform')).join('')}${segBtn('free', 'Freeform', false, 'data-freeform')}</div>` + edgePick(one);
  } else if (one && !one.locked && FREEFORM[one.type] && tool === 'select') {
    h = `<span class="optlabel">Shape</span><div class="seg shapeseg">${segBtn('free', 'Make freeform', false, 'data-freeform')}</div>`;
  } else if (one && !one.locked && T[one.type].kind === 'shape' && tool === 'select') {
    h = (one.type === 'bedShape' && !one.drift ? edgePick(one) : '') + `<span class="optlabel">Edges</span><div class="seg shapeseg">${segBtn('curved', 'Curved', !!one.smooth, 'data-setsmooth')}${segBtn('straight', 'Straight', !one.smooth, 'data-setsmooth')}</div><span class="optnote">Drag the white dots to reshape · blue dots add a corner</span>`;
  } else if (['perennial', 'annual', 'groundcover'].includes(tool)) {
    h = `<span class="optlabel">Bed shape</span><div class="seg shapeseg">${['oval', 'rect', 'round'].map((k) => segBtn(k, { oval: 'Oval', rect: 'Rectangle', round: 'Rounded' }[k], bedFormPref[tool] === k, 'data-prefform')).join('')}${segBtn('draw', 'Draw any shape', false, 'data-drawbed')}</div>`;
  } else if (drawSmooth[tool] !== undefined) {
    h = `<span class="optlabel">Edges</span><div class="seg shapeseg">${segBtn('curved', 'Curved', drawSmooth[tool], 'data-drawsmooth')}${segBtn('straight', 'Straight', !drawSmooth[tool], 'data-drawsmooth')}</div>` +
      (tool === 'lawnShape' ? '<div class="seg shapeseg"><button type="button" data-fillyard title="One lawn under everything: no tracing around beds, walks or the house"><span>Fill the whole yard</span></button></div>' : '');
  } else if (tool === 'lawn') {
    h = '<span class="optlabel">Lawn</span><div class="seg shapeseg"><button type="button" data-fillyard title="One lawn under everything: no tracing around beds, walks or the house"><span>Fill the whole yard</span></button></div>';
  }
  box.innerHTML = h;
  box.hidden = !h;
}
function edgePick(it) {
  return `<span class="optlabel">Edge</span><select class="edgesel" data-setedge aria-label="Bed edge"><option value="">Flat</option>${Object.entries(EDGES).map(([k, l]) => `<option value="${k}" ${it.edge === k ? 'selected' : ''}>${l.replace('Raised: ', 'Raised ')}</option>`).join('')}</select>`;
}
$('optCtx').addEventListener('change', (e) => {
  const one = single();
  if (e.target.dataset.bgpick !== undefined) { pickBackground(e.target.value); return; }
  if (e.target.dataset.fheight !== undefined) {
    const v = +e.target.value;
    if (one && one.type === 'fence' && tool === 'select') { one.height = v; renderItems([one.id]); renderProps(); commit('Change fence height'); } else lastFence.height = v;
    return;
  }
  if (e.target.dataset.shedroof !== undefined) { if (one && one.type === 'shed' && !one.locked) { one.roof = SHED_ROOFS[e.target.value] ? e.target.value : 'shingle'; renderItems([one.id]); renderProps(); commit('Change shed roof'); } return; }
  if (e.target.dataset.wheight !== undefined) {
    const v = +e.target.value;
    toolPreset.wall.height = v;
    if (one && one.type === 'wall' && tool === 'select') { one.height = v; renderItems([one.id]); renderProps(); commit('Change wall height'); }
    return;
  }
  if (e.target.dataset.setedge === undefined || !one || one.locked) return;
  if (EDGES[e.target.value]) one.edge = e.target.value; else delete one.edge;
  renderItems([one.id]); renderProps(); commit(one.edge ? 'Raise bed' : 'Remove bed edge');
});
$('optCtx').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const one = single();
  if (b.dataset.fillyard !== undefined) { fillLawn(); return; }
  if (b.dataset.prefform) { bedFormPref[tool] = b.dataset.prefform; renderOptCtx(); renderOverlay(); toast(`New beds will be ${{ oval: 'ovals', rect: 'rectangles', round: 'rounded rectangles' }[b.dataset.prefform]}. Click the plan to place one.`); return; }
  if (b.dataset.drawbed !== undefined) { const sp = curSp[tool]; curSp.bedShape = sp; setTool('bedShape'); toast('Click around the plan to draw the bed. Double-click or click the first dot to finish.'); return; }
  if (b.dataset.drawsmooth) { drawSmooth[tool] = b.dataset.drawsmooth === 'curved'; renderOptCtx(); renderOverlay(); return; }
  if (b.dataset.lotdone !== undefined) { setTool('select'); fit(); return; }
  if (b.dataset.lotrect !== undefined) { const L = lot(); delete state.site.lotPts; state.site.w = r1(L.x2); state.site.h = r1(L.y2); baseKey = ''; renderBase(); renderOverlay(); renderOptCtx(); commit('Property line back to a rectangle'); return; }
  if (b.dataset.preffinish) { toolPreset[tool] = Object.assign(toolPreset[tool] || {}, { finish: b.dataset.preffinish }); renderOptCtx(); renderOverlay(); return; }
  if (b.dataset.settrellis) { const k = b.dataset.settrellis; toolPreset.trellis = { style: k, width: TRELLIS[k].cw }; if (one && one.type === 'trellis' && tool === 'select' && !one.locked) { one.style = k; one.width = TRELLIS[k].cw; renderItems([one.id]); renderProps(); commit('Change trellis'); } renderOptCtx(); renderOverlay(); return; }
  if (b.dataset.prefwall) { const h0 = WALL_HEIGHT[b.dataset.prefwall]; toolPreset.wall = { style: b.dataset.prefwall, height: h0, width: WALL_W[b.dataset.prefwall] }; renderOptCtx(); renderOverlay(); if (libTab === 'build') renderCatalog(); return; }
  if (b.dataset.preflights) { toolPreset.lights = { style: b.dataset.preflights }; renderOptCtx(); renderOverlay(); return; }
  if (b.dataset.preffence) { lastFence.style = b.dataset.preffence; lastFence.height = FENCE_HEIGHT[lastFence.style]; renderOptCtx(); return; }
  if (!one || one.locked) return;
  if (b.dataset.setfinish) { one.finish = b.dataset.setfinish; renderItems([one.id]); renderProps(); commit('Change surface'); return; }
  if (b.dataset.setshed) { one.style = b.dataset.setshed; renderItems([one.id]); renderProps(); renderOptCtx(); commit('Change shed'); return; }
  if (b.dataset.setstairs) { one.style = b.dataset.setstairs; toolPreset.stairs = { style: one.style }; renderItems([one.id]); renderProps(); renderOptCtx(); commit('Change step material'); return; }
  if (b.dataset.setgate) { one.leaves = +b.dataset.setgate === 2 ? 2 : 1; if (one.leaves === 2 && one.w < 6) one.w = 10; if (one.leaves === 1 && one.w > 8) one.w = 4; renderItems([one.id]); renderProps(); renderOptCtx(); commit('Change gate'); return; }
  if (b.dataset.gateflip !== undefined) { if (one.flip) delete one.flip; else one.flip = true; renderItems([one.id]); renderProps(); commit('Flip gate swing'); return; }
  if (b.dataset.gatehinge !== undefined) { if (one.hinge === 'r') delete one.hinge; else one.hinge = 'r'; renderItems([one.id]); renderProps(); commit('Move gate hinge'); return; }
  if (b.dataset.setwall) { setWallStyle(one, b.dataset.setwall); renderItems([one.id]); renderProps(); renderOptCtx(); commit('Change wall'); return; }
  if (b.dataset.setlights) { one.style = b.dataset.setlights; toolPreset.lights = { style: one.style }; renderItems([one.id]); renderProps(); renderOptCtx(); commit('Change lights'); return; }
  if (b.dataset.setfence) { one.style = b.dataset.setfence; one.height = FENCE_HEIGHT[one.style]; Object.assign(lastFence, { style: one.style, height: one.height }); syncGates(); renderPlan(); renderProps(); commit('Change fence style'); return; }
  if (b.dataset.setform) { one.form = b.dataset.setform; renderItems([one.id]); renderProps(); commit('Change bed shape'); return; }
  if (b.dataset.freeform !== undefined) { makeFreeform(); return; }
  if (b.dataset.setsmooth) { if (!setSmooth(one, b.dataset.setsmooth === 'curved')) return; renderItems([one.id]); renderProps(); renderOptCtx(); commit(one.smooth ? 'Curved edges' : 'Straight edges'); }
});



/* ------------------------------------------------------------------ north arrow control */
const NQ = [[0, '↑ Up'], [90, '→ Right'], [180, '↓ Down'], [270, '← Left']];
function northControl(p, deg) {
  return `<div class="northpick"><svg id="${p}NPrev" viewBox="-44 -46 88 88" aria-hidden="true">${northSymbol(0, 0, 30, deg, arrowStyle())}</svg>
    <div><div class="seg">${NQ.map(([d, l]) => `<button type="button" data-nq="${d}" data-for="${p}North" aria-pressed="${d === deg}">${l}</button>`).join('')}</div>
    <p class="muted" style="margin:6px 0 0">Which way north points on your plan. Type any angle for a lot that isn't square to the compass, e.g. 25°.</p></div></div>`;
}
function syncNorthPreview(inp) {
  const d = toNorthDeg(inp.value), pv = $(inp.id.replace(/North$/, 'NPrev'));
  if (pv) pv.innerHTML = northSymbol(0, 0, 30, d, arrowStyle());
  document.querySelectorAll(`[data-for="${inp.id}"]`).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.nq === d));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-nq]');
  if (!b) return;
  const inp = $(b.dataset.for);
  if (inp) { inp.value = b.dataset.nq; inp.dispatchEvent(new Event('input', { bubbles: true })); }
});
document.addEventListener('input', (e) => { if (e.target.id && /North$/.test(e.target.id) && e.target.type === 'number') syncNorthPreview(e.target); });



function bedPerimeter(it) {
  if (it.pts) return polyLen(shapePoly(it.pts, it.smooth), true);
  const a = it.w / 2, b = it.h / 2;
  if (bedForm(it) === 'oval') return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  return 2 * (it.w + it.h);
}



/* ------------------------------------------------------------------ library: Build and Outdoor living catalogs */
const FENCE_ENTRIES = Object.keys(FENCE_STYLES).map((k) => ({ id: 'fence-' + k, name: FENCE_STYLES[k], tool: 'fence', preset: { style: k, height: FENCE_HEIGHT[k] }, icon: 'fence', note: 'Click each corner, double-click to finish' }));
const STARTER_GROUP = 'Starter layouts';   // not offered in the Scott lab
const CATALOG = {
  build: [
    ['Yard background', [{ id: 'bg-grass', name: 'Grass', action: () => pickBackground('sp:' + (PLANT_BY_ID[curSp.lawnShape] ? curSp.lawnShape : T.lawnShape.d.sp)), icon: 'lawn', note: 'One click, under everything. Pick the kind of grass in the top bar' },
      ...Object.entries(GROUNDS).map(([k, g]) => ({ id: 'bg-' + k, name: g.name, action: () => pickBackground(k), icon: 'ground', iconPreset: { finish: k }, note: g.note })),
      { id: 'bg-none', name: 'No background', action: () => { if (!bgItem()) toast('There is no background to remove'); pickBackground(''); }, icon: 'label', note: 'Back to plain paper' }]],
    ['Dimensions and notes', [{ id: 'dim', name: 'Dimension line', tool: 'dim', icon: 'dim', note: 'Click the two ends: the length writes itself and follows the ends' }, { id: 'callout', name: 'Callout note with arrow', tool: 'callout', icon: 'callout', note: 'Click a plant or feature, then where the text goes: it names what it points at' }]],
    ['Irrigation', [{ id: 'spray', name: 'Spray head, 12 ft', tool: 'spray', preset: { r: 12, arc: 360, dir: 0 }, icon: 'spray', note: 'Small lawns and beds · set the pattern in Properties' }, { id: 'spray-half', name: 'Spray head, half circle', tool: 'spray', preset: { r: 12, arc: 180, dir: 0 }, icon: 'spray', note: 'For edges: along a walk, wall or fence' }, { id: 'spray-qtr', name: 'Spray head, quarter circle', tool: 'spray', preset: { r: 12, arc: 90, dir: 45 }, icon: 'spray', iconPreset: { arc: 90, dir: 45 }, note: 'For corners' },
      { id: 'rotor', name: 'Rotor head, 30 ft', tool: 'rotor', preset: { r: 30, arc: 360, dir: 0 }, icon: 'rotor', note: 'Lawns wider than 25 ft' }, { id: 'rotor-half', name: 'Rotor head, half circle', tool: 'rotor', preset: { r: 30, arc: 180, dir: 0 }, icon: 'rotor', iconPreset: { arc: 180 }, note: 'Along the edge of a big lawn' },
      { id: 'drip', name: 'Drip zone, draw any shape', tool: 'drip', icon: 'drip', note: 'For beds, vegetables and shrubs · click around the edge' }, { id: 'pipe-lat', name: 'Lateral pipe', tool: 'pipe', preset: { main: false }, icon: 'pipe', note: 'From a valve to its heads · click each bend, double-click to finish' }, { id: 'pipe-main', name: 'Main line', tool: 'pipe', preset: { main: true }, icon: 'pipe', iconPreset: { main: true }, note: 'From the water supply to the valves' },
      ...Object.entries(IRR_T).map(([k, v]) => ({ id: k, name: v.name, tool: k, icon: k, note: v.tip.split('. ')[0] + '.' }))]],
    ['Fences', [...FENCE_ENTRIES, { id: 'gate-walk', name: 'Walk gate, 4 ft', tool: 'gate', preset: { w: 4, leaves: 1 }, icon: 'gate', note: 'Click or drag it onto a fence: it snaps into the line' }, { id: 'gate-garden', name: 'Garden gate, 3 ft', tool: 'gate', preset: { w: 3, leaves: 1 }, icon: 'gate', iconPreset: { w: 3 }, note: 'Snaps into a fence and matches its style' }, { id: 'gate-double', name: 'Double drive gate, 12 ft', tool: 'gate', preset: { w: 12, leaves: 2 }, icon: 'gate', iconPreset: { w: 4, leaves: 2 }, note: 'Two leaves, for a mower or vehicle' }, { id: 'fencelot', name: 'Fence the whole property line', action: () => fenceLot(), icon: 'fence', note: 'One click: every lot line but the street side' }]],
    ['Steps and stairs', Object.keys(STAIR_STYLES).map((k) => ({ id: 'stairs-' + k, name: STAIR_STYLES[k], tool: 'stairs', preset: { style: k }, icon: 'stairs', iconPreset: { style: k }, note: '4 ft wide · turn the top uphill with the yellow dot' }))],
    ['Walls', Object.keys(WALL_STYLES).map((k) => ({ id: 'wall-' + k, name: WALL_STYLES[k], tool: 'wall', preset: { style: k, height: WALL_HEIGHT[k], width: WALL_W[k] }, smooth: false, icon: 'wall', note: `${ftIn(WALL_HEIGHT[k])} tall · click each corner, double-click to finish` }))
      .concat([{ id: 'wall-seat-curve', name: 'Curved seat wall', tool: 'wall', preset: { style: 'seat', height: 1.5, width: 1.5 }, smooth: true, icon: 'wall', note: 'Wraps a fire pit or patio edge · click 3+ points' }, { id: 'wall-stone-curve', name: 'Curved fieldstone wall', tool: 'wall', preset: { style: 'stone', height: 2, width: 1.5 }, smooth: true, icon: 'wall', note: 'Defines a garden room · click 3+ points' }])],
    ['Patios, rectangle', Object.keys(FINISHES).map((k) => ({ id: 'patio-' + k, name: `${FINISHES[k]} patio`, tool: 'patio', preset: { finish: k }, icon: 'patio', iconPreset: { finish: k } }))],
    ['Patios, any shape', Object.keys(FINISHES).map((k) => ({ id: 'pave-' + k, name: `${FINISHES[k]}, draw any shape`, tool: 'paveShape', preset: { finish: k }, icon: 'paveShape', iconPreset: { finish: k }, note: 'Click each corner, then the first dot to close' }))],
    ['Walks and paths', Object.keys(PATH_FINISHES).map((k) => ({ id: 'path-' + k, name: `${PATH_FINISHES[k]} walk`, tool: 'path', preset: { finish: k }, icon: 'path', iconPreset: { finish: k }, note: 'Click each corner, double-click to finish' }))],
    ['Lawn', [{ id: 'lawnfill', name: 'Lawn over the whole yard', action: () => fillLawn(), icon: 'lawnShape', note: 'One click. Beds, patios and walks sit on top of it' }, { id: 'lawndraw', name: 'Lawn, draw any shape', tool: 'lawnShape', icon: 'lawnShape', note: 'Click around the edge; points snap to the house, walks and beds' }, { id: 'lawnrect', name: 'Lawn, rectangle', tool: 'lawn', icon: 'lawn' }]],
    ['Sheds and greenhouses', [{ id: 'shed-8', name: 'Garden shed, 8 × 10 ft', tool: 'shed', preset: { w: 8, h: 10, style: 'gable', roof: 'shingle' }, icon: 'shed', note: 'Gable roof · doors at the ramp end' }, { id: 'shed-10', name: 'Garden shed, 10 × 12 ft', tool: 'shed', preset: { w: 10, h: 12, style: 'gable', roof: 'green' }, icon: 'shed', iconPreset: { roof: 'green' }, note: 'Green metal roof' }, { id: 'shed-barn', name: 'Barn-style shed, 12 × 16 ft', tool: 'shed', preset: { w: 12, h: 16, style: 'barn', roof: 'red' }, icon: 'shed', iconPreset: { style: 'barn', roof: 'red' }, note: 'Gambrel roof, for a mower and tools' }, { id: 'shed-lean', name: 'Lean-to shed, 4 × 8 ft', tool: 'shed', preset: { w: 4, h: 8, style: 'lean', roof: 'cedar' }, icon: 'shed', iconPreset: { style: 'lean', roof: 'cedar', w: 5 }, note: 'Fits against a fence or wall' }, { id: 'shed-green', name: 'Greenhouse, 8 × 12 ft', tool: 'shed', preset: { w: 8, h: 12, style: 'green' }, icon: 'shed', iconPreset: { style: 'green' }, note: 'Glass house for starting plants' }]],
    ['Deck', [{ id: 'deck', name: 'Wood deck', tool: 'deck', icon: 'deck' }]],
    ['Houses and garages', [...Object.entries(HOUSES).map(([k, H]) => { const p = housePlan({ k }); return { id: 'house-' + k, name: `House, ${H.name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`, tool: 'building', preset: { plan: { k }, more: { label: 'HOUSE' } }, icon: 'building', iconPreset: houseIcon(p), note: `${p.w} × ${p.d} ft to start; change it under Properties` }; }),
      ...Object.entries(CARS).map(([k, c]) => { const p = housePlan({ k: 'rect', w: c[0], d: c[1] }), doors = [{ k: 'garage', e: 2, t: 0.5, w: c[2] }]; return { id: 'garage-' + k, name: `Garage, ${{ 1: 'one car', 2: 'two cars', 3: 'three cars' }[k]}`, tool: 'building', preset: { plan: p, more: { label: 'GARAGE', doors } }, icon: 'building', iconPreset: houseIcon(p), note: `${c[0]} × ${c[1]} ft, ${c[2]} ft door` }; }),
      { id: 'building', name: 'House, garage or shed (draw)', tool: 'building', icon: 'building', note: 'Click each corner, any shape' }]],
    ['Garden', [{ id: 'veg', name: 'Raised vegetable garden', tool: 'veg', icon: 'veg' }, { id: 'wood', name: 'Firewood stockpile', tool: 'wood', icon: 'wood' }, { id: 'birdbath', name: 'Bird bath / feeder', tool: 'birdbath', icon: 'birdbath' }]],
  ],
  garden: (() => {
    const bed = (id, name, tool, preset, note) => { const ip = Object.assign({}, preset); delete ip.w; delete ip.h; return { id, name, tool, preset, icon: tool, iconPreset: ip, note }; };
    const gt = (g) => Object.entries(GARDEN_T).filter(([, v]) => v.group === g).map(([k, v]) => ({ id: k, name: v.name, tool: k, icon: k, note: `${v.d.w} × ${v.d.h} ft` }));
    const M = (...a) => a.map(([sp, w]) => ({ sp, w }));
    return [
      [STARTER_GROUP, Object.keys(STARTERS).map((k) => ({ id: 'starter-' + k, name: STARTERS[k].name + (/garden|yard/.test(STARTERS[k].name) ? ' layout' : ''), action: () => showStarters([k]), art: k, note: 'A whole layout, fitted to this yard' }))],
      ['Vegetable beds and plots', [
        { id: 'crops', name: 'Browse all 43 crops', action: () => { libCat = 'veg'; libPol = false; setLibTab('plants'); }, icon: 'annual', iconPreset: { sp: 'soly', form: 'rect', rows: true }, note: 'Vegetables, herbs and fruit: pick one, then click the plan' },
        bed('bed-raised', 'Raised bed, 4 × 8 ft', 'annual', { w: 8, h: 4, form: 'rect', edge: 'wood', rows: true, mix: M(['soly', 40], ['caan', 30], ['ocba', 30]) }, 'Timber frame · tomatoes, peppers and basil to start'),
        bed('bed-rows', 'Row-crop plot, 20 × 30 ft', 'annual', { w: 30, h: 20, form: 'rect', rows: true, mix: M(['soly', 16], ['caan', 10], ['zema', 24], ['phvu', 12], ['cupe', 14], ['abes', 12], ['cusa', 12]) }, 'In-ground rows for production: change the crops and shares under Properties'),
        bed('bed-salsa', 'Salsa garden, 4 × 8 ft', 'annual', { w: 8, h: 4, form: 'rect', edge: 'wood', rows: true, mix: M(['soly', 40], ['caan', 25], ['alce', 20], ['cosa', 15]) }, 'Tomato, pepper, onion and cilantro'),
        bed('bed-salad', 'Salad bed, 4 × 8 ft', 'annual', { w: 8, h: 4, form: 'rect', edge: 'wood', rows: true, mix: M(['lasa', 35], ['spol', 20], ['daca', 20], ['rasa', 10], ['beet', 15]) }, 'Cool-season greens and roots for spring and fall'),
        bed('bed-herb', 'Herb bed, 4 × 8 ft', 'perennial', { w: 8, h: 4, form: 'rect', edge: 'stone', rows: false, mix: M(['saro', 20], ['thvu', 15], ['orvu', 15], ['saof', 15], ['alsc', 15], ['ocba', 20]) }, 'Kitchen herbs in a stone-edged bed'),
        bed('bed-sisters', 'Three Sisters plot, 20 × 20 ft', 'annual', { w: 20, h: 20, form: 'rect', rows: true, mix: M(['zema', 50], ['phco', 20], ['cumo', 30]) }, 'Corn, pole beans and winter squash together'),
        bed('bed-berry', 'Strawberry bed, 4 × 12 ft', 'perennial', { w: 12, h: 4, form: 'rect', edge: 'wood', rows: true, sp: 'fran' }, 'Matted rows; fruit in spring'),
        bed('bed-cut', 'Cut-flower bed, 4 × 12 ft', 'annual', { w: 12, h: 4, form: 'rect', rows: true, mix: M(['ziel', 40], ['hean', 30], ['cobi', 30]) }, 'Zinnias, sunflowers and cosmos for bouquets and bees'),
        ...gt('Beds and plots'), { id: 'veg', name: 'Vegetable garden symbol', tool: 'veg', icon: 'veg' }]],
      ['Giant pumpkins', [...gt('Giant pumpkins'),
        bed('bed-pumpkin', 'Pumpkin patch, 20 × 30 ft', 'annual', { w: 30, h: 20, form: 'rect', rows: true, sp: 'cupu' }, 'Carving pumpkins in hills 5 ft apart, rows 8 ft apart')]],
      ['Trellises and vines', [...Object.keys(TRELLIS).map((k) => ({ id: 'trellis-' + k, name: TRELLIS[k].name, tool: 'trellis', preset: { style: k, width: TRELLIS[k].cw }, icon: 'trellis', note: 'Click each end post, double-click to finish' })), ...gt('Trellises and vines')]],
      ['Pollinators', [
        { id: 'polplants', name: 'Browse pollinator plants', action: () => { libCat = 'all'; libPol = true; setLibTab('plants'); }, icon: 'perennial', iconPreset: { sp: 'ecpu' }, note: 'Bloom season and host plants on every card' },
        bed('bed-pollinator', 'Pollinator bed, 8 × 20 ft', 'perennial', { w: 20, h: 8, rows: false, mix: M(['pedi', 12], ['astu', 14], ['ecpu', 14], ['modi', 12], ['lisp', 12], ['pymu', 12], ['soru', 12], ['syno', 12]) }, 'Native perennials in bloom from spring to frost'),
        bed('bed-monarch', 'Monarch waystation, 10 × 10 ft', 'perennial', { w: 10, h: 10, rows: false, mix: M(['astu', 25], ['asin', 25], ['ecpu', 15], ['lisp', 15], ['syno', 20]) }, 'Milkweed for caterpillars, nectar for the adults'),
        bed('bed-prairie', 'Native prairie patch, 10 × 15 ft', 'perennial', { w: 15, h: 10, rows: false, mix: M(['scsc', 34], ['ruhi', 18], ['ecpu', 16], ['baau', 10], ['lisp', 10], ['soru', 12]) }, 'Little bluestem with prairie wildflowers'),
        ...gt('Pollinators'), { id: 'birdbath2', name: 'Bird bath', tool: 'birdbath', icon: 'birdbath' }]],
      ['Growing structures', gt('Growing structures')],
      ['Teaching', gt('Teaching')],
    ];
  })(),
  living: ['Furniture', 'Shade', 'Lighting', 'Landscape lighting, low voltage', 'Cooking & fire', 'Pools & spas', 'Ponds & streams', 'Play'].map((g) => [g, Object.entries(FURN_T).filter(([, v]) => v.group === g).map(([k, v]) => ({ id: k, name: v.name, tool: k, icon: k, note: `${v.d.w} × ${v.d.h} ft` }))
    .concat(g === 'Ponds & streams' ? [{ id: 'pondShape', name: 'Natural pond, draw any shape', tool: 'pondShape', icon: 'pondShape', note: 'Click around the edge, then the first dot to close' }, { id: 'stream-3', name: 'Stream, 3 ft wide', tool: 'stream', preset: { width: 3 }, icon: 'stream', note: 'Click along its course, double-click to finish' }, { id: 'stream-1', name: 'Trickle / rill, 18 in. wide', tool: 'stream', preset: { width: 1.5 }, icon: 'stream', iconPreset: { width: 1.2 }, note: 'Click along its course, double-click to finish' }] : [])
    .concat(g === 'Lighting' ? [{ id: 'lights-bistro', name: 'String lights, bistro bulbs', tool: 'lights', preset: { style: 'bistro' }, smooth: false, icon: 'lights', note: 'Click each pole or hook, double-click to finish' }, { id: 'lights-drape', name: 'String lights, draped', tool: 'lights', preset: { style: 'bistro' }, smooth: true, icon: 'lights', note: 'A soft curve between 3+ points' }, { id: 'lights-fairy', name: 'Fairy lights', tool: 'lights', preset: { style: 'fairy' }, smooth: false, icon: 'lights', note: 'Tiny bulbs: trees, fences, pergola' }] : [])
    .concat(g === 'Landscape lighting, low voltage' ? Object.entries(LIGHT_T).map(([k, v]) => ({ id: k, name: v.name, tool: k, icon: k, note: v.watts ? `${v.watts} W LED · ${v.r ? `lights about ${v.r * 2} ft across` : `beam about ${v.L} ft`}` : 'Powers the fixtures · pick its size in Properties' })).concat([{ id: 'wire', name: 'Low-voltage cable', tool: 'wire', icon: 'wire', note: 'Click from the transformer along the fixtures; double-click to finish' }, { id: 'nightview', name: 'See it after dark: Night view', action: () => setViewMode('night', !view.night), icon: 'plight', note: 'Switches the night view on or off' }]) : [])
    .concat(g === 'Pools & spas' ? [{ id: 'poolShape', name: 'Pool, draw any shape', tool: 'poolShape', icon: 'poolShape', note: 'Click around the edge, then the first dot to close' }] : [])]),
};
const ENTRY = {};
for (const groups of Object.values(CATALOG)) for (const [, list] of groups) for (const e of list) ENTRY[e.id] = e;
let libTab = 'plants';
function entryThumb(e) {
  if (e.art) return starterArt(e.art);
  const spec = ICON[e.icon] || {};
  if (e.iconPreset) { const saved = Object.assign({}, spec); Object.assign(ICON[e.icon], e.iconPreset); const out = iconSVG(e.icon, 'render'); ICON[e.icon] = saved; return out; }
  if (['fence', 'wall', 'lights', 'trellis'].includes(e.icon) && e.preset) { const it = Object.assign({ id: 'icon-' + e.id, type: e.icon }, clone(ICON[e.icon]), e.preset, e.smooth ? { smooth: true } : {}); delete it.vb; return `<svg viewBox="${ICON[e.icon].vb.join(' ')}" aria-hidden="true">${drawItem(it, { u: 0.28, render: true, color: true, icon: true })}</svg>`; }
  return iconSVG(e.icon, 'render');
}
function renderCatalog() {
  const groups = CATALOG[libTab].filter(([g]) => g !== STARTER_GROUP || !isScott());
  $('libList').innerHTML = `<p class="libhow">${libTab === 'build' ? 'Click an item, then click the plan. Fences, walks and any-shape patios: click each corner.' : libTab === 'garden' ? 'Click an item, then click the plan. Beds come planted: change the crops and their shares under Properties. Trellises: click each end, double-click to finish.' : 'Click an item, then click the plan, or drag it onto the plan. Drag its corner dot to resize; turn it with the yellow dot.'}</p>` +
    groups.map(([g, list]) => `<div class="libcat">${esc(g)}</div>` + list.map((e) => `<button type="button" class="plant" data-el="${e.id}" aria-pressed="${tool === e.tool && (e.smooth === undefined || !!drawSmooth[e.tool] === e.smooth) && (!e.preset || !toolPreset[e.tool] || JSON.stringify(e.preset) === JSON.stringify(e.tool === 'fence' ? { style: lastFence.style, height: lastFence.height } : toolPreset[e.tool]))}"><span class="thumb">${entryThumb(e)}</span><span class="pn"><b>${esc(e.name)}</b>${e.note ? `<i>${esc(e.note)}</i>` : ''}</span></button>`).join('')).join('');
}
function useEntry(id) {
  const e = ENTRY[id];
  if (!e) return;
  if (e.action) { e.action(); return; }
  if (e.tool === 'fence' && e.preset) Object.assign(lastFence, e.preset);
  else if (e.preset) toolPreset[e.tool] = Object.assign({}, e.preset);
  if (e.smooth !== undefined) drawSmooth[e.tool] = e.smooth;
  if (sel.length) select(null);
  if (e.tool === 'building' && !e.preset) delete toolPreset.building;
  setTool(e.tool, true); renderCatalog(); closeDrawer();
  const k = T[e.tool].kind;
  toast(e.tool === 'building' && e.preset ? `Click the plan to place the ${e.name.split(',')[0].toLowerCase()}` : T[e.tool].note ? (e.tool === 'dim' ? 'Click the two ends of what you want to dimension' : 'Click what the note points at, then where the text should sit') : k === 'line' ? `Click each corner of the ${e.name.toLowerCase()}; double-click to finish` : k === 'shape' ? 'Click around the edge; click the first dot to close' : `Click the plan to place the ${e.name.toLowerCase()}`);
}
function dropEntry(id, cx, cy) {
  const e = ENTRY[id];
  if (!e) return;
  const k = T[e.tool] && T[e.tool].kind;
  if (e.tool === 'building' && e.preset) { toolPreset.building = clone(e.preset); if (sel.length) select(null); placeBuilding(toWorld(cx, cy)); return; }
  if (e.action || k === 'line' || k === 'shape') { useEntry(id); return; }
  if (tool !== 'select') setTool('select');
  if (e.preset) toolPreset[e.tool] = Object.assign({}, e.preset);
  const p = toWorld(cx, cy), it = newItem(e.tool, view.snap ? [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2] : p);
  if (isBedType(e.tool)) delete toolPreset[e.tool];
  if (it.type === 'gate') toast(gateSnap(it) ? 'Gate set into the fence' : 'Drag the gate onto a fence and it snaps into the line.');
  addItem(it); sel = [it.id];
  renderProps(); renderPlan(); commit('Place ' + e.name.toLowerCase());
  toast(`${e.name} placed`);
}
function setLibTab(tab) {
  if (tab !== libTab) $('libList').scrollTop = 0;   // each tab starts at its top
  libTab = tab;
  document.querySelectorAll('[data-libtab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.libtab === tab));
  $('libPlantTools').hidden = tab !== 'plants';
  $('libInfo').hidden = tab !== 'plants';
  if (tab === 'plants') renderLib(); else renderCatalog();
  markLibButtons(); saveView();
}
document.querySelectorAll('[data-libtab]').forEach((b) => b.addEventListener('click', () => { if (!view.lib) toggleLib(true); setLibTab(b.dataset.libtab); }));
/* shrink the tab labels until every one fits its tab (narrow panels, browser zoom, fallback fonts) */
function fitLibTabs() {
  const bs = [...document.querySelectorAll('.libtabs button')];
  if (!bs.length || !bs[0].clientWidth) return;
  let fs = 12;
  bs.forEach((b) => { b.style.fontSize = ''; b.style.letterSpacing = ''; });
  while (fs > 8 && bs.some((b) => b.scrollWidth > b.clientWidth)) { fs -= 0.5; bs.forEach((b) => { b.style.fontSize = fs + 'px'; b.style.letterSpacing = fs < 11 ? '0' : ''; }); }
}
if (window.ResizeObserver) new ResizeObserver(fitLibTabs).observe(document.querySelector('.libtabs')); else window.addEventListener('resize', fitLibTabs);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLibTabs);



/* keep the lot size in step with a reshaped property line */
function syncLotSize() {
  if (isScott() || !state.site.lotPts) return;
  const L = lot();
  state.site.w = r1(L.x2); state.site.h = r1(L.y2);
}
function editLot() {
  if (isScott()) { toast('The Scott lab lot is fixed. Use New → My own yard or garden to shape your own.'); return; }
  closeDialog(); select(null);
  if (!view.site) { view.site = true; $('tSite').checked = true; baseKey = ''; renderPlan(); saveView(); }
  setTool('lotedit'); fit();
}



function markLibButtons() { document.querySelectorAll('[data-openlib]').forEach((b) => b.setAttribute('aria-pressed', view.lib && b.dataset.openlib === libTab)); }

(function boot() {
  try {
    const v = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
    if (v && ['plants', 'build', 'living', 'garden'].includes(v.libTab)) libTab = v.libTab;
    if (v) for (const k of ['site', 'grid', 'diagram', 'design', 'tags', 'base', 'snap', 'lib', 'floor', 'img', 'util', 'seeTrees']) if (typeof v[k] === 'boolean') view[k] = v[k];
    if (v && ['render', 'color', 'bw'].includes(v.style)) view.style = v.style;
  } catch (e) { /* ignore */ }
  if (innerWidth <= 1000) view.lib = false;
  for (const [id, key] of Object.entries(TOGGLES)) $(id).checked = view[key];
  $('optSnap').checked = view.snap;
  $('styleSeg').querySelectorAll('[data-style]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.style === view.style));
  let restored = false, unreadable = false;
  try {
    const s = localStorage.getItem(STORE_KEY);
    if (s) {
      try { state = cleanState(JSON.parse(s)); restored = state.items.length > 0 || !!state.site; }
      catch (e) { state = blankState(); unreadable = true; try { if (s.length < 3e6) localStorage.setItem('scottDesign.recovery', s); } catch (e2) { /* no room: nothing more to do */ } }
    }
  } catch (e) { state = blankState(); }
  if (!state.meta.date) { const d = new Date(); state.meta.date = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`; }
  renderMenubar(); renderRail(); renderLibControls(); renderLib();
  if (libTab !== 'plants') setLibTab(libTab);
  syncMeta();
  setTool('select');
  registerCustom(state.customPlants); renderLib();
  hist = [{ s: snapshot(), label: 'Open' }]; hIdx = 0;
  renderAll();
  requestAnimationFrame(fit);
  if (restored) toast(`Your last design was restored: ${projName()}`);
  if (unreadable) toast('The design saved in this browser could not be read, so a new plan was opened. Use Open if you saved a design file.');
  autosave(snapshot(), true);
  if (!tourSeen()) startTour();   // the first start in this browser
})();
