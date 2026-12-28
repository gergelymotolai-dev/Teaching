/* =====================================================================================================
 * Professional tools: seasons and plant growth, dimensions and callouts, landscape lighting with a night
 * view, irrigation, the sun and shade study, and the cost estimate with a proposal.
 * Bundled after render.js and before app.js. Code that runs at load time here uses only render.js; anything
 * that needs the app's state (state, view, commit...) is inside a function that app.js calls later.
 * ===================================================================================================== */

/* ------------------------------------------------------------------ seasons and growth */
const SEASON_NAMES = { '': 'As designed', sp: 'Spring', su: 'Summer', fa: 'Fall', wi: 'Winter' };
const GROW_NAMES = { '': 'Mature size', y5: 'About 5 years after planting', p: 'At planting' };
const BLOOM_BY_FORM = { redbud: 'sp', dogwood: 'sp', fruit: 'sp', multistem: 'sp', magnolia: 'sp/su', crape: 'su', rose: 'sp/su/fa', mophead: 'su' };
const FALL_BY_FORM = { maple: '#D4501F', oak: '#9C4A24', ginkgo: '#E8C22E', birch: '#E3B92F', redbud: '#D9B83A', dogwood: '#A3352F', crape: '#D9601E', jmaple: '#C2261C', fruit: '#D99A2B', multistem: '#D8622A', mophead: '#B58A4A', rose: '#B08A3A', berry: '#C4572B' };
const WARM_TURF = { cyda: 1, zoja: 1, erop: 1, stse: 1, boda: 1 };   // warm-season lawns go tan in winter
const bloomsIn = (sp, se) => (sp.bl || BLOOM_BY_FORM[sp.f] || 'sp/su').split('/').includes(se);
/* how a plant looks in a season: a copy with the season's colors, `bare` for leafless wood, or null if nothing shows */
function seasonSp(sp, se) {
  if (!se || !sp) return sp;
  const out = Object.assign({}, sp), woody = sp.t === 'dtree' || sp.t === 'dshrub' || sp.t === 'etree' || sp.t === 'bshrub';
  if (sp.fl && !bloomsIn(sp, se)) out.fl = '';
  if (sp.g) { if (se === 'fa' || se === 'wi') { out.c = se === 'fa' ? '#C9A45A' : '#BFA36A'; out.fl = sp.fl ? '#E6D7AE' : ''; } return out; }
  if (sp.t === 'dtree' || sp.t === 'dshrub') {
    if (se === 'wi') { out.bare = true; return out; }
    if (se === 'fa') { out.c = sp.fc || FALL_BY_FORM[sp.f] || '#C98A2B'; out.fl = ''; }
    if (se === 'sp') out.c = tone(sp.c, 0.12, 0.06, -8);
    return out;
  }
  if (woody) { if (se === 'wi') out.c = tone(sp.c, -0.12, -0.03, 6); return out; }
  if (sp.t === 'turf') return out;
  if (se === 'wi') return sp.t === 'groundcover' ? Object.assign(out, { c: tone(sp.c, -0.2, -0.04), fl: '' }) : null;   // perennials die back, annuals and crops are gone
  if (se === 'fa' && sp.t === 'perennial') out.c = tone(sp.c, -0.3, -0.02, -16);
  if (se === 'sp' && sp.v && sp.sea === 'warm') return null;   // warm-season crops are not in the ground yet
  if (se === 'su' && sp.v && sp.sea === 'cool') return null;   // cool-season crops are finished by summer
  return out;
}
const growF = (type, g) => (!g || !T[type].plant || T[type].kind !== 'circle' ? 1 : T[type].tree ? (g === 'p' ? 0.3 : 0.6) : (g === 'p' ? 0.45 : 0.85));
/* a leafless crown: trunk, scaffold branches and twigs, with a faint outline of the summer spread */
function bareCrown(r, o, rng, tree) {   // winter: a branching framework that forks and thins to fine twigs, sunlit on one side (so it shows on dark mulch too), over its own soft shadow
  const col = tree ? '#5E4C3A' : '#6E5A44', w = Math.max(0.09, r * (tree ? 0.05 : 0.04)), wood = branching(r, tree ? 7 : 10, rng, tree ? 0.31 : 0.33, 3, w);
  const sh = o.icon || SUN_MODE ? '' : `<g transform="translate(${n(-0.12 * r - 0.15)} ${n(0.08 * r + 0.1)})">${wood('#06120A', 0.16)}</g>`;
  return `<circle r="${n(r * 0.93)}" fill="#7A6A55" fill-opacity="0.09"/>${sh}${wood(col)}<g transform="translate(${n(w * 0.12)} ${n(-w * 0.12)})">${wood('#BDA88C', 0.75, 0.5)}</g>` + lineP(dot(0, 0), col, Math.max(0.2, r * (tree ? 0.1 : 0.07))) + lineP(dot(r * 0.012, -r * 0.012), '#9A8468', Math.max(0.08, r * 0.04));
}

/* ------------------------------------------------------------------ dimensions and callouts */
const HALO = (fs) => `paint-order="stroke" stroke="#fff" stroke-width="${n(fs * 0.3)}" stroke-linejoin="round"`;
function dimLabel(L) { const tot = Math.round(L * 12), f = Math.floor(tot / 12), i = tot % 12; return i ? `${f}′-${i}″` : `${f}′`; }
function dimDraw(it, o) {
  const fs = it.size || 1.5, tk = Math.max(0.45, fs * 0.42), sw = Math.max(0.07, o.u * 0.9);
  let s = '';
  for (let i = 1; i < it.pts.length; i++) {
    const a = it.pts[i - 1], b = it.pts[i], L = dist(a, b);
    if (L < 0.05) continue;
    const deg = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, flip = deg > 90 || deg <= -90;
    const d = `M0,0H${n(L)}M0,${n(-tk)}V${n(tk)}M${n(L)},${n(-tk)}V${n(tk)}M${n(-tk * 0.6)},${n(tk * 0.6)}L${n(tk * 0.6)},${n(-tk * 0.6)}M${n(L - tk * 0.6)},${n(tk * 0.6)}L${n(L + tk * 0.6)},${n(-tk * 0.6)}`;
    s += `<g transform="translate(${n(a[0])} ${n(a[1])}) rotate(${n(deg)})"><path d="${d}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${n(sw * 3)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(sw)}" stroke-linecap="round"/>` +
      `<text transform="translate(${n(L / 2)} ${n(flip ? fs * 0.8 : -fs * 0.8)})${flip ? ' rotate(180)' : ''}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" fill="${INK}" ${HALO(fs)}>${dimLabel(L)}</text></g>`;
  }
  return s;
}
function calloutDraw(it, o) {
  const p = it.pts, a = p[0], b = p[1] || [a[0] + 4, a[1] - 4], e = p[p.length - 1], pv = p[p.length - 2] || a, fs = it.size || 1.5;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ah = Math.max(0.9, fs * 0.75), sw = Math.max(0.07, o.u * 0.9), right = e[0] >= pv[0], shelf = fs * 0.9 * (right ? 1 : -1);
  const line = ptsD(p.length > 1 ? p : [a, b]) + `h${n(shelf)}`;
  const head = `M${n(a[0])},${n(a[1])}L${n(a[0] + ah * Math.cos(ang + 0.32))},${n(a[1] + ah * Math.sin(ang + 0.32))}L${n(a[0] + ah * Math.cos(ang - 0.32))},${n(a[1] + ah * Math.sin(ang - 0.32))}Z`;
  const lines = String(it.text || 'Note').split('\n').slice(0, 4);
  return `<path d="${line}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${n(sw * 3)}" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="${INK}" stroke-width="${n(sw)}" stroke-linejoin="round"/><path d="${head}" fill="${INK}" stroke="#fff" stroke-width="${n(sw * 0.6)}"/>` +
    lines.map((t, i) => `<text x="${n(e[0] + shelf * 1.25)}" y="${n(e[1] + (i - (lines.length - 1) / 2) * fs * 1.15)}" text-anchor="${right ? 'start' : 'end'}" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" letter-spacing="0.03em" fill="${INK}" ${HALO(fs)}>${esc(t)}</text>`).join('');
}
/* where the words of a dimension or a callout stand: a plant tag keeps off them */
function noteBoxes(it) {
  const fs = it.size || 1.5, p = it.pts;
  if (it.type === 'callout') {
    const e = p[p.length - 1], pv = p[p.length - 2] || p[0], k = e[0] >= pv[0] ? 1 : -1, l = String(it.text || 'Note').split('\n').slice(0, 4), h = l.length * fs * 0.6, x0 = e[0] + fs * k, x1 = x0 + k * Math.max(...l.map((t) => t.length)) * fs * 0.52;
    return [[Math.min(x0, x1), e[1] - h, Math.max(x0, x1), e[1] + h]];
  }
  return p.slice(1).map((b, i) => {
    const a = p[i], L = dist(a, b) || 1, c = (b[0] - a[0]) / L, q = (b[1] - a[1]) / L, k = c < 0 || (Math.abs(c) < 1e-6 && q < 0) ? 1 : -1, x = (a[0] + b[0]) / 2 - q * k * fs * 0.8, y = (a[1] + b[1]) / 2 + c * k * fs * 0.8, w = dimLabel(L).length * fs * 0.27, h = fs * 0.6, ax = w * Math.abs(c) + h * Math.abs(q), ay = w * Math.abs(q) + h * Math.abs(c);
    return [x - ax, y - ay, x + ax, y + ay];
  });
}
T.dim = { id: 'dim', name: 'Dimension', kind: 'line', d: { size: 1.5 }, band: 8, note: true };
T.callout = { id: 'callout', name: 'Callout note', kind: 'line', d: { size: 1.5, text: 'Note' }, band: 8, note: true };
RDRAW.dim = DDRAW.dim = dimDraw;
RDRAW.callout = DDRAW.callout = calloutDraw;
ICON.dim = { pts: [[-5, 1.5], [5, 1.5]], size: 2.6, vb: [-6.5, -4.5, 13, 9] };
ICON.callout = { pts: [[-4.5, 3], [-0.5, -1.5]], size: 2.6, text: 'Aa', vb: [-6.5, -5, 13, 10] };

