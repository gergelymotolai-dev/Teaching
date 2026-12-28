/* Rendering: shared helpers, item types, presentation (rendered) and drafting symbols.
 * Everything here draws in world FEET and returns SVG markup strings. */

/* ------------------------------------------------------------------ helpers */
const INK = '#1A1A1A';
const GREEN = '#1B5633';
const FONT = "Oswald, 'Arial Narrow', Arial, sans-serif";
const n = (v) => Math.round(v * 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
function rngFor(id) {
  let h = 2166136261;
  for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shade(hex, amt) {
  const v = parseInt(hex.slice(1), 16);
  let r = v >> 16, g = (v >> 8) & 255, b = v & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function toHsl(hex) {
  const v = parseInt(hex.slice(1), 16), r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const q = (t) => Math.round(clamp(t + m, 0, 1) * 255);
  return '#' + ((1 << 24) + (q(r) << 16) + (q(g) << 8) + q(b)).toString(16).slice(1);
}
/* a richer / deeper / brighter version of a color: saturation times (1 + ds), lightness plus dl, hue plus dh degrees.
 * Sunlit foliage is lighter AND a little yellower; shade is darker and a little bluer, and both stay saturated. */
function tone(hex, ds, dl, dh) {
  const [h, s, l] = toHsl(hex);
  return hslHex((h + (dh || 0) + 360) % 360, clamp(s * (1 + ds), 0, 1), clamp(l + dl, 0.02, 0.97));
}
const isGreen = (hex) => { const [h, s] = toHsl(hex); return s > 0.12 && h > 55 && h < 175; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = dx * dx + dy * dy;
  const t = clamp(L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0, 0, 1);
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
function inPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function polyDist(p, poly) {
  if (inPoly(p, poly)) return 0;
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length]));
  return d;
}
function polyArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  return Math.abs(a / 2);
}
function polyLen(pts, closed) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]);
  if (closed && pts.length > 2) L += dist(pts[pts.length - 1], pts[0]);
  return L;
}
function pointAlong(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const s = dist(pts[i - 1], pts[i]);
    if (d <= s || i === pts.length - 1) {
      const t = s ? clamp(d / s, 0, 1) : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    d -= s;
  }
  return pts[0];
}
function ftIn(v) { const tot = Math.round(v * 12); return `${Math.floor(tot / 12)}'-${tot % 12}"`; }
const ptsD = (pts) => 'M' + pts.map((p) => `${n(p[0])},${n(p[1])}`).join('L');
/* `smooth` as a list of point numbers: a curve through the points that stays sharp at those, for beds that sweep across a lawn and
 * meet a wall or a walk squarely. cornersOf() makes the list: wherever the outline turns by more than about 48 degrees. It is kept
 * with the item, so a point pulled out of a curve stays part of the curve. One entry per side: [from, handle, handle, to, straight] */
const cornersOf = (pts) => pts.map((p, i) => i).filter((i) => { const N = pts.length, p = pts[i], a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N]; return ((p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])) / ((dist(a, p) * dist(p, b)) || 1e-6) < 0.67; });
function cornerCurve(pts, sharp) {
  const N = pts.length, U = pts.map((p, i) => { const q = pts[(i + 1) % N], L = dist(p, q) || 1e-6; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L, L]; }), hard = new Set(sharp);
  const dir = pts.map((p, i) => { const a = U[(i - 1 + N) % N], b = U[i]; if (hard.has(i)) return null; const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], L = Math.hypot(x, y) || 1; return [x / L, y / L]; });
  return pts.map((p, i) => { const j = (i + 1) % N, q = pts[j], h = U[i][2] / 3, s = dir[i] || U[i], e = dir[j] || U[i]; return [p, [p[0] + s[0] * h, p[1] + s[1] * h], [q[0] - e[0] * h, q[1] - e[1] * h], q, !dir[i] && !dir[j]]; });
}
/* closed outline: straight polygon or smooth Catmull-Rom curve through the points */
function shapeD(pts, smooth) {
  if (!smooth || pts.length < 3) return ptsD(pts) + 'Z';
  if (Array.isArray(smooth)) return `M${n(pts[0][0])},${n(pts[0][1])}` + cornerCurve(pts, smooth).map(([, a, b, q, line]) => (line ? `L${n(q[0])},${n(q[1])}` : `C${n(a[0])},${n(a[1])} ${n(b[0])},${n(b[1])} ${n(q[0])},${n(q[1])}`)).join('') + 'Z';
  const N = pts.length, P = (i) => pts[(i + N) % N];
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 0; i < N; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d + 'Z';
}
/* the shape flattened to a polygon (for hit tests, areas and checks) */
function shapePoly(pts, smooth) {
  if (!smooth || pts.length < 3) return pts.map((p) => p.slice());
  if (Array.isArray(smooth)) return cornerCurve(pts, smooth).flatMap(([p, a, b, q, line]) => (line ? [p.slice()] : [0, 1, 2, 3, 4, 5, 6, 7].map((s) => { const t = s / 8, u = 1 - t; return [0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * q[k]); })));
  const N = pts.length, P = (i) => pts[(i + N) % N], out = [];
  for (let i = 0; i < N; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let s = 0; s < 8; s++) {
      const t = s / 8, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  return out;
}
const toLocal = (it, p) => {
  const a = -(it.rot || 0) * Math.PI / 180, dx = p[0] - it.x, dy = p[1] - it.y;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
};
const toWorldPt = (it, l) => {
  const a = (it.rot || 0) * Math.PI / 180;
  return [it.x + l[0] * Math.cos(a) - l[1] * Math.sin(a), it.y + l[0] * Math.sin(a) + l[1] * Math.cos(a)];
};

/* ------------------------------------------------------------------ item types */
const ZONES = {
  public: { name: 'Public', tint: '#F1D9A6' },
  private: { name: 'Private', tint: '#C9DEF0' },
  service: { name: 'Service', tint: '#DCDCD6' },
  recreation: { name: 'Recreation', tint: '#CBE6BD' },
  garden: { name: 'Garden', tint: '#F2CBDB' },
};
const FINISHES = { flagstone: 'Flagstone', stone: 'Cut stone', pavers: 'Concrete pavers', brick: 'Brick', concrete: 'Concrete', gravel: 'Gravel' };
const FENCE_STYLES = { privacy: 'Wood privacy fence', picket: 'White picket fence', split: 'Split-rail fence', chain: 'Chain-link fence', iron: 'Metal (wrought iron) fence' };
const FENCE_HEIGHT = { privacy: 6, picket: 4, split: 4, chain: 4, iron: 4 };
const WALL_STYLES = { block: 'Block retaining wall', stone: 'Fieldstone wall, dry-stacked', seat: 'Stone seat wall with cap', brick: 'Brick garden wall', timber: 'Timber retaining wall' };
const WALL_HEIGHT = { block: 3, stone: 2, seat: 1.5, brick: 3, timber: 2 };
const WALL_W = { block: 1, stone: 1.5, seat: 1.5, brick: 0.75, timber: 0.5 };
const PATH_FINISHES = { concrete: 'Concrete', pavers: 'Concrete pavers', brick: 'Brick', flagstone: 'Flagstone', gravel: 'Gravel', mulch: 'Mulch' };
/* whole-yard backgrounds that are not grass. sheet: tint for the color line style; dd: its drafting pattern; base: the rendered fill under the drawn tile */
const GROUNDS = {
  mulch: { name: 'Flower bed, mulched', base: 'url(#ld-mulch)', tint: '#E3D2BE', dd: 'dd-dots', note: 'Bare mulch: add your own plants on top' },
  flowers: { name: 'Flower bed, in bloom', base: 'url(#ld-mulch)', tint: '#F3D9DF', dd: 'dd-dots', tile: 11, note: 'Drifts of mixed perennials and annuals' },
  cover: { name: 'Ground cover', base: '#4F8A3C', tint: '#CFE3C4', dd: 'dd-hatch', tile: 9, soft: 0.7, note: 'A low evergreen carpet, no mowing' },
  meadow: { name: 'Wildflower meadow', base: '#7D9A48', tint: '#E8E9BE', dd: 'dd-sparse', tile: 12, soft: 0.8, note: 'Native grasses and flowers for pollinators' },
  woodland: { name: 'Woodland floor, leaf litter', base: 'url(#ld-soil)', tint: '#E2D3BC', dd: 'dd-dots', tile: 9, soft: 0.25, note: 'Under big shade trees' },
  straw: { name: 'Pine straw', base: '#8E5A33', tint: '#EBD5BC', dd: 'dd-sparse', tile: 8, soft: 0.25, note: 'Pine needle mulch, common in Arkansas' },
  soil: { name: 'Garden soil', base: 'url(#ld-soil)', tint: '#DCCBB6', dd: 'dd-dots', note: 'Tilled ground for vegetables' },
  gravel: { name: 'Gravel', base: 'url(#ld-gravel)', tint: '#ECE6D8', dd: 'dd-gravel', note: 'Low water, good drainage' },
  sand: { name: 'Sand', base: 'url(#ld-sand)', tint: '#F4EBCF', dd: 'dd-dots', note: 'Play yards and beach gardens' },
  pavers: { name: 'Concrete pavers', base: 'url(#ld-pavers)', tint: '#DCD6CA', dd: 'dd-pavers', note: 'Courtyards and plazas' },
  concrete: { name: 'Concrete', base: 'url(#ld-concrete)', tint: '#E4E2DC', dd: 'dd-grid', note: 'Parking and work yards' },
};
/* kind: circle (x,y,r) | box (x,y,w,h,rot) | line (pts, open) | shape (pts, closed) | text
 * band: drawing order inside a layer so a lawn never hides the trees on it. */
const T = {
  dtree:     { name: 'Deciduous tree', short: 'DECID. TREE', kind: 'circle', d: { r: 15 }, band: 5, tint: '#9CC386', op: 0.35, tree: true, plant: true, stay: true },
  etree:     { name: 'Evergreen tree', short: 'EVERGREEN TREE', kind: 'circle', d: { r: 10 }, band: 5, tint: '#3F7F55', op: 0.4, tree: true, plant: true, stay: true },
  bshrub:    { name: 'Broadleaf evergreen shrub', short: 'BROADLEAF EVG. SHRUB', kind: 'circle', d: { r: 3 }, band: 4, tint: '#5E9C6B', op: 0.5, plant: true, stay: true },
  dshrub:    { name: 'Deciduous shrub', short: 'DECID. SHRUB', kind: 'circle', d: { r: 3 }, band: 4, tint: '#B5D394', op: 0.6, plant: true, stay: true },
  perennial: { name: 'Herbaceous perennial bed', short: 'PERENNIALS', kind: 'box', d: { w: 10, h: 6 }, band: 2, tint: '#EDB9CF', op: 0.7, plant: true, bed: true },
  annual:    { name: 'Annual bed', short: 'ANNUALS', kind: 'box', d: { w: 8, h: 4 }, band: 2, tint: '#F6D57E', op: 0.75, plant: true, bed: true },
  groundcover: { name: 'Ground cover', short: 'GROUND COVER', kind: 'box', d: { w: 10, h: 6 }, band: 2, tint: '#A8CFA0', op: 0.7, plant: true, bed: true },
  bedShape:  { name: 'Planting bed (draw)', short: 'PLANTING BED', kind: 'shape', d: { smooth: true }, band: 1, tint: '#C9A27E', op: 0.6 },
  lawnShape: { name: 'Lawn (draw)', short: 'LAWN', kind: 'shape', d: { smooth: true, sp: 'cyda' }, band: 0, tint: '#E1F0D5', op: 1 },
  ground:    { name: 'Yard background', kind: 'shape', d: { smooth: false, finish: 'mulch' }, band: 0, tint: '#E3D2BE', op: 1 },
  paveShape: { name: 'Paving (draw)', short: 'PAVING', kind: 'shape', d: { smooth: false, finish: 'flagstone' }, band: 1, tint: '#DCD6CA', op: 1 },
  patio:     { name: 'Patio', kind: 'box', d: { w: 16, h: 14, finish: 'stone' }, band: 1, tint: '#DCD6CA', op: 1 },
  deck:      { name: 'Deck', kind: 'box', d: { w: 12, h: 12 }, band: 2, tint: '#DDBF93', op: 1 },
  path:      { name: 'Walk / path', kind: 'line', d: { width: 4, finish: 'concrete' }, band: 3, tint: '#E6DECE', op: 1 },
  fence:     { name: 'Fence / screen', kind: 'line', d: { style: 'privacy', height: 6 }, band: 6 },
  shed:      { name: 'Shed', kind: 'box', d: { w: 10, h: 12, style: 'gable', roof: 'shingle' }, band: 3.6, tint: '#B9B3A8' },
  stairs:    { name: 'Steps', kind: 'box', d: { w: 4, h: 7, style: 'stone' }, band: 3.1 },
  gate:      { name: 'Gate', kind: 'box', d: { w: 4, h: 2, style: 'privacy', leaves: 1 }, band: 6.2 },
  pondShape: { name: 'Pond (draw any shape)', short: 'POND', kind: 'shape', d: { smooth: true }, band: 1.5 },
  stream:    { name: 'Stream', kind: 'line', d: { width: 3, smooth: true }, band: 1.6 },
  lights:    { name: 'String lights', kind: 'line', d: { style: 'bistro', smooth: false }, band: 4.8 },
  wall:      { name: 'Garden wall', kind: 'line', d: { style: 'seat', height: 1.5, width: 1.5, smooth: false }, band: 3.2 },
  veg:       { name: 'Vegetable garden', kind: 'box', d: { w: 12, h: 10 }, band: 2, tint: '#D3E5B5', op: 1 },
  wood:      { name: 'Wood stockpile', kind: 'box', d: { w: 8, h: 4 }, band: 2, tint: '#CDAA7D', op: 1 },
  lawn:      { name: 'Lawn / recreation area', kind: 'box', d: { w: 30, h: 20, sp: 'cyda' }, band: 0, tint: '#E1F0D5', op: 1 },
  birdbath:  { name: 'Bird bath / feeder', kind: 'circle', d: { r: 1.5 }, band: 4, tint: '#BCDDEE', op: 1 },
  bubble:    { name: 'Use-area bubble', kind: 'box', d: { w: 20, h: 14, zone: 'private' }, band: 0, layer: 'diagram' },
  arrow:     { name: 'Circulation arrow', kind: 'line', d: {}, band: 1, layer: 'diagram' },
  building:  { name: 'Building', short: 'BUILDING', kind: 'shape', d: { smooth: false }, band: 0.5, tint: '#E4E1DA', op: 1 },
  label:     { name: 'Label', kind: 'text', d: { size: 2 }, band: 7 },
};
for (const [k, t] of Object.entries(T)) { t.id = k; if (t.plant || k === 'lawn' || k === 'lawnShape') t.d.sp = t.d.sp || SP_DEFAULT[k]; }
/* species categories a type can take */
function spCats(type) {
  if (type === 'lawn' || type === 'lawnShape') return ['turf'];
  if (isBedType(type)) return ['perennial', 'annual', 'groundcover'];
  return T[type] && T[type].plant ? [type] : [];
}
const isBedType = (type) => type === 'bedShape' || type === 'perennial' || type === 'annual' || type === 'groundcover';
function spOf(it) { return PLANT_BY_ID[it.sp] || null; }
/* the plants in a bed: [{sp, w}] with weights that add up to 1; empty = mulch only */
function bedMix(it) {
  let list = Array.isArray(it.mix) && it.mix.length ? it.mix.map((m) => ({ sp: PLANT_BY_ID[m.sp], w: m.w > 0 ? m.w : 1 })).filter((m) => m.sp) : [];
  if (!list.length) { const sp = spOf(it) || (it.type !== 'bedShape' ? PLANT_BY_ID[SP_DEFAULT[it.type]] : null); if (sp) list = [{ sp, w: 1 }]; }
  const tot = list.reduce((a, m) => a + m.w, 0) || 1;
  return list.map((m) => ({ sp: m.sp, w: m.w / tot }));
}
const layerOf = (it) => (T[it.type].layer === 'diagram' ? 'diagram' : 'design');
/* ------------------------------------------------------------------ outdoor living: furniture, cooking and fire, pools, play
 * Box items drawn in local feet around (0,0). Each works in the rendered style (o.render) and the drafting styles. */
const FURN_T = {
  table_round: { name: 'Round dining table', group: 'Furniture', d: { w: 7, h: 7 }, band: 3.5 },
  table_rect:  { name: 'Dining table, 6 chairs', group: 'Furniture', d: { w: 9, h: 6.5 }, band: 3.5 },
  sofa:        { name: 'Outdoor sofa', group: 'Furniture', d: { w: 7, h: 3 }, band: 3.5 },
  sectional:   { name: 'L-shaped sectional', group: 'Furniture', d: { w: 9, h: 9 }, band: 3.5 },
  chair:       { name: 'Lounge chair', group: 'Furniture', d: { w: 3, h: 3 }, band: 3.5 },
  lounge:      { name: 'Chaise lounge', group: 'Furniture', d: { w: 2.5, h: 6.5 }, band: 3.5 },
  bench:       { name: 'Garden bench', group: 'Furniture', d: { w: 6, h: 2 }, band: 3.5 },
  umbrella:    { name: 'Patio umbrella', group: 'Shade', d: { w: 9, h: 9 }, band: 4.6, overhead: true },
  pergola:     { name: 'Pergola', group: 'Shade', d: { w: 12, h: 12 }, band: 4.7, overhead: true },
  grill:       { name: 'Grill', group: 'Cooking & fire', d: { w: 5, h: 2.5 }, band: 3.5 },
  kitchen:     { name: 'Outdoor kitchen', group: 'Cooking & fire', d: { w: 10, h: 3 }, band: 3.5 },
  firepit:     { name: 'Fire pit, round', group: 'Cooking & fire', d: { w: 5, h: 5 }, band: 3 },
  firetable:   { name: 'Fire table, square', group: 'Cooking & fire', d: { w: 5, h: 5 }, band: 3 },
  pool:        { name: 'Pool, rectangle', group: 'Pools & spas', d: { w: 16, h: 32 }, band: 1.5 },
  pool_kidney: { name: 'Pool, kidney', group: 'Pools & spas', d: { w: 16, h: 30 }, band: 1.5 },
  hottub:      { name: 'Hot tub', group: 'Pools & spas', d: { w: 7.5, h: 7.5 }, band: 2.5 },
  playset:     { name: 'Play set with slide', group: 'Play', d: { w: 12, h: 10 }, band: 3.5 },
  swing:       { name: 'Swing set', group: 'Play', d: { w: 14, h: 6 }, band: 3.5 },
  sandbox:     { name: 'Sandbox', group: 'Play', d: { w: 6, h: 6 }, band: 2.5 },
  trampoline:  { name: 'Trampoline', group: 'Play', d: { w: 12, h: 12 }, band: 3.5 },
};
const poolT = { name: 'Pool (draw any shape)', group: 'Pools & spas', band: 1.5 };

/* line symbols for the drafting styles, white with a light tint when Color is on. The Rendered style uses the models in objects.js */
const pc = (o, tint) => (o.color && tint ? tint : '#fff');
const sw = (o, k) => n(o.u * k);
const rr = (x, y, w, h, r, fill, stroke, wd) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${wd}"` : ''}/>`;
function seat(o, x, y, w, h, rot) {
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot || 0)})">${rr(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.22, pc(o, '#E9EDF0'), INK, sw(o, 0.8))}` +
    `${rr(-w / 2 + w * 0.12, -h / 2 + h * 0.22, w * 0.76, h * 0.66, Math.min(w, h) * 0.15, '#fff', INK, sw(o, 0.5))}</g>`;
}
const poolWater = (d, o) => `<path d="${d}" fill="${o.color ? '#D7ECF6' : '#fff'}"/><path d="${d}" fill="url(#dd-water)"/>`;
const KIDNEY = (w, h) => {
  const P = (x, y) => `${n(x * w)},${n(y * h)}`;
  return `M${P(-0.05, -0.5)}C${P(0.32, -0.5)} ${P(0.5, -0.36)} ${P(0.5, -0.12)}C${P(0.5, 0.06)} ${P(0.3, 0.1)} ${P(0.32, 0.22)}C${P(0.36, 0.42)} ${P(0.2, 0.5)} ${P(0.0, 0.5)}C${P(-0.32, 0.5)} ${P(-0.5, 0.34)} ${P(-0.5, 0.1)}C${P(-0.5, -0.06)} ${P(-0.3, -0.12)} ${P(-0.36, -0.28)}C${P(-0.42, -0.46)} ${P(-0.28, -0.5)} ${P(-0.05, -0.5)}Z`;
};
const FURN = {
  table_round(it, o) {
    const R = Math.min(it.w, it.h) / 2, tr = R * 0.5, k = clamp(Math.round(2 * Math.PI * (tr + 1) / 2.4), 4, 10);
    let s = '';
    for (let i = 0; i < k; i++) { const a = 2 * Math.PI * i / k, d = tr + 0.95; s += seat(o, d * Math.cos(a), d * Math.sin(a), 1.7, 1.7, a * 180 / Math.PI + 90); }
    return s + `<circle r="${n(tr)}" fill="${pc(o, '#F1E6D6')}" stroke="${INK}" stroke-width="${sw(o, 1)}"/>`;
  },
  table_rect(it, o) {
    const tw = Math.max(2, it.w - 3.4), th = Math.max(2, it.h - 3.4), per = Math.max(1, Math.floor(tw / 2.4));
    let s = '';
    for (let i = 0; i < per; i++) { const x = -tw / 2 + tw * (i + 0.5) / per; s += seat(o, x, -th / 2 - 0.95, 1.7, 1.7, 180) + seat(o, x, th / 2 + 0.95, 1.7, 1.7, 0); }
    if (it.w >= 7.5) s += seat(o, -tw / 2 - 0.95, 0, 1.7, 1.7, 90) + seat(o, tw / 2 + 0.95, 0, 1.7, 1.7, -90);
    return s + rr(-tw / 2, -th / 2, tw, th, 0.15, pc(o, '#F1E6D6'), INK, sw(o, 1));
  },
  sofa(it, o) {
    const w = it.w, h = it.h, arm = Math.min(0.7, w * 0.1), back = h * 0.3, n3 = Math.max(1, Math.round((w - 2 * arm) / 2.2));
    let s = rr(-w / 2, -h / 2, w, h, 0.3, pc(o, '#E9EDF0'), INK, sw(o, 1)) + rr(-w / 2 + arm, -h / 2 + 0.1, w - 2 * arm, back, 0.2, '#fff', INK, sw(o, 0.5));
    for (let i = 0; i < n3; i++) { const cw = (w - 2 * arm) / n3; s += rr(-w / 2 + arm + i * cw + 0.05, -h / 2 + back + 0.15, cw - 0.1, h - back - 0.3, 0.2, '#fff', INK, sw(o, 0.5)); }
    return s;
  },
  sectional(it, o) {
    const w = it.w, h = it.h, d = Math.min(3, w * 0.35, h * 0.35);
    const L = `M${n(-w / 2)},${n(-h / 2)}H${n(w / 2)}V${n(-h / 2 + d)}H${n(-w / 2 + d)}V${n(h / 2)}H${n(-w / 2)}Z`, cush = (x, y, cw, ch) => rr(x, y, cw, ch, 0.2, '#fff', INK, sw(o, 0.5));
    let s = `<path d="${L}" fill="${pc(o, '#E9EDF0')}" stroke="${INK}" stroke-width="${sw(o, 1)}"/>`;
    const nx = Math.max(1, Math.round((w - d) / 2.3)), ny = Math.max(1, Math.round((h - d) / 2.3));
    for (let i = 0; i < nx; i++) { const cw = (w - d - 0.3) / nx; s += cush(-w / 2 + d + 0.1 + i * cw, -h / 2 + d * 0.32, cw - 0.1, d * 0.6); }
    for (let i = 0; i < ny; i++) { const ch = (h - d - 0.3) / ny; s += cush(-w / 2 + d * 0.32, -h / 2 + d + 0.1 + i * ch, d * 0.6, ch - 0.1); }
    return s + cush(-w / 2 + d * 0.32, -h / 2 + d * 0.32, d * 0.6, d * 0.6);
  },
  chair(it, o) { return seat(o, 0, 0, it.w, it.h, 0); },
  lounge(it, o) {
    const w = it.w, h = it.h;
    return rr(-w / 2, -h / 2, w, h, 0.3, pc(o, '#F3F3F3'), INK, sw(o, 0.9)) + rr(-w / 2 + 0.2, -h / 2 + 0.2, w - 0.4, h * 0.3, 0.2, '#fff', INK, sw(o, 0.5)) + rr(-w / 2 + 0.2, -h / 2 + h * 0.3 + 0.3, w - 0.4, h * 0.7 - 0.5, 0.2, '#fff', INK, sw(o, 0.5));
  },
  bench(it, o) {
    const w = it.w, h = it.h;
    let sl = '';
    for (let y = -h / 2 + h / 4; y < h / 2 - 0.05; y += h / 4) sl += `M${n(-w / 2 + 0.1)},${n(y)}H${n(w / 2 - 0.1)}`;
    return rr(-w / 2, -h / 2, w, h, 0.1, pc(o, '#F1E6D6'), INK, sw(o, 0.9)) + `<path d="${sl}" stroke="${INK}" stroke-width="${sw(o, 0.5)}"/>`;
  },
  umbrella(it, o) {
    const R = Math.min(it.w, it.h) / 2, k = 8;
    let s = '';
    for (let i = 0; i < k; i++) {
      const a0 = 2 * Math.PI * i / k, a1 = 2 * Math.PI * (i + 1) / k;
      s += `<path d="M0,0L${n(R * Math.cos(a0))},${n(R * Math.sin(a0))}L${n(R * Math.cos(a1))},${n(R * Math.sin(a1))}Z" fill="${pc(o, '#FBF8F2')}" stroke="${INK}" stroke-width="${sw(o, 0.6)}" stroke-linejoin="round"/>`;
    }
    return s + `<circle r="${n(Math.max(0.2, R * 0.06))}" fill="${INK}"/>`;
  },
  pergola(it, o) {
    const w = it.w, h = it.h, ps = 0.55;
    let raft = '', s = '';
    for (let x = -w / 2 + 0.6; x < w / 2; x += 1) raft += `M${n(x)},${n(-h / 2 - 0.6)}V${n(h / 2 + 0.6)}`;
    s += `<path d="${raft}" stroke="${INK}" stroke-width="${sw(o, 0.7)}"/><path d="M${n(-w / 2 - 0.9)},${n(-h / 2 + 0.3)}H${n(w / 2 + 0.9)}M${n(-w / 2 - 0.9)},${n(h / 2 - 0.3)}H${n(w / 2 + 0.9)}" stroke="${INK}" stroke-width="${sw(o, 1.2)}"/>`;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s += rr(x * (w / 2 - 0.3) - ps / 2, y * (h / 2 - 0.3) - ps / 2, ps, ps, 0, INK);
    return s;
  },
  grill(it, o) {
    const w = it.w, h = it.h, bw = w * 0.55;
    let gr = '';
    for (let x = -bw / 2 + 0.25; x < bw / 2; x += 0.25) gr += `M${n(x)},${n(-h / 2 + 0.35)}V${n(h / 2 - 0.35)}`;
    return rr(-w / 2, -h / 2 + 0.3, w, h - 0.6, 0.1, pc(o, '#F3F3F3'), INK, sw(o, 0.8)) + rr(-bw / 2, -h / 2, bw, h, 0.4, '#fff', INK, sw(o, 1)) + `<path d="${gr}" stroke="${INK}" stroke-width="${sw(o, 0.4)}"/>`;
  },
  kitchen(it, o) {
    const w = it.w, h = it.h;
    let gr = '';
    for (let x = -w * 0.32 + 0.25; x < -w * 0.02; x += 0.25) gr += `M${n(x)},${n(-h / 2 + 0.55)}V${n(h / 2 - 0.55)}`;
    return rr(-w / 2, -h / 2, w, h, 0.1, pc(o, '#F3F1EC'), INK, sw(o, 1)) + rr(-w * 0.32, -h / 2 + 0.35, w * 0.3, h - 0.7, 0.3, '#fff', INK, sw(o, 0.8)) + `<path d="${gr}" stroke="${INK}" stroke-width="${sw(o, 0.4)}"/>` +
      rr(w * 0.12, -h / 2 + 0.45, w * 0.18, h - 0.9, 0.3, '#fff', INK, sw(o, 0.7)) + `<circle cx="${n(w * 0.21)}" cy="0" r="0.1" fill="${INK}"/>`;
  },
  firepit(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${pc(o, '#EDE6DA')}" stroke="${INK}" stroke-width="${sw(o, 1)}"/><circle r="${n(R * 0.62)}" fill="#fff" stroke="${INK}" stroke-width="${sw(o, 0.8)}"/>` +
      `<path d="M${n(-R * 0.25)},${n(R * 0.2)}q${n(R * 0.1)},${n(-R * 0.45)} ${n(R * 0.25)},${n(-R * 0.5)}q${n(R * 0.15)},${n(R * 0.3)} ${n(R * 0.25)},${n(R * 0.5)}" fill="none" stroke="${INK}" stroke-width="${sw(o, 0.7)}"/>`;
  },
  firetable(it, o) {
    const w = it.w, h = it.h;
    return rr(-w / 2, -h / 2, w, h, 0.2, pc(o, '#EDEDEA'), INK, sw(o, 1)) + rr(-w * 0.32, -h * 0.32, w * 0.64, h * 0.64, 0.2, '#fff', INK, sw(o, 0.7));
  },
  pool(it, o) {
    const w = it.w, h = it.h, c = 1.2, d = `M${n(-w / 2 + c)},${n(-h / 2 + c)}H${n(w / 2 - c)}V${n(h / 2 - c)}H${n(-w / 2 + c)}Z`;
    let st = '';
    for (let i = 1; i <= 3; i++) st += `M${n(-w / 2 + c)},${n(-h / 2 + c + i * 1)}H${n(-w / 2 + c + Math.min(6, w * 0.4))}`;
    return rr(-w / 2, -h / 2, w, h, 0.4, pc(o, '#F1EFEA'), INK, sw(o, 1)) + poolWater(d, o) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw(o, 1)}"/><path d="${st}" stroke="${INK}" stroke-opacity="1" stroke-width="${sw(o, 0.7)}"/>`;
  },
  pool_kidney(it, o) {
    const w = it.w, h = it.h, inner = KIDNEY(w - 2.4, h - 2.4);
    return `<path d="${KIDNEY(w, h)}" fill="${pc(o, '#F1EFEA')}" stroke="${INK}" stroke-width="${sw(o, 1)}"/>` + poolWater(inner, o) + `<path d="${inner}" fill="none" stroke="${INK}" stroke-width="${sw(o, 1)}"/>`;
  },
  hottub(it, o) {
    const w = it.w, h = it.h, c = 0.8;
    const d = `M${n(-w / 2 + c + 0.6)},${n(-h / 2 + c)}H${n(w / 2 - c - 0.6)}Q${n(w / 2 - c)},${n(-h / 2 + c)} ${n(w / 2 - c)},${n(-h / 2 + c + 0.6)}V${n(h / 2 - c - 0.6)}Q${n(w / 2 - c)},${n(h / 2 - c)} ${n(w / 2 - c - 0.6)},${n(h / 2 - c)}H${n(-w / 2 + c + 0.6)}Q${n(-w / 2 + c)},${n(h / 2 - c)} ${n(-w / 2 + c)},${n(h / 2 - c - 0.6)}V${n(-h / 2 + c + 0.6)}Q${n(-w / 2 + c)},${n(-h / 2 + c)} ${n(-w / 2 + c + 0.6)},${n(-h / 2 + c)}Z`;
    let s = rr(-w / 2, -h / 2, w, h, 1, pc(o, '#EFE8DE'), INK, sw(o, 1)) + poolWater(d, o) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw(o, 0.8)}"/><circle r="${n(Math.min(w, h) * 0.22)}" fill="none" stroke="${INK}" stroke-opacity="1" stroke-width="${sw(o, 0.6)}"/>`;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s += `<circle cx="${n(x * (w / 2 - c - 0.7))}" cy="${n(y * (h / 2 - c - 0.7))}" r="0.15" fill="${INK}"/>`;
    return s;
  },
  playset(it, o) {
    const w = it.w, h = it.h, dk = Math.min(w * 0.4, h * 0.55), x0 = -w / 2, y0 = -h / 2;
    let s = rr(x0 + dk - 0.2, y0 + dk * 0.3, w - dk + 0.2, 1.8, 0.9, pc(o, '#E6F2E9'), INK, sw(o, 0.9)) + `<path d="M${n(x0 + dk)},${n(y0 + dk * 0.3 + 0.9)}H${n(w / 2 - 0.9)}" stroke="${INK}" stroke-width="${sw(o, 0.5)}"/>`;   // the slide
    s += rr(x0 + dk * 0.2, y0 + dk - 0.1, dk * 0.6, h - dk + 0.1, 0.1, pc(o, '#F1E6D6'), INK, sw(o, 0.8));                                                                                                                       // the climbing wall
    for (let y = y0 + dk + 0.6; y < h / 2 - 0.2; y += 0.8) s += `<circle cx="${n(x0 + dk * 0.35)}" cy="${n(y)}" r="0.14" fill="${pc(o, INK)}"/><circle cx="${n(x0 + dk * 0.65)}" cy="${n(y + 0.4)}" r="0.14" fill="${pc(o, INK)}"/>`;
    return s + rr(x0, y0, dk, dk, 0.1, pc(o, '#F1E6D6'), INK, sw(o, 1)) +
      `<path d="M${n(x0)},${n(y0)}L${n(x0 + dk / 2)},${n(y0 + dk / 2)}L${n(x0 + dk)},${n(y0)}M${n(x0)},${n(y0 + dk)}L${n(x0 + dk / 2)},${n(y0 + dk / 2)}L${n(x0 + dk)},${n(y0 + dk)}" stroke="${INK}" stroke-width="${sw(o, 0.7)}" fill="none"/>`;
  },
  swing(it, o) {
    const w = it.w, h = it.h, n2 = Math.max(1, Math.round((w - 2) / 3.2));
    let s = `<path d="M${n(-w / 2)},${n(-h / 2)}L${n(-w / 2 + 1)},0L${n(-w / 2)},${n(h / 2)}M${n(w / 2)},${n(-h / 2)}L${n(w / 2 - 1)},0L${n(w / 2)},${n(h / 2)}" stroke="${INK}" stroke-width="${sw(o, 1.2)}" fill="none" stroke-linecap="round"/><path d="M${n(-w / 2 + 1)},0H${n(w / 2 - 1)}" stroke="${INK}" stroke-width="${sw(o, 1.4)}"/>`;
    for (let i = 0; i < n2; i++) s += rr(-w / 2 + 1 + (w - 2) * (i + 0.5) / n2 - 0.8, -0.35, 1.6, 0.7, 0.2, '#fff', INK, sw(o, 0.6));
    return s;
  },
  sandbox(it, o) {
    const w = it.w, h = it.h;
    return rr(-w / 2, -h / 2, w, h, 0.1, pc(o, '#F1E6D6'), INK, sw(o, 1)) + rr(-w / 2 + 0.4, -h / 2 + 0.4, w - 0.8, h - 0.8, 0.05, '#fff', INK, sw(o, 0.5)) + rr(-w / 2 + 0.4, -h / 2 + 0.4, w - 0.8, h - 0.8, 0.05, 'url(#dd-dots)');
  },
  trampoline(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${pc(o, '#E6F0F8')}" stroke="${INK}" stroke-width="${sw(o, 1)}"/><circle r="${n(R * 0.82)}" fill="#fff" stroke="${INK}" stroke-width="${sw(o, 0.6)}"/>` +
      `<circle r="${n(R * 0.95)}" fill="none" stroke="${INK}" stroke-opacity="1" stroke-width="${sw(o, 0.5)}" stroke-dasharray="${n(R * 0.08)} ${n(R * 0.08)}"/>`;
  },
};

