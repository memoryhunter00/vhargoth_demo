// Comandi touch: stick virtuale a sinistra + pulsanti a destra che simulano i tasti della tastiera.
class Touch {
  constructor(input) {
    const st = document.getElementById('stick'), knob = document.getElementById('knob');
    let id = null, cx = 0, cy = 0, R = 50;
    const move = e => {
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const m = Math.hypot(dx, dy) / R; input.stick.x = m < .2 ? 0 : dx / R; input.stick.y = m < .2 ? 0 : dy / R;
    };
    st.addEventListener('pointerdown', e => {
      e.preventDefault(); id = e.pointerId; st.setPointerCapture(id); input.touchMode = true;
      const r = st.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width / 2; move(e);
    });
    st.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    const end = e => { if (e.pointerId === id) { id = null; input.stick.x = input.stick.y = 0; knob.style.transform = ''; } };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    document.querySelectorAll('#touch [data-key]').forEach(b => {
      const k = b.dataset.key;
      b.addEventListener('pointerdown', e => { e.preventDefault(); input.touchMode = true; if (!input.keys[k]) input.pressed[k] = true; input.keys[k] = true; b.classList.add('on'); });
      const up = () => { input.keys[k] = false; b.classList.remove('on'); };
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, up));
    });
  }
}
