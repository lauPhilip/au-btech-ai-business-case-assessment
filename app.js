/* AU BTECH AI Business Case Canvas, board interface: rendering, 33A placement rules, cases and files, actions and start-up. Keyboard and form input are handled in input.js. Builds on state.js; the health check lives in coach.js, and the canvas surface and live rooms live in canvas.js (see AGENTS.md). */
'use strict';
const KEYS = {
  n: ['sticky'], c: ['deck'], f: ['focus'], 0: ['fit'], '?': ['help'],
  '+': ['zoom', { f: 1.25 }], '=': ['zoom', { f: 1.25 }], '-': ['zoom', { f: 0.8 }],
  ArrowLeft: ['go', { d: -1 }], ArrowRight: ['go', { d: 1 }],
};

function toast(msg, warn) {
  const el = $('#toasts').appendChild(make('div', { className: `toast${warn ? ' warn' : ''}`, textContent: msg }));
  setTimeout(() => el.remove(), 3200);
}
function contrast(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#102a3c' : '#fff';
}

const CATEGORIES = {
  friction: ['Friction', 'triangle-alert'], role: ['Role', 'user-round'], resource: ['Resource', 'database'],
  value: ['Value', 'trending-up'], output: ['Output', 'monitor'], ethics: ['Ethics principle'],
};
const SEARCH_HINT = { role: 'nurse', friction: 'downtime', resource: 'images', value: 'waste', capability: 'reads', ethics: 'privacy' };
const ZONE_CATEGORY = { 2: 'friction', 3: 'role', 6: 'resource', 8: 'value', 9: 'output', 10: 'ethics' };
function cardHTML(c, attrs, removable, z) {
  const remove = removable ? `<button class="x" data-act="del" ${attrs} aria-label="Remove ${esc(c.title)}">×</button>` : '';
  const editable = removable && c.id.startsWith('c-') ? ' contenteditable="plaintext-only" spellcheck="true" data-edit title="Tap to edit"' : '';
  const body = `<strong${editable}>${esc(c.title)}</strong>${c.desc ? `<p>${esc(c.desc)}</p>` : ''}`;
  if (c.color) {
    return `<div class="card std cap" ${attrs} style="--cat:${c.color};--t:${contrast(c.color)}">`
      + `<div class="cat"><i data-lucide="sparkles"></i>#${esc(c.number)} · ${esc(c.complexity)}</div>${body}`
      + `<i class="mark" data-lucide="sparkles"></i>${remove}</div>`;
  }
  const cat = c.icon ? 'ethics' : ZONE_CATEGORY[c.z || z] || 'value', [label, symbol] = CATEGORIES[cat], icon = esc(c.icon || symbol);
  return `<div class="card std" data-cat="${cat}" ${attrs}><div class="cat"><i data-lucide="${icon}"></i>${label}</div>`
    + `${body}<i class="mark" data-lucide="${icon}"></i>${remove}</div>`;
}
function stepRowHTML(z, line, i) {
  return `<div class="step-row"><span class="handle" data-z="${z}" data-i="${i}" title="Drag to reorder" aria-hidden="true">${i + 1}</span>`
    + `<textarea rows="1" data-z="${z}" data-i="${i}" placeholder="Describe step ${i + 1}" aria-label="Step ${z}, line ${i + 1}">${esc(line)}</textarea>`
    + `<button class="x" data-act="del" data-z="${z}" data-i="${i}" aria-label="Remove line ${i + 1}">×</button></div>`;
}
function renderZone(z) {
  const el = ZONES[z], items = S.zones[z] || [];
  el.classList.toggle('active', z === ui.active);
  if (el.dataset.kind === 'steps') {
    $('.items', el).innerHTML = items.map((line, i) => stepRowHTML(z, line, i)).join('')
      + `<button class="add" data-act="addLine" data-z="${z}">+ Add step</button>`;
  } else {
    $('.items', el).innerHTML = items.map((c, i) => cardHTML(c, `data-z="${z}" data-i="${i}" tabindex="0"`, true, z)).join('')
      || '<p class="empty">Drag a card here, or select this zone and tap a card in the deck</p>';
  }
}
function renderDeck() {
  const z = ui.active, writing = ZONES[z].dataset.kind === 'steps';
  const placed = new Set(Object.values(S.zones).flat().map(c => c && c.id));
  if (ui.shown !== z) { $('#deckCards').scrollTo(0, 0); ui.query = $('#deckSearch').value = ''; }
  ui.shown = z;
  const query = (ui.query || '').trim().toLowerCase();
  const inStep = c => ui.tab !== 'value' || (c.z === 9) === (z === 9);
  const fits = c => inStep(c) && (!query || `${c.title} ${c.desc} ${c.s || ''}`.toLowerCase().includes(query));
  $('#deck').classList.toggle('writing', writing);
  $('#deckWrite button').dataset.z = z;
  $('#deckNum').textContent = z;
  $('#deckTitle').textContent = `Step ${z} · ${$('h3', ZONES[z]).textContent}`;
  $('#deckSub').textContent = $('header p', ZONES[z]).textContent;
  const kind = z === 4 ? 'AI' : (CATEGORIES[ZONE_CATEGORY[z]] || ['your'])[0].toLowerCase();
  $('#customIn').placeholder = `Write your own ${kind} card…`;
  $('#deckSearch').placeholder = `Search ${kind} cards, e.g. ${SEARCH_HINT[ui.tab] || 'a word'}`;
  const deckCard = (c, i) => cardHTML(c, `data-act="place" data-i="${i}" role="button" tabindex="0" data-target="${c.z || z}"`
    + `${placed.has(c.id) ? ' data-placed' : ''} aria-label="Place ${esc(c.title)}"`, false, z);
  const own = `<button type="button" class="own" data-act="own">+ Add your own ${kind} card</button>`;
  $('#deckCards').innerHTML = own + DECKS[ui.tab].map((c, i) => fits(c) ? deckCard(c, i) : '').join('');
}
const filled = z => (S.zones[z] || []).some(it => typeof it === 'string' ? it.trim() : it);
const PHASES = [['Before', [1, 2, 3]], ['How', [4, 5, 6]], ['After', [7, 8, 9]], ['Ethics', [10, 11]]];
function renderSteps() {
  if (!$('#steps').children.length) {
    $('#steps').innerHTML = PHASES.map(([phase, zones]) => `<li><span>${phase}</span><div>`
      + zones.map(z => `<button data-act="step" data-z="${z}">${z}</button>`).join('') + '</div></li>').join('');
  }
  $$('#steps button').forEach(button => {
    const z = +button.dataset.z, done = filled(z), name = $('h3', ZONES[z]).textContent;
    button.classList.toggle('done', done);
    button.toggleAttribute('aria-current', z === ui.active);
    button.setAttribute('aria-label', `Step ${z}: ${name}${done ? ', done' : ''}`);
    button.title = name;
  });
  $('#progress').textContent = `${STEPS.filter(filled).length} of ${STEPS.length} filled`;
  $('#stepLabel').textContent = `Step ${ui.active} of ${STEPS.length} · ${$('h3', ZONES[ui.active]).textContent}`;
}
function renderStickies() {
  $('#stickies').innerHTML = S.stickies.map(n => `<div class="sticky" data-s="${n.id}" style="left:${n.x}px;top:${n.y}px;--s:${n.c}">`
    + `<div class="grip" title="Drag to move, or drop into a zone"><button class="vote${n.v ? ' has' : ''}" data-act="vote" data-s="${n.id}"`
    + ` aria-label="Vote for this note, ${n.v || 0} votes">+1 · ${n.v || 0}</button><button class="x" data-act="unstick" data-s="${n.id}" aria-label="Delete note">×</button></div>`
    + `<textarea data-s="${n.id}" aria-label="Sticky note" placeholder="Type an idea…">${esc(n.t)}</textarea></div>`).join('');
}
function renderAll() {
  const f = document.activeElement, card = f && f.matches('[data-edit]') && f.closest('.card');
  const keep = f && f.matches('#world textarea') && { z: f.dataset.z, i: f.dataset.i, s: f.dataset.s, at: f.selectionStart };
  STEPS.forEach(renderZone);
  renderDeck();
  renderSteps();
  renderStickies();
  renderCheck();
  if (document.activeElement !== $('#title')) $('#title').value = S.title;
  $$('#biz textarea').forEach(area => { if (document.activeElement !== area) area.value = S.business[area.dataset.b] || ''; });
  $$('.step-row textarea').forEach(fit);
  if (window.lucide) lucide.createIcons();
  const field = keep && $(keep.s ? `textarea[data-s="${keep.s}"]` : `textarea[data-z="${keep.z}"][data-i="${keep.i}"]`);
  if (field) { field.focus({ preventScroll: true }); field.setSelectionRange(keep.at, keep.at); }
  if (card) editCard($(`.zone .card[data-z="${card.dataset.z}"][data-i="${card.dataset.i}"] [data-edit]`));
}
function editCard(title) {
  if (!title) return;
  title.focus({ preventScroll: true });
  const range = document.createRange();
  range.selectNodeContents(title);
  range.collapse(false);
  getSelection().removeAllRanges();
  getSelection().addRange(range);
}
function fit(area) { area.style.height = 'auto'; area.style.height = `${area.scrollHeight}px`; }

