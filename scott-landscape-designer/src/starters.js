/* Starter layouts: ready-made front yards, patio gardens, pollinator and kitchen gardens, fitted to the yard at hand.
 * World feet; bundled after project.js and before app.js. A layout is made of ordinary items (beds, shrubs, trees, paving,
 * furniture), so everything it adds can be moved, changed and deleted like the rest of the plan.
 *
 * How it fits any yard: the yard is turned so you look at it from the street (x to the right, y toward the street) and
 * everything already there becomes a thing to stay clear of. Each part of a layout is then either
 *   a region   every spot where a distance rule holds ("within 7 ft of the front wall, off the walk and the drive"), traced
 *              into one outline, or
 *   a place    the best of many candidate spots for a box or a circle of a given size.
 * What does not fit is left out. */

/* ------------------------------------------------------------------ the yard, seen from the street */
const TURN_DEG = { bottom: 0, none: 0, top: 180, left: 90, right: -90 };
/* distance from a spot to a thing on the plan; negative inside it */
function sdTo(o, x, y) {
  if (o.c) return Math.hypot(x - o.c[0], y - o.c[1]) - o.r;
  const A = o.A || o.L, N = A.length, ring = !!o.A;
  let best = Infinity, inside = false;
  for (let i = ring ? 0 : 1, j = ring ? N - 1 : 0; i < N; j = i++) {
    const ax = A[j][0], ay = A[j][1], bx = A[i][0], by = A[i][1], ex = bx - ax, ey = by - ay, px = x - ax, py = y - ay, L = ex * ex + ey * ey;
    let t = L ? (px * ex + py * ey) / L : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - t * ex, qy = py - t * ey, d = qx * qx + qy * qy;
    if (d < best) best = d;
    if (ring && (ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) inside = !inside;
  }
  best = Math.sqrt(best);
  return ring ? (inside ? -best : best) : best - o.r;
}
/* a closed outline with only the points that matter (to a tenth of a foot): distances to it are worked out thousands of times */
function slim(A, tol) {
  if (A.length < 12) return A;
  let m = 0; for (let i = 1; i < A.length; i++) if (dist(A[i], A[0]) > dist(A[m], A[0])) m = i;
  const go = (i, j, out) => { let far = -1, d = tol || 0.1; for (let k = i + 1; k < j; k++) { const e = segDist(A[k], A[i], A[j % A.length]); if (e > d) { d = e; far = k; } } if (far > 0) { go(i, far, out); out.push(A[far]); go(far, j, out); } return out; };
  return [A[0], ...go(0, m, []), A[m], ...go(m, A.length, [])];
}
/* what an item is to a new layout. Lawns, backgrounds, notes, pipes, cables and the bubble diagram are not in the way */
function thingOf(it) {
  const t = T[it.type];
  if (!t || it.gone || it.bg || t.layer === 'diagram' || t.note || t.kind === 'text' || t.sys || ['lawn', 'lawnShape', 'ground', 'lights', 'gate'].includes(it.type)) return null;
  const o = { it };
  if (t.kind === 'circle') { o.c = [it.x, it.y]; o.r = it.r; o.cat = t.tree ? 'tree' : t.plant ? 'plant' : 'thing'; }
  else if (t.kind === 'line') { o.L = it.smooth ? openSpline(it.pts, 1) : it.pts; o.r = (it.width || 0.4) / 2; o.cat = it.type === 'path' ? 'pave' : it.type === 'stream' ? 'water' : 'wall'; }
  else { o.A = slim(itemPoly(it)); o.cat = it.type === 'building' || it.type === 'shed' || it.type === 'hoophouse' ? 'bld' : ['paveShape', 'patio', 'deck', 'stairs'].includes(it.type) ? 'pave' : isBedType(it.type) || it.type === 'veg' ? (it.sl ? (it.sl === 'front' || it.sl === 'patio' ? 'home' : 'bed') : 'own') : /^pool|^pond|hottub/.test(it.type) ? 'water' : 'thing'; }
  const q = o.c ? [[o.c[0] - o.r, o.c[1] - o.r], [o.c[0] + o.r, o.c[1] + o.r]] : o.A || o.L, b = bbOf(q), k = o.L ? o.r : 0;
  o.bb = [b[0] - k, b[1] - k, b[2] + k, b[3] + k];
  return o;
}
const wallsOf = (A) => A.map((a, i) => { const b = A[(i + 1) % A.length], L = dist(a, b) || 1e-6; return { a, b, L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n: [(b[1] - a[1]) / L, -(b[0] - a[0]) / L] }; });
/* loose: things on the plan that don't count, for they stand on the patio that is laid anew. ways: see keepSpot() */
function yardOf(st, loose, ways) {
  const S = st.site, P0 = Array.isArray(S.lotPts) && S.lotPts.length >= 3 ? S.lotPts : [[0, 0], [S.w, 0], [S.w, S.h], [0, S.h]];
  const b = bbOf(P0), sideways = S.street === 'left' || S.street === 'right', W = sideways ? b[3] - b[1] : b[2] - b[0], H = sideways ? b[2] - b[0] : b[3] - b[1];
  const turn = (TURN[S.street] || TURN.bottom)(W, H), deg = TURN_DEG[S.street] || 0;
  const undo = { top: (x, y) => [W - x, H - y], left: (x, y) => [y, H - x], right: (x, y) => [W - y, x] }[S.street] || ((x, y) => [x, y]);
  const Y = { site: S, W, H, deg, items: [], things: [], spots: [], ways };
  Y.toPage = (p) => { const q = turn(p); return [q[0] + b[0], q[1] + b[1]]; };
  Y.toYard = (p) => undo(p[0] - b[0], p[1] - b[1]);
  Y.P = P0.map(Y.toYard);
  if (signedArea(Y.P) < 0) Y.P.reverse();
  Y.north = toNorthDeg(S.north) - deg;
  /* the whole plan, turned */
  const spin = (it) => { const c = Object.assign({}, it); if (it.pts) c.pts = it.pts.map(Y.toYard); else { [c.x, c.y] = Y.toYard([it.x, it.y]); if (T[it.type].kind === 'box') c.rot = (it.rot || 0) - deg; } return c; };
  Y.old = st.items.map(spin);
  for (const [k, it] of Y.old.entries()) {
    const o = thingOf(it);
    if (!o || (loose && o.cat === 'thing' && loose(st.items[k]))) continue;
    Y.things.push(o);
    if (o.cat === 'tree') { const r = clamp(it.r * 0.2, 0.5, 3); Y.things.push({ c: o.c, r, bb: boxAt(it.x, it.y, r), cat: 'trunk', it }); }   // with the roots beside it
  }
  Y.gates = Y.old.filter((g) => g.type === 'gate' && !g.gone).map((g) => [g.x, g.y, Math.max(1.5, g.w / 2)]);
  for (const g of Y.old) if (g.type === 'gate' && !g.gone) { const r = (g.rot || 0) * Math.PI / 180, w = g.w / 2 + 0.5; keepOpen(Y, [[-w, -4.5], [w, -4.5], [w, 4.5], [-w, 4.5]].map(([s, t]) => [g.x + s * Math.cos(r) - t * Math.sin(r), g.y + s * Math.sin(r) + t * Math.cos(r)])); }
  Y.lot = { A: Y.P, bb: [-1e9, -1e9, 1e9, 1e9], cat: 'lot' };
  /* the house: the one labelled so, else the biggest building; with it whatever is built on to it */
  const B = Y.old.filter((i) => i.type === 'building' && !i.gone).map((it) => { const A = shapePoly(it.pts, it.smooth); if (signedArea(A) < 0) A.reverse(); return { it, A, area: Math.abs(signedArea(A)), name: String(it.label || '').toUpperCase() }; });
  Y.home = B.filter((q) => /HOUSE|HOME/.test(q.name)).sort((p, q) => q.area - p.area)[0] || B.filter((q) => !/GARAGE|SHED|BARN/.test(q.name)).sort((p, q) => q.area - p.area)[0] || null;
  Y.mass = Y.home ? [Y.home] : [];
  for (let grew = true; grew;) { grew = false; for (const q of B) if (!Y.mass.includes(q) && Y.mass.some((m) => q.A.some((p) => polyDist(p, m.A) < 1) || m.A.some((p) => polyDist(p, q.A) < 1))) { Y.mass.push(q); grew = true; } }
  /* the way the house stands: its walls' own direction, up to 45 degrees off the street, and everything seen square to it */
  let sx = 0, sy = 0;
  if (Y.home) for (const w of wallsOf(Y.home.A)) { const a = 4 * Math.atan2(w.u[1], w.u[0]); sx += Math.cos(a) * w.L; sy += Math.sin(a) * w.L; }
  const turnBy = sx || sy ? Math.atan2(sy, sx) / 4 : 0, ca = Math.cos(turnBy), sa = Math.sin(turnBy);
  Y.rot = turnBy * 180 / Math.PI;
  Y.sq = (x, y) => [x * ca + y * sa, y * ca - x * sa];      // to the house's own frame: u along the front, v away from it toward the street
  Y.unsq = (u, v) => [u * ca - v * sa, u * sa + v * ca];
  /* room in front of every door */
  Y.doors = [];
  for (const q of B) for (const d of q.it.doors || []) {
    const at = doorAt({ pts: q.it.pts }, d), u = [-at.out[1], at.out[0]], h = d.w / 2 + (d.k === 'garage' ? 1 : d.k === 'slide' ? 1 : 0.8), deep = d.k === 'garage' ? 22 : d.k === 'slide' ? 5 : 4.5;
    const A = [[-h, 0], [h, 0], [h, deep], [-h, deep]].map(([s, o]) => [at.x + u[0] * s + at.out[0] * o, at.y + u[1] * s + at.out[1] * o]);
    Y.doors.push({ k: d.k, w: d.w, x: at.x, y: at.y, n: at.out, u, of: q });
    Y.things.push({ A, bb: bbOf(A), cat: 'door' });
  }
  /* sun: hours a day over the growing season, with the buildings and the trees that are there now. The equinox counts twice as
   * much as midsummer: in June the sun even reaches the north side of a house, and nothing there should be planted for that */
  const obs = Y.obs = B.map((q) => { const c = bbOf(q.A); return { poly: q.A, h: (/GARAGE/.test(q.name) ? 11 : 13) + 9 * ((q.it.floors || 1) - 1), x1: c[0], y1: c[1], x2: c[2], y2: c[3] }; });
  for (const o of Y.things) if (o.cat === 'tree') obs.push({ c: o.c, r: o.r, h: (spOf(o.it) || {}).h || o.r * 1.5 });
  let vecs = null;
  Y.sun = (x, y) => {
    if (!vecs) { vecs = []; for (const [day, w] of [['jun', 1], ['equ', 2]]) for (let hr = 6; hr <= 20; hr += 0.5) { const v = shadowVec(day, hr, Y.north); if (v) vecs.push([v, w / 6]); } }
    let lit = 0;
    for (const [v, w] of vecs) if (!shadedAt([x, y], obs, v)) lit += w;
    return lit;
  };
  Y.light = (x, y) => { const h = Y.sun(x, y); return h >= 6 ? 'F' : h >= 3 ? 'P' : 'S'; };
  /* how much room there is at a spot: the distance to the nearest thing, less the margin its kind needs (kinds without a margin don't count) */
  Y.gap = (x, y, m) => {
    let g = m.lot === undefined ? Infinity : -sdTo(Y.lot, x, y) - m.lot;
    for (const o of Y.things) {
      const k = m[o.cat] !== undefined ? m[o.cat] : o.cat === 'lane' ? m.door : o.cat === 'home' || o.cat === 'own' ? m.bed : undefined;
      if (k === undefined) continue;
      const bb = o.bb, dx = x < bb[0] ? bb[0] - x : x > bb[2] ? x - bb[2] : 0, dy = y < bb[1] ? bb[1] - y : y > bb[3] ? y - bb[3] : 0;
      if ((dx || dy) && Math.sqrt(dx * dx + dy * dy) - k >= g) continue;
      const d = sdTo(o, x, y) - k;
      if (d < g) g = d;
    }
    return g;
  };
  /* adds an item of the layout (in street view); it is a thing to stay clear of from then on */
  Y.add = (type, props, cat) => {
    const it = Object.assign({ type }, props), o = thingOf(Object.assign({ id: '' }, it));
    Y.items.push(it);
    if (o) { o.it = it; if (cat || o.cat === 'own') o.cat = cat || 'bed'; Y.things.push(o); }
    return it;
  };
  return Y;
}

/* ------------------------------------------------------------------ regions
 * f(x, y) is above zero wherever the region is, and grows inward like a distance. The outline is traced on a grid with the
 * crossing worked out between the grid points, so straight walls come out straight and curves smooth. */
/* distances over a grid: start(k) is the distance already known at a grid point (0 on the thing itself, Infinity where nothing is known) */
function spread(W, H, cell, start) {
  const D = new Float64Array(W * H), S = [[1, 0, 1], [0, 1, 1], [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [2, 1, Math.sqrt(5)], [1, 2, Math.sqrt(5)], [-1, 2, Math.sqrt(5)], [-2, 1, Math.sqrt(5)]].map(([x, y, d]) => [x, y, d * cell]);
  for (let k = 0; k < D.length; k++) D[k] = start(k);
  for (const s of [-1, 1]) for (let n0 = 0; n0 < H; n0++) for (let m = 0; m < W; m++) {
    const j = s < 0 ? n0 : H - 1 - n0, i = s < 0 ? m : W - 1 - m, k = j * W + i; let d = D[k];
    for (let q = 0; q < 8; q++) { const e = S[q], x = i + s * e[0], y = j + s * e[1]; if (x >= 0 && x < W && y >= 0 && y < H) { const v = D[y * W + x] + e[2]; if (v < d) d = v; } }
    D[k] = d;
  }
  return D;
}
/* opt: only   (x, y) => how far inside the ground it may take (walls, paving, the property line cut it off cleanly)
 *      roll   [R, r]: no curve toward the lawn tighter than R, none of the bed's own tighter than r
 *      fill   (x, y) => above zero where smoothing the curves may add to the region
 *      stand  (x, y) => above zero where that ball may stand (it may lean over a wall, not roll over the house)
 *      strip  strips of lawn narrower than this between the region and what bounds it join the region
 *      thin   parts narrower than twice this are dropped
 *      min    smallest area to keep */
function region(f, box, opt) {
  const o = opt || {}, w = box[2] - box[0], h = box[3] - box[1], cell = o.cell || clamp(Math.sqrt(w * h) / 130, 0.5, 1.5), W = Math.ceil(w / cell) + 3, H = Math.ceil(h / cell) + 3, x0 = box[0] - cell, y0 = box[1] - cell, N = W * H;
  if (!(w > 0 && h > 0) || N > 250000) return [];
  const V = new Float64Array(N), G = o.only ? new Float64Array(N) : null, at = (i, j) => [x0 + i * cell, y0 + j * cell];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (G) G[k] = o.only(x0 + i * cell, y0 + j * cell); V[k] = G && G[k] < -3 * cell ? -9 : f(x0 + i * cell, y0 + j * cell); }
  /* the distance to where v is above zero, exact near its edge */
  const to = (v) => spread(W, H, cell, (k) => { const x = v(k); return x > 0 ? 0 : x > -1.2 * cell ? -x : Infinity; }), open = (k) => !G || G[k] > 0;
  if (o.strip) {
    const s = o.strip / 2, near = to((k) => (open(k) ? V[k] : -99)), D = to((k) => (open(k) ? V[k] : 0.01)), C = to((k) => D[k] - s);
    for (let k = 0; k < N; k++) if (open(k)) V[k] = Math.max(V[k], Math.min(C[k] - s - 0.35 * cell, s * 3 - near[k]));
  }
  if (o.roll) {
    const [R, r] = o.roll, S = o.stand ? new Float64Array(N) : null;
    if (S) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) S[j * W + i] = o.stand(x0 + i * cell, y0 + j * cell);
    let D = to((k) => (G ? Math.min(V[k], G[k]) : V[k])), C = to((k) => (S && S[k] <= 0 ? -99 : D[k] - R));     // where a ball of radius R can stand on the lawn, and how far it reaches
    for (let k = 0; k < N; k++) if (C[k] - R > V[k]) { const v = o.fill && C[k] - R > -2 * cell ? Math.min(C[k] - R, o.fill(x0 + (k % W) * cell, y0 + Math.floor(k / W) * cell)) : C[k] - R; if (v > V[k]) V[k] = v; }
    if (o.soft) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (V[k] > -cell) V[k] = Math.min(V[k], o.soft(x0 + i * cell, y0 + j * cell)); }
    D = spread(W, H, cell, (k) => (!open(k) ? Infinity : V[k] <= 0 ? 0 : V[k] < 1.2 * cell ? V[k] : Infinity)); C = to((k) => D[k] - r);   // and one of radius r in the bed
    for (let k = 0; k < N; k++) V[k] = Math.min(V[k], r - C[k]);
  }
  if (G) for (let k = 0; k < N; k++) V[k] = G[k] > 0 ? Math.min(V[k], G[k]) : G[k];                      // walls and walks cut the region off exactly where they stand
  if (o.thin) { const D = to((k) => V[k] - o.thin); for (let k = 0; k < N; k++) V[k] = Math.min(V[k], o.thin * 1.55 - D[k]); }
  for (let i = 0; i < W; i++) { V[i] = Math.min(V[i], -cell); V[(H - 1) * W + i] = Math.min(V[(H - 1) * W + i], -cell); }
  for (let j = 0; j < H; j++) { V[j * W] = Math.min(V[j * W], -cell); V[j * W + W - 1] = Math.min(V[j * W + W - 1], -cell); }
  /* walk every grid square clockwise; the outline leaves through one side and comes in through another, the region on its right */
  const next = new Map(), pt = new Map();
  const cross = (i1, j1, i2, j2) => { const a = V[j1 * W + i1], b = V[j2 * W + i2], t = clamp(a / (a - b), 0.02, 0.98), p = at(i1, j1), q = at(i2, j2); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([p, q]) => V[q * W + p]), on = v.map((q) => q > 0);
    if (on[0] === on[1] && on[1] === on[2] && on[2] === on[3]) continue;
    const key = [2 * (j * W + i), 2 * (j * W + i + 1) + 1, 2 * ((j + 1) * W + i), 2 * (j * W + i) + 1], ev = [];
    for (let s = 0; s < 4; s++) { const e = (s + 1) % 4; if (on[s] !== on[e]) { ev.push({ out: on[s], k: key[s] }); if (!pt.has(key[s])) pt.set(key[s], cross(...c[s], ...c[e])); } }
    const mid = (v[0] + v[1] + v[2] + v[3]) > 0;
    ev.forEach((e, k) => { if (e.out) next.set(e.k, ev[(k + (ev.length === 4 && mid ? 1 : ev.length - 1)) % ev.length].k); });
  }
  const out = [];
  while (next.size) {
    const s = next.keys().next().value, ring = [];
    for (let k = s; next.has(k);) { const m = next.get(k); next.delete(k); ring.push(pt.get(k)); k = m; }
    const area = signedArea(ring);
    if (ring.length >= 4 && area >= (o.min || 6)) out.push({ ring, area, bb: bbOf(ring) });   // holes run the other way round: the bed simply covers them
  }
  return out.sort((a, b) => b.area - a.area);
}
/* a traced outline as few points as it takes: the corners, and the curves between them */
function fitOutline(ring, tol, ok) {   // coarser until the shape has few enough points to drag, as long as its curves stay apart and pass ok()
  let t = tol || 0.2, best = null;
  for (let i = 0; i < 7; i++, t *= 1.35) {
    const all = tracePoints(ring, t);
    if (all.length < 3) break;
    for (const P of [thinPoints(all, ring, t * 1.6), all]) { const A = shapePoly(P, cornersOf(P)); if (crosses(A) || (ok && !ok(A))) continue; best = P; break; }
    if (best && best.length <= 26) break;
  }
  if (best) return { pts: best, smooth: cornersOf(best) };
  for (const e of [0.25, 0.1]) { const P = slim(ring, e).map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]); if (e < 0.2 || !crosses(P)) return { pts: P, smooth: false }; }
}
/* the same outline without the points it can do without: one goes when the curve still runs within tol of the traced line and no bend turns into a kink */
function thinPoints(pts, ring, tol) {
  const P = pts.slice(), N = ring.length;
  let from = 0;
  const at = P.map((p) => { let k = from, d = Infinity; for (let j = 0; j < N; j++) { const e = dist(ring[(from + j) % N], p); if (e < d - 1e-9) { d = e; k = (from + j) % N; } if (d < 0.6 && j > N * 0.6) break; } return (from = k); });
  const turn = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; return (ux * vx + uy * vy) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1); };
  const cost = (i) => {
    const M = P.length, w = (k) => (i + k + M * 3) % M, [a, b, p, c, d] = [P[w(-2)], P[w(-1)], P[i], P[w(1)], P[w(2)]], near = Math.min(dist(b, p), dist(p, c));
    if (M < 5 || (turn(b, p, c) < 0.67 && near > 1.6)) return Infinity;
    if ((turn(a, b, p) >= 0.67 && turn(a, b, c) < 0.72) || (turn(p, c, d) >= 0.67 && turn(b, c, d) < 0.72)) return Infinity;
    const run = [], s = at[w(-2)], e = at[w(2)], len = (e - s + N) % N || N;
    for (let k = 0; k <= len; k++) run.push(ring[(s + k) % N]);
    const Q = [P[w(-3)], a, b, c, d, P[w(3)]], C = cornerCurve(Q);
    let far = 0;
    for (let g = 1; g < 4; g++) for (let t = 0.125; t < 1; t += 0.25) {
      const [p0, p1, p2, p3] = C[g], u = 1 - t, q = [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
      let m = Infinity;
      for (let k = 1; k < run.length && m > far; k++) m = Math.min(m, segDist(q, run[k - 1], run[k]));
      if (m > far) far = m;
      if (far > tol * 1.6) return Infinity;
    }
    return near < 1.6 ? far / 1.6 : far;
  };
  let C = P.map((p, i) => cost(i));
  for (;;) {
    let k = -1; C.forEach((c, i) => { if (c <= tol && (k < 0 || c < C[k])) k = i; });
    if (k < 0) return P;
    P.splice(k, 1); at.splice(k, 1); C.splice(k, 1);
    for (let j = -3; j < 3; j++) { const i = (k + j + P.length * 3) % P.length; C[i] = cost(i); }
  }
}
/* does a closed outline cross itself? */
function crosses(A) {
  const N = A.length, side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), B = A.map((a, i) => { const b = A[(i + 1) % N]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; });
  for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) {
    if (B[j][0] > B[i][2] || B[j][2] < B[i][0] || B[j][1] > B[i][3] || B[j][3] < B[i][1] || (!i && j === N - 1)) continue;
    const a = A[i], b = A[i + 1], c = A[j], d = A[(j + 1) % N];
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
  }
  return false;
}
function tracePoints(ring, tol) {
  const R = []; for (const p of ring) if (!R.length || dist(p, R[R.length - 1]) > 0.2) R.push(p);
  while (R.length > 3 && dist(R[0], R[R.length - 1]) <= 0.2) R.pop();
  const N = R.length, eps = tol || 0.22, P = (i) => R[((i % N) + N) % N];
  if (N < 4) return R;
  const along = (i, d, s) => { let k = i, left = d; for (let g = 0; g < N; g++) { const a = P(k), b = P(k + s), L = dist(a, b); if (L >= left) return [a[0] + (b[0] - a[0]) * left / L, a[1] + (b[1] - a[1]) * left / L]; left -= L; k += s; } return P(k); };
  /* corners: where the outline ahead and the outline behind point well apart */
  const bend = R.map((p, i) => { const a = along(i, 1.3, -1), b = along(i, 1.3, 1), u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], k = Math.hypot(...u) * Math.hypot(...v) || 1; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / k, -1, 1)); });
  const corners = [];
  for (let i = 0; i < N; i++) {
    if (bend[i] < 0.86) continue;
    let top = true;
    for (let s = -1; s <= 1; s += 2) for (let k = i, d = 0; d < 1.3 && top;) { d += dist(P(k), P(k + s)); k += s; if (bend[((k % N) + N) % N] > bend[i] + (s > 0 ? 0 : 1e-9)) top = false; if (k - i > N || i - k > N) break; }
    if (!top) continue;
    /* the true corner lies where the two edges would meet */
    const a1 = along(i, 0.9, -1), a2 = along(i, 2, -1), b1 = along(i, 0.9, 1), b2 = along(i, 2, 1), ux = a1[0] - a2[0], uy = a1[1] - a2[1], vx = b1[0] - b2[0], vy = b1[1] - b2[1], det = ux * vy - uy * vx;
    let q = R[i];
    if (Math.abs(det) > 0.3) { const t = ((b1[0] - a1[0]) * vy - (b1[1] - a1[1]) * vx) / det, x = [a1[0] + ux * t, a1[1] + uy * t]; if (dist(x, q) < 1) q = x; }
    corners.push({ i, q });
  }
  const simple = (a, b) => {   // Douglas-Peucker between two places on the ring (b may lie past the end)
    const keep = [], go = (i, j) => { let far = -1, d = eps; for (let k = i + 1; k < j; k++) { const e = segDist(P(k), P(i), P(j)); if (e > d) { d = e; far = k; } } if (far > 0) { go(i, far); keep.push(far); go(far, j); } };
    go(a, b);
    return keep;
  };
  const out = [];
  if (corners.length) corners.forEach((c, k) => { const m = corners[(k + 1) % corners.length], e = m.i > c.i ? m.i : m.i + N; out.push(c.q, ...simple(c.i, e).filter((i) => dist(P(i), c.q) > 0.9 && dist(P(i), m.q) > 0.9).map(P)); });
  else { let far = 0; for (let i = 1; i < N; i++) if (dist(P(i), P(0)) > dist(P(far), P(0))) far = i; out.push(P(0), ...simple(0, far).map(P), P(far), ...simple(far, N).map(P)); }
  /* a gentle curve needs a point about every 40 degrees of turn, or the corners would show */
  const hard = new Set(corners.map((c) => c.q));
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < out.length && out.length < 60; i++) {
    const p = out[i], a = out[(i - 1 + out.length) % out.length], b = out[(i + 1) % out.length];
    if (hard.has(p)) continue;
    const ang = Math.abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])));
    if (ang < 0.72) continue;
    const La = dist(a, p), Lb = dist(p, b), k = R.findIndex((q) => q === p), add = (d, s) => (k < 0 ? null : along(k, d, s));
    if (Lb > 1.6) { const q = add(Math.min(Lb * 0.5, 3), 1); if (q) { out.splice(i + 1, 0, q); } }
    if (La > 1.6) { const q = add(Math.min(La * 0.5, 3), -1); if (q) { out.splice(i, 0, q); i++; } }
  }
  /* where a curve runs into a long straight stretch, a point just inside the stretch keeps it straight */
  for (let i = 0; i < out.length && out.length < 80; i++) {
    const p = out[i], q = out[(i + 1) % out.length], L = dist(p, q);
    if (L < 4.5) continue;
    const add = []; for (const [c, s] of [[p, 1], [q, -1]]) { const k = hard.has(c) ? -1 : R.indexOf(c); if (k >= 0) { const g = along(k, Math.min(1.5, L * 0.2), s); if (segDist(g, p, q) < eps * 1.5) add.push(g); } }
    out.splice(i + 1, 0, ...add); i += add.length;
  }
  return out.filter((p, i) => dist(p, out[(i + 1) % out.length]) > 0.3).map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
}

