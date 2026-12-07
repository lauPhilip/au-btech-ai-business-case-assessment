/* AU BTECH AI Business Case Canvas, board interface: rendering, 33A placement rules, cases and files, actions, input handling and start-up. Builds on state.js; the health check lives in coach.js, and the canvas surface and live rooms live in canvas.js (see AGENTS.md). */
'use strict';
const KEYS = {
  n: ['sticky'], c: ['deck'], f: ['focus'], 0: ['fit'], '?': ['help'],
  '+': ['zoom', { f: 1.25 }], '=': ['zoom', { f: 1.25 }], '-': ['zoom', { f: 0.8 }],
  ArrowLeft: ['go', { d: -1 }], ArrowRight: ['go', { d: 1 }],
};

function toast(msg, warn) {
  const el = $('#toasts').appendChild(make('div', { className: `toast${warn ? ' warn' : ''}`, textContent: t(msg) }));
  setTimeout(() => el.remove(), 3200);
}
function contrast(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#102a3c' : '#fff';
}

function cardHTML(c, attrs, removable) {
  const kind = c.color ? 'cap' : c.icon ? 'eth' : 'std';
  const style = c.color ? ` style="--c:${c.color};--t:${contrast(c.color)}"` : '';
  const badge = c.number ? `<small>#${esc(c.number)} · ${esc(c.complexity)}</small>` : '';
  const icon = c.icon ? `<i data-lucide="${esc(c.icon)}"></i>` : '';
  const remove = removable ? `<button class="x" data-act="del" ${attrs} aria-label="Remove ${esc(c.title)}">×</button>` : '';
  const editable = removable && c.id.startsWith('c-') ? ' contenteditable="plaintext-only" spellcheck="true" data-edit title="Tap to edit"' : '';
  return `<div class="card ${kind}" ${attrs}${style}>${badge}${icon}<strong${editable}>${esc(c.title)}</strong>`
    + `${c.desc ? `<p>${esc(c.desc)}</p>` : ''}${remove}</div>`;
}
function stepRowHTML(z, line, i) {
  return `<div class="step-row"><span>${i + 1}</span>`
    + `<textarea rows="1" data-z="${z}" data-i="${i}" placeholder="Describe step ${i + 1}" aria-label="Step ${z}, line ${i + 1}">${esc(line)}</textarea>`
    + `<button class="x" data-act="del" data-z="${z}" data-i="${i}" aria-label="Remove line ${i + 1}">×</button></div>`;
}
function renderZone(z) {
  const el = ZONES[z], items = S.zones[z] || [];
  el.classList.toggle('active', z === ui.active);
  if (el.dataset.kind === 'steps') {
    $('.items', el).innerHTML = items.map((line, i) => stepRowHTML(z, line, i)).join('')
      + `<button class="add" data-act="addLine" data-z="${z}">+ Add line</button>`;
  } else {
    $('.items', el).innerHTML = items.map((c, i) => cardHTML(c, `data-z="${z}" data-i="${i}" tabindex="0"`, true)).join('')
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
  translatePage();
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
function keepPrevious() {
  if (STEPS.some(filled)) localStorage.setItem(BACKUP_KEY, JSON.stringify(S));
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
    ['Guardrails', tf('{n} defined', { n: (S.zones[11] || []).filter(line => line.trim()).length })],
    ['Case check', tips ? tf('{n} open tip(s)', { n: tips }) : t('complete')],
  ].filter(([, v]) => v);
  const verdict = b.verdict ? `**${t('Recommendation')}:** ${b.verdict}\n\n` : '';
  return `## ${t('Executive summary')}\n\n${verdict}| | |\n|---|---|\n${rows.map(([k, v]) => `| ${t(k)} | ${v} |`).join('\n')}\n\n`;
}
function markdown() {
  const line = (it, i) => typeof it === 'string' ? `${i + 1}. ${it}` : `- **${it.title}**${it.desc ? ` — ${it.desc}` : ''}`;
  const r = readability(), score = r ? `_${tf('Readability: LIX {lix}, Flesch–Kincaid grade {grade}', r)}_\n\n` : '';
  const items = z => (S.zones[z] || []).filter(Boolean).map(line).join('\n') || `_${t('Empty')}_`;
  const step = z => `## ${tf('Step {z}.', { z })} ${$('h3', ZONES[z]).textContent}\n${items(z)}`;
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
  step: el => { select(+el.dataset.z); focusZone(ui.active); },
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
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); return e.target.click(); }
  if (e.key === 'Escape' && document.body.classList.contains('presenting')) return present(false);
  const mod = e.ctrlKey || e.metaKey, typing = e.target.closest('input, textarea, select, [data-edit]'), shortcut = KEYS[e.key];
  if (e.key === 'Enter' && e.target.matches('[data-edit]')) { e.preventDefault(); return e.target.blur(); }
  if (e.key === 'Enter' && e.target.matches('.zone .card')) return editCard($('[data-edit]', e.target));
  if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && e.target.matches('.zone .card')) {
    e.preventDefault();
    return ACT.del(e.target);
  }
  if (!typing && e.shiftKey && e.key.startsWith('Arrow')) {
    e.preventDefault();
    return pan({ ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]);
  }
  if (mod && !typing && /^[zy]$/i.test(e.key)) { e.preventDefault(); return undo(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); }
  if (shortcut && !mod && !typing && !e.altKey) { e.preventDefault(); ACT[shortcut[0]]({ dataset: shortcut[1] || {} }); }
});
document.addEventListener('input', e => {
  const target = e.target;
  if (target.matches('.step-row textarea')) { S.zones[target.dataset.z][+target.dataset.i] = target.value; fit(target); typed(); }
  if (target.matches('.sticky textarea')) { S.stickies.find(n => n.id === target.dataset.s).t = target.value; typed(); }
  if (target === $('#title')) { S.title = target.value; typed(); }
  if (target.matches('#biz textarea')) { S.business[target.dataset.b] = target.value; typed(); }
  if (target.matches('[data-edit]')) {
    const card = target.closest('.card');
    S.zones[card.dataset.z][+card.dataset.i].title = target.textContent.slice(0, 200);
    typed();
  }
  if (target === $('#customIn')) {
    const n = words(target.value).length, hint = $('#customHint');
    hint.className = n > 12 ? 'warn' : '';
    hint.textContent = t(n > 12 ? `${n} words. Shorter cards are read faster (aim for 12 or fewer).` : `${n} / 12 words`);
  }
});
document.addEventListener('focusout', e => {
  if (!e.target.matches('[data-edit]') || e.target.textContent.trim()) return;
  ACT.del(e.target.closest('.card'));
  toast('Empty card removed');
});
$('#custom').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('#customIn').value.trim(), z = ui.active;
  if (!text) return;
  const extra = z === 4 ? { number: '★', complexity: 'Custom', color: '#1f5a80' } : z === 10 ? { icon: 'badge-check' } : {};
  $('#customIn').value = '';
  place({ id: `c-${uid()}`, title: text, desc: '', ...extra }, z);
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
  goLive($('#roomIn').value.toUpperCase(), $('#nameIn').value.trim(), $('#passIn').value);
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
