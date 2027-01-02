/* ------------------------------------------------------------------
   THE INSIDE VIEW
   The front half is cut away. The cut face is painted here, and water,
   sugar and auxin move over it.
------------------------------------------------------------------- */
const FACE_W = 12.4, FACE_H = 15.2;
function buildInside(T, px) {
  const group = new THREE.Group(), S = px || 84, canvas = makeCanvas(Math.round(FACE_W * S), Math.round(FACE_H * S)), c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const PX = 1 / Math.tan(13 * Math.PI / 180);      // point size for a 26 degree lens
  const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE_W, FACE_H), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); face.position.z = 0.03; face.renderOrder = 1; group.add(face);
  const X = x => (x + FACE_W / 2) * S, Y = y => (FACE_H / 2 - y) * S;

  /* still pictures, painted once */
  const mossTile = (() => { const k = 300, t = makeCanvas(k, k), x = t.getContext('2d'), r = rng(52); x.fillStyle = '#978a50'; x.fillRect(0, 0, k, k); x.lineCap = 'round'; const tone = ['#94874c', '#ab9d62', '#c4b57d', '#d9cd9c', '#8f9a56', '#786f3c', '#e4dbb5', '#6b6136', '#a5a566']; for (let i = 0; i < 1500; i++) { const a = r() * 6.28, L = 12 + r() * 34, px = r() * k, py = r() * k, b = (r() - 0.5) * 30, ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L; for (const ox of [-k, 0, k]) for (const oy of [-k, 0, k]) { x.strokeStyle = 'rgba(52,44,18,.38)'; x.lineWidth = 2.8; x.beginPath(); x.moveTo(px + ox, py + oy + 1); x.quadraticCurveTo((px + ex) / 2 + b + ox, (py + ey) / 2 - b + oy + 1, ex + ox, ey + oy + 1); x.stroke(); x.strokeStyle = tone[i % 9]; x.lineWidth = 1 + (i % 3) * 0.5; x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo((px + ex) / 2 + b + ox, (py + ey) / 2 - b + oy, ex + ox, ey + oy); x.stroke(); } } return t; })();
  const grain = (base, lines, n, seed) => { const w = 128, h = 512, t = makeCanvas(w, h), x = t.getContext('2d'), r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = lines[i % lines.length]; const X0 = r() * w, W = 0.7 + r() * 2.2, L = 60 + r() * 300, y = r() * h; for (const oy of [-h, 0]) x.fillRect(X0, y + oy, W, L); } return t; };
  const woodTile = grain('#eadfbd', ['rgba(196,170,112,.34)', 'rgba(255,250,230,.5)', 'rgba(122,160,190,.24)', 'rgba(180,150,96,.25)'], 210, 3), phloemTile = grain('#c8b763', ['rgba(150,124,44,.45)', 'rgba(232,216,140,.5)', 'rgba(120,136,54,.35)'], 150, 5), barkTile = grain('#7b6446', ['rgba(60,44,26,.5)', 'rgba(160,136,100,.5)'], 120, 7);
  const pat = (tile, k, ox = 0) => { const p = c.createPattern(tile, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, ox, 0])); return p; };
  const P = { moss: pat(mossTile, S / 84 * 0.95), wood: pat(woodTile, S / 84 * 0.55), phloem: pat(phloemTile, S / 84 * 0.34), bark: pat(barkTile, S / 84 * 0.34) };
  const lumps = Array.from({ length: 64 }, (_, i) => fbm(i / 64 * 9, 2.5, 9, 9, 3));

  const band = (side, y0, y1, a, b, fill) => { c.beginPath(); const n = Math.max(2, Math.ceil(Math.abs(y1 - y0) / 0.12)); for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); c.lineTo(X(side * a(y)), Y(y)); } for (let i = n; i >= 0; i--) { const y = lerp(y0, y1, i / n); c.lineTo(X(side * b(y)), Y(y)); } c.closePath(); c.fillStyle = fill; c.fill(); };
  const flatStart = []; { const r = rng(3 * 31 + 7); const at = [0.07, 0.24, 0.45, 0.70]; for (let i = 0; i < 8; i++) flatStart.push([i % 2 ? 1 : -1, RING + at[i >> 1] + 0.05 * r()]); }

  /* v: what to show. ring: cut or not, moss, wrap, state s from the model, strip side, ringHalf */
  function paint(v) {
    const s = v.s, cut = v.cut, half = v.ringHalf || RING, swell = (s.sugar * 0.35 + s.callus * 0.65) * (1 - s.bridge * 0.6); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, canvas.width, canvas.height);
    const edge = y => stemRadius(y) + (cut && y > half ? 0.17 * swell * Math.exp(-Math.pow((y - half) / 0.95, 2)) : 0);
    if (v.moss) {
      c.beginPath(); for (let i = 0; i <= 60; i++) { const y = lerp(5.12, -5.12, i / 60); c.lineTo(X(mossRadius(y)), Y(y)); } for (let i = 60; i >= 0; i--) { const y = lerp(5.12, -5.12, i / 60); c.lineTo(X(-mossRadius(y)), Y(y)); } c.closePath(); c.save(); c.clip(); c.fillStyle = P.moss; c.fillRect(0, 0, canvas.width, canvas.height);
      const w = s.water, wet = smooth(0.35, 0.95, w), dry = smooth(0.42, 0.15, w); c.fillStyle = `rgba(52,46,14,${0.02 + 0.26 * wet})`; c.fillRect(0, 0, canvas.width, canvas.height); if (dry > 0) { c.fillStyle = `rgba(236,222,178,${0.50 * dry})`; c.fillRect(0, 0, canvas.width, canvas.height); }
      let g = c.createRadialGradient(X(0), Y(0), S * 0.6, X(0), Y(0), S * 5.2); g.addColorStop(0, 'rgba(20,16,4,.42)'); g.addColorStop(0.35, 'rgba(20,16,4,.10)'); g.addColorStop(0.75, 'rgba(20,16,4,0)'); g.addColorStop(1, 'rgba(20,16,4,.24)'); c.fillStyle = g; c.fillRect(0, 0, canvas.width, canvas.height);
      if (s.algae > 0 && v.wrap === 'clear') for (const q of [-1, 1]) for (let i = 0; i < 26; i++) { const y = lerp(4.4, -4.6, i / 25), R = mossRadius(y) - 0.05, k = 0.20 + 0.55 * lumps[(i * 5 + (q > 0 ? 9 : 0)) % 64]; g = c.createRadialGradient(X(q * R), Y(y), 0, X(q * R), Y(y), S * k); g.addColorStop(0, `rgba(66,140,44,${0.62 * s.algae})`); g.addColorStop(1, 'rgba(66,140,44,0)'); c.fillStyle = g; c.fillRect(X(q * R) - S, Y(y) - S, 2 * S, 2 * S); }
      c.restore();
    }
    if (v.wrap && v.wrap !== 'none') { const look = { black: ['#0f1113', 0.115], clear: ['#dcecf3', 0.075], foil: ['#b9c0c4', 0.085] }[v.wrap]; for (const q of [-1, 1]) { const line = (col, w, off) => { c.strokeStyle = col; c.lineWidth = w * S; c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 90; i++) { const y = lerp(6.9, -6.9, i / 90), ay = Math.abs(y), R = ay < TIE_Y ? Math.max(mossRadius(Math.min(ay, 5.14)) + 0.09, stemRadius(y) + 0.12) : stemRadius(y) + 0.12 + 0.95 * smooth(TIE_Y, 6.9, ay) * (v.foil ? 0.06 : 0.95); c.lineTo(X(q * (R + off)), Y(y)); } c.stroke(); }; if (v.wrap === 'clear') { line('rgba(70,96,108,.55)', 0.125, 0); } line(look[0], look[1], 0); if (v.wrap !== 'black') line('rgba(255,255,255,.8)', 0.022, 0.02); else line('rgba(150,160,170,.35)', 0.02, 0.035); for (const y of [TIE_Y, -TIE_Y]) { c.fillStyle = '#3f8f4f'; c.beginPath(); c.arc(X(q * (stemRadius(y) + 0.20)), Y(y), 0.11 * S, 0, 7); c.fill(); }
      if (v.foil) { const over = (col, w, off) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let i = 0; i <= 120; i++) { const y = lerp(7.3, -7.3, i / 120), ay = Math.abs(y), R = lerp(mossRadius(Math.min(ay, 5.0)) + 0.24, stemRadius(y) + 0.32, smooth(4.7, 6.1, ay)) + 0.03 * Math.sin(i * 2.3) + off; c.lineTo(X(q * R), Y(y)); } c.stroke(); }; over('#7d868b', 0.12, 0); over('#cfd5d8', 0.085, 0); over('rgba(255,255,255,.95)', 0.025, 0.02); } } }
    // stem tissues
    const top = FACE_H / 2, pieces = cut ? [[top, half], [-half, -top]] : [[top, -top]];
    c.fillStyle = P.wood; c.fillRect(X(-R_WOOD), 0, 2 * R_WOOD * S, canvas.height);
    for (const q of [-1, 1]) for (const [a, b] of pieces) { band(q, a, b, () => R_WOOD, y => edge(y), P.bark); band(q, a, b, () => R_WOOD, y => edge(y) - 0.055, P.phloem); }
    let g = c.createLinearGradient(X(-R_BARK), 0, X(R_BARK), 0); g.addColorStop(0, 'rgba(40,26,8,.26)'); g.addColorStop(0.3, 'rgba(40,26,8,.02)'); g.addColorStop(0.5, 'rgba(255,255,255,.10)'); g.addColorStop(0.7, 'rgba(40,26,8,.02)'); g.addColorStop(1, 'rgba(40,26,8,.26)'); c.fillStyle = g; c.fillRect(X(-R_WOOD), 0, 2 * R_WOOD * S, canvas.height);
    g = c.createLinearGradient(X(-R_PITH), 0, X(R_PITH), 0); g.addColorStop(0, '#d8cb9d'); g.addColorStop(0.5, '#f5efd9'); g.addColorStop(1, '#d8cb9d'); c.fillStyle = g; c.fillRect(X(-R_PITH), 0, 2 * R_PITH * S, canvas.height);
    c.fillStyle = 'rgba(150,130,80,.30)'; for (let i = 0; i < 190; i++) { const y = (i * 0.0807) % FACE_H, x = (noiseTable[i * 7] - 0.5) * 0.24; c.beginPath(); c.arc(X(x), y * S, 0.026 * S, 0, 7); c.fill(); }
    const camb = (q, a, b) => { c.fillStyle = '#5ea52f'; c.fillRect(X(q * R_WOOD) - 0.028 * S, Y(a), 0.056 * S, (a - b) * S); };
    for (const q of [-1, 1]) for (const [a, b] of pieces) camb(q, a, b); if (cut && v.film) { if (v.film[0]) camb(-1, half, -half); if (v.film[1]) camb(1, half, -half); } if (v.stripSide && s.bridge < 1) camb(v.stripSide, half, -half);
    if (cut) for (const q of [-1, 1]) {                       // raw cut edges darken as they seal
      c.fillStyle = `rgba(92,62,26,${0.55 + 0.3 * smooth(0, 6, s.d)})`; c.fillRect(Math.min(X(q * R_WOOD), X(q * edge(half + 0.01))), Y(half) - 0.02 * S, (edge(half + 0.01) - R_WOOD) * S, 0.04 * S); c.fillRect(Math.min(X(q * R_WOOD), X(q * R_BARK)), Y(-half) - 0.02 * S, (R_BARK - R_WOOD) * S, 0.05 * S);
    }
    if (cut && s.rot > 0.1) for (const q of [-1, 1]) {        // rot spreads from the cut edge
      const k = smooth(0.1, 0.9, s.rot); g = c.createRadialGradient(X(q * 0.74), Y(half), 0.05 * S, X(q * 0.74), Y(half), (0.35 + 0.75 * k) * S); g.addColorStop(0, `rgba(46,26,8,${0.85 * k})`); g.addColorStop(0.45, `rgba(70,42,14,${0.62 * k})`); g.addColorStop(1, 'rgba(70,42,14,0)'); c.fillStyle = g; c.fillRect(X(q * 0.74) - 1.2 * S, Y(half) - 1.2 * S, 2.4 * S, 2.4 * S);
    }
    // new bark across the gap
    if (cut && s.bridge > 0.02) for (const q of v.stripSide ? [v.stripSide] : [-1, 1]) { const len = 2 * half * clamp(s.bridge * 1.12), done = smooth(0.7, 1, s.bridge), y1 = half - len, body = y => R_WOOD + 0.17 * (1 - 0.35 * (1 - done)) * (s.bridge < 0.9 ? Math.sqrt(clamp((y - y1) / 0.25)) : 1); band(q, half, y1, () => R_WOOD, body, '#a79a52'); band(q, half, y1, () => R_WOOD + 0.01, y => body(y) - 0.05, P.phloem); camb(q, half, y1); }
    // callus
    if (cut && s.callus > 0.03) for (const q of [-1, 1]) {
      if (v.stripSide === q && s.bridge > 0.25) continue; const k = s.callus * (1 - 0.5 * s.bridge), cx = 0.735, cy = half - 0.03 - 0.10 * k, n = 34, pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, l = 0.74 + 0.60 * lumps[(i * 2 + (q > 0 ? 17 : 0)) % 64]; pts.push([cx + Math.cos(a) * (0.05 + 0.25 * k) * l, cy + Math.sin(a) * (0.05 + 0.38 * k) * l]); }
      c.beginPath(); pts.forEach((p, i) => { const m = pts[(i + 1) % n]; const mx = (p[0] + m[0]) / 2, my = (p[1] + m[1]) / 2; if (!i) c.moveTo(X(q * mx), Y(my)); else c.quadraticCurveTo(X(q * p[0]), Y(p[1]), X(q * mx), Y(my)); }); c.closePath(); c.save(); g = c.createRadialGradient(X(q * (cx - 0.05)), Y(cy + 0.1), 0.02 * S, X(q * cx), Y(cy), 0.5 * S); const rot = s.rot; g.addColorStop(0, rot > 0.3 ? '#8a6a3c' : '#fbf3cd'); g.addColorStop(1, rot > 0.3 ? '#4c3418' : '#d9c983'); c.fillStyle = g; c.fill(); c.clip(); c.strokeStyle = rot > 0.3 ? 'rgba(40,24,8,.5)' : 'rgba(150,126,54,.5)'; c.lineWidth = Math.max(0.6, 0.012 * S); for (let i = 0; i < 90; i++) { const a = i * 2.4, R = Math.sqrt(i / 90) * 0.5; c.beginPath(); c.arc(X(q * (cx + Math.cos(a) * R)), Y(cy + Math.sin(a) * R), 0.038 * S, 0, 7); c.stroke(); } c.restore(); c.strokeStyle = 'rgba(120,98,40,.55)'; c.lineWidth = 0.016 * S; c.beginPath(); pts.forEach((p, i) => { const m = pts[(i + 1) % n], mx = (p[0] + m[0]) / 2, my = (p[1] + m[1]) / 2; if (!i) c.moveTo(X(q * mx), Y(my)); else c.quadraticCurveTo(X(q * p[0]), Y(p[1]), X(q * mx), Y(my)); }); c.closePath(); c.stroke();
    }
    map.needsUpdate = true;
  }

  /* root initials: small domes that push out from the cambium */
  const domes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3d2', roughness: 0.5 }), 8), cores = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: '#d98a2b', roughness: 0.6 }), 8); domes.frustumCulled = cores.frustumCulled = false; group.add(domes, cores);
  function initials(s, show) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); domes.visible = cores.visible = show && s.initials > 0.03; if (!domes.visible) return;
    flatStart.forEach(([side, y], i) => { const k = clamp(s.initials * 1.3 - (i >> 1) * 0.10), L = k > 0.02 ? 0.05 + 0.13 * k : 1e-4, W = k > 0.02 ? 0.035 + 0.032 * k : 1e-4; q.setFromAxisAngle(V3(0, 0, 1), side > 0 ? -0.3 : 0.3); m.compose(V3(side * (0.645 + L * 0.8), y, 0.12), q, V3(L, W, 0.06)); domes.setMatrixAt(i, m); m.compose(V3(side * (0.645 + L * 1.35), y - L * 0.16, 0.165), q, V3(L * 0.24, W * 0.42, 0.03)); cores.setMatrixAt(i, m); });
    domes.instanceMatrix.needsUpdate = cores.instanceMatrix.needsUpdate = true;
  }

  /* moving water, sugar and auxin */
  const dot = draw => { const t = makeCanvas(64, 64), x = t.getContext('2d'); draw(x); const m = new THREE.CanvasTexture(t); m.colorSpace = THREE.SRGBColorSpace; return m; };
  const ball = (x, a, b, path) => { const g = x.createRadialGradient(25, 22, 3, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.25, a); g.addColorStop(1, b); x.beginPath(); path(x); x.closePath(); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(20,20,20,.38)'; x.stroke(); };
  const looks = { water: dot(x => ball(x, '#6FA3D0', '#2A5C8A', q => { q.moveTo(32, 4); q.bezierCurveTo(44, 22, 54, 30, 54, 42); q.arc(32, 41, 20, 0.05, Math.PI - 0.05); q.bezierCurveTo(10, 30, 20, 22, 32, 4); })), sugar: dot(x => ball(x, '#FFCE00', '#E0B400', q => { for (let i = 0; i < 6; i++) q.lineTo(32 + 25 * Math.cos(i * 1.0472), 32 + 25 * Math.sin(i * 1.0472)); })), auxin: dot(x => ball(x, '#D9614F', '#B23A2B', q => { q.moveTo(32, 58); q.lineTo(5, 12); q.lineTo(59, 12); })) };
  const cloud = (n, look, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: looks[look], size, transparent: true, alphaTest: 0.15, depthWrite: false, toneMapped: false })); p.frustumCulled = false; p.renderOrder = 8; group.add(p); return p; };
  const NW = 44, NS = 30, PILE = 54, water = cloud(NW, 'water', 0.23 * PX), sugar = cloud(NS + PILE, 'sugar', 0.17 * PX), auxin = cloud(NS + PILE, 'auxin', 0.17 * PX), R0 = rng(91);
  const wp = Array.from({ length: NW }, (_, i) => [(i % 2 ? 1 : -1) * (0.21 + 0.28 * R0()), R0() * 15.2, 0.85 + 0.3 * R0()]), sp = Array.from({ length: NS }, (_, i) => [i % 2 ? 1 : -1, i / NS + 0.02 * R0(), R0()]), ap = Array.from({ length: NS }, (_, i) => [i % 2 ? 1 : -1, (i + 0.5) / NS + 0.02 * R0(), R0()]);
  const pileAt = k => Array.from({ length: PILE }, (_, i) => { const q = i % 2 ? 1 : -1, h = Math.pow(i / PILE, 1.25); return [q * (0.665 + 0.14 * R0() * (1 - 0.5 * h)), 0.10 + h * 1.75 + 0.05 * k, R0() * 6.28]; }), sPile = pileAt(0), aPile = pileAt(1);
  function flow(time, v) {
    const s = v.s, half = v.ringHalf || RING, H = FACE_H / 2, W = water.geometry.attributes.position, far = 99; const live = v.cutOff ? 0 : 1;
    wp.forEach((p, i) => W.setXYZ(i, p[0], live ? ((p[1] + time * 1.9 * p[2]) % 15.2) - H : far, 0.08)); W.needsUpdate = true;
    const stream = (obj, set, pile, amount, speed) => { const A = obj.geometry.attributes.position, pass = v.cut ? s.bridge : 1; set.forEach((p, i) => { const through = !v.cut || (pass > 0.05 && (i * 0.618) % 1 < pass && (!v.stripSide || p[0] === v.stripSide)), end = through ? -H : half + 0.25, span = H - end, t = (p[1] + time * speed / span) % 1, y = H - t * span; A.setXYZ(i, p[0] * (0.69 + 0.05 * p[2]), y, 0.09); }); const n = v.cut ? Math.round(PILE * amount * (obj === auxin ? 0.62 : 1)) : 0; pile.forEach((p, i) => { if (i < n) { const sw = 0.10 * s.callus * Math.exp(-Math.pow(p[1] / 0.9, 2)); A.setXYZ(NS + i, p[0] + Math.sign(p[0]) * sw + 0.012 * Math.sin(time * 1.7 + p[2]), half + p[1] + 0.02 * Math.sin(time * 1.3 + p[2] * 2), 0.10); } else A.setXYZ(NS + i, 0, far, 0); }); A.needsUpdate = true; };
    stream(sugar, sp, sPile, s.sugar, 1.05); stream(auxin, ap, aPile, clamp(s.auxin), 1.05);
  }
  return { group, face, canvas, paint, flow, initials, water, sugar, auxin };
}