/* ------------------------------------------------------------------ places */
/* the spot with the best score among those with room for it, on a grid, then refined */
function bestSpot(box, step, room, score) {
  let best = null;
  const go = (b, s) => { for (let y = b[1]; y <= b[3] + 1e-9; y += s) for (let x = b[0]; x <= b[2] + 1e-9; x += s) { const v = score(x, y); if (best && v <= best.v) continue; if (room(x, y) >= 0) best = { x, y, v }; } };
  go(box, step);
  if (best) for (let s = step / 2; s > 0.2; s /= 2) go([best.x - s, best.y - s, best.x + s, best.y + s], s);
  return best;
}
/* the nearest spot to (x, y) with room */
function settle(x, y, room, reach) {
  if (room(x, y) >= 0) return [x, y];
  for (let d = 0.35; d <= reach; d += 0.35) for (let i = 0, k = Math.ceil(d * 12); i < k; i++) { const a = i / k * 2 * Math.PI + d, px = x + d * Math.cos(a), py = y + d * Math.sin(a); if (room(px, py) >= 0) return [px, py]; }
  return null;
}
/* the runs of points, in order, along the line at distance `off` from something, where ok() holds */
function linesAt(sd, off, box, ok) {
  const out = [];
  for (const R of region((x, y) => off - sd(x, y), box, { cell: 0.7, min: 1 })) {
    const P = [], ring = R.ring;
    for (let i = 0, carry = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = dist(a, b); for (let d = carry; d < L; d += 0.4) P.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); carry = (Math.ceil((L - carry) / 0.4) * 0.4 + carry) - L; if (carry < 0) carry = 0; }
    const good = P.map((p) => ok(p[0], p[1])), N = P.length, s0 = good.findIndex((g, i) => g && !good[(i - 1 + N) % N]);
    if (s0 < 0) { if (good[0]) out.push(P); continue; }
    for (let k = 0, run = null; k <= N; k++) { const i = (s0 + k) % N; if (k < N && good[i]) (run = run || []).push(P[i]); else if (run) { out.push(run); run = null; } }
  }
  return out;
}

