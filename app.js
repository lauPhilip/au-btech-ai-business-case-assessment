/* AU BTECH AI Business Case Canvas, board logic: state, history, readability, rendering, 33A placement rules, actions and start-up. The canvas surface and live rooms live in canvas.js (see AGENTS.md). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
const make = (tag, props) => Object.assign(document.createElement(tag), props);

const KEY = 'au_btech_canvas_v3';
const COLORS = ['#fff9b1', '#d5f692', '#c9dffb', '#fdd0e3', '#ffd8b0'];
const DECKS = JSON.parse($('#decks').textContent);
const ZONES = Object.fromEntries($$('.zone').map(el => [el.dataset.z, el]));
const STEPS = Object.keys(ZONES).map(Number).sort((a, b) => a - b);
const KEYS = {
  n: ['sticky'], c: ['deck'], f: ['focus'], 0: ['fit'], '?': ['help'],
  '+': ['zoom', { f: 1.25 }], '=': ['zoom', { f: 1.25 }], '-': ['zoom', { f: 0.8 }],
  ArrowLeft: ['go', { d: -1 }], ArrowRight: ['go', { d: 1 }],
};
const ui = { active: 4, tab: 'capability' };
const hist = { past: [], future: [] };
let snap = '';
let S = normalise(read());

function blank() {
  return { title: 'Untitled AI business case', zones: Object.fromEntries(STEPS.map(z => [z, []])), stickies: [] };
}
function read() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
function normalise(d) {
  const b = blank();
  if (!d) return b;
  return { title: d.title || d.projectTitle || b.title, zones: { ...b.zones, ...d.zones }, stickies: d.stickies || [] };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full or blocked', 1); }
}

function record() {
  const now = JSON.stringify(S);
  if (snap && now !== snap) {
    hist.past.push(snap);
    hist.past.splice(0, hist.past.length - 100);
    hist.future = [];
    share(snap);
  }
  snap = now;
  save();
}
function commit() { record(); renderAll(); }
function typed() {
  save();
  renderScore();
  clearTimeout(ui.typing);
  ui.typing = setTimeout(record, 400);
}
function undo(dir) {
  const [from, to] = dir < 0 ? [hist.past, hist.future] : [hist.future, hist.past];
  if (!from.length) return toast(`Nothing to ${dir < 0 ? 'undo' : 'redo'}`, 1);
  to.push(snap);
  snap = from.pop();
  S = JSON.parse(snap);
  save();
  renderAll();
  share(to.at(-1));
}
function toast(msg, warn) {
  const el = $('#toasts').appendChild(make('div', { className: `toast${warn ? ' warn' : ''}`, textContent: msg }));
  setTimeout(() => el.remove(), 3200);
}
function contrast(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#050038' : '#fff';
}

const words = t => String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
const syllables = w => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouyæøå]+/g) || []).length);
function readability() {
  const teamText = z => ZONES[z].dataset.kind === 'steps' ? S.zones[z] : S.zones[z].filter(c => c.id.startsWith('c-')).map(c => c.title);
  const text = STEPS.flatMap(teamText).filter(t => t && t.trim());
  const w = text.flatMap(words);
  if (!w.length) return null;
  const sentences = text.reduce((n, t) => n + Math.max(1, (t.match(/[.!?:;]+(?=\s|$)/g) || []).length), 0);
  const lix = w.length / sentences + 100 * w.filter(x => x.length > 6).length / w.length;
  const grade = 0.39 * w.length / sentences + 11.8 * w.reduce((n, x) => n + syllables(x), 0) / w.length - 15.59;
  return { lix: Math.round(lix), grade: Math.max(0, Math.round(grade)), long: text.filter(t => words(t).length > 15).length };
}
function renderScore() {
  const r = readability(), el = $('#score');
  const band = r && ['very easy', 'easy', 'medium', 'hard', 'very hard'][Math.min(4, Math.max(0, Math.floor((r.lix - 15) / 10)))];
  el.textContent = r ? `LIX ${r.lix} · ${band}${r.long ? ` · ${r.long} long` : ''}` : 'LIX –';
  el.className = r && (r.lix >= 55 || r.long) ? 'warn' : 'ok';
  el.title = r ? `LIX ${r.lix} (${band}), Flesch–Kincaid grade ${r.grade}, ${r.long} line(s) over 15 words. Click for tips.`
    : 'Write some steps to get a score';
  $$('.step-row textarea').forEach(t => t.parentNode.classList.toggle('long', words(t.value).length > 15));
}

function cardHTML(c, attrs, removable) {
  const kind = c.color ? 'cap' : c.icon ? 'eth' : 'std';
  const style = c.color ? ` style="--c:${c.color};--t:${contrast(c.color)}"` : '';
  const badge = c.number ? `<small>#${esc(c.number)} · ${esc(c.complexity)}</small>` : '';
  const icon = c.icon ? `<i data-lucide="${esc(c.icon)}"></i>` : '';
  const remove = removable ? `<button class="x" data-act="del" ${attrs} aria-label="Remove ${esc(c.title)}">×</button>` : '';
  return `<div class="card ${kind}" ${attrs}${style}>${badge}${icon}<strong>${esc(c.title)}</strong>`
    + `${c.desc ? `<p>${esc(c.desc)}</p>` : ''}${remove}</div>`;
}
function stepRowHTML(z, t, i) {
  return `<div class="step-row"><span>${i + 1}</span>`
    + `<textarea rows="1" data-z="${z}" data-i="${i}" placeholder="Describe step ${i + 1}" aria-label="Step ${z}, line ${i + 1}">${esc(t)}</textarea>`
    + `<button class="x" data-act="del" data-z="${z}" data-i="${i}" aria-label="Remove line ${i + 1}">×</button></div>`;
}
function renderZone(z) {
  const el = ZONES[z], items = S.zones[z] || [];
  el.classList.toggle('active', z === ui.active);
  if (el.dataset.kind === 'steps') {
    $('.items', el).innerHTML = items.map((t, i) => stepRowHTML(z, t, i)).join('')
      + `<button class="add" data-act="addLine" data-z="${z}">+ Add line</button>`;
  } else {
    $('.items', el).innerHTML = items.map((c, i) => cardHTML(c, `data-z="${z}" data-i="${i}"`, true)).join('')
      || '<p class="empty">Drag a card here, or select this zone and tap a card in the deck</p>';
  }
}
function renderDeck() {
  const z = ui.active, tab = $(`[data-tab="${ui.tab}"]`);
  const placed = new Set(Object.values(S.zones).flat().map(c => c && c.id));
  $$('[data-tab]').forEach(b => b.setAttribute('aria-selected', b === tab));
  $('#deckNum').textContent = z;
  $('#deckTitle').textContent = `Step ${z} · ${$('h3', ZONES[z]).textContent}`;
  $('#deckSub').textContent = $('header p', ZONES[z]).textContent;
  $('#deckCards').innerHTML = DECKS[ui.tab].map((c, i) => cardHTML(c, `data-act="place" data-i="${i}" role="button" tabindex="0"`
    + ` data-target="${c.z || tab.dataset.z}"${placed.has(c.id) ? ' data-placed' : ''} aria-label="Place ${esc(c.title)}"`)).join('');
}
const filled = z => (S.zones[z] || []).some(it => typeof it === 'string' ? it.trim() : it);
function renderSteps() {
  $('#steps').innerHTML = STEPS.map(z => {
    const name = esc($('h3', ZONES[z]).textContent), done = filled(z);
    return `<li><button data-act="step" data-z="${z}" class="${done ? 'done' : ''}"${z === ui.active ? ' aria-current="step"' : ''}`
      + ` aria-label="Step ${z}: ${name}${done ? ', done' : ''}">${z}</button></li>`;
  }).join('');
  $('#progress').textContent = `${STEPS.filter(filled).length} of ${STEPS.length} steps`;
  $('#steps [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function renderStickies() {
  $('#stickies').innerHTML = S.stickies.map(n => `<div class="sticky" data-s="${n.id}" style="left:${n.x}px;top:${n.y}px;--s:${n.c}">`
    + `<div class="grip" title="Drag to move, or drop into a zone"><button class="x" data-act="unstick" data-s="${n.id}" aria-label="Delete note">×</button></div>`
    + `<textarea data-s="${n.id}" aria-label="Sticky note" placeholder="Type an idea…">${esc(n.t)}</textarea></div>`).join('');
}
function renderAll() {
  const f = document.activeElement;
  const keep = f && f.matches('#world textarea') && { z: f.dataset.z, i: f.dataset.i, s: f.dataset.s, at: f.selectionStart };
  STEPS.forEach(renderZone);
  renderDeck();
  renderSteps();
  renderStickies();
  renderScore();
  if (document.activeElement !== $('#title')) $('#title').value = S.title;
  $$('.step-row textarea').forEach(fit);
  if (window.lucide) lucide.createIcons();
  const t = keep && $(keep.s ? `textarea[data-s="${keep.s}"]` : `textarea[data-z="${keep.z}"][data-i="${keep.i}"]`);
  if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(keep.at, keep.at); }
}
function fit(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; }

function select(z) { ui.active = z; ui.tab = ZONES[z].dataset.deck; renderAll(); }
function place(card, z) {
  const el = ZONES[z], list = S.zones[z], max = +el.dataset.max || 99;
  if (el.dataset.kind === 'steps') list.push(card.title);
  else if (list.some(c => c.id === card.id)) return toast('That card is already in this zone', 1);
  else if (max === 1) S.zones[z] = [clone(card)];
  else if (list.length >= max) return toast(`Step ${z} takes at most ${max} cards. Remove one first.`, 1);
  else list.push(clone(card));
  ui.active = z;
  commit();
  return true;
}
function replace(next, label) {
  S = normalise(next);
  commit();
  home();
  toast(`Loaded “${label || S.title}”`);
}
async function loadCase(name) {
  if (name === 'blank') return replace(blank(), 'Blank board');
  try { replace(await (await fetch(`case_examples/${name}.json`)).json()); }
  catch { toast('Could not load the case. Serve the folder over http (see AGENTS.md).', 1); }
}
const slug = () => S.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board';
function download(href, name) {
  make('a', { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}
function markdown() {
  const line = (it, i) => typeof it === 'string' ? `${i + 1}. ${it}` : `- **${it.title}**${it.desc ? ` — ${it.desc}` : ''}`;
  const r = readability(), score = r ? `_Readability: LIX ${r.lix}, Flesch–Kincaid grade ${r.grade}_\n\n` : '';
  const step = z => `## Step ${z}. ${$('h3', ZONES[z]).textContent}\n${(S.zones[z] || []).filter(Boolean).map(line).join('\n') || '_Empty_'}`;
  return `# ${S.title}\n\n${score}${STEPS.map(step).join('\n\n')}\n`;
}
function addSticky() {
  const a = visibleArea(), id = uid();
  const x = (a.x + a.w / 2 - cam.x) / cam.z - 100 + Math.random() * 40, y = (a.y + a.h / 2 - cam.y) / cam.z - 80;
  S.stickies.push({ id, t: '', c: COLORS[S.stickies.length % COLORS.length], x: Math.round(x), y: Math.round(y) });
  commit();
  $(`textarea[data-s="${id}"]`).focus();
}

const ACT = {
  place: el => place(DECKS[ui.tab][el.dataset.i], +el.dataset.target),
  del: el => { S.zones[el.dataset.z].splice(+el.dataset.i, 1); commit(); },
  addLine: el => { S.zones[el.dataset.z].push(''); commit(); $$('textarea', ZONES[el.dataset.z]).pop().focus(); },
  tab: el => { ui.tab = el.dataset.tab; ui.active = +el.dataset.z; renderAll(); },
  md: () => navigator.clipboard.writeText(markdown()).then(() => toast('Report copied as Markdown'), () => toast('Clipboard blocked by the browser', 1)),
  save: () => {
    download(URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })), `${slug()}.aicanvas.json`);
    toast('Board saved');
  },
  open: () => $('#fileIn').click(),
  image: el => exportImage(el.dataset.type),
  live: () => { $('#roomIn').value ||= live.room || uid().slice(0, 5).toUpperCase(); $('#liveDlg').showModal(); },
  copyLink: () => navigator.clipboard.writeText(invite()).then(() => toast('Invite link copied'), () => toast(invite())),
  zoom: el => zoomAt(+el.dataset.f),
  fit: () => fitBoard(),
  undo: el => undo(+el.dataset.d),
  help: () => toast('Shortcuts: N sticky · C cards · F focus · 0 fit · + − zoom · ← → steps · ⌘/Ctrl+Z undo, ⇧ to redo'),
  score: () => toast('Aim for LIX under 45: short sentences (≤ 15 words per line) and few words over 6 letters. Long lines are marked in orange.'),
  step: el => { select(+el.dataset.z); focusZone(ui.active); },
  go: el => { select(STEPS[(STEPS.indexOf(ui.active) + +el.dataset.d + STEPS.length) % STEPS.length]); focusZone(ui.active); },
  focus: () => focusZone(ui.active),
  deck: () => $('#deckBtn').setAttribute('aria-pressed', !document.body.classList.toggle('deck-closed')),
  sticky: addSticky,
  unstick: el => { S.stickies = S.stickies.filter(n => n.id !== el.dataset.s); commit(); },
};

document.addEventListener('click', e => {
  const action = e.target.closest('[data-act]'), zone = e.target.closest('.zone');
  if (action) { e.stopPropagation(); ACT[action.dataset.act](action); }
  else if (zone && !e.target.closest('textarea, .sticky')) select(+zone.dataset.z);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); return e.target.click(); }
  const mod = e.ctrlKey || e.metaKey, typing = e.target.closest('input, textarea, select'), shortcut = KEYS[e.key];
  if (mod && !typing && /^[zy]$/i.test(e.key)) { e.preventDefault(); return undo(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); }
  if (shortcut && !mod && !typing && !e.altKey) { e.preventDefault(); ACT[shortcut[0]]({ dataset: shortcut[1] || {} }); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('.step-row textarea')) { S.zones[t.dataset.z][+t.dataset.i] = t.value; fit(t); typed(); }
  if (t.matches('.sticky textarea')) { S.stickies.find(n => n.id === t.dataset.s).t = t.value; typed(); }
  if (t === $('#title')) { S.title = t.value; typed(); }
  if (t === $('#customIn')) {
    const n = words(t.value).length, hint = $('#customHint');
    hint.className = n > 12 ? 'warn' : '';
    hint.textContent = n > 12 ? `${n} words. Shorter cards are read faster (aim for 12 or fewer).` : `${n} / 12 words`;
  }
});
$('#custom').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('#customIn').value.trim(), z = ui.active;
  if (!text) return;
  const extra = z === 4 ? { number: '★', complexity: 'Custom', color: '#4262ff' } : z === 10 ? { icon: 'badge-check' } : {};
  $('#customIn').value = '';
  place({ id: `c-${uid()}`, title: text, desc: '', ...extra }, z);
});
$('#caseSelect').addEventListener('change', e => {
  if (e.target.value) loadCase(e.target.value);
  e.target.value = '';
});
$('#fileIn').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!d.zones) throw new Error('not a board');
    replace(d);
  } catch { toast('That file is not a saved board', 1); }
});
$('#liveDlg').addEventListener('close', () => {
  if ($('#liveDlg').returnValue !== 'join') return;
  history.replaceState(null, '', invite());
  goLive($('#roomIn').value.toUpperCase(), $('#nameIn').value.trim());
});

addEventListener('DOMContentLoaded', () => {
  const firstVisit = !read(), room = new URLSearchParams(location.search).get('room');
  record();
  renderAll();
  home();
  if (firstVisit && !room) loadCase('case_1_hr_cv_screening');
  if (room) { $('#roomIn').value = room; $('#liveDlg').showModal(); }
});
