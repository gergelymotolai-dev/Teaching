/* Plant drawings for the Rendered style: tree and shrub crowns, ornamental grasses, bed plants and crops.
 * The look is a hand-rendered planting plan: each crown is built from overlapping leaf masses, lit from the upper
 * right, with a light broken ink line. Nothing is stamped at even spacing (no saw-tooth edges, no dots on a ball):
 * outlines, leaf masses and blooms all vary in size and place. Everything of one color shares one <path>, so a
 * detailed plant is still only a couple of dozen elements. World feet; bundled after render.js. */
const TAU = Math.PI * 2;
const at = (x, y, rot, s) => `translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${s ? ` scale(${n(s)})` : ''}`;
/* how sunlit a spot at (x, y) in a crown of radius r is: 1 = facing the sun (upper right), -1 = the far side */
const litAt = (x, y, r) => clamp((x * 0.72 - y * 0.69) / (r || 1), -1, 1);
const fillP = (d, c, op) => (d ? `<path d="${d}" fill="${c}"${op !== undefined ? ` fill-opacity="${op}"` : ''}/>` : '');
const lineP = (d, c, w, op) => (d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(Math.max(0.02, w))}" stroke-linecap="round" stroke-linejoin="round"${op !== undefined ? ` stroke-opacity="${op}"` : ''}/>` : '');
/* a round dot as path data: a zero-length stroke with round caps, so hundreds of petals or berries share one path */
const dot = (x, y) => `M${n(x)},${n(y)}h0`;

/* ------------------------------------------------------------------ outlines and leaf shapes */
/* a leafy outline around (cx, cy): bumps of uneven width and depth. edge 0 = soft and rounded, 1 = pointed leaf tips */
function leafy(cx, cy, r, k, rng, edge, depth) {
  const cut = [0];
  for (let i = 0; i < k; i++) cut.push(cut[i] + 0.55 + rng() * 0.9);
  const tot = cut[k], a0 = rng() * TAU, dp = depth || 0.2, rad = [];
  for (let i = 0; i < k; i++) rad.push(r * (1 - dp * (0.35 + rng() * 0.65)));
  let d = '';
  for (let i = 0; i < k; i++) {
    const a = a0 + TAU * cut[i] / tot, b = a0 + TAU * cut[i + 1] / tot, r0 = rad[i], r2 = rad[(i + 1) % k], m = a + (b - a) * (0.35 + rng() * 0.3);
    if (!i) d += `M${n(cx + r0 * Math.cos(a))},${n(cy + r0 * Math.sin(a))}`;
    if (edge > rng()) {   // a leaf tip
      const q = r * (1 + rng() * 0.08);
      d += `L${n(cx + q * Math.cos(m))},${n(cy + q * Math.sin(m))}L${n(cx + r2 * Math.cos(b))},${n(cy + r2 * Math.sin(b))}`;
    } else {
      const q = r * (1.12 + rng() * 0.12);
      d += `Q${n(cx + q * Math.cos(m))},${n(cy + q * Math.sin(m))} ${n(cx + r2 * Math.cos(b))},${n(cy + r2 * Math.sin(b))}`;
    }
  }
  return d + 'Z';
}
/* one leaf from its stem end at (x, y), pointing along a */
function leafP(x, y, a, L, w) {
  const tx = x + L * Math.cos(a), ty = y + L * Math.sin(a), px = -Math.sin(a) * w, py = Math.cos(a) * w, mx = x + (tx - x) * 0.45, my = y + (ty - y) * 0.45;
  return `M${n(x)},${n(y)}Q${n(mx + px)},${n(my + py)} ${n(tx)},${n(ty)}Q${n(mx - px)},${n(my - py)} ${n(x)},${n(y)}Z`;
}
/* a tapered, arching blade of grass */
function bladeP(x, y, a, L, w, bend) {
  const tx = x + L * Math.cos(a + bend), ty = y + L * Math.sin(a + bend), mx = x + L * 0.55 * Math.cos(a + bend * 0.25), my = y + L * 0.55 * Math.sin(a + bend * 0.25), px = -Math.sin(a) * w / 2, py = Math.cos(a) * w / 2;
  return `M${n(x + px)},${n(y + py)}Q${n(mx + px)},${n(my + py)} ${n(tx)},${n(ty)}Q${n(mx - px)},${n(my - py)} ${n(x - px)},${n(y - py)}Z`;
}
/* up to k points inside radius R, none closer than gap: an even but unruled scatter */
function scatter(k, R, gap, rng, inner) {
  const pts = [];
  for (let t = 0; pts.length < k && t < k * 14; t++) {
    const a = rng() * TAU, d = Math.sqrt((inner || 0) + (1 - (inner || 0)) * rng()) * R, x = d * Math.cos(a), y = d * Math.sin(a);
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > gap)) pts.push([x, y, a]);
  }
  return pts;
}
/* bare wood: limbs that fork and thin out toward the tips, as path data grouped by thickness */
function branching(r, k, rng, reach, depth, w0) {
  const sets = ['', '', '', '', ''];
  const grow = (x, y, a, L, lv) => {
    const b = (rng() - 0.5) * 0.35, x2 = x + L * Math.cos(a), y2 = y + L * Math.sin(a);
    sets[lv] += `M${n(x)},${n(y)}Q${n(x + L * 0.5 * Math.cos(a + b))},${n(y + L * 0.5 * Math.sin(a + b))} ${n(x2)},${n(y2)}`;
    if (lv >= depth) return;
    const m = lv === 0 ? 2 + (rng() < 0.5 ? 1 : 0) : 2, sp = 0.36 + rng() * 0.22;
    for (let i = 0; i < m; i++) grow(x2, y2, a + (i - (m - 1) / 2) * sp * 1.5 + (rng() - 0.5) * 0.3, L * (0.62 + rng() * 0.2), lv + 1);
    if (rng() < 0.7) { const t = 0.45 + rng() * 0.3; grow(x + (x2 - x) * t, y + (y2 - y) * t, a + (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 0.35), L * 0.5, Math.min(depth, lv + 2)); }
  };
  const a0 = rng() * TAU;
  for (let i = 0; i < k; i++) grow(0, 0, a0 + TAU * i / k + (rng() - 0.5) * 0.45, r * reach * (0.85 + rng() * 0.3), 0);
  const w = w0 || Math.max(0.1, r * 0.045);
  return (c, op, k2) => sets.map((d, i) => lineP(d, c, w * [1, 0.58, 0.34, 0.2, 0.14][i] * (k2 || 1), op)).join('');
}
/* foliage texture for the plant being drawn: coarser for trees, finer for shrubs */
let leafTex = 'ld-leafA';

/* ------------------------------------------------------------------ crowns
 * q.size  radius of one leaf mass as a share of the crown (small = fine-textured tree)
 * q.edge  0 rounded leaves .. 1 pointed; q.amp how irregular the outline is; q.open 0..1 how much you see through it
 * q.under drawn between the shaded base and the leaf masses (limbs); q.hollow leaves the middle open */
function crown(r, c, o, rng, q) {
  const small = r < 5, size = q.size * (small ? 1.05 : 1), amp = q.amp === undefined ? 0.12 : q.amp, edge = q.edge || 0;
  const ph = [rng() * TAU, rng() * TAU, rng() * TAU];
  const R = (a) => r * (1 - amp * (0.5 + 0.24 * Math.sin(2 * a + ph[0]) + 0.17 * Math.sin(3 * a + ph[1]) + 0.13 * Math.sin(5 * a + ph[2])));
  const sil = [];
  for (let i = 0; i < 18; i++) { const a = TAU * i / 18, b = R(a) * 0.95; sil.push([b * Math.cos(a), b * Math.sin(a)]); }
  const S = shapeD(sil, true);
  /* leaf masses in three storeys: the rim first, then the shoulder, then the top of the crown over them */
  const storeys = [[], [], []], q0 = r * size;
  const ring = (st, f, sc) => {
    const k = Math.max(3, Math.round(TAU * f * r / (q0 * sc * 1.32))), a0 = rng() * TAU;
    for (let i = 0; i < k; i++) {
      const a = a0 + TAU * (i + (rng() - 0.5) * 0.55) / k, m = q0 * sc * (0.78 + rng() * 0.44), dd = Math.min(R(a) - m * 0.92, R(a) * f * (0.93 + rng() * 0.14));
      storeys[st].push([dd * Math.cos(a), dd * Math.sin(a), m]);
    }
  };
  ring(0, 0.84, 0.92);
  /* inside the rim the masses are scattered, not ringed: the lower ones first, the upper ones over them */
  const inner = scatter(Math.round(0.62 / (size * size)), r * 0.68, q0 * 0.86, rng, q.hollow ? 0.24 : 0).map((p) => [p[0], p[1], q0 * (0.74 + rng() * 0.5), Math.hypot(p[0], p[1]) / r + (rng() - 0.5) * 0.45]).sort((a, b) => b[3] - a[3]);
  const half = Math.ceil(inner.length * 0.55);
  storeys[1].push(...inner.slice(0, half)); storeys[2].push(...inner.slice(half));
  const warm = isGreen(c), dh = warm ? 1 : -0.4;
  const deep = tone(c, 0.1, -0.17, 10 * dh), T5 = [tone(c, 0.08, -0.115, 8 * dh), tone(c, 0.04, -0.06, 4 * dh), tone(c, 0, -0.01, 0), tone(c, 0.05, 0.045, -4 * dh), tone(c, 0.08, 0.095, -8 * dh)];
  const bumps = clamp(Math.round((q.bumps || 9) * (small ? 1.15 : 1)), 6, 15), ink = n(o.u * 0.45), inkC = tone(c, 0, -0.3, 8 * dh);
  let rim = S;
  const body = [];
  storeys.forEach((list, st) => {
    let under = '', cap = '';
    const by = ['', '', '', '', ''];
    for (const [x, y, m] of list) {
      const lit = litAt(x, y, r) * 0.85 + (st - 0.9) * 0.22 + (rng() - 0.5) * 0.85, lv = clamp(Math.round(1.9 + lit * 2), 0, 4);
      if (!st) rim += leafy(x, y, m * 1.03, bumps, rng, edge, q.depth);
      else under += leafy(x - m * 0.2, y + m * 0.21, m * 1.03, bumps - 2, rng, edge * 0.5, q.depth);
      by[lv] += leafy(x, y, m, bumps, rng, edge, q.depth);
      if (lit > -0.55) cap += leafy(x + m * 0.24, y - m * 0.24, m * (0.5 + rng() * 0.14), Math.max(5, bumps - 3), rng, edge, (q.depth || 0.2) * 1.3);
    }
    body.push(fillP(under, deep, 0.62) + by.map((d, i) => (d ? `<path d="${d}" fill="${T5[i]}" stroke="${inkC}" stroke-opacity="0.42" stroke-width="${ink}"/>` : '')).join('') + fillP(cap, tone(c, 0.14, 0.12, -9 * dh), 0.42));
  });
  /* single leaves over the masses: lit ones, shaded ones, and a few in the crown's own color to knit them together */
  const fk = clamp(Math.round((q.flecks || 60) * (small ? 1.5 : 1.7)), 60, 230), fl = (q.fleck || 0.05) * (small ? 1.25 : 1.05), fat = q.fat || 0.42;
  let lt = '', dk = '', md = '';
  for (let i = 0; i < fk; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * R(a) * 0.95, x = d * Math.cos(a), y = d * Math.sin(a), L = r * fl * (0.8 + rng() * 0.9), lit = litAt(x, y, r) + (rng() - 0.5) * 1.6;
    const m = leafP(x, y, a + (rng() - 0.5) * 2.6, L, L * fat);
    if (lit > 0.32) lt += m; else if (lit > -0.3) md += m; else dk += m;
  }
  const fw = r * fl * (q.fat || 0.42);
  return shadowOf(S, r, o, q.sh || 0.32) + `<path d="${rim}" fill="${deep}"${q.open ? ` fill-opacity="${n(1 - q.open)}"` : ''} stroke="${inkC}" stroke-opacity="0.55" stroke-width="${n(o.u * 0.6)}"/>` +
    (q.under || '') + body.join('') + fillP(dk, deep, 0.5) + fillP(md, tone(c, 0.05, 0.03, -3 * dh), 0.75) + fillP(lt, tone(c, 0.12, 0.15, -10 * dh), 0.6) +
    (q.tint ? tintFlecks(r, q.tint, rng, fw) : '') + `<path d="${S}" fill="url(#${leafTex})" fill-opacity="0.75"/><path d="${S}" fill="url(#ld-sunlit)"/>`;
}
/* a few leaves already turning, out on the sunny rim */
function tintFlecks(r, c, rng, w) {
  let d = '';
  for (let i = 0; i < 16; i++) { const a = -0.8 + (rng() - 0.5) * 3.4, q = r * (0.62 + rng() * 0.28), x = q * Math.cos(a), y = q * Math.sin(a), b = rng() * TAU; d += `M${n(x)},${n(y)}l${n(w * 1.6 * Math.cos(b))},${n(w * 1.6 * Math.sin(b))}`; }
  return lineP(d, c, w, 0.6);
}

