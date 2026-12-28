/* Things people make, in the Rendered style: furniture, umbrellas, grills, pools, play sets, sheds, steps, pots and garden gear.
 * Nothing here is a flat shape with an outline. Each object is a small model seen from straight above: every part has a
 * height and a material (grain, weave, stone, brushed metal, cloth), and the whole is lit by the same sun as the plants
 * (upper right), so each piece has a sunny side, a shaded side, soft contact shadows and a cast shadow of its own shape.
 * A finished model is one picture, stored once in the page (#madeDefs) and placed with <use>, so a plan with forty chairs
 * draws a handful of them and moving a piece costs nothing. A new picture appears at once in a coarse version and is
 * sharpened when the app is idle (madeQueue). World feet; bundled after house.js. Without a canvas the drafting symbols of render.js are used. */

/* ------------------------------------------------------------------ noise */
const NOISE = (() => { const r = rngFor('grain'), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
/* smooth noise, 0..1, about one bump per unit */
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), a = xi & 255, b = (xi + 1) & 255, c = (yi & 255) << 8, d = ((yi + 1) & 255) << 8;
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const p = NOISE[c | a], r = NOISE[d | a];
  return (p + (NOISE[c | b] - p) * fx) * (1 - fy) + (r + (NOISE[d | b] - r) * fx) * fy;
}
const vn2 = (x, y) => vn(x, y) * 0.65 + vn(x * 2.3 + 17, y * 2.3 + 5) * 0.35;
const step01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ the model */
const SUN_X = 0.76, SUN_Y = -0.65;      // toward the sun on the page
const SUN_REACH = 0.34;                 // feet of shadow for each foot of height
let cr = 0, cg = 0, cb = 0, cs = 0, ce = 0, ck = 1;   // what a material says about the point being painted: color (0..255), shine, glow, cover (for films)
let madeBuf = null;
function modelBuffers(N) {              // one set of buffers, reused by every model
  if (!madeBuf || madeBuf.n < N) { const m = Math.ceil(N * 1.2); madeBuf = { n: m, z: new Float32Array(m), a: new Float32Array(m), c: new Float32Array(m * 3), s: new Float32Array(m), e: new Float32Array(m), sh: new Float32Array(m), t1: new Float32Array(m), t2: new Float32Array(m), t3: new Float32Array(m) }; }
  for (const k of ['z', 'a', 's', 'e', 'sh']) madeBuf[k].fill(0, 0, N);
  madeBuf.c.fill(0, 0, N * 3);
  return madeBuf;
}
/* q: { w, h, rot } the item; top = its highest point; out = how far parts reach past w x h; hang = height of a roof on posts, whose shadow lies clear of it */
class Model {
  constructor(q, o, opt) {
    const a = (q.rot || 0) * Math.PI / 180, out = opt.out || 0.1, lift = o.icon || SUN_MODE ? 0 : (opt.hang || opt.top || 1) * SUN_REACH;
    this.coarse = !!(o.icon || o.quick); this.lx = SUN_X * Math.cos(a) + SUN_Y * Math.sin(a); this.ly = SUN_Y * Math.cos(a) - SUN_X * Math.sin(a);   // the sun, seen from the turned object
    const sx = -this.lx * lift, sy = -this.ly * lift, m = o.icon ? 0.03 : 0.3;
    this.x0 = -q.w / 2 - out - m + Math.min(0, sx); this.y0 = -q.h / 2 - out - m + Math.min(0, sy);
    const x1 = q.w / 2 + out + m + Math.max(0, sx), y1 = q.h / 2 + out + m + Math.max(0, sy);
    this.fw = x1 - this.x0; this.fh = y1 - this.y0;
    this.res = o.icon ? 104 / Math.max(this.fw, this.fh) : Math.min(opt.sharp || 92, Math.sqrt((opt.px || 190000) * (o.quick ? 0.2 : 1) / (this.fw * this.fh)));
    this.W = Math.max(4, Math.round(this.fw * this.res)); this.H = Math.max(4, Math.round(this.fh * this.res));
    this.fw = this.W / this.res; this.fh = this.H / this.res;
    this.hang = opt.hang || 0; this.flat = !!(o.icon || SUN_MODE); this.quick = !!(o.icon || o.quick); this.rng = rngFor(q.seed || 'x');
    Object.assign(this, modelBuffers(this.W * this.H));
  }
  /* one part: centered at (cx, cy) and turned by rot (radians). In its own frame (u, v), sd gives the distance to its outline
   * (negative inside), top its height and mat its color plus the fine relief of its surface. With film > 0 it is a thin see-through
   * layer (glass, foam, flames) laid over whatever is there: it has no height of its own and its material may thin it further (ck).
   * With film = -1 it is a hollow: it replaces what is there, however high that was */
  part(cx, cy, rot, hu, hv, sd, top, mat, film) {
    const { W, H, res, x0, y0, z, a, c, s, e } = this, co = Math.cos(rot), si = Math.sin(rot), hp = 0.5 / res;
    const ex = Math.abs(hu * co) + Math.abs(hv * si) + hp * 2, ey = Math.abs(hu * si) + Math.abs(hv * co) + hp * 2;
    const i0 = Math.max(0, Math.floor((cx - ex - x0) * res)), i1 = Math.min(W - 1, Math.ceil((cx + ex - x0) * res)), j0 = Math.max(0, Math.floor((cy - ey - y0) * res)), j1 = Math.min(H - 1, Math.ceil((cy + ey - y0) * res));
    for (let j = j0; j <= j1; j++) {
      const dy = y0 + (j + 0.5) / res - cy;
      for (let i = i0; i <= i1; i++) {
        const dx = x0 + (i + 0.5) / res - cx, u = dx * co + dy * si, v = dy * co - dx * si, d = sd(u, v);
        if (d >= hp) continue;
        const q = j * W + i, zt = top(u, v, d);
        if (zt < z[q] && a[q] > 0.5 && film !== -1) continue;       // under something higher
        cs = 0; ce = 0; ck = 1;
        const zz = zt + mat(u, v, d), k = (d <= -hp ? 1 : (hp - d) * res) * (film > 0 ? film * ck : 1), na = a[q] + k * (1 - a[q]), w = na > 0 ? k / na : 0, q3 = q * 3;
        c[q3] += (cr - c[q3]) * w; c[q3 + 1] += (cg - c[q3 + 1]) * w; c[q3 + 2] += (cb - c[q3 + 2]) * w;
        s[q] += (cs - s[q]) * w; e[q] += (ce - e[q]) * w;
        if (!(film > 0)) z[q] += (zz - z[q]) * k;
        a[q] = na;
      }
    }
  }
  /* how much of the sun each point misses: the shadow line is carried across the picture away from the sun, for a few spots on
   * the sun's disc. It remembers how high its caster is, so a shadow is crisp where parts touch and soft far from what throws it */
  shadows() {
    const { W, H, res, z, sh, lx, ly } = this, rays = this.quick ? [0] : [-0.12, -0.045, 0.045, 0.12], L = Math.max(W, H), w = 1 / rays.length;
    let cur = new Float32Array(L), nxt = new Float32Array(L), top = new Float32Array(L), ntp = new Float32Array(L);
    for (const da of rays) {
      const x = lx * Math.cos(da) - ly * Math.sin(da), y = lx * Math.sin(da) + ly * Math.cos(da), across = Math.abs(x) >= Math.abs(y);
      const n1 = across ? W : H, n2 = across ? H : W, m = across ? x : y, t = (across ? y : x) / Math.abs(m), dir = m > 0 ? 1 : -1, drop = Math.hypot(1, t) / res / SUN_REACH / 1.15;
      const s1 = across ? 1 : W, s2 = across ? W : 1, tf = Math.floor(t), fr = t - tf;
      cur.fill(-9); top.fill(-9);
      for (let p = 0, i = dir > 0 ? n1 - 1 : 0; p < n1; p++, i -= dir) {
        for (let j = 0; j < n2; j++) {
          const a = j + tf, b = a + 1, ia = a >= 0 && a < n2, ib = b >= 0 && b < n2, va = ia ? cur[a] : -9, vb = ib ? cur[b] : -9, v = va + (vb - va) * fr - drop, q = i * s1 + j * s2, zz = z[q];
          if (v > zz) { const ta = ia ? top[a] : -9, tb = ib ? top[b] : -9, hi = ta > tb ? ta : tb, g = (v - zz) / (0.02 + 0.3 * (hi - zz)); sh[q] += (g > 1 ? 1 : g) * w; nxt[j] = v; ntp[j] = hi; } else { nxt[j] = zz; ntp[j] = zz; }
        }
        let u = cur; cur = nxt; nxt = u; u = top; top = ntp; ntp = u;
      }
    }
    if (!this.quick) { const r = Math.max(1, Math.round(0.03 * res)), t1 = this.blur(sh, this.t1, r); for (let q = 0, N = W * H; q < N; q++) sh[q] = t1[q]; }
  }
  /* mean over a box of radius r pixels, twice for a softer falloff */
  blur(src, dst, r) {
    const { W, H, t3 } = this, k = 1 / (2 * r + 1);
    for (let pass = 0; pass < 2; pass++) {
      const from = pass ? dst : src;
      for (let j = 0; j < H; j++) { const o = j * W; let t = 0; for (let i = -r; i <= r; i++) t += from[o + clamp(i, 0, W - 1)]; for (let i = 0; i < W; i++) { t3[o + i] = t * k; t += from[o + Math.min(W - 1, i + r + 1)] - from[o + Math.max(0, i - r)]; } }
      for (let i = 0; i < W; i++) { let t = 0; for (let j = -r; j <= r; j++) t += t3[clamp(j, 0, H - 1) * W + i]; for (let j = 0; j < H; j++) { dst[j * W + i] = t * k; t += t3[Math.min(H - 1, j + r + 1) * W + i] - t3[Math.max(0, j - r) * W + i]; } }
    }
    return dst;
  }
  /* light it and hand back the picture as SVG */
  finish() {
    const { W, H, res, z, a, c, s, e, sh, lx, ly } = this, N = W * H;
    this.shadows();
    const rA = Math.max(1, Math.round(0.07 * res)), rB = Math.max(2, Math.round(0.26 * res)), b1 = this.blur(z, this.t1, rA), b2 = this.blur(z, this.t2, rB), kA = 1 / (rA / res * 2.4), kB = 1 / (rB / res * 2.4);
    const cv = madeCanvas(W, H), im = cv.g.createImageData(W, H), px = im.data;
    const LH = 0.62, LZ = 0.785, HZ = Math.sqrt((1 + LZ) / 2), HH = LH / (2 * HZ), lim = 1.5 / res, wall = 2.4 / res, k2 = res / 2;   // the light sits lower for shading than for shadows: it models forms better
    let hang = null, hx = 0, hy = 0;
    if (this.hang && !this.flat) { hang = this.blur(a, new Float32Array(N), Math.max(1, Math.round(0.09 * res))); hx = Math.round(lx * SUN_REACH * this.hang * res); hy = Math.round(ly * SUN_REACH * this.hang * res); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const q = j * W + i, al = a[q], zz = z[q], p = q * 4;
      let oc = (b1[q] - zz) * kA, o2 = (b2[q] - zz) * kB;
      oc = (oc > 0 ? (oc > 1 ? 1 : oc) : 0) * 0.3 + (o2 > 0 ? (o2 > 1 ? 1 : o2) : 0) * 0.42;
      let r = 0, g = 0, b = 0;
      if (al > 0) {
        let zl = i ? z[q - 1] : zz, zr = i < W - 1 ? z[q + 1] : zz, zu = j ? z[q - W] : zz, zd = j < H - 1 ? z[q + W] : zz;      // slope of the surface; a neighbor that stands much higher is another part, not a slope
        if (zl > zz + wall) zl = 2 * zz - zr; if (zr > zz + wall) zr = 2 * zz - zl; if (zu > zz + wall) zu = 2 * zz - zd; if (zd > zz + wall) zd = 2 * zz - zu;
        let dx = zr - zl, dy = zd - zu;
        dx = (dx > lim ? lim : dx < -lim ? -lim : dx) * k2; dy = (dy > lim ? lim : dy < -lim ? -lim : dy) * k2;
        const len = 1 / Math.sqrt(1 + dx * dx + dy * dy), nl = ((-dx * lx - dy * ly) * LH + LZ) * len, sun = (nl > 0 ? nl / LZ : 0) * (1 - sh[q] * 0.9), v = 0.44 * (1 - oc) + 0.56 * sun, m = Math.pow(v, 0.85), sp = s[q], q3 = q * 3;
        r = c[q3] * m * (0.985 + 0.02 * sun); g = c[q3 + 1] * m; b = c[q3 + 2] * m * (1.05 - 0.055 * sun);
        if (sp > 0) { const nh = ((-dx * lx - dy * ly) * HH + HZ) * len, f = sp * Math.pow(nh > 0 ? nh : 0, 22) * (1 - sh[q]) * 210 + sp * (0.5 - (dy * 0.55 - dx * 0.35) * len) * 46 - sp * 23; r += f; g += f; b += f * 0.98; }
        if (e[q] > 0) { const f = Math.min(1, e[q]); r += (c[q3] - r) * f; g += (c[q3 + 1] - g) * f; b += (c[q3 + 2] - b) * f; }   // glowing things light themselves
      }
      let gs = 0;
      if (!this.flat && al < 1) {
        if (hang) { const u = i + hx, v = j + hy; gs = (u >= 0 && v >= 0 && u < W && v < H ? hang[v * W + u] : 0) * 0.36; } else gs = 1 - (1 - 0.38 * sh[q]) * (1 - 0.6 * oc);
      }
      const A = al + (1 - al) * gs, w = A > 0 ? al / A : 0;
      px[p] = r * w + 14 * (1 - w); px[p + 1] = g * w + 20 * (1 - w); px[p + 2] = b * w + 8 * (1 - w); px[p + 3] = A * 255;
    }
    cv.g.putImageData(im, 0, 0);
    return { x: this.x0, y: this.y0, w: this.fw, h: this.fh, href: this.quick ? cv.c.toDataURL('image/png') : cv.c.toDataURL('image/webp', 0.9) };   // WebP is a tenth of the size; a browser that cannot write it hands back a PNG
  }

  /* ---- shapes */
  box(cx, cy, w, h, r, top, mat, rot) { this.part(cx, cy, rot || 0, w / 2, h / 2, sdBox(w / 2, h / 2, Math.min(r, w / 2, h / 2)), top, mat); }
  disc(cx, cy, r, top, mat) { this.part(cx, cy, 0, r, r, (u, v) => Math.sqrt(u * u + v * v) - r, top, mat); }
  ring(cx, cy, r0, r1, top, mat) { const m = (r0 + r1) / 2, h = (r1 - r0) / 2; this.part(cx, cy, 0, r1, r1, (u, v) => Math.abs(Math.sqrt(u * u + v * v) - m) - h, top, mat); }
  /* a round bar from (x1, y1) to (x2, y2), its axis at height z */
  bar(x1, y1, x2, y2, r, z, mat, z2) {
    const L = Math.hypot(x2 - x1, y2 - y1) || 0.01, h = L / 2, dz = z2 === undefined ? 0 : z2 - z;
    this.part((x1 + x2) / 2, (y1 + y2) / 2, Math.atan2(y2 - y1, x2 - x1), h + r, r, (u, v) => { const x = Math.max(0, Math.abs(u) - h); return Math.sqrt(x * x + v * v) - r; }, (u, v, d) => z + dz * clamp(u / L + 0.5, 0, 1) + Math.sqrt(Math.max(0, r * r - (d + r) * (d + r))), mat);
  }
  /* a basin let into the parts below it: floor at height z, its walls curving up to the rim */
  basin(cx, cy, w, h, r, z, rim, mat) { this.part(cx, cy, 0, w / 2, h / 2, sdBox(w / 2, h / 2, r), (u, v, d) => { const t = clamp(-d / 0.16, 0, 1); return z + (rim - z) * (1 - t) * (1 - t) * (1 - t); }, mat, -1); }
  /* any closed outline given as points, grown by `more` feet */
  poly(pts, top, mat, more, film) {
    const bb = bbOf(pts), cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, m = more || 0, f = sdPoly(pts.map((p) => [p[0] - cx, p[1] - cy]), (bb[2] - bb[0]) / 2 + m + 0.4, (bb[3] - bb[1]) / 2 + m + 0.4, this.coarse);
    this.part(cx, cy, 0, (bb[2] - bb[0]) / 2 + m, (bb[3] - bb[1]) / 2 + m, m ? (u, v) => f(u, v) - m : f, top, mat, film);
  }
  /* an uneven stone: a wobbling outline, a worn dome, its own color */
  stone(cx, cy, rx, ry, rot, z, hex, dome) {
    const r = this.rng, a = r() * 9, b = r() * 9, c1 = 0.05 + r() * 0.08, c2 = 0.03 + r() * 0.06, m = Math.min(rx, ry), dm = dome === undefined ? m * 0.55 : dome, q = 1.5 + r() * 1.1;
    this.part(cx, cy, rot, rx * 1.12, ry * 1.12, (u, v) => { const t = Math.atan2(v / ry, u / rx), k = 1 + c1 * Math.sin(2 * t + a) + c2 * Math.sin(3 * t + b) + c2 * 0.5 * Math.sin(5 * t + a); return (Math.pow(Math.pow(Math.abs(u / rx), q + 0.6) + Math.pow(Math.abs(v / ry), q + 0.6), 1 / (q + 0.6)) - k) * m; },
      (u, v, d) => z + dm * Math.pow(clamp(-d / m * 1.35, 0, 1), 0.55), rock(this, hex));
  }
}
/* distance to a polygon around (0, 0), measured on a grid over the box hu x hv and read between its points.
 * f.along(u, v) = feet along the outline to the nearest place on it (for stones laid around an edge), f.L = its whole length */
function sdPoly(P, hu, hv, coarse) {
  const m = P.length, at = [0];
  for (let j = 0; j < m; j++) at.push(at[j] + Math.hypot(P[(j + 1) % m][0] - P[j][0], P[(j + 1) % m][1] - P[j][1]));
  let along = 0;
  const far = (u, v) => {
    let best = 1e9, inside = false;
    for (let i = 0, j = m - 1; i < m; j = i++) {
      const ax = P[j][0], ay = P[j][1], ex = P[i][0] - ax, ey = P[i][1] - ay, wx = u - ax, wy = v - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), px = wx - ex * t, py = wy - ey * t, d = px * px + py * py;
      if (d < best) { best = d; along = at[j] + t * (at[j + 1] - at[j]); }
      if ((P[i][1] > v) !== (ay > v) && u < ex * (v - ay) / ey + ax) inside = !inside;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
  };
  let f = far;
  if (m <= 6) f.along = (u, v) => { far(u, v); return along; };
  else {
    const c = Math.max(0.06, Math.max(hu, hv) / (coarse ? 45 : 90)), W = Math.ceil(2 * hu / c) + 2, H = Math.ceil(2 * hv / c) + 2, g = new Float32Array(W * H), s = new Float32Array(W * H), L = at[m];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { g[j * W + i] = far(i * c - hu, j * c - hv); s[j * W + i] = along; }
    const read = (G, u, v, ring) => {
      const x = clamp((u + hu) / c, 0, W - 1.001), y = clamp((v + hv) / c, 0, H - 1.001), i = x | 0, j = y | 0, fx = x - i, fy = y - j, q = j * W + i, p = G[q], w = ring ? (z) => (z - p > ring / 2 ? z - ring : z - p < -ring / 2 ? z + ring : z) : (z) => z;
      const a = p + (w(G[q + 1]) - p) * fx, b = w(G[q + W]) + (w(G[q + W + 1]) - w(G[q + W])) * fx; return a + (b - a) * fy;
    };
    f = (u, v) => read(g, u, v); f.along = (u, v) => (read(s, u, v, L) + L) % L;
  }
  f.L = at[m];
  return f;
}
const sdBox = (a, b, r) => (u, v) => { const x = Math.abs(u) - a + r, y = Math.abs(v) - b + r; return x > 0 && y > 0 ? Math.sqrt(x * x + y * y) - r : (x > y ? x : y) - r; };
/* a flat top whose edge is rounded over by e */
const eased = (z, e) => (u, v, d) => { const t = d + e; return t <= 0 ? z : z - e + Math.sqrt(Math.max(0, e * e - t * t)); };
const level = (z) => () => z;
let madeCv = null;
function madeCanvas(W, H) { if (!madeCv) { const c = document.createElement('canvas'); madeCv = { c, g: c.getContext('2d', { willReadFrequently: true }) }; } madeCv.c.width = W; madeCv.c.height = H; return madeCv; }

/* ------------------------------------------------------------------ materials
 * Each call makes the material for one piece: its own tone and its own stretch of grain, so no two boards or cushions match. */
