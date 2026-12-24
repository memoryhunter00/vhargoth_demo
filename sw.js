// Service worker: la demo funziona offline dopo il primo caricamento.
// Pre-cache solo del "guscio" (HTML, CSS, JS, icone): sprite, fondali e musiche NON si scaricano qui, per non
// competere con Preload.js (che le scarica subito, in parallelo e con priorità); vengono salvati in cache man mano.
// Cambia CACHE a ogni versione, altrimenti i dispositivi tengono i file vecchi.
const CACHE = 'vhargoth-v0.5.43';
const SHELL = [
"./",
"index.html",
"play3d.html",
"manifest.webmanifest",
"css/style.css",
"css/title.css",
"lib/three.min.js",
"js/main.js",
"js/scenes/ArenaScene.js",
"js/scenes/CutsceneScene.js",
"js/scenes/SoulRiteScene.js",
"js/scenes/MenuScenes.js",
"js/scenes/WorldScene.js",
"js/systems/BossChallenge.js",
"js/systems/Save.js",
"js/systems/Checkpoints.js",
"js/systems/Soul.js",
"js/systems/Upgrades.js",
"js/render3d/Game3D.js",
"js/render3d/Models3D.js",
"js/render3d/Sprites3D.js",
"js/render3d/View3D.js",
"js/data/origins.js",
"js/data/items.js",
"js/data/lore.js",
"js/data/world.js",
"js/data/palazzo.js",
"js/data/zoneLoader.js",
"js/data/zones.js",
"js/core/Editor.js",
"js/entities/Entity.js",
"js/entities/Foes.js",
"js/data/roseSprites.js",
"js/entities/RoseFoes.js",
"assets/sprites/rose/regina.png",
"assets/sprites/rose/lupo.png",
"assets/sprites/rose/druido.png",
"assets/sprites/rose/cavaliere.png",
"js/entities/Player.js",
"js/entities/Projectile.js",
"js/entities/bosses/Boss.js",
"js/entities/bosses/Bosses.js",
"js/entities/bosses/ReginaRose.js",
"js/core/AsciiFX.js",
"js/core/Assets.js",
"js/core/AudioFX.js",
"js/core/Canopy.js",
"js/core/Collide.js",
"js/core/DeviceHelp.js",
"js/core/EnvFX.js",
"js/core/Awaken.js",
"js/core/SanctuaryAwakenFX.js",
"js/data/crystals.js",
"js/data/lightmaps.js",
"js/core/PetalFX.js",
"js/core/GardenFX.js",
"js/core/AtmosphereFX.js",
"js/core/FogGateFX.js",
"js/core/PassageFX.js",
"js/core/Game.js",
"js/core/GothicUI.js",
"js/core/Input.js",
"js/core/Manifest.js",
"js/core/Preload.js",
"js/core/Renderer2D.js",
"js/core/Settings.js",
"js/core/TitleBG.js",
"js/core/TitleFX.js",
"js/core/Touch.js",
"js/core/Utils.js",
"js/core/Version.js",
"assets/icons/icon-192.png",
"assets/icons/icon-512.png",
"assets/icons/icon-maskable-512.png"
];
const isMedia = u => /\/assets\/(sprites|backgrounds|audio)\//.test(u.pathname) || /\.(mp3|jpe?g|webp)$/i.test(u.pathname);
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => Promise.all(SHELL.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range') || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (isMedia(u)) {
      const hit = await c.match(r);
      if (hit) return hit;                                   // asset pesanti: dalla cache, senza riscaricarli ogni volta
      const net = await fetch(r);
      if (net && net.ok) c.put(r, net.clone());
      return net;
    }
    try {
      const net = await fetch(r);                            // codice/shell: network-first per aggiornamenti immediati
      if (net && net.ok) c.put(r, net.clone());
      return net;
    } catch (err) {
      const hit = await c.match(r);
      if (hit) return hit;
      throw err;
    }
  }));
});
