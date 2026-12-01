// Keyboard and mouse for Emberfall Vale. The game reads a fresh input
// snapshot every fixed step; one-shot actions (gather, eat, build, attack)
// are edge-triggered and cleared after the step that consumes them.

export function createInput(canvas) {
  const keys = new Set();
  const queue = { gather: false, eat: false, buildFire: false, buildShelter: false, attack: false, click: null };
  let confirm = false;
  let pause = false;
  let restart = false;
  let mouse = { x: 0, y: 0 };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    return {
      x: (event.clientX - rect.left - (rect.width - 1280 * scale) / 2) / scale,
      y: (event.clientY - rect.top - (rect.height - 720 * scale) / 2) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'KeyE') queue.gather = true;
    if (event.code === 'KeyF') queue.eat = true;
    if (event.code === 'KeyQ') queue.buildFire = true;
    if (event.code === 'KeyT') queue.buildShelter = true;
    if (event.code === 'Space') queue.attack = true;
    if (event.code === 'Enter') confirm = true;
    if (event.code === 'KeyR') restart = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pause = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    mouse = toLogical(event);
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse = toLogical(event);
    queue.click = { ...mouse };
    if (event.button === 0) queue.attack = true;
  });

  return {
    snapshot() {
      const held = (code) => keys.has(code);
      const snap = {
        up: held('KeyW') || held('ArrowUp'),
        down: held('KeyS') || held('ArrowDown'),
        left: held('KeyA') || held('ArrowLeft'),
        right: held('KeyD') || held('ArrowRight'),
        gather: queue.gather,
        eat: queue.eat,
        buildFire: queue.buildFire,
        buildShelter: queue.buildShelter,
        attack: queue.attack,
        click: queue.click,
        mouse: { ...mouse },
        confirm,
        pause,
        restart,
      };
      queue.gather = false;
      queue.eat = false;
      queue.buildFire = false;
      queue.buildShelter = false;
      queue.attack = false;
      queue.click = null;
      confirm = false;
      pause = false;
      restart = false;
      return snap;
    },
  };
}
