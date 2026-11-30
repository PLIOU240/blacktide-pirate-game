// Keyboard and mouse input: one small state object the world reads each step.
// Arrow keys / WASD steer and work the sails, Space fires a broadside, J jettisons cargo,
// R restarts, Enter starts, P pauses. Mouse click fires toward the click point.
export const KEYS = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false,
  firePressed: false, // true only on the step the key went down
  jettison: false,
  jettisonPressed: false,
  restart: false,
  restartPressed: false, // true only on the step the key went down
  start: false,
  startPressed: false, // true only on the step the key went down
  pause: false,
  pausePressed: false,
};

export const MOUSE = {
  x: 0,
  y: 0,
  clicked: false, // true only on the step the mouse went down
  clickedX: 0,
  clickedY: 0,
};

const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
  KeyJ: 'jettison',
  KeyR: 'restart',
  Enter: 'start',
  KeyP: 'pause',
};

/** Attach the listeners; call once from main.js. */
export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const name = KEY_MAP[event.code];
    if (!name) return;
    event.preventDefault();
    if (event.repeat) return;
    if (name === 'fire') KEYS.firePressed = true;
    if (name === 'jettison') KEYS.jettisonPressed = true;
    if (name === 'pause') KEYS.pausePressed = true;
    if (name === 'start') KEYS.startPressed = true;
    if (name === 'restart') KEYS.restartPressed = true;
    KEYS[name] = true;
  });
  window.addEventListener('keyup', (event) => {
    const name = KEY_MAP[event.code];
    if (!name) return;
    KEYS[name] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    MOUSE.x = event.clientX - rect.left;
    MOUSE.y = event.clientY - rect.top;
    MOUSE.clicked = true;
    MOUSE.clickedX = MOUSE.x;
    MOUSE.clickedY = MOUSE.y;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    MOUSE.x = event.clientX - rect.left;
    MOUSE.y = event.clientY - rect.top;
  });
}

/** Clear the one-step edge flags after the world has read them. */
export function endStepInput() {
  KEYS.firePressed = false;
  KEYS.jettisonPressed = false;
  KEYS.pausePressed = false;
  KEYS.startPressed = false;
  KEYS.restartPressed = false;
  MOUSE.clicked = false;
}

/** Steering input as -1 (port), 0, or 1 (starboard). */
export function steerInput() {
  return (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0);
}