for (const [k, v] of Object.entries(FURN_T)) T[k] = Object.assign({ id: k, kind: 'box', furn: true }, v, { d: Object.assign({}, v.d) });
T.poolShape = Object.assign({ id: 'poolShape', kind: 'shape', furn: true, d: { smooth: true } }, poolT);


/* ------------------------------------------------------------------ generated textures
 * Realistic surfaces (turf, mulch, gravel, concrete, foliage, stone grain) are small bitmap tiles painted once at
 * start-up and used by the SVG patterns below. They are seeded, so every run and every export looks the same, each
 * tile wraps seamlessly, and nothing is downloaded. If a canvas is not available the vector fallbacks are used. */
function mixHex(a, b, t) {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t);
  return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
}
const rgbOf = (hex) => { const v = parseInt(hex.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
/* smooth noise in 0..1 that repeats every `size` pixels (so a tile made from it has no seams) */
function tileNoise(size, cells, rng) {
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  const out = new Float32Array(size * size), k = cells / size;
  const xi = new Int32Array(size), xj = new Int32Array(size), xt = new Float32Array(size);
  for (let x = 0; x < size; x++) { const f = x * k, i = Math.floor(f), t = f - i; xi[x] = i % cells; xj[x] = (i + 1) % cells; xt[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < size; y++) {
    const r0 = xi[y] * cells, r1 = xj[y] * cells, ty = xt[y], row = y * size;
    for (let x = 0; x < size; x++) {
      const a = g[r0 + xi[x]], b = g[r0 + xj[x]], c = g[r1 + xi[x]], d = g[r1 + xj[x]], tx = xt[x];
      out[row + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    }
  }
  return out;
}
/* run draw(x, y) for the point and for its wrapped copies, so shapes that cross an edge continue on the other side */
function wrapped(S, x, y, pad, draw) {
  for (const ox of x < pad ? [0, S] : x > S - pad ? [0, -S] : [0]) for (const oy of y < pad ? [0, S] : y > S - pad ? [0, -S] : [0]) draw(x + ox, y + oy);
}
/* a grass's library color, pulled toward the deeper, less yellow green real turf has from above */
const turfColor = (c) => tone(c, 0.24, -0.055, 4);
function makeTextures() {
  if (typeof document === 'undefined') return null;
  try {
    const R = rngFor('textures'), out = {};
    const canvas = (S) => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
    { const g = canvas(2)[1]; g.fillStyle = '#336699'; g.fillRect(0, 0, 2, 2); const q = g.getImageData(0, 0, 2, 2).data; if ([51, 102, 153, 255].some((v, i) => Math.abs(q[i] - v) > 5)) return null; }   // some privacy settings scramble what a canvas hands back
    /* a light/dark overlay: v > 0 paints `hi` and v < 0 paints `lo`, each as strong as |v| */
    const overlay = (S, fn, hi, lo, aHi, aLo) => {
      const [c, g] = canvas(S), im = g.createImageData(S, S), px = im.data;
      for (let i = 0; i < S * S; i++) {
        const v = fn(i), col = v > 0 ? hi : lo, a = Math.min(1, Math.abs(v)) * (v > 0 ? aHi : aLo);
        px[i * 4] = col[0]; px[i * 4 + 1] = col[1]; px[i * 4 + 2] = col[2]; px[i * 4 + 3] = Math.round(a * 255);
      }
      g.putImageData(im, 0, 0);
      return [c, g];
    };
    /* an opaque tile: base color pushed lighter or darker by v */
    const solid = (S, base, fn, amt) => {
      const [c, g] = canvas(S), im = g.createImageData(S, S), px = im.data, b = rgbOf(base);
      for (let i = 0; i < S * S; i++) { const v = 1 + fn(i) * amt; px[i * 4] = Math.min(255, b[0] * v); px[i * 4 + 1] = Math.min(255, b[1] * v); px[i * 4 + 2] = Math.min(255, b[2] * v); px[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0);
      return [c, g];
    };

    /* turf: mottled tone, fine grain and thousands of short blades; laid over each grass's own color */
    {
      const S = 384, a = tileNoise(S, 5, R), b = tileNoise(S, 16, R), c2 = tileNoise(S, 56, R);
      const [c, g] = overlay(S, (i) => (a[i] - 0.5) * 0.2 + (b[i] - 0.5) * 0.85 + (c2[i] - 0.5) * 0.95 + (R() - 0.5) * 0.7, [204, 232, 104], [0, 70, 20], 0.15, 0.2);
      g.lineCap = 'round';
      for (let i = 0; i < 9000; i++) {
        const x = R() * S, y = R() * S, ang = -Math.PI / 2 + (R() - 0.5) * 1.5, L = 2 + R() * 4.5, lit = R() < 0.5;
        g.strokeStyle = lit ? `rgba(214,244,104,${0.05 + R() * 0.1})` : `rgba(0,62,14,${0.05 + R() * 0.1})`;
        g.lineWidth = 0.8 + R() * 0.6;
        wrapped(S, x, y, 8, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(ang) * L, py + Math.sin(ang) * L); g.stroke(); });
      }
      out.turf = c.toDataURL('image/png');
    }
    /* large, soft tone changes for big lawns: the tile covers 160 ft, more than most yards, so it does not come around again */
    {
      const S = 128, a = tileNoise(S, 6, R), b = tileNoise(S, 13, R);
      out.mottle = overlay(S, (i) => (a[i] - 0.5) * 1.5 + (b[i] - 0.5) * 0.9, [222, 244, 110], [0, 66, 20], 0.12, 0.12)[0].toDataURL('image/png');
    }
    /* foliage: leaf clusters, each lit on its sunny side with a dark gap behind it; laid over each canopy's own color */
    const foliageTile = (hi, lo) => {
      const S = 256, a = tileNoise(S, 6, R), b = tileNoise(S, 24, R);
      const [c, g] = overlay(S, (i) => (a[i] - 0.5) * 0.9 + (b[i] - 0.5) * 0.8 + (R() - 0.5) * 0.4, hi, lo, 0.09, 0.13);
      const rgba = (col, al) => `rgba(${col[0]},${col[1]},${col[2]},${al})`;
      for (let i = 0; i < 1500; i++) {
        const x = R() * S, y = R() * S, r = 2.2 + R() * 6;
        wrapped(S, x, y, 12, (px, py) => {
          let gr = g.createRadialGradient(px - r * 0.3, py + r * 0.3, 0, px - r * 0.3, py + r * 0.3, r);   // the dark gap on the side away from the sun
          gr.addColorStop(0, rgba(lo, 0.2)); gr.addColorStop(0.6, rgba(lo, 0.08)); gr.addColorStop(1, rgba(lo, 0));
          g.fillStyle = gr; g.beginPath(); g.arc(px - r * 0.3, py + r * 0.3, r, 0, 6.3); g.fill();
          gr = g.createRadialGradient(px + r * 0.3, py - r * 0.3, 0, px + r * 0.3, py - r * 0.3, r * 0.7);      // the sunlit leaf faces
          gr.addColorStop(0, rgba(hi, 0.2)); gr.addColorStop(1, rgba(hi, 0));
          g.fillStyle = gr; g.beginPath(); g.arc(px + r * 0.3, py - r * 0.3, r * 0.7, 0, 6.3); g.fill();
        });
      }
      return c.toDataURL('image/png');
    };
    out.leaf = foliageTile([206, 240, 96], [0, 46, 14]);
    out.leafN = foliageTile([255, 244, 206], [26, 12, 10]);
    /* grain: fine light/dark speckle that takes the flatness out of stone, brick, wood and concrete */
    {
      const S = 256, b = tileNoise(S, 20, R), a = tileNoise(S, 5, R);
      const [c] = overlay(S, (i) => (a[i] - 0.5) * 0.12 + (b[i] - 0.5) * 0.45 + (R() - 0.5) * 1.3, [255, 248, 230], [20, 12, 4], 0.06, 0.12);
      out.grain = c.toDataURL('image/png');
    }
    /* small pieces laid one to a cell in shuffled order, so they cover evenly and no odd cluster stands out when the tile comes around again */
    const strew = (S, cell, fn) => {
      const m = Math.round(S / cell), q = Array.from({ length: m * m }, (_, i) => i);
      for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; }
      for (const i of q) { const u = i % m, v = Math.floor(i / m); fn((u + 0.5 + (R() - 0.5) * 0.9) * S / m, (v + 0.5 + (R() - 0.5) * 0.9) * S / m, (u * 0.5698 + v * 0.7549 + R() * 0.45) % 1); }   // the last number picks a color: neighbors differ
    };
    /* mulch: shredded bark chips with their own small shadows */
    {
      const S = 512, a = tileNoise(S, 14, R);
      const [c, g] = solid(S, '#633D25', (i) => (a[i] - 0.5) * 1.2 + (R() - 0.5), 0.1);
      const chips = ['#6E4429', '#5B3721', '#77492B', '#55331F', '#7E4F2F', '#663F26', '#845432', '#5F3A23'];
      strew(S, 5, (x, y, q) => {
        const ang = R() * Math.PI, L = 4 + R() * 8, w = 1.4 + R() * 2.2, col = chips[Math.floor(q * chips.length)];
        wrapped(S, x, y, 12, (px, py) => {
          g.save(); g.translate(px, py); g.rotate(ang);
          g.fillStyle = 'rgba(16,6,2,0.2)'; g.fillRect(-L / 2 - 0.6, -w / 2 + 0.9, L, w);
          g.fillStyle = col; g.fillRect(-L / 2, -w / 2, L, w);
          g.fillStyle = 'rgba(255,230,190,0.06)'; g.fillRect(-L / 2, -w / 2, L, w * 0.35);
          g.restore();
        });
      });
      out.mulch = c.toDataURL('image/jpeg', 0.86);
    }
    /* soil, concrete, sand: mottled, speckled flats */
    {
      const S = 512, a = tileNoise(S, 27, R), b = tileNoise(S, 96, R), c2 = tileNoise(S, 41, R);
      out.soil = solid(S, '#4B3828', (i) => (a[i] - 0.5) * 0.6 + (c2[i] - 0.5) * 0.5 + (b[i] - 0.5) * 0.8 + (R() - 0.5) * 1.2, 0.13)[0].toDataURL('image/jpeg', 0.84);
      out.sand = solid(S, '#E2D2A4', (i) => (c2[i] - 0.5) * 0.3 + (b[i] - 0.5) * 0.35 + (R() - 0.5) * 0.9, 0.09)[0].toDataURL('image/jpeg', 0.86);
    }
    {
      const S = 512, a = tileNoise(S, 9, R), b = tileNoise(S, 31, R);
      const [c, g] = solid(S, '#CFCCC4', (i) => (a[i] - 0.5) * 0.9 + (b[i] - 0.5) * 0.5 + (R() - 0.5) * 0.7, 0.045);
      for (let i = 0; i < 2000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(90,86,78,0.14)' : 'rgba(255,255,255,0.15)'; g.fillRect(R() * S, R() * S, 1 + R(), 1 + R()); }
      out.concrete = c.toDataURL('image/jpeg', 0.88);
    }
    /* gravel: packed pebbles, each with a shadow and a highlight */
    {
      const S = 512;
      const [c, g] = solid(S, '#A8A093', () => R() - 0.5, 0.1);
      const peb = ['#C9C2B4', '#BBB3A4', '#D2CCBF', '#B0A899', '#C4BBA9', '#AAA294', '#CDC5B7', '#B6AE9F', '#C0B8AB'];
      strew(S, 5.34, (x, y, q) => {
        const rx = 1.8 + R() * 3.4, ry = rx * (0.6 + R() * 0.35), ang = R() * Math.PI, col = peb[Math.floor(q * peb.length)];
        wrapped(S, x, y, 8, (px, py) => {
          g.fillStyle = 'rgba(30,26,20,0.22)'; g.beginPath(); g.ellipse(px - 0.7, py + 0.8, rx, ry, ang, 0, 6.3); g.fill();
          g.fillStyle = col; g.beginPath(); g.ellipse(px, py, rx, ry, ang, 0, 6.3); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.ellipse(px + rx * 0.25, py - ry * 0.25, rx * 0.45, ry * 0.4, ang, 0, 6.3); g.fill();
        });
      });
      out.gravel = c.toDataURL('image/jpeg', 0.86);
    }
    for (const k of Object.keys(out)) if (!/^data:image\//.test(out[k]) || out[k].length < 200) return null;
    return out;
  } catch (e) { return null; }
}
const TX = makeTextures();
/* how many feet one copy of each ground texture covers */
const TEX_FT = { turf: 10, mulch: 8, soil: 12, sand: 12, gravel: 6, concrete: 12 };

/* ------------------------------------------------------------------ shared defs (patterns, filters) */
const TEX_CUTS = 9;   // how many differently placed copies of each ground texture there are (ld-mulch-0 … ld-mulch-8), see unrepeat
function makeDefs() {
  const R = rngFor('defs');
  const pat = (id, w, h, body, extra) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"${extra || ''}>${body}</pattern>`;
  const specks = (w, h, count, colors, rmin, rmax) => {
    let s = '';
    for (let i = 0; i < count; i++) s += `<circle cx="${n(R() * w)}" cy="${n(R() * h)}" r="${n(rmin + R() * (rmax - rmin))}" fill="${colors[i % colors.length]}"/>`;
    return s;
  };
  let d = '';
  const img = (id, key, size) => `<image id="${id}" width="${size}" height="${size}" preserveAspectRatio="none" href="${TX[key]}"/>`;
  /* fine grain laid straight over a tile (4 ft image, repeated to cover larger tiles); a nested pattern here leaves gaps on stroked paths */
  const grain = (w, h) => { if (!TX) return ''; let g = ''; for (let x = 0; x < w; x += 4) for (let y = 0; y < h; y += 4) g += `<use href="#tx-grain" x="${x}" y="${y}"/>`; return g; };
  if (TX) {
    d += Object.keys(TEX_FT).map((k) => img('tx-' + k, k, TEX_FT[k])).join('') + img('tx-mottle', 'mottle', 160) + img('tx-leaf', 'leaf', 7) + img('tx-leafN', 'leafN', 7) + img('tx-grain', 'grain', 4);
    // lawns: each grass keeps its own (muted, natural) color under the shared turf texture; mowing stripes are only a hint
    for (const p of PLANTS.filter((x) => x.t === 'turf')) d += pat('ld-lawn-' + p.id, 10, 10, `<rect width="10" height="10" fill="${turfColor(p.c)}"/><use href="#tx-turf"/><rect width="5" height="10" fill="#0A2A0A" fill-opacity="0.055"/><rect x="5" width="5" height="10" fill="#F4FFD0" fill-opacity="0.11"/>`);
    d += pat('ld-mottle', 160, 160, '<use href="#tx-mottle"/>');
    // the same grass without its texture, and copies of each texture cut from other places at other angles, for surfaces too big for one tile (see unrepeat)
    for (const p of PLANTS.filter((x) => x.t === 'turf')) d += pat('ld-stripe-' + p.id, 10, 10, `<rect width="10" height="10" fill="${turfColor(p.c)}"/><rect width="5" height="10" fill="#0A2A0A" fill-opacity="0.055"/><rect x="5" width="5" height="10" fill="#F4FFD0" fill-opacity="0.11"/>`);
    for (const [k, S] of Object.entries(TEX_FT)) for (let i = 0; i < TEX_CUTS; i++) d += pat(`ld-${k}-${i}`, S, S, `<use href="#tx-${k}"/>`, ` patternTransform="translate(${n(R() * S)} ${n(R() * S)}) rotate(${n(k === 'turf' ? (R() - 0.5) * 40 : R() * 360)})"`);
    d += pat('ld-joints', 5, 5, '<path d="M0,0H5M0,0V5" stroke="#8F8A7E" stroke-width="0.09"/><path d="M0.07,0.07H5M0.07,0.07V5" stroke="#fff" stroke-opacity="0.35" stroke-width="0.05"/>');
    for (const k of ['mulch', 'soil', 'gravel']) d += pat('ld-' + k, TEX_FT[k], TEX_FT[k], `<use href="#tx-${k}"/>`);
    d += pat('ld-grain', 4, 4, '<use href="#tx-grain"/>') + pat('ld-leafA', 7, 7, '<use href="#tx-leaf"/>') + pat('ld-leafB', 3, 3, '<use href="#tx-leaf" transform="scale(0.42857)"/>');
    d += pat('ld-leafy', 3, 3, '<use href="#tx-leaf" transform="scale(0.42857)"/>');
    d += pat('ld-leafNA', 7, 7, '<use href="#tx-leafN"/>') + pat('ld-leafNB', 3, 3, '<use href="#tx-leafN" transform="scale(0.42857)"/>');
  } else {
    for (const p of PLANTS.filter((x) => x.t === 'turf')) {
      const a = turfColor(p.c), b = shade(a, 0.06);
      d += pat('ld-lawn-' + p.id, 10, 10, `<rect width="5" height="10" fill="${a}"/><rect x="5" width="5" height="10" fill="${b}"/>` + specks(10, 10, 140, [shade(a, -0.18), shade(a, 0.2), shade(a, -0.08)], 0.04, 0.09));
    }
    d += pat('ld-mulch', 3, 3, `<rect width="3" height="3" fill="#6B4A32"/>` + specks(3, 3, 70, ['#4E3322', '#87603F', '#5C3D28', '#9A7150'], 0.05, 0.12));
    d += pat('ld-soil', 2, 2, `<rect width="2" height="2" fill="#5D4330"/>` + specks(2, 2, 30, ['#4A3424', '#715239'], 0.04, 0.09));
    d += pat('ld-gravel', 2, 2, `<rect width="2" height="2" fill="#D8D1C2"/>` + specks(2, 2, 60, ['#B9AF9C', '#EDE7DA', '#A39985', '#CFC6B4'], 0.05, 0.13));
    d += pat('ld-leafy', 1.2, 1.2, specks(1.2, 1.2, 26, ['rgba(0,0,0,.22)', 'rgba(255,255,255,.18)', 'rgba(0,0,0,.12)'], 0.06, 0.16));
    d += pat('ld-grain', 4, 4, '') + pat('ld-leafA', 7, 7, '') + pat('ld-leafB', 3, 3, '') + pat('ld-leafNA', 7, 7, '') + pat('ld-leafNB', 3, 3, '') + pat('ld-mottle', 37, 37, '');
  }
  d += pat('ld-concrete', 5, 5, (TX ? '<use href="#tx-concrete"/>' : `<rect width="5" height="5" fill="#D9D6CE"/>` + specks(5, 5, 50, ['#CBC7BD', '#E4E1DA'], 0.04, 0.1)) +
    `<path d="M0,0H5M0,0V5" stroke="#8F8A7E" stroke-width="0.09"/><path d="M0.07,0.07H5M0.07,0.07V5" stroke="#fff" stroke-opacity="0.35" stroke-width="0.05"/>`);
  {
    const tones = ['#A64B32', '#9B4530', '#B0573B', '#A1492F', '#8E3F2B', '#B5603F', '#964431'];
    let body = '<rect width="4" height="4" fill="#7A3625"/>';
    for (let r = 0; r < 12; r++) for (let c = -1; c < 6; c++) {
      const x = c * 0.6667 + (r % 2 ? 0.3333 : 0) + 0.02, y = r * 0.3333 + 0.02, key = ((c + 6) % 6) * 7 + r * 13;
      body += `<rect x="${n(x)}" y="${n(y)}" width="0.627" height="0.293" fill="${tones[(key * 31 + (key >> 2)) % tones.length]}"/>`;
    }
    d += pat('ld-brick', 4, 4, body + grain(4, 4));
  }
  let pv = '<rect width="2" height="2" fill="#8F877A"/>';
  pv = '<rect width="4" height="4" fill="#8F877A"/>';
  ['#C9C1B2', '#BDB4A3', '#D3CCBE', '#C3BAA8', '#CEC6B6', '#B8AF9E', '#D6CFC2', '#C0B7A6'].forEach((c, i, all) => { for (let k = 0; k < 2; k++) { const j = i + k * 8, x = j % 4, y = Math.floor(j / 4); pv += `<rect x="${x + 0.04}" y="${y + 0.04}" width="0.92" height="0.92" rx="0.06" fill="${all[(i * 3 + k * 5 + y) % all.length]}"/>`; } });
  d += pat('ld-pavers', 4, 4, pv + grain(4, 4));
  // flagstone: jittered grid, edges kept straight so the tile repeats
  {
    const S = 6, G = 3, c = S / G, pts = [];
    for (let i = 0; i <= G; i++) { pts.push([]); for (let j = 0; j <= G; j++) { const edge = i === 0 || j === 0 || i === G || j === G; pts[i].push([j * c + (edge ? 0 : (R() - 0.5) * c * 0.6), i * c + (edge ? 0 : (R() - 0.5) * c * 0.6)]); } }
    const tones = ['#C7B79C', '#B9A88B', '#D2C4AA', '#AE9D82', '#C2B08F', '#D9CCB4'];
    let body = `<rect width="${S}" height="${S}" fill="#7E7466"/>`;
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const q = [pts[i][j], pts[i][j + 1], pts[i + 1][j + 1], pts[i + 1][j]];
      const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
      const sh = q.map((p) => [cx + (p[0] - cx) * 0.93, cy + (p[1] - cy) * 0.93]);
      body += `<path d="${ptsD(sh)}Z" fill="${tones[(i * 3 + j * 5) % tones.length]}"/>`;
    }
    d += pat('ld-flagstone', S, S, body + grain(S, S));
  }
  // cut stone (ashlar)
  {
    let body = '<rect width="8" height="6" fill="#8C8273"/>';
    const tones = ['#CFC6B4', '#BDB29C', '#D8D0BF', '#C6BBA5', '#B4A994'];
    let k = 0;
    for (let y = 0; y < 6; y += 2) {
      let x = 0;
      const cuts = [0];
      while (x < 8) { x += 1.5 + R() * 2; cuts.push(Math.min(8, x)); }
      if (8 - cuts[cuts.length - 2] < 1) cuts.splice(cuts.length - 2, 1);
      for (let i = 0; i < cuts.length - 1; i++) body += `<rect x="${n(cuts[i] + 0.05)}" y="${y + 0.05}" width="${n(cuts[i + 1] - cuts[i] - 0.1)}" height="1.9" fill="${tones[k++ % tones.length]}"/>`;
    }
    d += pat('ld-stone', 8, 6, body + grain(8, 6));
  }
  // deck boards with staggered end joints
  {
    let body = '<rect width="12" height="1.5" fill="#5E4129"/>';
    const tones = ['#B98A5A', '#A97B4D', '#C29462'];
    [[0, 5], [0, 9], [0, 3]].forEach(([, j], r) => {
      const y = r * 0.5;
      body += `<rect x="0" y="${y + 0.03}" width="${j - 0.03}" height="0.44" fill="${tones[r]}"/><rect x="${j + 0.03}" y="${y + 0.03}" width="${12 - j - 0.03}" height="0.44" fill="${tones[(r + 1) % 3]}"/>`;
    });
    body += specks(12, 1.5, 40, ['rgba(70,40,15,.25)'], 0.02, 0.05);
    d += pat('ld-deck', 12, 1.5, body + grain(12, 1.5));
  }
  d += pat('ld-asphalt', 4, 4, grain(4, 4));
  d += TX ? pat('ld-sand', TEX_FT.sand, TEX_FT.sand, '<use href="#tx-sand"/>') : pat('ld-sand', 1.5, 1.5, '<rect width="1.5" height="1.5" fill="#E8D7A8"/>' + specks(1.5, 1.5, 24, ['#D6C28E', '#F2E6C4', '#CBB57D'], 0.03, 0.07));
  d += pat('dd-water', 3, 1.5, `<path d="M0,0.75q0.75,-0.35 1.5,0t1.5,0" stroke="${INK}" stroke-width="0.05" fill="none"/>`);
  // drafting hatches (black ink)
  d += pat('dd-dots', 1.2, 1.2, `<circle cx="0.3" cy="0.4" r="0.06" fill="${INK}"/><circle cx="0.9" cy="1" r="0.05" fill="${INK}"/>`);
  d += pat('dd-sparse', 3, 3, `<circle cx="0.6" cy="0.8" r="0.07" fill="${INK}" fill-opacity="0.6"/><circle cx="2.2" cy="2.3" r="0.07" fill="${INK}" fill-opacity="0.6"/><circle cx="2.4" cy="0.7" r="0.06" fill="${INK}" fill-opacity="0.6"/>`);
  d += pat('dd-grid', 4, 4, `<path d="M0,0H4M0,0V4" stroke="${INK}" stroke-width="0.07"/>`);
  d += pat('dd-brick', 1.333, 0.667, `<path d="M0,0H1.333M0,0.333H1.333M0.667,0V0.333M0,0.333V0.667M1.333,0.333V0.667" stroke="${INK}" stroke-width="0.05"/>`);
  d += pat('dd-flag', 6, 6, `<path d="M0,0H6M0,0V6M2.1,0L1.8,2.2L0,2.4M1.8,2.2L4.2,2.6L4,0M4.2,2.6L6,2.2M1.8,2.2L2.3,4.3L0,4.1M2.3,4.3L4.4,4L4.2,2.6M4.4,4L6,4.2M2.3,4.3L2,6M4.4,4L4.1,6" stroke="${INK}" stroke-width="0.07" fill="none"/>`);
  d += pat('dd-stone', 8, 6, `<path d="M0,0H8M0,2H8M0,4H8M0,0V2M3,0V2M5.4,0V2M1.6,2V4M4.4,2V4M6.8,2V4M0,4V6M2.5,4V6M5.8,4V6" stroke="${INK}" stroke-width="0.07" fill="none"/>`);
  d += pat('dd-pavers', 2, 2, `<path d="M0,0H2M0,1H2M0,0V2M1,0V2" stroke="${INK}" stroke-width="0.05"/>`);
  d += pat('dd-gravel', 1.6, 1.6, `<circle cx="0.4" cy="0.4" r="0.12" fill="none" stroke="${INK}" stroke-width="0.04"/><circle cx="1.2" cy="1.1" r="0.08" fill="none" stroke="${INK}" stroke-width="0.04"/><circle cx="1.1" cy="0.3" r="0.04" fill="${INK}"/>`);
  d += pat('dd-hatch', 0.5, 1, `<path d="M0.25,0V1" stroke="${INK}" stroke-width="0.05"/>`);
  // filters and gradients
  d += '<filter id="ld-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.45"/></filter>';
  d += '<filter id="ld-softw" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="0.35"/></filter>';
  d += '<radialGradient id="ld-dome" cx="0.66" cy="0.32" r="0.86"><stop offset="0" stop-color="#FFF3A8" stop-opacity="0.26"/><stop offset="0.38" stop-color="#FFF3A8" stop-opacity="0.04"/><stop offset="0.62" stop-color="#021208" stop-opacity="0.1"/><stop offset="1" stop-color="#021208" stop-opacity="0.52"/></radialGradient>';
  // crowns: a warm light on the sunny shoulder that fades out well inside the edge; fruit: a round, shaded body
  d += '<radialGradient id="ld-sunlit" cx="0.68" cy="0.3" r="0.42"><stop offset="0" stop-color="#FFF6B8" stop-opacity="0.2"/><stop offset="1" stop-color="#FFF6B8" stop-opacity="0"/></radialGradient>';
  for (const [k, c, op] of [['D', '#130D06', 0.1], ['L', '#FFF7E6', 0.13]]) d += `<radialGradient id="ld-blot${k}"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="0.5" stop-color="${c}" stop-opacity="${op * 0.6}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;   // weather stains
  d += '<radialGradient id="ld-shade"><stop offset="0.7" stop-color="#06120A" stop-opacity="0.72"/><stop offset="0.88" stop-color="#06120A" stop-opacity="0.38"/><stop offset="1" stop-color="#06120A" stop-opacity="0"/></radialGradient>';
  d += '<radialGradient id="ld-orb" cx="0.64" cy="0.34" r="0.75"><stop offset="0" stop-color="#FFF4D0" stop-opacity="0.38"/><stop offset="0.4" stop-color="#FFF4D0" stop-opacity="0.04"/><stop offset="1" stop-color="#2A1204" stop-opacity="0.42"/></radialGradient>';
  d += furnDefs();
  return `<defs>${d}</defs>`;
}
const DEFS = makeDefs();
function finishFill(f, o) {
  if (o.render) return `url(#ld-${f === 'mulch' ? 'mulch' : f})`;
  if (!o.color) return '#fff';
  return { flagstone: '#E3DACB', stone: '#DCD6CA', pavers: '#DCD6CA', brick: '#E7C2B4', concrete: '#E4E2DC', gravel: '#ECE6D8', mulch: '#D9C2A6' }[f] || '#E6DECE';
}
const DRAFT_HATCH = { flagstone: 'dd-flag', stone: 'dd-stone', pavers: 'dd-pavers', brick: 'dd-brick', concrete: 'dd-grid', gravel: 'dd-gravel', mulch: 'dd-dots' };

/* ------------------------------------------------------------------ rendered (presentation) symbols */
function lobed(r, k, rng, jit) {
  const rs = [];
  for (let i = 0; i < k; i++) rs.push(r * (1 - jit * rng()));
  let d = '';
  for (let i = 0; i < k; i++) {
    const a0 = 2 * Math.PI * i / k, a1 = 2 * Math.PI * (i + 1) / k, am = (a0 + a1) / 2;
    const r0 = rs[i], r2 = rs[(i + 1) % k], rc = Math.max(r0, r2) * (1.1 + 0.06 * rng());
    if (!i) d += `M${n(r0 * Math.cos(a0))},${n(r0 * Math.sin(a0))}`;
    d += `Q${n(rc * Math.cos(am))},${n(rc * Math.sin(am))} ${n(r2 * Math.cos(a1))},${n(r2 * Math.sin(a1))}`;
  }
  return d + 'Z';
}
/* the shadow a building throws */
/* true while the sun and shade study is on: the fixed shadows below step aside for the ones the app draws for the real sun */
let SUN_MODE = false;
const castShadow = (d, dx, dy, op) => SUN_MODE ? '' : `<path d="${d}" transform="translate(${n(-dx)} ${n(dy)})" fill="#06100A" fill-opacity="${n(Math.min(0.6, op * 1.35))}" filter="url(#ld-soft)"/>`;
/* plant shadows: the few big crowns get a true blur; the many small plants get a disc that fades out at
 * its edge, which looks the same at that size and costs a fraction of a filter to draw */
const shadowOf = (d, r, o, op) => {
  if (o.icon || SUN_MODE) return '';
  const tr = `translate(${n(-0.2 * r - 0.25)} ${n(0.12 * r + 0.15)})`;
  if (r >= 4) return `<path d="${d}" transform="${tr}" fill="#06120A" fill-opacity="${n(Math.min(0.6, (op || 0.32) * 1.4))}" filter="url(#ld-soft)"/>`;
  return `<circle transform="${tr}" r="${n(r * 1.1)}" fill="url(#ld-shade)" fill-opacity="${n(Math.min(1, (op || 0.32) * 2.1))}"/>`;
};
const RDRAW = {
  dtree(it, o, rng) { return plantForm(it, o, rng, 'acru', 'maple'); },
  etree(it, o, rng) { return plantForm(it, o, rng, 'juvi', 'column'); },
  bshrub(it, o, rng) { return plantForm(it, o, rng, 'ilvn', 'fine'); },
  dshrub(it, o, rng) { return plantForm(it, o, rng, 'hyqu', 'shrub'); },
  perennial(it, o, rng) { return bedRender(it, o, rng); },
  annual(it, o, rng) { return bedRender(it, o, rng); },
  groundcover(it, o, rng) { return bedRender(it, o, rng); },
  patio(it, o) {
    const w = it.w, h = it.h, f = it.finish || 'stone';
    const edge = f === 'pavers' || f === 'brick' ? `<rect x="${n(-w / 2 + 0.25)}" y="${n(-h / 2 + 0.25)}" width="${n(w - 0.5)}" height="${n(h - 0.5)}" fill="none" stroke="${f === 'brick' ? '#6E3021' : '#8E8676'}" stroke-width="0.5"/>` : '';
    return `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" fill="${finishFill(f, o)}" stroke="#5F574C" stroke-width="${n(o.u * 1.1)}"/>${unrepeat(f, rectD(w, h), [-w / 2, -h / 2, w / 2, h / 2], o, it.id)}${edge}`;
  },
  deck(it, o) {
    const w = it.w, h = it.h, R = `x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}"`;
    return (o.icon ? '' : `<rect ${R} transform="translate(-0.5 0.5)" fill="#000" fill-opacity="0.35" filter="url(#ld-soft)"/>`) +
      `<rect ${R} fill="url(#ld-deck)" stroke="#4A321E" stroke-width="${n(o.u * 1.4)}"/>${unrepeat('deck', rectD(w, h), [-w / 2, -h / 2, w / 2, h / 2], o, it.id)}<rect x="${n(-w / 2 + 0.2)}" y="${n(-h / 2 + 0.2)}" width="${n(w - 0.4)}" height="${n(h - 0.4)}" fill="none" stroke="#C99C69" stroke-opacity="0.5" stroke-width="0.15"/>`;
  },
  lawn(it, o) {
    const w = it.w, h = it.h, rr = Math.min(3, w / 4, h / 4), sp = spOf(it) || PLANT_BY_ID.cyda;
    const R = `x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(rr)}"`;
    const turf = unrepeat('turf', rectD(w, h, rr), [-w / 2, -h / 2, w / 2, h / 2], o, it.id);
    return `<rect ${R} fill="url(#ld-${turf ? 'stripe' : 'lawn'}-${sp.id})" stroke="#2C4A1E" stroke-opacity="0.5" stroke-width="${n(o.u * 0.6)}"/>${turf}` + (o.icon ? '' : `<rect ${R} fill="url(#ld-mottle)"/>` + (o.season === 'wi' && WARM_TURF[sp.id] ? `<rect ${R} fill="#CDB47C" fill-opacity="0.74"/>` : ''));
  },
  path(it, o) {   // a filled outline, not a textured stroke: browsers drop part of a texture on a single straight stroked line
    const w = it.width || 4, f = it.finish || 'concrete', d = ribbonD(it.pts, w);
    const fill = f === 'mulch' ? 'url(#ld-mulch)' : finishFill(f, o);
    return `<path d="${d}" fill="${fill}" stroke="#5F574C" stroke-opacity="0.85" stroke-width="${n(o.u * 0.9)}" stroke-linejoin="round"/>` + (polyLen(it.pts) > 0.5 ? unrepeat(f, d, bbOf(it.pts).map((v, i) => v + (i < 2 ? -w : w)), o, it.id) : '');
  },
  fence(it, o) {
    const d = ptsD(it.pts), st = it.style || 'privacy';
    const shadow = (w) => (o.icon ? '' : `<path d="${d}" transform="translate(-0.3 0.3)" fill="none" stroke="#000" stroke-opacity="0.3" stroke-width="${w}" filter="url(#ld-soft)"/>`);
    const posts = (gap, shape, size, fill, stroke) => `<g fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="0.05"` : ''}>${fencePosts(it.pts, gap).map((p) => (shape === 'c' ? `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(size / 2)}"/>` : `<rect x="${n(p[0] - size / 2)}" y="${n(p[1] - size / 2)}" width="${n(size)}" height="${n(size)}"/>`)).join('')}</g>`;
    const line = (c, w, extra) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"${extra || ''}/>`;
    if (st === 'picket') return shadow(0.35) + line('#8F8B82', 0.34) + line('#FFFFFF', 0.26, ' stroke-dasharray="0.22 0.12"') + posts(8, 's', 0.45, '#FFFFFF', '#8F8B82');
    if (st === 'split') return shadow(0.25) + line('#7A5B3C', 0.22) + line('#B08A60', 0.08) + posts(10, 'c', 0.55, '#5E4430');
    if (st === 'chain') return line('#9CA3A8', 0.28, ' stroke-opacity="0.55" stroke-dasharray="0.12 0.1"') + line('#6F767C', 0.06) + posts(10, 'c', 0.4, '#BFC5C9', '#5F666B');
    if (st === 'iron') return shadow(0.2) + line('#1E1E1E', 0.08) + line('#1E1E1E', 0.3, ' stroke-dasharray="0.05 0.4"') + posts(6, 's', 0.35, '#1E1E1E');
    return shadow(0.5) + line('#7A5634', 0.42) + line('#B08458', 0.14) + posts(8, 's', 0.6, '#4E3622');
  },
  bedShape(it, o, rng) { return shapeRender(it, o, rng); },
  lawnShape(it, o, rng) { return shapeRender(it, o, rng); },
  paveShape(it, o, rng) { return shapeRender(it, o, rng); },
  building(it, o, rng) { return shapeRender(it, o, rng); },
};
/* the outline of a line of constant width, with mitered corners (capped so sharp turns don't spike) */
function ribbonD(pts, w) {
  const P = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.01), h = w / 2;
  if (P.length < 2) return '';
  const side = (sg) => P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const d1 = i ? [p[0] - a[0], p[1] - a[1]] : [b[0] - p[0], b[1] - p[1]], d2 = i < P.length - 1 ? [b[0] - p[0], b[1] - p[1]] : d1;
    const l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1;
    const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2];
    let mx = n1[0] + n2[0], my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    const k = Math.min(2.2, 1 / Math.max(0.2, mx * n1[0] + my * n1[1]));
    return [p[0] + mx * h * k * sg, p[1] + my * h * k * sg];
  });
  return ptsD(side(1).concat(side(-1).reverse())) + 'Z';
}
function fencePosts(pts, gap) {
  gap = gap || 8;
  const L = polyLen(pts), posts = [];
  for (let k = 0; k <= Math.floor(L / gap); k++) posts.push(pointAlong(pts, k * gap));
  return posts.concat(pts);
}
/* planting positions on a jittered hex grid, split between the plants in drifts (natural groups, not confetti) */
function bedSpots(mix, insideF, bb, rng, free) {
  const spc = mix.reduce((a, m) => a + (m.sp.spc || 1.5) * m.w, 0) || 1.5;
  const inside = insideF(spc * 0.4), pts = [];
  for (let y = bb[1] + spc / 2, row = 0; y < bb[3]; y += spc * 0.87, row++) {
    for (let x = bb[0] + spc / 2 + (row % 2) * spc / 2; x < bb[2]; x += spc) {
      const px = x + (rng() - 0.5) * spc * 0.25, py = y + (rng() - 0.5) * spc * 0.25;
      if (inside(px, py)) pts.push([px, py]);
    }
  }
  if (!pts.length && mix.length && !free) pts.push([(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2]);   // a big plant in a small bed: one in the middle
  if (mix.length > 1) {
    const s1 = rng() * 6, s2 = rng() * 6, s3 = rng() * 6, f = 0.9 / Math.max(3, Math.sqrt((bb[2] - bb[0]) * (bb[3] - bb[1])) / 3);
    const val = pts.map((p, i) => [Math.sin(p[0] * f * 3 + s1) + Math.sin(p[1] * f * 2.6 + s2) + 0.6 * Math.sin((p[0] - p[1]) * f * 1.7 + s3) + p[0] * 0.02, i]).sort((a, c) => a[0] - c[0]);
    const who = [];
    let k = 0, acc = mix[0].w * val.length;
    val.forEach(([, i], rank) => { while (rank >= acc && k < mix.length - 1) { k++; acc += mix[k].w * val.length; } who[i] = mix[k].sp; });
    return { spc, pts: pts.map((p, i) => [p[0], p[1], who[i]]) };
  }
  return { spc, pts: pts.map((p) => [p[0], p[1], mix[0] && mix[0].sp]) };
}
/* bed edges: raised walls (with a shadow) or flat steel edging */
const EDGES = { wood: 'Raised: wood timbers', stone: 'Raised: stone wall', brick: 'Raised: brick', steel: 'Steel edging (flat)' };
function edgeUnder(ring, edge, o) { return EDGES[edge] && edge !== 'steel' && !o.icon && o.render ? castBand(ring, 0.6, 1.6, 0.42, true) : ''; }
function edgeOver(d, edge, o, ring, seed, smooth) {
  if (!EDGES[edge]) return '';
  if (o.render) return edgeLaid(ring, edge, o, seed, smooth);
  const P = (stroke, w) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
  return edge === 'steel' ? P(INK, n(o.u * 2.2)) : P(INK, 0.8) + P(o.color ? '#F4F1EA' : '#fff', 0.55);
}
/* a planted bed of any outline d (local coords; `ring` is the same outline as points), with an optional raised edge. free: insideF leaves
 * out what stands in the bed already */
function plantedBed(d, insideF, bb, mix, o, rng, it, ring, free) {
  const edge = it.edge, rows = bedRowsOn(it);
  return edgeUnder(ring, edge, o) + (rows && mix.length ? bedRowsDraw(d, insideF, bb, mix, o, rng) : plantedBedInner(d, insideF, bb, mix, o, rng, it.drift && mix.length > 0, free)) + edgeOver(d, edge, o, ring, it.id, it.smooth);
}
/* drift: plants only, in the mulch of the bed they stand in */
function plantedBedInner(d, insideF, bb, mix, o, rng, drift, free) {
  const carpet = !free && mix.length === 1 && mix[0].sp.t === 'groundcover';
  if (!o.render) {
    const tint = o.color ? (mix.length ? T[mix[0].sp.t].tint : T.bedShape.tint) : '#fff';
    let s = `<path d="${d}" fill="${tint}" fill-opacity="${o.color ? 0.55 : 1}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>`;
    if (!mix.length) return s + `<path d="${d}" fill="url(#dd-dots)"/>`;
    if (carpet) return s + `<path d="${d}" fill="url(#dd-hatch)"/>`;
    const { spc, pts } = bedSpots(mix, insideF, bb, rng, free);
    return s + pts.map(([x, y, sp]) => (sp.t === 'annual' ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(0.08, o.u * 0.7))}" fill="${INK}"/>`
      : sp.t === 'groundcover' ? `<path d="M${n(x - spc * 0.25)},${n(y)}h${n(spc * 0.5)}M${n(x)},${n(y - spc * 0.25)}v${n(spc * 0.5)}" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`
      : `<circle cx="${n(x)}" cy="${n(y)}" r="${n((sp.spc || spc) * 0.32)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`)).join('');
  }
  if (carpet) { const sp = bedPlantNow(mix[0].sp, o) || mix[0].sp; return groundMat(d, insideF, bb, sp, o, rng); }
  const s = drift ? `<path d="${d}" fill="#000" fill-opacity="0"/>` : `<path d="${d}" fill="none" stroke="#1A120A" stroke-opacity="0.22" stroke-width="0.4" stroke-linejoin="round"/><path d="${d}" fill="url(#ld-mulch)" stroke="#2A1C12" stroke-opacity="0.8" stroke-width="${n(o.u * 0.7)}"/>` + unrepeat('mulch', d, bb, o, 'm' + seedOf(d));
  if (!mix.length) return s;
  const { spc, pts } = bedSpots(mix, insideF, bb, rng, free);
  return s + drawPlants(pts.map(([x, y, sp]) => [x, y, sp, bedR(sp, sp.spc || spc)]), rng, o);
}
/* ------------------------------------------------------------------ crops in rows
 * A bed of vegetables is planted in rows, not drifts. Each crop in the mix takes a band of the bed in proportion to
 * its share, with rows at its own row spacing running the long way of the bed. Closely sown crops (carrots, beans)
 * are drawn as a solid row; spaced crops (tomatoes, squash) as single plants. */