/* ------------------------------------------------------------------ blooms, fruit and berries */
/* cone-shaped flower heads (crape myrtle, oakleaf hydrangea) and slim spikes (butterfly bush): packed florets, tapering outward */
function panicles(pts, L, W, fl, rng, slim) {
  let sh = '', a1 = '', a2 = '', hi = '';
  const k = slim ? 14 : 30;
  for (const [x, y, a] of pts) {
    const l = L * (0.75 + rng() * 0.45), ang = a + (rng() - 0.5) * 0.9, cx = Math.cos(ang), cy = Math.sin(ang);
    for (let i = 0; i < k; i++) {
      const t = i / k, sp = (rng() - 0.5) * W * (slim ? 0.7 : 1.25) * (1 - t * 0.85), px = x + cx * l * t - cy * sp, py = y + cy * l * t + cx * sp;
      if (i % 3 === 0) sh += dot(px - W * 0.14, py + W * 0.14);
      if (t < 0.55) a1 += dot(px, py); else a2 += dot(px, py);
      if (i % 2) hi += dot(px + W * 0.07, py - W * 0.09);
    }
  }
  return lineP(sh, '#0A1A0C', W * (slim ? 0.7 : 0.55), 0.2) + lineP(a1, tone(fl, 0.02, -0.07), W * (slim ? 0.42 : 0.3)) + lineP(a2, fl, W * (slim ? 0.32 : 0.24)) + lineP(hi, tone(fl, 0.05, 0.09), W * (slim ? 0.2 : 0.15), 0.9);
}
/* sprays of tiny flowers held along the twigs (redbud, serviceberry, spirea, abelia) */
function sprays(pts, R, w, fl, rng, k) {
  let lo = '', md = '', hi = '';
  for (const [x, y] of pts) for (let i = 0; i < k; i++) {
    const a = rng() * TAU, d = rng() * R, p = dot(x + d * Math.cos(a), y + d * Math.sin(a) * 0.8), t = rng();
    if (t < 0.34) lo += p; else if (t < 0.75) md += p; else hi += p;
  }
  return lineP(lo, tone(fl, 0, -0.14), w * 1.05, 0.9) + lineP(md, fl, w) + lineP(hi, tone(fl, 0.05, 0.1), w * 0.75);
}
/* round heads packed with florets (mophead hydrangeas, buttonbush) */
function flowerHeads(pts, R, fl, rng) {
  let sh = '', base = '', md = '', hi = '', lo = '';
  for (const [x, y] of pts) {
    const h = R * (0.72 + rng() * 0.45);
    sh += leafy(x - h * 0.16, y + h * 0.18, h * 1.02, 9, rng, 0, 0.12); base += leafy(x, y, h, 11, rng, 0, 0.14);
    for (let i = 0; i < 24; i++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * h * 0.86, u = d * Math.cos(a), v = d * Math.sin(a), l = litAt(u, v, h) + (rng() - 0.5) * 0.8;
      if (l > 0.2) hi += dot(x + u, y + v); else if (l > -0.45) md += dot(x + u, y + v); else lo += dot(x + u, y + v);
    }
  }
  return fillP(sh, '#0A1A0C', 0.32) + fillP(base, tone(fl, -0.15, -0.06)) + lineP(lo, tone(fl, -0.1, -0.12), R * 0.24, 0.7) + lineP(md, fl, R * 0.27) + lineP(hi, tone(fl, 0.05, 0.08), R * 0.24);
}
/* open, ruffled blooms with a shaded heart (roses, azaleas, gardenias) */
function ruffled(pts, R, fl, rng) {
  let sh = '', out = '', mid = '', hrt = '';
  for (const [x, y] of pts) {
    const h = R * (0.6 + rng() * 0.6);
    sh += dot(x - h * 0.2, y + h * 0.22);
    out += leafy(x, y, h, 5 + Math.floor(rng() * 2), rng, 0, 0.32);
    mid += leafy(x + h * 0.1, y - h * 0.1, h * 0.62, 5, rng, 0, 0.3);
    hrt += `M${n(x - h * 0.2)},${n(y + h * 0.05)}q${n(h * 0.2)},${n(-h * 0.34)} ${n(h * 0.38)},${n(-h * 0.02)}q${n(-h * 0.1)},${n(h * 0.24)} ${n(-h * 0.24)},${n(h * 0.06)}`;
  }
  return lineP(sh, '#0A1A0C', R * 1.9, 0.26) + `<path d="${out}" fill="${tone(fl, 0, -0.045)}" stroke="${tone(fl, 0, -0.26)}" stroke-opacity="0.45" stroke-width="${n(R * 0.07)}"/>` + fillP(mid, tone(fl, 0.05, 0.05)) + lineP(hrt, tone(fl, 0.05, -0.22), R * 0.13, 0.75);
}
/* four-bract dogwood flowers, in loose groups */
function bracts(pts, R, fl, rng) {
  let sh = '', p = '', c = '';
  for (const [x, y] of pts) for (let j = 0, k = 2 + Math.floor(rng() * 3); j < k; j++) {
    const h = R * (0.7 + rng() * 0.5), X = x + (rng() - 0.5) * R * 3.4, Y = y + (rng() - 0.5) * R * 3.4, a = rng() * 1.57;
    sh += dot(X - h * 0.25, Y + h * 0.25);
    for (let i = 0; i < 4; i++) p += leafP(X, Y, a + i * 1.571, h * (0.9 + rng() * 0.2), h * 0.62);
    c += dot(X, Y);
  }
  return lineP(sh, '#0A1A0C', R * 1.5, 0.22) + `<path d="${p}" fill="${fl}" stroke="${tone(fl, 0, -0.25)}" stroke-opacity="0.6" stroke-width="${n(R * 0.06)}"/>` + lineP(c, '#B7B64A', R * 0.3);
}
/* fruit or berries tucked among the leaves: a shaded side, the color, and a small highlight */
function fruits(pts, R, fl, rng, k, spread) {
  let sh = '', a = '', b = '', hi = '';
  for (const [x, y] of pts) for (let j = 0, m = 1 + Math.floor(rng() * k); j < m; j++) {
    const X = x + (rng() - 0.5) * R * (spread || 4), Y = y + (rng() - 0.5) * R * (spread || 4);
    sh += dot(X - R * 0.25, Y + R * 0.28);
    if (rng() < 0.65) a += dot(X, Y); else b += dot(X, Y);
    hi += dot(X + R * 0.32, Y - R * 0.34);
  }
  return lineP(sh, '#0A1A0C', R * 2.1, 0.4) + lineP(a, tone(fl, 0.02, -0.04), R * 2) + lineP(b, tone(fl, 0.05, 0.04, 6), R * 1.9) + lineP(hi, '#FFF6E0', R * 0.55, 0.6);
}

/* ------------------------------------------------------------------ species forms
 * Each plant in plants.js names a form (f). A form draws the plan view of that kind of plant, so maple, oak, ginkgo
 * and pine read differently on the plan. */
