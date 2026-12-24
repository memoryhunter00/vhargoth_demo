// Sprite nel mondo 3D: i personaggi sono "billboard" (piani sempre rivolti alla camera) che usano
// le stesse tavole del 2D; la vista (fronte / 3/4 / profilo / schiena) si sceglie in base all'angolo.
const Sprites3D = {
  tex: {},
  ready(key) { return !!Assets.img(key); },
  texture(key) {
    const im = Assets.img(key); if (!im) return null;
    if (!this.tex[key]) {
      const t = new THREE.Texture(im); t.needsUpdate = true; t.anisotropy = 4;
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      this.tex[key] = t;
    }
    return this.tex[key];
  }
};
class BB {
  constructor(parent) {
    this.parent = parent; this.key = null;
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .12, side: THREE.DoubleSide });
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(.55, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4 }));
    this.blob.rotation.x = -Math.PI / 2; parent.add(this.m); parent.add(this.blob);
  }
  // h = altezza in unità di mondo (null = altezza dell'immagine * 0.47 / 30, come nel 2D)
  update(key, h, flip, x, y, z, cam, alpha = 1, tint = 1) {
    const t = Sprites3D.texture(key); if (!t) { this.hide(); return false; }
    if (this.key !== key) { this.mat.map = t; this.mat.needsUpdate = true; this.key = key; }
    const im = t.image, hh = h ?? im.height * .47 / 30, ww = hh * im.width / im.height;
    this.m.visible = this.blob.visible = true;
    this.m.scale.set(flip ? -ww : ww, hh, 1); this.m.position.set(x, y + hh / 2, z);
    this.m.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z);
    this.mat.opacity = alpha; this.mat.color.setScalar(tint);
    this.blob.position.set(x, .02, z); this.blob.scale.setScalar(Math.max(.8, ww * .35)); return true;
  }
  fit(key, maxW, maxH, x, y, z, cam) {   // oggetti: dentro un riquadro maxW x maxH
    const t = Sprites3D.texture(key); if (!t) { this.hide(); return false; }
    const im = t.image, h = Math.min(maxH, maxW * im.height / im.width);
    const ok = this.update(key, h, false, x, y, z, cam); this.blob.visible = false; return ok;
  }
  hide() { this.m.visible = this.blob.visible = false; }
  remove() { this.parent.remove(this.m); this.parent.remove(this.blob); }
}
