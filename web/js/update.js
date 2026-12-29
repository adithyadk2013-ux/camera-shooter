/* Camera Shooter - keeps itself up to date. The website, and the app made from it on a computer or iPhone, get a new
   version through sw.js. The Android app fetches it itself (Updates.java). Either way it waits here until nobody is
   playing, then the game opens again by itself, with everything you had. The Claude page needs none of this.       */
(function () {
  const CS = window.CS, AN = window.CSAndroid, $ = (id) => document.getElementById(id), store = CS.store;
  const native = Boolean(AN && AN.look && AN.renew), OFTEN = 15 * 60000;
  const web = () => CS.device.kind === 'web' && 'serviceWorker' in navigator && window.isSecureContext;

  /* sw.js asks whether this page can do it by itself. */
  if ('serviceWorker' in navigator && navigator.serviceWorker) navigator.serviceWorker.onmessage = (e) => { if (e.data === 'update?' && e.ports[0]) e.ports[0].postMessage('yes'); };

  (CS.ADDONS = CS.ADDONS || []).push({
    watchUpdates() {
      if (native) {
        /* found: it is on the phone, and can be opened. none: this is the newest. */
        window.onAndroidUpdate = (s) => { if (s === 'found') this.found(); else this.menu.versionNote(s === 'none' ? (CS.device.appFileOld ? 'The game is the newest. The app file around it is old, see below.' : 'This is the newest version.') : s === 'app' ? 'A newer app file is needed. Ask for it where you got this one.' : 'No internet right now.'); };
        AN.started();
      } else if (web()) {
        const sw = navigator.serviceWorker;
        /* The very first visit gets one too, but that is this version. */
        let had = Boolean(sw.controller);
        sw.addEventListener('controllerchange', () => { if (had) this.found(); had = true; });
        this.worker = sw.register('sw.js', { updateViaCache: 'none' }).catch(() => null);
      } else return;
      $('versionlook').hidden = false;
      this.lookedAt = Date.now();
      if (native) AN.look();
      const again = () => { if (!document.hidden && Date.now() - this.lookedAt > OFTEN) this.lookForUpdate(); };
      document.addEventListener('visibilitychange', again);
      setInterval(again, 60000);
      const was = store.get('cs2v');
      if (was && was !== CS.VERSION) this.menu.toast(`Updated to version ${CS.VERSION}`);
      if (was !== CS.VERSION) store.set('cs2v', CS.VERSION);
    },
    async lookForUpdate() {
      this.lookedAt = Date.now();
      if (this.newer) { this.menu.versionNote(this.idle ? 'Getting the new version\u2026' : 'The new version opens when this game is over.'); this.renew(); return; }
      if (native) { AN.look(); return; }
      const reg = await this.worker, note = (s) => this.menu.versionNote(s);
      if (!reg) { note('No internet right now.'); return; }
      try { await reg.update(); } catch (e) { note('No internet right now.'); return; }
      const next = reg.installing || reg.waiting;
      if (!next) { if (!this.newer) note('This is the newest version.'); return; }
      note('Getting the new version\u2026');
      next.addEventListener('statechange', () => { if (next.state === 'redundant' && !this.newer) note('That did not work. Try again later.'); });
    },
    /* A new version is here. */
    found() { if (this.newer) return; this.newer = true; this.menu.versionNote('Getting the new version\u2026'); this.renew(); },
    /* Never in the middle of anything: only from the first screen or Settings, with no game, no room, and nothing being typed. */
    get quiet() {
      const { menu, net } = this, on = document.activeElement;
      return this.idle && ['home', 'settings'].includes(menu.at) && !(net.link && net.link.code) && !this.seeking && !(on && /^(INPUT|TEXTAREA)$/.test(on.tagName) && on.type !== 'checkbox' && on.type !== 'range') && ['present', 'asked', 'call', 'daily'].every((id) => $(id).hidden);
    },
    renew() {
      clearTimeout(this.renewT);
      if (!this.newer || this.renewing) return;
      if (!this.quiet) { this.renewT = setTimeout(() => this.renew(), 5000); return; }
      /* Should it ever come round in circles, it stops. */
      const last = store.json('cs2re', []).filter((t) => Date.now() - t < 10 * 60000);
      if (last.length >= 3) return;
      this.renewing = true;
      store.set('cs2re', JSON.stringify([...last, Date.now()]));
      this.menu.toast('A new version is here. One moment\u2026');
      setTimeout(() => {
        if (!this.quiet) { this.renewing = false; this.renew(); return; }
        this.save();
        if (native) AN.renew(); else location.replace(location.pathname);
      }, 1400);
    },
  });
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    updateStart() {
      $('versionname').textContent = `Version ${CS.VERSION}. Owner: ${CS.OWNER}`;
      const { appFile, appFileOld } = CS.device;
      $('appfile').hidden = !appFile;
      $('appfile').textContent = `Android app file: ${appFile}. ${appFileOld ? `This file is old and cannot save ${appFile < '3.6' ? 'videos or photos' : 'photos'}. Install the newest one over it once. Your progress stays.` : 'It can save videos and photos.'}`;
      $('versionlook').addEventListener('click', () => { const { app } = this; app.sound.wake(); this.tap(); this.versionNote('Looking\u2026'); app.lookForUpdate(); });
    },
    versionNote(s) { $('versionnote').textContent = s; },
  });
})();
