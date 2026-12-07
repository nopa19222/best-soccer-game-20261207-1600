// Emberwick Cup — keyboard and mouse input, one clear job.
// WASD / arrows move, Space shoots, X passes, Shift sprints,
// mouse click shoots toward the cursor, Enter starts, R restarts, M mutes.
export class InputState {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.shootPressed = false;
    this.passPressed = false;
    this.clickShoot = null; // {x, y} in canvas pixels, consumed by the game
    this.startPressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(key);
      if (key === ' ') this.shootPressed = true;
      if (key === 'x') this.passPressed = true;
      if (key === 'Enter') this.startPressed = true;
      if (key === 'r') this.restartPressed = true;
      if (key === 'm') this.mutePressed = true;
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.inside = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      if (event.button === 0) this.clickShoot = { x, y };
      if (event.button === 2) this.passPressed = true;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  isDown(...keys) {
    return keys.some((key) => this.keys.has(key));
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('a', 'ArrowLeft')) x -= 1;
    if (this.isDown('d', 'ArrowRight')) x += 1;
    if (this.isDown('w', 'ArrowUp')) y -= 1;
    if (this.isDown('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  isSprinting() {
    return this.isDown('Shift');
  }

  consumeShoot() {
    const pressed = this.shootPressed;
    this.shootPressed = false;
    return pressed;
  }

  consumePass() {
    const pressed = this.passPressed;
    this.passPressed = false;
    return pressed;
  }

  consumeClickShoot() {
    const click = this.clickShoot;
    this.clickShoot = null;
    return click;
  }

  consumeStart() {
    const pressed = this.startPressed;
    this.startPressed = false;
    return pressed;
  }

  consumeRestart() {
    const pressed = this.restartPressed;
    this.restartPressed = false;
    return pressed;
  }

  consumeMute() {
    const pressed = this.mutePressed;
    this.mutePressed = false;
    return pressed;
  }
}
