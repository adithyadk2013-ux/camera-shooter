/* Camera Shooter - keeps a copy of the game on the phone, so it opens without internet.
   tools/build.js fills in the two lines below. Run it after changing any file.          */
const VERSION = '05cfeabb52';
const FILES = ["css/style.css","fonts/archivo.woff2","icons/apple-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","js/account.js","js/alive.js","js/aliveshow.js","js/appfile.js","js/arsenal.js","js/asks.js","js/base.js","js/behind.js","js/blocks.js","js/bombshow.js","js/book.js","js/bosses.js","js/bosses2.js","js/bosses3.js","js/bosses4.js","js/bosses5.js","js/bosses6.js","js/bow.js","js/breach.js","js/breachshow.js","js/build.js","js/bullets.js","js/bus.js","js/charms.js","js/clanhouse.js","js/clans.js","js/codes.js","js/config.js","js/controls.js","js/crew.js","js/crowd.js","js/cups.js","js/daily.js","js/data.js","js/days.js","js/device.js","js/diner.js","js/duo.js","js/duoshow.js","js/emotes.js","js/events.js","js/extras.js","js/extrashow.js","js/feasts.js","js/film.js","js/finds.js","js/fold.js","js/foldshow.js","js/fort.js","js/friends.js","js/fx.js","js/gadgets.js","js/gadgetshow.js","js/gaze.js","js/giant.js","js/gifts.js","js/glow.js","js/guns.js","js/hall.js","js/heist.js","js/held.js","js/hide.js","js/horde.js","js/hotbomb.js","js/hud.js","js/input.js","js/king.js","js/lands.js","js/lands2.js","js/lands3.js","js/lands4.js","js/last.js","js/lava.js","js/link-claude.js","js/link-firebase.js","js/main.js","js/maker.js","js/mark.js","js/mates.js","js/menu.js","js/mirror.js","js/mix.js","js/models.js","js/modes.js","js/movers.js","js/mp4.js","js/music.js","js/net.js","js/newguns.js","js/news.js","js/newyear.js","js/numbers.js","js/ogre.js","js/own.js","js/pace.js","js/packs.js","js/paint.js","js/painter.js","js/party.js","js/party2.js","js/party3.js","js/party4.js","js/photo.js","js/places.js","js/places10.js","js/places2.js","js/places3.js","js/places4.js","js/places5.js","js/places6.js","js/places7.js","js/places8.js","js/places9.js","js/plans.js","js/players.js","js/prizes.js","js/progress.js","js/props.js","js/quest.js","js/race.js","js/range.js","js/reach.js","js/record.js","js/replay.js","js/rescue.js","js/road.js","js/rules.js","js/scenes-diner.js","js/scenes-tower.js","js/scenes-town.js","js/scenes.js","js/secrets.js","js/shapes.js","js/shop.js","js/snow.js","js/sound.js","js/sprays.js","js/staff.js","js/stage.js","js/steps.js","js/suits.js","js/tasks.js","js/teams.js","js/toss.js","js/tower.js","js/traps.js","js/trapshow.js","js/treats.js","js/tunes.js","js/update.js","js/view.js","js/wars.js","js/wear.js","js/wheel.js","js/wild.js","js/wins.js","js/world.js","manifest.webmanifest","maps/arena.jpg","maps/bedroom.jpg","maps/candy.jpg","maps/castle.jpg","maps/deep.jpg","maps/desert.jpg","maps/hospital.jpg","maps/house.jpg","maps/islands.jpg","maps/jungle.jpg","maps/mall.jpg","maps/mine.jpg","maps/moon.jpg","maps/museum.jpg","maps/neon.jpg","maps/orbit.jpg","maps/park.jpg","maps/pixel.jpg","maps/school.jpg","maps/ship.jpg","maps/stadium.jpg","maps/station.jpg","maps/times.jpg","maps/train.jpg","maps/volcano.jpg","modes/base.jpg","modes/bomb.jpg","modes/bus.jpg","modes/cup.jpg","modes/diner.jpg","modes/duel.jpg","modes/fight.jpg","modes/flag.jpg","modes/ghost.jpg","modes/giant.jpg","modes/guns.jpg","modes/heist.jpg","modes/hide.jpg","modes/infect.jpg","modes/king.jpg","modes/last.jpg","modes/lava.jpg","modes/mix.jpg","modes/own.jpg","modes/paint.jpg","modes/quick.jpg","modes/range.jpg","modes/rush.jpg","modes/snow.jpg","modes/tower.jpg","modes/waves.jpg","vendor/firebase.min.js","vendor/three.min.js"];

const NAME = 'camera-shooter-' + VERSION;
let began = 0;
self.addEventListener('install', (e) => {
  began = Date.now();
  e.waitUntil(caches.open(NAME)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  const done = (async () => {
    const old = (await caches.keys()).filter((n) => n.startsWith('camera-shooter-') && n !== NAME);
    await Promise.all(old.map((n) => caches.delete(n)));
    await self.clients.claim();
    return old.length > 0;
  })();
  e.waitUntil(done);
  /* Not something to wait for here: a page that opens again needs this worker to be ready first. */
  done.then((update) => { if (update && began && Date.now() - began < 9000) return wake(); }).catch(() => {});
});
/* A page from 2.7.1 on opens again by itself, when nobody is playing (update.js). One from before that knows nothing of
   updates: if it was only just opened, open it again as the new version. Not one that somebody came to for a room. */
async function wake() {
  for (const c of await self.clients.matchAll({ type: 'window' })) {
    if (new URL(c.url).hash) continue;
    const { port1, port2 } = new MessageChannel();
    const knows = await new Promise((ok) => { port1.onmessage = () => ok(true); setTimeout(() => ok(false), 700); c.postMessage('update?', [port2]); });
    if (!knows) await c.navigate(c.url).catch(() => {});
  }
}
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