/* sawn wood, grain along u */
function wood(M, hex, vary, bare) {
  const r = M.rng, t = rgbOf(tone(hex, (r() - 0.5) * 0.2, (r() - 0.5) * (vary === undefined ? 0.1 : vary), (r() - 0.5) * 6)), a = r() * 200, b = r() * 200, sh = bare ? 0 : 0.05;
  return (u, v) => {
    const w = vn(u * 0.6 + a, v * 2 + b) * 0.3, g = vn(u * 1.1 + a, (v + w) * 24 + b), f = vn(u * 4.5 + b, v * 80 + a), p = vn(u * 0.8 + b, v * 2.6 + a), m = 1 + (g - 0.5) * 0.26 + (f - 0.5) * 0.16 + (p - 0.5) * 0.18;
    cr = t[0] * m; cg = t[1] * (1.03 * m - 0.03); cb = t[2] * (1.1 * m - 0.1); cs = sh;
    return (g - 0.5) * 0.006 + (f - 0.5) * 0.004;
  };
}
/* outdoor cloth: a fine weave over soft, broad folds. stripe = [color, repeat in feet, share] */
function cloth(M, hex, fold, stripe) {
  const r = M.rng, t = rgbOf(tone(hex, (r() - 0.5) * 0.12, (r() - 0.5) * 0.04, (r() - 0.5) * 4)), a = r() * 200, b = r() * 200, k = fold === undefined ? 1 : fold, st = stripe && rgbOf(stripe[0]), tl = (r() - 0.5) * 1.6;
  return (u, v) => {
    const big = vn(u * 1.2 + a, v * 1.2 + b), f1 = vn(u * 1.7 + v * tl + b, v * 2.6 - u * tl + a), f2 = vn(u * 3.6 + a, v * 3 + b), th = vn(u * 44 + a, v * 15) - vn(u * 15, v * 44 + b);
    let R = t[0], G = t[1], B = t[2];
    if (st) { const q = (v / stripe[1] + 40) % 1, p = step01(0, 0.06, q) * (1 - step01(stripe[2], stripe[2] + 0.06, q)); R += (st[0] - R) * p; G += (st[1] - G) * p; B += (st[2] - B) * p; }
    const m = 1 + (big - 0.5) * 0.1 + (f1 - 0.5) * 0.05 + th * 0.07;
    cr = R * m; cg = G * m; cb = B * (m * 1.03 - 0.03); cs = 0;
    return k * ((f1 - 0.5) * 0.034 + (f2 - 0.5) * 0.016) + th * 0.0016;
  };
}
/* woven resin wicker: flat strands passing over and under */
function wicker(M, hex, size) {
  const t = rgbOf(hex), s = 1 / (size || 0.088), a = Math.floor(M.rng() * 200);
  return (u, v) => {
    const x = u * s + 100, y = v * s + 100, i = Math.floor(x), j = Math.floor(y), fx = (x - i - 0.5) * 2, fy = (y - j - 0.5) * 2, over = (i + j) & 1, across = over ? fy : fx, along = over ? fx : fy;
    const lift = Math.sqrt(Math.max(0, 1 - across * across * 0.92)) * (1 - 0.62 * along * along), m = (0.78 + 0.5 * NOISE[(((over ? j : i) + a) & 255) | (((over ? 7 : 91) + ((over ? i : j) >> 3)) << 8)]) * (0.6 + 0.46 * lift);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0.05 * lift;
    return lift * 0.022;
  };
}
/* natural rock: broad mottling, fine grains, a few dark pits */
function rock(M, hex, amt) {
  const r = M.rng, t = rgbOf(tone(hex, (r() - 0.5) * 0.3, (r() - 0.5) * 0.09, (r() - 0.5) * 8)), a = r() * 200, b = r() * 200, k = amt === undefined ? 1 : amt;
  return (u, v) => {
    const g = vn2(u * 3.2 + a, v * 3.2 + b), f = vn(u * 24 + b, v * 24 + a), h = vn(u * 60 + a, v * 60 + b), m = 1 + k * ((g - 0.5) * 0.34 + (f - 0.5) * 0.16 + (h - 0.5) * 0.14);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * (m * 0.94 + 0.05); cs = 0;
    return k * ((g - 0.5) * 0.05 + (f - 0.5) * 0.012);
  };
}
/* polished or honed stone with speckles of a second and third color */
function speckled(M, hex, dark, light, shine) {
  const t = rgbOf(hex), d = rgbOf(dark), l = rgbOf(light), a = M.rng() * 200, b = M.rng() * 200;
  return (u, v) => {
    const g = vn(u * 26 + a, v * 26 + b), h = vn(u * 47 + b, v * 47 + a), c = vn2(u * 1.1 + a, v * 1.1 + b), D = step01(0.6, 0.74, g) * 0.75, L = step01(0.66, 0.8, h) * 0.7, m = 1 + (c - 0.5) * 0.26;
    cr = (t[0] + (d[0] - t[0]) * D) * m; cg = (t[1] + (d[1] - t[1]) * D) * m; cb = (t[2] + (d[2] - t[2]) * D) * m;
    cr += (l[0] - cr) * L; cg += (l[1] - cg) * L; cb += (l[2] - cb) * L; cs = shine || 0;
    return 0;
  };
}
/* cast concrete, terracotta, stucco: soft clouds, pinholes, a little wear */
function cast(M, hex, amt) {
  const t = rgbOf(tone(hex, 0, (M.rng() - 0.5) * 0.03, 0)), a = M.rng() * 200, b = M.rng() * 200, k = amt === undefined ? 1 : amt;
  return (u, v) => {
    const g = vn2(u * 1.6 + a, v * 1.6 + b), f = vn(u * 38 + b, v * 38 + a), p = vn(u * 21 + a, v * 21 + b) > 0.9 ? 1 : 0, m = 1 + k * ((g - 0.5) * 0.24 + (f - 0.5) * 0.09 - p * 0.09);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0;
    return k * ((f - 0.5) * 0.004 - p * 0.012);
  };
}
/* metal brushed along u; shine 0..1 */
function metal(M, hex, shine, brush) {
  const t = rgbOf(hex), a = M.rng() * 200, b = M.rng() * 200, k = brush === undefined ? 1 : brush;
  return (u, v) => {
    const g = vn(u * 1.2 + a, v * 70 + b), c = vn2(u * 0.9 + b, v * 0.9 + a), m = 1 + k * ((g - 0.5) * 0.09 + (c - 0.5) * 0.12);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = shine === undefined ? 0.5 : shine;
    return 0;
  };
}
/* painted metal, plastic, enamel: an even coat with faint wear */
function paint(M, hex, shine, wear) {
  const t = rgbOf(tone(hex, 0, (M.rng() - 0.5) * 0.02, 0)), a = M.rng() * 200, b = M.rng() * 200, w = wear === undefined ? 1 : wear;
  return (u, v) => {
    const c = vn2(u * 1.2 + a, v * 1.2 + b), f = vn(u * 16 + b, v * 16 + a), m = 1 + w * ((c - 0.5) * 0.15 + (f - 0.5) * 0.05);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = shine === undefined ? 0.25 : shine;
    return 0;
  };
}
/* loose ground inside a frame: soil, sand, compost, ash. Lumps of size `lump` feet */
function loose(M, hex, lump, rough) {
  const t = rgbOf(hex), a = M.rng() * 200, b = M.rng() * 200, k = 1 / lump, h = rough || lump * 0.5;
  return (u, v) => {
    const g = vn(u * k + a, v * k + b), f = vn(u * k * 2.4 + b, v * k * 2.4 + a), c = vn2(u * 0.8 + a, v * 0.8 + b), m = 1 + (g - 0.5) * 0.3 + (f - 0.5) * 0.26 + (c - 0.5) * 0.2;
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0;
    return (g - 0.5) * h + (f - 0.5) * h * 0.5;
  };
}
const SOIL = '#4E3A2A';
const hash2 = (i, j) => NOISE[(i & 255) | ((j & 255) << 8)];
/* the bed of a planter: dark, crumbly, never flat */
const earth = (M, hex) => loose(M, hex || SOIL, 0.11, 0.07);
/* roofing seen from above. along = feet along the ridge, down = feet down the slope (u, v -> [along, down]) */
function roofing(M, kind, hex, at) {
  const r = M.rng, t = rgbOf(hex), a = r() * 200, b = r() * 200, sd = Math.floor(r() * 200);
  if (kind === 'metal') return (u, v) => {   // standing seams, slightly rippled sheets between them
    const [x, y] = at(u, v), q = x / 1.35 + 40, f = Math.min(q % 1, 1 - q % 1) * 1.35, m = 1 + (hash2(Math.floor(q) + sd, 3) - 0.5) * 0.05 + (vn(x * 0.9 + a, y * 0.35 + b) - 0.5) * 0.16 + (vn(x * 9 + b, y * 0.8 + a) - 0.5) * 0.05;
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0.24;
    return (f < 0.05 ? 0.11 : 0) + (vn(x * 1.4 + b, y * 0.4) - 0.5) * 0.03;
  };
  const cedar = kind === 'cedar', H = cedar ? 0.62 : 0.47;
  return (u, v) => {   // courses that lap, each shingle its own tone
    const [x, y] = at(u, v), c = y / H + 40, j = Math.floor(c), f = c - j, wd = cedar ? 0.42 + hash2(j, 9 + sd) * 0.12 : 1.02, q = x / wd + hash2(j + sd, 5) * 7 + 60 + (cedar ? (vn(x * 1.6 + a, j * 3.7) - 0.5) * 1.1 : 0), i = Math.floor(q), e = Math.min(q - i, 1 - q + i) * wd;
    const tn = hash2(i + sd, j), gr = cedar ? (vn(x * 30 + a, y * 2.2 + b) - 0.5) * 0.24 : (vn(x * 34 + a, y * 34 + b) - 0.5) * 0.2, big = vn2(x * 0.3 + a, y * 0.3 + b) - 0.5, m = 1 + (tn - 0.5) * (cedar ? 0.34 : 0.24) + gr + big * 0.14 - (f > 0.9 ? 0.16 : 0);
    cr = t[0] * m; cg = t[1] * m * (cedar ? 1 + (tn - 0.5) * 0.03 : 1); cb = t[2] * m * (cedar ? 1 - (tn - 0.5) * 0.1 : 1 + (tn - 0.5) * 0.04); cs = 0;
    return f * (cedar ? 0.05 : 0.03) - (e < (cedar ? 0.018 : 0.014) ? 0.03 : 0);
  };
}
/* clear pool water over pale plaster. depth(u, v, d) in feet decides the color, the way real water takes out red first;
 * a quiet web of light, a line of tile where the water meets the wall */
function poolBlue(M, depth) {
  const a = M.rng() * 200, b = M.rng() * 200, tile = rgbOf('#5C97A8');
  return (u, v, d) => {
    const D = depth(u, v, d), w1 = vn(u * 0.55 + a, v * 0.55 + b), w2 = vn(u * 0.55 + b, v * 0.55 + a), x = u * 0.95 + w1 * 2.2, y = v * 0.95 + w2 * 2.2;
    const c1 = 1 - Math.abs(vn(x + a, y) - 0.5) * 2, c2 = 1 - Math.abs(vn(x * 1.9, y * 1.9 + b) - 0.5) * 2, web = Math.pow(c1, 12) * 0.6 + Math.pow(c2, 10) * 0.4, big = vn2(u * 0.16 + b, v * 0.16 + a) - 0.5;
    const m = 0.97 + web * 0.15 * Math.exp(-D * 0.09) + big * 0.1;
    cr = 226 * Math.exp(-0.27 * D) * m + 14; cg = 236 * Math.exp(-0.062 * D) * m + 2; cb = 238 * Math.exp(-0.036 * D) * m;
    const t = 1 - step01(0.1, 0.24, -d); cr += (tile[0] - cr) * t; cg += (tile[1] - cg) * t; cb += (tile[2] - cb) * t;
    cs = 0.2;
    return (vn2(u * 0.9 + a, v * 0.9 + b) - 0.5) * 0.1 + (vn(u * 2.7 + b, v * 2.7 + a) - 0.5) * 0.025;
  };
}
/* a fire seen from above in daylight: a see-through swirl, orange at the edge, pale yellow where it is hottest */
function flames(M, cx, cy, hw, hh, r, z) {
  const a = M.rng() * 200, b = M.rng() * 200, f = sdBox(hw, hh, r);
  M.part(cx, cy, 0, hw, hh, f, () => z, (u, v, d) => {
    const wx = vn(u * 1.7 + a, v * 1.7 + b) - 0.5, wy = vn(u * 1.7 + b, v * 1.7 + a) - 0.5, x = u * 2.6 + wx * 2.6, y = v * 2.6 + wy * 2.6, lick = 1 - Math.abs(vn(x + a, y + b) - 0.5) * 2, body = vn2(x * 0.7 + b, y * 0.7), q = clamp(-d / r * 1.25 - (1 - body) * 0.75, 0, 1), h = clamp(q * (0.45 + 0.8 * lick * lick), 0, 1);
    const t = h * 3, i = Math.min(2, Math.floor(t)), k = t - i, A = FIRE[i], B = FIRE[i + 1];
    cr = A[0] + (B[0] - A[0]) * k; cg = A[1] + (B[1] - A[1]) * k; cb = A[2] + (B[2] - A[2]) * k; ce = 1; ck = Math.min(0.95, step01(0.04, 0.5, h) * 1.1);
    return 0;
  }, 1);
}
const FIRE = ['#B8431A', '#E9791F', '#F9B23C', '#FFE9A6'].map(rgbOf);

/* ------------------------------------------------------------------ parts that many pieces share */
/* a board: length along rot, thickness eased at the edges */
function board(M, cx, cy, L, W, z, rot, hex, vary) { M.box(cx, cy, L, W, 0.02, eased(z, Math.min(0.035, W * 0.2)), wood(M, hex, vary), rot || 0); }
/* a run of boards side by side filling w x h, lengths along x (or along y when up) */
function boards(M, cx, cy, w, h, z, size, hex, up, gap, vary) {
  const across = up ? w : h, k = Math.max(1, Math.round(across / size)), s = across / k, g = gap === undefined ? 0.03 : gap;
  for (let i = 0; i < k; i++) { const t = -across / 2 + (i + 0.5) * s, j = (M.rng() - 0.5) * 0.012; board(M, cx + (up ? t : 0), cy + (up ? 0 : t), up ? h : w, s - g, z + j, up ? Math.PI / 2 : 0, hex, vary); }
}
/* a seat or back cushion: crowned in the middle, corded along the edge, small folds pulling in from the seam, a hollow where people sit */
function pad(M, cx, cy, w, h, z, rot, hex, q) {
  const { r = 0.15, puff = 0.15, e = 0.17, sag = 0, cord = 1, mat, tilt = 0, fold } = q || {}, a = w / 2, b = h / 2, body = mat || cloth(M, hex, fold), ed = Math.min(e, a * 0.5, b * 0.5), ed2 = eased(z, ed), sx = (M.rng() - 0.5) * w * 0.16, sy = (M.rng() - 0.5) * h * 0.12, s1 = M.rng() * 200;
  M.part(cx, cy, rot || 0, a, b, sdBox(a, b, Math.min(r, a, b)),
    (u, v, d) => { const x = Math.abs(u / a), y = Math.abs(v / b), s = sag ? sag * Math.exp(-((u - sx) * (u - sx) / (a * a * 0.36) + (v - sy) * (v - sy) / (b * b * 0.36))) : 0; return ed2(u, v, d) + puff * (1 - x * x * x) * (1 - y * y * y) - s + tilt * v / h; },
    (u, v, d) => {
      let m = body(u, v, d);
      if (d > -0.34) { const t = Math.abs(u) / a > Math.abs(v) / b ? v + s1 : u + s1 + 50, f = 1 + d / 0.34; m += (vn(t * 5.5, s1) - 0.5) * 0.05 * f * f; }
      if (cord) { const p = 1 - Math.min(1, Math.abs(d + 0.045) / 0.022); if (p > 0) { const f = 1 - 0.12 * p; cr *= f; cg *= f; cb *= f; m += p * 0.022; } }
      return m;
    });
}
/* throw pillow: pinched corners */
function pillow(M, cx, cy, s, z, rot, hex, stripe) {
  const a = s / 2, body = cloth(M, hex, 1.6, stripe);
  M.part(cx, cy, rot, a * 1.05, a * 1.05, (u, v) => { const x = Math.abs(u) / a, y = Math.abs(v) / a; return (Math.max(x + 0.1 * (1 - y * y), y + 0.1 * (1 - x * x)) - 1) * a; }, (u, v, d) => z + 0.24 * Math.pow(clamp(-d / a * 1.5, 0, 1), 0.6), body);
}
/* outdoor fabrics that go together: a striped pillow (ground, [stripe, repeat, share]) and a plain one */
const PILLOWS = [['#E4DCCB', ['#5D7488', 0.3, 0.42], '#4F6A80'], ['#E6DBC4', ['#A9694A', 0.34, 0.36], '#B27354'], ['#E2DCCB', ['#7F8C68', 0.28, 0.45], '#7B8A66'], ['#DED5C2', ['#6F665C', 0.36, 0.3], '#B08E56']];
const TEAK = '#B58A5E', CEDAR = '#B57F52', GRAYWOOD = '#A89A88', LINEN = '#E6D9BF', FLAX = '#D6C7A8', RESIN = '#806347';

/* a row of coping stones around a pool: cut stone, each its own tone, the edge over the water rounded.
 * f = distance to an outline, the stones covering lo < f < hi */
function coping(M, f, cx, cy, hu, hv, lo, hi, z, hex) {
  const k = Math.max(6, Math.round(f.L / 2.1)), s = f.L / k, m = (lo + hi) / 2, h = (hi - lo) / 2, mats = Array.from({ length: k }, () => rock(M, hex, 0.55)), cut = Array.from({ length: k }, () => (M.rng() - 0.5) * 0.5);
  let gap = 0, i = 0;
  const find = (u, v) => { const t = f.along(u, v) / s; i = Math.floor(t) % k; const lft = t - Math.floor(t), a = cut[i] * 0.5, b = 1 + cut[(i + 1) % k] * 0.5; if (lft < a) { i = (i + k - 1) % k; gap = (a - lft) * s; } else if (lft > b) { i = (i + 1) % k; gap = (lft - b) * s; } else gap = Math.min(lft - a, b - lft) * s; };
  M.part(cx, cy, 0, hu, hv, (u, v) => Math.abs(f(u, v) - m) - h, (u, v, d) => { find(u, v); return z - Math.max(0, 0.03 - gap) * 1.6 - Math.max(0, 0.1 + d) * 0.7 * Math.max(0, 0.1 + d) / 0.1; },
    (u, v, d) => { const r = mats[i](u, v, d), g = step01(0, 0.035, gap); cr *= 0.55 + 0.45 * g; cg *= 0.54 + 0.46 * g; cb *= 0.52 + 0.48 * g; return r * 0.5; });
}
/* a pool ladder: two bent rails over the edge. (x, y) at the wall, out = unit vector toward the deck */
function ladder(M, x, y, ox, oy) {
  const st = metal(M, '#C9CFD2', 0.75, 0.4), px = -oy, py = ox;
  for (const e of [-0.72, 0.72]) { const X = x + px * e, Y = y + py * e; M.disc(X + ox * 0.8, Y + oy * 0.8, 0.13, eased(0.33, 0.04), st); M.bar(X + ox * 0.8, Y + oy * 0.8, X + ox * 0.1, Y + oy * 0.1, 0.072, 2.1, st); M.bar(X + ox * 0.1, Y + oy * 0.1, X - ox * 0.75, Y - oy * 0.75, 0.072, 2.1, st, 0.1); }
  M.bar(x - px * 0.7 - ox * 0.62, y - py * 0.7 - oy * 0.62, x + px * 0.7 - ox * 0.62, y + py * 0.7 - oy * 0.62, 0.075, -0.2, paint(M, '#DCE3E4', 0.3));
}
const kidneyPts = (w, h) => {
  const C = [[-0.05, -0.5, 0.32, -0.5, 0.5, -0.36, 0.5, -0.12], [0.5, -0.12, 0.5, 0.06, 0.3, 0.1, 0.32, 0.22], [0.32, 0.22, 0.36, 0.42, 0.2, 0.5, 0, 0.5], [0, 0.5, -0.32, 0.5, -0.5, 0.34, -0.5, 0.1], [-0.5, 0.1, -0.5, -0.06, -0.3, -0.12, -0.36, -0.28], [-0.36, -0.28, -0.42, -0.46, -0.28, -0.5, -0.05, -0.5]], P = [];
  for (const c of C) for (let i = 0; i < 12; i++) { const t = i / 12, q = 1 - t, a = q * q * q, b = 3 * q * q * t, e = 3 * q * t * t, f = t * t * t; P.push([(a * c[0] + b * c[2] + e * c[4] + f * c[6]) * w, (a * c[1] + b * c[3] + e * c[5] + f * c[7]) * h]); }
  return P;
};
/* a pool of any outline (points around 0,0). The coping covers `in` feet inside the outline and `out` feet outside it */
function freePool(M, pts, inn, out) {
  const bb = bbOf(pts), hu = Math.max(-bb[0], bb[2]) + out + 0.1, hv = Math.max(-bb[1], bb[3]) + out + 0.1, f = sdPoly(pts, hu + 0.3, hv + 0.3, M.coarse), wide = bb[2] - bb[0] > bb[3] - bb[1], a0 = wide ? bb[0] : bb[1], L = wide ? bb[2] - bb[0] : bb[3] - bb[1];
  const depth = (u, v, d) => { const t = clamp(((wide ? u : v) - a0) / L, 0, 1), wall = clamp(-d / 1.6, 0, 1); let D = 3.2 + 3.6 * step01(0.3, 0.85, t); if (t < 0.24) { const q = (t * L - inn - 0.2) / 1.15; if (q < 3) D = Math.min(D, 0.8 + 0.75 * Math.max(0, Math.floor(q))); } return D * (0.72 + 0.28 * wall); };
  M.part(0, 0, 0, hu, hv, (u, v) => f(u, v) + inn, level(-0.62), poolBlue(M, depth));
  coping(M, f, 0, 0, hu, hv, -inn, out, 0.24, '#D2C5AD');
  let bx = 0, by = 0, bd = -1e9;                                   // the ladder: on the deep half, where the wall is straightest across
  for (let i = 0; i < pts.length; i++) { const p = pts[i], t = ((wide ? p[0] : p[1]) - a0) / L, side = wide ? p[1] : p[0], q = -Math.abs(t - 0.72) * 4 + (side > 0 ? 0.6 : 0); if (q > bd) { bd = q; bx = p[0]; by = p[1]; } }
  const e = 0.2, gx = (f(bx + e, by) - f(bx - e, by)) / (2 * e), gy = (f(bx, by + e) - f(bx, by - e)) / (2 * e), gl = Math.hypot(gx, gy) || 1;
  ladder(M, bx - gx / gl * inn, by - gy / gl * inn, gx / gl, gy / gl);
}

/* the end of a log: rings, a few drying cracks, bark around it */
function logEnd(M, R) {
  const t = rgbOf(tone('#C39A6B', 0, (M.rng() - 0.5) * 0.06)), b = rock(M, '#5E4936', 1.4), a = M.rng() * 99, ox = (M.rng() - 0.5) * 0.14, oy = (M.rng() - 0.5) * 0.14, S = R || 0.5;
  return (u, v, d) => {
    if (d > -0.055 * Math.max(1, S)) return b(u, v);
    const x = u - ox * S, y = v - oy * S, q = Math.hypot(x, y) / S, th = Math.atan2(y, x), ring = Math.sin((q + (vn(x / (q * S + 1e-6) * 1.3 + 9, y / (q * S + 1e-6) * 1.3 + a) - 0.5) * 0.12) * 62) * 0.5 + 0.5, crack = Math.max(0, 1 - Math.abs(((th / TAU * 5 + a) % 1) - 0.5) * q * 60) * step01(0.25, 0.6, q), m = 1 - ring * 0.13 - crack * 0.4 + (vn(u * 20 + a, v * 20) - 0.5) * 0.14 - (q < 0.09 ? 0.2 : 0);
    cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0; return -crack * 0.02;
  };
}
/* kitchen scraps, leaves and straw */
function scraps(M) {
  const a = M.rng() * 200, b = M.rng() * 200, C = ['#7E8F45', '#A9854C', '#5E6B34', '#C0A062', '#8A5F3C', '#94A254', '#6B5138'].map(rgbOf);
  return (u, v) => { const i = Math.floor(vn(u * 3.4 + a, v * 3.4 + b) * 3.6 + vn(u * 8 + b, v * 8 + a) * 3.4), t = C[clamp(i, 0, 6)], f = vn(u * 19 + a, v * 19), m = 0.76 + f * 0.5; cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; cs = 0; return (vn(u * 5 + a, v * 5 + b) - 0.5) * 0.22 + (f - 0.5) * 0.07; };
}
const STONES = ['#A89D8A', '#968B7A', '#B7AC97', '#8A8070', '#A2927C', '#BDB39F'];
const spiralPt = (R) => (t) => { const a = t * 2.1 * TAU + 0.6, q = R * (0.16 + 0.78 * (1 - t)); return [q * Math.cos(a), q * Math.sin(a)]; };
const vegRows = (it) => Math.max(1, Math.floor((it.h - 1) / 1.5));
const VEG_ROWS = [['#7DB24F', '', ['head']], ['#4F8A3A', '#D2402F', ['mound', 'fruit', 0.1, 5]], ['#5E9A48', '', ['feather']], ['#4E7F62', '', ['kale']], ['#4C8436', '#F2C14E', ['squash', 'star', 0.16, 2]], ['#5C9A52', '', ['strap']]].map(([c, fl, hb], i) => ({ id: 'v' + i, t: 'annual', c, fl, hb }));
const POTS = (it) => [0, 1, 2].map((i) => [-it.w / 2 + 0.52 + i * it.h * 0.36, i % 2 ? 0.58 : 0.22]);

