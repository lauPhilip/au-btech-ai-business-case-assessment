/* AU BTECH AI Business Case Canvas, example gallery: reads case_examples/index.json and lists each case as a card that opens it on the canvas. Used only by examples.html (see AGENTS.md). */
'use strict';
const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

function textOn(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#102a3c' : '#fff';
}
function caseCard(item) {
  const colour = HEX_COLOUR.test(item.color || '') ? item.color : '#1f5a80';
  const [number, ...name] = String(item.ai || '').split(' ');
  return `<li class="case${item.antiPattern ? ' anti' : ''}">
    <a href="canvas.html?case=${encodeURIComponent(item.id)}">
      <span class="ai" style="--c:${colour};--t:${textOn(colour)}"><b>${escapeHTML(number)}</b><span>${escapeHTML(name.join(' '))}</span></span>
      <span class="sector">${escapeHTML(item.sector)}</span>
      <h2>${escapeHTML(item.title)}</h2>
      <div class="shift">
        <div><small>Today</small>${escapeHTML(item.problem)}</div><span class="arrow" aria-hidden="true">→</span>
        <div><small>${item.antiPattern ? 'Task' : 'With AI'}</small>${escapeHTML(item.gain)}</div>
      </div>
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
});