/* ------------------------------------------------------------------ the plants of a layout
 * For each style and light (F full sun, P part shade, S shade) the plants for each job, best first; for central Arkansas. What a
 * style leaves out comes from the classic list, except for the native one: it says native, so it must name a plant for every job. */
const PLANTINGS = {
  classic: {
    F: { shade: 'quph qush acru gibi', small: 'lain ceca magg', screen: 'ilns thgg magg', tall: 'abgr loch', low: 'ilvn bumi', flower: 'itvi abgr loch', grass: 'muca peal', back: 'phpa peat', mid: 'ruhi ecpu lisp', front: 'sane hesd cove', edge: 'limu phsu' },
    P: { shade: 'acru', small: 'acpa cofl ceca magg', screen: 'ilns magg thgg', tall: 'hyqu abgr loch', low: 'ilvn rhen bumi', flower: 'rhen hyqu itvi hyma', grass: 'peal caac', back: 'phpa', mid: 'hosp pedi modi', front: 'hesd', edge: 'limu opja' },
    S: { tall: 'hyqu', low: 'ilvn prlo', flower: 'hyqu itvi', mid: 'hosp', front: 'hosp caos', edge: 'opja' },
  },
  native: {
    F: { shade: 'qush quph acru', small: 'ceca amar magg', screen: 'juvi magg', tall: 'caam vaas', low: 'ilvn itvi', flower: 'itvi caam', grass: 'muca pavi', back: 'syno baau phpa', mid: 'ecpu soru lisp', front: 'ruhi astu cove', edge: 'phsu' },
    P: { shade: 'acru', small: 'cofl ceca amar', screen: 'magg', tall: 'hyqu caam', low: 'ilvn itvi', flower: 'hyqu itvi caam', grass: 'itvi hyqu', back: 'phpa eupu', mid: 'pedi pymu modi', front: 'pedi phpa', edge: 'chla' },
    S: { tall: 'hyqu', low: 'ilvn itvi', flower: 'hyqu itvi', back: 'chla', mid: 'chla', front: 'chla', edge: 'chla' },
  },
  easy: {
    F: { shade: 'qush gibi quph', small: 'lain ceca', screen: 'ilns juvi', tall: 'abgr caam', low: 'ilvn', flower: 'abgr caam', grass: 'muca pavi', back: 'baau peat', mid: 'ecpu ruhi', front: 'hesd cove', edge: 'limu' },
    P: { shade: 'acru', small: 'ceca amar', screen: 'ilns thgg', tall: 'abgr hyqu', low: 'ilvn', flower: 'abgr itvi', grass: 'peal', back: 'pedi pymu', mid: 'hesd', front: 'limu', edge: 'opja' },
    S: { tall: 'hyqu', low: 'ilvn', flower: 'itvi hyqu', mid: 'chla', front: 'limu caos', edge: 'opja' },
  },
};
/* choose(role, x, y, skip) gives the plants for a job at a spot, best first, by the sun it gets there */
function chooser(Y, style) {
  const own = PLANTINGS[style] || PLANTINGS.classic, sets = style === 'native' ? [own] : [own, PLANTINGS.classic], last = sets[sets.length - 1], sp = (ids, skip) => ids.split(' ').filter((id) => !(skip || []).includes(id)).map((id) => PLANT_BY_ID[id]).filter(Boolean);
  /* red cedar carries a rust that spoils serviceberries and apples: never both in one design */
  const has = (...ids) => Y.old.concat(Y.items).some((i) => ids.includes(i.sp) || (i.mix || []).some((m) => ids.includes(m.sp))), rust = () => (has('juvi') ? ['amar', 'mado'] : has('amar', 'mado') ? ['juvi'] : []);
  const all = (role, x, y, not) => { const skip = (not || []).concat(rust()), li = Y.light(x, y), order = li === 'F' ? ['F', 'P'] : li === 'P' ? ['P'] : ['S', 'P']; for (const L of order) for (const set of sets) if (set[L][role]) { const l = sp(set[L][role], skip); if (l.length) return l; } return sp(last.P[role] || last.F[role]); };
  return { all, one: (role, x, y, skip) => all(role, x, y, skip)[0], style: PLANTINGS[style] ? style : 'classic' };
}
const asMix = (l) => { const w = Math.floor(100 / l.length); return l.length > 1 ? { sp: l[0].id, mix: l.map((sp, i) => ({ sp: sp.id, w: i ? w : 100 - w * (l.length - 1) })) } : { sp: l[0].id }; };
const mixFrom = (txt) => { const m = txt.split(' ').map((t) => t.split(':')).filter(([id]) => PLANT_BY_ID[id]).map(([sp, w]) => ({ sp, w: +w })); return m.length > 1 ? { sp: m[0].sp, mix: m } : { sp: m[0].sp }; };

/* ------------------------------------------------------------------ beds and planting */
const grow = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
const boxAt = (x, y, d) => [x - d, y - d, x + d, y + d];
/* what a new bed keeps clear of. Beds: 'own' are the ones drawn by hand, 'home' the ones of the front yard and the patio, 'bed' those of the other layouts */
const BED_OK = { lot: 0.02, bld: -0.4, pave: -0.4, thing: 0, water: 0, own: 0 };
const BED_GAP = { lot: 0.35, bld: 0, pave: 0, door: 0, lane: -9, wall: 0.6, thing: 1.5, water: 2, own: 0.15, bed: -0.45 };   // two beds that meet run a little into each other, so no thread of lawn is left between them
/* the distance to some lines, kept as a table over a box and read between its points: exact beside the lines, within 2 percent
 * farther off. With `ring` (a closed outline) it is negative inside. */
function table(segs, bb, cell, ring) {
  const x0 = bb[0] - cell, y0 = bb[1] - cell, W = Math.ceil((bb[2] - bb[0]) / cell) + 3, H = Math.ceil((bb[3] - bb[1]) / cell) + 3, N = new Float64Array(W * H).fill(Infinity);
  for (const [a, b] of segs) {
    const ex = b[0] - a[0], ey = b[1] - a[1], L = ex * ex + ey * ey, i1 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - x0) / cell - 1)), i2 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) - x0) / cell + 1)), j1 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - y0) / cell - 1)), j2 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) - y0) / cell + 1));
    for (let j = j1; j <= j2; j++) for (let i = i1; i <= i2; i++) { const px = x0 + i * cell - a[0], py = y0 + j * cell - a[1], t = L ? clamp((px * ex + py * ey) / L, 0, 1) : 0, d = Math.hypot(px - t * ex, py - t * ey), k = j * W + i; if (d < N[k]) N[k] = d; }
  }
  const D = spread(W, H, cell, (k) => N[k]);
  if (ring) for (let j = 0; j < H; j++) { const y = y0 + j * cell, xs = []; for (const [a, b] of segs) if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); xs.sort((p, q) => p - q); for (let q = 1; q < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q - 1] - x0) / cell)); i < W && x0 + i * cell <= xs[q]; i++) D[j * W + i] *= -1; }
  return (x, y) => { const u = clamp((x - x0) / cell, 0, W - 1.001), v = clamp((y - y0) / cell, 0, H - 1.001), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * W + i, off = Math.abs(x - x0 - u * cell) + Math.abs(y - y0 - v * cell); return (D[k] * (1 - s) + D[k + 1] * s) * (1 - t) + (D[k + W] * (1 - s) + D[k + W + 1] * s) * t + off; };
}
/* a soft round shape about a center, a little uneven: above zero inside, like a distance */
const blob = (cx, cy, a, b, ang, seed) => { const c = Math.cos(ang), s = Math.sin(ang), m = Math.min(a, b); return (x, y) => { const dx = x - cx, dy = y - cy, u = dx * c + dy * s, v = dy * c - dx * s, t = Math.atan2(v / b, u / a); return (1 + 0.07 * Math.sin(2 * t + seed) + 0.05 * Math.sin(3 * t + seed * 1.7) - Math.hypot(u / a, v / b)) * m; }; };
/* two regions as one, with a sweeping join */
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
/* ground that stays open: the way out of a patio, the spot before a gate. A = its outline */
const keepOpen = (Y, A) => { Y.things.push({ A, bb: bbOf(A), cat: 'lane' }); };
/* such a spot of a layout, which one must be able to walk to from the front of the house. When a first try has shown that the layouts shut one in (Y.ways), the way there is kept open too */
function keepSpot(Y, A) {
  keepOpen(Y, A); Y.spots.push([0, 1].map((k) => A.reduce((s, p) => s + p[k], 0) / A.length));
  const L = Y.ways && walkFrom(Y, Y.spots.length - 1); if (!L || L.length < 2) return;
  const o = { L, r: 1.9, cat: 'lane' }, b = bbOf(L); o.bb = [b[0] - 1.9, b[1] - 1.9, b[2] + 1.9, b[3] + 1.9]; Y.things.push(o);
}
/* the shortest way on foot from a spot to the lawn in front of the house (without a house: to the first spot), with a foot to each side. null when there is none */
const FEET = { bld: 1, own: 1, home: 1, bed: 1, planted: 1, plant: 0.6, water: 1, thing: 0.9, trunk: 1, wall: 1 };
function walkFrom(Y, n0) {
  if (!Y.home && !n0) return [];
  const a = bbOf(Y.P), h = hubOf(Y), b = [Math.max(a[0], h[0] - 130), Math.max(a[1], h[1] - 130), Math.min(a[2], h[0] + 130), Math.min(a[3], h[1] + 130)], W = Math.ceil(b[2] - b[0]), H = Math.ceil(b[3] - b[1]), shut = new Uint8Array(W * H), at = (k) => [b[0] + (k % W) + 0.5, b[1] + Math.floor(k / W) + 0.5];
  for (let k = 0; k < shut.length; k++) { const p = at(k); if (sdTo(Y.lot, p[0], p[1]) > -0.6) shut[k] = 1; }
  for (const o of Y.things) {
    const c = FEET[o.cat]; if (c === undefined) continue;
    for (let j = Math.max(0, Math.floor(o.bb[1] - c - b[1])); j < Math.min(H, o.bb[3] + c - b[1]); j++) for (let i = Math.max(0, Math.floor(o.bb[0] - c - b[0])); i < Math.min(W, o.bb[2] + c - b[0]); i++) { const k = j * W + i, p = at(k); if (!shut[k] && sdTo(o, p[0], p[1]) < c && !(o.cat === 'wall' && Y.gates.some((g) => dist(g, p) < g[2]))) shut[k] = 1; }
  }
  const goal = Y.home ? (() => { const F = facade(Y, 1); return (p) => Y.sq(p[0], p[1])[1] > F.far + 1; })() : (p) => dist(p, Y.spots[0]) < 2.5, from = new Int32Array(W * H).fill(-1), todo = [];
  for (let k = 0; k < shut.length; k++) if (!shut[k] && dist(at(k), Y.spots[n0]) < 2.6) { from[k] = k; todo.push(k); }
  for (let q = 0; q < todo.length; q++) {
    const k = todo[q], i = k % W; if (goal(at(k))) { const L = [at(k)]; for (let e = k; from[e] !== e; e = from[e]) L.push(at(from[e])); return slim2(L, 0.8); }
    for (const [d, x] of [[1, 1], [-1, -1], [W, 0], [-W, 0], [W + 1, 1], [W - 1, -1], [1 - W, 1], [-W - 1, -1]]) { const e = k + d; if (i + x < 0 || i + x >= W || e < 0 || e >= shut.length || shut[e] || from[e] >= 0) continue; from[e] = k; todo.push(e); }
  }
  return null;
}
/* a line with only the points that matter */
const slim2 = (L, tol) => { const go = (i, j) => { let far = -1, d = tol; for (let k = i + 1; k < j; k++) { const e = segDist(L[k], L[i], L[j]); if (e > d) { d = e; far = k; } } return far < 0 ? [] : [...go(i, far), L[far], ...go(far, j)]; }; return L.length < 3 ? L : [L[0], ...go(0, L.length - 1), L[L.length - 1]]; };
/* the way around the house stays open as well: the other layouts keep this far from it and from the beds beside it (cat 'home') */
const PASSAGE = 3.6, roundHouse = (Y) => (x, y) => Y.gap(x, y, { bld: PASSAGE, home: PASSAGE });
/* lays a bed for every piece of a region and returns them. lawnD: how far a spot is from the edge toward the lawn */
function layBeds(Y, f, box, opt) {
  return region(f, box, Object.assign({ stand: (x, y) => Y.gap(x, y, { bld: 0 }) }, opt, { soft: (x, y) => Math.min(Y.gap(x, y, { lane: 0 }), opt.soft ? opt.soft(x, y) : 99) })).map((R) => {
    const it = Y.add('bedShape', fitOutline(R.ring, 0, (A) => A.every((p) => Y.gap(p[0], p[1], BED_OK) >= 0))), pts = slim(shapePoly(it.pts, it.smooth), 0.05), bb = bbOf(pts), all = pts.map((a, i) => [a, pts[(i + 1) % pts.length]]);
    const open = all.filter(([a, b]) => Y.gap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { lot: 0.9, bld: 0.5, pave: 0.5, wall: 1, door: 0.3 }) > 0), to = table(all, bb, 0.5, true), lawn = open.length ? table(open, bb, 0.5) : () => 99;
    return { it, pts, bb, area: R.area, in: (x, y) => -to(x, y), lawnD: lawn, open: open.length > 0 };
  });
}
function dropBed(Y, B) { Y.items.splice(Y.items.indexOf(B.it), 1); Y.things.splice(Y.things.findIndex((o) => o.it === B.it), 1); return false; }
/* room for a shrub of radius r in bed B: clear of walls, walks, doors and its neighbours */
const shrubRoom = (Y, B, r, k) => (x, y) => Math.min(B.in(x, y) - r * (k || 0.7), Y.gap(x, y, { lot: r + 0.15, bld: r + 0.6, pave: r + 0.2, door: r * 0.5, wall: r + 0.2, water: r + 0.5, thing: r + 0.3, plant: r * 0.93, own: r * 0.7, trunk: r + 1.4 }));
function shrubAt(Y, B, sp, x, y, reach, k, r0) { const r = r0 || sp.w / 2, q = settle(x, y, shrubRoom(Y, B, r, k), reach); if (q) Y.add(sp.t, { x: q[0], y: q[1], r, sp: sp.id }); return q; }
/* a row of one shrub along the line at a distance from the walls (or anything else), evenly spaced on every free stretch */
function shrubRow(Y, B, sp, sd, off, max) {
  const r = sp.w / 2, room = shrubRoom(Y, B, r), out = [];
  for (const run of linesAt(sd, off, grow(B.bb, 1), (x, y) => room(x, y) >= 0)) {
    const L = (run.length - 1) * 0.4, k = Math.min(max || 99, Math.floor(L / (sp.w * 0.95)) + 1), gap = k > 1 ? Math.min(L / (k - 1), sp.w * 1.25) : 0, s0 = (L - gap * (k - 1)) / 2;
    for (let i = 0; i < k; i++) { const p = run[Math.min(run.length - 1, Math.round((s0 + i * gap) / 0.4))], q = shrubAt(Y, B, sp, p[0], p[1], 0.5); if (q) out.push(q); }
  }
  return out;
}
/* a few of one shrub standing together, starting near a spot */
function shrubGroup(Y, B, sp, x, y, many, reach) { const out = []; for (let i = 0; i < many; i++) { const c = out.length ? [out.reduce((s, q) => s + q[0], 0) / out.length, out.reduce((s, q) => s + q[1], 0) / out.length] : [x, y], q = shrubAt(Y, B, sp, c[0], c[1], out.length ? sp.w * 1.6 + 1 : reach || 3); if (!q) break; out.push(q); } return out; }
/* the spot along an outline with the middling amount of sun. The plants for a strip are picked there, not for the middle of its box, which may be under the house */
const typical = (Y, P) => { const k = Math.max(1, Math.floor(P.length / 9)), l = P.filter((_, i) => i % k === 0).map((p) => [Y.sun(p[0], p[1]), p]).sort((a, b) => a[0] - b[0]); return l[l.length >> 1][1]; };
/* perennials: every part of the bed where f is above zero, clear of shrubs, trunks and furniture, as shapes of one mix */
function underplant(Y, B, f, mix, opt) {
  const o = opt || {}, out = [];
  for (const R of region((x, y) => { const v = Math.min(B.in(x, y) - 0.35, f(x, y)); return v < -1.5 ? v : Math.min(v, Y.gap(x, y, { plant: 0.12, trunk: 1.3, thing: 0.5, pave: 0.3, bld: 0.9, own: 0.3, planted: 0.12 })); }, B.bb, { cell: 0.5, thin: o.thin || 0.8, min: o.min || 14 })) {
    const m = typeof mix === 'function' ? mix(...typical(Y, R.ring), R.area) : mix, it = Y.add('bedShape', Object.assign({ drift: true }, fitOutline(R.ring, 0.2, (A) => A.every((p) => sdTo(Y.lot, p[0], p[1]) < -0.02)), m), 'planted');
    out.push(it);
  }
  return out;
}
/* a low ribbon along the lawn, then the flowers behind it: low ones first, taller ones where the bed is deep */
function flowers(Y, B, choose, back, opt) {
  const o = opt || {}, rim = B.pts.filter((p) => B.lawnD(p[0], p[1]) < 0.6), mid = typical(Y, rim.length > 3 ? rim : B.pts), edge = o.edge !== false && B.open && B.area > 70 && choose.style !== 'native' ? choose.one('edge', mid[0], mid[1]) : null, from = edge ? 2 : 0.4;
  if (edge) underplant(Y, B, (x, y) => { const d = B.lawnD(x, y); return Math.min(d - 0.3, 1.75 - d); }, { sp: edge.id }, { thin: 0.55, min: 9 });
  const some = (role, k) => (x, y, area) => { const l = choose.all(role, x, y), m = l.slice(0, area > 70 ? k : area > 30 ? 2 : 1); return asMix(m.length ? m : l); }, deep = o.deep || 4.9;
  underplant(Y, B, (x, y) => { const d = B.lawnD(x, y); return Math.min(d - from, deep - d, back(x, y)); }, some('front', 3));
  underplant(Y, B, (x, y) => Math.min(B.lawnD(x, y) - deep - 0.15, back(x, y)), (x, y, area) => { const l = [...choose.all('mid', x, y).slice(0, 2), ...choose.all('back', x, y).slice(0, area > 60 ? 2 : 0)].filter((sp, i, all) => all.indexOf(sp) === i); return asMix(l); });
}

