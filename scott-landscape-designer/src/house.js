/* Buildings: house outlines by shape and size, roofs over any outline, doors.
 * World feet; bundled after flora.js. A building is a 'building' item: `pts` is its outline. Optional extras:
 *   plan   { k, w, d, … } the house shape and its sizes (HOUSES below), kept while the outline still matches them
 *   roof   'hip' (the default), 'gable' or 'flat'; rcol a key of ROOF_COLORS; floors 1 to 3 (for the sun study)
 *   doors  [{ k: 'door' | 'slide' | 'garage', e: wall number, t: 0 to 1 along that wall, w: width }] */
const ROOF_KINDS = { hip: 'Hip', gable: 'Gable', flat: 'Flat' };
const ROOF_COLORS = {
  tan: ['Weathered wood', '#A89B8A'], brown: ['Brown', '#937A66'], charcoal: ['Charcoal', '#7C7E80'], gray: ['Light gray', '#B3B5B4'],
  clay: ['Clay tile', '#BC7A5C'], green: ['Green metal', '#7E9A86'], white: ['White', '#DEDDD8'],
};
const DOOR_KINDS = { door: ['Door', 3], slide: ['Sliding doors', 7], garage: ['Garage door', 16] };
const signedArea = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

/* ------------------------------------------------------------------ roofs
 * roofFaces: one roof face per wall of any outline. All walls move inward at the same speed; where their corners
 * travel are the hips and valleys, and where walls meet are the ridges (a straight skeleton). Returns
 * { faces: [{ n: outward direction of the wall, pts }], lines: [[a, b]] }, or null for a tangled outline. */