function select(z) { ui.active = z; ui.tab = ZONES[z].dataset.deck || ui.tab; renderAll(); }
const DECK_HOME = { capability: 4, ethics: 10, friction: 2, role: 3, resource: 6, value: 8 };
function homeOf(card, from) {
  const deck = Object.keys(DECK_HOME).find(name => DECKS[name].some(c => c.id === card.id));
  return card.z || (deck ? DECK_HOME[deck] : from);
}
function homeName(z) {
  return z === 4 ? 'AI capability' : CATEGORIES[ZONE_CATEGORY[z]][0];
}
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
function keepPrevious() {
  if (STEPS.some(filled)) localStorage.setItem(BACKUP_KEY, JSON.stringify(S));
}
function moveLine(z, from, to) {
  const lines = S.zones[z];
  if (to < 0 || to >= lines.length || to === from) return false;
  lines.splice(to, 0, lines.splice(from, 1)[0]);
  commit();
  return true;
}
function replace(next, label) {
  if (label !== 'previous') keepPrevious();
  S = normalise(next);
  commit();
  home();
  toast(`Loaded “${label && label !== 'previous' ? label : S.title}”`);
}
async function loadCase(name) {
  if (!/^[\w-]{1,60}$/.test(name)) return toast('That case does not exist', 1);
  if (name === 'blank') return replace(blank(), 'Blank board');
  if (name === 'backup') {
    const backup = localStorage.getItem(BACKUP_KEY);
    return backup ? replace(JSON.parse(backup), 'previous') : toast('There is no previous board yet', 1);
  }
  try { replace(await (await fetch(`case_examples/${name}.json`)).json()); }
  catch { toast('Could not load the case. Serve the folder over http (see AGENTS.md).', 1); }
}
const slug = () => S.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board';
function download(href, name) {
  make('a', { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}
function summary() {
  const first = z => (S.zones[z] || [])[0], b = S.business, tips = healthCheck().length;
  const rows = [
    ['AI capability', first(4) && first(4).title], ['Main pain point', first(2) && first(2).title],
    ['Main gain', first(8) && first(8).title], ['Today', b.today], ['With AI', b.target], ['Investment', b.invest],
    ['Running cost', b.running], ['Data and feasibility', b.data], ['Biggest risk', b.risk],
    ['Guardrails', `${(S.zones[11] || []).filter(line => line.trim()).length} defined`],
    ['Case check', tips ? `${tips} open tip(s)` : 'no open tips'],
  ].filter(([, v]) => v);
  const verdict = b.verdict ? `**Recommendation:** ${b.verdict}\n\n` : '';
  return `## Executive summary\n\n${verdict}| | |\n|---|---|\n${rows.map(([k, v]) => `| ${k} | ${v} |`).join('\n')}\n\n`;
}
function markdown() {
  const line = (it, i) => typeof it === 'string' ? `${i + 1}. ${it}` : `- **${it.title}**${it.desc ? ` — ${it.desc}` : ''}`;
  const r = readability(), score = r ? `_Readability: LIX ${r.lix}, Flesch–Kincaid grade ${r.grade}_\n\n` : '';
  const items = z => (S.zones[z] || []).filter(Boolean).map(line).join('\n') || '_Empty_';
  const step = z => `## Step ${z}. ${$('h3', ZONES[z]).textContent}\n${items(z)}`;
  return `# ${S.title}\n\n${summary()}${score}${STEPS.map(step).join('\n\n')}\n`;
}
function addSticky() {
  const a = visibleArea(), id = uid();
  const x = (a.x + a.w / 2 - cam.x) / cam.z - 100 + Math.random() * 40, y = (a.y + a.h / 2 - cam.y) / cam.z - 80;
  S.stickies.push({ id, t: '', c: COLORS[S.stickies.length % COLORS.length], x: Math.round(x), y: Math.round(y) });
  commit();
  $(`textarea[data-s="${id}"]`).focus();
}

const ACT = {
  own: () => { $('#deck').classList.add('adding'); $('#customIn').focus(); },
  place: el => place(DECKS[ui.tab][el.dataset.i], +el.dataset.target),
  del: el => { S.zones[el.dataset.z].splice(+el.dataset.i, 1); commit(); },
  addLine: el => { S.zones[el.dataset.z].push(''); commit(); $$('textarea', ZONES[el.dataset.z]).pop().focus(); },
  md: () => navigator.clipboard.writeText(markdown()).then(() => toast('Report copied as Markdown'), () => toast('Clipboard blocked by the browser', 1)),
  save: () => {
    download(URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })), `${slug()}.aicanvas.json`);
    toast('Board saved');
  },
  open: () => $('#fileIn').click(),
  share: () => $('#shareDlg').showModal(),
  blank: () => loadCase('blank'),
  previous: () => loadCase('backup'),
  facilitate: () => $('#facDlg').showModal(),
  timer: el => startTimer(+el.dataset.min * 60000),
  present: () => present(!document.body.classList.contains('presenting')),
  voting: () => toggleVoting(!document.body.classList.contains('voting')),
  vote: el => vote(el.dataset.s),
  image: el => exportImage(el.dataset.type),
  live: () => { $('#roomIn').value ||= live.room || (uid() + uid()).slice(0, 8).toUpperCase(); $('#liveDlg').showModal(); },
  copyLink: () => navigator.clipboard.writeText(invite()).then(() => toast('Invite link copied'), () => toast(invite())),
  zoom: el => zoomAt(+el.dataset.f),
  fit: () => fitBoard(),
  undo: el => undo(+el.dataset.d),
  help: () => { localStorage.setItem(`${KEY}_seen_help`, '1'); $('#helpDlg').showModal(); },
  score: () => $('#checkDlg').showModal(),
  step: el => { if ($('#world').contains(document.activeElement)) document.activeElement.blur(); select(+el.dataset.z); focusZone(ui.active); },
  go: el => { select(STEPS[(STEPS.indexOf(ui.active) + +el.dataset.d + STEPS.length) % STEPS.length]); focusZone(ui.active); },
  focus: () => focusZone(ui.active),
  biz: () => { focusBusiness(); $('#biz textarea').focus({ preventScroll: true }); },
  deck: () => $('#deckBtn').setAttribute('aria-pressed', !document.body.classList.toggle('deck-closed')),
  sticky: addSticky,
  unstick: el => { S.stickies = S.stickies.filter(n => n.id !== el.dataset.s); commit(); },
};

document.addEventListener('click', e => {
  const action = e.target.closest('[data-act]'), zone = e.target.closest('.zone');
  if (action) {
    e.stopPropagation();
    if (action.hasAttribute('data-close')) action.closest('dialog').close();
    ACT[action.dataset.act](action);
  }
  else if (zone && !e.target.closest('textarea, .sticky, [data-edit]')) select(+zone.dataset.z);
});
addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search), room = params.get('room'), firstVisit = !read();
  record();
  renderAll();
  home();
  if (params.has('case')) loadCase(params.get('case'));
  else if (firstVisit && !room) loadCase('case_1_hr_cv_screening');
  if (room || params.has('join')) { $('#roomIn').value = room || ''; ACT.live(); }
  else if (!localStorage.getItem(`${KEY}_seen_help`)) ACT.help();
  if (params.has('case') || params.has('join')) {
    params.delete('case');
    params.delete('join');
    history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
});
