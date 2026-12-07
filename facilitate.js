/* AU BTECH AI Business Case Canvas, facilitation for teachers: a step timer shared with the live room, present mode for walking the 11 steps on a projector, and dot-voting on sticky notes. Loaded after canvas.js; live.js shares the timer (see AGENTS.md). */
'use strict';
const timer = { end: 0, tick: null };

function startTimer(ms, fromRoom) {
  clearInterval(timer.tick);
  timer.end = ms ? Date.now() + ms : 0;
  if (!fromRoom) send({ timer: ms });
  const pill = $('#timer');
  pill.hidden = !ms;
  if (!ms) return;
  const draw = () => {
    const left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
    pill.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    pill.classList.toggle('done', left === 0);
    if (!left) {
      clearInterval(timer.tick);
      toast('Time is up for this step');
    }
  };
  draw();
  timer.tick = setInterval(draw, 500);
}
function present(on) {
  document.body.classList.toggle('presenting', on);
  if (!on) return home();
  select(1);
  focusZone(1);
  toast('Presenting: use ← → or the step bar. Press Esc to stop.');
}
function toggleVoting(on) {
  document.body.classList.toggle('voting', on);
  toast(on ? 'Voting is on: tap +1 on the sticky notes you support' : 'Voting is off');
}
function vote(id) {
  const note = S.stickies.find(n => n.id === id);
  if (!note) return;
  note.v = Math.min(99, (note.v || 0) + 1);
  commit();
}