const bedRowsOn = (it) => !it.drift && (it.rows !== undefined ? !!it.rows : (() => { const m = bedMix(it); return m.length > 0 && m.every((x) => x.sp.v); })());
function bedRowPlan(mix, insideF, bb) {
  const W = bb[2] - bb[0], H = bb[3] - bb[1], alongX = W >= H, len = alongX ? W : H, across = alongX ? H : W, inside = insideF(0.12);
  const at = (a, t) => (alongX ? [bb[0] + t, bb[1] + a] : [bb[0] + a, bb[1] + t]);
  const rows = [];
  let a0 = 0;
  for (const m of mix) {
    const band = across * m.w, rs = Math.max(0.5, m.sp.row || m.sp.spc || 1.5), k = Math.max(1, Math.round(band / rs)), step = band / k;
    for (let i = 0; i < k; i++) {
      const a = a0 + step * (i + 0.5), runs = [];
      let start = null;
      for (let t = 0; t <= len + 0.001; t += 0.25) {   // the stretches of this row that lie inside the bed outline
        const p = at(a, Math.min(t, len)), ok = inside(p[0], p[1]);
        if (ok && start === null) start = t;
        if ((!ok || t + 0.25 > len) && start !== null) { if (t - start > 0.4) runs.push([start, ok ? Math.min(t, len) : t - 0.25]); start = null; }
      }
      rows.push({ a, sp: m.sp, m, step, runs });
    }
    a0 += band;
  }
  return { rows, at };
}
/* how many plants stand in a bed planted in rows, for each entry of its mix: every row that is drawn, at the crop's own spacing */
function rowCounts(it, items) {
  const G = freeGround(it, bedGround(it), items), mix = bedMix(it), rows = bedRowPlan(mix, G.insideF, G.bb).rows;
  return mix.map((m) => rows.filter((r) => r.m === m).reduce((sum, r) => sum + r.runs.reduce((s, [t0, t1]) => s + Math.max(1, Math.round((t1 - t0) / (r.sp.spc || 1.5))), 0), 0));
}
function bedRowsDraw(d, insideF, bb, mix, o, rng) {
  const { rows, at } = bedRowPlan(mix, insideF, bb);
  const seg = (r, t0, t1) => { const a = at(r.a, t0), b = at(r.a, t1); return `M${n(a[0])},${n(a[1])}L${n(b[0])},${n(b[1])}`; };
  let planned = 0;
  for (const r of rows) if ((r.sp.spc || 1) >= 0.7) for (const [t0, t1] of r.runs) planned += Math.floor((t1 - t0) / r.sp.spc) + 1;
  const dense = planned > 420;   // a big plot: draw every crop as rows so the plan stays light
  if (!o.render) {
    let s = `<path d="${d}" fill="${o.color ? '#EAE0CC' : '#fff'}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>`, lines = '', marks = '';
    for (const r of rows) for (const [t0, t1] of r.runs) {
      lines += seg(r, t0, t1);
      const spc = r.sp.spc || 1;
      if (spc >= 0.7 && !dense) for (let t = t0 + Math.min(spc / 2, (t1 - t0) / 2); t <= t1 + 0.001; t += spc) { const p = at(r.a, t); marks += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(Math.min(spc, r.step) * 0.3)}"/>`; }
    }
    return s + `<path d="${lines}" stroke="${INK}" stroke-width="${n(o.u * 0.6)}" stroke-dasharray="${n(o.u * 3)} ${n(o.u * 2)}"/><g fill="${o.color ? '#CFE3B4' : '#fff'}" stroke="${INK}" stroke-width="${n(o.u * 0.6)}">${marks}</g>`;
  }
  let s = `<path d="${d}" fill="none" stroke="#1A120A" stroke-opacity="0.22" stroke-width="0.4" stroke-linejoin="round"/><path d="${d}" fill="url(#ld-soil)" stroke="#2A1C12" stroke-opacity="0.8" stroke-width="${n(o.u * 0.7)}"/>` + unrepeat('soil', d, bb, o, 's' + seedOf(d));
  let furrow = '';
  const bands = {};
  for (const r of rows) for (const [t0, t1] of r.runs) {
    furrow += seg(r, t0, t1);
    const spc = r.sp.spc || 1;
    if (spc < 0.7 || dense) (bands[r.sp.id] = bands[r.sp.id] || { sp: r.sp, d: '', w: Math.min(r.step * 0.62, Math.max(0.3, (r.sp.w || 0.5) * 0.8)) }).d += seg(r, t0, t1);
  }
  s += `<path d="${furrow}" stroke="#2A1A0E" stroke-opacity="0.28" stroke-width="0.12"/>`;
  let sown = 0;
  for (const r of rows) if ((r.sp.spc || 1) < 0.7) for (const [t0, t1] of r.runs) sown += (t1 - t0) / 0.32;
  const asBand = dense || sown > 520, list = [];
  if (asBand) for (const b of Object.values(bands)) {   // a big plot: rows of overlapping leaf tufts, drawn with uneven round dashes
    if (o.season && !o.icon) { const now = seasonSp(b.sp, o.season); if (!now) continue; b.sp = now; }
    const c = tone(b.sp.c, 0.24, 0), w = b.w, dash = (...q) => q.map((v) => `0.01 ${n(v * w)}`).join(' ');
    const row = (col, wd, ds, dx, dy, op) => `<path d="${b.d}"${dx ? ` transform="translate(${n(dx * w)} ${n(dy * w)})"` : ''} fill="none" stroke="${col}" stroke-width="${n(w * wd)}" stroke-linecap="round" stroke-dasharray="${ds}"${op ? ` stroke-opacity="${op}"` : ''}/>`;
    s += row('#120A05', 1, dash(0.6), -0.12, 0.14, 0.3) + row(tone(c, 0.06, -0.1, 7), 0.96, dash(0.62, 0.48, 0.74)) + row(c, 0.62, dash(0.52, 0.8, 0.44, 0.66), 0.08, -0.12) + row(tone(c, 0.04, -0.05, 4), 0.42, dash(0.9, 0.6, 1.1), -0.16, 0.2) + row(tone(c, 0.08, 0.1, -8), 0.34, dash(0.7, 1.05, 0.52), 0.14, -0.2, 0.85);
    if (b.sp.fl && dense) s += row(b.sp.fl, 0.2, `0.01 ${n(Math.max(0.6, (b.sp.spc || 1) * 0.55))} 0.01 ${n(Math.max(0.9, (b.sp.spc || 1) * 0.8))}`, 0.12, 0.08);
  }
  if (!dense) for (const r of rows) {
    const spc = r.sp.spc || 1, close = spc < 0.7;
    if (close && asBand) continue;
    const step = close ? 0.32 : spc, R = close ? Math.min(r.step * 0.44, Math.max(0.2, (r.sp.w || 0.5) * 0.46)) : bedR(r.sp, Math.min(spc, r.step * 1.25));
    for (const [t0, t1] of r.runs) for (let t = t0 + Math.min(step / 2, (t1 - t0) / 2); t <= t1 + 0.001; t += step) { const p = at(r.a, t); list.push([p[0] + (rng() - 0.5) * step * 0.12, p[1] + (rng() - 0.5) * step * 0.12, r.sp, R]); }
  }
  return s + drawPlants(list, rng, o);
}
/* box beds: oval, rectangle or rounded rectangle (rows of crops default to a rectangle) */
const bedForm = (it) => it.form || (bedRowsOn(it) ? 'rect' : it.type === 'groundcover' ? 'round' : 'oval');
function roundRectD(x, y, w, h, r) {
  if (r <= 0) return `M${n(x)},${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
  return `M${n(x + r)},${n(y)}H${n(x + w - r)}A${n(r)},${n(r)} 0 0 1 ${n(x + w)},${n(y + r)}V${n(y + h - r)}A${n(r)},${n(r)} 0 0 1 ${n(x + w - r)},${n(y + h)}H${n(x + r)}A${n(r)},${n(r)} 0 0 1 ${n(x)},${n(y + h - r)}V${n(y + r)}A${n(r)},${n(r)} 0 0 1 ${n(x + r)},${n(y)}Z`;
}
function bedPathD(it) {
  const rx = it.w / 2, ry = it.h / 2, f = bedForm(it);
  if (f === 'oval') return `M${n(-rx)},0A${n(rx)},${n(ry)} 0 1,0 ${n(rx)},0A${n(rx)},${n(ry)} 0 1,0 ${n(-rx)},0Z`;
  return roundRectD(-rx, -ry, it.w, it.h, f === 'rect' ? 0 : Math.min(1.5, it.w / 4, it.h / 4));
}
/* outline points of a box bed, used to turn it into a freeform shape */
function bedOutlinePts(it) {
  const rx = it.w / 2, ry = it.h / 2, f = bedForm(it);
  if (f === 'oval') { const out = []; for (let i = 0; i < 8; i++) { const a = 2 * Math.PI * i / 8; out.push([rx * Math.cos(a), ry * Math.sin(a)]); } return { pts: out, smooth: true }; }
  return { pts: [[-rx, -ry], [rx, -ry], [rx, ry], [-rx, ry]], smooth: false };
}
/* the same outline as a ring of points, close enough together to follow the curves */
function bedRing(it) {
  const rx = it.w / 2, ry = it.h / 2, f = bedForm(it), out = [], arc = (x, y, a, b, r0, r1, k) => { for (let i = 0; i < k; i++) { const t = a + (b - a) * i / k; out.push([x + r0 * Math.cos(t), y + r1 * Math.sin(t)]); } };
  if (f === 'oval') { arc(0, 0, 0, Math.PI * 2, rx, ry, clamp(Math.round((rx + ry) * 3), 24, 120)); return out; }
  if (f === 'rect') return [[-rx, -ry], [rx, -ry], [rx, ry], [-rx, ry]];
  const r = Math.min(1.5, it.w / 4, it.h / 4), q = Math.PI / 2;
  [[rx - r, -ry + r, -q], [rx - r, ry - r, 0], [-rx + r, ry - r, q], [-rx + r, -ry + r, 2 * q]].forEach(([x, y, a]) => arc(x, y, a, a + q + 0.001, r, r, 7));
  return out;
}
/* the ground of a bed, box or drawn: whether a spot lies at least `pad` inside it, and its bounds */
function bedGround(it) {
  if (it.pts) { const P = shapePoly(it.pts, it.smooth); return { insideF: (pad) => (x, y) => inPoly([x, y], P) && segMin([x, y], P) > pad, bb: bbOf(P) }; }
  const rx = it.w / 2, ry = it.h / 2, oval = bedForm(it) === 'oval';
  return { insideF: (pad) => (oval ? (x, y) => (x / Math.max(0.1, rx - pad)) ** 2 + (y / Math.max(0.1, ry - pad)) ** 2 < 1 : (x, y) => Math.abs(x) < rx - pad && Math.abs(y) < ry - pad), bb: [-rx, -ry, rx, ry] };
}
/* the plantings, shrubs and trees standing in a drawn bed; items: everything on the plan. Empty unless plantings of their own
 * (drifts) lie in it, as in a starter layout: only then do the plants belong to the bed */
function standsIn(bed, items) {
  if (bed.type !== 'bedShape' || bed.drift || !items) return [];
  const P = shapePoly(bed.pts, bed.smooth), b = bbOf(P), isIn = (q) => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3] && inPoly(q, P);
  const on = items.filter((i) => {
    const t = T[i.type];
    if (i === bed || i.id === bed.id || i.ex || i.bg || i.gone || t.note || t.sys || t.layer === 'diagram' || t.kind === 'line' || t.kind === 'text' || (i.type === 'bedShape' && !i.drift) || i.type === 'building' || i.type === 'lawnShape' || i.type === 'ground') return false;
    return i.pts ? i.pts.filter(isIn).length > i.pts.length / 2 : isIn([i.x, i.y]);
  });
  return on.some((i) => i.drift) ? on : [];
}
/* where the bed's own plants go when plantings, shrubs and trees stand in it: only the ground they leave free */
function freeGround(it, G, items) {
  if (!bedMix(it).length) return G;
  const on = standsIn(it, items).filter((i) => !i.hidden && (T[i.type].plant || i.drift || i.type === 'paveShape'));
  if (!on.length) return G;
  const holes = on.map((i) => { if (i.pts) { const P = shapePoly(i.pts, i.smooth); return { P, b: bbOf(P) }; } return { c: [i.x, i.y], r: T[i.type].tree ? 1 : i.r * 0.85 }; });
  const taken = (x, y) => holes.some((h) => (h.c ? dist(h.c, [x, y]) < h.r : x > h.b[0] && x < h.b[2] && y > h.b[1] && y < h.b[3] && inPoly([x, y], h.P)));
  return { bb: G.bb, free: true, insideF: (pad) => { const f = G.insideF(pad); return (x, y) => f(x, y) && !taken(x, y); } };
}
/* how many of each plant of its mix a bed holds beside the plantings in it (as many as are drawn); null when nothing stands in it */
function freeCounts(it, items) {
  const G = freeGround(it, bedGround(it), items);
  if (!G.free) return null;
  const mix = bedMix(it), pts = bedSpots(mix, G.insideF, G.bb, rngFor(it.id), true).pts;
  return mix.map((m) => pts.filter((p) => p[2] === m.sp).length);
}
function bedRender(it, o, rng) {
  const G = bedGround(it);
  return plantedBed(bedPathD(it), G.insideF, G.bb, bedMix(it), o, rng, it, bedRing(it));
}
/* square feet of a box bed in its own form */
function bedArea(it) {
  const f = bedForm(it), r = Math.min(1.5, it.w / 4, it.h / 4);
  return f === 'oval' ? Math.PI * it.w * it.h / 4 : it.w * it.h - (f === 'rect' ? 0 : (4 - Math.PI) * r * r);
}
function shapeRender(it, o, rng) {
  const d = shapeD(it.pts, it.smooth);
  if (it.type === 'pondShape') return pondRender(it, o, rng);
  if (it.type === 'poolShape') return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 1.2)}" stroke-linejoin="round"/>` + poolWater(d, o) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(o.u)}"/>`;
  if (it.type === 'lawnShape') {
    const sp = spOf(it) || PLANT_BY_ID.cyda;
    if (!o.render) return `<path d="${d}" fill="${o.color ? T.lawnShape.tint : '#fff'}" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/><path d="${d}" fill="url(#dd-sparse)"/>`;
    const bb = bbOf(shapePoly(it.pts, it.smooth)), turf = unrepeat('turf', d, bb, o, it.id);
    return `<path d="${d}" fill="url(#ld-${turf ? 'stripe' : 'lawn'}-${sp.id})" stroke="#2C4A1E" stroke-opacity="0.5" stroke-width="${n(o.u * 0.6)}"/>${turf}` + (o.icon ? '' : mottle(d, bb, it.id) + (o.season === 'wi' && WARM_TURF[sp.id] ? `<path d="${d}" fill="#CDB47C" fill-opacity="0.74"/>` : ''));
  }
  if (it.type === 'ground') {
    const g = GROUNDS[it.finish] || GROUNDS.mulch;
    if (!o.render) return `<path d="${d}" fill="${o.color ? g.tint : '#fff'}"/><path d="${d}" fill="url(#${g.dd})" fill-opacity="0.7" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/>`;
    return groundDraw(d, it.finish in GROUNDS ? it.finish : 'mulch', o, bbOf(shapePoly(it.pts, it.smooth)), it.id);
  }
  if (it.type === 'paveShape') {
    const f = it.finish || 'flagstone';
    if (!o.render) return `<path d="${d}" fill="${finishFill(f, o)}"/><path d="${d}" fill="url(#${DRAFT_HATCH[f]})" stroke="${INK}" stroke-width="${n(o.u * 1.3)}"/>`;
    return `<path d="${d}" fill="${finishFill(f, o)}" stroke="#5F574C" stroke-width="${n(o.u * 1.2)}"/>` + unrepeat(f, d, bbOf(shapePoly(it.pts, it.smooth)), o, it.id);
  }
  // planting bed
  const G = freeGround(it, bedGround(it), o.items);
  return plantedBed(d, G.insideF, G.bb, bedMix(it), o, rng, it, shapePoly(it.pts, it.smooth), G.free);
}
const bbOf = (q) => { const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const rectD = (w, h, r) => (r ? RR(-w / 2, -h / 2, w, h, r) : `M${n(-w / 2)},${n(-h / 2)}h${n(w)}v${n(h)}h${n(-w)}Z`);
function segMin(p, poly) { let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(p, poly[i], poly[(i + 1) % poly.length])); return d; }

