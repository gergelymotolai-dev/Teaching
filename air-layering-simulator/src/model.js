/* ------------------------------------------------------------------
   THE ROOTING MODEL
   One air layer on a rubber tree, one step per day, for 12 weeks.

   Timing, root number, root length and percent rooted are fitted to
   Mousa et al. 2019 (Ficus elastica 'Decora', two seasons, 10 weeks):
   no hormone against 1,500 and 3,000 ppm IBA on the girdle.
   The rest (wraps, drying, a cambium bridge, when it is safe to cut)
   follows extension guides and is set by hand. Change it in SETTINGS.
------------------------------------------------------------------- */
const DAYS = 84;

const SETTINGS = {
  // days until roots show, root number and percent rooted:  base + gain * ppm / (ppm + half)
  daysToRoots: { base: 52.35, gain: -18.67, half: 405 },
  rootNumber:  { base: 9.9,   gain: 15.0,   half: 2376 },
  pctRooted:   { base: 50,    gain: 40.1,   half: 1511 },
  daysHidden: 6,            // a root leaves the stem about 6 days before you can see it at the plastic
  spreadDays: 10,           // later roots follow the first ones over the next weeks
  cmPerDay: 0.64,           // root growth; gives about the trial's 9.5 cm and 16 cm at 10 weeks
  wrap: {                   // water lost per day, light on the moss, effect of that light
    black: { loss: 0.0028, light: 0.00, number: 1.00, speed: 1.00, pct:   0 },
    clear: { loss: 0.0030, light: 0.75, number: 0.58, speed: 0.93, pct: -15 },
    foil:  { loss: 0.0095, light: 0.00, number: 1.00, speed: 1.00, pct:  -8 },
    none:  { loss: 0.1300, light: 1.00, number: 0.40, speed: 0.80, pct: -60 }
  },
  lightMemory: 14,          // days; how fast the moss "forgets" light once foil covers clear plastic
  cmForLeaves: 60           // total root length (cm) that keeps the cut-off top alive in shade
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dose = (p, ppm) => p.base + p.gain * ppm / (ppm + p.half);

function rng(seed) {                       // small seeded random generator, so a run can be repeated
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const gauss = r => Math.sqrt(-2 * Math.log(1 - r() * 0.9999)) * Math.cos(6.2831853 * r());

/* How well the wound can work at this moss water content (0 = bone dry, 1 = dripping) */
const waterFactor = m => m >= 0.40 ? 1 - 0.75 * smooth(0.80, 1.0, m) : clamp((m - 0.14) / 0.26);

/* setup: { ppm, wrap, moss, strip (true if green was left top to bottom), ringCm, seed, vary, fails, waterDays[], foilDays[] }
   foilDays: days when foil goes on over the wrap, comes off, goes on again, and so on */
const foilOn = (days, d) => days.filter(x => x <= d + 1e-6).length % 2 === 1;
function growLayer(setup) {
  const o = Object.assign({ ppm: 3000, wrap: 'black', moss: 0.62, strip: false, ringCm: 2.5, seed: 1, vary: 0.35, fails: false, waterDays: [], foilDays: [] }, setup);
  const r = rng(o.seed * 7 + 11); for (let i = 0; i < 5; i++) r();
  const W = SETTINGS.wrap[o.wrap];
  const daysOut = (dose(SETTINGS.daysToRoots, o.ppm) - SETTINGS.daysHidden) * Math.exp(0.10 * o.vary * gauss(r));
  const nFinal = Math.max(2, Math.round(dose(SETTINGS.rootNumber, o.ppm) * Math.exp(0.28 * o.vary * gauss(r))));   // in the dark

  // each root: when it comes out (in growing days after the first), how fast it grows, and how much light it puts up with
  const roots = [];
  for (let i = 0; i < nFinal; i++) {
    const q = clamp((i + 0.25 + 0.5 * r()) / nFinal, 0, 0.985);
    roots.push({ out: i === 0 ? 0 : -SETTINGS.spreadDays * Math.log(1 - q), cmPerDay: SETTINGS.cmPerDay * (0.82 + 0.42 * r()), shy: i ? (0.30 + i * 0.618034) % 1 : 0, start: -1, late: false });
  }

  const day = [];
  let m = o.moss, dev = 0, work = 0, grow = 0, bridge = 0, rot = 0, dry = 0, dead = 0, algae = 0, litDays = 0, light = W.light > 0 && !foilOn(o.foilDays, 0) ? 1 : 0;
  for (let d = 0; d <= DAYS; d++) {
    if (o.waterDays.includes(d)) m = Math.max(m, 0.64);
    const f = waterFactor(m) * (1 - rot) * (1 - dead);
    const callus = smooth(3, o.ppm ? 24 : 29, work) ;
    const supply = 1 - bridge;
    const sugar = (1 - Math.exp(-d / 6)) * supply;
    const own = 0.55 * (1 - Math.exp(-d / 2.5)) * supply;
    const added = 0.45 * o.ppm / (o.ppm + 600) * Math.exp(-d / 45) * (d > 0 ? 1 : 0);
    const lit = W.light > 0 && !foilOn(o.foilDays, d);
    for (const q of roots) if (q.start < 0 && dev >= 1 && grow > q.out) { if (q.shy < 1 - (1 - W.number) * light) q.start = q.late ? grow - 0.01 : q.out; else q.late = true; }
    const len = roots.map(q => q.start >= 0 ? 36 * (1 - Math.exp(-q.cmPerDay * (grow - q.start) / 36)) : 0);
    const out = len.filter(x => x > 0.15);
    const total = out.reduce((a, x) => a + x + 0.22 * Math.max(0, x - 3) * 1.6, 0);
    day.push({
      d, water: m, factor: f, callus: callus, dev: Math.min(dev, 1), grow, bridge, rot, dry, dead, algae,
      sugar, auxin: own + added, len, roots: out.length, longest: out.length ? Math.max(...out) : 0, total,
      seen: out.some(x => x > 2.6), initials: smooth(0.50, 0.98, dev) * supply
    });
    if (d === DAYS) break;
    // --- tomorrow ---
    light += ((lit ? 1 : 0) - light) / SETTINGS.lightMemory; if (lit) litDays++;
    m = clamp(m - (lit ? W.loss : Math.min(W.loss, o.foilDays.length && W.light ? SETTINGS.wrap.black.loss : 1)) * (0.35 + 0.65 * m / 0.62) - 0.00003 * total, 0.03, 1);
    work += f;
    if (!o.fails || dev < 0.62) { if (dev < 1) dev += f * (lit || !W.light ? W.speed : 1) * Math.pow(supply, 1.6) / daysOut; else grow += f * Math.pow(supply, 1.6); }
    if (o.strip && d >= 3) bridge = clamp(bridge + 1 / 22);
    else if (o.ringCm < 0.9 && callus > 0.15) bridge = clamp(bridge + 0.033 / o.ringCm);
    if (m > 0.82 && o.wrap !== 'none') rot = clamp(rot + 0.035);
    if (m < 0.20) dry++; 
    if (dry > 8) dead = clamp(dead + 0.06);
    if (o.wrap === 'clear') algae = clamp(algae + (lit ? (m > 0.3 && litDays > 10 ? 0.026 : 0) : -0.010));
  }
  return { setup: o, day, nFinal, daysOut };
}

/* State at any moment, between whole days too */
function at(layer, t) {
  const i = Math.min(DAYS - 1, Math.max(0, Math.floor(t))), k = clamp(t - i), a = layer.day[i], b = layer.day[i + 1], s = {};
  for (const key in a) s[key] = typeof a[key] === 'number' && key !== 'roots' && key !== 'd' ? lerp(a[key], b[key], k) : a[key];
  s.len = a.len.map((x, j) => lerp(x, b.len[j], k)); s.d = t; s.seen = a.seen; s.roots = k > 0.5 ? b.roots : a.roots;
  return s;
}

/* What happens when you cut it off that day and pot it in the shade */
function cutOff(s) {
  const q = s.total / SETTINGS.cmForLeaves;
  if (s.dead > 0.5 || s.rot > 0.6) return { q: 0, result: 'dead' };
  return { q, result: q >= 1 ? 'grows' : q >= 0.5 ? 'wilts' : 'dies' };
}

/* The six stages on the timeline */
const STAGES = ['Fresh cut', 'Callus', 'Root initials', 'First roots', 'Root growth', 'Ready to cut'];
function stageOf(s) {
  if (s.total >= SETTINGS.cmForLeaves * 1.35 && s.roots >= 5) return 5;
  if (s.roots >= 5) return 4;
  if (s.roots >= 1) return 3;
  if (s.initials > 0.04) return 2;
  if (s.callus > 0.06) return 1;
  return 0;
}
function stageStarts(layer) {              // first day of each stage, or null if it never gets there
  const starts = [0, null, null, null, null, null];
  layer.day.forEach(s => { const k = stageOf(s); for (let i = 1; i <= k; i++) if (starts[i] === null) starts[i] = s.d; });
  return starts;
}

/* The four groups in Lab 8 */
const GROUPS = {
  A: { ppm: 3000, wrap: 'black', label: 'IBA, black plastic' },
  B: { ppm: 0,    wrap: 'black', label: 'No hormone, black plastic' },
  C: { ppm: 3000, wrap: 'foil',  label: 'IBA, foil' },
  D: { ppm: 3000, wrap: 'clear', label: 'IBA, clear plastic' }
};
function growClass(group, n, seed) {       // n layers made by a class; some fail even when they are done right
  const g = GROUPS[group], r = rng(seed * 131 + group.charCodeAt(0) * 17); for (let i = 0; i < 4; i++) r();
  const p = clamp((dose(SETTINGS.pctRooted, g.ppm) + SETTINGS.wrap[g.wrap].pct) / 100);
  return Array.from({ length: n }, (_, i) => growLayer({ ppm: g.ppm, wrap: g.wrap, seed: Math.floor(r() * 1e6) + i, vary: 1, fails: r() > p, moss: 0.58 + 0.1 * r() }));
}