/* ------------------------------------------------------------------ landscape lighting
 * Low-voltage fixtures are small box items. `r` = the pool of light a fixture throws (ft); `L`/`wd` = the length and
 * width of a beam for the ones you aim (the beam points to the item's top, -y, so the rotate handle aims it). */
const LIGHT_T = {
  plight:    { name: 'Path light', d: { w: 1, h: 1 }, watts: 3, r: 7, tip: 'Lights a walk or bed edge. Space them 8 to 10 ft apart and stagger the sides so the pools just meet.' },
  spot:      { name: 'Spotlight / uplight', d: { w: 1, h: 1 }, watts: 5, L: 18, wd: 9, tip: 'Aim it at a tree trunk, wall or sign with the yellow rotate dot. Two on a large tree, from different sides.' },
  flood:     { name: 'Flood / wall wash', d: { w: 1.2, h: 1 }, watts: 9, L: 13, wd: 13, tip: 'A wide, soft beam for a wall, hedge or seating area.' },
  well:      { name: 'In-ground well light', d: { w: 1, h: 1 }, watts: 5, r: 6, tip: 'Set flush in a lawn or bed under a tree canopy; nothing to trip on or mow around.' },
  steplight: { name: 'Step / deck light', d: { w: 1, h: 0.6 }, watts: 2, r: 4, tip: 'Marks steps, deck edges and seat walls.' },
  xfmr:      { name: 'Low-voltage transformer', d: { w: 1.6, h: 1 }, watts: 0, tip: 'Plugs into an outdoor outlet and powers the fixtures. The design check adds up the fixture watts against it.' },
};
const XFMR_SIZES = [150, 300, 600, 900];
const beamD = (L, wd) => `M0,0L${n(-wd / 2)},${n(-L * 0.86)}Q0,${n(-L * 1.08)} ${n(wd / 2)},${n(-L * 0.86)}Z`;
/* the ring or beam a fixture lights, dashed */
function lightHint(it, o) {
  const t = LIGHT_T[it.type], u = o.u, c = o.render ? '#FFE9A8' : '#8A6A12';
  if (o.icon || o.night) return '';
  if (t.L) return `<path d="${beamD(t.L, t.wd)}" fill="#F4C95A" fill-opacity="${o.render ? 0.07 : 0.1}" stroke="${c}" stroke-opacity="0.7" stroke-width="${n(u * 0.6)}" stroke-dasharray="${n(u * 4)} ${n(u * 3)}" pointer-events="none"/>`;
  return t.r ? `<circle r="${n(t.r)}" fill="none" stroke="${c}" stroke-opacity="0.55" stroke-width="${n(u * 0.6)}" stroke-dasharray="${n(u * 4)} ${n(u * 3)}" pointer-events="none"/>` : '';
}
/* the drafting symbols; the rendered fixtures are models in objects.js */
function lightDraw(it, o) {
  const t = LIGHT_T[it.type], w = it.w, h = it.h, u = o.u, R = Math.min(w, h) / 2, hint = lightHint(it, o), f = o.color ? '#FFE08A' : '#fff', S = `stroke="${INK}" stroke-width="${n(u)}"`;
  if (it.type === 'xfmr') return `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" fill="${o.color ? '#D9DDE0' : '#fff'}" ${S}/>${GTEXT(o, 'T', Math.min(w, h) * 0.7)}`;
  if (t.L) return hint + `<path d="M0,${n(-R)}L${n(R)},${n(R)}H${n(-R)}Z" fill="${f}" ${S}/><circle r="${n(R * 0.3)}" cy="${n(R * 0.3)}" fill="${INK}"/>`;
  if (it.type === 'steplight') return hint + `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" fill="${f}" ${S}/><path d="M${n(-w / 2)},0H${n(w / 2)}" ${S}/>`;
  return hint + `<circle r="${n(R)}" fill="${f}" ${S}/><path d="M${n(-R * 0.7)},${n(-R * 0.7)}L${n(R * 0.7)},${n(R * 0.7)}M${n(R * 0.7)},${n(-R * 0.7)}L${n(-R * 0.7)},${n(R * 0.7)}" ${S}/>${it.type === 'well' ? `<circle r="${n(R * 0.45)}" fill="none" ${S}/>` : ''}`;
}
for (const [k, v] of Object.entries(LIGHT_T)) {
  T[k] = Object.assign({ id: k, kind: 'box', furn: true, sys: 'light', band: 6.5, stay: k !== 'xfmr' }, v, { d: Object.assign({}, v.d) });
  DDRAW[k] = lightDraw;
  ICON[k] = { w: v.d.w, h: v.d.h, vb: [-1.1, -1.1, 2.2, 2.2] };
}
T.wire = { id: 'wire', name: 'Low-voltage cable', kind: 'line', d: {}, band: 0.9, sys: 'light' };
RDRAW.wire = DDRAW.wire = (it, o) => `<path d="${ptsD(it.pts)}" fill="none" stroke="${o.render ? '#F2C84B' : INK}" stroke-width="${n(Math.max(0.1, o.u * 1.1))}" stroke-dasharray="${n(o.u * 7)} ${n(o.u * 3)} ${n(o.u * 1.5)} ${n(o.u * 3)}" stroke-linejoin="round"/>`;
ICON.wire = { pts: [[-5, 2], [-1, -2], [5, 1]], vb: [-6, -4.5, 12, 9] };

