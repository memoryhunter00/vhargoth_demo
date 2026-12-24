// Stesso Game del 2D (logica, scene, HUD) ma il mondo è disegnato da View3D.
class Game3D extends Game {
  constructor(canvas, gl) {
    super(canvas); this.r.noWorld = true;
    this.view = new View3D(this, gl); this.r.toScreen = (x, y) => this.view.project(x, y);
    this.lastRenderAt = 0;
  }
  loop(t) {
    const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    this.input.gameplayBlocked = this.paused;
    this.input.pollGamepad();
    this.handleGlobal();
    this.input.gameplayBlocked = this.paused;
    const uiHandled = this.controllerUIHandler ? this.controllerUIHandler(this.input) : false;
    this.view.aim(this.input, dt);
    if (!this.paused && !uiHandled) this.scene.update(dt);
    if (!window.Settings || window.Settings.renderDue(t)) {
      const renderDt = this.lastRenderAt ? Math.min(.05, (t - this.lastRenderAt) / 1000) : dt;
      this.lastRenderAt = t;
      this.r.g.clearRect(0, 0, U.W, U.H);
      this.scene.draw(this.r); this.view.render(this.scene, renderDt);
    }
    this.input.endFrame();
    requestAnimationFrame(n => this.loop(n));
  }
}

window.Game3D = Game3D;
