/* ------------------------------------------------------------------
   THE PLANT
   Units are centimeters. The origin is the middle of the girdle,
   y is up, and +z points at the student.
------------------------------------------------------------------- */
const RING = 1.27;                                  // half of a 1 inch ring
const R_WOOD = 0.62, R_BARK = 0.80, R_PITH = 0.15;  // stem about 5/8 inch thick
const SOIL_Y = -47, TIP_Y = 30;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* The stem is straight near the layer and leans a little above and below it */
function axisAt(y) {
  const a = Math.max(0, y - 11), b = Math.max(0, -y - 11);
  return [0.010 * a * a * 0.55 - 0.0032 * b * b, 0.0035 * a * a];
}
const NODES_UP = [8.8, 11.4, 13.9, 16.3, 18.6, 20.8, 22.9, 24.8, 26.6, 28.1], NODES_DOWN = [-9.6, -12.8, -16.2, -20.0, -24.2, -28.8, -33.8, -38.6], SCARS = [5.4, 2.55, -2.9, -6.1];
const ALL_NODES = [...NODES_UP, ...NODES_DOWN, ...SCARS];
function stemRadius(y) {
  let r = y > 0 ? lerp(R_BARK, 0.36, Math.pow(clamp((y - RING) / (TIP_Y - RING)), 1.15)) : lerp(R_BARK, 1.12, clamp((-y - RING) / 46));
  for (const n of ALL_NODES) { const d = y - n; if (d > -2 && d < 1) r += 0.022 * Math.exp(-(d * d) / 0.010) + 0.030 * Math.exp(-((d + 0.22) * (d + 0.22)) / 0.10); }
  return r;
}

/* A grid surface from a function (u, v) -> position, with smooth normals and an optional closed seam */
function gridGeometry(nu, nv, fn, closed) {
  const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1), idx = [], o = { x: 0, y: 0, z: 0, u: 0, v: 0, r: 1, g: 1, b: 1 };
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
    o.u = i / nu; o.v = j / nv; o.r = o.g = o.b = 1; fn(i / nu, j / nv, o);
    pos.set([o.x, o.y, o.z], k * 3); uv.set([o.u, o.v], k * 2); col.set([o.r, o.g, o.b], k * 3);
    if (i < nu && j < nv) { const a = k, b = k + 1, c = k + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  g.userData = { nu, nv, closed }; gridNormals(g); return g;
}
function gridNormals(g) {
  g.computeVertexNormals(); const { nu, nv, closed } = g.userData; if (!closed) return;
  const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = 1 / (Math.hypot(x, y, z) || 1); N.setXYZ(a, x * l, y * l, z * l); N.setXYZ(b, x * l, y * l, z * l); }
}

/* Stem surface between two heights */
function stemPiece(y0, y1, nY, nA = 40, radius = stemRadius, lift = 0) {
  return gridGeometry(nA, nY, (u, v, o) => {
    const y = lerp(y0, y1, v), a = u * Math.PI * 2, r = radius(y) + lift, [ax, az] = axisAt(y);
    o.x = ax + Math.sin(a) * r; o.y = y; o.z = az + Math.cos(a) * r; o.u = u; o.v = y / 11;
    const young = smooth(8, 27, y), old = smooth(-14, -44, y);          // greener near the tip, greyer near the soil
    o.r = lerp(lerp(1.0, 0.62, young), 0.96, old); o.g = lerp(lerp(1.0, 0.86, young), 0.95, old); o.b = lerp(lerp(1.0, 0.56, young), 0.97, old);
  }, true);
}