/* the plan after dark: a night-blue wash with a pool of light cut out for every fixture, string of lights, fire and pool */
function nightMarkup(items, x, y, w, h, extra) {
  let holes = '', glow = '';
  const pool = (cx, cy, rx, ry, rot, k, tint) => {
    const g = `cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${rot ? ` transform="rotate(${n(rot)} ${n(cx)} ${n(cy)})"` : ''}`;
    holes += `<ellipse ${g} fill="url(#nt-hole)" opacity="${k}"/>`; glow += `<ellipse ${g} fill="url(#nt-${tint || 'warm'})" opacity="${k}"/>`;
  };
  for (const it of items) {
    if (it.hidden) continue;
    const L = LIGHT_T[it.type];
    if (L && L.r) pool(it.x, it.y, L.r, L.r, 0, 1);
    else if (L && L.L) { const a = (it.rot || 0) * Math.PI / 180; pool(it.x + Math.sin(a) * L.L * 0.46, it.y - Math.cos(a) * L.L * 0.46, L.wd * 0.62, L.L * 0.6, it.rot || 0, 1); }
    else if (it.type === 'lights') { const line = it.smooth ? wallLine(it) : it.pts, len = polyLen(line); for (let d = 0; d <= len; d += 5) { const q = pointAlong(line, d); pool(q[0], q[1], 6.5, 6.5, 0, 0.7); } }
    else if (it.type === 'firepit' || it.type === 'firetable') pool(it.x, it.y, 11, 11, 0, 1, 'fire');
    else if (it.type === 'pool' || it.type === 'pool_kidney' || it.type === 'hottub') pool(it.x, it.y, it.w * 0.62, it.h * 0.62, it.rot || 0, 0.85, 'cool');
    else if (it.type === 'poolShape') { const b = shapePoly(it.pts, it.smooth), xs = b.map((q) => q[0]), ys = b.map((q) => q[1]); pool((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, (Math.max(...xs) - Math.min(...xs)) * 0.62, (Math.max(...ys) - Math.min(...ys)) * 0.62, 0, 0.85, 'cool'); }
  }
  for (const e of extra || []) pool(e[0], e[1], e[2] || 8, e[2] || 8, 0, 0.9);
  const grad = (id, c0, c1, a) => `<radialGradient id="nt-${id}"><stop offset="0" stop-color="${c0}" stop-opacity="${a}"/><stop offset="0.6" stop-color="${c1}" stop-opacity="${a * 0.35}"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient>`;
  const R = `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"`;
  return `<defs><radialGradient id="nt-hole"><stop offset="0" stop-color="#000"/><stop offset="0.5" stop-color="#000" stop-opacity="0.8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>${grad('warm', '#FFE6A6', '#FFB95A', 0.42)}${grad('fire', '#FFC46B', '#FF7A2A', 0.5)}${grad('cool', '#A8F0FF', '#39B8E8', 0.4)}` +
    `<mask id="nt-mask" maskUnits="userSpaceOnUse" ${R}><rect ${R} fill="#fff"/>${holes}</mask></defs><rect ${R} fill="#050A1C" fill-opacity="0.84" mask="url(#nt-mask)"/>${glow}`;
}

/* ------------------------------------------------------------------ irrigation
 * Heads are circle items: the radius is the throw, `arc` the pattern (360, 180, 90) and `dir` where the pattern
 * points (degrees clockwise from the top of the page). */
const IRR_ARCS = { 360: 'Full circle', 180: 'Half circle', 90: 'Quarter circle' };
const IRR_DIRS = { 0: '↑ Up', 45: '↗', 90: '→ Right', 135: '↘', 180: '↓ Down', 225: '↙', 270: '← Left', 315: '↖' };
const headGpm = (it) => Math.round((it.type === 'rotor' ? 0.0045 * it.r * it.r + 0.5 : 0.0165 * it.r * it.r) * ((+it.arc || 360) / 360) * 10) / 10;
function sectorD(r, arc, dir) {
  if (arc >= 360) return `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  const a0 = (dir - arc / 2 - 90) * Math.PI / 180, a1 = (dir + arc / 2 - 90) * Math.PI / 180;
  return `M0,0L${n(r * Math.cos(a0))},${n(r * Math.sin(a0))}A${n(r)},${n(r)} 0 ${arc > 180 ? 1 : 0},1 ${n(r * Math.cos(a1))},${n(r * Math.sin(a1))}Z`;
}
function headDraw(it, o) {
  const u = o.u, rotor = it.type === 'rotor', arc = +it.arc || 360, c = rotor ? '#1F6FB8' : '#2B8FD9', hr = Math.max(0.45, u * 4);
  const cov = `<path d="${sectorD(it.r, arc, +it.dir || 0)}" fill="${o.color ? c : 'none'}" fill-opacity="${o.icon ? 0.22 : 0.1}" stroke="${o.color ? c : INK}" stroke-opacity="0.8" stroke-width="${n(u * 0.7)}" stroke-dasharray="${n(u * 5)} ${n(u * 3)}" pointer-events="none"/>`;
  const head = rotor ? `<circle r="${n(hr)}" fill="#fff" stroke="${o.color ? c : INK}" stroke-width="${n(u * 1.2)}"/><path d="M0,${n(-hr * 0.6)}L${n(hr * 0.52)},${n(hr * 0.36)}H${n(-hr * 0.52)}Z" fill="${o.color ? c : INK}"/>`
    : `<circle r="${n(hr)}" fill="${o.color ? c : INK}" stroke="#fff" stroke-width="${n(u * 0.8)}"/><circle r="${n(hr * 0.35)}" fill="#fff"/>`;
  return cov + head;
}
T.spray = { id: 'spray', name: 'Spray head', kind: 'circle', d: { r: 12, arc: 360, dir: 0 }, band: 7.2, sys: 'irr', stay: true };
T.rotor = { id: 'rotor', name: 'Rotor head', kind: 'circle', d: { r: 30, arc: 360, dir: 0 }, band: 7.2, sys: 'irr', stay: true };
RDRAW.spray = DDRAW.spray = RDRAW.rotor = DDRAW.rotor = headDraw;
ICON.spray = { r: 4.2, arc: 180, dir: 0, vb: [-5, -5, 10, 10] };
ICON.rotor = { r: 4.2, arc: 360, dir: 0, vb: [-5, -5, 10, 10] };
T.pipe = { id: 'pipe', name: 'Irrigation pipe', kind: 'line', d: { main: false }, band: 0.8, sys: 'irr' };
RDRAW.pipe = DDRAW.pipe = (it, o) => `<path d="${ptsD(it.pts)}" fill="none" stroke="${o.color ? (it.main ? '#0E4C8A' : '#2B8FD9') : INK}" stroke-width="${n(Math.max(0.12, o.u * (it.main ? 2.4 : 1.3)))}" stroke-linejoin="round"${it.main ? '' : ` stroke-dasharray="${n(o.u * 9)} ${n(o.u * 3)}"`}/>`;
ICON.pipe = { pts: [[-5, 2], [0, -2], [5, 1]], vb: [-6, -4.5, 12, 9] };
T.drip = { id: 'drip', name: 'Drip zone', short: 'DRIP ZONE', kind: 'shape', d: { smooth: true }, band: 0.85, sys: 'irr' };
RDRAW.drip = DDRAW.drip = (it, o) => {
  const d = shapeD(it.pts, it.smooth), cid = 'dz-' + String(it.id).replace(/[^\w-]/g, ''), b = shapePoly(it.pts, it.smooth), xs = b.map((q) => q[0]), ys = b.map((q) => q[1]), c = o.color ? '#8A5A2B' : INK;
  let rows = '';
  for (let y = Math.min(...ys) + 0.9; y < Math.max(...ys); y += 1.5) rows += `M${n(Math.min(...xs))},${n(y)}H${n(Math.max(...xs))}`;
  return `<defs><clipPath id="${cid}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${o.color ? '#2B8FD9' : '#fff'}" fill-opacity="${o.color ? 0.08 : 0}" stroke="${c}" stroke-width="${n(o.u * 1.1)}" stroke-dasharray="${n(o.u * 6)} ${n(o.u * 3)}"/><path d="${rows}" clip-path="url(#${cid})" fill="none" stroke="${c}" stroke-opacity="0.75" stroke-width="${n(o.u * 0.8)}" stroke-dasharray="${n(o.u * 1.5)} ${n(o.u * 6)}" stroke-linecap="round" pointer-events="none"/>`;
};
ICON.drip = { pts: [[-4.5, -3], [4.5, -3.4], [5, 3], [-4, 3.4]], smooth: true, vb: [-6, -4.5, 12, 9] };
const IRR_T = {
  valve: { name: 'Zone valve box', d: { w: 1.6, h: 1.1 }, tip: 'One valve runs one zone. Keep a zone to about 10 to 12 gallons a minute on a home water supply, and never mix sprays, rotors and drip on one valve.' },
  timer: { name: 'Irrigation controller', d: { w: 1.2, h: 1 }, tip: 'The timer. Mount it in the garage or on an outside wall near power.' },
  backflow: { name: 'Backflow preventer', d: { w: 1.6, h: 0.9 }, tip: 'Required where the system joins the house water, so irrigation water cannot flow back into drinking water.' },
};
function irrBoxDraw(it, o) {   // the drafting symbol; the rendered boxes are models in objects.js
  const w = it.w, h = it.h, k = it.type, c = { valve: '#2F7A45', timer: '#6E7377', backflow: '#B0782F' }[k];
  return `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(Math.min(w, h) * 0.14)}" fill="${o.color ? c : '#fff'}" stroke="${INK}" stroke-width="${n(o.u)}"/>` + GTEXT(o, { valve: 'V', timer: 'C', backflow: 'BF' }[k], Math.min(w, h) * 0.62, o.color ? '#fff' : INK);
}
for (const [k, v] of Object.entries(IRR_T)) {
  T[k] = Object.assign({ id: k, kind: 'box', furn: true, sys: 'irr', band: 6.4 }, v, { d: Object.assign({}, v.d) });
  DDRAW[k] = irrBoxDraw;
  ICON[k] = { w: v.d.w, h: v.d.h, vb: [-1.2, -1.2, 2.4, 2.4] };
}

/* ------------------------------------------------------------------ sun and shade
 * Shadows for a real sun position. Clock time is turned into sun time for central Arkansas (93° W, on daylight
 * time except in December). Obstacles are footprints with a height, or round crowns. */