/* ------------------------------------------------------------------ trees */
/* room for a tree of radius r: crown inside the lot and off every roof, trunk 15 ft from buildings and clear of paving, crowns that don't crowd each other */
const treeRoom = (Y, r, near) => (x, y) => {
  let g = Math.min(-sdTo(Y.lot, x, y) - r - 0.15, Y.gap(x, y, Object.assign({ bld: Math.max(15.2, r + 0.3), pave: 4, door: 1, wall: 1.6, water: Math.max(5, r + 1), bed: 2, thing: 2.5, plant: 1.8, planted: 0.5 }, near)));
  for (const o of Y.things) if (o.it && (o.it.type === 'veg' || o.it.rows || o.it.type === 'gpumpkin')) g = Math.min(g, sdTo(o, x, y) - r * 0.9);   // vegetables keep their sun
  for (const o of Y.things) if (o.cat === 'tree') g = Math.min(g, dist([x, y], o.c) - (o.r + r) * 0.75);
  return g;
};
/* goes down the list and takes the first tree with a good enough place */
function treeFor(Y, list, box, score, least, near) {
  const step = clamp(Math.sqrt(Math.max(1, (box[2] - box[0]) * (box[3] - box[1]))) / 45, 1, 6);
  for (const sp of list) { const b = bestSpot(box, step, treeRoom(Y, sp.w / 2, near), (x, y) => score(x, y, sp)); if (b && b.v > (least === undefined ? -Infinity : least)) return { sp, x: b.x, y: b.y, r: sp.w / 2 }; }
  return null;
}
function addTree(Y, t) { const it = Y.add(t.sp.t, { x: t.x, y: t.y, r: t.r, sp: t.sp.id }); Y.things.push({ c: [t.x, t.y], r: 0.5, bb: boxAt(t.x, t.y, 0.5), cat: 'trunk', it }); Y.obs.push({ c: [t.x, t.y], r: t.r, h: t.sp.h }); return it; }

/* ------------------------------------------------------------------ front yard */
/* the walls of the house and what is built on to it, square to the house: seen from the street (s = 1) or from the back yard (s = -1) */
function facade(Y, s) {
  const M = Y.mass.map((q) => ({ A: q.A })), wall = (x, y) => { let d = Infinity; for (const m of M) d = Math.min(d, sdTo(m, x, y)); return d; };
  const polys = Y.mass.map((q) => q.A.map((p) => { const t = Y.sq(p[0], p[1]); return [t[0], t[1] * s]; })), all = polys.flat();
  const edge = (k) => all.reduce((a, p) => (k * (p[0] - a[0]) > 0.3 || (Math.abs(p[0] - a[0]) <= 0.3 && p[1] > a[1]) ? p : a)), l = edge(-1), r = edge(1), far = Math.max(...all.map((p) => p[1]));
  /* how far in front of the walls a spot is; to the side of the house, counted from the corner */
  const ahead = (x, y) => { const q = Y.sq(x, y), v = q[1] * s; if (q[0] < l[0]) return v - l[1]; if (q[0] > r[0]) return v - r[1]; let w = -Infinity; for (const P of polys) { const t = frontAt(P, q[0]); if (t !== null && t > w) w = t; } return v >= w - 0.4 ? 50 : -50; };
  const un = (u, v) => Y.unsq(u, v * s), corner = (c, k) => { const p = un(c[0], c[1]), q = un(c[0] + k * 0.7, c[1] + 0.7); return { k, x: p[0], y: p[1], dx: q[0] - p[0], dy: q[1] - p[1], u: c[0], v: c[1] }; };
  return { wall, ahead, un, l, r, far, corners: [corner(l, -1), corner(r, 1)], bb: bbOf(Y.mass.flatMap((q) => q.A)) };
}
function frontYard(Y, choose, notes) {
  if (!Y.home) return void notes.push('Front yard needs a house on the plan.');
  const F = facade(Y, 1), at = F.un((F.l[0] + F.r[0]) / 2, F.far), line = frontAt(Y.P, at[0]) ?? Math.max(...Y.P.map((p) => p[1])), deep = line - at[1], floors = Y.home.it.floors || 1;
  if (deep < 5) return void notes.push('Front yard doesn’t fit: there is less than 5 ft between the house and the street.');
  const d0 = clamp(deep * 0.33, 4.5, floors > 1 ? 10.5 : 8.5), wrap = d0 * 0.75, door = Y.doors.find((d) => d.k === 'door' && d.of === Y.home && Y.sq(d.n[0], d.n[1])[1] > 0.5) || { x: at[0], y: at[1], n: F.un(0, 1) }, du = Y.sq(door.x, door.y)[0];
  /* where drivers need to see: the ends of the driveway and the corner of two streets */
  const mouth = Y.things.filter((o) => o.cat === 'pave' && o.A).flatMap((o) => o.A.filter((p) => Math.abs(sdTo(Y.lot, p[0], p[1])) < 1.6 && p[1] > at[1])), S = Y.site, two = S.street2 && S.street !== 'none' ? (SIDE_OF[S.street].r === S.street2 ? Y.W : 0) : null;
  const seen = (x, y) => { let v = 99; for (const q of mouth) v = Math.min(v, Math.abs(x - q[0]) + Math.max(0, q[1] - y) - 12); if (two !== null) v = Math.min(v, Math.abs(x - two) + Y.H - y - 30); return v; };
  /* trees first, so the beds can sweep around them: at the corner away from the garage the largest that fits, and a small one on the other side */
  const near = [F.bb[0] - 55, at[1] - 10, F.bb[2] + 55, line + 2], from = (k) => (x, y, sp) => { const q = Y.sq(x, y), c = k < 0 ? F.l : F.r; if (F.ahead(x, y) < 3 || Math.abs(q[0] - du) < sp.w * 0.2 + 8 || (q[0] - du) * k < 0 || seen(x, y) < 0) return -1e6; return -Math.abs(q[0] - (c[0] + k * (sp.w > 28 ? 5 : 1))) - 0.8 * Math.abs(q[1] - (F.far + Math.max(15.4, sp.w / 2 + 2))); };
  const g = Y.mass.find((m) => m !== Y.home), gu = g ? Y.sq(g.A.reduce((s, p) => s + p[0], 0) / g.A.length, g.A.reduce((s, p) => s + p[1], 0) / g.A.length)[0] : null, side = (k) => { const c = k < 0 ? F.l : F.r, q = F.un(c[0] + k * 3, F.far + deep * 0.5); return Y.gap(q[0], q[1], { lot: 0, pave: 0 }); };
  const first = gu !== null ? (gu > du ? -1 : 1) : side(-1) >= side(1) ? -1 : 1, isles = [], mid = [at[0], at[1] + deep / 2];
  const shade = treeFor(Y, choose.all('shade', ...mid), near, from(first), -45); if (shade) addTree(Y, shade);
  const small = treeFor(Y, choose.all('small', ...mid), near, from(shade ? -first : first), -26, { pave: 4.5 }) || (shade ? null : treeFor(Y, choose.all('small', ...mid), near, from(-first), -26, { pave: 4.5 })); if (small) { addTree(Y, small); isles.push(small); }
  if (shade && shade.r < 13) isles.push(shade);
  /* the walk: a border along its far side when it runs across the front, or beds that open around it when it goes to the street */
  const walk = Y.old.find((i) => i.type === 'path' && !i.gone && [i.pts[0], i.pts[i.pts.length - 1]].some((p) => dist(p, [door.x, door.y]) < 6)), kw = clamp(deep * 0.17, 3, 4.6), wl = walk ? walk.pts : null, across = wl && !wl.some((p) => sdTo(Y.lot, p[0], p[1]) > -3);
  if (!wl && Y.gap(door.x + door.n[0] * 3, door.y + door.n[1] * 3, { pave: 0 }) > 0) keepOpen(Y, [[-2.3, 0], [2.3, 0], [2.3, d0 + 9], [-2.3, d0 + 9]].map(([a, o]) => [door.x - door.n[1] * a + door.n[0] * o, door.y + door.n[0] * a + door.n[1] * o]));   // no walk to the door: a way out through the bed
  const arms = isles.map((t) => { const c = F.corners.reduce((a, b) => (dist([a.x, a.y], [t.x, t.y]) < dist([b.x, b.y], [t.x, t.y]) ? a : b)); return { t, c, joined: dist([c.x, c.y], [t.x, t.y]) < 26 }; });
  const f = (x, y) => {
    const d = F.wall(x, y); let v = Math.min(d0 - d, F.ahead(x, y) + wrap);
    for (const c of F.corners) v = blend(v, d0 * (c.k === first ? 1.3 : 1.05) - dist([x, y], [c.x, c.y]), 3);
    if (wl && across) for (let i = 1; i < wl.length; i++) { if (dist(wl[i], wl[i - 1]) > 9) v = blend(v, (walk.width || 4) / 2 + kw - segDist([x, y], wl[i - 1], wl[i]), 5); }
    else if (wl) v = blend(v, d0 + 2.5 - dist([x, y], [door.x, door.y]), 5);
    for (const a of arms) v = a.joined ? blend(v, 4.6 - segDist([x, y], [a.t.x, a.t.y], [a.t.x * 0.55 + a.c.x * 0.45, a.t.y * 0.55 + a.c.y * 0.45]), 7) : Math.max(v, blob(a.t.x, a.t.y, 8, 5.6, 0, a.t.x)(x, y));
    return Math.min(v, line - 2.5 - y, F.ahead(x, y) + wrap);
  };
  if (shade && shade.r >= 13) isles.push(shade);
  const out = grow(bbOf([[F.bb[0] - d0 - 6, F.bb[1]], [F.bb[2] + d0 + 6, F.bb[3] + d0 + 6], ...isles.flatMap((t) => [[t.x - 9, t.y - 9], [t.x + 9, t.y + 9]]), ...(across ? wl : [])]), 1);
  const beside = lotSidesAt(Y), ring = shade && shade.r >= 13 ? blob(shade.x, shade.y, 5.6, 4.8, 0.4, shade.x) : null, beds = layBeds(Y, ring ? (x, y) => Math.max(f(x, y), ring(x, y)) : f, out, { only: (x, y) => Math.min(Y.gap(x, y, BED_GAP), F.ahead(x, y) + wrap + 4), soft: (x, y) => beside(x, y)[0] - 4.2, roll: [7, 2.4], strip: 3, thin: 1.3, min: 22 });
  const low = choose.one('low', ...F.un(du, F.far + 3));
  for (const c of F.corners) for (const B of beds) if (B.in(c.x + c.dx * 3, c.y + c.dy * 3) > 0.5) { const l = choose.all('tall', c.x + c.dx * 4, c.y + c.dy * 4), sp = (c.k !== first && l[1]) || l[0], r = sp.w / 2; shrubAt(Y, B, sp, c.x + c.dx * (r + 0.9), c.y + c.dy * (r + 0.9), 2.4); }
  for (const s of [-1, 1]) for (const B of beds) { const p = F.un(du + s * 4.3, Y.sq(door.x, door.y)[1] + 2.7); if (B.in(p[0], p[1]) > 0.8) { const sp = PLANT_BY_ID.bumi; if (choose.style === 'classic' && sp && Y.light(p[0], p[1]) !== 'S') shrubAt(Y, B, sp, p[0], p[1], 0.8, 0.7, 1.7); } }
  for (const B of beds) {
    if (ring && ring(shade.x, shade.y) > 0 && B.in(shade.x, shade.y) > 0 && B.area < 140) { underplant(Y, B, () => 9, (x, y) => ({ sp: choose.one('edge', x, y).id })); continue; }
    const row = shrubRow(Y, B, low, F.wall, low.w / 2 + 0.9);
    /* threes of a flowering shrub or a grass where the bed widens toward the tree */
    for (const a of arms) if (B.in(a.t.x, a.t.y) > 0) { const sp = choose.one(deep > 24 ? 'grass' : 'flower', a.t.x, a.t.y), k = Math.sign(du - Y.sq(a.t.x, a.t.y)[0]) || 1, q = a.joined ? [a.t.x * 0.62 + a.c.x * 0.38 + k * 4, a.t.y * 0.62 + a.c.y * 0.38] : [a.t.x + k * 4.5, a.t.y]; if (sp) shrubGroup(Y, B, sp, q[0], q[1], 3, 4); }
    const strip = wl && across && B.area < 130 && B.in(...F.un(du + (gu > du ? 1 : -1) * 6, Y.sq(door.x, door.y)[1] + 1.7)) > 0 && !B.open;
    if (strip) underplant(Y, B, () => 9, (x, y) => ({ sp: choose.one('edge', x, y).id }), { thin: 0.6 });
    else flowers(Y, B, choose, (x, y) => F.wall(x, y) - (row.length ? low.w + 1.1 : 1));
  }
}