/* ------------------------------------------------------------------ drafting symbols (the lab's paper symbols) */
function fillOf(type, o, fallback) {
  const t = T[type];
  if (o.color && t.tint) return `fill="${t.tint}" fill-opacity="${t.op}"`;
  return `fill="${fallback}"`;
}
function scallop(r, k, u, fill) {
  const pts = [];
  for (let i = 0; i < k; i++) pts.push([r * Math.cos(2 * Math.PI * i / k), r * Math.sin(2 * Math.PI * i / k)]);
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 0; i < k; i++) {
    const p2 = pts[(i + 1) % k], am = 2 * Math.PI * (i + 0.5) / k;
    d += `Q${n(r * 1.22 * Math.cos(am))},${n(r * 1.22 * Math.sin(am))} ${n(p2[0])},${n(p2[1])}`;
  }
  return `<path d="${d}Z" ${fill} stroke="${INK}" stroke-width="${n(u * 1.1)}" stroke-linejoin="round"/>`;
}
const DDRAW = {
  dtree(it, o, rng) {
    const r = it.r, u = o.u, a0 = -80 + rng() * 72;
    let s = `<circle r="${n(r)}" ${fillOf('dtree', o, 'transparent')} stroke="${INK}" stroke-width="${n(u * 1.15)}"/>`;
    for (let k = 0; k < 5; k++) {
      const a = (a0 + k * 72 + (rng() - 0.5) * 18) * Math.PI / 180;
      s += `<line x2="${n(r * 0.92 * Math.cos(a))}" y2="${n(r * 0.92 * Math.sin(a))}" stroke="${INK}" stroke-width="${n(u * 0.7)}"/>`;
    }
    return s + `<circle r="${n(Math.max(u * 1.6, r * 0.04))}" fill="${INK}"/>`;
  },
  etree(it, o) {
    const r = it.r, u = o.u, k = clamp(Math.round(r * 2.6), 20, 56);
    let s = `<circle r="${n(r)}" fill="transparent"/><circle r="${n(r * 0.82)}" ${fillOf('etree', o, 'transparent')} stroke="${INK}" stroke-width="${n(u)}"/><path d="`;
    for (let i = 0; i < k; i++) {
      const a = 2 * Math.PI * i / k, c = Math.cos(a), sn = Math.sin(a);
      s += `M${n(r * 0.82 * c)},${n(r * 0.82 * sn)}L${n(r * c)},${n(r * sn)}`;
    }
    return s + `" stroke="${INK}" stroke-width="${n(u * 0.85)}" fill="none"/><circle r="${n(Math.max(u * 1.6, r * 0.04))}" fill="${INK}"/>`;
  },
  bshrub(it, o) {
    const k = clamp(Math.round(it.r * 2.6), 8, 24);
    return scallop(it.r * 0.9, k, o.u, fillOf('bshrub', o, o.icon ? 'none' : 'transparent')) + `<circle r="${n(o.u * 1.5)}" fill="${INK}"/>`;
  },
  dshrub(it, o) {
    const gs = spOf(it);
    if (gs && gs.f === 'grass') {
      let d = '';
      for (let i = 0; i < 14; i++) { const a = 2 * Math.PI * i / 14 + (i % 2) * 0.12, L = it.r * (i % 2 ? 0.78 : 1); d += `M0,0L${n(L * Math.cos(a))},${n(L * Math.sin(a))}`; }
      return `<circle r="${n(it.r)}" fill="${o.color ? '#DDEBC4' : (o.icon ? 'none' : 'transparent')}" fill-opacity="${o.color ? 0.6 : 1}"/><path d="${d}" stroke="${INK}" stroke-width="${n(o.u * 0.8)}" stroke-linecap="round"/><circle r="${n(o.u * 1.5)}" fill="${INK}"/>`;
    }
    return `<circle r="${n(it.r)}" ${fillOf('dshrub', o, o.icon ? 'none' : 'transparent')} stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/>` +
      `<circle r="${n(it.r * 0.55)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.65)}"/><circle r="${n(o.u * 1.5)}" fill="${INK}"/>`;
  },
  birdbath(it, o) {
    const r = it.r, u = o.u;
    return `<circle r="${n(r)}" ${fillOf('birdbath', o, '#fff')} stroke="${INK}" stroke-width="${n(u * 1.2)}"/>` +
      `<circle r="${n(r * 0.66)}" fill="none" stroke="${INK}" stroke-width="${n(u * 0.6)}"/>` +
      `<circle r="${n(r * 0.33)}" fill="none" stroke="${INK}" stroke-width="${n(u * 0.6)}" stroke-dasharray="${n(u * 2)} ${n(u * 1.5)}"/>`;
  },
  perennial(it, o, rng) { return bedRender(it, o, rng); },
  annual(it, o, rng) { return bedRender(it, o, rng); },
  groundcover(it, o, rng) { return bedRender(it, o, rng); },
  patio(it, o) {
    const w = it.w, h = it.h, f = it.finish || 'stone', R = `x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}"`;
    return `<rect ${R} fill="${finishFill(f, o)}"/><rect ${R} fill="url(#${DRAFT_HATCH[f]})" stroke="${INK}" stroke-width="${n(o.u * 1.3)}"/>`;
  },
  deck(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2, u = o.u;
    let s = `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" ${fillOf('deck', o, '#fff')}/><path d="`;
    for (let y = y0 + 0.6; y < -y0 - 0.2; y += 0.6) s += `M${n(x0)},${n(y)}H${n(-x0)}`;
    return s + `" stroke="${INK}" stroke-width="${n(u * 0.5)}" fill="none"/><rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="${INK}" stroke-width="${n(u * 1.3)}"/>`;
  },
  veg(it, o) {
    const w = it.w, h = it.h, u = o.u, x0 = -w / 2, y0 = -h / 2;
    let s = `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" ${fillOf('veg', o, '#fff')} stroke="${INK}" stroke-width="${n(u * 1.2)}"/>`;
    let lines = '', dots = '';
    const rows = Math.max(1, Math.floor(h / 2)), gap = h / rows;
    for (let k = 0; k < rows; k++) {
      const y = y0 + gap * (k + 0.5);
      lines += `M${n(x0 + 0.6)},${n(y)}H${n(-x0 - 0.6)}`;
      for (let x = x0 + 1.1; x < -x0 - 0.7; x += 1.2) dots += `<circle cx="${n(x)}" cy="${n(y)}" r="0.36"/>`;
    }
    return s + `<path d="${lines}" stroke="${INK}" stroke-width="${n(u * 0.5)}" fill="none"/><g fill="${o.color ? '#8DBA62' : '#fff'}" stroke="${INK}" stroke-width="${n(u * 0.55)}">${dots}</g>`;
  },
  wood(it, o) {
    const w = it.w, h = it.h, u = o.u, x0 = -w / 2, y0 = -h / 2;
    let s = `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" ${fillOf('wood', o, '#fff')} stroke="${INK}" stroke-width="${n(u * 1.2)}"/><g fill="${o.color ? '#E9D2AE' : '#fff'}" stroke="${INK}" stroke-width="${n(u * 0.6)}">`;
    let row = 0, dots = '';
    for (let y = y0 + 0.5; y <= -y0 - 0.45; y += 0.74, row++) {
      for (let x = x0 + 0.5 + (row % 2) * 0.42; x <= -x0 - 0.45; x += 0.85) { s += `<circle cx="${n(x)}" cy="${n(y)}" r="0.38"/>`; dots += `M${n(x - 0.07)},${n(y)}h0.14`; }
    }
    return s + `</g><path d="${dots}" stroke="${INK}" stroke-width="${n(u * 1.1)}"/>`;
  },
  lawn(it, o) {
    const w = it.w, h = it.h, rr = Math.min(3, w / 4, h / 4), R = `x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(rr)}"`;
    return `<rect ${R} ${fillOf('lawn', o, '#fff')} stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/><rect ${R} fill="url(#dd-sparse)"/>`;
  },
  path(it, o) {
    const d = ptsD(it.pts), w = it.width || 4, f = it.finish || 'concrete';
    return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w + o.u * 2.4)}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${finishFill(f, o)}" stroke-width="${n(w)}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="url(#${DRAFT_HATCH[f]})" stroke-width="${n(w)}" stroke-linejoin="round"/>`;
  },
  fence(it, o) {
    const d = ptsD(it.pts), u = o.u, ps = Math.max(0.5, u * 4), st = it.style || 'privacy', col = o.color ? '#5B4630' : INK;
    const base = `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(u * 1.6)}" stroke-linejoin="round"/>`;
    if (st === 'picket') return base + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(ps * 0.9)}" stroke-dasharray="${n(u * 0.8)} ${n(ps * 0.7)}"/>`;
    if (st === 'split') return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(u * 1.2)}" stroke-dasharray="${n(ps * 2)} ${n(ps * 0.6)}"/><g fill="#fff" stroke="${col}" stroke-width="${n(u)}">` + fencePosts(it.pts, 10).map((p) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(ps * 0.5)}"/>`).join('') + '</g>';
    if (st === 'chain') return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(u)}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${n(ps * 0.8)}" stroke-dasharray="${n(u)} ${n(ps * 0.5)}" transform="rotate(0)"/>` + `<g fill="${col}">` + fencePosts(it.pts, 10).map((p) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(ps * 0.4)}"/>`).join('') + '</g>';
    if (st === 'iron') return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(u)}"/><g fill="${col}">` + fencePosts(it.pts, 6).map((p) => `<rect x="${n(p[0] - ps * 0.35)}" y="${n(p[1] - ps * 0.35)}" width="${n(ps * 0.7)}" height="${n(ps * 0.7)}"/>`).join('') + '</g>';
    return base + `<g fill="${INK}">` + fencePosts(it.pts).map((p) => `<rect x="${n(p[0] - ps / 2)}" y="${n(p[1] - ps / 2)}" width="${n(ps)}" height="${n(ps)}"/>`).join('') + '</g>';
  },
  bubble(it, o) {
    const z = ZONES[it.zone] || ZONES.private, u = o.u;
    const fill = o.color ? `fill="${z.tint}" fill-opacity="0.55"` : 'fill="transparent"';
    let s = `<ellipse rx="${n(it.w / 2)}" ry="${n(it.h / 2)}" ${fill} stroke="${INK}" stroke-width="${n(u * 1.4)}" stroke-dasharray="${n(u * 7)} ${n(u * 4)}"/>`;
    if (!o.icon) {
      const fs = clamp(Math.min(it.w, it.h) * 0.12, 1.2, 2.6);
      s += `<g transform="rotate(${n(-(it.rot || 0))})"><text text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" letter-spacing="0.06em" fill="${INK}">${esc((it.label || z.name).toUpperCase())}</text>`;
      if (it.label) s += `<text y="${n(fs * 1.05)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="500" font-size="${n(fs * 0.6)}" letter-spacing="0.08em" fill="#4A4A4A">${esc(z.name.toUpperCase())} ZONE</text>`;
      s += '</g>';
    }
    return s;
  },
  arrow(it, o) {
    const pts = it.pts.map((p) => p.slice()), u = o.u;
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const L = Math.max(1.4, u * 10), W = L * 0.42, len = dist(a, b) || 1;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, base = [b[0] - ux * L, b[1] - uy * L];
    pts[pts.length - 1] = [b[0] - ux * L * 0.7, b[1] - uy * L * 0.7];
    const col = o.color ? '#0E3A21' : INK;
    return `<path d="${ptsD(pts)}" fill="none" stroke="${col}" stroke-width="${n(u * 2)}" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M${n(b[0])},${n(b[1])}L${n(base[0] - uy * W)},${n(base[1] + ux * W)}L${n(base[0] + uy * W)},${n(base[1] - ux * W)}Z" fill="${col}"/>`;
  },
  label(it) {
    return `<text text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(it.size)}" letter-spacing="0.04em" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="${n(it.size * 0.28)}" stroke-linejoin="round">${esc(it.text || '')}</text>`;
  },
  bedShape(it, o, rng) { return shapeRender(it, o, rng); },
  lawnShape(it, o, rng) { return shapeRender(it, o, rng); },
  paveShape(it, o, rng) { return shapeRender(it, o, rng); },
  building(it, o, rng) { return shapeRender(it, o, rng); },
};

