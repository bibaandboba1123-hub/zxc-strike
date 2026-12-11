// Управление ПК: WASD, мышь (Pointer Lock), Space, Shift. Пишет в InputManager.
const DEFAULT_SENS = 0.0022;

export class DesktopControls {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.input = input;
    this.keys = new Set();
    this.locked = false;
    this.sensitivity = 1;
    this.onUnlock = null;
    this.widget = new Map();
    document.querySelectorAll('#wasd .k').forEach(el => this.widget.set(el.dataset.k, el));

    window.addEventListener('keydown', e => this._key(e, true));
    window.addEventListener('keyup', e => this._key(e, false));
    window.addEventListener('blur', () => this._reset());
    document.addEventListener('mousedown', e => this._mouse(e, true));
    document.addEventListener('mouseup', e => this._mouse(e, false));
    document.addEventListener('mousemove', e => {
      if (!this.locked) return;
      input.lookX += e.movementX * DEFAULT_SENS * this.sensitivity;
      input.lookY += e.movementY * DEFAULT_SENS * this.sensitivity;
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) { this._reset(); if (this.onUnlock) this.onUnlock(); }
    });
  }

  lock() {
    const p = this.canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  }

  _key(e, down) {
    if (!this.locked) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) e.preventDefault();
    if (down) this.keys.add(e.code); else this.keys.delete(e.code);
    const w = this.widget.get(e.code);
    if (w) w.classList.toggle('on', down);
    this._sync();
  }

  _mouse(e, down) {
    const code = e.button === 0 ? 'Mouse0' : e.button === 2 ? 'Mouse2' : null;
    if (!code) return;
    const w = this.widget.get(code);
    if (w) w.classList.toggle('on', down);
  }

  _sync() {
    const k = this.keys, i = this.input;
    i.moveY = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    i.moveX = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    i.jump = k.has('Space');
    i.walk = k.has('ShiftLeft') || k.has('ShiftRight');
  }

  _reset() {
    this.keys.clear();
    this.input.aim = false; this.input.fire = false; this.input.firePressed = false;
    this.widget.forEach(el => el.classList.remove('on'));
    this._sync();
  }
}
