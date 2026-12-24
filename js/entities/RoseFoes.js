// Sprite definitivi dei Giardini di Vetro: Lupo di Cristallo, Druido delle Rose, Cavaliere delle Rose
// (stili 'rose_wolf', 'rose_druid', 'rose_knight') e animazioni della Regina delle Rose.
// IA evoluta e coordinata col branco tramite scene.aiCoord, navigation steering, finte, guardia di scudo e radici ritardate.
const RoseSprites = (() => {
  const imgs = {}; let loaded = false;
  const load = () => { if (loaded || !window.ROSE_SPRITES) return; loaded = true; for (const k in ROSE_SPRITES) { const i = new Image(); i.src = ROSE_SPRITES[k].img; imgs[k] = i; } };
  const ready = k => { load(); return !!(imgs[k] && imgs[k].complete && imgs[k].naturalWidth); };
  const dirOf = (a, prevDir) => {
    const c = Math.cos(a), s = Math.sin(a), h = 0.14;
    if (prevDir === 'down' && s > Math.abs(c) * (1.15 - h)) return 'down';
    if (prevDir === 'up' && -s > Math.abs(c) * (1.15 - h)) return 'up';
    if (prevDir === 'left' && -c > Math.abs(s) / (1.15 + h) && Math.abs(s) < Math.abs(c) * (1.15 + h)) return 'left';
    if (prevDir === 'right' && c > Math.abs(s) / (1.15 + h) && Math.abs(s) < Math.abs(c) * (1.15 + h)) return 'right';
    return Math.abs(s) > Math.abs(c) * 1.15 ? (s > 0 ? 'down' : 'up') : (c < 0 ? 'left' : 'right');
  };
  const idleH = k => { const F = ROSE_SPRITES[k].anims.idle; return F.reduce((a, f) => a + f[5], 0) / F.length; };
  // disegna un frame con i piedi in (x, y); scale in px mondo per px sprite; supporta o.flipX e o.rot
  const draw = (G, key, anim, i, x, y, sc, o = {}) => {
    if (!ready(key)) return false; const F = ROSE_SPRITES[key].anims[anim]; if (!F || !F.length) return false;
    const f = F[Math.max(0, Math.min(F.length - 1, i | 0))];
    G.save();
    if (o.alpha != null) G.globalAlpha = o.alpha;
    if (o.flash && 'filter' in G) G.filter = 'brightness(2.4) saturate(0.5)';
    G.imageSmoothingEnabled = true; G.imageSmoothingQuality = 'high';
    G.translate(x, y);
    if (o.rot) G.rotate(o.rot);
    if (o.flipX) G.scale(-1, 1);
    G.drawImage(imgs[key], f[0], f[1], f[2], f[3], -f[4] * sc, -f[5] * sc, f[2] * sc, f[3] * sc);
    G.restore();
    return true;
  };
  const len = (k, a) => (ROSE_SPRITES[k] && ROSE_SPRITES[k].anims[a]) ? ROSE_SPRITES[k].anims[a].length : 0;
  return { ready, dirOf, idleH, draw, len, load };
})();
window.RoseSprites = RoseSprites; RoseSprites.load();

