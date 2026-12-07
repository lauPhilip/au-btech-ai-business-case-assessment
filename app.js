/* AU BTECH AI Business Case Canvas logic: board state, rendering, cards and persistence. Max 300 lines, comments only here (see AGENTS.md). */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9), clone = o => JSON.parse(JSON.stringify(o));
const COLORS = ['#fff9b1', '#d5f692', '#c9dffb', '#fdd0e3', '#ffd8b0'], KEY = 'au_btech_canvas_v3', DECKS = JSON.parse($('#decks').textContent);
const ZONES = Object.fromEntries($$('.zone').map(el => [el.dataset.z, el])), STEPS = Object.keys(ZONES).map(Number).sort((a, b) => a - b);
const blank = () => ({ title: 'Untitled AI business case', zones: Object.fromEntries(STEPS.map(z => [z, []])), stickies: [] });
const ui = { active: 4, tab: 'capability' }, cam = { x: 0, y: 0, z: 1 }, pts = new Map(), vp = $('#viewport');
const hist = { past: [], future: [] }, KEYS = { n: ['sticky'], c: ['deck'], f: ['focus'], 0: ['fit'], '?': ['help'],
  '+': ['zoom', { f: 1.25 }], '=': ['zoom', { f: 1.25 }], '-': ['zoom', { f: .8 }], ArrowLeft: ['go', { d: -1 }], ArrowRight: ['go', { d: 1 }] };
let last = null, moved = 0, gs = 1, drag = null, snap = '', S = normalise(read());