/* ------------------------------------------------------------------ outdoor living */
/* a dining armchair, its back toward -y */
function diningChair(M, x, y, rot, z0) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [x + u * c - v * s, y + u * s + v * c], w = 1.72, h = 1.72, zz = z0 || 0;
  const put = (u, v, ww, hh, r, z, mat, e) => { const p = P(u, v); M.box(p[0], p[1], ww, hh, r, eased(z, e || 0.05), mat, rot); };
  put(0, 0.08, w - 0.24, h - 0.24, 0.16, zz + 1.28, wicker(M, RESIN));                                 // seat pan
  for (const e of [-1, 1]) put(e * (w / 2 - 0.1), 0.02, 0.2, h - 0.2, 0.09, zz + 2.02, wicker(M, RESIN, 0.07), 0.07);   // arms
  const b = P(0, h * 0.72), R = h * 1.22;                                                              // the back, slightly bowed
  M.part(b[0], b[1], rot, w * 0.6, R + 0.2, (u, v) => Math.max(Math.abs(Math.hypot(u, v) - R) - 0.12, Math.abs(u) - w / 2 + 0.02, v), eased(zz + 2.75, 0.08), wicker(M, RESIN, 0.07));
  const q = P(0, 0.12); pad(M, q[0], q[1], w - 0.46, h - 0.52, zz + 1.5, rot, LINEN, { puff: 0.07, sag: 0.03, r: 0.15 });
}
const MADE = {
  table_round: { top: 2.8, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, tr = R * 0.5, k = clamp(Math.round(TAU * (tr + 1) / 2.4), 4, 10), z = 2.42, r = M.rng;
    for (let i = 0; i < k; i++) { const a = TAU * i / k + (r() - 0.5) * 0.09, d = tr + 0.93 + (r() - 0.5) * 0.12; diningChair(M, d * Math.cos(a), d * Math.sin(a), a + Math.PI / 2 + (r() - 0.5) * 0.12); }
    M.disc(0, 0, tr, eased(z - 0.05, 0.05), wood(M, tone(TEAK, 0, -0.08), 0));
    const m = Math.round(tr * 2 / 0.34), s = (tr * 2 - 0.3) / m, ri = tr - 0.17;                       // slats inside a round frame
    for (let i = 0; i < m; i++) { const t = -tr + 0.15 + (i + 0.5) * s, mat = wood(M, TEAK), hw = s / 2 - 0.014; M.part(0, t, 0, tr, hw, (u, v) => Math.max(Math.abs(v) - hw, Math.hypot(u, v + t) - ri), eased(z, 0.025), mat); }
    for (let i = 0; i < 8; i++) { const a0 = TAU * i / 8, mat = wood(M, TEAK), mid = a0 + TAU / 16; M.part(0, 0, mid, tr, tr, (u, v) => Math.max(Math.abs(Math.hypot(u, v) - tr + 0.085) - 0.085, Math.abs(Math.atan2(v, u)) * tr - TAU / 16 * tr + 0.01), eased(z + 0.012, 0.03), (u, v) => mat(Math.atan2(v, u) * tr, Math.hypot(u, v))); }
    M.disc(0, 0, 0.13, eased(z + 0.05, 0.03), metal(M, '#8C8F90', 0.5)); M.disc(0, 0, 0.07, level(z + 0.055), paint(M, '#2E2C2A', 0));
  } },
  table_rect: { top: 2.8, draw(M, it) {
    const tw = Math.max(2, it.w - 3.4), th = Math.max(2, it.h - 3.4), per = Math.max(1, Math.floor(tw / 2.4)), r = M.rng, z = 2.42, seats = [];
    for (let i = 0; i < per; i++) { const x = -tw / 2 + tw * (i + 0.5) / per; seats.push([x, -th / 2 - 0.93, 0], [x, th / 2 + 0.93, Math.PI]); }
    if (it.w >= 7.5) seats.push([-tw / 2 - 0.93, 0, -Math.PI / 2], [tw / 2 + 0.93, 0, Math.PI / 2]);
    for (const [x, y, a] of seats) diningChair(M, x + (r() - 0.5) * 0.1, y + (r() - 0.5) * 0.1, a + (r() - 0.5) * 0.1);
    M.box(0, 0, tw, th, 0.06, eased(z - 0.05, 0.04), wood(M, tone(TEAK, 0, -0.1), 0));
    boards(M, 0, 0, tw - 0.72, th - 0.02, z, 0.42, TEAK, false, 0.022);
    for (const e of [-1, 1]) board(M, e * (tw / 2 - 0.18), 0, th, 0.34, z + 0.005, Math.PI / 2, TEAK);   // breadboard ends
  } },
  sofa: { top: 2.7, draw(M, it) {
    const w = it.w, h = it.h, arm = Math.min(0.5, w * 0.1), bk = 0.3, k = Math.max(1, Math.round((w - 2 * arm) / 2.2)), cw = (w - 2 * arm - 0.04) / k, y0 = -h / 2, r = M.rng, C = PILLOWS[Math.floor(r() * PILLOWS.length)];
    M.box(0, 0.05, w - 0.1, h - 0.14, 0.12, eased(1.05, 0.06), wicker(M, RESIN));
    M.box(0, y0 + bk / 2 + 0.02, w - 0.06, bk, 0.13, eased(2.3, 0.12), wicker(M, RESIN));
    for (const e of [-1, 1]) M.box(e * (w / 2 - arm / 2), 0.02, arm, h - 0.06, 0.14, eased(2.02, 0.14), wicker(M, RESIN));
    for (let i = 0; i < k; i++) pad(M, -w / 2 + arm + 0.02 + (i + 0.5) * cw, y0 + bk + (h - bk) / 2 + 0.16, cw - 0.03, h - bk - 0.4, 1.58, (r() - 0.5) * 0.015, LINEN, { sag: 0.07, r: 0.16 });
    for (let i = 0; i < k; i++) pad(M, -w / 2 + arm + 0.02 + (i + 0.5) * cw + (r() - 0.5) * 0.04, y0 + bk + 0.34 + r() * 0.03, cw - 0.05, 0.74, 2.24, (r() - 0.5) * 0.05, FLAX, { tilt: -0.5, puff: 0.12, r: 0.2 });
    pillow(M, -w / 2 + arm + 0.62, y0 + bk + 0.92, 1.16, 1.98, -0.3 + r() * 0.12, C[0], C[1]);
    if (k > 1) pillow(M, w / 2 - arm - 0.6, y0 + bk + 0.9, 1.12, 1.98, 0.26 + r() * 0.14, C[2]);
  } },
  sectional: { top: 2.7, draw(M, it) {
    const w = it.w, h = it.h, d = Math.min(3, w * 0.35, h * 0.35), x0 = -w / 2, y0 = -h / 2, bk = 0.3, r = M.rng, C = PILLOWS[Math.floor(r() * PILLOWS.length)], q = Math.PI / 2;
    M.box(0, y0 + d / 2, w - 0.08, d - 0.08, 0.12, eased(1.05, 0.06), wicker(M, RESIN)); M.box(x0 + d / 2, 0, d - 0.08, h - 0.08, 0.12, eased(1.05, 0.06), wicker(M, RESIN));
    M.box(0, y0 + bk / 2 + 0.02, w - 0.06, bk, 0.13, eased(2.3, 0.12), wicker(M, RESIN)); M.box(x0 + bk / 2 + 0.02, 0, bk, h - 0.06, 0.13, eased(2.3, 0.12), wicker(M, RESIN));
    M.box(w / 2 - 0.22, y0 + d / 2, 0.42, d - 0.06, 0.13, eased(2.02, 0.13), wicker(M, RESIN)); M.box(x0 + d / 2, h / 2 - 0.22, d - 0.06, 0.42, 0.13, eased(2.02, 0.13), wicker(M, RESIN));
    const nx = Math.max(1, Math.round((w - d - 0.45) / 2.3)), ny = Math.max(1, Math.round((h - d - 0.45) / 2.3)), cw = (w - d - 0.45) / nx, ch = (h - d - 0.45) / ny, sd = d - bk - 0.4, o = { sag: 0.06, r: 0.16 }, ob = { tilt: -0.5, puff: 0.12, r: 0.2 };
    pad(M, x0 + bk + (d - bk) / 2 + 0.14, y0 + bk + (d - bk) / 2 + 0.14, sd + 0.24, sd + 0.24, 1.58, 0, LINEN, { r: 0.16 });
    for (let i = 0; i < nx; i++) pad(M, x0 + d + (i + 0.5) * cw, y0 + bk + (d - bk) / 2 + 0.14, cw - 0.03, sd, 1.58, 0, LINEN, o);
    for (let i = 0; i < ny; i++) pad(M, x0 + bk + (d - bk) / 2 + 0.14, y0 + d + (i + 0.5) * ch, sd, ch - 0.03, 1.58, 0, LINEN, o);
    pad(M, x0 + d / 2 + 0.16, y0 + bk + 0.34, d - 0.42, 0.72, 2.24, 0.01, FLAX, ob); pad(M, x0 + bk + 0.34, y0 + d / 2 + 0.52, d - 1.1, 0.72, 2.2, -q, FLAX, ob);
    for (let i = 0; i < nx; i++) pad(M, x0 + d + (i + 0.5) * cw, y0 + bk + 0.34 + r() * 0.03, cw - 0.05, 0.72, 2.24, (r() - 0.5) * 0.05, FLAX, ob);
    for (let i = 0; i < ny; i++) pad(M, x0 + bk + 0.34 + r() * 0.03, y0 + d + (i + 0.5) * ch, ch - 0.05, 0.72, 2.24, -q + (r() - 0.5) * 0.05, FLAX, ob);
    pillow(M, x0 + bk + 0.98, y0 + bk + 0.98, 1.18, 2.02, 0.72, C[0], C[1]); pillow(M, w / 2 - 1.02, y0 + bk + 0.9, 1.1, 1.98, 0.22, C[2]); pillow(M, x0 + bk + 0.92, h / 2 - 1.05, 1.1, 1.98, -0.3, C[2]);
  } },
  chair: { top: 2.7, draw(M, it) {
    const w = it.w, h = it.h, arm = w * 0.15, bk = h * 0.1, y0 = -h / 2, r = M.rng, C = PILLOWS[Math.floor(r() * PILLOWS.length)];
    M.box(0, 0.05, w - 0.1, h - 0.14, 0.14, eased(1.05, 0.06), wicker(M, RESIN));
    M.box(0, y0 + bk / 2 + 0.02, w - 0.06, bk, 0.14, eased(2.35, 0.12), wicker(M, RESIN));
    for (const e of [-1, 1]) M.box(e * (w / 2 - arm / 2), 0.02, arm, h - 0.06, 0.15, eased(2.02, 0.15), wicker(M, RESIN));
    pad(M, 0, y0 + bk + (h - bk) / 2 + 0.15, w - 2 * arm - 0.04, h - bk - 0.42, 1.58, 0, LINEN, { sag: 0.08, r: 0.17 });
    pad(M, 0, y0 + bk + h * 0.115, w - 2 * arm - 0.08, h * 0.25, 2.26, (r() - 0.5) * 0.05, FLAX, { tilt: -0.5, puff: 0.12, r: 0.2 });
    pillow(M, (r() - 0.5) * 0.3, y0 + bk + h * 0.32, w * 0.36, 1.98, (r() - 0.5) * 0.7, C[0], C[1]);
  } },
  lounge: { top: 2.5, draw(M, it) {   // a teak steamer: slatted frame, a quilted pad in two parts with the back raised
    const w = it.w, h = it.h, x = w / 2 - 0.11, r = M.rng, hinge = -h / 2 + h * 0.36, body = w - 0.42, q = h * 0.62, m = Math.round(q / 0.52), C = PILLOWS[Math.floor(r() * PILLOWS.length)];
    for (let y = -h / 2 + 0.16; y < h / 2 - 0.05; y += 0.27) board(M, 0, y, w - 0.3, 0.21, 0.98, 0, TEAK);
    for (const e of [-1, 1]) board(M, e * x, 0, h, 0.2, 1.12, Math.PI / 2, TEAK);
    for (const e of [-1, 1]) board(M, 0, e * (h / 2 - 0.1), w - 0.06, 0.2, 1.13, 0, TEAK);
    const quilt = (base, len) => (u, v, d) => { const k = base(u, v, d), t = ((v / len * m + 40.5) % 1 - 0.5) * len / m, g = Math.exp(-t * t / 0.0016); cr *= 1 - 0.13 * g; cg *= 1 - 0.13 * g; cb *= 1 - 0.13 * g; return k - 0.075 * g; };
    pad(M, 0, hinge + q / 2 + 0.01, body, q - 0.06, 1.36, 0, LINEN, { mat: quilt(cloth(M, LINEN, 0.7), q), puff: 0.05, r: 0.12 });
    pad(M, 0, -h / 2 + h * 0.18 + 0.04, body, h * 0.36 - 0.06, 1.8, 0, LINEN, { mat: quilt(cloth(M, LINEN, 0.7), h * 0.62), puff: 0.05, r: 0.12, tilt: -0.95 });
    pad(M, 0, -h / 2 + 0.52, body * 0.8, 0.62, 2.34, (r() - 0.5) * 0.06, FLAX, { puff: 0.12, r: 0.24, tilt: -0.24 });
    M.box((r() - 0.5) * 0.14, h / 2 - 1.35, body * 0.94, 0.95, 0.05, (u, v, d) => eased(1.5, 0.05)(u, v, d), cloth(M, '#E9E4D8', 1.2, [C[2], 0.32, 0.4]), (r() - 0.5) * 0.12);   // a folded towel
  } },
  bench: { top: 2.9, draw(M, it) {   // slatted teak garden bench, its back toward -y
    const w = it.w, h = it.h, y0 = -h / 2, r = M.rng, k = Math.max(3, Math.round((h - 0.55) / 0.33)), s = (h - 0.55) / k;
    for (const x of [-w / 2 + 0.55, 0, w / 2 - 0.55]) board(M, x, 0.18, h - 0.55, 0.2, 1.3, Math.PI / 2, tone(TEAK, 0, -0.1));
    for (let i = 0; i < k; i++) board(M, (r() - 0.5) * 0.02, y0 + 0.5 + (i + 0.5) * s, w - 0.3, s - 0.055, 1.42, 0, TEAK);
    for (let x = -w / 2 + 0.42; x <= w / 2 - 0.4; x += 0.33) board(M, x, y0 + 0.3, 0.3, 0.17, 2.3, Math.PI / 2, tone(TEAK, 0, -0.05));   // back slats, seen nearly end on
    board(M, 0, y0 + 0.14, w - 0.1, 0.26, 2.78, 0, TEAK);
    for (const e of [-1, 1]) { board(M, e * (w / 2 - 0.13), 0.06, h - 0.16, 0.27, 2.05, Math.PI / 2, TEAK); board(M, e * (w / 2 - 0.13), h / 2 - 0.16, 0.24, 0.24, 2.02, 0, tone(TEAK, 0, -0.06)); }
  } },
  umbrella: { top: 1.6, hang: 6.2, out: 0.1, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, k = 8, base = cloth(M, '#DCCFB4', 0.5), A = TAU / k, tones = Array.from({ length: k }, () => 1 + (M.rng() - 0.5) * 0.045);
    /* canvas stretched over eight ribs: each panel sinks a little between them and its hem pulls in */
    const canopy = (R0, z, drop, sag) => M.part(0, 0, A / 2, R0, R0, (u, v) => { const a = Math.atan2(v, u), f = ((a / A + 40.5) % 1 - 0.5) * 2; return Math.hypot(u, v) - R0 * (0.945 + 0.055 * f * f); },
      (u, v) => { const a = Math.atan2(v, u), f = ((a / A + 40.5) % 1 - 0.5) * 2, t = Math.hypot(u, v) / R0; return z - drop * (0.75 * t + 0.25 * t * t) - sag * t * (1 - f * f); },
      (u, v, d) => {
        const a = Math.atan2(v, u), q = a / A + 40.5, i = Math.floor(q), f = Math.abs(((q % 1) - 0.5) * 2), t = Math.hypot(u, v), rib = Math.max(0, 1 - (1 - f) * t * A / 2 / 0.05), hem = d > -0.13 ? 0.95 : 1, g = tones[i % k] * hem * (1 - 0.1 * rib);
        const m = base(u, v, d); cr *= g; cg *= g; cb *= g; return m * 0.6 + rib * 0.03 + (d > -0.13 && d < -0.1 ? -0.012 : 0);
      });
    canopy(R, 1.2, 1.15, 0.2); canopy(R * 0.27, 1.38, 0.3, 0.05);
    M.disc(0, 0, 0.17, (u, v) => 1.5 + Math.sqrt(Math.max(0, 0.03 - u * u - v * v)), wood(M, tone(TEAK, 0, -0.1), 0));
  } },
  pergola: { top: 1.4, hang: 6, out: 1, px: 260000, draw(M, it) {
    const w = it.w, h = it.h, q = Math.PI / 2, r = M.rng, k = Math.max(3, Math.round((w - 0.9) / 1.15)), m = Math.max(2, Math.round((h - 0.4) / 1.9));
    for (const y of [-1, 1]) for (const e of [-1, 1]) board(M, (r() - 0.5) * 0.04, y * (h / 2 - 0.35) + e * 0.29, w + 1.8, 0.2, 0.5, 0, CEDAR);        // a beam on each side of the posts
    for (const x of [-1, 1]) for (const y of [-1, 1]) M.box(x * (w / 2 - 0.35), y * (h / 2 - 0.35), 0.48, 0.48, 0.03, eased(0.44, 0.03), wood(M, tone(CEDAR, 0, -0.06)));
    for (let i = 0; i < k; i++) board(M, -w / 2 + 0.45 + (w - 0.9) * i / (k - 1), (r() - 0.5) * 0.04, h + 1.5, 0.27, 0.95, q + (r() - 0.5) * 0.002, CEDAR, 0.13);
    for (let i = 0; i < m; i++) board(M, (r() - 0.5) * 0.05, -h / 2 + 0.2 + (h - 0.4) * (i + 0.5) / m, w + 0.9, 0.19, 1.12, (r() - 0.5) * 0.002, tone(CEDAR, 0, 0.03), 0.13);
  } },
  grill: { top: 3.9, draw(M, it) {
    const w = it.w, h = it.h, bw = w * 0.54, sw = (w - bw) / 2, D = h - 0.42, y0 = -h / 2, r = M.rng, z = 2.9;
    for (const e of [-1, 1]) { const x = e * (bw / 2 + sw / 2 - 0.02); M.box(x, y0 + D / 2, sw, D - 0.16, 0.05, eased(z, 0.05), metal(M, '#B9BDBE', 0.42)); M.box(x, y0 + D / 2, sw - 0.14, D - 0.3, 0.04, eased(z - 0.03, 0.02), metal(M, '#C4C8C8', 0.42)); }
    M.box(0, h / 2 - 0.36, bw + 0.06, 0.5, 0.05, (u, v) => z - 0.06 - v * 0.9, metal(M, '#ABAFB0', 0.4));                                      // sloping control panel
    for (let i = 0; i < 4; i++) { const x = -bw / 2 + bw * (i + 0.5) / 4; M.disc(x, h / 2 - 0.27, 0.13, eased(z - 0.02, 0.05), metal(M, '#C9CCCC', 0.5)); M.disc(x, h / 2 - 0.25, 0.095, eased(z + 0.1, 0.04), paint(M, '#2B2B2B', 0.3)); }
    const hb = (D - 0.1) / 2, cy = y0 + 0.05 + hb, hood = (a, z0, mat) => M.box(0, cy, a, hb * 2, 0.1, (u, v, d) => { const t = clamp(Math.abs(v) / hb, 0, 1); return z0 - 0.75 + 0.85 * Math.sqrt(1 - t * t * 0.96) - (d > -0.05 ? (d + 0.05) * 1.2 : 0); }, mat);
    hood(bw, 3.72, paint(M, '#3A3B3C', 0.42)); hood(bw - 0.3, 3.78, paint(M, '#50504F', 0.5));
    M.disc(0, cy + hb * 0.62, 0.15, eased(3.62, 0.03), metal(M, '#D2D5D5', 0.5)); M.disc(0, cy + hb * 0.62, 0.11, level(3.64), paint(M, '#E9E6DC', 0.1)); M.bar(0, cy + hb * 0.62, 0.05, cy + hb * 0.55, 0.012, 3.65, paint(M, '#A8402E', 0));
    for (const e of [-1, 1]) M.bar(e * bw * 0.36, cy + hb * 0.8, e * bw * 0.36, cy + hb + 0.1, 0.045, 3.3, metal(M, '#9FA3A4', 0.5));
    M.bar(-bw * 0.42, cy + hb + 0.1, bw * 0.42, cy + hb + 0.1, 0.06, 3.4, metal(M, '#C6CACB', 0.6));
    const bx = bw / 2 + sw / 2 - 0.02, q = Math.min(sw * 0.36, 0.4), iron = paint(M, '#2F2E2C', 0.15);                                          // side burner
    M.disc(bx, cy, q, eased(z + 0.02, 0.03), paint(M, '#4A4B4B', 0.2)); M.ring(bx, cy, q * 0.3, q * 0.42, level(z + 0.07), iron);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; M.bar(bx + q * 0.25 * Math.cos(a), cy + q * 0.25 * Math.sin(a), bx + q * 0.95 * Math.cos(a), cy + q * 0.95 * Math.sin(a), 0.03, z + 0.12, iron); }
    const tx = -bx, ta = 1.35 + r() * 0.2, L = D * 0.3;                                                                                         // spatula and a small dish on the other side
    M.bar(tx - 0.12 - L * Math.cos(ta), cy + L * Math.sin(ta), tx - 0.1, cy - L * 0.3, 0.032, z + 0.05, metal(M, '#A9ADAE', 0.4)); M.box(tx - 0.08, cy - L * 0.62, 0.26, 0.34, 0.04, level(z + 0.05), metal(M, '#C3C6C6', 0.5), 0.1);
    M.disc(tx + 0.2, cy + 0.32, 0.2, (u, v) => z + 0.1 + (Math.hypot(u, v) > 0.15 ? 0.05 : -0.02), cast(M, '#E4DDCF', 0.6));
  } },
  kitchen: { top: 3.9, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, z = 3, x0 = -w / 2, y0 = -h / 2, cuts = [x0, x0 + w * 0.36, x0 + w * 0.7, w / 2];
    for (let i = 0; i < 3; i++) M.box((cuts[i] + cuts[i + 1]) / 2, 0, cuts[i + 1] - cuts[i] - 0.012, h, i === 1 ? 0.005 : 0.05, eased(z, 0.05), speckled(M, tone('#9C9184', 0, (r() - 0.5) * 0.03), '#4B443D', '#DCD4C5', 0.3));
    const gx = x0 + w * 0.2, gw = Math.min(3.1, w * 0.3), gh = h - 0.6, gy = 0.02;                                                              // drop-in grill
    M.box(gx, gy, gw, gh, 0.06, eased(z + 0.06, 0.04), metal(M, '#B4B8B9', 0.45));
    const hb = (gh - 0.5) / 2, hy = gy - 0.19, hood = (a, zz, mat) => M.box(gx, hy, a, hb * 2, 0.1, (u, v, d) => { const t = clamp(Math.abs(v) / hb, 0, 1); return zz - 0.7 + 0.8 * Math.sqrt(1 - t * t * 0.96) - (d > -0.05 ? (d + 0.05) * 1.2 : 0); }, mat);
    hood(gw - 0.12, 3.7, metal(M, '#8E9293', 0.45)); hood(gw - 0.44, 3.75, metal(M, '#B9BDBE', 0.55));
    M.bar(gx - gw * 0.36, hy + hb + 0.06, gx + gw * 0.36, hy + hb + 0.06, 0.055, 3.42, metal(M, '#D0D3D3', 0.6));
    for (let i = 0; i < 4; i++) M.disc(gx - gw / 2 + gw * (i + 0.5) / 4, gy + gh / 2 - 0.14, 0.085, eased(z + 0.2, 0.03), paint(M, '#2C2C2C', 0.3));
    const sx = x0 + w * 0.8, sw = Math.min(2, w * 0.18), sh = h * 0.52, sy = 0.16, rim = metal(M, '#C3C7C8', 0.5);                              // sink, set below the counter
    M.basin(sx, sy, sw, sh, 0.16, z - 0.7, z, (u, v, d) => { rim(u, v, d); const t = step01(0, 0.12, -d); cr *= 1 - 0.25 * t; cg *= 1 - 0.25 * t; cb *= 1 - 0.24 * t; return 0; }); M.disc(sx, sy, 0.1, level(z - 0.66), metal(M, '#6E7273', 0.4));
    M.disc(sx, y0 + 0.3, 0.11, eased(z + 0.2, 0.04), metal(M, '#C9CDCE', 0.6)); M.bar(sx, y0 + 0.3, sx + 0.04, sy - 0.12, 0.055, z + 0.9, metal(M, '#D3D6D7', 0.65)); M.bar(sx + 0.12, y0 + 0.3, sx + 0.32, y0 + 0.24, 0.03, z + 0.25, metal(M, '#C9CDCE', 0.6));
    const bx = x0 + w * 0.53;                                                                                                                   // a cutting board, a bowl of lemons
    M.box(bx, 0.12, Math.min(1.5, w * 0.15), 0.95, 0.08, eased(z + 0.1, 0.03), wood(M, '#C79B68'), (r() - 0.5) * 0.12);
    M.disc(bx + w * 0.115, -h * 0.17, 0.4, (u, v) => { const t = Math.hypot(u, v) / 0.4; return z + 0.12 + 0.28 * t * t; }, cast(M, '#8FA0A0', 0.7));
    for (const [a, b] of [[-0.13, 0.04], [0.11, -0.09], [0.07, 0.15], [-0.05, -0.15]]) M.part(bx + w * 0.115 + a, -h * 0.17 + b, r() * 3, 0.17, 0.13, (u, v) => (Math.hypot(u / 0.16, v / 0.115) - 1) * 0.12, (u, v, d) => z + 0.3 + 0.14 * Math.sqrt(clamp(-d / 0.12, 0, 1)), cast(M, '#DDB944', 0.5));
  } },
  firepit: { top: 1.7, draw(M, it) {   // a ring of tumbled wall stones with a steel liner, logs burning on ash
    const R = Math.min(it.w, it.h) / 2, r = M.rng, k = clamp(Math.round(R * 5.2), 9, 26), ri = R * 0.66;
    M.disc(0, 0, R * 0.93, level(0.9), rock(M, '#6B6358'));
    M.disc(0, 0, ri, level(0.35), loose(M, '#4B4642', 0.12, 0.1));
    for (let i = 0; i < k; i++) {
      const a = TAU * i / k + (r() - 0.5) * 0.02, hw = Math.PI / k, mat = rock(M, ['#B3A691', '#A3978A', '#BDB19B', '#9A8D7C'][Math.floor(r() * 4)]), rr = (R + ri) / 2, hr = (R - ri) / 2 - 0.02, z = 1.45 + (r() - 0.5) * 0.09, e1 = (r() - 0.5) * 0.05;
      M.part(0, 0, a, R, R, (u, v) => { const q = Math.hypot(u, v), x = Math.abs(q - rr - e1) - hr, y = Math.abs(Math.atan2(v, u)) * q - hw * q + 0.025; return x > -0.1 && y > -0.1 ? Math.hypot(x + 0.1, y + 0.1) - 0.1 : Math.max(x, y); }, (u, v, d) => eased(z, 0.13)(u, v, d), mat);
    }
    M.ring(0, 0, ri - 0.13, ri + 0.02, eased(1.36, 0.03), metal(M, '#5B4E45', 0.2));
    const n0 = 5, bark = () => wood(M, ['#54402F', '#5F4835', '#4A382B'][Math.floor(r() * 3)], 0.12, true);
    for (let i = 0; i < n0; i++) { const a = i * TAU / n0 + (r() - 0.5) * 0.5, q = ri * 0.86, x = q * Math.cos(a), y = q * Math.sin(a); const w = R * (0.075 + r() * 0.02); M.bar(x, y, x * 0.1, y * 0.1, w, 0.62, bark(), 0.95); M.disc(x * 1.02, y * 1.02, w * 0.85, eased(0.72, 0.03), wood(M, '#A98459')); }
    const em = loose(M, '#7A3A22', 0.1, 0.06), sd = r() * 99;                                    // embers glowing through the ash
    M.part(0, 0, 0, ri * 0.72, ri * 0.72, (u, v) => Math.hypot(u, v) - ri * 0.72, () => 0.9, (u, v) => { em(u, v); const g = vn(u * 7 + sd, v * 7), q = step01(0.55, 0.85, g) * (1 - Math.hypot(u, v) / (ri * 0.72)); cr = 226; cg = 96 + 70 * q; cb = 30; ce = 0.9; ck = q * 0.8; return 0; }, 1);
    flames(M, 0, 0, ri * 0.74, ri * 0.74, ri * 0.74, 1.3);
  } },
  firetable: { top: 1.8, draw(M, it) {   // cast concrete with a steel burner tray full of lava rock
    const w = it.w, h = it.h, r = M.rng, bw = w * 0.56, bh = h * 0.56, z = 1.5;
    M.box(0, 0, w * 0.9, h * 0.9, 0.08, level(0.9), cast(M, '#7F7B74'));
    M.box(0, 0, w, h, 0.12, eased(z, 0.07), cast(M, '#ABA59B', 1.25));
    M.box(0, 0, bw + 0.3, bh + 0.3, 0.05, eased(z + 0.02, 0.02), metal(M, '#6E6A65', 0.35));
    M.basin(0, 0, bw + 0.12, bh + 0.12, 0.03, z - 0.25, z, () => { cr = 40; cg = 36; cb = 33; return 0; });
    const g = 0.235, nx = Math.round(bw / g), ny = Math.round(bh / g);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) M.stone(-bw / 2 + (i + 0.5) * bw / nx + (r() - 0.5) * 0.1, -bh / 2 + (j + 0.5) * bh / ny + (r() - 0.5) * 0.1, 0.13 + r() * 0.05, 0.11 + r() * 0.04, r() * 3, z - 0.2 + r() * 0.1, ['#4E4541', '#5E4B42', '#6B5147', '#453F3D'][Math.floor(r() * 4)], 0.12);
    flames(M, 0, 0, bw * 0.46, Math.min(bh * 0.3, bw * 0.3), Math.min(bh, bw) * 0.24, z + 0.3);
  } },
  pool: { top: 2.2, px: 420000, draw(M, it) {
    const w = it.w, h = it.h, c = Math.min(1.2, w * 0.12, h * 0.12), iw = w - 2 * c, ih = h - 2 * c, wide = w > h, L = wide ? iw : ih, X = wide ? ih : iw, r = M.rng, sw = Math.min(7, X * 0.62), st = 1.05;
    const depth = (u, v, d) => { const s = (wide ? u : v) + L / 2, t = wide ? v : u, wall = clamp(-d / 1.2, 0, 1); let D = 3.3 + 4.2 * step01(0.36, 0.8, s / L); const q = Math.floor(s / st); if (q < 3 && Math.abs(t) < sw / 2) { const e = Math.min((q + 1) * st - s, sw / 2 - Math.abs(t)); return 0.75 + 0.8 * q + (e < 0.14 ? 0.7 : 0); } return D * (0.78 + 0.22 * wall); };
    M.box(0, 0, iw, ih, 0.12, level(-0.62), poolBlue(M, depth));
    const f = level(0), stones = (x, y, len, up) => { const k = Math.max(1, Math.round(len / 2.1)), cuts = [0]; for (let i = 1; i < k; i++) cuts.push((i + (r() - 0.5) * 0.36) / k); cuts.push(1); for (let i = 0; i < k; i++) { const a = -len / 2 + cuts[i] * len, b = -len / 2 + cuts[i + 1] * len, m = (a + b) / 2; M.box(up ? x : x + m, up ? y + m : y, up ? c : b - a - 0.028, up ? b - a - 0.028 : c, 0.03, eased(0.24 + (r() - 0.5) * 0.012, 0.07), rock(M, '#D2C5AD', 0.5)); } };
    M.box(0, -h / 2 + c / 2, w, c, 0.05, level(0.16), cast(M, '#9C907C')); M.box(0, h / 2 - c / 2, w, c, 0.05, level(0.16), cast(M, '#9C907C')); for (const e of [-1, 1]) M.box(e * (w / 2 - c / 2), 0, c, h, 0.05, level(0.16), cast(M, '#9C907C'));
    stones(0, -h / 2 + c / 2, w, false); stones(0, h / 2 - c / 2, w, false); stones(-w / 2 + c / 2, 0, ih, true); stones(w / 2 - c / 2, 0, ih, true);
    if (wide) ladder(M, L * 0.28, ih / 2, 0, 1); else ladder(M, iw / 2, L * 0.28, 1, 0);
    const sk = wide ? [-L * 0.1, -h / 2 + c / 2] : [-w / 2 + c / 2, L * 0.12]; M.disc(sk[0], sk[1], 0.36, eased(0.26, 0.02), paint(M, '#E4E0D6', 0.1)); M.disc(sk[0], sk[1], 0.05, level(0.25), paint(M, '#8B857A', 0));   // skimmer lid
  } },
  pool_kidney: { top: 2.2, px: 420000, draw(M, it) { freePool(M, kidneyPts(it.w, it.h), 1.2, 0); } },
  hottub: { top: 3.2, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, a = w / 2 - 0.86, b = h / 2 - 0.86, slat = wood(M, '#7A5B42', 0.05), rr = Math.min(1, w * 0.13);
    M.box(0, 0, w, h, rr, eased(2.82, 0.05), (u, v, d) => { const x = Math.abs(u) / w > Math.abs(v) / h, t = ((x ? v : u) / 0.42 + 40) % 1, m = slat(x ? v : u, x ? u : v); const g = t < 0.07 ? 0.6 : 1; cr *= g; cg *= g; cb *= g; return m; });
    const sh = speckled(M, '#DAD5CA', '#BDB5A6', '#F2EFE8', 0.35);
    M.box(0, 0, w - 0.44, h - 0.44, rr * 0.9, (u, v, d) => 3.05 - (d > -0.2 ? (0.2 + d) * (0.2 + d) * 3 : 0) - Math.max(0, d + 0.62 > 0 ? 0 : -(d + 0.62)) * 0.4, sh);
    /* molded seats around a deeper footwell */
    const depth = (u, v, d) => { const th = Math.atan2(v / b, u / a), q = Math.max(Math.abs(u) / a, Math.abs(v) / b), arm = Math.abs(Math.sin(2 * th)), seat = 1 + 0.75 * arm * step01(1, 0.72, q), foot = step01(0.52, 0.4, q); return seat + foot * 4.2 - 0.5 * step01(0.84, 0.99, q) + (q > 0.5 && q < 0.56 ? 0.5 : 0); };
    const wt = poolBlue(M, depth);
    M.basin(0, 0, 2 * a, 2 * b, rr * 0.7, 2.62, 3, (u, v, d) => { const m = wt(u, v, d - 0.4); return m * 0.7; });
    const jet = metal(M, '#B9C0C2', 0.6);
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const A = Math.atan2(y * b, x * a), px = -Math.sin(A), py = Math.cos(A), jx = x * a * 0.74, jy = y * b * 0.74;
      for (const e of [-0.36, 0, 0.36]) { M.disc(jx + px * e, jy + py * e, 0.085, level(2.66), jet); M.disc(jx + px * e, jy + py * e, 0.04, level(2.67), paint(M, '#5E6E74', 0)); }
      M.box(x * (a + 0.02), y * (b + 0.02), 1.05, 0.34, 0.15, eased(3.14, 0.12), paint(M, '#5C6164', 0.12), A + Math.PI / 2);
    }
    const s1 = r() * 99;                                                                          // fizz drifting off the jets
    M.part(0, 0, 0, a, b, sdBox(a, b, rr * 0.7), () => 2.9, (u, v, d) => { const th = Math.abs(Math.sin(2 * Math.atan2(v / b, u / a))), q = Math.hypot(u / a, v / b), n1 = vn(u * 2.1 + s1, v * 2.1), n2 = vn(u * 17, v * 17 + s1), n3 = vn(u * 7 + s1, v * 7), k = step01(0.5, 1, n1 * 0.45 + n3 * 0.3 + n2 * 0.25 + th * 0.3 - Math.abs(q - 0.95) * 0.75); cr = 236; cg = 246; cb = 248; ck = k * 0.6 * step01(0, 0.25, -d); return 0; }, 1);
    M.box(0, h / 2 - 0.52, 0.95, 0.32, 0.08, eased(3.12, 0.04), paint(M, '#34383B', 0.4)); M.box(-0.1, h / 2 - 0.52, 0.42, 0.16, 0.02, level(3.14), paint(M, '#6E8C86', 0.3));
  } },
  playset: { top: 9.6, out: 0.4, px: 260000, draw(M, it) {   // cedar tower with a board roof, a wave slide and a climbing ramp
    const w = it.w, h = it.h, dk = Math.min(w * 0.4, h * 0.55), x0 = -w / 2, y0 = -h / 2, cx = x0 + dk / 2, cy = y0 + dk / 2, r = M.rng, q = Math.PI / 2, fl = 4.6;
    const L = w - dk + 0.3, sy = cy + dk * 0.08, pl = paint(M, '#4F7F9B', 0.45, 1.2), sw = 0.92;    // the slide
    const run = (t) => fl * (1 - step01(0.02, 0.86, t)) + 0.55 + 0.22 * Math.sin(t * 9.5) * (1 - t);
    M.part(x0 + dk - 0.2 + L / 2, sy, 0, L / 2, sw, sdBox(L / 2, sw, 0.3), (u, v, d) => { const t = clamp(u / L + 0.5, 0, 1), e = Math.abs(v) / sw; return run(t) - 0.55 + (e > 0.66 ? 0.55 * Math.sin(Math.min(1, (e - 0.66) / 0.2) * q) - (d > -0.07 ? (0.07 + d) * 3 : 0) : 0.1 * e * e); }, (u, v, d) => { pl(u, v, d); const e = Math.abs(v) / sw, k = e < 0.5 ? 0.08 * (1 - e * 2) : 0; cr += (222 - cr) * k; cg += (228 - cg) * k; cb += (230 - cb) * k; return 0; });
    const rh = h - dk + 0.1, rw = dk * 0.62, rcy = y0 + dk + rh / 2 - 0.1, kb = Math.max(3, Math.round(rh / 0.5));    // the ramp, boards across
    for (let i = 0; i < kb; i++) { const y = rcy - rh / 2 + (i + 0.5) * rh / kb, z = fl * (1 - (i + 0.5) / kb) * 0.96 + 0.15; board(M, cx + (r() - 0.5) * 0.03, y, rw, rh / kb - 0.035, z, 0, CEDAR); }
    for (const e of [-1, 1]) M.bar(cx + e * rw / 2, rcy - rh / 2, cx + e * rw / 2, rcy + rh / 2, 0.09, fl + 0.25, wood(M, CEDAR), 0.2);
    for (let i = 0; i < kb * 2 - 1; i++) { const y = rcy - rh / 2 + (i + 0.8) * rh / (kb * 2), z = fl * (1 - (y - rcy + rh / 2) / rh) * 0.96 + 0.17; M.stone(cx + (i % 2 ? 0.55 : -0.55) + (r() - 0.5) * 0.7, y, 0.16, 0.12, r() * 3, z, ['#A8563F', '#C39A45', '#5D7F8F', '#6F8A58'][i % 4], 0.12); }
    boards(M, cx, cy, dk, dk, fl, 0.46, CEDAR, true);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) M.box(cx + a * (dk / 2 - 0.15), cy + b * (dk / 2 - 0.15), 0.32, 0.32, 0.03, eased(7.2, 0.03), wood(M, CEDAR));
    board(M, cx, y0 + 0.1, dk, 0.16, fl + 2.4, 0, CEDAR); board(M, x0 + 0.1, cy, dk, 0.16, fl + 2.4, q, CEDAR); board(M, cx + dk / 2 - 0.1, cy - dk * 0.36, dk * 0.28, 0.16, fl + 2.4, q, CEDAR);
    const rs = dk + 0.7, half = dk / 2 + 0.35, m = Math.max(4, Math.round(half / 0.5)), bw = half / m;          // roof boards lapping down from the ridge
    for (const e of [-1, 1]) for (let i = m - 1; i >= 0; i--) { const mat = wood(M, tone(CEDAR, -0.05, -0.02), 0.12), z = 9.5 - (i + 0.5) * bw * 0.6, hw = bw / 2 + 0.03; M.part(cx + e * (i + 0.5) * bw, cy + (r() - 0.5) * 0.08, q, rs / 2, hw, sdBox(rs / 2, hw, 0.015), (u, v, d) => z + v * e * 0.3 - (d > -0.03 ? (0.03 + d) * 1.5 : 0), mat); }
    M.box(cx, cy, 0.26, rs + 0.06, 0.03, eased(9.62, 0.05), (() => { const g = wood(M, CEDAR); return (u, v) => g(v, u); })());
  } },
  swing: { top: 8.2, out: 0.3, px: 260000, draw(M, it) {   // timber A-frames, a beam and belt swings on chains
    const w = it.w, h = it.h, k = Math.max(1, Math.round((w - 2) / 3.2)), r = M.rng, X = w / 2 - 1, chain = metal(M, '#A9AFB2', 0.4), post = () => wood(M, CEDAR, 0.08);
    for (const e of [-1, 1]) { M.bar(e * (X + 0.45), -h * 0.24, e * (X + 0.45), h * 0.24, 0.11, 3.6, post()); for (const f of [-1, 1]) M.bar(e * (X + 0.05), f * 0.12, e * (w / 2), f * h / 2, 0.17, 7.8, post(), 0.1); }
    for (let i = 0; i < k; i++) {
      const x = -X + 2 * X * (i + 0.5) / k, off = [0.95, -0.75, 0.6, -1][i % 4] + (r() - 0.5) * 0.2, s = 0.62;
      for (const e of [-1, 1]) { M.bar(x + e * 0.8, 0, x + e * s, off, 0.03, 7.6, chain, 1.75); M.disc(x + e * s, off, 0.07, eased(1.86, 0.03), chain); }
      M.box(x, off, 2 * s + 0.1, 0.52, 0.12, (u, v, d) => 1.55 + 0.32 * (u * u) / (s * s) - (d > -0.05 ? (0.05 + d) * 0.6 : 0), paint(M, '#3E4346', 0.3));
    }
    M.box(0, 0, 2 * X + 0.9, 0.34, 0.03, eased(8.1, 0.04), wood(M, CEDAR));
    for (const e of [-1, 1]) M.box(e * X, 0, 0.3, 0.46, 0.03, eased(8.16, 0.02), metal(M, '#5A5F62', 0.3));
  } },
  sandbox: { top: 1.3, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, t = Math.min(0.46, w * 0.09), s1 = r() * 99, q = Math.PI / 2;
    const sand = cast(M, '#DDC99F', 0.55), rake = (r() - 0.5) * 0.8;
    M.box(0, 0, w - t, h - t, 0.05, level(0.42), (u, v) => { sand(u, v); const d1 = vn2(u * 0.9 + s1, v * 0.9), x = u * Math.cos(rake) + v * Math.sin(rake) + vn(u * 0.7, v * 0.7 + s1) * 0.5, ln = Math.sin(x * 26) * 0.5 + 0.5, k = step01(0.45, 0.62, vn(u * 0.5 + 9, v * 0.5 + s1)); return (d1 - 0.5) * 0.5 + (vn(u * 5 + s1, v * 5) - 0.5) * 0.05 + ln * 0.014 * k; });
    for (const e of [-1, 1]) { board(M, 0, e * (h / 2 - t / 2), w, t, 0.78, 0, CEDAR); board(M, e * (w / 2 - t / 2), 0, h - 2 * t - 0.03, t, 0.78, q, CEDAR); }
    const c = Math.min(1.15, w * 0.2), a = w / 2, b = h / 2;                                     // corner seats
    for (const [x, y] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) { const mat = wood(M, tone(CEDAR, 0, 0.02)); M.poly([[x * a, y * b], [x * (a - t - c), y * b], [x * a, y * (b - t - c)]].map((p) => p), eased(0.92, 0.04), (u, v) => mat(u * 0.707 - v * 0.707 * x * y, u * 0.707 * x * y + v * 0.707)); }
    const bx = w * 0.13, by = -h * 0.08, pail = paint(M, '#A9553D', 0.35);                       // a pail, a spade, a turned-out sand castle
    M.ring(bx, by, 0.27, 0.36, eased(1.15, 0.04), pail); M.disc(bx, by, 0.28, level(0.95), cast(M, '#D3BC8D', 0.6)); M.bar(bx - 0.33, by, bx - 0.05, by + 0.46, 0.022, 1.14, metal(M, '#CDD0D0', 0.5)); M.bar(bx - 0.05, by + 0.46, bx + 0.33, by, 0.022, 1.14, metal(M, '#CDD0D0', 0.5));
    for (const [x, y] of [[-0.18, 0.08], [-0.06, 0.2]]) M.disc(x * w, y * h, 0.36, (u, v) => { const z = Math.hypot(u, v); return z < 0.24 ? 0.85 : 0.85 - (z - 0.24) * 3; }, cast(M, '#D8C294', 0.8));
    const sx = -w * 0.2, sy = -h * 0.16, sa = -0.6; M.bar(sx, sy, sx + 0.62 * Math.cos(sa), sy + 0.62 * Math.sin(sa), 0.045, 0.62, wood(M, '#B98F5C')); M.part(sx - 0.2 * Math.cos(sa), sy - 0.2 * Math.sin(sa), sa, 0.28, 0.17, (u, v) => (Math.hypot(u / 0.27, v / 0.16) - 1) * 0.16, (u, v) => 0.6 + v * v * 1.6, paint(M, '#5F7F8C', 0.4));
  } },
  trampoline: { top: 3.4, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, r = M.rng, rm = R * 0.78, z = 2.9, a0 = r() * 99, seg = 8, tones = Array.from({ length: seg }, () => (r() - 0.5) * 0.05), pad0 = paint(M, '#466880', 0.28, 1.1), mat = rgbOf('#35383A');
    M.disc(0, 0, R - 0.05, level(1.6), paint(M, '#22231F', 0));
    M.disc(0, 0, rm, (u, v) => z - 0.16 * (1 - (u * u + v * v) / (rm * rm)), (u, v, d) => { const g = vn2(u * 0.7 + a0, v * 0.7), th = vn(u * 40, v * 9) + vn(u * 9, v * 40) - 1, wear = Math.exp(-(u * u + v * v) / (rm * rm * 0.16)), m = 1 + (g - 0.5) * 0.2 + th * 0.12 + wear * 0.2, seam = d > -0.2 && d < -0.13 ? 1.25 : 1; cr = mat[0] * m * seam; cg = mat[1] * m * seam; cb = mat[2] * m * seam; cs = 0.12; return 0; });
    const k = Math.round(R * 11), sp = metal(M, '#B7BCBD', 0.4);                                   // springs
    for (let i = 0; i < k; i++) { const a = TAU * i / k; M.bar(rm * Math.cos(a), rm * Math.sin(a), (rm + R * 0.07) * Math.cos(a), (rm + R * 0.07) * Math.sin(a), 0.03, z - 0.02, sp); }
    M.ring(0, 0, R * 0.835, R * 0.985, (u, v, d) => { const h = R * 0.075; return z + 0.02 + 0.13 * Math.sqrt(clamp(1 - Math.pow((d + h) / h, 2), 0, 1)); }, (u, v, d) => { const q = (Math.atan2(v, u) / TAU + 1) * seg + 0.13, i = Math.floor(q) % seg, e = Math.min(q % 1, 1 - q % 1) * TAU / seg * R, m = 1 + tones[i], ru = vn(Math.atan2(v, u) * R * 1.6 + a0, d * 6); pad0(u, v, d); cr *= m; cg *= m; cb *= m; if (d > -0.075 && d < -0.05) { cr *= 0.85; cg *= 0.85; cb *= 0.86; } return (ru - 0.5) * 0.035 - (e < 0.045 ? 0.05 : 0); });
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + 0.26, x = R * 0.965 * Math.cos(a), y = R * 0.965 * Math.sin(a); M.disc(x, y, 0.15, eased(3.4, 0.07), paint(M, '#3A3E41', 0.2)); M.disc(x, y, 0.065, level(3.42), metal(M, '#A3A9AB', 0.5)); }
  } },
  /* ---- the garden */
  sqfoot: { top: 1.2, draw(M, it) {
    const w = it.w, h = it.h, t = 0.2, q = Math.PI / 2;
    M.box(0, 0, w - t, h - t, 0.02, level(0.72), earth(M));
    for (const e of [-1, 1]) { board(M, 0, e * (h / 2 - t / 2), w, t, 1.05, 0, CEDAR); board(M, e * (w / 2 - t / 2), 0, h - 2 * t - 0.02, t, 1.05, q, CEDAR); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { M.box(x * (w / 2 - t - 0.11), y * (h / 2 - t - 0.11), 0.2, 0.2, 0.02, eased(1.02, 0.02), wood(M, CEDAR)); M.disc(x * (w / 2 - 0.1), y * (h / 2 - 0.1), 0.03, level(1.07), metal(M, '#8E9496', 0.4)); }
  }, over(it, o, rng) {
    const w = it.w, h = it.h, t = 0.2, nx = Math.max(1, Math.round(w)), ny = Math.max(1, Math.round(h)), cw = (w - 2 * t) / nx, ch = (h - 2 * t) / ny, x0 = -w / 2 + t, y0 = -h / 2 + t;
    let s = '', grid = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = GSP[(i * 5 + j * 3 + i * j) % GSP.length], cx = x0 + (i + 0.5) * cw, cy = y0 + (j + 0.5) * ch, k = [4, 1, 9, 4, 4, 1, 1, 4, 1, 4, 1, 4, 9, 9, 4, 1][GSP.indexOf(c)], m = Math.sqrt(k);
      for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) s += clump(c, cx + (a - (m - 1) / 2) * cw / m, cy + (b - (m - 1) / 2) * ch / m, rng, o, Math.min(cw, ch) / m * 0.88);
    }
    for (let i = 1; i < nx; i++) grid += `M${n(x0 + i * cw)},${n(y0 - 0.1)}V${n(-y0 + 0.1)}`;
    for (let j = 1; j < ny; j++) grid += `M${n(x0 - 0.1)},${n(y0 + j * ch)}H${n(-x0 + 0.1)}`;
    return s + `<path d="${grid}" transform="translate(-0.03 0.03)" stroke="#1E140A" stroke-opacity="0.35" stroke-width="0.03"/><path d="${grid}" stroke="#D8C9A2" stroke-width="0.024"/>`;   // twine
  } },
  trough: { top: 2.7, draw(M, it) {   // a galvanized stock tank
    const w = it.w, h = it.h, R = Math.min(w, h) / 2, f = sdBox(w / 2, h / 2, R), zinc = metal(M, '#B4BABB', 0.4, 1.4), z0 = M.rng() * 99;
    const spangle = (u, v) => { zinc(u, v); const m = 0.94 + 0.12 * vn(u * 9 + z0, v * 9); cr *= m; cg *= m; cb *= m; return 0; };
    M.part(0, 0, 0, w / 2, h / 2, f, eased(2.3, 0.05), spangle);
    M.basin(0, 0, w - 0.22, h - 0.22, R - 0.11, 2.02, 2.45, spangle); M.basin(0, 0, w - 0.32, h - 0.32, R - 0.16, 2.04, 2.1, earth(M));
    M.part(0, 0, 0, w / 2, h / 2, (u, v) => Math.abs(f(u, v) + 0.075) - 0.065, (u, v, d) => 2.5 + Math.sqrt(Math.max(0, 0.0042 - (d + 0.065) * (d + 0.065))), spangle);
  }, over(it, o, rng) {
    const w = it.w, h = it.h, rows = Math.max(1, Math.round((h - 0.5) / 1.1)); let s = '';
    for (let x = -w / 2 + 0.62; x < w / 2 - 0.45; x += 0.78) for (let j = 0; j < rows; j++) { const y = (j - (rows - 1) / 2) * (h - 0.6) / rows, e = Math.abs(x) > w / 2 - h / 2 && rows > 1 ? 0.8 : 1; s += clump(GSP[Math.floor(rng() * GSP.length)], x + (rng() - 0.5) * 0.12, y * e + (rng() - 0.5) * 0.12, rng, o, 0.84); }
    return s;
  } },
  herbspiral: { top: 3.2, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, r = M.rng, pt = spiralPt(R), g = earth(M), zAt = (q) => 0.6 + 1.9 * Math.max(0, 1 - q / R);
    M.part(0, 0, 0, R, R, (u, v) => { const t = (((Math.atan2(v, u) - 0.6) / TAU) % 1 + 1) % 1 / 2.1; return Math.hypot(u, v) - R * (0.16 + 0.78 * (1 - t)); }, (u, v) => zAt(Math.hypot(u, v)), g);
    const L = [];                                                       // stones end to end along the spiral
    for (let i = 0; i <= 240; i++) L.push(pt(1 - i / 240));
    let run = 0, next = 0;
    for (let i = 1; i < L.length; i++) { run += dist(L[i], L[i - 1]); if (run < next) continue; const len = 0.34 + r() * 0.24, a = Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0]), q = Math.hypot(L[i][0], L[i][1]); M.stone(L[i][0], L[i][1], len / 2 + 0.02, 0.17 + r() * 0.05, a + (r() - 0.5) * 0.25, zAt(q) + 0.24, STONES[Math.floor(r() * STONES.length)], 0.16); next = run + len; }
  }, over(it, o, rng) {
    const R = Math.min(it.w, it.h) / 2, pt = spiralPt(R), herbs = ['laan', 'saro', 'thvu', 'ocba', 'pecr', 'alsc', 'saof', 'orvu'].map((k) => PLANT_BY_ID[k]);
    let s = '';
    for (let i = 0; i < 22; i++) { const p = pt(i / 22 + 0.02), a = Math.atan2(p[1], p[0]), g = herbs[Math.floor(i / 3) % herbs.length], k = R * 0.185; s += clump(g, p[0] - Math.cos(a) * k, p[1] - Math.sin(a) * k, rng, o, R * 0.3); }
    return s;
  } },
  keyhole: { top: 2.6, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, r = M.rng, ri = R * 0.24, g = earth(M), open = (u, v) => ri * 0.7 - Math.hypot(u, v), notch = (u, v) => (v > 0 ? Math.min(0.3 * v + ri * 0.4 - Math.abs(u), 9) : -9);   // the path that leads in
    const f = (u, v) => Math.max(Math.hypot(u, v) - R * 0.93, open(u, v), notch(u, v));
    M.part(0, 0, 0, R, R, f, (u, v) => 1.9 - 0.45 * Math.hypot(u, v) / R, g);
    const lay = (pts) => { let run = 0, next = 0; for (let i = 1; i < pts.length; i++) { run += dist(pts[i], pts[i - 1]); if (run < next) continue; const len = 0.5 + r() * 0.36, a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); M.stone(pts[i][0], pts[i][1], len / 2 + 0.03, 0.24 + r() * 0.06, a + (r() - 0.5) * 0.16, 1.72, STONES[Math.floor(r() * STONES.length)], 0.2); next = run + len; } };
    const W = [], q0 = Math.asin((ri * 0.4 + 0.3 * R * 0.88) / (R * 0.92)), y1 = (y) => ri * 0.4 + 0.3 * y;
    for (let i = 0; i <= 200; i++) { const a = Math.PI / 2 + q0 + (TAU - 2 * q0) * i / 200; W.push([R * 0.93 * Math.cos(a), R * 0.93 * Math.sin(a)]); }
    lay(W);
    for (const e of [-1, 1]) lay(Array.from({ length: 60 }, (_, i) => { const y = ri * 0.9 + (R * 0.86 - ri * 0.9) * i / 59; return [e * (y1(y) + 0.16), y]; }));
    const rk = ri * 0.72;                                              // the compost basket: woven willow on stakes
    M.disc(0, 0, rk - 0.08, level(1.7), scraps(M)); M.ring(0, 0, rk - 0.13, rk + 0.04, eased(2.3, 0.06), (() => { const t = rgbOf('#8B6A48'), k = 26; return (u, v) => { const q = Math.atan2(v, u) / TAU * k + 40, i = Math.floor(q), fr = q - i, rr = (Math.hypot(u, v) - rk) / 0.06, w = Math.sin(fr * Math.PI), m = 0.7 + 0.42 * w + (hash2(i, 3) - 0.5) * 0.2; cr = t[0] * m; cg = t[1] * m; cb = t[2] * m; return w * 0.05 * ((i & 1) ? rr : -rr); }; })());
  }, over(it, o, rng) {
    const R = Math.min(it.w, it.h) / 2; let s = '';
    for (let i = 0; i < 26; i++) { const a = Math.PI / 2 + 0.5 + (TAU - 1) * (i + 0.5) / 26, rr = R * (0.42 + 0.34 * ((i * 7) % 3) / 2); s += clump(GSP[(i * 3) % GSP.length], rr * Math.cos(a), rr * Math.sin(a), rng, o, R * 0.25); }
    return s;
  } },
  threesis: { top: 0.9, out: 0.2, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, r = M.rng, a = r() * 99, g = earth(M);
    M.part(0, 0, 0, R, R, (u, v) => Math.hypot(u, v) - R * (0.86 + 0.16 * vn2(u * 1.1 + a, v * 1.1)), (u, v) => 0.7 * (1 - (u * u + v * v) / (R * R)) + 0.1, g);
    for (let i = 0; i < 60; i++) { const t = r() * TAU, q = R * (0.88 + r() * 0.13), k = 0.03 + r() * 0.05; M.stone(q * Math.cos(t), q * Math.sin(t), k, k * 0.8, r() * 3, 0.02, SOIL, k * 0.8); }
  }, over(it, o, rng) {
    const R = Math.min(it.w, it.h) / 2, pl = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.047; pl.push([R * 0.38 * Math.cos(a), R * 0.38 * Math.sin(a), PLANT_BY_ID.phvu, R * 0.15]); }
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; pl.push([R * 0.66 * Math.cos(a), R * 0.66 * Math.sin(a), PLANT_BY_ID.cupe, R * 0.36]); }
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; pl.push([R * 0.18 * Math.cos(a), R * 0.18 * Math.sin(a), PLANT_BY_ID.zema, R * 0.27]); }
    return drawPlants(pl, rng, Object.assign({}, o, { season: '' }));
  } },
  container: { top: 2, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, clay = cast(M, '#B4704F', 1.3), a = M.rng() * 99, lime = (u, v) => { const m = clay(u, v), k = step01(0.55, 0.85, vn2(u * 1.7 + a, v * 1.7)) * 0.28; cr += (214 - cr) * k; cg += (196 - cg) * k; cb += (178 - cb) * k; return m; };
    M.disc(0, 0, R * 0.97, eased(1.4, 0.06), lime); M.ring(0, 0, R * 0.79, R, (u, v, d) => eased(1.95, R * 0.09)(u, v, d), lime); M.part(0, 0, 0, R * 0.8, R * 0.8, (u, v) => Math.hypot(u, v) - R * 0.79, level(1.62), earth(M), -1);
  }, over(it, o, rng) {
    const R = Math.min(it.w, it.h) / 2;
    return drawPlants([0, 1, 2, 3, 4, 5].map((i) => [R * 0.55 * Math.cos(i * 1.047 + 0.2), R * 0.55 * Math.sin(i * 1.047 + 0.2), POT[i % 2], R * 0.4]).concat([[0, 0, POT[2], R * 0.55]]), rng, Object.assign({}, o, { season: '' }));
  } },
  arbor: { top: 1, out: 0.2, under: (it, o) => (o.icon || SUN_MODE ? '' : `<rect x="${n(-it.w / 2 - 0.9)}" y="${n(-it.h / 2 + 0.8)}" width="${n(it.w)}" height="${n(it.h)}" rx="0.8" fill="#06120A" fill-opacity="0.27" filter="url(#ld-softw)"/>`), draw(M, it) {
    const w = it.w, h = it.h, wire = metal(M, '#A6ACAE', 0.5), k = Math.max(4, Math.round(h / 0.67)), m = Math.max(4, Math.round(w / 0.62));
    for (let i = 0; i <= k; i++) M.bar(-w / 2, -h / 2 + h * i / k, w / 2, -h / 2 + h * i / k, 0.028, 0.6, wire);
    for (let i = 0; i <= m; i++) { const x = Math.sin(((i / m) - 0.5) * Math.PI) * w / 2; M.bar(x, -h / 2, x, h / 2, 0.028, 0.63, wire); }
    for (const x of [-1, 1]) for (const y of [-1, 0, 1]) M.box(x * (w / 2 + 0.06), y * (h / 2 - 0.1), 0.2, 0.14, 0.02, eased(0.8, 0.02), paint(M, '#4E6B52', 0.3));
  }, over(it, o, rng) {
    const w = it.w, h = it.h, spots = []; let s = '';
    for (let y = -h / 2 + 0.5; y < h / 2; y += 0.85) for (const e of [-1, 1]) { spots.push([e * (w / 2 - 0.5 - rng() * 0.5), y + (rng() - 0.5) * 0.4, 0.7 + rng() * 0.3]); if (rng() < 0.55) spots.push([e * (w * 0.12 + rng() * w * 0.12), y, 0.55 + rng() * 0.25]); }
    s = leafMass(spots, '#4B8C38', rng, 0.92);
    for (let i = 0; i < 7; i++) s += squashFruit((rng() - 0.5) * w * 0.7, (rng() - 0.5) * h * 0.85, 0.3 + rng() * 0.08, ['#DDB377', '#D3BC72', '#93AE5C'][i % 3], rng() * TAU, rng, 0.55);
    return s;
  } },
  beehive: { top: 2.9, out: 0.35, draw(M, it) {   // painted boxes under a dented metal lid, a brick to hold it down, bees at the door
    const w = it.w, h = it.h, bh = h * 0.8, y0 = -h / 2, cy = y0 + bh / 2, r = M.rng, a = r() * 99, tin = metal(M, '#B9BEBE', 0.4, 1.3);
    for (const e of [-1, 1]) board(M, e * w * 0.3, 0.02, h, 0.26, 0.6, Math.PI / 2, GRAYWOOD);
    board(M, 0, y0 + h - 0.24, w - 0.24, 0.44, 0.85, 0, '#C6B79C');
    M.box(0, cy, w - 0.16, bh - 0.1, 0.03, eased(2, 0.03), paint(M, '#E9E4D6', 0.1, 1.4));
    M.box(0, y0 + h - 0.42, w * 0.62, 0.1, 0.02, level(0.95), paint(M, '#3A2C1E', 0));
    M.box(0, cy, w + 0.06, bh + 0.02, 0.05, (u, v, d) => 2.32 - (d > -0.05 ? (0.05 + d) * 1.4 : 0) + (vn2(u * 1.6 + a, v * 1.6) - 0.5) * 0.1, (u, v, d) => { tin(v, u); if (d > -0.09 && d < -0.06) { cr *= 0.86; cg *= 0.86; cb *= 0.86; } return 0; });
    M.box(w * 0.12, cy - 0.08, 0.66, 0.31, 0.03, eased(2.58, 0.03), rock(M, '#9C513D', 0.7), 0.35 + r() * 0.5);
    for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * w * 0.95, y = y0 + h - 0.42 + r() * 0.62, t = r() * 3; M.part(x, y, t, 0.055, 0.034, (u, v) => (Math.hypot(u / 0.052, v / 0.03) - 1) * 0.03, level(0.98), (u) => { const k = Math.sin(u * 110) > 0 ? 1 : 0.35; cr = 60 + 130 * k; cg = 42 + 92 * k; cb = 18 + 22 * k; return 0; }); }
  } },
  beehotel: { top: 1.6, hang: 3, draw(M, it) {   // a cedar box of hollow reeds under a little shingled roof
    const w = it.w, h = it.h, y0 = -h / 2, r = M.rng, cut = y0 + h * 0.58, q = clamp(w * 0.034, 0.045, 0.085);
    M.box(0, 0, w, h, 0.03, eased(0.9, 0.03), wood(M, CEDAR)); M.box(0, (cut + h / 2) / 2 - 0.03, w - 0.16, h / 2 - cut - 0.07, 0.02, level(0.92), paint(M, '#2E2016', 0));
    for (let y = cut + q, j = 0; y < h / 2 - 0.07 - q * 0.6; y += q * 1.78, j++) for (let x = -w / 2 + 0.09 + q * (j % 2 ? 2 : 1); x < w / 2 - 0.08 - q * 0.7; x += q * 2.02) { M.ring(x, y, q * 0.42, q * 0.96, eased(1 + r() * 0.05, 0.015), cast(M, ['#C7A673', '#B8955F', '#D3B684'][Math.floor(r() * 3)], 0.8)); }
    const rf = roofing(M, 'cedar', '#9A7350', (u, v) => [u, v * 0.9]); M.box(0, y0 + h * 0.27, w + 0.24, h * 0.66, 0.02, (u, v, d) => 1.5 - v * 0.4 - (d > -0.02 ? 0.02 : 0), rf);
  } },
  puddler: { top: 0.7, draw(M, it) {
    const R = Math.min(it.w, it.h) / 2, r = M.rng, a = r() * 99, clay = cast(M, '#B4704F', 1.2), sand = cast(M, '#D6C194', 0.8);
    M.disc(0, 0, R * 0.98, eased(0.1, 0.05), clay); M.ring(0, 0, R * 0.86, R, eased(0.62, R * 0.06), clay);
    const wet = (u, v) => Math.hypot(u - R * 0.1, v - R * 0.06) - R * (0.42 + 0.34 * (vn2(u * 1.9 / R + a, v * 1.9 / R) - 0.5));
    M.disc(0, 0, R * 0.87, (u, v) => { const d = wet(u, v); return 0.36 + (d > 0 ? 0.2 * Math.min(d, R * 0.3) : 0); }, (u, v) => { const m = sand(u, v), d = wet(u, v), k = 1 - 0.34 * step01(R * 0.2, 0, d); cr *= k; cg *= k; cb *= k * 1.02; const q = step01(0, R * 0.16, -d), t = 0.6 * q; cr += (112 - cr) * t; cg += (150 - cg) * t; cb += (158 - cb) * t; cs = 0.5 * q; return m * (1 - q); });
    for (const [x, y] of scatter(12, R * 0.66, R * 0.25, r, 0.1)) M.stone(x, y, R * (0.08 + r() * 0.07), R * (0.06 + r() * 0.05), r() * 3, 0.38, STONES[Math.floor(r() * STONES.length)], R * 0.06);
  } },
  hoophouse: { top: 5, px: 400000, draw(M, it) {   // rows of greens under a stretched plastic skin on steel hoops
    const w = it.w, h = it.h, R = w / 2, r = M.rng, k = Math.max(3, Math.round(h / 4)), a = r() * 99, g = earth(M, '#6B5745'), rows = Math.max(2, Math.round((w - 3) / 2.6)), crop = ['#6C9A4C', '#86AC58', '#5F8C58', '#93AE66', '#789A4A', '#648C46'].map(rgbOf), arch = (u) => 4.7 * Math.sqrt(Math.max(0, 1 - u * u / (R * R) * 0.98));
    for (const e of [-1, 1]) board(M, e * (R - 0.08), 0, h, 0.24, 1, Math.PI / 2, CEDAR);
    M.box(0, 0, w - 0.12, h, 0.04, (u) => arch(u), (u, v, d) => {
      const x = u / R, q = (u + R - 1.6) / (w - 3.2) * rows, i = clamp(Math.floor(q), 0, rows - 1), f = Math.abs(q - i - 0.5) * 2, p = Math.abs(((v / h + 0.5) * k + 0.5) % 1 - 0.5) * h / k;
      g(u, v);
      if (Math.abs(v) < h / 2 - 1.2) { const lf = vn(u * 2.4 + a, v * 2.4), l2 = vn(u * 6 + a, v * 6), t = step01(0.62, 0.42, f + (lf - 0.5) * 0.5) * 0.9, c = crop[i % 6], m = 0.8 + l2 * 0.4; cr += (c[0] * m - cr) * t; cg += (c[1] * m - cg) * t; cb += (c[2] * m - cb) * t; }
      const pull = vn(u * 0.35 + a, v * 1.1) - 0.5, film = clamp(0.5 + 0.32 * x * x + pull * 0.12, 0, 0.92);                          // the skin hides more where it is seen edge on
      cr += (234 - cr) * film; cg += (240 - cg) * film; cb += (236 - cb) * film; cs = 0.42;
      const hoop = step01(0.15, 0.06, p) * 0.85; cr += (158 - cr) * hoop; cg += (168 - cg) * hoop; cb += (168 - cb) * hoop;
      return -0.09 * Math.sin(Math.min(1, p / (h / k / 2)) * Math.PI / 2) + pull * 0.05 + hoop * 0.03;   // it sags a little between hoops
    });
    M.box(0, 0, 0.13, h, 0.05, level(4.76), metal(M, '#C9D0CF', 0.4));
    const wall = paint(M, '#DFE5E2', 0.3);
    for (const e of [-1, 1]) { M.box(0, e * (h / 2 - 0.08), w * 0.985, 0.2, 0.03, (u) => arch(u) + 0.06, wall); M.bar(e * (R - 0.42), -h / 2 + 0.3, e * (R - 0.42), h / 2 - 0.3, 0.13, 2.1, paint(M, '#EDF1EE', 0.3)); }   // rolled-up side curtains
    M.box(0, h / 2 + 0.03, Math.min(3.2, w * 0.4), 0.2, 0.02, eased(3.6, 0.03), wood(M, CEDAR));
  } },
  coldframe: { top: 1.9, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, k = Math.max(1, Math.round(w / 2.6)), t = 0.16, zt = (v) => 1.5 - v / h * 0.7, a = r() * 99, g = earth(M), q = Math.PI / 2;
    M.box(0, 0, w, h, 0.02, (u, v) => zt(v) - 0.1, wood(M, CEDAR));
    for (let i = 0; i < k; i++) {
      const sw = (w - 0.1) / k, x = -w / 2 + 0.05 + (i + 0.5) * sw, sh = h - 0.1, lift = i === 0 && k > 1 ? 0.03 : 0, tl = 0.1 + r() * 0.2;
      M.box(x, 0, sw - 0.04, sh, 0.02, (u, v, d) => zt(v) + 0.06 + lift, paint(M, '#E8E4DA', 0.15, 1.6));
      M.part(x, 0, 0, sw / 2 - 0.16, sh / 2 - 0.16, sdBox(sw / 2 - 0.16, sh / 2 - 0.16, 0.01), (u, v) => zt(v) + 0.02 + lift, (u, v, d) => {   // seedlings behind the glass, the sky on it
        g(u + i * 3, v); const row = (v + h) / 0.42, f = Math.abs(row % 1 - 0.5) * 2, cell = (u + 9) / 0.36, fx = Math.abs(cell % 1 - 0.5) * 2, p = 0.62 - Math.hypot(f, fx) * 0.62 + (vn(u * 7 + a, v * 7) - 0.5) * 0.5, k2 = step01(0.05, 0.22, p), c = [[104, 150, 66], [132, 168, 84], [86, 128, 74]][Math.floor(row) % 3], m = 0.7 + vn(u * 11 + a, v * 11) * 0.5;
        cr += (c[0] * m - cr) * k2; cg += (c[1] * m - cg) * k2; cb += (c[2] * m - cb) * k2;
        const s1 = step01(0.42, 0.6, vn((u + v * 0.8) * 0.85 + a + i * tl, 3.3)) * 0.22 + 0.17; cr += (214 - cr) * s1; cg += (230 - cg) * s1; cb += (234 - cb) * s1; cs = 0.45; return 0;
      }, -1);
      M.box(x, 0, 0.075, sh - 0.2, 0.01, (u, v) => zt(v) + 0.09 + lift, paint(M, '#E2DDD2', 0.1));
      M.box(x, h / 2 - 0.13, 0.36, 0.07, 0.03, level(zt(h / 2) + 0.2), metal(M, '#8E9496', 0.4));
    }
  } },
  potting: { top: 4.3, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, z = 3, y0 = -h / 2, clay = () => cast(M, tone('#B4704F', 0, (r() - 0.5) * 0.08), 1.2);
    boards(M, 0, 0.12, w, h - 0.24, z, 0.46, GRAYWOOD, false, 0.03, 0.16);
    board(M, 0, y0 + 0.36, w, 0.72, 4.1, 0, GRAYWOOD, 0.14); for (const e of [-1, 1]) board(M, e * (w / 2 - 0.1), y0 + 0.36, 0.78, 0.2, 4.14, Math.PI / 2, tone(GRAYWOOD, 0, -0.08));
    const pot = (x, y, q, zz, full) => { const c = clay(); M.ring(x, y, q * 0.76, q, eased(zz + q * 1.5, q * 0.1), c); M.part(x, y, 0, q, q, (u, v) => Math.hypot(u, v) - q * 0.77, level(zz + (full ? q * 1.25 : q * 0.3)), full ? earth(M) : cast(M, '#7A4A34'), -1); };
    for (let i = 0; i < 5; i++) pot(-w / 2 + 0.45 + i * 0.62, y0 + 0.36 + (r() - 0.5) * 0.06, 0.2 + (i % 2) * 0.06, 4.1, false);
    M.box(w * 0.24, 0.3, w * 0.34, h * 0.44, 0.05, eased(3.32, 0.04), metal(M, '#9BA1A2', 0.35)); M.basin(w * 0.24, 0.3, w * 0.34 - 0.14, h * 0.44 - 0.14, 0.04, 3.16, 3.32, earth(M));
    for (const [x, y] of POTS(it)) pot(x, y, h * 0.15, z, true);
    M.bar(w * 0.24 - 0.1, 0.24, w * 0.24 + 0.4, 0.05, 0.05, 3.4, wood(M, '#B98F5C')); M.part(w * 0.24 - 0.34, 0.33, -0.36, 0.27, 0.12, (u, v) => (Math.hypot(u / 0.26, v / 0.11) - 1) * 0.11, (u, v) => 3.3 + v * v * 2, metal(M, '#A9AFB1', 0.55));
  }, over: (it, o, rng) => drawPlants(POTS(it).map(([x, y], i) => [x, y, GSP[(i * 4 + 1) % GSP.length], it.h * 0.17]), rng, o) },
  compost: { top: 3.2, draw(M, it) {
    const w = it.w, h = it.h, r = M.rng, bw = w / 3, q = Math.PI / 2, t = 0.14;
    const fill = (i, z, mat, bulge) => M.box(-w / 2 + (i + 0.5) * bw, 0, bw - 0.1, h - 0.2, 0.04, (u, v) => z + bulge * (1 - Math.pow(Math.abs(u / bw * 2), 3)) * (1 - Math.pow(Math.abs(v / h * 2), 3)), mat);
    fill(0, 1.9, scraps(M), 0.5); fill(1, 1.3, loose(M, '#6A4F35', 0.16, 0.12), 0.45); fill(2, 0.8, earth(M, '#46352A'), 0.4);
    for (let i = 0; i < 70; i++) { const b = i % 3 ? 0 : 1, x = -w / 2 + (b + 0.5) * bw + (r() - 0.5) * (bw - 0.5), y = (r() - 0.5) * (h - 0.6), a = r() * 3, L = 0.07 + r() * 0.11, col = b ? ['#8C6A48', '#B59A68', '#54402D'][i % 3] : ['#86A04E', '#C7A766', '#6B8A3E', '#D0B87C', '#A8613C', '#9CB163'][i % 6]; if (i % 4 === 0) M.bar(x - L * Math.cos(a), y - L * Math.sin(a), x + L * Math.cos(a), y + L * Math.sin(a), 0.018, (b ? 1.6 : 2.3), cast(M, col)); else M.part(x, y, a, L, L * 0.55, (u, v) => (Math.hypot(u / L, v / (L * 0.5)) - 1) * L * 0.5, (u, v, d) => (b ? 1.72 : 2.4) + v * 0.3, cast(M, col, 1.2)); }
    for (let i = 0; i <= 3; i++) { const x = clamp(-w / 2 + i * bw, -w / 2 + t / 2, w / 2 - t / 2); board(M, x, 0, h, t, 2.9, q, GRAYWOOD, 0.14); for (const e of [-1, 1]) M.box(x, e * (h / 2 - 0.16), 0.3, 0.3, 0.02, eased(3.1, 0.02), wood(M, tone(GRAYWOOD, 0, -0.05))); }
    board(M, 0, -h / 2 + t / 2, w, t, 2.95, 0, GRAYWOOD, 0.14);
    for (let i = 0; i < 3; i++) board(M, -w / 2 + (i + 0.5) * bw, h / 2 - t / 2 - 0.02, bw - 0.34, t, [2.2, 1.7, 1.2][i], 0, tone(GRAYWOOD, 0, 0.02), 0.16);
  } },
  rainbarrel: { top: 3.3, out: 0.3, draw(M, it) {   // an oak barrel with steel hoops and a screened inlet
    const R = Math.min(it.w, it.h) / 2, r = M.rng, k = 22, st = Array.from({ length: k }, () => wood(M, '#8A6748', 0.14)), hoop = metal(M, '#7E8486', 0.4);
    M.bar(0, R * 0.92, 0, R * 1.14, R * 0.055, 0.8, metal(M, '#B08F4A', 0.6)); M.box(0, R * 1.08, R * 0.26, R * 0.07, 0.02, eased(1, 0.02), metal(M, '#B08F4A', 0.6));
    M.disc(0, 0, R * 0.99, (u, v, d) => 2.3 + d * 0.5, (u, v) => { const q = Math.atan2(v, u) / TAU * k + 40; return st[Math.floor(q) % k](Math.hypot(u, v), (q % 1) * 0.3); });
    M.ring(0, 0, R * 0.885, R * 0.935, level(2.9), hoop);
    M.ring(0, 0, R * 0.76, R * 0.885, eased(3.05, 0.03), (u, v) => { const q = Math.atan2(v, u) / TAU * k + 40, f = Math.min(q % 1, 1 - q % 1) * TAU / k * R, m = st[Math.floor(q) % k](Math.hypot(u, v), (q % 1) * 0.3); return m - (f < 0.012 ? 0.05 : 0); });
    const m = 6, s = R * 1.53 / m;
    for (let i = 0; i < m; i++) { const y = -R * 0.765 + (i + 0.5) * s, mat = wood(M, '#97714E', 0.12), hw = s / 2 - 0.008; M.part(0, y, 0, R * 0.77, hw, (u, v) => Math.max(Math.abs(v) - hw, Math.hypot(u, v + y) - R * 0.76), eased(2.86, 0.015), mat); }
    const gx = -R * 0.2, gy = -R * 0.2, g = R * 0.3; M.ring(gx, gy, g, g + 0.06, eased(2.98, 0.02), hoop); M.disc(gx, gy, g, level(2.92), (u, v) => { const x = Math.abs((u * 14 + 40) % 1 - 0.5) * 2, y = Math.abs((v * 14 + 40) % 1 - 0.5) * 2, w = Math.max(x, y) > 0.72 ? 1 : 0.32; cr = 122 * w; cg = 128 * w; cb = 128 * w; return 0; });
  } },
  spigot: { top: 2.6, draw(M, it) {   // a frost-proof yard hydrant on a small slab
    const R = Math.min(it.w, it.h) / 2, a = M.rng() * 99, con = cast(M, '#BDB8AC', 1.1), iron = paint(M, '#4C6B57', 0.35);
    M.box(0, 0, 2 * R, 2 * R, R * 0.08, eased(0.25, 0.03), (u, v, d) => { const m = con(u, v), q = Math.hypot(u, v - R * 0.62) - R * 0.36 - (vn(u * 4 + a, v * 4) - 0.5) * R * 0.3, k = 1 - 0.3 * step01(0.08, -0.05, q); cr *= k; cg *= k; cb *= k * 1.03; cs = q < 0 ? 0.3 : 0; return m; });
    M.disc(0, 0, R * 0.17, eased(2, 0.05), iron); M.bar(0, 0, 0, R * 0.42, R * 0.085, 1.75, iron); M.bar(0, R * 0.42, 0, R * 0.56, R * 0.1, 1.6, metal(M, '#B8964E', 0.7));
    M.bar(0, R * 0.08, R * 0.1, -R * 0.62, R * 0.05, 2.3, iron, 2.5); M.disc(R * 0.1, -R * 0.62, R * 0.09, eased(2.62, 0.04), paint(M, '#A5452F', 0.4));
  } },
  classroom: { top: 2.7, px: 330000, under(it, o) { const w = it.w, h = it.h, k = 0.5523, X = w / 2, Y = h / 2, d = `M${n(X)},0C${n(X)},${n(Y * k)} ${n(X * k)},${n(Y)} 0,${n(Y)}C${n(-X * k)},${n(Y)} ${n(-X)},${n(Y * k)} ${n(-X)},0C${n(-X)},${n(-Y * k)} ${n(-X * k)},${n(-Y)} 0,${n(-Y)}C${n(X * k)},${n(-Y)} ${n(X)},${n(-Y * k)} ${n(X)},0Z`; return P(d, finishFill('gravel', o), '#8E8676', 0.08) + unrepeat('gravel', d, [-X, -Y, X, Y], o, it.id); }, draw(M, it) {
    const w = it.w, h = it.h, R = Math.min(w, h * 1.1) / 2, cy = -h / 2 + 2.2, r = M.rng, rows = [R * 0.42, R * 0.62, R * 0.82].filter((q) => cy + q < h / 2 - 0.4);
    for (const q of rows) { const k = Math.max(3, Math.round(2.1 * q / 4.2)), da = 2.1 / k; for (let i = 0; i < k; i++) { const a = -1.05 + (i + 0.5) * da, x = q * Math.sin(a), y = cy + q * Math.cos(a), L = q * da - 0.42, c = Math.cos(a), s = Math.sin(a); for (const e of [-1, 1]) M.disc(x + e * (L / 2 - 0.55) * c, y - e * (L / 2 - 0.55) * s, 0.5, eased(1.05, 0.05), logEnd(M)); for (const e of [-1, 1]) board(M, x + e * 0.29 * s, y + e * 0.29 * c, L, 0.54, 1.45, -a, CEDAR); } }
    const T0 = 2.55; for (const e of [-1, 1]) board(M, e * 2, cy, 1.9, 0.3, 2.3, Math.PI / 2, tone(TEAK, 0, -0.1)); boards(M, 0, cy, 5, 2, T0, 0.4, TEAK, false, 0.02);
    M.box(1.35, cy + 0.12, 1.15, 0.86, 0.02, eased(T0 + 0.08, 0.02), wood(M, '#8C6A48'), -0.12); M.box(1.35, cy + 0.16, 0.92, 0.7, 0.01, level(T0 + 0.1), (u, v) => { const ln = Math.abs((v + 0.35) * 9 % 1 - 0.5) < 0.16 && Math.abs(u) < 0.36 && v > -0.2 ? 0.72 : 1; cr = 240 * ln; cg = 236 * ln; cb = 226 * ln; return 0; }, -0.12);
    for (const [x, y, q] of [[-1.55, 0.05, 0.4], [-0.65, -0.35, 0.28]]) { const c = cast(M, '#B4704F', 1.2); M.ring(x, cy + y, q * 0.77, q, eased(T0 + 0.7, 0.05), c); M.part(x, cy + y, 0, q, q, (u, v) => Math.hypot(u, v) - q * 0.78, level(T0 + 0.55), earth(M), -1); }
    M.box(0.2, cy + 0.42, 0.7, 0.42, 0.03, eased(T0 + 0.16, 0.02), paint(M, '#3B4043', 0.2), 0.2);
  }, over(it, o, rng) { const cy = -it.h / 2 + 2.2; return drawPlants([[-1.55, cy + 0.05, GSP[7], 0.46], [-0.65, cy - 0.35, GSP[3], 0.32]], rng, Object.assign({}, o, { season: '' })); } },
  sign: { top: 3.2, draw(M, it) {   // a low, tilted panel on two steel posts
    const w = it.w, h = it.h, tilt = (v) => 2.85 - v / h * 0.75, frame = paint(M, '#4A443C', 0.35), a = M.rng() * 99;
    for (const e of [-1, 1]) M.box(e * (w / 2 - 0.45), h * 0.1, 0.24, 0.24, 0.02, level(2), frame);
    M.box(0, 0, w, h, 0.05, (u, v, d) => tilt(v) + 0.04 - (d > -0.03 ? (0.03 + d) : 0), frame);
    const iw = w - 0.22, ih = h - 0.22;
    M.part(0, 0, 0, iw / 2, ih / 2, sdBox(iw / 2, ih / 2, 0.01), (u, v) => tilt(v), (u, v) => {
      const x = u / iw + 0.5, y = v / ih + 0.5; let R = 238, G = 233, B = 216;
      if (y < 0.2) { R = 52; G = 88; B = 62; if (y > 0.075 && y < 0.135 && x > 0.05 && x < 0.44) { R = 232; G = 226; B = 206; } }
      else if (x < 0.4) { const px = (x - 0.03) / 0.35, py = (y - 0.27) / 0.66; if (px > 0 && px < 1 && py > 0 && py < 1) { const nz = vn(u * 7 + a, v * 7), hill = 0.52 + 0.1 * Math.sin(px * 6 + a); if (py < hill) { R = 176 + 34 * py; G = 204 + 16 * py; B = 212; } else { R = 96 + nz * 50; G = 134 + nz * 40; B = 66 + nz * 24; } if (py > 0.3 && Math.hypot((px - 0.62) * 1.3, (py - 0.42)) < 0.2 + nz * 0.08) { R = 66 + nz * 52; G = 106 + nz * 44; B = 52; } } }
      else { const l = (y - 0.29) / 0.105, i = Math.floor(l), f = l - i, end = 0.95 - hash2(i + 7, 3) * 0.18; if (i >= 0 && i < 6 && f > 0.28 && f < 0.62 && x > 0.45 && x < end) { const k = 0.6 + 0.2 * step01(0.3, 0.7, vn(u * 26, i * 5)); R *= k * 0.72; G *= k * 0.72; B *= k * 0.72; } }
      cr = R; cg = G; cb = B; cs = 0.3; return 0;
    }, -1);
  } },
  marker: { top: 1.1, draw(M, it) {   // a slice of log with an enamel plate
    const R = Math.min(it.w, it.h) / 2, a = M.rng() * 99;
    M.part(0, 0, 0, R, R, (u, v) => Math.hypot(u, v) - R * (0.965 + 0.05 * (vn2(u * 1.6 / R + 9, v * 1.6 / R + a) - 0.5) * 1.6), eased(0.95, 0.06), logEnd(M, R));
    M.disc(0, 0, R * 0.7, eased(1.04, 0.03), paint(M, '#2C5A40', 0.42)); M.ring(0, 0, R * 0.61, R * 0.645, level(1.05), paint(M, '#D9C78E', 0.3));
    for (const e of [-1, 1]) M.disc(e * R * 0.52, 0, R * 0.045, eased(1.07, 0.02), metal(M, '#C9BE9A', 0.6));
  }, over(it, o) { const R = Math.min(it.w, it.h) / 2, num = String(it.num || 1).slice(0, 2); return o.icon ? '' : GTEXT(o, esc(num), R * (num.length > 1 ? 0.78 : 0.95), '#F5EED8'); } },

  veg: { top: 1.1, px: 260000, draw(M, it) {   // a timber-framed bed with the soil drawn up into low rows
    const w = it.w, h = it.h, t = 0.46, q = Math.PI / 2, r = M.rng, rows = vegRows(it), gap = (h - 1) / rows;
    M.box(0, 0, w - t, h - t, 0.02, (u, v) => 0.55 + 0.1 * Math.cos(((v + h / 2 - 0.5) / gap - 0.5) * TAU), earth(M));
    const run = (x, y, L, rot) => { const k = Math.max(1, Math.round(L / 9)), s = L / k; for (let i = 0; i < k; i++) { const m = -L / 2 + (i + 0.5) * s; board(M, x + (rot ? 0 : m), y + (rot ? m : 0), s - 0.02, t, 0.95 + r() * 0.02, rot, CEDAR); } };
    for (const e of [-1, 1]) { run(0, e * (h / 2 - t / 2), w, 0); run(e * (w / 2 - t / 2), 0, h - 2 * t - 0.02, q); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { M.box(x * (w / 2 - t - 0.16), y * (h / 2 - t - 0.16), 0.3, 0.3, 0.02, eased(1.02, 0.02), wood(M, tone(CEDAR, 0, -0.05))); for (const e of [0.12, 0.34]) M.disc(x * (w / 2 - e), y * (h / 2 - 0.23), 0.028, level(0.98), metal(M, '#7E8486', 0.4)); }
  }, over(it, o, rng) {
    const w = it.w, h = it.h, rows = vegRows(it), gap = (h - 1) / rows, list = [];
    for (let k = 0; k < rows; k++) for (let x = -w / 2 + 1.1; x < w / 2 - 0.7; x += 1.1) list.push([x + (rng() - 0.5) * 0.12, -h / 2 + 0.5 + gap * (k + 0.5) + (rng() - 0.5) * 0.1, VEG_ROWS[k % VEG_ROWS.length], Math.min(0.62, gap * 0.5) * (0.86 + rng() * 0.24)]);
    return drawPlants(list, rng, Object.assign({}, o, { season: '' }));
  } },
  poolShape: { top: 2.2, out: 1.35, px: 420000, draw(M, it) { freePool(M, it.pts, 0, 1.24); } },

  /* ---- sheds, steps, bird bath, firewood */
  shed: { top: 6.4, out: 0.2, px: 330000, draw(M, it) {
    const w = it.w, h = it.h, st = SHED_STYLES[it.style] ? it.style : 'gable', r = M.rng, dw = Math.min(w * 0.6, st === 'green' ? 3 : 5), kind = SHED_ROOFS[it.roof] ? it.roof : 'shingle', metalR = kind === 'green' || kind === 'red' || kind === 'gray', fam = metalR ? 'metal' : kind, X = w / 2, Y = h / 2;
    if (st === 'green') M.box(0, Y + 0.55, dw, 1.5, 0.03, eased(0.2, 0.03), cast(M, '#BDB8AC')); else boards(M, 0, Y + 0.55, dw, 1.5, 0.42, 0.42, GRAYWOOD, false, 0.03, 0.14);
    if (st === 'green') {
      const g = earth(M, '#6B655C'), a = r() * 99, bars = Math.max(2, Math.round(h / 2)), slope = (u) => 5.8 - Math.abs(u) / X * 1.9;
      M.box(0, 0, w, h, 0.03, slope, (u, v, d) => {   // benches of pots under glass
        g(u, v); const e = Math.abs(u) / X, bench = e > 0.34 && Math.abs(v) < Y - 0.6;
        if (bench) { const x = u / 0.8 + 20, y = v / 0.8 + 20, fx = x % 1 - 0.5, fy = y % 1 - 0.5, id = hash2(Math.floor(x) + 31, Math.floor(y)), q = 0.46 + id * 0.14 - Math.hypot(fx, fy) + (vn(u * 6 + a, v * 6) - 0.5) * 0.24, k = step01(0, 0.1, q), c = [[96, 142, 62], [122, 158, 80], [82, 122, 72], [150, 168, 92]][Math.floor(id * 4)], m = 0.66 + vn(u * 9 + a, v * 9) * 0.6; cr = 126; cg = 112; cb = 94; cr += (c[0] * m - cr) * k; cg += (c[1] * m - cg) * k; cb += (c[2] * m - cb) * k; }
        const sk = 0.36 + 0.2 * step01(0.45, 0.62, vn((v + u * 0.7) * 0.5 + a, u > 0 ? 2.2 : 8.8)) + (u > 0 ? 0.05 : 0); cr += (206 - cr) * sk; cg += (226 - cg) * sk; cb += (228 - cb) * sk; cs = 0.4; return 0;
      });
      const wh = paint(M, '#EEF0EC', 0.25, 0.7), q = Math.PI / 2;
      for (const e of [-1, 1]) { for (let i = 0; i <= bars; i++) { const y = clamp(-Y + h * i / bars, -Y + 0.07, Y - 0.07); M.bar(0, y, e * X, y, 0.055, 5.84, wh, 3.94); } M.bar(e * X / 2, -Y, e * X / 2, Y, 0.045, 4.9, wh); M.box(e * (X - 0.06), 0, 0.18, h, 0.03, eased(4.1, 0.03), wh); }
      M.box(0, 0, 0.26, h, 0.03, eased(5.95, 0.05), wh); M.part(X * 0.5, -h * 0.18, 0, X * 0.42, h / bars * 0.46, sdBox(X * 0.42, h / bars * 0.46, 0.02), (u) => 5.05 - u * 0.12, (u, v, d) => { const e = d > -0.1 || Math.abs(v) < 0.05, k = 0.86 + 0.2 * vn((v + u * 0.6) * 1.1 + a, 5.5); cr = e ? 226 : 150 * k; cg = e ? 229 : 178 * k; cb = e ? 224 : 176 * k; cs = 0.3; return e ? 0.05 : 0; });   // an open roof vent
      return;
    }
    const col = { shingle: '#7F776C', cedar: '#A07850', green: '#4B7259', red: '#8E4A3A', gray: '#A3A8A9' }[kind], over = 0.02;
    const zAt = st === 'lean' ? (u) => 4.2 + (u / X + 1) * 0.9 : st === 'barn' ? (u) => { const q = Math.abs(u) / X; return q > 0.54 ? 5.2 - (q - 0.54) / 0.46 * 1.75 : 5.95 - q / 0.54 * 0.75; } : (u) => 6 - Math.abs(u) / X * 2;
    M.box(0, 0, w, h, 0.03, (u, v, d) => zAt(u) - (d > -0.06 ? 0.07 : 0), (() => { const L = roofing(M, fam, col, (u, v) => [v, -u * 1.1]), Rr = roofing(M, fam, col, (u, v) => [v, u * 1.1]), trim = paint(M, '#D9D3C4', 0.1); return (u, v, d) => { if (d > -0.055) return trim(u, v); return st === 'lean' || u < 0 ? L(u, v, d) : Rr(u, v, d); }; })());
    const cap = metalR ? metal(M, tone(col, 0, 0.04), 0.4) : cast(M, tone(col, 0, -0.02), 1.4), rc = (x, z, wd) => { const k = metalR ? 1 : Math.round(h / 0.75); for (let i = 0; i < k; i++) { const m = cap; M.box(x, -Y + (i + 0.5) * h / k, wd, h / k + (metalR ? 0 : 0.03), 0.02, (u, v) => z - Math.abs(u) * 0.5 - (metalR ? 0 : v * 0.05), (u, v, d) => { m(v, u + i * 3); const t = 0.92 + 0.16 * hash2(i, 77); cr *= t; cg *= t; cb *= t; return 0; }); } };
    if (st === 'lean') rc(X - 0.16, zAt(X) + 0.1, 0.3); else rc(0, zAt(0) + 0.1, 0.62);
    if (st === 'barn') for (const e of [-1, 1]) M.box(e * X * 0.54, 0, 0.14, h, 0.02, level(5.24), cap);
  } },
  stairs: { top: 3.6, draw(M, it) {
    const w = it.w, h = it.h, k = stairSteps(it), t = h / k, st = STAIR_STYLES[it.style] ? it.style : 'stone', r = M.rng, x0 = -w / 2, y0 = -h / 2, rise = Math.min(0.5, 3.4 / k);
    for (let i = 0; i < k; i++) {
      const y = y0 + (i + 0.5) * t, z = (k - i) * rise, over = i < k - 1 ? 0.05 : 0, d0 = t + over;                             // each tread laps a little over the riser below
      if (st === 'stone') { let x = x0; const m = Math.max(1, Math.round(w / (2 + r() * 1.4))); for (let j = 0; j < m; j++) { const e = j === m - 1 ? w / 2 : x0 + w * (j + 1) / m + (r() - 0.5) * 0.7, mat = rock(M, ['#C2B49A', '#B5A78D', '#CBBFA8', '#A99C85'][Math.floor(r() * 4)], 0.95), a = r() * 99, ww = e - x; M.part((x + e) / 2, y + over / 2, 0, ww / 2, d0 / 2, (u, v) => sdBox(ww / 2 - 0.012, d0 / 2, 0.05)(u, v) + (vn(u * 2.4 + a, v * 2.4) - 0.5) * 0.05, eased(z + (r() - 0.5) * 0.02, 0.06), mat); x = e; } }
      else if (st === 'concrete') { const mat = cast(M, '#C6C1B6', 1.1), a = r() * 99; M.box(0, y + over / 2, w, d0, 0.02, eased(z, 0.045), (u, v, d) => { const m = mat(u, v), b = vn(u * 0.9 + a, v * 70) - 0.5; if (v > d0 / 2 - 0.2 && v < d0 / 2 - 0.18) { cr *= 0.88; cg *= 0.88; cb *= 0.88; } return m + b * 0.006; }); }
      else if (st === 'brick') { M.box(0, y + over / 2, w, d0, 0.01, level(z - 0.03), cast(M, '#B7AA9A')); const m = Math.max(3, Math.round(w / 0.335)), bw = w / m, row = (yy, hh) => { for (let j = 0; j < m; j++) M.box(x0 + (j + 0.5) * bw, yy, bw - 0.035, hh - 0.035, 0.015, eased(z + (r() - 0.5) * 0.012, 0.025), rock(M, ['#A4533F', '#964735', '#B06049', '#8A4334'][Math.floor(r() * 4)], 0.75)); }; const f = Math.min(0.66, t * 0.58); row(y + d0 / 2 + over / 2 - f / 2, f); const m2 = Math.max(2, Math.round(w / 0.67)), b2 = w / m2, rest = d0 - f; if (rest > 0.1) for (let j = 0; j < m2; j++) M.box(x0 + (j + 0.5) * b2, y - d0 / 2 + over / 2 + rest / 2, b2 - 0.035, rest - 0.035, 0.015, eased(z + (r() - 0.5) * 0.012, 0.025), rock(M, ['#A4533F', '#964735', '#B06049', '#8A4334'][Math.floor(r() * 4)], 0.75)); }
      else if (st === 'wood') { const m = Math.max(2, Math.round(d0 / 0.46)); for (let j = 0; j < m; j++) board(M, 0, y - d0 / 2 + over / 2 + (j + 0.5) * d0 / m, w, d0 / m - 0.03, z + (r() - 0.5) * 0.008, 0, CEDAR, 0.13); for (const e of [-1, 1]) for (let j = 0; j < m; j++) M.disc(e * (w / 2 - 0.16), y - d0 / 2 + (j + 0.5) * d0 / m, 0.022, level(z + 0.005), paint(M, '#4B3F34', 0)); }
      else { const g = loose(M, '#B5A98F', 0.09, 0.05), f = Math.min(0.46, t * 0.42); M.box(0, y + over / 2, w, d0, 0.01, level(z - 0.07), g); for (let j = 0, m = Math.round(w * t * 5); j < m; j++) M.stone(x0 + 0.12 + r() * (w - 0.24), y - t / 2 + 0.08 + r() * Math.max(0.05, t - f - 0.14), 0.05 + r() * 0.05, 0.04 + r() * 0.03, r() * 3, z - 0.06, ['#B9AE98', '#A2988A', '#CDC3AE', '#8F8779'][j % 4], 0.05); board(M, 0, y + d0 / 2 + over / 2 - f / 2, w, f, z, 0, '#8A6D50', 0.12); for (const e of [-0.36, 0.36]) M.disc(w * e, y + d0 / 2 + over / 2 - f / 2, 0.045, level(z + 0.01), paint(M, '#4A443E', 0.1)); }
    }
  } },
  birdbath: { top: 2.7, draw(M, it) {   // cast stone: a fluted rim, shallow water, a few pebbles to stand on
    const R = Math.min(it.w, it.h) / 2, r = M.rng, a = r() * 99, st = cast(M, '#C4BBA8', 1.2), age = (u, v, d) => { const m = st(u, v), k = step01(0.5, 0.8, vn2(u * 2.1 + a, v * 2.1)) * 0.2; cr += (120 - cr) * k; cg += (128 - cg) * k; cb += (98 - cb) * k; return m; };
    M.part(0, 0, 0, R, R, (u, v) => Math.hypot(u, v) - R * (0.975 + 0.02 * Math.cos(Math.atan2(v, u) * 16)), eased(2.5, R * 0.09), age);
    M.part(0, 0, 0, R, R, (u, v) => Math.hypot(u, v) - R * 0.8, (u, v) => 2.26 + 0.1 * (u * u + v * v) / (R * R), (u, v, d) => { age(u, v, d); const q = step01(0, R * 0.55, -d), w = 0.5 + 0.34 * q, sky = step01(0.46, 0.66, vn((u - v) * 0.9 / R + a, 4)) * 0.16; cr += (92 - cr) * w; cg += (132 - cg) * w; cb += (138 - cb) * w; cr += (226 - cr) * sky; cg += (236 - cg) * sky; cb += (238 - cb) * sky; cs = 0.65; return (vn(u * 4 / R + a, v * 4 / R) - 0.5) * 0.02; }, -1);
    for (let i = 0; i < 6; i++) { const t = 2 + i * 0.32, d = R * (0.42 + (i % 2) * 0.16); M.stone(d * Math.cos(t), d * Math.sin(t), R * (0.08 + r() * 0.05), R * (0.06 + r() * 0.04), r() * 3, 2.3, STONES[Math.floor(r() * STONES.length)], R * 0.06); }
  } },
  wood: { top: 3.8, draw(M, it) {   // split firewood stacked between two end frames, seen from above
    const w = it.w, h = it.h, r = M.rng, rows = Math.max(1, Math.round(h / 1.45)), D = h / rows, q = Math.PI / 2;
    M.box(0, 0, w - 0.3, h - 0.1, 0.04, level(2.3), paint(M, '#2A2019', 0));
    const log = (x, y, L, hw, z) => {
      const round = r() < 0.26, bark = rock(M, ['#5E4936', '#6B5440', '#54432F'][Math.floor(r() * 3)], 1.5), cut = wood(M, ['#CBA473', '#D6B383', '#BD935F', '#C99B69'][Math.floor(r() * 4)], 0.1), sk = (r() - 0.5) * 1.1, rot = q + (r() - 0.5) * 0.09, a = r() * 99;
      M.part(x, y, rot, L / 2, hw, (u, v) => sdBox(L / 2, hw, 0.05)(u, v) + (vn(u * 2 + a, v * 3) - 0.5) * 0.06, round ? (u, v) => z + Math.sqrt(Math.max(0, hw * hw - v * v)) : (u, v) => z + hw * 0.95 * (1 - Math.abs(v / hw - sk) / (1 + Math.abs(sk))), round ? (u, v, d) => (d > -0.07 && Math.abs(u) > L / 2 - 0.08 ? cut(u, v) : bark(u * 0.5, v * 1.6)) : (u, v, d) => (v / hw < sk - 0.62 || (sk < -0.2 && v / hw > 0.8) ? bark(u * 0.5, v * 1.6) : cut(u, v)));
    };
    for (let j = 0; j < rows; j++) for (const layer of [0, 1]) { const y = -h / 2 + (j + 0.5) * D; let x = -w / 2 + 0.3 + r() * 0.1; while (x < w / 2 - 0.42) { const hw = 0.15 + r() * 0.11; if (!(layer && r() < 0.16)) log(x + hw, y + (r() - 0.5) * 0.14, D - 0.1 - r() * 0.12, hw, 2.6 + layer * 0.42 + r() * 0.12); x += hw * 2 + 0.01; } }
    for (const e of [-1, 1]) { board(M, e * (w / 2 - 0.1), 0, h, 0.2, 3.7, q, '#8A6D50'); for (const f of [-1, 1]) M.box(e * (w / 2 - 0.1), f * (h / 2 - 0.12), 0.26, 0.26, 0.02, eased(3.78, 0.02), wood(M, '#7E6248')); }
  } },
  /* ---- low-voltage lights (the ones that are aimed shine toward -y) and the irrigation boxes */
  plight: { top: 1.7, draw(M, it) {   // a spun bronze hat on a stem, its light spilling out below
    const R = Math.min(it.w, it.h) / 2, h = R * 0.8, hat = metal(M, '#7A5F44', 0.6, 0.5);
    M.part(0, 0, 0, R, R, (u, v) => Math.hypot(u, v) - R, () => 0, (u, v) => { const q = Math.hypot(u, v) / R; lampLight(0.35); ck = 0.8 * step01(1, 0.72, q); return 0; }, 1);
    M.disc(0, 0, h, (u, v, d) => 1.28 + 0.34 * Math.min(1, -d / h) - (d > -0.03 ? 0.04 : 0), (u, v, d) => { hat(u, v); return 0.007 * Math.cos(d / R * 34); });
    M.disc(0, 0, h * 0.24, eased(1.66, 0.04), hat); M.disc(0, 0, h * 0.09, eased(1.72, 0.03), metal(M, '#A98A5E', 0.7, 0.4));
  } },
  spot: { top: 1.3, draw(M, it) { spotLamp(M, Math.min(it.w, it.h) / 2); } },
  flood: { top: 1.2, draw(M, it) {   // a wide head with cooling fins behind and glass in front
    const w = it.w, h = it.h, br = metal(M, '#54483C', 0.45, 0.5);
    M.disc(0, h * 0.36, h * 0.12, eased(0.4, 0.05), br); M.bar(0, h * 0.36, 0, h * 0.1, h * 0.07, 0.5, br, 0.7);
    M.box(0, h * 0.02, w * 0.9, h * 0.5, 0.07, eased(0.86, 0.05), br);
    for (let i = 0; i < 9; i++) M.box((i - 4) * w * 0.098, h * 0.14, w * 0.03, h * 0.3, 0.01, eased(0.98, 0.012), br);
    M.box(0, -h * 0.2, w * 0.94, h * 0.34, 0.06, eased(0.94, 0.04), br);
    M.part(0, -h * 0.22, 0, w * 0.4, h * 0.12, sdBox(w * 0.4, h * 0.12, 0.03), () => 0.88, (u, v) => { lampLight(clamp(Math.abs(v) / (h * 0.12), 0, 1) * 0.6); return 0; }, -1);
  } },
  well: { top: 0.3, draw(M, it) {   // set flush with the ground: a composite collar, a bronze ring, glass under louvers
    const R = Math.min(it.w, it.h) / 2, br = metal(M, '#6E5941', 0.55, 0.5);
    M.disc(0, 0, R, eased(0.1, 0.04), cast(M, '#8F8B82', 0.8)); M.ring(0, 0, R * 0.64, R * 0.86, eased(0.16, 0.03), br);
    M.part(0, 0, 0, R * 0.64, R * 0.64, (u, v) => Math.hypot(u, v) - R * 0.64, () => 0.06, (u, v) => { lampLight(clamp(Math.hypot(u, v) / (R * 0.64), 0, 1) * 0.8); return 0; }, -1);
    for (let i = -1; i <= 1; i++) { const y = i * R * 0.31, x = Math.sqrt(R * R * 0.42 - y * y); M.box(0, y, x * 2, R * 0.07, 0.01, eased(0.14, 0.015), br); }
    for (let i = 0; i < 3; i++) { const a = 0.5 + i * TAU / 3; M.disc(R * 0.75 * Math.cos(a), R * 0.75 * Math.sin(a), R * 0.055, level(0.17), paint(M, '#2F2720', 0.2)); }
  } },
  steplight: { top: 0.7, draw(M, it) {   // a hooded face plate with a lit slot
    const w = it.w, h = it.h, br = metal(M, '#5C4C3C', 0.5, 0.6);
    M.box(0, 0, w, h, 0.05, eased(0.42, 0.035), br);
    M.part(0, h * 0.14, 0, w * 0.4, h * 0.2, sdBox(w * 0.4, h * 0.2, 0.03), () => 0.3, (u, v) => { lampLight(clamp((v + h * 0.2) / (h * 0.4), 0, 1) * 0.8); return 0; }, -1);
    M.box(0, -h * 0.16, w * 0.88, h * 0.2, 0.04, eased(0.62, 0.05), br);
    for (const e of [-1, 1]) M.disc(e * w * 0.44, h * 0.36, 0.022, level(0.44), paint(M, '#2A221B', 0.2));
  } },
  xfmr: { top: 1.2, draw(M, it) {   // a stainless box with a hinged lid, vents and a conduit
    const w = it.w, h = it.h, st = metal(M, '#AEB4B6', 0.6), dk = paint(M, '#4A4F52', 0.1);
    M.bar(-w * 0.2, h * 0.4, -w * 0.2, h * 0.5, 0.07, 0.4, paint(M, '#6D7275', 0.2)); M.bar(w * 0.2, h * 0.4, w * 0.2, h * 0.5, 0.05, 0.4, paint(M, '#34383A', 0.1));
    M.box(0, 0, w, h * 0.9, 0.05, eased(0.95, 0.04), st); M.box(0, -h * 0.03, w - 0.1, h * 0.74, 0.04, eased(1.04, 0.03), metal(M, '#BCC2C4', 0.65));
    for (let i = 0; i < 5; i++) M.box(-w * 0.24 + i * w * 0.075, -h * 0.26, w * 0.028, h * 0.16, 0.01, level(1.05), dk);
    M.box(w * 0.34, 0, w * 0.06, h * 0.2, 0.02, eased(1.1, 0.02), dk); M.box(-w * 0.1, h * 0.12, w * 0.4, h * 0.2, 0.01, level(1.05), paint(M, '#D8DBD8', 0.1)); M.disc(w * 0.3, -h * 0.27, 0.035, level(1.06), () => { cr = 92; cg = 214; cb = 122; ce = 0.9; cs = 0; return 0; });
  } },
  valve: { top: 0.4, draw(M, it) {   // the lid of a valve box, level with the grass: ribbed green plastic
    const w = it.w, h = it.h, g = paint(M, '#4C8259', 0.22), rib = (u, v, d) => { g(u, v); return d > -0.05 ? 0 : 0.012 * (step01(0.25, 0.4, Math.abs((u * 9 + 40) % 1 - 0.5)) + step01(0.25, 0.4, Math.abs((v * 9 + 40) % 1 - 0.5))); };
    M.box(0, 0, w, h, 0.12, eased(0.1, 0.03), paint(M, '#3C6A48', 0.15)); M.box(0, 0, w - 0.16, h - 0.16, 0.08, eased(0.15, 0.025), rib);
    M.box(0, 0, w * 0.5, h * 0.3, 0.03, eased(0.17, 0.015), g);
    for (const e of [-1, 1]) { M.part(e * w * 0.35, 0, 0, 0.07, 0.035, sdBox(0.07, 0.035, 0.03), () => 0.05, () => { cr = 22; cg = 34; cb = 26; return 0; }, -1); M.disc(e * w * 0.38, h * 0.3 * e, 0.035, eased(0.18, 0.01), metal(M, '#9BA2A3', 0.5)); }
  } },
  timer: { top: 0.7, draw(M, it) {   // the controller with its door open: a screen, a dial and buttons
    const w = it.w, h = it.h, b = paint(M, '#C3C7C6', 0.25, 0.6);
    M.box(0, 0, w, h, 0.08, eased(0.5, 0.05), b); M.box(0, 0, w - 0.14, h - 0.14, 0.05, eased(0.54, 0.02), paint(M, '#8E9595', 0.2, 0.6));
    M.box(-w * 0.17, -h * 0.19, w * 0.42, h * 0.27, 0.02, level(0.55), (u, v) => { const on = v > -h * 0.07 && v < h * 0.07 && Math.abs(u) < w * 0.15 && ((u / w * 17 + 40) % 1) > 0.34; cr = on ? 62 : 164; cg = on ? 74 : 178; cb = on ? 58 : 140; cs = 0.4; return 0; });
    M.disc(w * 0.22, -h * 0.1, h * 0.17, eased(0.62, 0.03), paint(M, '#3D4447', 0.3)); M.box(w * 0.22, -h * 0.18, 0.025, h * 0.1, 0.01, level(0.64), paint(M, '#F0F2EF', 0));
    for (let i = 0; i < 4; i++) M.box(-w * 0.3 + i * w * 0.13, h * 0.19, w * 0.085, h * 0.12, 0.02, eased(0.6, 0.02), paint(M, i ? '#E3E6E3' : '#7FB089', 0.2));
  } },
  backflow: { top: 1.6, draw(M, it) {   // a pressure vacuum breaker: copper pipe, a brass bell and two shut-offs, on a small pad
    const w = it.w, h = it.h, cu = metal(M, '#B4764C', 0.6, 0.6), br = metal(M, '#C2A05A', 0.7, 0.6), L = w * 0.42;
    M.box(0, 0, w, h, 0.04, eased(0.12, 0.03), cast(M, '#C1BCB0'));
    M.bar(-L, 0, L, 0, h * 0.085, 1, cu); for (const e of [-1, 1]) { M.disc(e * L, 0, h * 0.14, eased(0.95, 0.04), cu); M.box(e * w * 0.24, 0, w * 0.1, h * 0.26, 0.02, eased(1.14, 0.04), br); M.box(e * w * 0.24, -h * 0.16, w * 0.06, h * 0.42, 0.03, eased(1.36, 0.03), paint(M, '#3B6FA0', 0.3)); }
    M.disc(0, 0, h * 0.24, eased(1.3, 0.08), br); M.disc(0, 0, h * 0.17, eased(1.44, 0.06), br); M.disc(0, 0, h * 0.06, eased(1.5, 0.03), metal(M, '#8C6E35', 0.5));
    for (const e of [-1, 1]) M.bar(e * w * 0.11, h * 0.05, e * w * 0.11, h * 0.24, h * 0.03, 1.1, br);
  } },
};
/* warm lamplight, from the middle of a lens (q = 0) to its rim (q = 1) */
function lampLight(q) { cr = 255; cg = 240 - 40 * q; cb = 200 - 92 * q; ce = 0.92; cs = 0.2; }
/* a bullet lamp on a knuckle, tilted up toward what it lights */
function spotLamp(M, R) {
  const br = metal(M, '#5B4C3D', 0.5, 0.5), fr = metal(M, '#6E5D4B', 0.6, 0.5);
  M.disc(0, R * 0.74, R * 0.18, eased(0.3, 0.05), br); M.bar(0, R * 0.74, 0, R * 0.4, R * 0.12, 0.42, br, 0.62);
  M.bar(0, R * 0.3, 0, -R * 0.3, R * 0.42, 0.42, br, 0.72);
  for (let i = 0; i < 4; i++) M.box(0, R * (0.52 - i * 0.13), R * (0.7 + i * 0.07), R * 0.055, 0.01, (u) => 0.88 + i * 0.05 - u * u / R * 0.5, fr);
  M.part(0, -R * 0.42, 0, R * 0.5, R * 0.36, (u, v) => (Math.hypot(u / 0.5, v / 0.36) - R) * 0.36, (u, v, d) => 1.16 + Math.min(0.05, -d), fr);
  M.part(0, -R * 0.5, 0, R * 0.41, R * 0.26, (u, v) => (Math.hypot(u / 0.41, v / 0.26) - R) * 0.26, () => 1.06, (u, v) => { lampLight(clamp(Math.hypot(u / 0.41, v / 0.26) / R, 0, 1)); return 0; }, -1);
}
for (const k of ['plight', 'spot', 'flood', 'well', 'steplight']) MADE[k].under = (it, o) => lightHint(it, o);   // the ring or beam it lights, pro.js