/* ------------------------------------------------------------------ small helpers for rendered symbols. The sun comes from the upper right, so shadows fall to the lower left */
const DSH = (o, d, k) => (o.icon || SUN_MODE ? '' : `<path d="${d}" transform="translate(${n(-0.45 * (k || 1))} ${n(0.45 * (k || 1))})" fill="#0E1408" fill-opacity="0.3" filter="url(#ld-softw)"/>`);
const RR = (x, y, w, h, r) => roundRectD(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
const P = (d, fill, stroke, wd, extra) => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${wd}"` : ''}${extra || ''}/>`;
function furnDefs() {   // gradients and filters of the water and the lights
  let d = '';
  d += '<linearGradient id="ld-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.32"/><stop offset="0.42" stop-color="#fff" stop-opacity="0"/><stop offset="0.62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.24"/></linearGradient>';
  d += '<filter id="ld-mouth" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.45"/></filter>';
  d += '<radialGradient id="ld-pond" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#1B4549"/><stop offset="0.55" stop-color="#2C6563"/><stop offset="0.9" stop-color="#4F806A"/><stop offset="1" stop-color="#6B8A62"/></radialGradient>';
  d += '<radialGradient id="ld-bulbglow"><stop offset="0" stop-color="#FFE7A3" stop-opacity="0.8"/><stop offset="0.3" stop-color="#FFD27A" stop-opacity="0.35"/><stop offset="1" stop-color="#FFC861" stop-opacity="0"/></radialGradient>';
  // light on open water: long, slightly wavy bands from stretched noise, kept inside the water's outline
  d += '<filter id="ld-shimmer" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.13 0.85" numOctaves="3" seed="11" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0.86  0 0 0 0 0.95  0 0 0 0 0.96  1 0 0 0 0" result="a"/><feComponentTransfer in="a" result="b"><feFuncA type="table" tableValues="0 0 0 0 0.02 0.08 0.16 0.22 0.26 0.28 0.28"/></feComponentTransfer><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>';
  return d;
}
/* a soft drop shadow for a line item; the clear box gives the blur a real area even for a perfectly straight run */
function lineShadow(line, w, off, op) {
  if (SUN_MODE) return '';
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), m = w + Math.abs(off) + 2;
  return `<g filter="url(#ld-softw)" opacity="${op}"><rect x="${n(Math.min(...xs) - m)}" y="${n(Math.min(...ys) - m)}" width="${n(Math.max(...xs) - Math.min(...xs) + 2 * m)}" height="${n(Math.max(...ys) - Math.min(...ys) + 2 * m)}" fill="none"/><path d="${ptsD(line)}" transform="translate(${n(-off)} ${n(off)})" fill="none" stroke="#0E1408" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"/></g>`;
}
/* ------------------------------------------------------------------ gates
 * A gate is a box item whose width is the opening. Dropped on or near a fence it sits in the fence line (app.js
 * gateSnap) and the fence leaves a gap for it (fenceRuns). It is drawn ajar with its swing arc, the way a gate is
 * shown on a plan. Local frame: the opening runs along x from -w/2 to w/2; the leaf swings toward +y (or -y if flip). */
const GATE_KINDS = { 1: 'Single gate', 2: 'Double gate' };
/* the pieces of a fence left after cutting out every gate that sits on it */
function fenceRuns(it, o) {
  const pts = it.pts, gates = (o && o.gates) || [];
  if (!gates.length || pts.length < 2) return [pts];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const L = cum[cum.length - 1], cuts = [];
  for (const g of gates) {
    let best = null, bd = 0.8;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      if (!L2) continue;
      const t = clamp(((g.x - a[0]) * dx + (g.y - a[1]) * dy) / L2, 0, 1), d = Math.hypot(g.x - (a[0] + dx * t), g.y - (a[1] + dy * t));
      if (d < bd) { bd = d; best = cum[i - 1] + Math.sqrt(L2) * t; }
    }
    if (best !== null) cuts.push([Math.max(0, best - g.w / 2), Math.min(L, best + g.w / 2)]);
  }
  if (!cuts.length) return [pts];
  cuts.sort((a, b) => a[0] - b[0]);
  const keep = [];
  let at = 0;
  for (const [a, b] of cuts) { if (a > at + 0.05) keep.push([at, a]); at = Math.max(at, b); }
  if (L > at + 0.05) keep.push([at, L]);
  return keep.map(([a, b]) => {
    const run = [pointAlong(pts, a)];
    for (let i = 1; i < pts.length - 1; i++) if (cum[i] > a + 0.01 && cum[i] < b - 0.01) run.push(pts[i]);
    run.push(pointAlong(pts, b));
    return run;
  });
}
function gateDraw(it, o) {
  const w = it.w, st = FENCE_STYLES[it.style] ? it.style : 'privacy', two = it.leaves === 2, sgn = it.flip ? -1 : 1, ang = 30;
  const hinges = two ? [-1, 1] : [it.hinge === 'r' ? 1 : -1], Lf = (two ? w / 2 : w) - 0.14;
  const arcs = hinges.map((hs) => {   // from the closed tip round to fully open
    const hx = hs * w / 2, tip = hx - hs * Lf, sweep = (hs === -1) === (sgn === 1) ? 1 : 0;
    return `M${n(tip)},0A${n(Lf)},${n(Lf)} 0 0 ${sweep} ${n(hx)},${n(sgn * Lf)}`;
  }).join('');
  const leafAt = (hs, body) => `<g transform="translate(${n(hs * w / 2)} 0) rotate(${n(-hs * sgn * ang)})${hs === 1 ? ' scale(-1 1)' : ''}">${body}</g>`;
  const ps = Math.max(0.5, o.u * 4), col = o.color ? '#5B4630' : INK;
  return `<path d="${arcs}" fill="none" stroke="${col}" stroke-width="${n(o.u * 0.6)}"/>` +
    hinges.map((hs) => leafAt(hs, `<path d="M0,0H${n(Lf)}" stroke="${col}" stroke-width="${n(o.u * 1.8)}"/>`)).join('') +
    [-1, 1].map((e) => `<rect x="${n(e * w / 2 - ps / 2)}" y="${n(-ps / 2)}" width="${n(ps)}" height="${n(ps)}" fill="${INK}"/>`).join('');
}

for (const k of Object.keys(FURN)) DDRAW[k] = FURN[k];   // rendered: objects.js
/* ------------------------------------------------------------------ the garden: trellises, teaching and production structures
 * Everything a demonstration, production or pollinator garden needs beyond beds and plants. Trellises are line items
 * (posts, wires and the crop trained on them). The rest are box items registered from GARDEN_T; each draw function
 * handles the Rendered style and the drafting styles. */
const TRELLIS = {
  grape: { name: 'Grape trellis (high wire)', post: 20, vine: 8, cw: 3, crop: 'Grape vines', c: '#4F8A3A', fr: '#5B2E7A', note: 'Bunch grapes on one high wire, 6 ft up. Posts 20 ft apart, a vine every 8 ft; run the rows north to south.' },
  muscadine: { name: 'Muscadine trellis', post: 20, vine: 20, cw: 3.4, crop: 'Muscadine vines', c: '#3F7A34', fr: '#8A5A2E', note: 'The native Southern grape. One wire, vines 20 ft apart; plant a self-fertile variety or two kinds.' },
  berry: { name: 'Blackberry trellis (T-posts, two wires)', post: 20, vine: 4, cw: 3.2, crop: 'Blackberry plants', c: '#4E8438', fr: '#2E1F3E', wires: 2, note: 'Two wires on a T-post hold the canes up. Plants 4 ft apart; fruit in June.' },
  bean: { name: 'Bean and pea trellis (netting)', post: 6, vine: 0.5, cw: 1.4, crop: 'Pole bean or pea plants', c: '#56963F', fr: '', note: 'Netting on stakes for pole beans, peas or cucumbers. Put it on the north side so it does not shade other crops.' },
  tomato: { name: 'Tomato stake-and-weave row', post: 4, vine: 2, cw: 2.2, crop: 'Tomato plants', c: '#4F8A3A', fr: '#D8342A', note: 'A stake every two plants and twine woven down each side: the way market growers hold up a long row.' },
  espalier: { name: 'Espalier fruit wires', post: 10, vine: 8, cw: 1.6, crop: 'Espalier apple or pear trees', c: '#4F8440', fr: '#C8322B', note: 'Fruit trees trained flat on wires against a fence or wall: a lot of fruit from a 2 ft strip.' },
};
const trellisStyle = (it) => (TRELLIS[it.style] ? it.style : 'grape');
function trellisCounts(it) {
  const T0 = TRELLIS[trellisStyle(it)], L = polyLen(it.pts);
  return { len: L, posts: Math.floor(L / T0.post) + 1 + Math.max(0, it.pts.length - 2), vines: Math.max(1, Math.round(L / T0.vine)) };
}
function trellisDraw(it, o, rng) {
  const st = trellisStyle(it), T0 = TRELLIS[st], pts = it.pts, L = polyLen(pts), d = ptsD(pts), posts = fencePosts(pts, T0.post);
  const vines = [];
  for (let x = Math.min(T0.vine / 2, L / 2); x < L; x += T0.vine) vines.push(pointAlong(pts, x));
  const wires = T0.wires === 2 ? [offsetLine(pts, 0.9), offsetLine(pts, -0.9)] : [pts];
  if (!o.render) {
    const col = o.color ? '#3F6B34' : INK;
    let s = wires.map((w) => `<path d="${ptsD(w)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.9)}"/>`).join('');
    if (T0.vine >= 2) s += `<g fill="${o.color ? '#CFE3B4' : '#fff'}" stroke="${col}" stroke-width="${n(o.u * 0.7)}">${vines.map((p) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(Math.min(T0.vine, T0.cw) * 0.32)}"/>`).join('')}</g>`;
    else s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(T0.cw * 0.5)}" stroke-opacity="0.35" stroke-dasharray="${n(o.u * 2)} ${n(o.u * 2)}"/>`;
    const ps = Math.max(0.45, o.u * 3.4);
    return s + `<g fill="${INK}">${posts.map((p) => `<rect x="${n(p[0] - ps / 2)}" y="${n(p[1] - ps / 2)}" width="${n(ps)}" height="${n(ps)}"/>`).join('')}</g>`;
  }
  let s = o.icon ? '' : lineShadow(pts, T0.cw * 0.8, 0.5, 0.3);
  // the crop: a ribbon of foliage along the wire, thinning between vines
  const spots = [];
  for (let x = 0.3; x < L; x += T0.cw * 0.42) {
    const p = pointAlong(pts, x), near = vines.length ? Math.min(...vines.map((v) => dist(v, p))) : 0, full = T0.vine < 3 ? 1 : clamp(1.15 - near / (T0.vine * 0.62), 0.45, 1);
    spots.push([p[0] + (rng() - 0.5) * T0.cw * 0.3, p[1] + (rng() - 0.5) * T0.cw * 0.3, T0.cw * 0.5 * full * (0.8 + rng() * 0.35)]);
  }
  s += leafMass(spots, tone(T0.c, 0.24, 0), rng);
  if (T0.fr) {
    const big = st === 'tomato' || st === 'espalier', q = big ? 0.13 : 0.055, on = spots.filter(() => rng() < (big ? 0.7 : 0.5)).map(([x, y, r]) => [x + (rng() - 0.5) * r, y + (rng() - 0.5) * r]);
    s += fruits(on, q, T0.fr, rng, big ? 3 : 9, big ? 5 : 5.5);
  }
  return s + trellisFrame(posts, wires, T0.vine >= 2 ? vines : [], st === 'bean' || st === 'tomato');
}

