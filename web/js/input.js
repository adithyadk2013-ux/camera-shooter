/* Camera Shooter - fingers, mouse, keys and the phone's own movement.
   Every finger is followed on its own, so moving, turning and firing never clash. */
(function () {
  const CS = window.CS, { clamp, wrap, damp } = CS, $ = (id) => document.getElementById(id);
  const RAD = Math.PI / 180;

  CS.Input = class Input {
    /* app gets: act(name, data) for one-off things. Read move, turn and firing each frame. */
    constructor(app, set) {
      this.app = app;
      this.set = set;
      this.move = { x: 0, y: 0, run: false };
      this.keys = new Set();
      this.fingers = new Map();
      this.clicks = 0;
      this.turnX = this.turnY = 0;
      this.firing = false;
      this.holding = false;
      this.edge = this.rush = this.held = 0;
      this.whirl = null;
      this.gyro = { on: false, seen: 0, yaw: 0, pitch: 0, roll: 0 };
      this.walk = { avg: 9.8, armed: true, at: 0, beats: 0 };
      this.touchy(CS.device.touch);
      this.fingersOn();
      this.keysOn();
      this.sensorsOn();
    }

    touchy(yes) {
      if (this.isPad) this.padded(false);
      if (this.isTouch === yes) return;
      this.isTouch = yes;
      document.body.classList.toggle('touchy', yes);
      document.body.classList.toggle('mouse', !yes);
      this.place();
    }
    /* Which key or button does this, for the labels on the screen. */
    label(id) { return this.isPad ? CS.padName(id, this.padId) : (this.set.keys[id] || ['', ''])[1]; }
    /* Puts the buttons where you dragged them. The ones you left alone stay where they always were. */
    place() {
      const w = innerWidth, h = innerHeight, mine = this.isTouch && this.set.spots ? this.set.spots[w > h ? 'wide' : 'tall'] : {};
      this.stickAt = null;
      for (const id of CS.SPOTS) {
        const e = $(id), q = e.style;
        let s = mine[id];
        /* The bullets go along with the row of weapons, just above it, unless you moved them too. */
        if (id === 'ammo' && !s && mine.slots) { const r = $('slots').getBoundingClientRect(); s = [(r.left + r.width / 2) / w, (r.top > 90 ? r.top - 20 : r.bottom + 20) / h, 1]; }
        if (!s && !e.dataset.put) continue;
        q.left = q.top = q.right = q.bottom = q.width = q.scale = '';
        if (id !== 'stick') q.transform = '';
        delete e.dataset.put;
        if (!s) continue;
        const wide = id === 'slots' ? Math.min(w - 8, [...e.children].reduce((n, c) => n + (c.offsetWidth ? c.offsetWidth + 6 : 0), -6)) : e.offsetWidth || 62, high = e.offsetHeight || 62, k = s[2], x = clamp(s[0] * w, (wide * k) / 2 + 4, Math.max(w / 2, w - (wide * k) / 2 - 4)), y = clamp(s[1] * h, (high * k) / 2 + 4, h - (high * k) / 2 - 4);
        e.dataset.put = '1';
        if (id === 'slots') q.width = wide + 'px';
        if (id !== 'stick') q.transform = 'none';
        q.right = q.bottom = 'auto';
        q.left = x - wide / 2 + 'px'; q.top = y - high / 2 + 'px';
        if (k !== 1) q.scale = k;
        if (id === 'stick') this.stickAt = { x, y, k };
      }
    }
    clear() {
      this.keys.clear();
      this.fingers.clear();
      this.firing = this.holding = false;
      this.clicks = 0;
      if (this.squint) { this.squint = false; if (this.app.me) this.app.me.aim(false); }
      this.padGun = this.keyGun = false;
      this.move.x = this.move.y = 0;
      this.turnX = this.turnY = this.edge = this.rush = this.held = 0;
      this.whirl = null;
      this.stick(null);
      this.sprint(false);
      this.app.wheel(false);
      for (const id of ['fire', 'kit', 'reload', 'scope', 'about', 'jump', 'slide', 'run', 'emote', 'build', 'behind']) $(id).classList.remove('down');
    }

    /* Is the button for a jump held down, or the one for a gadget that you wear? A jetpack burns that long. */
    get lifts() {
      const { me } = this.app, up = (job) => job === 'jump' || job === 'kit';
      if (!me || !me.jets) return false;
      if (this.isPad && this.padWas && (this.padWas[CS.PAD.jump] || this.padWas[CS.PAD.kit])) return true;
      return [...this.fingers.values()].some((f) => up(f.job)) || [...this.keys].some((c) => up(CS.actionOf(this.set.keys, c)));
    }

    /* On a phone one tap starts sprinting and the next one stops it. With keys it lasts while Shift is down. */
    sprint(on) { this.move.run = on; $('run').classList.toggle('on', on); $('run').setAttribute('aria-pressed', on); }

    /* ---------- fingers ---------- */
    fingersOn() {
      const pad = $('pad'), live = () => this.app.playing;
      const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) { /* finger already gone */ } };
      const drop = (e) => {
        const f = this.fingers.get(e.pointerId);
        if (!f) return;
        this.fingers.delete(e.pointerId);
        if (f.job === 'stick') { this.move.x = this.move.y = 0; this.stick(null); }
        if (f.job === 'fire') { this.firing = [...this.fingers.values()].some((q) => q.job === 'fire'); $('fire').classList.toggle('down', this.firing); }
        if (f.job === 'kit') { $('kit').classList.remove('down'); if (this.holding) { this.holding = false; if (e.type === 'pointerup') this.app.act('kit', performance.now() - f.at < 220 ? 'quick' : ''); } }
        /* Only a tap turns you around. A swipe that happens to begin on the button just looks. */
        if (f.job === 'about' && e.type === 'pointerup' && !f.slid && live()) this.app.act('about');
        /* A quick tap that did not slide fires at the spot you tapped. */
        if (f.job === 'look' && e.type === 'pointerup' && !f.slid && performance.now() - f.at < 230 && live()) this.app.act('tap', { x: e.clientX, y: e.clientY });
      };
      const slide = (e) => {
        const f = this.fingers.get(e.pointerId);
        if (!f) return;
        if (f.job === 'stick') { this.steer(f, e); return; }
        if (!f.slid && Math.hypot(e.clientX - f.x0, e.clientY - f.y0) < 7) return;
        f.slid = true;
        this.turnX += e.clientX - f.x;
        this.turnY += e.clientY - f.y;
        f.x = e.clientX; f.y = e.clientY;
        this.stretch(f);
      };
      const start = (e, job) => { const f = { job, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), slid: false }; this.fingers.set(e.pointerId, f); return f; };

      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!live()) return;
        if (e.pointerType === 'mouse') { this.touchy(false); this.mouse(e); return; }
        this.touchy(true);
        if (this.app.wheelOn) this.app.wheel(false);
        grab(pad, e);
        /* Your walking thumb works on the whole side its circle is on, and close around the circle. */
        const w = innerWidth, own = this.stickAt, right = own ? own.x > w / 2 : this.set.lefty, near = own && Math.hypot(e.clientX - own.x, e.clientY - own.y) < 62 * own.k + 30;
        const left = near || ((right ? e.clientX > w * 0.58 : e.clientX < w * 0.42) && e.clientY > innerHeight * 0.3);
        if (left && ![...this.fingers.values()].some((f) => f.job === 'stick')) { const f = start(e, 'stick'); this.stick({ x: e.clientX, y: e.clientY }); this.steer(f, e); } else start(e, 'look');
      });
      const press = (id, job, down) => {
        const b = $(id);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!live()) return; if (e.pointerType !== 'mouse') this.touchy(true); grab(b, e); b.classList.add('down'); start(e, job); if (down) down(); });
        b.addEventListener('pointermove', slide);
        for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, (e) => { drop(e); if (job !== 'fire') b.classList.remove('down'); });
      };
      press('fire', 'fire', () => { this.firing = true; this.app.act('trigger'); });
      press('kit', 'kit', () => { if (this.app.act('kitdown') === 'hold') this.holding = true; });
      press('reload', 'press', () => this.app.act('reload'));
      press('scope', 'press', () => this.app.act('scope'));
      press('about', 'about');
      press('emote', 'press', () => this.app.act('emote'));
      press('build', 'press', () => this.app.act('build'));
      press('behind', 'press', () => this.app.act('behind'));
      press('jump', 'jump', () => this.app.act('jump'));
      press('slide', 'press', () => this.app.act('slide'));
      press('run', 'press', () => { if (!this.move.run) this.app.act('scope', false); this.sprint(!this.move.run); });
      pad.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouse(e); else slide(e); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, (e) => { if (e.pointerType === 'mouse') this.mouse(e); else drop(e); });
      $('pausebtn').addEventListener('click', () => this.app.act('pause'));
      $('snap').addEventListener('click', () => this.app.act('photo'));
      for (const n of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(n, (e) => { if (!/INPUT|TEXTAREA/.test(e.target.tagName) && e.target.id !== 'code') e.preventDefault(); });
      document.addEventListener('touchmove', (e) => { if (live() && e.cancelable) e.preventDefault(); }, { passive: false });
    }
    steer(f, e) {
      const reach = 48;
      let x = (e.clientX - f.x0) / reach, y = (e.clientY - f.y0) / reach;
      const len = Math.hypot(x, y);
      /* Past the rim, the stick follows your thumb instead of running out of room. */
      if (len > 1.35) { const k = (len - 1.35) * reach; f.x0 += (x / len) * k; f.y0 += (y / len) * k; }
      if (len > 1) { x /= len; y /= len; }
      const l = Math.hypot(x, y), k = l < 0.14 ? 0 : (l - 0.14) / 0.86 / l;
      this.move.x = x * k; this.move.y = -y * k;
      $('stick').firstElementChild.style.transform = `translate(${x * 36}px,${y * 36}px)`;
    }
    stick(at) {
      const s = $('stick');
      if (!at) { s.style.transform = ''; s.style.opacity = ''; s.firstElementChild.style.transform = ''; return; }
      s.style.transform = '';
      const r = s.getBoundingClientRect(), half = r.width / 2;
      const k = this.stickAt ? this.stickAt.k : 1;
      s.style.transform = `translate(${(clamp(at.x, half * 0.7, innerWidth - half * 0.7) - r.left - half) / k}px,${(clamp(at.y, half, innerHeight - half * 0.7) - r.top - half) / k}px)`;
      s.style.opacity = 1;
    }

    /* ---------- mouse ---------- */
    /* While one button is down, a browser reports the other one as a movement: only the first press is a pointerdown
       and only the last release a pointerup. So look at which button changed, and at what is still held. */
    mouse(e) {
      const held = e.type === 'pointercancel' ? 0 : e.buttons, now = e.button === 0 ? 1 : e.button === 2 ? 2 : 0;
      if (this.app.wheelOn) { if (now & held && e.type === 'pointerdown') { if (now === 1) this.app.wheelPick(); else this.app.wheel(false); } return; }
      if (now & held & ~this.clicks && this.app.playing) {
        this.clicks |= now;
        if (!this.locked) this.lock();
        if (now === 1) { this.firing = true; this.app.act('trigger'); } else this.sight(true);
      }
      const gone = this.clicks & ~held;
      this.clicks &= held;
      if (gone & 1) this.firing = Boolean(this.keyGun || this.padGun);
      if (gone & 2) this.sight(false);
    }
    get aims() { return Boolean(this.app.me && this.app.me.wants); }
    /* Aiming lasts as long as you hold the button. Or, if you chose that in Settings, one press is on and the next is off:
       on a touchpad, holding it would leave no finger for shooting.                                                       */
    sight(down) {
      if (!this.set.aimTap) { this.squint = down; this.app.act('scope', down); } else if (down) this.app.act('scope', !this.aims);
    }
    lock() {
      if (this.isTouch || this.locked || this.noLock) return;
      try { const p = $('pad').requestPointerLock(); if (p && p.catch) p.catch((e) => { if (e && e.name !== 'AbortError') this.noLock = this.noLock || e.name === 'SecurityError' || e.name === 'NotSupportedError'; }); } catch (e) { this.noLock = true; }
    }
    unlock() { this.wantFree = true; if (document.pointerLockElement) document.exitPointerLock(); }
    keysOn() {
      document.addEventListener('pointerlockchange', () => {
        const was = this.locked;
        this.locked = Boolean(document.pointerLockElement);
        this.edge = 0;
        if (was && !this.locked && !this.wantFree) this.app.act('pause');
        this.wantFree = false;
      });
      document.addEventListener('mousemove', (e) => {
        if (this.isPad && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.padded(false);
        if (!this.app.playing || this.isTouch || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
        /* Some browsers report one wild jump when the pointer is caught. */
        if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
        if (this.app.wheelOn) { this.app.wheelMove(e.movementX, e.movementY); return; }
        this.turnX += e.movementX; this.turnY += e.movementY;
        /* Where the page may not catch the pointer, resting it at the side keeps turning. */
        const k = e.clientX / innerWidth;
        this.edge = this.locked ? 0 : k < 0.07 ? (k - 0.07) / 0.07 : k > 0.93 ? (k - 0.93) / 0.07 : 0;
      });
      addEventListener('keydown', (e) => {
        if (!this.app.playing && e.code === 'Escape') { this.app.act('back'); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (!this.app.playing) { const what = e.repeat ? '' : CS.actionOf(this.set.keys, e.code); if (what === 'photo' ? this.app.snapHere(e) : what === 'record' && this.app.recHere(e)) { e.preventDefault(); this.app.act(what); } return; }
        const what = CS.actionOf(this.set.keys, e.code);
        /* While the emotes are open, the numbers pick one. */
        if (this.app.wheelOn && /^(Digit|Numpad)\d$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.app.wheelPick((+e.code.slice(-1) + 9) % 10); return; }
        /* While you build, they pick what, and Enter starts the next wave. */
        if (this.app.forge && /^(Digit|Numpad)[1-4]$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.app.forgePick(+e.code.slice(-1) - 1); return; }
        if (/Enter$/.test(e.code) && !what && this.app.canHurry()) { e.preventDefault(); if (!e.repeat) this.app.hurry(); return; }
        if (what || /^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (this.isTouch || this.isPad) this.touchy(false);
        this.keys.add(e.code);
        this.does(what);
        this.fromKeys();
      });
      addEventListener('keyup', (e) => {
        if (!this.keys.delete(e.code)) return;
        this.ends(CS.actionOf(this.set.keys, e.code));
        this.fromKeys();
      });
      /* A wheel turns in clear steps. Two fingers on a touchpad send a stream of small ones: that is one change for each swipe,
         and none for the little slip of a two-finger tap. */
      let turned = 0, last = 0, sum = 0, spent = false;
      addEventListener('wheel', (e) => {
        const now = performance.now(), step = Math.abs(e.deltaY) >= 50 || e.deltaMode > 0;
        if (now - last > 180) { sum = 0; spent = false; }
        last = now; sum += e.deltaY;
        if (!this.app.playing || !e.deltaY || now - turned < 130 || (!step && (spent || Math.abs(sum) < 40))) return;
        turned = now; spent = !step;
        if (this.app.wheelOn) this.app.wheelStep(Math.sign(e.deltaY)); else this.app.act('wheel', Math.sign(e.deltaY));
      }, { passive: true });
      addEventListener('blur', () => this.clear());
    }
    /* What a key or a button on a controller sets off, and what letting it go ends. */
    does(what) {
      const { app } = this;
      if (CS.AT_ONCE.includes(what)) app.act(what);
      else if (/^gun/.test(what)) app.act('slot', +what[3] - 1);
      else if (what === 'kit') { if (app.act('kitdown') === 'hold') this.holding = true; }
      else if (what === 'fire') { this.keyGun = this.firing = true; app.act('trigger'); }
      else if (what === 'aim') this.sight(true);
      /* Sprinting ends an aim that was switched on, as it does on a phone. */
      else if (what === 'run' && this.aims && !this.squint) app.act('scope', false);
    }
    ends(what) {
      if (what === 'kit' && this.holding) { this.holding = false; if (this.app.playing) this.app.act('kit'); }
      if (what === 'fire') { this.keyGun = false; this.firing = Boolean(this.clicks & 1 || this.padGun); }
      if (what === 'aim') this.sight(false);
      if (what === 'emote') this.app.wheelLet();
    }
    fromKeys() {
      if (this.isTouch || this.isPad) return;
      const on = new Set([...this.keys].map((c) => CS.actionOf(this.set.keys, c))), k = (id) => (on.has(id) ? 1 : 0);
      this.move.x = k('right') - k('left');
      this.move.y = k('forward') - k('back');
      this.move.run = Boolean(k('run'));
    }

    /* ---------- a game controller ---------- */
    padded(on) {
      this.isPad = on;
      document.body.classList.toggle('pad', on);
      if (!on) { this.padX = this.padY = this.move.x = this.move.y = 0; this.move.run = this.padGun = false; this.firing = Boolean(this.clicks & 1 || this.keyGun); }
      if (this.app.menu) this.app.menu.keycaps();
    }
    /* Looks at the controller once for every picture that is drawn. */
    poll(dt) {
      const g = CS.readPad(), { app } = this;
      this.padX = this.padY = 0;
      if (!g) { if (this.padId !== undefined) { this.padId = this.padWas = undefined; if (this.isPad) { this.padded(false); app.act('pause'); } app.menu.padNote(); } return; }
      if (this.padId === undefined) { this.padId = g.id; app.menu.padNote(); }
      const now = g.buttons, was = this.padWas || now, [mx, my] = CS.thumb(g.axes[0], g.axes[1]), [lx, ly] = CS.thumb(g.axes[2], g.axes[3], 0.14, 1.7);
      this.padWas = now;
      this.padRaw = g.raw;
      if (!this.isPad) {
        if (!now.some((b, i) => b && !was[i]) && Math.hypot(mx, my) < 0.4 && Math.hypot(lx, ly) < 0.3) return;
        if (this.isTouch) { this.isTouch = false; document.body.classList.replace('touchy', 'mouse') || document.body.classList.add('mouse'); this.place(); }
        this.padded(true);
        app.sound.wake();
      }
      const hit = (i) => now[i] && !was[i], live = app.playing, me = app.me;
      if (!live) { this.padGun = false; app.menu.steer(hit, now, mx, my, ly, dt); return; }
      if (me && !me.alive) { if (hit(CS.PAD.fire) || hit(CS.PAD.jump)) app.act('trigger'); if (hit(CS.PAD.pause)) app.act('pause'); return; }
      this.move.x = mx; this.move.y = -my;
      /* One press on the stick is a sprint, until you let it go. */
      if (hit(CS.PAD.run)) { this.move.run = !this.move.run; if (this.move.run) this.does('run'); } else if (-my < 0.35) this.move.run = false;
      this.padX = lx; this.padY = ly;
      /* The emotes are open: left and right go through them, and the jump button picks one. */
      if (app.wheelOn) {
        this.padX = this.padY = 0;
        for (const [i, d] of [[14, -1], [15, 1], [12, -6], [13, 6]]) if (hit(i)) app.wheelStep(d);
        if (hit(CS.PAD.jump) || hit(CS.PAD.fire)) app.wheelPick(); else if (hit(CS.PAD.slide) || hit(CS.PAD.emote)) app.wheel(false); else if (hit(CS.PAD.pause)) app.act('pause');
        return;
      }
      for (const id in CS.PAD) {
        const i = CS.PAD[id];
        if (id === 'run' || now[i] === was[i]) continue;
        if (id === 'fire') { this.padGun = now[i]; this.firing = Boolean(now[i] || this.clicks & 1 || this.keyGun); if (now[i]) app.act('trigger'); } else if (now[i]) this.does(id); else this.ends(id);
        if (!app.playing) break;
      }
    }
    rumble(ms) { try { const v = this.padRaw && this.padRaw.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: Math.min(300, ms * 2.5), strongMagnitude: 0.6, weakMagnitude: 0.4 }).catch(() => {}); } catch (e) { /* this one cannot */ } }

    /* ---------- the phone's own movement ---------- */
    sensorsOn() {
      const g = this.gyro, name = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      const read = (e) => {
        if (e.alpha === null || e.beta === null || e.gamma === null) return;
        const p = CS.tiltToLook(e.alpha, e.beta, e.gamma, (screen.orientation && screen.orientation.angle) || window.orientation || 0);
        const now = performance.now();
        if (now - g.seen > 1500) g.fresh = true;
        g.seen = now; g.raw = p;
      };
      this.listen = () => { if (this.listening) return; this.listening = true; addEventListener(name, read); addEventListener('devicemotion', (e) => this.footstep(e)); };
    }
    get tilting() { return this.set.gyro && performance.now() - this.gyro.seen < 1500; }

    /* Real steps: two beats in a walking rhythm are needed before any count, so a
       tap on the screen or a bump never walks you into a zombie.                  */
    footstep(e) {
      const a = e.accelerationIncludingGravity, w = this.walk;
      if (!a || a.x === null || !this.app.playing || !this.set.steps) return;
      const m = Math.hypot(a.x, a.y, a.z), d = m - w.avg, now = performance.now();
      w.avg = w.avg * 0.92 + m * 0.08;
      if (d < 0) w.armed = true;
      if (!w.armed || d < 1.15 || now - w.at < 290) return;
      const gap = now - w.at;
      w.armed = false; w.at = now;
      w.beats = gap < 1100 ? w.beats + 1 : 0;
      if (w.beats < 1) return;
      const metres = d > 5 ? 1.05 : 0.62;
      if (w.beats === 1) this.app.act('step', metres);
      this.app.act('step', metres);
    }

    /* A swipe that has gone a long way, or reached the side of the screen, is out of room.
       Holding it there keeps you turning. Easing back a little, or lifting, stops it.      */
    stretch(f) {
      if (f.job !== 'look') return;
      const w = innerWidth, x = f.x - f.x0, side = Math.sign(x), far = Math.abs(x);
      const out = far > clamp(w * 0.24, 130, 220) || (far > 60 && (side > 0 ? f.x > w - 30 : f.x < 30));
      if (f.side !== side) { f.side = side; f.most = 0; }
      f.most = Math.max(f.most || 0, far);
      f.out = out && f.most - far < 8 ? side : 0;
      if (!f.out) f.outAt = 0; else if (!f.outAt) f.outAt = performance.now();
      /* Pulled back: swing out again from here. */
      if (out && f.most - far >= 8) { f.x0 = f.x; f.most = 0; }
    }
    /* Turn around: half a turn in a quarter of a second. */
    spin() { if (!this.whirl) this.whirl = { t: 0, done: 0 }; }

    /* Aim help for thumbs. Close to an enemy you can see, turning gets finer and the sights go
       along with them a little. It never fires, never finds anyone, and never aims at heads.  */
    aid(dt, me, game, zoom, view) {
      this.aidN = (this.aidN || 0) + 1;
      /* Seen from behind, the middle of the screen is where the camera looks, not your eyes. */
      const old = this.mark, at = view && view.behind ? view.camera.position : { x: me.x, y: me.eye, z: me.z };
      const look = (f) => {
        const def = CS.ENEMIES[f.kind], tall = def.height, bent = game.fold ? CS.fold.seen(at.x, f.x, f.y + (def.flies ? 0 : tall * 0.55)) : null, dx = (bent ? bent[0] : f.x) - at.x, dz = f.z - at.z, d = Math.hypot(dx, dz);
        if (f.dead || f.y < -0.6 || d < 0.7 || d > 45) return null;
        const bear = Math.atan2(-dx, -dz), off = wrap(bear - me.yaw), wide = Math.atan(def.size / d), cone = wide + 0.12 / zoom;
        const low = Math.atan2(bent ? bent[1] - 0.25 - at.y : f.y + (def.flies ? -0.25 : tall * 0.3) - at.y, d), high = Math.atan2(bent ? bent[1] + 0.25 - at.y : f.y + (def.flies ? 0.25 : tall * 0.95) - at.y, d), up = clamp(me.pitch, low, high) - me.pitch;
        const near = 1 - Math.abs(off) / cone;
        return near <= 0 || Math.abs(up) > 0.16 / zoom ? null : { f, bear, off, wide, up, near };
      };
      let best = null;
      if (this.aidN % 4 === 0 || !old) {
        for (const f of game.foes) { const q = CS.veiled(f, 1e9) ? null : look(f); if (q && (!best || q.near > best.near) && game.canSpot([me.x, me.eye, me.z], f.x, f.y + (CS.ENEMIES[f.kind].flies ? 0 : CS.ENEMIES[f.kind].height * 0.6), f.z)) best = q; }
      } else best = look(old.f);
      this.mark = best;
      if (!best) return 0;
      const ease = clamp(best.near * 1.6, 0, 1), busy = this.firing || this.move.x || this.move.y || this.padX || [...this.fingers.values()].some((f) => f.job === 'look' && f.slid);
      if (busy && this.rush < 700) {
        const power = ease * (this.tilting ? 0.4 : 1) * (best.f.kind === 'human' ? 0.6 : 1);
        /* Go along with half of their movement, and lean in when just beside them. */
        const along = old && old.f === best.f ? clamp(wrap(best.bear - old.bear), -0.05, 0.05) * 0.5 : 0;
        const gap = Math.sign(best.off) * Math.max(0, Math.abs(best.off) - best.wide * 0.45);
        const lean = (v, most) => clamp(v * (1 - Math.exp(-2.6 * dt)), -most * dt, most * dt);
        me.yaw = wrap(me.yaw + (along + lean(gap, 0.7)) * power);
        me.pitch += lean(best.up, 0.5) * power;
      }
      return ease;
    }

    /* How far to turn this frame, in radians. */
    turn(dt, me, view, game, locked) {
      const s = this.set, real = view.world.real, zoom = me.scoped ? me.gun.def.zoom || 1 : 1;
      let x, y;
      if (this.isTouch) {
        /* A thumb moves about the same distance on every phone, however it is held. Slow slides
           are for aiming and quick flicks are for turning, so speed decides how far you go.    */
        const per = Math.max((view.fovBase * RAD * 1.55) / innerHeight, 0.0041) * s.sens, near = s.help && !real ? this.aid(dt, me, game, zoom, view) : 0;
        this.rush = damp(this.rush, Math.abs(this.turnX) / dt, 30, dt);
        const k = clamp((this.rush - 320) / 1100, 0, 1), flick = k * k * (3 - 2 * k), fine = 1 - (1 - flick) * Math.max(locked ? 0.32 : 0, near * 0.4);
        x = this.turnX * per * (1 + (1.25 * flick) / zoom) * fine;
        y = this.turnY * per * 0.82 * fine;
        const now = performance.now(), f = s.hold && !real && !locked && [...this.fingers.values()].find((q) => q.out && now - q.outAt > 170);
        this.held = f ? damp(this.held, f.out, 5, dt) : 0;
        x += this.held * 2.5 * Math.sqrt(s.sens) * dt;
      } else {
        x = this.turnX * 0.0021 * s.sens + this.edge * 2.4 * dt;
        y = this.turnY * 0.0021 * s.sens;
        if (this.isPad) {
          /* Thumbs again, so the same help as on a phone. */
          this.rush = 0;
          const near = s.help && !real ? this.aid(dt, me, game, zoom, view) : 0, fine = 1 - Math.max(locked ? 0.4 : 0, near * 0.45);
          x += this.padX * 3.5 * s.sens * dt * fine;
          y += this.padY * 2.1 * s.sens * dt * fine;
        }
      }
      this.turnX = this.turnY = 0;
      if (this.whirl) {
        const w = this.whirl, k = clamp((w.t += dt) / 0.26, 0, 1), to = Math.PI * k * k * (3 - 2 * k);
        me.yaw = wrap(me.yaw - (to - w.done));
        w.done = to;
        if (k === 1) this.whirl = null;
      }
      const yaw0 = me.yaw, pitch0 = me.pitch, g = this.gyro;
      me.yaw = wrap(me.yaw - x / zoom);
      let pitch = me.pitch - y / zoom;
      let roll = 0;
      if (this.tilting && g.raw) {
        if (g.fresh) { g.fresh = false; g.yaw = g.raw.yaw; g.pitch = g.raw.pitch; g.roll = g.raw.roll; }
        const k = 1 - Math.exp(-dt * 26), dy = wrap(g.raw.yaw - g.yaw) * k, dp = (g.raw.pitch - g.pitch) * k;
        g.yaw = wrap(g.yaw + dy); g.pitch += dp; g.roll += wrap(g.raw.roll - g.roll) * k;
        me.yaw = wrap(me.yaw + dy);
        pitch += dp;
        /* Over the camera the picture has to match the room exactly. */
        if (real) { g.off = clamp((g.off || 0) - y / zoom, -0.3, 0.3); pitch = g.pitch + g.off; roll = g.roll; }
      }
      me.pitch = clamp(pitch, -1.25, 1.25);
      this.roll = roll;
      return { x: wrap(yaw0 - me.yaw) / Math.max(dt, 1e-3), y: (pitch0 - me.pitch) / Math.max(dt, 1e-3) };
    }
  };

  /* Where the back of the phone points, from the three angles it reports. */
  CS.tiltToLook = function (alpha, beta, gamma, turned = 0) {
    const a = alpha * RAD, b = beta * RAD, g = gamma * RAD, s = turned * RAD;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
    /* The phone's own right, up and out-of-the-screen directions, as east, north, up. */
    const X = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg], Y = [-sa * cb, ca * cb, sb], Z = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];
    const look = [-Z[0], -Z[1], -Z[2]], cs = Math.cos(s), sn = Math.sin(s);
    /* "Right" as you see it, after the picture has turned with the phone. */
    const right = [0, 1, 2].map((i) => X[i] * cs - Y[i] * sn), up = [0, 1, 2].map((i) => X[i] * sn + Y[i] * cs);
    return { yaw: Math.atan2(-look[0], look[1]), pitch: Math.asin(clamp(look[2], -1, 1)), roll: Math.atan2(right[2], up[2]) };
  };
})();
