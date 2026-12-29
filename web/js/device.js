/* Camera Shooter - everything that depends on where the game is running:
   inside Claude, inside the Android app, or in an ordinary browser.        */
(function () {
  const CS = window.CS, AN = window.CSAndroid;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const store = {
    get(k, or) { try { const v = localStorage.getItem(k); return v === null ? or : v; } catch (e) { return or; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window: play on without saving */ } },
    json(k, or) { try { const v = JSON.parse(store.get(k, 'null')); return v === null || v === undefined ? or : v; } catch (e) { return or; } },
  };
  CS.store = store;

  const touch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);

  CS.device = {
    kind: window.claude && window.claude.use ? 'claude' : AN ? 'android' : 'web',
    touch,
    sensors: false,
    /* The Android app file around the game. The game in it renews itself, the file only when you install a newer one.
       Old ones do not say which they are, but every one can do something that the one before could not.              */
    get appFile() {
      if (!AN) return '';
      try { if (AN.version) return String(AN.version()); } catch (e) { /* work it out */ }
      return AN.filmOpen ? '3.9.1' : AN.photos ? '3.8.0' : AN.filmSend ? '3.6.0' : '2.7.1';
    },
    get appFileOld() { return Boolean(AN) && !AN.photos; },

    async use(name) {
      if (this.kind !== 'claude') return null;
      try { return await window.claude.use(name); } catch (e) { return null; }
    },

    /* Looks up, without asking anybody, what this page may use. */
    async peek() {
      if (this.kind !== 'claude') return;
      this.gate = await this.use('permissions');
      if (this.gate) for (const w of ['camera', 'motion']) try { this.states[w] = await this.gate.state(w); } catch (e) { this.states[w] = 'unavailable'; }
    },
    states: {},
    /* Is it even worth offering? */
    can(what) { return this.kind !== 'claude' || !this.gate || !['unavailable', 'denied'].includes(this.states[what]); },

    /* Asks for the camera and motion sensors. Must be called straight from a tap.
       In Claude, saying yes for the first time reloads the page.                  */
    async allow(camera, motion) {
      const got = { camera: false, motion: false }, claude = this.kind === 'claude';
      /* Apple's own question only works in the same instant as the tap, so it goes first. */
      const askApple = () => { const list = []; for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) if (E && E.requestPermission) list.push(E.requestPermission().catch(() => 'denied')); return Promise.all(list).then((a) => a.every((v) => v === 'granted')); };
      let apple = motion && (!claude || this.states.motion === 'granted') ? askApple() : null;
      if (claude) {
        if (!this.gate) await Promise.race([this.peek(), wait(3000)]);
        if (!this.gate) return got;
        const ask = [camera && 'camera', motion && 'motion'].filter((w) => w && !['granted', 'unavailable', 'denied'].includes(this.states[w]));
        if (ask.length) {
          try { sessionStorage.setItem('cs2back', '1'); } catch (e) { /* only a nicety */ }
          try { await this.gate.request(ask); } catch (e) { /* said no */ }
          await this.peek();
          try { sessionStorage.removeItem('cs2back'); } catch (e) { /* only a nicety */ }
          if (motion && this.states.motion === 'granted') apple = askApple();
        }
        got.camera = Boolean(camera) && this.states.camera === 'granted';
      } else got.camera = Boolean(camera);
      got.motion = Boolean(apple && (await Promise.race([apple, wait(20000)])));
      return got;
    },

    async openCamera(video) {
      if (video.srcObject && video.srcObject.active) return true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
      const tries = [{ facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, true];
      for (const v of tries) {
        try {
          const s = await navigator.mediaDevices.getUserMedia({ video: v, audio: false });
          video.srcObject = s;
          await video.play().catch(() => {});
          for (let i = 0; i < 40 && !video.videoWidth; i++) await wait(50);
          return true;
        } catch (e) { this.cameraError = e && e.name; if (e && (e.name === 'NotAllowedError' || e.name === 'NotFoundError')) return false; }
      }
      return false;
    },
    closeCamera(video) { const s = video.srcObject; if (s) s.getTracks().forEach((t) => t.stop()); video.srcObject = null; },

    buzz(ms) {
      if (AN) { try { AN.buzz(typeof ms === 'number' ? ms : ms[0]); } catch (e) { /* no motor */ } return; }
      if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not allowed here */ }
    },

    async fill() {
      if (AN || !this.touch) return;
      const d = document.documentElement;
      try { if (!document.fullscreenElement && d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { return; }
      try { await screen.orientation.lock('landscape'); } catch (e) { /* phones that cannot, play upright */ }
    },
    async awake(on) {
      if (AN) return;
      try {
        if (on && !this.lock && navigator.wakeLock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); }
        if (!on && this.lock) await this.lock.release();
      } catch (e) { /* the screen may dim, nothing worse */ }
    },

    async copy(text) {
      if (AN) { try { AN.copy(text); return true; } catch (e) { /* try the usual way */ } }
      try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* older way below */ }
      const t = document.createElement('textarea');
      t.value = text; t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      return ok;
    },
    /* Returns 'shared', 'copied' or ''. */
    async share(text, url) {
      if (AN) { try { AN.share(url ? text + ' ' + url : text); return 'shared'; } catch (e) { /* copy instead */ } }
      if (navigator.share && this.touch && this.kind !== 'claude') try { await navigator.share(url ? { text, url } : { text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'shared'; }
      return (await this.copy(url ? text + ' ' + url : text)) ? 'copied' : '';
    },
  };
})();