const SITE_LAT = 35.3;
const SUN_DAYS = { jun: ['June 21, longest day', 23.44, 1.2], equ: ['March 21 or September 21', 0, 1.2], dec: ['December 21, shortest day', -23.44, 0.2] };
function sunAt(day, clock) {
  const D = Math.PI / 180, decl = SUN_DAYS[day][1] * D, lat = SITE_LAT * D, H = 15 * (clock - SUN_DAYS[day][2] - 12) * D;
  const alt = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) / D + 180;
  return { alt: alt / D, az: (az + 360) % 360 };
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const compassWord = (az) => COMPASS[Math.round(az / 45) % 8];
/* shadow offset per foot of height, as a page vector; null when the sun is down. north = degrees clockwise from page-up */
function shadowVec(day, clock, north) {
  const s = sunAt(day, clock);
  if (s.alt < 4) return null;
  const k = Math.min(7, 1 / Math.tan(s.alt * Math.PI / 180)), th = (north + s.az + 180) * Math.PI / 180;
  return [Math.sin(th) * k, -Math.cos(th) * k];
}
const segsCross = (a, b, c, d) => { const o1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), o2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]), o3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]), o4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]); return o1 * o2 < 0 && o3 * o4 < 0; };
function shadedAt(q, obs, v) {
  for (const ob of obs) {
    if (ob.c) { const a = [ob.c[0] + v[0] * ob.h * 0.35, ob.c[1] + v[1] * ob.h * 0.35], b = [ob.c[0] + v[0] * (ob.h - ob.r * 0.6), ob.c[1] + v[1] * (ob.h - ob.r * 0.6)]; if (segDist(q, a, b) <= ob.r) return true; continue; }
    const p = [q[0] - v[0] * ob.h, q[1] - v[1] * ob.h];
    if (q[0] < ob.x1 - Math.abs(v[0]) * ob.h - 0.1 || q[0] > ob.x2 + Math.abs(v[0]) * ob.h + 0.1 || q[1] < ob.y1 - Math.abs(v[1]) * ob.h - 0.1 || q[1] > ob.y2 + Math.abs(v[1]) * ob.h + 0.1) continue;
    if (inPoly(q, ob.poly) || inPoly(p, ob.poly)) return true;
    for (let i = 0; i < ob.poly.length; i++) if (segsCross(q, p, ob.poly[i], ob.poly[(i + 1) % ob.poly.length])) return true;
  }
  return false;
}
function shadowsMarkup(obs, v, R) {
  let d = '', caps = '', cut = '';
  for (const ob of obs) {
    const dx = v[0] * ob.h, dy = v[1] * ob.h;
    cut += ob.c ? `<circle cx="${n(ob.c[0])}" cy="${n(ob.c[1])}" r="${n(ob.r * 0.94)}"/>` : `<path d="${ptsD(ob.poly)}Z"/>`;
    if (ob.c) {
      const t0 = 0.35, t1 = Math.max(0.4, 1 - ob.r * 0.6 / ob.h);
      caps += `<path d="M${n(ob.c[0] + dx * t0)},${n(ob.c[1] + dy * t0)}L${n(ob.c[0] + dx * t1)},${n(ob.c[1] + dy * t1)}" stroke-width="${n(ob.r * 2)}"/><path d="M${n(ob.c[0])},${n(ob.c[1])}l${n(dx * 0.5)},${n(dy * 0.5)}" stroke-width="${n(Math.max(0.3, ob.r * 0.12))}"/>`;
      continue;
    }
    const P = ob.poly, Q = P.map((p) => [p[0] + dx, p[1] + dy]);
    const wound = (q) => { let a = 0; for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; a += q[i][0] * q[j][1] - q[j][0] * q[i][1]; } return ptsD(a < 0 ? q.slice().reverse() : q) + 'Z'; };
    d += wound(Q);
    for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; d += wound([P[i], P[j], Q[j], Q[i]]); }
  }
  const box = `x="${n(R.x)}" y="${n(R.y)}" width="${n(R.w)}" height="${n(R.h)}"`;
  return `<defs><mask id="sun-mask" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/><g fill="#000">${cut}</g></mask><filter id="sun-blur" filterUnits="userSpaceOnUse" ${box}><feGaussianBlur stdDeviation="0.35"/></filter></defs>` +
    `<g opacity="0.4" fill="#081230" stroke="#081230" stroke-linecap="round" pointer-events="none" mask="url(#sun-mask)" filter="url(#sun-blur)"><path d="${d}" stroke="none" fill-rule="nonzero"/><g fill="none">${caps}</g></g>`;
}
const SUN_CLASSES = [['Full sun, 6 hours or more', '#FFD84A', 0.3], ['Part shade, 3 to 6 hours', '#E8822A', 0.55], ['Shade, under 3 hours', '#2F4FA3', 0.6]];
/* hours of direct sun on a grid over the lot for one day; returns markup and the share of the lot in each class */
function sunHoursMap(day, north, obs, lotPoly, skip) {
  const xs = lotPoly.map((p) => p[0]), ys = lotPoly.map((p) => p[1]), x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const cell = Math.max(2, Math.ceil(Math.sqrt((x2 - x1) * (y2 - y1) / 3200)));
  const vecs = [];
  for (let hr = 5.5; hr <= 20.5; hr += 0.5) { const v = shadowVec(day, hr, north); if (v) vecs.push(v); }
  let s = '';
  const tally = [0, 0, 0];
  for (let y = y1; y < y2; y += cell) {
    let run = null;
    const flushRun = () => { if (run) s += `<rect x="${n(run.x)}" y="${n(y)}" width="${n(run.w)}" height="${n(cell)}" fill="${SUN_CLASSES[run.k][1]}" fill-opacity="${SUN_CLASSES[run.k][2]}"/>`; run = null; };
    for (let x = x1; x < x2; x += cell) {
      const q = [x + cell / 2, y + cell / 2];
      if (!inPoly(q, lotPoly) || skip.some((p) => inPoly(q, p))) { flushRun(); continue; }
      let lit = 0;
      for (const v of vecs) if (!shadedAt(q, obs, v)) lit++;
      const hrs = lit * 0.5, k = hrs >= 6 ? 0 : hrs >= 3 ? 1 : 2;
      tally[k]++;
      if (run && run.k === k) run.w += cell; else { flushRun(); run = { x, w: cell, k }; }
    }
    flushRun();
  }
  const tot = tally[0] + tally[1] + tally[2] || 1;
  return { markup: `<g pointer-events="none" shape-rendering="crispEdges">${s}</g>`, share: tally.map((t) => Math.round(t / tot * 100)) };
}

/* =====================================================================================================
 * App side. Everything below is called from app.js after it has loaded.
 * ===================================================================================================== */
const proShown = (it) => { const t = T[it.type]; return t.note ? view.dims : t.sys === 'irr' ? view.irr : t.sys === 'light' ? view.ltg : true; };
function proClean(it, r) {
  if (it.type === 'dim' || it.type === 'callout') it.size = numOr(r.size, 0.5, 10, 1.5);
  if (it.type === 'callout') it.text = typeof r.text === 'string' && r.text ? r.text.slice(0, 200) : 'Note';
  if (it.type === 'spray' || it.type === 'rotor') { it.arc = IRR_ARCS[r.arc] ? +r.arc : 360; it.dir = IRR_DIRS[r.dir] ? +r.dir : 0; }
  if (it.type === 'pipe' && r.main) it.main = true;
  if (it.type === 'xfmr') it.cap = XFMR_SIZES.includes(+r.cap) ? +r.cap : 300;
  if (T[it.type].sys && T[it.type].kind === 'box') { it.w = numOr(r.w, 0.4, 20, T[it.type].d.w); it.h = numOr(r.h, 0.4, 20, T[it.type].d.h); }   // fixtures are smaller than the 1 ft floor of other boxes
  if (typeof r.grp === 'string' && r.grp) it.grp = r.grp.slice(0, 40);
}
function proCleanState(st, raw) {
  if (raw.prices && typeof raw.prices === 'object') {
    st.prices = {};
    for (const [k, v] of Object.entries(raw.prices).slice(0, 500)) if (typeof v === 'number' && v >= 0 && v < 1e7) st.prices[String(k).slice(0, 60)] = v;
  }
  const e = raw.est && typeof raw.est === 'object' ? raw.est : {};
  const num = (v, d, max) => (typeof v === 'number' && v >= 0 && v <= max ? v : d);
  st.est = { labor: num(e.labor, 50, 500), tax: num(e.tax, 9, 30), fee: num(e.fee, 0, 1e6) };
  if (e.ba === true) st.est.ba = true;
}
const lightLoad = () => state.items.filter((i) => !i.hidden && LIGHT_T[i.type]).reduce((s, i) => s + LIGHT_T[i.type].watts, 0);

