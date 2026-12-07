/* AU BTECH AI Business Case Canvas, interface language: picks English or Danish (saved choice, else the browser's language), translates text, titles, labels and placeholders in place using da.js, and patterns for messages with numbers. Used by both pages; loaded right after da.js (see AGENTS.md). */
'use strict';
const LANG_KEY = 'au_btech_lang';
const lang = localStorage.getItem(LANG_KEY) || (/^da\b/i.test(navigator.language) ? 'da' : 'en');
const SKIP_TEXT = 'script, style, svg, #deckCards, .card, textarea, #title, .cursor';
const PATTERNS = [
  [/^(\d+) tips?( · LIX \d+)?$/, (m, n, lix) => `${n} tip${n === '1' ? '' : 's'}${lix || ''}`],
  [/^Case complete( · LIX \d+)?$/, (m, lix) => `Casen er komplet${lix || ''}`],
  [/^(\d+) of (\d+) steps$/, (m, a, b) => `${a} af ${b} trin`],
  [/^Step (\d+) · (.+)$/, (m, z, name) => `Trin ${z} · ${t(name)}`],
  [/^Step (\d+): (.+?)(, done)?$/, (m, z, name, done) => `Trin ${z}: ${t(name)}${done ? ', udført' : ''}`],
  [/^Step (\d+)$/, (m, z) => `Trin ${z}`],
  [/^Step (\d+), line (\d+)$/, (m, z, i) => `Trin ${z}, linje ${i}`],
  [/^Describe step (\d+)$/, (m, z) => `Beskriv trin ${z}`],
  [/^Remove line (\d+)$/, (m, i) => `Fjern linje ${i}`],
  [/^Remove (.+)$/, (m, name) => `Fjern ${name}`],
  [/^Place (.+)$/, (m, name) => `Placér ${name}`],
  [/^Vote for this note, (\d+) votes$/, (m, n) => `Stem på noten, ${n} stemmer`],
  [/^Loaded “(.+)”$/, (m, name) => `Indlæst “${t(name)}”`],
  [/^Continue “(.+)”$/, (m, name) => `Fortsæt “${name}”`],
  [/^Hosting (.+)$/, (m, room) => `Vært for ${room}`],
  [/^Note added to step (\d+)$/, (m, z) => `Noten er tilføjet trin ${z}`],
  [/^Step (\d+) only takes cards from the deck$/, (m, z) => `Trin ${z} tager kun kort fra bunken`],
  [/^Step (\d+) takes at most (\d+) cards\. Remove one first\.$/, (m, z, n) => `Trin ${z} tager højst ${n} kort. Fjern et først.`],
  [/^Live room problem: (.+)\. Try again\.$/, (m, why) => `Problem med live-rummet: ${why}. Prøv igen.`],
  [/^You joined the board “(.+)”\.$/, (m, name) => `Du er nu på lærredet “${name}”.`],
  [/^(\d+) \/ 12 words$/, (m, n) => `${n} / 12 ord`],
  [/^(\d+) words\. Shorter cards are read faster \(aim for 12 or fewer\)\.$/, (m, n) => `${n} ord. Korte kort læses hurtigere (sigt efter højst 12).`],
];

function t(text) {
  if (lang !== 'da' || !text) return text;
  if (Object.hasOwn(DA, text)) return DA[text];
  for (const [pattern, render] of PATTERNS) {
    const match = text.match(pattern);
    if (match) return render(...match);
  }
  return text;
}
function tf(template, values) {
  return t(template).replace(/\{(\w+)\}/g, (m, key) => values[key]);
}
function translatePage(root = document.body) {
  if (lang !== 'da') return;
  document.documentElement.lang = 'da';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, text = node.textContent.trim();
    if (!text || node.parentElement.closest(SKIP_TEXT)) continue;
    const translated = t(text);
    if (translated !== text) node.textContent = node.textContent.replace(text, translated);
  }
  root.querySelectorAll('[title], [aria-label], [placeholder]').forEach(el => {
    for (const name of ['title', 'aria-label', 'placeholder']) {
      const value = el.getAttribute(name);
      if (value && t(value) !== value) el.setAttribute(name, t(value));
    }
  });
}
function switchLanguage() {
  localStorage.setItem(LANG_KEY, lang === 'da' ? 'en' : 'da');
  location.reload();
}

addEventListener('DOMContentLoaded', () => translatePage());
addEventListener('click', e => { if (e.target.closest('[data-lang-switch]')) switchLanguage(); });
