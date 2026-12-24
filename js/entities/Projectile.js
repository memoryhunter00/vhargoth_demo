class Projectile extends Entity {
  constructor(x, y, ang, speed, dmg, owner, color, r = 6, homing = 0, damageType = 'physical') {
    super(x, y, r);
    this.vx = Math.cos(ang) * speed; this.vy = Math.sin(ang) * speed;
    Object.assign(this, { dmg, owner, color, homing, damageType, life: 5 });
  }
  update(dt, scene) {
    if (this.homing) {
      const sp = Math.hypot(this.vx, this.vy), ca = Math.atan2(this.vy, this.vx), a = U.ang(this, scene.player);
      const na = ca + U.clamp(U.angDiff(a, ca), -this.homing * dt, this.homing * dt);
      this.vx = Math.cos(na) * sp; this.vy = Math.sin(na) * sp;
    }
    this.x += this.vx * dt; this.y += this.vy * dt; this.life -= dt;
    if (scene.fx && Math.random() < 12 * dt) scene.fx.spawn(this.x, this.y, -this.vx * 0.1, -this.vy * 0.1, this.owner === 'player' ? '*' : '·', this.color, 12, 0.2);
    const B = scene.bounds;
    if (scene.walls) {
      for (const w of scene.walls) {
        if (!w.lava && !w.water && this.x > w.x && this.x < w.x + w.w && this.y > w.y && this.y < w.y + w.h) { this.dead = true; break; }
      }
    }
    if (this.life <= 0 || this.x < B.x0 - 40 || this.x > B.x1 + 40 || this.y < B.y0 - 40 || this.y > B.y1 + 40) this.dead = true;
  }
  draw(r) { r.circle(this.x, this.y, this.r, this.color, 1, 14); r.circle(this.x, this.y, this.r * .4, '#fff', .8); }
}
