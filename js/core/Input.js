class Input {
  constructor(canvas) {
    this.keys = {}; this.pressed = {}; this.stick = { x: 0, y: 0 }; this.touchMode = false;
    this.mouseAim = false; this.gpActive = false; this.gpConnected = false;
    this.gpMove = { x: 0, y: 0 }; this.gpAim = { x: 0, y: 0 }; this._gpPrev = {};
    this._gpAnyBtnPrev = false; this.pressedAnyGamepad = false;
    this._gpConfirmPrev = false; this.gpConfirmHit = false;
    this.device = 'keyboard'; this._menuDir = ''; this._menuRepeat = 0;
    this.deviceName = '';
    this.gameplayBlocked = false;
    this.controls = { deadzone: 0.18, sensitivity: 1, lookSensitivity: 1, remap: {} };
    try {
      const d = JSON.parse(localStorage.getItem('vhargoth_controls_v1') || 'null');
      if (d) this.controls = { ...this.controls, ...d };
    } catch (e) {}
    this.mouse = { x: 480, y: 270, down: false, right: false, clicked: false };
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.touchMode = false; this.gpActive = false;
      if (window.ControllerUI) window.ControllerUI.clearSelected(window.ControllerUI.activeRoot);
      const code = (e.key && e.key.toLowerCase() === 'm') ? 'KeyM' : e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) this.mouseAim = false;
      if (!this.keys[code]) this.pressed[code] = true;
      this.keys[code] = true;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) &&
          !/INPUT|TEXTAREA|SELECT|BUTTON/.test((e.target.tagName || ''))) e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      const code = (e.key && e.key.toLowerCase() === 'm') ? 'KeyM' : e.code;
      this.keys[code] = false;
    });
    const leaveController = e => {
      if (e.pointerType === 'mouse') {
        this.gpActive = false;
        if (window.ControllerUI) window.ControllerUI.clearSelected(window.ControllerUI.activeRoot);
      }
    };
    window.addEventListener('pointermove', leaveController);
    window.addEventListener('pointerdown', leaveController);
    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * canvas.width / r.width;
      this.mouse.y = (e.clientY - r.top) * canvas.height / r.height;
      this.mouseAim = true; this.gpActive = false;
    });
    canvas.addEventListener('mousedown', e => {
      this.touchMode = false; this.mouseAim = true; this.gpActive = false;
      if (e.button === 0) { this.mouse.down = true; this.mouse.clicked = true; }
      else if (e.button === 1) { this.pressed.KeyR = true; e.preventDefault(); }
      else if (e.button === 2) this.mouse.right = true;
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) this.mouse.down = false; else if (e.button === 2) this.mouse.right = false; });
    canvas.addEventListener('touchstart', e => {
      const t = e.changedTouches[0], r = canvas.getBoundingClientRect();
      this.mouse.x = (t.clientX - r.left) * canvas.width / r.width; this.mouse.y = (t.clientY - r.top) * canvas.height / r.height;
      this.mouse.clicked = true; this.touchMode = true; e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('gamepadconnected', e => {
      this.gpConnected = true;
      const gp = e && e.gamepad;
      if (gp) {
        const id = (gp.id || '').toLowerCase();
        this.deviceName = gp.id || '';
        this.device = /dualshock|dualsense|sony|playstation|ps4|ps5/.test(id) ? 'playstation' : /xbox|microsoft/.test(id) ? 'xbox' : 'generic';
      }
      if (window.AudioFX) AudioFX.onGamepadActivity();
    });
    window.addEventListener('gamepaddisconnected', () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let any = false;
      for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { any = true; break; }
      this.gpConnected = any;
      if (!any) { this.gpMove.x = this.gpMove.y = this.gpAim.x = this.gpAim.y = 0; this.device = 'keyboard'; this._gpAnyBtnPrev = false; this.pressedAnyGamepad = false; this._gpConfirmPrev = false; this.gpConfirmHit = false; }
    });
  }
  getDevice() { return this.device; }
  prompt(action) {
    if (this.device === 'playstation') {
      return { interact: '✕', confirm: '✕', cancel: '○', dash: '○', attack: '□', sphere: '△', nova: 'L1', flask: 'R1', inventory: 'L2', map: 'R2', target: 'R3', options: 'Options', mapMenu: '△', close: '○', equip: '✕', up: '↑', down: '↓', left: '←', right: '→' }[action] || '';
    }
    if (this.device === 'xbox') {
      return { interact: 'A', confirm: 'A', cancel: 'B', dash: 'B', attack: 'X', sphere: 'Y', nova: 'LB', flask: 'RB', inventory: 'LT', map: 'RT', target: 'RS', options: 'Menu', mapMenu: 'Y', close: 'B', equip: 'A', up: '↑', down: '↓', left: '←', right: '→' }[action] || '';
    }
    return { interact: 'E', confirm: 'Invio', cancel: 'Esc', dash: 'Shift', attack: 'Spazio', sphere: 'K', nova: 'Q', flask: 'F', target: this.device === 'keyboard' ? 'R / MMB' : 'R3', inventory: 'I', map: 'N', options: 'Esc/O', mapMenu: 'Tab', close: 'Esc', equip: 'E', up: '↑', down: '↓', left: '←', right: '→' }[action] || '';
  }
  applyControllerSettings(settings) {
    if (!settings) return;
    this.controls.deadzone = Math.max(0.05, Math.min(0.4, Number(settings.deadzone ?? this.controls.deadzone)));
    this.controls.sensitivity = Math.max(0.25, Math.min(2, Number(settings.sensitivity ?? this.controls.sensitivity)));
    this.controls.lookSensitivity = Math.max(0.25, Math.min(2, Number(settings.lookSensitivity ?? this.controls.lookSensitivity)));
    this.controls.remap = settings.remap && typeof settings.remap === 'object' ? settings.remap : {};
  }
  saveControllerSettings() {
    try { localStorage.setItem('vhargoth_controls_v1', JSON.stringify(this.controls)); } catch (e) {}
  }
  hapticPulse(duration = 40, strong = 0.35, weak = 0.25) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i]; if (!gp) continue;
      if (gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
        gp.vibrationActuator.playEffect('dual-rumble', { duration, strongMagnitude: strong, weakMagnitude: weak });
      } else if (gp.hapticActuators && gp.hapticActuators.length) gp.hapticActuators[0].pulse(strong, duration);
    }
  }
  pollGamepad() {
    this.pressedAnyGamepad = false;
    this.gpConfirmHit = false;
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let gp = null;
    for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    this.gpConnected = !!gp;
    if (!gp) { this.gpMove.x = this.gpMove.y = this.gpAim.x = this.gpAim.y = 0; this.device = 'keyboard'; this._gpAnyBtnPrev = false; this._gpConfirmPrev = false; return; }
    const id = (gp.id || '').toLowerCase();
    this.deviceName = gp.id || '';
    this.device = /dualshock|dualsense|sony|playstation|ps4|ps5/.test(id) ? 'playstation' : /xbox|microsoft/.test(id) ? 'xbox' : 'generic';
    const dz = this.controls.deadzone;
    const axis = (v, deadzone) => {
      v = Number(v || 0);
      if (Math.abs(v) <= deadzone) return 0;
      return (v - Math.sign(v) * deadzone) / (1 - deadzone);
    };
    const ax0 = axis(gp.axes[0] || 0, dz) * this.controls.sensitivity;
    const ax1 = axis(gp.axes[1] || 0, dz) * this.controls.sensitivity;
    const ax2 = axis(gp.axes[2] || 0, dz) * this.controls.lookSensitivity;
    const ax3 = axis(gp.axes[3] || 0, dz) * this.controls.lookSensitivity;
    const dUp = gp.buttons[12]?.pressed, dDown = gp.buttons[13]?.pressed, dLeft = gp.buttons[14]?.pressed, dRight = gp.buttons[15]?.pressed;
    this.gpMove.x = ax0 || ((dRight ? 1 : 0) - (dLeft ? 1 : 0));
    this.gpMove.y = ax1 || ((dDown ? 1 : 0) - (dUp ? 1 : 0));
    this.gpAim.x = ax2; this.gpAim.y = ax3;
    const anyBtn = gp.buttons.some(b => b && b.pressed);
    const anyBtnEdge = anyBtn && !this._gpAnyBtnPrev;
    this._gpAnyBtnPrev = anyBtn;
    if (anyBtnEdge) {
      this.pressedAnyGamepad = true;
      if (window.AudioFX) AudioFX.onGamepadActivity();
    }
    // Rilevamento dedicato del pulsante di conferma (PlayStation ✕ / Xbox A = buttons[0], Options/Start = buttons[9])
    // indipendente da altri pulsanti/trigger eventualmente premuti o rumorosi.
    const confirmBtnNow = !!(gp.buttons[0] && (gp.buttons[0].pressed || gp.buttons[0].value > 0.5))
      || !!(gp.buttons[9] && (gp.buttons[9].pressed || gp.buttons[9].value > 0.5));
    const confirmEdge = confirmBtnNow && !this._gpConfirmPrev;
    this._gpConfirmPrev = confirmBtnNow;
    if (confirmEdge) {
      this.gpConfirmHit = true;
      this.gpActive = true; this.touchMode = false; this.mouseAim = false;
      if (window.AudioFX) AudioFX.onGamepadActivity();
    }
    if (this.gpMove.x || this.gpMove.y || ax2 || ax3 || anyBtn) { this.gpActive = true; this.touchMode = false; this.mouseAim = false; }
    const remap = this.controls.remap || {};
    const buttonFor = action => Number.isInteger(remap[action]) ? remap[action] : ({
      interact: 0, cancel: 1, dash: 1, attack: 2, sphere: 3,
      nova: 4, flask: 5, inventory: 6, map: 7, options: 9, target: 11
    }[action]);
    const map = [
      [buttonFor('interact'), 'KeyE'], [buttonFor('interact'), 'Enter'],
      [buttonFor('cancel'), 'Escape'], [buttonFor('dash'), 'ShiftLeft'],
      [buttonFor('attack'), 'Space'], [buttonFor('sphere'), 'KeyK'],
      [buttonFor('nova'), 'KeyQ'], [buttonFor('flask'), 'KeyF'],
      [buttonFor('target'), 'KeyR'],
      [buttonFor('inventory'), 'KeyI'], [buttonFor('map'), 'KeyN'],
      [buttonFor('options'), 'Options']
    ];
    for (const [bi, code] of map) {
      if (!Number.isInteger(bi)) continue;
      const pr = !!gp.buttons[bi]?.pressed, prev = !!this._gpPrev[code];
      const uiAction = code === 'Options' || code === 'Enter' || code === 'Escape';
      if (pr && !prev && window.AudioFX) AudioFX.onGamepadActivity();
      if (!this.gameplayBlocked || uiAction) {
        if (pr && !prev) this.pressed[code] = true;
        if (pr) this.keys[code] = true; else if (prev) this.keys[code] = false;
      } else {
        this.keys[code] = false;
        delete this.pressed[code];
      }
      this._gpPrev[code] = pr;
    }

    const dpad = [
      ['ArrowUp', dUp], ['ArrowDown', dDown], ['ArrowLeft', dLeft], ['ArrowRight', dRight]
    ];
    let navDir = '';
    if (ax1 < -0.55) navDir = 'ArrowUp';
    else if (ax1 > 0.55) navDir = 'ArrowDown';
    else if (ax0 < -0.55) navDir = 'ArrowLeft';
    else if (ax0 > 0.55) navDir = 'ArrowRight';
    for (const [code, pr] of dpad) {
      if (pr) navDir = code;
      const prev = !!this._gpPrev[code];
      if (pr && !prev) this.pressed[code] = true;
      if (pr) this.keys[code] = true; else if (prev) this.keys[code] = false;
      this._gpPrev[code] = !!pr;
    }
    const now = performance.now();
    if (navDir) {
      if (this._menuDir !== navDir) {
        this._menuDir = navDir; this._menuRepeat = now + 260;
        this.pressed[navDir] = true;
      } else if (now >= this._menuRepeat) {
        this.pressed[navDir] = true; this._menuRepeat = now + 130;
      }
    } else {
      this._menuDir = ''; this._menuRepeat = 0;
    }
  }
  down(c) { return !!this.keys[c]; }
  hit(c) { return !!this.pressed[c]; }
  consume(...codes) { for (const c of codes) delete this.pressed[c]; }
  endFrame() { this.pressed = {}; this.mouse.clicked = false; this.pressedAnyGamepad = false; this.gpConfirmHit = false; }
}

