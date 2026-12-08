// input.js — keyboard and mouse state for the match.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    // SPACE held to charge a shot (0..1); releasing SPACE fires the kick.
    spaceHeld: false,
    kickQueued: false,
    switchQueued: false,
    pauseQueued: false,
    anyQueued: false,
    // Mouse position in canvas coordinates; click sets clickX/clickY once.
    mouseX: 0,
    mouseY: 0,
    clickX: null,
    clickY: null,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function attachInput(input, canvas, onFirstGesture) {
  let gestured = false;
  function gesture() {
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  }

  window.addEventListener('keydown', (e) => {
    gesture();
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Space') {
      // Hold to charge the shot; the kick fires on release (see keyup).
      input.spaceHeld = true;
      input.anyQueued = true;
      e.preventDefault();
    } else if (e.code === 'Enter') {
      input.anyQueued = true;
      e.preventDefault();
    } else if (e.code === 'KeyC' || e.code === 'Tab') {
      input.switchQueued = true;
      e.preventDefault();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      input.pauseQueued = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
    if (e.code === 'Space') {
      // Release fires the kick, charged by how long SPACE was held.
      input.spaceHeld = false;
      input.kickQueued = true;
    }
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
    input.spaceHeld = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });

  canvas.addEventListener('click', (e) => {
    gesture();
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.anyQueued = true;
  });
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x !== 0 && y !== 0) {
    const len = Math.sqrt(2);
    x /= len;
    y /= len;
  }
  return { x, y };
}
