// Vista 3D in Terza Persona: camera dietro all'eroe, luci dinamiche con ombre,
// animazioni articolate, mondo interconnesso, falò, forzieri, scorciatoie e boss.
const W3 = (x, y, h = 0) => new THREE.Vector3((x - 480) / 30, h, (y - 270) / 30);

class View3D {
  constructor(game, gl) {
    this.game = game; this.gl = gl; this.wrap = document.getElementById('wrap'); this.t = 0; this.owner = null;
    this.rd = new THREE.WebGLRenderer({ canvas: gl, antialias: true });
    this.rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.rd.shadowMap.enabled = true; this.rd.shadowMap.type = THREE.PCFSoftShadowMap;
    this.cam = new THREE.PerspectiveCamera(56, 16 / 9, .1, 140);
    this.sc = new THREE.Scene();
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.ct = new THREE.Vector3(); this.camPos = new THREE.Vector3(14, 5, 20);
    this.pm = new Map(); this.em = new Map(); this.cm = new Map(); this.wm = new Map(); this.ci = new Map(); this.mats = {}; this.grassMats = new Map();

    // Illuminazione ambientale Dark Fantasy dinamica
    this.hemi = new THREE.HemisphereLight(0x5b4b8a, 0x120b1c, 0.75);
    this.sc.add(this.hemi);
    this.dirLight = new THREE.DirectionalLight(0xcfd8ff, 0.85);
    this.dirLight.position.set(14, 24, 16);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2; this.dirLight.shadow.camera.far = 70;
    const dCam = 24;
    Object.assign(this.dirLight.shadow.camera, { left: -dCam, right: dCam, top: dCam, bottom: -dCam });
    this.sc.add(this.dirLight); this.sc.add(this.dirLight.target);

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.wrap);
    }
    this.resize();
  }

  resize() {
    const w = this.wrap.clientWidth || 960, h = this.wrap.clientHeight || 540;
    this.rd.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  aim(input) {
    if (input.touchMode) { input.aim = null; return; }
    const p = this.owner && this.owner.player;
    this.ray.setFromCamera({ x: input.mouse.x / U.W * 2 - 1, y: -(input.mouse.y / U.H * 2 - 1) }, this.cam);
    const hit = new THREE.Vector3();
    if (this.ray.ray.intersectPlane(this.plane, hit) && hit.distanceTo(this.cam.position) < 90) {
      input.aim = { x: hit.x * 30 + 480, y: hit.z * 30 + 270 };
    } else if (p) {
      const P = W3(p.x, p.y);
      const d = this.ray.ray.direction;
      input.aim = { x: (P.x + d.x * 16) * 30 + 480, y: (P.z + d.z * 16) * 30 + 270 };
    } else {
      input.aim = null;
    }
  }

  project(x, y) {
    const v = W3(x, y, 0.2).project(this.cam);
    return { x: (v.x + 1) / 2 * U.W, y: (1 - v.y) / 2 * U.H };
  }

  floorTex(a, b) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 32, y * 32, 32, 32); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 5);
    t.magFilter = THREE.NearestFilter; return t;
  }

  mesh(G, geo, mat, x, y, z, shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    G.add(m); return m;
  }

  build(scene) {
    if (this.group) { this.sc.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    this.pm.clear(); this.em.clear(); this.cm.clear(); this.wm.clear(); this.ci.clear();
    this.crystal = null; this.bfFlame = null; this.bfLight = null; this.exitRings = []; this.torchLights = [];
    this.grassPatches = []; this.grassTime = 0;
    this.owner = scene; const G = this.group = new THREE.Group(); this.sc.add(G);

    const Z = scene.Z || { w: 960, h: 540 }, B_info = AsciiFX.BIOMES[scene.biomeKey || 'hub'] || AsciiFX.BIOMES.hub;
    const col = scene.boss ? scene.boss.color : B_info.glyphColor;
    const bg = new THREE.Color(U.mix(col, '#05020d', 0.88));
    this.sc.background = bg; this.sc.fog = new THREE.FogExp2(bg, 0.022);
    this.hemi.color.set(U.mix(col, '#9080c8', 0.5));

    // Pavimento della grande regione
    const fw = Z.w / 30, fh = Z.h / 30, fc = W3(Z.w / 2, Z.h / 2);
    // Zone con illustrazione (hub): l'immagine diventa il pavimento, alla stessa scala del 2D
    const artImg = Z.art ? Assets.img('bg_' + scene.zoneId) : null;
    let floorMat;
    if (artImg) {
      const at = new THREE.CanvasTexture(artImg);
      if (THREE.SRGBColorSpace) at.colorSpace = THREE.SRGBColorSpace;
      at.anisotropy = 4;
      floorMat = new THREE.MeshBasicMaterial({ map: at, color: 0xd8d8e0 });
    } else floorMat = new THREE.MeshStandardMaterial({ map: this.floorTex(B_info.floorA, B_info.floorB), roughness: 0.9 });
    const fl = this.mesh(G, new THREE.PlaneGeometry(fw, fh), floorMat, fc.x, 0, fc.z, false);
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    const outer = this.mesh(G, new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: bg }), fc.x, -.04, fc.z, false);
    outer.rotation.x = -Math.PI / 2;

    // Stelle nel cielo Dark Fantasy (visibili in 3a persona)
    const starGeo = new THREE.BufferGeometry(), verts = [];
    for (let k = 0; k < 220; k++) {
      const a = Math.random() * Math.PI * 2, d = 35 + Math.random() * 55;
      verts.push(fc.x + Math.cos(a) * d, 8 + Math.random() * 24, fc.z + Math.sin(a) * d);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    G.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: B_info.accent, size: 0.28, transparent: true, opacity: 0.7 })));

    // Muri, lava e acquitrini
    const wallMat = Models3D.mat(U.mix(col, '#111018', .65), { roughness: .85 });
    const lavaMat = Models3D.mat('#b71c1c', { emissive: '#ff3d00', emissiveIntensity: 0.85 });
    const waterMat = Models3D.mat('#102636', { roughness: .15, metalness: .3 });
    for (const w of (scene.walls || [])) {
      if (w.hidden) continue; // muro solo-collisione (la grafica è nell'illustrazione)
      const wc = W3(w.x + w.w / 2, w.y + w.h / 2), ww = w.w / 30, wh = w.h / 30;
      if (w.lava) this.mesh(G, new THREE.BoxGeometry(ww, .18, wh), lavaMat, wc.x, .05, wc.z, false);
      else if (w.water) this.mesh(G, new THREE.BoxGeometry(ww, .14, wh), waterMat, wc.x, .04, wc.z, false);
      else this.mesh(G, new THREE.BoxGeometry(ww, 2.2, wh), wallMat, wc.x, 1.1, wc.z);
    }

    if (scene.props) this.buildProps(G, scene.props, col);
    if (scene.Z.grass && window.EnvFX) this.buildMeadows(G, scene);
    for (const L of (Z.lights || [])) { // torce dell'illustrazione
      const T = W3(L.x, L.y + 14);
      this.mesh(G, new THREE.OctahedronGeometry(.16), Models3D.mat('#ff7043', { emissive: '#ff5722', emissiveIntensity: 1.6 }), T.x, 1.0, T.z, false);
      const tl = new THREE.PointLight(0xff8a3d, 1.0, 9); tl.position.set(T.x, 1.3, T.z); G.add(tl); this.torchLights.push(tl);
    }
    if (scene.shrine) {
      const sh = W3(scene.shrine.x, scene.shrine.y);
      this.mesh(G, new THREE.CylinderGeometry(1.0, 1.2, .3, 12), Models3D.mat('#333344'), sh.x, .15, sh.z);
      this.crystalMat = new THREE.MeshStandardMaterial({ emissiveIntensity: 1.2, flatShading: true });
      this.crystal = this.mesh(G, new THREE.OctahedronGeometry(.7), this.crystalMat, sh.x, 1.7, sh.z); this.crystal.scale.y = 1.5;
      this.crystalL = new THREE.PointLight(0xffffff, 1.4, 12); this.crystal.add(this.crystalL);
    }
    if (scene.checkpointObj && !scene.checkpointObj.isMonument) {
      const cp = W3(scene.checkpointObj.x, scene.checkpointObj.y);
      const cpImg = Assets.img('checkpoint');
      if (cpImg) {
        const ct = new THREE.CanvasTexture(cpImg);
        if (THREE.SRGBColorSpace) ct.colorSpace = THREE.SRGBColorSpace;
        const sm = new THREE.SpriteMaterial({ map: ct, transparent: true });
        const sp = new THREE.Sprite(sm);
        sp.scale.set(3.2, 4.27, 1);
        sp.position.set(cp.x, 2.0, cp.z);
        G.add(sp);
      }
      const lit = window.Checkpoints && Checkpoints.isActivated(scene.game, scene.checkpointObj.id);
      const cl = new THREE.PointLight(0xffb74d, lit ? 1.5 : 0.4, lit ? 11 : 5);
      cl.position.set(cp.x, 1.9, cp.z);
      G.add(cl);
    }
    if (scene.bonfire) {
      const bf = W3(scene.bonfire.x, scene.bonfire.y);
      this.mesh(G, new THREE.CylinderGeometry(.75, .95, .25, 10), Models3D.mat('#2a2420'), bf.x, .12, bf.z);
      this.mesh(G, new THREE.BoxGeometry(.08, 1.25, .08), Models3D.mat('#cfd8dc', { metalness: .7 }), bf.x, .7, bf.z).rotation.z = .15;
      this.bfFlame = this.mesh(G, new THREE.OctahedronGeometry(.35), Models3D.mat('#ff9800', { emissive: '#ff5722', emissiveIntensity: 1.8 }), bf.x, .65, bf.z, false);
      this.bfLight = new THREE.PointLight('#ff9800', 1.8, 14); this.bfLight.position.set(bf.x, 1.5, bf.z); G.add(this.bfLight);
    }
    for (const c of (scene.chests || [])) {
      const C = W3(c.x, c.y);
      const m = this.mesh(G, new THREE.BoxGeometry(.9, .6, .6), Models3D.mat('#6d4c2f', { emissive: '#ffd54f', emissiveIntensity: .2 }), C.x, .3, C.z);
      this.cm.set(c.id, m);
    }
    for (const ex of (scene.exits || [])) {
      const E = W3(ex.x, ex.y);
      const r1 = this.mesh(G, new THREE.TorusGeometry(.85, .08, 8, 24), new THREE.MeshBasicMaterial({ color: col }), E.x, 1.5, E.z, false);
      this.mesh(G, new THREE.CircleGeometry(.82, 20), new THREE.MeshBasicMaterial({ color: 0x0b0518, transparent: true, opacity: .82, side: THREE.DoubleSide }), E.x, 1.5, E.z, false);
      this.exitRings.push({ ex, m: r1 });
    }

    // Giocatore articolato
    const p = scene.player;
    const pv = this.pv = { g: Models3D.player(p.cfg) }; G.add(pv.g);
    pv.orb = this.mesh(G, new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshStandardMaterial({ emissiveIntensity: 1.5 }), 0, 1.4, 0, false);
    pv.orbL = new THREE.PointLight(0xffffff, 1.2, 10); pv.orb.add(pv.orbL);
    pv.slash = new THREE.Group(); G.add(pv.slash);
    pv.slashM = this.mesh(pv.slash, new THREE.RingGeometry(1.9, 2.7, 24, 1, -1.2, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }), 0, .5, 0, false);
    pv.slashM.rotation.x = -Math.PI / 2;

    const P = W3(p.x, p.y);
    this.camPos.set(P.x, 4.6, P.z + 8.6);
    this.ct.set(P.x, 1.3, P.z - 3.0);
    this.bv = null;
  }

  buildProps(G, props, col) {
    const dark = Models3D.mat('#262233'), stone = Models3D.mat('#3d3d52'), fire = Models3D.mat('#ff7043', { emissive: '#ff5722', emissiveIntensity: 1.5 });
    const crys = Models3D.mat(col, { emissive: col, emissiveIntensity: .6, flatShading: true });
    let torchCount = 0;
    for (const pr of props) {
      const P = W3(pr.x, pr.y);
      if (pr.t === 'deadTree' || pr.t === 'willow') {
        this.mesh(G, new THREE.CylinderGeometry(.18, .32, 2.4, 6), dark, P.x, 1.2, P.z);
        this.mesh(G, new THREE.ConeGeometry(1.0, 1.6, 6), Models3D.mat(U.mix(col, '#111111', .65)), P.x, 2.4, P.z);
      } else if (pr.t === 'pillar') {
        this.mesh(G, new THREE.CylinderGeometry(.38, .45, 3.0, 8), stone, P.x, 1.5, P.z);
      } else if (pr.t === 'crystal') {
        this.mesh(G, new THREE.OctahedronGeometry(.6), crys, P.x, 1.1, P.z).scale.y = 2.0;
      } else if (pr.t === 'brazier') {
        this.mesh(G, new THREE.CylinderGeometry(.28, .2, .9, 6), dark, P.x, .45, P.z);
        this.mesh(G, new THREE.OctahedronGeometry(.26), fire, P.x, 1.05, P.z, false);
        if (torchCount < 4) {
          const tl = new THREE.PointLight('#ff7043', 1.1, 10); tl.position.set(P.x, 1.4, P.z); G.add(tl);
          this.torchLights.push(tl); torchCount++;
        }
      } else if (pr.t === 'loreStone') {
        this.mesh(G, new THREE.BoxGeometry(.7, 1.6, .42), Models3D.mat('#4a3c6e', { emissive: '#ffd54f', emissiveIntensity: .4 }), P.x, .8, P.z);
      } else if (pr.t === 'tomb') {
        this.mesh(G, new THREE.BoxGeometry(.55, 1.0, .25), stone, P.x, .5, P.z);
      } else if (pr.t === 'corpse') {
        const cloth = Models3D.mat('#29242a'), bone = Models3D.mat('#625a59');
        this.mesh(G, new THREE.BoxGeometry(.72, .24, .32), cloth, P.x, .14, P.z).rotation.y = -0.28;
        this.mesh(G, new THREE.SphereGeometry(.14, 8, 6), bone, P.x + .33, .2, P.z - .1, false);
      }
    }
  }

  buildMeadows(G, scene) {
    const seed = EnvFX._seed(9487 + scene.Z.w + scene.Z.id.length * 71);
    const colors = ['#435c38', '#536c3d', '#697b45', '#394f35'];
    for (const patch of scene.Z.grass) {
      const vertices = [];
      let grown = 0, tries = 0;
      while (grown < 44 && tries < 260) {
        tries++;
        const x = patch.x0 + seed() * (patch.x1 - patch.x0), y = patch.y0 + seed() * (patch.y1 - patch.y0);
        if (!EnvFX._pip(x, y, patch.poly) || (scene.blockedAt && scene.blockedAt(x, y, 0))) continue;
        const P = W3(x, y);
        for (let k = 0; k < 3; k++) {
          const a = seed() * Math.PI * 2, width = 0.035 + seed() * 0.025;
          const height = 0.18 + seed() * 0.22, lean = (seed() - 0.5) * 0.16;
          const dx = Math.cos(a), dz = Math.sin(a);
          vertices.push(
            P.x - dx * width, 0.025, P.z - dz * width,
            P.x + dx * width, 0.025, P.z + dz * width,
            P.x + dx * lean, height, P.z + dz * lean
          );
        }
        grown++;
      }
      if (!vertices.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geo.computeVertexNormals();
      const color = colors[Math.floor(seed() * colors.length)];
      let mat = this.grassMats.get(color);
      if (!mat) {
        mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false });
        this.grassMats.set(color, mat);
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.y = 0; mesh.visible = false; G.add(mesh);
      this.grassPatches.push({ mesh, delay: seed() * 0.55 });
    }
  }

  updateMeadows(scene, dt) {
    const awake = !!(scene.game.crystalAwake || (scene.awaken && scene.awaken.ign));
    if (!awake) {
      this.grassTime = 0;
      for (const patch of this.grassPatches) { patch.mesh.scale.y = 0; patch.mesh.visible = false; }
      return;
    }
    this.grassTime += dt;
    for (const patch of this.grassPatches) {
      const u = Math.max(0, Math.min(1, (this.grassTime - patch.delay) / 2.4));
      patch.mesh.visible = u > 0.01;
      patch.mesh.scale.y = u * (2 - u);
    }
  }

  pmat(c) { return this.mats[c] || (this.mats[c] = new THREE.MeshBasicMaterial({ color: c })); }

  sync(scene, dt) {
    const p = scene.player, soul = this.game.soul, t = this.t += dt, P = W3(p.x, p.y), pv = this.pv;
    this.updateMeadows(scene, dt);
    const ud = pv.g.userData;

    // Animazioni camminata, salto, scatto e attacco del giocatore in 3D
    const walkBob = p.moving ? Math.abs(Math.sin(p.walkT * 1.5)) * 0.1 : Math.sin(t * 2.5) * 0.03;
    pv.g.position.set(P.x, walkBob, P.z);
    pv.g.rotation.y = Math.PI / 2 - p.face;
    pv.g.visible = !(p.iframes > 0 && Math.floor(p.iframes * 20) % 2);

    if (ud && ud.legL) {
      const sw = p.moving ? Math.sin(p.walkT * 1.5) * 0.72 : 0;
      ud.legL.rotation.x = sw; ud.legR.rotation.x = -sw;
      ud.armL.rotation.x = -sw * 0.7;
      ud.cape.rotation.x = (p.dash > 0 ? 0.85 : (p.moving ? 0.35 + Math.sin(p.walkT * 2) * 0.12 : 0.1 + Math.sin(t * 2) * 0.05));
      ud.bodyPivot.rotation.x = p.dash > 0 ? 0.42 : 0;
      if (p.slashT > 0) {
        const dur = p.combo === 0 ? 0.24 : 0.16, pr = 1 - p.slashT / dur;
        ud.armR.rotation.x = -1.2;
        ud.armR.rotation.y = p.combo === 0 ? (-Math.PI + pr * Math.PI * 2.2) : ((-1.2 + pr * 2.4) * p.slashDir);
        ud.swordPivot.rotation.y = ud.armR.rotation.y * 0.5;
        ud.blade.material.emissive.set(p.combo === 0 ? '#ffd54f' : soul.glow);
        ud.blade.material.emissiveIntensity = 1.2;
      } else {
        ud.armR.rotation.x = sw * 0.5; ud.armR.rotation.y = 0; ud.swordPivot.rotation.y = 0;
        ud.blade.material.emissiveIntensity = 0.25;
      }
    }

    // Modello 3D articolato del giocatore (senza billboard 2D)
    if (pv.bb) pv.bb.hide();

    pv.orb.position.set(P.x + Math.cos(t * 3), 1.45 + Math.sin(t * 2) * .15, P.z + Math.sin(t * 3) * .47);
    pv.orb.material.color.set(soul.color); pv.orb.material.emissive.set(soul.glow); pv.orbL.color.set(soul.glow);
    if (pv.weaponKey !== p.weaponKey) {
      pv.weaponKey = p.weaponKey;
      const light = p.weaponKey === 'lama_pellegrino';
      pv.g.userData.blade.scale.set(light ? 0.78 : 1.4, 1, light ? 0.78 : 1.18);
    }
    pv.slash.position.set(P.x, 0, P.z); pv.slash.rotation.y = -p.face; pv.slash.visible = p.slashT > 0; pv.slashM.material.opacity = p.slashT / .22;

    // Boss spawn dinamico con modello 3D dedicato
    const b = scene.boss;
    if (b && !this.bv) {
      const bv = this.bv = { g: Models3D.boss(b) }; this.group.add(bv.g); bv.body = bv.g.userData.body;
      bv.ring = this.mesh(this.group, new THREE.RingGeometry(b.r / 30, b.r / 30 + .25, 32), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: .5, side: THREE.DoubleSide }), 0, .03, 0, false);
      bv.ring.rotation.x = -Math.PI / 2;
    }
    if (b && this.bv) {
      const bv = this.bv, B = W3(b.x, b.y), m = bv.body ? bv.body.material : null;
      bv.g.visible = !b.fade;
      bv.g.position.set(B.x, b.dead ? 0 : Math.sin(t * 2.4) * .14, B.z);
      bv.g.rotation.y = Math.PI / 2 - U.ang(b, p) + (b.dead ? t * 8 : 0);
      bv.g.rotation.z = Math.hypot(b.vx, b.vy) > 80 ? Math.sin(t * 10) * 0.12 : 0;
      if (bv.g.userData.halo) { bv.g.userData.halo.rotation.x = Math.PI / 2; bv.g.userData.halo.rotation.z = t * 2; }
      bv.ring.position.set(B.x, .03, B.z);
      if (b.dead) bv.g.scale.setScalar(Math.max(0, bv.g.scale.x - dt * 1.2));
      if (m) {
        m.opacity = b.fade ? .3 : 1;
        if (b.hit > 0) { m.emissive.set('#ffffff'); m.emissiveIntensity = 1.2; }
        else if (b.winding) { m.emissive.set('#ff0000'); m.emissiveIntensity = .6 + Math.sin(t * 30) * .35; }
        else { m.emissive.set(b.color); m.emissiveIntensity = .25; }
      }
    }

    if (this.crystal) {
      const anim = scene.crystalAnimT > 0;
      this.crystal.rotation.y += dt * (anim ? 8 : 1);
      this.crystal.position.y = 1.7 + Math.sin(t * (anim ? 10 : 2)) * (anim ? .35 : .15);
      this.crystal.scale.set(anim ? 1.35 : 1, anim ? 1.9 : 1.5, anim ? 1.35 : 1);
      this.crystalMat.color.set(soul.color); this.crystalMat.emissive.set(anim ? '#ffffff' : soul.glow);
      this.crystalL.color.set(soul.glow); this.crystalL.intensity = anim ? 3.5 : 1.4;
    }
    if (this.bfFlame && this.bfLight) {
      const lit = scene.bonfireLit;
      this.bfFlame.visible = lit; this.bfLight.intensity = lit ? (1.6 + Math.sin(t * 12) * 0.35) : 0;
      if (lit) { this.bfFlame.rotation.y += dt * 3; this.bfFlame.scale.setScalar(0.9 + Math.sin(t * 14) * 0.15); }
    }
    for (const tl of this.torchLights) tl.intensity = 1.0 + Math.sin(t * 11 + tl.position.x) * 0.25;
    for (const [cid, m] of this.cm) if (this.game.relics.has(cid)) { m.scale.y = 0.45; m.material.emissiveIntensity = 0; }
    for (const er of this.exitRings) {
      const open = scene.exitUnlocked ? scene.exitUnlocked(er.ex) : true;
      er.m.rotation.z = t * (open ? 1.8 : 0.2);
      er.m.material.color.set(open ? '#ffd54f' : '#ff5252');
    }

    // Nemici comuni (Minion 3D)
    const alive = new Set();
    for (const e of (scene.enemies || [])) {
      if (e.dead) continue;
      let m = this.em.get(e);
      if (!m) {
        m = e.sprite === 'lupo' ? Models3D.wolf(e) : Models3D.minion(e);
        this.group.add(m); this.em.set(e, m);
      }
      const E = W3(e.x, e.y); m.position.set(E.x, e.sprite === 'lupo' ? 0 : Math.sin(t * 4 + e.x) * .1, E.z);
      m.rotation.y = Math.PI / 2 - (e.fa || 0);
      const bm = m.userData?.body?.material;
      if (bm) bm.emissive.set(e.hit > 0 ? '#ffffff' : e.color);
      alive.add(e);
    }
    for (const [e, m] of this.em) if (!alive.has(e)) { this.group.remove(m); this.em.delete(e); }
    for (const [e, w] of this.wm) if (!alive.has(e)) { w.remove(); this.wm.delete(e); }
    // oggetti nei forzieri (icona fluttuante finché non si apre)
    for (const c of (scene.chests || [])) {
      if (!c.item || !ITEMS[c.item]) continue;
      let ib = this.ci.get(c.id); if (!ib) { ib = new BB(this.group); this.ci.set(c.id, ib); }
      if (this.game.relics.has(c.id)) ib.hide(); else { const C = W3(c.x, c.y); ib.fit(ITEMS[c.item].icon, 1.1, 1.1, C.x, 0.9 + Math.sin(t * 2.4) * .1, C.z, this.cam); }
    }

    // Proiettili
    const seen = new Set();
    for (const q of scene.projectiles) {
      let m = this.pm.get(q);
      if (!m) {
        m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), this.pmat(q.color)); const s = q.r / 30 * 1.4; m.scale.setScalar(s);
        const h = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: q.color, transparent: true, opacity: .3 })); h.scale.setScalar(2); m.add(h);
        this.group.add(m); this.pm.set(q, m);
      }
      const Q = W3(q.x, q.y); m.position.set(Q.x, .8, Q.z); seen.add(q);
    }
    for (const [q, m] of this.pm) if (!seen.has(q)) { this.group.remove(m); this.pm.delete(q); }

    // Luci direzionali seguono il giocatore per ombre sempre nitide
    this.dirLight.position.set(P.x + 12, 22, P.z + 14);
    this.dirLight.target.position.set(P.x, 0, P.z);

    // CAMERA IN TERZA PERSONA: dietro e leggermente sopra l'eroe, con sguardo verso l'orizzonte
    const sh = scene.shake * .035;
    let goalPos = new THREE.Vector3(P.x + (Math.random() - .5) * sh, 4.6, P.z + 8.6 + (Math.random() - .5) * sh);
    let goalTarget = new THREE.Vector3(P.x, 1.35, P.z - 3.2);
    if (scene.bossIntro && b) {
      const dx = P.x - W3(b.x, b.y).x, dz = P.z - W3(b.x, b.y).z;
      const separation = Math.hypot(dx, dz) || 1;
      const midpoint = new THREE.Vector3((P.x + W3(b.x, b.y).x) / 2, 0, (P.z + W3(b.x, b.y).z) / 2);
      const distance = Math.max(12, separation * 1.35);
      goalTarget = new THREE.Vector3(midpoint.x, 1.5, midpoint.z);
      goalPos = new THREE.Vector3(midpoint.x + dx / separation * distance, 6.5, midpoint.z + dz / separation * distance);
    }
    this.camPos.lerp(goalPos, Math.min(1, dt * 7));
    this.ct.lerp(goalTarget, Math.min(1, dt * 8));
    this.cam.position.copy(this.camPos);
    this.cam.lookAt(this.ct);
    this.cam.updateMatrixWorld();
  }

  render(scene, dt) {
    const arena = scene instanceof ArenaScene; this.gl.style.visibility = arena ? 'visible' : 'hidden';
    if (!arena) return;
    if (this.owner !== scene) this.build(scene);
    this.sync(scene, dt); this.rd.render(this.sc, this.cam);
  }
}
