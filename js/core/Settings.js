// Impostazioni di video, audio e controlli.
// Le tonalità sono filtri applicati a tutto il gioco (#wrap): la predefinita resta com'è; le altre tre si attivano/disattivano
// con un interruttore (una per volta; disattivandola si torna alla predefinita). La scelta viene ricordata.
// Si apre dal menu iniziale («Impostazioni»), dall'ingranaggio ⚙ o con il tasto O; si chiude con Esc.
(function () {
  const KEY = 'vhargoth_settings_v1';
  const THEMES = [
    { id: '', name: 'Predefinita', desc: 'I colori originali del gioco.', sw: 'linear-gradient(90deg,#1b1230,#6a3fa0 40%,#ffd54f 70%,#4da6ff)' },
    { id: 'bn', name: 'Bianco e nero', desc: 'Monocromatico ad alto contrasto, come un vecchio film.', sw: 'linear-gradient(90deg,#000,#777 55%,#fff)' },
    { id: 'viola', name: 'Notte viola', desc: 'Nero profondo e viola scuro; solo le luci più forti schiariscono in lavanda.', sw: 'linear-gradient(90deg,#000,#1a0b38 35%,#5a2fb0 70%,#d4bcff)' },
    { id: 'rosso', name: 'Sangue e cenere', desc: 'Nero, rosso e bianco: ombre cupe, rosso acceso, bagliori bianchi.', sw: 'linear-gradient(90deg,#000,#5c0a12 35%,#e02828 68%,#fff)' }
  ];
  const S = { video: { theme: '', displayMode: 'windowed', resolution: 'auto', uiScale: 'normal', fps: '60' }, audio: { masterVolume: 1 }, controls: { deadzone: 0.18, sensitivity: 1, lookSensitivity: 1, remap: {} } };
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && d.video && THEMES.some(t => t.id === d.video.theme)) S.video.theme = d.video.theme;
    if (d && d.video) {
      if (['windowed', 'fullscreen', 'borderless'].includes(d.video.displayMode)) S.video.displayMode = d.video.displayMode;
      if (d.video.resolution === 'auto' || /^\d+x\d+$/.test(d.video.resolution)) S.video.resolution = d.video.resolution;
      if (['small', 'normal', 'large'].includes(d.video.uiScale)) S.video.uiScale = d.video.uiScale;
      if (['30', '60', '120', 'unlimited'].includes(String(d.video.fps))) S.video.fps = String(d.video.fps);
    }
    if (d && d.audio && Number.isFinite(Number(d.audio.masterVolume))) S.audio.masterVolume = Math.max(0, Math.min(1, Number(d.audio.masterVolume)));
    if (d && d.controls) S.controls = { ...S.controls, ...d.controls };
    const c = JSON.parse(localStorage.getItem('vhargoth_controls_v1') || 'null');
    if (c) S.controls = { ...S.controls, ...c };
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  const css = `
  #vhSvg{position:absolute;width:0;height:0;overflow:hidden}
  body[data-theme="bn"] #wrap{filter:grayscale(1) contrast(1.14) brightness(1.03)}
  body[data-theme="viola"] #wrap{filter:url(#vh-viola)}
  body[data-theme="rosso"] #wrap{filter:url(#vh-rosso)}
  #vhGear{position:fixed;left:10px;bottom:10px;z-index:30;width:34px;height:34px;border-radius:50%;border:1px solid rgba(216,222,232,.42);background:radial-gradient(circle at 35% 30%,rgba(42,16,26,.82),rgba(8,5,10,.88));color:#e6dfd2;font:17px/1 sans-serif;cursor:pointer;opacity:.7;transition:opacity .2s,transform .32s,border-color .2s,box-shadow .2s;padding:0;box-shadow:0 2px 10px rgba(0,0,0,.65)}
  #vhGear:hover,#vhGear:focus-visible{opacity:1;transform:rotate(60deg);border-color:#e7c982;color:#fff6e5;box-shadow:0 0 14px rgba(196,35,62,.45);outline:0}
  body.touch #vhGear{left:auto;bottom:auto;top:2vmin;right:20vmin;width:clamp(40px,9vmin,52px);height:clamp(40px,9vmin,52px)}
  @keyframes vhModalIn{from{opacity:0;transform:translateY(8px) scale(calc(var(--vh-ui-scale,1) * .98))}to{opacity:1;transform:translateY(0) scale(var(--vh-ui-scale,1))}}
  #vhSet{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(3,2,6,.82);backdrop-filter:blur(4px);font-family:"Trajan Pro","Cinzel","Palatino Linotype","Book Antiqua",Georgia,serif;color:#dfd8ca}
  #vhSet[hidden]{display:none}
  #vhSet .card{position:relative;width:min(700px,86vw);max-height:80vh;display:flex;flex-direction:column;background:linear-gradient(165deg,#190d16 0%,#0b060d 55%,#050307 100%);border:1px solid rgba(216,222,232,.46);box-shadow:0 18px 58px rgba(0,0,0,.9),inset 0 0 0 1px rgba(196,35,62,.3),inset 0 1px 0 rgba(255,255,255,.07),0 0 42px rgba(130,18,36,.32);animation:vhModalIn .22s ease-out}
  #vhSet .card::before{content:"";position:absolute;inset:5px;border:1px solid rgba(196,35,62,.26);pointer-events:none}
  #vhSet .card::after{content:"◈";position:absolute;top:-8px;left:50%;transform:translateX(-50%);color:#e7c982;font-size:13px;line-height:1;background:#0a060c;padding:0 8px;text-shadow:0 0 10px rgba(196,35,62,.8);pointer-events:none}
  #vhSet header{display:flex;align-items:center;justify-content:space-between;padding:15px 22px;border-bottom:1px solid rgba(196,35,62,.42);background:linear-gradient(180deg,rgba(54,14,26,.42),rgba(16,8,16,.12))}
  #vhSet h2{margin:0;font-weight:400;font-size:21px;letter-spacing:.3em;text-transform:uppercase;color:#efe7d6;text-shadow:0 0 14px rgba(196,35,62,.55)}
  #vhSet .x{background:none;border:1px solid rgba(216,222,232,.2);color:#b9b2a8;font-size:19px;cursor:pointer;padding:3px 9px;transition:color .2s,border-color .2s,background .2s}#vhSet .x:hover{color:#fff6e5;border-color:#c4233e;background:rgba(196,35,62,.2)}
  #vhSet .body{display:flex;min-height:0;flex:1;position:relative;z-index:1}
  #vhSet nav{flex:0 0 148px;border-right:1px solid rgba(216,222,232,.16);padding:14px 0;background:rgba(6,4,9,.45)}
  #vhSet nav button{display:block;width:100%;text-align:left;background:none;border:0;border-left:3px solid transparent;color:#9b95a3;font:inherit;letter-spacing:.18em;text-transform:uppercase;font-size:12px;padding:11px 16px;cursor:pointer;transition:color .2s,background .2s,border-color .2s}
  #vhSet nav button:hover{color:#efe7d6;background:rgba(196,35,62,.12)}
  #vhSet nav button.on{color:#e7c982;border-left-color:#c4233e;background:linear-gradient(90deg,rgba(196,35,62,.28),rgba(231,201,130,.05),transparent);text-shadow:0 0 8px rgba(196,35,62,.4)}
  #vhSet .pane{flex:1;padding:18px 22px;overflow:auto}
  #vhSet h3{margin:0 0 4px;font-weight:400;font-size:14px;letter-spacing:.24em;text-transform:uppercase;color:#e7c982}
  #vhSet .hint{margin:0 0 14px;font-size:12px;line-height:1.48;color:#9e97a3}
  #vhSet .opt{display:flex;align-items:center;gap:14px;padding:10px 12px;margin-bottom:8px;border:1px solid rgba(216,222,232,.18);background:linear-gradient(90deg,rgba(24,11,18,.72),rgba(10,6,12,.72));cursor:pointer;transition:border-color .2s,background .2s,box-shadow .2s}
  #vhSet .opt:hover,#vhSet .opt:focus-visible{border-color:rgba(231,201,130,.58);outline:0;box-shadow:0 0 14px rgba(196,35,62,.22)}
  #vhSet .controller-selected{outline:2px solid #e7c982!important;outline-offset:2px;box-shadow:0 0 16px rgba(231,201,130,.48),0 0 8px rgba(196,35,62,.4)!important}
  #vhSet .opt.on{border-color:rgba(231,201,130,.75);background:linear-gradient(90deg,rgba(82,18,34,.68),rgba(20,10,18,.78))}
  #vhSet .sw{flex:0 0 96px;height:34px;border:1px solid rgba(216,222,232,.35);box-shadow:inset 0 0 8px rgba(0,0,0,.4)}
  #vhSet .t{flex:1;min-width:0}#vhSet .t b{display:block;font-weight:400;font-size:15px;letter-spacing:.14em;color:#efe7d6}
  #vhSet .t em{display:block;font-style:normal;font-size:12px;color:#a59eaa;margin-top:2px;line-height:1.35}
  #vhSet .tg{flex:0 0 44px;height:24px;border-radius:12px;background:#1d141c;border:1px solid rgba(216,222,232,.28);position:relative;transition:background .2s,border-color .2s}
  #vhSet .tg::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#9b95a3;transition:transform .2s,background .2s}
  #vhSet .opt.on .tg{background:linear-gradient(90deg,#6e1024,#c4233e);border-color:rgba(231,201,130,.65)}#vhSet .opt.on .tg::after{transform:translateX(20px);background:#fff0c8;box-shadow:0 0 8px rgba(255,220,150,.7)}
  #vhSet footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 22px;border-top:1px solid rgba(216,222,232,.16);background:rgba(6,4,9,.5);font-size:11px;letter-spacing:.09em;color:#8e8896;position:relative;z-index:1}
  #vhSet .control{padding:11px 13px;margin-bottom:8px;border:1px solid rgba(216,222,232,.18);background:linear-gradient(90deg,rgba(24,11,18,.68),rgba(10,6,12,.7))}
  #vhSet .control label{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 12px;font-size:13px;color:#efe7d6;letter-spacing:.06em}
  #vhSet .control output{color:#e7c982}
  #vhSet .control input[type="range"]{width:100%;margin-top:8px;accent-color:#c4233e}
  #vhSet .control select{max-width:100%;background:#110910;color:#efe7d6;border:1px solid rgba(231,201,130,.42);padding:7px 10px;font:inherit}
  .vh-controller-select-popup{position:fixed;z-index:10000;max-height:min(280px,55vh);overflow:auto;padding:6px;background:linear-gradient(160deg,#1a0c16,#060409);border:1px solid rgba(231,201,130,.68);box-shadow:0 14px 40px rgba(0,0,0,.85);color:#efe7d6;font-family:"Trajan Pro","Cinzel","Palatino Linotype",Georgia,serif}
  .vh-controller-select-option{padding:10px 13px;border-bottom:1px solid rgba(216,222,232,.14);font-size:13.5px;cursor:pointer}
  .vh-controller-select-option:last-child{border-bottom:0}
  .vh-controller-select-option.selected{background:linear-gradient(90deg,rgba(196,35,62,.35),rgba(231,201,130,.1));outline:1px solid rgba(231,201,130,.75);color:#fff6e5}
  #vhSet .exit-main{background:linear-gradient(180deg,#44101e,#1c070e);color:#f0d4d8;border:1px solid rgba(196,35,62,.62);padding:8px 14px;font:inherit;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;transition:border-color .2s,box-shadow .2s,color .2s}
  #vhSet .exit-main:hover,#vhSet .exit-main:focus-visible{color:#fff;border-color:#e7c982;box-shadow:0 0 14px rgba(196,35,62,.45);outline:0}
  #vhSet .exit-confirm{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(3,2,6,.84)}
  #vhSet .exit-confirm[hidden]{display:none}
  #vhSet .exit-confirm-card{width:min(430px,90%);padding:24px;background:linear-gradient(160deg,#1a0b14,#070409);border:1px solid rgba(231,201,130,.58);box-shadow:0 16px 48px #000,inset 0 0 0 1px rgba(196,35,62,.3)}
  #vhSet .exit-confirm-card h3{margin:0 0 12px;color:#e7c982}
  #vhSet .exit-confirm-card p{font-size:13.5px;line-height:1.55;color:#d6cec6}
  #vhSet .exit-confirm-card .actions{display:flex;justify-content:flex-end;gap:10px;margin-top:18px}
  #vhSet .exit-confirm-card button{background:linear-gradient(180deg,#24151c,#110a0f);color:#e6dfd2;border:1px solid rgba(216,222,232,.36);padding:9px 15px;font:inherit;font-size:12px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
  #vhSet .exit-confirm-card button.primary{background:linear-gradient(180deg,#7c1528,#360a14);border-color:rgba(231,201,130,.68);color:#fff6e5}
  #vhSet .exit-confirm-card button:focus-visible{outline:2px solid #e7c982;outline-offset:2px}
  #vhSet .video-note{padding:10px 12px;margin:0 0 9px;border-left:2px solid #c4233e;background:rgba(26,11,18,.45);font-size:12px;line-height:1.5;color:#b2abb6}
  #vhSet .video-status{min-height:18px;margin:6px 0;color:#e7c982;font-size:12px;line-height:1.4}
  #vhSet .video-confirm{padding:12px;border:1px solid rgba(231,201,130,.62);background:#1b0c14;margin-bottom:10px}
  #vhSet .video-confirm p{margin:0 0 9px;font-size:13px;line-height:1.4}
  #vhSet .video-confirm button{background:linear-gradient(180deg,#5e1222,#280810);color:#fff2d8;border:1px solid rgba(231,201,130,.48);padding:7px 12px;margin-right:8px;font:inherit;cursor:pointer}
  #vhSet .video-confirm button:hover,#vhSet .video-confirm button:focus-visible{outline:2px solid #e7c982;outline-offset:2px}
  #vhSet .remap{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;margin-bottom:6px;border:1px solid rgba(216,222,232,.15);background:rgba(20,10,16,.55)}
  #vhSet .remap b{font-weight:400;color:#efe7d6;font-size:13px;letter-spacing:.05em}
  #vhSet .remap button{min-width:86px;background:linear-gradient(180deg,#2c111a,#14080d);color:#e7c982;border:1px solid rgba(231,201,130,.38);padding:6px 10px;font:inherit;font-size:12px;cursor:pointer;transition:border-color .2s,background .2s}
  #vhSet .remap button:hover{border-color:#e7c982;background:linear-gradient(180deg,#581426,#240810)}
  #vhSet .reset{background:linear-gradient(180deg,#2c111a,#14080d);color:#efe7d6;border:1px solid rgba(216,222,232,.34);padding:8px 14px;font:inherit;font-size:12px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;margin-top:8px}
  #vhSet .reset:hover{border-color:#e7c982;color:#fff}
  #vhSet .card{transform:scale(var(--vh-ui-scale,1));transform-origin:center}
  #title .menuBtns,#creator .row,#loader .row{scale:var(--vh-ui-scale,1)}
  #touch .b,#stick{scale:var(--vh-ui-scale,1)}
  @media (max-width:560px),(max-height:420px){#vhSet nav{flex-basis:98px}#vhSet nav button{padding:8px 10px;font-size:10.5px}#vhSet .sw{flex-basis:56px}#vhSet .t em{display:none}#vhSet footer span{display:none}}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  // Filtri SVG: luminosità → gradiente a più colori (nero → colore → luce)
  const svg = `<svg id="vhSvg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
  <filter id="vh-viola" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="0.37 0.74 0.14 0 0  0.37 0.74 0.14 0 0  0.37 0.74 0.14 0 0  0 0 0 1 0"/>
    <feComponentTransfer><feFuncR type="table" tableValues="0 0.08 0.24 0.50 0.85"/><feFuncG type="table" tableValues="0 0.02 0.07 0.20 0.58"/><feFuncB type="table" tableValues="0 0.17 0.40 0.74 1"/></feComponentTransfer></filter>
  <filter id="vh-rosso" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="0.37 0.74 0.14 0 0  0.37 0.74 0.14 0 0  0.37 0.74 0.14 0 0  0 0 0 1 0"/>
    <feComponentTransfer><feFuncR type="table" tableValues="0 0.16 0.78 1 1"/><feFuncG type="table" tableValues="0 0 0.03 0.80 1"/><feFuncB type="table" tableValues="0 0.01 0.05 0.80 1"/></feComponentTransfer></filter>
  </defs></svg>`;
  document.body.insertAdjacentHTML('beforeend', svg);

  const applyUiScale = () => {
    const scale = S.video.uiScale === 'small' ? 0.9 : S.video.uiScale === 'large' ? 1.15 : 1;
    document.documentElement.style.setProperty('--vh-ui-scale', scale);
  };
  const applyResolution = resolution => {
    const width = resolution === 'auto' ? '100vw' : `${Number(resolution.split('x')[0])}px`;
    document.documentElement.style.setProperty('--vh-game-max-width', width);
  };
  const apply = () => { if (S.video.theme) document.body.dataset.theme = S.video.theme; else delete document.body.dataset.theme; };
  apply();
  applyUiScale(); applyResolution(S.video.resolution);

  // Pannello
  const root = document.createElement('div'); root.id = 'vhSet'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Impostazioni');
  root.innerHTML = `<div class="card"><header><h2>Impostazioni</h2><button class="x" aria-label="Chiudi">✕</button></header>
    <div class="body"><nav><button class="on" data-cat="video">Video e Schermo</button><button data-cat="audio">Audio</button><button data-cat="controls">Controlli</button></nav>
    <div class="pane" id="vhPane"></div></div><footer><span>[O] apri/chiudi · ↑/↓ naviga · A/X conferma · [Esc] indietro</span><button type="button" class="exit-main">Esci al menu principale</button></footer></div>
    <div class="exit-confirm" hidden role="dialog" aria-modal="true" aria-label="Conferma uscita"><div class="exit-confirm-card"><h3>Tornare al menu principale?</h3><p>La partita verrà salvata prima di tornare alla schermata iniziale. Potrai riprendere dal tuo ultimo punto di riposo e mantenere i progressi salvati.</p><p class="exit-status" role="status"></p><div class="actions"><button type="button" data-exit="cancel">Annulla</button><button type="button" class="primary" data-exit="confirm">Salva ed esci</button></div></div></div>`;
  document.body.appendChild(root);
  const pane = root.querySelector('#vhPane');
  let category = 'video';
  const lastRender = new Map();
  let pendingVideo = null;
  let requestedDisplayChange = false;
  const syncControls = () => {
    if (window.game && window.game.input) window.game.input.applyControllerSettings(S.controls);
    if (window.game && window.game.input) window.game.input.saveControllerSettings();
    save();
  };
  const buttonName = index => {
    const names = ['A/✕','B/○','X/□','Y/△','LB/L1','RB/R1','LT/L2','RT/R2','Condividi','Menu','L3','R3','Su','Giù','Sinistra','Destra'];
    return names[index] || `Pulsante ${index}`;
  };
  let remapCapture = null;
  let remapWaitingForRelease = false;
  let remapPreviousButtons = [];
  const readGamepadButtons = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() || [] : [];
    return Array.from(pads, gp => gp ? Array.from(gp.buttons, b => !!b.pressed) : []);
  };
  const renderControls = () => {
    pane.textContent = '';
    const h = document.createElement('h3'); h.textContent = 'Controller';
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Regola la risposta delle levette o assegna i pulsanti del controller.';
    pane.append(h, p);
    const ranges = [
      ['deadzone','Zona morta','deadzona',0.05,0.4,0.01],
      ['sensitivity','Sensibilità movimento','movimento',0.25,2,0.05],
      ['lookSensitivity','Sensibilità visuale','visuale',0.25,2,0.05]
    ];
    ranges.forEach(([key,label,aria,min,max,step]) => {
      const block = document.createElement('div'); block.className = 'control';
      block.innerHTML = `<label for="vh-${key}">${label}<output></output></label><input id="vh-${key}" type="range" aria-label="${aria}" min="${min}" max="${max}" step="${step}">`;
      const input = block.querySelector('input'), out = block.querySelector('output');
      input.value = S.controls[key]; out.value = key === 'deadzone' ? `${Math.round(S.controls[key] * 100)}%` : `${S.controls[key].toFixed(2)}×`;
      input.oninput = () => { S.controls[key] = Number(input.value); out.value = key === 'deadzone' ? `${Math.round(S.controls[key] * 100)}%` : `${S.controls[key].toFixed(2)}×`; syncControls(); };
      pane.appendChild(block);
    });
    const actions = [
      ['interact','Conferma / Interagisci'],['cancel','Annulla'],['dash','Schivata'],
      ['attack','Attacco'],['sphere','Sfera d’anima'],['nova','Onda'],
      ['flask','Fiaschetta'],['inventory','Inventario'],['map','Mappa'],['options','Menu / Pausa']
    ];
    actions.forEach(([action,name]) => {
      const row = document.createElement('div'); row.className = 'remap';
      row.innerHTML = '<b></b><button type="button"></button>';
      row.querySelector('b').textContent = name;
      const btn = row.querySelector('button');
      const index = S.controls.remap[action];
      btn.textContent = Number.isInteger(index) ? buttonName(index) : 'Predefinito';
      btn.onclick = () => {
        remapCapture = action;
        remapPreviousButtons = readGamepadButtons();
        remapWaitingForRelease = remapPreviousButtons.some(buttons => buttons.some(Boolean));
        btn.textContent = 'Rilascia, poi premi…'; btn.focus();
      };
      pane.appendChild(row);
    });
    const reset = document.createElement('button'); reset.className = 'reset'; reset.textContent = 'Ripristina controlli predefiniti';
    reset.onclick = () => { remapCapture = null; remapWaitingForRelease = false; remapPreviousButtons = []; S.controls = { deadzone: 0.18, sensitivity: 1, lookSensitivity: 1, remap: {} }; syncControls(); renderControls(); };
    pane.appendChild(reset);
  };
  const renderAudio = () => {
    pane.textContent = '';
    const h = document.createElement('h3'); h.textContent = 'Uscita audio';
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Il gioco usa il dispositivo audio predefinito del sistema. Quando cuffie o altoparlanti cambiano, il browser gestisce il passaggio automaticamente.';
    const block = document.createElement('div'); block.className = 'control';
    block.innerHTML = '<label for="vh-master-volume">Volume generale<output></output></label><input id="vh-master-volume" type="range" min="0" max="1" step="0.01" aria-label="Volume generale">';
    const input = block.querySelector('input'), out = block.querySelector('output');
    input.value = S.audio.masterVolume; out.value = `${Math.round(S.audio.masterVolume * 100)}%`;
    input.oninput = () => {
      S.audio.masterVolume = Number(input.value);
      out.value = `${Math.round(S.audio.masterVolume * 100)}%`;
      if (window.AudioFX) AudioFX.setMasterVolume(S.audio.masterVolume);
      save();
    };
    pane.append(h, p, block);
  };
  const setVideoStatus = message => {
    const status = pane.querySelector('.video-status');
    if (status) status.textContent = message;
  };
  const displayAdapter = () => window.VhargothDisplayAdapter;
  const supportsDisplayMode = mode => {
    const adapter = displayAdapter();
    if (adapter && typeof adapter.supports === 'function' && adapter.supports(mode) &&
        typeof adapter.getMode === 'function' && typeof adapter.setMode === 'function') return true;
    return mode === 'windowed' || (mode === 'fullscreen' && document.fullscreenEnabled && !!document.documentElement.requestFullscreen);
  };
  const displayMode = () => {
    const adapter = displayAdapter();
    const mode = adapter && typeof adapter.getMode === 'function' ? adapter.getMode() : null;
    return ['windowed', 'fullscreen', 'borderless'].includes(mode) ? mode : document.fullscreenElement ? 'fullscreen' : 'windowed';
  };
  const applyDisplayMode = async mode => {
    const adapter = displayAdapter();
    if (adapter && typeof adapter.supports === 'function' && adapter.supports(mode) &&
        typeof adapter.getMode === 'function' && typeof adapter.setMode === 'function') {
      await adapter.setMode(mode);
      return;
    }
    if (mode === 'fullscreen') { await document.documentElement.requestFullscreen(); return; }
    if (mode === 'windowed' && document.fullscreenElement && document.exitFullscreen) { await document.exitFullscreen(); return; }
    if (mode !== 'windowed') throw new Error('Modalità non supportata da questo ambiente.');
  };
  const clearPendingVideo = () => {
    if (!pendingVideo) return;
    clearInterval(pendingVideo.interval);
    pendingVideo = null;
    pane.querySelectorAll('[data-video]').forEach(control => { control.disabled = false; });
    root.querySelectorAll('nav button').forEach(button => { button.disabled = false; });
  };
  const rollbackVideo = () => {
    if (!pendingVideo) return;
    const pending = pendingVideo;
    clearPendingVideo();
    if (pending.key === 'resolution') {
      S.video.resolution = pending.previous;
      applyResolution(pending.previous);
      const select = pane.querySelector('[data-video="resolution"]');
      if (select) select.value = pending.previous;
    } else if (pending.key === 'displayMode') {
      S.video.displayMode = pending.previous;
      const select = pane.querySelector('[data-video="displayMode"]');
      if (select) select.value = pending.previous;
      requestedDisplayChange = true;
      applyDisplayMode(pending.previous)
        .catch(error => setVideoStatus(`Ripristino visualizzazione non riuscito: ${error.message || 'richiesta rifiutata.'}`))
        .finally(() => { requestedDisplayChange = false; });
    }
    save();
    const confirmation = pane.querySelector('.video-confirm');
    if (confirmation) confirmation.hidden = true;
    setVideoStatus('Modifica non confermata: impostazione ripristinata.');
  };
  const confirmVideo = () => {
    if (!pendingVideo) return;
    const pending = pendingVideo;
    S.video[pending.key] = pending.next;
    clearPendingVideo();
    save();
    const confirmation = pane.querySelector('.video-confirm');
    if (confirmation) confirmation.hidden = true;
    setVideoStatus('Impostazione confermata e salvata.');
  };
  const beginVideoConfirmation = (key, previous, next) => {
    clearPendingVideo();
    pendingVideo = { key, previous, next, expires: Date.now() + 12000, interval: null };
    pane.querySelectorAll('[data-video]').forEach(control => { control.disabled = true; });
    root.querySelectorAll('nav button').forEach(button => { button.disabled = true; });
    const box = pane.querySelector('.video-confirm'), text = box.querySelector('p');
    const refresh = () => {
      const seconds = Math.max(0, Math.ceil((pendingVideo.expires - Date.now()) / 1000));
      text.textContent = `Conferma questa visualizzazione entro ${seconds} secondi. In caso contrario verrà ripristinata.`;
      if (seconds <= 0) rollbackVideo();
    };
    box.hidden = false;
    box.querySelector('[data-confirm="yes"]').onclick = confirmVideo;
    box.querySelector('[data-confirm="no"]').onclick = rollbackVideo;
    pendingVideo.interval = setInterval(refresh, 250);
    refresh();
    box.scrollIntoView({ block: 'nearest' });
    box.querySelector('[data-confirm="yes"]').focus();
  };
  const availableResolutions = () => {
    const w = Math.max(window.innerWidth || 0, screen.availWidth || 0);
    const h = Math.max(window.innerHeight || 0, screen.availHeight || 0);
    return [
      ['1280x720', '1280 × 720'], ['1600x900', '1600 × 900'], ['1920x1080', '1920 × 1080'],
      ['2560x1440', '2560 × 1440'], ['3840x2160', '3840 × 2160']
    ].filter(([value]) => {
      const [width, height] = value.split('x').map(Number);
      return width <= w && height <= h;
    });
  };
  const renderVideo = () => {
    pane.textContent = '';
    const h = document.createElement('h3'); h.textContent = 'Modalità schermo';
    const p = document.createElement('p'); p.className = 'hint';
    p.textContent = supportsDisplayMode('borderless')
      ? 'Le modalità disponibili dipendono dall’API del browser o del wrapper desktop. In finestra, il browser controlla i bordi e il ridimensionamento.'
      : 'Fullscreen usa l’API del browser. Finestra mantiene il gioco nel browser; la modalità senza bordi richiede un wrapper desktop. Per sicurezza, il browser richiede un nuovo gesto per riattivare fullscreen dopo il riavvio.';
    pane.append(h, p);
    const block = document.createElement('div'); block.className = 'control';
    block.innerHTML = '<label>Modalità schermo<select data-video="displayMode" aria-label="Modalità schermo"></select></label>';
    const mode = block.querySelector('select');
    [['windowed', 'Finestra'], ['fullscreen', 'Schermo intero (Fullscreen)'], ['borderless', supportsDisplayMode('borderless') ? 'Finestra senza bordi' : 'Finestra senza bordi (wrapper desktop — non supportata)']].forEach(([value, label]) => {
      const option = document.createElement('option'); option.value = value; option.textContent = label;
      option.disabled = !supportsDisplayMode(value);
      if (value === displayMode()) option.selected = true;
      mode.appendChild(option);
    });
    mode.onchange = async () => {
      const next = mode.value, previous = displayMode();
      if (next === 'fullscreen' || next === 'borderless') {
        if (!supportsDisplayMode(next)) {
          mode.value = previous;
          setVideoStatus('Questa modalità non è disponibile nell’ambiente corrente.');
          return;
        }
        try {
          requestedDisplayChange = true;
          await applyDisplayMode(next);
          mode.value = next;
          beginVideoConfirmation('displayMode', previous, next);
          requestedDisplayChange = false;
        } catch (error) {
          requestedDisplayChange = false;
          mode.value = previous;
          const needsActivation = window.game && window.game.input && window.game.input.gpActive &&
            navigator.userActivation && !navigator.userActivation.isActive;
          setVideoStatus(needsActivation
            ? 'Il browser richiede un clic o un tasto fisico per attivare Fullscreen; il controller può continuare a navigare le altre impostazioni.'
            : `Fullscreen non riuscito: ${error.message || 'richiesta rifiutata dal browser.'}`);
        }
      } else if (next === 'windowed') {
        clearPendingVideo();
        try {
          requestedDisplayChange = true;
          await applyDisplayMode('windowed');
        } catch (error) {
          setVideoStatus(`Impossibile uscire dalla modalità immersiva: ${error.message || 'richiesta rifiutata.'}`);
          mode.value = previous;
          return;
        } finally {
          requestedDisplayChange = false;
        }
        S.video.displayMode = 'windowed'; save(); mode.value = 'windowed';
        setVideoStatus('Modalità finestra applicata.');
      }
    };
    pane.appendChild(block);

    const confirm = document.createElement('div'); confirm.className = 'video-confirm'; confirm.hidden = true;
    confirm.innerHTML = '<p></p><button type="button" data-confirm="yes">Conferma</button><button type="button" data-confirm="no">Ripristina</button>';
    pane.appendChild(confirm);
    const status = document.createElement('p'); status.className = 'video-status'; status.setAttribute('role', 'status'); pane.appendChild(status);

    const resolutionHeading = document.createElement('h3'); resolutionHeading.textContent = 'Risoluzione dell’area di gioco';
    const resolutionHint = document.createElement('p'); resolutionHint.className = 'hint';
    resolutionHint.textContent = 'Il browser non può cambiare la risoluzione fisica del monitor. Il gioco usa un canvas logico 960 × 540 e ridimensiona l’area mantenendo 16:9; i valori indicano la dimensione CSS massima, non la risoluzione del display.';
    pane.append(resolutionHeading, resolutionHint);
    const resolutionBlock = document.createElement('div'); resolutionBlock.className = 'control';
    resolutionBlock.innerHTML = '<label>Dimensione massima<select data-video="resolution" aria-label="Risoluzione dell’area di gioco"></select></label>';
    const resolution = resolutionBlock.querySelector('select');
    [['auto', 'Adattiva (mantiene 16:9)'], ...availableResolutions()].forEach(([value, label]) => {
      const option = document.createElement('option'); option.value = value; option.textContent = label;
      resolution.appendChild(option);
    });
    resolution.value = Array.from(resolution.options).some(option => option.value === S.video.resolution) ? S.video.resolution : 'auto';
    resolution.onchange = () => {
      const previous = S.video.resolution, next = resolution.value;
      applyResolution(next);
      beginVideoConfirmation('resolution', previous, next);
    };
    pane.appendChild(resolutionBlock);

    const scaleHeading = document.createElement('h3'); scaleHeading.textContent = 'Scala dell’interfaccia';
    const scaleBlock = document.createElement('div'); scaleBlock.className = 'control';
    scaleBlock.innerHTML = '<label>Dimensione HUD e menu<select data-video="uiScale" aria-label="Scala dell’interfaccia"><option value="small">Piccola</option><option value="normal">Normale</option><option value="large">Grande</option></select></label>';
    const scale = scaleBlock.querySelector('select'); scale.value = S.video.uiScale;
    scale.onchange = () => { S.video.uiScale = scale.value; applyUiScale(); save(); };
    pane.append(scaleHeading, scaleBlock);

    const performanceHeading = document.createElement('h3'); performanceHeading.textContent = 'Prestazioni';
    const fpsBlock = document.createElement('div'); fpsBlock.className = 'control';
    fpsBlock.innerHTML = '<label>Limite FPS<select data-video="fps" aria-label="Limite degli FPS"><option value="30">30 FPS</option><option value="60">60 FPS</option><option value="120">120 FPS</option><option value="unlimited">Illimitati</option></select></label>';
    const fps = fpsBlock.querySelector('select'); fps.value = S.video.fps;
    fps.onchange = () => { S.video.fps = fps.value; lastRender.clear(); save(); };
    const fpsHint = document.createElement('p'); fpsHint.className = 'video-note';
    fpsHint.textContent = 'Il limite riduce i disegni a schermo; simulazione, movimento, animazioni, collisioni e IA continuano a usare il tempo trascorso. Il browser e la frequenza del display restano il limite superiore.';
    const vsync = document.createElement('p'); vsync.className = 'video-note';
    vsync.textContent = 'V-Sync: sincronizzazione gestita dal browser e dal compositore del sistema. Canvas 2D/WebGL non espongono un comando affidabile per forzarla o disattivarla, quindi non viene mostrato un interruttore fittizio.';
    pane.append(performanceHeading, fpsBlock, fpsHint, vsync);

    const themeHeading = document.createElement('h3'); themeHeading.textContent = 'Tonalità cromatica';
    const themeHint = document.createElement('p'); themeHint.className = 'hint';
    themeHint.textContent = 'Cambia i colori di tutto il gioco. Si attiva una tonalità alla volta: spegnendola si torna a quella predefinita.';
    pane.append(themeHeading, themeHint);
    for (const t of THEMES) {
      const on = S.video.theme === t.id;
      const row = document.createElement('div'); row.className = 'opt' + (on ? ' on' : ''); row.tabIndex = 0; row.setAttribute('role', 'switch'); row.setAttribute('aria-checked', on);
      row.innerHTML = '<span class="sw"></span><span class="t"><b></b><em></em></span><span class="tg"></span>';
      row.querySelector('.sw').style.background = t.sw; row.querySelector('b').textContent = t.name; row.querySelector('em').textContent = t.desc;
      const toggle = () => {
        if (pendingVideo) return;
        S.video.theme = (t.id && S.video.theme === t.id) ? '' : t.id;
        save(); apply(); renderVideo();
        const selected = Array.from(pane.querySelectorAll('.opt')).find(option => option.querySelector('b').textContent === (THEMES.find(theme => theme.id === S.video.theme) || THEMES[0]).name);
        if (selected) selected.focus();
      };
      row.onclick = toggle; row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
      pane.appendChild(row);
    }
  };
  const render = () => {
    pane.textContent = '';
    if (category === 'controls') { renderControls(); return; }
    if (category === 'audio') { renderAudio(); return; }
    renderVideo();
  };
  render();
  if (window.AudioFX) AudioFX.setMasterVolume(S.audio.masterVolume);
  root.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    category = b.dataset.cat;
    root.querySelectorAll('nav button').forEach(n => n.classList.toggle('on', n === b));
    render();
  });
  if (window.game && window.game.input) window.game.input.applyControllerSettings(S.controls);

  const open = v => {
    if (!v && pendingVideo) rollbackVideo();
    root.hidden = !v;
    if (window.game) window.game.paused = !!v;
    if (!v) { remapCapture = null; remapWaitingForRelease = false; remapPreviousButtons = []; }
    if (v) { render(); updateExitAvailability(); const f = pane.querySelector('select,button,.opt'); if (f) f.focus(); }
  };
  setInterval(() => {
    if (root.hidden || !remapCapture || !navigator.getGamepads) return;
    const pads = navigator.getGamepads() || [];
    const buttons = Array.from(pads, gp => gp ? Array.from(gp.buttons, b => !!b.pressed) : []);
    if (remapWaitingForRelease) {
      remapPreviousButtons = buttons;
      if (!buttons.some(pad => pad.some(Boolean))) remapWaitingForRelease = false;
      return;
    }
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i]; if (!gp) continue;
      for (let index = 0; index < gp.buttons.length; index++) {
        if (!buttons[i][index] || remapPreviousButtons[i]?.[index]) continue;
        S.controls.remap[remapCapture] = index;
        remapCapture = null;
        remapPreviousButtons = buttons;
        syncControls();
        renderControls();
        return;
      }
    }
    remapPreviousButtons = buttons;
  }, 80);
  const exitConfirm = root.querySelector('.exit-confirm');
  const exitStatus = root.querySelector('.exit-status');
  const exitButton = root.querySelector('.exit-main');
  const updateExitAvailability = () => {
    exitButton.disabled = !(window.game && window.game.player);
    exitButton.title = exitButton.disabled ? 'Avvia o carica una partita per utilizzare questa funzione.' : 'Salva la partita e torna al menu principale.';
  };
  exitButton.onclick = () => {
    updateExitAvailability();
    if (exitButton.disabled) return;
    exitStatus.textContent = '';
    exitConfirm.hidden = false;
    const confirmButton = exitConfirm.querySelector('[data-exit="confirm"]');
    if (confirmButton) confirmButton.focus();
  };
  exitConfirm.querySelector('[data-exit="cancel"]').onclick = () => {
    exitConfirm.hidden = true;
    exitButton.focus();
  };
  exitConfirm.querySelector('[data-exit="confirm"]').onclick = () => {
    exitStatus.textContent = 'Salvataggio in corso…';
    const detail = { complete: null };
    window.dispatchEvent(new CustomEvent('vhargoth:exit-to-title', { detail }));
    if (detail.complete === true) {
      exitConfirm.hidden = true;
      open(false);
      if (window.game) window.game.paused = true;
    } else {
      exitStatus.textContent = 'Impossibile completare il salvataggio. La partita è ancora aperta: riprova oppure annulla.';
    }
  };
  root.querySelector('.x').onclick = () => { exitConfirm.hidden = true; open(false); };
  root.addEventListener('pointerdown', e => { if (e.target === root) open(false); });
  // mentre il pannello è aperto i tasti non arrivano al gioco
  const block = e => {
    if (root.hidden) return;
    if (e.type === 'keydown' && e.code === 'Escape') {
      if (window.ControllerUI && window.ControllerUI.selectPopup) {
        window.ControllerUI.closeSelect(false);
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!exitConfirm.hidden) {
        exitConfirm.querySelector('[data-exit="cancel"]').click();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const hadPendingChange = !!pendingVideo;
      open(false);
      if (!hadPendingChange && displayMode() !== 'windowed') {
        requestedDisplayChange = true;
        applyDisplayMode('windowed')
          .then(() => { S.video.displayMode = 'windowed'; save(); })
          .catch(error => setVideoStatus(`Impossibile uscire dalla modalità immersiva: ${error.message || 'richiesta rifiutata.'}`))
          .finally(() => { requestedDisplayChange = false; });
      }
    }
    if (!['Tab', 'Enter', 'Space'].includes(e.code) || e.type === 'keyup') e.stopPropagation();
    if (e.code === 'KeyO') e.preventDefault();
  };
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyO' && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) { e.stopPropagation(); open(root.hidden); return; }
    block(e);
  }, true);
  window.addEventListener('keyup', block, true);
  const syncDisplayMode = () => {
    if (requestedDisplayChange) return;
    if (pendingVideo && pendingVideo.key === 'displayMode' && displayMode() !== pendingVideo.next) rollbackVideo();
    else if (!pendingVideo) {
      S.video.displayMode = displayMode();
      save();
      const select = pane.querySelector('[data-video="displayMode"]');
      if (select) select.value = S.video.displayMode;
    }
  };
  document.addEventListener('fullscreenchange', syncDisplayMode);
  window.addEventListener('vhargothdisplaychange', syncDisplayMode);

  // ingranaggio (in gioco) + voce nel menu iniziale
  const gear = document.createElement('button'); gear.id = 'vhGear'; gear.title = 'Impostazioni [O]'; gear.setAttribute('aria-label', 'Impostazioni'); gear.textContent = '⚙';
  gear.onclick = e => { e.stopPropagation(); open(true); gear.blur(); }; document.body.appendChild(gear);
  const mb = document.querySelector('.menuBtns');
  if (mb) { const b = document.createElement('button'); b.id = 'btnSettings'; b.style.setProperty('--k', '3'); b.textContent = 'Impostazioni'; b.onclick = () => open(true); mb.appendChild(b); }

  window.Settings = {
    get: () => S,
    renderDue: (now, channel = 'game') => {
      if (S.video.fps === 'unlimited') return true;
      const interval = 1000 / Number(S.video.fps);
      const previous = lastRender.get(channel) || 0;
      if (now - previous < interval) return false;
      lastRender.set(channel, now);
      return true;
    },
    open,
    toggle: () => open(root.hidden),
    isOpen: () => !root.hidden,
    themes: THEMES
  };
})();
