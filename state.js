/* AU BTECH AI Business Case Canvas, data model: shared helpers, the board state, validation of anything loaded or received, persistence, undo history and the readability formulas. Loaded first; app.js and canvas.js build on it (see AGENTS.md). */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
const make = (tag, props) => Object.assign(document.createElement(tag), props);

const KEY = 'au_btech_canvas_v3';
const BACKUP_KEY = `${KEY}_before_room`;
const COLORS = ['#fff9b1', '#d5f692', '#c9dffb', '#fdd0e3', '#ffd8b0'];
const DECKS = JSON.parse($('#decks').textContent);
const ZONES = Object.fromEntries($$('.zone').map(el => [el.dataset.z, el]));
const STEPS = Object.keys(ZONES).map(Number).sort((a, b) => a - b);
const HEX = /^#[0-9a-f]{6}$/i;
const SAFE_ID = /^[\w-]{1,40}$/;
const BUSINESS = ['today', 'target', 'invest', 'running', 'data', 'risk', 'verdict'];
const matches = (pattern, value) => typeof value === 'string' && pattern.test(value);
const ui = { active: 4, tab: 'capability' };
const hist = { past: [], future: [] };
let snap = '';
let S;

function blank() {
  return { title: 'Untitled AI business case', zones: Object.fromEntries(STEPS.map(z => [z, []])), stickies: [], business: {} };
}
function read() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Browser storage is full or blocked', 1); }
}

const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : typeof value === 'number' ? String(value) : '';
function cleanCard(item) {
  if (typeof item === 'string') return item.trim() ? { id: `c-${uid()}`, title: text(item, 200), desc: '' } : null;
  if (!item || typeof item !== 'object' || !text(item.title, 200).trim()) return null;
  const card = { id: matches(SAFE_ID, item.id) ? item.id : `c-${uid()}`, title: text(item.title, 200), desc: text(item.desc, 400) };
  if (matches(HEX, item.color)) Object.assign(card, { color: item.color, number: text(item.number, 4), complexity: text(item.complexity, 30) });
  if (matches(/^[a-z0-9-]{1,40}$/, item.icon)) card.icon = item.icon;
  return card;
}
function cleanLine(item) {
  return typeof item === 'string' ? item.slice(0, 500) : text(item && item.title, 500);
}
function cleanSticky(note) {
  if (!note || !Number.isFinite(note.x) || !Number.isFinite(note.y)) return null;
  return {
    id: matches(SAFE_ID, note.id) ? note.id : uid(), t: text(note.t, 1000),
    c: COLORS.includes(note.c) ? note.c : COLORS[0], x: Math.round(note.x), y: Math.round(note.y),
    ...(Number.isInteger(note.v) && note.v > 0 && { v: Math.min(note.v, 99) }),
  };
}
function normalise(d) {
  const b = blank();
  if (!d || typeof d !== 'object') return b;
  const zones = Object.fromEntries(STEPS.map(z => {
    const items = Array.isArray(d.zones && d.zones[z]) ? d.zones[z] : [], el = ZONES[z];
    if (el.dataset.kind === 'steps') return [z, items.map(cleanLine)];
    return [z, items.map(cleanCard).filter(Boolean).slice(0, +el.dataset.max || 99)];
  }));
  const stickies = (Array.isArray(d.stickies) ? d.stickies : []).map(cleanSticky).filter(Boolean);
  const business = Object.fromEntries(BUSINESS.map(k => [k, text(d.business && d.business[k], 200)]).filter(([, v]) => v));
  return { title: text(d.title || d.projectTitle, 80) || b.title, zones, stickies, business };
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
  renderCheck();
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

const words = t => String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
const syllables = w => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouyæøå]+/g) || []).length);
function readability() {
  const teamText = z => ZONES[z].dataset.kind === 'steps' ? S.zones[z] : S.zones[z].filter(c => c.id.startsWith('c-')).map(c => c.title);
  const lines = STEPS.flatMap(teamText).filter(t => t && t.trim());
  const w = lines.flatMap(words);
  if (!w.length) return null;
  const sentences = lines.reduce((n, t) => n + Math.max(1, (t.match(/[.!?:;]+(?=\s|$)/g) || []).length), 0);
  const lix = w.length / sentences + 100 * w.filter(x => x.length > 6).length / w.length;
  const grade = 0.39 * w.length / sentences + 11.8 * w.reduce((n, x) => n + syllables(x), 0) / w.length - 15.59;
  return { lix: Math.round(lix), grade: Math.max(0, Math.round(grade)), long: lines.filter(t => words(t).length > 15).length };
}

S = normalise(read());
