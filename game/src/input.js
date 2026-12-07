// Keyboard dan pointer. WASD/panah memberi arah dorong; Spasi menahan pemindaian;
// klik menetapkan kursus (target yang dikejar autopilot sampai pemain mengemudi
// lagi). Tekan sekali (mulai, jeda) diantre sebagai flag agar tidak hilang di antara frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const SCAN = new Set(['Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false, scan: false };
  let actions = 0;
  let course = null;
  let courseSet = false;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (SCAN.has(event.code)) {
      if (!event.repeat) keys.scan = true;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
    else if (SCAN.has(event.code)) keys.scan = false;
  });
  window.addEventListener('blur', () => {
    keys.up = keys.down = keys.left = keys.right = keys.scan = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    course = toField(event);
    courseSet = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Arah dorong dari keyboard, -1..1 per sumbu. */
    thrust() {
      return {
        x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
        y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0),
        any: keys.up || keys.down || keys.left || keys.right,
      };
    },
    scanning() { return keys.scan; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Kursus yang baru diklik, sekali ambil; null bila tidak ada klik baru. */
    takeCourse() {
      if (!courseSet) return null;
      courseSet = false;
      return course;
    },
  };
}