/* feathery conifer: sprays of foliage in overlapping tiers, longest at the bottom, up to a small leader */
function conifer(r, c, o, rng, q) {
  const deep = tone(c, 0.08, -0.1, 9), inkC = tone(c, 0, -0.2, 8), sil = [];
  for (let i = 0; i < 20; i++) { const a = TAU * i / 20, b = r * (0.68 + rng() * 0.08); sil.push([b * Math.cos(a), b * Math.sin(a)]); }
  const S = shapeD(sil, true), T4 = [tone(c, 0.05, -0.075, 7), tone(c, 0.02, -0.02, 3), tone(c, 0.05, 0.045, -4), tone(c, 0.08, 0.1, -8)];
  let s = shadowOf(S, r, o, 0.4) + `<path d="${S}" fill="${deep}"/>`, vein = '', tip = '';
  q.tiers.forEach(([f, k0, len], ti) => {
    const by = ['', '', '', ''], k = Math.round(k0 * (r < 5 ? 0.75 : 1)), a0 = rng() * TAU;
    let under = '';
    for (let i = 0; i < k; i++) {
      const a = a0 + TAU * (i + (rng() - 0.5) * 0.7) / k, L = r * len * (0.8 + rng() * 0.3), end = r * f * (0.92 + rng() * 0.1), b0 = Math.max(0, end - L), bend = (rng() - 0.5) * (q.droop || 0.2), hw = L * q.width * (0.85 + rng() * 0.3);
      const ux = Math.cos(a), uy = Math.sin(a), ex = Math.cos(a + bend), ey = Math.sin(a + bend), m = q.teeth;
      const P1 = (t, w) => [b0 * ux + (end * ex - b0 * ux) * t - uy * w, b0 * uy + (end * ey - b0 * uy) * t + ux * w];
      let d = `M${n(b0 * ux)},${n(b0 * uy)}`;
      const side = (sg, j) => { const t = j / m, w = hw * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.86)) * sg, t2 = P1(Math.min(1, t + 0.16), w * (1 + rng() * 0.25)), v = P1(t + 0.04, w * 0.62); return sg > 0 ? `L${n(t2[0])},${n(t2[1])}L${n(v[0])},${n(v[1])}` : `L${n(v[0])},${n(v[1])}L${n(t2[0])},${n(t2[1])}`; };
      for (let j = 0; j < m; j++) d += side(1, j);
      const e = P1(1, 0); d += `L${n(e[0])},${n(e[1])}`;
      for (let j = m - 1; j >= 0; j--) d += side(-1, j);
      const lv = clamp(Math.round(1.3 + litAt(ux, uy, 1) * 1.35 + ti * 0.22 + (rng() - 0.5) * 0.9), 0, 3);
      by[lv] += d + 'Z';
      const u = P1(0.5, 0); under += `M${n(b0 * ux - r * 0.02)},${n(b0 * uy + r * 0.025)}L${n(u[0] - r * 0.02)},${n(u[1] + r * 0.025)}`;
      const v0 = P1(0.12, 0), v1 = P1(0.86, 0); if (lv > 0) vein += `M${n(v0[0])},${n(v0[1])}L${n(v1[0])},${n(v1[1])}`;
      if (lv > 1) { const p = P1(0.8, hw * 0.3); tip += `M${n(p[0])},${n(p[1])}L${n(e[0])},${n(e[1])}`; }
    }
    s += lineP(under, deep, r * len * q.width * 1.7, 0.45) + by.map((d, i) => (d ? `<path d="${d}" fill="${T4[i]}" stroke="${inkC}" stroke-opacity="0.3" stroke-width="${n(o.u * 0.4)}"/>` : '')).join('');
  });
  return s + lineP(vein, tone(c, 0, -0.14, 6), r * 0.008, 0.4) + lineP(tip, tone(c, 0.12, 0.17, -10), r * 0.014, 0.6) + `<path d="${S}" fill="url(#ld-sunlit)"/>` + fillP(leafy(0, 0, r * 0.07, 7, rng, 0.8, 0.4), tone(c, 0.1, 0.12, -8));
}
const FORMS = {
  /* maples: dense, rounded, layered crown with pointed leaves */
  maple(r, sp, o, rng) { return crown(r, sp.c, o, rng, { size: 0.235, edge: 0.65, amp: 0.13, depth: 0.24, bumps: 11, flecks: 90, fleck: 0.04, tint: sp.ac }); },
  /* oaks: broad and rugged, big rounded leaf masses with deep gaps; willow oak is much finer */
  oak(r, sp, o, rng) {
    if (sp.fine) return crown(r, sp.c, o, rng, { size: 0.2, edge: 0.3, amp: 0.15, depth: 0.2, bumps: 9, flecks: 140, fleck: 0.045, fat: 0.24, sh: 0.36 });
    return crown(r, sp.c, o, rng, { size: 0.29, edge: 0.22, amp: 0.2, depth: 0.28, bumps: 12, flecks: 80, fleck: 0.05, sh: 0.38 });
  },
  /* ginkgo: open, irregular crown; tufts of fan-shaped leaves on spreading limbs */
  ginkgo(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.19, amp: 0.24, depth: 0.3, bumps: 8, flecks: 90, fleck: 0.045, fat: 0.7, open: 0.3, sh: 0.28, under: branching(r, 6, rng, 0.27, 2)('#6B5540', 0.8) });
  },
  /* river birch: airy and fine-textured; pale stems show in the middle */
  birch(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.165, edge: 0.45, amp: 0.14, depth: 0.22, bumps: 8, flecks: 150, fleck: 0.03, open: 0.16, sh: 0.24, under: branching(r, 7, rng, 0.34, 1)('#C9B69C', 0.9) });
  },
  /* redbud: wide crown of rounded leaves; rosy pink flowers all along the twigs */
  redbud(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.23, amp: 0.13, depth: 0.16, bumps: 9, flecks: 70, fleck: 0.05, fat: 0.75 }) + (sp.fl ? sprays(scatter(48, r * 0.88, r * 0.09, rng), r * 0.09, Math.max(0.09, r * 0.026), sp.fl, rng, 10) : '');
  },
  /* dogwood: flat, layered branches with white four-bract flowers */
  dogwood(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.24, edge: 0.35, amp: 0.15, depth: 0.2, bumps: 9, flecks: 60, fleck: 0.05 }) + (sp.fl ? bracts(scatter(24, r * 0.82, r * 0.17, rng), Math.max(0.2, r * 0.045), sp.fl, rng) : '');
  },
  /* crape myrtle: rounded vase shape carrying cone-shaped flower clusters at the branch tips */
  crape(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.24, amp: 0.13, depth: 0.2, bumps: 9, flecks: 60, fleck: 0.045 }) + (sp.fl ? panicles(scatter(22, r * 0.8, r * 0.22, rng, 0.1), r * 0.21, r * 0.13, sp.fl, rng) : '');
  },
  /* Japanese maple: low, layered, finely cut leaves */
  jmaple(r, sp, o, rng) { return crown(r, sp.c, o, rng, { size: 0.21, edge: 0.95, amp: 0.18, depth: 0.36, bumps: 12, flecks: 110, fleck: 0.05, fat: 0.26 }); },
  /* fruit trees: pruned to an open middle where the scaffold limbs show; fruit among the leaves */
  fruit(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.225, edge: 0.3, amp: 0.13, depth: 0.2, bumps: 9, flecks: 60, fleck: 0.05, hollow: true, under: branching(r, 4, rng, 0.3, 2)('#7A624A', 0.95) }) +
      fruits(scatter(17, r * 0.84, r * 0.2, rng, 0.14), Math.max(0.13, r * 0.024), sp.fr || '#C8322B', rng, 3, 5);
  },
  /* serviceberry: several stems, light open crown, airy white flowers */
  multistem(r, sp, o, rng) {
    return crown(r, sp.c, o, rng, { size: 0.2, edge: 0.2, amp: 0.17, depth: 0.2, bumps: 8, flecks: 70, fleck: 0.045, open: 0.14, sh: 0.26, under: branching(r, 6, rng, 0.27, 2)('#7F6B57', 0.85) }) +
      (sp.fl ? sprays(scatter(40, r * 0.86, r * 0.11, rng), r * 0.085, Math.max(0.08, r * 0.026), sp.fl, rng, 8) : '');
  },
  /* pines: rugged open crown of needle tufts carried on spreading limbs */
  pine(r, sp, o, rng) {
    const c = sp.c, deep = tone(c, 0.05, -0.15, 9), sil = [], ph = rng() * TAU;
    for (let i = 0; i < 16; i++) { const a = TAU * i / 16, b = r * (0.7 + 0.05 * Math.sin(3 * a + ph) + (rng() - 0.5) * 0.12); sil.push([b * Math.cos(a), b * Math.sin(a)]); }
    const S = shapeD(sil, true), tufts = scatter(Math.round(r < 6 ? 34 : 66), r * 0.84, r * 0.105, rng);
    for (let i = 0; i < 15; i++) { const a = TAU * (i + rng() * 0.5) / 15, b = r * (0.76 + rng() * 0.1); tufts.push([b * Math.cos(a), b * Math.sin(a), a]); }
    tufts.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
    let s = shadowOf(S, r, o, 0.32) + `<path d="${S}" fill="${deep}" fill-opacity="0.72"/>` + branching(r, 7, rng, 0.3, 2)('#66543F', 0.85);
    const T4 = [tone(c, 0.05, -0.09, 7), tone(c, 0, -0.02, 2), tone(c, 0.06, 0.06, -5), tone(c, 0.1, 0.13, -9)], half = Math.ceil(tufts.length / 2);
    for (const grp of [tufts.slice(0, half), tufts.slice(half)]) {   // outer tufts first, the upper ones over them
      const by = ['', '', '', ''];
      let core = '';
      for (const [x, y] of grp) {
        const q = r * (0.13 + rng() * 0.06), lv = clamp(Math.round(1.4 + litAt(x, y, r) * 1.5 + (rng() - 0.5)), 0, 3);
        core += leafy(x - q * 0.1, y + q * 0.12, q * 0.72, 7, rng, 0.6, 0.35);
        for (let j = 0; j < 17; j++) { const a = TAU * j / 17 + (rng() - 0.5) * 0.4, L = q * (0.7 + rng() * 0.45), i0 = q * 0.12, up = clamp(lv + (litAt(Math.cos(a), Math.sin(a), 1) > 0.3 ? 1 : litAt(Math.cos(a), Math.sin(a), 1) < -0.5 ? -1 : 0), 0, 3); by[up] += `M${n(x + i0 * Math.cos(a))},${n(y + i0 * Math.sin(a))}L${n(x + L * Math.cos(a))},${n(y + L * Math.sin(a))}`; }
      }
      s += fillP(core, deep, 0.8) + by.map((d, i) => lineP(d, T4[i], Math.max(0.035, r * 0.0135))).join('');
    }
    return s + `<path d="${S}" fill="url(#ld-sunlit)"/>`;
  },
  /* columnar evergreens (cedar, arborvitae, cypress): dense, feathery sprays */
  column(r, sp, o, rng) { return conifer(r, sp.c, o, rng, { tiers: [[1, 30, 0.42], [0.8, 25, 0.4], [0.58, 19, 0.36], [0.37, 12, 0.3], [0.2, 7, 0.2]], width: 0.24, teeth: 3, droop: 0.3 }); },
  /* deodar cedar: long, drooping, blue-green branches */
  deodar(r, sp, o, rng) { return conifer(r, sp.c, o, rng, { tiers: [[1, 17, 0.62], [0.82, 15, 0.56], [0.6, 12, 0.46], [0.38, 9, 0.34], [0.19, 6, 0.19]], width: 0.17, teeth: 5, droop: 0.5 }); },
  /* southern magnolia: whorls of big glossy leaves and creamy cupped flowers */
  magnolia(r, sp, o, rng) {
    const c = sp.c, deep = tone(c, 0.05, -0.08, 8), sil = [];
    for (let i = 0; i < 16; i++) { const a = TAU * i / 16, b = r * (0.72 + rng() * 0.08); sil.push([b * Math.cos(a), b * Math.sin(a)]); }
    const S = shapeD(sil, true), T4 = [tone(c, 0.05, -0.02, 6), tone(c, 0.02, 0.04, 2), tone(c, 0.02, 0.1, -3), tone(c, 0.02, 0.17, -7)];
    let s = shadowOf(S, r, o, 0.4) + `<path d="${S}" fill="${deep}"/>`, rib = '';
    const rimW = []; for (let i = 0; i < 13; i++) { const a = TAU * (i + rng() * 0.45) / 13, b = r * (0.74 + rng() * 0.07); rimW.push([b * Math.cos(a), b * Math.sin(a), a]); }
    const wh = scatter(34, r * 0.7, r * 0.15, rng).concat(rimW).sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1])), cut = Math.ceil(wh.length / 2);
    for (const grp of [wh.slice(0, cut), wh.slice(cut)]) {
      const by = ['', '', '', ''];
      let un = '';
      for (const [x, y] of grp) {
        const L = r * (0.2 + rng() * 0.05), a0 = rng() * TAU, lv0 = 1.1 + litAt(x, y, r) * 1.2;
        un += dot(x - L * 0.12, y + L * 0.14);
        for (let j = 0; j < 7; j++) { const a = a0 + TAU * j / 7 + (rng() - 0.5) * 0.3, l = L * (0.8 + rng() * 0.3), lv = clamp(Math.round(lv0 + litAt(Math.cos(a), Math.sin(a), 1) * 0.8 + (rng() - 0.5) * 0.7), 0, 3); by[lv] += leafP(x, y, a, l, l * 0.36); if (lv > 1) rib += `M${n(x + l * 0.15 * Math.cos(a))},${n(y + l * 0.15 * Math.sin(a))}L${n(x + l * 0.85 * Math.cos(a))},${n(y + l * 0.85 * Math.sin(a))}`; }
      }
      s += lineP(un, deep, r * 0.2, 0.5) + by.map((d, i) => (d ? `<path d="${d}" fill="${T4[i]}" stroke="${deep}" stroke-opacity="0.5" stroke-width="${n(o.u * 0.35)}"/>` : '')).join('');
    }
    s += lineP(rib, tone(c, -0.1, 0.3, -8), r * 0.006, 0.55) + `<path d="${S}" fill="url(#ld-sunlit)"/>`;
    if (!sp.fl) return s;
    let sh = '', p1 = '', p2 = '', eye = '';
    for (const [x, y] of scatter(5, r * 0.66, r * 0.36, rng)) {
      const h = r * (0.085 + rng() * 0.03), a0 = rng() * TAU;
      sh += dot(x - h * 0.25, y + h * 0.28); eye += dot(x, y);
      for (let j = 0; j < 6; j++) p1 += leafP(x, y, a0 + j * TAU / 6 + (rng() - 0.5) * 0.25, h * (1 + rng() * 0.15), h * 0.62);
      for (let j = 0; j < 3; j++) p2 += leafP(x, y, a0 + 0.5 + j * TAU / 3, h * 0.62, h * 0.42);
    }
    return s + lineP(sh, '#06120A', r * 0.2, 0.32) + `<path d="${p1}" fill="${sp.fl}" stroke="#B9AE93" stroke-opacity="0.7" stroke-width="${n(r * 0.005)}"/><path d="${p2}" fill="#FFFDF4" stroke="#C9BFA5" stroke-opacity="0.8" stroke-width="${n(r * 0.005)}"/>` + lineP(eye, '#C9B264', r * 0.028);
  },
  /* ornamental grasses: a fountain of fine arching blades, with feathery plumes or a haze of bloom at the tips */
  grass(r, sp, o, rng) {
    const c = sp.c, k = clamp(Math.round(74 + r * 10), 74, 130), sets = ['', '', '', ''], tips = [], sil = [];
    for (let i = 0; i < 14; i++) { const a = TAU * i / 14, b = r * (0.66 + rng() * 0.16); sil.push([b * Math.cos(a), b * Math.sin(a)]); }
    const S = shapeD(sil, true), w = Math.max(0.04, r * 0.042);
    for (let i = 0; i < k; i++) {
      const a = TAU * i / k + (rng() - 0.5) * 0.5, L = r * (i % 3 === 2 ? 0.42 + rng() * 0.3 : 0.7 + rng() * 0.3), bend = (rng() - 0.5) * 0.75, i0 = r * 0.05 * rng();
      const lv = clamp(Math.round(1.5 + litAt(Math.cos(a), Math.sin(a), 1) * 1.1 + (rng() - 0.5) * 1.8), 0, 3);
      sets[lv] += bladeP(i0 * Math.cos(a), i0 * Math.sin(a), a, L, w * (0.7 + rng() * 0.5), bend);
      if (i % 3 !== 2) tips.push([L * Math.cos(a + bend), L * Math.sin(a + bend), a + bend * 1.4]);
    }
    let s = shadowOf(S, r, o, 0.28) + fillP(S, tone(c, 0.05, -0.17, 6), 0.45);
    s += fillP(sets[0], tone(c, 0.06, -0.13, 7)) + fillP(sets[1], tone(c, 0.02, -0.04, 2)) + fillP(sets[2], tone(c, 0.05, 0.05, -4)) + fillP(sets[3], tone(c, 0.05, 0.14, -8));
    if (sp.fl && sp.pl === 'haze') {   // a soft cloud of tiny seed heads
      let a1 = '', a2 = '', a3 = '';
      for (let i = 0; i < 230; i++) { const a = rng() * TAU, d = r * (0.4 + 0.56 * Math.sqrt(rng())), x = d * Math.cos(a), y = d * Math.sin(a), l = r * (0.03 + rng() * 0.05), m = `M${n(x)},${n(y)}l${n(l * Math.cos(a))},${n(l * Math.sin(a))}`; if (i % 3 === 0) a1 += m; else if (i % 3 === 1) a2 += m; else a3 += m; }
      s += lineP(a1, tone(sp.fl, 0, -0.1), r * 0.035, 0.5) + lineP(a2, sp.fl, r * 0.03, 0.62) + lineP(a3, tone(sp.fl, 0.05, 0.1), r * 0.022, 0.8);
    } else if (sp.fl) {   // plumes: soft bristles around an arching stem
      const pl = tips.filter((t, i) => i % Math.max(2, Math.round(tips.length / 20)) === 0), L = Math.max(0.2, r * 0.22);
      let stem = '', lo = '', hi = '';
      for (const [x, y, a] of pl) {
        const bx = x * 0.82, by = y * 0.82;
        stem += `M${n(bx * 0.25)},${n(by * 0.25)}L${n(bx)},${n(by)}`;
        for (let j = 0; j < 15; j++) { const t = j / 15, sd = j % 2 ? 1 : -1, b = a + sd * (0.5 - t * 0.35), l = L * 0.3 * (1 - t * 0.6), px = bx + L * t * Math.cos(a), py = by + L * t * Math.sin(a), m = `M${n(px)},${n(py)}l${n(l * Math.cos(b))},${n(l * Math.sin(b))}`; if (sd * Math.sin(a - 0.8) > 0) hi += m; else lo += m; }
      }
      s += lineP(stem, tone(c, 0, 0.08, -8), r * 0.012, 0.8) + lineP(lo, tone(sp.fl, 0, -0.13), r * 0.026, 0.9) + lineP(hi, tone(sp.fl, 0, 0.04), r * 0.024);
    }
    return s;
  },
  /* shrubs: hd in plants.js picks the kind of flower (spike, ball, fruit); otherwise small loose clusters */
  shrub(r, sp, o, rng) {
    const s = crown(r, sp.c, o, rng, { size: 0.27, edge: 0.3, amp: 0.15, depth: 0.22, bumps: 9, flecks: 90, fleck: 0.07, fat: 0.4 });
    if (!sp.fl) return s;
    if (sp.hd === 'spike') return s + panicles(scatter(24, r * 0.8, r * 0.18, rng, 0.1), r * 0.25, r * 0.11, sp.fl, rng, true);
    if (sp.hd === 'ball') return s + flowerHeads(scatter(15, r * 0.8, r * 0.2, rng), r * 0.062, sp.fl, rng);
    if (sp.hd === 'fruit') return s + fruits(scatter(12, r * 0.8, r * 0.2, rng), Math.max(0.07, r * 0.032), sp.fl, rng, 2, 5);
    return s + sprays(scatter(32, r * 0.86, r * 0.12, rng), r * 0.09, Math.max(0.05, r * 0.035), sp.fl, rng, 8);
  },
  fine(r, sp, o, rng) {   // boxwood, yaupon: tight, small-leaved, nearly round
    return crown(r, sp.c, o, rng, { size: 0.2, edge: 0.25, amp: 0.07, depth: 0.16, bumps: 8, flecks: 190, fleck: 0.045, fat: 0.6, sh: 0.35 }) +
      (sp.fl ? sprays(scatter(26, r * 0.84, r * 0.13, rng), r * 0.085, Math.max(0.045, r * 0.034), sp.fl, rng, 8) : '');
  },
  spiky(r, sp, o, rng) {  // hollies: spiny, glossy, red berries
    return crown(r, sp.c, o, rng, { size: 0.21, edge: 1, amp: 0.1, depth: 0.3, bumps: 11, flecks: 120, fleck: 0.05, fat: 0.42, sh: 0.36 }) +
      (sp.fl ? fruits(scatter(24, r * 0.84, r * 0.14, rng), Math.max(0.045, r * 0.014), sp.fl, rng, 5, 5) : '');
  },
  mophead(r, sp, o, rng) { // hydrangeas: big leaves; round heads of florets, or the cones of oakleaf hydrangea
    const s = crown(r, sp.c, o, rng, { size: 0.26, edge: 0.55, amp: 0.13, depth: 0.28, bumps: 8, flecks: 50, fleck: 0.1, fat: 0.5 });
    if (!sp.fl) return s;
    if (sp.hd === 'cone') return s + panicles(scatter(14, r * 0.68, r * 0.3, rng), r * 0.27, r * 0.19, sp.fl, rng);
    return s + flowerHeads(scatter(clamp(Math.round(6 + r * 1.2), 6, 14), r * 0.72, r * 0.3, rng), r * 0.165, sp.fl, rng);
  },
  rose(r, sp, o, rng) {   // roses, azaleas and gardenias: compact mound with open, ruffled blooms
    const s = crown(r, sp.c, o, rng, { size: 0.25, edge: 0.3, amp: 0.13, depth: 0.22, bumps: 9, flecks: 100, fleck: 0.065, fat: 0.42 });
    return sp.fl ? s + ruffled(scatter(clamp(Math.round(15 + r * 4), 15, 40), r * 0.84, r * 0.13, rng), Math.max(0.09, r * 0.082), sp.fl, rng) : s;
  },
  berry(r, sp, o, rng) {  // beautyberry, blueberry, blackberry: loose leaves with berries in clusters along the stems
    const s = crown(r, sp.c, o, rng, { size: 0.23, edge: 0.45, amp: 0.18, depth: 0.26, bumps: 8, flecks: 90, fleck: 0.075, fat: 0.42, open: 0.06 });
    return sp.fl ? s + fruits(scatter(17, r * 0.8, r * 0.2, rng), Math.max(0.04, r * 0.021), sp.fl, rng, 7, 5.5) : s;
  },
};
/* Finished drawings are kept: a plan is redrawn after every edit, and a plant that didn't change costs nothing.
 * (Position is applied outside, so moving a plant reuses its drawing too.) */
