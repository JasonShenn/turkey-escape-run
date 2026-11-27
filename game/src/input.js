// Gobble Dash — keyboard and mouse input, one frame at a time.
// `down` is held keys; `pressed` fires once per key press and is cleared by endFrame().

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.canvas = canvas;
    this._onKeyDown = (e) => {
      const gameKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
      if (gameKeys.includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.pressed.clear();
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  held(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  get left() {
    return this.held('ArrowLeft', 'KeyA');
  }

  get right() {
    return this.held('ArrowRight', 'KeyD');
  }

  get down() {
    return this.held('ArrowDown', 'KeyS');
  }

  get jump() {
    return this.wasPressed('Space', 'ArrowUp', 'KeyW');
  }

  get jumpHeld() {
    return this.held('Space', 'ArrowUp', 'KeyW');
  }

  get sprint() {
    return this.held('ShiftLeft', 'ShiftRight');
  }

  get start() {
    return this.wasPressed('Enter', 'Space');
  }

  get pause() {
    return this.wasPressed('KeyP', 'Escape');
  }

  get mute() {
    return this.wasPressed('KeyM');
  }

  /** Consume the click (a button handler calls this after reading it). */
  takeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  }

  /** End of frame: forget one-shot presses (clicks survive until taken). */
  endFrame() {
    this.pressed.clear();
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
  }
}
