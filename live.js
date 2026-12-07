/* AU BTECH AI Business Case Canvas, live rooms: peer-to-peer sync over WebRTC with PeerJS, an optional room password checked by the host, per-zone patches, cursors and screen-reader announcements. Loaded last (see AGENTS.md). */
'use strict';
const live = { conns: [], me: uid(), t: 0 };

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
async function roomKey(room, password) {
  if (!password) return '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${room}:${password}`));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function goLive(room, name, password = live.password) {
  try { await loadScript('Peer', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'); }
  catch { return toast('Could not load the live-room library', 1); }
  const id = `aubtech-canvas-${room}`, config = brokerConfig(), key = await roomKey(room, password);
  if (live.peer) live.peer.destroy();
  Object.assign(live, { room, name, password, key, denied: false, conns: [], host: true, peer: new Peer(id, config) });
  live.peer.on('connection', wire);
  live.peer.on('open', () => status(`Hosting ${room}`));
  live.peer.on('error', e => {
    if (e.type !== 'unavailable-id') return toast(`Live room problem: ${e.type}. Try again.`, 1);
    live.peer.destroy();
    Object.assign(live, { host: false, peer: new Peer(config) });
    live.peer.on('open', () => wire(live.peer.connect(id, { reliable: true, metadata: { key } })));
  });
}
function wire(conn) {
  conn.on('open', () => {
    if (live.host && (conn.metadata || {}).key !== live.key) {
      conn.send({ denied: true });
      return setTimeout(() => conn.close(), 300);
    }
    live.conns.push(conn);
    if (live.host) conn.send({ full: S });
    status();
  });
  conn.on('data', message => {
    if (message && message.denied) {
      live.denied = true;
      return toast('Wrong room password. Ask the person who opened the room.', 1);
    }
    if (!live.conns.includes(conn)) return;
    if (live.host) send(message, conn);
    if (message && Number.isFinite(message.timer)) return startTimer(Math.max(0, Math.min(message.timer, 3600000)), true);
    if (message && message.cur) cursor(message.cur); else apply(message);
  });
  conn.on('close', () => {
    if (!live.conns.includes(conn) && live.host) return;
    live.conns = live.conns.filter(c => c !== conn);
    status();
    if (!live.host && !live.denied) setTimeout(() => goLive(live.room, live.name), 1500);
  });
}
function apply(message) {
  const { full, patch } = message || {};
  if (!full && !(patch && typeof patch === 'object')) return;
  if (full && STEPS.some(filled)) {
    keepPrevious();
    toast('Your own board is kept: choose “Restore my previous board” in Save & share to get it back.');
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