const floraCache = new Map();
function plantForm(it, o, rng, def, defForm) {
  const base = spOf(it) || PLANT_BY_ID[def];
  const key = [it.id, it.type, n(it.r), base.id, base.c, base.fl, base.f, n(o.u), o.icon ? 1 : 0, o.season || '', SUN_MODE ? 1 : 0].join('|');
  let s = floraCache.get(key);
  if (s === undefined) {
    s = plantFormDraw(it, o, rng, base, defForm);
    if (floraCache.size > 900) floraCache.clear();
    floraCache.set(key, s);
  }
  return s;
}
function plantFormDraw(it, o, rng, base, defForm) {
  let sp0 = base;
  if (o.season && !o.icon) {
    sp0 = seasonSp(base, o.season) || Object.assign({}, base);
    if (sp0.bare) return bareCrown(it.r, o, rng, !!T[it.type].tree);
    if (base.fl && !sp0.fl) {   // out of bloom: berries still show in fall, and hydrangeas keep their dried heads
      if (base.f === 'berry' && o.season === 'fa') sp0.fl = base.fl;
      else if (base.f === 'mophead' && o.season !== 'sp') sp0.fl = '#B9A27A';
    }
  }
  const sp = Object.assign({}, sp0, { c: sp0.c === base.c ? tone(sp0.c, 0.24, 0) : tone(sp0.c, 0.02, 0) }, sp0.fl ? { fl: tone(sp0.fl, 0.12, 0) } : {}, sp0.ac ? { ac: tone(sp0.ac, 0.15, 0) } : {});
  leafTex = (isGreen(sp0.c) ? 'ld-leaf' : 'ld-leafN') + (it.r < 5 ? 'B' : 'A');
  return (FORMS[sp.f] || FORMS[defForm])(it.r, sp, o, rng);
}

/* ------------------------------------------------------------------ bed plants and crops
 * HABIT: how a bed plant grows [leaves, bloom, bloom size in feet, blooms per plant].
 * All plants of one kind in a bed go into one brush (a set of shared paths), so a bed of 200 plants is about ten elements. */
