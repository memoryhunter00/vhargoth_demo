// Nemici comuni evoluti: LUPI (branco coordinato), UOMINI DEL BOSCO (corazzati con combo pesanti),
// ARCIERI (mira predittiva e passo indietro), FOLLETTI GUERRIERI (guardia/contrattacco) e DRUIDI (controllo a distanza).
// Si innestano su Minion (WorldScene.js) preservando gli altri stili e integrandosi con il coordinatore tattico (scene.aiCoord).
(() => {
  // ---- Freccia: asta, punta e penne orientate come il volo ----------------------------------------------------------------------
  class Arrow extends Projectile {
    constructor(x, y, ang, speed, dmg, color) { super(x, y, ang, speed, dmg, 'boss', color, 4); this.life = 2.4; }
    draw(r) {
      const g = r.g, a = Math.atan2(this.vy, this.vx);
      g.save(); g.translate(this.x, this.y); g.rotate(a);
      g.lineCap = 'round'; g.strokeStyle = '#d9c8a0'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-13, 0); g.lineTo(8, 0); g.stroke();
      g.strokeStyle = '#cfd8c0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-13, 0); g.lineTo(-17, -3); g.moveTo(-13, 0); g.lineTo(-17, 3); g.moveTo(-10, 0); g.lineTo(-14, -3); g.moveTo(-10, 0); g.lineTo(-14, 3); g.stroke();
      g.shadowColor = this.color; g.shadowBlur = 7; g.fillStyle = this.color;
      g.beginPath(); g.moveTo(14, 0); g.lineTo(7, -3.2); g.lineTo(7, 3.2); g.closePath(); g.fill();
      g.restore();
    }
  }
  window.Arrow = Arrow;

  const _update = Minion.prototype.update, _draw = Minion.prototype.draw, _td = Minion.prototype.takeDamage, _wp = Minion.prototype.wolfPose;

  function move(m, dt, scene) {
    const B = scene.bounds;
    let nx = U.clamp(m.x + m.vx * dt, B.x0 + 16, B.x1 - 16), ny = U.clamp(m.y + m.vy * dt, B.y0 + 16, B.y1 - 16);
    if (scene.walls) for (const w of scene.walls) {
      if (nx > w.x - m.r && nx < w.x + w.w + m.r && ny > w.y - m.r && ny < w.y + w.h + m.r) { nx = m.x; ny = m.y; m.vx *= -0.45; m.vy *= -0.45; break; }
    }
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(m.r, 11)); nx = q[0]; ny = q[1]; }
    m.x = nx; m.y = ny;
  }

  function goHome(m, scene, dt = 0.016, accel = 7) {
    const d = U.dist(m, { x: m.homeX, y: m.homeY });
    if (d > 30) {
      const ha = Minion.steerAround ? Minion.steerAround(m, U.ang(m, { x: m.homeX, y: m.homeY }), 62, scene) : U.ang(m, { x: m.homeX, y: m.homeY });
      if (Minion.approachVel) Minion.approachVel(m, Math.cos(ha) * 62, Math.sin(ha) * 62, accel, dt);
      else { m.vx = Math.cos(ha) * 62; m.vy = Math.sin(ha) * 62; }
      m.fa = Minion.turnToward ? Minion.turnToward(m.fa, ha, 7, dt) : ha;
    } else if (Minion.approachVel) Minion.approachVel(m, 0, 0, 10, dt);
    else { m.vx = m.vy = 0; }
  }

  function leadAngle(m, p, speed, factor = 0.35) {
    const d = U.dist(m, p);
    const t = Math.min(0.65, d / Math.max(80, speed)) * factor;
    const pvx = p.moving ? Math.cos(p.lastDir || 0) * p.speed * 0.65 : 0;
    const pvy = p.moving ? Math.sin(p.lastDir || 0) * p.speed * 0.65 : 0;
    return Math.atan2(p.y + pvy * t - m.y, p.x + pvx * t - m.x);
  }

  function sepForce(m, scene) {
    let sx = 0, sy = 0;
    for (const o of (scene.enemies || [])) {
      if (o === m || o.dead || o.dying) continue;
      const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy);
      const minD = m.r + o.r + 16;
      if (d > 0.1 && d < minD) {
        const push = (minD - d) / minD;
        sx += (dx / d) * push; sy += (dy / d) * push;
      }
    }
    return [sx, sy];
  }

  function steer(m, ang, speed, scene, dt = 0.016, accel = 8) {
    const a = Minion.steerAround ? Minion.steerAround(m, ang, speed, scene) : ang;
    const [sx, sy] = sepForce(m, scene);
    const tx = Math.cos(a) * speed + sx * 48;
    const ty = Math.sin(a) * speed + sy * 48;
    if (Minion.approachVel) Minion.approachVel(m, tx, ty, accel, dt);
    else { m.vx = tx; m.vy = ty; }
    return a;
  }
  const faceToward = (m, target, rate, dt) => {
    m.fa = Minion.turnToward ? Minion.turnToward(m.fa, target, rate, dt) : target;
  };

  const takeToken = (scene, m, kind) => !Minion.requestToken || Minion.requestToken(scene, m, kind);
  const dropToken = (scene, m) => { if (Minion.releaseToken) Minion.releaseToken(scene, m); };
  const flankOf = (scene, m, baseAng) => {
    const coord = scene.aiCoord && scene.aiCoord.slots && scene.aiCoord.slots.get(m);
    return coord != null ? baseAng + coord : baseAng;
  };
  const pop = (scene, m, s, c, sz = 14) => { if (scene.fx) scene.fx.popup(m.x, m.y - m.r - 24, s, c, sz); };

  const FOE = {
    // ---- LUPO: branco coordinato. Orbita sullo slot di fiancheggiamento, finta se il giocatore mena fendenti, scatto predittivo. ----
    wolf: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'stalk'; m.wt = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.orb = 155 + Math.random() * 55; m.cd = 0.7 + Math.random() * 1.1; m.flipT = 1.8 + Math.random() * 1.8; m.hitDone = false; m.feintCd = 1.5; m.fa = a; }
        m.wt -= dt; m.cd -= dt; m.feintCd = Math.max(0, m.feintCd - dt); m.dashT = 0;
        if (dist > 540 && m.ws === 'stalk') { dropToken(scene, m); goHome(m, scene, dt, 7.5); return; }
        switch (m.ws) {
          case 'stalk': {
            m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 1.8 + Math.random() * 2.2; }
            if (p.slashT > 0 && dist < 135 && m.feintCd <= 0) {
              m.ws = 'feint'; m.wt = 0.24; m.feintCd = 2.6 + Math.random() * 1.2;
              const away = a + Math.PI + m.dir * 0.55;
              m.vx = Math.cos(away) * m.speed * 1.55; m.vy = Math.sin(away) * m.speed * 1.55; faceToward(m, a, 9.5, dt);
              break;
            }
            const targetAng = flankOf(scene, m, a);
            const tx = Math.cos(targetAng), ty = Math.sin(targetAng);
            const rad = U.clamp((dist - m.orb) / 68, -1, 1);
            const wantAng = Math.atan2(ty * rad * 0.9 + tx * m.dir * 0.85, tx * rad * 0.9 - ty * m.dir * 0.85);
            steer(m, wantAng, m.speed, scene, dt, 9.5);
            faceToward(m, a, 9.5, dt);
            const healing = p.flaskCd > 0.35;
            if ((m.cd <= 0 || healing) && dist < 330 && dist > 68 && scene.t >= (scene.packUntil || 0) && takeToken(scene, m, 'melee')) {
              m.ws = 'wind'; m.wmax = m.wt = healing ? 0.36 : 0.44; m._counterLunge = false;
              m.aimAng = leadAngle(m, p, 370, 0.3);
              scene.packUntil = scene.t + 0.65;
              pop(scene, m, '!', '#ff8a65');
            }
            break;
          }
          case 'feint':
            Minion.approachVel(m, 0, 0, 7.5, dt); faceToward(m, a, 9.5, dt);
            if (m.wt <= 0) {
              if (dist < 280 && takeToken(scene, m, 'melee')) {
                m.ws = 'wind'; m.wmax = m.wt = 0.36; m._counterLunge = true; m.aimAng = leadAngle(m, p, 375, 0.34);
                pop(scene, m, '!', '#ffab91');
              } else { m.ws = 'stalk'; m.dir = -m.dir; }
            }
            break;
          case 'wind':
            Minion.approachVel(m, 0, 0, 12, dt);
            if (m.wt > 0.14) m.aimAng = leadAngle(m, p, 370, 0.3);
            faceToward(m, m.aimAng, 11, dt);
            if (m.wt <= 0) { m.ws = 'lunge'; m.wt = 0.38; m.vx = Math.cos(m.aimAng) * 370; m.vy = Math.sin(m.aimAng) * 370; m.hitDone = false; }
            break;
          case 'lunge':
            m.dashT = Math.max(0.01, m.wt); faceToward(m, Math.atan2(m.vy, m.vx), 12, dt);
            if (m.wt < 0.08) Minion.approachVel(m, 0, 0, 9.5, dt);
            if (!m.hitDone && dist < m.r + p.r + 4) {
              m.hitDone = true;
              const dmg = m._counterLunge ? 16 : 13;
              p.takeDamage(Math.round(dmg * m.dmgScale), scene); m.vx *= 0.25; m.vy *= 0.25;
              if (scene.fx) scene.fx.burst(p.x, p.y, 6, ['*', '/', '\\', 'x'], '#ff8a65', 120, 14, 0.3);
            }
            if (m.wt <= 0) { m._counterLunge = false; dropToken(scene, m); m.ws = 'recover'; m.wt = 0.72; m.cd = 1.5 + Math.random() * 1.1; }
            break;
          case 'recover':
            steer(m, a + Math.PI + m.dir * 0.4, m.speed * 0.68, scene, dt, 7.5); faceToward(m, a, 9.5, dt);
            if (m.wt <= 0) { m.ws = 'stalk'; m.dir = Math.random() < 0.5 ? -1 : 1; }
            break;
        }
        if (m.ws !== 'lunge' && dist < m.r + p.r - 6) p.takeDamage(Math.round(4 * m.dmgScale), scene);
      },
      draw(m, r) {
        _draw.call(m, r);
        if (m.ws === 'wind') r.arc(m.x, m.y, m.r + 9, 0, Math.PI * 2, '#ff8a65', 0.6);
      }
    },

    // ---- UOMO DEL BOSCO: corazzato, colpo pesante con onda, doppia risposta da infuriato, aggira ostacoli. ----
    woodman: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'walk'; m.wt = 0; m.wmax = 0.82; m.swing = 0; m.cd = 1.0 + Math.random() * 0.9; m.enr = false; m.fa = a; m.atkKind = 'heavy'; m.comboLeft = 0; m.comboStep = 0; }
        const enr = m.hp < m.maxHp * 0.5;
        if (enr && !m.enr) { m.enr = true; pop(scene, m, 'GRRR!', '#ff5252', 15); if (scene.fx) scene.fx.ring(m.x, m.y, m.r + 36, ['!', '#', '*'], '#ff5252', 0.4, 14); }
        const sp = m.speed * (enr ? 1.16 : 1);
        m.wt -= dt; m.cd -= dt; m.swing = Math.max(0, m.swing - dt);
        if (dist > 540 && m.ws === 'walk') { dropToken(scene, m); goHome(m, scene, dt, 5.2); return; }
        switch (m.ws) {
          case 'walk':
            if (dist > 64) steer(m, flankOf(scene, m, a), sp, scene, dt, 5.2);
            else Minion.approachVel(m, 0, 0, 7.5, dt);
            faceToward(m, a, 5.5, dt);
            if (m.cd <= 0 && dist < 114 && takeToken(scene, m, 'melee')) {
              m.atkKind = (enr && Math.random() < 0.45) ? 'slam' : (Math.random() < 0.35 ? 'combo' : 'heavy');
              m.comboLeft = m.atkKind === 'combo' ? 1 : 0; m.comboStep = 0;
              m.wmax = m.atkKind === 'combo' ? 0.58 : (enr ? 0.64 : 0.84);
              m.ws = 'wind'; m.wt = m.wmax; m.aimAng = a;
              pop(scene, m, m.atkKind === 'slam' ? '!!!' : '!!', m.atkKind === 'slam' ? '#ff7043' : '#ffd54f');
            }
            break;
          case 'wind':
            Minion.approachVel(m, 0, 0, 10, dt); if (m.wt > 0.22) m.aimAng = a; faceToward(m, m.aimAng, 6.0, dt);
            if (m.wt <= 0) {
              const reach = m.atkKind === 'slam' ? 128 : 116;
              const arc = m.atkKind === 'slam' ? 1.35 : 0.95;
              const baseDmg = m.atkKind === 'slam' ? 25 : (m.atkKind === 'combo' ? (m.comboStep === 0 ? 12 : 18) : 18);
              const dmg = Math.round(baseDmg * m.dmgScale);
              if (dist < reach + p.r && Math.abs(U.angDiff(U.ang(m, p), m.aimAng)) < arc) p.takeDamage(dmg, scene);
              scene.shake = Math.max(scene.shake || 0, m.atkKind === 'slam' ? 8 : 6);
              if (scene.fx) {
                const cx = m.x + Math.cos(m.aimAng) * 76, cy = m.y + Math.sin(m.aimAng) * 76;
                scene.fx.burst(cx, cy, m.atkKind === 'slam' ? 18 : 12, ['#', '*', '^', '.'], '#bca27a', 150, 15, 0.42);
                scene.fx.ring(cx, cy, m.atkKind === 'slam' ? 68 : 46, ['*', '#', '.'], '#bca27a', 0.34, 12);
              }
              if (m.comboLeft > 0 && dist < 150) {
                m.comboLeft--; m.comboStep = 1; m.ws = 'wind'; m.wmax = 0.46; m.wt = m.wmax; m.swing = 0.28; m.aimAng = a;
                pop(scene, m, '!', '#ff8a65');
              } else {
                dropToken(scene, m);
                m.ws = 'recover'; m.wt = m.atkKind === 'slam' ? 0.98 : 0.8; m.swing = 0.35; m.cd = (enr ? 1.7 : 2.35) + Math.random() * 0.7;
              }
            }
            break;
          case 'recover':
            Minion.approachVel(m, 0, 0, 8, dt); if (m.wt <= 0) m.ws = 'walk';
            break;
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'woodman'); }
    },

    // ---- ARCIERE: mira predittiva, passo indietro se pressato, alterna colpo singolo, doppio e raffica a tre frecce. ----
    archer: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'move'; m.wt = 0; m.wmax = 0.62; m.cd = 0.9 + Math.random() * 1.1; m.shots = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.flipT = 2 + Math.random() * 1.5; m.backCd = 0; m.fa = a; m.pattern = 'single'; }
        m.wt -= dt; m.cd -= dt; m.backCd = Math.max(0, m.backCd - dt);
        if (dist > 580 && m.ws === 'move') { dropToken(scene, m); goHome(m, scene, dt, 7.5); return; }
        if (m.ws === 'move') {
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 1.8 + Math.random() * 2; }
          if (dist < 130 && m.backCd <= 0) {
            m.ws = 'evade'; m.wt = 0.28; m.backCd = 3.2;
            const esc = a + Math.PI + m.dir * 0.35;
            m.aimAng = a; m.vx = Math.cos(esc) * m.speed * 1.8; m.vy = Math.sin(esc) * m.speed * 1.8; faceToward(m, a, 10, dt);
            pop(scene, m, '←', '#ffe082', 12);
            return;
          }
          const tx = Math.cos(a), ty = Math.sin(a), side = 0.62 * m.dir;
          const fwd = dist < 210 ? -1.05 : dist > 390 ? 0.85 : 0;
          const wantAng = Math.atan2(ty * fwd + tx * side, tx * fwd - ty * side);
          steer(m, wantAng, m.speed, scene, dt, 8.8); faceToward(m, a, 10, dt);
          if (m.cd <= 0 && dist < 445 && dist > 95 && takeToken(scene, m, 'ranged')) {
            m.shots++;
            m.pattern = m.shots % 3 === 0 ? 'volley' : (m.shots % 2 === 0 ? 'double' : 'single');
            m.wmax = m.pattern === 'volley' ? 0.72 : (m.pattern === 'single' ? 0.64 : 0.58);
            m.ws = 'aim'; m.wt = m.wmax; m.aimAng = leadAngle(m, p, 355, 0.32);
          }
        } else if (m.ws === 'evade') {
          Minion.approachVel(m, 0, 0, 6.5, dt); faceToward(m, a, 10, dt);
          if (m.wt <= 0) {
            scene.add(new Arrow(m.x + Math.cos(a) * 16, m.y - 6 + Math.sin(a) * 16, a, 320, Math.round(7 * m.dmgScale), '#ffe082'));
            m.ws = 'move'; m.cd = 1.65;
          }
        } else { // mira
          Minion.approachVel(m, 0, 0, 10, dt);
          if (m.wt > 0.18) m.aimAng = leadAngle(m, p, 355, 0.32);
          faceToward(m, m.aimAng, 11, dt);
          if (m.wt <= 0) {
            if (m.pattern === 'volley') {
              const dmg = Math.round(9 * m.dmgScale);
              for (let k = 0; k < 3; k++) scene.add(new Arrow(m.x + Math.cos(m.aimAng) * 18, m.y - 6 + Math.sin(m.aimAng) * 18, m.aimAng + (k - 1) * 0.15, 345, dmg, '#ffe082'));
            } else if (m.pattern === 'double') {
              const dmg = Math.round(10 * m.dmgScale);
              scene.add(new Arrow(m.x + Math.cos(m.aimAng) * 18, m.y - 6 + Math.sin(m.aimAng) * 18, m.aimAng - 0.04, 365, dmg, '#ffe082'));
              scene.add(new Arrow(m.x + Math.cos(m.aimAng) * 14, m.y - 6 + Math.sin(m.aimAng) * 14, m.aimAng + 0.05, 310, dmg, '#ffe082'));
            } else {
              scene.add(new Arrow(m.x + Math.cos(m.aimAng) * 18, m.y - 6 + Math.sin(m.aimAng) * 18, m.aimAng, 390, Math.round(14 * m.dmgScale), '#fff3b0'));
            }
            dropToken(scene, m);
            m.vx = -Math.cos(m.aimAng) * 78; m.vy = -Math.sin(m.aimAng) * 78;
            m.ws = 'move'; m.cd = 1.95 + Math.random() * 0.8;
          }
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'archer'); }
    },

    // ---- FOLLETTO GUERRIERO: guardia frontale occasionale, scarto laterale e combo a 2 colpi. ----
    warrior: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'walk'; m.wt = 0; m.wmax = 0.56; m.swing = 0; m.cd = 0.8 + Math.random() * 0.9; m.fa = a; m.guarding = false; m.comboLeft = 0; m.comboStep = 0; m.dir = Math.random() < 0.5 ? -1 : 1; }
        m.wt -= dt; m.cd -= dt; m.swing = Math.max(0, m.swing - dt);
        m.guarding = (m.ws === 'walk' && dist < 175 && dist > 62);
        if (dist > 540 && m.ws === 'walk') { m.guarding = false; dropToken(scene, m); goHome(m, scene, dt, 5.6); return; }
        switch (m.ws) {
          case 'walk':
            if (dist > 60) {
              const targetAng = flankOf(scene, m, a) + (dist < 130 ? m.dir * 0.25 : 0);
              steer(m, targetAng, m.speed * (m.guarding ? 0.85 : 1), scene, dt, 5.6);
            } else Minion.approachVel(m, 0, 0, 8, dt);
            faceToward(m, a, 6.0, dt);
            if (m.cd <= 0 && dist < 104 && takeToken(scene, m, 'melee')) {
              m.guarding = false;
              m.comboLeft = Math.random() < 0.42 ? 1 : 0; m.comboStep = 0;
              m.ws = 'wind'; m.wmax = 0.54; m.wt = m.wmax; m.aimAng = a;
              pop(scene, m, '!', '#ffd54f');
            }
            break;
          case 'wind':
            Minion.approachVel(m, 0, 0, 11, dt); if (m.wt > 0.16) m.aimAng = a; faceToward(m, m.aimAng, 6.5, dt);
            if (m.wt <= 0) {
              const reach = 100;
              const dmg = m.comboStep === 1 ? 19 : 13;
              if (dist < reach + p.r && Math.abs(U.angDiff(U.ang(m, p), m.aimAng)) < 0.88) p.takeDamage(Math.round(dmg * m.dmgScale), scene);
              scene.shake = Math.max(scene.shake || 0, m.comboStep === 1 ? 6 : 4);
              if (scene.fx) scene.fx.slashArc(m.x, m.y, m.aimAng, reach, '#cfd8dc', m.comboStep === 1);
              if (m.comboLeft > 0 && dist < 126) {
                m.comboLeft--; m.comboStep = 1; m.ws = 'wind'; m.wmax = 0.38; m.wt = m.wmax; m.swing = 0.22; m.aimAng = a;
                m.vx = Math.cos(a) * 105; m.vy = Math.sin(a) * 105;
              } else {
                dropToken(scene, m);
                m.ws = 'recover'; m.wt = 0.65; m.swing = 0.34; m.cd = 1.5 + Math.random() * 0.7;
              }
            }
            break;
          case 'recover':
            Minion.approachVel(m, 0, 0, 8.5, dt); if (m.wt <= 0) m.ws = 'walk';
            break;
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'warrior'); }
    },

    // ---- DRUIDA CORAZZATO: posizionamento tattico, impulso arcano difensivo se pressato, dardi predittivi e ventaglio. ----
    druid: {
      update(m, dt, scene, p, a, dist) {
        if (!m.ws) { m.ws = 'pace'; m.wt = 0; m.wmax = 0.72; m.cd = 1.0 + Math.random() * 1.0; m.casts = 0; m.dir = Math.random() < 0.5 ? -1 : 1; m.flipT = 2 + Math.random() * 1.5; m.repulseCd = 0; m.fa = a; }
        m.wt -= dt; m.cd -= dt; m.repulseCd = Math.max(0, m.repulseCd - dt);
        if (dist > 580 && m.ws === 'pace') { dropToken(scene, m); goHome(m, scene, dt, 7.2); return; }
        if (m.ws === 'pace') {
          m.flipT -= dt; if (m.flipT <= 0) { m.dir = -m.dir; m.flipT = 2 + Math.random() * 2; }
          if (dist < 115 && m.repulseCd <= 0) {
            m.ws = 'repulse'; m.wmax = m.wt = 0.44; m.repulseCd = 4.6;
            pop(scene, m, '◎', '#b388ff', 15);
            return;
          }
          const tx = Math.cos(a), ty = Math.sin(a), fwd = dist < 175 ? -0.95 : dist > 340 ? 0.85 : 0;
          const wantAng = Math.atan2(ty * fwd + tx * 0.55 * m.dir, tx * fwd - ty * 0.55 * m.dir);
          steer(m, wantAng, m.speed, scene, dt, 7.2); faceToward(m, a, 7.5, dt);
          if (m.cd <= 0 && dist < 420 && takeToken(scene, m, 'ranged')) {
            m.ws = 'cast'; m.wmax = 0.72; m.wt = m.wmax; m.aimAng = leadAngle(m, p, 275, 0.28);
            pop(scene, m, '✦', '#b388ff');
          }
        } else if (m.ws === 'repulse') {
          Minion.approachVel(m, 0, 0, 9, dt);
          if (m.wt <= 0) {
            const rad = 112;
            if (dist < rad + p.r) p.takeDamage(Math.round(11 * m.dmgScale), scene, 'magic');
            if (scene.fx) { scene.fx.ring(m.x, m.y, rad, ['*', '✦', '~'], '#b388ff', 0.36, 16); scene.fx.burst(m.x, m.y, 10, ['+', '*'], '#d1b3ff', 140, 14, 0.35); }
            m.vx = -Math.cos(a) * 130; m.vy = -Math.sin(a) * 130;
            m.ws = 'recover'; m.wt = 0.44; m.cd = 1.65;
          }
        } else if (m.ws === 'cast') {
          Minion.approachVel(m, 0, 0, 9.5, dt); if (m.wt > 0.2) m.aimAng = leadAngle(m, p, 275, 0.28); faceToward(m, m.aimAng, 8.0, dt);
          if (m.wt <= 0) {
            m.casts++; const spread = m.casts % 2 === 0 ? 3 : 2;
            if (spread === 2) {
              const dmg = Math.round(12 * m.dmgScale);
              scene.add(new Projectile(m.x + Math.cos(m.aimAng) * 16, m.y - 10 + Math.sin(m.aimAng) * 16, m.aimAng - 0.12, 285, dmg, 'boss', '#b388ff', 6, 0.35, 'magic'));
              scene.add(new Projectile(m.x + Math.cos(m.aimAng) * 16, m.y - 10 + Math.sin(m.aimAng) * 16, m.aimAng + 0.12, 285, dmg, 'boss', '#b388ff', 6, 0.35, 'magic'));
            } else {
              const dmg = Math.round(9 * m.dmgScale);
              for (let k = 0; k < spread; k++) {
                const ang = m.aimAng + (k - 1) * 0.24;
                scene.add(new Projectile(m.x + Math.cos(ang) * 16, m.y - 10 + Math.sin(ang) * 16, ang, 260, dmg, 'boss', '#b388ff', 6, 0, 'magic'));
              }
            }
            dropToken(scene, m);
            if (scene.fx) scene.fx.burst(m.x, m.y - 18, 8, ['*', '✦', '+'], '#b388ff', 100, 14, 0.35);
            m.ws = 'recover'; m.wt = 0.5; m.cd = 1.95 + Math.random() * 0.8;
          }
        } else {
          Minion.approachVel(m, 0, 0, 8, dt); if (m.wt <= 0) m.ws = 'pace';
        }
        if (dist < m.r + p.r - 6) p.takeDamage(Math.round(5 * m.dmgScale), scene);
      },
      draw(m, r) { drawFolk(r, m, 'druid'); }
    }
  };

  // ---- Disegno delle sagome umane (sprite o fallback procedurale) ---------------------------------------------------------------
  function drawFolk(r, m, kind) {
    if (m.dead) return;
    const g = r.g, t = performance.now() / 1000, wood = kind === 'woodman' || kind === 'warrior', s = wood ? 1.18 : 0.95;
    const face = Math.cos(m.fa) < 0 ? -1 : 1, spd = Math.hypot(m.vx, m.vy), moving = spd > 14;
    const animT = m.animT || t * 5, breathT = m.breathT || t;
    const step = moving ? Math.sin(animT * (wood ? 1.05 : 1.35)) : 0;
    const bob = moving ? Math.abs(step) * 1.9 : Math.sin(breathT * 2.5 + m.homeX) * 0.9;
    const hem = Math.sin(breathT * 3 + m.homeX) * 1.5;
    const breathScale = moving ? 1 : 1 + Math.sin(breathT * 2.4 + m.homeX) * 0.015;
    const fy = m.y + m.r * 0.85, flash = m.hit > 0, c = (col) => flash ? '#ffffff' : col, line = flash ? '#ffffff' : '#0c0f0a';
    const enr = wood && m.enr, eye = enr ? '#ff5252' : wood ? '#ffb74d' : '#ffe08a';
    r.ellipse(m.x, fy, m.r * 0.95, m.r * 0.3, '#000', 0.5);
    if ((kind === 'woodman' || kind === 'warrior') && m.ws === 'wind') {
      const wp = 1 - m.wt / m.wmax, reach = kind === 'warrior' ? 100 : (m.atkKind === 'slam' ? 128 : 116), arc = kind === 'warrior' ? 0.88 : (m.atkKind === 'slam' ? 1.35 : 0.95);
      g.save(); g.translate(m.x, m.y); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, reach, m.aimAng - arc, m.aimAng + arc); g.closePath();
      g.fillStyle = `rgba(255,70,50,${0.08 + 0.26 * wp})`; g.fill(); g.strokeStyle = `rgba(255,140,100,${0.35 + 0.4 * wp})`; g.lineWidth = 1.5; g.stroke(); g.restore();
    }
    if (kind === 'warrior' && m.guarding) {
      g.save(); g.globalAlpha = 0.55; g.strokeStyle = '#cfd8dc'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(m.x, m.y - 6, m.r + 7, m.fa - 0.85, m.fa + 0.85); g.stroke(); g.restore();
    }
    if (kind === 'druid' && (m.ws === 'cast' || m.ws === 'repulse')) {
      const cp = 1 - m.wt / m.wmax;
      if (m.ws === 'repulse') r.arc(m.x, m.y, 112 * cp, 0, Math.PI * 2, '#d1b3ff', 0.45);
      r.circle(m.x, m.y - 28, 8 + cp * 10, '#b388ff', 0.3 + cp * 0.35, 16);
      r.arc(m.x, m.y - 28, 14 + cp * 12, 0, Math.PI * 2, '#d1b3ff', 0.65);
    }
    if (kind === 'archer' && m.ws === 'aim') r.line(m.x, m.y - 8, m.x + Math.cos(m.aimAng) * 380, m.y - 8 + Math.sin(m.aimAng) * 380, '#ffd54f', 1.2, m.wt > 0.18 ? 0.22 : 0.55 + 0.3 * Math.sin(t * 40));
    let sprKey = m.sprite;
    if (m.sprite === 'folletto_arciere') {
      if (m.ws === 'aim') sprKey = 'folletto_arciere_aim0';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'folletto_arciere_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = 'folletto_arciere_d0';
      else sprKey = 'folletto_arciere_s0';
    } else if (m.sprite === 'folletto_guerriero') {
      if (m.ws === 'wind') sprKey = 'folletto_guerriero_atk0';
      else if (m.swing > 0 || m.ws === 'recover') sprKey = 'folletto_guerriero_atk1';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'folletto_guerriero_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = 'folletto_guerriero_d0';
      else sprKey = 'folletto_guerriero_s0';
    } else if (m.sprite === 'druida_corazzato') {
      if (m.ws === 'cast' || m.ws === 'repulse') sprKey = m.wt < m.wmax * 0.5 ? 'druida_corazzato_cast1' : 'druida_corazzato_cast0';
      else if (Math.sin(m.fa) < -0.55) sprKey = 'druida_corazzato_u0';
      else if (Math.sin(m.fa) > 0.55) sprKey = moving && Math.sin(animT * 1.15) > 0 ? 'druida_corazzato_d1' : 'druida_corazzato_d0';
      else sprKey = moving && Math.sin(animT * 1.15) > 0 ? 'druida_corazzato_s1' : 'druida_corazzato_s0';
    }
    const sprite = (sprKey && Assets.img(sprKey)) || (m.sprite && Assets.img(m.sprite));
    if (sprite) {
      const h = (kind === 'druid' ? 76 : kind === 'warrior' ? 68 : 62) * breathScale;
      const deathU = m.dying ? U.clamp((m.dyT || 0) / 0.45, 0, 1) : 0;
      const y = fy - bob + deathU * 10;
      const lean = m.dying ? deathU * 0.35 * face : (flash ? -face * 0.09 : (moving ? U.clamp(m.vx / 180, -1, 1) * 0.055 : 0));
      const alpha = m.dying ? Math.max(0, 1 - deathU) : 1;
      if (flash && !m.dying && 'filter' in g) { g.save(); g.filter = 'brightness(2.25) saturate(0.45)'; }
      r.spriteFit(sprite, m.x, y, h, { flipX: face < 0, alpha, rot: lean });
      if (flash && !m.dying && 'filter' in g) g.restore();
      if (!m.dying) {
        if (m.hp < m.maxHp) r.bar(m.x - 20, y - h - 8, 40, 4, m.hp / m.maxHp, kind === 'druid' ? '#b388ff' : wood ? '#bca27a' : '#a5d6a7');
        r.text(`Lv.${m.lv}`, m.x, y - h - 14, { size: 9, align: 'center', color: '#ffd54f', alpha: 0.85 });
      }
      if (wood && !m.dying && m.hit > 0 && m.armor) r.circle(m.x, fy - 24 * s, m.r * 0.9, '#cfd8dc', 0.18);
      return;
    }
    g.save(); g.translate(m.x, fy - bob); g.scale(face * s, s); g.lineWidth = 1.3; g.strokeStyle = line; g.lineJoin = 'round';
    if (wood) {
      g.fillStyle = c('#2a2118'); g.fillRect(-8 + step * 3, -13, 7, 13); g.fillRect(1 - step * 3, -13, 7, 13);
      g.fillStyle = c('#1a140e'); g.fillRect(-9 + step * 3, -4, 9, 4); g.fillRect(0 - step * 3, -4, 9, 4);
      g.fillStyle = c('#34402c'); g.beginPath(); g.moveTo(-13, -14); g.lineTo(-17, -36); g.lineTo(-6, -44); g.lineTo(6, -44); g.lineTo(17, -36); g.lineTo(13, -14);
      g.lineTo(6, -8 + hem); g.lineTo(0, -12); g.lineTo(-6, -8 + hem); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = c('#6a5638'); g.beginPath(); g.ellipse(-16, -38, 8, 6, -0.3, 0, 6.283); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(16, -38, 8, 6, 0.3, 0, 6.283); g.fill(); g.stroke();
      g.fillRect(-9, -38, 18, 16); g.strokeRect(-9, -38, 18, 16);
      g.strokeStyle = c('#3d2f1e'); g.beginPath(); g.moveTo(-3, -38); g.lineTo(-3, -22); g.moveTo(3, -38); g.lineTo(3, -22); g.stroke(); g.strokeStyle = line;
      g.fillStyle = c('#5c8a3e'); g.beginPath(); g.ellipse(-18, -42, 3.2, 2, 0, 0, 6.283); g.ellipse(14, -41, 3.2, 2, 0, 0, 6.283); g.fill();
      g.fillStyle = c('#273020'); g.beginPath(); g.moveTo(-9, -42); g.lineTo(-7, -56); g.lineTo(0, -62); g.lineTo(7, -56); g.lineTo(9, -42); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = c('#8d7b5a'); g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -58); g.lineTo(-12, -68); g.moveTo(6, -58); g.lineTo(12, -68); g.stroke(); g.lineWidth = 1.3; g.strokeStyle = line;
      g.fillStyle = c('#0a0c08'); g.beginPath(); g.ellipse(0, -50, 5.5, 6.5, 0, 0, 6.283); g.fill();
      g.fillStyle = eye; g.shadowColor = eye; g.shadowBlur = enr ? 9 : 5; g.fillRect(-4, -52, 2.5, 2); g.fillRect(1.5, -52, 2.5, 2); g.shadowBlur = 0;
      const wp = m.ws === 'wind' ? 1 - m.wt / m.wmax : 0, sw = m.swing > 0 ? m.swing / 0.35 : 0, ang = m.ws === 'wind' ? 0.5 - wp * 1.9 : 0.5 + 1.2 * sw;
      g.save(); g.translate(15, -28); g.rotate(ang);
      g.strokeStyle = c('#6d4c2f'); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -36); g.stroke();
      g.fillStyle = c('#5d4037'); g.strokeStyle = line; g.lineWidth = 1.3; g.beginPath(); g.ellipse(0, -42, 8, 11, 0, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = c('#aab0b4'); for (const [sx, sy] of [[-4, -46], [4, -44], [0, -38], [-3, -52]]) { g.beginPath(); g.arc(sx, sy, 1.4, 0, 6.283); g.fill(); }
      g.restore();
    } else {
      g.fillStyle = c('#262018'); g.fillRect(-5 + step * 2.5, -12, 4.5, 12); g.fillRect(0.5 - step * 2.5, -12, 4.5, 12);
      g.fillStyle = c('#5d4630'); g.beginPath(); g.moveTo(-12, -40); g.lineTo(-7, -42); g.lineTo(-3, -24); g.lineTo(-9, -22); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = c('#cfd8c0'); g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(-10 + k * 2.2, -41); g.lineTo(-12 + k * 2.6, -48); } g.stroke(); g.strokeStyle = line; g.lineWidth = 1.3;
      g.fillStyle = c('#27382e'); g.beginPath(); g.moveTo(-9, -38); g.lineTo(9, -38); g.lineTo(13, -8 + hem); g.lineTo(6, -5); g.lineTo(0, -9); g.lineTo(-6, -5); g.lineTo(-13, -8 + hem); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = c('#3b2d1e'); g.fillRect(-9, -24, 18, 3);
      g.fillStyle = c('#1d2a22'); g.beginPath(); g.moveTo(-8, -36); g.lineTo(-6, -50); g.lineTo(0, -56); g.lineTo(6, -50); g.lineTo(8, -36); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = c('#08100c'); g.beginPath(); g.ellipse(0, -45, 4.8, 5.5, 0, 0, 6.283); g.fill();
      g.fillStyle = eye; g.shadowColor = eye; g.shadowBlur = 5; g.fillRect(-3.5, -47, 2.2, 1.8); g.fillRect(1.3, -47, 2.2, 1.8); g.shadowBlur = 0;
    }
    g.restore();
    if (!wood) {
      const A = m.ws === 'aim' ? m.aimAng : m.fa, hx = m.x + Math.cos(A) * 9, hy = fy - 24 * s - bob + Math.sin(A) * 6;
      g.save(); g.translate(hx, hy); g.rotate(A); g.lineCap = 'round';
      g.strokeStyle = flash ? '#fff' : '#8d6e4a'; g.lineWidth = 2.6; g.beginPath(); g.arc(-7, 0, 15, -1.1, 1.1); g.stroke();
      const pull = m.ws === 'aim' ? Math.min(1, 1 - m.wt / m.wmax + 0.15) : 0, ex = -7 + 15 * Math.cos(1.1), ey = 15 * Math.sin(1.1);
      g.strokeStyle = 'rgba(235,235,215,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex, -ey); g.lineTo(ex - pull * 11, 0); g.lineTo(ex, ey); g.stroke();
      if (m.ws === 'aim') {
        const bx = ex - pull * 11; g.strokeStyle = '#d9c8a0'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + 26, 0); g.stroke();
        g.fillStyle = m.color; g.shadowColor = m.color; g.shadowBlur = 6; g.beginPath(); g.moveTo(bx + 32, 0); g.lineTo(bx + 25, -2.8); g.lineTo(bx + 25, 2.8); g.closePath(); g.fill();
      }
      g.restore();
    }
    const top = fy - 70 * s;
    if (m.hp < m.maxHp) r.bar(m.x - 20, top - 8, 40, 4, m.hp / m.maxHp, wood ? '#bca27a' : '#a5d6a7');
    r.text(`Lv.${m.lv}`, m.x, top - 14, { size: 9, align: 'center', color: '#ffd54f', alpha: 0.85 });
    if (wood && m.hit > 0 && m.armor) r.circle(m.x, fy - 24 * s, m.r * 0.9, '#cfd8dc', 0.18);
  }

  // ---- Innesto su Minion ---------------------------------------------------------------------------------------------------------
  Minion.prototype.update = function (dt, scene) {
    const f = FOE[this.style]; if (!f) return _update.call(this, dt, scene);
    if (this.dead) return;
    if (this.dying) { this.dyT = (this.dyT || 0) + dt; if (this.dyT >= 0.45) this.dead = true; return; }
    this.hit = Math.max(0, this.hit - dt); this.cd -= dt;
    const p = scene.player, a = U.ang(this, p), dist = U.dist(this, p);
    if (!this.updateAwareness(dt, scene, dist)) {
      dropToken(scene, this); this.guarding = false;
      this.moveHome(dt);
      move(this, dt, scene);
      const sp = Math.hypot(this.vx, this.vy);
      this.moveSp = sp; this.breathT = (this.breathT || 0) + dt;
      this.animT = (this.animT || 0) + dt * (sp > 8 ? Math.max(0.45, sp / Math.max(40, this.speed)) * 6.5 : 1.3);
      return;
    }
    f.update(this, dt, scene, p, a, dist);
    move(this, dt, scene);
    const sp = Math.hypot(this.vx, this.vy);
    this.moveSp = sp; this.breathT = (this.breathT || 0) + dt;
    this.animT = (this.animT || 0) + dt * (sp > 8 ? Math.max(0.45, sp / Math.max(40, this.speed)) * (this.style === 'wolf' ? 8.2 : 5.8) : 1.3);
    if (this.fa == null) this.fa = a;
  };
  Minion.prototype.draw = function (r) { const f = FOE[this.style]; if (!f) return _draw.call(this, r); if (this.dead) return; f.draw(this, r); if (!this.dying) this.drawAwareness(r); };
  Minion.prototype.takeDamage = function (d, scene, type = 'physical') {
    if (this.dying) return 0;
    const p = scene && scene.player;
    let reduction = Math.max(type === 'physical' ? this.armor : 0, this.resistances[type] || 0);
    // Guardia frontale del guerriero: colpi frontali ridotti, fiancheggiamento o recupero premiati
    if (this.guarding && p && type === 'physical') {
      const fromAng = U.ang(this, p);
      if (Math.abs(U.angDiff(fromAng, this.fa || 0)) < 1.1) {
        reduction = Math.min(0.75, reduction + 0.3);
        if (scene.fx) {
          scene.fx.burst(this.x, this.y - 6, 5, ['*', '+'], '#e8ecf2', 110, 13, 0.22);
          scene.fx.popup(this.x, this.y - this.r - 22, 'PARATO', '#cfd8dc', 11);
        }
      }
    }
    if (reduction > 0) {
      d = Math.max(1, Math.round(d * (1 - reduction)));
      if (scene.fx && Math.random() < 0.6) scene.fx.burst(this.x, this.y - 6, 4, ['+', '*', '#'], '#cfd8dc', 80, 12, 0.2);
    }
    const res = _td.call(this, d, scene);
    if (this.dead) {
      dropToken(scene, this);
      if (FOE[this.style] && this.sprite) {
        this.dead = false; this.dying = true; this.dyT = 0; this.vx = this.vy = 0; this.ws = null; this.guarding = false;
      }
    }
    return res;
  };
  Minion.prototype.wolfPose = function (t) {
    if (this.ws === 'wind') return { key: 'lupo_lunge0', flip: Math.cos(this.fa) < 0, sc: 1 };
    return _wp.call(this, t);
  };
})();
