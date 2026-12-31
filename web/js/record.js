/* Camera Shooter - records everything, new in version 4.2.1. Press Record on the first screen, and all you see and hear goes into
   a video: menus, maps, matches, one after the other. It goes on until you press stop or close the game, and then it saves itself:
   in the gallery on a phone, in the downloads on a computer. It stays on your device and goes nowhere by itself.
   The picture comes from the game, painter.js draws the menus on top, mp4.js (LongFilm) makes it an ordinary video.                   */
(function () {
  const CS = window.CS, AN = window.CSAndroid, $ = (id) => document.getElementById(id), { clamp } = CS, store = CS.store;
  const FPS = 30, NAME = 'camera-shooter-video', wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* The app file from 4.2.1 on writes a video of any length straight into the gallery. Older ones take 60 MB at a time. */
  const native = Boolean(AN && AN.tapeOpen), older = Boolean(AN) && !native;
  const UA = navigator.userAgent, apple = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), phone = apple || /Android|Mobile/.test(UA), chrome = /Chrome\//.test(UA) && !/; wv\)|FBAN|FBAV|Instagram/.test(UA);

  /* What this browser can make. big: more than 1280 by 720. The first that works is the best. */
  const kinds = (big) => { const v = [...(big ? ['avc1.640028', 'avc1.4D4028', 'avc1.42E028'] : ['avc1.42E01F', 'avc1.42E01E']), 'avc1']; return [...v.map((c) => `video/mp4;codecs="${c},mp4a.40.2"`), ...v.map((c) => `video/mp4;codecs="${c},opus"`), 'video/mp4', 'video/webm;codecs="vp8,opus"', 'video/webm']; };
  const can = () => Boolean(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && MediaRecorder.isTypeSupported);
  CS.recTypes = (big) => (can() ? kinds(big).filter((t) => MediaRecorder.isTypeSupported(t)) : []);
  /* How big the video gets: the shape of the window, never more than a phone can put on film. */
  CS.recSize = (w, h, { big = false, ratio = 1 } = {}) => {
    const most = big ? 2073600 : 921600, k = Math.min(Math.sqrt(most / (w * h)), big ? Math.max(1, ratio) : 9), even = (n) => Math.max(2, Math.floor((n * k) / 2 + 0.01) * 2);
    if (big) return [even(w), even(h)];
    /* A phone wants both sides in steps of 16. Of all those, the one with the shape most like the window. */
    let best = null, least = 9;
    for (let b = Math.ceil((h * k) / 16) * 16, n = 0; n < 9 && b > 0; n++, b -= 16) for (const a of [Math.floor, Math.ceil].map((f) => f((b * w) / h / 16) * 16)) {
      const off = Math.abs((a * h) / (b * w) - 1) + (1 - (a * b) / most) * 0.05;
      if (a > 0 && a * b <= most && off < least) { least = off; best = [a, b]; }
    }
    return best;
  };
  CS.recClock = (s) => { const n = (v) => String(v).padStart(2, '0'); s = Math.floor(s); return s < 3600 ? `${Math.floor(s / 60)}:${n(s % 60)}` : `${Math.floor(s / 3600)}:${n(Math.floor(s / 60) % 60)}:${n(s % 60)}`; };

  /* ---------- where it goes ---------- */
  const text64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  const bytes = async (d) => (d instanceof Blob ? new Uint8Array(await d.arrayBuffer()) : d);

  /* Straight into the gallery of an Android phone, piece by piece. */
  class Phone {
    constructor() { this.most = 3.9e9; }
    async open(type) {
      let how = AN.tapeOpen(type);
      if (how === 'ask') how = await new Promise((done) => { window.onAndroidTape = done; });
      if (how !== 'yes') throw new Error('closed');
    }
    async add(data) { const b = await bytes(data); for (let i = 0; i < b.length; i += 393216) if (!AN.tapeAdd(text64(b.subarray(i, i + 393216)), i === 0)) throw new Error('full'); }
    /* The list of what is where. From now on the video can be watched, even if nothing else comes. */
    seal(list, last) { if (list) for (let i = 0; i < list.length; i += 393216) if (!AN.tapeAdd(text64(list.subarray(i, i + 393216)), i === 0)) return false; return AN.tapeSeal(list ? list.length : 0, Boolean(last)); }
    drop() { AN.tapeDrop(); }
  }

  /* On a shelf in the browser, so that a video is still there after the game was closed in the middle of it. */
  const ask = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
  const open = () => { const r = indexedDB.open('cs2film', 1); r.onupgradeneeded = () => { r.result.createObjectStore('bits', { autoIncrement: true }); r.result.createObjectStore('note'); }; return ask(r); };
  const FREE = 'cs2film';
  class Shelf {
    constructor() { this.bits = []; this.keys = []; this.most = older ? 55e6 : 1.9e9; }
    async open(type) {
      this.type = type.split(';')[0]; this.bits = []; this.keys = [];
      try {
        this.db = await Promise.race([open(), wait(3000).then(() => { throw new Error('slow'); })]);
        /* As long as this window holds on to it, no other one thinks it was left behind. And if another one is recording, this one uses the memory. */
        if (navigator.locks && !this.let && !(await new Promise((got) => { navigator.locks.request(FREE, { ifAvailable: true }, (l) => { got(Boolean(l)); return l ? new Promise((done) => { this.let = done; }) : null; }).catch(() => got(false)); }))) throw new Error('taken');
        const t = this.db.transaction(['bits', 'note'], 'readwrite'); t.objectStore('bits').clear(); t.objectStore('note').clear(); await ask(t.objectStore('note').put({ type: this.type, at: Date.now() }, 'now'));
      } catch (e) { this.db = null; }
    }
    /* moof and head: what the list at the end is made from. apart: here a new file begins. */
    async add(data, moof, head, apart) {
      const i = this.bits.length, bit = data instanceof Blob ? data : new Blob([data]), own = this.bits;
      own.push(bit);
      if (!this.db) return;
      try {
        const key = await ask(this.db.transaction('bits', 'readwrite').objectStore('bits').add({ data: bit, moof, head, apart }));
        this.keys.push(key);
        /* The one on the shelf takes the place of the one in the memory. */
        const q = await ask(this.db.transaction('bits').objectStore('bits').get(key));
        if (own[i] === bit && q && q.data.size === bit.size) own[i] = q.data;
      } catch (e) { if (e && e.name === 'QuotaExceededError') throw new Error('full'); console.warn('Only in the memory now:', e); this.db = null; }
    }
    file(top, list) { return new File([...(top ? [top] : []), ...this.bits, ...(list ? [list] : [])], `${NAME}.${this.type === 'video/mp4' ? 'mp4' : 'webm'}`, { type: this.type }); }
    /* Begins with a new part. The old one goes from the shelf when it is surely saved. */
    turn() { const { keys } = this; this.bits = []; this.keys = []; return () => { if (this.db && keys.length) try { this.db.transaction('bits', 'readwrite').objectStore('bits').delete(IDBKeyRange.bound(keys[0], keys[keys.length - 1])); } catch (e) { /* closed already */ } }; }
    done() { if (this.let) this.let(); if (this.db) try { this.db.transaction('note', 'readwrite').objectStore('note').put({ type: this.type, done: true }, 'now'); } catch (e) { /* closed already */ } }

    /* What was left behind when the game was closed: finished videos, or nothing. */
    static async left() {
      if (!window.indexedDB) return null;
      const free = () => (navigator.locks ? navigator.locks.request(FREE, { ifAvailable: true }, (l) => Boolean(l)) : true);
      if (!(await free())) return null;
      const db = await open(), get = (n) => db.transaction(n).objectStore(n), note = await ask(get('note').get('now'));
      if (!note || note.done) { if (note) Shelf.clear(db); db.close(); return null; }
      const all = await ask(get('bits').getAll()), files = [];
      let tape = null, mine = [];
      const shut = () => { const shelf = Object.assign(new Shelf(), { type: note.type, bits: mine }), list = tape && tape.tail(); if (mine.length && (!tape || list)) files.push(shelf.file(tape ? tape.top : null, list)); mine = []; };
      for (const q of all) {
        if (q.apart) { shut(); tape = null; }
        if (q.head && !(tape && tape.begin(q.head))) { shut(); tape = new CS.LongFilm(q.head); }
        if (q.moof) tape.take(q.moof, q.data.size);
        mine.push(q.data);
      }
      shut();
      return { files, sent: note.sent, forget: () => Shelf.clear(db) };
    }
    static clear(db) { try { const t = db.transaction(['bits', 'note'], 'readwrite'); t.objectStore('bits').clear(); t.objectStore('note').clear(); } catch (e) { /* next time */ } }
  }
  CS.Shelf = Shelf;
  /* A cookie without a date is gone when the whole browser is closed. Then a download that had just begun is gone too. */
  const COOKIE = 'cs2film=1', cookie = (on) => { document.cookie = `cs2film=1; path=/; SameSite=Lax${on ? '' : '; max-age=0'}${location.protocol === 'https:' ? '; Secure' : ''}`; };

  /* An old app file has one place for all videos and photos, so one after the other. */
  if (older) { let line = Promise.resolve(); for (const k of ['saveFilm', 'sendFilm']) { const was = CS.device[k]; CS.device[k] = function (...a) { const r = line.then(() => was.apply(this, a)); line = r.catch(() => {}); return r; }; } }

  /* ---------- the camera ---------- */
  CS.Recorder = class Recorder {
    constructor(app) {
      Object.assign(this, { app, tries: 0, ran: 0, got: 0, part: 1, at: -1e9, next: 0, cost: 4, dirty: true, queue: Promise.resolve(), turns: Promise.resolve() });
      this.big = !phone && !['tiny', 'low'].includes(app.level);
      this.painter = new CS.Painter(); this.painter.onready = () => { this.dirty = true; };
      this.painter.skip = new Set([$('recgo'), $('recpill')]);
      this.canvas = () => document.createElement('canvas');
    }
    make() {
      /* In a phone's browser the first screen may be upright, but you play sideways. So the video is sideways. */
      const flat = phone && !apple, a = innerWidth, b = innerHeight, [W, H] = CS.recSize(flat ? Math.max(a, b) : a, flat ? Math.min(a, b) : b, { big: this.big, ratio: devicePixelRatio || 1 }), sheet = (alpha) => { const c = Object.assign(this.canvas(), { width: W, height: H }); return c.getContext('2d', { alpha }); };
      Object.assign(this, { W, H, g: sheet(false), base: sheet(true), under: sheet(true), over: sheet(true), got: 0 });
      this.g.fillRect(0, 0, W, H);
      this.fit();
      if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
      if (this.ears) this.ears.close();
      this.stream = this.g.canvas.captureStream(FPS);
      this.ears = this.app.sound.ears();
      if (this.ears) for (const t of this.ears.stream.getAudioTracks()) this.stream.addTrack(t);
    }
    /* Nearly the same shape: it fills the video, and a hair at the edge is lost. Another shape: dark bars beside it. */
    fit() {
      const { W, H } = this, w = innerWidth || 1, h = innerHeight || 1, a = W / w, b = H / h, k = Math.max(a, b) / Math.min(a, b) < 1.03 ? Math.max(a, b) : Math.min(a, b);
      Object.assign(this, { k, ox: Math.round((W - w * k) / 2), oy: Math.round((H - h * k) / 2), dirty: true }); this.app.dirty = true; if (this.g) { for (const g of [this.g, this.base]) { g.fillStyle = '#101416'; g.fillRect(0, 0, W, H); } }
    }

    async start() {
      const types = CS.recTypes(this.big);
      if (!types.length) throw new Error('cannot');
      this.make();
      this.type = types[0];
      this.sink = native ? new Phone() : new Shelf();
      await this.sink.open(this.type);
      this.fresh();
      this.listen(true);
      this.go();
    }
    /* tape: an mp4 that gets its list from us. Without: the pieces are put behind each other just as they come. */
    fresh() { this.tape = /^video\/mp4/.test(this.type) ? new CS.LongFilm() : null; this.raw = this.tape ? [] : null; this.weight = 0; }
    /* On, or on again after a break. */
    go() {
      const rec = new MediaRecorder(this.stream, { mimeType: this.type, videoBitsPerSecond: Math.round(clamp(this.W * this.H * 3.8, 1.2e6, 7e6)), audioBitsPerSecond: 128000, videoKeyFrameIntervalDuration: 1000 });
      rec.ondataavailable = (e) => { if (e.data && e.data.size) { this.got += e.data.size; this.queue = this.queue.then(() => this.put(e.data)).catch((x) => this.trouble(x)); } };
      rec.onerror = (e) => { console.warn(e.error || e); if (this.live === rec) this.again(); };
      /* It can also stop by itself, when the phone needs its film maker for something else. */
      rec.onstop = () => { if (this.live === rec) this.again(); };
      rec.start(1000);
      this.live = rec; this.since = performance.now(); this.dirty = this.app.dirty = true;
      clearTimeout(this.watch);
      /* Some say they can and then nothing comes. */
      if (!this.sure) this.watch = setTimeout(() => { if (this.live === rec && this.got < 2000 && !document.hidden) this.again(); else if (this.got >= 2000) this.sure = true; }, 9000);
    }
    /* It broke. If it worked before, it goes on where it was. If not, that kind of video does not work here: a smaller picture, then another kind. */
    again() {
      const rec = this.live, now = performance.now();
      this.live = null;
      /* Did anything come out of it? Then it works. */
      if (this.got >= 2000) this.sure = true;
      if (rec) { rec.onerror = rec.onstop = null; this.ran += now - this.since; if (!this.sure) { rec.ondataavailable = null; this.ran = 0; } try { rec.stop(); } catch (e) { /* it stopped by itself */ } }
      this.tries = this.sure && now - (this.broke || -1e9) > 60000 ? 1 : this.tries + 1; this.broke = now;
      if (this.tries > 3) { this.trouble(new Error('broken')); return; }
      if (this.sure) { setTimeout(() => { if (!this.over_ && !this.live && !document.hidden) { if (!this.tape) this.split(); else this.go(); } }, 400); return; }
      const was = this.type, types = CS.recTypes((this.big = false)).filter((t) => t !== was && (this.tries < 3 || !/mp4/.test(t)));
      this.make();
      this.type = types[0] || was;
      this.queue = this.queue.then(async () => { await this.sink.open(this.type); this.fresh(); if (!this.over_) this.go(); }).catch((x) => this.trouble(x));
    }
    /* Off, and everything that is still on its way arrives. */
    async halt() {
      const rec = this.live || this.idle;
      if (this.idle) this.since = performance.now();
      this.live = this.idle = null;
      if (rec) {
        rec.onerror = null;
        this.ran += performance.now() - this.since;
        if (rec.state !== 'inactive') await new Promise((done) => { rec.onstop = done; setTimeout(done, 5000); try { rec.stop(); } catch (e) { done(); } });
      }
      await this.queue;
    }
    async rest() {
      if (!this.live) return;
      if (this.tape) await this.halt(); else { const rec = this.live; this.ran += performance.now() - this.since; this.idle = rec; this.live = null; rec.requestData(); rec.pause(); await wait(50); await this.queue; }
      if (native) this.seal(false);
    }
    wake() {
      if (this.live) return;
      if (!this.idle) { this.go(); return; }
      this.live = this.idle; this.idle = null; this.since = performance.now(); this.dirty = this.app.dirty = true; this.live.resume();
    }
    get time() { return (this.ran + (this.live ? performance.now() - this.since : 0)) / 1000; }

    /* What the browser delivers. */
    async put(blob) {
      const { sink } = this;
      let list;
      if (this.tape) try { if (!this.tape.size) this.raw.push(blob); list = this.tape.feed(new Uint8Array(await blob.arrayBuffer())); } catch (e) { if (this.tape.size) throw e; /* An mp4 of another sort, that has its own list. */ this.tape = null; for (const b of this.raw.splice(0, this.raw.length - 1)) await sink.add(b); }
      if (!this.tape) { await sink.add(blob); this.weight += blob.size; if (this.weight > sink.most) { this.weight = 0; this.turns = this.turns.then(() => this.split()).catch((e) => this.trouble(e)); } return; }
      for (const q of list) {
        if (q.head) { this.head = q.head; if (!this.tape.begin(q.head)) await this.turn(new CS.LongFilm(q.head)); continue; }
        if (this.tape.size && q.key && this.tape.size + q.data.length > sink.most) await this.turn(this.tape.next());
        const { tape } = this, head = this.head, first = !tape.size, apart = tape.apart;
        this.head = null; this.raw.length = 0; tape.apart = false;
        if (native && first) await sink.add(tape.top);
        /* First into the file, then onto the list. If there is no room for it, the list does not name it. */
        await sink.add(q.data, q.moof, head || (apart ? tape.head : null), apart);
        tape.take(q.moof, q.data.length);
        /* Now and then the list as well, more seldom the longer it gets. If the phone runs dry, all up to there is safe. */
        if (native && tape.time - (this.sealed || 0) > Math.max(15, tape.time * 0.1)) { this.sealed = tape.time; this.seal(false); }
      }
    }
    seal(last) { const list = this.tape ? this.tape.tail() : null; if (this.tape && !list) return false; const ok = this.sink.seal(list, last); if (list && ok) this.tape.size += list.length; return ok; }
    /* This file is long enough. The video goes on in another one. */
    async turn(tape) {
      const { sink, tape: was } = this;
      this.part++;
      if (native) { this.seal(true); this.sealed = 0; this.tape = tape; await sink.open(this.type); return; }
      const file = sink.file(was && was.top, was && was.tail()), clear = sink.turn();
      this.tape = tape; if (tape) tape.apart = true;
      CS.device.saveFilm(file).then(({ ok }) => { if (ok) setTimeout(clear, older ? 0 : 60000); else (this.kept = this.kept || []).push(file); });
    }
    /* The same for a video that can only be cut where it was stopped. */
    async split() { if (this.over_) return; await this.halt(); if (native || this.sink.bits.length) await this.turn(null); if (!this.over_ && !document.hidden) this.go(); }
    trouble(e) { if (this.over_ || this.bad) return; this.bad = String((e && e.message) || e); console.warn('The recording ends:', e); this.app.recEnd(); }

    /* Pressed stop. Gives back what became of it: { ok, text }, and the file if you have to do something yourself. */
    async end() {
      this.over_ = true;
      clearTimeout(this.watch);
      await this.turns; await this.halt();
      this.listen(false);
      this.stream.getTracks().forEach((t) => t.stop());
      if (this.ears) this.ears.close();
      const { sink, tape } = this, short = { ok: false, text: this.bad === 'broken' ? 'This browser could not make the video.' : 'That was too short for a video.' };
      const full = this.bad === 'full' ? 'There is no room left on this device. ' : '';
      if (native) {
        if (tape ? !tape.time : !this.weight) { sink.drop(); return short; }
        return this.seal(true) || full ? { ok: true, text: `${full}Saved! Open your gallery: the video is in the album Camera Shooter.` } : { ok: false, text: 'Android did not save the video. Is there still room on the phone?' };
      }
      const list = tape && tape.tail();
      if (tape ? !list : !sink.bits.length) { sink.done(); return this.part > 1 ? { ok: true, text: 'Saved!' } : short; }
      const files = [...(this.kept || []), sink.file(tape ? tape.top : null, list)];
      const forget = () => sink.done();
      /* An iPhone lets nobody put a video among yours without asking you. */
      if (apple) { if (sink.let) sink.let(); return { ok: false, files, forget, text: `${full}Your video is ready. Press the button, then "Save Video" in the list, and it is in your Photos.` }; }
      if (CS.device.kind === 'claude') await CS.device.ways(files[0]);
      let last;
      while (files.length) { last = await CS.device.saveFilm(files[0]); if (!last.ok) break; files.shift(); }
      if (last.ok) sink.done(); else if (sink.let) sink.let();
      return { ...last, files, forget, text: full + last.text };
    }

    /* The game goes away while it records. */
    leave() {
      if (native) { try { this.seal(false); } catch (e) { /* what was there is there */ } return; }
      const { sink, tape } = this;
      /* A page that closes can still start a download, but not ask or wait for anything. Phones ask, so there it waits for the next time. */
      if (!chrome || CS.device.kind !== 'web' || phone || !sink.bits.length) return;
      const list = tape && tape.tail();
      if (tape && !list) return;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(sink.file(tape ? tape.top : null, list)), download: `${NAME}-${new Date().toISOString().slice(0, 16).replace(/\D/g, '')}.${tape ? 'mp4' : 'webm'}` });
      document.body.append(a); a.click(); a.remove();
      cookie(true);
      if (sink.db) try { sink.db.transaction('note', 'readwrite').objectStore('note').put({ type: sink.type, sent: true }, 'now'); } catch (e) { /* then twice is better than not at all */ }
    }

    listen(on) {
      const way = on ? 'addEventListener' : 'removeEventListener';
      if (on) {
        this.hears = {
          soil: () => { this.dirty = true; }, size: () => this.fit(), gone: () => this.leave(),
          mouse: (e) => { this.mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; },
          /* Somewhere else for a while: the film waits. What is there is finished, in case the game does not come back. */
          hide: () => { this.turns = this.turns.then(() => (this.over_ ? null : document.hidden ? this.rest() : this.wake())).catch((e) => this.trouble(e)); },
        };
        const { skip } = this.painter, toast = $('toast'), ours = (e) => Boolean(e) && skip.has(e) && (e !== toast || toast.textContent === this.said);
        this.eye = new MutationObserver((list) => { if (!this.dirty && list.some(({ target: e }) => !ours(e) && !ours(e.parentElement))) this.dirty = true; });
        this.eye.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
      } else this.eye.disconnect();
      const { soil, size, gone, mouse, hide } = this.hears;
      for (const e of ['scroll', 'input', 'focusin', 'focusout', 'pointerover', 'pointerdown', 'pointerup', 'load']) window[way](e, soil, { capture: true, passive: true });
      window[way]('resize', size); window[way]('pagehide', gone); window[way]('pointermove', mouse, { passive: true }); document[way]('visibilitychange', hide);
    }

    /* After every picture the screen could show. fresh: the game has just drawn one. */
    tick(now, fresh) {
      const { app } = this;
      if (!this.live) return;
      if (now - this.at < 1000 / FPS - 6) { if (fresh) this.missed = true; return; }
      /* The last picture before the game stood still came too soon for the film. Once more, please. */
      if (fresh) this.missed = false; else if (this.missed) { this.missed = false; app.dirty = true; }
      const drew = this.look(now);
      if (!fresh && !drew && now - this.at < 200) return;
      this.at = now;
      const { g, base, W, H, k, ox, oy } = this, w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), gl = app.renderer.domElement;
      if (fresh) {
        const b = base, cam = $('cam');
        /* Where the game shows nothing, you see the page behind it. */
        b.fillStyle = this.back || (this.back = getComputedStyle(document.body).backgroundColor); b.fillRect(ox, oy, w, h);
        if (app.view && app.view.world.real && cam.videoWidth) { const s = Math.max(w / cam.videoWidth, h / cam.videoHeight), x = w / s, y = h / s; b.drawImage(cam, (cam.videoWidth - x) / 2, (cam.videoHeight - y) / 2, x, y, ox, oy, w, h); }
        if (gl.style.filter && 'filter' in b) b.filter = gl.style.filter;
        b.drawImage(gl, ox, oy, w, h);
        if ('filter' in b) b.filter = 'none';
      }
      g.drawImage(base.canvas, 0, 0); g.drawImage(this.under.canvas, 0, 0);
      if (app.playing) g.drawImage($('glass'), ox, oy, w, h);
      g.drawImage(this.over.canvas, 0, 0);
      if (this.mouse && !document.pointerLockElement && !app.playing) this.arrow(ox + this.mouse.x * k, oy + this.mouse.y * k, k);
    }
    /* The menus and buttons, when something on them has changed. Never more than an eighth of the time. */
    look(now) {
      if (now < this.next) return false;
      const moves = () => { try { return document.getAnimations().some((a) => a.playState === 'running'); } catch (e) { return true; } };
      if (!this.dirty && !moves()) { this.next = now + 40; return false; }
      this.dirty = false;
      const { painter } = this, toast = $('toast');
      /* What the recorder itself has to say does not belong into the video. */
      if (this.said && toast.textContent === this.said) painter.skip.add(toast); else painter.skip.delete(toast);
      const t0 = performance.now(), { under, over, k, ox, oy, W, H } = this, all = [...document.body.children], low = ['film', 'pain', 'warp'], out = [...low, 'cam', 'gl', 'glass'];
      for (const [c, list] of [[under, all.filter((e) => low.includes(e.id))], [over, all.filter((e) => !out.includes(e.id))]]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(k, 0, 0, k, ox, oy); painter.draw(c, list, k); }
      this.cost += (performance.now() - t0 - this.cost) * 0.25;
      this.next = now + clamp(this.cost * 8, 45, 400);
      return true;
    }
    arrow(x, y, k) {
      const { g } = this; g.save(); g.translate(x, y); g.scale(k, k); g.beginPath();
      for (const [a, b] of [[0, 0], [0, 17], [4, 13.4], [6.6, 19.4], [9.2, 18.3], [6.7, 12.4], [12, 12.2]]) g.lineTo(a, b);
      g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#13181a'; g.lineWidth = 1.4; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
    }
  };

  /* ---------- in the game ---------- */
  (CS.ADDONS = CS.ADDONS || []).push({
    /* The key works everywhere, but not while you write something. */
    recHere(e) { return $('taped').hidden && !(e.target.closest && e.target.closest('input:not([type=range]):not([type=checkbox]), textarea, select')); },
    /* The same button starts it and stops it. */
    recSwitch() { if (this.recorder || this.recBusy) { if (!this.recBusy) this.recEnd(); return; } this.recBegin(); },
    async recBegin() {
      const { menu } = this;
      if (!CS.recTypes().length) { menu.toast('This browser cannot record videos. Try Chrome, Edge or Safari.', 4500); return; }
      this.sound.wake();
      this.recBusy = true;
      menu.recShow(-1);
      /* First the video from last time, if there is one. */
      await this.recLook;
      const rec = new CS.Recorder(this);
      try {
        await rec.start();
        this.recorder = rec;
        document.body.classList.add('taping');
        rec.said = older ? 'Recording. This app file saves long videos in pieces of two minutes. With the newest one they stay in one piece.' : 'Recording. It goes on until you press stop or close the game.';
        menu.toast(rec.said, older ? 6000 : 3500);
        const show = () => { if (this.recorder !== rec) return; menu.recShow(rec.time); this.recT = setTimeout(show, 250); };
        show();
      } catch (e) {
        console.warn('No recording:', e);
        if (rec.stream) rec.stream.getTracks().forEach((t) => t.stop());
        if (rec.hears) rec.listen(false);
        menu.toast(e.message === 'closed' ? 'Android did not allow it. The game needs a place to save the video.' : 'This browser cannot record videos. Try Chrome, Edge or Safari.', 4500);
      } finally { this.recBusy = false; menu.recShow(-1); }
    },
    async recEnd() {
      const rec = this.recorder, { menu } = this;
      if (!rec || this.recBusy) return;
      this.recBusy = true;
      menu.recShow(-1);
      let how;
      try { how = await rec.end(); } catch (e) { console.warn(e); how = { ok: false, text: 'That did not work. Try it again.' }; }
      this.recorder = null; this.recBusy = false;
      document.body.classList.remove('taping');
      menu.recShow(-1);
      if (how.ok || !how.files) menu.toast(how.text, 6000); else menu.recPage(how.files, how.text, how.forget);
    },
    /* The game was closed while it recorded: now that video is saved. */
    async recLeft() {
      const { menu } = this;
      if (native) { if (AN.tapeLeft()) menu.toast('Your last video is in your gallery, in the album Camera Shooter.', 6000); return; }
      let left = null;
      try { left = await CS.Shelf.left(); } catch (e) { console.warn('No old video:', e); }
      if (!left) return;
      const { files } = left, safe = left.sent && document.cookie.includes(COOKIE);
      cookie(false);
      if (!files.length) { left.forget(); return; }
      /* It was sent to the downloads when the game was closed, and should be there. Only you can see whether it is. */
      if (safe) { menu.recPage(files, 'The game was closed while it recorded. Your video should be in your downloads. If it is not there, save it again.', left.forget); return; }
      /* These want a tap from you before they save anything. */
      if (apple || CS.device.kind === 'claude') { menu.recPage(files, 'The game was closed while it recorded. Your video is still here.', left.forget); return; }
      for (let i = 0; i < files.length; i++) { const how = await CS.device.saveFilm(files[i]); if (!how.ok) { menu.recPage(files.slice(i), how.text, left.forget); return; } }
      menu.toast('The game was closed while it recorded. Now that video is saved.', 7000);
      setTimeout(left.forget, older ? 0 : 60000);
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    recStart() {
      const { app } = this;
      for (const id of ['recgo', 'recpill', 'recset']) $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); app.recSwitch(); });
      $('tapedsave').addEventListener('click', async () => {
        /* If there are more of them, one after the other. */
        const b = $('tapedsave'), q = this.taped;
        if (!q || b.disabled) return;
        b.disabled = true;
        try { const { ok, text } = await CS.device.saveFilm(q.files[0]), well = ok || /Photos app/.test(text); if (well && q.files.length > 1) q.files.shift(); else if (well) { $('tapedlater').textContent = 'Done'; b.hidden = ok; if (q.forget) setTimeout(q.forget, 60000); q.forget = null; } $('tapedline').textContent = well && !b.hidden && q.files.length > 1 ? `${text} ${q.files.length} more.` : text; } finally { b.disabled = false; }
      });
      $('tapedlater').addEventListener('click', () => { this.tap(); $('taped').hidden = true; this.taped = null; });
      this.recShow(-1);
    },
    /* The buttons: how long it has been running, or that you can start it. */
    recShow(time) {
      const { app } = this, rec = app.recorder, on = Boolean(rec), busy = Boolean(app.recBusy), now = on ? CS.recClock(time < 0 ? rec.time : time) : '', set = (id, text) => { const e = $(id).lastElementChild; if (e.textContent !== text) e.textContent = text; };
      set('recgo', busy ? 'One moment' : on ? now : 'Record'); set('recset', busy ? 'One moment' : on ? `Stop ${now}` : 'Record'); set('recpill', busy ? '\u2026' : now);
      for (const id of ['recgo', 'recset']) { $(id).classList.toggle('on', on); $(id).setAttribute('aria-label', on ? 'Stop recording' : 'Record a video of everything'); }
      /* In the corner, where nothing is in the way: not on the first screen, which has its own, nor over the title of a page. */
      const pill = $('recpill'), home = !app.playing && this.at === 'home';
      let hide = !on || home;
      if (!hide && !app.playing) { const e = $(this.at), r = e && !e.hidden && e.classList.contains('sheet') ? e.getBoundingClientRect() : null; hide = this.at === 'maker' || this.at === 'placing' || Boolean(r && r.left < 112 && r.top < 54); }
      if (pill.hidden !== hide) pill.hidden = hide;
      /* Upright, the way back from a photo is in that corner. */
      pill.classList.toggle('aside', Boolean(app.photo) && innerHeight > innerWidth);
    },
    /* When it needs one more tap from you, because the phone or browser wants that. */
    recPage(files, line, forget) { this.taped = { files: [...files], forget }; $('tapedline').textContent = line; $('tapedsave').hidden = false; $('tapedlater').textContent = 'Not now'; $('taped').hidden = false; $('tapedsave').focus({ preventScroll: true }); },
  });
})();
