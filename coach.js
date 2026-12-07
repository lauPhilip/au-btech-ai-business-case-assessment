/* AU BTECH AI Business Case Canvas, coaching: the case health check (rules for the classic mistakes in a 33A business case) and the Case check chip and panel that show it together with the readability score. Loaded after app.js (see AGENTS.md). */
'use strict';
const HUMAN = /\b(human|person|people|recruiter|engineer|employee|staff|manager|team|planner|nurse|doctor|clinician|agent|technician|teacher|review|verif|approv|overrid|check|confirm|sign[- ]?off)/i;
const AUTONOMY = /(autonom|no human|zero human|without (a )?(human|review)|fully automat|100 ?% automat|fires )/i;
const CONTROL_CARDS = ['eth-4', 'eth-13', 'eth-15'];

const lines = z => (S.zones[z] || []).filter(t => typeof t === 'string' && t.trim());
const cards = z => (S.zones[z] || []).filter(c => typeof c === 'object');
const allText = () => STEPS.flatMap(z => ZONES[z].dataset.kind === 'steps' ? lines(z) : cards(z).map(c => c.title)).join(' ');

const RULES = [
  { z: 1, ok: () => lines(1).length >= 2, tip: 'Describe at least two steps of today\'s manual process, so the change is visible.' },
  { z: 2, ok: () => cards(2).length >= 1, tip: 'Add 1–3 friction cards: what makes today\'s process slow, costly or error-prone?' },
  { z: 3, ok: () => cards(3).length >= 1, tip: 'Add the roles involved, including the people the AI affects.' },
  { z: 4, ok: () => cards(4).length === 1, tip: 'Choose the one AI Card that describes the solution.' },
  { z: 5, ok: () => lines(5).length >= 2 && lines(5).some(t => HUMAN.test(t)), tip: 'Say how the AI handles the data and where a human takes over.' },
  { z: 6, ok: () => cards(6).length >= 1, tip: 'Add the data or tools the AI needs. Without data there is no AI case.' },
  {
    z: 6, ok: () => !/complex/i.test((cards(4)[0] || {}).complexity || '') || cards(6).length >= 2,
    tip: 'A complex AI Card usually needs more than one data source. Check step 6.',
  },
  { z: 7, ok: () => lines(7).length >= 1 && lines(7).join('|') !== lines(1).join('|'), tip: 'Write the new process. It should differ from step 1.' },
  { z: 8, ok: () => cards(8).length >= 1, tip: 'Add the value: what gets faster, cheaper or better, and for whom?' },
  { z: 9, ok: () => cards(9).length >= 1, tip: 'Show the output people will see: a dashboard, a draft, an alert…' },
  { z: 10, ok: () => cards(10).length >= 1, tip: 'Pick the ethics cards this case must respect.' },
  { z: 11, ok: () => lines(11).length >= 2, tip: 'Write at least two concrete guardrails for this case.' },
  {
    z: 11, ok: () => lines(11).some(t => HUMAN.test(t)) || cards(10).some(c => CONTROL_CARDS.includes(c.id)),
    tip: 'Add a guardrail or ethics card that keeps a human in control of the AI\'s decisions.',
  },
  { z: 5, ok: () => !AUTONOMY.test(allText()), tip: 'Careful: the case lets the AI act without human review. Is that safe and legal?' },
];

function healthCheck() {
  return RULES.filter(rule => !rule.ok()).sort((a, b) => a.z - b.z);
}
function renderCheck() {
  const tips = healthCheck(), r = readability(), chip = $('#score');
  const band = r && ['very easy', 'easy', 'medium', 'hard', 'very hard'][Math.min(4, Math.max(0, Math.floor((r.lix - 15) / 10)))];
  chip.textContent = tips.length ? `${tips.length} tip${tips.length > 1 ? 's' : ''}` : 'No open tips';
  if (r) chip.textContent += ` · LIX ${r.lix}`;
  chip.className = tips.length || (r && (r.lix >= 55 || r.long)) ? 'warn' : 'ok';
  chip.title = 'Check your case: open tips and readability';
  $('#checkList').innerHTML = tips.map(t => `<li><span>${esc(t.tip)}</span>`
    + `<button type="button" data-act="step" data-z="${t.z}" data-close>Step ${t.z}</button></li>`).join('')
    || '<li class="done"><span>No open tips: every step is filled in and no classic mistakes were found. Whether the case is convincing is for your team and teacher to judge.</span>'
    + '<button type="button" data-act="present" data-close>Present</button>'
    + '<button type="button" data-act="md" data-close>Copy report</button></li>';
  const long = r && r.long ? tf('{n} line(s) are over 15 words and marked in orange.', { n: r.long }) : t('No line is over 15 words.');
  $('#checkRead').textContent = r
    ? `${tf('Readability: LIX {lix} ({band}), Flesch–Kincaid grade {grade}.', { ...r, band: t(band) })} ${long} ${t('Aim for LIX under 45.')}`
    : t('Readability: write some process lines to get a LIX score.');
  $$('.step-row textarea').forEach(area => area.parentNode.classList.toggle('long', words(area.value).length > 15));
  translatePage($('#checkDlg'));
  translatePage($('.board-bar'));
}
