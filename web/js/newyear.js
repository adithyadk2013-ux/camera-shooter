/* Camera Shooter - when a holiday begins and ends, the line and the present on the first screen, the things in the shop that
   are only there now, and the fireworks of New Year and Diwali. The days are in days.js, what the maps look like is in
   feasts.js. Each comes by itself. A super admin can start it on any other day, or switch it off (events.js).           */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), PRESENT = 500;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const rand = (a, b) => a + Math.random() * (b - a);
  CS.PRESENT = PRESENT;
  /* How long until midnight of the 31st, in words, on the day itself. */
  CS.untilYear = (now = new Date()) => { if (now.getMonth() !== 11 || now.getDate() !== 31) return ''; const s = Math.max(0, Math.round((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((v, i) => (i ? String(v).padStart(2, '0') : v)).join(':'); };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The super admin's word counts most, then the calendar. */
    get feastNow() { return CS.feastOf((k) => this.eventOn(k)); },
    get festive() { return Boolean(this.feastNow); },
    get presentWaits() { return this.festive && CS.presentWaits(this.feastNow, this.set.more); },
    /* Look whether it began or ended. This runs once a second, and whenever there is news about events. */
    feast() {
      const on = this.festive ? this.feastNow : '', year = new Date().getFullYear(), turned = this.yearWas && year > this.yearWas;
      this.yearWas = year;
      if (on !== CS.season) {
        CS.season = on;
        document.body.classList.toggle('party', Boolean(on));
        document.body.style.setProperty('--garland', on ? CS.garlandOf(on) : 'none');
        if (!this.view) return;
        document.body.classList.toggle('dark', CS.feastDark(on) || ['neon', 'moon', 'deep', 'orbit', 'hospital', 'museum', 'mine'].includes(CS.baseOf(this.view.kind)));
        const { world } = this.view; if (!world.real) { world.mood = ''; world.setMood(this.game && !this.idle && this.game.mode === 'survival' ? CS.moodFor(this.game.wave) : 'day'); }
        if (this.menu.at === 'shop') this.menu.shop();
      }
      this.menu.greet();
      /* Midnight! */
      if (turned && on === 'newyear') {
        this.bigShow(26);
        if (!this.idle) this.hud.banner(`Happy New Year ${year}!`, 'From everybody at Camera Shooter', 5); else this.menu.toast(`Happy New Year ${year}!`);
        this.sound.play('award', { vol: 1 });
      }
    },
    /* Every frame: the lights blink, things fly, and on some holidays a rocket goes up where you can see it. */
    feastStep(dt) {
      const { view } = this;
      this.feastT = (this.feastT || 0) + dt;
      if (this.feastT > 1) { this.feastT = 0; this.feast(); }
      if (view.feast && (view.feast.of !== view.game.solids || view.feast.id !== CS.season)) { view.feast.dispose(); view.feast = null; }
      this.seekStep(dt);
      if (!CS.season || view.world.real) return;
      if (!view.feast) view.feast = new CS.Feast(view, CS.season);
      view.feast.update(dt, this.idle);
      const { rockets } = view.feast.look;
      if (!rockets || (this.overlay && !this.idle)) return;
      this.nextRocket = (this.nextRocket === undefined ? 1.2 : this.nextRocket) - dt;
      if (this.nextRocket > 0) return;
      const show = this.volley > 0;
      if (show) this.volley--;
      this.rocketUp(show);
      this.nextRocket = show ? rand(0.16, 0.5) : (this.idle ? rand(0.8, 2.6) : rand(5, 10)) * rockets;
    },
    rocketUp(big) {
      const { view } = this, { camera } = view, wide = innerWidth > innerHeight, d = rand(38, 62), yaw = camera.rotation.y;
      /* On the first screen the words are on the left, or at the bottom on a phone held upright. */
      const a = this.idle ? (wide ? rand(-0.1, -0.85) : rand(-0.3, 0.3)) : yaw + rand(-0.75, 0.75), rise = this.idle && !wide ? rand(0.1, 0.32) : rand(0.26, 0.5);
      const x = view.eye.x - Math.sin(a) * d, z = view.eye.z - Math.cos(a) * d, h = 2 + d * Math.tan(rise), wait = view.fx.show.firework(x, z, h, rand(0.8, 1.25)), vol = this.idle ? 0.1 : big ? 0.34 : 0.2;
      view.sound.play('whistle', { vol: vol * 0.45, rate: rand(0.7, 1), gap: 0.4 });
      view.fx.show.later(wait + 0.14, () => view.sound.play('bang', { vol, rate: rand(0.6, 0.95), gap: 0.12 }));
    },
    /* A wave cleared, or midnight: a lot of them at once, and at New Year the year in lights. */
    bigShow(n) {
      if (!CS.season || !CS.FEAST_LOOK[CS.season].rockets || this.view.world.real) return;
      const { view } = this, yaw = view.camera.rotation.y, d = 42, h = this.idle && innerWidth < innerHeight ? 9 : 17;
      this.volley = n; this.nextRocket = 0;
      if (CS.season === 'newyear') view.fx.show.later(0.7, () => { const { eye, fx } = view, a = this.idle ? (innerWidth > innerHeight ? -0.45 : 0) : view.camera.rotation.y; fx.show.write(String(CS.yearNow()), eye.x - Math.sin(a) * d, h, eye.z - Math.cos(a) * d, 0.95, [2, 1.05, 0.2], 3.4, 1.5); });
    },
    openPresent() {
      if (!this.presentWaits) return;
      const { set } = this, id = this.feastNow, feast = CS.FEASTS[id];
      set.more[feast.year] = CS.feastYear(id);
      set.more.bonus = (set.more.bonus || 0) + PRESENT;
      this.sound.wake(); this.sound.play('award', { vol: 0.9 }); this.sound.play('coin', { vol: 0.9 });
      this.missions(); this.save();
      this.bigShow(12);
      this.menu.toast(`${PRESENT} coins for you. ${feast.hello || 'Happy New Year!'}`);
      this.menu.show('home');
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The line on the first screen, with the present until you opened it. */
    greet() {
      const { app } = this, box = $('party'), on = Boolean(CS.season);
      box.hidden = !on;
      if (!on || this.at !== 'home') return;
      const party = CS.season === 'newyear', left = party ? CS.untilYear() : '', waits = app.presentWaits, text = !party ? CS.FEASTS[CS.season].hello : left ? `${CS.yearNow()} begins in ${left}` : `Happy New Year ${CS.yearNow()}!`;
      if (box.firstElementChild.textContent !== text) box.firstElementChild.textContent = text;
      if ($('openit').hidden === waits) $('openit').hidden = !waits;
      if (!$('openit').onclick) $('openit').onclick = () => { this.tap(); app.openPresent(); };
    },
    /* In the shop of the day: what is only there during the holiday. */
    season(box) {
      if (!CS.season) return;
      box.append(make('li', { className: 'group' }, make('h3', { textContent: `Only during ${CS.season === 'newyear' ? 'the New Year party' : CS.FEASTS[CS.season].name}` })), ...CS.GOODS.filter((g) => g.season === CS.season).map((g) => this.card(g)), make('li', { className: 'group' }, make('h3', { textContent: 'Offers of the day' })));
      box.querySelectorAll('.group').forEach((e) => e.style.setProperty('--tier', '#e0a020'));
    },
  });
})();