const HABIT = {
  ruhi: ['mound', 'daisy', 0.2, 9], ecpu: ['mound', 'daisy', 0.22, 7], hesd: ['strap', 'trumpet', 0.2, 6], hosp: ['broad', 'spike', 0.55, 2],
  peat: ['feather', 'spike', 0.95, 9], phpa: ['mound', 'umbel', 0.32, 4], cove: ['feather', 'daisy', 0.11, 11],
  ziel: ['mound', 'double', 0.18, 3], caro: ['mound', 'star', 0.12, 5], bese: ['mound', 'dots', 0.09, 9], taer: ['feather', 'double', 0.16, 4], pehy: ['mound', 'trumpet', 0.17, 4], viwi: ['mound', 'pansy', 0.13, 3],
  astu: ['mound', 'umbel', 0.24, 6], asin: ['mound', 'umbel', 0.25, 5], modi: ['mound', 'daisy', 0.23, 7], agfo: ['mound', 'spike', 0.42, 6], lisp: ['strap', 'spike', 0.5, 4], pedi: ['mound', 'spike', 0.45, 5],
  baau: ['mound', 'spike', 0.8, 9], pymu: ['mound', 'umbel', 0.2, 8], eupu: ['mound', 'umbel', 0.5, 5], soru: ['mound', 'plume', 0.65, 7], syno: ['mound', 'daisy', 0.12, 13], sane: ['mound', 'spike', 0.46, 7],
  hean: ['broad', 'sun', 0.4, 1], cobi: ['feather', 'daisy', 0.17, 3], laca: ['mound', 'umbel', 0.16, 9], tiro: ['mound', 'daisy', 0.22, 7],
  soly: ['mound', 'fruit', 0.13, 7], caan: ['mound', 'fruit', 0.11, 5], some: ['broad', 'fruit', 0.15, 4], abes: ['broad', 'star', 0.13, 3], zema: ['corn', 'tassel', 0.26, 1],
  phvu: ['mound'], phco: ['mound', 'dots', 0.05, 3], viun: ['mound'], cusa: ['broad', 'star', 0.09, 4], cupe: ['squash', 'star', 0.24, 4], cumo: ['vine', 'gourd', 0.34, 3], cupu: ['vine', 'pumpkin', 0.5, 3], cuma: ['vine', 'pumpkin', 2.1, 1], cila: ['vine', 'melon', 0.62, 3], cume: ['vine', 'gourd', 0.32, 4],
  ipba: ['mound'], lasa: ['head'], spol: ['mound'], brok: ['kale'], brca: ['head'], brit: ['kale', 'crownhead', 0.24, 1], bevu: ['chard'], daca: ['feather'], rasa: ['mound'], beet: ['chard'], alce: ['strap'], alsa: ['strap'], sotu: ['mound'], pisa: ['mound', 'dots', 0.05, 3],
  ocba: ['mound'], cosa: ['feather'], angr: ['feather', 'umbel', 0.2, 3], pecr: ['feather'], saro: ['needle', 'dots', 0.07, 14], thvu: ['feather', 'dots', 0.05, 9], orvu: ['mound', 'dots', 0.07, 9], saof: ['mound', 'spike', 0.4, 5], alsc: ['strap', 'pom', 0.09, 3], laan: ['needle', 'spike', 0.55, 13],
  fran: ['mound', 'fruit', 0.055, 4], asof: ['feather'], limu: ['strap', 'spike', 0.3, 1], opja: ['strap'], trja: ['mound'], phsu: ['mound', 'star', 0.08, 3], ajre: ['mound', 'spike', 0.25, 1],
};
const habitOf = (sp) => sp.hb || HABIT[sp.id] || (sp.g ? ['strap'] : ['mound', sp.fl ? 'dots' : '', 0.1, 6]);
/* the brush for one kind of plant: call add(x, y, radius) for each plant, then svg() */
function bedBrush(sp, rng, o, count) {
  const c = tone(sp.c, 0.24, 0), fl = sp.fl ? tone(sp.fl, 0.12, 0) : '', [leaf, bloom, bs, bk] = habitOf(sp), lean = count > 260 ? 0.5 : count > 110 ? 0.72 : 1;   // big beds: fewer strokes on each plant
  const g = !isGreen(sp.c) ? -0.4 : 1, tones = [tone(c, 0.06, -0.13, 8 * g), tone(c, 0.02, -0.045, 3 * g), tone(c, 0.05, 0.045, -4 * g), tone(c, 0.08, 0.12, -9 * g)];
  const L = ['', '', '', ''], F = {};
  let shd = '', core = '', rib = '', stem = '', rMax = 0.1, stroke = leaf === 'feather' || leaf === 'needle', extra = '';
  const put = (k, d) => { F[k] = (F[k] || '') + d; };
  const lv = (a, j, bias) => clamp(Math.round(1.35 + litAt(Math.cos(a), Math.sin(a), 1) * 1 + (bias || 0) + (rng() - 0.5) * 1.3), 0, 3);
  const K = (k) => Math.max(3, Math.round(k * lean));
  const foliage = {
    mound(x, y, R0) {   // overlapping pointed leaves: a loose skirt, then a lighter middle. Bigger plants carry more leaves, not bigger ones
      const R = R0 * 0.94, big = clamp(R / 0.8, 1, 2.2), z = 1 / Math.sqrt(big);
      for (let i = 0, k = K(19 * big); i < k; i++) { const a = TAU * i / k + (rng() - 0.5) * 0.8, b0 = R * (0.98 - z * (0.62 - rng() * 0.26)), l = R * z * (0.36 + rng() * 0.2); L[lv(a)] += leafP(x + b0 * Math.cos(a), y + b0 * Math.sin(a), a + (rng() - 0.5) * 1.1, l, l * 0.46); }
      if (big > 1.3) for (let i = 0, k = K(12 * big); i < k; i++) { const a = rng() * TAU, b0 = R * (0.3 + rng() * 0.32), l = R * z * (0.34 + rng() * 0.2); L[lv(a, 0, 0.2)] += leafP(x + b0 * Math.cos(a), y + b0 * Math.sin(a), a + (rng() - 0.5) * 1.6, l, l * 0.46); }
      for (let i = 0, k = K(14 * big); i < k; i++) { const a = rng() * TAU, b0 = R * rng() * 0.36, l = R * z * (0.3 + rng() * 0.18); L[lv(a, 0, 0.5)] += leafP(x + b0 * Math.cos(a), y + b0 * Math.sin(a), a, l, l * 0.42); }
    },
    broad(x, y, R) {
      for (let ring = 0; ring < 2; ring++) for (let i = 0, k = ring ? K(5) : K(8); i < k; i++) { const a = TAU * (i + ring * 0.5) / k + (rng() - 0.5) * 0.4, l = R * (ring ? 0.6 : 0.95) * (0.88 + rng() * 0.2); L[lv(a, 0, ring * 0.7)] += leafP(x, y, a, l, l * 0.42); rib += `M${n(x + l * 0.2 * Math.cos(a))},${n(y + l * 0.2 * Math.sin(a))}L${n(x + l * 0.82 * Math.cos(a))},${n(y + l * 0.82 * Math.sin(a))}`; }
    },
    strap(x, y, R) { for (let i = 0, k = K(17); i < k; i++) { const a = TAU * i / k + (rng() - 0.5) * 0.5, l = R * (0.6 + rng() * 0.48); L[lv(a)] += bladeP(x, y, a, l, R * 0.13, (rng() - 0.5) * 0.9); } },
    corn(x, y, R) { const a0 = rng() * TAU; for (let i = 0; i < 13; i++) { const a = a0 + (i % 2) * Math.PI + (rng() - 0.5) * 2, l = R * (0.85 + rng() * 0.5); L[lv(a)] += bladeP(x, y, a, l, R * 0.24, (rng() - 0.5) * 1.1); } },
    feather(x, y, R) { for (let i = 0, k = K(30); i < k; i++) { const a = rng() * TAU, b0 = R * rng() * 0.55, l = R * (0.22 + rng() * 0.26), p = [x + b0 * Math.cos(a), y + b0 * Math.sin(a)]; L[lv(a, 0, 0.4 - b0 / R)] += `M${n(p[0])},${n(p[1])}l${n(l * Math.cos(a + 0.35))},${n(l * Math.sin(a + 0.35))}M${n(p[0])},${n(p[1])}l${n(l * Math.cos(a - 0.35))},${n(l * Math.sin(a - 0.35))}`; } },
    needle(x, y, R) { for (let i = 0, k = K(44); i < k; i++) { const a = rng() * TAU, b0 = R * Math.sqrt(rng()) * 0.68, l = R * (0.2 + rng() * 0.2); L[lv(a)] += `M${n(x + b0 * Math.cos(a))},${n(y + b0 * Math.sin(a))}l${n(l * Math.cos(a))},${n(l * Math.sin(a))}`; } },
    kale(x, y, R) {
      for (let ring = 0; ring < 3; ring++) for (let i = 0, k = [7, 6, 4][ring]; i < k; i++) { const a = TAU * (i + ring * 0.5) / k + (rng() - 0.5) * 0.4, l = R * [0.98, 0.68, 0.36][ring], q = l * 0.62; L[lv(a, 0, ring * 0.45)] += leafy(x + q * Math.cos(a), y + q * Math.sin(a), l * 0.36, 7, rng, 0.2, 0.34); rib += `M${n(x)},${n(y)}L${n(x + l * 0.85 * Math.cos(a))},${n(y + l * 0.85 * Math.sin(a))}`; }
    },
    chard(x, y, R) {
      for (let i = 0, k = K(9); i < k; i++) { const a = TAU * i / k + (rng() - 0.5) * 0.5, l = R * (0.75 + rng() * 0.3); L[lv(a)] += leafP(x + l * 0.15 * Math.cos(a), y + l * 0.15 * Math.sin(a), a, l, l * 0.4); stem += `M${n(x)},${n(y)}L${n(x + l * 0.7 * Math.cos(a))},${n(y + l * 0.7 * Math.sin(a))}`; }
    },
    head(x, y, R) {   // lettuce and cabbage: ruffled leaves wrapped around a pale heart
      for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + (rng() - 0.5) * 0.3; L[clamp(lv(a) - 1, 0, 1)] += leafy(x + R * 0.48 * Math.cos(a), y + R * 0.48 * Math.sin(a), R * 0.46, 8, rng, 0, 0.26); rib += `M${n(x + R * 0.3 * Math.cos(a))},${n(y + R * 0.3 * Math.sin(a))}L${n(x + R * 0.82 * Math.cos(a))},${n(y + R * 0.82 * Math.sin(a))}`; }
      for (let i = 0; i < 4; i++) { const a = TAU * i / 4 + rng(); L[2] += leafy(x + R * 0.2 * Math.cos(a), y + R * 0.2 * Math.sin(a), R * 0.34, 7, rng, 0, 0.24); }
      L[3] += leafy(x + R * 0.05, y - R * 0.05, R * 0.27, 6, rng, 0, 0.2);
      stem += `M${n(x - R * 0.12)},${n(y + R * 0.06)}q${n(R * 0.12)},${n(-R * 0.2)} ${n(R * 0.26)},${n(-R * 0.1)}`;
    },
    squash(x, y, R) {
      for (let i = 0; i < 9; i++) { const a = TAU * i / 9 + (rng() - 0.5) * 0.4, d = R * (i % 2 ? 0.42 : 0.68), q = R * (0.26 + rng() * 0.07), px = x + d * Math.cos(a), py = y + d * Math.sin(a); stem += `M${n(x)},${n(y)}L${n(px)},${n(py)}`; L[lv(a, 0, i % 2 ? 0.6 : 0)] += leafy(px, py, q, 9, rng, 0.7, 0.34); for (const e of [-0.6, 0, 0.6]) rib += `M${n(px - q * 0.4 * Math.cos(a))},${n(py - q * 0.4 * Math.sin(a))}L${n(px + q * 0.7 * Math.cos(a + e))},${n(py + q * 0.7 * Math.sin(a + e))}`; }
    },
    vine(x, y, R) {   // running vines with a big leaf at every joint
      const big = clamp(R * 0.2, 0.2, 0.62);
      for (let i = 0; i < 6; i++) {
        let a = TAU * i / 6 + rng() * 0.7, px = x, py = y;
        const step = big * 1.35, m = Math.round(R * 0.9 / step);
        for (let j = 0; j < m; j++) {
          a += (rng() - 0.5) * 0.7; const qx = px + step * Math.cos(a), qy = py + step * Math.sin(a);
          stem += `M${n(px)},${n(py)}L${n(qx)},${n(qy)}`; px = qx; py = qy;
          for (const sd of rng() < 0.6 ? [-1, 1] : [rng() < 0.5 ? -1 : 1]) { const b = a + sd * 1.3, q = big * (0.62 + rng() * 0.36), lx = px + big * 0.7 * Math.cos(b), ly = py + big * 0.7 * Math.sin(b); L[lv(b, 0, litAt(lx - x, ly - y, R) * 0.5)] += leafy(lx, ly, q, 8, rng, 0.45, 0.3); rib += `M${n(lx - q * 0.5 * Math.cos(b))},${n(ly - q * 0.5 * Math.sin(b))}L${n(lx + q * 0.6 * Math.cos(b))},${n(ly + q * 0.6 * Math.sin(b))}`; }
        }
      }
    },
  };
  const petals = (x, y, r, k, w) => { const a0 = rng() * TAU; for (let i = 0; i < k; i++) { const a = a0 + TAU * i / k; put(litAt(Math.cos(a), Math.sin(a), 1) > -0.2 ? 'pet' : 'petD', leafP(x + r * 0.12 * Math.cos(a), y + r * 0.12 * Math.sin(a), a, r * 0.95, r * w)); } };
  const spot = (R, f) => { const a = rng() * TAU, d = Math.sqrt(rng()) * R * f; return [d * Math.cos(a), d * Math.sin(a), a]; };
  const flower = {
    daisy(x, y, r) { put('fsh', dot(x - r * 0.25, y + r * 0.3)); petals(x, y, r, 9, 0.4); put('eye', dot(x, y)); },
    sun(x, y, r) { put('fsh', dot(x - r * 0.3, y + r * 0.32)); petals(x, y, r, 14, 0.3); petals(x, y, r * 0.8, 12, 0.3); put('eye', dot(x, y)); },
    double(x, y, r) { put('fsh', dot(x - r * 0.25, y + r * 0.3)); petals(x, y, r, 10, 0.44); petals(x, y, r * 0.66, 8, 0.44); put('eyeL', dot(x, y)); },
    star(x, y, r) { petals(x, y, r, 5, 0.75); put('eyeL', dot(x, y)); },
    trumpet(x, y, r) { put('fsh', dot(x - r * 0.25, y + r * 0.3)); petals(x, y, r, 6, 0.6); put('eyeL', dot(x, y)); },
    pansy(x, y, r) { petals(x, y, r, 5, 0.85); put('eyeL', dot(x, y)); },
    pom(x, y, r) { put('fsh', dot(x - r * 0.25, y + r * 0.3)); put('blobD', leafy(x, y, r, 8, rng, 0, 0.25)); put('blob', leafy(x + r * 0.12, y - r * 0.12, r * 0.66, 7, rng, 0, 0.3)); },
    dots(x, y, r) { put(rng() < 0.5 ? 'dt' : 'dtH', dot(x, y)); if (rng() < 0.6) put('dtD', dot(x + r * 0.7, y + r * 0.6)); },
    umbel(x, y, r) { put('fsh', dot(x - r * 0.2, y + r * 0.25)); for (let i = 0; i < 12; i++) { const [u, v] = spot(r, 0.85); put(litAt(u, v, r) > 0.15 ? 'umH' : litAt(u, v, r) > -0.4 ? 'um' : 'umD', dot(x + u, y + v)); } },
    plume(x, y, r, a) { for (let i = 0; i < 12; i++) { const t = i / 12, w = r * 0.26 * (1 - t), px = x + r * t * Math.cos(a) + (rng() - 0.5) * w, py = y + r * t * Math.sin(a) + (rng() - 0.5) * w; put(rng() < 0.4 ? 'spH' : rng() < 0.6 ? 'sp' : 'spD', dot(px, py)); } },
    spike(x, y, r, a) { for (let i = 0; i < 8; i++) { const t = i / 8, px = x + r * t * Math.cos(a) + (rng() - 0.5) * r * 0.08, py = y + r * t * Math.sin(a) + (rng() - 0.5) * r * 0.08; put(i % 3 === 2 ? 'spH' : i % 3 ? 'sp' : 'spD', dot(px, py)); } },
    tassel(x, y, r) { for (let i = 0; i < 6; i++) { const a = rng() * TAU; put('tas', `M${n(x)},${n(y)}l${n(r * Math.cos(a))},${n(r * Math.sin(a))}`); } },
    fruit(x, y, r) { put('frS', dot(x - r * 0.3, y + r * 0.35)); put(rng() < 0.7 ? 'fr' : 'frL', dot(x, y)); put('frH', dot(x + r * 0.32, y - r * 0.34)); },
    crownhead(x, y, r) { put('blobD', leafy(x, y, r, 10, rng, 0, 0.2)); for (let i = 0; i < 9; i++) { const [u, v] = spot(r, 0.8); put('fl', dot(x + u, y + v)); } },
    gourd(x, y, r, a) { extra += squashFruit(x, y, r * (0.8 + rng() * 0.35), fl, a, rng, 0.72); },
    melon(x, y, r, a) { extra += melonFruit(x, y, r * (0.8 + rng() * 0.3), fl, a, rng); },
    pumpkin(x, y, r) { extra += pumpkinFruit(x, y, r * (0.8 + rng() * 0.3), fl, rng); },
  };
  return {
    add(x, y, R) {
      rMax = Math.max(rMax, R);
      if (leaf === 'vine') shd += dot(x, y); else shd += dot(x - R * 0.12, y + R * 0.14);
      core += dot(x, y);
      (foliage[leaf] || foliage.mound)(x, y, R);
      if (!fl || !flower[bloom]) return;
      const k = Math.max(1, Math.round(bk * (lean < 0.7 && bk > 3 ? 0.65 : 1))), big = bloom === 'pumpkin' || bloom === 'melon' || bloom === 'gourd';
      const radial = bloom === 'spike' || bloom === 'plume', a0 = rng() * TAU;
      for (let i = 0; i < k; i++) {
        const a = a0 + TAU * i / k + (rng() - 0.5) * 0.7, d = k === 1 ? 0 : R * (radial ? 0.12 + rng() * 0.45 : big ? 0.35 + rng() * 0.3 : 0.18 + 0.62 * Math.sqrt(rng()));
        flower[bloom](x + d * Math.cos(a), y + d * Math.sin(a), Math.min(bs * (0.82 + rng() * 0.36), R * (big ? 0.42 : radial ? 0.85 : 0.5)), a);
      }
    },
    svg() {
      const b = Math.min(bs || 0.1, rMax * (bloom === 'spike' || bloom === 'plume' ? 0.85 : 0.5)), ink = tone(c, 0, -0.26, 8 * g);
      let s = lineP(shd, '#120A05', rMax * (leaf === 'vine' ? 0.5 : 1.72), 0.3) + (leaf === 'mound' || leaf === 'broad' || leaf === 'squash' ? lineP(core, tone(c, 0.05, -0.15, 8 * g), rMax * 1.15, 0.85) : '');
      s += lineP(leaf === 'vine' || leaf === 'squash' ? stem : '', tone(c, 0.05, 0.1, -10), Math.min(0.08, rMax * 0.05));
      s += L.map((d, i) => (!d ? '' : stroke ? lineP(d, tones[i], rMax * (leaf === 'needle' ? 0.07 : 0.055)) : `<path d="${d}" fill="${tones[i]}" stroke="${ink}" stroke-opacity="0.28" stroke-width="${n(Math.max(0.01, Math.min(o.u * 0.35, rMax * 0.035)))}"/>`)).join('');
      s += lineP(rib, tone(c, -0.05, 0.2, -8), rMax * 0.03, 0.5) + (leaf === 'chard' ? lineP(stem, fl || '#D8344A', rMax * (sp.id === 'beet' ? 0.04 : 0.075)) : leaf === 'head' ? lineP(stem, tone(c, 0, 0.2, -6), rMax * 0.04, 0.8) : '');
      if (!fl) return s + extra;
      const up = bloom === 'spike' && toHsl(fl)[2] < 0.5 ? 0.09 : 0, dk = tone(fl, 0, up - 0.13), hi = tone(fl, 0.04, up + 0.1), pw = n(Math.max(0.008, b * 0.05)), line = tone(fl, 0, -0.3);
      const pet = (d, col) => (d ? `<path d="${d}" fill="${col}" stroke="${line}" stroke-opacity="0.28" stroke-width="${pw}"/>` : '');
      s += lineP(F.fsh, '#0C140A', b * 1.7, 0.26) + pet(F.petD, tone(fl, 0, -0.06)) + pet(F.pet, fl) + lineP(F.eye, bloom === 'sun' ? '#4A2E18' : sp.id === 'ecpu' ? '#B5622B' : sp.id === 'cobi' || sp.id === 'syno' || sp.id === 'ziel' ? '#E9B93C' : '#5A3718', b * (bloom === 'sun' ? 0.95 : 0.55)) + lineP(F.eyeL, bloom === 'pansy' ? '#F0C93A' : tone(fl, -0.1, 0.18), b * 0.36);
      s += pet(F.blobD, tone(fl, 0, -0.07)) + fillP(F.blob, hi) + lineP(F.dtD, dk, b * 1.3) + lineP(F.dt, fl, b * 1.5) + lineP(F.dtH, hi, b * 1.3);
      s += lineP(F.umD, dk, b * 0.5) + lineP(F.um, fl, b * 0.48) + lineP(F.umH, hi, b * 0.42) + lineP(F.spD, dk, b * 0.22) + lineP(F.sp, up ? tone(fl, 0, up) : fl, b * 0.21) + lineP(F.spH, hi, b * 0.16) + lineP(F.tas, tone(fl, -0.2, 0), b * 0.12) + lineP(F.fl, tone(fl, 0, 0.1), b * 0.3);
      return s + lineP(F.frS, '#0C140A', b * 2.1, 0.4) + lineP(F.fr, tone(fl, 0, -0.03), b * 2) + lineP(F.frL, tone(fl, 0.05, 0.06, 8), b * 1.8) + lineP(F.frH, '#FFF6E0', b * 0.5, 0.65) + extra;
    },
  };
}
/* a ribbed pumpkin seen from above, with its stem */
function pumpkinFruit(x, y, r, fl, rng) {
  const k = 9, a0 = rng() * TAU;
  let out = '', ribs = '';
  for (let i = 0; i < k; i++) {
    const a = a0 + TAU * i / k, b = a0 + TAU * (i + 1) / k, m = (a + b) / 2, q = r * (1.12 + rng() * 0.05);
    out += `${i ? '' : `M${n(x + r * 0.95 * Math.cos(a))},${n(y + r * 0.88 * Math.sin(a))}`}Q${n(x + q * Math.cos(m))},${n(y + q * 0.93 * Math.sin(m))} ${n(x + r * 0.95 * Math.cos(b))},${n(y + r * 0.88 * Math.sin(b))}`;
    ribs += `M${n(x + r * 0.16 * Math.cos(a))},${n(y + r * 0.15 * Math.sin(a))}Q${n(x + r * 0.6 * Math.cos(a + 0.09))},${n(y + r * 0.56 * Math.sin(a + 0.09))} ${n(x + r * 0.93 * Math.cos(a))},${n(y + r * 0.86 * Math.sin(a))}`;
  }
  out += 'Z';
  return `<path d="${out}" transform="translate(${n(-r * 0.12)} ${n(r * 0.14)})" fill="#0C140A" fill-opacity="0.4"/><path d="${out}" fill="${fl}" stroke="${tone(fl, 0, -0.24)}" stroke-width="${n(r * 0.03)}"/>` + lineP(ribs, tone(fl, 0.05, -0.16, -6), r * 0.055, 0.6) + `<path d="${out}" fill="url(#ld-orb)"/>` +
    lineP(`M${n(x)},${n(y)}q${n(r * 0.1)},${n(-r * 0.05)} ${n(r * 0.2)},${n(-r * 0.2)}`, '#6F7A3C', r * 0.15) + lineP(`M${n(x)},${n(y)}q${n(r * 0.1)},${n(-r * 0.06)} ${n(r * 0.19)},${n(-r * 0.21)}`, '#A3A862', r * 0.05);
}
function ovalFruitD(L, w) { return `M${n(-L)},0C${n(-L)},${n(-w * 1.2)} ${n(L)},${n(-w * 1.2)} ${n(L)},0C${n(L)},${n(w * 1.2)} ${n(-L)},${n(w * 1.2)} ${n(-L)},0Z`; }
function squashFruit(x, y, r, fl, a, rng, f) {
  const d = ovalFruitD(r, r * f), t = `translate(${n(x)} ${n(y)}) rotate(${n(a * 57.3 + 60)})`;
  return `<path d="${d}" transform="translate(${n(-r * 0.12)} ${n(r * 0.14)}) ${t}" fill="#0C140A" fill-opacity="0.38"/><g transform="${t}"><path d="${d}" fill="${fl}" stroke="${tone(fl, 0, -0.24)}" stroke-width="${n(r * 0.04)}"/><path d="${d}" fill="url(#ld-orb)"/>${lineP(`M${n(-r)},0h${n(-r * 0.22)}`, '#7B8244', r * 0.12)}</g>`;
}
function melonFruit(x, y, r, fl, a, rng) {
  const d = ovalFruitD(r, r * 0.72), t = `translate(${n(x)} ${n(y)}) rotate(${n(a * 57.3 + 60)})`;
  let st = '';
  for (const q of [-0.42, -0.14, 0.14, 0.42]) { st += `M${n(-r * 0.86)},${n(q * r * 0.4)}`; for (let i = 1; i <= 5; i++) st += `L${n(-r * 0.86 + r * 1.72 * i / 5)},${n(q * r * (i === 5 ? 0.4 : 1.25) + (rng() - 0.5) * r * 0.1)}`; }
  return `<path d="${d}" transform="translate(${n(-r * 0.12)} ${n(r * 0.14)}) ${t}" fill="#0C140A" fill-opacity="0.38"/><g transform="${t}"><path d="${d}" fill="${tone(fl, 0, 0.12)}" stroke="${tone(fl, 0, -0.12)}" stroke-width="${n(r * 0.04)}"/>${lineP(st, tone(fl, 0.05, -0.06), r * 0.09, 0.9)}<path d="${d}" fill="url(#ld-orb)"/></g>`;
}
/* what a bed plant looks like this season: null = nothing to draw but (for perennials) the cut-back crown */
function bedPlantNow(sp, o) { return o.season && !o.icon ? seasonSp(sp, o.season) : sp; }
/* plants at [x, y, species, radius]: one brush for each kind */
function drawPlants(list, rng, o) {
  const kinds = new Map();
  for (const q of list) { if (!kinds.has(q[2])) kinds.set(q[2], []); kinds.get(q[2]).push(q); }
  let s = '', cut = '';
  for (const [sp, qs] of kinds) {
    const now = bedPlantNow(sp, o);
    if (!now) { if (sp.t === 'perennial') for (const [x, y, , R] of qs) for (let i = 0; i < 4; i++) cut += `M${n(x + (rng() - 0.5) * R * 0.4)},${n(y + (rng() - 0.5) * R * 0.4)}l${n((rng() - 0.5) * R * 0.4)},${n((rng() - 0.5) * R * 0.4)}`; continue; }
    const b = bedBrush(now, rng, o, list.length);
    for (const [x, y, , R] of qs) b.add(x, y, R);
    s += b.svg();
  }
  return lineP(cut, '#A08A66', 0.06, 0.8) + s;
}
const bedR = (sp, spc) => spc * (sp.v ? 0.52 : sp.t === 'annual' ? 0.56 : 0.58);
/* one plant on its own (planters, pots, teaching gardens) */
function clump(sp, px, py, rng, o, spc) { return drawPlants([[px, py, sp, bedR(sp, spc)]], rng, o); }
/* a mat of ground cover: leafy edge, leaves of two tones over the texture, flowers in loose patches */
function groundMat(d, insideF, bb, sp, o, rng) {
  const c = tone(sp.c, 0.24, 0), W = bb[2] - bb[0], H = bb[3] - bb[1], grassy = habitOf(sp)[0] === 'strap', k = clamp(Math.round(W * H * 9), 40, 700), ins = insideF(0.12), g = isGreen(sp.c) ? 1 : -0.4;
  let dk = '', lt = '', md = '';
  for (let i = 0; i < k; i++) {
    const x = bb[0] + rng() * W, y = bb[1] + rng() * H; if (!ins(x, y)) continue;
    const a = rng() * TAU, L = grassy ? 0.4 + rng() * 0.3 : 0.16 + rng() * 0.12, p = grassy ? bladeP(x, y, a, L, 0.09, (rng() - 0.5) * 0.8) : leafP(x, y, a, L, L * 0.42), t = rng();
    if (t < 0.36) dk += p; else if (t < 0.7) md += p; else lt += p;
  }
  const edge = (w, dash, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash}"/>`;
  let s = `<path d="${d}" transform="translate(-0.12 0.14)" fill="none" stroke="#0A140A" stroke-opacity="0.2" stroke-width="0.6"/>` + edge(0.46, '0.01 0.41 0.01 0.29 0.01 0.52', tone(c, 0.05, -0.09, 6 * g)) + edge(0.34, '0.01 0.37 0.01 0.55 0.01 0.31', c);
  s += `<path d="${d}" fill="${tone(c, 0.03, -0.035, 3 * g)}"/><path d="${d}" fill="url(#ld-leafy)"/>` + fillP(dk, tone(c, 0.06, -0.12, 8 * g), 0.8) + fillP(md, c) + fillP(lt, tone(c, 0.06, 0.09, -7 * g), 0.9);
  if (sp.fl) {
    const pts = [], ins2 = insideF(0.45);
    for (let i = 0, m = clamp(Math.round(W * H / 1.6), 4, 220); i < m; i++) { const x = bb[0] + rng() * W, y = bb[1] + rng() * H; if (ins2(x, y)) pts.push([x, y]); }
    s += sprays(pts, 0.2, 0.095, tone(sp.fl, 0.12, 0), rng, 6);
  }
  return s;
}
/* a hedge-like mass of leaves through [x, y, radius] spots (vines on a trellis, an arbor, a pumpkin patch) */
function leafMass(spots, c, rng, op) {
  let dk = '', rib = '';
  const by = ['', '', '', ''], R = Math.max(...spots.map((q) => q[2]), 0.1);
  for (const [x, y, r] of spots) {
    dk += leafy(x - r * 0.1, y + r * 0.12, r * 1.02, 8, rng, 0.4, 0.26);
    for (let i = 0; i < 7; i++) {
      const a = TAU * i / 7 + rng() * 0.8, d = r * (i ? 0.58 + rng() * 0.2 : 0), q = r * (0.36 + rng() * 0.12), lx = x + d * Math.cos(a), ly = y + d * Math.sin(a);
      by[clamp(Math.round(1.4 + litAt(lx - x, ly - y, r) * 1.2 + (rng() - 0.5) * 1.4), 0, 3)] += leafy(lx, ly, q, 7, rng, 0.5, 0.32);
      const b = rng() * TAU; rib += `M${n(lx)},${n(ly)}l${n(q * 0.6 * Math.cos(b))},${n(q * 0.6 * Math.sin(b))}`;
    }
  }
  const T4 = [tone(c, 0.06, -0.09, 7), c, tone(c, 0.05, 0.06, -4), tone(c, 0.08, 0.12, -9)];
  return `<g${op ? ` fill-opacity="${op}"` : ''}>${fillP(dk, tone(c, 0.05, -0.16, 9))}${by.map((d, i) => (d ? `<path d="${d}" fill="${T4[i]}" stroke="${tone(c, 0, -0.25, 8)}" stroke-opacity="0.3" stroke-width="0.02"/>` : '')).join('')}</g>` + lineP(rib, tone(c, 0, 0.2, -8), R * 0.035, 0.45);
}