/* ------------------------------------------------------------------ drawing and keeping them */
const madeCache = new Map();   // key -> { id, x, y, w, h, href, fine, at }; the longest unused come first
const madeQueue = new Map();   // pictures still in their coarse version: key -> what is needed to draw the fine one
const MADE_KEEP = 200, MADE_BYTES = 4e7;   // pictures nothing on the page uses are let go beyond this many, or this many characters
let madeId = 0, madeBox = null, madeTimer = 0;
/* the item in its own frame: size, and for a drawn shape its outline around the middle of its bounding box */
function madeFrame(it) {
  if (!it.pts) return { x: 0, y: 0, w: it.w || it.r * 2, h: it.h || it.r * 2, more: '' };
  const P = shapePoly(it.pts, it.smooth), b = bbOf(P), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2;
  return { x, y, w: b[2] - b[0], h: b[3] - b[1], pts: P.map((p) => [p[0] - x, p[1] - y]), more: it.pts.map((p) => `${n(p[0] - x)},${n(p[1] - y)}`).join(' ') + (it.smooth ? 's' + (it.smooth === true ? '' : it.smooth) : '') };
}
/* five versions of each thing, picked by the item's id, so a row of chairs is not one chair stamped five times. The seed leaves out the size: nothing reshuffles while a handle is dragged */
const madeSeed = (it, o) => it.type + (o.icon ? 0 : Math.floor(rngFor(it.id + 'v')() * 5));
const madeTurn = (it, o) => (it.rot && !o.icon ? ((Math.round(it.rot / 10) * 10) % 360 + 360) % 360 : 0);   // the light stays put while the thing turns: a new picture every 10 degrees
const madeKey = (it, f, o) => [madeSeed(it, o), n(f.w), n(f.h), o.icon ? 'i' : madeTurn(it, o), SUN_MODE && !o.icon ? 1 : 0, it.style || '', it.roof || '', f.more].join('|');
const madeImage = (v) => `<image id="md-${v.id}" x="${n(v.x)}" y="${n(v.y)}" width="${n(v.w)}" height="${n(v.h)}" preserveAspectRatio="none" decoding="sync" href="${v.href}"/>`;
function madeDraw(it, f, o) {
  const D = MADE[it.type], M = new Model({ w: f.w, h: f.h, rot: madeTurn(it, o), seed: madeSeed(it, o) }, o, D);
  D.draw(M, Object.assign({}, it, { w: f.w, h: f.h }, f.pts ? { pts: f.pts } : {}), o);
  return M.finish();
}
function madeShow(v) {
  if (!madeBox) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', 0); s.setAttribute('height', 0); s.setAttribute('aria-hidden', 'true'); s.style.position = 'absolute'; s.innerHTML = '<defs id="madeDefs"></defs>';
    document.body.appendChild(s); madeBox = s.firstChild;
  }
  const el = document.getElementById('md-' + v.id);
  if (!el) { madeBox.insertAdjacentHTML('beforeend', madeImage(v)); return; }
  const im = new Image(), href = v.href;            // the fine picture is loaded before it takes the place of the coarse one, so nothing blinks
  im.onload = () => { if (v.href === href) el.setAttribute('href', href); };
  im.src = href;
}
function madeForget(key) { const v = madeCache.get(key); if (!v) return; madeCache.delete(key); madeQueue.delete(key); const el = document.getElementById('md-' + v.id); if (el) el.remove(); }
const madeUsed = (v) => !!document.querySelector(`use[href="#md-${v.id}"]`);
function madeTidy() {
  let k = madeCache.size, size = 0;
  for (const v of madeCache.values()) size += v.href.length;
  if (k <= MADE_KEEP && size <= MADE_BYTES) return;
  const t = performance.now(), used = new Set([...document.querySelectorAll('use[href^="#md-"]')].map((u) => +u.getAttribute('href').slice(4)));
  for (const [key, v] of madeCache) {
    if (k <= MADE_KEEP * 0.8 && size <= MADE_BYTES * 0.8) break;
    if (t - v.at < 4000 || used.has(v.id)) continue;                      // just made (its markup may not be on the page yet), or in the plan
    k--; size -= v.href.length; madeForget(key);
  }
}
/* sharpen the next waiting picture, or every one of `ids` (a set of picture numbers) before an export */
function madeSharpen(ids) {
  madeTimer = 0;
  const busy = !ids && madeBusy();
  if (!busy) for (const [key, job] of madeQueue) {
    const v = madeCache.get(key);
    if (ids && !(v && ids.has(v.id))) continue;
    madeQueue.delete(key);
    if (!v) continue;
    if (!ids && !madeUsed(v)) { madeForget(key); continue; }           // a size passed through on the way while dragging a handle
    Object.assign(v, madeDraw(job.it, job.f, job.o), { fine: true }); madeShow(v);
    if (!ids) break;
  }
  if (madeQueue.size) madeSoon(busy ? 400 : 60); else if (ids) madeSoon(5000); else madeTidy();   // an export still needs what it just had sharpened
}
let madeBusy = () => false;                         // app.js: true while something is being dragged
function madeSoon(ms) {
  clearTimeout(madeTimer);
  madeTimer = setTimeout(() => { if (window.requestIdleCallback) requestIdleCallback(() => madeSharpen(), { timeout: 900 }); else madeSharpen(); }, ms || 120);
}
/* the picture of an object, as markup; the plan also gets a clear shape to click on, since the picture's margins hold its shadow */
function made(it, o) {
  const f = madeFrame(it), key = madeKey(it, f, o);
  let v = madeCache.get(key);
  if (v) madeCache.delete(key); else {
    v = Object.assign({ id: ++madeId, fine: !!o.icon }, madeDraw(it, f, { icon: o.icon, quick: true }));
    madeShow(v);
    if (!o.icon) { madeQueue.set(key, { it: clone(it), f, o: {} }); madeSoon(); }
  }
  v.at = performance.now(); madeCache.set(key, v);
  if (madeCache.size > MADE_KEEP * 1.5 && !madeTimer) madeSoon(1000);     // never while a plan is being drawn: its pictures are not on the page yet
  const at = it.pts ? ` x="${n(f.x)}" y="${n(f.y)}"` : '', D = MADE[it.type];
  const hit = !o.hit ? '' : it.pts ? `<path d="${shapeD(it.pts, it.smooth)}" fill="#000" stroke="#000" stroke-width="2.5" opacity="0"/>` : D.round ? `<ellipse rx="${n(f.w / 2)}" ry="${n(f.h / 2)}" fill="#000" opacity="0"/>` : `<rect x="${n(-f.w / 2)}" y="${n(-f.h / 2)}" width="${n(f.w)}" height="${n(f.h)}" fill="#000" opacity="0"/>`;
  return hit + `<use href="#md-${v.id}"${at}${o.hit ? ' pointer-events="none"' : ''}/>`;
}
/* the broad light and dark of a yard longer than the 160 ft the mottle tile covers: one picture made for its size, so nothing in it comes around again */
function bigMottle(size) {
  const S = 160 * Math.pow(2, Math.ceil(Math.log2(size / 160))), key = 'mottle|' + S;
  let v = madeCache.get(key);
  if (v) madeCache.delete(key); else {
    const N = Math.min(512, S * 0.8), k = S / N, { c, g } = madeCanvas(N, N), im = g.createImageData(N, N), px = im.data;
    for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) {
      const x = i * k, y = j * k, m = (vn(x / 27, y / 27) - 0.5) * 1.3 + (vn(x / 12 + 40, y / 12 + 9) - 0.5) * 0.7 + (vn(x * 6 / S + 7, y * 6 / S + 3) - 0.5) * 1.1, lit = m > 0;
      px[q] = lit ? 222 : 0; px[q + 1] = lit ? 244 : 66; px[q + 2] = lit ? 110 : 20; px[q + 3] = Math.round(Math.min(1, Math.abs(m)) * 31);
    }
    g.putImageData(im, 0, 0);
    v = { id: ++madeId, fine: true, x: 0, y: 0, w: S, h: S, href: c.toDataURL('image/png') };
    madeShow(v);
  }
  v.at = performance.now(); madeCache.set(key, v);
  return v;
}
/* a drawing that has to stand on its own (the export sheet, the proposal): the pictures it uses go in with it, in their fine version */
function withMade(svg) {
  const ids = new Set([...svg.matchAll(/href="#md-(\d+)"/g)].map((m) => +m[1]));
  if (!ids.size) return svg;
  madeSharpen(ids);
  const own = [...madeCache.values()].filter((v) => ids.has(v.id)).map(madeImage).join('');
  return svg.replace('<defs>', () => '<defs>' + own);
}
for (const k of ['plight', 'well', 'table_round', 'umbrella', 'firepit', 'trampoline', 'herbspiral', 'keyhole', 'threesis', 'container', 'puddler', 'rainbarrel', 'marker', 'birdbath', 'classroom']) MADE[k].round = true;
for (const k of Object.keys(MADE)) {
  const D = MADE[k];
  RDRAW[k] = TX ? (it, o, rng) => (D.under ? D.under(it, o, rng) : '') + made(it, o) + (D.over ? D.over(it, o, rng) : '')
    : (it, o, rng) => DDRAW[k](it, Object.assign({}, o, { render: false, color: true }), rng);
}

