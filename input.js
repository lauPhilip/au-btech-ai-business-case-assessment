/* AU BTECH AI Business Case Canvas, keyboard and form input: shortcuts, typing into lines, notes, cards and fields, line reordering, the custom-card form, opening board files and joining a room. Builds on state.js and app.js (see AGENTS.md). */
'use strict';
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); return e.target.click(); }
  if (e.key === 'Escape' && document.body.classList.contains('presenting')) return present(false);
  const mod = e.ctrlKey || e.metaKey, typing = e.target.closest('input, textarea, select, [data-edit]'), shortcut = KEYS[e.key];
  if (e.key === 'Enter' && e.target.matches('[data-edit]')) { e.preventDefault(); return e.target.blur(); }
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.matches('.step-row textarea')) {
    e.preventDefault();
    const z = e.target.dataset.z, to = +e.target.dataset.i + (e.key === 'ArrowUp' ? -1 : 1);
    if (moveLine(z, +e.target.dataset.i, to)) $(`.step-row textarea[data-z="${z}"][data-i="${to}"]`).focus();
    return;
  }
  if (e.key === 'Enter' && e.target.matches('.zone .card')) return editCard($('[data-edit]', e.target));
  const erase = e.key === 'Delete' || e.key === 'Backspace';
  if (!typing && erase && e.target.matches('.zone .card')) {
    e.preventDefault();
    return ACT.del(e.target);
  }
  if (!typing && erase && e.target.matches('.sticky')) {
    e.preventDefault();
    return ACT.trash(e.target);
  }
  if (e.key === 'Backspace' && e.target.matches('.step-row textarea') && !e.target.value) {
    e.preventDefault();
    const z = e.target.dataset.z, i = +e.target.dataset.i;
    ACT.del(e.target);
    return $(`.step-row textarea[data-z="${z}"][data-i="${Math.max(0, i - 1)}"]`)?.focus();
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
  if (target === $('#deckSearch')) {
    ui.query = target.value;
    renderDeck();
    if (window.lucide) lucide.createIcons();
    return;
  }
  if (target === $('#customIn')) {
    const n = words(target.value).length, hint = $('#customHint');
    hint.className = n > 12 ? 'warn' : '';
    hint.textContent = n > 12 ? `${n} words. Shorter cards are read faster (aim for 12 or fewer).` : `${n} / 12 words`;
  }
});
document.addEventListener('focusout', e => {
  if (e.target === $('#customIn') && !e.target.value.trim()) $('#deck').classList.remove('adding');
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