/* ------------------------------------------------------------------ the back yard */
/* a frame standing on a wall: s along it, t out from it */
function frameAt(o, out) { const u = [-out[1], out[0]]; return { o, u, out, at: (s, t) => [o[0] + u[0] * s + out[0] * t, o[1] + u[1] * s + out[1] * t], st: (x, y) => { const dx = x - o[0], dy = y - o[1]; return [dx * u[0] + dy * u[1], dx * out[0] + dy * out[1]]; }, deg: Math.atan2(u[1], u[0]) * 180 / Math.PI }; }
/* above zero inside the rectangle r = [s1, s2, t1, t2] of a frame */
const inRect = (r, s, t) => { const dx = Math.max(r[0] - s, s - r[1]), dy = Math.max(r[2] - t, t - r[3]); return dx > 0 && dy > 0 ? -Math.hypot(dx, dy) : -Math.max(dx, dy); };
/* does the rectangle of a frame keep the margins everywhere? */
function rectFree(Y, F, r, m, ok) {
  const k = Math.max(2, Math.ceil((r[1] - r[0]) / 2)), l = Math.max(2, Math.ceil((r[3] - r[2]) / 2));
  for (const edge of [true, false]) for (let i = 0; i <= k; i++) for (let j = 0; j <= l; j++) { if ((!i || !j || i === k || j === l) !== edge) continue; const p = F.at(r[0] + (r[1] - r[0]) * i / k, r[2] + (r[3] - r[2]) * j / l); if (Y.gap(p[0], p[1], m) < 0 || (ok && !ok(p[0], p[1]))) return false; }
  return true;
}
/* the back door, or the middle of the longest wall away from the street */
function backDoor(Y) {
  const away = (d) => Y.sq(d.n[0], d.n[1])[1], ds = Y.doors.filter((d) => d.of === Y.home && d.k !== 'garage' && away(d) < 0.5).sort((p, q) => (away(q) < -0.5) - (away(p) < -0.5) || (q.k === 'slide') - (p.k === 'slide') || q.w - p.w);
  if (ds.length) return ds[0];
  let best = null;
  for (const w of wallsOf(Y.home.A)) { const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], q = Y.sq(w.n[0], w.n[1]); if (q[1] > -0.5 || Y.mass.some((o) => o !== Y.home && polyDist([m[0] + w.n[0], m[1] + w.n[1]], o.A) < 0.5)) continue; if (!best || w.L > best.L) best = { L: w.L, x: m[0], y: m[1], n: w.n, w: 3, k: 'wall', of: Y.home }; }
  return best;
}
/* the place people look at the garden from: the patio, the back door, or the middle of the street side when there is no house */
function hubOf(Y) {
  const seat = Y.items.concat(Y.old).find((i) => !i.gone && (i.nm === 'Patio' || i.type === 'patio' || i.type === 'deck'));
  if (seat) { const b = bbOf(seat.pts || itemPoly(seat)); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  if (Y.home) { const d = backDoor(Y) || { x: (Y.home.A[0][0]), y: Y.home.A[0][1], n: [0, -1] }; return [d.x + d.n[0] * 6, d.y + d.n[1] * 6]; }
  const b = bbOf(Y.P); return [(b[0] + b[2]) / 2, b[3] - 4];
}
/* the part of the yard behind the front of the house (all of it when there is no house) */
const behind = (Y) => { if (!Y.home) return () => 99; const F = facade(Y, 1); return (x, y) => F.far - 6 - Y.sq(x, y)[1]; };

function patioGarden(Y, choose, notes) {
  if (!Y.home) return void notes.push('Patio garden needs a house on the plan: the patio goes at its back door.');
  const d = backDoor(Y);
  if (!d) return void notes.push('Patio garden doesn’t fit: no wall of the house faces away from the street.');
  const F = frameAt([d.x, d.y], d.n), back = facade(Y, -1), M = { lot: 5, bld: 2.5, pave: 0.4, water: 3, wall: 2.5, thing: 1, trunk: 2.5, bed: 0.4, plant: 0.4 }, NEAR = Object.assign({}, M, { bld: -0.2 });
  const free = (r, m) => rectFree(Y, F, [r[0], r[1], 0.3, 1], NEAR) && rectFree(Y, F, [r[0], r[1], 3, r[3]], m || M);
  /* a dining terrace at the door and, where there is room, a lounge beyond it to one side; the largest that fits */
  let P = null;
  const west = (() => { const th = (Y.north + 247) * Math.PI / 180; return [Math.sin(th), -Math.cos(th)]; })();
  for (const [A, Q, B, C] of [[20, 14, 17, 16], [18, 13, 16, 14], [18, 13], [16, 12], [13, 12], [11, 10]]) {
    for (const m of [1, -1]) for (const off of [4.5, A / 2, 7, A - 4.5]) {
      const a = m > 0 ? [-off, A - off, 0, Q] : [off - A, off, 0, Q], b = B ? (m > 0 ? [a[0] - B * 0.42, a[0] + B * 0.58, Q - 4, Q - 4 + C] : [a[1] - B * 0.58, a[1] + B * 0.42, Q - 4, Q - 4 + C]) : null;
      if (!free(a, B ? undefined : Object.assign({}, M, { lot: 3 })) || (b && (!rectFree(Y, F, b, Object.assign({}, M, { lot: 6 })) || !rectFree(Y, F, [b[0], b[1], b[3], b[3] + 9], { lot: 1, bld: 1, water: 1 })))) continue;
      const c = F.at(...(b ? [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : [(a[0] + a[1]) / 2, Q / 2])), v = Math.min(18, -sdTo(Y.lot, c[0], c[1])) - Math.abs(off - 4.5) * 0.25;
      if (!P || v > P.v + 0.5) P = { v, a, b, m, A, Q };
    }
    if (P) break;
  }
  if (!P) return void notes.push('Patio garden doesn’t fit: it needs at least 11 × 10 ft of open ground behind the house.');
  const { a, b, m } = P, sd = (x, y) => { const [s, t] = F.st(x, y); return Math.max(inRect([a[0], a[1], -2, a[3]], s, t), b ? inRect(b, s, t) : -99); };
  const poly = (b ? (m > 0 ? [[a[0], 0], [a[1], 0], [a[1], a[3]], [b[1], a[3]], [b[1], b[3]], [b[0], b[3]], [b[0], b[2]], [a[0], b[2]]] : [[a[1], 0], [a[0], 0], [a[0], a[3]], [b[0], a[3]], [b[0], b[3]], [b[1], b[3]], [b[1], b[2]], [a[1], b[2]]]) : [[a[0], 0], [a[1], 0], [a[1], a[3]], [a[0], a[3]]]).map((q) => F.at(q[0], q[1]));
  Y.add('paveShape', { pts: poly, smooth: false, finish: choose.style === 'native' ? 'flagstone' : choose.style === 'easy' ? 'pavers' : 'stone', nm: 'Patio' });
  const last = b || a, little = !b && a[1] - a[0] < 16, wide = a[0] + a[1] >= 0 ? 1 : -1;   // on a small terrace the table stands on the wider side of the door, and the other side is the way out
  const gapS = b ? (m > 0 ? b[1] - 4 : b[0] + 4) : little ? (wide > 0 ? a[0] + 2.8 : a[1] - 2.8) : m > 0 ? a[1] - 4.5 : a[0] + 4.5, hub = F.at((last[0] + last[1]) / 2, (last[2] + last[3]) / 2), deep = b ? 6 : 5;
  /* the way out: over the far edge on to the lawn, or to a side of the terrace where the lot ends or something stands behind it */
  const way = { lot: 0, bld: 1, water: 1, thing: 0.5, wall: 0.5, bed: 0, plant: 0, trunk: 0.5 }, far = deep + 3.6, ways = [[gapS - 2.2, gapS + 2.2, last[3] + 0.4, last[3] + far], [a[1] + 0.4, a[1] + far, 2.2, 6.6], [a[0] - far, a[0] - 0.4, 2.2, 6.6]], out = Math.max(0, ways.findIndex((r) => rectFree(Y, F, r, way)));
  const exit = [[F.at(gapS, last[3]), F.at(gapS, last[3] + 16)], [F.at(a[1], 4.4), F.at(a[1] + 16, 4.4)], [F.at(a[0], 4.4), F.at(a[0] - 16, 4.4)]][out], [s1, s2, t1, t2] = ways[out];
  keepSpot(Y, [[s1 - (out === 1), t1 - !out], [s2 + (out === 2), t1 - !out], [s2 + (out === 2), t2], [s1 - (out === 1), t2]].map((q) => F.at(q[0], q[1])));
  /* furniture */
  const put = (type, s, t, rot, more) => { const p = F.at(s, t); return Y.add(type, Object.assign({ x: p[0], y: p[1], w: T[type].d.w, h: T[type].d.h, rot: rot + F.deg }, more), 'seat'); };
  const cx = b ? (a[0] + a[1]) / 2 + m * 2.4 : (a[0] + a[1]) / 2;
  if (little) put('table_round', wide > 0 ? a[1] - 3.9 : a[0] + 3.9, a[3] - 3.9, 0); else put('table_rect', cx, a[3] / 2 + (b ? 0 : 0.6), 0);
  if (b) { const lx = (b[0] + b[1]) / 2 - m * Math.min(1.5, (b[1] - b[0]) / 2 - 6.8), ly = (b[2] + b[3]) / 2 + 0.6; put('firetable', lx, ly, 0, { w: 4, h: 4 }); put('sofa', lx, ly + (b[3] - b[2] > 15 ? 5 : 4.6), 180); put('chair', lx - 5.2, ly, -90); put('chair', lx + 5.2, ly, 90); }
  if (b) put('grill', m > 0 ? (b[0] + a[0]) / 2 : (b[1] + a[1]) / 2, b[2] + 1.6, 0); else if (!little) put('grill', m > 0 ? a[0] + 1.7 : a[1] - 1.7, a[3] - 3.2, m > 0 ? -90 : 90);
  /* a shade tree on the afternoon side: west or south-west of the seats */
  const round = [hub[0] - 48, hub[1] - 48, hub[0] + 48, hub[1] + 48], yard = behind(Y);
  const sunny = (x, y, sp) => { const r = sp.w / 2, q = [x - hub[0], y - hub[1]], L = Math.hypot(...q) || 1, p = -sd(x, y); if (p < Math.max(4, r - 4) || p > 24 || L < r + (b ? 7 : 5) || yard(x, y) < 0 || segDist([x, y], exit[0], exit[1]) < r * 0.45 + 4) return -1e6; return (q[0] * west[0] + q[1] * west[1]) / L * 10 - Math.abs(p - Math.max(5, r - 3)); };
  const reach = (() => { let t = 0; while (t < 120 && sdTo(Y.lot, ...F.at(0, t + 2)) < 0) t += 2; return t; })();
  const tree = treeFor(Y, choose.all('shade', hub[0], hub[1]).filter((sp) => sp.w / 2 <= clamp(reach * 0.23, 8, 17.6)).concat(choose.all('small', hub[0], hub[1])), round, sunny, -14);
  if (tree) addTree(Y, tree);
  /* beds around the paving, open where people walk out on to the lawn */
  const corner = b ? F.at(m > 0 ? a[1] : a[0], a[3]) : null;
  const f = (x, y) => { const [s, t] = F.st(x, y); let v = deep + sd(x, y); if (corner) v = blend(v, 7 - dist([x, y], corner), 4); if (tree && tree.r <= 13) v = blend(v, 4.5 - dist([x, y], [tree.x, tree.y]), 6); return !out && t > last[3] - 1.5 ? Math.min(v, Math.abs(s - gapS) - 3.1 - Math.max(0, t - last[3]) * 0.3) : v; };
  const beds = layBeds(Y, f, grow(bbOf(poly), 14), { only: (x, y) => Math.min(Y.gap(x, y, BED_GAP), back.ahead(x, y) + 1), roll: [5, 2], strip: 3, thin: 1.4, min: 18 });
  /* taller shrubs by the wall and toward the neighbours, medium ones along the far side, flowers in front */
  const tall = choose.all('tall', ...F.at(a[0] - 2, 3)), mid = choose.all('flower', ...hub), wallD = back.wall;
  for (const B of beds) {
    for (const [s, k] of [[a[0], -1], [a[1], 1]]) { const p = F.at(s + k * (tall[0].w / 2 + 0.6), tall[0].w / 2 + 0.9); if (B.in(p[0], p[1]) > 0) shrubGroup(Y, B, choose.one('tall', p[0], p[1]), p[0], p[1], b ? 2 : 1, 2.5); }
    const sp = mid[0].id === tall[0].id ? mid[1] || mid[0] : mid[0];
    if (sp && B.area > 60) { const far = F.at(m > 0 ? (b ? b[0] - 3 : a[0] - 3) : (b ? b[1] + 3 : a[1] + 3), last[3] - 3), other = F.at(m > 0 ? last[1] + 3 : last[0] - 3, last[3] - 2); for (const p of [far, other]) if (B.in(p[0], p[1]) > -1) shrubGroup(Y, B, choose.all('flower', p[0], p[1]).find((q) => q.id !== tall[0].id) || sp, p[0], p[1], 3, 3); }
    flowers(Y, B, choose, (x, y) => Math.min(wallD(x, y) - 1, -sd(x, y) - 0.4), { edge: false, deep: 4.2 });
  }
}

/* ------------------------------------------------------------------ pollinator garden */
const POLLINATOR = {
  classic: { F: ['syno:28 eupu:22 baau:22 phpa:28', 'ecpu:34 agfo:22 lisp:22 pymu:22', 'sane:26 astu:26 ruhi:26 cove:22'] },
  native: { F: ['eupu:20 scsc:28 syno:28 baau:24', 'ecpu:30 pedi:24 soru:22 pymu:24', 'astu:36 ruhi:34 cove:30'], P: ['eupu:36 phpa:40 chla:24', 'pedi:38 modi:30 pymu:32', 'pedi:60 chla:40'] },
  easy: { F: ['scsc:40 baau:26 soru:34', 'ecpu:42 pymu:26 pedi:32', 'astu:34 ruhi:36 cove:30'] },
  any: { P: ['eupu:36 phpa:40 chla:24', 'pedi:38 modi:30 pymu:32', 'alsc:34 pecr:30 pedi:36'] },
};
/* the distance to the two nearest sides of the lot that are not next to the street */
const lotEdges = (Y) => wallsOf(Y.P).filter((w) => w.L > 4 && !(Y.site.street !== 'none' && w.n[1] > 0.5));   // the side and back lines
function lotSidesAt(Y) {
  const E = lotEdges(Y);
  return (x, y) => { let a = 999, b = 999, wa = null; for (const w of E) { const d = segDist([x, y], w.a, w.b); if (d < a) { if (!wa || Math.abs(wa.u[0] * w.u[1] - wa.u[1] * w.u[0]) > 0.35) b = a; a = d; wa = w; } else if (d < b && Math.abs(wa.u[0] * w.u[1] - wa.u[1] * w.u[0]) > 0.35) b = d; } return [a, b]; };
}
/* hours of sun, worked out once for every few feet */
const sunMap = (Y) => { const C = new Map(); return (x, y) => { const i = Math.round(x / 4), j = Math.round(y / 4), k = i * 4096 + j; let v = C.get(k); if (v === undefined) C.set(k, v = Y.sun(i * 4, j * 4)); return v; }; };
function pollinatorGarden(Y, choose, notes) {
  const hub = hubOf(Y), sun = sunMap(Y), sides = lotSidesAt(Y), yard = behind(Y), all = bbOf(Y.P), box = [Math.max(all[0], hub[0] - 110), Math.max(all[1], hub[1] - 110), Math.min(all[2], hub[0] + 110), Math.min(all[3], hub[1] + 110)], step = clamp(Math.sqrt((box[2] - box[0]) * (box[3] - box[1])) / 40, 1.5, 4);
  /* the sunniest place with room, by a back corner or side of the lot when it can be */
  let at = null, Z = null;
  for (const z of [{ rc: 4.6, R: 10.4, arm: 34, band: 6.5 }, { rc: 4, R: 8.6, arm: 24, band: 5.5 }, { rc: 3.4, R: 7, arm: 15, band: 4.5 }]) {
    const near = { bld: z.R + 2, pave: z.rc + 4.5, door: z.R, water: z.R, thing: z.R, bed: z.R - 1, wall: z.rc + 3.5, plant: z.rc + 4, tree: z.rc + 2 };
    for (const back of [true, false]) if (!at) at = bestSpot(box, step, (x, y) => Math.min(-sdTo(Y.lot, x, y) - z.rc - 4, Y.gap(x, y, near), back ? yard(x, y) - 4 : 9), (x, y) => { const [a, b] = sides(x, y), D = dist([x, y], hub), h = sun(x, y); return Math.min(h, 8) * 2.2 - Math.abs(a - z.rc - 8) * 0.28 - Math.min(20, Math.abs(b - z.rc - 9)) * 0.2 - Math.max(0, D - 45) * 0.08 - Math.max(0, 22 - D) * 0.3; });
    if (at) { Z = z; break; }
  }
  if (!at) return void notes.push('Pollinator garden doesn’t fit: it needs about 16 × 16 ft of open ground.');
  const c = [at.x, at.y], h = Y.sun(...c), li = h >= 5 ? 'F' : 'P', mix = (POLLINATOR[choose.style][li] || POLLINATOR.any.P).map(mixFrom), corner = sides(...c), edge = corner[0] < Z.rc + 14, L = dist(hub, c) || 1, to = [(hub[0] - c[0]) / L, (hub[1] - c[1]) / L];
  if (h < 6) notes.push(`Pollinator garden: the sunniest open place gets about ${Math.round(h)} hours of sun, so it has plants for part shade.`);
  const lotD = (x, y) => -sdTo(Y.lot, x, y);
  const bedFor = (u) => { const shape = blob(c[0], c[1], Z.R * 1.16, Z.R * 0.98, Math.atan2(u[1], u[0]) + Math.PI / 2, c[0]); return (x, y) => { const v = shape(x, y); if (!edge) return v; const l = lotD(x, y), D = dist([x, y], c); return D > Z.arm + 3 ? -9 : blend(v, Math.min(Z.band - l, Z.arm - D, sides(x, y)[0] < Z.band + 2 ? 99 : -1), 8); }; };
  /* the way in is from the patio, or as near to that as there is open ground in front of the bed */
  const inFrom = (u, wide) => { const f = bedFor(u), at = (d) => [c[0] + u[0] * d, c[1] + u[1] * d]; let d = Z.rc; while (d < Z.R * 2.4 && f(...at(d)) > 0) d += 0.5; for (let e = 0.5; e <= 5; e += 1.5) if (Y.gap(...at(d + e), { lot: 0, bld: 0, water: 0, thing: 0, wall: 0, bed: 0, plant: 0, trunk: 0 }) < 1.6 + e * wide) return 0; return d < Z.R * 2.4 ? d : 0; };
  const dirs = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6].map((k) => { const s = Math.sin(k * Math.PI / 6), q = Math.cos(k * Math.PI / 6); return [to[0] * q - to[1] * s, to[1] * q + to[0] * s]; });
  const u = dirs.find((q) => inFrom(q, 0.5)) || dirs.find((q) => inFrom(q, 0)) || to, f = bedFor(u), mouth = inFrom(u, 0);
  if (mouth) keepSpot(Y, [[1.5, -2], [6, -2], [6, 2], [1.5, 2]].map(([d, s]) => [c[0] + u[0] * (mouth + d) - u[1] * s, c[1] + u[1] * (mouth + d) + u[0] * s]));
  const pathD = (x, y) => Math.max(Z.rc - dist([x, y], c), 2 - segDist([x, y], c, [c[0] + u[0] * (mouth ? mouth + 4 : 30), c[1] + u[1] * (mouth ? mouth + 4 : 30)])), only = (x, y) => Math.min(Y.gap(x, y, Object.assign({}, BED_GAP, { pave: 1.5, bld: 3, plant: 0.6, tree: 0.3 })));
  const beds = layBeds(Y, f, boxAt(c[0], c[1], (edge ? Z.arm : Z.R * 1.2) + 4), { only, soft: roundHouse(Y), roll: [10, 2.2], strip: 3, thin: 1.6, min: 60 }).filter((B) => B.in(c[0], c[1]) > 0 || dropBed(Y, B)), B = beds[0];
  if (!B) return void notes.push('Pollinator garden doesn’t fit: it needs about 16 × 16 ft of open ground.');
  B.it.nm = 'Pollinator bed';
  /* a round place to sit inside it, reached by a gravel path */
  let end = Z.rc; while (end < 40 && B.in(c[0] + u[0] * end, c[1] + u[1] * end) > 0) end += 0.25;
  const pave = region(pathD, boxAt(c[0], c[1], Z.R * 2.4), { cell: 0.45, only: (x, y) => Math.min(Math.max(B.in(x, y), end + 0.9 - (x - c[0]) * u[0] - (y - c[1]) * u[1]), Y.gap(x, y, { lot: 0.4, bld: 1, pave: 0, water: 1, thing: 0.5, wall: 0.5, plant: 0.3, trunk: 1.5 })), min: 20 })[0];
  if (pave) Y.add('paveShape', Object.assign(fitOutline(pave.ring, 0.12), { finish: 'gravel', nm: 'Garden path' }));
  const n0 = [-u[1], u[0]], deg = Math.atan2(u[1], u[0]) * 180 / Math.PI - 90, put = (type, along, side, rot, more) => { const D = T[type].d, R = D.r || Math.hypot(D.w, D.h) / 2; if (Y.gap(c[0] + u[0] * along + n0[0] * side, c[1] + u[1] * along + n0[1] * side, { lot: R + 0.3, bld: R, water: R, wall: R, thing: R + 0.2, plant: R, trunk: R + 0.5 }) >= 0) return Y.add(type, Object.assign({ x: c[0] + u[0] * along + n0[0] * side, y: c[1] + u[1] * along + n0[1] * side }, T[type].kind === 'box' ? { w: T[type].d.w, h: T[type].d.h, rot } : { r: T[type].d.r }, more)); };
  put('bench', -(Z.rc - 1.7), 0, deg);
  put('birdbath', 0.4, Z.rc - 1.4, 0, { r: 1.2 });
  put('beehotel', -(Z.rc + 1.4), -Z.rc * 0.5, deg);
  put('puddler', Z.rc * 0.55, -(Z.rc + 1.3), 0);
  /* the sign stands in the bed beside the path, where one comes in; outside it would be in the way */
  const spot = [end - 1.5, end - 2.4, end - 3.3, Z.rc + 1.5].flatMap((d) => [[d, 3.2], [d, -3.2]]).find(([d, e]) => B.in(c[0] + u[0] * d + n0[0] * e, c[1] + u[1] * d + n0[1] * e) > 0.7); if (spot) put('sign', spot[0], spot[1], deg);
  /* tall ones at the back, low ones along the lawn and the path */
  const back = (x, y) => (edge ? lotD(x, y) : Z.R + (x - c[0]) * u[0] + (y - c[1]) * u[1]), hole = (x, y) => -pathD(x, y), T1 = edge ? 6.2 : Z.R * 0.62;
  underplant(Y, B, (x, y) => Math.min(hole(x, y) - 1.2, T1 - back(x, y), hole(x, y) - 2.6), mix[0]);
  underplant(Y, B, (x, y) => Math.min(hole(x, y) - 3, B.lawnD(x, y) - 3.2, back(x, y) - T1 - 0.1), mix[1]);
  underplant(Y, B, (x, y) => Math.min(hole(x, y) - 0.3, back(x, y) - T1 - 0.1, Math.max(3.1 - B.lawnD(x, y), 2.9 - hole(x, y))), mix[2]);
}

/* ------------------------------------------------------------------ kitchen garden */
const CROPS = { F: ['soly:45 caan:30 ocba:25', 'cusa:35 phvu:40 ocba:25', 'lasa:30 daca:25 pisa:25 spol:20', 'abes:40 some:30 viun:30', 'alce:30 beet:25 daca:25 lasa:20', 'thvu:25 orvu:20 saof:20 saro:20 laan:15'], P: ['brok:25 bevu:25 lasa:30 spol:20', 'pecr:35 alsc:30 cosa:35'] };
const PLOT = 'Kitchen garden floor';
function kitchenGarden(Y, choose, notes) {
  const hub = hubOf(Y), sun = sunMap(Y), sides = lotSidesAt(Y), yard = behind(Y), all = bbOf(Y.P), box = [Math.max(all[0], hub[0] - 110), Math.max(all[1], hub[1] - 110), Math.min(all[2], hub[0] + 110), Math.min(all[3], hub[1] + 110)], step = clamp(Math.sqrt((box[2] - box[0]) * (box[3] - box[1])) / 40, 1.5, 4);
  /* square to the nearest side of the lot */
  const turns = [...new Set([Y.rot, ...wallsOf(Y.P).filter((w) => w.L > 25).map((w) => { let a = Math.atan2(w.u[1], w.u[0]) * 180 / Math.PI; a = ((a % 90) + 90) % 90; return a > 45 ? a - 90 : a; })].map((a) => Math.round(a * 2) / 2))].slice(0, 4);
  const near = { lot: 1.2, bld: 6, pave: 3, door: 2, water: 4, thing: 2, bed: 2, home: PASSAGE, wall: 0.8, plant: 1.5, tree: 3 };
  let best = null;
  for (const [cols, rows] of [[2, 3], [2, 2], [1, 3], [1, 2]]) {
    const w = 6 + cols * 8 + (cols - 1) * 4, h = 6.5 + rows * 4 + (rows - 1) * 3, half = Math.min(w, h) / 2;
    for (const a of turns) {
      const r = a * Math.PI / 180, F = (x, y) => ({ at: (s, t) => [x + s * Math.cos(r) - t * Math.sin(r), y + s * Math.sin(r) + t * Math.cos(r)] }), rect = [-w / 2, w / 2, -h / 2, h / 2];
      const spot = bestSpot(box, step, (x, y) => (Math.min(-sdTo(Y.lot, x, y) - half - 1, Y.gap(x, y, { bld: half + 5, pave: half + 2, water: half + 3, thing: half + 1, bed: half + 1, tree: half + 2 }), yard(x, y) - h / 2 + 3) >= 0 && rectFree(Y, F(x, y), rect, near) ? 1 : -1), (x, y) => { const [p, q] = sides(x, y), D = dist([x, y], hub), hrs = sun(x, y); return Math.min(hrs, 8.5) * 2.4 - Math.abs(p - half - 1.5) * 0.3 - Math.min(20, Math.abs(q - Math.max(w, h) / 2 - 1.5)) * 0.2 - Math.max(0, D - 40) * 0.08; });
      if (spot && (!best || spot.v > best.v + 0.4)) best = Object.assign(spot, { F: F(spot.x, spot.y), a, cols, rows, w, h });
    }
    if (best) break;
  }
  if (!best) return void notes.push('Kitchen garden doesn’t fit: it needs 14 × 18 ft of open ground.');
  const { F, cols, rows, w, h, a } = best, hrs = Y.sun(best.x, best.y), li = hrs >= 5.5 ? 'F' : 'P', to = [hub[0] - best.x, hub[1] - best.y], front = F.at(0, 1), toward = (to[0] * (front[0] - best.x) + to[1] * (front[1] - best.y)) >= 0 ? 1 : -1;
  /* the gate is on the side toward the patio, unless something stands in front of it there and the other side is open */
  const before = (d) => rectFree(Y, F, d > 0 ? [-2.5, 2.5, h / 2 + 0.5, h / 2 + 5] : [-2.5, 2.5, -h / 2 - 5, -h / 2 - 0.5], { lot: 0, bld: 1, water: 1, thing: 0, bed: 0, wall: 0.5, plant: 0, trunk: 1 }), dir = before(toward) || !before(-toward) ? toward : -toward;
  if (hrs < 6) notes.push(`Kitchen garden: the sunniest open place gets about ${Math.round(hrs)} hours of sun, so it has leafy crops and herbs instead of tomatoes.`);
  const P = (s, t) => F.at(s, t * dir), rot = a + (dir < 0 ? 180 : 0), ring = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map((q) => P(q[0], q[1]));
  Y.add('paveShape', { pts: ring, smooth: false, finish: 'gravel', nm: PLOT });
  let k = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const p = P(-w / 2 + 3 + 4 + i * 12, -h / 2 + 3 + 2 + j * 7), l = CROPS[li]; Y.add('annual', Object.assign({ x: p[0], y: p[1], w: 8, h: 4, rot, form: 'rect', edge: 'wood', rows: true }, mixFrom(l[k++ % l.length])), 'planted'); }
  Y.add('fence', { pts: [...ring, ring[0]], style: 'picket', height: 4 });
  const g = P(0, h / 2); Y.add('gate', { x: g[0], y: g[1], w: 4, h: 2, rot, style: 'picket', leaves: 1 });
  keepSpot(Y, [[-2.5, h / 2], [2.5, h / 2], [2.5, h / 2 + 5], [-2.5, h / 2 + 5]].map((q) => P(q[0], q[1])));
  /* work things outside the fence, on whichever side has room */
  const outside = (type, tries) => { const d = T[type].d; for (const [s, t, r] of tries) { const c = P(s, t), G = { at: (p, q) => { const th = (rot + r) * Math.PI / 180; return [c[0] + p * Math.cos(th) - q * Math.sin(th), c[1] + p * Math.sin(th) + q * Math.cos(th)]; } }; if (rectFree(Y, G, [-d.w / 2 - 0.4, d.w / 2 + 0.4, -d.h / 2 - 0.4, d.h / 2 + 0.4], { lot: 0.5, bld: 1, pave: 0.2, water: 2, thing: 0.4, bed: 0.4, plant: 0.4, wall: 0.4, door: -0.4, trunk: 1.5 })) { Y.add(type, { x: c[0], y: c[1], w: d.w, h: d.h, rot: rot + r }); return true; } } return false; };
  outside('compost', [[w / 2 + 2.9, -h / 2 + 6.2, 90], [-w / 2 - 2.9, -h / 2 + 6.2, -90]]);
  outside('potting', [[-w / 2 + 3.4, h / 2 + 2.2, 0], [w / 2 - 3.4, h / 2 + 2.2, 0]]);
}