function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function normalise(d) {
  const b = blank(); if (!d) return b;
  return { title: d.title || d.projectTitle || b.title, zones: { ...b.zones, ...d.zones }, stickies: d.stickies || [] };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full or blocked', 1); } }
function record() {
  const now = JSON.stringify(S);
  if (snap && now !== snap) { hist.past.push(snap); hist.past.splice(0, hist.past.length - 100); hist.future = []; }
  snap = now; save();
}
function commit() { record(); renderAll(); }
function typed() { save(); clearTimeout(ui.typing); ui.typing = setTimeout(record, 600); }
function undo(dir) {
  const [from, to] = dir < 0 ? [hist.past, hist.future] : [hist.future, hist.past];
  if (!from.length) return toast(`Nothing to ${dir < 0 ? 'undo' : 'redo'}`, 1);
  to.push(snap); snap = from.pop(); S = JSON.parse(snap); save(); renderAll();
}
function toast(msg, warn) {
  const el = Object.assign(document.createElement('div'), { className: `toast${warn ? ' warn' : ''}`, textContent: msg });
  $('#toasts').append(el); setTimeout(() => el.remove(), 2800);
}
function contrast(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .179 ? '#050038' : '#fff';
}

function cardHTML(c, attrs, removable) {
  const kind = c.color ? 'cap' : c.icon ? 'eth' : 'std';
  const style = c.color ? ` style="--c:${c.color};--t:${contrast(c.color)}"` : '';
  return `<div class="card ${kind}" ${attrs}${style}>${c.number ? `<small>#${esc(c.number)} · ${esc(c.complexity)}</small>` : ''}`
    + `${c.icon ? `<i data-lucide="${esc(c.icon)}"></i>` : ''}<strong>${esc(c.title)}</strong>${c.desc ? `<p>${esc(c.desc)}</p>` : ''}`
    + `${removable ? `<button class="x" data-act="del" ${attrs} aria-label="Remove ${esc(c.title)}">×</button>` : ''}</div>`;
}
function renderZone(z) {
  const el = ZONES[z], items = S.zones[z] || [];
  el.classList.toggle('active', z === ui.active);
  $('.items', el).innerHTML = el.dataset.kind === 'steps'
    ? items.map((t, i) => `<div class="step-row"><span>${i + 1}</span><textarea rows="1" data-z="${z}" data-i="${i}"`
      + ` placeholder="Describe step ${i + 1}" aria-label="Step ${z}, line ${i + 1}">${esc(t)}</textarea><button class="x" data-act="del" data-z="${z}"`
      + ` data-i="${i}" aria-label="Remove line ${i + 1}">×</button></div>`).join('')
      + `<button class="add" data-act="addLine" data-z="${z}">+ Add line</button>`
    : items.length ? items.map((c, i) => cardHTML(c, `data-z="${z}" data-i="${i}"`, true)).join('')
      : '<p class="empty">Drag a card here, or select this zone and tap a card in the deck</p>';
}
function renderDeck() {
  const z = ui.active, tab = $(`[data-tab="${ui.tab}"]`), placed = new Set(Object.values(S.zones).flat().map(c => c && c.id));
  $$('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === tab));
  $('#deckNum').textContent = z;
  $('#deckTitle').textContent = `Step ${z} · ${$('h3', ZONES[z]).textContent}`;
  $('#deckSub').textContent = $('header p', ZONES[z]).textContent;
  $('#deckCards').innerHTML = DECKS[ui.tab].map((c, i) => cardHTML(c, `data-act="place" data-i="${i}" role="button" tabindex="0"`
    + ` data-target="${c.z || tab.dataset.z}"${placed.has(c.id) ? ' data-placed' : ''} aria-label="Place ${esc(c.title)}"`)).join('');
}
const filled = z => (S.zones[z] || []).some(it => typeof it === 'string' ? it.trim() : it);
function renderSteps() {
  $('#steps').innerHTML = STEPS.map(z => `<li><button data-act="step" data-z="${z}" class="${filled(z) ? 'done' : ''}"`
    + `${z === ui.active ? ' aria-current="step"' : ''} aria-label="Step ${z}: ${esc($('h3', ZONES[z]).textContent)}`
    + `${filled(z) ? ', done' : ''}">${z}</button></li>`).join('');
  $('#progress').textContent = `${STEPS.filter(filled).length} of ${STEPS.length} steps`;
  $('#steps [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function renderStickies() {
  $('#stickies').innerHTML = S.stickies.map(n => `<div class="sticky" data-s="${n.id}" style="left:${n.x}px;top:${n.y}px;--s:${n.c}">`
    + `<div class="grip" title="Drag to move, or drop into a zone"><button class="x" data-act="unstick" data-s="${n.id}" aria-label="Delete note">×</button></div>`
    + `<textarea data-s="${n.id}" aria-label="Sticky note" placeholder="Type an idea…">${esc(n.t)}</textarea></div>`).join('');
}
function renderAll() {
  STEPS.forEach(renderZone); renderDeck(); renderSteps(); renderStickies();
  if (document.activeElement !== $('#title')) $('#title').value = S.title;
  $$('.step-row textarea').forEach(fit); window.lucide && lucide.createIcons();
}
function fit(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; }

function applyCam() {
  $('#world').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`;
  vp.style.backgroundPosition = `${cam.x}px ${cam.y}px`; vp.style.backgroundSize = `${24 * cam.z}px ${24 * cam.z}px`;
  $('#zoomPct').textContent = `${Math.round(cam.z * 100)}%`;
}
function zoomAt(f, cx = innerWidth / 2, cy = innerHeight / 2) {
  const z = Math.min(3, Math.max(.15, cam.z * f));
  cam.x = cx - (cx - cam.x) * z / cam.z; cam.y = cy - (cy - cam.y) * z / cam.z; cam.z = z; applyCam();
}
function visibleArea() {
  const open = !document.body.classList.contains('deck-closed');
  const d = open ? $('#deck').getBoundingClientRect() : { left: innerWidth, top: innerHeight }, sheet = d.top > innerHeight / 2, top = innerWidth > 760 ? 72 : 124;
  const x = innerWidth > 760 ? 84 : 16;
  return { x, y: top, w: (sheet ? innerWidth : d.left) - x - 16, h: (sheet ? d.top : innerHeight) - top - 64 };
}
function focusRect(r, maxZ = 1) {
  const a = visibleArea(); cam.z = Math.max(.15, Math.min(maxZ, a.w / r.w, a.h / r.h));
  cam.x = a.x + (a.w - r.w * cam.z) / 2 - r.x * cam.z; cam.y = a.y + (a.h - r.h * cam.z) / 2 - r.y * cam.z; applyCam();
}
const fitBoard = () => focusRect({ x: 0, y: -30, w: $('#frame').offsetWidth, h: $('#frame').offsetHeight + 30 });
const home = () => innerWidth > 760 ? fitBoard() : focusZone(ui.active);
const focusZone = z => { const el = ZONES[z]; focusRect({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, 1.2); };
const pinch = ([a, b] = [...pts.values()]) => b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
vp.addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target.closest('button, textarea, input, .card, .sticky')) return;
  if (!pts.size) moved = 0;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = pinch(); vp.classList.add('panning');
});
addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const p = pinch();
  if (pts.size > 1 && last.d) zoomAt(p.d / last.d, p.x, p.y);
  cam.x += p.x - last.x; cam.y += p.y - last.y; moved += Math.abs(p.x - last.x) + Math.abs(p.y - last.y); last = p; applyCam();
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => {
  pts.delete(e.pointerId); last = pts.size ? pinch() : null; if (!pts.size) vp.classList.remove('panning');
}));
vp.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY / 250), e.clientX, e.clientY);
  else { cam.x -= e.deltaX; cam.y -= e.deltaY; applyCam(); }
}, { passive: false });
vp.addEventListener('gesturestart', e => { e.preventDefault(); gs = 1; });
vp.addEventListener('gesturechange', e => { e.preventDefault(); zoomAt(e.scale / gs, e.clientX, e.clientY); gs = e.scale; });
vp.addEventListener('scroll', () => { cam.x -= vp.scrollLeft; cam.y -= vp.scrollTop; vp.scrollTo(0, 0); applyCam(); });
document.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);

function select(z) { ui.active = z; ui.tab = ZONES[z].dataset.deck; renderAll(); }
function place(card, z) {
  const el = ZONES[z], list = S.zones[z], max = +el.dataset.max || 99;
  if (el.dataset.kind === 'steps') list.push(card.title);
  else if (list.some(c => c.id === card.id)) return toast('That card is already in this zone', 1);
  else if (max === 1) S.zones[z] = [clone(card)];
  else if (list.length >= max) return toast(`Step ${z} takes at most ${max} cards. Remove one first.`, 1);
  else list.push(clone(card));
  ui.active = z; commit(); return true;
}
const dropTarget = (x, y, el = document.elementFromPoint(x, y)) => ({ zone: el && el.closest('.zone'), deck: el && el.closest('#deck') });
function drop(src, { zone, deck }) {
  const from = src.dataset.z, i = +src.dataset.i, card = from ? S.zones[from][i] : DECKS[ui.tab][i], z = zone && +zone.dataset.z;
  if (!zone) return from && deck && (S.zones[from].splice(i, 1), commit(), toast('Card removed from the board'));
  if (+from === z) return;
  if (zone.dataset.kind !== 'steps' && card.color && z !== 4) return toast('AI capability cards belong in step 4', 1);
  if (zone.dataset.kind !== 'steps' && card.icon && z !== 10) return toast('Ethics cards belong in step 10', 1);
  if (from) S.zones[from].splice(i, 1);
  if (!place(card, z) && from) { S.zones[from].splice(i, 0, card); commit(); }
}
function dropSticky(el, { zone }) {
  const n = S.stickies.find(s => s.id === el.dataset.s), z = zone && +zone.dataset.z;
  if (z === 4 || z === 10) { renderStickies(); return toast(`Step ${z} only takes cards from the deck`, 1); }
  if (z) return place({ id: `c-${uid()}`, title: n.t.trim() || 'Untitled note', desc: '' }, z) && (ACT.unstick(el), toast(`Note added to step ${z}`));
  n.x = parseFloat(el.style.left); n.y = parseFloat(el.style.top); commit();
}
document.addEventListener('pointerdown', e => {
  const src = e.target.closest('.card, .grip'); moved = 0;
  if (src && e.button < 1 && !e.target.closest('button')) drag = { src: src.closest('.card, .sticky'), id: e.pointerId, x: e.clientX, y: e.clientY };
});
function startDrag() {
  const s = drag.src; drag.on = true; moved = 99; drag.sticky = !!s.dataset.s;
  if (drag.sticky) { drag.ox = parseFloat(s.style.left); drag.oy = parseFloat(s.style.top); return s.classList.add('dragging'); }
  drag.r = s.getBoundingClientRect(); drag.k = s.closest('#world') ? cam.z : 1;
  drag.ghost = Object.assign(s.cloneNode(true), { className: `${s.className} ghost` });
  drag.ghost.style.width = `${s.offsetWidth}px`; document.body.append(drag.ghost);
}
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) { if (Math.hypot(dx, dy) < 6) return; startDrag(); }
  if (drag.sticky) Object.assign(drag.src.style, { left: `${drag.ox + dx / cam.z}px`, top: `${drag.oy + dy / cam.z}px` });
  else drag.ghost.style.transform = `translate(${drag.r.left + dx}px,${drag.r.top + dy}px) scale(${drag.k}) rotate(2deg)`;
  const t = dropTarget(e.clientX, e.clientY);
  $$('.zone.over').forEach(z => z !== t.zone && z.classList.remove('over')); t.zone && t.zone.classList.add('over');
});
['pointerup', 'pointercancel'].forEach(type => addEventListener(type, e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, t = dropTarget(e.clientX, e.clientY); drag = null; $$('.zone.over').forEach(z => z.classList.remove('over'));
  if (d.sticky) { d.src.classList.remove('dragging'); dropSticky(d.src, type === 'pointerup' ? t : {}); }
  else if (d.on) { d.ghost.remove(); if (type === 'pointerup') drop(d.src, t); }
}));

function replace(next, label) { S = normalise(next); commit(); home(); toast(`Loaded “${label || S.title}”`); }
async function loadCase(name) {
  if (name === 'blank') return replace(blank(), 'Blank board');
  try { replace(await (await fetch(`case_examples/${name}.json`)).json()); }
  catch { toast('Could not load the case. Serve the folder over http (see AGENTS.md).', 1); }
}
const slug = () => S.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board';
function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function markdown() {
  const line = (it, i) => typeof it === 'string' ? `${i + 1}. ${it}` : `- **${it.title}**${it.desc ? ` — ${it.desc}` : ''}`;
  return `# ${S.title}\n\n` + STEPS.map(z => `## Step ${z}. ${$('h3', ZONES[z]).textContent}\n`
    + ((S.zones[z] || []).filter(Boolean).map(line).join('\n') || '_Empty_')).join('\n\n') + '\n';
}

const ACT = {
  place: el => place(DECKS[ui.tab][el.dataset.i], +el.dataset.target),
  del: el => { S.zones[el.dataset.z].splice(+el.dataset.i, 1); commit(); },
  addLine: el => { const z = el.dataset.z; S.zones[z].push(''); commit(); $$('textarea', ZONES[z]).pop().focus(); },
  tab: el => { ui.tab = el.dataset.tab; ui.active = +el.dataset.z; renderAll(); },
  md: () => navigator.clipboard.writeText(markdown()).then(() => toast('Report copied as Markdown'), () => toast('Clipboard blocked by the browser', 1)),
  save: () => { download(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), `${slug()}.aicanvas.json`); toast('Board saved'); },
  open: () => $('#fileIn').click(),
  zoom: el => zoomAt(+el.dataset.f),
  fit: fitBoard,
  undo: el => undo(+el.dataset.d),
  help: () => toast('Shortcuts: N sticky · C cards · F focus · 0 fit · + − zoom · ← → steps · ⌘/Ctrl+Z undo, ⇧ to redo'),
  step: el => { select(+el.dataset.z); focusZone(ui.active); },
  go: el => { select(STEPS[(STEPS.indexOf(ui.active) + +el.dataset.d + STEPS.length) % STEPS.length]); focusZone(ui.active); },
  focus: () => focusZone(ui.active),
  sticky: () => {
    const a = visibleArea(), id = uid();
    S.stickies.push({ id, t: '', c: COLORS[S.stickies.length % COLORS.length],
      x: Math.round((a.x + a.w / 2 - cam.x) / cam.z - 100 + Math.random() * 40), y: Math.round((a.y + a.h / 2 - cam.y) / cam.z - 80) });
    commit(); $(`textarea[data-s="${id}"]`).focus();
  },
  unstick: el => { S.stickies = S.stickies.filter(n => n.id !== el.dataset.s); commit(); },
  deck: () => { const closed = document.body.classList.toggle('deck-closed'); $('#deckBtn').setAttribute('aria-pressed', !closed); },
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) { e.stopPropagation(); return ACT[a.dataset.act](a); }
  const z = e.target.closest('.zone');
  if (z && !e.target.closest('textarea, .sticky')) select(+z.dataset.z);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); return e.target.click(); }
  const mod = e.ctrlKey || e.metaKey, typing = e.target.closest('input, textarea, select'), k = KEYS[e.key];
  if (mod && !typing && /^[zy]$/i.test(e.key)) { e.preventDefault(); return undo(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); }
  if (k && !mod && !typing && !e.altKey) { e.preventDefault(); ACT[k[0]]({ dataset: k[1] || {} }); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('.step-row textarea')) { S.zones[t.dataset.z][+t.dataset.i] = t.value; fit(t); typed(); }
  if (t.matches('.sticky textarea')) { S.stickies.find(n => n.id === t.dataset.s).t = t.value; typed(); }
  if (t === $('#title')) { S.title = t.value; typed(); }
  if (t === $('#customIn')) {
    const n = t.value.trim().split(/\s+/).filter(Boolean).length, hint = $('#customHint');
    hint.textContent = n > 12 ? `${n} words. Shorter cards are read faster (aim for 12 or fewer).` : `${n} / 12 words`;
    hint.classList.toggle('warn', n > 12);
  }
});
$('#custom').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('#customIn').value.trim(); if (!text) return;
  const z = ui.active, card = { id: `c-${uid()}`, title: text, desc: '' };
  if (z === 4) Object.assign(card, { number: '★', complexity: 'Custom', color: '#4262ff' });
  if (z === 10) card.icon = 'badge-check';
  $('#customIn').value = ''; place(card, z);
});
$('#caseSelect').addEventListener('change', e => { if (e.target.value) loadCase(e.target.value); e.target.value = ''; });
$('#fileIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d.zones) throw 0; replace(d); } catch { toast('That file is not a saved board', 1); }
});

const firstVisit = !read();
record(); renderAll(); home();
if (firstVisit) loadCase('case_1_hr_cv_screening');
