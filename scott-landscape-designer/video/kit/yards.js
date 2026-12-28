/* The yards every layout is tried on. Each is the choices of the project setup (see showProject() and buildProject() in src/project.js). */
const BASE = { own: false, name: 'Test', client: 'Test', address: '', company: '', contact: '', designer: '', kind: 'home', lot: { k: 'rect', w: 95, d: 130 }, street: 'bottom', streetName: '', streetName2: '', walk: true, north: 0,
  hk: 'rect', house: null, roof: 'hip', rcol: 'tan', floors: 1, garage: 'right', cars: 2, gw: 24, gd: 24, drive: true, fwalk: 'drive', setback: null, side: null, rot: 0, bg: 'sp:cyda', fence: '', fstyle: 'privacy', file: null };
const yard = (name, o) => Object.assign({}, BASE, { yard: name }, o);
/* the ones to look at */
const SHOW = [
  yard('Default lot, 95 x 130 ft'),
  yard('Default lot, north to the left (street side is west), back fence', { north: 270, fence: 'back' }),
  yard('Small lot, 55 x 100 ft, one-car garage', { lot: { k: 'rect', w: 55, d: 100 }, house: { w: 30, d: 34 }, garage: 'right', cars: 1, gw: 14, gd: 22 }),
  yard('L-shaped house on a corner lot', { lot: { k: 'corner', side: 'r' }, hk: 'L', garage: 'left', fwalk: 'street' }),
  yard('Cul-de-sac, U-shaped house', { lot: { k: 'cul' }, hk: 'U', fence: 'back' }),
  yard('Half acre, H-shaped house, detached garage', { lot: { k: 'rect', w: 130, d: 175 }, hk: 'H', garage: 'br', fwalk: 'street', north: 180 }),
  yard('Wide lot, street at the top', { lot: { k: 'rect', w: 170, d: 100 }, street: 'top', hk: 'T' }),
  yard('House turned 15 degrees, no garage', { lot: { k: 'rect', w: 120, d: 140 }, rot: 15, garage: 'none', drive: false, fwalk: 'street' }),
];
/* no house: a garden lot */
const BARE = [yard('No house, 80 x 100 ft', { lot: { k: 'rect', w: 80, d: 100 }, hk: 'none', garage: 'none' }), yard('No house, one acre', { lot: { k: 'rect', w: 180, d: 240 }, hk: 'none', garage: 'none' })];
/* a spread of several hundred, drawn with a fixed seed: every lot shape, house shape, garage, street side, compass direction, fence, setback and size, mixed */
function many(N) {
  let a = 20261228; const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, of = (l) => l[Math.floor(R() * l.length)], num = (lo, hi) => Math.round(lo + (hi - lo) * R());
  const lots = [() => ({ k: 'rect', w: num(35, 220), d: num(60, 260) }), () => ({ k: 'corner', side: of(['l', 'r']), w: num(60, 160), d: num(80, 180), r: num(0, 30) }), () => ({ k: 'wedge', f: num(30, 150), b: num(30, 200), d: num(80, 200) }), () => ({ k: 'cul', f: num(35, 80), b: num(80, 180), d: num(90, 190) }),
    () => ({ k: 'L', side: of(['br', 'bl', 'fr', 'fl']), w: num(90, 200), d: num(100, 220), a: num(20, 70), b: num(20, 80) }), () => ({ k: 'flag', side: of(['l', 'r', 'm']), w: num(90, 180), d: num(90, 180), a: num(14, 30), b: num(40, 140) }), () => ({ k: 'quad', f: num(50, 120), l: num(90, 180), s: num(90, 180), a: num(-20, 30), b: num(-20, 30) }), () => ({ k: 'rect', w: num(400, 1900), d: num(400, 1900) })];
  const houses = { rect: () => ({ w: num(24, 80), d: num(20, 50) }), L: () => null, T: () => null, U: () => null, H: () => null };
  const out = [];
  for (let i = 0; i < N; i++) {
    const hk = of(['rect', 'rect', 'L', 'T', 'U', 'H', 'Z', 'none']), cars = of([1, 2, 2, 3]), dim = { 1: [14, 22], 2: [24, 24], 3: [36, 24] }[cars];
    out.push(yard('#' + i, { lot: (R() < 0.06 ? lots[7] : lots[Math.floor(R() * 7)])(), hk, house: houses[hk] ? houses[hk]() : null, street: of(['bottom', 'bottom', 'top', 'left', 'right', 'none']), north: of([0, 90, 180, 270, num(0, 359)]), walk: R() < 0.6, garage: of(['none', 'left', 'right', 'right', 'bl', 'br']), cars, gw: dim[0], gd: dim[1], drive: R() < 0.85, fwalk: of(['drive', 'street', '']), fence: of(['', '', 'back', 'all']), fstyle: of(['privacy', 'picket', 'split']), rot: R() < 0.2 ? num(-40, 40) : 0, setback: R() < 0.15 ? num(5, 60) : null, side: R() < 0.1 ? num(5, 30) : null, floors: of([1, 2]), bg: of(['sp:cyda', 'sp:zoja', 'mulch', '']) }));
  }
  return out;
}
module.exports = { BASE, yard, SHOW, BARE, many };
