// Modelli 3D poligonali articolati ispirati alle tavole di riferimento (senza billboard 2D).
const Models3D = {
  custom: {},
  mat(c, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .65 }, o)); },
  add(g, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  },

  // Eroe: Il Vegliante, Edran o Personalizzato
  player(cfg) {
    if (this.custom.player) return this.custom.player(cfg);
    if (cfg.skin === 'edran') return this.edranRig(cfg);
    const isVeg = cfg.skin === 'vegliante';
    const root = new THREE.Group(), bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    const M = (c, o) => this.mat(c, o), add = (p, geo, mat, x, y, z) => this.add(p, geo, mat, x, y, z);
    const cloakCol = isVeg ? '#1f2229' : (cfg.body || '#3a6ea5');
    const darkCol = U.mix(cloakCol, '#000000', .48);
    const trimCol = isVeg ? '#2d2926' : (cfg.hair || '#8b4513');

    // Tunica e busto
    add(bodyPivot, new THREE.CylinderGeometry(.25, .36, .95, 10), M(cloakCol, { roughness: .85 }), 0, .78, 0);
    // Cappuccio scuro profondo (Vegliante) o testa personalizzata con cappuccio
    const hood = add(bodyPivot, new THREE.ConeGeometry(.34, .58, 10), M(darkCol, { roughness: .9 }), 0, 1.56, -.03);
    hood.rotation.x = .15;
    add(bodyPivot, new THREE.SphereGeometry(.23, 12, 10), M('#09070d', { roughness: 1 }), 0, 1.46, .03);
    // Occhi deboli sotto il cappuccio
    const eyeM = M(isVeg ? '#9fa8da' : '#d8b4ff', { emissive: isVeg ? '#7986cb' : '#b388ff', emissiveIntensity: 1.2 });
    for (const s of [-1, 1]) add(bodyPivot, new THREE.SphereGeometry(.032, 6, 6), eyeM, s * .08, 1.46, .22);
    // Folto collo di pelliccia/piume nere sulle spalle (caratteristico del Vegliante)
    const furM = M(isVeg ? '#14151a' : trimCol, { roughness: .95, flatShading: true });
    add(bodyPivot, new THREE.TorusGeometry(.32, .12, 7, 12), furM, 0, 1.24, -.02).rotation.x = Math.PI / 2;
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      add(bodyPivot, new THREE.DodecahedronGeometry(.11, 0), furM, Math.cos(a) * .33, 1.22, Math.sin(a) * .28);
    }

    // Mantello lungo e strappato
    const cape = new THREE.Group(); cape.position.set(0, 1.22, -.24); bodyPivot.add(cape);
    add(cape, new THREE.BoxGeometry(.64, 1.02, .06), M(darkCol, { roughness: .9 }), 0, -.52, -.02);

    // Gambe e stivali
    const legL = new THREE.Group(); legL.position.set(-.14, .46, 0); bodyPivot.add(legL);
    add(legL, new THREE.BoxGeometry(.15, .44, .17), M('#1c1b22'), 0, -.22, 0);
    const legR = new THREE.Group(); legR.position.set(.14, .46, 0); bodyPivot.add(legR);
    add(legR, new THREE.BoxGeometry(.15, .44, .17), M('#1c1b22'), 0, -.22, 0);

    // Braccia e spadone Lamento di Aldric
    const armL = new THREE.Group(); armL.position.set(-.38, 1.14, 0); bodyPivot.add(armL);
    add(armL, new THREE.CapsuleGeometry(.085, .38, 2, 6), M(cloakCol), 0, -.18, 0);
    const armR = new THREE.Group(); armR.position.set(.38, 1.14, 0); bodyPivot.add(armR);
    add(armR, new THREE.CapsuleGeometry(.085, .38, 2, 6), M(cloakCol), 0, -.18, 0);
    const swordPivot = new THREE.Group(); swordPivot.position.set(0, -.36, .12); armR.add(swordPivot);
    add(swordPivot, new THREE.BoxGeometry(.28, .06, .06), M('#6d5c43', { metalness: .5 }), 0, 0, .06);
    const blade = add(swordPivot, new THREE.BoxGeometry(.09, .035, 1.35), M('#b0bec5', { metalness: .75, roughness: .25, emissive: '#6a3fa0', emissiveIntensity: .25 }), 0, 0, .74);

    root.userData = { bodyPivot, legL, legR, armL, armR, cape, swordPivot, blade };
    return root;
  },

  // Edran (giocabile o boss Rabbia)
  edranRig(cfg, scale = 1, isBoss = false) {
    const root = new THREE.Group(), bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    const M = (c, o) => this.mat(c, o), add = (p, geo, mat, x, y, z) => this.add(p, geo, mat, x, y, z);
    const steel = M(isBoss ? '#5b4343' : '#58636e', { metalness: .7, roughness: .35 });
    const darkBlue = M(isBoss ? '#5c1818' : '#243447', { roughness: .8 });

    add(bodyPivot, new THREE.BoxGeometry(.64, .72, .42), steel, 0, .92, 0);
    add(bodyPivot, new THREE.CylinderGeometry(.32, .42, .45, 8), darkBlue, 0, .48, 0);
    // Elmo con griglia e pennacchio
    add(bodyPivot, new THREE.CylinderGeometry(.24, .26, .42, 10), steel, 0, 1.54, 0);
    add(bodyPivot, new THREE.BoxGeometry(.26, .16, .06), M('#111'), 0, 1.52, .23);
    const plume = add(bodyPivot, new THREE.ConeGeometry(.12, .46, 6), M(isBoss ? '#c62828' : '#283593'), 0, 1.88, -.08);
    plume.rotation.x = -.35;
    // Pelliccia sulle spalle
    add(bodyPivot, new THREE.TorusGeometry(.36, .11, 6, 10), M('#4a4a52', { roughness: .95 }), 0, 1.28, 0).rotation.x = Math.PI / 2;

    const cape = new THREE.Group(); cape.position.set(0, 1.25, -.24); bodyPivot.add(cape);
    add(cape, new THREE.BoxGeometry(.68, 1.05, .06), darkBlue, 0, -.52, -.02);

    const legL = new THREE.Group(); legL.position.set(-.16, .46, 0); bodyPivot.add(legL);
    add(legL, new THREE.BoxGeometry(.18, .44, .2), steel, 0, -.22, 0);
    const legR = new THREE.Group(); legR.position.set(.16, .46, 0); bodyPivot.add(legR);
    add(legR, new THREE.BoxGeometry(.18, .44, .2), steel, 0, -.22, 0);

    // Scudo a sinistra, Ascia bipenne a destra
    const armL = new THREE.Group(); armL.position.set(-.44, 1.16, 0); bodyPivot.add(armL);
    add(armL, new THREE.CapsuleGeometry(.1, .38, 2, 6), steel, 0, -.18, 0);
    add(armL, new THREE.BoxGeometry(.08, .78, .54), steel, -.12, -.22, .12);

    const armR = new THREE.Group(); armR.position.set(.44, 1.16, 0); bodyPivot.add(armR);
    add(armR, new THREE.CapsuleGeometry(.1, .38, 2, 6), steel, 0, -.18, 0);
    const swordPivot = new THREE.Group(); swordPivot.position.set(0, -.36, .12); armR.add(swordPivot);
    add(swordPivot, new THREE.CylinderGeometry(.04, .04, 1.65, 6), M('#4e342e'), 0, 0, .65).rotation.x = Math.PI / 2;
    const blade = add(swordPivot, new THREE.BoxGeometry(.56, .06, .38), M('#90a4ae', { metalness: .8, roughness: .25, emissive: isBoss ? '#d32f2f' : '#000', emissiveIntensity: isBoss ? .4 : 0 }), 0, 0, 1.3);

    root.scale.setScalar(scale);
    root.userData = { bodyPivot, legL, legR, armL, armR, cape, swordPivot, blade, body: root.children[0].children[0] };
    return root;
  },

  boss(b) {
    if (this.custom[b.key]) return this.custom[b.key](b);
    const M = (c, o) => this.mat(c, o), add = (p, geo, mat, x, y, z) => this.add(p, geo, mat, x, y, z);
    const sc = Math.max(1.25, b.r / 24);

    // Rabbia -> Edran (Cavaliere pesante con ascia)
    if (b.key === 'rabbia') return this.edranRig({}, sc, true);

    // Paura / Angelo Luce -> Serathiel (Regina Annegata spettrale con corona e velo)
    if (b.key === 'paura' || b.key === 'angelo_luce') {
      const g = new THREE.Group();
      const robe = M('#2b4c54', { roughness: .7, transparent: true, emissive: '#1a3a42', emissiveIntensity: .35 });
      const body = add(g, new THREE.ConeGeometry(.65, 2.2, 10), robe, 0, 1.25, 0);
      add(g, new THREE.SphereGeometry(.26, 12, 10), M('#78909c', { emissive: '#4dd0e1', emissiveIntensity: .25 }), 0, 2.45, 0);
      // Velo e corona a punte
      const crown = M('#8d7b48', { metalness: .6, roughness: .4 });
      add(g, new THREE.CylinderGeometry(.24, .22, .16, 8), crown, 0, 2.72, 0);
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3;
        add(g, new THREE.ConeGeometry(.04, .28, 4), crown, Math.cos(a) * .21, 2.92, Math.sin(a) * .21);
      }
      for (const s of [-1, 1]) {
        const arm = add(g, new THREE.BoxGeometry(.16, .85, .16), robe, s * .56, 1.85, .1);
        arm.rotation.z = s * .45;
      }
      g.scale.setScalar(sc * 0.82);
      g.userData.body = body;
      return g;
    }

    // Invidia / Ombra Equilibrio -> Mordrath (Colosso arboreo con corna ramificate)
    if (b.key === 'invidia' || b.key === 'ombra_equilibrio') {
      const g = new THREE.Group();
      const bark = M('#3b3a2e', { roughness: .95, flatShading: true });
      const moss = M('#4b6636', { roughness: .9, flatShading: true });
      const body = add(g, new THREE.DodecahedronGeometry(.62, 1), bark, 0, 1.45, 0);
      body.scale.set(1.15, 1.35, .85);
      add(g, new THREE.DodecahedronGeometry(.36, 0), moss, 0, 2.15, .12);
      const eye = M('#aed581', { emissive: '#9ccc65', emissiveIntensity: 1.4 });
      for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(.06, 6, 6), eye, s * .14, 2.18, .42);
      for (const s of [-1, 1]) {
        add(g, new THREE.CylinderGeometry(.06, .1, 1.05, 5), bark, s * .42, 2.68, 0).rotation.z = -s * .55;
        add(g, new THREE.CylinderGeometry(.03, .06, .6, 5), bark, s * .68, 3.05, .05).rotation.z = -s * .2;
        add(g, new THREE.CapsuleGeometry(.16, 1.1, 3, 6), bark, s * .85, 1.25, .18).rotation.z = s * .18;
      }
      g.scale.setScalar(sc * 0.78);
      g.userData.body = body;
      return g;
    }

    // Avidità / Re Oscuro -> Vaelgrim (Cavaliere in armatura scura senza volto + spadone)
    if (b.key === 'avidita' || b.key === 're_oscurita') {
      const g = new THREE.Group();
      const darkPlate = M('#262830', { metalness: .75, roughness: .35, emissive: b.color, emissiveIntensity: .18 });
      const body = add(g, new THREE.BoxGeometry(.78, 1.05, .48), darkPlate, 0, 1.35, 0);
      add(g, new THREE.CylinderGeometry(.36, .48, .75, 8), M('#18191e', { roughness: .85 }), 0, .55, 0);
      add(g, new THREE.SphereGeometry(.26, 14, 12), darkPlate, 0, 2.16, 0).scale.set(.92, 1.18, 1.0);
      add(g, new THREE.BoxGeometry(.82, 1.35, .08), M('#141519', { roughness: .9 }), 0, 1.1, -.28);
      for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(.22, 8, 8), darkPlate, s * .52, 1.78, 0);
      add(g, new THREE.BoxGeometry(.12, 1.9, .05), M('#90a4ae', { metalness: .85, roughness: .2 }), .58, 1.15, .35).rotation.x = .35;
      g.scale.setScalar(sc * 0.88);
      g.userData.body = body;
      return g;
    }

    // Guardiano Tutorial (tut_boss) o fallback
    const g = new THREE.Group(), rr = b.r / 30;
    const body = add(g, new THREE.DodecahedronGeometry(rr, 0), M(b.color, { emissive: b.color, emissiveIntensity: .3, flatShading: true }), 0, rr + .3, 0);
    for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(rr * .18, 8, 8), M('#ffd54f', { emissive: '#ffd54f', emissiveIntensity: 1.2 }), s * rr * .35, rr + .45, rr * .8);
    g.userData.body = body;
    return g;
  },

  wolf(e) {
    const g = new THREE.Group();
    const ice = this.mat('#81d4fa', { emissive: '#4fc3f7', emissiveIntensity: .45, roughness: .2, metalness: .3, transparent: true, opacity: .88 });
    this.add(g, new THREE.BoxGeometry(.55, .42, 1.15), ice, 0, .55, 0);
    this.add(g, new THREE.ConeGeometry(.24, .55, 6), ice, 0, .82, .68).rotation.x = Math.PI / 2.3;
    for (const sx of [-.2, .2]) for (const sz of [-.38, .38]) this.add(g, new THREE.BoxGeometry(.12, .45, .12), ice, sx, .22, sz);
    this.add(g, new THREE.ConeGeometry(.1, .55, 5), ice, 0, .65, -.75).rotation.x = -Math.PI / 3;
    return g;
  },

  minion(e) {
    const g = new THREE.Group(), r = Math.max(.32, e.r / 30);
    const mat = this.mat(e.color, { emissive: e.color, emissiveIntensity: .45, roughness: .5 });
    const body = this.add(g, new THREE.ConeGeometry(r * .85, r * 2.2, 7), mat, 0, r * 1.1, 0);
    this.add(g, new THREE.SphereGeometry(r * .45, 10, 8), this.mat('#120c1a'), 0, r * 2.1, 0);
    for (const s of [-1, 1]) this.add(g, new THREE.SphereGeometry(r * .11, 6, 6), this.mat('#fff', { emissive: e.color, emissiveIntensity: 1.5 }), s * r * .18, r * 2.15, r * .38);
    g.userData.body = body;
    return g;
  }
};
