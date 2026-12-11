// Единое состояние ввода. Десктоп и (позже) мобильное управление пишут сюда.
export class InputManager {
  constructor() {
    this.moveX = 0;      // -1..1 (A/D)
    this.moveY = 0;      // -1..1 (S/W)
    this.jump = false;
    this.walk = false;
    this.fire = false;
    this.firePressed = false;
    this.aim = false;
    this.lookX = 0;      // накопленные дельты за кадр (радианы)
    this.lookY = 0;
  }
  consumeLook() {
    const l = { x: this.lookX, y: this.lookY };
    this.lookX = 0; this.lookY = 0;
    return l;
  }
}