/* ------------------------------------------------------------------ surfaces that never repeat
 * A bitmap or tile only covers a few feet, so on a big surface the eye finds the grid. patchwork() cuts the surface into irregular
 * patches and each takes the texture from another place and at another angle; paving is laid stone by stone instead (laidPaving). */
/* a repeatable random number for cell (i, j) of a surface, so resizing it does not reshuffle what is already there */
function cellRnd(seed, i, j, k) {
  let h = Math.imul(seed ^ (i * 374761393), 668265263) ^ Math.imul((j * 1274126177) ^ ((k || 0) * 2246822519), 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const seedOf = (id) => Math.floor(rngFor(id)() * 2147483647);
/* the box cut into jagged patches about `cell` ft across: for each group, the outlines of its patches. Patches share their edges exactly, so
 * nothing overlaps; neighbors of one group are joined, and only the outline is kept. pick(x, y) chooses a patch's group (random when left out) */
function patchwork(bb, cell, seed, groups, seg, amp, pick) {
  const i0 = Math.floor(bb[0] / cell) - 1, j0 = Math.floor(bb[1] / cell) - 1, I = Math.ceil(bb[2] / cell) + 1 - i0, J = Math.ceil(bb[3] / cell) + 1 - j0;
  let eased = new Map();
  const V = (i, j) => eased.get(i + ',' + j) || [(i + (cellRnd(seed, i, j, 1) - 0.5) * 0.8) * cell, (j + (cellRnd(seed, i, j, 2) - 0.5) * 0.8) * cell];
  const memo = new Map(), k = Math.max(2, Math.round(cell / seg));
  const E = (i, j, down) => {   // the points between two corners, bowed and ragged
    const key = `${i},${j},${down}`; let q = memo.get(key);
    if (!q) {
      const a = V(i, j), b = down ? V(i, j + 1) : V(i + 1, j), L = dist(a, b) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, bow = (cellRnd(seed, i, j, down ? 3 : 4) - 0.5) * cell * 0.3;
      q = [];
      for (let t = 1; t < k; t++) { const f = t / k, w = bow * Math.sin(Math.PI * f) + (cellRnd(seed, i * 64 + t, j, down ? 5 : 6) - 0.5) * 2 * amp; q.push([a[0] + (b[0] - a[0]) * f + nx * w, a[1] + (b[1] - a[1]) * f + ny * w]); }
      memo.set(key, q);
    }
    return q;
  };
  const G = [];
  for (let j = 0; j < J; j++) {
    G.push([]);
    for (let i = 0; i < I; i++) {
      let g = pick ? pick((i + i0 + 0.5) * cell, (j + j0 + 0.5) * cell) : Math.floor(cellRnd(seed, i + i0, j + j0, 7) * groups);
      if (!pick && groups > 2 && (g === G[j][i - 1] || (j && g === G[j - 1][i]))) g = (g + 1 + Math.floor(cellRnd(seed, i + i0, j + j0, 8) * (groups - 1))) % groups;
      G[j].push(g);
    }
  }
  const at2 = (i, j) => (j < 0 || i < 0 || j >= J || i >= I ? -1 : G[j][i]);
  // chosen patches follow a shape, so ease the stair steps out of their outlines: a corner where just two groups meet moves toward its two neighbors, the same way for both
  if (pick) for (let t = 0; t < 4; t++) {
    const next = new Map();
    for (let j = 1; j < J; j++) for (let i = 1; i < I; i++) {
      const a = i + i0, b = j + j0, nw = at2(i - 1, j - 1), ne = at2(i, j - 1), sw = at2(i - 1, j), se = at2(i, j), nb = [];
      if (nw !== ne) nb.push(V(a, b - 1));
      if (sw !== se) nb.push(V(a, b + 1));
      if (nw !== sw) nb.push(V(a - 1, b));
      if (ne !== se) nb.push(V(a + 1, b));
      if (nb.length === 2) { const v = V(a, b); next.set(a + ',' + b, [0, 1].map((q) => v[q] * 0.4 + (nb[0][q] + nb[1][q]) * 0.3)); }
    }
    eased = next;
  }
  const from = Array.from({ length: groups }, () => new Map());
  for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) {
    const g = G[j][i], a = i + i0, b = j + j0, edge = (p, q, pts) => { const key = p[0] + ',' + p[1], m = from[g]; if (!m.has(key)) m.set(key, []); m.get(key).push({ p, to: q[0] + ',' + q[1], pts }); };
    if (at2(i, j - 1) !== g) edge([a, b], [a + 1, b], E(a, b, 0));
    if (at2(i + 1, j) !== g) edge([a + 1, b], [a + 1, b + 1], E(a + 1, b, 1));
    if (at2(i, j + 1) !== g) edge([a + 1, b + 1], [a, b + 1], E(a, b + 1, 0).slice().reverse());
    if (at2(i - 1, j) !== g) edge([a, b + 1], [a, b], E(a, b, 1).slice().reverse());
  }
  return from.map((m) => {
    const loops = [];
    for (const start of m.keys()) while (m.get(start).length) {
      const loop = [];
      for (let key = start; ;) { const list = m.get(key), e = list && list.pop(); if (!e) break; loop.push(V(e.p[0], e.p[1]), ...e.pts); key = e.to; }
      loops.push(loop);
    }
    return loops;
  });
}
const loopsD = (loops) => loops.map((q) => ptsD(q) + 'Z').join('');
/* the last few big surfaces drawn: the plan is redrawn after every edit, and an unchanged surface should cost nothing */
const surfCache = new Map();
function keepSurface(key, make) {
  let v = surfCache.get(key);
  if (v === undefined) { v = make(); if (surfCache.size >= 24) surfCache.delete(surfCache.keys().next().value); } else surfCache.delete(key);
  surfCache.set(key, v);
  return v;
}
/* drifts: which group owns the point, by nearest of a loose scatter of centers about `gap` ft apart, with the ground bent first so the outlines wander */
function drifts(gap, seed, groups) {
  const soft = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = (p, q) => cellRnd(seed, i + p, j + q, k) - 0.5; return (c(0, 0) * (1 - a) + c(1, 0) * a) * (1 - b) + (c(0, 1) * (1 - a) + c(1, 1) * a) * b; };
  return (x0, y0) => {
    const x = x0 / gap + soft(x0 / gap * 1.3, y0 / gap * 1.3, 11) * 1.5, y = y0 / gap + soft(x0 / gap * 1.3, y0 / gap * 1.3, 12) * 1.5, I = Math.floor(x), J = Math.floor(y);
    let best = 1e9, g = 0;
    for (let j = J - 2; j <= J + 2; j++) for (let i = I - 2; i <= I + 2; i++) {
      const q = Math.hypot(i + cellRnd(seed, i, j, 13) - x, (j + cellRnd(seed, i, j, 14) - y) * 1.35) - cellRnd(seed, i, j, 15) * 0.35;   // a little wider than deep, and of mixed size
      if (q < best) { best = q; g = Math.floor(cellRnd(seed, i, j, 16) * groups); }
    }
    return g;
  };
}
const clipTo = (id, d, body) => { const c = 'sc-' + String(id).replace(/[^\w-]/g, ''); return `<clipPath id="${c}"><path d="${d}"/></clipPath><g clip-path="url(#${c})">${body}</g>`; };
const texPatches = (tex, bb, cell, seed) => patchwork(bb, cell, seed, TEX_CUTS, Math.max(0.8, cell / 14), Math.max(0.3, cell / 40)).map((q, i) => (q.length ? `<path d="${loopsD(q)}" fill="url(#ld-${tex}-${i})"/>` : '')).join('');
/* paving laid piece by piece: every stone gets its own shape and tone */
function laidPaving(f, bb, seed) {
  const [x0, y0, x1, y1] = bb, W = x1 - x0, H = y1 - y0, by = {}, put = (c, d) => { by[c] = (by[c] || '') + d; };
  const rect = (x, y, w, h) => `M${n(x)},${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`, pick = (list, i, j) => list[Math.floor(cellRnd(seed, i, j, 9) * list.length)];
  let joint = '';
  if (f === 'pavers') {
    joint = '#8F877A'; const T8 = ['#C8C0B1', '#C0B7A7', '#CEC7B9', '#C4BBAA', '#CBC3B4', '#BDB4A4', '#D0C9BB', '#C2B9A9'], z = Math.max(1, Math.ceil(Math.sqrt(W * H / 12000)));
    for (let j = 0; j * z < H; j++) for (let i = 0; i * z < W; i++) put(pick(T8, i, j), rect(x0 + i * z + 0.04, y0 + j * z + 0.04, z - 0.08, z - 0.08));
  } else if (f === 'brick') {
    if (W * H > 1600) return '';
    joint = '#7A3625'; const T7 = ['#A64B32', '#9B4530', '#B0573B', '#A1492F', '#8E3F2B', '#B5603F', '#964431'], w = 2 / 3, h = 1 / 3;
    for (let j = 0; j * h < H; j++) for (let i = -1; i * w < W; i++) put(pick(T7, i + 2, j), rect(x0 + (i + (j % 2) / 2) * w + 0.02, y0 + j * h + 0.02, w - 0.04, h - 0.04));
  } else if (f === 'stone') {
    joint = '#8C8273'; const T5 = ['#CFC6B4', '#BDB29C', '#D8D0BF', '#C6BBA5', '#B4A994'];
    for (let y = y0, j = 0; y < y1; j++) { const h = 1.4 + Math.round(cellRnd(seed, 0, j, 3) * 3) * 0.3; for (let x = x0 - cellRnd(seed, 1, j, 4) * 2, i = 0; x < x1; i++) { const w = 1.4 + cellRnd(seed, i, j, 5) * 2.2; put(pick(T5, i, j), rect(x + 0.05, y + 0.05, w - 0.1, h - 0.1)); x += w; } y += h; }
  } else if (f === 'concrete') {
    const S5 = 5, cut = Array(TEX_CUTS).fill(''), i0 = Math.floor(x0 / S5), j0 = Math.floor(y0 / S5);   // every slab is its own pour: another cut of the texture and a slightly different tone
    let lt = '', dk = '', last = [];
    for (let j = j0; j * S5 < y1; j++) {
      const row = [];
      for (let i = i0; i * S5 < x1; i++) {
        const v = cellRnd(seed, i, j, 3), d = rect(i * S5 + 0.08, j * S5 + 0.08, S5 - 0.12, S5 - 0.12);
        let g = Math.floor(cellRnd(seed, i, j, 7) * TEX_CUTS);
        while (g === row[row.length - 1] || g === last[row.length]) g = (g + 1) % TEX_CUTS;
        row.push(g); cut[g] += rect(i * S5, j * S5, S5, S5); if (v < 0.33) lt += d; else if (v > 0.66) dk += d;
      }
      last = row;
    }
    return cut.map((d, i) => (d ? `<path d="${d}" fill="url(#ld-concrete-${i})"/>` : '')).join('') + `<path d="${lt}" fill="#fff" fill-opacity="0.06"/><path d="${dk}" fill="#4A4436" fill-opacity="0.025"/><path d="${rect(x0, y0, W, H)}" fill="url(#ld-joints)"/>`;
  } else if (f === 'deck') {   // boards 6 in. wide, 8 to 16 ft long, joints wherever the lengths fall
    joint = '#5E4129'; const T5 = ['#B98A5A', '#AC7F50', '#C09261', '#B38555', '#BC8E5F'];
    for (let j = 0; j * 0.5 < H; j++) for (let x = x0 - cellRnd(seed, 0, j, 4) * 10, i = 0; x < x1; i++) { const w = 8 + cellRnd(seed, i, j, 5) * 8; put(pick(T5, i, j), rect(x + 0.03, y0 + j * 0.5 + 0.03, w - 0.06, 0.44)); x += w; }
  } else if (f === 'flagstone') {   // six-sided stones in offset courses with every corner shifted, corners worn round
    joint = '#7E7466'; const T6 = ['#C7B79C', '#B9A88B', '#D2C4AA', '#AE9D82', '#C2B08F', '#D9CCB4', '#BFAE97'], w = Math.max(2.3, Math.sqrt(W * H / 2600)), h = w * 0.82;
    const V = (i, j, top) => { const s = j % 2 ? 0.5 : 0, jx = (cellRnd(seed, i, j, top ? 1 : 2) - 0.5) * 0.5, jy = (cellRnd(seed, i, j, top ? 3 : 4) - 0.5) * 0.42; return [x0 + (i + s + jx) * w, y0 + (j + (top ? 0 : 0.26) + jy) * h]; };
    // course j: corner "top" sits over the middle of stone i, corner "side" between stones i and i + 1
    for (let j = -1; j * h < H + h; j++) for (let i = -2; i * w < W + w; i++) {
      const o2 = j % 2 ? 1 : 0, q = [V(i, j, true), [V(i, j, false)[0] + w / 2, V(i, j, false)[1]], null, null, null, [V(i - 1, j, false)[0] + w / 2, V(i - 1, j, false)[1]]];
      // the stones of the next course down share these corners
      q[2] = V(i + o2, j + 1, true); q[2] = [V(i + o2, j + 1, true)[0], V(i + o2, j + 1, true)[1]];
      const low = (a) => [V(a, j + 1, false)[0] + w / 2, V(a, j + 1, false)[1]];
      q[3] = low(i + o2 - 1); q[4] = V(i + o2 - 1, j + 1, true);
      const c = q.reduce((a, b) => [a[0] + b[0] / 6, a[1] + b[1] / 6], [0, 0]), g = 0.075, z = q.map((p) => { const L = dist(p, c) || 1; return [p[0] + (c[0] - p[0]) / L * g * 1.25, p[1] + (c[1] - p[1]) / L * g * 1.25]; });
      let d = '';
      z.forEach((p, a) => { const b = z[(a + 5) % 6], e = z[(a + 1) % 6], m = (u, t) => [p[0] + (u[0] - p[0]) * t, p[1] + (u[1] - p[1]) * t], s1 = m(b, 0.14), s2 = m(e, 0.14); d += `${a ? 'L' : 'M'}${n(s1[0])},${n(s1[1])}Q${n(p[0])},${n(p[1])} ${n(s2[0])},${n(s2[1])}`; });
      put(pick(T6, i + 3, j + 2), d + 'Z');
    }
  } else return '';
  return `<path d="${rect(x0, y0, W, H)}" fill="${joint}"/>` + Object.entries(by).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('') + `<path d="${rect(x0, y0, W, H)}" fill="url(#ld-grain)"/>`;
}
/* what goes over a surface's plain fill so it never repeats; '' where the plain tile is fine (icons, tiny pieces) */
function unrepeat(f, d, bb, o, id) {
  const W = bb[2] - bb[0], H = bb[3] - bb[1], A = W * H, cell = { mulch: 6.5, gravel: 5, soil: 9, sand: 9, turf: 9 }[f];
  if (o.icon || !o.render || !TX || !(A > 12) || (A > 400000 && !cell) || (cell && Math.max(W, H) <= TEX_FT[f])) return '';
  return keepSurface(`${f}|${id}|${d}`, () => {
    const seed = seedOf(id);
    const body = cell ? texPatches(f, bb, Math.max(clamp(Math.sqrt(A) / 18, cell, 30), Math.sqrt(A) / 40), seed) : laidPaving(f, bb, seed);
    return body ? clipTo(id, d, body) : '';
  });
}