const GARDEN_T = {
  sqfoot:     { name: 'Square-foot garden, 4 × 4', group: 'Beds and plots', d: { w: 4, h: 4 }, band: 2, tip: 'A 4 ft raised bed divided into sixteen 1 ft squares, each with a different crop. The classic first garden for students.' },
  trough:     { name: 'Raised planter, waist height', group: 'Beds and plots', d: { w: 6, h: 2.5 }, band: 3, tip: 'A stock-tank planter about 30 in. tall: gardening without bending, and reachable from a wheelchair.' },
  herbspiral: { name: 'Herb spiral', group: 'Beds and plots', d: { w: 6, h: 6 }, band: 2, tip: 'A stone spiral that rises to the middle: dry-loving herbs at the top, moisture lovers at the bottom.' },
  keyhole:    { name: 'Keyhole garden', group: 'Beds and plots', d: { w: 8, h: 8 }, band: 2, tip: 'A round raised bed with a path to a compost basket in the middle that feeds and waters the bed.' },
  threesis:   { name: 'Three Sisters mound', group: 'Beds and plots', d: { w: 5, h: 5 }, band: 2, tip: 'Corn, pole beans and squash grown together, as Native American farmers have for centuries: the corn holds up the beans, the beans feed the soil, the squash shades out weeds.' },
  container:  { name: 'Planter pot', group: 'Beds and plots', d: { w: 2, h: 2 }, band: 3, tip: 'A large pot for a patio tomato, herbs or flowers.' },
  gpumpkin:   { name: 'Giant pumpkin patch', group: 'Giant pumpkins', d: { w: 25, h: 30 }, band: 2, tip: 'One Atlantic Giant plant trained in the Christmas-tree pattern: a main vine with side vines cut off at the edge of the patch, and a single fruit. Give each plant 600 to 1,000 sq ft in full sun.' },
  arbor:      { name: 'Garden arch (cattle-panel arbor)', group: 'Trellises and vines', d: { w: 5, h: 8 }, band: 4.6, tip: 'A livestock panel bent into a tunnel between two beds: gourds, beans and cucumbers hang down inside.' },
  beehive:    { name: 'Honey bee hive', group: 'Pollinators', d: { w: 2, h: 2.5 }, band: 3.5, tip: 'A Langstroth hive. Face the entrance south-east, away from paths, with a clear flight line.' },
  beehotel:   { name: 'Native bee house', group: 'Pollinators', d: { w: 2, h: 1 }, band: 3.5, tip: 'Tubes and drilled blocks for mason and leafcutter bees, which nest alone and rarely sting. Face it east, 3 to 5 ft up.' },
  puddler:    { name: 'Butterfly puddling dish', group: 'Pollinators', d: { w: 2.5, h: 2.5 }, band: 3, tip: 'A shallow dish of wet sand and flat stones: butterflies drink minerals from it and bask on the stones.' },
  hoophouse:  { name: 'Hoop house / high tunnel', group: 'Growing structures', d: { w: 14, h: 30 }, band: 3.6, tip: 'An unheated plastic tunnel that adds a month or more to each end of the season. Roll the sides up to vent.' },
  coldframe:  { name: 'Cold frame', group: 'Growing structures', d: { w: 6, h: 3 }, band: 3.5, tip: 'A low glass-topped box for hardening off seedlings and growing greens through winter. Face the slope south.' },
  potting:    { name: 'Potting bench', group: 'Growing structures', d: { w: 6, h: 2.5 }, band: 3.5, tip: 'A work table for seeding and potting up, best near water and the compost.' },
  compost:    { name: 'Compost bins, three-bin system', group: 'Growing structures', d: { w: 12, h: 4 }, band: 3.5, tip: 'Fresh material goes in the first bin, is turned into the second, and finishes in the third.' },
  rainbarrel: { name: 'Rain barrel', group: 'Growing structures', d: { w: 2.5, h: 2.5 }, band: 3.5, tip: 'Catches roof runoff from a downspout: about 55 gallons from a quarter inch of rain on a small roof.' },
  spigot:     { name: 'Water spigot', group: 'Growing structures', d: { w: 1.5, h: 1.5 }, band: 3.5, tip: 'A hose bib. Keep every bed within a 50 ft hose of one.' },
  classroom:  { name: 'Outdoor classroom', group: 'Teaching', d: { w: 22, h: 20 }, band: 2.6, tip: 'Curved benches facing a demonstration table: seats about 24.' },
  sign:       { name: 'Interpretive sign', group: 'Teaching', d: { w: 3, h: 1.2 }, band: 3.6, tip: 'A sign that explains a planting or a practice. Use the Label box under Properties for its title.' },
  marker:     { name: 'Tour station marker', group: 'Teaching', d: { w: 2.2, h: 2.2 }, band: 4.9, tip: 'A numbered stop on a garden tour. Set the number under Properties.' },
};
const GDRAFT = (o, tint) => (o.color ? tint : '#fff');
const GTEXT = (o, t, fs, fill, halo) => `<text text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" letter-spacing="0.04em" fill="${fill || INK}"${halo ? ` paint-order="stroke" stroke="${halo}" stroke-width="${n(fs * 0.3)}" stroke-linejoin="round"` : ''}>${t}</text>`;
const GCROPS = [['#8CC356', ''], ['#4F8A3A', '#D8342A'], ['#5E9A48', ''], ['#3F7A3A', ''], ['#58A040', ''], ['#4E7F62', ''], ['#3F7A36', '#E0452B'], ['#6BA84E', '#D8344A'], ['#4E8A3E', '#F2C81E'], ['#62A04C', ''], ['#7FAE86', ''], ['#5A8244', '#8E2A4A'], ['#5C9A52', '#C78AD0'], ['#6AA64E', ''], ['#4F8B3C', ''], ['#5F8B3A', '#F5C211']];
const GHABIT = [['head'], ['mound', 'fruit', 0.1, 5], ['feather'], ['mound'], ['mound'], ['kale'], ['mound', 'fruit', 0.09, 4], ['chard'], ['squash', 'star', 0.14, 3], ['mound'], ['head'], ['chard'], ['strap', 'pom', 0.07, 3], ['feather'], ['mound'], ['mound', 'double', 0.12, 4]];
const GSP = GCROPS.map(([c, fl], i) => ({ id: 'g' + i, t: 'annual', c, fl, hb: GHABIT[i] }));   // the mixed crops shown in planters and teaching beds
const POT = [{ id: 'p0', t: 'annual', c: '#4F8139', fl: '#C8508E', hb: ['mound', 'trumpet', 0.15, 8] }, { id: 'p1', t: 'annual', c: '#7FA85A', fl: '#F4EFE6', hb: ['mound', 'star', 0.09, 11] }, { id: 'p2', t: 'annual', c: '#7E9E4E', fl: '', hb: ['strap'] }];
const GARDEN = {
  sqfoot(it, o) {
    const w = it.w, h = it.h, nx = Math.max(1, Math.round(w)), ny = Math.max(1, Math.round(h)), cw = (w - 0.5) / nx, ch = (h - 0.5) / ny, x0 = -w / 2 + 0.25, y0 = -h / 2 + 0.25;
    let grid = '';
    for (let i = 1; i < nx; i++) grid += `M${n(x0 + i * cw)},${n(y0)}V${n(-y0)}`;
    for (let j = 1; j < ny; j++) grid += `M${n(x0)},${n(y0 + j * ch)}H${n(-x0)}`;
    return `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" fill="${GDRAFT(o, '#EAE0CC')}" stroke="${INK}" stroke-width="${n(o.u * 1.6)}"/><path d="${grid}" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`;
  },
  trough(it, o) {
    const w = it.w, h = it.h, tub = RR(-w / 2, -h / 2, w, h, Math.min(w, h) / 2);
    return P(tub, GDRAFT(o, '#E1E4E6'), INK, n(o.u * 1.4)) + P(RR(-w / 2 + 0.2, -h / 2 + 0.2, w - 0.4, h - 0.4, Math.min(w, h) / 2 - 0.2), 'none', INK, n(o.u * 0.6));
  },
  herbspiral(it, o) {
    const R = Math.min(it.w, it.h) / 2, turns = 2.1;
    const pt = (t) => { const a = t * turns * 2 * Math.PI + 0.6, r = R * (0.16 + 0.8 * (1 - t)); return [r * Math.cos(a), r * Math.sin(a)]; };
    let d = '';
    for (let i = 0; i <= 60; i++) { const p = pt(1 - i / 60); d += `${i ? 'L' : 'M'}${n(p[0])},${n(p[1])}`; }
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#E3DCCF')}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 1.6)}"/>`;
  },
  keyhole(it, o) {
    const R = Math.min(it.w, it.h) / 2, a0 = Math.PI / 2 - 0.3, a1 = Math.PI / 2 + 0.3, ri = R * 0.24;
    const ring = `M${n(R * Math.cos(a1))},${n(R * Math.sin(a1))}A${n(R)},${n(R)} 0 1 1 ${n(R * Math.cos(a0))},${n(R * Math.sin(a0))}L${n(ri * Math.cos(a0))},${n(ri * Math.sin(a0))}A${n(ri)},${n(ri)} 0 1 0 ${n(ri * Math.cos(a1))},${n(ri * Math.sin(a1))}Z`;
    return P(ring, GDRAFT(o, '#EAE0CC'), INK, n(o.u * 1.4)) + `<circle r="${n(ri * 0.62)}" fill="${GDRAFT(o, '#D9C2A6')}" stroke="${INK}" stroke-width="${n(o.u * 0.7)}"/><path d="M${n(-ri * 0.4)},${n(-ri * 0.4)}L${n(ri * 0.4)},${n(ri * 0.4)}M${n(ri * 0.4)},${n(-ri * 0.4)}L${n(-ri * 0.4)},${n(ri * 0.4)}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>`;
  },
  threesis(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#EAE0CC')}" stroke="${INK}" stroke-width="${n(o.u * 1.1)}" stroke-dasharray="${n(o.u * 4)} ${n(o.u * 2)}"/>` + [0, 1, 2, 3].map((i) => `<circle cx="${n(R * 0.22 * Math.cos(i * 1.57 + 0.4))}" cy="${n(R * 0.22 * Math.sin(i * 1.57 + 0.4))}" r="${n(R * 0.12)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.7)}"/>`).join('') + [0, 1, 2].map((i) => `<circle cx="${n(R * 0.68 * Math.cos(i * 2.09))}" cy="${n(R * 0.68 * Math.sin(i * 2.09))}" r="${n(R * 0.24)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.7)}"/>`).join('');
  },
  container(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#E9C9B4')}" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/><circle r="${n(R * 0.78)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`;
  },
  gpumpkin(it, o, rng) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2, sy = y0 + Math.min(2.5, h * 0.08), ey = -y0 - Math.min(2, h * 0.07), ML = ey - sy, half = w / 2 - 1.2;
    const fy = sy + ML * 0.42, fr = clamp(Math.min(w, h) * 0.1, 1.4, 3), side = [];
    let vines = `M0,${n(sy)}V${n(ey)}`;
    for (let y = sy + 1.6, i = 0; y < ey - 1; y += 2.2, i++) {   // side vines: longest near the base, shorter toward the tip (the Christmas-tree pattern)
      const t = (y - sy) / ML, len = half * (1 - 0.72 * t);
      for (const sgn of [-1, 1]) { vines += `M0,${n(y)}Q${n(sgn * len * 0.5)},${n(y + 0.5)} ${n(sgn * len)},${n(y + 0.9)}`; side.push([y, sgn, len]); }
    }
    const patch = RR(x0, y0, w, h, 1.2);
    const pump = `<ellipse cy="${n(fy)}" rx="${n(fr)}" ry="${n(fr * 0.86)}"`;
    if (!o.render) {
      return P(patch, GDRAFT(o, '#EAE0CC'), INK, n(o.u * 1.1), ` stroke-dasharray="${n(o.u * 6)} ${n(o.u * 3)}"`) + `<path d="${vines}" fill="none" stroke="${o.color ? '#3F6B34' : INK}" stroke-width="${n(o.u * 0.8)}"/>` +
        `${pump} fill="${GDRAFT(o, '#F6C08A')}" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/><path d="M0,${n(fy - fr * 0.86)}V${n(fy + fr * 0.86)}M${n(-fr * 0.5)},${n(fy - fr * 0.72)}Q${n(-fr * 0.8)},${n(fy)} ${n(-fr * 0.5)},${n(fy + fr * 0.72)}M${n(fr * 0.5)},${n(fy - fr * 0.72)}Q${n(fr * 0.8)},${n(fy)} ${n(fr * 0.5)},${n(fy + fr * 0.72)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>` +
        (o.icon ? '' : `<g transform="translate(0 ${n(y0 + Math.min(1.6, h * 0.06))})">${GTEXT(o, 'GIANT PUMPKIN', Math.min(1.2, w * 0.06), INK, GDRAFT(o, '#EAE0CC'))}</g>`);
    }
    let s = `<path d="${patch}" fill="none" stroke="#1A120A" stroke-opacity="0.22" stroke-width="0.4"/>` + P(patch, 'url(#ld-soil)', '#2A1C12', 0.06, ' stroke-opacity="0.8"');
    s += `<rect x="${n(-fr * 1.5)}" y="${n(fy - fr * 1.4)}" width="${n(fr * 3)}" height="${n(fr * 2.8)}" rx="0.4" fill="url(#ld-sand)" stroke="#B8A06B" stroke-width="0.05"/>`;   // the sand pad that keeps the fruit dry
    s += `<path d="${vines}" fill="none" stroke="#3E6E2C" stroke-width="0.28" stroke-linecap="round"/><path d="${vines}" fill="none" stroke="#6FA04A" stroke-width="0.1" stroke-linecap="round"/>`;
    const spots = [];
    for (let y = sy + 0.8; y < ey; y += 1.5) if (Math.abs(y - fy) > fr * 1.25) spots.push([(rng() - 0.5) * 0.9, y, 0.85 + rng() * 0.35]);
    for (const [y, sgn, len] of side) for (let x = 1.3; x < len; x += 1.45) { const yy = y + 0.9 * (x / len) * (x / len) + (rng() - 0.5) * 0.7, xx = sgn * x; if (Math.hypot(xx, yy - fy) > fr * 1.5) spots.push([xx, yy, 0.8 + rng() * 0.4]); }
    s += leafMass(spots, '#3F8A34', rng, 0.95);
    s += `<circle cx="0" cy="${n(sy)}" r="0.3" fill="#5A4430"/>`;
    s += (o.icon ? '' : `<ellipse cx="${n(-fr * 0.35)}" cy="${n(fy + fr * 0.3)}" rx="${n(fr * 1.05)}" ry="${n(fr * 0.9)}" fill="#06120A" fill-opacity="0.4" filter="url(#ld-softw)"/>`) +
      pumpkinFruit(0, fy, fr * 0.96, '#EE9238', rng);
    if (it.cover) {   // the shade tent growers put over the fruit in summer
      const t = fr * 1.55;
      s += `<rect x="${n(-t)}" y="${n(fy - t)}" width="${n(2 * t)}" height="${n(2 * t)}" fill="#F4F1E6" fill-opacity="0.5" stroke="#E9E4D6" stroke-width="0.1"/><path d="M${n(-t)},${n(fy - t)}L${n(t)},${n(fy + t)}M${n(t)},${n(fy - t)}L${n(-t)},${n(fy + t)}" stroke="#fff" stroke-opacity="0.6" stroke-width="0.06"/>` + [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `<circle cx="${n(a * t)}" cy="${n(fy + b * t)}" r="0.18" fill="#8E969B" stroke="#4E555A" stroke-width="0.04"/>`).join('');
    }
    return s;
  },
  arbor(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2;
    let ribs = '';
    for (let y = y0; y <= -y0 + 0.01; y += h / Math.max(2, Math.round(h / 1.4))) ribs += `M${n(x0)},${n(y)}H${n(-x0)}`;
    for (const f of [-0.25, 0, 0.25]) ribs += `M${n(w * f)},${n(y0)}V${n(-y0)}`;
    const posts = [[x0, y0], [-x0, y0], [x0, -y0], [-x0, -y0], [x0, 0], [-x0, 0]];
    return `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${GDRAFT(o, '#E6F0D8')}" fill-opacity="0.6" stroke="${INK}" stroke-width="${n(o.u * 0.8)}" stroke-dasharray="${n(o.u * 4)} ${n(o.u * 2)}"/><path d="${ribs}" stroke="${INK}" stroke-width="${n(o.u * 0.4)}"/><g fill="${INK}">${posts.map((p) => `<rect x="${n(p[0] - 0.2)}" y="${n(p[1] - 0.2)}" width="0.4" height="0.4"/>`).join('')}</g>`;
  },
  beehive(it, o) {
    const w = it.w, h = it.h, box = RR(-w / 2, -h / 2, w, h * 0.82, 0.06);
    return P(box, GDRAFT(o, '#F4EFD8'), INK, n(o.u * 1.2)) + `<rect x="${n(-w / 2)}" y="${n(h * 0.32)}" width="${n(w)}" height="${n(h * 0.18)}" fill="${GDRAFT(o, '#E2D2A8')}" stroke="${INK}" stroke-width="${n(o.u * 0.7)}"/>` + (o.icon ? '' : `<g transform="translate(0 ${n(-h * 0.1)})">${GTEXT(o, 'HIVE', Math.min(0.6, w * 0.26))}</g>`);
  },
  beehotel(it, o) {
    const w = it.w, h = it.h, box = RR(-w / 2, -h / 2, w, h, 0.05);
    let dots = ''; for (let i = 0; i < 8; i++) dots += `<circle cx="${n(-w / 2 + w * (i % 4 + 0.5) / 4)}" cy="${n(-h / 2 + h * (Math.floor(i / 4) + 0.5) / 2)}" r="${n(Math.min(w, h) * 0.08)}"/>`; return P(box, GDRAFT(o, '#E6D3B8'), INK, n(o.u * 1.1)) + `<g fill="${INK}">${dots}</g>`;
  },
  puddler(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#EFE4C2')}" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/><circle r="${n(R * 0.45)}" fill="url(#dd-water)" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>`;
  },
  hoophouse(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2, k = Math.max(3, Math.round(h / 4));
    let ribs = '';
    for (let i = 0; i <= k; i++) ribs += `M${n(x0)},${n(y0 + h * i / k)}H${n(-x0)}`;
    return `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${GDRAFT(o, '#EEF3F2')}" stroke="${INK}" stroke-width="${n(Math.max(0.2, o.u * 1.8))}"/><path d="${ribs}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}" stroke-dasharray="${n(o.u * 4)} ${n(o.u * 2)}"/><path d="M0,${n(y0)}V${n(-y0)}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>` + (o.icon ? '' : GTEXT(o, 'HOOP HOUSE', Math.min(1.3, w * 0.12), INK, GDRAFT(o, '#EEF3F2')));
  },
  coldframe(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2, k = Math.max(2, Math.round(w / 2));
    let bars = '';
    for (let i = 1; i < k; i++) bars += `M${n(x0 + w * i / k)},${n(y0)}V${n(-y0)}`;
    return `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${GDRAFT(o, '#DCEDEA')}" stroke="${INK}" stroke-width="${n(o.u * 1.3)}"/><path d="${bars}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>`;
  },
  potting(it, o) {
    const w = it.w, h = it.h, top = RR(-w / 2, -h / 2, w, h, 0.06);
    return P(top, GDRAFT(o, '#E6D3B8'), INK, n(o.u * 1.2)) + `<circle cx="${n(-w * 0.25)}" cy="0" r="${n(h * 0.22)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/><rect x="${n(w * 0.05)}" y="${n(-h * 0.3)}" width="${n(w * 0.35)}" height="${n(h * 0.6)}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`;
  },
  compost(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2, bw = w / 3;
    return [0, 1, 2].map((i) => `<rect x="${n(x0 + i * bw)}" y="${n(y0)}" width="${n(bw)}" height="${n(h)}" fill="${GDRAFT(o, ['#DDE7C8', '#D9C2A6', '#CDB79A'][i])}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>`).join('') + (o.icon ? '' : GTEXT(o, 'COMPOST', Math.min(0.9, h * 0.26), INK, '#fff'));
  },
  rainbarrel(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#D7ECF6')}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>` + (o.icon ? '' : GTEXT(o, 'RB', R * 0.75));
  },
  spigot(it, o) {
    const R = Math.min(it.w, it.h) / 2;
    return `<circle r="${n(R)}" fill="#fff" stroke="${INK}" stroke-width="${n(o.u * 1.1)}"/>` + (o.icon ? '' : GTEXT(o, 'W', R * 1.1));
  },
  classroom(it, o) {
    const w = it.w, h = it.h, R = Math.min(w, h * 1.1) / 2, cy = -h / 2 + 2.2;
    const arc = (r, a) => { const x = r * Math.sin(a), y = cy + r * Math.cos(a); return `M${n(-x)},${n(y)}A${n(r)},${n(r)} 0 0 0 ${n(x)},${n(y)}`; };
    const rows = [R * 0.42, R * 0.62, R * 0.82].filter((r) => cy + r < h / 2 - 0.4);
    return `<ellipse rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${GDRAFT(o, '#EFE8DA')}" fill-opacity="0.7" stroke="${INK}" stroke-width="${n(o.u * 0.8)}" stroke-dasharray="${n(o.u * 5)} ${n(o.u * 3)}"/>` + rows.map((r) => `<path d="${arc(r, 1.05)}" fill="none" stroke="${INK}" stroke-width="${n(Math.max(0.5, o.u * 5))}"/><path d="${arc(r, 1.05)}" fill="none" stroke="${GDRAFT(o, '#E6D3B8')}" stroke-width="${n(Math.max(0.3, o.u * 3))}"/>`).join('') + `<rect x="-2.5" y="${n(cy - 1)}" width="5" height="2" fill="${GDRAFT(o, '#E6D3B8')}" stroke="${INK}" stroke-width="${n(o.u * 1)}"/>`;
  },
  sign(it, o) {
    const w = it.w, h = it.h, x0 = -w / 2, y0 = -h / 2;
    return `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${GDRAFT(o, '#F6EFD2')}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>` + (o.icon ? '' : GTEXT(o, 'i', Math.min(h * 0.9, w * 0.4)));
  },
  marker(it, o) {
    const R = Math.min(it.w, it.h) / 2, num = String(it.num || 1).slice(0, 2);
    const t = o.icon ? '' : GTEXT(o, esc(num), R * (num.length > 1 ? 1.05 : 1.3), INK);
    return `<circle r="${n(R)}" fill="${GDRAFT(o, '#FFE38A')}" stroke="${INK}" stroke-width="${n(o.u * 1.4)}"/>` + t;
  },
};
for (const [k, v] of Object.entries(GARDEN_T)) { T[k] = Object.assign({ id: k, kind: 'box', furn: true, garden: true }, v, { d: Object.assign({}, v.d) }); DDRAW[k] = GARDEN[k]; }
RDRAW.gpumpkin = GARDEN.gpumpkin;   // the rest of the rendered garden pieces: objects.js
T.trellis = { id: 'trellis', name: 'Trellis', kind: 'line', d: { style: 'grape', width: 3 }, band: 4.4 };
RDRAW.trellis = DDRAW.trellis = trellisDraw;

/* ------------------------------------------------------------------ garden walls: retaining, stone, seat, brick, timber
 * A line item; `width` is the wall thickness (set by the style), `height` its height, `smooth` makes the run a curve. */
function openSpline(pts, step) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const k = Math.max(2, Math.ceil(dist(p1, p2) / (step || 0.5)));
    for (let j = 1; j <= k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  return out;
}
const wallLine = (it) => (it.smooth ? openSpline(it.pts, 0.4) : it.pts);
/* walk each run and hand back unit slots {x,y,a,len} (a in degrees); straight walls restart at every corner */
function wallUnits(it, lenFn) {
  const runs = it.smooth ? [wallLine(it)] : it.pts.slice(1).map((p, i) => [it.pts[i], p]), out = [];
  for (const run of runs) {
    const L = polyLen(run);
    for (let d = 0, i = 0; d < L - 0.05; i++) {
      const len = Math.min(lenFn(i), L - d), m = d + len / 2;
      const a = pointAlong(run, Math.max(0, m - 0.1)), b = pointAlong(run, Math.min(L, m + 0.1)), c = pointAlong(run, m);
      out.push({ x: c[0], y: c[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, len });
      d += len;
    }
  }
  return out;
}
function wallDraw(it, o) {   // drafting: a double line with joints across; rendered walls are in objects.js
  const st = WALL_STYLES[it.style] ? it.style : 'seat', t = it.width || WALL_W[st], line = wallLine(it), d = ptsD(line);
  const col = o.color ? { block: '#E4E0D8', stone: '#E3DCCF', seat: '#EADFCB', brick: '#EBC9BC', timber: '#E3D2BE' }[st] : '#fff';
  const step = { block: () => 1.5, stone: (i) => 0.7 + ((i * 7) % 5) * 0.15, seat: () => 2.5, brick: () => 0.75, timber: () => 8 }[st];
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(t)}" stroke-linejoin="miter"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${n(Math.max(0.05, t - o.u * 2.4))}" stroke-linejoin="miter"/>` +
    `<g stroke="${INK}" stroke-width="${n(o.u * 0.6)}">${wallUnits(it, step).map((u) => { const r = u.a * Math.PI / 180, ex = u.len / 2 * Math.cos(r), ey = u.len / 2 * Math.sin(r), nx = -Math.sin(r) * t / 2, ny = Math.cos(r) * t / 2; return `<path d="M${n(u.x + ex - nx)},${n(u.y + ey - ny)}L${n(u.x + ex + nx)},${n(u.y + ey + ny)}"/>`; }).join('')}</g>`;
}

{ const draftFence = DDRAW.fence; DDRAW.fence = (it, o) => fenceRuns(it, o).map((run) => draftFence(Object.assign({}, it, { pts: run }), o)).join(''); }
DDRAW.gate = gateDraw;
/* ------------------------------------------------------------------ steps and stairs
 * A box item: w is the width of the steps, h the run. The top is the -y end (turn the item to point it uphill).
 * Treads are about 14 in. deep, the comfortable outdoor step; the riser count gives the rise it climbs. */
const STAIR_STYLES = { stone: 'Stone steps', concrete: 'Concrete steps', brick: 'Brick steps', wood: 'Wood steps', timber: 'Timber and gravel steps' };
const stairSteps = (it) => Math.max(2, Math.round(it.h / 1.17));
function stairsDraw(it, o) {
  const w = it.w, h = it.h, k = stairSteps(it), t = h / k, st = STAIR_STYLES[it.style] ? it.style : 'stone', x0 = -w / 2, y0 = -h / 2;
  const col = o.color ? { stone: '#E3DCCF', concrete: '#E4E2DC', brick: '#EBC9BC', wood: '#E6D3B8', timber: '#E6DFCF' }[st] : '#fff', fs = Math.min(1.1, w * 0.3, t * 0.9);
  let s = `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${col}" stroke="${INK}" stroke-width="${n(o.u * 1.2)}"/>`, lines = '';
  for (let i = 1; i < k; i++) lines += `M${n(x0)},${n(y0 + i * t)}H${n(-x0)}`;
  s += `<path d="${lines}" stroke="${INK}" stroke-width="${n(o.u * 0.7)}"/>`;
  // the arrow points up the steps, as on a drafted plan
  s += `<path d="M0,${n(-y0 - t * 0.5)}V${n(y0 + t * 0.9)}" stroke="${INK}" stroke-width="${n(o.u * 0.9)}"/><path d="M0,${n(y0 + t * 0.35)}l${n(-w * 0.09)},${n(t * 0.6)}h${n(w * 0.18)}z" fill="${INK}"/><circle cx="0" cy="${n(-y0 - t * 0.5)}" r="${n(o.u * 1.4)}" fill="${INK}"/>`;
  if (!o.icon && fs > 0.45) s += `<text x="${n(w * 0.16)}" y="${n(-y0 - t * 0.5)}" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" fill="${INK}" dominant-baseline="central" paint-order="stroke" stroke="${col}" stroke-width="${n(fs * 0.3)}">UP</text>`;
  return s;
}
DDRAW.stairs = stairsDraw;
/* ------------------------------------------------------------------ sheds and greenhouses
 * A box item: w x h is the roof seen from above. The ridge runs along the item's length (local y) and the doors
 * are at the +y end, marked by a ramp. Turn the item to face the doors where they are wanted. */