window.ControllerUI = {
  resolveRoot: null,
  activeRoot: null,
  activeElement: null,
  selectPopup: null,
  setRootResolver(resolve) { this.resolveRoot = resolve; },
  reset() {
    this.closeSelect(false);
    this.clearSelected(this.activeRoot);
    this.activeRoot = null;
    this.activeElement = null;
    try {
      const ae = document.activeElement;
      if (ae && ae.blur && ae.closest && ae.closest('#title,#creator,#loader,#vhSet')) ae.blur();
    } catch (e) {}
  },
  openSelect(root, select) {
    this.closeSelect(false);
    const options = Array.from(select.options).filter(option => !option.disabled);
    if (!options.length) return false;
    const selected = Math.max(0, options.findIndex(option => option.value === select.value));
    const popup = document.createElement('div');
    popup.className = 'vh-controller-select-popup';
    popup.setAttribute('role', 'listbox');
    popup.setAttribute('aria-label', select.getAttribute('aria-label') || 'Scegli un’opzione');
    options.forEach((option, index) => {
      const row = document.createElement('div');
      row.className = 'vh-controller-select-option';
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(index === selected));
      row.textContent = option.textContent;
      popup.appendChild(row);
    });
    document.body.appendChild(popup);
    const rect = select.getBoundingClientRect();
    const width = Math.max(220, rect.width);
    popup.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, rect.left))}px`;
    popup.style.top = `${Math.max(8, Math.min(window.innerHeight - Math.min(options.length * 40 + 16, 280) - 8, rect.bottom + 6))}px`;
    popup.style.minWidth = `${Math.min(width, window.innerWidth - 16)}px`;
    this.selectPopup = { root, select, options, index: selected, element: popup };
    this.paintSelect();
    return true;
  },
  paintSelect() {
    const state = this.selectPopup;
    if (!state) return;
    Array.from(state.element.children).forEach((row, index) => {
      row.classList.toggle('selected', index === state.index);
      row.setAttribute('aria-selected', String(index === state.index));
    });
    const row = state.element.children[state.index];
    if (row) row.scrollIntoView({ block: 'nearest' });
  },
  closeSelect(commit) {
    const state = this.selectPopup;
    if (!state) return;
    if (commit) {
      const option = state.options[state.index];
      if (option && state.select.value !== option.value) {
        state.select.value = option.value;
        state.select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (state.element && state.element.parentNode) state.element.remove();
    this.selectPopup = null;
    if (state.select && state.select.isConnected) {
      state.select.focus();
      this.activeElement = state.select;
      this.markSelected(state.root, state.select);
    }
  },
  update(input) {
    if (!input.gpActive || typeof this.resolveRoot !== 'function') return false;
    const root = this.resolveRoot();
    if (!root) { this.closeSelect(false); this.activeRoot = null; this.activeElement = null; return false; }
    if (this.selectPopup) {
      const state = this.selectPopup;
      if (input.hit('Escape')) {
        input.consume('Escape');
        this.closeSelect(false);
        return true;
      }
      let step = 0;
      if (input.hit('ArrowDown') || input.hit('ArrowRight')) step = 1;
      else if (input.hit('ArrowUp') || input.hit('ArrowLeft')) step = -1;
      if (step) {
        input.consume('ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight');
        state.index = (state.index + step + state.options.length) % state.options.length;
        this.paintSelect();
        return true;
      }
      if (input.hit('Enter')) {
        input.consume('Enter');
        this.closeSelect(true);
        return true;
      }
      return true;
    }
    const selector = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]';
    const nodes = Array.from(root.querySelectorAll(selector)).filter(el =>
      el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
    if (!nodes.length) return false;
    const isNewRoot = root !== this.activeRoot;
    if (isNewRoot) this.clearSelected(this.activeRoot);
    this.activeRoot = root;
    let active = document.activeElement;
    if (isNewRoot || !nodes.includes(active)) {
      active = root.id === 'vhSet' ? (root.querySelector('.on:not(:disabled)') || nodes[0]) : nodes[0];
      active.focus();
      this.activeElement = active;
      this.markSelected(root, active);
      if (!input.hit('ArrowUp') && !input.hit('ArrowDown') && !input.hit('ArrowLeft') &&
          !input.hit('ArrowRight') && !input.hit('Enter') && !input.hit('Escape')) return false;
    }
    const cancel = input.hit('Escape');
    if (cancel) {
      input.consume('Escape', 'ShiftLeft');
      if (root.id === 'vhSet' && window.Settings) {
        const exitModal = root.querySelector('.exit-confirm:not([hidden])');
        if (exitModal) {
          const cancelButton = exitModal.querySelector('[data-exit="cancel"]');
          if (cancelButton) cancelButton.click();
        } else window.Settings.open(false);
      } else if (root.id === 'loader') {
        const back = root.querySelector('#backLoad'); if (back) back.click();
      } else if (root.id === 'creator') {
        const back = root.querySelector('#backTitle'); if (back) back.click();
      }
      this.clearSelected(root);
      this.activeRoot = null; this.activeElement = null;
      return true;
    }
    let direction = '';
    if (input.hit('ArrowUp')) direction = 'ArrowUp';
    else if (input.hit('ArrowDown')) direction = 'ArrowDown';
    else if (input.hit('ArrowLeft')) direction = 'ArrowLeft';
    else if (input.hit('ArrowRight')) direction = 'ArrowRight';
    if (direction) {
      input.consume(direction);
      if (active.matches('input[type="range"]') && (direction === 'ArrowLeft' || direction === 'ArrowRight')) {
        const step = Number(active.step) || 1, min = Number(active.min), max = Number(active.max);
        active.value = String(Math.max(min, Math.min(max, Number(active.value) + (direction === 'ArrowRight' ? step : -step))));
        active.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (active.matches('select') && (direction === 'ArrowLeft' || direction === 'ArrowRight')) {
        // I selettori si aprono con conferma; le frecce non modificano il valore al volo.
      } else if (active.matches('[role="switch"]') && (direction === 'ArrowLeft' || direction === 'ArrowRight')) {
        active.click();
      } else if (root.id === 'creator' && active.classList && active.classList.contains('origin-card')) {
        const cards = nodes.filter(el => el.classList && el.classList.contains('origin-card'));
        const ci = cards.indexOf(active);
        const cols = (window.innerWidth || 960) <= 480 ? 1 : ((window.innerWidth || 960) <= 780 ? 2 : 3);
        let next = null;
        if (direction === 'ArrowRight') next = cards[(ci + 1) % cards.length];
        else if (direction === 'ArrowLeft') next = cards[(ci - 1 + cards.length) % cards.length];
        else if (direction === 'ArrowDown') {
          if (ci + cols < cards.length) next = cards[ci + cols];
          else next = root.querySelector('#go') || nodes[(nodes.indexOf(active) + 1) % nodes.length];
        } else if (direction === 'ArrowUp') {
          if (ci - cols >= 0) next = cards[ci - cols];
          else next = root.querySelector('#name') || nodes[(nodes.indexOf(active) - 1 + nodes.length) % nodes.length];
        }
        if (next) { next.focus(); active = next; }
      } else {
        const delta = direction === 'ArrowUp' || direction === 'ArrowLeft' ? -1 : 1;
        const index = nodes.indexOf(active), next = nodes[(index + delta + nodes.length) % nodes.length];
        next.focus(); active = next;
      }
      this.activeElement = active;
      this.markSelected(root, active);
      return true;
    }
    if (input.hit('Enter')) {
      input.consume('Enter', 'KeyE');
      if (input.gpActive && active.matches('select')) this.openSelect(root, active);
      else active.click();
      this.markSelected(root, active);
      return true;
    }
    this.markSelected(root, active);
    return false;
  },
  changeSelect(select, direction) {
    const options = Array.from(select.options).filter(option => !option.disabled);
    if (!options.length) return;
    const index = options.findIndex(option => option.value === select.value);
    const next = options[(index + direction + options.length) % options.length];
    if (next && next.value !== select.value) {
      select.value = next.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  },
  clearSelected(root) {
    if (root) root.querySelectorAll('.controller-selected').forEach(el => el.classList.remove('controller-selected'));
  },
  markSelected(root, element) {
    if (element && element.classList.contains('controller-selected')) return;
    this.clearSelected(root);
    if (element) element.classList.add('controller-selected');
    if (element && typeof element.scrollIntoView === 'function') element.scrollIntoView({ block: 'nearest' });
  }
};
