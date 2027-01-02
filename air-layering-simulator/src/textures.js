/* ------------------------------------------------------------------
   MATERIALS, all drawn by code so the page needs no picture files
------------------------------------------------------------------- */
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* tiling value noise */
const noiseTable = (() => { const r = rng(77), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
function noise(x, y, px, py) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const X0 = ((xi % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((yi % py) + py) % py, Y1 = (Y0 + 1) % py;
  const h = (a, b) => noiseTable[(a * 157 + b * 2713 + 91) & 65535];
  return (h(X0, Y0) * (1 - u) + h(X1, Y0) * u) * (1 - v) + (h(X0, Y1) * (1 - u) + h(X1, Y1) * u) * v;
}
function fbm(x, y, px, py, oct) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y, px, py); n += a; x *= 2; y *= 2; px *= 2; py *= 2; a *= 0.5; } return s / n; }

/* colour + height drawn together, pixel by pixel */
function pixelMaps(w, h, fn) {
  const c = makeCanvas(w, h), b = makeCanvas(w, h), cx = c.getContext('2d'), bx = b.getContext('2d');
  const ci = cx.createImageData(w, h), bi = bx.createImageData(w, h), out = [0, 0, 0, 0];
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
    fn(x / w, y / h, out);
    ci.data[k] = out[0]; ci.data[k + 1] = out[1]; ci.data[k + 2] = out[2]; ci.data[k + 3] = 255;
    bi.data[k] = bi.data[k + 1] = bi.data[k + 2] = out[3] * 255; bi.data[k + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); bx.putImageData(bi, 0, 0);
  return { color: c, bump: b, cx, bx };
}
function tex(canvas, srgb, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t;
}
const mix3 = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };

/* Rubber tree bark: grey-brown, fine lengthwise cracks, pale corky lenticels */
function barkMaps() {
  const m = pixelMaps(384, 768, (u, v, o) => {
    const long = fbm(u * 26, v * 7, 26, 7, 4), fine = fbm(u * 60, v * 60, 60, 60, 2), patch = fbm(u * 4, v * 5, 4, 5, 3);
    const crack = smooth(0.56, 0.70, fbm(u * 34 + 3, v * 5, 34, 5, 3));
    mix3(o, [122, 104, 78], [158, 141, 112], clamp(long * 1.3 - 0.1)); const g = 0.86 + 0.26 * patch; o[0] *= g; o[1] *= g * 1.005; o[2] *= g * 0.99;
    const k = 1 - 0.20 * crack - 0.10 * (fine - 0.5); o[0] *= k; o[1] *= k; o[2] *= k; o[3] = 0.55 + 0.25 * (long - 0.5) - 0.26 * crack + 0.10 * (fine - 0.5);
  });
  const r = rng(5);
  for (let i = 0; i < 120; i++) {
    const x = r() * 384, y = r() * 768, a = 1.5 + r() * 2.8, b = 1.1 + r() * 1.1;
    for (const dx of [-384, 0, 384]) {
      m.cx.fillStyle = 'rgba(70,54,36,.35)'; m.cx.beginPath(); m.cx.ellipse(x + dx, y + 1.2, a + 1, b + 1, 0, 0, 7); m.cx.fill();
      m.cx.fillStyle = `rgba(${182 + r() * 24},${163 + r() * 18},${126 + r() * 18},.9)`; m.cx.beginPath(); m.cx.ellipse(x + dx, y, a, b, 0, 0, 7); m.cx.fill();
      m.bx.fillStyle = 'rgba(200,200,200,.55)'; m.bx.beginPath(); m.bx.ellipse(x + dx, y, a, b, 0, 0, 7); m.bx.fill();
    }
  }
  return m;
}

/* Wood with the bark off: cream, fine straight grain */
function woodMaps() {
  return pixelMaps(512, 256, (u, v, o) => {
    const g = fbm(u * 90, v * 3, 90, 3, 3), b = fbm(u * 14, v * 2, 14, 2, 3), pore = smooth(0.66, 0.78, fbm(u * 150, v * 5 + 9, 150, 5, 2));
    mix3(o, [226, 208, 166], [243, 231, 199], clamp(0.55 * g + 0.5 * b)); const k = 1 - 0.13 * pore; o[0] *= k; o[1] *= k; o[2] *= k * 0.985; o[3] = 0.5 + 0.35 * (g - 0.5) - 0.25 * pore;
  });
}

