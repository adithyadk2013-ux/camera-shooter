/* Camera Shooter - keeps a copy of the game on the phone, so it opens without internet.
   tools/build.js fills in the two lines below. Run it after changing any file.          */
const VERSION = '026d373c6c';
const FILES = ["css/style.css","fonts/archivo.woff2","icons/apple-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","js/account.js","js/arsenal.js","js/bosses.js","js/config.js","js/controls.js","js/crew.js","js/data.js","js/device.js","js/emotes.js","js/events.js","js/friends.js","js/fx.js","js/guns.js","js/hud.js","js/input.js","js/link-claude.js","js/link-firebase.js","js/main.js","js/maker.js","js/menu.js","js/models.js","js/movers.js","js/net.js","js/party.js","js/places.js","js/plans.js","js/progress.js","js/props.js","js/range.js","js/rescue.js","js/rules.js","js/shapes.js","js/shop.js","js/sound.js","js/staff.js","js/teams.js","js/view.js","js/wheel.js","js/world.js","manifest.webmanifest","maps/arena.jpg","maps/desert.jpg","maps/jungle.jpg","maps/moon.jpg","maps/neon.jpg","maps/station.jpg","vendor/firebase.min.js","vendor/three.min.js"];

const NAME = 'camera-shooter-' + VERSION;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(NAME)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((all) => Promise.all(all.filter((n) => n.startsWith('camera-shooter-') && n !== NAME).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', self.location);
  if (e.request.method !== 'GET' || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  const saved = () => caches.open(NAME).then((c) => c.match(url.pathname === home.pathname ? 'index.html' : e.request, { ignoreSearch: true }));
  /* The settings file is looked up fresh, so a change to it reaches everyone at once. */
  if (url.pathname.endsWith('/js/config.js')) {
    e.respondWith((async () => {
      const slow = new Promise((ok, no) => setTimeout(no, 3000));
      try { const r = await Promise.race([fetch(e.request, { cache: 'no-cache' }), slow]); if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put(e.request, copy))); return r; } } catch (x) { /* no internet */ }
      return (await saved()) || fetch(e.request);
    })());
    return;
  }
  e.respondWith(saved().then((r) => r || fetch(e.request)));
});
