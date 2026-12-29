/* Camera Shooter - keeping it smooth: how detailed the picture is on this phone or computer,
   how many pictures a second it draws, and what it does when that turns out to be too much.  */
(function () {
  const CS = window.CS;

  /* From the lightest to the richest. */
  CS.GRADES = ['tiny', 'low', 'medium', 'high'];
  const down = (level) => CS.GRADES[Math.max(0, CS.GRADES.indexOf(level) - 1)];

  /* A first guess, from what the browser says about the graphics chip. */
  CS.guessTier = function ({ chip = '', mem = 8, cores = 8, touch = false } = {}) {
    if (/swiftshader|llvmpipe|software|basic render/i.test(chip) || mem <= 1) return 'tiny';
    if (/mali-(4|t[6-8])\d|mali-g(31|5[12])\b|adreno.{0,12}\b([34]\d\d|50\d|51\d)\b|powervr.*(ge|gx|sgx|rogue)|videocore|tegra/i.test(chip)) return mem <= 3 ? 'tiny' : 'low';
    if (mem <= 2) return 'low';
    if (touch && (mem <= 4 || cores <= 6 || /mali-[gt][0-7]\d?\b|adreno.*[5-6]\d\d/i.test(chip))) return 'medium';
    return 'high';
  };

  /* Draw every picture the screen can show, or only every second, third... one.
     hz: how often the screen can change. saver: the player wants to save battery. rest: only the first screen is showing.
     Fast phone screens (120) are held at 60: it looks nearly the same and the battery lasts much longer. */
  CS.skipOf = function ({ hz = 60, saver = false, rest = false, half = false, touch = false } = {}) {
    const want = saver || half || (rest && touch) ? 30 : touch && hz > 100 ? 60 : 0;
    return want ? Math.max(1, Math.round(hz / want)) : 1;
  };

  /* What to do when it stutters: first a softer picture, then less detail, and in the end a steady 30. */
  CS.easier = function ({ level, scale, half = false }) {
    if (scale > 0.72) return { level, scale: Math.max(0.6, Math.round((scale - 0.15) * 100) / 100), half };
    if (level !== 'tiny') return { level: down(level), scale: 0.9, half };
    if (scale > 0.62) return { level, scale: 0.6, half };
    return half ? null : { level, scale, half: true };
  };

  const store = () => CS.store;

  (CS.ADDONS = CS.ADDONS || []).push({
    /* What worked last time on this device, for three days and until the next version. Then it may try the better picture again:
       perhaps the phone was only hot or busy. */
    get kept() { const k = store() && store().json('cs2pace', null); return k && k.v === CS.VERSION && CS.today() - k.d >= 0 && CS.today() - k.d < 3 && CS.GRADES.includes(k.level) ? k : null; },
    keepPace() { store().set('cs2pace', JSON.stringify({ v: CS.VERSION, d: CS.today(), level: this.level, scale: this.scale, half: Boolean(this.half) })); },
    forgetPace() { store().set('cs2pace', 'null'); this.half = false; },
    /* How to begin, on a new map or after a change in the settings. */
    startPace() {
      const { set } = this, auto = set.quality === 'auto', k = auto ? this.kept : null;
      this.level = k ? k.level : auto ? this.guess : set.quality;
      this.scale = k ? k.scale : 1;
      this.half = Boolean(k && k.half);
      this.slow.bad = this.slow.n = this.slow.ms = 0;
      CS.quick = this.level === 'tiny';
      return this.level;
    },

    /* Is it time for the next picture? Called whenever the screen could show one. */
    due(now) {
      const d = now - (this.seenAt || 0), list = this.gaps || (this.gaps = []);
      this.seenAt = now;
      if (d > 2 && d < 120) { list.push(d); if (list.length > 48) list.shift(); }
      if (list.length > 15 && (this.gapN = (this.gapN || 0) + 1) % 24 === 1) { const s = [...list].sort((a, b) => a - b); this.hz = 1000 / s[Math.floor(s.length * 0.25)]; }
      const rest = this.idle && !this.mirror && !this.gaze && !this.vault;
      this.every = CS.skipOf({ hz: this.hz || 60, saver: this.set.saver, half: this.half, rest, touch: CS.device.touch });
      this.turnN = (this.turnN || 0) + 1;
      if (this.turnN < this.every) return false;
      this.turnN = 0;
      return true;
    },

    /* Slower phones get a slightly softer picture rather than a stutter. */
    pace(raw) {
      if (this.set.quality !== 'auto' || document.hidden || raw > 0.5) return;
      const s = this.slow, aim = 1000 / Math.max(this.hz || 60, 50) * (this.every || 1);
      if (s.every !== this.every) { s.every = this.every; s.n = s.ms = s.bad = 0; return; }
      s.n++; s.ms += raw * 1000;
      if (s.ms < 1600) return;
      const each = s.ms / s.n;
      s.n = s.ms = 0;
      s.bad = each > Math.max(23, aim * 1.38) ? s.bad + 1 : 0;
      if (s.bad < 2) return;
      s.bad = 0;
      const to = CS.easier(this);
      if (!to) return;
      const was = this.level;
      Object.assign(this, to);
      if (was !== this.level) this.view.trim(this.level);
      this.fit();
      if (this.playing) this.keepPace();
    },
  });
})();
