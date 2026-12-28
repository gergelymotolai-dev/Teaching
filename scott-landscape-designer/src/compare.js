/* Before and after: the yard as it is today beside the finished design, for showing a client. It is a view of the plan
 * in a window of its own; it never changes the plan. Left of the line is before, right of it is after.
 * Before = the property, the street and everything already on the site, on the ground picked in the window.
 * After  = the design as drawn, in the plan's style, season and plant size, without notes, tags, irrigation, sun or night. */

/* ------------------------------------------------------------------ what is there today */
/* "Already on the site" under Properties. A house counts as there unless its box is cleared (a new house). The Scott lab has no
 * before and after, so there a box says what is ticked, as it always did. */
const isOld = (it) => it.ex === true || (it.type === 'building' && it.ex !== false && !isScott());
const canBeOld = (it) => layerOf(it) === 'design' && !T[it.type].note && T[it.type].kind !== 'text';
function setOld(items, on) {
  for (const it of items) {
    if (it.type === 'building' && !isScott()) { if (on) delete it.ex; else it.ex = false; } else if (on) it.ex = true; else delete it.ex;
    if (!on && it.gone) { delete it.gone; delete it.hidden; }
  }
}
/* something that will be taken out: off the plan, but still there in the before view */
function setGone(items, on) { for (const it of items) { if (on) it.gone = it.hidden = true; else { delete it.gone; delete it.hidden; } } }
const oldNote = (items) => `<p class="muted" style="margin:0 0 10px">${items.length > 1 ? 'They are' : 'It is'} off the plan. The before and after view still shows ${items.length > 1 ? 'them' : 'it'} in the yard before.</p>`;
/* the two boxes under Properties, for one item or a whole selection */
function oldBoxes(items) {
  const all = items.filter(canBeOld), can = all.filter((i) => !i.locked), list = can.length ? can : all, old = list.filter(isOld), gone = list.filter((i) => i.gone);   // a locked item can't change, so it has no say while others can
  if (!list.length || (isScott() && items.length > 1)) return '';
  const box = (f, n0, label) => `<label class="check" style="margin:2px 0 0"><input type="checkbox" data-f="${f}"${n0 === list.length ? ' checked' : ''}${n0 && n0 < list.length ? ' data-some' : ''}${can.length ? '' : ' disabled'}> ${label}</label>`;
  return box('exist', old.length, 'Already on the site (leave it out of the schedule and the cost)') + (old.length === list.length && !isScott() && !list.some((i) => i.bg || T[i.type].sys === 'irr') ? box('gone', gone.length, 'Will be removed (shows only in the before view)') : '') + (gone.length ? oldNote(gone) : '');
}
function oldChange(f, on) {
  const items = selItems().filter((i) => canBeOld(i) && !i.locked), runs = items.filter((i) => i.type === 'fence');
  if (!items.length) return;
  if (!isScott()) items.push(...state.items.filter((g) => g.type === 'gate' && !g.locked && !items.includes(g) && runs.some((r) => nearestOnLine([g.x, g.y], r.pts).d < 1)));   // a gate goes with its fence
  if (f === 'exist') setOld(items, on); else setGone(items, on);
  renderProps(); renderPlan();
  commit(f === 'exist' ? (on ? 'Mark as already on the site' : 'Mark as new') : on ? 'Mark to be removed' : 'Keep on the plan');
  if (f === 'gone' && on) toast('Off the plan. It shows in the before view.');
}