/* ------------------------------------------------------------------ properties of the new items */
function proProps(it, dis) {
  const t = T[it.type], note = (s) => `<p class="muted" style="margin-bottom:8px">${s}</p>`;
  const pick = (f, opts, cur, aria) => `<select data-f="${f}" aria-label="${aria}"${dis}>${Object.entries(opts).map(([k, l]) => `<option value="${k}" ${String(cur) === String(k) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  let h = '';
  if (it.type === 'callout') h += fld('Note text', `<input type="text" data-f="text" value="${esc(it.text || '')}" maxlength="200" aria-label="Callout text"${dis}>`);
  if (t.note) h += fld('Text size ft', numIn('size', it.size || 1.5, 0.5, 10, 0.25, 'Text size'));
  if (it.type === 'dim') h += note('The length is read from the plan and follows the ends when you drag them. Ends snap to corners and edges.');
  if (it.type === 'callout') h += note('The arrow points at the first place you clicked. Drag either end to move it.');
  if (it.type === 'xfmr') { const load = lightLoad(), cap = it.cap || 300; h += fld('Transformer size', pick('cap', Object.fromEntries(XFMR_SIZES.map((w) => [w, `${w} watts`])), cap, 'Transformer size')) + note(`${esc(t.tip)} The fixtures on this plan add up to ${load} W; keep that at or under 80% of the transformer (${Math.round(cap * 0.8)} W).`); }
  else if (LIGHT_T[it.type]) h += note(`${esc(t.tip)} LED, about ${t.watts} W. Turn on <b>Night view</b> in the Show tab to see the light it throws.`);
  if (it.type === 'wire') h += note('Low-voltage cable from the transformer to the fixtures. It is buried a few inches deep, so run it along bed edges where nobody digs.');
  if (it.type === 'spray' || it.type === 'rotor') {
    h += `<div class="row2">${fld('Pattern', pick('arc', IRR_ARCS, it.arc || 360, 'Spray pattern'))}${fld('Points', pick('dir', IRR_DIRS, it.dir || 0, 'Pattern direction'))}</div>`;
    h += note(`Throws ${n(it.r)} ft and uses about ${headGpm(it)} gallons a minute. ${it.type === 'rotor' ? 'Rotors suit lawns wider than 25 ft.' : 'Sprays suit small lawns and beds, 4 to 15 ft.'} Space heads so each one's water reaches the next head.`);
  }
  if (it.type === 'pipe') h += `<label class="check" style="margin-bottom:8px"><input type="checkbox" data-f="pmain" ${it.main ? 'checked' : ''}${dis}> Main line (always under pressure)</label>`;
  if (IRR_T[it.type]) h += note(esc(t.tip));
  if (it.type === 'drip') h += note(`${Math.round(areaOf(it)).toLocaleString()} sq ft watered by drip line: best for beds, vegetables and shrubs. It puts water at the roots and keeps leaves dry.`);
  if (it.grp) h += note('Part of a group: it moves and selects with the rest. Arrange → Ungroup to separate.');
  return h;
}
function proField(it, f, v, e) {
  if (f === 'arc') it.arc = +v; else if (f === 'dir') it.dir = +v; else if (f === 'cap') it.cap = +v;
  else if (f === 'pmain') { if (e.target.checked) it.main = true; else delete it.main; } else return false;
  renderItems([it.id]); renderProps(); commit('Change ' + T[it.type].name.toLowerCase());
  return true;
}
function proTakeoff(it, addM, a) {
  if (it.type === 'wire') addM('wire', 'Low-voltage cable, 12-2', 'wire', polyLen(it.pts), 'lin ft');
  if (it.type === 'pipe') addM(it.main ? 'pipe-main' : 'pipe-lat', it.main ? 'Irrigation main line, 1 in. PVC' : 'Irrigation lateral pipe, 3/4 in.', 'pipe', polyLen(it.pts), 'lin ft', 0, { main: it.main });
  if (it.type === 'spray' || it.type === 'rotor') addM('head-' + it.type, it.type === 'rotor' ? 'Rotor heads' : 'Pop-up spray heads', it.type, 1, 'ea');
  if (it.type === 'drip') addM('drip', 'Drip irrigation zone', 'drip', a, 'sq ft');
}
function proCheck(issues) {
  const live = state.items.filter((i) => !i.hidden), fx = live.filter((i) => LIGHT_T[i.type] && i.type !== 'xfmr'), xf = live.filter((i) => i.type === 'xfmr'), load = lightLoad();
  if (fx.length && !xf.length) issues.push({ tip: true, msg: `The ${fx.length} light fixture${fx.length === 1 ? '' : 's'} (${load} W) need a low-voltage transformer. It is in the Outdoor tab under Lighting.` });
  const cap = xf.reduce((s, i) => s + (i.cap || 300), 0);
  if (xf.length && load > cap * 0.8) issues.push({ id: xf[0].id, msg: `The lighting load is ${load} W, more than 80% of the transformer (${cap} W). Pick a bigger transformer or add a second one.` });
  const heads = live.filter((i) => i.type === 'spray' || i.type === 'rotor');
  if (heads.length) {
    const gpm = heads.reduce((s, i) => s + headGpm(i), 0), need = Math.max(1, Math.ceil(gpm / 12)), have = live.filter((i) => i.type === 'valve').length;
    if (have < need) issues.push({ tip: true, msg: `The ${heads.length} sprinkler heads use about ${Math.round(gpm)} gallons a minute. At 12 gallons a minute per zone that takes ${need} zone valve${need === 1 ? '' : 's'}; the plan has ${have}.` });
    if (heads.some((i) => i.type === 'spray') && heads.some((i) => i.type === 'rotor') && have < 2) issues.push({ tip: true, msg: 'Sprays and rotors put water down at different rates, so they need separate zone valves.' });
  }
}
/* what a new callout says: the thing its arrow points at */
function itemAtPoint(p, skip) {
  for (let i = state.items.length - 1; i >= 0; i--) {
    const it = state.items[i], t = T[it.type];
    if (it.id === skip || it.hidden || t.note || t.sys || layerOf(it) !== 'design') continue;
    if (t.kind === 'circle' ? dist(p, [it.x, it.y]) <= it.r : t.kind === 'line' ? it.pts.some((q, j) => j && segDist(p, it.pts[j - 1], q) <= Math.max(1, (it.width || 0) / 2)) : t.kind !== 'text' && inPoly(p, itemPoly(it))) return it;
  }
  return null;
}
function proNewLine(it) {
  if (it.type === 'pipe' && !it.main) delete it.main;
  if (it.type !== 'callout') return;
  const hit = itemAtPoint(it.pts[0], it.id);
  if (!hit) return;
  const sp = spOf(hit), t = T[hit.type];
  if (isBedType(hit.type)) { const mix = bedMix(hit).map((m) => m.sp.cn); it.text = mix.length ? mix.slice(0, 3).join(', ') + (mix.length > 3 ? ' and more' : '') : 'Mulched bed'; }
  else if (sp && t.plant) { const k = state.items.filter((i) => i.sp === sp.id && T[i.type].kind === 'circle').length; it.text = `${k} – ${sp.cn}`; }
  else if (sp) it.text = sp.cn + ' lawn';
  else it.text = hit.label || t.name.replace(' (draw)', '').replace(' (draw any shape)', '');
}

/* ------------------------------------------------------------------ Show tab: presentation modes and plan layers */
const hrText = (h) => { const hh = Math.floor(h), m = h % 1 ? '30' : '00'; return `${((hh + 11) % 12) + 1}:${m} ${hh >= 12 ? 'pm' : 'am'}`; };
function sunNote() {
  const s = sunAt(view.sunDay, view.sunHr);
  return s.alt < 4 ? 'The sun is down, or too low to cast a clear shadow.' : `Sun ${Math.round(s.alt)}° above the horizon, in the ${compassWord(s.az)}. Buildings are drawn one story tall; trees at ${view.grow ? 'the size picked above' : 'mature height'}.`;
}
function renderViewModes() {
  const el = $('viewModes');
  if (!el || waits(el, renderViewModes)) return;
  const pick = (id, opts, cur) => `<select id="${id}">${Object.entries(opts).map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const chk = (id, on, label) => `<label class="check"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> <span>${label}</span></label>`;
  let h = `<div class="fieldlabel">Presentation</div><div class="row2">${fld('Season', pick('vmSeason', SEASON_NAMES, view.season || ''))}${fld('Plant size', pick('vmGrow', { '': 'Mature', y5: 'At 5 years', p: 'At planting' }, view.grow || ''))}</div>` +
    (isScott() ? '' : '<div class="btnrow" style="margin:0 0 6px"><button type="button" class="btn" id="vmBa">Before and after…</button></div>') +
    chk('vmNight', view.night, 'Night view: see the landscape lighting') + chk('vmSun', view.sun, 'Sun and shade study');
  if (view.sun) {
    h += `<div class="sunbox">${fld('Day', pick('vmDay', Object.fromEntries(Object.entries(SUN_DAYS).map(([k, v]) => [k, v[0]])), view.sunDay))}${view.sunMap ? '' : `<div class="field"><label for="vmHr">Time of day: <b id="vmHrText">${hrText(view.sunHr)}</b></label><input type="range" id="vmHr" min="6" max="20" step="0.5" value="${view.sunHr}"></div><p class="muted" id="vmSunNote">${sunNote()}</p>`}` +
      `${chk('vmMap', view.sunMap, 'Sun map: color the yard by hours of direct sun that day')}`;
    if (view.sunMap) { const m = sunMapCached(); h += `<div class="sunkey">${SUN_CLASSES.map((c, i) => `<span><i style="background:${c[1]}"></i>${c[0]} <b>${m.share[i]}%</b></span>`).join('')}</div>`; }
    h += '</div>';
  }
  h += `<div class="fieldlabel" style="margin-top:8px">Plan layers</div>` + chk('vmDims', view.dims, 'Dimensions and callouts') + chk('vmLtg', view.ltg, 'Lighting fixtures and cable') + chk('vmIrr', view.irr, 'Irrigation');
  el.innerHTML = h;
}
function setViewMode(key, val) {
  view[key] = val;
  if ((view.season || view.night) && view.style !== 'render' && (key === 'season' || key === 'night') && val) { setStyle('render'); toast('Switched to the Rendered style: seasons and the night view are drawn there'); }
  if (key === 'night' && val && !state.items.some((i) => LIGHT_T[i.type] || i.type === 'lights' || i.type === 'firepit' || i.type === 'firetable')) toast('Night view is on. Add path lights and spotlights from the Outdoor tab to light the yard.');
  if (key === 'sun') { SUN_MODE = !!val; if (val) toast('Shadows now follow the sun. Drag the time slider in the Show tab.'); }
  if (key === 'dims' || key === 'ltg' || key === 'irr') setSel(sel.filter((id) => { const it = byId(id); return it && proShown(it); }));
  renderViewModes(); renderPlan();
}
function viewModeEvent(e) {
  const id = e.target.id, map = { vmSeason: 'season', vmGrow: 'grow', vmDay: 'sunDay' }, checks = { vmNight: 'night', vmSun: 'sun', vmMap: 'sunMap', vmDims: 'dims', vmLtg: 'ltg', vmIrr: 'irr' };
  if (id === 'vmHr') { view.sunHr = +e.target.value; $('vmHrText').textContent = hrText(view.sunHr); $('vmSunNote').textContent = sunNote(); renderProOverlays(); return; }
  if (e.type !== 'change') return;
  if (map[id]) setViewMode(map[id], e.target.value); else if (checks[id]) setViewMode(checks[id], e.target.checked);
}

/* ------------------------------------------------------------------ sun, shade and night overlays */
function sunObstacles() {
  const obs = [];
  const addPoly = (poly, h) => { const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]); obs.push({ poly, h, x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }); };
  for (const b of buildingPolys()) addPoly(b.poly, (b.name === 'garage' ? 11 : 13) + 9 * ((b.floors || 1) - 1));
  for (const it of state.items) {
    if (it.hidden || layerOf(it) !== 'design') continue;
    const t = T[it.type], sp = spOf(it);
    if (t.plant && t.kind === 'circle' && sp) {
      if (view.season === 'wi' && view.style === 'render' && (sp.t === 'dtree' || sp.t === 'dshrub') && !sp.g) continue;   // bare branches cast little shade
      const f = it.ex ? 1 : growF(it.type, view.grow), h = (sp.h || it.r * 1.5) * f;
      if (h >= 2.5) obs.push({ c: [it.x, it.y], r: it.r * f, h });
    } else if (it.type === 'shed' || it.type === 'hoophouse') addPoly(itemPoly(it), 9);
    else if (it.type === 'fence' || it.type === 'wall') {
      const line = it.smooth ? wallLine(it) : it.pts, h = it.height || 6;
      for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = dist(a, b); if (L < 0.2) continue; const nx = -(b[1] - a[1]) / L * 0.2, ny = (b[0] - a[0]) / L * 0.2; addPoly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], h); }
    }
  }
  return obs;
}
let sunMapKey = '', sunMapOf = null, sunMapVal = null;
function sunMapCached() {
  const key = [stateRev, view.sunDay, northDeg(), view.grow, view.season, view.style].join('|');
  if (key !== sunMapKey || sunMapOf !== state) { sunMapKey = key; sunMapOf = state; sunMapVal = sunHoursMap(view.sunDay, northDeg(), sunObstacles(), lot().poly, buildingPolys().map((b) => b.poly)); }
  return sunMapVal;
}
function proOverlays() {
  let sun = '', night = '';
  if (view.sun) {
    const v = shadowVec(view.sunDay, view.sunHr, northDeg());
    if (view.sunMap) sun += sunMapCached().markup;
    if (v && !view.sunMap) { const F = fitRect(); sun += shadowsMarkup(sunObstacles(), v, { x: F.x - 200, y: F.y - 200, w: F.w + 400, h: F.h + 400 }); }
  }
  if (view.night && view.style === 'render') {
    const F = fitRect();
    night = nightMarkup(state.items.filter((i) => layerOf(i) === 'design'), F.x - 200, F.y - 200, F.w + 400, F.h + 400, isScott() ? [[51.5, 77, 9], [53.5, 41.5, 8], [24, 82, 10]] : []);
  }
  return { sun, night };
}
function renderProOverlays() {
  const o = proOverlays();
  if ($('gSun').innerHTML !== o.sun) $('gSun').innerHTML = o.sun;
  if ($('gNight').innerHTML !== o.night) $('gNight').innerHTML = o.night;
}

/* ------------------------------------------------------------------ cost estimate
 * Starting prices are round planning numbers, not quotes: every one can be overtyped and is saved with the design
 * (state.prices, keyed like the takeoff). */
const PLANT_PRICE = { dtree: [285, '2 in. caliper, B&B'], etree: [240, '6 to 7 ft tall'], bshrub: [38, '3 gal.'], dshrub: [34, '3 gal.'], grass: [19, '1 gal.'], perennial: [13, '1 gal.'], annual: [3.5, '4 in. pot'], groundcover: [6.5, '4 in. pot'], veg: [4, 'transplant or seed'], turf: [0.6, 'sod'] };
const MAT_PRICE = [[/^mulch$/, 48, 'cu yd'], [/^edge-wood/, 16], [/^edge-stone/, 30], [/^edge-brick/, 24], [/^edge-/, 7],
  [/^ground-flowers/, 5.5], [/^ground-cover/, 4.2], [/^ground-meadow/, 0.35], [/^ground-woodland/, 0.4], [/^ground-straw/, 0.55], [/^ground-soil/, 1.1], [/^ground-sand/, 1.3], [/^pave-concrete/, 9], [/^pave-pavers/, 19], [/^pave-(stone|flagstone)/, 25], [/^pave-brick/, 21], [/^pave-gravel/, 4.5], [/^pave-/, 15], [/^deck$/, 40],
  [/^path-concrete/, 9, 'area'], [/^path-(gravel|mulch)/, 4, 'area'], [/^path-/, 18, 'area'],
  [/^fence-privacy/, 34], [/^fence-picket/, 26], [/^fence-split/, 17], [/^fence-chain/, 19], [/^fence-iron/, 52], [/^fence-/, 30], [/^gate-2/, 950], [/^gate-/, 380],
  [/^shed-/, 4800], [/^stairs-/, 160], [/^wall-block/, 34, 'wall'], [/^wall-stone/, 48, 'wall'], [/^wall-seat/, 55, 'wall'], [/^wall-brick/, 42, 'wall'], [/^wall-/, 22, 'wall'],
  [/^pond$/, 28], [/^pondrock$/, 38], [/^stream$/, 24, 'area'], [/^lights-/, 4.5], [/^veg$/, 9], [/^bird$/, 140], [/^pool$/, 130],
  [/^trellis-posts/, 28], [/^trellis-crop/, 16], [/^trellis-/, 6], [/^wire$/, 0.9], [/^pipe-main/, 3.2], [/^pipe-lat/, 2.4], [/^head-rotor/, 38], [/^head-spray/, 22], [/^drip$/, 1.1]];
const FURN_PRICE = { table_round: 900, table_rect: 1400, sofa: 1200, sectional: 2400, chair: 350, lounge: 400, bench: 320, umbrella: 280, playset: 2200, swing: 650, sandbox: 180, trampoline: 500, plight: 85, spot: 95, flood: 120, well: 130, steplight: 60, xfmr: 320, valve: 140, timer: 260, backflow: 420, firepit: 900, firetable: 1400, grill: 800, kitchen: 9500, pergola: 5200, hottub: 7500,
  sqfoot: 140, trough: 260, herbspiral: 350, keyhole: 420, threesis: 25, container: 60, gpumpkin: 150, arbor: 180, beehive: 320, beehotel: 45, puddler: 40, hoophouse: 2400, coldframe: 220, potting: 280, compost: 380, rainbarrel: 130, spigot: 180, classroom: 6500, sign: 250, marker: 35 };
const money = (v) => '$' + (Math.round(v * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
function estimate() {
  const { plants, mats } = takeoff(), P = state.prices || {}, E = Object.assign({ labor: 50, tax: 9, fee: 0 }, state.est || {}), rows = [];
  const add = (key, grp, name, sub, qty, unit, def) => { const price = P[key] !== undefined ? P[key] : def; rows.push({ key, grp, name, sub, qty, unit, def, price, own: P[key] !== undefined, total: qty * price }); };
  for (const r of plants) { const d = PLANT_PRICE[catOf(r.sp)] || PLANT_PRICE[r.sp.t] || [0, ''], turf = r.sp.t === 'turf'; add('p:' + r.sp.id, 'Plants', r.sp.cn, d[1], turf ? Math.round(r.area) : r.qty, turf ? 'sq ft' : 'ea', d[0]); }
  for (const m of mats) {
    const rule = MAT_PRICE.find((x) => x[0].test(m.key)), furn = m.key.startsWith('furn-') ? m.key.slice(5) : '';
    let qty = m.qty, unit = m.unit, def = rule ? rule[1] : furn ? FURN_PRICE[furn] || 0 : 0;
    if (rule && rule[2] === 'cu yd') { qty = m.extra; unit = 'cu yd'; }
    if (rule && rule[2] === 'area' && m.extra) { qty = m.extra; unit = 'sq ft'; }
    if (rule && rule[2] === 'wall') def = Math.round(rule[1] * (parseFloat(m.key.replace(/^wall-[a-z]+/, '')) || 1.5));
    add('m:' + m.key, 'Materials and features', m.name, '', Math.round(qty * 10) / 10, unit, def);
  }
  const sub = rows.reduce((s, r) => s + r.total, 0), labor = sub * E.labor / 100, tax = sub * E.tax / 100;
  return { rows, sub, labor, tax, fee: E.fee, total: sub + labor + tax + E.fee, E };
}
function renderCost() {
  const el = $('cost');
  if (!el || waits(el, renderCost)) return;
  const e = estimate();
  if (!e.rows.length) { el.innerHTML = '<p class="muted">Nothing placed yet. The estimate prices everything on the plan as you design.</p>'; return; }
  let h = '<table class="sched cost"><thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Each $</th><th style="text-align:right">Total</th></tr></thead><tbody>', g = '';
  for (const r of e.rows) {
    if (r.grp !== g) { g = r.grp; h += `<tr class="grp"><td colspan="4">${g}</td></tr>`; }
    h += `<tr><td>${esc(r.name)}${r.sub ? `<i>${esc(r.sub)}</i>` : ''}</td><td class="n q">${r.qty.toLocaleString()} <small>${r.unit}</small></td><td class="n"><input type="number" data-price="${esc(r.key)}" value="${r.price}" min="0" step="0.5" aria-label="Price of ${esc(r.name)} per ${r.unit}"${r.own ? ' class="own"' : ''}></td><td class="n">${money(r.total)}</td></tr>`;
  }
  const pct = (k, label, val) => `<tr><td colspan="2">${label}</td><td class="n"><input type="number" data-est="${k}" value="${e.E[k]}" min="0" step="${k === 'fee' ? 25 : 0.5}" aria-label="${label}"></td><td class="n">${money(val)}</td></tr>`;
  h += `<tr class="grp"><td colspan="4">Totals</td></tr><tr><td colspan="3">Plants and materials</td><td class="n">${money(e.sub)}</td></tr>` + pct('labor', 'Installation labor, % of the above', e.labor) + pct('tax', 'Sales tax, %', e.tax) + pct('fee', 'Design fee, $', e.fee) +
    `<tr class="tot"><td colspan="3">Estimated total</td><td class="n">${money(e.total)}</td></tr></tbody></table>` +
    `<div class="btnrow" style="margin-top:8px"><button type="button" class="btn gold" data-cost="pdf">Proposal (PDF)</button><button type="button" class="btn" data-cost="csv">Spreadsheet (CSV)</button></div>` +
    (isScott() ? '' : `<label class="check" style="margin:0 0 8px"><input type="checkbox" id="estBa"${e.E.ba ? ' checked' : ''}> Add a before and after page to the proposal</label>`) +
    `<div class="btnrow"><button type="button" class="btn" data-cost="reset"${Object.keys(state.prices || {}).length ? '' : ' disabled'}>Reset to the starting prices</button></div>` +
    '<p class="muted" style="margin-top:8px">The starting prices are round planning numbers, not quotes. Type your own supplier\'s prices in the Each $ column; they are saved with the design.</p>';
  el.innerHTML = h;
}
function costEvent(e) {
  const t = e.target;
  if (e.type === 'change' && t.dataset.price !== undefined) {
    state.prices = state.prices || {};
    const v = parseFloat(t.value);
    if (Number.isFinite(v) && v >= 0) state.prices[t.dataset.price] = Math.round(v * 100) / 100; else delete state.prices[t.dataset.price];
    commit('Change a price'); renderCost(); return;
  }
  if (e.type === 'change' && t.id === 'estBa') {
    state.est = Object.assign({ labor: 50, tax: 9, fee: 0 }, state.est || {}); if (t.checked) state.est.ba = true; else delete state.est.ba;
    commit('Change the proposal'); return;
  }
  if (e.type === 'change' && t.dataset.est) {
    const v = parseFloat(t.value);
    state.est = Object.assign({ labor: 50, tax: 9, fee: 0 }, state.est || {}, { [t.dataset.est]: Number.isFinite(v) && v >= 0 ? v : 0 });
    commit('Change the estimate'); renderCost(); return;
  }
  const b = e.type === 'click' && t.closest('[data-cost]');
  if (!b) return;
  if (b.dataset.cost === 'reset') { state.prices = {}; commit('Reset prices'); renderCost(); toast('Prices reset'); }
  if (b.dataset.cost === 'csv') exportCsv();
  if (b.dataset.cost === 'pdf') exportProposal(b);
}
function textFallback(title, text, note) {
  openDialog(`<h3>${esc(title)}</h3><p>${esc(note)}</p><textarea readonly rows="12" style="width:100%;font:12px/1.4 monospace" id="tfText"></textarea><div class="btnrow"><button type="button" class="btn gold" id="tfCopy">Copy</button><button type="button" class="btn" data-close>Close</button></div>`);
  $('tfText').value = text;
  $('tfCopy').addEventListener('click', async () => { $('tfText').select(); try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (err) { toast('Press Ctrl+C to copy the selected text'); } });
}
async function exportCsv() {
  const e = estimate(), q = (s) => `"${String(s).replace(/"/g, '""')}"`, ti = titleInfo();
  const lines = [['Project', ti.project || projName()], ['Client', ti.client || ''], ['Prepared by', ti.designer || ''], ['Date', ti.date || ''], [], ['Group', 'Item', 'Size or note', 'Quantity', 'Unit', 'Price each', 'Total']]
    .concat(e.rows.map((r) => [r.grp, r.name, r.sub, r.qty, r.unit, r.price, Math.round(r.total * 100) / 100]))
    .concat([[], ['', 'Plants and materials', '', '', '', '', Math.round(e.sub * 100) / 100], ['', `Installation labor (${e.E.labor}%)`, '', '', '', '', Math.round(e.labor * 100) / 100], ['', `Sales tax (${e.E.tax}%)`, '', '', '', '', Math.round(e.tax * 100) / 100], ['', 'Design fee', '', '', '', '', e.fee], ['', 'Estimated total', '', '', '', '', Math.round(e.total * 100) / 100]]);
  const csv = lines.map((l) => l.map(q).join(',')).join('\r\n');
  let r;
  try { r = await saveBlob(slug() + '-estimate.csv', new Blob(['﻿' + csv], { type: 'text/csv' })); } catch (err) { r = 'failed'; }
  if (r === 'saved') toast('Spreadsheet saved'); else if (r === 'declined') toast('Save canceled'); else textFallback('Copy the estimate', csv, 'This page can\'t save the file here. Copy the text and paste it into a spreadsheet.');
}
/* the proposal: letter pages with the plan, the priced list and the totals */
function proposalPages() {
  const e = estimate(), ti = titleInfo(), F = fitRect(), W = 816, H = 1056, fontCss = ($('fontFaces') || {}).textContent || '';
  const tx = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-family="'Source Sans 3', Arial, sans-serif" font-size="${size}" ${extra || ''}>${esc(s)}</text>`;
  const hd = (x, y, s, size, extra) => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" ${extra || ''}>${esc(s)}</text>`;
  const list = [];
  let g = '';
  for (const r of e.rows) { if (r.grp !== g) { g = r.grp; list.push({ head: g }); } list.push(r); }
  const pages = [];
  let i = 0, first = true;
  while (first || i < list.length) {
    const cap = first ? 27 : 50, chunk = list.slice(i, i + cap);
    i += chunk.length;
    pages.push({ first, rows: chunk });
    first = false;
  }
  if (pages[pages.length - 1].rows.length > (pages[pages.length - 1].first ? 18 : 39)) pages.push({ first: false, rows: [] });   // room for the totals and signatures
  const ba = e.E.ba && !isScott(), total = pages.length + (ba ? 1 : 0);
  return pages.map((pg, pi) => {
    let s = `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>${fontCss}</style>${DEFS}<defs><filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>${turfClipDefs()}</defs><rect width="${W}" height="${H}" fill="#fff"/>`;
    let y;
    if (pg.first) {
      s += `<rect width="${W}" height="92" fill="${GREEN}"/><rect y="92" width="${W}" height="4" fill="#FFCE00"/>` + hd(48, 44, 'LANDSCAPE PROPOSAL', 26, 'font-weight="700" fill="#fff" letter-spacing="0.06em"') + hd(48, 70, (ti.project || projName()).toUpperCase(), 15, 'font-weight="500" fill="#FFCE00" letter-spacing="0.1em"');
      [ti.company, ti.designer, ti.contact].filter(Boolean).forEach((v, k) => { s += tx(W - 48, 40 + k * 18, v, k ? 12.5 : 15, `text-anchor="end" fill="#fff"${k ? '' : ' font-weight="700"'}`); });
      const info = [['PREPARED FOR', ti.client || '—'], ['SITE', ti.address || '—'], ['DATE', ti.date || '—'], ['PREPARED BY', ti.designer || '—']];
      info.forEach(([k, v], j) => { s += hd(48, 126 + j * 40, k, 9.5, 'fill="#5A5F55" letter-spacing="0.12em" font-weight="600"') + tx(48, 144 + j * 40, v, 14, 'fill="#1A1A1A" font-weight="600"'); });
      const px = 300, py = 112, pw = W - 48 - px, ph = 300, o = drawOpts({ u: 0.125 * Math.max(F.w / pw, F.h / ph) * 9.6 });
      s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#F6F5EF" stroke="#C9CCC2"/><svg x="${px + 4}" y="${py + 4}" width="${pw - 8}" height="${ph - 8}" viewBox="${n(F.x)} ${n(F.y)} ${n(F.w)} ${n(F.h)}" preserveAspectRatio="xMidYMid meet">${planLayers(o)}</svg>`;
      y = 450;
    } else {
      s += `<rect width="${W}" height="6" fill="${GREEN}"/>` + hd(48, 44, (ti.project || projName()).toUpperCase() + ' · PROPOSAL', 13, `font-weight="600" fill="${GREEN}" letter-spacing="0.1em"`);
      y = 76;
    }
    if (pg.rows.length) {
      s += `<rect x="48" y="${y - 14}" width="${W - 96}" height="20" fill="#EEF0E8"/>` + hd(54, y, 'ITEM', 9.5, 'fill="#3A3F36" letter-spacing="0.1em" font-weight="600"') + hd(520, y, 'QUANTITY', 9.5, 'fill="#3A3F36" letter-spacing="0.1em" font-weight="600" text-anchor="end"') + hd(650, y, 'PRICE EACH', 9.5, 'fill="#3A3F36" letter-spacing="0.1em" font-weight="600" text-anchor="end"') + hd(W - 54, y, 'TOTAL', 9.5, 'fill="#3A3F36" letter-spacing="0.1em" font-weight="600" text-anchor="end"');
      y += 20;
      for (const r of pg.rows) {
        if (r.head) { s += hd(54, y, r.head.toUpperCase(), 10, `fill="${GREEN}" letter-spacing="0.1em" font-weight="700"`); }
        else {
          const nm = r.name.length > 46 ? r.name.slice(0, 45) + '…' : r.name;
          s += tx(54, y, nm, 11.5, 'fill="#1A1A1A"') + (r.sub ? tx(54 + Math.min(300, nm.length * 6.1 + 8), y, r.sub, 10, 'fill="#6A6F66"') : '') + tx(520, y, `${r.qty.toLocaleString()} ${r.unit}`, 11.5, 'fill="#1A1A1A" text-anchor="end"') + tx(650, y, money(r.price), 11.5, 'fill="#1A1A1A" text-anchor="end"') + tx(W - 54, y, money(r.total), 11.5, 'fill="#1A1A1A" text-anchor="end" font-weight="600"');
          s += `<line x1="48" y1="${y + 5}" x2="${W - 48}" y2="${y + 5}" stroke="#E3E5DD"/>`;
        }
        y += 17.5;
      }
    }
    if (pi === pages.length - 1) {
      y += 10;
      const tot = [['Plants and materials', e.sub], [`Installation labor (${e.E.labor}%)`, e.labor], [`Sales tax (${e.E.tax}%)`, e.tax]].concat(e.fee ? [['Design fee', e.fee]] : []);
      tot.forEach(([k, v]) => { s += tx(650, y, k, 12, 'fill="#3A3F36" text-anchor="end"') + tx(W - 54, y, money(v), 12, 'fill="#1A1A1A" text-anchor="end"'); y += 18; });
      s += `<rect x="470" y="${y - 12}" width="${W - 518}" height="28" fill="${GREEN}"/>` + hd(650, y + 7, 'ESTIMATED TOTAL', 12, 'fill="#fff" text-anchor="end" letter-spacing="0.1em" font-weight="600"') + hd(W - 54, y + 8, money(e.total), 16, 'fill="#fff" text-anchor="end" font-weight="700"');
      y += 48;
      s += tx(48, y, 'This is an estimate for planning. Quantities are taken from the design plan; plant counts in beds come from the plant spacing.', 10, 'fill="#5A5F55"') + tx(48, y + 14, 'Prices can change with the season, the supplier and what is found on site.', 10, 'fill="#5A5F55"');
      y = Math.max(y + 70, H - 120);
      s += `<line x1="48" y1="${y}" x2="360" y2="${y}" stroke="#1A1A1A"/><line x1="${W - 360}" y1="${y}" x2="${W - 48}" y2="${y}" stroke="#1A1A1A"/>` + hd(48, y + 14, 'ACCEPTED BY (CLIENT) · DATE', 9, 'fill="#5A5F55" letter-spacing="0.1em"') + hd(W - 360, y + 14, 'PREPARED BY · DATE', 9, 'fill="#5A5F55" letter-spacing="0.1em"');
    }
    s += tx(W / 2, H - 28, `Page ${pi + 1} of ${total}`, 9.5, 'fill="#8A8F84" text-anchor="middle"');
    return withMade(s + '</svg>');
  }).concat(ba ? [comparePages(false, total, total)] : []);
}
async function svgToCanvas(svgText, w, h, scale) {
  const img = await svgImage(svgText, 'The page could not be drawn.');
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function exportProposal(btn) {
  flush();
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Working…'; }
  try {
    const pages = proposalPages(), canvases = [];
    for (const p of pages) canvases.push(await svgToCanvas(p, 816, 1056, 2.5));
    let jsPDF;
    try { jsPDF = await loadJsPDF(); } catch (e) { pngFallback(canvases[0].toDataURL('image/png'), "The PDF maker couldn't load. You can save the first page as an image instead."); return; }
    const pdf = new jsPDF({ unit: 'in', format: 'letter', orientation: 'portrait', compress: true });
    pdf.setProperties({ creator: 'Verdant Studio', title: projName() + ' — Landscape proposal', author: state.meta.name || '' });
    canvases.forEach((c, i) => { if (i) pdf.addPage('letter', 'portrait'); pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 8.5, 11, undefined, 'FAST'); });
    const r = await saveBlob(slug() + '-proposal.pdf', pdf.output('blob'));
    if (r === 'saved') toast(`Proposal saved (${pages.length} page${pages.length === 1 ? '' : 's'})`); else if (r === 'declined') toast('Save canceled'); else pngFallback(canvases[0].toDataURL('image/png'), r === 'framed' ? FRAMED_NOTE : "This page can't save a PDF here.");
  } catch (e) {
    openDialog(`<h3>The proposal didn't work</h3><p class="err">${esc(e.message || 'Something went wrong.')}</p><div class="btnrow"><button type="button" class="btn" data-close>Close</button></div>`);
  } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
}