const SHED_STYLES = { gable: 'Garden shed, gable roof', barn: 'Barn-style shed', lean: 'Lean-to shed', green: 'Greenhouse' };
const SHED_ROOFS = { shingle: 'Asphalt shingles', cedar: 'Cedar shakes', green: 'Green metal', red: 'Red metal', gray: 'Gray metal' };
function shedDraw(it, o) {
  const w = it.w, h = it.h, st = SHED_STYLES[it.style] ? it.style : 'gable', x0 = -w / 2, y0 = -h / 2, dw = Math.min(w * 0.6, st === 'green' ? 3 : 5);
  const R = (x, y, ww, hh, fill, extra) => `<rect x="${n(x)}" y="${n(y)}" width="${n(ww)}" height="${n(hh)}" fill="${fill}"${extra || ''}/>`;
  const col = o.color ? (st === 'green' ? '#DCEDEA' : '#EFEEE9') : '#fff', fs = Math.min(1.3, w * 0.16, h * 0.16);
  let s = R(x0, y0, w, h, col, ` stroke="${INK}" stroke-width="${n(Math.max(0.22, o.u * 2))}"`);
  if (st === 'green') { let g = ''; for (let y = y0 + 2; y < -y0 - 0.5; y += 2) g += `M${n(x0)},${n(y)}H${n(-x0)}`; s += `<path d="${g}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>`; }
  if (st !== 'lean') s += `<path d="M0,${n(y0)}V${n(-y0)}" stroke="${INK}" stroke-width="${n(o.u * 0.8)}" stroke-dasharray="${n(o.u * 6)} ${n(o.u * 3)}"/>`;
  if (st === 'barn') s += `<path d="M${n(-w * 0.27)},${n(y0)}V${n(-y0)}M${n(w * 0.27)},${n(y0)}V${n(-y0)}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}"/>`;
  s += `<path d="M${n(-dw / 2)},${n(-y0)}v1.2h${n(dw)}v-1.2" fill="${col}" stroke="${INK}" stroke-width="${n(o.u * 0.8)}"/><path d="M${n(-dw / 2)},${n(-y0)}H${n(dw / 2)}" stroke="${col}" stroke-width="${n(Math.max(0.3, o.u * 2.6))}"/>`;
  if (!o.icon && fs > 0.5) s += `<text y="0" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" letter-spacing="0.05em" fill="${INK}" paint-order="stroke" stroke="${col}" stroke-width="${n(fs * 0.3)}">${st === 'green' ? 'GREENHOUSE' : 'SHED'}</text>`;
  return s;
}
DDRAW.shed = shedDraw;
DDRAW.wall = wallDraw;
/* string lights: a wire between anchor points with bulbs along it (bistro = big bulbs every 2 ft, fairy = tiny bulbs every 6 in) */
const LIGHT_STYLES = { bistro: 'Bistro string lights', fairy: 'Fairy lights' };
function lightsDraw(it, o) {
  const st = it.style === 'fairy' ? 'fairy' : 'bistro', line = wallLine(it), d = ptsD(line), L = polyLen(line), gap = st === 'fairy' ? 0.5 : 2, bulbs = [];
  for (let x = gap / 2; x < L; x += gap) bulbs.push(pointAlong(line, x));
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 0.6)}" stroke-dasharray="${n(o.u * 4)} ${n(o.u * 2)}"/>` +
    `<g fill="${o.color ? '#F6D57E' : '#fff'}" stroke="${INK}" stroke-width="${n(o.u * 0.5)}">${bulbs.map((p) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${st === 'fairy' ? 0.1 : 0.25}"/>`).join('')}</g>` +
    `<g fill="${INK}">${it.pts.map((p) => `<rect x="${n(p[0] - 0.25)}" y="${n(p[1] - 0.25)}" width="0.5" height="0.5"/>`).join('')}</g>`;
}
DDRAW.lights = lightsDraw;
/* ------------------------------------------------------------------ natural water: ponds (closed shape) and streams (line with a width) */
const ROCK = ['#9A9384', '#8A8374', '#ADA595', '#7E776A', '#B5AD9C', '#938A78'];
function boulder(x, y, r, rng) {
  const k = 7 + Math.floor(rng() * 3), pts = [], turn = rng() * 6.3, flat = 0.72 + rng() * 0.22;
  for (let i = 0; i < k; i++) { const a = 2 * Math.PI * i / k + rng() * 0.35, rr = r * (0.84 + rng() * 0.28), u = rr * Math.cos(a), v = rr * flat * Math.sin(a); pts.push([u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)]); }
  const at = (s, dx, dy) => shapeD(pts.map((p) => [x + p[0] * s + dx * r, y + p[1] * s + dy * r]), true), c = tone(ROCK[Math.floor(rng() * ROCK.length)], (rng() - 0.5) * 0.3, (rng() - 0.5) * 0.08);
  const F = (d, col, op) => `<path d="${d}" fill="${col}"${op ? ` fill-opacity="${op}"` : ''}/>`;
  return F(at(1.04, -0.24, 0.2), '#14180F', 0.34) + F(at(1, 0, 0), tone(c, 0.06, -0.2)) + F(at(0.88, 0.07, -0.06), tone(c, 0, -0.03)) + F(at(0.6, 0.17, -0.15), tone(c, 0, 0.09), 0.85) + F(at(0.27, 0.27, -0.23), '#FFF8E8', 0.3);
}
function lilyPad(x, y, r, rng) {
  const a = rng() * TAU, c = tone(['#5C8F45', '#6A9A4C', '#4F8240', '#7C9A4A'][Math.floor(rng() * 4)], 0, (rng() - 0.5) * 0.05), at = (t, q) => `${n(x + q * r * Math.cos(a + t))},${n(y + q * r * Math.sin(a + t))}`;
  const pad = (q) => `M${at(0, 0.08 * q)}L${at(0.17, q)}A${n(r * q)},${n(r * q)} 0 1 1 ${at(-0.17, q)}Z`;
  let v = '';
  for (let i = 0; i < 9; i++) { const t = 0.5 + i * (TAU - 1) / 8; v += `M${at(t, 0.1)}L${at(t + (rng() - 0.5) * 0.1, 0.82)}`; }
  return `<path d="${pad(1)}" transform="translate(${n(-r * 0.12)} ${n(r * 0.1)})" fill="#0B1F1C" fill-opacity="0.4"/><path d="${pad(1)}" fill="${tone(c, 0, -0.07)}"/><path d="${pad(0.93)}" fill="${c}"/>` +
    `<circle cx="${n(x + r * 0.26)}" cy="${n(y - r * 0.24)}" r="${n(r * 0.5)}" fill="${tone(c, 0, 0.07)}" fill-opacity="0.55"/><path d="${v}" stroke="${tone(c, 0, 0.12)}" stroke-opacity="0.6" stroke-width="0.02" fill="none"/>` +
    (rng() < 0.22 ? lilyFlower(x - Math.cos(a) * r * 0.25, y - Math.sin(a) * r * 0.25, r * 0.46, rng() < 0.5 ? '#F0B9CD' : '#FBF6EA', rng) : '');
}
function lilyFlower(x, y, r, c, rng) {
  let a = '', b = '';
  const a0 = rng() * TAU;
  for (let i = 0; i < 9; i++) a += leafP(x, y, a0 + i * TAU / 9, r * (0.92 + rng() * 0.14), r * 0.4);
  for (let i = 0; i < 7; i++) b += leafP(x, y, a0 + 0.3 + i * TAU / 7, r * 0.62, r * 0.3);
  return `<path d="${a}" fill="${tone(c, 0, -0.05)}" stroke="${tone(c, 0, -0.25)}" stroke-opacity="0.5" stroke-width="0.015"/><path d="${b}" fill="${tone(c, 0, 0.03)}" stroke="${tone(c, 0, -0.2)}" stroke-opacity="0.5" stroke-width="0.012"/>` + lineP(dot(x, y), '#E9B93C', r * 0.32);
}
function rushes(x, y, rng) {
  const by = ['', '', ''];
  for (let i = 0; i < 20; i++) { const a = rng() * TAU, L = 0.55 + rng() * 0.65; by[clamp(Math.round(1 + litAt(Math.cos(a), Math.sin(a), 1) * 0.9 + (rng() - 0.5)), 0, 2)] += bladeP(x, y, a, L, 0.09, (rng() - 0.5) * 0.7); }
  return lineP(dot(x, y), '#2F4F22', 0.7, 0.45) + fillP(by[0], '#456F2C') + fillP(by[1], '#5E8C3A') + fillP(by[2], '#86AB52');
}
function pondRender(it, o, rng) {
  const poly = shapePoly(it.pts, it.smooth), d = shapeD(it.pts, it.smooth), ring = poly.concat([poly[0]]), L = polyLen(ring);
  const inlets = o.icon ? [] : pondInlets({ id: it.id }, o), atInlet = (p) => inlets.some((m) => dist(p, m.p) < m.w / 2 + 0.45);
  const xs0 = poly.map((q) => q[0]), ys0 = poly.map((q) => q[1]), mid = `pm-${String(it.id).replace(/[^\w-]/g, '')}`;
  const mbox = `x="${n(Math.min(...xs0) - 4)}" y="${n(Math.min(...ys0) - 4)}" width="${n(Math.max(...xs0) - Math.min(...xs0) + 8)}" height="${n(Math.max(...ys0) - Math.min(...ys0) + 8)}"`;
  const edgeMask = inlets.length ? `<defs><mask id="${mid}" maskUnits="userSpaceOnUse" ${mbox}><rect ${mbox} fill="#fff"/>${inlets.map((m) => `<circle cx="${n(m.p[0])}" cy="${n(m.p[1])}" r="${n(m.w / 2 + 0.15)}" fill="#000"/>`).join('')}</mask></defs>` : '';
  const edge = (svg) => (inlets.length ? `<g mask="url(#${mid})">${svg}</g>` : svg);
  if (!o.render) {
    let s = edgeMask + `<path d="${d}" fill="${o.color ? '#D3E9EC' : '#fff'}"/><path d="${d}" fill="url(#dd-water)"/>` + edge(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(o.u * 2)}" stroke-linejoin="round"/>`);
    for (let x = 0; x < L; x += 1.6) { const p = pointAlong(ring, x); if (atInlet(p)) continue; s += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(0.35 + rng() * 0.25)}" fill="#fff" stroke="${INK}" stroke-width="${n(o.u * 0.6)}"/>`; }
    return s;
  }
  let s = edgeMask + edge(`<path d="${d}" fill="none" stroke="#7D735F" stroke-width="1.5" stroke-linejoin="round"/>`);
  s += inlets.map((m) => `<circle cx="${n(m.p[0])}" cy="${n(m.p[1])}" r="${n(m.w / 2 + 0.2)}" fill="#3F7468"/>`).join('');
  s += `<path d="${d}" fill="url(#ld-pond)"/><path d="${d}" fill="#fff" filter="url(#ld-shimmer)"/>`;
  s += edge(`<path d="${d}" fill="none" stroke="#14302C" stroke-opacity="0.45" stroke-width="0.9" stroke-linejoin="round"/>`);
  const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const area = polyArea(poly);
  if (!o.icon) s += `<ellipse cx="${n(bb[0] + (bb[2] - bb[0]) * 0.38)}" cy="${n(bb[1] + (bb[3] - bb[1]) * 0.35)}" rx="${n((bb[2] - bb[0]) * 0.22)}" ry="${n((bb[3] - bb[1]) * 0.12)}" fill="#fff" fill-opacity="0.1" filter="url(#ld-softw)"/>`;
  // lily pads in loose groups, kept off the edge
  const pads = clamp(Math.round(area / 22), 3, 46), set = [];
  for (let tries = 0, hub = null, left = 0; set.length < pads && tries < 500; tries++) {
    if (!left) { hub = [bb[0] + rng() * (bb[2] - bb[0]), bb[1] + rng() * (bb[3] - bb[1])]; if (!inPoly(hub, poly) || segMin(hub, poly) < 1.4) continue; left = 3 + Math.floor(rng() * 5); }
    left--;
    const t = rng() * TAU, q = rng() * 1.7, r = 0.3 + rng() * 0.38, p = [hub[0] + q * Math.cos(t), hub[1] + q * Math.sin(t)];
    if (inPoly(p, poly) && segMin(p, poly) > 0.9 + r && !set.some((e) => dist(e, p) < (e[2] + r) * 0.82)) set.push([p[0], p[1], r]);
  }
  s += set.map((p) => lilyPad(p[0], p[1], p[2], rng)).join('');
  // boulder edge with a few clumps of rushes
  let x = 0, k = 0;
  while (x < L) { const r = 0.35 + rng() * 0.45, p = pointAlong(ring, x); if (!atInlet(p)) s += (k % 7 === 3 ? rushes(p[0], p[1], rng) : boulder(p[0], p[1], r, rng)); x += r * 1.5 + rng() * 0.3; k++; }
  return s;
}
/* ------------------------------------------------------------------ where a stream meets a pond
 * The end of a stream that touches (or comes within ~2 ft of) a pond is its mouth: the water flows that way,
 * the course reaches into the pond, and the pond opens its edge there. o.water lists the ponds and streams. */