/* ------------------------------------------------------------------ privacy planting */
function privacy(Y, choose, notes) {
  const hub = hubOf(Y), yard = behind(Y), lotD = (x, y) => -sdTo(Y.lot, x, y), sides = lotSidesAt(Y), all = bbOf(Y.P), box = [Math.max(all[0], hub[0] - 130) - 2, Math.max(all[1], hub[1] - 130) - 2, Math.min(all[2], hub[0] + 130) + 2, Math.min(all[3], hub[1] + 130) + 2];
  const alt = choose.all('flower', hub[0], hub[1] - 20)[0], put = [];
  const room = (R, isTree) => (x, y) => { let g = Math.min(lotD(x, y) - R - 0.2, Y.gap(x, y, { bld: isTree ? Math.max(15.2, R + 0.3) : R + 1 + PASSAGE, pave: isTree ? 3 : R + 0.4, door: R, wall: R * 0.85, water: R + 1, thing: R, bed: R * 0.6, home: R + 1 + PASSAGE, plant: R * 0.8, planted: R })); for (const o of Y.things) if (o.cat === 'tree') g = Math.min(g, dist([x, y], o.c) - (o.r + R) * 0.72); else if (o.it && o.it.nm === PLOT) g = Math.min(g, sdTo(o, x, y) - R - 0.4); return g; };   // crops keep their sun
  /* along the sides and the back, nearest the patio first: evergreens in staggered groups of three to five, flowering shrubs between the groups */
  const along = (sp) => { const r = sp.w / 2, tree = T[sp.t].tree, off = r + 0.6, runs = linesAt((x, y) => 2 * off - lotD(x, y), off, box, (x, y) => yard(x, y) > 4 && lotD(x, y) < off + 1 && Math.abs(sides(x, y)[0] - lotD(x, y)) < 0.8 && room(r, tree)(x, y) >= -0.4); return { sp, r, tree, runs, near: runs.flat().filter((p) => dist(p, hub) < 45).length }; };
  /* a narrower evergreen when that one leaves room to walk by the patio, or a lawn between the two sides of a narrow lot, and the first choice doesn't */
  const lines = choose.all('screen', hub[0], hub[1] - 20).filter((sp, i, l) => !i || sp.w < l[0].w).map(along), most = Math.max(...lines.map((l) => l.near)), some = lines.filter((l) => l.near >= most * 0.6);
  const hy = lotD(hub[0], hub[1] - 10) > 0 ? hub[1] - 10 : hub[1], reach = (k) => { let d = 0; while (d < 130 && lotD(hub[0] + k * d, hy) > 0) d++; return d; }, wide = reach(-1) + reach(1), roomy = (l) => wide - 5 * l.r - 6 >= Math.min(20, wide * 0.4), line = some.find(roomy) || some[0], { sp, r, tree, runs } = line;
  const spots = []; for (const run of runs) { const L = (run.length - 1) * 0.4; if (L < r * 1.5) continue; for (let d = 0, i = 0; d <= L; i++) { const g = i % 6 > 3, q = g ? alt : sp, R = q.w / 2, p = run[Math.round(d / 0.4)]; spots.push({ p, i, sp: q, R, g }); d += g ? (i % 6 === 5 ? r + R : R * 2) * 0.92 : (i % 6 === 3 ? r + R : r * 1.72); } }
  spots.sort((p, q) => dist(p.p, hub) - dist(q.p, hub));
  const inward = (x, y, d) => { const e = 0.5, gx = lotD(x + e, y) - lotD(x - e, y), gy = lotD(x, y + e) - lotD(x, y - e), L = Math.hypot(gx, gy) || 1; return [x + gx / L * d, y + gy / L * d]; };
  /* too narrow for a row on both sides: only the side with more of it by the patio, and the back */
  const flank = (q) => inward(q.p[0], q.p[1], 1)[0] - q.p[0], by = (k) => spots.filter((q) => flank(q) * k > 0.7 && dist(q.p, hub) < 45).length, drop = roomy(line) ? 0 : by(1) >= by(-1) ? -1 : 1;
  let ever = 0;
  for (const q of spots.filter((z) => flank(z) * drop <= 0.7).slice(0, 40)) {
    if (ever >= 14) break;
    const c = inward(q.p[0], q.p[1], q.g ? q.R - r + (q.i % 2 ? 1.6 : 0) : q.i % 2 ? r * 0.5 : 0), s = settle(c[0], c[1], room(q.R, !q.g && tree), 4);
    if (!s) continue;
    if (!q.g) ever++;
    put.push({ x: s[0], y: s[1], r: q.R, g: q.g }); if (!q.g && tree) addTree(Y, { sp: q.sp, x: s[0], y: s[1], r: q.R }); else Y.add(q.sp.t, { x: s[0], y: s[1], r: q.R, sp: q.sp.id });
  }
  if (!ever) return void notes.push('Privacy planting doesn’t fit: there is no open stretch along the side or back line for evergreens.');
  if (ever < 3) notes.push(`Privacy planting: there is room for only ${ever < 2 ? 'one evergreen' : 'two evergreens'}.`);
  /* a corner of the lot with plants on both of its sides is planted as well: a band along the lines, up to the nearest plant each way */
  const E = lotEdges(Y), own = put.map((q) => { let d = 99, e = -1; E.forEach((w, i) => { const D = segDist([q.x, q.y], w.a, w.b); if (D < d) { d = D; e = i; } }); return e; }), nooks = [];
  E.forEach((w, i) => E.forEach((z, j) => {
    if (i === j || dist(w.b, z.a) > 0.5 || Math.abs(w.u[0] * z.u[1] - w.u[1] * z.u[0]) < 0.35) return;
    const near = (e) => Math.min(99, ...put.filter((q, k) => own[k] === e).map((q) => dist([q.x, q.y], w.b)));
    if (Math.max(near(i), near(j)) < r + 24) nooks.push({ c: w.b, w, z, dw: near(i), dz: near(j) });
  }));
  const nook = (x, y, wide) => { let v = -9; for (const q of nooks) { const a = segDist([x, y], q.w.a, q.w.b), b = segDist([x, y], q.z.a, q.z.b); v = Math.max(v, Math.min(wide - Math.min(a, b), (a < b ? q.dw : q.dz) - dist([x, y], q.c))); } return v; };
  const f = (x, y) => { let v = -9, n0 = 99; for (const q of put) { const D = dist([x, y], [q.x, q.y]); n0 = Math.min(n0, D - q.r); v = v === -9 ? q.r * (q.g ? 1.25 : 0.95) + 1 - D : blend(v, q.r * (q.g ? 1.25 : 0.95) + 1 - D, 5); } return Math.max(v, Math.min(7 - lotD(x, y), 2.2 - n0), nook(x, y, 9)); };   // out to the lot line, and into its corners
  /* the curves close up between two plants, and just past the last one */
  const fill = (x, y) => { let a = 99, b = 99; for (const q of put) { const d = dist([x, y], [q.x, q.y]) - q.r; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.max(Math.min(10.5, r * 1.72 + 3.5) - b, 3 - a, nook(x, y, 15)); };
  const beds = layBeds(Y, f, grow(bbOf(put.map((q) => [q.x, q.y])), 26), { only: (x, y) => Y.gap(x, y, Object.assign({}, BED_GAP, { pave: 1, bld: 2 })), soft: roundHouse(Y), stand: (x, y) => Math.min(Y.gap(x, y, { bld: 0 }), lotD(x, y)), roll: [10, 2.2], fill, strip: 3, thin: 1.4, min: 30 }).filter((B) => put.some((q) => B.in(q.x, q.y) > 0) || dropBed(Y, B));
  for (const B of beds) underplant(Y, B, (x, y) => { let g = 99; for (const q of put) if (!q.g) g = Math.min(g, dist([x, y], [q.x, q.y]) - q.r * 0.75); return Math.min(g, 4.5 - B.lawnD(x, y)); }, (x, y, area) => asMix(choose.all('front', x, y).slice(0, area > 60 ? 2 : 1)), { min: 20, thin: 1 });
}

/* ------------------------------------------------------------------ putting a layout on the plan */
const STARTERS = {
  front: { name: 'Front yard', make: frontYard },
  patio: { name: 'Patio garden', make: patioGarden },
  kitchen: { name: 'Kitchen garden', make: kitchenGarden },
  pollinator: { name: 'Pollinator garden', make: pollinatorGarden },
  privacy: { name: 'Privacy planting', make: privacy },
};
/* Adds layouts to a design. opt: style (a key of PLANT_STYLES), ids (what the new ids start with: a plan with the ids of its preview looks just like it). A layout that is already
 * there is taken off first, and stays when there is no room for it any more. Gives back what was added, and a note { k, t } for each layout that could not be placed as usual */
function applyStarters(st, kinds, opt) {
  const o = opt || {}, on = Object.keys(STARTERS).filter((k) => kinds.includes(k)), was = st.items;
  st.items = was.filter((i) => !on.includes(i.sl));
  const floors = was.filter((i) => i.nm === 'Patio' && i.pts && on.includes(i.sl)).map((i) => i.pts), loose = floors.length ? (i) => floors.some((P) => inPoly(itemCenter(i), P)) : null;
  const make = (ways) => {
    const Y = yardOf(st, loose, ways), notes = [], choose = chooser(Y, o.style), done = [];
    for (const k of on) {
      const n0 = Y.items.length, own = [];
      STARTERS[k].make(Y, choose, own);
      for (const it of Y.items.slice(n0)) it.sl = k;
      if (k === 'front' || k === 'patio') for (const o of Y.things) if (o.cat === 'bed' && o.it.sl === k) o.cat = 'home';
      if (Y.items.length > n0) done.push(k);
      for (const t of own) notes.push({ k, t });
    }
    return { Y, notes, done, shut: Y.spots.filter((s, k) => !walkFrom(Y, k)).length };
  };
  let made = make(false);
  if (made.shut) { const again = make(true); if (again.shut < made.shut && again.done.length >= made.done.length) made = again; }   // something is shut in: once more, with the ways kept open
  const { Y, notes, done } = made;
  const stay = on.filter((k) => !done.includes(k) && was.some((i) => i.sl === k));
  if (stay.length) { st.items = was; const A = applyStarters(st, on.filter((k) => !stay.includes(k)), o); A.notes = notes.filter((q) => stay.includes(q.k)).map((q) => ({ k: q.k, t: q.t + ' The one on the plan stays.' })).concat(A.notes); return A; }
  const r2 = (v) => Math.round(v * 100) / 100, items = Y.items.map((it, i) => {
    const c = Object.assign({ id: o.ids ? o.ids + i : uid() }, it);
    if (c.pts) c.pts = c.pts.map((p) => Y.toPage(p).map(r2));
    else { [c.x, c.y] = Y.toPage([c.x, c.y]).map(r2); if (T[c.type].kind === 'box') c.rot = Math.round((((c.rot || 0) + Y.deg) % 360) * 10) / 10; }
    return c;
  });
  /* sprinkler heads, valve boxes and lights stay where they are: say how many end up under new paving */
  const buried = {};
  for (const h of was) if (T[h.type].sys && !h.hidden && ['circle', 'box'].includes(T[h.type].kind)) { const P = items.find((i) => i.type === 'paveShape' && inPoly([h.x, h.y], shapePoly(i.pts, i.smooth))), t = T[h.type].sys === 'light' ? ['light', 'lights'] : T[h.type].kind === 'circle' ? ['sprinkler head', 'sprinkler heads'] : ['irrigation box', 'irrigation boxes']; if (P) { const B = (buried[P.sl] = buried[P.sl] || {}); (B[t[0]] = B[t[0]] || { n: 0, t }).n++; } }
  for (const [k, B] of Object.entries(buried)) { const l = Object.values(B), c = l.reduce((q, w) => q + w.n, 0); notes.push({ k, t: `${STARTERS[k].name}: ${oneOf(l.map((w) => `${w.n} ${w.t[w.n === 1 ? 0 : 1]}`))} ${c === 1 ? 'is' : 'are'} under the new paving. Move ${c === 1 ? 'it' : 'them'}.` }); }
  /* a new bed goes under everything that stood there before, so that nothing disappears under its mulch */
  const old = new Set(st.items), flat = (i) => i.bg || ['lawn', 'lawnShape', 'ground'].includes(i.type);
  for (const it of items) {
    const b = T[it.type].band || 0; let at = st.items.length;
    while (at > 0 && (T[st.items[at - 1].type].band || 0) > b) at--;
    if (it.type === 'bedShape' && !it.drift) { const B = bbox(it), near = (o) => { const q = bbox(o); return old.has(o) && layerOf(o) === 'design' && q.x1 < B.x2 && q.x2 > B.x1 && q.y1 < B.y2 && q.y2 > B.y1; }, k = st.items.findIndex((o) => !flat(o) && near(o)); let low = at; while (low > 0 && !(flat(st.items[low - 1]) && near(st.items[low - 1]))) low--; if (k >= 0) at = Math.min(at, Math.max(k, low)); }
    st.items.splice(at, 0, it);
  }
  return { items, notes, done };
}

/* ------------------------------------------------------------------ choosing a layout: a step of the project setup, and a dialog for an open design */
const STARTER_ART = {
  front: '<path d="M8 5h32v11H8z"/><path class="st" d="M4 38.5H44"/><path d="M24 16v20" fill="none"/><path d="M9 20c4-2 8-1 10 1s-1 4-5 4-8-3-5-5zM29 21c3-2 8-1 9 1s-2 3-5 3-6-2-4-4z"/><circle cx="12" cy="31" r="3.6"/>',
  patio: '<path d="M6 28h36v9H6z"/><path d="M15 28V16h18v12z" fill="none"/><path d="M15 22h18M21 16v6M27 22v6" fill="none"/><circle cx="9.5" cy="20" r="4.2"/><circle cx="38.5" cy="21" r="3.4"/><circle cx="24" cy="8.5" r="3.4"/><circle cx="34" cy="10" r="2.4"/>',
  kitchen: '<path d="M6 5h36v30H28M20 35H6V5" fill="none" stroke-dasharray="3 2.4"/><path d="M11 10h11v8H11zM26 10h11v8H26zM11 22h11v8H11zM26 22h11v8H26z"/><path d="M11 14h11M26 14h11M11 26h11M26 26h11" fill="none"/>',
  pollinator: '<path d="M6 21C6 10 16 5 26 6s17 7 16 16-12 13-21 12S6 30 6 21z"/><path d="M6 27c8-1 12-8 18-8s10 6 18 4" fill="none" stroke-dasharray="3 2.4"/><circle cx="18" cy="13" r="1.6"/><circle cx="25" cy="11" r="1.6"/><circle cx="33" cy="14" r="1.6"/><circle cx="17" cy="28" r="1.6"/><circle cx="26" cy="27" r="1.6"/><circle cx="33" cy="29" r="1.6"/>',
  privacy: '<path d="M4 5h40M44 5v32" fill="none" stroke-dasharray="3 2.4"/><circle cx="10" cy="13" r="5"/><circle cx="20.5" cy="13" r="5"/><circle cx="31" cy="13" r="5"/><circle cx="36.5" cy="23" r="5"/><circle cx="36.5" cy="33" r="4.4"/><path d="M10 10.5v5M7.5 13h5M20.5 10.5v5M18 13h5M31 10.5v5M28.5 13h5M36.5 20.5v5M34 23h5" fill="none"/>',
};
const PLANT_STYLES = { classic: ['Classic', 'Evergreens for structure, with something in bloom from spring to fall.'], native: ['Native plants', 'Native to the South, for bees, butterflies and birds.'], easy: ['Easy care', 'Tough plants that get by with little water and pruning.'] };
const starterArt = (k) => `<svg class="starter" viewBox="0 0 48 40" aria-hidden="true">${STARTER_ART[k]}</svg>`;
const starterNames = (kinds) => kinds.map((k) => STARTERS[k].name.toLowerCase()).join(', ');
const oneOf = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
/* the tiles and the choice of plants. on: the kinds ticked; no: those that can't be had; here: those on the plan already */
function starterPicks(on, style, no, here) {
  return `<div class="tiles picks" role="group" aria-label="Starter layouts">${Object.entries(STARTERS).map(([k, S]) => `<label class="tile${on.includes(k) ? ' on' : ''}${no.includes(k) ? ' no' : ''}"><input type="checkbox" data-starter="${k}"${on.includes(k) ? ' checked' : ''}${no.includes(k) ? ' disabled' : ''}>${starterArt(k)}<span>${S.name}${here.includes(k) ? '<small>On the plan</small>' : ''}</span></label>`).join('')}</div>
    <p class="muted pjnote" id="stNote" aria-live="polite"></p>
    <div class="stylerow" id="stStyle"${on.length ? '' : ' hidden'}><span class="fieldlabel" id="stPl">Plants</span><div class="seg" role="group" aria-labelledby="stPl">${Object.entries(PLANT_STYLES).map(([k, [l]]) => `<button type="button" data-planting="${k}" aria-pressed="${k === style}">${l}</button>`).join('')}</div><p class="muted" id="stWhat">${PLANT_STYLES[style][1]}</p></div>`;
}
/* a click on a tile or on a kind of plants; pick: { on: [], style }. True when the choice changed */
function starterPicked(e, pick) {
  const box = e.target.closest('[data-starter]'), b = e.target.closest('[data-planting]');
  if (e.type === 'change' && box) {
    pick.on = Object.keys(STARTERS).filter((k) => (k === box.dataset.starter ? box.checked : pick.on.includes(k)));
    box.closest('.tile').classList.toggle('on', box.checked); $('stStyle').hidden = !pick.on.length;
    return true;
  }
  if (e.type === 'click' && b && b.dataset.planting !== pick.style) {
    pick.style = b.dataset.planting;
    $('stStyle').querySelectorAll('[data-planting]').forEach((q) => q.setAttribute('aria-pressed', q === b));
    $('stWhat').textContent = PLANT_STYLES[pick.style][1];
    return true;
  }
  return false;
}
/* a whole design drawn small: the picture and the part of the page it shows */
function planSmall(st) {
  const keep = state, o = { u: 0.125, render: true, color: true, water: st.items.filter((i) => i.type === 'pondShape' || i.type === 'stream'), gates: st.items.filter((i) => i.type === 'gate' && !i.hidden), season: '', grow: '' };
  state = st;
  try { return { F: fitRect(), svg: ownIds(baseMarkup(o) + st.items.filter((i) => layerOf(i) === 'design' && !T[i.type].note).map((it) => drawItem(it, o)).join(''), 'sm-') }; } finally { state = keep; }   // the plan behind the window has clip paths of the same names
}
/* what a layout brings, in words: "2 trees, 31 shrubs, 6 planted beds and a patio" */
function starterSum(items) {
  const has = (f) => items.filter(f).length, some = (c, one, more) => (c ? `${c} ${c === 1 ? one : more}` : ''), t = (i) => T[i.type];
  return oneOf([some(has((i) => t(i).tree), 'tree', 'trees'), some(has((i) => t(i).plant && !t(i).tree && t(i).kind === 'circle'), 'shrub', 'shrubs'), some(has((i) => isBedType(i.type) && !i.drift), 'bed', 'beds'), some(has((i) => i.type === 'paveShape' && i.sl === 'patio'), 'patio', 'patios')].filter(Boolean));
}
/* Arrange → Starter layout, the Garden tab, and the card under Properties */
function showStarters(want) {
  if (isScott()) { toast('Starter layouts are for your own yards and client projects. The Scott plan is yours to design.'); return; }
  flush();
  if (tool !== 'select') setTool('select');
  if (sel.length) select(null);
  const house = state.items.some((i) => i.type === 'building' && !i.gone), here = Object.keys(STARTERS).filter((k) => state.items.some((i) => i.sl === k)), no = house ? [] : ['front', 'patio'];
  /* the first tick: what the yard was started for, else the first that can be had */
  const lead = state.wants.some((w) => w.t === BRIEFS.pollinator.wants[0]) ? 'pollinator' : '', free = Object.keys(STARTERS).filter((k) => !no.includes(k) && !here.includes(k)).sort((a, b) => (b === lead) - (a === lead)), refit = (showStarters.refit === state.pid ? ['front', 'patio'] : []).filter((k) => here.includes(k)), pick = { on: (want || (refit.length ? refit : free.slice(0, 1))).filter((k) => !no.includes(k)), style: showStarters.style || 'classic' };
  openDialog(`<div class="proj stdlg"><div class="projmain"><h3>Starter layout</h3><div class="pjpane" id="stPane">${starterPicks(pick.on, pick.style, no, here)}</div>
      <div class="pjnav"><button type="button" class="btn gold" id="stAdd">Add to plan</button><button type="button" class="btn dark" data-close>Cancel</button></div></div>
    <div class="projview"><div class="pjsheet" id="stSheet" role="img" aria-label="Your plan with the layout"></div><p class="pjfacts" id="stFacts" aria-live="polite"></p><ul class="pjnotes" id="stNotes" aria-live="polite"></ul></div></div>`);
  dlg.classList.add('wide');
  showStarters.refit = '';
  { const l = [...$('stPane').querySelectorAll('[data-starter]')], b = l.find((q) => q.checked) || l.find((q) => !q.disabled); if (b) b.focus(); }
  const ids = uid() + '-';
  let timer = 0;
  const draw = () => {
    const box = $('stSheet');
    if (!box) return;
    const st = Object.assign({}, state, { items: state.items.slice() }), A = applyStarters(st, pick.on, { style: pick.style, ids }), P = planSmall(st), F = P.F, again = A.done.filter((k) => here.includes(k));
    box.innerHTML = `<svg viewBox="${n(F.x)} ${n(F.y)} ${n(F.w)} ${n(F.h)}">${P.svg}</svg>`;
    $('stNote').textContent = (!pick.on.length ? 'Pick one or more.' : again.length ? `This replaces the ${oneOf(again.map((k) => STARTERS[k].name.toLowerCase()))} on the plan, with any changes you made to ${again.length > 1 ? 'them' : 'it'}.` : 'Fitted around what is on the plan now. Nothing is moved or removed.')
      + (no.length ? ' Front yard and patio garden need a house: add one from the library, Build → Houses and garages.' : '');
    $('stFacts').textContent = A.items.length ? `Adds ${starterSum(A.items)}. You can change all of it.` : '';
    $('stNotes').innerHTML = A.notes.map((q) => `<li>${esc(q.t)}</li>`).join('');
    $('stAdd').disabled = !A.items.length;
    $('stAdd').textContent = again.length && again.length === A.done.length ? 'Replace' : 'Add to plan';
  };
  const changed = (e) => { if (starterPicked(e, pick)) { clearTimeout(timer); timer = setTimeout(draw, 0); } };
  $('stPane').addEventListener('change', changed);
  $('stPane').addEventListener('click', changed);
  $('stAdd').addEventListener('click', () => {
    const A = applyStarters(state, pick.on, { style: pick.style, ids }), again = A.done.some((k) => here.includes(k));
    showStarters.style = pick.style;
    closeDialog(); closeDrawer();
    if (!A.items.length) return;
    if (!view.design) { view.design = true; $('tDesign').checked = true; }
    renderPlan(); renderProps(); fit(); commit('Starter layout: ' + starterNames(A.done));
    toast(again ? 'Layout replaced. Undo brings the last one back.' : `Layout${A.done.length > 1 ? 's' : ''} added. Undo takes ${A.done.length > 1 ? 'them' : 'it'} off.`);
  });
  draw();
}
/* a layout is fitted once: when the house is moved or reshaped afterwards, say how to fit it again */
function starterStays(moved) {
  if (!moved.some((i) => i.type === 'building') || !state.items.some((i) => (i.sl === 'front' || i.sl === 'patio') && !moved.includes(i))) return;
  showStarters.refit = state.pid;
  toast('The layout stays where it is. To fit it to the house again, replace it: Arrange → Starter layout.');
}
/* under Properties while nothing is selected and nothing has been planted yet */
function starterCard() {
  if (isScott() || state.items.some((i) => !i.ex && !i.bg && (T[i.type].plant || isBedType(i.type)))) return '';
  return '<div class="spcard" style="margin-top:12px;display:block"><b>Starter layout</b><p class="muted" style="margin:4px 0 8px">Start with ready-made beds, plants and paving, fitted to this yard.</p><button type="button" class="btn" data-img-act="starter">Choose a layout…</button></div>';
}
