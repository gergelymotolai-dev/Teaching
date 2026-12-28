/* Projects: lot shapes, streets, and the project setup (pick a lot and a house, watch the plan draw itself, start).
 * World feet; bundled after house.js and before app.js. Top-level code uses only render.js and house.js; the functions
 * that need `state` or `view` are called later by app.js.
 *
 * Everything is worked out as you see the lot from the street (the front at the bottom, w along the street), then turned
 * so the street lies on the side of the page the designer picked. Site fields used here, next to the ones in app.js:
 *   pro        a client project (made with the professional setup)
 *   street2, streetName2   the second street of a corner lot, as a side of the page
 *   walk       a public sidewalk runs along the street
 *   cul        { x, y, r } the circle at the end of a cul-de-sac
 *   lotk       { k, … } the lot shape and its sizes (LOTS), so they can be changed later */
/* the property line while it is being drawn; it never becomes an item of the design */
T.lotline = { id: 'lotline', name: 'Property line', short: 'LOT', kind: 'shape', d: { smooth: false }, band: 0 };
RDRAW.lotline = DDRAW.lotline = (it, o) => `<path d="${ptsD(it.pts)}Z" fill="#2C7BC0" fill-opacity="0.08" stroke="${INK}" stroke-width="${n(o.u * 2.2)}" stroke-dasharray="2.7 0.5 0.4 0.5 0.4 0.5"/>`;
const LOT_SIDES = { l: 'Left', r: 'Right' };
const LOTS = {
  rect: { name: 'Rectangle', f: [['w', 'Width along the street', 95, 10, 2000], ['d', 'Depth', 130, 10, 2000]], make: (p) => ({ w: p.w, h: p.d, front: [0, p.w] }) },
  corner: { name: 'Corner lot', note: 'Streets on two sides.', f: [['w', 'Width along the street', 105, 20, 2000], ['d', 'Depth', 130, 20, 2000], ['r', 'Rounded corner', 15, 0, 100]], pick: ['side', 'Second street', LOT_SIDES],
    fix: (p) => { p.r = Math.min(p.r, p.w / 3, p.d / 3); },
    make: (p) => {
      const L = p.side === 'l', m = Math.max(3, Math.min(8, Math.round(p.r / 3))), arc = [];
      for (let i = 0; i <= m; i++) { const a = Math.PI / 2 * i / m; arc.push(L ? [p.r - p.r * Math.sin(a), p.d - p.r + p.r * Math.cos(a)] : [p.w - p.r + p.r * Math.cos(a), p.d - p.r + p.r * Math.sin(a)]); }
      return { w: p.w, h: p.d, front: L ? [p.r, p.w] : [0, p.w - p.r], side2: L ? 'l' : 'r', pts: p.r < 1 ? null : L ? [[0, 0], [p.w, 0], [p.w, p.d], ...arc] : [[0, 0], [p.w, 0], ...arc, [0, p.d]] };
    } },
  wedge: { name: 'Wedge', note: 'Wider at the back than at the street, or the other way around.', f: [['f', 'Width at the street', 60, 8, 2000], ['b', 'Width at the back', 130, 8, 2000], ['d', 'Depth', 130, 10, 2000]],
    make: (p) => { const W = Math.max(p.f, p.b), c = W / 2; return { w: W, h: p.d, front: [c - p.f / 2, c + p.f / 2], pts: [[c - p.b / 2, 0], [c + p.b / 2, 0], [c + p.f / 2, p.d], [c - p.f / 2, p.d]] }; } },
  cul: { name: 'Cul-de-sac', note: 'The front follows the circle at the end of the street.', f: [['f', 'Width at the circle', 55, 12, 300], ['b', 'Width at the back', 130, 12, 2000], ['d', 'Depth', 130, 20, 2000], ['r', 'Circle radius', 50, 25, 200]],
    fix: (p) => { p.f = Math.min(p.f, p.r * 1.7); },
    make: (p) => {
      const W = Math.max(p.f, p.b), c = W / 2, a = Math.asin(p.f / 2 / p.r), cy = p.d + p.r * Math.cos(a), m = clamp(Math.round(2 * a * p.r / 6), 4, 12), arc = [];
      for (let i = 0; i <= m; i++) { const q = a - 2 * a * i / m; arc.push([c + p.r * Math.sin(q), cy - p.r * Math.cos(q)]); }
      return { w: W, h: p.d, front: [c - p.f / 2, c + p.f / 2], yf: cy - p.r, cul: { x: c, y: cy, r: p.r }, pts: [[c - p.b / 2, 0], [c + p.b / 2, 0], ...arc] };
    } },
  L: { name: 'L-shaped', f: [['w', 'Overall width', 120, 20, 2000], ['d', 'Overall depth', 140, 20, 2000], ['a', 'Cut-out width', 45, 4, 1990], ['b', 'Cut-out depth', 50, 4, 1990]], pick: ['side', 'Cut-out corner', { br: 'Back right', bl: 'Back left', fr: 'Front right', fl: 'Front left' }],
    fix: (p) => { p.a = Math.min(p.a, p.w - 8); p.b = Math.min(p.b, p.d - 8); },
    make: (p) => ({ w: p.w, h: p.d, front: p.side === 'fr' ? [0, p.w - p.a] : p.side === 'fl' ? [p.a, p.w] : [0, p.w], pts: {
      br: [[0, 0], [p.w - p.a, 0], [p.w - p.a, p.b], [p.w, p.b], [p.w, p.d], [0, p.d]],
      bl: [[p.a, 0], [p.w, 0], [p.w, p.d], [0, p.d], [0, p.b], [p.a, p.b]],
      fr: [[0, 0], [p.w, 0], [p.w, p.d - p.b], [p.w - p.a, p.d - p.b], [p.w - p.a, p.d], [0, p.d]],
      fl: [[0, 0], [p.w, 0], [p.w, p.d], [p.a, p.d], [p.a, p.d - p.b], [0, p.d - p.b]],
    }[p.side] }) },
  flag: { name: 'Flag lot', note: 'Set behind other lots, with a drive strip out to the street.', f: [['w', 'Lot width', 120, 20, 2000], ['d', 'Lot depth', 120, 20, 2000], ['a', 'Strip width', 20, 10, 200], ['b', 'Strip length', 90, 10, 1000]], pick: ['side', 'Strip on the', { l: 'Left', r: 'Right', m: 'Middle' }],
    fix: (p) => { p.a = Math.min(p.a, p.w - 8); },
    make: (p) => { const x = p.side === 'r' ? p.w - p.a : p.side === 'm' ? (p.w - p.a) / 2 : 0; return { w: p.w, h: p.d + p.b, front: [x, x + p.a], yf: p.d, strip: x + p.a / 2, pts: [[0, 0], [p.w, 0], [p.w, p.d], [x + p.a, p.d], [x + p.a, p.d + p.b], [x, p.d + p.b], [x, p.d]].filter((q, i, a) => dist(q, a[(i + 1) % a.length]) > 0.01) }; } },
  quad: { name: 'Angled sides', note: 'Four sides that are not square to each other.', f: [['f', 'Width at the street', 85, 8, 2000], ['l', 'Left side, depth', 135, 10, 2000], ['s', 'Right side, depth', 110, 10, 2000], ['a', 'Left side leans out', 12, -400, 400], ['b', 'Right side leans out', 0, -400, 400]],
    fix: (p) => { const most = p.f - 8; p.a = Math.max(p.a, -most / 2); p.b = Math.max(p.b, -most / 2); },
    make: (p) => { const x0 = Math.max(0, p.a), W = Math.max(x0 + p.f, x0 + p.f + p.b), H = Math.max(p.l, p.s); return { w: W, h: H, front: [x0, x0 + p.f], pts: [[x0 - p.a, H - p.l], [x0 + p.f + p.b, H - p.s], [x0 + p.f, H], [x0, H]] }; } },
  own: { name: 'Draw my own', note: 'Click the corners on the plan, or trace a photo or survey (add it in the last step).', f: [['w', 'About how wide', 120, 20, 2000], ['d', 'About how deep', 150, 20, 2000]], make: (p) => ({ w: p.w, h: p.d, front: [0, p.w], own: true }) },
};
function lotPlan(raw) {
  const k = LOTS[raw && raw.k] ? raw.k : 'rect', L = LOTS[k], p = { k };
  for (const [key, , def, lo, hi] of L.f) { const v = raw ? parseFloat(raw[key]) : NaN; p[key] = clamp(Number.isFinite(v) ? Math.round(v * 10) / 10 : def, lo, hi); }
  if (L.pick) p[L.pick[0]] = raw && L.pick[2][raw[L.pick[0]]] ? raw[L.pick[0]] : Object.keys(L.pick[2])[k === 'corner' ? 1 : 0];
  if (L.fix) L.fix(p);
  for (const [key] of L.f) p[key] = Math.round(p[key] * 10) / 10;
  return p;
}
/* from "as seen from the street" to the page, for a lot w wide and h deep; the page's left/right/top/bottom of the lot's own sides */
const TURN = { bottom: () => (p) => [p[0], p[1]], none: () => (p) => [p[0], p[1]], top: (w, h) => (p) => [w - p[0], h - p[1]], left: (w, h) => (p) => [h - p[1], p[0]], right: (w) => (p) => [p[1], w - p[0]] };
const SIDE_OF = { bottom: { l: 'left', r: 'right' }, none: { l: 'left', r: 'right' }, top: { l: 'right', r: 'left' }, left: { l: 'top', r: 'bottom' }, right: { l: 'bottom', r: 'top' } };
const CURB = (site) => (site.walk ? 7 : 2);              // from the property line to the curb
const ROAD = 9;                                          // how much of the street is drawn
/* the lengths to write along a lot: one per side, and one for each rounded corner or curved front */
function lotSides(P) {
  const N = P.length, S = P.map((a, i) => { const b = P[(i + 1) % N]; return { a, b, len: dist(a, b), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }; });
  const bend = (s, t) => { let d = t.ang - s.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const alike = (i) => { const s = S[i], t = S[(i + 1) % N], d = bend(s, t); return Math.abs(d) > 0.02 && Math.abs(d) < 0.55 && Math.abs(s.len - t.len) < 0.2 * Math.max(s.len, t.len) + 0.1; };
  const link = S.map((_, i) => alike(i)), sg = signedArea(P) < 0 ? -1 : 1, out = [];
  let start = link.findIndex((v, i) => !v && link[(i + 1) % N]);
  start = start < 0 ? 0 : (start + 1) % N;
  for (let n0 = 0; n0 < N;) {
    let i = (start + n0) % N, run = 1;
    while (run < N - n0 && link[(i + run - 1) % N]) run++;
    if (run >= 3) {
      const s = S[i], e = S[(i + run - 1) % N], m = S[(i + Math.floor(run / 2)) % N], c = run % 2 ? [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2] : m.a, ang = run % 2 ? m.ang : m.ang - bend(S[(i + Math.floor(run / 2) - 1) % N], m) / 2;
      const [p, q, r] = [s.a, S[(i + Math.floor(run / 2)) % N].a, e.b], tri = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) * 2;
      out.push({ a: s.a, b: e.b, mid: c, ang, out: [Math.sin(ang) * sg, -Math.cos(ang) * sg], len: s.len * run, r: tri > 0.01 ? dist(p, q) * dist(q, r) * dist(r, p) / tri : 0 });
      n0 += run;
    } else { const s = S[i]; out.push({ a: s.a, b: s.b, mid: [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], ang: s.ang, out: [Math.sin(s.ang) * sg, -Math.cos(s.ang) * sg], len: s.len }); n0++; }
  }
  return out;
}
const OUTWARD = { bottom: [0, 1], top: [0, -1], left: [-1, 0], right: [1, 0] };
/* which sides of the lot lie along a street (a list of true / false, one per side) */
function streetSides(site, P) {
  const N = P.length, sg = signedArea(P) < 0 ? -1 : 1, on = P.map(() => false);
  for (const st of [site.street, site.street2]) {
    const d = OUTWARD[st];
    if (!d) continue;
    const far = Math.max(...P.map((q) => q[0] * d[0] + q[1] * d[1])), deep = site.cul && st === site.street ? site.cul.r : 6;
    P.forEach((a, i) => { const b = P[(i + 1) % N], L = dist(a, b) || 1, o = [(b[1] - a[1]) / L * sg, -(b[0] - a[0]) / L * sg]; if (o[0] * d[0] + o[1] * d[1] > 0.45 && far - ((a[0] + b[0]) / 2 * d[0] + (a[1] + b[1]) / 2 * d[1]) < deep) on[i] = true; });
  }
  /* the rounded corner between two streets */
  if (site.street2) for (let k = 0; k < 12; k++) P.forEach((a, i) => { const p = (i - 1 + N) % N, b = P[(i + 1) % N]; if (!on[i] && on[p] && dist(a, b) < 25) { let j = i, n0 = 0; while (!on[j] && n0 < 12 && dist(P[j], P[(j + 1) % N]) < 25) { j = (j + 1) % N; n0++; } if (on[j] && n0 < 12) on[i] = true; } });
  return on;
}
/* the property line without its street sides, as one or more runs to fence */
function lotRuns(site, P) {
  const N = P.length, on = streetSides(site, P);
  if (!on.includes(true)) return [P.concat([P[0]])];
  const runs = [];
  for (let i = 0; i < N; i++) {
    if (on[i] || !on[(i - 1 + N) % N]) continue;
    const run = [P[i]];
    for (let j = i; !on[j % N]; j++) run.push(P[(j + 1) % N]);
    runs.push(run);
  }
  return runs;
}
/* paving may cross the strip between the property line and the curb: that is how a drive or a walk reaches the street */
function reachesStreet(q) {
  if (isScott()) return false;
  const c = state.site.cul, D = c ? dist(q, [c.x, c.y]) : 0;
  if (c && D <= c.r + 0.3 && D >= c.r - CURB(state.site) - 1.2) return true;   // the strip around the circle of a cul-de-sac
  const P = lotPoly(), on = streetSides(state.site, P);
  let best = Infinity, at = -1;
  P.forEach((a, i) => { const d = segDist(q, a, P[(i + 1) % P.length]) - (on[i] ? 1e-6 : 0); if (d < best) { best = d; at = i; } });
  return at >= 0 && on[at] && best <= CURB(state.site) + 2.5;
}