/* ------------------------------------------------------------------ repeat, flip, group */
function repeatDialog() {
  const items = editable();
  if (!items.length) { toast('Select what you want to repeat first'); return; }
  const bs = items.map(bbox), w = Math.max(...bs.map((b) => b.x2)) - Math.min(...bs.map((b) => b.x1)), hgt = Math.max(...bs.map((b) => b.y2)) - Math.min(...bs.map((b) => b.y1));
  const one = items.length === 1 ? items[0] : null, sp = one && spOf(one), plant = one && T[one.type].kind === 'circle' && sp;
  const sx = plant ? Math.max(sp.spc || 0, n(one.r * 2)) : n(w + (one ? 0 : 2)), sy = plant ? sx : n(hgt + (one ? 0 : 2));
  openDialog(`<h3>Repeat in a row or grid</h3><p>Makes evenly spaced copies of ${one ? esc(nameOf(one)) : `the ${items.length} selected items`}: a hedge, a row of trees, a grid of raised beds or sprinkler heads.</p>
    <div class="row2">${fld('How many across', '<input id="rpN" type="number" min="1" max="60" value="5">')}${fld('Spacing across, ft (center to center)', `<input id="rpSx" type="number" min="0.5" max="200" step="0.5" value="${sx}">`)}</div>
    <div class="row2">${fld('How many rows', '<input id="rpM" type="number" min="1" max="60" value="1">')}${fld('Spacing between rows, ft', `<input id="rpSy" type="number" min="0.5" max="200" step="0.5" value="${sy}">`)}</div>
    ${fld('Direction of the row (0° = to the right, 90° = down the page)', '<input id="rpA" type="number" min="-360" max="360" step="5" value="0">')}
    <p class="muted" id="rpErr"></p><div class="btnrow"><button type="button" class="btn gold" id="rpGo">Make the copies</button><button type="button" class="btn" data-close>Cancel</button></div>`);
  $('rpGo').addEventListener('click', () => {
    const N = clamp(Math.round(+$('rpN').value) || 1, 1, 60), M = clamp(Math.round(+$('rpM').value) || 1, 1, 60), dx = clamp(+$('rpSx').value || sx, 0.5, 200), dy = clamp(+$('rpSy').value || sy, 0.5, 200), a = (+$('rpA').value || 0) * Math.PI / 180;
    if (N * M < 2) { $('rpErr').textContent = 'Ask for at least two across or two rows.'; return; }
    if (N * M * withLoads(items).length > 600) { $('rpErr').textContent = 'That is more than 600 new items. Use fewer copies.'; return; }
    const all = [], from = withLoads(items);   // a bed is repeated with everything planted in it
    for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) {
      if (!r && !c) continue;
      const copies = cloneItems(from, r1(c * dx * Math.cos(a) - r * dy * Math.sin(a)), r1(c * dx * Math.sin(a) + r * dy * Math.cos(a)));
      addCopies(copies, from); all.push(...copies.slice(0, items.length));
    }
    closeDialog();
    sel = items.map((i) => i.id).concat(all.map((c) => c.id));
    renderProps(); renderPlan(); commit(`Repeat ×${N * M}`); toast(`${all.length} copies made`);
  });
}
function flipSel(axis) {
  const items = editable();
  if (!items.length) return;
  const bs = items.map(bbox), cx = (Math.min(...bs.map((b) => b.x1)) + Math.max(...bs.map((b) => b.x2))) / 2, cy = (Math.min(...bs.map((b) => b.y1)) + Math.max(...bs.map((b) => b.y2))) / 2;
  const fx = (p) => (axis === 'h' ? [r1(2 * cx - p[0]), p[1]] : [p[0], r1(2 * cy - p[1])]);
  for (const it of withLoads(items)) {
    if (it.pts) it.pts = it.pts.map(fx); else { [it.x, it.y] = fx([it.x, it.y]); if (it.rot) it.rot = axis === 'h' ? -it.rot : 180 - it.rot; }
    if (it.dir !== undefined) it.dir = axis === 'h' ? (360 - it.dir) % 360 : (540 - it.dir) % 360;
  }
  renderProps(); renderPlan(); commit(axis === 'h' ? 'Flip left to right' : 'Flip top to bottom');
}
function groupSel(on) {
  const items = selItems();
  if (on) { if (items.length < 2) { toast('Select two or more items to group'); return; } const g = uid(); items.forEach((i) => { i.grp = g; }); }
  else { const gs = new Set(items.map((i) => i.grp).filter(Boolean)); if (!gs.size) return; state.items.forEach((i) => { if (gs.has(i.grp)) delete i.grp; }); }
  renderProps(); commit(on ? 'Group' : 'Ungroup'); toast(on ? `${items.length} items grouped: click one to select them all` : 'Ungrouped');
}
const withGroups = (ids) => { const gs = new Set(ids.map((id) => (byId(id) || {}).grp).filter(Boolean)); return gs.size ? [...new Set(ids.concat(state.items.filter((i) => gs.has(i.grp) && !i.hidden).map((i) => i.id)))] : ids; };