/* ------------------------------------------------------------------ laid along a line: fences, gates, walls, raised bed edges, lights
 * These stay vector, because they can run for hundreds of feet. Every board, rail, stone and brick is a piece with its
 * own tone, lit on the edge that faces the sun whichever way the line runs. Pieces of one color share one path. */
const n3 = (v) => Math.round(v * 1000) / 1000;
const turned = (v, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
class Laid {
  constructor(sun) { this.z = []; this.sun = sun || [SUN_X, SUN_Y]; }
  add(z, key, d) { const m = this.z[z] || (this.z[z] = new Map()); m.set(key, (m.get(key) || '') + d); }
  fill(z, pts, c, op) { this.add(z, `fill="${c}"${op ? ` fill-opacity="${op}"` : ''}`, 'M' + pts.map((p) => `${n3(p[0])},${n3(p[1])}`).join('L') + 'Z'); }
  line(z, pts, c, w, op) { this.add(z, `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op ? ` stroke-opacity="${op}"` : ''}`, 'M' + pts.map((p) => `${n3(p[0])},${n3(p[1])}`).join('L')); }
  dot(z, p, c, w, op) { this.line(z, [p, [p[0] + 0.001, p[1]]], c, w, op); }
  /* the chamfered rim of a flat piece: bright where it faces the sun, dark on the far side */
  rim(z, poly, b, k) {
    const Q = inset(poly, b), N = poly.length;
    for (let i = 0; i < N; i++) {
      const p = poly[i], q = poly[(i + 1) % N], L = dist(p, q); if (L < 0.01) continue;
      const lit = ((q[1] - p[1]) * this.sun[0] - (q[0] - p[0]) * this.sun[1]) / L, s = Math.abs(lit) > 0.6 ? 1 : 0.55;
      if (Math.abs(lit) > 0.12) this.fill(z, [p, q, Q[(i + 1) % N], Q[i]], lit > 0 ? '#FFF3DC' : '#1C120A', n((lit > 0 ? 0.42 : 0.34) * s * (k || 1)));
    }
  }
  out() { let s = ''; for (const m of this.z) if (m) for (const [k, d] of m) s += `<path ${k} d="${d}"/>`; return s; }
}
/* polygons run clockwise on the page, so (dy, -dx) of an edge points outward */
function wound(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? poly.slice().reverse() : poly; }
function inset(poly, g) {
  const N = poly.length, nrm = poly.map((p, i) => { const q = poly[(i + 1) % N], L = dist(p, q) || 1; return [(q[1] - p[1]) / L, (p[0] - q[0]) / L]; });
  return poly.map((p, i) => { const a = nrm[(i + N - 1) % N], b = nrm[i], k = g / Math.max(0.4, 1 + dot2(a, b)); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; });
}
/* the part of a polygon on the near side of a line through p, where dir points away from the kept side */
function clipped(poly, p, dir) {
  const out = [], f = (q) => (q[0] - p[0]) * dir[0] + (q[1] - p[1]) * dir[1];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
/* cut a band along a line into pieces of the lengths lenFn gives. Bends of more than `sharp` radians are corners, with mitered pieces; gentler ones are followed */
function bandPieces(pts, hw, closed, lenFn, sharp) {
  const P = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.02), out = [];
  if (closed && P.length > 2 && dist(P[0], P[P.length - 1]) < 0.02) P.pop();
  const N = P.length, S = closed ? N : N - 1;
  if (N < 2) return out;
  const U = [];
  for (let i = 0; i < S; i++) { const a = P[i], b = P[(i + 1) % N], L = dist(a, b) || 1; U.push([(b[0] - a[0]) / L, (b[1] - a[1]) / L]); }
  const turn = (i) => { const a = U[(i + S - 1) % S], b = U[i % S]; return Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], dot2(a, b))); };
  const loose = (i) => !closed && (i === 0 || i === N - 1), corner = (i) => loose(i) || turn(i) > (sharp || 0.35);
  const start = closed ? P.findIndex((p, i) => corner(i)) : 0, runs = [];
  if (start < 0) runs.push([...P.keys(), 0]); else for (let k = 1, cur = [0]; k <= S; k++) { cur.push(k); if (corner((start + k) % N)) { runs.push(cur.map((j) => (start + j) % N)); cur = [k]; } }
  for (const R of runs) {
    const Q = R.map((i) => P[i]), cum = [0], m = Q.length - 1, loop = start < 0;
    for (let i = 1; i <= m; i++) cum.push(cum[i - 1] + dist(Q[i - 1], Q[i]));
    const L = cum[m]; if (L < 0.03) continue;
    const u = (i) => U[R[clamp(i, 0, m - 1)]], unit = (v) => { const k = Math.hypot(v[0], v[1]) || 1; return [v[0] / k, v[1] / k]; };
    const nv = Q.map((q, i) => { const a = i > 0 ? u(i - 1) : loop ? u(m - 1) : u(0), b = i < m ? u(i) : loop ? u(0) : u(m - 1); return unit([-(a[1] + b[1]), a[0] + b[0]]); });
    const cutAt = (s) => { let i = 0; while (i < m - 1 && cum[i + 1] < s) i++; const t = (s - cum[i]) / (cum[i + 1] - cum[i] || 1), k = clamp(t, 0, 1), v = unit([nv[i][0] + (nv[i + 1][0] - nv[i][0]) * k, nv[i][1] + (nv[i + 1][1] - nv[i][1]) * k]); return { c: [Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t], v }; };
    const lens = []; let sum = 0;
    for (let i = 0; sum < L - 0.02 && i < 6000; i++) { const l = lenFn(i); lens.push(l); sum += l; }
    const k = L / sum, a0 = R[0], a1 = R[m], e0 = loop || loose(a0) ? 0 : Math.min(2.5, Math.tan(turn(a0) / 2)) * hw, e1 = loop || loose(a1) ? 0 : Math.min(2.5, Math.tan(turn(a1) / 2)) * hw;
    const mit = (i, x) => { const a = U[(i + S - 1) % S], b = U[i % S], v = [a[0] + b[0], a[1] + b[1]]; return Math.hypot(v[0], v[1]) < 0.3 ? x : unit(v); };
    for (let i = 0, s = 0; i < lens.length; i++) {
      const s0 = i ? s : -e0, s1 = i < lens.length - 1 ? s + lens[i] * k : L + e1, A = [], B = [];
      s += lens[i] * k;
      for (const q of [s0, ...cum.filter((c, j) => j && j < m && c > s0 + 0.05 && c < s1 - 0.05), s1]) { const c = cutAt(q); A.push([c.c[0] - c.v[0] * hw, c.c[1] - c.v[1] * hw]); B.unshift([c.c[0] + c.v[0] * hw, c.c[1] + c.v[1] * hw]); }
      let poly = wound(A.concat(B));
      if (e0 && s0 < hw * 3) { const t = mit(a0, u(0)); poly = clipped(poly, P[a0], [-t[0], -t[1]]); }   // only the pieces beside a corner are cut to its miter: on a curve that line would hit others too
      if (e1 && s1 > L - hw * 3) poly = clipped(poly, P[a1], mit(a1, u(m - 1)));
      if (poly.length < 3) continue;
      const mid = cutAt((clamp(s0, 0, L) + clamp(s1, 0, L)) / 2);
      out.push({ poly, c: mid.c, v: mid.v, u: [mid.v[1], -mid.v[0]], len: s1 - s0, i });
    }
  }
  return out;
}
/* an irregular rounded stone inside a polygon, as corner points; stoneD draws it, moved toward the sun and shrunk by k */
function stoneIn(poly, rng, j) {
  const pts = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], L = dist(p, q); if (L < 0.04) return; pts.push(p); if (L > 0.42) { const t = 0.35 + rng() * 0.3; pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
  const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  return { c, pts: pts.map((p) => { const k = 1 - rng() * j; return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; }), r: pts.map(() => 0.24 + rng() * 0.22) };
}
function stoneD(S, k, dx, dy) {
  const f = (p) => [S.c[0] + (p[0] - S.c[0]) * k + dx, S.c[1] + (p[1] - S.c[1]) * k + dy], N = S.pts.length;
  let d = '';
  for (let i = 0; i < N; i++) {
    const p = f(S.pts[i]), a = f(S.pts[(i + N - 1) % N]), b = f(S.pts[(i + 1) % N]), t = S.r[i], e = [p[0] + (a[0] - p[0]) * t, p[1] + (a[1] - p[1]) * t], g = [p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t];
    d += `${i ? 'L' : 'M'}${n3(e[0])},${n3(e[1])}Q${n3(p[0])},${n3(p[1])} ${n3(g[0])},${n3(g[1])}`;
  }
  return d + 'Z';
}
/* a field stone: a shaded body, its lit top, and a pale patch where the sun strikes */
function layStone(K, z, poly, c, rng, size) {
  const S = stoneIn(poly, rng, 0.14), q = size || 1, sx = K.sun[0], sy = K.sun[1];
  K.add(z, `fill="${tone(c, 0.05, -0.17)}"`, stoneD(S, 1, 0, 0));
  K.add(z + 1, `fill="${c}"`, stoneD(S, 0.91, sx * 0.035 * q, sy * 0.035 * q));
  K.add(z + 2, `fill="${tone(c, 0, 0.09)}" fill-opacity="0.75"`, stoneD(S, 0.6, sx * 0.085 * q, sy * 0.085 * q));
  for (let i = 0; i < 3; i++) K.dot(z + 3, [S.c[0] + (rng() - 0.5) * 0.4 * q, S.c[1] + (rng() - 0.5) * 0.3 * q], rng() < 0.5 ? '#3E362C' : '#FFF8E8', 0.035, 0.35);
}
/* grain running along a board: x0..x1 along it, y0..y1 across, in the frame F */
function layGrain(K, z, F, x0, x1, y0, y1, k, c, rng) {
  for (let i = 0; i < k; i++) {
    const y = y0 + (y1 - y0) * (i + 0.5 + (rng() - 0.5) * 0.7) / k, a = x0 + (x1 - x0) * rng() * 0.25, b = x1 - (x1 - x0) * rng() * 0.25, w = (y1 - y0) / k * 0.3;
    K.line(z, [F.at(a, y), F.at(a + (b - a) * 0.35, y + (rng() - 0.5) * w), F.at(a + (b - a) * 0.7, y + (rng() - 0.5) * w), F.at(b, y)], c, 0.018, 0.4);
  }
}
const frameOn = (a, b) => { const L = dist(a, b) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [-u[1], u[0]]; return { L, u, v, at: (x, y) => [a[0] + u[0] * x + v[0] * y, a[1] + u[1] * x + v[1] * y] }; };
const slab = (F, x0, x1, y0, y1) => wound([F.at(x0, y0), F.at(x1, y0), F.at(x1, y1), F.at(x0, y1)]);
/* what a run of fence, wall or edging throws on the ground: a soft band from its foot, longer the taller it is */
function castBand(line, w, high, op, closed) {
  if (SUN_MODE) return '';
  const k = high * SUN_REACH, dx = -SUN_X * k, dy = -SUN_Y * k, m = w + k + 2, b = bbOf(line), L = closed ? line.concat([line[0]]) : line;
  let d = '';
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; d += 'M' + wound([p, q, [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]]).map((e) => `${n(e[0])},${n(e[1])}`).join('L') + 'Z'; }
  return `<g filter="url(#ld-softw)" opacity="${op}"><rect x="${n(b[0] - m)}" y="${n(b[1] - m)}" width="${n(b[2] - b[0] + 2 * m)}" height="${n(b[3] - b[1] + 2 * m)}" fill="none"/><path d="${d}" fill="#0E1408" stroke="#0E1408" stroke-width="${n(w)}" stroke-linejoin="round"/></g>`;
}

