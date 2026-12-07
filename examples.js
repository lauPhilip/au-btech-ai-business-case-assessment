/* AU BTECH AI Business Case Canvas, example gallery: reads case_examples/index.json and lists each case as a card that opens it on the canvas. Used only by examples.html (see AGENTS.md). */
'use strict';
const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function caseCard(item) {
  return `<li class="case${item.antiPattern ? ' anti' : ''}">
    <a href="canvas.html?case=${encodeURIComponent(item.id)}">
      <span class="sector">${escapeHTML(item.sector)}</span>
      <h2>${escapeHTML(item.title)}</h2>
      <dl>
        <dt>Problem</dt><dd>${escapeHTML(item.problem)}</dd>
        <dt>AI card</dt><dd>${escapeHTML(item.ai)}</dd>
        <dt>${item.antiPattern ? 'Task' : 'Gain'}</dt><dd>${escapeHTML(item.gain)}</dd>
      </dl>
      <span class="open">Open on the canvas →</span>
    </a>
  </li>`;
}

addEventListener('DOMContentLoaded', async () => {
  const list = document.getElementById('cases');
  try {
    const cases = await (await fetch('case_examples/index.json')).json();
    list.innerHTML = cases.map(caseCard).join('');
  } catch {
    list.innerHTML = '<li class="case">The examples could not be loaded. Open the site over http.</li>';
  }
  translatePage(list);
});
