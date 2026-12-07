// main.js — game loop, HUD, screens and shot staging for Purr League.

import { CANVAS_W, CANVAS_H, MATCH_SECONDS, TIPS } from './data.js';
import { createMatch, startMatch, update, controlledPlayer } from './world.js';
import { drawScene } from './render.js';
import { createInput, attachInput } from './input.js';
import { stageShot } from './shots.js';
import {
  unlockAudio, playKick, playPass, playWhistle, playGoalCheer,
  playClick, playBounce, isMuted, setMuted,
} from './sound.js';
import { formatClock } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const scoreMochiEl = document.getElementById('score-mochi');
const scoreKikoEl = document.getElementById('score-kiko');
const clockEl = document.getElementById('clock');
const staminaFillEl = document.getElementById('stamina-fill');
const staminaLabelEl = document.getElementById('stamina-label');
const controlledEl = document.getElementById('controlled');
const pauseBtn = document.getElementById('pause-btn');
const soundBtn = document.getElementById('sound-btn');
const toastEl = document.getElementById('toast');

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '20261207', 10) || 20261207;
const shotName = params.get('shot');
const timeOverride = params.get('time');

const state = createMatch(seed);
const input = createInput();
attachInput(input, canvas, unlockAudio);

// Debug handle for automated playtesting (read-only state inspection).
window.__purr = { state, input };

let paused = false;
let last = performance.now();
let tipIndex = 0;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function drainEvents() {
  for (const ev of state.events) {
    if (ev === 'shot' || ev === 'pass') {
      if (ev === 'shot') playKick();
      else playPass();
    } else if (ev === 'goal') {
      playGoalCheer();
      showToast('GOAL! Meow!  ' + (state.lastGoalTeam === 'mochi' ? 'Mochi scores!' : 'Kiko scores!'));
    } else if (ev === 'whistle') {
      playWhistle(1);
    } else if (ev === 'whistle3') {
      playWhistle(3);
    } else if (ev === 'click') {
      playClick();
    } else if (ev === 'bounce') {
      playBounce();
    }
  }
  state.events.length = 0;
}

function updateHud() {
  scoreMochiEl.textContent = String(state.score.mochi);
  scoreKikoEl.textContent = String(state.score.kiko);
  clockEl.textContent = formatClock(state.clock);
  const ctrl = controlledPlayer(state);
  staminaFillEl.style.width = Math.round(ctrl.stamina) + '%';
  staminaFillEl.classList.toggle('low', ctrl.stamina < 25);
  staminaLabelEl.textContent = 'Stamina ' + Math.round(ctrl.stamina) + '%';
  controlledEl.textContent = 'You: ' + ctrl.name + ' (' + ctrl.role + ')';
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  soundBtn.textContent = isMuted() ? 'Sound: Off' : 'Sound: On';
}

function togglePause() {
  if (state.phase !== 'play') return;
  paused = !paused;
  showToast(paused ? 'Paused — press P to resume' : 'Back to the match!');
  updateHud();
}

pauseBtn.addEventListener('click', () => {
  unlockAudio();
  togglePause();
});

soundBtn.addEventListener('click', () => {
  unlockAudio();
  setMuted(!isMuted());
  updateHud();
});

function advanceFromTitleOrEnd() {
  unlockAudio();
  if (state.phase === 'title' || state.phase === 'end') {
    startMatch(state);
    paused = false;
    showToast('Kick-off! Mochi vs Kiko — good luck!');
    updateHud();
  }
}

canvas.addEventListener('click', () => {
  if (state.phase === 'title' || state.phase === 'end') advanceFromTitleOrEnd();
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (input.pauseQueued) {
    input.pauseQueued = false;
    togglePause();
  }
  if (input.anyQueued) {
    input.anyQueued = false;
    if (state.phase === 'title' || state.phase === 'end') advanceFromTitleOrEnd();
  }

  if (!paused) {
    update(state, input, dt);
  }
  // Consume one-shot input flags even while paused so they do not pile up.
  input.kickQueued = false;
  input.switchQueued = false;
  input.clickX = null;
  input.clickY = null;

  drainEvents();
  drawScene(ctx, state);
  updateHud();
  requestAnimationFrame(frame);
}

// Shot staging: ?shot=start|play|feature|end renders a fixed scene for screenshots.
if (shotName) {
  document.body.classList.add('shot');
  const ok = stageShot(state, shotName);
  if (ok) {
    // Freeze the staged scene: draw once, no loop updates.
    drawScene(ctx, state);
    updateHud();
    document.title = 'Purr League — shot ' + shotName;
  } else {
    requestAnimationFrame(frame);
  }
} else {
  if (timeOverride) {
    // Dev aid for playtesting the end of a match quickly.
    startMatch(state);
    state.clock = Math.max(1, parseFloat(timeOverride) || MATCH_SECONDS);
    state.phase = 'play';
  }
  // Rotate a gameplay tip in the footer.
  window.setInterval(() => {
    tipIndex = (tipIndex + 1) % TIPS.length;
    const tipEl = document.getElementById('tip');
    if (tipEl) tipEl.textContent = 'Tip: ' + TIPS[tipIndex];
  }, 5000);
  updateHud();
  requestAnimationFrame(frame);
}
