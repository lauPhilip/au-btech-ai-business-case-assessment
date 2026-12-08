/* AU BTECH AI Business Case Canvas, canvas surface: camera, pan and zoom gestures, drag and drop, and image export. Uses state.js and app.js; live rooms are in live.js (see AGENTS.md). */
'use strict';
const vp = $('#viewport');
const cam = { x: 0, y: 0, z: 1 };
const pts = new Map();
const FAR = 0.85;
let last = null, moved = 0, gestureScale = 1, drag = null;

function applyCam() {
  const world = $('#world');
  world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;
  world.style.setProperty('--inv', 1 / cam.z);
  if (world.classList.contains('far') !== cam.z < FAR) {
    world.classList.toggle('far', cam.z < FAR);
    $$('.step-row textarea').forEach(fit);
  }
  vp.style.backgroundPosition = `${cam.x}px ${cam.y}px`;
  vp.style.backgroundSize = `${24 * cam.z}px ${24 * cam.z}px`;
  $('#zoomPct').textContent = `${Math.round(cam.z * 100)}%`;
}
function zoomAt(factor, cx = innerWidth / 2, cy = innerHeight / 2) {
  const z = Math.min(3, Math.max(0.15, cam.z * factor));
  cam.x = cx - (cx - cam.x) * z / cam.z;
  cam.y = cy - (cy - cam.y) * z / cam.z;
  cam.z = z;
  applyCam();
}
function visibleArea() {
  const closed = document.body.classList.contains('deck-closed') || !$('#deck').getClientRects().length;
  const deck = closed ? { left: innerWidth, top: innerHeight } : $('#deck').getBoundingClientRect();
  const sheet = deck.top > innerHeight / 2, x = innerWidth > 760 ? 84 : 16, y = innerWidth > 760 ? 72 : 124;
  return { x, y, w: (sheet ? innerWidth : deck.left) - x - 16, h: (sheet ? deck.top : innerHeight) - y - 64 };
}
function focusRect(r, maxZoom = 1) {
  const a = visibleArea();
  cam.z = Math.max(0.15, Math.min(maxZoom, a.w / r.w, a.h / r.h));
  cam.x = a.x + (a.w - r.w * cam.z) / 2 - r.x * cam.z;
  cam.y = a.y + (a.h - r.h * cam.z) / 2 - r.y * cam.z;
  applyCam();
}
function fitBoard() {
  const frame = $('#frame');
  for (let pass = 0; pass < 2; pass++) focusRect({ x: 0, y: -30, w: frame.offsetWidth, h: frame.offsetHeight + 30 });
}
function focusZone(z) {
  const el = ZONES[z];
  focusRect({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, 1.2);
}
function home() {
  if (visibleArea().w > 700) fitBoard();
  if (visibleArea().w <= 700 || cam.z < 0.6) focusZone(ui.active);
}
function pan([dx, dy]) {
  cam.x += dx;
  cam.y += dy;
  applyCam();
}
function pinch() {
  const [a, b] = [...pts.values()];
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
}

vp.addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target.closest('button, textarea, input, .card, .sticky, .handle')) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  last = pinch();
  vp.classList.add('panning');
});
vp.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) return zoomAt(Math.exp(-e.deltaY / 250), e.clientX, e.clientY);
  cam.x -= e.deltaX;
  cam.y -= e.deltaY;
  applyCam();
}, { passive: false });
vp.addEventListener('gesturestart', e => { e.preventDefault(); gestureScale = 1; });
vp.addEventListener('gesturechange', e => {
  e.preventDefault();
  zoomAt(e.scale / gestureScale, e.clientX, e.clientY);
  gestureScale = e.scale;
});
vp.addEventListener('scroll', () => {
  cam.x -= vp.scrollLeft;
  cam.y -= vp.scrollTop;
  vp.scrollTo(0, 0);
  applyCam();
});
document.addEventListener('click', e => {
  if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; }
}, true);

const dropTarget = (x, y) => {
  const el = document.elementFromPoint(x, y);
  return { zone: el && el.closest('.zone'), deck: el && el.closest('#deck'), bin: el && el.closest('#bin') };
};
function drop(src, { zone, deck, bin }) {
  const from = src.dataset.z, i = +src.dataset.i, z = zone && +zone.dataset.z;
  const card = from ? S.zones[from][i] : DECKS[ui.tab][i], cardZone = zone && zone.dataset.kind !== 'steps';
  const home = from ? homeOf(card, +from) : card.z || DECK_HOME[ui.tab];
  if (!zone) {
    if (from && (deck || bin)) ACT.del(src);
    return;
  }
  if (+from === z) return;
  if (!cardZone) return toast(`Step ${z} is written as steps. Type a step, or drop a sticky note here.`, 1);
  if (z !== home) return toast(`${homeName(home)} cards belong in step ${home}`, 1);
  if (from) S.zones[from].splice(i, 1);
  if (!place(card, z) && from) { S.zones[from].splice(i, 0, card); commit(); }
}
function dropSticky(el, { zone, deck, bin }) {
  const note = S.stickies.find(n => n.id === el.dataset.s), z = zone && +zone.dataset.z;
  if (deck || bin) return ACT.trash(el);
  if (z === 4 || z === 10) { renderStickies(); return toast(`Step ${z} only takes cards from the deck`, 1); }
  if (z) {
    if (place({ id: `c-${uid()}`, title: note.t.trim() || 'Untitled note', desc: '' }, z)) { ACT.unstick(el); toast(`Note added to step ${z}`); }
    return;
  }
  note.x = parseFloat(el.style.left);
  note.y = parseFloat(el.style.top);
  commit();
}
function startDrag() {
  const src = drag.src;
  drag.on = true;
  drag.sticky = !!src.dataset.s;
  carrying(true);
  moved = 99;
  if (drag.sticky) {
    drag.ox = parseFloat(src.style.left);
    drag.oy = parseFloat(src.style.top);
    return src.classList.add('dragging');
  }
  drag.r = src.getBoundingClientRect();
  drag.k = src.closest('#world') ? cam.z : 1;
  drag.ghost = Object.assign(src.cloneNode(true), { className: `${src.className} ghost` });
  drag.ghost.style.width = `${src.offsetWidth}px`;
  document.body.append(drag.ghost);
}
function carrying(on) {
  document.body.classList.toggle('carrying', on);
  if (!on) $('#bin').classList.remove('over');
}
function highlight(zone) {
  $$('.zone.over').forEach(z => z !== zone && z.classList.remove('over'));
  if (zone) zone.classList.add('over');
}