function nearestOnPoly(p, poly) {
  let best = null, bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1), q = [a[0] + dx * t, a[1] + dy * t], d = dist(p, q);
    if (d < bd) { bd = d; best = q; }
  }
  return { q: best, d: bd };
}
function segCross(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}
const streamLine = (st) => (st.smooth ? openSpline(st.pts, 0.4) : st.pts);
function nearestOnLine(p, line) {
  let best = line[0], bd = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1), q = [a[0] + dx * t, a[1] + dy * t], d = dist(p, q);
    if (d < bd) { bd = d; best = q; }
  }
  return { q: best, d: bd };
}
/* where a stream's own line crosses the bank of the stream it joins (walking back from the joined end) */
function bankPoint(line, other, fromEnd) {
  const L = polyLen(line);
  for (let d = 0; d <= L; d += 0.2) { const p = pointAlong(line, fromEnd ? L - d : d); if (nearestOnLine(p, other.line).d >= other.w / 2) return p; }
  return fromEnd ? line[0] : line[line.length - 1];
}
const pondGeo = (pd) => ({ id: pd.id, poly: shapePoly(pd.pts, pd.smooth), d: shapeD(pd.pts, pd.smooth) });
function streamCourse(it, o) {
  const w = it.width || 3;
  let line = it.smooth ? openSpline(it.pts, 0.4) : it.pts.map((p) => p.slice());
  const ponds = (o.water || []).filter((x) => x.type === 'pondShape' && !x.hidden).map(pondGeo);
  const touch = (p) => ponds.find((pd) => inPoly(p, pd.poly) || nearestOnPoly(p, pd.poly).d < 2 + w / 2);
  /* other streams: an end that lands on one joins it (a tributary), and the water flows that way */
  const others = (o.water || []).filter((x) => x.type === 'stream' && x.id !== it.id && !x.hidden).map((x) => ({ id: x.id, line: streamLine(x), w: x.width || 3 }));
  const onStream = (p) => others.find((x) => nearestOnLine(p, x.line).d < x.w / 2 + 0.6);
  const t0 = touch(line[0]), t1 = touch(line[line.length - 1]);
  if ((t0 && !t1) || (!t0 && !t1 && onStream(line[0]) && !onStream(line[line.length - 1]))) line = line.slice().reverse();
  const pond = t0 && !t1 ? t0 : t1;
  let mouth = null;
  if (pond) {
    let e = line[line.length - 1];
    if (!inPoly(e, pond.poly)) {   // stops short of the water: carry it over the edge
      const { q } = nearestOnPoly(e, pond.poly), L = dist(e, q) || 1, dir = [(q[0] - e[0]) / L, (q[1] - e[1]) / L];
      if (dist(e, q) > 0.05) line = line.concat([q]);
      e = [q[0] + dir[0] * (w * 0.5 + 0.8), q[1] + dir[1] * (w * 0.5 + 0.8)];
      line = line.concat([e]);
    }
    // the first place the course crosses into the pond
    let along = 0;
    for (let i = 1; i < line.length && !mouth; i++) {
      const a = line[i - 1], b = line[i];
      let tb = null;
      for (let k = 0; k < pond.poly.length; k++) { const t = segCross(a, b, pond.poly[k], pond.poly[(k + 1) % pond.poly.length]); if (t !== null && (tb === null || t < tb)) tb = t; }
      if (tb !== null || inPoly(b, pond.poly)) {
        const t = tb === null ? 1 : tb, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], L = dist(a, b) || 1;
        mouth = { pond, p, dir: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], d: along + L * t, w };
      }
      along += dist(a, b);
    }
  }
  const joins = [];
  if (!pond) {
    const e = line[line.length - 1], x = onStream(e);
    if (x) { const { q } = nearestOnLine(e, x.line); if (dist(e, q) > 0.05) line = line.concat([q]); joins.push({ s: x, p: bankPoint(line, x, true) }); }
  }
  { const x = onStream(line[0]); if (x && !joins.some((j) => j.s.id === x.id)) joins.push({ s: x, p: bankPoint(line, x, false) }); }
  return { line, ponds, mouth, w, joins };
}
/* the places where other streams run into this one: its banks open there */
function streamInlets(it, o) {
  const out = [];
  for (const x of (o.water || [])) {
    if (x.type !== 'stream' || x.id === it.id || x.hidden) continue;
    const c = streamCourse(x, o);
    for (const j of c.joins) if (j.s.id === it.id) out.push({ p: j.p, w: c.w });
  }
  return out;
}
/* the inlets other streams make in this pond */
function pondInlets(pd, o) {
  return (o.water || []).filter((x) => x.type === 'stream' && !x.hidden).map((s) => streamCourse(s, o).mouth).filter((m) => m && m.pond.id === pd.id);
}
/* a polyline shifted sideways by off */
function offsetLine(line, off) {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = dist(a, b) || 1;
    return [p[0] - (b[1] - a[1]) / L * off, p[1] + (b[0] - a[0]) / L * off];
  });
}
function streamDraw(it, o, rng) {
  const c = streamCourse(it, o), line = c.line, d = ptsD(line), w = c.w, L = polyLen(line), uid0 = String(it.id).replace(/[^\w-]/g, '');
  const inPond = (p, pad) => c.ponds.some((pd) => inPoly(p, pd.poly) || nearestOnPoly(p, pd.poly).d < (pad || 0));
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), m = w + 4;
  const box = `x="${n(Math.min(...xs) - m)}" y="${n(Math.min(...ys) - m)}" width="${n(Math.max(...xs) - Math.min(...xs) + 2 * m)}" height="${n(Math.max(...ys) - Math.min(...ys) + 2 * m)}"`;
  const wet = c.ponds.filter((pd) => line.some((p) => inPoly(p, pd.poly)));
  // a mask that lets the stream melt into the pond water (soft in Rendered, a clean cut in the drafting styles)
  const joinS = c.joins.map((j) => j.s), inl = o.icon ? [] : streamInlets(it, o);
  const mid = `sm-${uid0}`, masked = (wet.length || joinS.length) && !o.icon;
  /* the banks open where another stream comes in */
  const gid = `sg-${uid0}`, gap = (svg) => (inl.length ? `<g mask="url(#${gid})">${svg}</g>` : svg);
  const gapDefs = inl.length ? `<defs><mask id="${gid}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/>${inl.map((j) => `<circle cx="${n(j.p[0])}" cy="${n(j.p[1])}" r="${n(j.w / 2 + 0.2)}" fill="#000"/>`).join('')}</mask></defs>` : '';
  let s = masked ? `<defs><mask id="${mid}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/>${wet.map((pd) => `<path d="${pd.d}" fill="#000"${o.render ? ' filter="url(#ld-mouth)"' : ''}/>`).join('')}${joinS.map((x) => `<path d="${ptsD(x.line)}" fill="none" stroke="#000" stroke-width="${n(x.w - 0.05)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</mask></defs>` : '';
  s += gapDefs;
  const at = (dd) => { const p = pointAlong(line, dd), a = pointAlong(line, Math.max(0, dd - 0.15)), b = pointAlong(line, Math.min(L, dd + 0.15)); return [p, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const flowLen = c.mouth ? c.mouth.d : L;
  if (!o.render) {
    let g = gap(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"/>`) + `<path d="${d}" fill="none" stroke="${o.color ? '#D3E9EC' : '#fff'}" stroke-width="${n(Math.max(0.1, w - o.u * 2.4))}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#dd-water)" stroke-width="${n(Math.max(0.1, w - o.u * 2.4))}" stroke-linejoin="round" stroke-linecap="round"/>`;
    for (let dd = Math.min(4, flowLen / 2); dd < flowLen - 1; dd += 7) {   // flow arrows, pointing downstream
      const [p, a] = at(dd), k = Math.min(0.9, w * 0.3);
      g += `<g transform="translate(${n(p[0])} ${n(p[1])}) rotate(${n(a * 180 / Math.PI)})"><path d="M${n(-k * 1.4)},0H${n(k * 0.6)}" stroke="${INK}" stroke-width="${n(o.u * 0.8)}"/><path d="M${n(k)},0L${n(-k * 0.2)},${n(-k * 0.55)}V${n(k * 0.55)}Z" fill="${INK}"/></g>`;
    }
    return masked ? `<g mask="url(#${mid})">${g}</g>` + s : g;
  }
  const band = (col, wd, op) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(wd)}" stroke-linejoin="round" stroke-linecap="round"${op ? ` stroke-opacity="${op}"` : ''}/>`;
  const soft = (body) => (o.icon ? body : `<g filter="url(#ld-softw)"><rect ${box} fill="none"/>${body}</g>`);
  const off = (dd, y) => { const [p, a] = at(dd); return [p[0] - Math.sin(a) * y, p[1] + Math.cos(a) * y]; };
  const specks = {}, speck = (p, col, wd) => { const k = `${col} ${wd}`; specks[k] = (specks[k] || '') + dot(p[0], p[1]); };
  const lay = (bag) => Object.entries(bag).map(([k, e]) => lineP(e, k.split(' ')[0], +k.split(' ')[1])).join('');
  for (const side of [-1, 1]) for (let dd = 0; dd < L; dd += 0.16 + rng() * 0.12) speck(off(dd, side * (w / 2 + 0.05 + rng() * 0.6)), ['#A79C84', '#7C725C', '#BDB39B', '#8F8570'][Math.floor(rng() * 4)], [0.1, 0.15, 0.21][Math.floor(rng() * 3)]);
  let g = gap(band('#8C8168', w + 1.35) + lay(specks));
  g += band('#7F9179', w) + soft(band('#5E8A84', w * 0.8) + band('#3E7274', w * 0.5) + band('#2F6267', w * 0.24)) + band('#1D3C3A', w, 0.08);
  // glints: broken lines of light that follow the current, and the odd riffle stone with a wake
  const lanes = ['', '', ''], step = clamp(L / 260, 0.45, 2);
  for (let dd = 0.4; dd < flowLen - 0.5; dd += step * (0.5 + rng())) {
    const y = (rng() + rng() - 1) * w * 0.42, len = 0.35 + rng() * 0.9, j = Math.floor(rng() * 3), q = [0, 0.33, 0.66, 1].map((t) => off(Math.min(flowLen, dd + len * t), y + Math.sin(t * 5 + dd) * 0.03));
    lanes[j] += `M${q.map((p) => `${n(p[0])},${n(p[1])}`).join('L')}`;
  }
  g += lineP(lanes[0], '#FFFFFF', 0.045, 0.5) + lineP(lanes[1], '#E4F4F2', 0.07, 0.3) + lineP(lanes[2], '#12383B', 0.06, 0.22);
  if (w > 1.5 && !o.icon) for (let dd = 1.5 + rng() * 3; dd < flowLen - 1.5; dd += 4 + rng() * 6) {
    const y = (rng() - 0.5) * w * 0.55, r = 0.2 + rng() * 0.16, p = off(dd, y), wake = [];
    for (const e of [-1, 1]) wake.push([off(dd - r * 1.15, y), off(dd - r * 0.5, y + e * r * 1.15), off(dd + r * 1.4, y + e * r * 1.25), off(dd + r * 3.6, y + e * r * 0.9)].map((q) => `${n(q[0])},${n(q[1])}`));
    g += wake.map((q) => `<path d="M${q[0]}Q${q[1]} ${q[2]}T${q[3]}" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="0.05" stroke-linecap="round"/>`).join('') + boulder(p[0], p[1], r, rng);
  }
  s += masked ? `<g mask="url(#${mid})">${g}</g>` : g;
  // rocks along both banks, stopping at the pond edge
  for (const side of [-1, 1]) for (let dd = rng() * 0.6; dd < L; dd += 0.7 + rng() * 0.7) {
    const [p, a] = at(dd), r = 0.22 + rng() * 0.35, off = side * (w / 2 + 0.25 + rng() * 0.2), q = [p[0] - Math.sin(a) * off, p[1] + Math.cos(a) * off];
    if (!inPond(q, 0.9) && !joinS.some((x) => nearestOnLine(q, x.line).d < x.w / 2 + 0.55) && !inl.some((jn) => dist(q, jn.p) < jn.w / 2 + 0.5)) s += boulder(q[0], q[1], r, rng);
  }
  if (c.mouth && !o.icon) {   // where it pours in: two boulders frame the mouth, foam, and rings spreading over the pond
    const { p, dir } = c.mouth, nx = -dir[1], ny = dir[0];
    for (const sd of [-1, 1]) s += boulder(p[0] + nx * sd * (w / 2 + 0.55) - dir[0] * 0.2, p[1] + ny * sd * (w / 2 + 0.55) - dir[1] * 0.2, 0.55 + rng() * 0.2, rng);
    const fx = p[0] + dir[0] * 0.5, fy = p[1] + dir[1] * 0.5, deg = Math.atan2(dir[1], dir[0]) * 180 / Math.PI;
    let foam = `<g transform="translate(${n(fx)} ${n(fy)}) rotate(${n(deg)})"><path d="M-0.1,${n(-w * 0.42)}Q0.35,0 -0.1,${n(w * 0.42)}" stroke="#fff" stroke-opacity="0.85" stroke-width="0.12" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 10; i++) foam += `<circle cx="${n(0.2 + rng() * 0.9)}" cy="${n((rng() - 0.5) * w * 0.8)}" r="${n(0.04 + rng() * 0.07)}" fill="#fff" fill-opacity="0.8"/>`;
    s += foam + '</g>';
    const cid = `mc-${uid0}`, rc = [p[0] + dir[0] * 0.9, p[1] + dir[1] * 0.9], R = Math.max(2.5, w * 1.2);
    s += `<defs><clipPath id="${cid}"><path d="${c.mouth.pond.d}"/></clipPath></defs><g clip-path="url(#${cid})" fill="none" stroke="#fff">`;
    for (let i = 0; i < 3; i++) {
      s += `<circle cx="${n(rc[0])}" cy="${n(rc[1])}" r="${n(R * (i + 1) / 3.2)}" stroke-width="0.05" opacity="${n(0.4 - i * 0.12)}"/>`;
    }
    s += '</g>';
  }
  return s;
}
RDRAW.stream = DDRAW.stream = streamDraw;
RDRAW.ground = DDRAW.ground = (it, o, rng) => shapeRender(it, o, rng);
RDRAW.pondShape = DDRAW.pondShape = (it, o, rng) => shapeRender(it, o, rng);
DDRAW.poolShape = (it, o, rng) => shapeRender(it, o, rng);

/* draw one item. o: {u: ink width (ft), render, color, tags, hit, icon, seeTrees} */
function drawItem(it, o) {
  const t = T[it.type], rng = rngFor(it.id);
  const fn = (o.render && RDRAW[it.type]) || DDRAW[it.type];
  const gf = o.grow && !o.icon && !it.ex ? growF(it.type, o.grow) : 1;   // what is there already is as big as it is
  let inner = fn(gf < 1 ? Object.assign({}, it, { r: it.r * gf }) : it, o, rng);
  if (gf < 1) inner = `<circle r="${n(it.r)}" fill="none" stroke="${o.render ? '#fff' : INK}" stroke-opacity="${o.render ? 0.75 : 0.5}" stroke-width="${n(o.u * 0.7)}" stroke-dasharray="${n(o.u * 3)} ${n(o.u * 3)}"/>` + inner;
  let g;
  if (t.kind === 'circle' || t.kind === 'text') g = `<g transform="translate(${n(it.x)} ${n(it.y)})">${inner}</g>`;
  else if (t.kind === 'box') g = `<g transform="translate(${n(it.x)} ${n(it.y)}) rotate(${n(it.rot || 0)})">${inner}</g>`;
  else {
    g = inner;
    if (o.hit && t.kind === 'line') g += `<path d="${ptsD(it.smooth ? wallLine(it) : it.pts)}" fill="none" stroke="transparent" stroke-width="${n(Math.max(2, (it.width || 0) + 1))}" stroke-linejoin="round"/>`;
  }
  if (o.turfClip && !o.icon && (it.type === 'lawn' || it.type === 'lawnShape' || it.type === 'ground')) {
    /* the house's shadow falls on the grass: drawn with the lawn, inside the lawn's own outline */
    let sh = '';
    if (o.turfShadow && o.render) {
      const cid = 'lc-' + String(it.id).replace(/[^\w-]/g, '');
      const own = it.type === 'lawn' ? `<rect x="${n(-it.w / 2)}" y="${n(-it.h / 2)}" width="${n(it.w)}" height="${n(it.h)}" transform="translate(${n(it.x)} ${n(it.y)}) rotate(${n(it.rot || 0)})"/>` : `<path d="${shapeD(it.pts, it.smooth)}"/>`;
      sh = `<defs><clipPath id="${cid}">${own}</clipPath></defs><g clip-path="url(#${cid})">${castShadow(o.turfShadow, 1.8, 1, 0.36)}</g>`;
    }
    g = `<g clip-path="url(#turfClip)">${g}${sh}</g>`;
  }
  if (!o.icon && !(o.words && it.type !== 'building' && layerOf(it) === 'design')) g += itemLabel(it, o);
  const op = it.op !== undefined ? it.op : (o.seeTrees && t.tree && !o.icon ? 0.5 : null);
  return `<g${o.hit ? ` data-id="${esc(it.id)}"` : ''}${it.hidden ? ' display="none"' : ''}${op !== null && op < 1 ? ` opacity="${op}"` : ''}>${g}</g>`;
}
function itemCenter(it) {
  const k = T[it.type].kind;
  if (k === 'line') return pointAlong(it.pts, polyLen(it.pts) / 2);
  if (k === 'shape') { const p = shapePoly(it.pts, it.smooth); if (it.type === 'building') return innerPt(p); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; }
  return [it.x, it.y];
}
function itemLabel(it, o) {
  const t = T[it.type];
  if (t.kind === 'text' || it.type === 'bubble') return '';
  let s = '';
  if (it.label && it.type === 'building') {
    /* the halo is the roof's own color, so a ridge doesn't run through the letters and nothing looks stuck on */
    const [x, y] = itemCenter(it), base = (ROOF_COLORS[it.rcol] || ROOF_COLORS.tan)[1], dark = o.render && (it.rcol === 'charcoal' || it.rcol === 'brown'), c = o.render ? shade(base, dark ? -0.12 : 0.16) : '#fff';
    s += `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="1.8" letter-spacing="0.1em" fill="${dark ? '#fff' : INK}" paint-order="stroke" stroke="${c}" stroke-width="0.8" stroke-linejoin="round">${esc(it.label)}</text>`;
  } else if (it.label) {
    const fs = LABEL_FS, [x, y] = labelAt(it, o);
    s += `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${fs}" letter-spacing="0.05em" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="${n(fs * 0.3)}" stroke-linejoin="round">${esc(it.label)}</text>`;
  }
  return s;
}

const LABEL_FS = 1.45;
function labelAt(it, o) {
  const k = T[it.type].kind;
  if (k === 'circle') return [it.x, it.y + it.r + LABEL_FS * 0.9];
  if (k === 'line') { const [x, y] = itemCenter(it); return [x, y - (it.width || 0) / 2 - LABEL_FS * 1.1]; }
  const [x, y] = heartOf(it); return [x, o.tags && spOf(it) ? y - LABEL_FS * 1.4 : y];
}
/* Plant tags, as on a planting plan: the key code of a plant, or the codes of a bed, in a small white tag. They lie above everything that is drawn and none covers another: each takes the
 * best place left near its plant or in its bed, and a bed with many plants has its codes in two or three short lines */
const TAG = { fs: 1.15, line: 1.36, pad: 0.36, caps: [54, 57, 55, 57, 44, 42, 57, 60, 29, 34, 55, 43, 69, 55, 58, 55, 58, 58, 50, 44, 58, 52, 70, 51, 49, 43] };   // caps: how wide the letters of the display font are, in hundredths of their size
const tagWidth = (s) => [...s].reduce((w, c) => w + (c === ' ' ? 25 : c === '·' ? 21 : c >= 'A' && c <= 'Z' ? TAG.caps[c.charCodeAt(0) - 65] : 54), 0) / 100 * TAG.fs + TAG.pad * 2;
const tagPlaces = new Map();   // where the tag of an item could go, best first: kept until the item changes
function placesFor(it) {
  const sps = isBedType(it.type) ? bedMix(it).map((m) => m.sp) : [spOf(it)].filter(Boolean);
  if (!sps.length || sps[0].t === 'turf') return null;
  const codes = sps.map((q) => PLANT_CODE[q.id]), circle = T[it.type].kind === 'circle', key = codes.join() + JSON.stringify(circle ? [it.x, it.y, it.r] : [it.x, it.y, it.w, it.h, it.rot, it.pts, it.smooth]), had = tagPlaces.get(it.id);
  if (had && had.key === key) return had;
  const forms = [...new Set([1, 2, 3].map((k) => Math.ceil(codes.length / k)))].map((per) => { const rows = []; for (let i = 0; i < codes.length; i += per) rows.push(codes.slice(i, i + per).join(' · ')); return { rows, w: Math.max(...rows.map(tagWidth)) / 2, h: rows.length * TAG.line / 2 }; }), list = [];
  const add = (x, y, f, cost) => list.push({ x, y, f, cost, box: [x - f.w, y - f.h, x + f.w, y + f.h] });
  if (circle) [45, -45, 135, 90, 0, -135, 180, -90].forEach((a, i) => { const q = a * Math.PI / 180, far = it.r * 0.877; add(it.x + far * Math.cos(q), it.y + far * Math.sin(q), forms[0], i * 0.12); add(it.x + (it.r + 1.8) * Math.cos(q), it.y + (it.r + 1.8) * Math.sin(q), forms[0], 2.5 + i * 0.12); });
  else {
    const P = itemPoly(it), b = bbOf(P), c = heartOf(it), at = [c];
    for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const q = [b[0] + (b[2] - b[0]) * i / 10, b[1] + (b[3] - b[1]) * j / 10]; if (inPoly(q, P)) at.push(q); }
    for (const f of forms) for (const q of at) { let out = 0; for (const u of [-0.9, -0.45, 0, 0.45, 0.9]) for (const v of [-0.8, 0, 0.8]) if (!inPoly([q[0] + u * f.w, q[1] + v * f.h], P)) out++; add(q[0], q[1], f, out / 15 * f.w * f.h * 0.5 + Math.hypot(q[0] - c[0], q[1] - c[1]) * 0.09 + (f.rows.length - 1) * 0.3); }
    const w = (b[2] - b[0]) / 2, h = (b[3] - b[1]) / 2;   // beside the bed, for when there is no place left in it
    for (const f of forms) for (let i = 0; i < 12; i++) { const u = Math.cos(i * Math.PI / 6), v = Math.sin(i * Math.PI / 6); for (const far of [1, 4.5]) add((b[0] + b[2]) / 2 + u * (w + f.w + far), (b[1] + b[3]) / 2 + v * (h + f.h + far), f, 6 + far * 0.6 + i * 0.05 + (f.rows.length - 1) * 0.3); }
  }
  list.sort((p, q) => p.cost - q.cost);
  if (tagPlaces.size > 3000) tagPlaces.clear();
  const got = { key, list, r: circle ? it.r : 0 }; tagPlaces.set(it.id, got);
  return got;
}
/* The words of beds, patios and plants lie above everything that is drawn, or the shrubs in a bed would cover its name (o.words: drawItem leaves them out). A building keeps its name on its roof.
 * Above them come the notes: dimensions, callouts and text, or a name would cover those. */
const isNote = (it) => !!T[it.type].note || T[it.type].kind === 'text';
const hasWord = (it) => it.label && !it.hidden && it.type !== 'building' && !isNote(it);
/* a word belongs to its item: a click on it takes the item, unless that is locked. It stays solid when the item is made see-through, or nobody could read it */
const wordTag = (it, o) => `<g${o.hit ? ` data-id="${esc(it.id)}"${it.locked ? ' pointer-events="none"' : ''}` : ''}>`;
function wordDraw(it, o) {
  let s = '';
  try { s = itemLabel(it, o); } catch (e) { /* safeDraw has marked an item that can't be drawn */ }
  return wordTag(it, o) + s + '</g>';
}
/* a list of items from the bottom up; over: what lies on the things and under the words */
function stackItems(items, o, over = '') {
  const draw = (l) => l.map((it) => drawItem(it, o)).join('');
  return draw(items.filter((it) => !isNote(it))) + over + items.filter(hasWord).map((it) => wordDraw(it, o)).join('') + draw(items.filter(isNote));
}
/* the plant tags as [id, markup] */
function tagList(items, o) {
  const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), full = [], crowns = [], things = [], todo = [];
  for (const it of items) try {
    if (it.hidden) continue;
    const t = T[it.type], L = it.label && it.type !== 'building' && t.kind !== 'text' ? it.label : '';
    if (L) { const [x, y] = labelAt(it, o), w = L.length * LABEL_FS * 0.27; full.push([x - w, y - LABEL_FS * 0.6, x + w, y + LABEL_FS * 0.6]); }
    if (t.note) { full.push(...noteBoxes(it)); continue; }
    if (t.kind === 'text') { full.push(bbOf(itemPoly(it))); continue; }
    if (t.kind === 'circle' && t.plant && it.r > 1.5) crowns.push({ id: it.id, box: [it.x - it.r * 0.6, it.y - it.r * 0.6, it.x + it.r * 0.6, it.y + it.r * 0.6] });
    else if (t.kind === 'box' && !isBedType(it.type) && it.w * it.h < 150) things.push(bbOf(itemPoly(it)));
    const p = placesFor(it); if (p) todo.push([it, p]);
  } catch (e) { /* safeDraw has marked an item that can't be drawn */ }
  /* a plant's tag has little choice, a bed's can go anywhere in the bed: plants first, then the beds */
  const out = todo.map(() => ''), order = todo.map((q, i) => i).sort((i, j) => (todo[j][1].r > 0) - (todo[i][1].r > 0) || i - j);
  for (const i of order) {
    const [it, p] = todo[i]; let best = null, low = Infinity;
    for (const q of p.list) {
      if (q.cost >= low) break;
      let c = q.cost; const grown = [q.box[0] - 0.12, q.box[1] - 0.12, q.box[2] + 0.12, q.box[3] + 0.12];
      for (const b of full) c += over(grown, b) * 6;
      for (const b of crowns) if (b.id !== it.id) c += over(q.box, b.box) * 0.25;
      for (const b of things) c += over(q.box, b) * 0.12;
      if (c < low) { low = c; best = q; }
    }
    if (!best) continue;
    full.push(best.box);
    const { x, y, f } = best;
    out[i] = wordTag(it, o) + `<rect x="${n(x - f.w)}" y="${n(y - f.h - 0.03)}" width="${n(f.w * 2)}" height="${n(f.h * 2 + 0.06)}" rx="0.25" fill="#fff" stroke="${INK}" stroke-width="0.08"/>` +
      f.rows.map((r, k) => `<text x="${n(x)}" y="${n(y - f.h + (k + 0.5) * TAG.line)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${TAG.fs}" fill="${INK}">${esc(r)}</text>`).join('') + '</g>';
  }
  return todo.map((q, i) => [q[0].id, out[i]]).filter((q) => q[1]);
}
const tagLayer = (items, o) => tagList(items, o).map((q) => q[1]).join('');

/* icons for tools, library, schedule and the sheet key */
const ICON = {
  dtree: { r: 5 }, etree: { r: 5 }, bshrub: { r: 5 }, dshrub: { r: 5 }, birdbath: { r: 5 },
  perennial: { w: 10, h: 6.5, vb: [-5.6, -4.8, 11.2, 9.6] },
  annual: { w: 10, h: 6.5, vb: [-5.6, -4.8, 11.2, 9.6] },
  groundcover: { w: 8, h: 5.5, vb: [-4.5, -3.8, 9, 7.6] },
  bedShape: { pts: [[-4.5, -1], [-1, -3.4], [3.8, -2.2], [4.4, 2.2], [0, 3.4], [-3.6, 2.6]], smooth: true, sp: 'ecpu', vb: [-5.6, -4.8, 11.2, 9.6] },
  lawnShape: { pts: [[-4.8, -2], [-1.5, -3.8], [4, -3], [4.8, 2.4], [-1, 3.8], [-4.4, 2]], smooth: true, sp: 'cyda', vb: [-5.6, -4.8, 11.2, 9.6] },
  ground: { pts: [[-5, -4.2], [5, -4.2], [5, 4.2], [-5, 4.2]], smooth: false, finish: 'mulch', vb: [-5, -4.2, 10, 8.4] },
  paveShape: { pts: [[-4.6, -3.6], [2.4, -3.6], [4.6, -0.6], [4.6, 3.6], [-4.6, 3.6]], smooth: false, finish: 'flagstone', vb: [-5.6, -4.8, 11.2, 9.6] },
  patio: { w: 9, h: 7, finish: 'stone', vb: [-5, -4.2, 10, 8.4] },
  building: { pts: [[-4.6, -3.6], [1, -3.6], [1, -1], [4.6, -1], [4.6, 3.6], [-4.6, 3.6]], smooth: false, vb: [-5.6, -4.8, 11.2, 9.6] },
  deck: { w: 6, h: 5, vb: [-3.4, -2.9, 6.8, 5.8] },
  veg: { w: 6, h: 5, vb: [-3.4, -2.9, 6.8, 5.8] },
  gate: { w: 4, h: 2, vb: [-2.9, -1.3, 5.8, 5.8] },
  stairs: { w: 4, h: 6, vb: [-3.6, -3.6, 7.2, 7.2] },
  shed: { w: 8, h: 9, vb: [-5.6, -5.4, 11.2, 11.6] },
  wood: { w: 5, h: 3.6, vb: [-2.8, -2.4, 5.6, 4.8] },
  lawn: { w: 12, h: 9, vb: [-6.6, -5.6, 13.2, 11.2] },
  bubble: { w: 11, h: 7.4, zone: 'private', vb: [-6, -5, 12, 10] },
  path: { pts: [[-4, 3], [-1, -0.5], [4, -2]], width: 2.4, finish: 'pavers', vb: [-5.6, -4.8, 11.2, 9.6] },
  fence: { pts: [[-5, 3], [-1, 3], [4, -3]], vb: [-5.6, -4.8, 11.2, 9.6] },
  wall: { pts: [[-4.6, 3], [-1, 3], [3.6, -2.6]], vb: [-5.8, -4.6, 11.6, 9.4] },
  lights: { pts: [[-5, -2.4], [0, 1.2], [5, -2.4]], vb: [-6, -4.4, 12, 8.8] },
  arrow: { pts: [[-4.5, 3], [0, -1], [4.5, -1]], vb: [-5.6, -4.8, 11.2, 9.6] },
};
const CIRCLE_VB = [-5.6, -5.6, 11.2, 11.2];
for (const [k, v] of Object.entries(FURN_T)) { const w = v.d.w, h = v.d.h, m = Math.max(w, h) * 0.08; ICON[k] = { w, h, vb: [-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m] }; }
for (const [k, v] of Object.entries(GARDEN_T)) { const w = v.d.w, h = v.d.h, m = Math.max(w, h) * 0.1; ICON[k] = { w, h, vb: [-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m] }; }
ICON.trellis = { pts: [[-5, 1.6], [5, -1.6]], vb: [-6.2, -4.6, 12.4, 9.2] };
ICON.gpumpkin.cover = false;
ICON.pondShape = { pts: [[-4.4, -2.6], [0.5, -3.8], [4.4, -1.6], [3.2, 3.2], [-1.6, 3.6], [-4.6, 0.8]], smooth: true, vb: [-6.2, -5.4, 12.4, 10.8] };
ICON.stream = { pts: [[-5.4, 3.4], [-2.2, 0.4], [1.8, 1.4], [5.4, -3.2]], smooth: true, width: 2, vb: [-6, -4.6, 12, 9.2] };
ICON.poolShape = { pts: [[-4.5, -3], [1, -4], [4.6, -1], [3.5, 3.6], [-2, 3.8], [-4.8, 1]], smooth: true, vb: [-6, -5.2, 12, 10.4] };
/* look: what sets one row of the material list apart from another of the same type, such as its paving or its edging */
function iconItem(type, sp, look) {
  const spec = ICON[type] || {};
  const it = Object.assign({ id: 'icon-' + type + (sp || ''), type, x: 0, y: 0, rot: 0 }, clone(spec));
  delete it.vb;
  if (sp) it.sp = sp; else if (T[type].d.sp && !it.sp) it.sp = T[type].d.sp;
  return { it: Object.assign(it, look), vb: spec.vb || CIRCLE_VB };
}
/* standalone <svg> icon (uses the page's shared defs) */
function iconSVG(type, style, sp, look) {
  const { it, vb } = iconItem(type, sp, look);
  const o = { u: vb[2] / 40 * 1.1, render: style === 'render', color: style !== 'bw', icon: true };
  return `<svg viewBox="${vb.join(' ')}" aria-hidden="true" focusable="false">${drawItem(it, o)}</svg>`;
}
/* icon placed into an SVG sheet at (cx,cy) inside a bw x bh box */
function iconAt(type, cx, cy, bw, bh, style, sp, look) {
  const { it, vb } = iconItem(type, sp, look);
  const sc = Math.min(bw / vb[2], bh / vb[3]);
  const o = { u: 1.1 / Math.max(sc, Math.min(bw / vb[2], 18 / vb[3])), render: style === 'render', color: style !== 'bw', icon: true };   // in a low row the ink gets thinner with the picture
  return `<g transform="translate(${n(cx - (vb[0] + vb[2] / 2) * sc)} ${n(cy - (vb[1] + vb[3] / 2) * sc)}) scale(${n(sc * 1000) / 1000})">${drawItem(it, o)}</g>`;
}