function roofFaces(outline) {
  let P = outline.filter((p, i) => dist(p, outline[(i + 1) % outline.length]) > 0.05);
  /* corners that hardly turn (under about an inch and a half, from rounding or a point added on a wall) don't shape a roof */
  for (let i = 0; i < P.length && P.length > 3; i++) { const a = P[(i - 1 + P.length) % P.length], p = P[i], b = P[(i + 1) % P.length]; if (Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) < 0.12 * dist(a, b) && dist(a, b) > dist(a, p)) { P.splice(i, 1); i = -1; } }
  if (P.length < 3 || P.length > 48) return null;
  const A0 = signedArea(P);
  if (Math.abs(A0) < 1) return null;
  if (A0 < 0) P = P.slice().reverse();
  const N = P.length, dot2 = (a, b) => a[0] * b[0] + a[1] * b[1], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], go = (p, u, t) => [p[0] + u[0] * t, p[1] + u[1] * t];
  const D = P.map((a, i) => { const b = P[(i + 1) % N], L = dist(a, b); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
  const inn = D.map((d) => [-d[1], d[0]]);                       // inward direction of each wall
  const border = D.map(() => []), lines = [];
  const edge = (e, a, b) => { if (dist(a, b) > 1e-6) border[e].push([a, b]); };
  const ridge = (i, j, a, b) => { if (dist(a, b) > 1e-6 && dot2(inn[i], inn[j]) < 0.9995) lines.push([a, b]); };
  const speed = (i, j) => {                                      // how the corner between walls i and j travels
    const a = inn[i], b = inn[j], det = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(det) < 1e-9) return dot2(a, b) > 0 ? a : null;
    return [(b[1] - a[1]) / det, (a[0] - b[0]) / det];
  };
  const todo = [{ es: D.map((_, i) => i), vs: P }];
  for (let guard = 0; todo.length; guard++) {
    if (guard > 600) return null;
    const { es, vs } = todo.pop(), m = es.length;
    if (m < 3 || Math.abs(signedArea(vs)) < Math.abs(A0) * 1e-6) {   // squeezed flat: the walls have met along a ridge
      es.forEach((e, i) => edge(e, vs[i], vs[(i + 1) % m]));
      for (let i = 0; i < m; i++) if (dist(vs[i], vs[(i + 1) % m]) > 1e-6) lines.push([vs[i], vs[(i + 1) % m]]);
      continue;
    }
    const u = es.map((e, i) => speed(es[(i - 1 + m) % m], e)), stuck = u.some((v) => !v), v0 = u.map((v) => v || [0, 0]);
    let best = Infinity, cut = null, gone = -1;
    for (let i = 0; i < m; i++) {                                // a wall shrinks to nothing
      const j = (i + 1) % m, d = D[es[i]], L = dot2(sub(vs[j], vs[i]), d), rate = dot2(sub(v0[j], v0[i]), d);
      const t = L < 1e-6 ? 0 : rate < -1e-9 ? L / -rate : Infinity;
      if (t < best - 1e-7) { best = t; gone = i; }
    }
    for (let i = 0; i < m; i++) {                                // an inside corner runs into another wall
      const p = (i - 1 + m) % m, a = D[es[p]], b = D[es[i]];
      if (a[0] * b[1] - a[1] * b[0] > -1e-9) continue;
      for (let k = 0; k < m; k++) {
        if (k === i || k === p) continue;
        const nk = inn[es[k]], gap = dot2(nk, sub(vs[i], vs[k])), close = 1 - dot2(nk, v0[i]);
        if (gap < -1e-6) continue;
        const t = gap < 1e-6 ? 0 : close > 1e-9 ? gap / close : Infinity;
        if (!(t <= best + 1e-7) || (cut && t >= cut.t - 1e-9)) continue;
        const q = go(vs[i], v0[i], t), s = go(vs[k], v0[k], t), e = go(vs[(k + 1) % m], v0[(k + 1) % m], t), dk = D[es[k]], at = dot2(sub(q, s), dk);
        if (at < -1e-5 || at > dot2(sub(e, s), dk) + 1e-5) continue;
        cut = { t, i, k };
      }
    }
    const t = cut ? Math.min(cut.t, best) : best;
    if (!Number.isFinite(t) || (stuck && t > 1e-6)) return null;
    const moved = vs.map((p, i) => go(p, v0[i], t));
    if (t > 0) moved.forEach((q, i) => { const e1 = es[(i - 1 + m) % m], e2 = es[i]; edge(e1, vs[i], q); edge(e2, vs[i], q); ridge(e1, e2, vs[i], q); });
    if (cut) {
      const { i, k } = cut, q = moved[i], walk = (from, to) => { const E = [], V = []; for (let j = from; ; j = (j + 1) % m) { E.push(es[j]); V.push(moved[j]); if (j === to) break; } return { es: E, vs: V }; };
      const one = walk(i, k), two = walk(k, (i - 1 + m) % m);
      one.vs[0] = q; two.vs[0] = q;
      todo.push(one, two);
    } else todo.push({ es: es.filter((_, i) => i !== gone), vs: moved.filter((_, i) => i !== gone) });
  }
  /* join each face's border pieces into one outline, starting along its wall */
  const faces = [];
  let sum = 0;
  for (let e = 0; e < N; e++) {
    const a = P[e], left = border[e].slice(), pts = [a, P[(e + 1) % N]];
    let cur = pts[1];
    while (left.length && !(pts.length > 2 && dist(cur, a) < 1e-3)) {
      let bi = -1, bd = 2e-3, end = null;
      left.forEach((s, i) => { const d0 = dist(s[0], cur), d1 = dist(s[1], cur); if (d0 < bd) { bd = d0; bi = i; end = s[1]; } if (d1 < bd) { bd = d1; bi = i; end = s[0]; } });
      if (bi < 0) return null;
      left.splice(bi, 1); cur = end;
      if (dist(cur, a) >= 1e-3) pts.push(cur);
    }
    /* drop doubled points, then the in-line points that pauses elsewhere in the roof left behind */
    const once = pts.filter((p, i) => dist(p, pts[(i - 1 + pts.length) % pts.length]) > 2e-3);
    const clean = once.filter((p, i) => { const q = once[(i - 1 + once.length) % once.length], r = once[(i + 1) % once.length]; return Math.abs((p[0] - q[0]) * (r[1] - p[1]) - (p[1] - q[1]) * (r[0] - p[0])) > 1e-4 * dist(p, q) * dist(p, r); });
    sum += Math.abs(signedArea(clean));
    faces.push({ e, n: [-inn[e][0], -inn[e][1]], pts: clean });
  }
  if (Math.abs(sum - Math.abs(A0)) > Math.abs(A0) * 0.004) return null;
  return { faces, lines, walls: P };
}
/* gable ends: where a hip closes the end of a wing between two parallel walls, run the ridge out to the end wall */
function gabled(R) {
  const N = R.walls.length, out = R.faces.map((f) => f.pts.slice()), gone = new Set();
  let lines = R.lines.slice();
  const near = (p, q) => dist(p, q) < 0.02;
  R.faces.forEach((f) => {
    const a = R.walls[f.e], b = R.walls[(f.e + 1) % N], prev = (f.e - 1 + N) % N, next = (f.e + 1) % N;
    const tip = f.pts.filter((p) => !near(p, a) && !near(p, b));
    if (tip.length !== 1 || gone.has(prev) || gone.has(next)) return;
    if (R.faces[prev].n[0] * R.faces[next].n[0] + R.faces[prev].n[1] * R.faces[next].n[1] > -0.985) return;
    const top = tip[0], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    gone.add(f.e);
    for (const [j, c] of [[prev, a], [next, b]]) {               // each neighbor takes half of the hip end
      const P = out[j], i = P.findIndex((p, k) => { const q = P[(k + 1) % P.length]; return near(p, c) && near(q, top) || near(p, top) && near(q, c); });
      if (i >= 0) out[j] = P.slice(0, i + 1).concat([mid], P.slice(i + 1));
    }
    const on = (p) => segDist(p, a, top) < 0.03 || segDist(p, b, top) < 0.03;
    lines = lines.filter(([p, q]) => !(on(p) && on(q)));
    lines.push([top, mid]);
  });
  return { faces: R.faces.map((f, i) => ({ e: f.e, n: f.n, pts: out[i] })).filter((f) => !gone.has(f.e)), lines, walls: R.walls };
}
const roofCache = new Map();
function roofOf(pts, kind) {
  const key = kind + ':' + pts.map((p) => n(p[0] - pts[0][0]) + ',' + n(p[1] - pts[0][1])).join(' ');
  let R = roofCache.get(key);
  if (R === undefined) {
    const at0 = pts.map((p) => [p[0] - pts[0][0], p[1] - pts[0][1]]);
    try { R = roofFaces(at0); } catch (e) { R = null; }
    if (R && kind === 'gable') R = gabled(R);
    roofCache.set(key, R);
    if (roofCache.size > 60) roofCache.delete(roofCache.keys().next().value);
  }
  return R;
}
/* ---- the roof as it looks from above, Rendered style
 * Every face gets the light it faces, a little darker toward the eave, with weather stains across it. Shingles lie in courses and
 * differ from one to the next, clay tiles run down the slope in rows, metal has standing seams. Caps cover the ridges and hips,
 * valleys are dark, and a gutter runs around the eaves. Kept per outline and color, so moving a house costs nothing. */
