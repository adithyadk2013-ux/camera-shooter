/* Camera Shooter - fingers, mouse, keys and the phone's own movement.
   Every finger is followed on its own, so moving, turning and firing never clash. */
(function () {
  const CS = window.CS, { clamp, wrap, damp } = CS, $ = (id) => document.getElementById(id);
  const RAD = Math.PI / 180;

  /* The key for sliding can be any key that nothing else uses. Ctrl, Alt and the F keys belong to the browser: Ctrl and W together would close the game. */
  const SLIDABLE = /^(Key[A-Z]|Digit\d|Numpad\w+|Back(quote|slash)|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|IntlBackslash|CapsLock)$/;
  const BUSY = [[/^Key[WASD]$|^Arrow/, 'walking'], [/^Space$/, 'jumping'], [/^Shift/, 'sprinting'], [/^KeyE$/, 'changing weapons'], [/^KeyR$/, 'reloading'], [/^(KeyG|Digit4)$/, 'your utility'], [/^KeyQ$/, 'your last weapon'], [/^(Digit|Numpad)[1-3]$/, 'your weapons'], [/^KeyP$/, 'pausing']];
  /* Why this key cannot be the slide key, or nothing if it can. */
  CS.keyProblem = (code) => { const b = BUSY.find(([r]) => r.test(code)); return b ? `That key is for ${b[1]}. Pick another one.` : SLIDABLE.test(code) ? '' : 'That key cannot be used. Pick a letter or a number.'; };
  CS.keyName = (code, key) => (code === 'CapsLock' ? 'Caps Lock' : /^Numpad/.test(code) ? 'Num ' + (key || '').slice(0, 5) : (key || '').length === 1 && key !== ' ' ? key.toUpperCase() : code.replace(/^(Key|Digit)/, '')).trim();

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
      if (this.isTouch === yes) return;
      this.isTouch = yes;
      document.body.classList.toggle('touchy', yes);
      document.body.classList.toggle('mouse', !yes);
    }
    clear() {
      this.keys.clear();
      this.fingers.clear();
      this.firing = this.holding = false;
      this.clicks = 0;
      if (this.squint) { this.squint = false; if (this.app.me) this.app.me.aim(false); }
      this.move.x = this.move.y = 0;
      this.turnX = this.turnY = this.edge = this.rush = this.held = 0;
      this.whirl = null;
      this.stick(null);
      this.sprint(false);
      for (const id of ['fire', 'kit', 'reload', 'scope', 'about', 'jump', 'slide', 'run']) $(id).classList.remove('down');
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
        grab(pad, e);
        const w = innerWidth, left = this.set.lefty ? e.clientX > w * 0.58 : e.clientX < w * 0.42;
        if (left && e.clientY > innerHeight * 0.3 && ![...this.fingers.values()].some((f) => f.job === 'stick')) { const f = start(e, 'stick'); this.stick({ x: e.clientX, y: e.clientY }); this.steer(f, e); } else start(e, 'look');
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
      press('jump', 'press', () => this.app.act('jump'));
      press('slide', 'press', () => this.app.act('slide'));
      press('run', 'press', () => { if (!this.move.run) this.app.act('scope', false); this.sprint(!this.move.run); });
      pad.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouse(e); else slide(e); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, (e) => { if (e.pointerType === 'mouse') this.mouse(e); else drop(e); });
      $('pausebtn').addEventListener('click', () => this.app.act('pause'));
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
      s.style.transform = `translate(${clamp(at.x, half * 0.7, innerWidth - half * 0.7) - r.left - half}px,${clamp(at.y, half, innerHeight - half * 0.7) - r.top - half}px)`;
      s.style.opacity = 1;
    }

    /* ---------- mouse ---------- */
    /* While one button is down, a browser reports the other one as a movement: only the first press is a pointerdown
       and only the last release a pointerup. So look at which button changed, and at what is still held. */
    mouse(e) {
      const held = e.type === 'pointercancel' ? 0 : e.buttons, now = e.button === 0 ? 1 : e.button === 2 ? 2 : 0;
      if (now & held & ~this.clicks && this.app.playing) {
        this.clicks |= now;
        if (!this.locked) this.lock();
        if (now === 1) { this.firing = true; this.app.act('trigger'); } else { this.squint = true; this.app.act('scope', true); }
      }
      const gone = this.clicks & ~held;
      this.clicks &= held;
      if (gone & 1) this.firing = false;
      if (gone & 2) { this.squint = false; this.app.act('scope', false); }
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
        if (!this.app.playing || this.isTouch || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
        /* Some browsers report one wild jump when the pointer is caught. */
        if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
        this.turnX += e.movementX; this.turnY += e.movementY;
        /* Where the page may not catch the pointer, resting it at the side keeps turning. */
        const k = e.clientX / innerWidth;
        this.edge = this.locked ? 0 : k < 0.07 ? (k - 0.07) / 0.07 : k > 0.93 ? (k - 0.93) / 0.07 : 0;
      });
      const map = { KeyR: 'reload', Escape: 'pause', KeyP: 'pause', KeyQ: 'last', KeyE: 'browse', Space: 'jump' };
      addEventListener('keydown', (e) => {
        if (!this.app.playing) { if (e.code === 'Escape') this.app.act('back'); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const slides = e.code === this.set.slideKey;
        if (slides || /^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (this.isTouch) this.touchy(false);
        this.keys.add(e.code);
        if (slides) this.app.act('slide'); else if (map[e.code]) this.app.act(map[e.code]);
        if (/^(Digit|Numpad)[1-3]$/.test(e.code)) this.app.act('slot', +e.code.slice(-1) - 1);
        if (e.code === 'KeyG' || e.code === 'Digit4') { if (this.app.act('kitdown') === 'hold') this.holding = true; }
        this.fromKeys();
      });
      addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
        if ((e.code === 'KeyG' || e.code === 'Digit4') && this.holding) { this.holding = false; if (this.app.playing) this.app.act('kit'); }
        this.fromKeys();
      });
      let wheelAt = 0;
      addEventListener('wheel', (e) => { const now = performance.now(); if (!this.app.playing || now - wheelAt < 130 || Math.abs(e.deltaY) < 4) return; wheelAt = now; this.app.act('wheel', Math.sign(e.deltaY)); }, { passive: true });
      addEventListener('blur', () => this.clear());
    }
    fromKeys() {
      if (this.isTouch) return;
      const k = (...c) => (c.some((q) => this.keys.has(q)) ? 1 : 0);
      this.move.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
      this.move.y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      this.move.run = Boolean(k('ShiftLeft', 'ShiftRight'));
    }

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
    aid(dt, me, game, zoom) {
      this.aidN = (this.aidN || 0) + 1;
      const old = this.mark;
      const look = (f) => {
        const def = CS.ENEMIES[f.kind], dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz), tall = def.height;
        if (f.dead || f.y < -0.6 || d < 0.7 || d > 45) return null;
        const bear = Math.atan2(-dx, -dz), off = wrap(bear - me.yaw), wide = Math.atan(def.size / d), cone = wide + 0.12 / zoom;
        const low = Math.atan2(f.y + (def.flies ? -0.25 : tall * 0.3) - me.eye, d), high = Math.atan2(f.y + (def.flies ? 0.25 : tall * 0.95) - me.eye, d), up = clamp(me.pitch, low, high) - me.pitch;
        const near = 1 - Math.abs(off) / cone;
        return near <= 0 || Math.abs(up) > 0.16 / zoom ? null : { f, bear, off, wide, up, near };
      };
      let best = null;
      if (this.aidN % 4 === 0 || !old) {
        for (const f of game.foes) { const q = look(f); if (q && (!best || q.near > best.near) && game.clear(me.x, me.eye, me.z, f.x, f.y + (CS.ENEMIES[f.kind].flies ? 0 : CS.ENEMIES[f.kind].height * 0.6), f.z)) best = q; }
      } else best = look(old.f);
      this.mark = best;
      if (!best) return 0;
      const ease = clamp(best.near * 1.6, 0, 1), busy = this.firing || this.move.x || this.move.y || [...this.fingers.values()].some((f) => f.job === 'look' && f.slid);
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
        const per = Math.max((view.fovBase * RAD * 1.55) / innerHeight, 0.0041) * s.sens, near = s.help && !real ? this.aid(dt, me, game, zoom) : 0;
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
