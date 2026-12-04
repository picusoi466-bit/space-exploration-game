// Keyboard + mouse, and nothing else: input turns browser events into the
// small state object the world update reads each frame.

export function createInput() {
  return {
    left: false, right: false, up: false, down: false,
    scan: false,
    pressed: new Set(), // keys pressed since the last frame was consumed
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'scan',
};

export function bindInput(input, canvas, hooks) {
  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      input[mapped] = true;
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = input.scan = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    hooks.onClick(event.clientX - rect.left, event.clientY - rect.top);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function clearPresses(input) {
  input.pressed.clear();
}