function lineTarget(x, y, z) {
  const row = document.elementFromPoint(x, y)?.closest('.step-row');
  const handle = row && $('.handle', row);
  return handle && handle.dataset.z === z ? +handle.dataset.i : null;
}
document.addEventListener('pointerdown', e => {
  const line = e.target.closest('.handle'), handle = e.target.closest('.card, .grip');
  moved = 0;
  if (line && e.button < 1) {
    drag = { line: true, z: line.dataset.z, from: +line.dataset.i, id: e.pointerId };
    carrying(true);
    return line.closest('.step-row').classList.add('moving');
  }
  if (handle && e.button < 1 && !e.target.closest('button, [data-edit]')) {
    drag = { src: handle.closest('.card, .sticky'), id: e.pointerId, x: e.clientX, y: e.clientY };
  }
});
addEventListener('pointermove', e => {
  if (live.conns.length && e.timeStamp - live.t > 50) {
    live.t = e.timeStamp;
    send({ cur: { id: live.me, n: live.name, x: (e.clientX - cam.x) / cam.z, y: (e.clientY - cam.y) / cam.z } });
  }
  if (pts.has(e.pointerId)) {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = pinch();
    if (pts.size > 1 && last.d) zoomAt(p.d / last.d, p.x, p.y);
    cam.x += p.x - last.x;
    cam.y += p.y - last.y;
    moved += Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
    last = p;
    applyCam();
  }
  if (!drag || e.pointerId !== drag.id) return;
  $('#bin').classList.toggle('over', !!dropTarget(e.clientX, e.clientY).bin);
  if (drag.line) {
    drag.to = lineTarget(e.clientX, e.clientY, drag.z);
    return $$('.step-row').forEach(row => row.classList.toggle('line-target', $('.handle', row).dataset.z === drag.z && +$('.handle', row).dataset.i === drag.to && drag.to !== drag.from));
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.hypot(dx, dy) < 6) return;
    startDrag();
  }
  if (drag.sticky) {
    drag.src.style.left = `${drag.ox + dx / cam.z}px`;
    drag.src.style.top = `${drag.oy + dy / cam.z}px`;
  } else {
    drag.ghost.style.transform = `translate(${drag.r.left + dx}px,${drag.r.top + dy}px) scale(${drag.k}) rotate(2deg)`;
  }
  highlight(dropTarget(e.clientX, e.clientY).zone);
});
['pointerup', 'pointercancel'].forEach(type => addEventListener(type, e => {
  pts.delete(e.pointerId);
  last = pts.size ? pinch() : null;
  if (!pts.size) vp.classList.remove('panning');
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, target = type === 'pointerup' ? dropTarget(e.clientX, e.clientY) : {};
  drag = null;
  carrying(false);
  if (d.line) {
    $$('.moving, .line-target').forEach(row => row.classList.remove('moving', 'line-target'));
    if (target.bin) return ACT.del({ dataset: { z: d.z, i: d.from } });
    if (d.to != null) moveLine(d.z, d.from, d.to);
    return;
  }
  highlight(null);
  if (d.sticky) { d.src.classList.remove('dragging'); dropSticky(d.src, target); }
  else if (d.on) { d.ghost.remove(); if (type === 'pointerup') drop(d.src, target); }
}));

function loadScript(globalName, src) {
  if (window[globalName]) return Promise.resolve();
  return new Promise((resolve, reject) => document.head.append(make('script', { src, onload: resolve, onerror: reject })));
}
async function exportImage(type) {
  toast('Preparing image…');
  document.body.classList.add('exporting');
  try {
    await loadScript('htmlToImage', 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js');
    const options = { pixelRatio: 2, backgroundColor: '#fff', filter: n => !(n.matches && n.matches('.x, .add')) };
    const url = await htmlToImage[type === 'svg' ? 'toSvg' : 'toPng']($('#frame'), options);
    download(url, `${slug()}.${type}`);
  } catch { toast('Image export failed. Check your connection and try again.', 1); }
  document.body.classList.remove('exporting');
}