/* ------------------------------------------------------------------ the streets around an own lot */
function roadMarkup(o) {
  const st = state.site, L = lot(), side = OUTWARD[st.street] ? st.street : null;
  if (!side) return '';
  /* u runs along the street (left to right as you stand on it), v away from the lot */
  const F = { bottom: { m: [1, 0, 0, 1, 0, L.y2], u: [L.x1, L.x2] }, top: { m: [-1, 0, 0, -1, L.x1 + L.x2, L.y1], u: [L.x1, L.x2] }, left: { m: [0, 1, -1, 0, L.x1, 0], u: [L.y1, L.y2] }, right: { m: [0, -1, 1, 0, L.x2, L.y1 + L.y2], u: [L.y1, L.y2] } }[side];
  const [a, b, c, d, e, f] = F.m, back = (x, y) => [a * (x - e) + b * (y - f), c * (x - e) + d * (y - f)], page = (u, v) => [a * u + c * v + e, b * u + d * v + f];
  const [u1, u2] = F.u, off = CURB(st), far = off + ROAD, depth = side === 'bottom' || side === 'top' ? L.y2 - L.y1 : L.x2 - L.x1;
  const two = st.street2 && SIDE_OF[side].l === st.street2 ? 'l' : st.street2 && SIDE_OF[side].r === st.street2 ? 'r' : '';
  const names = [], N1 = (st.streetName || 'STREET').toUpperCase();
  let road, curb, walk = '', wbb;
  if (st.cul) {
    const [cu, cv] = back(st.cul.x, st.cul.y), R = st.cul.r - off, cut = Math.min(far, cv + R - 1), hw = Math.sqrt(Math.max(1, R * R - (cut - cv) * (cut - cv))), big = cut > cv ? 1 : 0;
    curb = `M${n(cu - hw)},${n(cut)}A${n(R)},${n(R)} 0 ${big} 1 ${n(cu + hw)},${n(cut)}`; road = curb + 'Z';
    if (st.walk) { const ro = st.cul.r - 1, ri = st.cul.r - 5, h = (r) => Math.sqrt(Math.max(1, r * r - (cut - cv) * (cut - cv))); walk = `M${n(cu - h(ro))},${n(cut)}A${n(ro)},${n(ro)} 0 ${big} 1 ${n(cu + h(ro))},${n(cut)}H${n(cu + h(ri))}A${n(ri)},${n(ri)} 0 ${big} 0 ${n(cu - h(ri))},${n(cut)}Z`; wbb = [cu - ro, cv - ro, cu + ro, cut]; }
    names.push([page(cu, Math.max(cv - R + 6, off + ROAD * 0.62)), N1, 0]);
  } else if (two) {
    /* drawn with the second street on the right, then mirrored if it is on the left */
    const s = two === 'r' ? 1 : -1, x = (v) => n(s > 0 ? v : u1 + u2 - v), sw = (v) => (s > 0 ? v : 1 - v), e2 = u2 + off, r0 = st.lotk && st.lotk.k === 'corner' ? st.lotk.r : 0, r = Math.max(5, r0 + off);
    curb = `M${x(u1 - 4)},${off}H${x(e2 - r)}A${n(r)},${n(r)} 0 0 ${sw(0)} ${x(e2)},${n(off - r)}V${n(-depth - 4)}`;
    road = curb + `H${x(e2 + ROAD)}V${far}H${x(u1 - 4)}Z`;
    if (st.walk) { const ro = r0 + 5, ri = r0 + 1; walk = `M${x(u1 - 4)},5H${x(u2 + 5 - ro)}A${n(ro)},${n(ro)} 0 0 ${sw(0)} ${x(u2 + 5)},${n(5 - ro)}V${n(-depth - 4)}H${x(u2 + 1)}V${n(1 - ri)}A${n(ri)},${n(ri)} 0 0 ${sw(1)} ${x(u2 + 1 - ri)},1H${x(u1 - 4)}Z`; wbb = [u1 - 6, -depth - 6, u2 + 6, 6]; }
    names.push([page((u1 + u2) / 2, off + ROAD / 2), N1, 0]);
    names.push([page(s > 0 ? e2 + ROAD / 2 : u1 - off - ROAD / 2, -depth / 2), (st.streetName2 || 'SIDE STREET').toUpperCase(), 1]);
  } else {
    curb = `M${n(u1 - 4)},${off}H${n(u2 + 4)}`; road = curb + `V${far}H${n(u1 - 4)}Z`;
    if (st.walk) { walk = `M${n(u1 - 4)},1H${n(u2 + 4)}V5H${n(u1 - 4)}Z`; wbb = [u1 - 4, 1, u2 + 4, 5]; }
    names.push([page((u1 + u2) / 2, off + ROAD / 2), N1, 0]);
  }
  let s = '';
  if (o.render) {
    s += streetLook(road, curb, st.cul ? [Math.min(u1, back(st.cul.x, st.cul.y)[0] - st.cul.r), off, Math.max(u2, back(st.cul.x, st.cul.y)[0] + st.cul.r), far] : two ? [u1 - 4 - (two === 'l' ? off + ROAD : 0), -depth - 4, u2 + 4 + (two === 'r' ? off + ROAD : 0), far] : [u1 - 4, off, u2 + 4, far]);
    if (walk) s += `<path d="${walk}" fill="url(#ld-concrete)"/>${unrepeat('concrete', walk, wbb, o, 'pubwalk')}<path d="${walk}" fill="none" stroke="#77736A" stroke-width="0.1"/>`;
  } else {
    s += `<path d="${road}" fill="#E6E7E2"/><path d="${curb}" fill="none" stroke="${INK}" stroke-width="0.17"/>`;
    if (walk) s += `<path d="${walk}" fill="#fff" stroke="${INK}" stroke-width="0.09"/>`;
  }
  s = `<g transform="matrix(${F.m.map(n).join(' ')})">${s}</g>`;
  const vert = side === 'left' || side === 'right';
  for (const [[x, y], name, other] of names) s += `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="2.1" letter-spacing="0.3em" fill="${o.render ? '#2A2A28' : INK}"${vert !== !!other ? ` transform="rotate(-90 ${n(x)} ${n(y)})"` : ''}>${esc(name)}</text>`;
  return s;
}
/* how far past the property line the plan has to reach to show the streets */
function streetRoom(site) {
  const out = { left: 6, right: 6, top: 6, bottom: 6 }, need = CURB(site) + ROAD + 5;
  for (const s of [site.street, site.street2]) if (out[s] !== undefined) out[s] = need;
  return out;
}