/* the broad light and dark over a big surface: the tile covers 160 ft, and a longer yard gets a picture of its own size */
function mottle(d, bb, id, op) {
  const long = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
  if (!TX || long <= 170) return `<path d="${d}" fill="url(#ld-mottle)"${op ? ` fill-opacity="${op}"` : ''}/>`;
  return clipTo(id + 'm', d, `<use href="#md-${bigMottle(long).id}" x="${n(bb[0])}" y="${n(bb[1])}"${op ? ` opacity="${op}"` : ''}/>`);
}

/* a street: worn asphalt with soft stains and a few sealed cracks, a concrete gutter along the curb */
function streetLook(road, curb, bb) {
  const id = 'st-' + seedOf(road + curb), rng = rngFor(id), W = bb[2] - bb[0], H = bb[3] - bb[1], px = (q) => bb[0] + q * W, py = (q) => bb[1] + q * H, wide = W >= H;
  let spots = '', cracks = '';
  for (let i = 0, m = clamp(Math.round(W * H / 170), 4, 70); i < m; i++) { const a = 5 + rng() * 9, b = 1.4 + rng() * 2.2; spots += `<ellipse cx="${n(px(rng()))}" cy="${n(py(rng()))}" rx="${n(wide ? a : b)}" ry="${n(wide ? b : a)}" fill="url(#ld-blot${i % 2 ? 'L' : 'D'})"/>`; }
  for (let i = 0, m = clamp(Math.round(Math.max(W, H) / 34), 2, 12); i < m; i++) {
    let x = px(rng()), y = py(rng()), a = (wide ? 0 : Math.PI / 2) + (rng() < 0.4 ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.7;
    cracks += `M${n(x)},${n(y)}`;
    for (let j = 0, k = 4 + Math.floor(rng() * 5); j < k; j++) { a += (rng() - 0.5) * 0.9; x += Math.cos(a) * (0.7 + rng()); y += Math.sin(a) * (0.7 + rng()); cracks += `L${n(x)},${n(y)}`; }
  }
  return `<defs><clipPath id="${id}"><path d="${road}"/></clipPath></defs><path d="${road}" fill="#AFB1AD"/><g clip-path="url(#${id})">${spots}<path d="${cracks}" fill="none" stroke="#5A5B57" stroke-opacity="0.34" stroke-width="0.09" stroke-linejoin="round"/>` +
    `<path d="${curb}" fill="none" stroke="#C8C6BC" stroke-width="3.4"/><path d="${curb}" fill="none" stroke="#5F5D55" stroke-opacity="0.4" stroke-width="3.4" stroke-dasharray="0.08 9.92"/></g><path d="${road}" fill="url(#ld-asphalt)"/>` +
    `<path d="${curb}" fill="none" stroke="#8F8C82" stroke-width="0.62"/><path d="${curb}" fill="none" stroke="#DAD7CD" stroke-width="0.46"/>`;
}

/* ------------------------------------------------------------------ whole-yard backgrounds: small tiles of plants, one per kind and season, drawn once and kept, laid as a patchwork */
const groundCache = new Map();
/* kind: which plant leads in this tile (a drift); -1 = all of them, for the library picture */
const groundBlooms = new Map();   // the blossoms in each tile, by position: see wholeBlooms
function groundTile(f, se, kind) {
  const key = f + se + kind, blooms = [];
  if (groundCache.has(key)) return groundCache.get(key);
  const S = GROUNDS[f].tile, rng = rngFor('ground-' + f + kind), o = { render: true, color: true, u: 0.125, season: se }, wi = se === 'wi';
  // one layer per color, in a fixed order. Whatever sits within `pad` of the tile's edge is repeated on every side, layer by layer, so neighboring tiles overlap the same way and no seam shows
  const layers = new Map(), put = (name, i, d, svg) => { let q = layers.get(name); if (!q) layers.set(name, q = { d: ['', ''], svg }); q.d[i] += d; };
  const split = (k, pad, gap) => { const a = [], b = [], all = []; for (let t = 0; all.length < k && t < k * 20; t++) { const x = rng() * S, y = rng() * S; if (gap && all.some((p) => { const dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); return Math.hypot(Math.min(dx, S - dx), Math.min(dy, S - dy)) < gap; })) continue; all.push([x, y]); (x < pad || y < pad || x > S - pad || y > S - pad ? b : a).push([x, y]); } return [a, b]; };
  const litter = (k, cols, one) => { cols.forEach((c, j) => put('l' + j, 0, '', (d) => fillP(d, c[0], c[1]))); split(k, 0.9).forEach((pts, i) => { for (const [x, y] of pts) put('l' + Math.floor(rng() * cols.length), i, one(x, y)); }); };
  if (f === 'cover') litter(900, wi ? [['#3E6B38', 0.8], ['#527F45', 1], ['#6E9656', 0.9]] : [['#33662C', 0.7], ['#548F3F', 1], ['#74AB52', 0.85]], (x, y) => { const L = 0.2 + rng() * 0.14; return leafP(x, y, rng() * TAU, L, L * 0.5); });
  if (f === 'woodland') litter(760, [['#6B4A2C', 0.9], ['#8A6236', 0.9], ['#A37A45', 0.85], ['#7A4E2A', 0.9], ['#B58F58', 0.7]], (x, y) => { const L = 0.24 + rng() * 0.22; return leafP(x, y, rng() * TAU, L, L * (0.36 + rng() * 0.2)); });
  if (f === 'straw') litter(1500, [['#6F4325', 0.75], ['#A06C3E', 0.8], ['#B98452', 0.75], ['#85522D', 0.8]], (x, y) => bladeP(x, y, rng() * TAU, 0.5 + rng() * 0.35, 0.035, (rng() - 0.5) * 0.5));
  if (f === 'meadow') litter(Math.round(S * S * 1.8), wi ? [['#8E7C4C', 0.6], ['#C7B27C', 0.7], ['#AD9862', 0.7]] : se === 'fa' ? [['#74763A', 0.55], ['#B5AB62', 0.6], ['#CDBB78', 0.55]] : [['#557A33', 0.55], ['#93B057', 0.6], ['#B7BE6E', 0.5]], (x, y) => bladeP(x, y, -Math.PI / 2 + (rng() - 0.5) * 2.4, 0.4 + rng() * 0.45, 0.07, (rng() - 0.5) * 0.7));
  if (f === 'meadow' || f === 'flowers') {
    // drifts of [leaf color, flower color, library plant that sets its season]; simpler plants than in a real bed, since hundreds repeat across the yard
    const M = f === 'meadow', kinds = (M ? [['#7F9A50', '#F2C94A', 'ruhi'], ['#6E9348', '#D98BB4', 'ecpu'], ['#A3A768', '', 'scsc'], ['#7C9C52', '#B79BD8', 'lisp'], ['#86A255', '#FBF3DA', 'pedi'], ['#9CA562', '', 'scsc'], ['#76964C', '#F0A35C', 'astu']]
      : [['#5F9446', '#E7A0C0', 'ecpu'], ['#6A9B4C', '#F4D06A', 'cove'], ['#5B8E48', '#B9A3E0', 'sane'], ['#679A50', '#FBF4E6', 'phpa'], ['#5F9446', '#DE7FA6', 'ziel'], ['#739F55', '#C7B4E6', 'peat']]);
    const wrap = (q) => { const v = Math.abs(q); return Math.min(v, S - v); }, hubs = split(kind < 0 ? 9 : 1, 0, 0).flat().map((q, i) => [q[0], q[1], kinds[(kind < 0 ? i : kind) % kinds.length]]);
    split(Math.round(S * S * (M ? 0.45 : 0.71)), 1.7, M ? 1.0 : 0.92).forEach((pts, gi) => {
      for (const [x, y] of pts) {
        const near = hubs.reduce((a, b) => (Math.hypot(wrap(a[0] - x), wrap(a[1] - y)) <= Math.hypot(wrap(b[0] - x), wrap(b[1] - y)) ? a : b))[2], k = rng() < (M ? 0.45 : 0.14) ? kinds[Math.floor(rng() * kinds.length)] : near, sp = PLANT_BY_ID[k[2]], now = sp ? bedPlantNow(sp, o) : null;
        if (!now) continue;
        const c = now.c === sp.c ? k[0] : M && se === 'fa' ? ['#B0954F', '#9F8A4A', '#8E8F4A'][Math.floor(rng() * 3)] : now.c, fl = now.fl ? k[1] : '', R = M ? 0.55 : 0.86, a0 = rng() * TAU;
        put('0', gi, dot(x - 0.08, y + 0.1), (d) => lineP(d, M ? '#1D2A12' : '#3E6A33', M ? 0.8 : 1.75, M ? 0.12 : 0.85));
        for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6 + (rng() - 0.5) * 0.5, L = R * (0.75 + rng() * 0.35); const col = tone(c, 0.06, Math.round(litAt(Math.cos(a), Math.sin(a), 1) * 1.5) * 0.05 + 0.01); put('1' + col, gi, M ? bladeP(x, y, a, L * 1.15, 0.12, (rng() - 0.5) * 0.6) : leafP(x, y, a, L, L * 0.46), (d) => fillP(d, col)); }
        if (fl) for (let i = 0; i < (M ? 3 : 5); i++) { const a = rng() * TAU, b = R * (0.1 + rng() * 0.75), r = (M ? 0.15 : 0.17) + rng() * 0.07, u = x + b * Math.cos(a), v = y + b * Math.sin(a); const col = tone(fl, 0, [0, -0.06, 0.03][i % 3]); blooms.push([u, v, r]); put('2' + col, gi, leafy(u, v, r, 5, rng, 0, 0.4), (d) => fillP(d, col)); }
      }
    });
  }
  let out = '';
  [...layers.keys()].sort((a, b) => (a < b ? -1 : 1)).forEach((k, i) => {
    const { d, svg } = layers.get(k), id = `gt-${f}${se}${kind}-${i}`;
    if (d[1]) { out += `<g id="${id}">${svg(d[1])}</g>`; for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) if (x || y) out += `<use href="#${id}" x="${x}" y="${y}"/>`; }
    if (d[0]) out += svg(d[0]);
  });
  groundCache.set(key, out); groundBlooms.set(key, blooms);
  return out;
}
/* Where a drift ends, its outline cuts through blossoms. These are the ones it cuts, as round dabs of the drift's own tile to lay over the
 * neighbors, so every blossom shows whole. T = the tile's [x, y, degrees] on the plan */
