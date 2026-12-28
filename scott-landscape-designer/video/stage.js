/* stage.js: records one chapter of the video. The real app is driven with the real mouse and keyboard; every change of the
 * screen is photographed, and a list of events says at which second of the video what happens: { t, k, ... }
 *   k: 'shot' f x (x = seconds of cross-fade from the picture before) | 'say' id | 'mv' x0 y0 x1 y1 d | 'path' pts:[[t,x,y]...] | 'down' | 'up'
 *      'cam' z x y d (d 0 = a cut) | 'ring' r:[x,y,w,h] d | 'note' n x y d (a label, in pixels of the finished picture) | 'hide' on
 * T is the time in the video, not the time it takes to record. */
const fs = require('fs'), path = require('path');
const V = path.join(__dirname, 'work/'), W = 1440, H = 729;
const { open } = require('./kit/page.js');
const VO = fs.existsSync(V + 'vo/index.json') ? JSON.parse(fs.readFileSync(V + 'vo/index.json', 'utf8')) : {};
/* the editor's fixed frames, in window pixels: left, top, width, height */
const CAM = { W: null, N: [310, 0, 929, 470], C: [170, 60, 847, 429], D: [120, 77, 1200, 608], F: [540, 72, 900, 456], G: [0, 0, 1072, 543], H: [494, 250, 946, 479], T: [521, 0, 919, 465], X: [282, 286, 875, 443], B: [440, 0, 1000, 506] };   // G left side, H check tab, T top right, X export window, B before and after
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * u * (u * (6 * u - 15) + 10), r1 = (v) => Math.round(v * 10) / 10;
class Stage {
  static async start(ch, opt) {
    const o = opt || {}, S = new Stage(); S.ch = ch; S.take = ch + '-' + new Date().toISOString().slice(11, 19).replace(/:/g, ''); S.dir = V + 'shots/' + S.take + '/'; fs.mkdirSync(S.dir, { recursive: true });   // each take has a folder of its own
    const a = await open({ viewport: { width: W, height: H }, deviceScaleFactor: o.dpr || 2.25, acceptDownloads: true, tour: !!o.tour });
    Object.assign(S, { b: a.b, p: a.p, errs: a.errs, T: 0, ev: [], n: 0, pos: o.pos || [W * 0.55, H * 0.62], lineEnd: -9, last: '' });
    S.p.setDefaultTimeout(9000);
    await S.p.addStyleTag({ content: '*{caret-color:transparent!important}.toast{transition:none!important;opacity:0!important}.toast[data-film]{opacity:1!important}' });   // a text cursor blinks at random in still pictures; for the messages see message()
    await S.p.evaluate(() => {
      const t = document.getElementById('toast'); let n = 0; window.vidHome = t.parentElement;
      new MutationObserver(() => { t.dataset.film = ++n; }).observe(t, { childList: true });
    });
    return S;
  }
  /* code inside the app's own scope */
  ev_(f, a) { return this.p.evaluate(([s, x]) => vs(s)(x), [f, a]); }
  log(k, o) { this.ev.push(Object.assign({ t: +this.T.toFixed(3), k }, o)); }
  /* the program's short messages go by the time in the film, not by the time it takes to record: each stays as long as in the program and is never caught half faded */
  async message() {
    const m = await this.p.evaluate((first) => { const t = document.getElementById('toast'); if (first || (t.dataset.win && t.parentElement === window.vidHome)) delete t.dataset.film; return t.dataset.film ? [t.dataset.film, Math.max(2.2, t.textContent.length * 0.06)] : null; }, !this.n);   // not the ones from before the first picture; one about a window goes with it
    if (m && m[0] !== this.msg) { this.msg = m[0]; this.msgEnd = this.T + m[1]; } else if (m && this.T >= this.msgEnd) await this.p.evaluate(() => { delete document.getElementById('toast').dataset.film; });
  }
  /* x: seconds of cross-fade from the picture before */
  async shot(wait, x) {
    if (wait) await this.p.waitForTimeout(wait);
    await this.message();
    const buf = await this.p.screenshot({ type: 'jpeg', quality: 95 });
    if (this.last && buf.equals(this.last)) return;
    this.last = buf; const f = String(this.n++).padStart(4, '0') + '.jpg'; fs.writeFileSync(this.dir + f, buf); this.log('shot', x ? { f, x } : { f });
  }
  /* the next line of the narration starts here, or as soon as the last one is over */
  say(id, gap) {
    const v = VO[id]; if (!v) throw new Error('no narration ' + id);
    const t = Math.max(this.T, this.lineEnd + (gap === undefined ? 0.45 : gap)); this.T = t; this.line = { t, v, id }; this.lineEnd = t + v.dur; this.log('say', { id });
  }
  cue(i) { const c = this.line.v.cues[i]; if (c === undefined) throw new Error('no cue ' + i + ' in ' + this.line.id); return this.line.t + c; }
  at(share) { return this.line.t + this.line.v.dur * share; }
  until(t) { this.T = Math.max(this.T, t); }
  wait(s) { this.T += s; }
  /* pad seconds after the last word */
  end(pad) { this.until(this.lineEnd + (pad === undefined ? 0.25 : pad)); }
  async box(sel) { const l = typeof sel === 'string' ? this.p.locator(sel).first() : sel, b = await l.boundingBox(); if (!b) throw new Error('not on the screen: ' + sel); if (b.y < -2 || b.y + Math.min(b.height, 30) > H + 2) throw new Error('outside the window: ' + sel + ' ' + JSON.stringify(b)); return b; }
  async rect(sel) { const b = await this.box(sel); return [b.x, b.y, b.width, b.height]; }
  /* a place on the plan, given in feet */
  plan(x, y) { return this.ev_(`([x, y]) => { const s = $('plan'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height]; }`, [x, y]); }
  /* a rectangle on the plan, given in feet: x, y, width, height */
  async planRect(x, y, w, h) { const a = await this.plan(x, y), b = await this.plan(x + w, y + h); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; }
  /* the same on the preview of the setup */
  small(x, y) { return this.ev_(`([x, y]) => { const s = $('pjSheet').querySelector('svg'), r = s.getBoundingClientRect(), v = s.getAttribute('viewBox').split(' ').map(Number); return [r.left + (x - v[0]) / v[2] * r.width, r.top + (y - v[1]) / v[3] * r.height]; }`, [x, y]); }
  async smallRect(x, y, w, h) { const a = await this.small(x, y), b = await this.small(x + w, y + h); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; }
  async spot(to, off) { if (Array.isArray(to)) return to; const b = await this.box(to), o = off || [0.88, 0.6]; return [b.x + b.width * o[0], b.y + b.height * o[1]]; }
  /* the pointer goes there and arrives at the time `at` */
  async to(target, o) {
    o = o || {}; const [x, y] = await this.spot(target, o.off), [x0, y0] = this.pos, L = Math.hypot(x - x0, y - y0), d = o.d || clamp(0.42 + L / 1250, 0.5, 1.0);
    if (o.at !== undefined) this.until(o.at - d);
    if (L > 1.5) { this.log('mv', { x0: r1(x0), y0: r1(y0), x1: r1(x), y1: r1(y), d: +d.toFixed(3) }); await this.p.mouse.move((x0 + x) / 2, (y0 + y) / 2); await this.p.mouse.move(x, y); this.T += d; this.pos = [x, y]; if (o.hover !== false) await this.shot(90); }
  }
  /* rest: the pointer lies still this long before the click */
  async click(target, o) {
    o = o || {}; const rest = o.rest === undefined ? 0.22 : o.rest; await this.to(target, Object.assign({}, o, o.at !== undefined ? { at: o.at - 0.05 - rest } : {})); if (o.at !== undefined) this.until(o.at - 0.05); else this.T += rest;
    if (!o.keep) this.cut();
    this.log('down'); await this.p.mouse.down(); this.T += 0.08; await this.p.mouse.up(); this.log('up'); this.T += o.lag === undefined ? 0.06 : o.lag; await this.shot(o.wait === undefined ? 300 : o.wait, o.x);
  }
  /* the picture changes with a click: outlines go with it */
  cut() { for (const e of this.ev) if (e.k === 'ring' && e.t < this.T && e.t + e.d > this.T + 0.14) e.d = +Math.max(0.05, this.T + 0.14 - e.t).toFixed(3); }
  /* no field has the keyboard any more, so the app draws no frame around it */
  async blur(wait) { await this.p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); }); await this.shot(wait || 90); }
  async key(k, o) { o = o || {}; if (o.at !== undefined) this.until(o.at); await this.p.keyboard.press(k); this.T += 0.05; await this.shot(o.wait || 250, o.x); }
  /* drag from one place to another; the screen is photographed all the way, 30 pictures a second */
  async drag(from, to, o) {
    o = o || {}; const a = await this.spot(from, o.off), b = await this.spot(to, o.off2), d = o.d || 1.4, N = o.n || Math.round(d * 30), t0 = o.at;
    await this.to(a, { at: t0 === undefined ? undefined : t0 }); this.T += 0.16; this.log('down'); await this.p.mouse.down(); this.T += 0.14;
    const start = this.T, via = o.via || [], P = [a, ...via, b], pts = [[+start.toFixed(3), r1(a[0]), r1(a[1])]];
    const len = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), all = len.reduce((s, v) => s + v, 0);
    const at = (u) => { let s = u * all, i = 0; while (i < len.length - 1 && s > len[i]) { s -= len[i]; i++; } const f = len[i] ? s / len[i] : 0; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
    for (let i = 1; i <= N; i++) { const [x, y] = o.path ? o.path(i / N) : at(ease(i / N)); this.T = start + d * i / N; pts.push([+this.T.toFixed(3), r1(x), r1(y)]); await this.p.mouse.move(x, y); await this.shot(o.step || 30); }
    this.ev.push({ t: +start.toFixed(3), k: 'path', pts }); this.pos = pts[pts.length - 1].slice(1); this.T += 0.14; await this.p.mouse.up(); this.log('up'); this.T += 0.05; await this.shot(o.wait || 350);
  }
  /* the mouse wheel, in n small steps over d seconds; each picture is taken when the app has drawn it sharp again */
  async wheel(dy, o) {
    o = o || {}; const d = o.d || 1.2, n = o.n || Math.round(d * 20); if (o.at !== undefined) this.until(o.at);
    const start = this.T; let done = 0;
    for (let i = 1; i <= n; i++) { const want = dy * ease(i / n); await this.p.mouse.wheel(0, want - done); done = want; this.T = start + d * i / n; await this.shot(o.step || 200); }
  }
  /* typing into a field: click it and type. A click into a number, or into the search, marks what is there, so the new text replaces it; the other fields start empty */
  async type(sel, text, o) {
    o = o || {}; await this.click(sel, { at: o.at, wait: 120, off: o.off, rest: o.rest }); if (await this.p.evaluate((q) => { const e = document.querySelector(q); return e.value && String(getSelection()) !== e.value; }, sel)) throw new Error('what is in the field is not marked: ' + sel); await this.shot(60); this.T += 0.12;
    const cps = o.cps || 13, num = /^\d+$/.test(text); let i = 0;      // a half typed number is a lot nobody wants: only its first digit and the whole number are shown
    for (const c of text) { await this.p.keyboard.type(c); this.T += 1 / cps; i++; if (!num || i === 1 || i === text.length) await this.shot(o.step || 50); }
    if (o.after) await this.shot(o.after);
  }
  /* choose from a drop-down list. A recorded picture leaves the open list out, so it is drawn over the app here, with the field's own words.
   * from: the first entry shown; the pointer goes to the entry and clicks it */
  async pick(sel, value, o) {
    o = o || {}; await this.to(sel, { at: o.at === undefined ? undefined : o.at - 0.2, off: o.off || [0.93, 0.5] }); this.T += 0.2;
    this.cut(); this.log('down'); this.T += 0.08; this.log('up'); this.T += 0.04;      // drawn only: a real click would open the browser's own list
    const n = o.rows || 10;
    const r = await this.p.evaluate(({ sel, value, n }) => {
      const s = document.querySelector(sel), b = s.getBoundingClientRect(), O = [...s.options], at = O.findIndex((q) => q.value === value), from = Math.max(0, Math.min(O.length - n, at - Math.floor(n * 0.4))), e = document.createElement('div'); e.id = 'vidlist';
      const host = s.closest('dialog') || document.body, up = b.bottom + n * 21 + 6 > innerHeight;
      e.style.cssText = `position:fixed;left:${b.left}px;width:${b.width}px;${up ? `bottom:${innerHeight - b.top + 1}px` : `top:${b.bottom + 1}px`};z-index:99990;background:#232422;border:1px solid #6A6D63;border-radius:2px;box-shadow:0 8px 24px rgba(0,0,0,.6);padding:2px 0;font:14px/21px "Source Sans 3";color:#E6E7E1;overflow:hidden`;
      e.innerHTML = O.slice(from, from + n).map((q, i) => `<div data-v="${q.value}" style="padding:0 8px;height:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis${q.selected ? ';background:#3F4239' : ''}">${q.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</div>`).join('');
      host.appendChild(e); const t = e.querySelector(`[data-v="${value}"]`).getBoundingClientRect(); return [t.left, t.top, t.width, t.height];
    }, { sel, value, n });
    await this.shot(60); this.T += o.look || 0.5;
    const goal = [r[0] + r[2] * 0.45, r[1] + r[3] / 2];
    await this.to(goal, { d: 0.6, hover: false });
    await this.p.evaluate((v) => { const e = document.querySelector('#vidlist'); for (const q of e.children) q.style.background = q.dataset.v === v ? '#1B5633' : ''; }, value);
    await this.shot(30); this.T += o.rest || 0.45; this.log('down'); this.T += 0.08; this.log('up'); this.T += 0.28;      // the mark of the click fades over the entry
    await this.p.evaluate(() => document.querySelector('#vidlist').remove());
    await this.p.selectOption(sel, value); await this.shot(o.wait || 500);
  }
  /* the camera: what to fill the picture with: the name of a fixed frame, [x, y, w, h] in window pixels, a selector, or null for the whole window. d 0 = a cut */
  async cam(what, o) {
    o = o || {}; let z = 1, x = W / 2, y = H / 2; if (typeof what === 'string' && what in CAM) what = CAM[what], o.pad = o.pad || 0, o.max = o.max || 3;
    if (what) { const r = Array.isArray(what) ? what : await this.rect(what), pad = o.pad === undefined ? 30 : o.pad; z = clamp(Math.min(W / (r[2] + 2 * pad), H / (r[3] + 2 * pad)), 1, o.max || 1.7); x = r[0] + r[2] / 2; y = r[1] + r[3] / 2; }
    const t = o.at === undefined ? this.T : o.at, d = o.d === undefined ? 0 : o.d; this.ev.push({ t: +t.toFixed(3), k: 'cam', z: +z.toFixed(3), x: r1(x), y: r1(y), d }); if (o.go) this.until(t + d);
  }
  /* a thin gold line around something */
  async ring(sel, o) { o = o || {}; const p = o.pad || 0, r = (Array.isArray(sel) ? sel : await this.rect(sel)); this.ev.push({ t: +(o.at === undefined ? this.T : o.at).toFixed(3), k: 'ring', r: [r[0] - p, r[1] - p, r[2] + 2 * p, r[3] + 2 * p].map(r1), d: o.d || 1.5 }); }
  /* a label (NOTES in strips.js), at x, y of the finished picture (1920 x 972), for d seconds */
  note(n, x, y, o) { o = o || {}; this.ev.push({ t: +(o.at === undefined ? this.T : o.at).toFixed(3), k: 'note', n, x, y, d: o.d || 4.5 }); }
  hide(on, at) { this.ev.push({ t: +(at === undefined ? this.T : at).toFixed(3), k: 'hide', on }); }
  /* the whole design, for the chapter that goes on from here */
  async keep(name) { fs.writeFileSync(V + `state_${name}.json`, await this.ev_('() => JSON.stringify(state)')); }
  async load(name) { await this.ev_(`(t) => { switchTo(JSON.parse(t), 'Opened'); fit(); }`, fs.readFileSync(V + `state_${name}.json`, 'utf8')); await this.p.waitForTimeout(3800); }
  /* the first yard, made in the real setup window, with the ids every chapter uses (the drawing of a plant depends on its id) */
  async setup(step) { const p = this.p; await p.click('#bNew'); await p.click('[data-new="pro"]'); await this.ids(); for (const [k, v] of [['name', 'Garcia Residence'], ['client', 'Maria Garcia'], ['designer', 'Dana Reed']]) await p.fill(`[data-pj="${k}"]`, v); if (step) await p.click(`[data-step="${step}"]`); }
  ids() { return this.ev_("() => { pj.ids = 'v1-'; pjDraw(); }"); }
  async yard1() { const p = this.p; await this.setup(3); for (const q of ['front', 'patio', 'kitchen', 'pollinator', 'privacy']) await p.click(`#pjPane .tile:has([data-starter="${q}"])`); await p.click('#pjNext'); await p.waitForTimeout(4200); }
  async done(pad) {
    this.end(pad === undefined ? 0.6 : pad); this.until(Math.max(...this.ev.filter((e) => e.k === 'shot').map((e) => e.t)) + 1.1);   // the last picture can be seen before the next chapter fades in
    this.ev.sort((a, b) => a.t - b.t);
    fs.writeFileSync(V + 'shots/' + this.ch + '.json', JSON.stringify({ ch: this.ch, take: this.take, end: +this.T.toFixed(3), W, H, ev: this.ev })); console.log(this.ch, 'seconds', this.T.toFixed(1), 'pictures', this.n, 'errors', JSON.stringify(this.errs)); await this.b.close();
  }
}
module.exports = { Stage, VO, CAM, W, H, V };