/* Leaf: u across (midrib at .5), v from base to tip */
function leafMaps() {
  const W = 256, H = 512;
  const m = pixelMaps(W, H, (u, v, o) => {
    const x = Math.abs(u - 0.5) * 2, n = fbm(u * 6, v * 10, 6, 10, 4), f = fbm(u * 50, v * 90, 50, 90, 2);
    mix3(o, [18, 50, 24], [44, 84, 36], clamp(n * 1.25 - 0.15)); const edge = smooth(0.86, 1, x); mix3(o, o, [96, 124, 56], edge * 0.35);
    const t = v * 46 + x * 3.2, vein = Math.pow(Math.abs(Math.cos(Math.PI * t)), 26); mix3(o, o, [84, 124, 62], vein * 0.26 * (1 - 0.5 * x));
    const k = 0.95 + 0.1 * f; o[0] *= k; o[1] *= k; o[2] *= k; o[3] = 0.55 - 0.16 * vein + 0.05 * (f - 0.5);
    const rib = smooth(0.075 * (1 - 0.75 * v) + 0.012, 0.0, x); mix3(o, o, [172, 184, 104], rib * 0.92); o[3] -= 0.35 * smooth(0.10 * (1 - 0.7 * v) + 0.02, 0, x);
  });
  return m;
}

/* Long-fiber sphagnum: thousands of short curled strands */
function mossMaps(seed = 3) {
  const S = 512, c = makeCanvas(S, S), b = makeCanvas(S, S), x = c.getContext('2d'), y = b.getContext('2d'), r = rng(seed);
  x.fillStyle = '#6d6134'; x.fillRect(0, 0, S, S); y.fillStyle = '#333'; y.fillRect(0, 0, S, S); x.lineCap = y.lineCap = 'round';
  const tones = ['#8d8146', '#a89a5c', '#bfae74', '#d2c48f', '#9aa05a', '#7f8a48', '#8a6c3c', '#e0d5a8', '#b7b16c'];
  for (let i = 0; i < 5200; i++) {
    const k = i / 5200, px = r() * S, py = r() * S, a = r() * 6.283, L = 10 + r() * 26, bend = (r() - 0.5) * 26, w = 0.7 + r() * 1.9;
    const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L, mx = (px + ex) / 2 - Math.sin(a) * bend, my = (py + ey) / 2 + Math.cos(a) * bend;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (px + ox < -50 || px + ox > S + 50 || py + oy < -50 || py + oy > S + 50) continue;
      x.strokeStyle = 'rgba(40,32,12,.35)'; x.lineWidth = w + 1.4; x.beginPath(); x.moveTo(px + ox, py + oy + 1); x.quadraticCurveTo(mx + ox, my + oy + 1, ex + ox, ey + oy + 1); x.stroke();
      x.strokeStyle = tones[(r() * tones.length) | 0]; x.globalAlpha = 0.55 + 0.45 * k; x.lineWidth = w; x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(mx + ox, my + oy, ex + ox, ey + oy); x.stroke(); x.globalAlpha = 1;
      const g = 70 + 170 * k; y.strokeStyle = `rgb(${g},${g},${g})`; y.lineWidth = w + 0.5; y.beginPath(); y.moveTo(px + ox, py + oy); y.quadraticCurveTo(mx + ox, my + oy, ex + ox, ey + oy); y.stroke();
    }
  }
  return { color: c, bump: b };
}