function wholeBlooms(loops, blooms, S, T) {
  const c = Math.cos(T[2] * Math.PI / 180), s = Math.sin(T[2] * Math.PI / 180), N = Math.floor(S / 0.4), z = S / N, grid = new Map(), seen = new Set(), mod = (a, b) => ((a % b) + b) % b;
  blooms.forEach((b, i) => { const k = mod(Math.floor(b[0] / z), N) * N + mod(Math.floor(b[1] / z), N); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([mod(b[0], S), mod(b[1], S), b[2], i]); });
  let d = '';
  for (const q of loops) for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], m = Math.max(1, Math.ceil(dist(a, b) / 0.2));
    for (let t = 0; t < m; t++) {
      const x = a[0] + (b[0] - a[0]) * t / m - T[0], y = a[1] + (b[1] - a[1]) * t / m - T[1], u = x * c + y * s, v = y * c - x * s, gu = Math.floor(u / z), gv = Math.floor(v / z);
      for (let h = gu - 1; h <= gu + 1; h++) for (let w = gv - 1; w <= gv + 1; w++) for (const f of grid.get(mod(h, N) * N + mod(w, N)) || []) {
        const U = f[0] + Math.floor(h / N) * S, V = f[1] + Math.floor(w / N) * S;
        if (Math.hypot(U - u, V - v) > f[2] + 0.02) continue;
        const key = `${f[3]},${Math.floor(h / N)},${Math.floor(w / N)}`;
        if (!seen.has(key)) { seen.add(key); d += `M${n(T[0] + U * c - V * s)},${n(T[1] + U * s + V * c)}h0`; }
      }
    }
  }
  return d;
}
const GROUND_KINDS = { flowers: 6, meadow: 7 };
function groundDraw(d, f, o, bb, itemId) {
  const G = GROUNDS[f], se = f === 'cover' || f === 'meadow' || f === 'flowers' ? o.season || '' : '', base = f === 'meadow' && se === 'wi' ? '#A8935E' : f === 'meadow' && se === 'fa' ? '#969854' : G.base, S = G.tile;
  let s = `<path d="${d}" fill="${base}" stroke="#3A3A2A" stroke-opacity="0.4" stroke-width="${n(o.u * 0.6)}"/>`;
  const pat = (id, body) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${S}" height="${S}">${body}</pattern>`;
  if (o.icon) return s + (S ? `<defs>${pat(`gp-${f}-i`, groundTile(f, se, -1))}</defs><path d="${d}" fill="url(#gp-${f}-i)"/>` : '');
  s += unrepeat({ flowers: 'mulch', woodland: 'soil' }[f] || f, d, bb, o, itemId + 'g');
  if (S) s += keepSurface(`${f}${se}|${itemId}|${d}`, () => {
    // each drift is one kind of plant, cut from its tile at its own place and angle, so no two look the same
    const K = GROUND_KINDS[f] || 1, drift = K > 1, cuts = drift ? 3 : 10, rng = rngFor('cuts-' + f), id = `gp-${f}${se}`, seed = seedOf(itemId + 'd'), side = Math.sqrt((bb[2] - bb[0]) * (bb[3] - bb[1])), gap = Math.max(clamp(side / 14, S * 0.72, 40), side / 22);
    const at = Array.from({ length: K * cuts }, () => [rng() * S, rng() * S, drift ? (rng() - 0.5) * 50 : rng() * 360].map((v) => Math.round(v * 100) / 100));
    let defs = '', body = '', over = '';
    for (let k = 0; k < K; k++) defs += pat(`${id}-${k}`, groundTile(f, se, k));
    at.forEach((T, i) => { defs += `<pattern id="${id}-c${i}" href="#${id}-${i % K}" patternTransform="translate(${T[0]} ${T[1]}) rotate(${T[2]})"/>`; });
    const parts = drift ? patchwork(bb, gap / 3.4, seed, K * cuts, gap / 14, gap * 0.03, drifts(gap, seed, K * cuts)) : patchwork(bb, gap, seed, cuts, 1.2, 0.35);
    if (f === 'flowers') body += `<path d="${d}" fill="url(#${id}-c0)"/>`;   // foliage under the drifts, so no mulch shows in the hairline where two meet
    parts.forEach((q, i) => {
      if (!q.length) return;
      body += `<path d="${loopsD(q)}" fill="url(#${id}-c${i})"/>`;
      const w = drift ? wholeBlooms(q, groundBlooms.get(f + se + i % K), S, at[i]) : '';
      if (w) over += `<path d="${w}" fill="none" stroke="url(#${id}-c${i})" stroke-width="${f === 'flowers' ? 0.5 : 0.46}" stroke-linecap="round"/>`;
    });
    return `<defs>${defs}</defs>` + clipTo(itemId + 'd', d, body + over);
  });
  return s + (G.soft ? mottle(d, bb, itemId, G.soft) : '');
}