/* One rubber tree leaf. 'w' is the wilted shape, kept as a morph target */
const LEAF_EDGE = [[0, .03], [.05, .30], [.14, .62], [.28, .90], [.42, 1], [.56, .98], [.70, .84], [.82, .60], [.90, .36], [.95, .17], [.98, .07], [1, .004]];
function leafHalf(u) {                     // smooth curve through the points above
  const P = LEAF_EDGE; let i = 1; while (i < P.length - 1 && u > P[i][0]) i++;
  const p0 = P[Math.max(0, i - 2)], p1 = P[i - 1], p2 = P[i], p3 = P[Math.min(P.length - 1, i + 1)], h = p2[0] - p1[0], t = clamp((u - p1[0]) / h), m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * h, t2 = t * t, t3 = t2 * t;
  return Math.max(0, (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2);
}
function leafGeometry(L, W, start, curl, seed) {
  const shape = (wilt) => {
    const mid = [[0, 0, start]]; let a = start, x = 0, y = 0; const n = 26, k = curl + wilt * 1.25;
    for (let i = 1; i <= n; i++) { a -= k * (0.55 + 0.9 * i / n) / n; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n; mid.push([x, y, a]); }
    return (u, v, o) => {
      const t = v * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, A = mid[i], B = mid[i + 1], an = lerp(A[2], B[2], f), s = (u - 0.5) * 2, half = leafHalf(v) * W;
      const fold = 0.26 + wilt * 0.75, up = Math.abs(s) * Math.sin(fold) * half - 0.10 * half * s * s * (1 + 3 * wilt), wave = 0.035 * W * Math.sin(v * 13 + seed + s * 2) * Math.abs(s) * (1 + 2 * wilt);
      const h = up + wave, side = s * half * Math.cos(fold * (0.5 + 0.5 * Math.abs(s)));
      o.x = lerp(A[0], B[0], f) - Math.sin(an) * h; o.y = lerp(A[1], B[1], f) + Math.cos(an) * h; o.z = side; o.u = u; o.v = v;
    };
  };
  const g = gridGeometry(12, 44, shape(0)), w = gridGeometry(12, 44, shape(1));
  g.morphAttributes.position = [w.attributes.position]; g.morphAttributes.normal = [w.attributes.normal]; return g;
}

/* Soft greenhouse light for reflections */
function greenhouseLight(renderer) {
  const s = new THREE.Scene(), basic = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const box = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); s.add(q); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), basic('#b9cbb9', 0.55)));
  for (let i = -4; i <= 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 46), basic('#f4fbff', i === -2 ? 7 : 2.7)); p.rotation.x = Math.PI / 2; p.position.set(i * 5.4, 17 - Math.abs(i) * 1.5, 0); p.rotation.y = -i * 0.16; s.add(p); }
  for (let i = -3; i <= 3; i++) { box(3.6, 9, 0.2, i * 5.2, 8, 24, basic('#eef7fb', 1.7)); box(3.6, 9, 0.2, i * 5.2, 8, -24, basic('#eef7fb', 1.5)); }
  box(0.2, 9, 40, -25, 8, 0, basic('#f7fbff', 2.2)); box(0.2, 9, 40, 25, 8, 0, basic('#e6f0ec', 1.3));
  const r = rng(12); for (let i = 0; i < 60; i++) { const a = r() * 6.283, R = 17 + r() * 8; box(2 + r() * 3, 2 + r() * 4, 2, Math.sin(a) * R, -1 - r() * 5, Math.cos(a) * R, basic(['#35602f', '#4f7d3b', '#27482a', '#6c9148'][i % 4], 0.55)); }
  box(70, 0.2, 70, 0, -9, 0, basic('#8d8f84', 0.45));
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.018).texture; g.dispose(); return t;
}