/* Height map to normal map, for crinkled foil and plastic folds */
function normalFrom(w, h, height, strength) {
  const c = makeCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), H = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = height(i / w, j / h);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
    const dx = (H[j * w + (i + 1) % w] - H[j * w + (i + w - 1) % w]) * strength, dy = (H[((j + 1) % h) * w + i] - H[((j + h - 1) % h) * w + i]) * strength, l = 1 / Math.hypot(dx, dy, 1);
    im.data[k] = (-dx * l * 0.5 + 0.5) * 255; im.data[k + 1] = (dy * l * 0.5 + 0.5) * 255; im.data[k + 2] = (l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function foilNormal() {                   // crumpled, then smoothed by hand: flat bits with straight creases between them
  const S = 384, G = 64, c = makeCanvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), r = rng(77), folds = [];
  for (let i = 0; i < 20; i++) { const most = i < 9 ? 6 : 13; let p = 0, q = 0; while (Math.hypot(p, q) < (i < 9 ? 2 : 6)) { p = Math.round((r() - 0.5) * 2 * most); q = Math.round((r() - 0.5) * 2 * most); } folds.push([p, q, r(), (i < 9 ? 0.095 : 0.075) * (0.6 + 0.8 * r()), i % 5, Math.hypot(p, q)]); }
  const field = (f, k) => { const t = new Float32Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) t[j * G + i] = fbm(i / G * f + k * 3.7, j / G * f + k * 2.3, f, f, 2); return (u, v) => { const a = u * G, b = v * G, i = Math.floor(a), j = Math.floor(b), s = a - i, w = b - j, h = (m, n) => t[((n % G) + G) % G * G + ((m % G) + G) % G]; return lerp(lerp(h(i, j), h(i + 1, j), s), lerp(h(i, j + 1), h(i + 1, j + 1), s), w); }; };
  const bend = [field(3, 1), field(3, 2)], where = [3, 4, 5, 6, 7].map(k => field(4, k)), side = x => { x -= Math.floor(x); return x < 0.5 ? clamp(x / 0.02) * 2 - 1 : 1 - clamp((x - 0.5) / 0.02) * 2; };
  for (let j = 0, k = 0; j < S; j++) for (let i = 0; i < S; i++, k += 4) {
    const u = i / S, v = j / S, U = u + 0.14 * (bend[0](u, v) - 0.5), V = v + 0.14 * (bend[1](u, v) - 0.5), on = where.map(f => smooth(0.38, 0.60, f(u, v))); let nx = 0, ny = 0;
    for (const [p, q, f, t, w, g] of folds) { const s = side(p * U + q * V + f) * t * on[w] / g; nx -= p * s; ny += q * s; }
    const l = 1 / Math.hypot(nx, ny, 1); im.data[k] = (nx * l * 0.5 + 0.5) * 255; im.data[k + 1] = (ny * l * 0.5 + 0.5) * 255; im.data[k + 2] = (l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function plasticNormal() {                // long soft folds that run up and down, plus small ones
  return normalFrom(256, 256, (u, v) => { const a = Math.abs(fbm(u * 9 + 1.5 * fbm(v * 3, u * 3, 3, 3, 2), v * 2, 9, 2, 3) - 0.5), b = Math.abs(fbm(u * 15, v * 11, 15, 11, 3) - 0.5); return -a * 0.9 - b * 0.35; }, 7);
}
function dropletMaps() {                  // condensation on the inside of clear plastic
  const S = 256, c = makeCanvas(S, S), x = c.getContext('2d'), r = rng(9); x.clearRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) { const X = r() * S, Y = r() * S, R = 0.7 + Math.pow(r(), 4) * 5.5; const g = x.createRadialGradient(X - R * 0.3, Y - R * 0.35, R * 0.05, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(235,245,250,.30)'); g.addColorStop(0.8, 'rgba(190,210,220,.22)'); g.addColorStop(1, 'rgba(90,110,120,.30)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); }
  return c;
}
function soilMaps() {                     // dark mix with round bits of perlite
  const m = pixelMaps(256, 256, (u, v, o) => { const a = fbm(u * 24, v * 24, 24, 24, 4); mix3(o, [34, 25, 18], [86, 66, 48], a); o[3] = a * 0.7; }), r = rng(4);
  for (let i = 0; i < 130; i++) { const x = r() * 256, y = r() * 256, R = 1.2 + r() * 3.2; m.cx.fillStyle = `rgb(${215 + r() * 30},${212 + r() * 28},${200 + r() * 25})`; m.cx.beginPath(); m.cx.ellipse(x, y, R, R * (0.7 + 0.3 * r()), r() * 3, 0, 7); m.cx.fill(); m.bx.fillStyle = '#eee'; m.bx.beginPath(); m.bx.arc(x, y, R, 0, 7); m.bx.fill(); }
  return m;
}

function makeTextures() {
  const T = {}, two = (m, a, b) => { T[a] = tex(m.color, true); T[b] = tex(m.bump, false); };
  two(barkMaps(), 'bark', 'barkB'); two(woodMaps(), 'wood', 'woodB'); two(leafMaps(), 'leaf', 'leafB'); two(mossMaps(), 'moss', 'mossB'); two(soilMaps(), 'soil', 'soilB'); T.soil.repeat.set(3, 3); T.soilB.repeat.set(3, 3);
  two(pixelMaps(128, 128, (u, v, o) => { const a = fbm(u * 8, v * 8, 8, 8, 4), f = noise(u * 64, v * 64, 64, 64), w = smooth(0.62, 0.8, fbm(u * 5 + 2, v * 5, 5, 5, 3)); mix3(o, [168, 92, 58], [198, 122, 82], a); mix3(o, o, [214, 186, 160], w * 0.5); o[3] = 0.5 + 0.2 * (f - 0.5); }), 'clay', 'clayB'); T.clay.repeat.set(5, 2); T.clayB.repeat.set(5, 2);
  T.slat = T.wood.clone(); T.slat.rotation = Math.PI / 2; T.slat.repeat.set(0.5, 15); T.slat.needsUpdate = true;
  T.grain = tex(pixelMaps(128, 128, (u, v, o) => { o[0] = o[1] = o[2] = 200; o[3] = 0.6 * noise(u * 40, v * 40, 40, 40) + 0.4 * noise(u * 18, v * 18, 18, 18); }).bump, false, 6, 3);
  T.foil = tex(foilNormal(), false); T.plastic = tex(plasticNormal(), false); T.drops = tex(dropletMaps(), true, 5, 3); T.wood.repeat.set(1, 1);
  return T;
}
