/* AU BTECH AI Business Case Canvas, canvas surface and sharing: camera, pan and zoom gestures, drag and drop, image export and live rooms. Loaded last; uses the helpers and state from state.js and app.js (see AGENTS.md). */
'use strict';
const vp = $('#viewport');
const cam = { x: 0, y: 0, z: 1 };
const pts = new Map();
const live = { conns: [], me: uid(), t: 0 };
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
  const closed = document.body.classList.contains('deck-closed');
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
function focusBusiness() {
  const el = $('#biz');
  focusRect({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, 1);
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
  if (e.button > 0 || e.target.closest('button, textarea, input, .card, .sticky')) return;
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
  return { zone: el && el.closest('.zone'), deck: el && el.closest('#deck') };
};
function drop(src, { zone, deck }) {
  const from = src.dataset.z, i = +src.dataset.i, z = zone && +zone.dataset.z;
  const card = from ? S.zones[from][i] : DECKS[ui.tab][i], cardZone = zone && zone.dataset.kind !== 'steps';
  if (!zone) {
    if (from && deck) { S.zones[from].splice(i, 1); commit(); toast('Card removed from the board'); }
    return;
  }
  if (+from === z) return;
  if (cardZone && card.color && z !== 4) return toast('AI capability cards belong in step 4', 1);
  if (cardZone && card.icon && z !== 10) return toast('Ethics cards belong in step 10', 1);
  if (from) S.zones[from].splice(i, 1);
  if (!place(card, z) && from) { S.zones[from].splice(i, 0, card); commit(); }
}
function dropSticky(el, { zone }) {
  const note = S.stickies.find(n => n.id === el.dataset.s), z = zone && +zone.dataset.z;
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
function highlight(zone) {
  $$('.zone.over').forEach(z => z !== zone && z.classList.remove('over'));
  if (zone) zone.classList.add('over');
}

document.addEventListener('pointerdown', e => {
  const handle = e.target.closest('.card, .grip');
  moved = 0;
  if (handle && e.button < 1 && !e.target.closest('button')) {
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

function send(message, skip) {
  live.conns.forEach(c => { if (c !== skip && c.open) c.send(message); });
}
function share(previous) {
  if (!live.conns.length) return;
  const before = JSON.parse(previous);
  const zones = STEPS.filter(z => JSON.stringify(before.zones[z]) !== JSON.stringify(S.zones[z])).map(z => [z, S.zones[z]]);
  send({ patch: { title: S.title, stickies: S.stickies, business: S.business, zones: Object.fromEntries(zones) } });
}
function brokerConfig() {
  const broker = new URLSearchParams(location.search).get('broker');
  if (!broker) return {};
  const [host, port] = broker.split(':');
  return { host, port: +port || 443, path: '/', secure: location.protocol === 'https:' };
}
async function goLive(room, name) {
  try { await loadScript('Peer', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'); }
  catch { return toast('Could not load the live-room library', 1); }
  const id = `aubtech-canvas-${room}`, config = brokerConfig();
  if (live.peer) live.peer.destroy();
  Object.assign(live, { room, name, conns: [], host: true, peer: new Peer(id, config) });
  live.peer.on('connection', wire);
  live.peer.on('open', () => status(`Hosting ${room}`));
  live.peer.on('error', e => {
    if (e.type !== 'unavailable-id') return toast(`Live room problem: ${e.type}. Try again.`, 1);
    live.peer.destroy();
    Object.assign(live, { host: false, peer: new Peer(config) });
    live.peer.on('open', () => wire(live.peer.connect(id, { reliable: true })));
  });
}
function wire(conn) {
  conn.on('open', () => {
    live.conns.push(conn);
    if (live.host) conn.send({ full: S });
    status();
  });
  conn.on('data', message => {
    if (live.host) send(message, conn);
    if (message && message.cur) cursor(message.cur); else apply(message);
  });
  conn.on('close', () => {
    live.conns = live.conns.filter(c => c !== conn);
    status();
    if (!live.host) setTimeout(() => goLive(live.room, live.name), 1500);
  });
}
function apply(message) {
  const { full, patch } = message || {};
  if (!full && !(patch && typeof patch === 'object')) return;
  if (full && STEPS.some(filled)) {
    keepPrevious();
    toast('Your own board is kept: choose “My previous board” in Cases to get it back.');
  }
  const stickies = full || Array.isArray(patch.stickies) ? undefined : S.stickies;
  S = normalise(full || { ...S, ...patch, zones: { ...S.zones, ...patch.zones }, ...(stickies && { stickies }) });
  snap = JSON.stringify(S);
  save();
  renderAll();
  if (Date.now() - (live.announced || 0) > 10000) {
    live.announced = Date.now();
    $('#announce').textContent = full ? `You joined the board “${S.title}”.` : 'A teammate updated the board.';
  }
}
function status(text) {
  $('#liveBtn').classList.add('on');
  $('#liveBtn span').textContent = text || (live.host ? `${live.conns.length + 1} live · ${live.room}` : `Live · ${live.room}`);
}
function cursor({ id, n, x, y }) {
  if (!matches(/^[a-z0-9]{1,12}$/, id) || !Number.isFinite(x) || !Number.isFinite(y)) return;
  const el = $(`.cursor[data-id="${id}"]`) || $('#world').appendChild(make('div', { className: 'cursor' }));
  el.dataset.id = id;
  el.textContent = text(n, 24) || 'Teammate';
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, background: `hsl(${parseInt(id, 36) % 360} 65% 40%)` });
  clearTimeout(el.timer);
  el.timer = setTimeout(() => el.remove(), 6000);
}
function invite() {
  const url = new URL(location.href);
  url.searchParams.set('room', $('#roomIn').value.toUpperCase());
  return url.href;
}