/* the soft shadow of a small box on the ground, reaching k feet: three steps, so its far edge fades. q runs around the box in order */
function softShade(K, q, k) {
  if (SUN_MODE) return;
  for (const t of [1.15, 0.85, 0.55]) { const d = [-K.sun[0] * k * t, -K.sun[1] * k * t]; K.fill(0, hullOf(q.concat(q.map((p) => [p[0] + d[0], p[1] + d[1]]))), '#0E1408', 0.13); }
}
function hullOf(P) {
  const A = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return half(A).concat(half(A.slice().reverse()));
}
/* posts, wires and stems of a trellis, over its leaves */
function trellisFrame(posts, wires, stems, thin) {
  const K = new Laid(), x = SUN_X, y = SUN_Y, d = 0.12;
  for (const w of wires) { K.line(0, w.map((p) => [p[0] - x * d, p[1] - y * d]), '#10200A', 0.08, 0.3); K.line(1, w, '#8E9799', 0.055); K.line(2, w.map((p) => [p[0] + x * 0.012, p[1] + y * 0.012]), '#F2F5F4', 0.022, 0.9); }
  for (const p of stems) { K.dot(0, p, '#3B2B1D', 0.32); K.dot(1, [p[0] + x * 0.03, p[1] + y * 0.03], '#6F5642', 0.22); K.dot(2, [p[0] + x * 0.06, p[1] + y * 0.06], '#957A60', 0.1); }
  for (const p of posts) { K.dot(2, [p[0] - x * d, p[1] - y * d], '#10200A', thin ? 0.24 : 0.52, 0.32); layPost(K, 3, p, [1, 0], 'split', thin ? 0.42 : 0.9); }
  return K.out();
}

