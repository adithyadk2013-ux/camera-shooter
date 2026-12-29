/* Camera Shooter - your best moment as a video, new in version 3.6. The replay plays once more, and what you see and hear is put
   on film: a picture 1280 by 720 with the name of the game on it. At the end you look at it and send it to your friends.
   It is made on your own phone and goes nowhere by itself. mp4.js tidies it up, so that WhatsApp and others take it.          */
(function () {
  const CS = window.CS, AN = window.CSAndroid, $ = (id) => document.getElementById(id), { clamp } = CS;
  const TYPES = ['video/mp4;codecs="avc1.42E01F,mp4a.40.2"', 'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const CARD = 1.9, NAME = 'camera-shooter-best-moment', wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* What this browser can make. Nothing: then there is no button for it. */
  CS.filmType = () => (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && MediaRecorder.isTypeSupported ? TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '' : '');
  const FONT = (px, weight = 700, wide = 88) => `${weight} ${px}px "Archivo", system-ui, sans-serif`;

  /* One film while it is being made. */
  CS.Film = class Film {
    constructor({ tall, sound, clip, name, place, site }) {
      Object.assign(this, { clip, name, place, site: String(site || '').replace(/^https?:\/\/|\/$/g, ''), end: 0, W: tall ? 720 : 1280, H: tall ? 1280 : 720 });
      const paper = (this.paper = Object.assign(document.createElement('canvas'), { width: this.W, height: this.H }));
      this.g = paper.getContext('2d', { alpha: false });
      this.top = tall ? 96 : 66; this.foot = tall ? 170 : 96;
      this.type = CS.filmType();
      this.stream = paper.captureStream(30);
      this.ears = sound.ears();
      if (this.ears) for (const t of this.ears.stream.getAudioTracks()) this.stream.addTrack(t);
      this.parts = [];
      this.rec = new MediaRecorder(this.stream, { mimeType: this.type, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128000 });
      this.rec.ondataavailable = (e) => { if (e.data && e.data.size) this.parts.push(e.data); };
      this.over = new Promise((done) => { this.rec.onstop = () => done(true); this.rec.onerror = () => done(false); });
    }
    start() { this.rec.start(); }
    text(text, x, y, px, { weight = 700, color = '#fff', align = 'left', most = this.W } = {}) {
      const { g } = this;
      g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = FONT(px, weight);
      const wide = g.measureText(text).width;
      if (wide > most) g.font = FONT(Math.floor((px * most) / wide), weight);
      g.fillText(text, x, y);
    }
    /* The picture in the middle, the bars around it. */
    draw(src, share) {
      const { g, W, H, top, foot, clip } = this, w = W, h = H - top - foot, k = Math.max(w / src.width, h / src.height), sw = w / k, sh = h / k, pad = 26;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, top, w, h);
      g.fillStyle = '#101416'; g.fillRect(0, 0, W, top); g.fillRect(0, H - foot, W, foot);
      g.fillStyle = '#d9402f'; g.fillRect(0, H - foot, W * clamp(share, 0, 1), 6); g.beginPath(); g.arc(pad + 11, top / 2, 11, 0, 7); g.fill();
      const tall = H > W, line = clip.line[0].toUpperCase() + clip.line.slice(1);
      this.text('Best moment', pad + 36, top / 2 + 2, 34, { weight: 800, most: W * 0.45 });
      this.text('Camera Shooter', W - pad, top / 2 + 2, 28, { align: 'right', color: '#cfd8d6', most: W * 0.4 });
      if (tall) { this.text(line, pad, H - foot + 62, 36, { most: W - pad * 2 }); this.text(this.name ? `${this.name}, ${this.place}` : this.place, pad, H - foot + 118, 28, { color: '#cfd8d6', most: W - pad * 2 }); } else { this.text(line, pad, H - foot / 2 + 3, 36, { most: W * 0.62 }); this.text(this.name ? `${this.name}, ${this.place}` : this.place, W - pad, H - foot / 2 + 3, 28, { align: 'right', color: '#cfd8d6', most: W * 0.3 }); }
      /* Kept for the last page. */
      this.last = src;
    }
    /* The last page: what this is, and where to play it. t: how long it is there. */
    card(t) {
      const { g, W, H } = this, k = clamp(t / 0.35, 0, 1), tall = H > W;
      if (!this.still) { this.still = Object.assign(document.createElement('canvas'), { width: W / 8, height: H / 8 }); this.still.getContext('2d').drawImage(this.paper, 0, 0, W / 8, H / 8); }
      g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(this.still, 0, 0, W, H);
      g.fillStyle = `rgba(16, 20, 22, ${0.35 + 0.5 * k})`; g.fillRect(0, 0, W, H);
      g.globalAlpha = k;
      const y = H / 2, big = tall ? 92 : 104;
      this.text('Camera Shooter', W / 2, y - 60 + (1 - k) * 24, big, { weight: 800, align: 'center', most: W - 80 });
      this.text(this.name ? `${this.name} dares you to beat this` : 'Can you beat this?', W / 2, y + 34, 40, { align: 'center', most: W - 80 });
      if (this.site) this.text(this.site, W / 2, y + 108, 32, { align: 'center', color: '#ffd23a', most: W - 60 });
      g.globalAlpha = 1;
    }
    async done(keep) {
      if (this.rec.state !== 'inactive') { try { this.rec.stop(); } catch (e) { /* it stopped by itself */ } }
      const well = await Promise.race([this.over, wait(8000).then(() => false)]);
      this.stream.getTracks().forEach((t) => t.stop());
      if (this.ears) this.ears.close();
      if (!keep || !well || !this.parts.length) return null;
      const kind = this.type.split(';')[0], raw = new Blob(this.parts, { type: kind });
      let blob = raw;
      if (kind === 'video/mp4') try { blob = new Blob([CS.tidyFilm(await raw.arrayBuffer())], { type: kind }); } catch (e) { console.warn('The video stays as it is:', e); }
      return new File([blob], `${NAME}.${kind === 'video/mp4' ? 'mp4' : 'webm'}`, { type: kind });
    }
  };

  /* What the game sounds like, for the film as well. */
  CS.Sound.prototype.ears = function () {
    const { ac, limit } = this;
    if (!ac || !ac.createMediaStreamDestination) return null;
    try { const to = ac.createMediaStreamDestination(); limit.connect(to); return { stream: to.stream, close: () => { try { limit.disconnect(to); } catch (e) { /* gone already */ } } }; } catch (e) { return null; }
  };

  /* ---------- giving it to somebody ---------- */
  const text64 = (buf) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  /* Every file gets its own name. With the same name twice, a phone stops and asks, or gives up. */
  const stamped = (name, d = new Date()) => { const two = (n) => String(n).padStart(2, '0'); return name.replace(/(\.\w+)$/, `-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}$1`); };
  Object.defineProperties(CS.device, Object.getOwnPropertyDescriptors({
    /* How a video or photo can leave from here: 'send' opens the list of apps, 'save' puts it on the device. old: an app file
       from before that. Its button stays, and says what is the matter. */
    async ways(file) {
      const still = /^image/.test(file.type);
      if (AN) { const can = still ? Boolean(AN.photos && AN.photos()) : Boolean(AN.filmSend); return { send: can, save: true, old: !can }; }
      if (this.kind === 'claude') { this.saver = this.saver || (await this.use('downloads')); return { send: false, save: Boolean(this.saver) }; }
      let send = false; try { send = Boolean(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { /* not here */ }
      return { send, save: true };
    },
    /* What the page says from the start. */
    wayWords(file, ways) {
      const thing = /^image/.test(file.type) ? 'photos' : 'videos';
      return ways.old ? `The game is new, but the app file on this phone is still ${this.appFile}, and that one cannot save ${thing}. "Look for an update" only changes the game. Install the newest app file over it once, your progress stays. Or play in Chrome, there Download works.` : !ways.send && !ways.save ? `This page cannot download ${thing}. Open the game in your browser instead.` : file.name.endsWith('webm') ? 'Some apps do not take videos from this browser. Chrome, Edge and Safari make better ones.' : '';
    },
    /* In pieces, because the app takes only words. */
    async handOver(file) {
      if (this.given === file) return true;
      AN.filmStart(file.type);
      for (let at = 0; at < file.size; at += 393216) { if (!AN.filmPart(text64(await file.slice(at, at + 393216).arrayBuffer()))) return false; await wait(0); }
      this.given = file;
      return true;
    },
    /* Gives back what to say about it. */
    async sendFilm(file, text) {
      const sad = 'That did not work. Download it, then send it from your gallery.';
      if (AN) try { return (await this.handOver(file)) && AN.filmSend(text) ? '' : sad; } catch (e) { console.warn(e); return sad; }
      const all = { files: [file], text };
      try { await navigator.share(navigator.canShare(all) ? all : { files: [file] }); return ''; } catch (e) { return e && e.name === 'AbortError' ? '' : sad; }
    },
    /* Puts it on the device. Always gives back something to say, and whether it is there now. It never throws. */
    async saveFilm(file) {
      try { const text = await (AN ? this.keepAndroid(file) : this.kind === 'claude' ? this.keepClaude(file) : this.keepWeb(file)); return { ok: /^Download(ed|ing)/.test(text), text, brief: AN && (await this.ways(file)).old ? `The app file on this phone is still ${this.appFile}. It is too old for this.` : text }; }
      catch (e) { console.warn('Not saved:', e); return { ok: false, text: `That did not work (${String((e && (e.message || e.name)) || 'no reason given').slice(0, 80)}). Try it again.` }; }
    },
    async keepAndroid(file) {
      const it = /^image/.test(file.type) ? 'photo' : 'video', ways = await this.ways(file), sad = `Android did not save the ${it}. Try again, or use "Send it to a friend".`;
      if (ways.old) return this.wayWords(file, ways);
      if (!(await this.handOver(file))) { this.given = null; return `There is no room for the ${it} on this phone. Make some space, then try again.`; }
      if (AN.filmSaves() && AN.filmSave()) return `Downloaded! Open your gallery: the ${it} is in the album Camera Shooter.`;
      /* Android 9 and older: Android asks where it should go. */
      if (AN.filmKeep) {
        const how = await new Promise((done) => {
          /* Android can forget to answer. Then the button must not wait for ever. */
          const back = () => { if (!document.hidden) setTimeout(() => done('?'), 15000); };
          document.addEventListener('visibilitychange', back);
          window.onAndroidKept = (h) => { document.removeEventListener('visibilitychange', back); done(h); };
          if (!AN.filmKeep()) window.onAndroidKept('no');
        });
        return how === 'yes' ? `Downloaded! The ${it} is where you put it.` : how === 'no' ? sad : `Not saved yet. Press Download again, then choose a place and press Save.`;
      }
      return AN.filmSend(CS.CONFIG.site) ? `Choose where the ${it} should go.` : sad;
    },
    async keepClaude(file) {
      const it = /^image/.test(file.type) ? 'photo' : 'video';
      try { await this.saver.save({ filename: stamped(file.name), data: file }); return `Downloaded! You find the ${it} in your gallery or your downloads.`; } catch (e) {
        const code = e && e.code;
        return code === 'declined' ? 'Not saved, because the question was answered with no. Press Download again to save it.' : code === 'rate_limited' ? 'Those were many downloads in a short time. Wait a minute, then press Download again.' : code === 'host_unavailable' ? 'The Claude app on this phone cannot download files. Open this page in your browser, then it works.' : 'That did not work here. Try it again.';
      }
    },
    async keepWeb(file) {
      const still = /^image/.test(file.type), it = still ? 'photo' : 'video', UA = navigator.userAgent;
      /* The little browsers inside other apps drop downloads without a word. */
      if (/; wv\)|FBAN|FBAV|Instagram/.test(UA)) return `This little browser cannot download. Open the game in ${/iPhone|iPad|iPod/.test(UA) ? 'Safari' : 'Chrome'}, then it works.`;
      /* On an iPhone only this way ends among your own videos and photos. */
      if (/iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1)) try { if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return `Did you tap "Save ${still ? 'Image' : 'Video'}"? Then it is in your Photos app.`; } } catch (e) { if (e && e.name === 'AbortError') return `Tap Download again, then "Save ${still ? 'Image' : 'Video'}" in the list.`; }
      const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: stamped(file.name) });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 600000);
      return this.touch ? `Downloading. Look in your gallery or in Files, under Downloads.` : `Downloaded! The ${it} is in your downloads. Now you can put it into WhatsApp.`;
    },
    /* The newest app can also show you where it went. */
    openFilm() { try { return Boolean(AN && AN.filmOpen && AN.filmOpen()); } catch (e) { return false; } },
    get opensFilm() { return Boolean(AN && AN.filmOpen); },
  }));

  /* ---------- in the game ---------- */
  (CS.ADDONS = CS.ADDONS || []).push({
    get canFilm() { return Boolean(this.clip) && Boolean(CS.filmType()); },
    /* The replay once more, and this time it is filmed. */
    filmIt() {
      if (!this.clip || this.reel || this.film || this.overlay !== 'over') return;
      if (this.filmed && this.filmed.clip === this.clip) { this.menu.filmPage(this.filmed.file); return; }
      const { clip, game } = this, back = () => { this.cover('over'); this.menu.show('over'); };
      let film;
      try {
        this.sound.wake();
        film = new CS.Film({ tall: innerHeight > innerWidth, sound: this.sound, clip, name: this.account.key ? this.name : '', place: CS.MAPS[game.world].name, site: this.link() || CS.CONFIG.site });
        film.start();
      } catch (e) { console.warn(e); if (film) film.done(false); this.menu.toast('This browser cannot make videos.'); return; }
      this.film = film;
      document.body.classList.add('filming');
      $('replayname').textContent = 'Filming'; $('replayskip').textContent = 'Stop';
      this.filmGone = () => { if (document.hidden) this.filmOff(back); };
      document.addEventListener('visibilitychange', this.filmGone);
      this.roll(() => {
        if (this.film !== film) { back(); return; }
        /* Stopped before the end. */
        if (!film.end) { this.filmOff(back); return; }
        this.filmReady(film, back);
      });
    },
    /* After every picture of the replay. Gives back true while the last page is on. */
    filmStep(dt) {
      const { film, reel } = this;
      if (!film || !reel) return false;
      if (!reel.done) { film.draw(this.renderer.domElement, reel.share); return false; }
      film.end += dt;
      film.card(film.end);
      return film.end < CARD;
    },
    filmOver() { this.film = null; document.body.classList.remove('filming'); $('replayname').textContent = 'Best moment'; $('replayskip').textContent = 'Skip'; document.removeEventListener('visibilitychange', this.filmGone); },
    /* Something else began. */
    filmStop() { const { film } = this; this.filmOver(); film.done(false); },
    filmOff(back) { if (!this.film) return; this.filmStop(); if (this.reel) this.reelOff(); back(); },
    async filmReady(film, back) {
      const { clip } = this;
      this.filmOver();
      back();
      this.menu.filmBusy(true);
      const file = await film.done(true).catch((e) => { console.warn(e); return null; });
      this.menu.filmBusy(false);
      if (this.clip !== clip || this.menu.at !== 'over') return;
      if (!file || !file.size) { this.menu.toast('The video did not work this time. Try again.'); return; }
      this.filmed = { clip, file };
      this.menu.filmPage(file);
    },
    /* What goes with it. */
    get filmWords() { const line = this.clip ? this.clip.line : 'my best moment'; return `My best moment in Camera Shooter: ${line}. Play it for free: ${this.link() || CS.CONFIG.site}`; },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    filmStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn(); });
      tap('filmgo', () => app.filmIt());
      this.giver({ save: 'filmsave', send: 'filmsend', note: 'filmnote', out: 'filmout', name: 'Download video', file: () => this.reelFile, words: () => app.filmWords });
      tap('filmcopy', async () => { $('filmnote').textContent = (await CS.device.copy(app.filmWords)) ? 'Copied. Paste it under the video.' : 'That did not work.'; });
    },
    /* The buttons that give a video or a photo away. Whatever happens, you see that something happens: on the button,
       next to it, and in a line on top of everything.                                                              */
    giver(q) {
      const { app } = this, save = $(q.save), word = save.lastElementChild, say = (text, brief = text) => { $(q.note).textContent = text; if (text) this.toast(brief, 4500); };
      const calm = (b, fn) => async () => { if (b.disabled) return; app.sound.wake(); this.tap(); b.disabled = true; try { await fn(); } catch (e) { console.warn(e); say('That did not work. Try it again.'); } finally { b.disabled = false; if (document.activeElement === document.body) b.focus({ preventScroll: true }); } };
      save.addEventListener('click', calm(save, async () => {
        if (save.dataset.open) { if (!CS.device.openFilm()) { delete save.dataset.open; word.textContent = q.name; say('Open your gallery. It is in the album Camera Shooter.'); } return; }
        const file = q.file();
        word.textContent = 'Saving'; $(q.note).textContent = '';
        /* One picture first, so that you see the word before the work begins. */
        await new Promise((go) => { requestAnimationFrame(() => setTimeout(go, 30)); setTimeout(go, 300); });
        const { ok, text, brief } = await CS.device.saveFilm(file);
        if (q.file() !== file) return;
        if (ok && CS.device.opensFilm) save.dataset.open = '1';
        word.textContent = !ok ? q.name : save.dataset.open ? 'Saved. Open it' : 'Downloaded';
        save.classList.toggle('done', ok);
        say(text, brief);
      }));
      $(q.send).addEventListener('click', calm($(q.send), async () => { $(q.note).textContent = ''; say(await CS.device.sendFilm(q.file(), q.words())); }));
      $(q.out).addEventListener('click', () => { this.tap(); if (app.newerFile) this.toFilePage(); else location.href = CS.CONFIG.site; });
      (this.givers = this.givers || {})[q.save] = q;
    },
    /* A new file on the page: the buttons start again. */
    giveNew(id, file, ways) {
      const q = this.givers[id], save = $(q.save);
      delete save.dataset.open; save.classList.remove('done'); save.lastElementChild.textContent = q.name;
      $(q.send).hidden = !ways.send; save.hidden = !ways.save; $(q.out).hidden = !ways.old;
      $(q.out).textContent = this.app.newerFile ? 'Get the newest app file' : 'Open the game in Chrome';
      $(q.note).textContent = CS.device.wayWords(file, ways);
    },
    filmBusy(on) { $('filmgo').disabled = on; $('filmgo').lastChild.textContent = on ? 'One moment' : 'Video'; },
    async filmPage(file) {
      const box = $('filmview');
      this.reelFile = file;
      if (box.src) URL.revokeObjectURL(box.src);
      const ways = await CS.device.ways(file);
      box.src = URL.createObjectURL(file);
      box.classList.toggle('tall', innerHeight > innerWidth);
      this.giveNew('filmsave', file, ways);
      this.open('clip');
      box.play().catch(() => { /* a tap starts it */ });
    },
    filmAway() { const box = $('filmview'); if (!box.paused) box.pause(); },
  });
})();