(() => {
  const move = (m, dt, scene) => {
    const B = scene.bounds;
    let nx = U.clamp(m.x + m.vx * dt, B.x0 + 16, B.x1 - 16), ny = U.clamp(m.y + m.vy * dt, B.y0 + 16, B.y1 - 16);
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(m.r, 11)); nx = q[0]; ny = q[1]; }
    m.x = nx; m.y = ny;
  };

  const goHome = (m, scene, dt = 0.016, accel = 6.5) => {
    const d = U.dist(m, { x: m.homeX, y: m.homeY });
    if (d > 30) {
      const ha = Minion.steerAround ? Minion.steerAround(m, U.ang(m, { x: m.homeX, y: m.homeY }), 62, scene) : U.ang(m, { x: m.homeX, y: m.homeY });
      if (Minion.approachVel) Minion.approachVel(m, Math.cos(ha) * 62, Math.sin(ha) * 62, accel, dt);
      else { m.vx = Math.cos(ha) * 62; m.vy = Math.sin(ha) * 62; }
      m.fa = Minion.turnToward ? Minion.turnToward(m.fa, ha, 7, dt) : ha;
    } else if (Minion.approachVel) Minion.approachVel(m, 0, 0, 9.5, dt);
    else m.vx = m.vy = 0;
  };

  const sepForce = (m, scene) => {
    let sx = 0, sy = 0;
    for (const o of (scene.enemies || [])) {
      if (o === m || o.dead || o.dying) continue;
      const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy);
      const minD = m.r + o.r + 18;
      if (d > 0.1 && d < minD) { const k = (minD - d) / minD; sx += (dx / d) * k; sy += (dy / d) * k; }
    }
    return [sx, sy];
  };

  const steer = (m, ang, speed, scene, dt = 0.016, accel = 7.4) => {
    const a = Minion.steerAround ? Minion.steerAround(m, ang, speed, scene) : ang;
    const [sx, sy] = sepForce(m, scene);
    const tx = Math.cos(a) * speed + sx * 48, ty = Math.sin(a) * speed + sy * 48;
    if (Minion.approachVel) Minion.approachVel(m, tx, ty, accel, dt);
    else { m.vx = tx; m.vy = ty; }
    return a;
  };
  const faceToward = (m, target, rate, dt) => {
    m.fa = Minion.turnToward ? Minion.turnToward(m.fa, target, rate, dt) : target;
  };

  const leadAngle = (m, p, speed, factor = 0.34) => {
    const d = U.dist(m, p), t = Math.min(0.65, d / Math.max(80, speed)) * factor;
    const pvx = p.moving ? Math.cos(p.lastDir || 0) * p.speed * 0.65 : 0;
    const pvy = p.moving ? Math.sin(p.lastDir || 0) * p.speed * 0.65 : 0;
    return Math.atan2(p.y + pvy * t - m.y, p.x + pvx * t - m.x);
  };

  const flankOf = (scene, m, baseAng) => {
    const off = scene.aiCoord && scene.aiCoord.slots && scene.aiCoord.slots.get(m);
    return off != null ? baseAng + off : baseAng;
  };
  const takeToken = (scene, m, kind) => !Minion.requestToken || Minion.requestToken(scene, m, kind);
  const dropToken = (scene, m) => { if (Minion.releaseToken) Minion.releaseToken(scene, m); };

  const H = { rose_wolf: 4.4, rose_druid: 5.0, rose_knight: 4.55 };
  const KEY = { rose_wolf: 'lupo', rose_druid: 'druido', rose_knight: 'cavaliere' };

  const FOE = {
    // ---- LUPO DI CRISTALLO: predatore di branco con accerchiamento, finta su fendente e balzo predittivo ----
    rose_wolf: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'stalk'; m.wt = 0; m.cd = 0.8 + Math.random() * 0.9; m.dir = Math.random() < 0.5 ? -1 : 1; m.feintCd = 1.4; m.flipT = 2; m.fa = a; m._counterLunge = false; }
        m.wt -= dt; m.feintCd = Math.max(0, m.feintCd - dt);
        if (m.ws === 'stalk') {
          if (dist > 580) { dropToken(scene, m); goHome(m, scene, dt, 8.2); return; }
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 1.6 + Math.random() * 2; }
          if (p.slashT > 0 && dist < 145 && m.feintCd <= 0) {
            m.ws = 'feint'; m.wt = 0.22; m.feintCd = 2.6 + Math.random();
            const away = a + Math.PI + m.dir * 0.6;
            m.vx = Math.cos(away) * m.speed * 1.65; m.vy = Math.sin(away) * m.speed * 1.65; faceToward(m, a, 10, dt);
            if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 18, '‹', '#cfd8dc', 13);
            return;
          }
          const orbAng = flankOf(scene, m, a);
          const tx = Math.cos(orbAng), ty = Math.sin(orbAng);
          const fwd = dist > 230 ? 1 : dist < 155 ? -0.7 : 0.08, side = 0.88 * m.dir;
          steer(m, Math.atan2(ty * fwd + tx * side, tx * fwd - ty * side), m.speed, scene, dt, 9.8);
          faceToward(m, a, 10, dt);
          const healing = p.flaskCd > 0.35;
          if ((m.cd <= 0 || healing) && dist < 340 && dist > 62 && takeToken(scene, m, 'melee')) {
            m.ws = 'wind'; m.wmax = m.wt = healing ? 0.4 : 0.5; m._counterLunge = false;
            m.aimAng = leadAngle(m, p, 435, 0.3);
            if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 18, '!', '#ff5a6e', 14);
          }
        } else if (m.ws === 'feint') {
          Minion.approachVel(m, 0, 0, 7.5, dt); faceToward(m, a, 10, dt);
          if (m.wt <= 0) {
            if (dist < 290 && takeToken(scene, m, 'melee')) {
              m.ws = 'wind'; m.wmax = m.wt = 0.38; m._counterLunge = true; m.aimAng = leadAngle(m, p, 445, 0.34);
            } else { m.ws = 'stalk'; m.dir = -m.dir; }
          }
        } else if (m.ws === 'wind') {
          Minion.approachVel(m, 0, 0, 12, dt);
          if (m.wt > 0.16) m.aimAng = leadAngle(m, p, 435, 0.3);
          faceToward(m, m.aimAng, 12, dt);
          if (m.wt <= 0) { m.ws = 'lunge'; m.wt = 0.32; m.vx = Math.cos(m.aimAng) * 435; m.vy = Math.sin(m.aimAng) * 435; m.hitDone = false; }
        } else if (m.ws === 'lunge') {
          if (m.wt < 0.08) Minion.approachVel(m, 0, 0, 9.5, dt);
          faceToward(m, m.aimAng, 12, dt);
          if (!m.hitDone && dist < m.r + p.r + 12) {
            m.hitDone = true; p.takeDamage(Math.round((m._counterLunge ? 17 : 14) * m.dmgScale), scene, 'physical');
            if (scene.fx) scene.fx.burst(p.x, p.y, 6, ['/', '\\', '*'], '#e0f7fa', 120, 14, 0.28);
          }
          if (m.wt <= 0) {
            m._counterLunge = false;
            dropToken(scene, m);
            m.ws = 'recover'; m.wt = 0.76; m.cd = 1.4 + Math.random() * 0.9; m.dir = -m.dir;
          }
        } else {
          steer(m, a + Math.PI + m.dir * 0.45, m.speed * 0.62, scene, dt, 7.6); faceToward(m, a, 10, dt);
          if (m.wt <= 0) m.ws = 'stalk';
        }
      }
    },

    // ---- DRUIDO DELLE ROSE: controllo a media-lunga distanza, radici ritardate, ventaglio e repulsione spinata ----
    rose_druid: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'move'; m.wt = 0; m.cd = 1.0 + Math.random() * 0.9; m.dir = Math.random() < 0.5 ? -1 : 1; m.flipT = 2; m.casts = 0; m.lastAtk = ''; m.repulseCd = 0; m.hazards = []; m.fa = a; }
        m.wt -= dt; m.repulseCd = Math.max(0, m.repulseCd - dt);
        for (const h of m.hazards) {
          h.t -= dt;
          if (h.t <= 0) {
            if (U.dist(h, p) < h.r + p.r * 0.6) p.takeDamage(Math.round(17 * m.dmgScale), scene, 'magic');
            if (scene.fx) { scene.fx.burst(h.x, h.y, 12, ['^', '*', '†', '.'], '#c2185b', 135, 15, 0.42); scene.fx.ring(h.x, h.y, h.r * 1.15, ['*', '+'], '#ff5d7a', 0.3, 12); }
          }
        }
        m.hazards = m.hazards.filter(h => h.t > 0);
        if (m.ws === 'move') {
          if (dist > 580) { dropToken(scene, m); goHome(m, scene, dt, 6.8); return; }
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 1.8 + Math.random() * 2; }
          if (dist < 125 && m.repulseCd <= 0) {
            m.ws = 'repulse'; m.wmax = m.wt = 0.46; m.repulseCd = 4.8;
            if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 20, '✦', '#ff5d7a', 15);
            return;
          }
          const tx = Math.cos(a), ty = Math.sin(a), fwd = dist < 210 ? -1 : dist > 350 ? 0.85 : 0, side = 0.56 * m.dir;
          steer(m, Math.atan2(ty * fwd + tx * side, tx * fwd - ty * side), m.speed, scene, dt, 7.4); faceToward(m, a, 7.5, dt);
          if (m.cd <= 0 && dist < 445 && dist > 90 && takeToken(scene, m, 'ranged')) {
            const choices = ['fan', 'roots', 'converge'].filter(k => k !== m.lastAtk);
            m.atk = (dist > 270 && choices.includes('roots') && Math.random() < 0.48) ? 'roots' : choices[(Math.random() * choices.length) | 0];
            m.lastAtk = m.atk;
            m.wmax = m.wt = m.atk === 'roots' ? 0.72 : 0.78;
            m.ws = 'cast'; m.aimAng = leadAngle(m, p, 240, 0.3);
          }
        } else if (m.ws === 'repulse') {
          Minion.approachVel(m, 0, 0, 9.5, dt);
          if (m.wt <= 0) {
            if (dist < 118 + p.r) p.takeDamage(Math.round(11 * m.dmgScale), scene, 'magic');
            if (scene.fx) { scene.fx.ring(m.x, m.y, 118, ['*', '^', '+'], '#c2185b', 0.38, 16); scene.fx.burst(m.x, m.y, 10, ['†', '*'], '#ff7a93', 135, 14, 0.35); }
            m.vx = -Math.cos(a) * 135; m.vy = -Math.sin(a) * 135;
            m.ws = 'recover'; m.wt = 0.48; m.cd = 1.65;
          }
        } else if (m.ws === 'cast') {
          Minion.approachVel(m, 0, 0, 9.5, dt);
          if (m.wt > 0.2) m.aimAng = leadAngle(m, p, 240, 0.3);
          faceToward(m, m.aimAng, 8.0, dt);
          if (m.wt <= 0) {
            m.casts++;
            if (m.atk === 'roots') {
              const pvx = p.moving ? Math.cos(p.lastDir || 0) * p.speed * 0.26 : 0;
              const pvy = p.moving ? Math.sin(p.lastDir || 0) * p.speed * 0.26 : 0;
              const B = scene.bounds;
              let rx = U.clamp(p.x + pvx, B.x0 + 40, B.x1 - 40), ry = U.clamp(p.y + pvy, B.y0 + 40, B.y1 - 40);
              if (scene.collide) { const q = scene.collide(rx, ry, 14); rx = q[0]; ry = q[1]; }
              m.hazards.push({ x: rx, y: ry, r: 40, t: 0.82, max: 0.82 });
              if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 18, 'ROVI!', '#ff5d7a', 13);
            } else if (m.atk === 'converge') {
              const dmg = Math.round(12 * m.dmgScale);
              for (const s of [-1, 1]) {
                const ang = m.aimAng + s * 0.32;
                scene.add(new Projectile(m.x + Math.cos(ang) * 18, m.y - 14 + Math.sin(ang) * 18, ang, 232, dmg, 'boss', '#e91e63', 6, 0.62, 'magic'));
              }
            } else {
              const n = m.casts % 3 === 0 ? 5 : 3;
              const dmg = Math.round(9 * m.dmgScale);
              for (let k = 0; k < n; k++) {
                const ang = m.aimAng + (k - (n - 1) / 2) * 0.25;
                scene.add(new Projectile(m.x + Math.cos(ang) * 18, m.y - 14 + Math.sin(ang) * 18, ang, 245, dmg, 'boss', '#c2185b', 5, 0, 'magic'));
              }
            }
            dropToken(scene, m);
            if (scene.fx) scene.fx.burst(m.x + Math.cos(m.aimAng) * 20, m.y - 14, 8, ['*', '+', '~'], '#c2185b', 90, 14, 0.35);
            m.ws = 'recover'; m.wt = 0.58; m.cd = 2.05 + Math.random() * 0.8;
          }
        } else {
          Minion.approachVel(m, 0, 0, 8, dt); if (m.wt <= 0) m.ws = 'move';
        }
        if (dist < m.r + p.r - 6 && (m.touchT = (m.touchT || 0)) <= 0) { m.touchT = 0.7; p.takeDamage(Math.round(5 * m.dmgScale), scene); }
      }
    },

    // ---- CAVALIERE DELLE ROSE: guardia frontale di scudo, affondo di chiusura, fendente ampio e combo a 2 colpi ----
    rose_knight: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'advance'; m.wt = 0; m.cd = 0.7; m.fa = a; m.guarding = false; m.comboLeft = 0; m.comboStep = 0; m.atkKind = 'cleave'; m.dashCd = 0; }
        m.wt -= dt; m.dashCd = Math.max(0, m.dashCd - dt);
        m.guarding = (m.ws === 'advance' && dist < 240 && dist > 60);
        if (m.ws === 'advance') {
          const home = U.dist(m, { x: m.homeX, y: m.homeY });
          if (dist > 540 || home > 460) { m.guarding = false; dropToken(scene, m); goHome(m, scene, dt, 5.0); return; }
          if (dist > 78) steer(m, flankOf(scene, m, a), m.speed * (m.guarding ? 0.9 : 1), scene, dt, 5.0);
          else Minion.approachVel(m, 0, 0, 7.5, dt);
          faceToward(m, a, 5.2, dt);
          const healing = p.flaskCd > 0.35;
          if (dist >= 135 && dist < 275 && (m.dashCd <= 0 || healing) && takeToken(scene, m, 'melee')) {
            m.guarding = false; m.atkKind = 'lunge'; m.dashCd = 4.2; m.comboStep = 0;
            m.ws = 'wind'; m.wmax = m.wt = 0.54; m.aimAng = a;
            if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 20, 'CARICA!', '#ff7a93', 13);
          } else if (dist < 122 && m.cd <= 0 && takeToken(scene, m, 'melee')) {
            m.guarding = false;
            m.atkKind = Math.random() < 0.44 ? 'combo' : 'cleave';
            m.comboLeft = m.atkKind === 'combo' ? 1 : 0; m.comboStep = 0;
            m.ws = 'wind'; m.wmax = m.wt = m.atkKind === 'combo' ? 0.56 : 0.64; m.aimAng = a;
          }
        } else if (m.ws === 'wind') {
          Minion.approachVel(m, 0, 0, 10, dt); if (m.wt > 0.18) m.aimAng = a; faceToward(m, m.aimAng, 5.8, dt);
          if (m.wt <= 0) { m.ws = 'strike'; m.wt = m.atkKind === 'lunge' ? 0.32 : 0.24; m.hitDone = false; }
        } else if (m.ws === 'strike') {
          const sp = m.atkKind === 'lunge' ? 285 : 95;
          Minion.approachVel(m, Math.cos(m.aimAng) * sp, Math.sin(m.aimAng) * sp, m.atkKind === 'lunge' ? 14 : 9, dt);
          const diff = Math.abs(Math.atan2(Math.sin(a - m.aimAng), Math.cos(a - m.aimAng)));
          const reach = m.atkKind === 'lunge' ? 86 : 128;
          const halfArc = m.atkKind === 'lunge' ? 0.72 : 0.96;
          if (!m.hitDone && dist < reach + p.r && diff < halfArc) {
            m.hitDone = true;
            const dmg = m.atkKind === 'lunge' ? 23 : (m.atkKind === 'combo' && m.comboStep === 0 ? 14 : 20);
            p.takeDamage(Math.round(dmg * m.dmgScale), scene, 'physical');
            if (scene.shake !== undefined) scene.shake = Math.max(scene.shake || 0, m.atkKind === 'lunge' ? 6 : 5);
          }
          if (m.wt <= 0) {
            if (m.comboLeft > 0 && dist < 142) {
              m.comboLeft--; m.comboStep = 1; m.atkKind = 'cleave'; m.ws = 'wind'; m.wmax = m.wt = 0.42; m.aimAng = a;
              if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 18, '!', '#ffd54f', 13);
            } else {
              dropToken(scene, m);
              m.ws = 'recover'; m.wt = m.atkKind === 'lunge' ? 0.96 : 0.86; m.cd = 1.05 + Math.random() * 0.55;
            }
          }
        } else {
          Minion.approachVel(m, 0, 0, 7.5, dt); if (m.wt <= 0) m.ws = 'advance';
        }
        if (dist < m.r + p.r - 8 && (m.touchT = (m.touchT || 0)) <= 0) { m.touchT = 0.7; p.takeDamage(Math.round(5 * m.dmgScale), scene); }
        if (!m.dying && !m.dead && p.dash <= 0) {
          const minD = m.r + p.r - 4;
          if (dist > 0.01 && dist < minD) {
            const push = minD - dist, nx = p.x + Math.cos(a) * push, ny = p.y + Math.sin(a) * push;
            const B = scene.bounds;
            let tx = B ? U.clamp(nx, B.x0 + p.r, B.x1 - p.r) : nx;
            let ty = B ? U.clamp(ny, B.y0 + p.r, B.y1 - p.r) : ny;
            if (scene.collide) { const q = scene.collide(tx, ty, Math.min(p.r, 11)); tx = q[0]; ty = q[1]; }
            p.x = tx; p.y = ty;
          }
        }
      }
    }
  };

  const pose = m => {
    const d = RoseSprites.dirOf(m.fa || 0, m.lastDir), t = m.breathT || (performance.now() / 1000), K = KEY[m.style], n = a => RoseSprites.len(K, a);
    m.lastDir = d;
    if (m.dying) { const u = Math.min(0.999, m.dyT / 0.9); return ['death', Math.floor(u * n('death')), false]; }
    const wp = m.wmax ? 1 - Math.max(0, m.wt) / m.wmax : 0;
    const flipWolf = m.style === 'rose_wolf' && (d === 'down' || d === 'up') && Math.cos(m.fa || 0) < 0;
    if (m.ws === 'wind' || m.ws === 'cast' || m.ws === 'repulse') return ['attack_' + d, Math.min(1, Math.floor(wp * 2.2)), flipWolf];
    if (m.ws === 'lunge' || m.ws === 'strike') {
      const dur = m.ws === 'lunge' ? 0.32 : (m.atkKind === 'lunge' ? 0.32 : 0.24);
      const u = 1 - Math.max(0, m.wt) / dur;
      return ['attack_' + d, 2 + Math.min(Math.max(0, n('attack_' + d) - 3), Math.floor(u * Math.max(1, n('attack_' + d) - 2))), flipWolf];
    }
    if (m.ws === 'recover') return ['attack_' + d, Math.max(0, n('attack_' + d) - 1), flipWolf];
    if (Math.hypot(m.vx, m.vy) > 16) return ['walk_' + d, Math.floor((m.animT || t * 8) + m.homeX * 0.013) % n('walk_' + d), false];
    return ['idle', Math.floor(t * 3.4 + m.homeX * 0.01) % n('idle'), false];
  };

  const draw = (m, r) => {
    const G = r.g, K = KEY[m.style], sc = (m.r * H[m.style]) / (RoseSprites.ready(K) ? RoseSprites.idleH(K) : 60), fy = m.y + m.r * 0.85;
    r.ellipse(m.x, fy, m.r * (m.style === 'rose_wolf' ? 1.5 : 1.0), m.r * 0.32, '#000', m.dying ? 0.3 : 0.5);
    // Radici ritardate del druido delle rose
    if (m.hazards && m.hazards.length) {
      for (const h of m.hazards) {
        const u = 1 - h.t / h.max;
        G.save();
        G.strokeStyle = '#ff4d6d'; G.globalAlpha = 0.35 + 0.55 * u; G.lineWidth = 2; G.setLineDash([7, 5]);
        G.beginPath(); G.ellipse(h.x, h.y, h.r, h.r * 0.72, 0, 0, 6.2832); G.stroke();
        G.setLineDash([]); G.fillStyle = `rgba(194,24,91,${0.12 + 0.25 * u})`; G.fill();
        G.restore();
      }
    }
    if (m.ws === 'wind' && m.style === 'rose_knight') {
      const wp = 1 - m.wt / m.wmax;
      if (m.atkKind === 'lunge') {
        G.save(); G.globalAlpha = 0.24 + 0.4 * wp; G.strokeStyle = '#ff5a6e'; G.lineWidth = 3; G.setLineDash([7, 5]);
        G.beginPath(); G.moveTo(m.x, m.y); G.lineTo(m.x + Math.cos(m.aimAng) * 185, m.y + Math.sin(m.aimAng) * 185); G.stroke(); G.restore();
      } else {
        G.save(); G.translate(m.x, m.y); G.beginPath(); G.moveTo(0, 0); G.arc(0, 0, 128, m.aimAng - 0.96, m.aimAng + 0.96); G.closePath();
        G.fillStyle = `rgba(255,70,70,${0.08 + 0.26 * wp})`; G.fill(); G.strokeStyle = `rgba(255,140,120,${0.35 + 0.4 * wp})`; G.lineWidth = 1.5; G.stroke(); G.restore();
      }
    }
    if (m.ws === 'wind' && m.style === 'rose_wolf') {
      const wp = 1 - m.wt / m.wmax;
      G.save(); G.globalAlpha = 0.2 + 0.42 * wp; G.strokeStyle = '#ff5a6e'; G.lineWidth = 2; G.setLineDash([6, 5]);
      G.beginPath(); G.moveTo(m.x, m.y); G.lineTo(m.x + Math.cos(m.aimAng) * 210, m.y + Math.sin(m.aimAng) * 210); G.stroke(); G.restore();
    }
    if (m.ws === 'repulse' && m.style === 'rose_druid') {
      const wp = 1 - m.wt / m.wmax;
      r.arc(m.x, m.y, 118 * wp, 0, Math.PI * 2, '#ff5d7a', 0.48);
    }
    if (m.guarding && m.style === 'rose_knight' && !m.dying) {
      G.save(); G.globalAlpha = 0.5; G.strokeStyle = '#e8ecf2'; G.lineWidth = 2.6;
      G.beginPath(); G.arc(m.x, m.y - 4, m.r + 9, (m.fa || 0) - 0.85, (m.fa || 0) + 0.85); G.stroke(); G.restore();
    }
    const [an, fi, flipX] = pose(m);
    const speed = Math.hypot(m.vx, m.vy);
    const dirLean = m.dying ? 0 : (m.hit > 0 ? -Math.sign(Math.cos(m.fa || 0) || 1) * 0.08 : (speed > 45 ? U.clamp(m.vx / 260, -1, 1) * (m.ws === 'lunge' ? 0.11 : 0.045) : 0));
    const deathAlpha = m.dying ? (m.dyT > 0.585 ? Math.max(0, 1 - (m.dyT - 0.585) / 0.315) : 1) : 1;
    if (!RoseSprites.draw(G, K, an, fi, m.x, fy, sc, { flash: m.hit > 0 && !m.dying, alpha: deathAlpha, flipX, rot: dirLean })) {
      r.circle(m.x, m.y, m.r, m.color || '#a33', 0.9 * deathAlpha);
    }
    if (!m.dying && m.hp < m.maxHp) {
      const col = m.style === 'rose_wolf' ? '#cfd8dc' : '#e0314b';
      if (window.GothicUI && GothicUI.enemyBar) GothicUI.enemyBar(r, m.x - 20, fy - m.r * H[m.style] - 10, 40, 4, m.hp / m.maxHp, col, false);
      else r.bar(m.x - 20, fy - m.r * H[m.style] - 10, 40, 4, m.hp / m.maxHp, col);
    }
  };

  const _update = Minion.prototype.update, _draw = Minion.prototype.draw, _td = Minion.prototype.takeDamage;
  Minion.prototype.update = function (dt, scene) {
    const f = FOE[this.style]; if (!f) return _update.call(this, dt, scene);
    if (this.dead) return;
    if (this.dying) { this.dyT += dt; if (this.dyT >= 0.9) this.dead = true; return; }
    this.hit = Math.max(0, this.hit - dt); this.cd -= dt; this.touchT = Math.max(0, (this.touchT || 0) - dt);
    const p = scene.player, a = U.ang(this, p), dist = U.dist(this, p);
    if (!this.updateAwareness(dt, scene, dist)) {
      dropToken(scene, this); this.guarding = false;
      this.moveHome(dt); move(this, dt, scene);
      const sp = Math.hypot(this.vx, this.vy);
      this.moveSp = sp; this.breathT = (this.breathT || 0) + dt;
      this.animT = (this.animT || 0) + dt * (sp > 8 ? Math.max(0.45, sp / Math.max(40, this.speed)) * 6.5 : 1.3);
      return;
    }
    f.update(this, dt, scene, p, a, dist); move(this, dt, scene);
    const sp = Math.hypot(this.vx, this.vy);
    this.moveSp = sp; this.breathT = (this.breathT || 0) + dt;
    this.animT = (this.animT || 0) + dt * (sp > 8 ? Math.max(0.45, sp / Math.max(40, this.speed)) * (this.style === 'rose_wolf' ? 8.8 : this.style === 'rose_knight' ? 5.6 : 6.4) : 1.3);
    if (this.fa == null) this.fa = a;
  };
  Minion.prototype.draw = function (r) { if (!FOE[this.style]) return _draw.call(this, r); if (this.dead) return; draw(this, r); if (!this.dying) this.drawAwareness(r); };
  Minion.prototype.takeDamage = function (d, scene, type = 'physical') {
    if (!FOE[this.style]) return _td.call(this, d, scene, type);
    if (this.dying) return 0;
    const p = scene && scene.player;
    let mod = d;
    if (this.guarding && p && type === 'physical' && Math.abs(U.angDiff(U.ang(this, p), this.fa || 0)) < 1.15) {
      mod = Math.max(1, Math.round(d * 0.65));
      if (scene.fx) {
        scene.fx.burst(this.x, this.y - 6, 6, ['*', '+', '✦'], '#e8ecf2', 120, 13, 0.25);
        scene.fx.popup(this.x, this.y - this.r - 22, 'PARATO', '#d8dfe8', 11);
      }
    }
    const res = _td.call(this, mod, scene, type);
    if (this.dead) {
      dropToken(scene, this);
      this.dead = false; this.dying = true; this.dyT = 0; this.vx = this.vy = 0; this.ws = null; this.guarding = false; this.hazards = [];
    }
    return res;
  };
})();
