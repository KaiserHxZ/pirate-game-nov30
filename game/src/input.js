// Keyboard and mouse, kept as plain state the game loop reads. Clicks
// are queued with their canvas coordinates so panels can answer them.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    turn: 0, // -1 port, +1 starboard, from A/D or arrow keys
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    rightDown: false,
    clicks: [], // {x, y, button}
    pressed: new Set(), // keys pressed since last read, for one-shot actions
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.key.toLowerCase());
    input.keys.add(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { input.keys.clear(); input.mouseDown = false; });

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(e.clientX, e.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPoint(e.clientX, e.clientY);
    input.mouseX = p.x; input.mouseY = p.y;
    if (e.button === 2) input.rightDown = true;
    else { input.mouseDown = true; input.clicks.push({ x: p.x, y: p.y, button: e.button }); }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) input.rightDown = false;
    else input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}

export function readTurnInput(input) {
  const left = input.keys.has('a') || input.keys.has('arrowleft');
  const right = input.keys.has('d') || input.keys.has('arrowright');
  input.turn = (right ? 1 : 0) - (left ? 1 : 0);
}

export function consumePress(input, key) {
  if (input.pressed.has(key)) {
    input.pressed.delete(key);
    return true;
  }
  return false;
}

export function endFrameInput(input) {
  input.pressed.clear();
  input.clicks.length = 0;
}
