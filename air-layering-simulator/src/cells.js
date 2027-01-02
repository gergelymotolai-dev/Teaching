/* ------------------------------------------------------------------
   THE CELL VIEW
   The upper cut edge on the right side of the stem, drawn on a 2D
   canvas. Units are about one cell. The cut is at y = 9; the wood is
   on the left and the moss is on the right. Cells are drawn larger
   than life so that students can see them.
------------------------------------------------------------------- */
const CUT = 9, XC = { wood: 5.2, camb: 6.15, phl: 9.3, cor: 11.5, bark: 12.7 };

/* polygon of one Voronoi cell, by cutting a square with its neighbors' half planes */
function cellShape(p, near, size) {
  let poly = [[-size, -size], [size, -size], [size, size], [-size, size]];
  for (const q of near) {
    const nx = q[0] - p[0], ny = q[1] - p[1], d = (nx * nx + ny * ny) / 2; if (!d) continue; const out = [];
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], sa = a[0] * nx + a[1] * ny - d, sb = b[0] * nx + b[1] * ny - d; if (sa <= 0) out.push(a); if (sa * sb < 0) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
    poly = out; if (!poly.length) break;
  }
  return poly;
}
function voronoi(pts, reach) {
  const grid = new Map(), key = (x, y) => Math.floor(x / reach) + ',' + Math.floor(y / reach); pts.forEach((p, i) => { const k = key(p[0], p[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  return pts.map((p, i) => { const near = [], X = Math.floor(p[0] / reach), Y = Math.floor(p[1] / reach); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) (grid.get((X + a) + ',' + (Y + b)) || []).forEach(j => { if (j !== i) near.push(pts[j]); }); return cellShape(p, near, reach); });
}
/* rounded outline through the edge midpoints; k shrinks the cell toward its center */
function soft(c, x, y, poly, k, round = 0.72) {
  const n = poly.length; if (n < 3) return; c.beginPath();
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], d = poly[(i + n - 1) % n], ax = x + a[0] * k, ay = y + a[1] * k, r = round * 0.5; if (!i) c.moveTo(ax + (d[0] - a[0]) * k * r, ay + (d[1] - a[1]) * k * r); else c.lineTo(ax + (d[0] - a[0]) * k * r, ay + (d[1] - a[1]) * k * r); c.quadraticCurveTo(ax, ay, ax + (b[0] - a[0]) * k * r, ay + (b[1] - a[1]) * k * r); }
  c.closePath();
}

function buildCells(canvas) {
  const c = canvas.getContext('2d'), r = rng(64), still = makeCanvas(2, 2), whole = makeCanvas(2, 2), live = makeCanvas(2, 2), mossy = makeCanvas(2, 2), airy = makeCanvas(2, 2); let K = 30, ox = 0, oy = 0, W = 0, H = 0, lastKey = '';
  const VIEW = { x: 8.9, y: 10.4, w: 15.6, h: 16.4 };

  /* ---- where every cell sits ---- */
  let bulge = 1; const outerEdge = y => XC.bark + 0.10 * Math.sin(y * 0.9) + bulge * 0.55 * smooth(CUT - 6, CUT, y);
  const cortex = []; for (let y = -7.6; y < 29; y += 0.92) for (let x = XC.phl + 0.45, i = 0; x < XC.bark - 0.7; x += 0.86, i++) cortex.push([x + (r() - 0.5) * 0.30, y + (i % 2) * 0.46 + (r() - 0.5) * 0.24]);
  const cortexPoly = voronoi(cortex, 1.25);
  const parenchyma = []; for (let y = -7.5; y < 29; y += 0.98) { parenchyma.push([7.62 + (r() - 0.5) * 0.06, y + (r() - 0.5) * 0.1]); parenchyma.push([8.98 + (r() - 0.5) * 0.06, y + 0.45 + (r() - 0.5) * 0.1]); }
  const callus = []; { const taken = []; for (let t = 0; t < 9000 && callus.length < 330; t++) { const x = 5.72 + r() * 9.4, y = CUT - 1.2 + r() * 8.2, dy = Math.max(0, y - CUT), e = Math.hypot(dy / 6.3, Math.max(0, x - 9.4) / 5.6) * 0.92 + 0.10 * Math.max(0, x - 6.2) / 6, size = 0.62 + 0.20 * r(); if (e > 0.98 || (y < CUT + 0.12 && x < 13.0) || y < CUT - 1.0) continue; if (taken.some(q => Math.hypot(q[0] - x, q[1] - y) < size)) continue; taken.push([x, y]); callus.push([x, y, clamp(e + (r() - 0.5) * 0.16, 0.03, 1), r(), r()]); } callus.sort((a, b) => a[2] - b[2]); }
  const callusPoly = voronoi(callus, 1.0).map(poly => poly.map(([x, y]) => { const d = Math.hypot(x, y), k = d > 0.56 ? 0.56 / d : 1; return [x * k, y * k]; }));

  /* ---- drawing helpers ---- */
  const X = x => (x - VIEW.x) * K + W / 2, Y = y => (y - VIEW.y) * K + H / 2;
  const box = (q, x0, y0, x1, y1, rad, fill, line, lw) => { q.beginPath(); q.roundRect(X(x0), Y(y0), (x1 - x0) * K, (y1 - y0) * K, rad * K); q.fillStyle = fill; q.fill(); if (line) { q.strokeStyle = line; q.lineWidth = lw * K; q.stroke(); } };
  const cell = (q, x, y, poly, k, fill, line, nucleus, lw = 0.065, glow = 0.35) => { soft(q, X(x), Y(y), poly, k * K); q.fillStyle = fill; q.fill(); q.strokeStyle = line; q.lineWidth = lw * K; q.stroke(); if (glow) { soft(q, X(x) - 0.03 * K, Y(y) - 0.04 * K, poly, k * K * 0.60); q.fillStyle = `rgba(255,255,255,${glow})`; q.fill(); } if (nucleus) { q.beginPath(); q.ellipse(X(x + 0.10), Y(y + 0.08), 0.115 * K, 0.10 * K, 0.4, 0, 7); q.fillStyle = nucleus; q.fill(); } };

  function paintBack() {                     // what is outside the stem: moss, or air before the moss goes on
    mossy.width = airy.width = W; mossy.height = airy.height = H; let q = mossy.getContext('2d'), g = q.createLinearGradient(0, 0, W, H); const R = rng(5); g.addColorStop(0, '#7d7242'); g.addColorStop(1, '#565028'); q.fillStyle = g; q.fillRect(0, 0, W, H); q.lineCap = 'round';
    const tone = ['#9a8d52', '#b3a66b', '#c9bb85', '#8c9350', '#6e6434', '#dccfa0']; for (let i = 0; i < 300; i++) { const x = 4 + R() * 26, y = -8 + R() * 38, a = R() * 6.28, L = 2 + R() * 5, b = (R() - 0.5) * 4; for (const pass of [0, 1]) { q.strokeStyle = pass ? tone[i % 6] : 'rgba(36,30,10,.42)'; q.lineWidth = (pass ? 0.16 : 0.30) * K * (0.7 + 0.8 * (i % 3) / 2); q.globalAlpha = pass ? 0.55 : 0.6; q.beginPath(); q.moveTo(X(x), Y(y)); q.quadraticCurveTo(X(x + Math.cos(a) * L / 2 + b), Y(y + Math.sin(a) * L / 2 - b), X(x + Math.cos(a) * L), Y(y + Math.sin(a) * L)); q.stroke(); } } q.globalAlpha = 1;
    q = airy.getContext('2d'); g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e6eff2'); g.addColorStop(0.5, '#eef3ea'); g.addColorStop(1, '#bccba6'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  }
  function paintStill(into, cut) {
    into.width = W; into.height = H; const q = into.getContext('2d'), R = rng(5), low = cut ? CUT : 29; let g = q.createLinearGradient(X(XC.wood), 0, X(XC.wood + 2.4), 0); g.addColorStop(0, 'rgba(24,18,4,.42)'); g.addColorStop(1, 'rgba(24,18,4,0)'); q.fillStyle = g; q.fillRect(X(XC.wood), Y(CUT), 2.4 * K, H);
    /* wood: wide vessels with pits, narrow fibers between them */
    q.fillStyle = '#b48c62'; q.fillRect(0, 0, X(XC.wood), H); const cols = [[-13.2, 1.15], [-11.4, 0.5], [-10.7, 0.5], [-9.9, 1.2], [-8.1, 0.5], [-7.4, 0.5], [-6.7, 1.15], [-5.0, 0.48], [-4.3, 0.5], [-3.6, 1.25], [-1.8, 0.5], [-1.1, 0.46], [-0.45, 1.15], [1.25, 0.48], [1.92, 0.46], [2.58, 1.2], [4.32, 0.40]];
    for (const [x, w] of cols) { const wide = w > 1, span = wide ? 7.5 : 5.2, off = R() * span; for (let y = -12 - off; y < 32; y += span) { const gr = q.createLinearGradient(X(x), 0, X(x + w), 0); gr.addColorStop(0, wide ? '#cfe3ee' : '#dcc39a'); gr.addColorStop(0.4, wide ? '#f1f8fb' : '#f3e5c6'); gr.addColorStop(1, wide ? '#b5d2e2' : '#cfb285'); q.beginPath(); q.roundRect(X(x), Y(y + 0.07), w * K, (span - 0.14) * K, 0.22 * K); q.fillStyle = gr; q.fill(); q.strokeStyle = '#8a6240'; q.lineWidth = 0.07 * K; q.stroke(); if (wide) { q.strokeStyle = 'rgba(138,98,64,.42)'; q.lineWidth = 0.055 * K; for (let k = 0.5; k < span - 0.4; k += 0.42) { q.beginPath(); q.moveTo(X(x + 0.06), Y(y + k)); q.quadraticCurveTo(X(x + w / 2), Y(y + k + 0.16), X(x + w - 0.06), Y(y + k)); q.stroke(); } } } }
    /* bark side, above the cut only */
    q.save(); q.beginPath(); q.rect(0, 0, W, cut ? Y(CUT) : H); q.clip();
    q.beginPath(); q.moveTo(X(XC.wood), Y(-9)); for (let y = -9; y <= low + 0.01; y += 0.3) q.lineTo(X(outerEdge(y)), Y(y)); q.lineTo(X(XC.wood), Y(low)); q.closePath(); q.fillStyle = '#7f8f45'; q.fill();
    cortex.forEach((p, i) => { const m = smooth(XC.phl, XC.bark, p[0]); cell(q, p[0] + bulge * 0.35 * m * smooth(CUT - 6, CUT, p[1]), p[1], cortexPoly[i], 0.95, ['#b9c878', '#aebf6c', '#c4d084'][i % 3], '#74853c', i % 2 ? '#8b9a48' : null); });
    for (let j = 0; j < 2; j++) for (let y = -9 + j * 0.5; y < low; y += 1.0) { const e = outerEdge(y), x = e - 0.94 + j * 0.46; box(q, x, y, x + 0.43, y + 0.95, 0.10, j ? '#6f5033' : '#876342', '#4a321d', 0.06); }
    /* phloem: sieve tubes with sieve plates, companion cells, parenchyma */
    for (const [x, w] of [[6.22, 0.86], [8.02, 0.62]]) { for (let y = -9.3 + (x > 7 ? 1.3 : 0); y < low; y += 3.1) { const gr = q.createLinearGradient(X(x), 0, X(x + w), 0); gr.addColorStop(0, '#e2c35c'); gr.addColorStop(0.5, '#f8e7a4'); gr.addColorStop(1, '#d6b449'); q.beginPath(); q.roundRect(X(x), Y(y), w * K, 3.02 * K, 0.10 * K); q.fillStyle = gr; q.fill(); q.strokeStyle = '#9a7a24'; q.lineWidth = 0.07 * K; q.stroke(); q.strokeStyle = '#8a6a1a'; q.lineWidth = 0.13 * K; q.setLineDash([0.13 * K, 0.09 * K]); q.beginPath(); q.moveTo(X(x + 0.05), Y(y + 3.06)); q.lineTo(X(x + w - 0.05), Y(y + 3.06)); q.stroke(); q.setLineDash([]); } }
    for (const [x, w] of [[7.10, 0.26], [8.66, 0.20]]) for (let y = -9; y < low; y += 1.55) { box(q, x, y, x + w, y + 1.48, 0.08, '#d9b766', '#9a7a24', 0.05); q.fillStyle = '#9c6a1c'; q.beginPath(); q.ellipse(X(x + w / 2), Y(y + 0.75), 0.07 * K, 0.13 * K, 0, 0, 7); q.fill(); }
    parenchyma.forEach((p, i) => box(q, p[0] - 0.25, p[1] - 0.46, p[0] + 0.28, p[1] + 0.46, 0.14, i % 2 ? '#e6d488' : '#dfcb78', '#a08634', 0.055));
    /* cambium: thin brick-shaped cells */
    for (let j = 0; j < 3; j++) for (let y = -9 + j * 0.45; y < low; y += 1.35) { const x = XC.wood + 0.05 + j * 0.31; box(q, x, y, x + 0.29, y + 1.30, 0.05, ['#a5d468', '#8cc750', '#a5d468'][j], '#4f8a22', 0.045); q.fillStyle = '#3f7a1c'; q.beginPath(); q.ellipse(X(x + 0.145), Y(y + 0.65), 0.06 * K, 0.12 * K, 0, 0, 7); q.fill(); }
    q.restore();
  }

  /* ---- what changes from day to day ---- */
  const AX = [[6.75, 7.35], [8.6, 7.9], [10.8, 9.2], [12.9, 11.0], [14.6, 13.2], [16.0, 16.0], [17.0, 19.5]];          // path of the new root
  const pathAt = t => { const n = AX.length - 1, f = clamp(t, 0, 0.9999) * n, i = Math.floor(f), k = f - i, p0 = AX[Math.max(0, i - 1)], p1 = AX[i], p2 = AX[i + 1], p3 = AX[Math.min(n, i + 2)], q = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * k + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * k * k + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * k * k * k); return [q(0), q(1)]; };
  const SPAN = 15.2;
  function rootAt(s) { return s.dev < 0.52 ? 0 : s.dev < 1 ? 0.5 + 3.9 * smooth(0.52, 1.02, s.dev) : Math.min(SPAN, 4.3 + 1.05 * s.grow); }
  function paintLive(v) {
    live.width = W; live.height = H; const q = live.getContext('2d'), s = v.s, sick = Math.max(s.rot, s.dead), dry = smooth(0.34, 0.16, s.water) * (v.moss ? 1 : 0), side = v.stripSide || (v.ringHalf || RING) < 0.5, across = side ? s.bridge : 0;
    if (!v.cut) return;
    /* strip of cambium left on the wood, and the new phloem it makes */
    if (v.stripSide || (v.film && v.film[1])) { for (let j = 0; j < 3; j++) for (let y = CUT + j * 0.3; y < 28; y += 1.35) { const x = XC.wood + 0.05 + j * 0.31; box(q, x, y, x + 0.29, y + 1.30, 0.05, ['#a5d468', '#8cc750', '#a5d468'][j], '#4f8a22', 0.045); } }
    if (across > 0.02) { const end = CUT + across * 19, n = 7; q.save(); q.beginPath(); q.moveTo(X(XC.camb - 0.1), Y(CUT - 0.1)); for (let y = CUT - 0.1; y <= end; y += 0.25) q.lineTo(X(XC.camb + 2.9 * Math.sqrt(clamp((end - y) / 2.2)) + 0.10 * Math.sin(y * 1.3)), Y(y)); q.lineTo(X(XC.camb - 0.1), Y(end)); q.closePath(); q.clip(); q.fillStyle = '#a9953e'; q.fillRect(X(XC.camb - 0.1), Y(CUT - 0.2), 4 * K, H * 2); for (let y = CUT; y < end; y += 2.6) { box(q, 6.24, y, 7.02, y + 2.52, 0.10, '#f3df94', '#9a7a24', 0.07); box(q, 7.08, y + 0.4, 7.34, y + 1.9, 0.08, '#d9b766', '#9a7a24', 0.05); } for (let y = CUT + 0.4, i = 0; y < end; y += 0.92, i++) for (let x = 7.72; x < 9.4; x += 0.72) box(q, x - 0.33, y - 0.42, x + 0.34, y + 0.44, 0.2, i % 2 ? '#c9d489' : '#bccb78', '#7d8c40', 0.055); q.restore(); }
    /* wound surface: torn cells turn brown and seal */
    const torn = 1 - smooth(0.05, 0.35, s.callus) * (1 - sick); if (torn > 0.02) { q.globalAlpha = 0.9 * torn; for (let x = XC.camb - 0.6, i = 0; x < XC.bark + 0.5; x += 0.42, i++) { q.fillStyle = ['#6b4423', '#855a30', '#5a3719'][i % 3]; q.beginPath(); q.ellipse(X(x), Y(CUT - 0.05 + 0.07 * Math.sin(i * 2.1)), 0.30 * K, 0.17 * K, (i % 5 - 2) * 0.15, 0, 7); q.fill(); } q.globalAlpha = 1; }
    /* callus cells, oldest at the cut */
    const reach = s.callus * (across ? 0.42 * (1 - 0.6 * across) : 1); if (reach > 0.02) { const colors = [[250, 240, 200], [244, 232, 180], [238, 226, 168], [247, 240, 210]]; for (let i = 0; i < callus.length; i++) { const p = callus[i], k = clamp((reach * 1.04 - p[2]) / 0.07); if (k <= 0) break; if (across && p[0] < 8.9) continue; const a = colors[i % 4], m = sick * 0.85, d = dry * 0.5, mixc = (u, w) => Math.round(lerp(lerp(u, 226, d * 0.6), w, m)); cell(q, p[0], p[1], callusPoly[i], 0.97 * smooth(0, 1, k) * (1 - 0.16 * dry), `rgb(${mixc(a[0], 104)},${mixc(a[1], 72)},${mixc(a[2], 38)})`, m > 0.4 ? '#4b2f14' : '#b59a4a', p[3] > 0.25 && m < 0.5 ? '#c98d3c' : null, 0.06, 0.34 * (1 - m)); if (p[4] > 0.84 && reach - p[2] < 0.30 && m < 0.3) { q.strokeStyle = '#b07f2a'; q.lineWidth = 0.05 * K; q.beginPath(); q.moveTo(X(p[0] - 0.30), Y(p[1] - 0.05)); q.lineTo(X(p[0] + 0.30), Y(p[1] + 0.07)); q.stroke(); } } }
    /* cells that are about to become a root: dense, big nuclei */
    const wake = smooth(0.30, 0.52, s.dev) * (1 - across) * (1 - sick); if (wake > 0.02 && s.dev < 0.62) { const spots = [[6.45, 7.0], [6.85, 7.45], [7.25, 7.0], [7.3, 7.9], [6.6, 7.95], [7.75, 7.45]]; spots.forEach((p, i) => { const k = clamp(wake * 1.6 - i * 0.10); if (k <= 0) return; q.globalAlpha = k; q.fillStyle = '#f3a65a'; q.strokeStyle = '#9c4f12'; q.lineWidth = 0.05 * K; q.beginPath(); q.ellipse(X(p[0]), Y(p[1]), 0.27 * K, 0.25 * K, 0, 0, 7); q.fill(); q.stroke(); q.fillStyle = '#a2431a'; q.beginPath(); q.arc(X(p[0]), Y(p[1]), 0.12 * K, 0, 7); q.fill(); q.globalAlpha = 1; }); }
    /* the root, built from files of cells, smallest behind the tip */
    const L = rootAt(s) * (across > 0.3 ? 0 : 1); if (L > 0.1) {
      const width = l => 1.42 * Math.pow(clamp(L / 3.2, 0.25, 1), 0.6) * Math.pow(clamp(l / 1.5), 0.48) * (1 - 0.10 * smooth(5, 14, l)), P = l => { const t = clamp((L - l) / SPAN), a = pathAt(t), b = pathAt(t + 0.004), dx = b[0] - a[0], dy = b[1] - a[1], h = Math.hypot(dx, dy) || 1; return [a[0], a[1], dx / h, dy / h]; };
      const at2 = (l, u) => { const p = P(l), w = width(l) * u; return [X(p[0] - p[3] * w), Y(p[1] + p[2] * w)]; };
      q.save(); q.beginPath(); for (let i = 0; i <= 40; i++) { const a = at2(L * i / 40, 1.10); i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1]); } for (let i = 40; i >= 0; i--) { const a = at2(L * i / 40, -1.10); q.lineTo(a[0], a[1]); } q.closePath(); q.fillStyle = 'rgba(60,40,12,.55)'; q.shadowColor = 'rgba(30,20,4,.45)'; q.shadowBlur = 0.5 * K; q.fill(); q.shadowBlur = 0; q.restore();
      const files = L < 1.5 ? 4 : L < 3 ? 6 : 8; let l = 0.02, row = 0; while (l < L) { const h = Math.min(0.30 + 0.05 * row, 1.5), l2 = Math.min(L, l + h * 0.94); for (let f = 0; f < files; f++) { const u0 = -1 + 2 * f / files + 0.03, u1 = -1 + 2 * (f + 1) / files - 0.03, mid = Math.abs((f + 0.5) / files - 0.5) * 2, cap = l < 0.75, mer = l < 2.1, core = mid < 0.30 && l > 2.4, a = at2(l + 0.02, u0), b = at2(l + 0.02, u1), d = at2(l2, u1), e = at2(l2, u0); q.beginPath(); const mx = (a[0] + e[0]) / 2, my = (a[1] + e[1]) / 2; q.moveTo(mx, my); q.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); q.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2); q.quadraticCurveTo(d[0], d[1], (d[0] + e[0]) / 2, (d[1] + e[1]) / 2); q.quadraticCurveTo(e[0], e[1], mx, my); q.closePath(); q.fillStyle = sick > 0.4 ? '#6b4a28' : cap ? '#eebf72' : mer ? '#f8dfae' : core ? '#cfe3ee' : f % 2 ? '#fbf3dc' : '#f4ead0'; q.fill(); q.strokeStyle = cap ? '#a8691c' : core ? '#6f93a8' : '#b99a5c'; q.lineWidth = 0.045 * K; q.stroke(); if (mer && !cap && h < 0.5) { const p = [(a[0] + b[0] + d[0] + e[0]) / 4, (a[1] + b[1] + d[1] + e[1]) / 4]; q.fillStyle = '#c4742a'; q.beginPath(); q.arc(p[0], p[1], 0.075 * K, 0, 7); q.fill(); } } l += h; row++; }
      if (L > 7 && sick < 0.4) { q.strokeStyle = 'rgba(255,250,232,.85)'; q.lineWidth = 0.055 * K; for (let k = 3.4; k < Math.min(L - 4.4, 9); k += 0.24) for (const u of [1, -1]) { const a = at2(k, u * 1.0), len = 1 + 1.7 * smooth(3.4, 5, k) * (0.7 + 0.5 * Math.abs(Math.sin(k * 7))), b = at2(k - 0.15, u * len), hx = (b[0] - W / 2) / K + VIEW.x, hy = (b[1] - H / 2) / K + VIEW.y; if (hy < CUT + 0.4 || Math.hypot(Math.max(0, hy - CUT) / 6.3, Math.max(0, hx - 9.4) / 5.6) * 0.92 + 0.10 * Math.max(0, hx - 6.2) / 6 < reach * 1.06) continue; q.beginPath(); q.moveTo(a[0], a[1]); q.lineTo(b[0], b[1]); q.stroke(); } }
      if (s.dev >= 1 && sick < 0.4) { const a = smooth(0, 3, s.grow); q.globalAlpha = a; q.strokeStyle = '#8fbcd6'; q.lineWidth = 0.34 * K; q.lineCap = 'round'; q.beginPath(); q.moveTo(X(4.9), Y(6.2)); q.quadraticCurveTo(X(6.0), Y(7.0), X(8.4), Y(7.85)); q.stroke(); q.strokeStyle = 'rgba(70,104,126,.6)'; q.lineWidth = 0.05 * K; for (let t = 0.05; t < 1; t += 0.09) { const u = 1 - t, x = u * u * 4.9 + 2 * u * t * 6.0 + t * t * 8.4, y = u * u * 6.2 + 2 * u * t * 7.0 + t * t * 7.85; q.beginPath(); q.moveTo(X(x - 0.03), Y(y - 0.17)); q.lineTo(X(x + 0.03), Y(y + 0.17)); q.stroke(); } q.globalAlpha = 1; }
    }
  }

  /* ---- moving parts, every frame ---- */
  const wet = Array.from({ length: 20 }, (_, i) => [[-9.3, -6.1, -3.0, 0.12, 3.18][i % 5], r(), 0.8 + 0.4 * r()]), fall = Array.from({ length: 26 }, (_, i) => [[6.65, 8.33, 6.65, 5.72][i % 4] + (r() - 0.5) * 0.24, r(), 0.8 + 0.4 * r(), i % 4 === 3 || i % 5 === 1]), pile = Array.from({ length: 46 }, (_, i) => { const h = Math.pow(i / 46, 1.15) * 5.6; return [[6.45, 6.85, 8.3, 7.65, 5.75][i % 5] + (r() - 0.5) * 0.30, h + 0.35, r() * 6, i % 5 === 4 || i % 3 === 1]; });
  const drop = (x, y, k) => { const px = X(x), py = Y(y), R = 0.27 * K * k; const g = c.createRadialGradient(px - R * 0.3, py - R * 0.1, R * 0.1, px, py + R * 0.1, R * 1.1); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#6FA3D0'); g.addColorStop(1, '#2A5C8A'); c.beginPath(); c.moveTo(px, py - R * 1.5); c.bezierCurveTo(px + R * 0.6, py - R * 0.5, px + R, py - R * 0.2, px + R, py + R * 0.25); c.arc(px, py + R * 0.25, R, 0, Math.PI); c.bezierCurveTo(px - R, py - R * 0.2, px - R * 0.6, py - R * 0.5, px, py - R * 1.5); c.fillStyle = g; c.fill(); };
  const sweet = (x, y, pink) => { const px = X(x), py = Y(y), R = 0.17 * K; c.beginPath(); if (pink) { c.moveTo(px, py + R); c.lineTo(px - R, py - R * 0.75); c.lineTo(px + R, py - R * 0.75); } else for (let i = 0; i < 6; i++) c.lineTo(px + R * Math.cos(i * 1.0472), py + R * Math.sin(i * 1.0472)); c.closePath(); c.fillStyle = pink ? '#B23A2B' : '#FFCE00'; c.fill(); c.lineWidth = 0.035 * K; c.strokeStyle = pink ? '#5E160D' : '#8F6F00'; c.stroke(); };
  function draw(time, v) {
    const s = v.s, key = [W, H, v.cut, v.moss, v.stripSide, v.film && v.film[1], v.ringHalf, s.callus.toFixed(2), s.dev.toFixed(3), (s.grow || 0).toFixed(1), s.bridge.toFixed(2), s.rot.toFixed(1), s.dead.toFixed(1), s.water.toFixed(1)].join(); if (key !== lastKey) { paintLive(v); lastKey = key; }
    c.drawImage(v.moss ? mossy : airy, 0, 0); c.drawImage(v.cut ? still : whole, 0, 0); if (v.cut) c.drawImage(live, 0, 0); const top = VIEW.y - H / 2 / K - 1, bot = VIEW.y + H / 2 / K + 1, span = bot - top;
    wet.forEach(p => drop(p[0], bot - ((p[1] * span + time * 2.3 * p[2]) % span), 1));
    const through = !v.cut ? 1 : (v.stripSide || (v.ringHalf || RING) < 0.5) ? s.bridge : 0; fall.forEach((p, i) => { const go = (i * 0.618) % 1 < through, x = go && v.cut ? (i % 2 ? 6.62 : 5.72) : p[0], end = go ? bot : CUT - 0.3, t = (p[1] + time * 1.5 * p[2] / span) % 1; sweet(x, top + t * (end - top), p[3]); });
    if (v.cut) { const n = Math.round(pile.length * Math.max(s.sugar, 0)), pull = smooth(0.35, 0.6, s.dev) * (1 - smooth(0.95, 1.0, s.dev) * 0.7); pile.forEach((p, i) => { if (i >= n) return; if (p[3] && i > n * (0.35 + 0.65 * s.auxin)) return; let x = p[0], y = CUT - p[1]; if (pull && i % 3 === 0) { const a = i * 2.4 + time * 0.25; x = lerp(x, 7.0 + Math.cos(a) * 1.15, pull * 0.85); y = lerp(y, 7.4 + Math.sin(a) * 1.0, pull * 0.85); } if (rootAt(s) > 2.2 && Math.hypot(x - 8.4, y - 7.9) < 1.4) return; sweet(x + 0.05 * Math.sin(time * 1.6 + p[2]), y + 0.05 * Math.cos(time * 1.3 + p[2]), p[3]); }); }
  }
  function resize(w, h) { if (w === W && h === H) return; W = canvas.width = Math.max(2, Math.round(w)); H = canvas.height = Math.max(2, Math.round(h)); K = Math.min(W / VIEW.w, H / VIEW.h); lastKey = ''; paintBack(); bulge = 1; paintStill(still, true); bulge = 0; paintStill(whole, false); bulge = 1; }
  /* label anchors in canvas pixels */
  function anchors(v) { const s = v.s, A = { wood: [3.18, 7.6], cambium: [5.7, 6.3], phloem: [6.7, 5.0], cortex: [10.4, 4.9], bark: [12.5, 6.1] }; if (v.cut) A.cut = [11.3, CUT]; if (s.callus > 0.25 && !(s.bridge > 0.3)) A.callus = [8.6, CUT + 1.0 + 2.6 * s.callus]; const L = rootAt(s); if (!(s.bridge > 0.3)) { if (s.dev > 0.38 && s.dev < 1) A.initial = [7.0 + L * 0.35, 7.4]; if (s.dev >= 1) { const p = pathAt(Math.max(0, L - 0.6) / SPAN); A.root = [Math.min(15.4, p[0]), Math.min(17, p[1])]; } } if (s.bridge > 0.2) A.bridge = [7.4, CUT + 3.2]; const o = {}; for (const k in A) o[k] = [X(A[k][0]), Y(A[k][1])]; return o; }
  return { resize, draw, anchors, dirty() { lastKey = ''; } };
}