const ROOF_SKIN = { clay: 'tile', green: 'metal', white: 'metal' };     // the other colors are shingles
const skinCache = new Map();
let skinId = 0;
const hexOf = (t) => '#' + t.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
function roofLight(base, m, more) {
  const t = rgbOf(base), k = 0.3 * m[0] - 0.13 * m[1] + 0.03 + (more || 0);
  return hexOf(k > 0 ? t.map((v, i) => v + (255 - v) * k * [1, 0.95, 0.8][i]) : t.map((v, i) => v * (1 + k * [1, 0.97, 0.86][i])));
}
/* lines across a polygon every `step` feet, counted back from its far side along m: [distance along m, from, to] */
function hatch(P, m, step) {
  const A = P.map((p) => [p[0] * m[0] + p[1] * m[1], p[1] * m[0] - p[0] * m[1]]), hi = Math.max(...A.map((a) => a[0])), lo = Math.min(...A.map((a) => a[0])), out = [];
  for (let t = hi - step / 2; t > lo; t -= step) {
    const xs = [];
    A.forEach((a, i) => { const b = A[(i + 1) % A.length]; if ((a[0] > t) !== (b[0] > t)) xs.push(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.04) out.push([t, xs[i], xs[i + 1]]);
  }
  return out;
}
const flatLine = (c, w, op) => `fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-opacity="${op}"`;
const stains = (bb, area, big, rng) => Array.from({ length: clamp(Math.round(area / 240), 3, 24) }, (_, i) => { const r = (3 + rng() * 6) * big; return `<ellipse cx="${n(bb[0] + rng() * (bb[2] - bb[0]))}" cy="${n(bb[1] + rng() * (bb[3] - bb[1]))}" rx="${n(r)}" ry="${n(r * (0.45 + rng() * 0.45))}" fill="url(#ld-blot${i % 2 ? 'L' : 'D'})"/>`; }).join('');
/* R as roofOf gives it */
function roofSkin(R, rcol, base) {
  const key = [rcol, base, R.lines.length, R.faces.length, R.walls.map((p) => n(p[0]) + ',' + n(p[1])).join(' ')].join('|'), had = skinCache.get(key);
  if (had) { skinCache.delete(key); skinCache.set(key, had); return had; }
  const skin = ROOF_SKIN[rcol] || 'shingle', id = 'rf' + (++skinId), rng = rngFor(key), K = new Laid(), area = Math.abs(signedArea(R.walls)), big = Math.max(1, Math.sqrt(area / 3600)), at = (m, t, x) => [m[0] * t - m[1] * x, m[1] * t + m[0] * x];
  const seg = (z, key2, a, b) => K.add(z, key2, `M${n(a[0])},${n(a[1])}L${n(b[0])},${n(b[1])}`);
  let defs = `<clipPath id="${id}c"><path d="${ptsD(R.walls)}Z"/></clipPath>`, faces = '';
  R.faces.forEach((f, i) => {
    const d = ptsD(f.pts) + 'Z', c = roofLight(base, f.n), m = f.n, w = [-m[1], m[0]], T = f.pts.map((p) => dot2(p, m)), e = at(m, Math.max(...T), 0), r = at(m, Math.min(...T), 0);
    defs += `<linearGradient id="${id}-${i}" gradientUnits="userSpaceOnUse" x1="${n(e[0])}" y1="${n(e[1])}" x2="${n(r[0])}" y2="${n(r[1])}"><stop offset="0" stop-color="#150E06" stop-opacity="0.16"/><stop offset="0.45" stop-color="#150E06" stop-opacity="0"/><stop offset="0.55" stop-color="#FFF6E2" stop-opacity="0"/><stop offset="1" stop-color="#FFF6E2" stop-opacity="0.16"/></linearGradient>`;
    faces += `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="0.06"/><path d="${d}" fill="url(#${id}-${i})"/>`;
    if (skin === 'shingle') {
      const st = 0.42 * big;
      for (const [t, a, b] of hatch(f.pts, m, st)) {
        seg(3, flatLine('#0E0A06', 0.05 * big, 0.16), at(m, t + st / 2, a), at(m, t + st / 2, b));
        for (let x = a - rng() * st * 2; x < b;) {
          const L = st * (1.1 + rng() * 2.4), q = rng(), x0 = Math.max(a, x), x1 = Math.min(b, x + L);
          if (x1 - x0 > 0.1 && q < 0.6) seg(2, flatLine(q < 0.17 ? '#1D140B' : q < 0.27 ? '#3B2512' : q < 0.44 ? '#FFFAEE' : '#FFE9C4', st * 0.96, q < 0.17 ? 0.13 : 0.1), at(m, t, x0), at(m, t, x1));
          x += L;
        }
      }
    } else if (skin === 'tile') {
      const cw = 0.92 * big, run = 1.2 * big, s = dot2(w, [SUN_X, SUN_Y]) >= 0 ? 1 : -1;
      for (const [t, a, b] of hatch(f.pts, w, cw)) {
        for (let x = a - rng() * 0.1 - ((a / run) % 1 + 1) % 1 * run; x < b; x += run) {
          const q = rng(), x0 = Math.max(a, x), x1 = Math.min(b, x + run);
          if (x1 - x0 > 0.1 && q < 0.7) seg(2, flatLine(q < 0.25 ? '#4A1E0C' : q < 0.45 ? '#FFD9B0' : '#E8B07C', cw * 0.92, 0.13), at(w, t, x0), at(w, t, x1));
          if (x > a) seg(4, flatLine('#2A1006', 0.06 * big, 0.24), at(w, t - cw * 0.42, x), at(w, t + cw * 0.42, x));
        }
        seg(3, flatLine('#FFEBD2', cw * 0.24, 0.26), at(w, t + s * cw * 0.16, a), at(w, t + s * cw * 0.16, b)); seg(3, flatLine('#2A1006', cw * 0.26, 0.2), at(w, t - s * cw * 0.3, a), at(w, t - s * cw * 0.3, b));
        seg(4, flatLine('#1C0A04', cw * 0.1, 0.3), at(w, t + cw / 2, a), at(w, t + cw / 2, b));
      }
    } else {
      const cw = 1.4 * big, s = dot2(w, [SUN_X, SUN_Y]) >= 0 ? 1 : -1;
      for (const [t, a, b] of hatch(f.pts, w, cw)) {
        const q = rng(); if (q < 0.75) seg(2, flatLine(q < 0.38 ? '#0A1410' : '#FFFFFF', cw, 0.07), at(w, t, a), at(w, t, b));
        seg(3, flatLine('#07100C', 0.13, 0.26), at(w, t + cw / 2 - s * 0.07, a), at(w, t + cw / 2 - s * 0.07, b)); seg(3, flatLine('#FFFFFF', 0.07, 0.62), at(w, t + cw / 2, a), at(w, t + cw / 2, b));
      }
    }
  });
  /* ridges, hips and valleys */
  const seen = new Set();
  for (const [a, b] of R.lines) {
    const k2 = [n(a[0]) + ',' + n(a[1]), n(b[0]) + ',' + n(b[1])].sort().join('|'); if (seen.has(k2) || dist(a, b) < 0.1) continue; seen.add(k2);
    let F = frameOn(a, b);
    const on = (e) => { const q = F.at(F.L / 2, e * 0.12); return R.faces.find((f) => inPoly(q, f.pts)); };
    let A = on(1), B = on(-1);
    if (!A || !B) continue;
    if (dot2(F.v, A.n) < -0.05 && dot2(F.v, B.n) > 0.05) { seg(5, flatLine('#0E0A06', 0.5, 0.24), a, b); seg(5, flatLine('#0E0A06', 0.16, 0.4), a, b); continue; }   // a valley: both faces run down to it
    if (dot2(a, A.n) < dot2(b, A.n)) { F = frameOn(b, a); [A, B] = [B, A]; }                                        // laid from the low end up
    const hw = Math.min(0.62, (skin === 'metal' ? 0.32 : 0.44) * big), far = dot2(F.v, [SUN_X, SUN_Y]) > 0 ? -1 : 1, m = skin === 'metal' ? 1 : Math.max(1, Math.round(F.L / ((skin === 'tile' ? 1.1 : 0.62) * big))), e = F.L / m;
    seg(5, flatLine('#0E0A06', 0.24, 0.26), F.at(0, far * (hw + 0.06)), F.at(F.L, far * (hw + 0.06)));
    for (let i = 0; i < m; i++) {
      const dt = 0.08 + Math.round((rng() - 0.5) * 4) * 0.04;
      K.fill(6, slab(F, i * e, (i + 1) * e + 0.03, 0, hw), roofLight(base, A.n, dt)); K.fill(6, slab(F, i * e, (i + 1) * e + 0.03, -hw, 0), roofLight(base, B.n, dt));
      if (i) seg(7, flatLine('#0E0A06', 0.06, 0.3), F.at(i * e, -hw), F.at(i * e, hw));
    }
    seg(8, flatLine('#FFFAF0', skin === 'tile' ? 0.18 : 0.08, 0.34), F.at(0, -far * hw * 0.3), F.at(F.L, -far * hw * 0.3));
  }
  /* the gutter: a pale metal edge, bright toward the sun */
  const G = new Laid();
  G.add(0, flatLine('#1B1712', 0.72, 0.2), ptsD(R.walls) + 'Z');
  bandPieces(R.walls, 0.16, true, () => 1e6).forEach((q) => {
    const out = inPoly([q.c[0] + q.v[0] * 0.4, q.c[1] + q.v[1] * 0.4], R.walls) ? [-q.v[0], -q.v[1]] : q.v;
    G.add(1, 'fill="#29251F" stroke="#29251F" stroke-width="0.12"', 'M' + q.poly.map((p) => `${n(p[0])},${n(p[1])}`).join('L') + 'Z');
    G.fill(2, q.poly, roofLight('#C9C4B8', out, 0.05)); G.rim(3, q.poly, 0.07, 1.1);
  });
  const s = `<defs>${defs}</defs>${faces}<g clip-path="url(#${id}c)">${stains(bbOf(R.walls), area, big, rng)}</g>${K.out()}${G.out()}`;
  skinCache.set(key, s);
  if (skinCache.size > 40) skinCache.delete(skinCache.keys().next().value);
  return s;
}
/* a flat roof: a membrane with seams and stains behind a parapet that throws its shadow on it */
function flatSkin(pts, inset2, base) {
  const key = 'flat|' + base + pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' '), had = skinCache.get(key);
  if (had) return had;
  const id = 'rf' + (++skinId), rng = rngFor(key), K = new Laid(), area = Math.abs(signedArea(pts)), big = Math.max(1, Math.sqrt(area / 3600)), di = ptsD(inset2) + 'Z', bb = bbOf(pts), k = 0.95;
  let far = 0, m = [0, -1];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = dist(p, q); if (L > far) { far = L; m = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; } });
  for (const [t, a, b] of hatch(inset2, m, 9 * Math.min(2, big))) { const f = (x, e) => [m[0] * (t + e) - m[1] * x, m[1] * (t + e) + m[0] * x]; for (const [e, c, w, op] of [[0, '#14110D', 0.22, 0.12], [0.1, '#FFFFFF', 0.07, 0.3]]) { const p = f(a, e), q = f(b, e); K.add(0, flatLine(c, w, op), `M${n(p[0])},${n(p[1])}L${n(q[0])},${n(q[1])}`); } }
  const G = new Laid();
  bandPieces(pts, 0.92, true, () => 9 * big).forEach((q) => { const P = q.poly; G.fill(0, P, roofLight(base, [0, 0], 0.16 + Math.round((rng() - 0.5) * 4) * 0.02)); G.rim(1, P, 0.09, 1.1); });
  const s = `<defs><clipPath id="${id}c"><path d="${di}"/></clipPath><clipPath id="${id}o"><path d="${ptsD(pts)}Z"/></clipPath></defs><path d="${di}" fill="${base}" stroke="${base}" stroke-width="0.3"/><g clip-path="url(#${id}c)">${stains(bb, area, big * 1.2, rng)}${K.out()}` +
    (SUN_MODE ? '' : `<path d="M${n(bb[0] - 9)},${n(bb[1] - 9)}H${n(bb[2] + 9)}V${n(bb[3] + 9)}H${n(bb[0] - 9)}Z${ptsD(inset2.map((p) => [p[0] - SUN_X * k, p[1] - SUN_Y * k]))}Z" fill="#0A0E12" fill-opacity="0.3" fill-rule="evenodd"/>`) +
    `</g><g clip-path="url(#${id}o)">${G.out()}</g>`;
  if (!SUN_MODE) skinCache.set(key, s);
  return s;
}
/* the roof of a building */
function roofMarkup(it, o) {
  const pts = it.pts, kind = ROOF_KINDS[it.roof] ? it.roof : 'hip', base = o.render ? (ROOF_COLORS[it.rcol] || ROOF_COLORS.tan)[1] : (o.color ? '#EFEEE9' : '#fff');
  const line = o.render ? shade(base, -0.45) : INK, at = `translate(${n(pts[0][0])} ${n(pts[0][1])})`, rel = (p) => [p[0] - pts[0][0], p[1] - pts[0][1]];
  if (kind === 'flat') {
    const A = signedArea(pts) < 0 ? -1 : 1, k = pts.length;
    const inset = pts.map((p, i) => {
      const a = pts[(i - 1 + k) % k], b = pts[(i + 1) % k], l1 = dist(a, p) || 1, l2 = dist(p, b) || 1;
      const n1 = [-(p[1] - a[1]) / l1 * A, (p[0] - a[0]) / l1 * A], n2 = [-(b[1] - p[1]) / l2 * A, (b[0] - p[0]) / l2 * A], q = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      return q < 0.2 ? p : [p[0] + (n1[0] + n2[0]) / q * 0.9, p[1] + (n1[1] + n2[1]) / q * 0.9];
    });
    const d = ptsD(pts) + 'Z', di = ptsD(inset) + 'Z';
    if (o.render && !o.icon) return `<g transform="${at}">${flatSkin(pts.map(rel), inset.map(rel), base)}</g>`;
    return `<path d="${d}" fill="${o.render ? shade(base, 0.18) : base}"/>${o.render ? `<path d="${di}" fill="${shade(base, 0.02)}"/>` : ''}<path d="${di}" fill="none" stroke="${line}" stroke-width="${o.render ? 0.12 : 0.1}"/>`;
  }
  const R = roofOf(pts, kind) || (o.render ? { faces: [{ n: [0, -1], pts: pts.map(rel) }], lines: [], walls: pts.map(rel) } : null);
  if (!R) return `<path d="${ptsD(pts)}Z" fill="${base}"/>`;
  if (o.render && !o.icon) return `<g transform="${at}">${roofSkin(R, it.rcol, base)}</g>`;
  let s = o.render ? R.faces.map((f) => { const c = roofLight(base, f.n); return `<path d="${ptsD(f.pts)}Z" fill="${c}" stroke="${c}" stroke-width="0.05"/>`; }).join('') : `<path d="${ptsD(R.walls)}Z" fill="${base}"/>`;
  const seen = new Set();
  let ld = '';
  for (const [a, b] of R.lines) { const k = [n(a[0]) + ',' + n(a[1]), n(b[0]) + ',' + n(b[1])].sort().join('|'); if (seen.has(k)) continue; seen.add(k); ld += `M${n(a[0])},${n(a[1])}L${n(b[0])},${n(b[1])}`; }
  return `<g transform="${at}">${s}<path d="${ld}" stroke="${line}" stroke-width="${o.render ? 0.14 : 0.1}" stroke-linecap="round" fill="none"/></g>`;
}
/* doors: an opening in the wall with a step in front, so the plan shows where the walks must go */
const doorAt = (it, dr) => {
  const P = it.pts, a = P[dr.e % P.length], b = P[(dr.e + 1) % P.length], L = dist(a, b) || 1, w = Math.min(dr.w || DOOR_KINDS[dr.k][1], Math.max(1, L - 1));
  const s = clamp(dr.t * L, Math.min(L / 2, w / 2 + 0.3), Math.max(L / 2, L - w / 2 - 0.3)), A = signedArea(P) < 0 ? -1 : 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  return { x: a[0] + ux * s, y: a[1] + uy * s, w, ang: Math.atan2(uy, ux) * 180 / Math.PI + (A < 0 ? 180 : 0), out: [uy * A, -ux * A], L };
};
/* a door as it looks from above, outside at -y: a stoop with a mat, a glass slider, garage door panels */
function doorLook(k, w, ang) {
  const K = new Laid(turned([SUN_X, SUN_Y], -ang)), R = (x0, x1, y0, y1) => wound([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), h = w / 2;
  if (k === 'garage') {
    const m = Math.max(2, Math.round(w / 2));
    K.fill(0, R(-h, h, -0.34, 0.3), '#4A443B'); for (let i = 0; i < m; i++) { const q = R(-h + 0.06 + i * (w - 0.12) / m, -h + 0.06 + (i + 1) * (w - 0.12) / m - 0.05, -0.28, 0.24); K.fill(1, q, '#ECE8DF'); K.rim(2, q, 0.06); }
  } else if (k === 'slide') {
    K.fill(0, R(-h, h, -0.32, 0.28), '#E8E4DB'); K.rim(1, R(-h, h, -0.32, 0.28), 0.06);
    for (const e of [-1, 1]) { const q = R(e < 0 ? -h + 0.15 : 0.05, e < 0 ? -0.05 : h - 0.15, e < 0 ? -0.2 : -0.02, e < 0 ? 0 : 0.18); K.fill(2, q, '#7FA6BC'); K.line(3, [[q[0][0] + 0.2, (q[0][1] + q[2][1]) / 2], [q[1][0] - w * 0.2, (q[0][1] + q[2][1]) / 2]], '#DDEDF4', 0.05, 0.8); }
  } else if (k === 'side') {   // a plain side door without a stoop
    K.fill(5, R(-h, h, -0.3, 0.26), '#ECE8DF'); K.rim(6, R(-h, h, -0.3, 0.26), 0.06); K.line(7, [[-h + 0.2, -0.04], [h - 0.2, -0.04]], '#5A3B28', 0.13);
  } else {
    const q = R(-h - 0.5, h + 0.5, -2.5, -0.26), mat = R(-h + 0.35, h - 0.35, -1.75, -0.6);
    softShade(K, q, 0.24);
    K.fill(1, q, '#CDC7BA'); K.rim(2, q, 0.09, 1.1); K.fill(3, mat, '#75604A'); K.rim(4, mat, 0.05); K.fill(4, inset(mat, 0.14), '#89725A');
    K.fill(5, R(-h, h, -0.3, 0.26), '#ECE8DF'); K.rim(6, R(-h, h, -0.3, 0.26), 0.06); K.line(7, [[-h + 0.2, -0.04], [h - 0.2, -0.04]], '#5A3B28', 0.13);
  }
  return K.out();
}
function doorsMarkup(it, o) {
  const ink = '#222', paper = '#fff';
  return (it.doors || []).map((dr) => {
    if (!DOOR_KINDS[dr.k] || !(dr.e < it.pts.length)) return '';
    const p = doorAt(it, dr), w = p.w;   // drawn with the outside of the wall at -y
    if (o.render) return `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.ang)})">${doorLook(dr.k, w, p.ang)}</g>`;
    let s = `<rect x="${n(-w / 2)}" y="-0.3" width="${n(w)}" height="0.6" fill="${paper}"/>`;
    if (dr.k === 'garage') s += `<path d="M${n(-w / 2)},0H${n(w / 2)}" stroke="${ink}" stroke-width="0.12" stroke-dasharray="0.8 0.5"/>`;
    else if (dr.k === 'slide') s += `<path d="M${n(-w / 2)},-0.15H${n(w / 2)}M${n(-w / 2)},0.15H${n(w / 2)}" stroke="${ink}" stroke-width="0.09"/>`;
    else s += `<rect x="${n(-w / 2 - 0.5)}" y="-2.5" width="${n(w + 1)}" height="2.2" rx="0.2" fill="${paper}" stroke="${ink}" stroke-width="0.1"/>`;
    return `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.ang)})">${s}</g>`;
  }).join('');
}
function buildingMarkup(it, o) {
  const round = it.smooth ? Object.assign({}, it, { pts: shapePoly(it.pts, true) }) : it, d = ptsD(round.pts) + 'Z';
  return (o.render && !o.icon ? castShadow(d, 1.8, 1, 0.34) : '') + roofMarkup(round, o) +
    (o.render ? `<path d="${d}" fill="none" stroke="#2B2824" stroke-opacity="${o.icon ? 0.9 : 0.55}" stroke-width="${n(o.icon ? o.u * 1.4 : Math.max(0.05, o.u * 0.7))}"/>` : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${n(Math.max(0.3, o.u * 2.6))}" stroke-linejoin="miter"/>`) + (o.icon || it.smooth ? '' : doorsMarkup(it, o));
}
RDRAW.building = DDRAW.building = (it, o) => buildingMarkup(it, o);

/* ------------------------------------------------------------------ house shapes
 * Each shape is set up as you see it from the street: w is the width along the street, d the depth, the front is at the
 * bottom (y = d) and the outline starts at the back left corner. f: the size fields [key, label, default, least, most].
 * pick: a choice that isn't a number. fix() keeps the sizes possible; make() returns the outline. */
const HOUSES = {
  rect: { name: 'Rectangle', f: [['w', 'Width', 50, 8, 600], ['d', 'Depth', 30, 8, 600]], make: (p) => [[0, 0], [p.w, 0], [p.w, p.d], [0, p.d]] },
  L: { name: 'L-shaped', f: [['w', 'Overall width', 56, 12, 600], ['d', 'Overall depth', 42, 12, 600], ['a', 'Wing width', 22, 6, 590], ['b', 'Wing sticks out', 16, 2, 590]],
    pick: ['side', 'Wing at the', { fr: 'Front right', fl: 'Front left', br: 'Back right', bl: 'Back left' }],
    fix: (p) => { p.a = Math.min(p.a, p.w - 4); p.b = Math.min(p.b, p.d - 6); },
    make: (p) => ({
      fr: [[0, 0], [p.w, 0], [p.w, p.d], [p.w - p.a, p.d], [p.w - p.a, p.d - p.b], [0, p.d - p.b]],
      fl: [[0, 0], [p.w, 0], [p.w, p.d - p.b], [p.a, p.d - p.b], [p.a, p.d], [0, p.d]],
      br: [[0, p.b], [p.w - p.a, p.b], [p.w - p.a, 0], [p.w, 0], [p.w, p.d], [0, p.d]],
      bl: [[0, 0], [p.a, 0], [p.a, p.b], [p.w, p.b], [p.w, p.d], [0, p.d]],
    }[p.side]) },
  T: { name: 'T-shaped', f: [['w', 'Overall width', 60, 12, 600], ['d', 'Overall depth', 44, 12, 600], ['a', 'Middle wing width', 22, 6, 590], ['b', 'Wing sticks out', 16, 2, 590]],
    pick: ['side', 'Wing at the', { f: 'Front', b: 'Back' }],
    fix: (p) => { p.a = Math.min(p.a, p.w - 4); p.b = Math.min(p.b, p.d - 6); },
    make: (p) => { const x1 = (p.w - p.a) / 2, x2 = (p.w + p.a) / 2; return p.side === 'b' ? [[0, p.b], [x1, p.b], [x1, 0], [x2, 0], [x2, p.b], [p.w, p.b], [p.w, p.d], [0, p.d]] : [[0, 0], [p.w, 0], [p.w, p.d - p.b], [x2, p.d - p.b], [x2, p.d], [x1, p.d], [x1, p.d - p.b], [0, p.d - p.b]]; } },
  U: { name: 'U-shaped', f: [['w', 'Overall width', 66, 20, 600], ['d', 'Overall depth', 46, 12, 600], ['a', 'Wing width', 20, 6, 295], ['b', 'Courtyard depth', 22, 2, 590]],
    pick: ['side', 'Courtyard at the', { b: 'Back', f: 'Front' }],
    fix: (p) => { p.a = Math.min(p.a, (p.w - 6) / 2); p.b = Math.min(p.b, p.d - 6); },
    make: (p) => (p.side === 'f' ? [[0, 0], [p.w, 0], [p.w, p.d], [p.w - p.a, p.d], [p.w - p.a, p.d - p.b], [p.a, p.d - p.b], [p.a, p.d], [0, p.d]] : [[0, 0], [p.a, 0], [p.a, p.b], [p.w - p.a, p.b], [p.w - p.a, 0], [p.w, 0], [p.w, p.d], [0, p.d]]) },
  H: { name: 'H-shaped', f: [['w', 'Overall width', 70, 20, 600], ['d', 'Overall depth', 48, 16, 600], ['a', 'Wing width', 20, 6, 295], ['b', 'Middle set in', 11, 2, 290]],
    fix: (p) => { p.a = Math.min(p.a, (p.w - 6) / 2); p.b = Math.min(p.b, (p.d - 6) / 2); },
    make: (p) => [[0, 0], [p.a, 0], [p.a, p.b], [p.w - p.a, p.b], [p.w - p.a, 0], [p.w, 0], [p.w, p.d], [p.w - p.a, p.d], [p.w - p.a, p.d - p.b], [p.a, p.d - p.b], [p.a, p.d], [0, p.d]] },
  Z: { name: 'Stepped', f: [['w', 'Overall width', 60, 12, 600], ['d', 'Overall depth', 42, 12, 600], ['a', 'Front part width', 30, 6, 590], ['b', 'Step back', 12, 2, 590]],
    pick: ['side', 'Front part on the', { l: 'Left', r: 'Right' }],
    fix: (p) => { p.a = Math.min(p.a, p.w - 6); p.b = Math.min(p.b, p.d - 6); },
    make: (p) => (p.side === 'r' ? [[0, 0], [p.w - p.a, 0], [p.w - p.a, p.b], [p.w, p.b], [p.w, p.d], [p.w - p.a, p.d], [p.w - p.a, p.d - p.b], [0, p.d - p.b]] : [[0, p.b], [p.a, p.b], [p.a, 0], [p.w, 0], [p.w, p.d - p.b], [p.a, p.d - p.b], [p.a, p.d], [0, p.d]]) },
};
/* a full, possible set of sizes for a shape, from whatever is known (typed, saved in a file, or nothing) */
function housePlan(raw) {
  const k = HOUSES[raw && raw.k] ? raw.k : 'rect', H = HOUSES[k], p = { k };
  for (const [key, , def, lo, hi] of H.f) { const v = raw ? parseFloat(raw[key]) : NaN; p[key] = clamp(Number.isFinite(v) ? Math.round(v * 10) / 10 : def, lo, hi); }
  if (H.pick) p[H.pick[0]] = raw && H.pick[2][raw[H.pick[0]]] ? raw[H.pick[0]] : Object.keys(H.pick[2])[0];
  if (H.fix) H.fix(p);
  for (const [key] of H.f) p[key] = Math.round(p[key] * 10) / 10;
  return p;
}
const houseOutline = (p) => HOUSES[p.k].make(p).map((q) => q.slice());
/* the plan of a building while its outline still is that plan, moved or turned; null once a corner was dragged by hand */
function planOf(it) {
  if (!it.plan || !HOUSES[it.plan.k]) return null;
  const p = housePlan(it.plan), Q = houseOutline(p), P = it.pts;
  if (Q.length !== P.length) return null;
  const a = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) - Math.atan2(Q[1][1] - Q[0][1], Q[1][0] - Q[0][0]), c = Math.cos(a), s = Math.sin(a);
  const turned = Q.map((q) => { const x = q[0] - Q[0][0], y = q[1] - Q[0][1]; return [P[0][0] + x * c - y * s, P[0][1] + x * s + y * c]; });
  return turned.every((q, i) => dist(q, P[i]) < 0.3) ? { p, a } : null;
}
/* change a building's sizes: its front left corner stays where it is, and so does the way it is turned */
function resizeHouse(it, change) {
  const was = planOf(it);
  if (!was) return false;
  const p = housePlan(Object.assign({}, was.p, change)), Q = houseOutline(p), c = Math.cos(was.a), s = Math.sin(was.a), o = it.pts[0], at0 = houseOutline(was.p)[0];
  const x0 = at0[0], y0 = at0[1] - was.p.d, fx = o[0] - (x0 * c - y0 * s), fy = o[1] - (x0 * s + y0 * c);   // the front left corner of the box around the house
  it.pts = Q.map((q) => [r1(fx + q[0] * c - (q[1] - p.d) * s), r1(fy + q[0] * s + (q[1] - p.d) * c)]);
  it.plan = p;
  if (it.doors) it.doors = it.doors.map((d) => Object.assign({}, d, { e: Math.min(d.e, it.pts.length - 1) }));
  return true;
}
/* a point well inside a shape, for its label: with room around it, and as near the middle as that allows */
function innerPt(P) {
  const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  let best = [(x1 + x2) / 2, (y1 + y2) / 2], bd = -Infinity;
  const K = 16, mid = best, size = Math.max(x2 - x1, y2 - y1) || 1;
  for (let i = 1; i < K; i++) for (let j = 1; j < K; j++) {
    const q = [x1 + (x2 - x1) * i / K, y1 + (y2 - y1) * j / K];
    if (!inPoly(q, P)) continue;
    let d = Infinity;
    for (let e = 0; e < P.length; e++) d = Math.min(d, segDist(q, P[e], P[(e + 1) % P.length]));
    const v = Math.min(d, 9) - 5 * dist(q, mid) / size;
    if (v > bd) { bd = v; best = q; }
  }
  return best;
}
/* the outline of a ready-made building at the size of a library icon */
function houseIcon(p) {
  const Q = houseOutline(p), k = 9 / Math.max(p.w, p.d * 1.24);
  return { pts: Q.map((q) => [n((q[0] - p.w / 2) * k), n((q[1] - p.d / 2) * k)]) };
}