/* ------------------------------------------------------------------ Help: where the professional tools are */
function showProGuide() {
  const rows = [
    ...(isScott() ? [] : [['Starter layouts', 'Arrange menu, or the top of Library → Garden: a front yard, patio garden, kitchen garden, pollinator garden or privacy planting, fitted to the yard. New projects offer them on the last step.'],
      ['Before and after', 'View menu, the Show tab or Export: the yard as it is today beside the finished design, with a slider or side by side. Saves a picture or an 11×17 PDF, and the Cost tab can add the page to the proposal.']]),
    ['Dimensions and callout notes', 'Library → Build → Dimensions and notes. A dimension is two clicks and reads its own length; a callout names the plant or feature its arrow points at.'],
    ['Irrigation', 'Library → Build → Irrigation: spray and rotor heads with their coverage, pipe, valves, drip zones. The design check counts gallons a minute against the zone valves.'],
    ['Landscape lighting', 'Library → Outdoor → Landscape lighting: path lights, spotlights, well lights, a transformer and cable. The check adds up the watts.'],
    ['Night view', 'Show tab (or View menu): the plan after dark, lit only by the fixtures, string lights, fire features and pools you placed.'],
    ['Seasons and plant size', 'Show tab → Presentation: spring bloom, fall color, bare winter branches and a dormant lawn; plants at planting size or five years on.'],
    ['Sun and shade study', 'Show tab: real shadows for the longest and shortest day and the equinox at any hour, and a sun map that colors the yard by hours of direct sun.'],
    ['Cost estimate and proposal', 'Cost tab: every plant and material priced from the takeoff, with prices you can overtype, labor, tax and a design fee. Saves a client proposal (PDF) or a spreadsheet (CSV).'],
    ['Repeat, flip and group', 'Arrange menu: repeat a selection in a row or grid (hedges, tree rows, sprinkler heads), mirror it, or group items so they move as one.'],
  ];
  openDialog(`<h3>Professional tools</h3><table>${rows.map(([a, b]) => `<tr><td style="white-space:nowrap;vertical-align:top;padding-right:10px"><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table><div class="btnrow"><button type="button" class="btn" data-close autofocus>Close</button></div>`);
}
