/* Camera Shooter - the New Year party: fireworks in the sky, strings of lights, night on every map, a present, and things in
   the shop that are only there now. It comes by itself from 31 December to 2 January. A super admin can start it on any
   other day, or switch it off. It adds to main.js, menu.js and staff.js.                                                 */
(function () {
  const CS = window.CS, T = window.THREE, $ = (id) => document.getElementById(id), PRESENT = 500;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const rand = (a, b) => a + Math.random() * (b - a), BULBS = ['#ff3b30', '#ffb21a', '#2fd15a', '#2f9bff', '#ff4fc0'];
  CS.PRESENT = PRESENT;
  /* The days it comes by itself, wherever you are. */
  CS.newYearDays = (now = new Date()) => (now.getMonth() === 11 && now.getDate() === 31) || (now.getMonth() === 0 && now.getDate() <= 2);
  /* How long until midnight of the 31st, in words, on the day itself. */
  CS.untilYear = (now = new Date()) => { if (now.getMonth() !== 11 || now.getDate() !== 31) return ''; const s = Math.max(0, Math.round((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((v, i) => (i ? String(v).padStart(2, '0') : v)).join(':'); };

  /* ---------- strings of lights, from the top of one tall thing to the next ---------- */
  class Lights {
    constructor(view) {
      const { game, world } = view, solids = (game.solids || []).filter((s) => !s.gone && !s.lift && !s.door && !s.blast && s.y0 < 0.3 && s.y1 > 1.2 && Math.hypot(s.x, s.z) < 24), spots = [], chains = [];
      this.scene = view.scene;
      this.group = new T.Group();
      for (const s of solids) { const h = Math.max(s.y1 + 0.6, 3.4); if (h < 6.5 && spots.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 3)) spots.push({ x: s.x, z: s.z, low: s.y1, h }); }
      /* Where there is little to tie them to, a few thin posts of their own. */
      for (let i = 0; i < 8 && spots.length < 14; i++) { const a = i * 0.785 + 0.39, x = Math.sin(a) * 8.6, z = Math.cos(a) * 8.6; if (spots.every((q) => Math.hypot(q.x - x, q.z - z) > 3.2) && !(game.solids || []).some((s) => Math.hypot(s.x - x, s.z - z) < Math.max(s.hw || 0, s.hd || 0) + 0.5)) spots.push({ x, z, low: 0, h: 4.4 }); }
      /* The shortest ways first, and no more than two at one post. */
      const ways = spots.flatMap((a, i) => spots.slice(i + 1).map((b) => ({ a, b, d: Math.hypot(a.x - b.x, a.z - b.z) }))).filter((w) => w.d > 3.5 && w.d < 17).sort((p, q) => p.d - q.d), most = world.level === 'low' ? 7 : 13;
      for (const w of ways) { if (chains.length >= most) break; if ((w.a.n || 0) > 1 || (w.b.n || 0) > 1) continue; w.a.n = (w.a.n || 0) + 1; w.b.n = (w.b.n || 0) + 1; chains.push(w); }
      const posts = new CS.Sculpt({ color: '#3a3f42', rough: 0.6, metal: 0.6 }), wire = [], bulbs = [];
      for (const q of spots) if (q.n) posts.can(0.03, 0.03, q.h - q.low + 0.05, { at: [q.x, (q.h + q.low) / 2, q.z], seg: 6 });
      for (const { a, b, d } of chains) {
        const at = (k) => [a.x + (b.x - a.x) * k, a.h + (b.h - a.h) * k - Math.sin(k * Math.PI) * (0.25 + d * 0.035), a.z + (b.z - a.z) * k], n = Math.max(6, Math.round(d / 0.55));
        for (let i = 0; i < n; i++) wire.push(...at(i / n), ...at((i + 1) / n));
        for (let i = 1; i < n; i++) { const p = at(i / n); p[1] -= 0.09; bulbs.push(p); }
      }
      this.bulbs = bulbs.length;
      if (!bulbs.length) return;
      const line = new T.BufferGeometry(); line.setAttribute('position', new T.Float32BufferAttribute(wire, 3));
      this.group.add(new T.LineSegments(line, CS.fogged(new T.LineBasicMaterial({ color: '#15181a' }))));
      this.group.add(new T.Mesh(posts.geometry(), CS.surface({ scale: 4 })));
      this.tex = CS.drawTexture(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.16, 'rgba(255,255,255,.85)'); q.addColorStop(0.26, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
      /* Five colours that take turns to be bright. */
      this.sets = BULBS.map((color, n) => {
        const g = new T.BufferGeometry(), m = new T.PointsMaterial({ map: this.tex, color, size: 0.55, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        g.setAttribute('position', new T.Float32BufferAttribute(bulbs.filter((_, i) => i % BULBS.length === n).flat(), 3));
        const p = new T.Points(g, m); p.renderOrder = 24; this.group.add(p);
        return p;
      });
      this.scene.add(this.group);
    }
    update(t) { if (this.sets) this.sets.forEach((p, i) => { const k = 0.5 + 0.5 * Math.sin(t * 2.1 - i * 1.257); p.material.opacity = 0.55 + 0.45 * k; p.material.size = 0.48 + 0.16 * k; }); }
    dispose() { this.scene.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); if (this.tex) this.tex.dispose(); }
  }

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The super admin's word counts most, then the calendar. */
    get festive() { return this.eventOn('newyear') || (!this.eventOn('noparty') && CS.newYearDays()); },
    get presentWaits() { return this.festive && (this.set.more.nyear || 0) < CS.yearNow(); },
    /* Look whether it began or ended. This runs once a second, and whenever there is news about events. */
    feast() {
      const on = this.festive ? 'newyear' : '', year = new Date().getFullYear(), turned = this.yearWas && year > this.yearWas;
      this.yearWas = year;
      if (on !== CS.season) {
        CS.season = on;
        document.body.classList.toggle('party', Boolean(on));
        if (!this.view) return;
        document.body.classList.toggle('dark', Boolean(on) || ['neon', 'moon', 'deep', 'orbit'].includes(CS.baseOf(this.view.kind)));
        const { world } = this.view; if (!world.real) { const m = world.mood; world.mood = ''; world.setMood(m === 'party' ? 'day' : m); }
        if (this.menu.at === 'shop') this.menu.shop();
      }
      this.menu.greet();
      /* Midnight! */
      if (turned && on) {
        this.bigShow(26);
        if (!this.idle) this.hud.banner(`Happy New Year ${year}!`, 'From everybody at Camera Shooter', 5); else this.menu.toast(`Happy New Year ${year}!`);
        this.sound.play('award', { vol: 1 });
      }
    },
    /* Every frame: the lights blink, and now and then a rocket goes up where you can see it. */
    feastStep(dt) {
      const { view } = this;
      this.feastT = (this.feastT || 0) + dt;
      if (this.feastT > 1) { this.feastT = 0; this.feast(); }
      if (view.lights && (view.lights.of !== view.game.solids || !CS.season)) { view.lights.dispose(); view.lights = null; }
      if (!CS.season || view.world.real) return;
      if (!view.lights) { view.lights = new Lights(view); view.lights.of = view.game.solids; }
      view.lights.update(view.world.time);
      if (this.overlay && !this.idle) return;
      this.nextRocket = (this.nextRocket === undefined ? 1.2 : this.nextRocket) - dt;
      if (this.nextRocket > 0) return;
      const show = this.volley > 0;
      if (show) this.volley--;
      this.rocketUp(show);
      this.nextRocket = show ? rand(0.16, 0.5) : this.idle ? rand(0.8, 2.6) : rand(5, 10);
    },
    rocketUp(big) {
      const { view } = this, { camera } = view, wide = innerWidth > innerHeight, d = rand(38, 62), yaw = camera.rotation.y;
      /* On the first screen the words are on the left, or at the bottom on a phone held upright. */
      const a = this.idle ? (wide ? rand(-0.1, -0.85) : rand(-0.3, 0.3)) : yaw + rand(-0.75, 0.75), rise = this.idle && !wide ? rand(0.1, 0.32) : rand(0.26, 0.5);
      const x = view.eye.x - Math.sin(a) * d, z = view.eye.z - Math.cos(a) * d, h = 2 + d * Math.tan(rise), wait = view.fx.show.firework(x, z, h, rand(0.8, 1.25)), vol = this.idle ? 0.1 : big ? 0.34 : 0.2;
      view.sound.play('whistle', { vol: vol * 0.45, rate: rand(0.7, 1), gap: 0.4 });
      view.fx.show.later(wait + 0.14, () => view.sound.play('bang', { vol, rate: rand(0.6, 0.95), gap: 0.12 }));
    },
    /* A wave cleared, or midnight: a lot of them at once, and the year in lights. */
    bigShow(n) {
      if (!CS.season || this.view.world.real) return;
      const { view } = this, yaw = view.camera.rotation.y, d = 42, h = this.idle && innerWidth < innerHeight ? 9 : 17;
      this.volley = n; this.nextRocket = 0;
      view.fx.show.later(0.7, () => { const { eye, fx } = view, a = this.idle ? (innerWidth > innerHeight ? -0.45 : 0) : view.camera.rotation.y; fx.show.write(String(CS.yearNow()), eye.x - Math.sin(a) * d, h, eye.z - Math.cos(a) * d, 0.95, [2, 1.05, 0.2], 3.4, 1.5); });
    },
    openPresent() {
      if (!this.presentWaits) return;
      const { set } = this;
      set.more.nyear = CS.yearNow();
      set.more.bonus = (set.more.bonus || 0) + PRESENT;
      this.sound.wake(); this.sound.play('award', { vol: 0.9 }); this.sound.play('coin', { vol: 0.9 });
      this.missions(); this.save();
      this.bigShow(12);
      this.menu.toast(`${PRESENT} coins for you. Happy New Year!`);
      this.menu.show('home');
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The line on the first screen, with the present until you opened it. */
    greet() {
      const { app } = this, box = $('party'), on = Boolean(CS.season);
      box.hidden = !on;
      if (!on || this.at !== 'home') return;
      const left = CS.untilYear(), waits = app.presentWaits, text = left ? `${CS.yearNow()} begins in ${left}` : `Happy New Year ${CS.yearNow()}!`;
      if (box.firstElementChild.textContent !== text) box.firstElementChild.textContent = text;
      if ($('openit').hidden === waits) $('openit').hidden = !waits;
      if (!$('openit').onclick) $('openit').onclick = () => { this.tap(); app.openPresent(); };
    },
    /* In the shop of the day: what is only there during the party. */
    season(box) {
      if (!CS.season) return;
      box.append(make('li', { className: 'group' }, make('h3', { textContent: 'Only during the New Year party' })), ...CS.GOODS.filter((g) => g.season === CS.season).map((g) => this.card(g)), make('li', { className: 'group' }, make('h3', { textContent: 'Offers of the day' })));
      box.querySelectorAll('.group').forEach((e) => e.style.setProperty('--tier', '#e0a020'));
    },
  });
})();