/* ---- fences and gates */
const FENCE_LOOK = {   // spacing of the posts, their size, color, height that throws a shadow, how much of it is solid
  privacy: { gap: 8, post: 0.54, c: '#A97448', high: 6, op: 0.35 }, picket: { gap: 8, post: 0.42, c: '#ECE9E1', high: 3.2, op: 0.26 },
  split: { gap: 10, post: 0.56, c: '#94806A', high: 3.4, op: 0.26, round: true }, chain: { gap: 10, post: 0.27, c: '#AEB6BA', high: 3, op: 0.13, round: true }, iron: { gap: 6, post: 0.34, c: '#34373A', high: 3.4, op: 0.18 },
};
/* a post from above: a pyramid cap, or a round one */
function layPost(K, z, p, u, st, k) {
  const Q = FENCE_LOOK[st], s = Q.post * (k || 1) / 2, sx = K.sun[0], sy = K.sun[1];
  if (Q.round) {
    const wood = st === 'split';
    K.dot(z, p, tone(Q.c, 0.05, -0.22), n3(s * 2)); K.dot(z + 1, [p[0] + sx * s * 0.12, p[1] + sy * s * 0.12], Q.c, n3(s * 1.7));
    if (wood) { K.dot(z + 2, [p[0] + sx * s * 0.1, p[1] + sy * s * 0.1], tone(Q.c, 0, 0.1), n3(s * 1.2)); K.dot(z + 3, p, tone(Q.c, 0.05, -0.08), n3(s * 0.7)); K.dot(z + 4, p, tone(Q.c, 0, 0.06), n3(s * 0.4)); }
    else K.dot(z + 2, [p[0] + sx * s * 0.35, p[1] + sy * s * 0.35], '#F6F9FA', n3(s * 0.7));
    return;
  }
  const v = [-u[1], u[0]], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [p[0] + (u[0] * a + v[0] * b) * s, p[1] + (u[1] * a + v[1] * b) * s]), F = [v, [-u[0], -u[1]], [-v[0], -v[1]], u];
  K.fill(z, C, tone(Q.c, 0.05, -0.24));
  F.forEach((f, i) => { const e = 0.93, a = C[i], b = C[(i + 1) % 4], q = (r) => [p[0] + (r[0] - p[0]) * e, p[1] + (r[1] - p[1]) * e]; K.fill(z + 1, [q(a), q(b), p], tone(Q.c, 0, Math.round(dot2(f, K.sun) * 5) / 5 * (st === 'picket' ? 0.1 : 0.13) + (st === 'picket' ? -0.02 : 0.02))); });
}
/* one panel between two posts: x0..x1 along the frame F */
function layPanel(K, st, F, x0, x1, rng, fine) {
  const lit = dot2(F.v, K.sun) >= 0 ? 1 : -1, g = Math.abs(dot2(F.v, K.sun)), L = x1 - x0;
  if (st === 'privacy') {   // boards on both sides of the rails, under a flat cap board
    const c = tone(FENCE_LOOK.privacy.c, (rng() - 0.5) * 0.16, [0.075, 0.03, 0.055, 0.005, 0.09][Math.floor(rng() * 5)], (rng() - 0.5) * 6), hw = 0.2;
    if (fine) for (let x = x0 + 0.05, i = 0; x < x1 - 0.1; x += 0.47, i++) { const e = i % 2 ? 1 : -1; K.fill(0, slab(F, x, Math.min(x1, x + 0.44), e * (hw - 0.02), e * (hw + 0.075)), tone(FENCE_LOOK.privacy.c, 0, [-0.1, -0.05, -0.14][i * 7 % 3] + (e === lit ? 0.08 : 0))); }
    const top = slab(F, x0 + 0.012, x1 - 0.012, -hw, hw);
    K.fill(1, top, c);
    if (fine) layGrain(K, 2, F, x0 + 0.2, x1 - 0.2, -hw + 0.03, hw - 0.03, 4, '#5A3517', rng);
    if (fine && rng() < 0.6) { const p = F.at(x0 + L * (0.2 + rng() * 0.6), (rng() - 0.5) * hw); K.dot(2, p, '#6B4222', 0.075, 0.7); K.dot(3, p, '#4A2A12', 0.035, 0.8); }
    K.rim(3, top, 0.05);
  } else if (st === 'picket') {
    K.fill(0, slab(F, x0, x1, -0.03, 0.12), '#C9C4B7'); K.fill(1, slab(F, x0, x1, lit > 0 ? 0.03 : -0.03, lit > 0 ? 0.12 : 0.06), '#E6E2D7');
    if (!fine) K.fill(2, slab(F, x0, x1, -0.17, -0.03), '#F4F2EB');
    else { const k = Math.max(1, Math.round((L - 0.4) / 0.48)), s = (L - 0.4) / k; for (let i = 0; i < k; i++) { const x = x0 + 0.2 + s * (i + 0.5); K.fill(2, slab(F, x - 0.145, x + 0.145, -0.175, -0.035), ['#FBFAF6', '#F3F1EA', '#F8F6F0'][Math.floor(rng() * 3)]); K.fill(3, lit < 0 ? slab(F, x - 0.145, x + 0.145, -0.065, -0.035) : slab(F, x - 0.145, x + 0.145, -0.175, -0.145), '#A9A395', 0.55); } }
  } else if (st === 'split') {   // two hand-split rails, thinner toward the ends where they enter the posts
    for (const e of [-1, 1]) {
      const c = tone('#9C8568', (rng() - 0.5) * 0.2, (e === lit ? 0.07 : -0.03) + (rng() - 0.5) * 0.06), a = (rng() - 0.5) * 0.06, b = (rng() - 0.5) * 0.06, y = e * 0.115, w = 0.095, m = x0 + L * (0.35 + rng() * 0.3), j = () => (rng() - 0.5) * 0.03;
      const top = wound([F.at(x0, y + a - w * 0.6), F.at(x0 + L * 0.2, y + a * 0.6 - w + j()), F.at(m, y - w + j()), F.at(x1 - L * 0.2, y + b * 0.6 - w + j()), F.at(x1, y + b - w * 0.6), F.at(x1, y + b + w * 0.6), F.at(x1 - L * 0.18, y + b * 0.6 + w + j()), F.at(m, y + w + j()), F.at(x0 + L * 0.18, y + a * 0.6 + w + j()), F.at(x0, y + a + w * 0.6)]);
      K.fill(e === lit ? 2 : 0, top, c);
      if (fine) layGrain(K, 3, F, x0 + 0.5, x1 - 0.5, y - w * 0.8, y + w * 0.8, 2, '#4E3C28', rng);
      K.rim(3, top, 0.045);
    }
  } else if (st === 'chain') {
    K.add(0, 'fill="none" stroke="#8E979C" stroke-width="0.17" stroke-dasharray="0.03 0.12" stroke-opacity="0.75"', `M${F.at(x0, 0).map(n3)}L${F.at(x1, 0).map(n3)}`);
    K.line(1, [F.at(x0, 0), F.at(x1, 0)], '#858E94', 0.12); K.line(2, [F.at(x0, lit * 0.012 * (1 + g)), F.at(x1, lit * 0.012 * (1 + g))], '#C9D0D3', 0.06); K.line(3, [F.at(x0, lit * 0.03), F.at(x1, lit * 0.03)], '#F2F5F6', 0.022);
  } else {   // iron
    if (fine) { const k = Math.max(1, Math.round(L / 0.36)); for (let i = 1; i < k; i++) { const x = x0 + L * i / k; const p = F.at(x, 0); K.dot(0, p, '#202325', 0.125); K.dot(3, [p[0] + K.sun[0] * 0.02, p[1] + K.sun[1] * 0.02], '#8B9196', 0.03, 0.8); } }
    K.line(1, [F.at(x0, 0), F.at(x1, 0)], '#2C2F32', 0.075); K.line(2, [F.at(x0, lit * 0.018), F.at(x1, lit * 0.018)], '#7D8488', 0.018);
  }
}
/* the posts of a run and the panels between them */
function fenceParts(pts, gap) {
  const posts = [], panels = [];
  let s0 = 0;
  for (let i = 1; i < pts.length; i++) {
    const F = frameOn(pts[i - 1], pts[i]); if (dist(pts[i - 1], pts[i]) < 0.05) continue;
    const cuts = [0];
    for (let k = Math.floor(s0 / gap + 1e-6) + 1; k * gap < s0 + F.L - 0.3; k++) if (k * gap - s0 > 0.3) cuts.push(k * gap - s0);
    cuts.push(F.L);
    for (let j = 1; j < cuts.length; j++) { panels.push([F, cuts[j - 1], cuts[j]]); posts.push([F.at(cuts[j - 1], 0), F.u]); }
    s0 += F.L;
    if (i === pts.length - 1) posts.push([pts[i], F.u]);
  }
  return { posts, panels };
}
/* small pictures: a white fence or gate needs an outline to show on pale paper */
const iconEdge = (o, st, q) => (o.icon && st === 'picket' ? `<g stroke="#7E8478" stroke-width="0.3" stroke-linejoin="round">${q}</g>` : '');
RDRAW.fence = (it, o) => {
  const st = FENCE_LOOK[it.style] ? it.style : 'privacy', Q = FENCE_LOOK[st], runs = fenceRuns(it, o), fine = polyLen(it.pts) < 900, K = new Laid(), rng = rngFor(it.id + 'f');
  for (const run of runs) { const f = fenceParts(run, Q.gap); for (const [F, a, b] of f.panels) layPanel(K, st, F, a, b, rng, fine); for (const [p, u] of f.posts) layPost(K, 5, p, u, st); }
  const laid = K.out();
  return (o.icon ? iconEdge(o, st, laid) : runs.map((r) => castBand(r, 0.3, Math.min(8, it.height || Q.high), Q.op)).join('')) + laid;
};
RDRAW.gate = (it, o) => {
  const w = it.w, st = FENCE_LOOK[it.style] ? it.style : 'privacy', two = it.leaves === 2, s = it.flip ? -1 : 1, open = 30 * Math.PI / 180, Lf = (two ? w / 2 : w) - 0.2;
  const K = new Laid(turned([SUN_X, SUN_Y], -(it.rot || 0))), rng = rngFor(it.id + 'g'), leaves = two ? [-1, 1] : [it.hinge === 'r' ? 1 : -1];
  let arcs = '', sh = '';
  for (const e of leaves) {
    const a = [e * w / 2, 0], u = [-e * Math.cos(open), s * Math.sin(open)], b = [a[0] + u[0] * Lf, a[1] + u[1] * Lf], F = frameOn([a[0] + u[0] * 0.2, a[1] + u[1] * 0.2], b);
    arcs += `M${n(a[0] - e * Lf)},0A${n(Lf)},${n(Lf)} 0 0 ${(e === -1) === (s === 1) ? 1 : 0} ${n(a[0])},${n(s * Lf)}`;
    if (!o.icon && !SUN_MODE) { const d = turned([-SUN_X, -SUN_Y], -(it.rot || 0)), q = Math.min(6, FENCE_LOOK[st].high) * SUN_REACH * 0.8; sh += 'M' + wound([a, b, [b[0] + d[0] * q, b[1] + d[1] * q], [a[0] + d[0] * q, a[1] + d[1] * q]]).map((p) => `${n(p[0])},${n(p[1])}`).join('L') + 'Z'; }
    layPanel(K, st, F, 0, F.L, rng, true);
    for (const x of [0.1, F.L - 0.12]) { const k = FENCE_LOOK[st].post * 0.4; K.fill(5, slab(F, x - 0.035, x + 0.035, -k, k), '#3A3D40'); K.dot(6, F.at(x, 0), '#A3A9AD', 0.045); }   // hinge strap and latch
  }
  for (const e of [-1, 1]) layPost(K, 7, [e * w / 2, 0], [1, 0], st, 1.2);
  const laid = K.out();
  return (sh ? `<path d="${sh}" fill="#0E1408" fill-opacity="${FENCE_LOOK[st].op}" stroke="#0E1408" stroke-opacity="${FENCE_LOOK[st].op}" stroke-width="0.2" stroke-linejoin="round" filter="url(#ld-softw)"/>` : '') +
    `<path d="${arcs}" fill="none" stroke="#141A10" stroke-opacity="0.4" stroke-width="0.05" stroke-dasharray="0.3 0.25"/>` + iconEdge(o, st, laid) + laid;
};