/* ------------------------------------------------------------------ drawing the two sides */
const BEFORE_GROUND = { yard: 'The yard background', grass: 'Grass', soil: 'Bare soil', paper: 'Plain paper', photo: 'The photo under the plan' };
const basePhoto = () => (!isScott() && state.site.img) || null;
/* a yard background marked as already there (gravel, pine straw); a lawn is what 'grass' shows anyway */
const oldGround = () => { const b = bgItem(); return b && b.type === 'ground' && b.ex ? b : null; };
/* the choice saved with the design; to start with, a background that is there already, grass if the yard has another one, else plain paper */
function beforeGround() {
  const g = state.before;
  if (g === 'photo') return basePhoto() ? g : 'grass';
  if (g === 'yard' || !BEFORE_GROUND[g]) return oldGround() ? 'yard' : bgItem() ? 'grass' : 'paper';
  return g;
}
function compareItems(side, ground) {
  const all = sortedItems('design').filter((i) => !T[i.type].note && (!T[i.type].sys || (T[i.type].sys === 'light' && view.ltg)));
  if (side === 'after') return all.filter((i) => !i.hidden);
  if (ground === 'photo') return [];
  const bg = bgItem(), under = { id: 'ba-ground', pts: bgPts(), smooth: false, bg: true };
  const g = ground === 'yard' ? Object.assign({}, bg, { hidden: false }) : ground === 'soil' ? Object.assign(under, { type: 'ground', finish: 'soil' }) : ground === 'grass' ? (bg && bg.type === 'lawnShape' ? Object.assign({}, bg, { hidden: false }) : Object.assign(under, { type: 'lawnShape', sp: 'cyda' })) : null;
  return (g ? [g] : []).concat(all.filter((i) => !i.bg && isOld(i) && (!i.hidden || i.gone)).map((i) => (i.hidden ? Object.assign({}, i, { hidden: false }) : i)));
}
/* what the design adds or takes away */
const compareNew = () => compareItems('after').filter((i) => canBeOld(i) && !isOld(i) && (!i.bg || (i.type === 'ground' ? i.finish !== 'soil' : ['soil', 'paper'].includes(state.before)))).concat(state.items.filter((i) => i.gone));
/* one side as SVG in feet. Its clip paths and masks get names of their own: the plan underneath has the same ones. */
function compareMarkup(side, ground, u) {
  const keep = [SUN_MODE, view.sun, view.night];
  SUN_MODE = view.sun = view.night = false;
  try {
    const items = compareItems(side, ground), photo = ground === 'photo' && basePhoto(), lotD = ptsD(lotPoly()) + 'Z';
    const o = drawOpts({ u: u || 0.125, items, tags: false, seeTrees: false, water: items.filter((i) => i.type === 'pondShape' || i.type === 'stream'), gates: items.filter((i) => i.type === 'gate') });
    if (side === 'before') o.grow = '';
    const draw = () => items.map((it) => drawItem(it, o)).join('');
    let s = `<g${view.style === 'bw' ? ' filter="url(#ba-gray)"' : ''}>${view.style === 'bw' ? '<filter id="ba-gray"><feColorMatrix type="saturate" values="0"/></filter>' : ''}${baseMarkup(o)}</g>`;   // under a photo too: it may end before the street
    if (photo) {
      s += `<image href="${photo.src}" x="${n(photo.x)}" y="${n(photo.y)}" width="${n(photo.w)}" height="${n(photo.h)}" preserveAspectRatio="none"/>` + (side === 'after' ? `<path d="${lotD}" fill="#fff"/>` + draw() : '') +
        `<path d="${lotD}" fill="none" stroke="#1A1A1A" stroke-opacity="0.55" stroke-width="0.75"/><path d="${lotD}" fill="none" stroke="#fff" stroke-width="0.4"/>`;
    } else s += draw();
    return ownIds(s, side === 'before' ? 'bb-' : 'aa-');
  } finally { [SUN_MODE, view.sun, view.night] = keep; }
}
function ownIds(s, pre) {
  const ids = new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  if (!ids.size) return s;
  return s.replace(/(\sid="|url\(#|href="#)([^")]+)/g, (m, a, id) => (ids.has(id) ? a + pre + id : m));
}
/* what the pictures say about the design: the season, and how old the plants are */
function compareNote() {
  const out = view.season && view.style === 'render' ? [SEASON_NAMES[view.season] + ' view'] : [];
  if (state.items.some((i) => !i.hidden && !i.ex && T[i.type].plant)) out.push({ p: 'Plants shown at planting', y5: 'Plants shown about 5 years after planting' }[view.grow] || 'Plants shown at their mature size');
  return out.join(' · ');
}
/* the scale at which two equal plans fit a space, beside each other or one above the other, whichever draws them larger */
function pairFit(F, W, H, gap, lab) {
  const beside = Math.min((W - gap) / 2 / F.w, (H - lab) / F.h), above = Math.min(W / F.w, (H - gap - 2 * lab) / 2 / F.h), col = above > beside * 1.02;
  return { col, k: col ? above : beside };
}

/* ------------------------------------------------------------------ the window */
const baEl = document.getElementById('ba');
let ba = null;   // { d, F, mode: 'slide' | 'pair', at: the line in % of the picture, k: zoom, cx, cy: the spot in the middle, ... }
const BA_ZOOM = 10;
function showCompare() {
  if (isScott()) return;   // not offered in the lab
  flush(); closeMenus();
  const news = compareNew();
  if (dlg.open) closeDialog();   // or the message would sit behind it
  if (!news.length) { toast('Nothing new on the plan yet. Add plants or a starter layout first.'); return; }
  const d = baEl, F = fitRect(), bs = news.map(bbox), mid = (Math.min(...bs.map((b) => b.x1)) + Math.max(...bs.map((b) => b.x2))) / 2;
  ba = { d, F, mode: (ba && ba.mode) || 'slide', at: clamp((mid - F.x) / F.w * 100, 30, 70), k: 1, cx: F.x + F.w / 2, cy: F.y + F.h / 2, pts: new Map() };
  const photo = basePhoto(), btn = (id, label, d2) => `<button type="button" class="btn" id="${id}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${d2}</svg></button>`;
  d.innerHTML = `<div class="babar"><h2 id="baT">Before and after<span>${esc(projName())}</span></h2>
      <div class="seg" role="group" aria-label="How to compare"><button type="button" data-bam="slide">Slider</button><button type="button" data-bam="pair">Side by side</button></div>
      <div class="baacts"><details class="bapan" id="baPan"><summary class="btn"><span id="baG"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></summary><div class="bapop"><div class="fieldlabel" id="baGl">The yard before</div>
        <div role="radiogroup" aria-labelledby="baGl">${Object.entries(BEFORE_GROUND).filter(([k]) => k !== 'yard' || oldGround()).map(([k, l]) => { const no = k === 'photo' && !photo; return `<label class="check${no ? ' no' : ''}"><input type="radio" name="bag" value="${k}"${no ? ' disabled' : ''}> <span>${l}${no ? '<small>Import one first: File menu</small>' : ''}</span></label>`; }).join('')}</div>
        <p class="muted" id="baNote"></p></div></details>
        <button type="button" class="btn" id="baPng">Save picture</button><button type="button" class="btn" id="baPdf">Save PDF</button></div>
      <button type="button" class="btn dark" id="baClose">Close</button></div>
    <div class="bastage" id="baStage"><div class="basheet" id="baB"><div class="baart" role="img" aria-label="The yard before"></div><b class="batag">Before</b></div><div class="basheet" id="baA"><div class="baart" role="img" aria-label="The finished design"></div><b class="batag r">After</b></div>
      <div class="bahand" id="baH" role="slider" tabindex="0" aria-label="Divider between before and after" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100"><i></i><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg></span></div>
      <div class="zoom">${btn('baIn', 'Zoom in', '<path d="M12 5v14M5 12h14"/>')}${btn('baOut', 'Zoom out', '<path d="M5 12h14"/>')}${btn('baAll', 'Show the whole plan', '<path d="M8 3H3v5M21 8V3h-5M16 21h5v-5M3 16v5h5"/>')}</div></div>`;
  if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } }
  baDraw(true); baMode(ba.mode);
  $(ba.mode === 'slide' ? 'baH' : 'baClose').focus();
}
const baOpen = () => !!(ba && ba.d.open);
function baDraw(both) {
  const g = beforeGround(), F = ba.F, photo = g === 'photo';
  const art = (side) => `<svg viewBox="${n(F.x)} ${n(F.y)} ${n(F.w)} ${n(F.h)}" preserveAspectRatio="none" aria-hidden="true"><rect x="${n(F.x)}" y="${n(F.y)}" width="${n(F.w)}" height="${n(F.h)}" fill="#fff"/>${compareMarkup(side, g)}</svg>`;
  $('baB').firstElementChild.innerHTML = art('before');
  if (both || photo !== ba.photo) $('baA').firstElementChild.innerHTML = art('after');
  ba.photo = photo;
  $('baNote').textContent = photo ? 'The photo shows the yard as it is; nothing is drawn over it.' : 'The house and anything marked “Already on the site” show here too. To add an old tree or patio, place it on the plan and tick that box under Properties.';
  $('baG').textContent = 'Before: ' + BEFORE_GROUND[g].toLowerCase().replace(' under the plan', '').replace('the ', '');
  ba.d.querySelectorAll('[name="bag"]').forEach((r) => { r.checked = r.value === g; });
  ba.kb = 0;
}
function baMode(m) {
  ba.mode = m;
  ba.d.querySelectorAll('[data-bam]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.bam === m));
  $('baStage').className = 'bastage ' + m; $('baH').hidden = m !== 'slide';
  baFit(true);
}
/* where the pictures go at zoom z, and how large: they grow with the zoom until they fill their places */
function baPlaces(z) {
  const st = $('baStage'), W = st.clientWidth, H = st.clientHeight, m = innerWidth <= 700 ? 6 : 14, gap = m, F = ba.F, pair = ba.mode === 'pair', aw = W - 2 * m, ah = H - 2 * m;
  const P = pair ? pairFit(F, aw, ah, gap, 0) : { k: Math.min(aw / F.w, ah / F.h), col: false }, across = pair && !P.col, down = pair && P.col, ppf = P.k * z;
  const bw = Math.min(across ? (aw - gap) / 2 : aw, F.w * ppf), bh = Math.min(down ? (ah - gap) / 2 : ah, F.h * ppf);
  const at = (i) => [across ? (W - 2 * bw - gap) / 2 + i * (bw + gap) : (W - bw) / 2, down ? (H - 2 * bh - gap) / 2 + i * (bh + gap) : (H - bh) / 2];
  return { col: P.col, ppf, bw, bh, box: [at(0), at(1)] };
}
/* Sizes and places everything. Each side is one drawing on a layer of its own: moving the line or the plan only slides
 * finished layers, and the drawings are redrawn sharp once a zoom comes to rest (`sharp`). */
function baFit(sharp) {
  const st = $('baStage'), F = ba.F;
  if (st.clientWidth < 40 || st.clientHeight < 40) return;
  Object.assign(ba, baPlaces(ba.k));
  const { ppf, bw, bh, box } = ba, ox = clamp(bw / 2 - (ba.cx - F.x) * ppf, bw - F.w * ppf, 0), oy = clamp(bh / 2 - (ba.cy - F.y) * ppf, bh - F.h * ppf, 0);
  ba.cx = F.x + (bw / 2 - ox) / ppf; ba.cy = F.y + (bh / 2 - oy) / ppf;
  ba.seen = { x: F.x - ox / ppf, y: F.y - oy / ppf, w: bw / ppf, h: bh / ppf };
  if (sharp || !ba.kb) ba.kb = ppf;
  [$('baB'), $('baA')].forEach((el, i) => {
    Object.assign(el.style, { left: box[i][0] + 'px', top: box[i][1] + 'px', width: bw + 'px', height: bh + 'px' });
    Object.assign(el.querySelector('svg').style, { width: F.w * ba.kb + 'px', height: F.h * ba.kb + 'px', transform: `translate(${ox}px, ${oy}px) scale(${ppf / ba.kb})` });
  });
  Object.assign($('baH').style, { top: box[0][1] + 'px', height: bh + 'px' });
  const near = ba.k > 1, had = document.activeElement;
  $('baIn').disabled = ba.k >= BA_ZOOM; $('baOut').disabled = $('baAll').disabled = !near;
  if (had && had.disabled && baEl.contains(had)) $(ba.mode === 'slide' ? 'baH' : near ? 'baOut' : 'baIn').focus();   // a button that switches itself off would take the keyboard out of the window
  st.classList.toggle('near', near);
  for (const [k, v] of [['tabindex', '0'], ['role', 'group'], ['aria-label', 'The plan, zoomed in. Arrow keys move it.']]) if (near) st.setAttribute(k, v); else st.removeAttribute(k);
  baAt(ba.at);
}
function baAt(p) {
  ba.at = clamp(p, 0, 100);
  const on = ba.mode === 'slide';
  $('baB').style.clipPath = on ? `inset(0 ${100 - ba.at}% 0 0)` : ''; $('baA').style.clipPath = on ? `inset(0 0 0 ${ba.at}%)` : '';
  const H = $('baH'), v = Math.round(ba.at);
  H.style.left = ba.box[0][0] + ba.bw * ba.at / 100 + 'px';
  H.setAttribute('aria-valuenow', v); H.setAttribute('aria-valuetext', v <= 0 ? 'All after' : v >= 100 ? 'All before' : `${v}% before, ${100 - v}% after`);
}
/* zoom to z, keeping the spot under (px, py) of the stage in place (its middle when not given) */
function baZoom(z, px, py, now) {
  z = clamp(z, 1, BA_ZOOM);
  const free = px === undefined, i = !free && ba.mode === 'pair' && (ba.col ? py > ba.box[1][1] : px > ba.box[1][0]) ? 1 : 0, b = ba.box[i];
  if (free) { px = b[0] + ba.bw / 2; py = b[1] + ba.bh / 2; } else { px = clamp(px, b[0], b[0] + ba.bw); py = clamp(py, b[1], b[1] + ba.bh); }
  const wx = ba.seen.x + (px - b[0]) / ba.ppf, wy = ba.seen.y + (py - b[1]) / ba.ppf, to = baPlaces(z), c = to.box[i];
  ba.k = z; ba.cx = wx + (c[0] + to.bw / 2 - px) / to.ppf; ba.cy = wy + (c[1] + to.bh / 2 - py) / to.ppf;
  baFit(now); baRest(now);
}
function baRest(now) { clearTimeout(ba.rest); if (!now) ba.rest = setTimeout(() => { if (baOpen()) baFit(true); }, 160); }
function baPan(dx, dy) { ba.cx -= dx / ba.ppf; ba.cy -= dy / ba.ppf; baFit(); }
const baPos = (e) => { const r = $('baStage').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const baLineTo = (x) => baAt((x - ba.box[0][0]) / ba.bw * 100);

baEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'), pan = $('baPan');
  if (pan && pan.open && !e.target.closest('#baPan')) pan.open = false;
  if (!b) return;
  if (b.dataset.bam) baMode(b.dataset.bam);
  else if (b.id === 'baClose') baClose();
  else if (b.id === 'baIn') baZoom(ba.k * 1.5, undefined, undefined, true);
  else if (b.id === 'baOut') baZoom(ba.k / 1.5, undefined, undefined, true);
  else if (b.id === 'baAll') baZoom(1, undefined, undefined, true);
  else if (b.id === 'baPng' || b.id === 'baPdf') saveCompare(b.id === 'baPng' ? 'png' : 'pdf', b);
});
baEl.addEventListener('change', (e) => { if (e.target.name === 'bag') { state.before = e.target.value; commit('Change the yard before'); baDraw(); baFit(true); } });
function baClose() { try { baEl.close(); } catch (e) { baEl.removeAttribute('open'); baClosed(); } }
function baClosed() {   // the two drawings are heavy: let them go
  if (ba) { clearTimeout(ba.rest); ba = { mode: ba.mode, d: ba.d }; }
  toastHome(); baEl.innerHTML = '';
}
baEl.addEventListener('close', baClosed);
baEl.addEventListener('cancel', (e) => { const p = $('baPan'); if (p && p.open) { e.preventDefault(); p.open = false; p.querySelector('summary').focus(); } });
window.addEventListener('resize', () => { if (baOpen()) baFit(true); });
baEl.addEventListener('wheel', (e) => {
  if (!baOpen() || !e.target.closest('.bastage')) return;
  e.preventDefault();
  const [x, y] = baPos(e), step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  baZoom(ba.k * Math.exp(-clamp(step, -300, 300) * (e.ctrlKey ? 0.01 : 0.0015)), x, y);
}, { passive: false });
/* Press or drag anywhere to move the line. Zoomed in, that moves the plan and the round handle moves the line; two fingers zoom. */
baEl.addEventListener('pointerdown', (e) => {
  if (!baOpen() || !e.target.closest('.bastage') || e.target.closest('.zoom') || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const st = $('baStage'), p = baPos(e);
  try { st.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is gone already */ }
  ba.pts.set(e.pointerId, p);
  if (ba.pts.size === 2) { const [a, b] = [...ba.pts.values()]; ba.pinch = { d: Math.max(20, dist(a, b)), k: ba.k, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; ba.drag = null; return; }
  if (ba.pts.size > 2) return;
  const hand = !!e.target.closest('.bahand');
  ba.drag = ba.mode === 'slide' && (hand || ba.k <= 1) ? 'line' : ba.k > 1 ? 'plan' : null;
  if (ba.drag === 'line') { ba.grab = hand ? p[0] - parseFloat($('baH').style.left) : 0; baLineTo(p[0] - ba.grab); $('baH').focus(); } else if (ba.drag) { st.classList.add('pan'); st.focus(); }
});
baEl.addEventListener('mousedown', (e) => { if (e.target.closest('.bastage') && !e.target.closest('.zoom')) e.preventDefault(); });   // keeps the focus where the press put it
baEl.addEventListener('pointermove', (e) => {
  if (!baOpen() || !ba.pts.has(e.pointerId)) return;
  const p = baPos(e), was = ba.pts.get(e.pointerId);
  ba.pts.set(e.pointerId, p);
  if (ba.pinch && ba.pts.size === 2) {
    const [a, b] = [...ba.pts.values()], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ba.cx -= (c[0] - ba.pinch.c[0]) / ba.ppf; ba.cy -= (c[1] - ba.pinch.c[1]) / ba.ppf; ba.pinch.c = c;
    baFit(); baZoom(ba.pinch.k * dist(a, b) / ba.pinch.d, c[0], c[1]);
  } else if (ba.drag === 'line') baLineTo(p[0] - ba.grab); else if (ba.drag === 'plan') baPan(p[0] - was[0], p[1] - was[1]);
});
function baUp(e) {
  if (!ba || !ba.pts || !ba.pts.delete(e.pointerId)) return;
  if (ba.pts.size < 2) ba.pinch = null;
  if (!ba.pts.size) { ba.drag = null; const st = $('baStage'); if (st) st.classList.remove('pan'); }
}
baEl.addEventListener('pointerup', baUp);
baEl.addEventListener('pointercancel', baUp);
baEl.addEventListener('keydown', (e) => {
  if (!baOpen() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('#baPan')) return;
  const on = e.target.id, way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (on === 'baH') {
    const to = { ArrowLeft: ba.at - (e.shiftKey ? 10 : 2), ArrowDown: ba.at - (e.shiftKey ? 10 : 2), ArrowRight: ba.at + (e.shiftKey ? 10 : 2), ArrowUp: ba.at + (e.shiftKey ? 10 : 2), Home: 0, PageDown: 0, End: 100, PageUp: 100 }[e.key];
    if (to !== undefined) { e.preventDefault(); baAt(to); return; }
  }
  if (on === 'baStage' && way) { e.preventDefault(); const s = e.shiftKey ? 200 : 60; baPan(-way[0] * s, -way[1] * s); return; }
  if (e.key === '+' || e.key === '=') baZoom(ba.k * 1.5, undefined, undefined, true); else if (e.key === '-' || e.key === '_') baZoom(ba.k / 1.5, undefined, undefined, true); else if (e.key === '0') baZoom(1, undefined, undefined, true); else return;
  e.preventDefault();
});

/* ------------------------------------------------------------------ the picture, the sheet and the page in the proposal */
const cmpText = (x, y, s, size, extra) => `<text x="${n(x)}" y="${n(y)}" font-family="'Source Sans 3', Arial, sans-serif" font-size="${size}" ${extra || ''}>${esc(s)}</text>`;
const cmpHead = (x, y, s, size, extra) => `<text x="${n(x)}" y="${n(y)}" font-family="${FONT}" font-size="${size}" ${extra || ''}>${esc(s)}</text>`;
const cmpStart = (W, H) => `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>${($('fontFaces') || {}).textContent || ''}</style>${DEFS}<defs>${turfClipDefs()}</defs><rect width="${W}" height="${H}" fill="#fff"/>`;
const cmpArt = (side, x, y, w, h, R) => `<svg x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" viewBox="${n(R.x)} ${n(R.y)} ${n(R.w)} ${n(R.h)}" preserveAspectRatio="none"><rect x="${n(R.x)}" y="${n(R.y)}" width="${n(R.w)}" height="${n(R.h)}" fill="#fff"/>${compareMarkup(side, beforeGround(), clamp(1.2 * R.w / w, 0.125, 0.3))}</svg>`;
/* what is on the screen now, 2400 px on its long side, with the project and the company under it */
function comparePicture() {
  const R = ba.seen, pair = ba.mode === 'pair', col = ba.col, m = 14, gap = 14, long = 1200 - 2 * m;
  const k = pair ? (col ? Math.min(long / R.w, (long - gap) / 2 / R.h) : Math.min((long - gap) / 2 / R.w, long / R.h)) : long / Math.max(R.w, R.h), w = R.w * k, h = R.h * k;
  const iw = pair && !col ? 2 * w + gap : w, ih = pair && col ? 2 * h + gap : h, ti = titleInfo(), left = (ti.project || projName()).toUpperCase(), right = [ti.company, ti.designer].filter(Boolean).join(' · '), note = compareNote();
  const W = Math.max(iw, 420) + 2 * m, x0 = (W - iw) / 2, two = right && textWidth(left, 24, '700') + textWidth(right, 17) > W - 2 * m - 24, H = m + ih + (two ? 88 : 64);
  const tag = (x, y, s, end) => { const tw = s === 'BEFORE' ? 78 : 66; return `<rect x="${n(end ? x - tw : x)}" y="${n(y)}" width="${tw}" height="28" rx="2" fill="#fff" fill-opacity="0.95" stroke="#8A8F84" stroke-width="0.8"/>` + cmpHead((end ? x - tw : x) + tw / 2, y + 20.5, s, 17, 'font-weight="600" letter-spacing="0.1em" text-anchor="middle" fill="#1A1A1A"'); };
  let s = cmpStart(n(W), n(H));
  if (pair) {
    const x2 = col ? x0 : x0 + w + gap, y2 = col ? m + h + gap : m;
    s += cmpArt('before', x0, m, w, h, R) + cmpArt('after', x2, y2, w, h, R) + [[x0, m, 'BEFORE'], [x2, y2, 'AFTER']].map(([x, y, t]) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="#C9CCC2"/>` + tag(x + 10, y + 10, t)).join('');
  } else {
    const c = x0 + w * ba.at / 100, side = (id, x, wd, body) => (wd > 0.5 ? `<clipPath id="${id}"><rect x="${n(x)}" y="${m}" width="${n(wd)}" height="${n(h)}"/></clipPath><g clip-path="url(#${id})">${body}</g>` : '');
    s += side('cmpB', x0, c - x0, cmpArt('before', x0, m, w, h, R) + tag(x0 + 10, m + 10, 'BEFORE')) + side('cmpA', c, x0 + w - c, cmpArt('after', x0, m, w, h, R) + tag(x0 + w - 10, m + 10, 'AFTER', true)) + `<rect x="${n(x0)}" y="${m}" width="${n(w)}" height="${n(h)}" fill="none" stroke="#C9CCC2"/>`;
    if (ba.at > 0 && ba.at < 100) s += `<rect x="${n(c - 2.5)}" y="${m}" width="5" height="${n(h)}" fill="#1A1A1A" fill-opacity="0.4"/><rect x="${n(c - 1.75)}" y="${m}" width="3.5" height="${n(h)}" fill="#fff"/>`;
  }
  const y = m + ih;
  s += cmpHead(m, y + 32, left, 24, `font-weight="700" fill="${GREEN}" letter-spacing="0.05em"${squeeze(left, W - 2 * m - (two || !right ? 0 : textWidth(right, 17) + 24), 26, '700')}`) + cmpText(m, y + 52, note, 13.5, 'fill="#4A4F46"');
  if (right) s += two ? cmpText(m, y + 74, right, 17, `font-weight="600" fill="#1A1A1A"${squeeze(right, W - 2 * m, 17, '600')}`) : cmpText(W - m, y + 32, right, 17, 'font-weight="600" fill="#1A1A1A" text-anchor="end"');
  return { svg: withMade(s + '</svg>'), W: Math.round(W), H: Math.round(H), scale: 2400 / Math.max(iw, ih) };
}
/* both whole plans at one scale: on an 11 × 17 sheet, or on a letter page for the proposal */
function comparePages(big, page, pages) {
  const W = big ? 1632 : 816, H = 1056, m = big ? 44 : 48, gap = big ? 32 : 18, top = big ? 38 : 66, foot = big ? 92 : 70, lab = big ? 34 : 26, F = fitRect(), ti = titleInfo(), name = (ti.project || projName()).toUpperCase();
  const fit = pairFit(F, W - 2 * m, H - top - foot, gap, lab), ft = 96 / fit.k, sc = big ? [5, 8, 10, 16, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 400, 600, 800, 1000].find((s) => s >= ft - 0.001) || Math.ceil(ft / 100) * 100 : 0, k = big ? 96 / sc : fit.k, col = fit.col;
  const w = F.w * k, h = F.h * k, apart = Math.max(gap, (big ? 130 : 96) - w), ph = col ? 2 * (h + lab) + gap : h + lab, x0 = col ? (W - w) / 2 : (W - 2 * w - apart) / 2, y0 = big ? top + (H - top - foot - ph) / 2 : top;
  let s = cmpStart(W, H);
  ['before', 'after'].forEach((side, i) => {
    const x = col ? x0 : x0 + i * (w + apart), y = (col ? y0 + i * (h + lab + gap) : y0) + lab;
    s += cmpHead(x, y - 11, side.toUpperCase(), big ? 21 : 15, `font-weight="700" fill="${GREEN}" letter-spacing="0.12em"`) + cmpArt(side, x, y, w, h, F) + `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="#C9CCC2"/>`;
  });
  if (!big) {
    return withMade(s + `<rect width="${W}" height="6" fill="${GREEN}"/>` + cmpHead(48, 44, name + ' · BEFORE AND AFTER', 13, `font-weight="600" fill="${GREEN}" letter-spacing="0.1em"${squeeze(name + ' · BEFORE AND AFTER', 700, 15)}`) + cmpText(x0, y0 + ph + 20, compareNote(), 11, 'fill="#5A5F55"') + cmpText(W / 2, H - 28, `Page ${page} of ${pages}`, 9.5, 'fill="#8A8F84" text-anchor="middle"') + '</svg>');
  }
  const y = H - 66, third = (W - 2 * m) / 3, bx = W - m - 162, line = (x, dy, t, size, extra) => cmpText(x, y + dy, t, size, (extra || '') + squeeze(t, third - 20, size));
  s += `<line x1="${m}" y1="${y - 8}" x2="${W - m}" y2="${y - 8}" stroke="${GREEN}" stroke-width="2"/>` + cmpHead(m, y + 18, name, 21, `font-weight="700" fill="${GREEN}" letter-spacing="0.05em"${squeeze(name, third - 20, 23, '700')}`) + line(m, 38, [ti.client && 'For ' + ti.client, ti.address].filter(Boolean).join(' · '), 13.5, 'fill="#3A3F36"');
  s += line(W / 2, 17, [ti.company, ti.designer].filter(Boolean).join(' · '), 14.5, 'font-weight="600" fill="#1A1A1A" text-anchor="middle"') + line(W / 2, 38, [ti.date, compareNote()].filter(Boolean).join(' · '), 13.5, 'fill="#3A3F36" text-anchor="middle"');
  s += `<path d="M${n(bx)},${y + 14}h96M${n(bx)},${y + 8}v12M${n(bx + 48)},${y + 10}v8M${n(bx + 96)},${y + 8}v12" stroke="#1A1A1A" stroke-width="1.6" fill="none"/>` + cmpText(bx + 48, y + 38, `1 in = ${sc} ft`, 13.5, 'fill="#1A1A1A" text-anchor="middle"') + northSymbol(W - m - 22, y + 21, 17, northDeg(), arrowStyle());
  return withMade(s + '</svg>');
}
async function saveCompare(fmt, btn) {
  const old = btn.innerHTML;
  btn.disabled = true; btn.textContent = 'Working…';
  try {
    await new Promise((r) => setTimeout(r, 30));   // let the button say so first
    if (!baOpen()) return;   // closed again already
    const file = slug() + '-before-after', P = fmt === 'png' ? comparePicture() : { svg: comparePages(true), W: 1632, H: 1056, scale: 3 }, c = await svgToCanvas(P.svg, P.W, P.H, P.scale);
    const other = (r, why) => pngFallback(c.toDataURL('image/png'), r === 'framed' ? FRAMED_NOTE : why, 'picture');
    if (fmt === 'png') {
      const r = await saveBlob(file + '.png', await canvasBlob(c, 'image/png'));
      if (r === 'saved') toast('Picture saved'); else if (r === 'declined') toast('Save canceled'); else other(r);
      return;
    }
    let jsPDF;
    try { jsPDF = await loadJsPDF(); } catch (e) { other('', "The PDF maker couldn't load. You can save the sheet as a picture instead."); return; }
    const pdf = new jsPDF({ unit: 'in', format: [11, 17], orientation: 'landscape', compress: true });
    pdf.setProperties({ creator: 'Verdant Studio', title: projName() + ' — Before and after', author: state.meta.name || '' });
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 17, 11, undefined, 'FAST');
    const r = await saveBlob(file + '.pdf', pdf.output('blob'));
    if (r === 'saved') toast('PDF saved'); else if (r === 'declined') toast('Save canceled'); else other(r, "This page can't save a PDF here.");
  } catch (e) {
    openDialog(`<h3>That didn't work</h3><p class="err">${esc(e.message || 'Something went wrong.')}</p><div class="btnrow"><button type="button" class="btn" data-close>Close</button></div>`);
  } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; if (document.activeElement === document.body) btn.focus(); } }
}
