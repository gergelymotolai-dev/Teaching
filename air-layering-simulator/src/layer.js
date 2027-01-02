/* ------------------------------------------------------------------
   THE LAYER
   Everything on the 6 inches of bare stem: the ring of bark, the green
   film of cambium, hormone, callus, roots, moss and the wrap.
------------------------------------------------------------------- */
const TIE_Y = 5.3, MOSS_R = 3.75;
function mossRadius(y) { const k = clamp(Math.abs(y) / 5.15); return 0.86 + (MOSS_R - 0.86) * Math.pow(Math.max(0, 1 - Math.pow(k, 2.5)), 0.62); }

/* ---------- roots ---------- */
const ROOT_MAX = 30, LATERALS = 6, ROWS = ROOT_MAX * (1 + LATERALS), STEP = 0.34;
function keepIn(p, flat, pad) {              // never outside the wrap, never inside the stem
  p.y = clamp(p.y, -4.55, 4.3); const rad = flat ? Math.abs(p.x) : Math.hypot(p.x, p.z), hi = mossRadius(p.y) - pad, lo = flat ? 0.98 : 0.90, want = clamp(rad, lo, Math.max(lo, hi)); if (rad > 1e-4 && want !== rad) { p.x *= want / rad; if (!flat) p.z *= want / rad; }
}
function rootPath(i, r, flat) {
  const side = i % 2 ? 1 : -1, P = [], d = V3(0, 0, 0), p = V3(0, 0, 0), a = i * 2.39996 + r() * 0.7;
  if (flat) { p.set(side * 0.645, RING + 0.04 + (i >> 1) * 0.085 + r() * 0.04, 0.12 + 0.25 * r()); const t = -0.95 * r() * r() * 1.6 - 0.05 + 0.25 * (i % 5 === 3); d.set(side * Math.cos(t), Math.sin(t), 0); }
  else { const y = RING + 0.02 + 0.6 * r() * r(), R = R_BARK * 0.86; p.set(Math.sin(a) * R, y, Math.cos(a) * R); d.set(Math.sin(a), -0.15 - 0.7 * r(), Math.cos(a)).normalize(); }
  const turn = r() < 0.5 ? -1 : 1, pad = flat ? 0.16 + 0.30 * r() : (i % 4 === 3 ? 0.10 : 0.01) + (i % 4 === 3 ? 0.30 : 0.10) * r() * r(), pull = flat ? 0.010 + 0.040 * r() : 0.030, lo = -4.2 + 2.9 * r(), hi = 3.4 - 1.2 * r(); let wob = r() * 6; const wv = 0.20 + r() * 0.26, sway = (flat ? 0.10 : 0.05) * (0.6 + 0.8 * r());
  const press = !flat && i % 4 !== 3; let on = false;                    // three out of four end up pressed against the plastic
  for (let k = 0; k < 72; k++) {
    P.push(p.clone()); wob += wv; const w = k < 3 ? 0.03 : flat ? 0.22 : 0.18;
    d.x += (r() - 0.5) * w * 1.4 + Math.sin(wob) * sway; d.y += (r() - 0.5) * w + Math.cos(wob * 0.8) * sway - pull; if (!flat) d.z += (r() - 0.5) * w * 1.4;
    const rad = flat ? Math.abs(p.x) : Math.hypot(p.x, p.z), R = mossRadius(p.y) - pad, nx = flat ? side : p.x / (rad || 1), nz = flat ? 0 : p.z / (rad || 1), zone = flat ? 1.1 : 0.7;
    if (k > 2) {
      const wall = smooth(R - zone, R, rad), stem = k > 5 ? smooth(flat ? 1.9 : 1.5, 0.95, rad) : 0, floor = smooth(lo + 1.1, lo, p.y), roof = smooth(hi - 1.0, hi, p.y), out = d.x * nx + d.z * nz;
      if (out > 0) { d.x -= nx * out * wall; d.z -= nz * out * wall; }                         // slide along the plastic
      d.x += nx * (0.42 * stem - 0.16 * wall - (flat ? 0.20 * floor : 0)); d.z += nz * (0.42 * stem - 0.16 * wall); d.y += 0.34 * floor - 0.34 * roof;
      if (!flat) { d.x += nz * turn * 0.17 * wall; d.z -= nx * turn * 0.17 * wall; }
    }
    if (press && k > 2 && !on) { d.x += nx * 0.16; d.z += nz * 0.16; on = rad > R - 0.30; }
    if (on) { const o = d.x * nx + d.z * nz; d.x -= nx * o; d.z -= nz * o; }
    d.normalize(); p.addScaledVector(d, STEP); if (k > 3) keepIn(p, flat, pad * 0.6);
    if (on) { const q = Math.hypot(p.x, p.z), want = mossRadius(p.y) - pad; p.x *= lerp(1, want / q, 0.6); p.z *= lerp(1, want / q, 0.6); }
  }
  return P;
}
function buildRoots(seed, flat, clip) {
  const r = rng(seed * 31 + (flat ? 7 : 3)), pos = [], nor = [], info = [], rad = [], idx = [];
  const tube = (P, R, sides, row, step) => {
    let N = V3(0, 0, 1), base = pos.length / 3, T0 = null; const B = V3(0, 0, 0), T = V3(0, 0, 0);
    for (let k = 0; k < P.length; k++) {
      T.copy(P[Math.min(P.length - 1, k + 1)]).sub(P[Math.max(0, k - 1)]).normalize(); if (!T0 && Math.abs(T.z) > 0.9) N.set(0, 1, 0); T0 = T;
      N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
      for (let q = 0; q < sides; q++) { const a = q / sides * 6.28318, c = Math.cos(a), s = Math.sin(a); pos.push(P[k].x, P[k].y, P[k].z); nor.push(N.x * c + B.x * s, N.y * c + B.y * s, N.z * c + B.z * s); info.push(k * step, row); rad.push(R); }
      if (k) for (let q = 0; q < sides; q++) { const a = base + (k - 1) * sides + q, b = base + (k - 1) * sides + (q + 1) % sides; idx.push(a, b, b + sides, a, b + sides, a + sides); }
    }
  };
  const from = [], paths = [];                     // where each lateral leaves its parent, and the way each root goes
  for (let i = 0; i < ROOT_MAX; i++) {
    const P = rootPath(i, r, flat); paths.push(P); tube(P, 0.072 + 0.022 * r(), 7, i, STEP);
    for (let j = 0; j < LATERALS; j++) {
      const k = Math.min(64, Math.round((1.9 + j * 2.2 + r() * 1.2) / STEP)), p = P[k].clone(), t = P[k + 1].clone().sub(P[k]).normalize(), s = V3(r() - 0.5, r() - 0.7, flat ? 0 : r() - 0.5).cross(t).normalize(); if (flat) { s.set(-t.y, t.x, 0).multiplyScalar(r() < 0.5 ? 1 : -1); }
      const d = s.multiplyScalar(0.9).addScaledVector(t, 0.5).normalize(), Q = [];
      for (let m = 0; m < 15; m++) { Q.push(p.clone()); d.x += (r() - 0.5) * 0.4; d.y += (r() - 0.5) * 0.4 - 0.04; if (!flat) d.z += (r() - 0.5) * 0.4; d.normalize(); p.addScaledVector(d, 0.30); keepIn(p, flat, 0.13); }
      const row = ROOT_MAX + i * LATERALS + j; tube(Q, 0.030 + 0.010 * r(), 4, row, 0.30); from.push([i, k * STEP, 0.34 + 0.25 * r()]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2)); g.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 1)); g.setIndex(idx);
  const data = new Float32Array(ROWS), lens = new THREE.DataTexture(data, ROWS, 1, THREE.RedFormat, THREE.FloatType); lens.needsUpdate = true;
  const brown = { value: 0 }, uLen = { value: lens };
  const grow = s => { s.uniforms.uLen = uLen; s.vertexShader = 'uniform sampler2D uLen; attribute vec2 aInfo; attribute float aRad; varying float vD;\n' + s.vertexShader.replace('#include <begin_vertex>', 'float L = texelFetch(uLen, ivec2(int(aInfo.y + 0.5), 0), 0).r; vD = L - aInfo.x; float rr = aRad * (0.82 + 0.30 * clamp(vD / 9.0, 0.0, 1.0)) * pow(clamp(vD / 0.30, 0.0, 1.0), 0.5); vec3 transformed = position + normal * rr;'); };
  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.48, sheen: 0.25, clippingPlanes: clip || [] });
  mat.onBeforeCompile = s => { grow(s); s.uniforms.uBrown = brown; s.fragmentShader = 'varying float vD; uniform float uBrown;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if (vD <= 0.0) discard; vec3 tip = vec3(0.84,0.71,0.29), young = vec3(0.80,0.67,0.43), old = vec3(0.42,0.245,0.10);
    diffuseColor.rgb = mix(mix(tip, young, smoothstep(0.15, 1.1, vD)), old, smoothstep(3.5, 13.0, vD) * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20,0.12,0.06), uBrown);`); };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = grow;
  const mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const shown = L => L > 0 ? Math.min(23.5, L + 0.25 + (flat ? 0 : 1.05 * smooth(0, 2.6, L))) : 0;      // a root that is 2.6 cm long touches the plastic
  return { mesh, tip: (i, len) => len > 2.6 && paths[i] && i % 4 !== 3 ? paths[i][Math.min(71, Math.round((shown(len) - 0.5) / STEP))] : null, set(lengths, dead) { for (let i = 0; i < ROOT_MAX; i++) data[i] = shown(lengths[i] || 0); for (let k = 0; k < from.length; k++) { const [p, s, f] = from[k]; data[ROOT_MAX + k] = clamp(((lengths[p] || 0) - s - 2.4) * f, 0, 4.2); } brown.value = dead || 0; lens.needsUpdate = true; } };
}

/* ---------- twist tie ---------- */
function twistTie(color) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40), m); ring.rotation.x = Math.PI / 2; g.add(ring); g.userData.ring = ring;
  for (const s of [0, Math.PI]) { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 15 + s, q = 0.10 * (t < 0.75 ? 1 : 1 + (t - 0.75) * 9); P.push(V3(0.85 * 0 + Math.cos(a) * q, -t * 0.9 + Math.sin(a) * q * 0.3, 1.0 + t * 1.5 + Math.sin(a) * q)); } const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.055, 6), m); t.castShadow = true; g.add(t); }
  ring.castShadow = true; return g;
}

function buildLayer(T, clip, plant) {
  const top = new THREE.Group(), low = new THREE.Group(), film = new THREE.Group(); plant.top.add(top); plant.low.add(low);
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ clippingPlanes: clip, clipShadows: true }, o));
  const add = (m, g = top, cast = true) => { m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };

  /* wood core; it stays with the top when the student cuts below it */
  const wood = add(new THREE.Mesh(gridGeometry(48, 6, (u, v, o) => { const a = u * 6.28318; o.x = Math.sin(a) * R_WOOD; o.z = Math.cos(a) * R_WOOD; o.y = lerp(-RING - 0.03, RING + 0.03, v); }, true), std({ map: T.wood, bumpMap: T.woodB, bumpScale: 0.5, roughness: 0.78 })));

  /* green film of cambium, wiped off where the student scrapes */
  const FW = 1024, FH = 640, filmCanvas = makeCanvas(FW, FH), fx = filmCanvas.getContext('2d', { willReadFrequently: false }), filmTex = new THREE.CanvasTexture(filmCanvas); filmTex.colorSpace = THREE.SRGBColorSpace; filmTex.wrapS = THREE.RepeatWrapping;
  const filmMat = new THREE.MeshPhysicalMaterial({ map: filmTex, transparent: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, clippingPlanes: clip, polygonOffset: true, polygonOffsetFactor: -1, envMapIntensity: 1.1 });
  const filmMesh = add(new THREE.Mesh(gridGeometry(48, 6, (u, v, o) => { const a = u * 6.28318; o.x = Math.sin(a) * (R_WOOD + 0.006); o.z = Math.cos(a) * (R_WOOD + 0.006); o.y = lerp(-RING, RING, v); }, true), filmMat), top, false);
  const GA = 48, GH = 12, green = new Float32Array(GA * GH);
  const cambium = {
    green, GA, GH,
    fill() {
      green.fill(1); fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, FW, FH); const r = rng(14);
      fx.fillStyle = 'rgba(158,190,92,.88)'; fx.fillRect(0, 0, FW, FH);
      for (let i = 0; i < 420; i++) { const x = r() * FW, y = r() * FH, w = 2 + r() * 9, h = 60 + r() * 260; fx.fillStyle = ['rgba(120,160,62,.28)', 'rgba(198,216,140,.26)', 'rgba(96,142,52,.22)'][i % 3]; for (const d of [-FW, 0]) fx.fillRect(x + d, y - h / 2, w, h); }
      filmTex.needsUpdate = true;
    },
    clear() { green.fill(0); fx.clearRect(0, 0, FW, FH); filmTex.needsUpdate = true; },
    /* angle in radians, y in cm */
    wipe(a0, y0, a1, y1, strength = 0.72, rad = 0.27) {
      let da = a1 - a0; da -= Math.round(da / 6.28318) * 6.28318; const n = Math.max(1, Math.ceil(Math.hypot(da * R_WOOD, y1 - y0) / 0.07)), per = FW / (6.28318 * R_WOOD), perY = FH / (2 * RING); fx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i <= n; i++) {
        const a = a0 + da * i / n, y = lerp(y0, y1, i / n), u = ((a / 6.28318) % 1 + 1) % 1, X = u * FW, Y = (1 - (y + RING) / (2 * RING)) * FH, R = rad * per, g = k => { const q = fx.createRadialGradient(k, Y, R * 0.25, k, Y, R); q.addColorStop(0, `rgba(0,0,0,${strength * 0.5})`); q.addColorStop(0.75, `rgba(0,0,0,${strength * 0.34})`); q.addColorStop(1, 'rgba(0,0,0,0)'); fx.fillStyle = q; fx.fillRect(k - R, Y - R * perY / per, R * 2, R * 2 * perY / per); };
        for (const k of [X - FW, X, X + FW]) if (k > -R && k < FW + R) g(k);
        for (let j = 0; j < GH; j++) for (let c = 0; c < GA; c++) { let e = (c + 0.5) / GA * 6.28318 - a; e -= Math.round(e / 6.28318) * 6.28318; const q = Math.hypot(e * R_WOOD, (j + 0.5) / GH * 2 * RING - RING - y); if (q < rad) green[j * GA + c] = Math.max(0, green[j * GA + c] - strength * 0.34 * (1 - 0.5 * q / rad)); }
      }
      filmTex.needsUpdate = true;
    },
    /* share still green, per sixteenth of a turn and overall, and whether a strip runs top to bottom */
    read() {
      const col = []; let sum = 0; for (let c = 0; c < GA; c++) { let s = 0; for (let j = 0; j < GH; j++) s += green[j * GA + c] > 0.42 ? 1 : 0; col.push(s / GH); sum += s / GH; }
      const seen = new Uint8Array(GA * GH), q = []; for (let c = 0; c < GA; c++) if (green[c] > 0.42) { seen[c] = 1; q.push(c); }
      let strip = null; while (q.length) { const k = q.pop(), c = k % GA, j = (k - c) / GA; if (j === GH - 1) { strip = (c + 0.5) / GA * 6.28318; break; } for (const [x, y] of [[c, j + 1], [c + 1, j], [c - 1, j], [c, j - 1], [c + 1, j + 1], [c - 1, j + 1]]) { if (y < 0 || y >= GH) continue; const n = y * GA + ((x + GA) % GA); if (!seen[n] && green[n] > 0.42) { seen[n] = 1; q.push(n); } } }
      return { left: sum / GA, col, strip };
    },
    leaveStrip(a) { this.fill(); for (let c = 0; c < 24; c++) { const t = a + 0.5 + c / 23 * (6.28318 - 1.0); for (let k = 0; k < 3; k++) this.wipe(t, -RING, t, RING, 1, 0.26); } }
  };

  /* cut faces above and below the ring */
  const face = (up, g) => { const geo = new THREE.RingGeometry(R_WOOD - 0.01, R_BARK + 0.012, 56, 6), c = [], P = geo.attributes.position, tone = [[0.45, 0.62, 0.20], [0.72, 0.74, 0.42], [0.74, 0.70, 0.46], [0.66, 0.56, 0.34], [0.50, 0.38, 0.22], [0.34, 0.25, 0.15], [0.30, 0.22, 0.14]]; for (let i = 0; i < P.count; i++) { const t = tone[Math.min(6, Math.round((Math.hypot(P.getX(i), P.getY(i)) - R_WOOD) / 0.18 * 6))]; c.push(...t); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = add(new THREE.Mesh(geo, std({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide })), g); m.rotation.x = up ? Math.PI / 2 : -Math.PI / 2; m.position.y = up ? RING : -RING; return m; };
  const faceTop = face(true, top), faceLow = face(false, low);

  /* the ring of bark that comes off. open: 0 on the stem, 1 off and away */
  const SLIT = 0.42, ringOuter = new THREE.Mesh(gridGeometry(56, 8, () => {}, false), plant.bark.clone()), ringInner = new THREE.Mesh(gridGeometry(56, 9, () => {}, false), std({ vertexColors: true, roughness: 0.28, side: THREE.DoubleSide })); ringOuter.material.side = THREE.DoubleSide; ringOuter.material.onBeforeCompile = () => {}; ringOuter.material.clippingPlanes = clip;
  const ringBark = new THREE.Group(); ringBark.add(ringOuter, ringInner); ringOuter.castShadow = ringInner.castShadow = ringOuter.receiveShadow = ringInner.receiveShadow = true; low.add(ringBark);
  function bendRing(p) {
    const un = smooth(0, 0.62, p), rho = R_BARK * (1 + un * un * 5.2), mid = SLIT + Math.PI, nx = Math.sin(mid), nz = Math.cos(mid), tx = Math.cos(mid), tz = -Math.sin(mid);
    const put = (g, lift, wrapV) => { const A = g.attributes.position, { nu, nv } = g.userData; for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const f = (i / nu - 0.5) * 6.28318 * R_BARK / rho * (1 - 0.006 * Math.min(1, p * 12)), [y, d] = wrapV(j / nv), q = rho + lift + d; A.setXYZ(k, nx * (R_BARK - rho) + nx * q * Math.cos(f) + tx * q * Math.sin(f), y, nz * (R_BARK - rho) + nz * q * Math.cos(f) + tz * q * Math.sin(f)); } A.needsUpdate = true; gridNormals(g); };
    const e = RING + 0.006 - 0.016 * Math.min(1, p * 12); put(ringOuter.geometry, 0, v => [lerp(-e, e, v), (stemRadius(lerp(-RING, RING, v)) - R_BARK)]);
    put(ringInner.geometry, 0, v => v < 0.12 ? [-RING + 0.01, lerp(-0.005, -0.17, v / 0.12)] : v > 0.88 ? [RING - 0.01, lerp(-0.17, -0.005, (v - 0.88) / 0.12)] : [lerp(-RING + 0.01, RING - 0.01, (v - 0.12) / 0.76), -0.17]);
    const go = smooth(0.30, 1, p); ringBark.position.set(go * 7.5, -go * go * 9, go * 4.5); ringBark.rotation.set(go * 0.5, go * 0.9, -go * 0.7); ringBark.visible = p < 1;
  }
  { const U = ringOuter.geometry.attributes.uv, { nu, nv } = ringOuter.geometry.userData; for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) U.setXY(k, SLIT / 6.28318 + i / nu, lerp(-RING, RING, j / nv) / 11); const C = ringInner.geometry.attributes.color, V = ringInner.geometry.userData; for (let j = 0, k = 0; j <= V.nv; j++) for (let i = 0; i <= V.nu; i++, k++) { const e = j === 0 || j === V.nv; C.setXYZ(k, e ? 0.34 : 0.76, e ? 0.26 : 0.78, e ? 0.15 : 0.50); } }
  bendRing(0);

  /* knife lines around the stem, drawn as the blade travels */
  const CUT_FROM = -1.9, circle = Array.from({ length: 49 }, (_, i) => { const a = CUT_FROM + i / 48 * 6.28318; return V3(Math.sin(a) * (R_BARK + 0.006), 0, Math.cos(a) * (R_BARK + 0.006)); });
  const cutLine = (y, g) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(circle), 96, 0.020, 6), std({ color: '#3b3a1c', roughness: 0.5 })); m.position.y = y; m.visible = false; g.add(m); return m; };
  const cutTop = cutLine(RING, low), cutLow = cutLine(-RING, low), slit = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2 * RING, 0.03), std({ color: '#3b3a1c', roughness: 0.5 })); slit.position.set(Math.sin(SLIT) * (R_BARK + 0.004), 0, Math.cos(SLIT) * (R_BARK + 0.004)); slit.rotation.y = SLIT; slit.visible = false; low.add(slit);
  const arc = (m, t) => { m.visible = t > 0; m.geometry.setDrawRange(0, Math.floor(96 * clamp(t)) * 36); };

  /* milky latex beads out of the cut bark */
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#fffef8', roughness: 0.18, clearcoat: 1, clippingPlanes: clip }), 46), beadAt = []; { const r = rng(6); for (let i = 0; i < 46; i++) { const up = i % 2; beadAt.push([r() * 6.28, up ? RING + 0.02 : -RING + 0.02, 0.035 + r() * 0.055, r(), up]); } } low.add(beads);
  function latex(k) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); beads.visible = k > 0.01; beadAt.forEach(([a, y, s, t, up], i) => { const g = smooth(t * 0.5, t * 0.5 + 0.5, k) * s, run = up ? 1.2 + t * 2.2 * k : 1; m.compose(V3(Math.sin(a) * (R_BARK - 0.02), y - (up ? g * run * 0.9 : -0.01), Math.cos(a) * (R_BARK - 0.02)), q, V3(g, g * run, g)); beads.setMatrixAt(i, m); }); beads.instanceMatrix.needsUpdate = true; }
  latex(0);

  /* hormone powder, painted around the upper edge */
  const PW = 768, PH = 96, powCanvas = makeCanvas(PW, PH), px = powCanvas.getContext('2d'), powTex = new THREE.CanvasTexture(powCanvas); powTex.colorSpace = THREE.SRGBColorSpace; powTex.wrapS = THREE.RepeatWrapping;
  const powMat = std({ map: powTex, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide });
  const powder = add(new THREE.Mesh(gridGeometry(56, 12, (u, v, o) => { const a = u * 6.28318, t = v * 3, R = t < 1 ? R_WOOD + 0.012 : t < 2 ? lerp(R_WOOD + 0.012, R_BARK + 0.014, t - 1) : stemRadius(RING + 0.42 * (t - 2)) + 0.012, y = t < 1 ? RING - 0.5 * (1 - t) : t < 2 ? RING - 0.012 : RING + 0.42 * (t - 2); o.x = Math.sin(a) * R; o.y = y; o.z = Math.cos(a) * R; }, true), powMat), top, false);
  const dusted = new Float32Array(32);
  const hormone = {
    dusted, clear() { px.clearRect(0, 0, PW, PH); dusted.fill(0); powTex.needsUpdate = true; },
    dust(a, amount = 1) { const u = ((a / 6.28318) % 1 + 1) % 1, r = Math.random; for (let i = 0; i < 240 * amount; i++) { const x = (u * PW + (r() + r() + r() - 1.5) * 62 + PW) % PW, y = PH * clamp(0.42 + (r() + r() - 1) * 0.42, 0.03, 0.97), s = 0.6 + r() * 2.1; px.fillStyle = `rgba(${246 + r() * 9 | 0},${238 + r() * 12 | 0},${232 + r() * 12 | 0},${0.35 + 0.6 * r()})`; px.beginPath(); px.arc(x, y, s, 0, 7); px.fill(); } for (let k = 0; k < 32; k++) { let d = (k + 0.5) / 32 - u; d -= Math.round(d); dusted[k] = clamp(dusted[k] + 0.34 * amount * Math.exp(-(d * d) / 0.0026)); } powTex.needsUpdate = true; },
    done() { return dusted.reduce((a, x) => a + (x > 0.5 ? 1 : 0), 0) / 32; }
  };

  /* callus: a lumpy collar of pale wound tissue on the upper edge */
  const lump = (() => { const r = rng(19), t = []; for (let i = 0; i < 65 * 17; i++) t.push(0); return (i, j) => fbm(i / 64 * 11, j / 16 * 5 + 3, 11, 5, 3); })();
  const callusMesh = add(new THREE.Mesh(gridGeometry(64, 16, () => {}, true), std({ vertexColors: true, roughness: 0.62, bumpMap: T.grain, bumpScale: 0.7 })));
  function setCallus(k, rot) {
    callusMesh.visible = k > 0.02; if (!callusMesh.visible) return; const g = callusMesh.geometry, A = g.attributes.position, C = g.attributes.color;
    for (let j = 0, n = 0; j <= 16; j++) for (let i = 0; i <= 64; i++, n++) { const a = i / 64 * 6.28318, s = j / 16 * 6.28318, l = lump(i % 64, j % 16), lobe = 0.72 + 0.62 * l + 0.10 * Math.sin(a * 5 + 1), rx = (0.045 + 0.20 * k) * lobe, ry = (0.05 + 0.36 * k) * lobe, R = lerp(0.70, 0.755, k) + Math.cos(s) * rx; A.setXYZ(n, Math.sin(a) * R, RING - 0.03 - 0.10 * k + Math.sin(s) * ry, Math.cos(a) * R); const w = clamp((l - 0.35) * 2.2); C.setXYZ(n, lerp(lerp(0.66, 0.86, w), 0.26, rot), lerp(lerp(0.60, 0.80, w), 0.17, rot), lerp(lerp(0.33, 0.55, w), 0.10, rot)); }
    A.needsUpdate = C.needsUpdate = true; gridNormals(g);
  }

  /* new bark that grows across when a strip of cambium was left (or the ring is too narrow) */
  const bridgeMesh = add(new THREE.Mesh(gridGeometry(26, 26, () => {}, false), std({ vertexColors: true, roughness: 0.6, bumpMap: T.grain, bumpScale: 0.4, side: THREE.DoubleSide })));
  function setBridge(k, angle, ringHalf = RING, all = false) {
    bridgeMesh.visible = k > 0.02; if (!bridgeMesh.visible) return; const g = bridgeMesh.geometry, A = g.attributes.position, C = g.attributes.color, w = all ? Math.PI : 0.62;
    for (let j = 0, n = 0; j <= 26; j++) for (let i = 0; i <= 26; i++, n++) {
      const s = (i / 26 - 0.5) * 2, v = j / 26, reach = clamp(k * 1.12), len = 2 * ringHalf * reach, y = ringHalf + 0.04 - v * (len + 0.06), e = all ? 1 : Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 3)), 0.5), tip = reach < 1 ? Math.pow(Math.max(0, 1 - Math.pow(v, 5)), 0.5) : 1, wob = 0.9 + 0.2 * fbm(i / 26 * 5 + 2, j / 26 * 7, 9, 9, 2);
      const R = R_WOOD - 0.02 + 0.205 * e * tip * wob * (0.62 + 0.38 * k), a = angle + s * w * (0.9 + 0.1 * tip); A.setXYZ(n, Math.sin(a) * R, y, Math.cos(a) * R); const o = clamp(k * 1.4 - 0.5 - v * 0.35); C.setXYZ(n, lerp(0.50, 0.36, o), lerp(0.58, 0.33, o), lerp(0.24, 0.17, o)); }
    A.needsUpdate = C.needsUpdate = true; gridNormals(g);
  }

  /* ---------- moss ---------- */
  const mossMat = std({ map: T.moss, bumpMap: T.mossB, bumpScale: 3.5, roughness: 1, side: THREE.DoubleSide }), mossHalf = [], mossGroup = new THREE.Group(); top.add(mossGroup);
  for (const s of [0, 1]) { const g = new THREE.Group(); g.add(add(new THREE.Mesh(gridGeometry(26, 34, (u, v, o) => { const a = s * Math.PI + Math.PI / 2 + u * Math.PI, y = lerp(-5.12, 5.12, v), R = mossRadius(y) * (0.965 + 0.06 * fbm((u + s) * 6, v * 9, 12, 9, 3)); o.x = Math.sin(a) * R; o.y = y; o.z = Math.cos(a) * R; o.u = (u + s) * 1.6; o.v = v * 1.6; }, false), mossMat), g)); mossGroup.add(g); mossHalf.push(g); }
  const strandGeo = (() => { const P = []; for (let i = 0; i <= 7; i++) { const t = i / 7 - 0.5; P.push(V3(t * 1.7, 0.42 * (0.25 - t * t) * 1.6, 0.16 * Math.sin(t * 7))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 7, 0.021, 3); })();
  const strandMat = std({ color: '#ffffff', roughness: 0.95 }), strandCol = ['#b9aa6a', '#d8cb98', '#9aa262', '#8d7b42', '#c8b87c', '#e6dcb4', '#7f8a4c'].map(c => new THREE.Color(c));
  const strands = mossHalf.map((g, s) => { const n = 820, m = new THREE.InstancedMesh(strandGeo, strandMat, n), r = rng(40 + s), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const a = s * Math.PI + Math.PI / 2 + r() * Math.PI, y = (r() - 0.5) * 8.9, R = mossRadius(y) * 0.995, N = V3(Math.sin(a), y * 0.07, Math.cos(a)).normalize(); q.setFromUnitVectors(V3(0, 1, 0), N); q2.setFromAxisAngle(V3(0, 1, 0), r() * 6.28); q.multiply(q2); q2.setFromAxisAngle(V3(1, 0, 0), (r() - 0.5) * 0.9); q.multiply(q2); const k = 0.55 + 0.85 * r(); M.compose(V3(Math.sin(a) * R, y, Math.cos(a) * R), q, V3(k, k, k)); m.setMatrixAt(i, M); m.setColorAt(i, strandCol[(r() * 7) | 0]); } m.castShadow = m.receiveShadow = true; g.add(m); return m; });
  const dryCol = new THREE.Color(1.22, 1.14, 0.98), wetCol = new THREE.Color(0.60, 0.58, 0.42);
  /* away: 1 beside the stem, 0 in place; press: 0 to 1 squeeze */
  function setMoss(show, water, algae = 0, away = 0, press = 0, slim = 1) {
    mossGroup.visible = show; const open = Math.sin(clamp(away) * Math.PI) * 3.4; mossGroup.position.set(smooth(0, 1, away) * 7.6, smooth(0, 1, away) * -0.4, 0); mossHalf[0].position.z = mossHalf[1].position.z = 0;
    mossHalf.forEach((g, s) => { g.position.z = (s ? 1 : -1) * open; g.position.x = 0; }); const k = lerp(1, 0.80, smooth(0, 1, away)); mossGroup.scale.set(k * (1 - 0.20 * press) * slim, k * (1 - 0.06 * press), k * (1 - 0.20 * press) * slim);
    mossMat.color.copy(dryCol).lerp(wetCol, smooth(0.15, 0.95, water)); strandMat.color.copy(mossMat.color); if (algae > 0) { const g = new THREE.Color(0.30, 0.66, 0.20); mossMat.color.lerp(g, algae * 0.60); strandMat.color.lerp(g, algae * 0.66); }
  }

  /* ---------- the wrap ---------- */
  const NA = 120, NY = 64, wrapGeo = gridGeometry(NA, NY, () => {}, true), fold = new Float32Array((NA + 1) * (NY + 1)); for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NA; i++, k++) fold[k] = fbm((i % NA) / NA * 13, j / NY * 6, 13, 6, 3) - 0.5;
  const pleat = a => 0.5 + 0.5 * Math.sin(a * 15 + 1.7 * Math.sin(a * 4)), wrapMats = {
    black: new THREE.MeshPhysicalMaterial({ color: '#0d0e10', roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, normalMap: T.plastic, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide, clippingPlanes: clip, clipShadows: true, envMapIntensity: 1.5 }),
    clear: new THREE.MeshPhysicalMaterial({ color: '#eef7fa', roughness: 0.12, transparent: true, opacity: 0.13, normalMap: T.plastic, normalScale: new THREE.Vector2(0.8, 0.8), side: THREE.DoubleSide, clippingPlanes: clip, envMapIntensity: 2.4, specularIntensity: 1, depthWrite: false }),
    foil: new THREE.MeshPhysicalMaterial({ color: '#e6eaec', emissive: '#17191a', metalness: 0.86, roughness: 0.36, normalMap: T.foil, normalScale: new THREE.Vector2(1, 1), side: THREE.DoubleSide, clippingPlanes: clip, clipShadows: true, envMapIntensity: 1.3 })
  };
  for (const k in wrapMats) { const n = wrapMats[k].normalMap = wrapMats[k].normalMap.clone(); n.repeat.set(k === 'foil' ? 3 : 4, 2); n.needsUpdate = true; }
  const wrapMesh = new THREE.Mesh(wrapGeo, wrapMats.black); wrapMesh.castShadow = wrapMesh.receiveShadow = true; wrapMesh.visible = false; top.add(wrapMesh); wrapMesh.renderOrder = 3;
  const dropMat = new THREE.MeshBasicMaterial({ map: T.drops, transparent: true, opacity: 0.75, side: THREE.DoubleSide, clippingPlanes: clip, depthWrite: false }), drops = new THREE.Mesh(wrapGeo, dropMat); drops.visible = false; drops.renderOrder = 4; drops.scale.set(0.995, 1, 0.995); top.add(drops);
  const ties = [twistTie('#3f8f4f'), twistTie('#3f8f4f')]; ties.forEach((t, i) => { t.position.y = i ? -TIE_Y : TIE_Y; t.rotation.y = i ? -0.5 : 0.5; t.visible = false; top.add(t); });
  const shineMat = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.09, specularIntensity: 1, normalMap: wrapMats.clear.normalMap, normalScale: new THREE.Vector2(1.0, 1.0), transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.FrontSide, clippingPlanes: clip, depthWrite: false, envMapIntensity: 2.6 }), shine = new THREE.Mesh(wrapGeo, shineMat); shine.visible = false; shine.renderOrder = 5; shine.scale.set(1.002, 1, 1.002); top.add(shine);
  let wrapState = '';
  const reveal = (g, on) => { const cols = Math.round(NA * clamp(on)); if (cols >= NA) { g.setDrawRange(0, Infinity); return; } if (!g.userData.byCol) { const idx = []; for (let i = 0; i < NA; i++) for (let j = 0; j < NY; j++) { const a = j * (NA + 1) + i, c = a + NA + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); } g.setIndex(idx); g.userData.byCol = true; } g.setDrawRange(0, cols * NY * 6); };   // unroll it around the stem
  function setWrap(kind, on, tieTop, tieLow, foil = 0) {
    const has = on > 0 && !!kind, bare = foil < 1; wrapMesh.visible = has && bare; shine.visible = wrapMesh.visible && kind === 'clear'; drops.visible = shine.visible && on >= 1; const press = has ? 1 - 0.115 * smooth(0, 0.5, on) : 1, squash = smooth(0.5, 0.95, foil); strands.forEach(m => { m.scale.set(press, 1, press); m.visible = (kind === 'clear' && bare) || !has || on < 1; }); if (!has) { ties.forEach(t => t.visible = false); wrapState = ''; return; }
    wrapMesh.material = wrapMats[kind]; const key = [kind, on.toFixed(3), tieTop.toFixed(3), tieLow.toFixed(3), foil.toFixed(2)].join(); if (key === wrapState) return; wrapState = key;
    const A = wrapGeo.attributes.position, rough = kind === 'foil' ? 1.5 : 1;
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NA; i++, k++) {
      const y = lerp(-6.9, 6.9, j / NY), a = i / NA * 6.28318, t = y > 0 ? tieTop : tieLow, ay = Math.abs(y), loose = mossRadius(Math.min(ay, 4.1)) + 0.16;
      const tied = ay < TIE_Y ? Math.max(mossRadius(Math.min(ay, 5.14)) + 0.10, stemRadius(y) + 0.13) : stemRadius(y) + 0.13 + 0.95 * (1 - 0.92 * squash) * smooth(TIE_Y, 6.9, ay) * (0.7 + 0.5 * pleat(a + 1)), near = smooth(3.0, TIE_Y, ay) * (1 - 0.55 * smooth(TIE_Y + 0.1, 6.9, ay));
      let R = lerp(loose, tied, smooth(0, 1, t)); R += fold[k] * 0.30 * rough * (1 - 0.75 * near * t) + near * t * (pleat(a) - 0.5) * 0.34 * Math.min(1, (R - stemRadius(y)) * 1.3); if (ay < 5.0) R = Math.max(R, mossRadius(ay) * 1.0 + 0.07); A.setXYZ(k, Math.sin(a) * R, y, Math.cos(a) * R);
    }
    A.needsUpdate = true; gridNormals(wrapGeo); reveal(wrapGeo, on);
    ties.forEach((t, i) => { const q = i ? tieLow : tieTop; t.visible = q > 0.02 && foil < 0.5; const s = lerp(1.9, stemRadius(TIE_Y) + 0.20, smooth(0, 1, q)); t.userData.ring.scale.set(s, s, 1); t.children.slice(1).forEach(c => { c.position.z = s - 1; }); });
  }

  /* aluminum foil over the clear plastic. k: 0 off, about half way it is around the stem, 1 pressed on by hand */
  const coverGeo = gridGeometry(NA, NY, () => {}, true), cover = new THREE.Mesh(coverGeo, wrapMats.foil); cover.castShadow = cover.receiveShadow = true; cover.visible = false; top.add(cover); let coverState = '';
  function setCover(k) {
    cover.visible = k > 0; if (k <= 0) { coverState = ''; return; } const key = k.toFixed(3); if (key === coverState) return; coverState = key;
    const A = coverGeo.attributes.position, hand = smooth(0.5, 1, k), END = 7.35;
    for (let j = 0, n = 0; j <= NY; j++) for (let i = 0; i <= NA; i++, n++) {
      const y = lerp(-END, END, j / NY), ay = Math.abs(y), a = i / NA * 6.28318, neck = smooth(4.7, 6.1, ay), loose = mossRadius(Math.min(ay, 4.1)) + 0.34, snug = lerp(mossRadius(Math.min(ay, 5.0)) + 0.20, stemRadius(y) + 0.27 + 0.20 * smooth(6.6, END, ay), neck);
      const R = lerp(loose, snug, hand) + fold[n] * 0.34 * (1 - 0.6 * neck * hand) + neck * hand * (pleat(a * 1.0 + 2) - 0.5) * 0.17; A.setXYZ(n, Math.sin(a) * R, y, Math.cos(a) * R);
    }
    A.needsUpdate = true; gridNormals(coverGeo); reveal(coverGeo, k / 0.55);
  }

  /* paper tag, tied above the wrap */
  const tagCanvas = makeCanvas(256, 160), tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace; tagTex.anisotropy = 8; const tag = new THREE.Group(), card = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.94, 0.03), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial(i === 4 ? { map: tagTex, roughness: 0.9 } : { color: '#f3ead2', roughness: 0.9 }))); card.castShadow = card.receiveShadow = true; card.position.set(2.95, -0.72, 0.1); card.rotation.z = -0.16; tag.add(card);
  { const P = [V3(0.0, 0, 0.0), V3(0.6, -0.10, 0.20), V3(1.25, -0.08, 0.16), V3(1.62, -0.02, 0.13)]; tag.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 12, 0.025, 5), new THREE.MeshStandardMaterial({ color: '#8b7a55', roughness: 1 }))); const loop = new THREE.Mesh(new THREE.TorusGeometry(stemRadius(7.7) + 0.03, 0.028, 6, 32), new THREE.MeshStandardMaterial({ color: '#8b7a55', roughness: 1 })); loop.rotation.x = Math.PI / 2; loop.position.z = -stemRadius(7.7); tag.add(loop); }
  tag.position.set(0, 7.7, stemRadius(7.7) + 0.03); tag.visible = false; top.add(tag);
  function setTag(line1, line2) { const x = tagCanvas.getContext('2d'); x.fillStyle = '#f6eed8'; x.fillRect(0, 0, 256, 160); x.strokeStyle = 'rgba(120,95,50,.35)'; x.lineWidth = 3; x.strokeRect(5, 5, 246, 150); x.fillStyle = '#8b7a55'; x.beginPath(); x.arc(24, 34, 10, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(24, 34, 5, 0, 7); x.fill(); x.fillStyle = '#1d3b2a'; x.textAlign = 'center'; x.font = '600 62px Oswald, "Arial Narrow", sans-serif'; x.fillText(line1, 132, 84); x.font = '600 30px "Source Sans 3", Arial, sans-serif'; x.fillText(line2, 128, 128); tagTex.needsUpdate = true; }

  return { top, low, wood, filmMesh, cambium, faceTop, faceLow, ringBark, bendRing, cutTop, cutLow, slit, arc, latex, powder, hormone, setCallus, setBridge, mossGroup, mossMat, setMoss, wrapMesh, wrapMats, setWrap, setCover, ties, drops, dropMat, tag, setTag, SLIT, CUT_FROM };
}
