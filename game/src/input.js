// Keyboard input: held keys plus edge-triggered presses the game
// consumes once per frame (menu select, camera toggle, pause, ...).
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this.onKeyUp = (e) => this.held.delete(e.code);
    this.onBlur = () => { this.held.clear(); this.pressed.clear(); };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  // Flight axes, read every frame.
  axes() {
    return {
      up: this.held.has('ArrowUp'),
      down: this.held.has('ArrowDown'),
      left: this.held.has('ArrowLeft') || this.held.has('KeyA'),
      right: this.held.has('ArrowRight') || this.held.has('KeyD'),
      throttleUp: this.held.has('KeyW'),
      throttleDown: this.held.has('KeyS'),
    };
  }

  // True once for the frame after the key went down.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // The game loop calls this at the end of each frame.
  endFrame() {
    this.pressed.clear();
  }
}
