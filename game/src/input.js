// Keyboard and mouse state, translated into soccer intentions for the match loop.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys, pressed,
    mouse: { x: 980, y: 360, down: false, clicked: false },
    moveVector() {
      let x = 0, y = 0;
      if (keys.has("a") || keys.has("arrowleft")) x -= 1;
      if (keys.has("d") || keys.has("arrowright")) x += 1;
      if (keys.has("w") || keys.has("arrowup")) y -= 1;
      if (keys.has("s") || keys.has("arrowdown")) y += 1;
      const length = Math.hypot(x, y) || 1;
      return { x: x / length, y: y / length, active: x !== 0 || y !== 0 };
    },
    held(name) { return keys.has(name); },
    justPressed(name) { return pressed.has(name); },
    endFrame() { pressed.clear(); input.mouse.clicked = false; },
  };
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    const name = key === " " ? "space" : key;
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    keys.delete(key === " " ? "space" : key);
  });
  window.addEventListener("blur", () => keys.clear());
  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener("pointermove", updateMouse);
  canvas.addEventListener("pointerdown", (event) => {
    updateMouse(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
    canvas.focus?.();
  });
  window.addEventListener("pointerup", () => { input.mouse.down = false; });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  return input;
}