/* Blurred greenhouse behind the plant, drawn small and scaled up */
function paintBackdrop(canvas) {
  const W = 420, H = 300, x = canvas.getContext('2d'); canvas.width = W; canvas.height = H; const r = rng(31), vx = W * 0.56, vy = H * 0.50;
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dbe8ee'); g.addColorStop(0.30, '#eef4f1'); g.addColorStop(0.50, '#f4f6e9'); g.addColorStop(0.62, '#cfdcb9'); g.addColorStop(1, '#879a70'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineCap = 'round';
  x.filter = 'blur(3px)'; x.strokeStyle = '#a9b9b8';
  for (const z of [0.62, 0.95, 1.45, 2.2, 3.4, 5.2]) { const k = 1 / z; x.globalAlpha = 0.20 + 0.25 * k / 1.6; x.lineWidth = 5.5 * k; x.beginPath(); x.ellipse(vx, vy + 26 * k, 215 * k, 168 * k, 0, Math.PI, 2 * Math.PI); x.stroke(); }
  x.globalAlpha = 0.30; for (let i = -4; i <= 4; i++) { const a = i * 0.34; x.lineWidth = 2.2; x.beginPath(); x.moveTo(vx + Math.sin(a) * 42, vy + 5 - Math.cos(a) * 32); x.lineTo(vx + Math.sin(a) * 430, vy + 52 - Math.cos(a) * 336); x.stroke(); }
  x.filter = 'blur(9px)'; x.globalAlpha = 0.9; x.fillStyle = '#fffef6'; x.beginPath(); x.ellipse(W * 0.20, H * 0.12, 96, 46, -0.2, 0, 7); x.fill(); x.beginPath(); x.ellipse(vx, vy - 4, 34, 26, 0, 0, 7); x.fill();
  const greens = ['#5f8647', '#7c9f59', '#486d35', '#93b46c', '#3b5e2f', '#a9c17f', '#6d9048'];
  for (const [n, z0, z1, blur] of [[70, 3.4, 2.0, 4], [70, 2.0, 1.1, 6], [46, 1.1, 0.62, 10]]) { x.filter = `blur(${blur}px)`; for (let i = 0; i < n; i++) { const k = 1 / lerp(z0, z1, r()), side = r() < 0.5 ? -1 : 1, X = vx + side * (34 + 130 * r()) * k, Y = vy + (24 - 20 * r()) * k; x.globalAlpha = 0.72; x.fillStyle = greens[(r() * greens.length) | 0]; x.beginPath(); x.ellipse(X, Y, 11 * k + 3, 9 * k + 2, 0, 0, 7); x.fill(); if (r() < 0.20) { x.fillStyle = ['#c02f43', '#d9546a', '#f1e9e2', '#e3a83a'][(r() * 4) | 0]; x.beginPath(); x.ellipse(X + 4 * k, Y - 7 * k, 4.5 * k, 3.4 * k, 0, 0, 7); x.fill(); } } }
  x.filter = 'blur(8px)'; x.globalAlpha = 0.9; x.fillStyle = '#c9ccb9'; x.beginPath(); x.moveTo(vx - 12, vy + 16); x.lineTo(vx + 12, vy + 16); x.lineTo(vx + 120, H + 20); x.lineTo(vx - 120, H + 20); x.fill();
  x.globalAlpha = 1; x.filter = 'none';
}