/* ------------------------------------------------------------------ building the plan from the choices */
const GARAGES = { none: 'No garage', left: 'Attached, left', right: 'Attached, right', bl: 'Detached, back left', br: 'Detached, back right' };
const CARS = { 1: [14, 22, 9, 10], 2: [24, 24, 16, 18], 3: [36, 24, 26, 28] };   // garage width, depth, door, driveway
const area2 = (P) => Math.abs(signedArea(P));
/* where a level line at height y runs inside an outline: its widest piece */
function acrossAt(P, y) {
  const xs = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
  xs.sort((a, b) => a - b);
  let best = null;
  for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
  return best;
}
function bandAcross(P, y1, y2) {
  let l = -Infinity, r = Infinity;
  for (let i = 0; i <= 10; i++) { const s = acrossAt(P, y1 + 0.2 + (y2 - y1 - 0.4) * i / 10); if (!s) return null; l = Math.max(l, s[0]); r = Math.min(r, s[1]); }
  return r > l ? [l, r] : null;
}
/* the lowest (nearest the street) crossing of an upright line with an outline */
function frontAt(P, x) {
  let y = -Infinity;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) < 1e-9) { if (Math.abs(a[0] - x) < 1e-6) y = Math.max(y, a[1], b[1]); continue; } if (x >= Math.min(a[0], b[0]) - 1e-6 && x <= Math.max(a[0], b[0]) + 1e-6) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
  return Number.isFinite(y) ? y : null;
}
/* the front and back doors of a house outline: the longest wall facing that way, a courtyard wall first */
function mainWall(P, front) {
  const N = P.length, ext = front ? Math.max(...P.map((q) => q[1])) : Math.min(...P.map((q) => q[1]));
  let best = 0, bs = -Infinity;
  for (let i = 0; i < N; i++) {
    const a = P[i], b = P[(i + 1) % N], L = dist(a, b), ny = -(b[0] - a[0]) / L;
    if (front ? ny < 0.9 : ny > -0.9) continue;
    const bend = (k) => { const p = P[(k - 1 + N) % N], q = P[k % N], r = P[(k + 1) % N]; return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) < 0; };
    const s = Math.min(L, 30) - 0.4 * Math.abs(ext - a[1]) + (bend(i) && bend(i + 1) ? 15 : 0);
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}
/* the choices → a new design state. The parts get the ids of the setup screen (f.ids), so the plan looks just like its preview; `fixed` gives steady ones without it. */
function buildProject(f, fixed) {
  const id = (k) => (f.ids ? f.ids + k : fixed ? 'pv-' + k : uid()), lp = lotPlan(f.lot), G = LOTS[lp.k].make(lp), W = G.w, H = G.h;
  const turn = (TURN[f.street] || TURN.bottom)(W, H), sideways = f.street === 'left' || f.street === 'right', R1 = (p) => [r1(p[0]), r1(p[1])], page = (P) => P.map((p) => R1(turn(p)));
  const LP = G.pts || [[0, 0], [W, 0], [W, H], [0, H]];
  const site = { kind: 'custom', name: (f.name || '').trim().slice(0, 60) || (f.own ? 'My yard' : f.client.trim() ? f.client.trim().slice(0, 50) + ' project' : 'New project'), client: (f.client || '').trim().slice(0, 60), w: r1(sideways ? H : W), h: r1(sideways ? W : H), street: f.street, north: toNorthDeg(f.north), streetName: (f.streetName || '').trim().slice(0, 40), lotk: lp };
  if (!f.own) site.pro = true;
  if (f.walk && f.street !== 'none') site.walk = true;
  if (G.pts) site.lotPts = page(G.pts);
  if (G.side2 && f.street !== 'none') { site.street2 = SIDE_OF[f.street][G.side2]; if ((f.streetName2 || '').trim()) site.streetName2 = f.streetName2.trim().slice(0, 40); }
  if (G.cul && f.street !== 'none') { const c = turn([G.cul.x, G.cul.y]); site.cul = { x: r1(c[0]), y: r1(c[1]), r: G.cul.r }; }
  const st = blankState();
  st.site = site; st.wants = [];
  const items = [], notes = [], dims = [], off = f.street === 'none' ? 0 : CURB(site), yf = G.yf || H;
  const facts = { lot: area2(LP), house: 0, garage: 0 };
  const add = (it) => { items.push(it); return it; };
  if (f.bg && !G.own) { const turf = f.bg.startsWith('sp:') && PLANT_BY_ID[f.bg.slice(3)]; if (turf || GROUNDS[f.bg]) add(Object.assign({ id: id('bg'), type: turf ? 'lawnShape' : 'ground', pts: (site.lotPts || [[0, 0], [site.w, 0], [site.w, site.h], [0, site.h]]).map((p) => p.slice()), smooth: false, bg: true }, turf ? { sp: turf.id } : { finish: f.bg }, f.bgold ? { ex: true } : {})); if (turf && !f.own && f.bgold === false) st.before = 'soil'; }
  let place = null;
  if (HOUSES[f.hk]) {
    const hp = housePlan(Object.assign({}, f.house, { k: f.hk })), Q = houseOutline(hp), xs = Q.map((q) => q[0]), hw = Math.max(...xs), cars = CARS[f.cars] ? +f.cars : +f.gw < 18 ? 1 : +f.gw < 32 ? 2 : 3;
    const gw = clamp(+f.gw || CARS[cars][0], 8, 120), gd = clamp(+f.gd || CARS[cars][1], 8, 120), dw = Math.min(CARS[cars][3], gw);
    let GQ = null;
    if (f.garage === 'left' || f.garage === 'right') {
      const X = f.garage === 'left' ? 0 : hw;
      let yb = -Infinity;
      Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; if (Math.abs(a[0] - X) < 0.01 && Math.abs(b[0] - X) < 0.01) yb = Math.max(yb, a[1], b[1]); });
      const x0 = f.garage === 'left' ? -gw : hw;
      GQ = [[x0, yb - gd], [x0 + gw, yb - gd], [x0 + gw, yb], [x0, yb]];
    } else if (f.garage === 'bl' || f.garage === 'br') {
      const c = f.garage === 'br' ? hw + 4 + dw / 2 : -4 - dw / 2, y2 = -15;
      GQ = [[c - gw / 2, y2 - gd], [c + gw / 2, y2 - gd], [c + gw / 2, y2], [c - gw / 2, y2]];
    }
    const all = Q.concat(GQ || []), bx1 = Math.min(...all.map((q) => q[0])), bx2 = Math.max(...all.map((q) => q[0])), by1 = Math.min(...all.map((q) => q[1])), by2 = Math.max(...all.map((q) => q[1])), need = bx2 - bx1, tall = by2 - by1;
    const typed = (v) => v !== null && v !== '' && v !== undefined && Number.isFinite(+v);
    let set = yf >= 100 ? 25 : Math.max(8, Math.round(yf * 0.25)), span = null, best = null;
    if (typed(f.setback)) set = +f.setback;
    else for (let s = set; s + tall <= yf - 4; s += 1) {     // step back until the lot is wide enough
      const b = bandAcross(LP, yf - s - tall, yf - s);
      if (b && (!best || b[1] - b[0] > best.w + 1)) best = { s, w: b[1] - b[0] };
      if (b && b[1] - b[0] >= need + 10) break;
    }
    if (best) set = best.s;
    span = bandAcross(LP, Math.max(0.1, yf - set - tall), yf - set) || [0, W];
    const ox = typed(f.side) ? span[0] + +f.side - bx1 : (span[0] + span[1] - need) / 2 - bx1, oy = yf - set - by2, rot = ((+f.rot || 0) % 360) * Math.PI / 180, mx = ox + (bx1 + bx2) / 2, my = oy + (by1 + by2) / 2;
    const move = (P) => P.map((q) => { const x = q[0] + ox - mx, y = q[1] + oy - my; return [mx + x * Math.cos(rot) - y * Math.sin(rot), my + x * Math.sin(rot) + y * Math.cos(rot)]; });
    const HP = move(Q), GP = GQ && move(GQ), roof = {};
    if (ROOF_KINDS[f.roof] && f.roof !== 'hip') roof.roof = f.roof;
    if (ROOF_COLORS[f.rcol] && f.rcol !== 'tan') roof.rcol = f.rcol;
    const fe = mainWall(Q, true), be = mainWall(Q, false);
    const house = Object.assign({ id: id('house'), type: 'building', pts: page(HP), smooth: false, label: 'HOUSE', plan: hp, doors: [{ k: 'door', e: fe, t: 0.5, w: 3 }, { k: 'slide', e: be, t: 0.5, w: 7 }] }, roof, +f.floors > 1 ? { floors: clamp(Math.round(+f.floors), 1, 3) } : {});
    const garage = GP && Object.assign({ id: id('garage'), type: 'building', pts: page(GP), smooth: false, label: 'GARAGE', plan: housePlan({ k: 'rect', w: gw, d: gd }), doors: [{ k: 'garage', e: 2, t: 0.5, w: Math.min(CARS[cars][2], gw - 2) }] }, roof);
    place = { HP, GP, set, side: Math.round((ox + bx1 - span[0]) * 10) / 10 };
    facts.house = area2(Q); if (GQ) facts.garage = area2(GQ);
    /* the driveway: from the garage door to the curb, inside the lot's frontage */
    let drv = null;
    if (GP && f.drive && f.street !== 'none' && !G.own) {
      const at = doorAt({ pts: GP }, { k: 'garage', e: 2, t: 0.5, w: dw }), nx = at.out[0], ny = at.out[1], half = dw / 2, t1 = [at.x - ny * half, at.y + nx * half], t2 = [at.x + ny * half, at.y - nx * half];
      /* an edge from the garage door to q: straight out, then over in a soft S if it has to move, and square to the street */
      const soft = (p, q) => { if (Math.abs(q[0] - p[0]) < 0.6 && ny > 0.999) return []; const h = dist(p, q) * 0.27, a = [p[0] + nx * h, p[1] + ny * h], b = [q[0], q[1] - h]; return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [p[0] * k[0] + a[0] * k[1] + b[0] * k[2] + q[0] * k[3], p[1] * k[0] + a[1] * k[1] + b[1] * k[2] + q[1] * k[3]]; }); };
      /* the flare at the curb, on side s of the drive */
      const fl = Math.min(3.5, off * 0.8), curve = (x, y, cy, s) => [0.35, 0.7, 1].map((t) => [x + s * fl * t * t, y + (cy - y) * (1 - (1 - t) * (1 - t))]);
      const arc = (cx, cy, r, a0, a1) => (r < 0.3 ? [[cx, cy]] : [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const a = (a0 + (a1 - a0) * t) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }));
      if (G.strip !== undefined && ny > 0.35) {   // down the strip of a flag lot
        const w2 = Math.min(12, lp.a - 2) / 2, x = G.strip, foot = (x0) => (off ? [...curve(x0 + w2, H, H + off, 1), ...curve(x0 - w2, H, H + off, -1).reverse()] : [[x0 + w2, H], [x0 - w2, H]]);
        let pts;
        if (Math.abs(x - at.x) < half + w2 + 6) pts = [t1, t2, ...soft(t2, [x + w2, yf]), [x + w2, yf], ...foot(x), [x - w2, yf], ...soft(t1, [x - w2, yf]).reverse()];
        else {
          /* a parking apron in front of the garage, then a lane across to the strip; worked out with the strip on the left */
          const s = x < at.x ? 1 : -1, mir = (q) => (s > 0 ? q : [2 * at.x - q[0], q[1]]), X = s > 0 ? x : 2 * at.x - x, yb = yf - 3, ya = Math.max(yb - 2 * w2, at.y + 1), r = clamp(ya - at.y - 1, 0, 6), Ro = clamp(at.x - half - r - X + w2, 0, 2 * w2 + 5);
          pts = [mir(s > 0 ? t1 : t2), mir(s > 0 ? t2 : t1), ...arc(at.x + half - 3, yb - 3, 3, 0, 90), ...arc(X + w2 + 5, yb + 5, 5, -90, -180), ...(s > 0 ? foot(X) : foot(x).reverse().map(mir)), ...arc(X - w2 + Ro, ya + Ro, Ro, 180, 270), ...arc(at.x - half - r, ya - r, r, 90, 0)].map(mir);
        }
        add({ id: id('drive'), type: 'paveShape', pts: page(pts), smooth: false, finish: 'concrete', nm: 'Driveway', ex: true });
        drv = { x: () => at.x, half, y1: at.y };
      } else if (ny > 0.35) {
        const room = G.front, bx = room[1] - room[0] > dw + 2 ? clamp(at.x + nx / ny * (yf - at.y), room[0] + half + 1, room[1] - half - 1) : (room[0] + room[1]) / 2;
        const curbAt = (x) => (G.cul ? G.cul.y - Math.sqrt(Math.max(1, (G.cul.r - off) ** 2 - (x - G.cul.x) ** 2)) : H + off), b1 = bx - half, b2 = bx + half, y1 = frontAt(LP, b1) ?? yf, y2 = frontAt(LP, b2) ?? yf;
        const c1 = curbAt(b1 - fl), c2 = curbAt(b2 + fl), round = G.cul ? [0.8, 0.6, 0.4, 0.2].map((t) => { const x = b1 - fl + (b2 - b1 + 2 * fl) * t; return [x, curbAt(x)]; }) : [], e1 = soft(t1, [b1, y1]), e2 = soft(t2, [b2, y2]), pts = [t1, t2, ...e2, [b2, y2], ...(off ? [...curve(b2, y2, c2, 1), ...round, ...curve(b1, y1, c1, -1).reverse()] : []), [b1, y1], ...e1.reverse()];
        add({ id: id('drive'), type: 'paveShape', pts: page(pts), smooth: false, finish: 'concrete', nm: 'Driveway', ex: true });
        const mid = [[at.x, at.y], ...soft([at.x, at.y], [bx, (y1 + y2) / 2]), [bx, (y1 + y2) / 2]];
        drv = { x: (y) => { const i = mid.findIndex((q) => q[1] >= y); if (i < 1) return i ? bx : at.x; const p = mid[i - 1], q = mid[i]; return p[0] + (q[0] - p[0]) * (y - p[1]) / Math.max(0.01, q[1] - p[1]); }, half, y1: at.y };
      } else notes.push('The garage door faces away from the street, so no driveway was drawn. Draw one with the Walk tool or a paved shape.');
    }
    /* the front walk: to the driveway, or straight to the street */
    if (f.fwalk && f.street !== 'none' && !G.own) {
      const at = doorAt({ pts: HP }, house.doors[0]), a = [at.x + at.out[0] * 2.4, at.y + at.out[1] * 2.4];
      let y = a[1] + 3;
      if (drv) {   // stay clear of any wing or garage between the door and the driveway
        y = Math.max(y, drv.y1 + 4);
        for (let i = 0; i <= 8; i++) { const x = a[0] + (drv.x(y) - a[0]) * i / 8; for (const P of [HP, GP]) { const low = frontAt(P, x); if (low !== null) y = Math.max(y, low + 4); } }
      }
      if (f.fwalk === 'drive' && drv && y < yf - 2) {
        const cx = drv.x(y), s = cx > a[0] ? -1 : 1;
        if (Math.abs(cx - a[0]) > drv.half + 1) add({ id: id('walk'), type: 'path', pts: page([a, [a[0], y], [cx + s * (drv.half - 0.2), y]]), width: 4, finish: 'concrete', nm: 'Front walk', ex: true });
      } else if (G.strip === undefined) {
        const x = clamp(a[0], G.front[0] + 3, G.front[1] - 3), end = (frontAt(LP, x) ?? yf) + (site.walk ? 1 : 0), P = Math.abs(x - a[0]) > 0.3 ? [a, [a[0], (a[1] + end) / 2], [x, (a[1] + end) / 2], [x, end]] : [a, [a[0], end]];
        add({ id: id('walk'), type: 'path', pts: page(P), width: 4, finish: 'concrete', nm: 'Front walk', ex: true });
      }
    }
    place.drv = drv;
    add(house); if (garage) add(garage);
    /* does it fit? */
    const out = (P) => P.some((q) => polyDist(q, LP) > 0.05), clash = G.own ? false : out(HP) || (GP && out(GP));
    if (clash) notes.push(`The ${out(HP) ? 'house' : 'garage'} crosses the property line. Make it smaller, or change where it sits.`);
    /* clear distances to the property line, each way */
    if (!G.own) {
      const U = HP.concat(GP || []), probe = (dir) => {
        let q = U[0]; for (const p of U) if (p[0] * dir[0] + p[1] * dir[1] > q[0] * dir[0] + q[1] * dir[1] + 0.01) q = p;
        const tie = U.filter((p) => Math.abs((p[0] - q[0]) * dir[0] + (p[1] - q[1]) * dir[1]) < 0.02);
        const a = [tie.reduce((s, p) => s + p[0], 0) / tie.length, tie.reduce((s, p) => s + p[1], 0) / tie.length];
        let t = Infinity;
        for (let i = 0; i < LP.length; i++) { const p = LP[i], r = LP[(i + 1) % LP.length], ex = r[0] - p[0], ey = r[1] - p[1], det = dir[0] * -ey + dir[1] * ex; if (Math.abs(det) < 1e-9) continue; const u = ((p[0] - a[0]) * -ey + (p[1] - a[1]) * ex) / det, v = (dir[0] * (p[1] - a[1]) - dir[1] * (p[0] - a[0])) / det; if (u > 0 && v >= -1e-6 && v <= 1 + 1e-6 && u < t) t = u; }
        return Number.isFinite(t) && inPoly(a, LP) ? { a, b: [a[0] + dir[0] * t, a[1] + dir[1] * t], len: t } : null;
      };
      for (const dir of [[0, 1], [0, -1], [-1, 0], [1, 0]]) { const p = probe(dir); if (p && p.len > 1.5) dims.push({ a: turn(p.a), b: turn(p.b), len: p.len }); }
      const tight = dims.filter((d) => d.len < 5).length;
      if (!clash && tight) notes.push('Less than 5 ft to the property line. Many towns ask for more: check the local setback rules.');
    }
  } else if (f.hk === 'own') notes.push('After you create the project, click each corner of the house on the plan.');
  if (G.own) notes.unshift('After you create the project, click each corner of the property line on the plan.');
  if (f.fence && !G.own) {
    const fs = FENCE_STYLES[f.fstyle] ? f.fstyle : 'privacy', fence = (pts, k) => add({ id: id('fence' + k), type: 'fence', pts, style: fs, height: FENCE_HEIGHT[fs] });
    const PP = site.lotPts || [[0, 0], [site.w, 0], [site.w, site.h], [0, site.h]];
    if (f.fence === 'back' && place) {
      /* the back yard: from the house to the side line, around the back, and in to the house again */
      const U = place.HP.concat(f.garage === 'left' || f.garage === 'right' ? place.GP : []), l = U.reduce((a, q) => (q[0] < a[0] - 0.01 || (Math.abs(q[0] - a[0]) <= 0.01 && q[1] < a[1]) ? q : a)), r = U.reduce((a, q) => (q[0] > a[0] + 0.01 || (Math.abs(q[0] - a[0]) <= 0.01 && q[1] < a[1]) ? q : a)), dy = Math.min(6, (Math.max(...U.map((q) => q[1])) - Math.min(l[1], r[1])) * 0.25);
      const hit = (q, d) => { let bt = Infinity, bi = -1, bp = null; LP.forEach((a, i) => { const b = LP[(i + 1) % LP.length]; if ((a[1] > q[1]) === (b[1] > q[1])) return; const x = a[0] + (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]), t = (x - q[0]) * d; if (t > -0.3 && t < bt) { bt = t; bi = i; bp = [x, q[1]]; } }); return bi < 0 ? null : { i: bi, p: bp }; };
      const ql = [l[0], l[1] + dy], qr = [r[0], r[1] + dy], A = hit(ql, -1), B = hit(qr, 1);
      const gate = (x, y, w) => { const q = turn([x, y]); add({ id: id('gate' + w), type: 'gate', x: r1(q[0]), y: r1(q[1]), w, h: 2, style: fs, leaves: w > 6 ? 2 : 1, rot: sideways ? 90 : 0 }); };
      if (A && B) {
        const dv = place.drv && (f.garage === 'bl' || f.garage === 'br') ? place.drv : null, sides = [[A.p, ql], [qr, B.p]].map(([p, q]) => ({ x1: p[0], x2: q[0], y: q[1], len: q[0] - p[0] })), cut = dv && sides.find((e) => e.y > dv.y1 && dv.x(e.y) > e.x1 && dv.x(e.y) < e.x2);
        const run = [ql, A.p]; for (let i = (A.i + 1) % LP.length, g = 0; g < LP.length; g++, i = (i + 1) % LP.length) { run.push(LP[i]); if (i === B.i) break; } run.push(B.p, qr); fence(page(run.filter((p, i) => !i || dist(p, run[i - 1]) > 0.3)), '');
        if (cut) gate(clamp(dv.x(cut.y), cut.x1 + dv.half, cut.x2 - dv.half), cut.y, clamp(dv.half * 2, 8, Math.min(24, cut.len)));
        const by = sides.filter((e) => e !== cut && e.len >= 5).sort((a, b) => b.len - a.len)[0];
        if (by) gate((by.x1 + by.x2) / 2, by.y, 4);
      } else notes.push('The back-yard fence doesn’t fit around this house. Draw it with the Fence tool.');
    } else lotRuns(site, PP).forEach((run, i) => fence(run.map(R1), i || ''));
  }
  st.items = items;
  const jobs = [];
  if (G.own) jobs.push('lot');
  if (f.hk === 'own') jobs.push('house');
  return { st, notes, dims, facts, place, jobs };
}