/* ---- walls and raised bed edges */
const WALL_TONES = {
  block: ['#B5AB9A', '#A89E8E', '#C2B8A7', '#9F9687', '#B0A48F'], stone: ['#A79C88', '#91877A', '#B9AE98', '#A28F78', '#C4B9A3', '#857C70', '#B0A08A'],
  seat: ['#CBB894', '#BBA682', '#D6C6A6', '#C3AE8E', '#CFC1A6'], brick: ['#A9583F', '#9A4A35', '#B7694C', '#8C4332', '#BE7456', '#A35240', '#7E3D30'],
  timber: ['#9C8062', '#917658', '#A78B6C', '#876C50'], wood: ['#B58454', '#A97A4C', '#BF9161', '#9F7146'],
};
const WALL_JOINT = { block: '#5E574B', stone: '#4F473B', seat: '#66593F', brick: '#C9BEAB', timber: '#33261A', wood: '#3E2A17' };
function layCourse(K, st, pts, t, closed, rng, smooth) {
  const C = WALL_TONES[st], pick = () => tone(C[Math.floor(rng() * C.length)], (rng() - 0.5) * 0.14, (rng() - 0.5) * 0.05);
  const shades = Array.from({ length: 12 }, pick), col = () => shades[Math.floor(rng() * 12)];   // a dozen tones, so a long wall is still a dozen paths
  const len = { block: () => 1.35 + rng() * 0.3, stone: () => 0.6 + rng() * 0.8 * Math.min(1, t), seat: () => 1.7 + rng() * 1.3, brick: () => 0.235, timber: () => 8, wood: () => 8 }[st];
  for (const q of bandPieces(pts, t / 2, closed, len, smooth ? 1.1 : 0)) {
    K.fill(0, q.poly, WALL_JOINT[st]);
    const at = (x, y) => [q.c[0] + q.u[0] * x + q.v[0] * y, q.c[1] + q.u[1] * x + q.v[1] * y];
    if (st === 'stone') {
      const two = t > 0.7 && rng() < 0.6, y = (rng() - 0.5) * t * 0.3, m = at(0, y);
      for (const p of two ? [clipped(q.poly, m, q.v), clipped(q.poly, m, [-q.v[0], -q.v[1]])] : [q.poly]) if (p.length > 2) layStone(K, 1, inset(p, 0.028), col(), rng, Math.min(1, t));
      continue;
    }
    const top = inset(q.poly, { block: 0.022, seat: 0.018, brick: 0.013, timber: 0.012, wood: 0.01 }[st]), c = col(), F = { at };
    K.fill(1, top, c);
    if (st === 'timber' || st === 'wood') {
      const h = q.len / 2;
      layGrain(K, 2, F, -h + 0.25, h - 0.25, -t / 2 + 0.05, t / 2 - 0.05, 4, st === 'wood' ? '#5A3A1C' : '#40301F', rng);
      if (rng() < 0.8) { const x = (rng() - 0.5) * h; K.line(2, [at(x, 0.03), at(x + h * 0.25, -0.01), at(x + h * 0.4, 0.02)], '#2A1C10', 0.028, 0.55); }
      for (const e of [-1, 1]) if (h > 0.6) K.dot(3, at(e * (h - 0.35), 0), '#5F6366', 0.055);
    } else if (st !== 'brick') {   // cleft faces and pits
      const m = at((rng() - 0.5) * q.len * 0.3, (rng() - 0.5) * t * 0.3), g = turned(K.sun, (rng() - 0.5) * 70), half = clipped(top, m, [-g[0], -g[1]]), far = clipped(top, [m[0] - g[0] * t * 0.3, m[1] - g[1] * t * 0.3], g);
      if (half.length > 2) K.fill(2, half, '#FFF6E2', 0.12); if (far.length > 2) K.fill(2, far, '#33281A', 0.07);
      for (let i = 0; i < 9; i++) K.dot(3, at((rng() - 0.5) * q.len * 0.88, (rng() - 0.5) * t * 0.82), i % 2 ? '#FFF8E6' : '#40382A', i % 3 ? 0.028 : 0.045, 0.32);
    } else if (rng() < 0.4) K.dot(2, at(0, (rng() - 0.5) * t * 0.6), '#3A1A10', 0.05, 0.3);
    K.rim(4, top, { block: 0.06, seat: 0.065, brick: 0.026, timber: 0.05, wood: 0.05 }[st], st === 'brick' ? 0.75 : 1);
  }
}
RDRAW.wall = (it, o) => {
  const st = WALL_STYLES[it.style] ? it.style : 'seat', t = it.width || WALL_W[st], line = wallLine(it), K = new Laid();
  layCourse(K, st, line, t, false, rngFor(it.id + 'w'), it.smooth);
  return (o.icon ? '' : castBand(line, t + 0.12, clamp(it.height || WALL_HEIGHT[st], 0.8, 4), 0.42)) + K.out();
};
/* the edge of a raised bed (or flat steel) around its outline */
function edgeLaid(ring, edge, o, seed, smooth) {
  const K = new Laid();
  if (edge === 'steel') { const d = ptsD(ring) + 'Z', k = SUN_X * 0.03; return `<path d="${d}" fill="none" stroke="#4F3222" stroke-width="0.16" stroke-linejoin="round"/><path d="${d}" transform="translate(${n3(k)} ${n3(-k)})" fill="none" stroke="#A56A45" stroke-width="0.06" stroke-linejoin="round"/>`; }
  layCourse(K, edge, ring, { wood: 0.46, stone: 0.72, brick: 0.62 }[edge], true, rngFor(seed + 'e'), smooth);
  return K.out();
}

/* ---- string lights: slim posts, a thin wire and glass bulbs with a little warmth around them */
RDRAW.lights = (it, o) => {
  const fairy = it.style === 'fairy', line = wallLine(it), L = polyLen(line), big = o.icon ? 2.4 : 1, gap = (fairy ? 0.5 : 2) * (o.icon && fairy ? 2.4 : 1), K = new Laid(), sx = SUN_X, sy = SUN_Y;
  let glow = '';
  K.line(0, line, fairy ? '#4A4438' : '#23262A', o.icon ? 0.12 : fairy ? 0.03 : 0.045);
  for (let x = gap / 2; x < L; x += gap) {
    const p = pointAlong(line, x);
    if (!o.icon) glow += `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${fairy ? 0.42 : 1.15}" fill="url(#ld-bulbglow)"/>`;
    if (fairy) { K.dot(1, p, '#D9A441', 0.11 * big); K.dot(2, p, '#FFF6D8', 0.065 * big); continue; }
    K.dot(1, p, '#8A5E1E', 0.33 * big); K.dot(2, p, '#F2BE5C', 0.29 * big); K.dot(3, [p[0] + sx * 0.03, p[1] + sy * 0.03], '#FFE3A1', 0.18 * big); K.dot(4, [p[0] + sx * 0.06, p[1] + sy * 0.06], '#FFFDF4', 0.07);
  }
  for (const p of it.pts) { K.dot(5, p, '#1D1F21', 0.42); K.dot(6, [p[0] + sx * 0.03, p[1] + sy * 0.03], '#4B4F53', 0.32); K.dot(7, [p[0] + sx * 0.08, p[1] + sy * 0.08], '#A3A9AD', 0.1); }
  return (glow ? `<g opacity="0.6">${glow}</g>` : '') + K.out();
};