/* Build everything that is there before the student touches it */
function buildPlant(T, clip) {
  const root = new THREE.Group(), top = new THREE.Group(), low = new THREE.Group(); root.add(top, low);
  const shadow = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
  const bark = new THREE.MeshStandardMaterial({ map: T.bark, bumpMap: T.barkB, bumpScale: 1.6, roughness: 0.86, vertexColors: true, clippingPlanes: clip, clipShadows: true });
  const swell = { value: 0 };                       // stem thickens just above the girdle as sugar piles up
  bark.onBeforeCompile = s => { s.uniforms.uSwell = swell; s.vertexShader = 'uniform float uSwell;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n float sw = uSwell * exp(-pow(max(0.0, position.y - ${RING.toFixed(2)}) / 0.95, 2.0)) * step(0.0, position.y); transformed += vec3(normal.x, 0.0, normal.z) * sw * 0.17;`); };
  const upper = shadow(new THREE.Mesh(stemPiece(RING, TIP_Y, 190), bark)), lower = shadow(new THREE.Mesh(stemPiece(SOIL_Y - 1, -RING, 260), bark)); top.add(upper); low.add(lower);

  // leaf scars left where the leaves came off the bare stretch
  const scarMat = new THREE.MeshStandardMaterial({ color: '#8f7a58', roughness: 0.95, clippingPlanes: clip, polygonOffset: true, polygonOffsetFactor: -2 });
  const midScars = []; SCARS.forEach((y, i) => { const a = [0.9, -2.2, 2.0, -0.7][i], m = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 12), scarMat), r = stemRadius(y - 0.12); m.scale.set(1.2, 0.80, 0.14); m.position.set(Math.sin(a) * r * 0.985, y - 0.16, Math.cos(a) * r * 0.985); m.rotation.y = a; (y > 0 ? top : low).add(shadow(m, false)); if (y < 0) midScars.push(m); });

  // leaves
  const leafMat = new THREE.MeshPhysicalMaterial({ map: T.leaf, bumpMap: T.leafB, bumpScale: 1.1, roughness: 0.50, specularIntensity: 0.55, clearcoat: 0.42, clearcoatRoughness: 0.20, side: THREE.DoubleSide, envMapIntensity: 0.62 });
  const wiltTint = { value: 0 };
  const tint = v => s => { s.uniforms.uWilt = v; s.fragmentShader = 'uniform float uWilt;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.25,0.085), 0.70);\n diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(2.0,1.55,0.7) + vec3(0.05,0.04,0.0), min(uWilt, 0.55)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36,0.27,0.10) * (0.55 + 1.6 * diffuseColor.g), max(0.0, uWilt - 0.55) * 1.6);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (!gl_FrontFacing) totalEmissiveRadiance += diffuseColor.rgb * vec3(0.34, 0.42, 0.20);'); };
  const topMat = leafMat.clone(); leafMat.onBeforeCompile = tint({ value: 0 }); topMat.onBeforeCompile = tint(wiltTint);      // only the cut-off top can wilt
  const stalkMat = new THREE.MeshStandardMaterial({ color: '#7d9a4e', roughness: 0.55 });
  const leaves = [], r = rng(8);
  const addLeaf = (y, i, n, parent, upperPart) => {
    const g = new THREE.Group(), [ax, az] = axisAt(y), a = (upperPart ? 2.15 : 0.6) + i * 2.39996, size = upperPart ? lerp(1.0, 0.62, Math.pow(i / (n - 1), 1.6)) : lerp(1.0, 0.92, i / n), L = (24 + r() * 3) * size, W = L * 0.245, rise = upperPart ? lerp(0.42, 1.12, i / (n - 1)) : lerp(0.34, 0.20, i / n);
    g.position.set(ax, y, az); g.rotation.y = a; const R = stemRadius(y) * 0.8, pl = 4.2 * size + 1, pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6, b = rise + 0.25 - 0.35 * t; pts.push(V3(R + Math.cos(b) * pl * t, Math.sin(b) * pl * t, 0)); }
    const hinge = new THREE.Group(); hinge.position.set(0, 0, 0); g.add(hinge);
    hinge.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.17 * (0.7 + 0.3 * size), 8), stalkMat)));
    const e = pts[6], blade = shadow(new THREE.Mesh(leafGeometry(L, W, rise - 0.12, upperPart ? lerp(1.15, 0.42, i / (n - 1)) : 0.95 + r() * 0.3, i * 1.7), upperPart ? topMat : leafMat)); blade.position.copy(e); blade.rotation.x = 0.62 * Math.cos(a) + (r() - 0.5) * 0.35; hinge.add(blade);
    parent.add(g); leaves.push({ hinge, blade, upper: upperPart, phase: r() * 6, base: 0 });
  };
  NODES_UP.forEach((y, i) => addLeaf(y, i, NODES_UP.length, top, true)); NODES_DOWN.forEach((y, i) => addLeaf(y, i, NODES_DOWN.length, low, false));

  // the red sheath around the next leaf, the mark of Ficus elastica
  const [tx, tz] = axisAt(TIP_Y), bud = new THREE.Mesh(new THREE.LatheGeometry([[0.36, 0], [0.40, 0.5], [0.37, 1.6], [0.28, 3.2], [0.15, 4.8], [0.03, 6.0], [0, 6.2]].map(p => new THREE.Vector2(p[0], p[1])), 20), new THREE.MeshPhysicalMaterial({ color: '#b2423c', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 })); bud.position.set(tx, TIP_Y - 0.15, tz); bud.rotation.z = -0.20; top.add(shadow(bud));

  // the leaf that comes out of that sheath once the new plant has settled in; hidden until then
  const youngMat = leafMat.clone(); youngMat.color.setRGB(1.75, 1.85, 1.0); youngMat.onBeforeCompile = tint({ value: 0 });
  const sprout = new THREE.Group(), young = shadow(new THREE.Mesh(leafGeometry(20, 4.3, 1.24, 0.46, 3), youngMat)); young.position.set(0.5, 1.3, 0); young.rotation.x = 1.05; sprout.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0.2, 0.7, 0), V3(0.5, 1.3, 0)]), 4, 0.13, 8), stalkMat)), young); sprout.position.set(tx, TIP_Y + 0.1, tz); sprout.rotation.y = -0.15; sprout.visible = false; top.add(sprout);

  // pot, soil, bench
  const clay = new THREE.MeshStandardMaterial({ map: T.clay, bumpMap: T.clayB, bumpScale: 1, roughness: 0.92 }), [bx, bz] = axisAt(SOIL_Y);
  const makePot = () => { const p = shadow(new THREE.Mesh(new THREE.LatheGeometry([[0, -22], [7.6, -22], [7.9, -21.6], [10.3, -3.4], [10.5, -3.2], [11.5, -3.1], [11.7, -2.8], [12.0, 1.3], [11.8, 1.7], [11.1, 1.7], [10.9, 1.3], [10.6, -1.4]].map(q => new THREE.Vector2(q[0], q[1])), 64), clay)), g = new THREE.Group(), soil = shadow(new THREE.Mesh(new THREE.CircleGeometry(10.75, 48), new THREE.MeshStandardMaterial({ map: T.soil, bumpMap: T.soilB, bumpScale: 3, roughness: 1 })), false); soil.rotation.x = -Math.PI / 2; soil.position.y = -0.5; g.add(p, soil); return g; };
  const pot = makePot(); pot.position.set(bx, SOIL_Y, bz); low.add(pot);
  const bench = new THREE.Group(), slat = new THREE.MeshStandardMaterial({ map: T.slat, color: '#a99f8c', roughness: 0.85 });
  for (let i = -5; i <= 5; i++) { const m = shadow(new THREE.Mesh(new THREE.BoxGeometry(440, 1.3, 5.2), slat), false); m.position.set(0, SOIL_Y - 22.7, i * 6.4 + bz); bench.add(m); } root.add(bench);
  return { root, top, low, midScars, upper, lower, leaves, leafMat, wiltTint, swell, bark, bud, sprout, pot, bench, makePot };
}

/* wilt: 0 firm, 1 hanging */
function setWilt(plant, upper, w, yellow = 0, bud = 0) { plant.leaves.forEach(l => { if (l.upper === upper) { l.hinge.rotation.z = -w * 1.05; l.blade.morphTargetInfluences[0] = w; } }); if (upper) { plant.wiltTint.value = Math.max(yellow, 0.45 * smooth(0.5, 1, w)); const k = 0.10 + 0.90 * bud; plant.bud.scale.y = 1 + 0.5 * bud; plant.bud.visible = bud < 0.45; plant.sprout.visible = bud > 0.02; plant.sprout.scale.set(k, k, k * (0.25 + 0.75 * bud)); } }