/* ------------------------------------------------------------------ the setup screen */
const ME_KEY = 'scottDesign.me';
/* your own details for the title block, kept in this browser so they are typed only once */
function readMe() { try { const m = JSON.parse(localStorage.getItem(ME_KEY) || '{}') || {}; return { company: String(m.company || '').slice(0, 80), contact: String(m.contact || '').slice(0, 80), designer: String(m.designer || '').slice(0, 80) }; } catch (e) { return { company: '', contact: '', designer: '' }; } }
function writeMe(m) { try { localStorage.setItem(ME_KEY, JSON.stringify(m)); } catch (e) { /* fine without */ } }
let pj = null;                     // the choices on the setup screen while it is open
let jobs = [];                     // what is left to draw by hand in a new project: 'lot', 'house'
const PJ_STEPS = [['project', 'Project'], ['lot', 'Lot'], ['house', 'House'], ['yard', 'Yard']];
function shapeTile(P, extra) {
  const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x1 = Math.min(...xs), y1 = Math.min(...ys), w = Math.max(...xs) - x1, h = Math.max(...ys) - y1, k = 34 / Math.max(w, h * 1.1);
  return `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="${ptsD(P.map((q) => [24 + (q[0] - x1 - w / 2) * k, 19 + (q[1] - y1 - h / 2) * k]))}Z"/>${extra || ''}</svg>`;
}
const drawTile = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M9 30 14 9 33 6 40 27 24 33Z" stroke-dasharray="3 2.4" fill="none"/><circle cx="9" cy="30" r="2.2"/><circle cx="14" cy="9" r="2.2"/><circle cx="33" cy="6" r="2.2"/><circle cx="40" cy="27" r="2.2"/><circle cx="24" cy="33" r="2.2"/></svg>';
function lotTile(k) {
  if (k === 'own') return drawTile;
  const G = LOTS[k].make(lotPlan({ k }));
  return shapeTile(G.pts || [[0, 0], [G.w, 0], [G.w, G.h], [0, G.h]], k === 'corner' ? '<path class="st" d="M5 38.5H43.5V2"/>' : k === 'cul' ? '<path class="st" d="M14 39a11 11 0 0 1 20 0"/>' : '<path class="st" d="M6 38.5H42"/>');
}
const houseTile = (k) => (k === 'own' ? drawTile : k === 'none' ? '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M10 8h28v24H10z" fill="none" stroke-dasharray="3 2.4"/><path d="M14 28 34 12" fill="none"/></svg>' : shapeTile(houseOutline(housePlan({ k }))));
const tiles = (what, keys, cur, name, draw) => `<div class="tiles" role="group" aria-label="${what}">${keys.map((k) => `<button type="button" class="tile" data-tile="${k}" aria-pressed="${k === cur}">${draw(k)}<span>${name(k)}</span></button>`).join('')}</div>`;
const pjSel = (key, o, cur) => `<select data-pj="${key}">${Object.entries(o).map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const sizeFields = (shape, p, attr) => shape.f.map(([k, l, , lo, hi]) => fld(`${l} (ft)`, `<input type="number" ${attr}="${k}" min="${lo}" max="${hi}" step="1" value="${n(p[k])}">`)).join('') + (shape.pick ? fld(shape.pick[1], `<select ${attr}="${shape.pick[0]}">${Object.entries(shape.pick[2]).map(([k, l]) => `<option value="${k}" ${p[shape.pick[0]] === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`) : '');
function pjPane(step) {
  const f = pj;
  if (step === 'project') {
    return (f.own ? fld('What are you designing?', pjSel('kind', Object.fromEntries(Object.entries(BRIEFS).map(([k, b]) => [k, b.name])), f.kind)) + `<p class="muted" id="pjKindNote" style="margin:-4px 0 8px">${BRIEFS[f.kind].note}</p>` : '') +
      `<div class="row2">${fld('Project name', `<input data-pj="name" value="${esc(f.name)}" maxlength="60" placeholder="${f.own ? 'My yard' : 'e.g. Garcia front yard'}" autofocus>`)}${fld(f.own ? 'Owner' : 'Client', `<input data-pj="client" value="${esc(f.client)}" maxlength="60" placeholder="${f.own ? 'Optional' : 'e.g. Maria Garcia'}">`)}</div>` +
      fld('Site address', `<input data-pj="address" value="${esc(f.address)}" maxlength="80" placeholder="Optional">`) +
      (f.own ? '' : `<div class="fieldlabel pjh">Your details, for the title block</div><div class="row2">${fld('Company', `<input data-pj="company" value="${esc(f.company)}" maxlength="80" placeholder="Optional">`)}${fld('Designer', `<input data-pj="designer" value="${esc(f.designer)}" maxlength="80" placeholder="Your name">`)}</div>${fld('Phone or email', `<input data-pj="contact" value="${esc(f.contact)}" maxlength="80" placeholder="Optional">`)}<p class="muted">These are kept in this browser for your next project, and nowhere else.</p>`);
  }
  if (step === 'lot') {
    const L = LOTS[f.lot.k];
    return tiles('Lot shape', Object.keys(LOTS), f.lot.k, (k) => LOTS[k].name, lotTile) + (L.note ? `<p class="muted pjnote">${L.note}</p>` : '') +
      `<div class="row2">${sizeFields(L, f.lot, 'data-lot')}</div>` +
      `<div class="fieldlabel pjh">Street</div><div class="row2">${fld('Street is at the', pjSel('street', { bottom: 'Bottom of the page', top: 'Top of the page', left: 'Left side of the page', right: 'Right side of the page', none: 'No street' }, f.street))}${fld('Street name', `<input data-pj="streetName" value="${esc(f.streetName)}" maxlength="40" placeholder="Optional">`)}${f.lot.k === 'corner' ? fld('Second street name', `<input data-pj="streetName2" value="${esc(f.streetName2)}" maxlength="40" placeholder="Optional">`) : ''}</div>` +
      `<label class="check"><input type="checkbox" data-pj="walk" ${f.walk ? 'checked' : ''}> Public sidewalk along the street</label>` +
      `<div class="fieldlabel pjh">North</div><div class="northrow"><span class="muted">North points</span><input id="pjNorth" data-pj="north" type="number" min="0" max="359" step="1" value="${toNorthDeg(f.north)}" aria-label="North angle in degrees"><span class="muted">° clockwise from the top of the page</span>${northControl('pj', toNorthDeg(f.north))}</div>`;
  }
  if (step === 'house') {
    const H = HOUSES[f.hk];
    return tiles('House shape', [...Object.keys(HOUSES), 'own', 'none'], f.hk, (k) => (k === 'own' ? 'Draw my own' : k === 'none' ? 'No house yet' : HOUSES[k].name), houseTile) + (!H ? `<p class="muted pjnote">${f.hk === 'own' ? 'Click each corner on the plan after you create the project. Any outline works, at any angle.' : 'Add one later from the library: Build → Houses and garages.'}</p>` :
      `<div class="row3">${sizeFields(H, f.house, 'data-house')}</div>
      <div class="row3">${fld('Roof', pjSel('roof', ROOF_KINDS, f.roof))}${fld('Roof color', pjSel('rcol', Object.fromEntries(Object.entries(ROOF_COLORS).map(([k, v]) => [k, v[0]])), f.rcol))}${fld('Stories', pjSel('floors', { 1: '1', 2: '2', 3: '3' }, f.floors))}</div>
      <div class="fieldlabel pjh">Garage</div><div class="row2">${fld('Where', pjSel('garage', GARAGES, f.garage))}${f.garage === 'none' ? '' : fld('Size', pjSel('cars', { 1: 'One car, 14 × 22 ft', 2: 'Two cars, 24 × 24 ft', 3: 'Three cars, 36 × 24 ft', own: 'My own size…' }, f.cars))}</div>
      ${f.garage === 'none' || f.cars !== 'own' ? '' : `<div class="row2">${fld('Garage width (ft)', `<input type="number" data-pj="gw" min="8" max="120" value="${n(f.gw)}">`)}${fld('Garage depth (ft)', `<input type="number" data-pj="gd" min="8" max="120" value="${n(f.gd)}">`)}</div>`}
      <div class="fieldlabel pjh">Where it sits</div><div class="row3">${fld('Front setback (ft)', `<input type="number" data-pj="setback" min="0" max="1900" value="${f.setback ?? ''}" placeholder="auto">`)}${fld('From left line (ft)', `<input type="number" data-pj="side" min="0" max="1900" value="${f.side ?? ''}" placeholder="centered">`)}${fld('Turn (°)', `<input type="number" data-pj="rot" min="-180" max="180" step="5" value="${n(f.rot)}">`)}</div>
      <p class="muted">Leave the first two blank and the house is centered where the lot is wide enough. You can also drag it on the plan.</p>`);
  }
  const has = HOUSES[f.hk] && f.lot.k !== 'own', gar = has && f.garage !== 'none';
  return `<div class="fieldlabel" style="margin-bottom:6px">Starter layout</div>${pjHand() ? '<p class="muted" style="margin-bottom:10px">Draw the lot or the house first. Then add one from Arrange → Starter layout.</p>' : starterPicks(pjLayouts(), f.pick.style, pjNo(), [])}
    <div class="pjh"></div>${fld('Yard background', bgPicker('data-pj="bg"', '', f.bg))}
    <label class="check" id="pjOld"${f.bg ? '' : ' hidden'}><input type="checkbox" data-pj="bgold" ${f.bgold ? 'checked' : ''}> Already on the site (leave it out of the schedule and the cost)</label>
    ${gar ? `<label class="check"><input type="checkbox" data-pj="drive" ${f.drive ? 'checked' : ''}> Driveway from the garage to the street</label>` : ''}
    <div class="row2" style="margin-top:6px">${has ? fld('Front walk', pjSel('fwalk', Object.assign(gar && f.drive ? { drive: 'To the driveway' } : {}, { street: 'To the street', '': 'None' }), f.fwalk === 'drive' && !(gar && f.drive) ? 'street' : f.fwalk)) : ''}${fld('Fence', pjSel('fence', Object.assign({ '': 'None' }, has ? { back: 'Around the back yard' } : {}, { all: 'All sides but the street' }), f.fence))}${f.fence ? fld('Fence style', pjSel('fstyle', Object.fromEntries(Object.entries(FENCE_STYLES).map(([k, z]) => [k, z.replace(' fence', '')])), f.fstyle)) : ''}</div>
    <div class="fieldlabel pjh">Photo or survey to trace</div><div class="field"><input id="pjFile" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Photo or survey to trace" style="height:auto;padding:5px">${f.file ? `<span class="muted">${esc(f.file.name)} is ready to use.</span>` : ''}</div><p class="muted">Optional: a map screenshot or a scan of the property survey, laid under the plan. You set its scale right after the project opens.</p>`;
}
/* starter layouts on the last step: not while the lot or the house is still to be drawn by hand; two of them need a house */
const pjHand = () => pj.lot.k === 'own' || pj.hk === 'own';
const pjNo = () => (HOUSES[pj.hk] ? [] : ['front', 'patio']);
const pjLayouts = () => (pjHand() ? [] : pj.pick.on.filter((k) => !pjNo().includes(k)));
/* opt: { own } the same setup for a yard of your own; { edit } change the lot of the open design */
function showProject(opt) {
  const o = opt || {}, me = readMe(), s0 = o.edit ? state.site : null, turf = PLANT_BY_ID[curSp.lawnShape] ? curSp.lawnShape : T.lawnShape.d.sp;
  if (o.edit && isScott()) return;
  const known = s0 && s0.lotk && s0.lotk.k !== 'own' && lotFits(s0) ? lotPlan(s0.lotk) : null, side = s0 && (s0.street === 'left' || s0.street === 'right');
  pj = Object.assign({ own: !!o.own, edit: !!o.edit, step: o.edit ? 1 : 0, kind: 'home', name: '', client: '', address: '', company: me.company, contact: me.contact, designer: state.meta.name || me.designer,
    lot: known || lotPlan(s0 ? { k: 'rect', w: side ? s0.h : s0.w, d: side ? s0.w : s0.h } : null), street: s0 ? s0.street : 'bottom', streetName: s0 ? s0.streetName || '' : '', streetName2: s0 ? s0.streetName2 || '' : '', walk: s0 ? !!s0.walk : true, north: s0 ? s0.north : 0,
    hk: s0 ? 'none' : 'rect', house: housePlan(null), roof: 'hip', rcol: 'tan', floors: 1, garage: 'right', cars: 2, gw: 24, gd: 24, drive: true, fwalk: 'drive', setback: null, side: null, rot: 0, bg: s0 ? '' : 'sp:' + turf, bgold: !o.own, fence: '', fstyle: 'privacy', pick: { on: [], style: 'classic' }, ids: uid() + '-', file: null, typed: { lot: {}, house: {} } }, o.fields || {});
  if (o.fields && o.fields.lot) pj.typed.lot = { w: pj.lot.w, d: pj.lot.d };
  const steps = PJ_STEPS.map(([, l], i) => `<button type="button" role="tab" data-step="${i}" aria-selected="false">${i + 1}<span> ${l}</span></button>`).join('');
  openDialog(`<div class="proj"><div class="projmain"><h3 id="pjTitle">${o.edit ? 'Lot shape and size' : o.own ? 'New yard or garden' : 'New professional project'}</h3>
      ${o.edit ? '<p class="muted">Everything you placed stays where it is. Only the property line and the street change.</p>' : `<div class="pjtabs" role="tablist" aria-label="Steps">${steps}</div>`}
      <div class="pjpane" id="pjPane"></div>
      <div class="pjnav">${o.edit ? '<button type="button" class="btn gold" id="pjSaveLot">Save lot</button>' : '<button type="button" class="btn" id="pjBack">Back</button><button type="button" class="btn" id="pjCreate">Create project</button><button type="button" class="btn gold" id="pjNext">Next</button>'}<button type="button" class="btn dark" data-close>Cancel</button></div></div>
    <div class="projview"><div class="pjsheet" id="pjSheet" role="img" aria-label="Preview of the plan"></div><p class="pjfacts" id="pjFacts"></p><ul class="pjnotes" id="pjNotes" aria-live="polite"></ul></div></div>`);
  dlg.classList.add('wide');
  const D = $('dlgBody');
  D.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => pjStep(+b.dataset.step)));
  if ($('pjNext')) { $('pjNext').addEventListener('click', () => (pj.step < 3 ? pjStep(pj.step + 1) : pjCreate())); $('pjBack').addEventListener('click', () => pjStep(pj.step - 1)); $('pjCreate').addEventListener('click', pjCreate); }
  if ($('pjSaveLot')) $('pjSaveLot').addEventListener('click', pjSaveLot);
  const pane = $('pjPane');
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tile]');
    if (!b) { if (starterPicked(e, pj.pick)) pjDraw(); return; }
    const k = b.dataset.tile;
    if (pj.step === 1) { if (k !== pj.lot.k) pj.lot = lotPlan(Object.assign({ k }, pj.typed.lot)); awayFromCorner(); } else { if (k !== pj.house.k && HOUSES[k]) pj.house = housePlan(Object.assign({ k }, pj.typed.house)); pj.hk = k; }
    pj.setback = null; pj.side = null;
    pjStep(pj.step, `[data-tile="${k}"]`);
  });
  pane.addEventListener('input', pjInput);
  pane.addEventListener('change', pjInput);
  pane.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.starter) { e.preventDefault(); e.target.click(); return; } if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file' && !pj.edit) { e.preventDefault(); e.target.blur(); if (pj.step < 3) pjStep(pj.step + 1); else pjCreate(); } });
  pjStep(pj.step);
}
/* on a corner lot the garage goes on the side away from the second street, unless you chose its side yourself */
function awayFromCorner() { if (pj.lot.k === 'corner' && !pj.typed.garage && (pj.garage === 'left' || pj.garage === 'right')) pj.garage = pj.lot.side === 'l' ? 'right' : 'left'; }
/* does the property line still match the shape it was made from? */
function lotFits(site) {
  const lp = lotPlan(site.lotk), G = LOTS[lp.k].make(lp), t = (TURN[site.street] || TURN.bottom)(G.w, G.h), P = (G.pts || [[0, 0], [G.w, 0], [G.w, G.h], [0, G.h]]).map(t), Q = site.lotPts || [[0, 0], [site.w, 0], [site.w, site.h], [0, site.h]];
  return P.length === Q.length && P.every((p) => Q.some((q) => dist(p, q) < 0.2));
}
function pjStep(i, focus) {
  pj.step = clamp(i, 0, 3);
  const D = $('dlgBody'), key = PJ_STEPS[pj.step][0];
  $('pjPane').innerHTML = pjPane(key);
  $('pjPane').scrollTop = 0;
  D.querySelectorAll('[data-step]').forEach((b) => b.setAttribute('aria-selected', +b.dataset.step === pj.step));
  if ($('pjNext')) {
    const last = pj.step === 3;
    $('pjNext').textContent = last ? 'Create project' : 'Next: ' + PJ_STEPS[pj.step + 1][1].toLowerCase();
    $('pjBack').hidden = pj.step === 0; $('pjCreate').hidden = last;
  }
  if ($('pjFile')) $('pjFile').addEventListener('change', (e) => { pj.file = (e.target.files && e.target.files[0]) || null; });
  const el = focus && $('pjPane').querySelector(focus);
  if (el) el.focus();
  pjDraw();
}
let pjTimer = 0;
function pjInput(e) {
  if (e.target.dataset.starter) { if (starterPicked(e, pj.pick)) { clearTimeout(pjTimer); pjTimer = setTimeout(pjDraw, 0); } return; }
  const el = e.target, k = el.dataset.pj, v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.dataset.lot !== undefined || el.dataset.house !== undefined) {
    const lotSide = el.dataset.lot !== undefined, key = el.dataset.lot || el.dataset.house, was = lotSide ? pj.lot : pj.house;
    if (el.tagName !== 'SELECT' && !(parseFloat(v) >= +el.min)) return;               // still typing
    const raw = Object.assign({}, was, { [key]: v });
    if (key === 'w' || key === 'd') pj.typed[lotSide ? 'lot' : 'house'][key] = v;
    if (lotSide) { pj.lot = lotPlan(raw); if (key === 'side') awayFromCorner(); } else pj.house = housePlan(raw);
    if (e.type === 'change') $('pjPane').querySelectorAll(lotSide ? '[data-lot]' : '[data-house]').forEach((q) => { const nv = (lotSide ? pj.lot : pj.house)[q.dataset.lot || q.dataset.house]; if (nv !== undefined && String(nv) !== q.value) q.value = nv; });
  } else if (k) {
    if (el.type === 'number' && k !== 'north') { const num = v === '' ? null : parseFloat(v); if (num !== null && !Number.isFinite(num)) return; pj[k] = k === 'setback' || k === 'side' ? num : num ?? 0; } else pj[k] = v;
    if (e.type === 'change' && ['garage', 'cars', 'fence', 'drive', 'kind'].includes(k)) {
      if (k === 'garage') pj.typed.garage = true;
      if (k === 'cars' && CARS[v]) [pj.gw, pj.gd] = CARS[v];
      if (k === 'kind' && BRIEFS[v]) { if (BRIEFS[v].site && !pj.name.trim()) pj.name = BRIEFS[v].site; pj.hk = v === 'home' ? pj.hk === 'none' ? 'rect' : pj.hk : 'none'; }
      pjStep(pj.step, `[data-pj="${k}"]`); return;
    }
  } else return;
  if (k === 'bg') $('pjOld').hidden = !v;
  clearTimeout(pjTimer); pjTimer = setTimeout(pjDraw, el.type === 'number' || el.type === 'text' ? (pjLayouts().length ? 250 : 90) : 0);
}
/* the preview is the real plan, drawn small, with its sizes written on it */
function pjDraw() {
  clearTimeout(pjTimer);
  const box = $('pjSheet');
  if (!box || !pj) return;
  const B = buildProject(pj, true), keep = state, on = pjLayouts(), added = on.length ? applyStarters(B.st, on, { style: pj.pick.style, ids: pj.ids + 's' }) : { items: [], notes: [] }, { F, svg: s } = planSmall(B.st);
  let sides = [];
  state = B.st;
  try {
    const P = lotPoly(), st = streetSides(state.site, P);
    sides = lotSides(P);
    for (const e of sides) e.st = st[P.findIndex((q) => dist(q, e.a) < 0.01)];
  } finally { state = keep; }
  /* the words first: the notes under the picture take some of its room */
  const own = LOTS[pj.lot.k] === LOTS.own, A = B.facts, big = A.lot >= 4000 ? ` (${(A.lot / 43560).toFixed(2)} acre)` : '', num = (v) => Math.round(v).toLocaleString('en-US');
  $('pjFacts').innerHTML = own ? `About ${num(pj.lot.w)} × ${num(pj.lot.d)} ft to start with` : `Lot ${num(A.lot)} sq ft${big}` + (A.house ? ` · House ${num(A.house)} sq ft${A.garage ? ` · Garage ${num(A.garage)}` : ''} · Covers ${Math.round((A.house + A.garage) / A.lot * 100)}% of the lot` : '');
  $('pjNotes').innerHTML = B.notes.concat(added.notes.map((q) => q.t)).map((t) => `<li>${esc(t)}</li>`).join('');
  if ($('stNote')) $('stNote').textContent = (on.length ? 'Real plants, beds and paving, fitted to this yard. You can change all of it later.' : 'Optional. Pick one or more, or start with an empty yard.') + (pjNo().length ? ' Front yard and patio garden need a house: pick one in step 3.' : '');
  const W = box.clientWidth || 400, H = box.clientHeight || 400, k = Math.min((W - 34) / F.w, (H - 34) / F.h), fs = 11.5 / k, vw = W / k, vh = H / k;
  const tag = (x, y, t, ang, col) => { let a = ang * 180 / Math.PI; if (a > 90.5) a -= 180; if (a < -89.5) a += 180; return `<text x="${n(x)}" y="${n(y)}" transform="rotate(${n(a)} ${n(x)} ${n(y)})" text-anchor="middle" dominant-baseline="central" font-family="${FONT}" font-weight="600" font-size="${n(fs)}" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="${n(fs * 0.34)}" stroke-linejoin="round">${t}</text>`; };
  const ft = (v) => `${Math.round(v * 10) / 10}′`;
  let d = '';
  const inWay = B.dims.map((m) => [m.a, m.b]).concat(B.st.items.filter((i) => i.type === 'path').flatMap((i) => i.pts.slice(1).map((q, j) => [i.pts[j], q]))), drive = B.st.items.find((i) => i.type === 'paveShape');
  const spot = (e) => {
    const at = (t) => [e.a[0] + (e.b[0] - e.a[0]) * t - e.out[0] * fs * 0.85, e.a[1] + (e.b[1] - e.a[1]) * t - e.out[1] * fs * 0.85];
    if (e.r) return [e.mid[0] - e.out[0] * fs * 0.85, e.mid[1] - e.out[1] * fs * 0.85];
    return at([0.5, 0.35, 0.65, 0.22, 0.78].find((t) => { const q = at(t); return inWay.every(([p, r]) => segDist(q, p, r) * k > 24) && !(drive && (inPoly(q, drive.pts) || polyDist(q, drive.pts) * k < 18)); }) || 0.5);
  };
  if (!own) for (const e of sides) if (e.len * k > 30) d += tag(...(e.st ? spot(e) : [e.mid[0] + e.out[0] * fs * 0.85, e.mid[1] + e.out[1] * fs * 0.85]), e.r ? `R ${Math.round(e.r)}′` : ft(e.len), e.ang, '#1B2A20');
  if (!added.items.length || pj.step === 1 || pj.step === 2) for (const m of B.dims) {   // the distances would run across the beds
    const len = dist(m.a, m.b), ux = (m.b[0] - m.a[0]) / len, uy = (m.b[1] - m.a[1]) / len, t = 4 / k;
    d += `<path d="M${n(m.a[0])},${n(m.a[1])}L${n(m.b[0])},${n(m.b[1])}M${n(m.a[0] - uy * t)},${n(m.a[1] + ux * t)}L${n(m.a[0] + uy * t)},${n(m.a[1] - ux * t)}M${n(m.b[0] - uy * t)},${n(m.b[1] + ux * t)}L${n(m.b[0] + uy * t)},${n(m.b[1] - ux * t)}" stroke="#14406E" stroke-width="${n(1.3 / k)}" fill="none"/>`;
    if (len * k > 15) d += tag((m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2, ft(len), len * k > 34 ? Math.atan2(uy, ux) : 0, '#14406E');
  }
  box.innerHTML = `<svg viewBox="${n(F.x + F.w / 2 - vw / 2)} ${n(F.y + F.h / 2 - vh / 2)} ${n(vw)} ${n(vh)}">${s}${d}</svg>`;
  if (B.place) for (const [key, v] of [['setback', B.place.set], ['side', B.place.side]]) { const el = $('pjPane').querySelector(`[data-pj="${key}"]`); if (el) el.placeholder = `${n(v)} (auto)`; }
}
function pjCreate() {
  const f = pj, on = pjLayouts();
  const { st, jobs: todo } = buildProject(f);
  st.meta = Object.assign({}, state.meta);
  if (f.designer.trim() && !f.own) st.meta.name = f.designer.trim();
  if (!f.own) { st.title = {}; for (const k of ['address', 'company', 'contact']) if (f[k].trim()) st.title[k] = f[k].trim(); writeMe({ company: f.company.trim(), contact: f.contact.trim(), designer: f.designer.trim() }); st.meta.section = ''; } else if (f.address.trim()) st.title = { address: f.address.trim() };
  st.wants = f.own ? BRIEFS[f.kind].wants.map((t) => ({ t, d: false })) : [];
  st.customPlants = clone(state.customPlants || []);
  jobs = todo;
  closeDialog(); switchTo(st, `New project: ${st.site.name}`);
  /* the layout is a step of its own in the history: undo leaves the empty yard */
  const added = on.length ? applyStarters(state, on, { style: f.pick.style, ids: f.ids + 's' }) : null;
  if (added && added.items.length) { renderPlan(); renderProps(); commit('Starter layout: ' + starterNames(added.done)); }
  if (f.file) loadImageFile(f.file); else nextJob();
  if (added && added.items.length && !f.file) toast('Layout added. Click anything to change it.');
  else if (!todo.length && !f.file && st.items.some((i) => i.type === 'building')) toast('Ready to design. Drag the house to move it, or select it to change its size, roof and doors.');
}
function pjSaveLot() {
  const { st } = buildProject(Object.assign({}, pj, { hk: 'none', bg: '', fence: '' })), was = state.site, now = st.site;
  const next = Object.assign({}, was, now, { name: was.name, client: was.client });
  for (const k of ['lotPts', 'street2', 'streetName2', 'walk', 'cul']) if (now[k] === undefined) delete next[k];
  if (!was.pro) delete next.pro;
  state.site = next; closeDialog(); baseKey = ''; renderPlan(); fit(); commit('Change the lot');
  if (now.lotk.k === 'own') drawLot(); else toast('Lot changed. Everything you placed stayed where it was.');
}
/* the parts of a new project that are drawn by hand, one after the other */
function nextJob() {
  const j = jobs[0];
  if (!j) return;
  if (sel.length) select(null);
  if (j === 'lot') { setTool('lotline'); toast('Click each corner of the property line. Click the first corner again to finish.'); }
  if (j === 'house') { delete toolPreset.building; setTool('building'); toast('Now click each corner of the house. Click the first corner again to finish.'); }
}
function drawLot() {
  if (isScott()) { toast('The Scott lab lot is fixed. Use New to start a project with a lot of your own.'); return; }
  closeDialog(); if (sel.length) select(null);
  setTool('lotline');
}
/* the property line was drawn corner by corner */
function setLotLine(pts) {
  const st = state.site;
  st.lotPts = pts.map((p) => [r1(p[0]), r1(p[1])]);
  if (signedArea(st.lotPts) < 0) st.lotPts.reverse();
  delete st.cul; delete st.lotk;
  syncLotSize();
  if (jobs[0] === 'lot') jobs.shift();
  setTool('select'); baseKey = ''; renderPlan(); renderProps(); fit(); commit('Draw property line');
  toast(`Property line drawn: ${Math.round(area2(st.lotPts)).toLocaleString('en-US')} sq ft`);
  if (jobs.length) nextJob();
}
/* a drawn building: the first one of a hand-drawn project is the house */
function buildingDrawn(it) {
  if (signedArea(it.pts) < 0) it.pts.reverse();
  if (jobs[0] === 'house') { jobs.shift(); it.label = 'HOUSE'; }
}
/* a ready-made building from the library, set down with its middle at p */
function placeBuilding(p) {
  const pre = toolPreset.building || {}, plan = housePlan(pre.plan), Q = houseOutline(plan), cx = plan.w / 2, cy = plan.d / 2, at = view.snap ? [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2] : p;
  const it = Object.assign({ id: uid(), type: 'building', pts: Q.map((q) => [r1(at[0] + q[0] - cx), r1(at[1] + q[1] - cy)]), smooth: false, plan }, clone(pre.more || {}));
  if (!it.doors) it.doors = [{ k: 'door', e: mainWall(Q, true), t: 0.5, w: 3 }];
  addItem(it); sel = [it.id];
  delete toolPreset.building;
  setTool('select'); renderProps(); renderPlan(); commit('Place ' + (it.label || 'building').toLowerCase()); showTab('pProps');
}

/* ------------------------------------------------------------------ Properties for a building */
function buildingProps(it, dis) {
  const known = planOf(it), P = known && known.p;
  let h = P ? fld('Outline', `<select data-bf="k" aria-label="House shape"${dis}>${Object.entries(HOUSES).map(([k, H]) => `<option value="${k}" ${P.k === k ? 'selected' : ''}>${H.name}</option>`).join('')}</select>`) + `<div class="row2">${sizeFields(HOUSES[P.k], P, `${dis} data-bs`)}</div>` : '';
  const pick = (key, label, o, cur) => fld(label, `<select data-bf="${key}" aria-label="${label}"${dis}>${Object.entries(o).map(([k, l]) => `<option value="${k}" ${String(cur) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
  h += `<div class="row2">${pick('roof', 'Roof', ROOF_KINDS, it.roof || 'hip')}${pick('floors', 'Stories', { 1: '1', 2: '2', 3: '3' }, it.floors || 1)}</div>` + pick('rcol', 'Roof color', Object.fromEntries(Object.entries(ROOF_COLORS).map(([k, l]) => [k, l[0]])), it.rcol || 'tan');
  h += `<div class="fieldlabel" style="margin-bottom:4px">Doors</div>` + (it.doors || []).map((d, i) => `<div class="mixrow"><select data-door="${i}" aria-label="Door ${i + 1}"${dis}>${Object.entries(DOOR_KINDS).map(([k, l]) => `<option value="${k}" ${d.k === k ? 'selected' : ''}>${l[0]}</option>`).join('')}</select><input type="number" data-doorw="${i}" min="2" max="40" step="0.5" value="${n(d.w)}" aria-label="Width of door ${i + 1} in feet"${dis}><span class="muted">ft</span><button type="button" class="iconbtn" data-doordel="${i}" aria-label="Remove door ${i + 1}"${dis}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`).join('') +
    `<div class="btnrow" style="margin:4px 0 8px"><button type="button" class="btn" data-dooradd="door"${dis}>+ Door</button><button type="button" class="btn" data-dooradd="slide"${dis}>+ Sliding</button><button type="button" class="btn" data-dooradd="garage"${dis}>+ Garage</button></div><p class="muted" style="margin-bottom:8px">Drag a gold dot on the plan to move a door along the walls.</p>`;
  h += `<div class="row2">${fld('Turn (°)', `<input type="number" data-bturn min="-180" max="180" step="1" value="0" aria-label="Turn the building by degrees"${dis}>`)}<div class="field"><label>&nbsp;</label><button type="button" class="btn" data-bturnby="1" style="height:28px;justify-content:center"${dis}>Turn it</button></div></div>`;
  return h;
}
function turnBuilding(it, deg) {
  if (!deg) return;
  const b = bbox(it), cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  it.pts = it.pts.map((q) => [r1(cx + (q[0] - cx) * c - (q[1] - cy) * s), r1(cy + (q[0] - cx) * s + (q[1] - cy) * c)]);
}
/* moves a door to the spot on the outline nearest to p */
function slideDoor(it, i, p) {
  const d = it.doors[i];
  let bd = Infinity;
  it.pts.forEach((a, e) => { const b = it.pts[(e + 1) % it.pts.length], L2 = dist(a, b) ** 2 || 1, t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2, 0, 1), q = dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); if (q < bd - 1e-6) { bd = q; d.e = e; d.t = Math.round(t * 1000) / 1000; } });
}
/* doors keep their place when a corner is added to a wall or taken away */
function doorsAfterAdd(it, i, t) { for (const d of it.doors || []) { if (d.e > i) d.e++; else if (d.e === i) { if (d.t > t) { d.e++; d.t = (d.t - t) / Math.max(0.01, 1 - t); } else d.t /= Math.max(0.01, t); d.t = clamp(d.t, 0, 1); } } }
function doorsAfterCut(it, i) { const N = it.pts.length; for (const d of it.doors || []) { if (d.e >= i) d.e = (d.e - 1 + N) % N; } }
function buildingEvent(e) {
  const it = single(), el = e.target;
  if (!it || it.type !== 'building' || it.locked) return;
  const done = (label, soon) => { renderItems([it.id]); renderOverlay(); if (soon) commitSoon(label); else { renderPlan(); renderProps(); commit(label); } };
  if (e.type === 'input' && el.dataset.bs !== undefined && el.tagName !== 'SELECT') { if (parseFloat(el.value) >= +el.min && resizeHouse(it, { [el.dataset.bs]: el.value })) done('Resize building', true); return; }
  if (e.type === 'change') {
    if (el.dataset.bs !== undefined) { if (el.tagName === 'SELECT') { if (resizeHouse(it, { [el.dataset.bs]: el.value })) done('Change house shape'); } else { flush(); renderPlan(); renderProps(); } return; }
    const k = el.dataset.bf;
    if (k === 'k') { const was = planOf(it); if (was && resizeHouse(it, { k: el.value, w: was.p.w, d: Math.max(was.p.d, HOUSES[el.value].f[1][2] * 0.8), a: undefined, b: undefined, side: undefined })) { const Q = houseOutline(it.plan); (it.doors || []).forEach((d) => { if (d.k !== 'garage') { d.e = mainWall(Q, d.k === 'door'); d.t = 0.5; } }); done('Change house shape'); } return; }
    if (k === 'roof') { if (el.value === 'hip') delete it.roof; else it.roof = el.value; done('Change roof'); return; }
    if (k === 'rcol') { if (el.value === 'tan') delete it.rcol; else it.rcol = el.value; done('Change roof color'); return; }
    if (k === 'floors') { if (+el.value === 1) delete it.floors; else it.floors = +el.value; done('Change stories'); return; }
    if (el.dataset.door !== undefined && it.doors[+el.dataset.door]) { const d = it.doors[+el.dataset.door]; d.k = el.value; d.w = DOOR_KINDS[d.k][1]; done('Change door'); return; }
    if (el.dataset.doorw !== undefined && it.doors[+el.dataset.doorw]) { const v = parseFloat(el.value); if (Number.isFinite(v)) { it.doors[+el.dataset.doorw].w = clamp(v, 2, 40); done('Change door width'); } }
    return;
  }
  if (e.type === 'click') {
    const b = el.closest('[data-dooradd],[data-doordel],[data-bturnby]');
    if (!b) return;
    if (b.dataset.dooradd) { const k = b.dataset.dooradd, i = k === 'slide' ? 0 : it.pts.reduce((m, p, j) => (dist(p, it.pts[(j + 1) % it.pts.length]) > dist(it.pts[m], it.pts[(m + 1) % it.pts.length]) + 0.5 ? j : m), 0); it.doors = (it.doors || []).concat({ k, e: i, t: it.doors && it.doors.some((d) => d.e === i && Math.abs(d.t - 0.5) < 0.15) ? 0.25 : 0.5, w: DOOR_KINDS[k][1] }); done('Add door'); }
    if (b.dataset.doordel) { it.doors.splice(+b.dataset.doordel, 1); if (!it.doors.length) delete it.doors; done('Remove door'); }
    if (b.dataset.bturnby) { const v = parseFloat($('props').querySelector('[data-bturn]').value); if (Number.isFinite(v) && v) { turnBuilding(it, v); done('Turn building'); } }
  }
}
/* reading a design file: keep only what makes sense */
function cleanBuilding(it, r) {
  if (ROOF_KINDS[r.roof] && r.roof !== 'hip') it.roof = r.roof;
  if (ROOF_COLORS[r.rcol] && r.rcol !== 'tan') it.rcol = r.rcol;
  if (r.floors === 2 || r.floors === 3) it.floors = r.floors;
  if (r.plan && typeof r.plan === 'object' && HOUSES[r.plan.k]) it.plan = housePlan(r.plan);
  if (Array.isArray(r.doors)) { const D = r.doors.slice(0, 20).filter((d) => d && DOOR_KINDS[d.k] && Number.isInteger(d.e) && d.e >= 0 && d.e < it.pts.length).map((d) => ({ k: d.k, e: d.e, t: numOr(d.t, 0, 1, 0.5), w: numOr(d.w, 2, 40, DOOR_KINDS[d.k][1]) })); if (D.length) it.doors = D; }
}
function cleanSite(site, r) {
  if (r.pro === true) site.pro = true;
  if (r.walk === true) site.walk = true;
  if (OUTWARD[r.street2] && OUTWARD[site.street] && Math.abs(OUTWARD[r.street2][0]) !== Math.abs(OUTWARD[site.street][0])) { site.street2 = r.street2; if (typeof r.streetName2 === 'string' && r.streetName2) site.streetName2 = r.streetName2.slice(0, 40); }
  if (r.cul && typeof r.cul === 'object') { try { site.cul = { x: numOr(r.cul.x, -2000, 6000), y: numOr(r.cul.y, -2000, 6000), r: numOr(r.cul.r, 15, 300) }; } catch (e) { /* a plain street instead */ } }
  if (r.lotk && typeof r.lotk === 'object' && LOTS[r.lotk.k]) site.lotk = lotPlan(r.lotk);
}
