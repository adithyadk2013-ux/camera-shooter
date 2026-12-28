/* Camera Shooter - Last one standing: everybody for themselves, one life each.
   A safe zone gets smaller and smaller, and outside of it you lose health. Where it ends comes from the
   number of the battle (luck) and how big it is from the clock, so every phone knows both by itself.
   One more kind for teams.js. No drawing and no page in here.                                          */
(function (root) {
  const CS = root.CS, { clamp } = CS, T = CS.TEAM;
  /* wait: seconds until it starts to shrink, then how long that takes, and how much of the map is left.
     dmg: health lost in a second outside, more with every step. */
  CS.ZONE = { steps: [[18, 10, 0.72], [13, 9, 0.46], [11, 8, 0.27], [9, 8, 0.13], [8, 9, 0]], dmg: [4, 6, 9, 13, 18, 24], beat: 0.5, prize: 40,
    /* How hard bots hit each other, and how far they can make somebody out. Otherwise it would be over before the zone matters. */
    mild: 0.3, far: 14 };

  Object.assign(CS.Game.prototype, {
    setZone() {
      const rand = CS.random(this.luck * 7 + 3), { grid } = this, mid = grid.flood(0, 0, new Uint16Array(grid.n * grid.n)), most = this.half * 0.5;
      let spot = { x: 0, z: 0 };
      for (let i = 0; i < 60; i++) {
        const x = (rand() * 2 - 1) * most, z = (rand() * 2 - 1) * most;
        if (grid.open(x, z) && mid[grid.at(z) * grid.n + grid.at(x)] !== 65535) { spot = { x, z }; break; }
      }
      /* To begin with it holds the whole map, corners as well. */
      this.zone = { ...spot, wide: Math.hypot(this.half + Math.abs(spot.x), this.half + Math.abs(spot.z)) + 0.5, sore: 0 };
      this.lull = 0;
    },
    /* How big it is now: r, what it is on its way to: to, and how many seconds until that changes. */
    zoneNow(t = this.phase === 'rest' ? 0 : T.time.last - this.timeLeft) {
      const { steps } = CS.ZONE;
      let from = this.zone.wide;
      for (let n = 0; n < steps.length; n++) {
        const [wait, time, share] = steps[n], to = share * this.half;
        if (t < wait) return { n, r: from, to, closing: false, left: wait - t };
        t -= wait;
        if (t < time) return { n, r: from + (to - from) * (t / time), to, closing: true, left: time - t };
        t -= time;
        from = to;
      }
      return { n: steps.length, r: 0, to: 0, closing: false, left: 0 };
    },
    outside(p, z = this.zoneNow()) { return Math.hypot(p.x - this.zone.x, p.z - this.zone.z) > z.r; },
    stepZone(dt) {
      const { zone, me } = this, z = this.zoneNow();
      if (z.closing !== zone.was) { zone.was = z.closing; if (z.closing) this.emit('closing', { n: z.n, to: z.to }); }
      if ((zone.sore -= dt) > 0) return;
      zone.sore = CS.ZONE.beat;
      const dmg = CS.ZONE.dmg[Math.min(z.n, CS.ZONE.dmg.length - 1)] * CS.ZONE.beat;
      /* Every phone looks after its own player, the host after the bots. */
      if (me && me.alive && this.outside(me, z)) { me.hurt(dmg, me.x * 2 - zone.x, me.z * 2 - zone.z); this.emit('burnt', {}); }
      if (this.host) for (const s of this.seats) { const { f } = s; if (s.who === 'bot' && f && !f.dead && this.outside(f, z)) { f.hp -= dmg; if (f.hp <= 0) this.kill(f, { by: '' }); } }
    },
    /* Who is still in it. */
    inGame() { return this.seats.filter((s) => !s.out); },
    dropOut(victim, killer) {
      if (victim.out) return;
      victim.out = true;
      victim.place = this.inGame().length + 1;
      /* A takedown gives you some health and bullets, so whoever fights is not worse off than whoever waits. */
      if (killer && !killer.out) {
        if (killer === this.mySeat) { if (this.me.alive) { this.me.heal(CS.ZONE.prize); this.me.gain('ammo'); this.emit('prize', {}); } } else if (killer.f && !killer.f.remote) killer.f.hp = Math.min(killer.f.max, killer.f.hp + CS.ZONE.prize);
      }
    },
    zoneDone(dt) {
      const left = this.inGame();
      if (left.length <= 1) return true;
      /* Only bots are left: a short look at them, and that was it. */
      this.lull = left.some((s) => s.who !== 'bot') ? 0 : this.lull + dt;
      return this.lull > 5;
    },
    endLast() {
      const { mySeat: me } = this, left = this.inGame(), winner = left.length === 1 ? left[0] : this.seats.find((s) => s.out && s.place === 1) || null;
      if (winner) { this.winner = winner.n; winner.place = 1; }
      this.emit('teamover', { won: Boolean(me) && winner === me, draw: false, place: me ? me.place || 1 : 0, of: this.seats.length, winner });
    },
    /* A bot sees whoever is close, or shot at it, or is in front of it, but not everybody on the map. */
    notices(f, b, p) {
      const d = Math.hypot(p.x - f.x, p.z - f.z), hurt = f.hp < (b.hp === undefined ? f.hp : b.hp);
      b.hp = f.hp;
      if (hurt) b.alert = this.time + 3;
      if (b.alert > this.time) return d < CS.ZONE.far * 1.7;
      return d < 5 || (d < CS.ZONE.far && (p === b.last || Math.abs(CS.wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.yaw)) < 1));
    },
    /* Nobody to be seen: from one place to another, always inside. */
    wander(f, b) {
      if (b.roam && Math.hypot(b.roam.x - f.x, b.roam.z - f.z) > 1.5 && Math.hypot(b.roam.x - this.zone.x, b.roam.z - this.zone.z) < Math.max(1.5, this.zoneNow().to)) return b.roam;
      const r = Math.max(0.5, Math.min(this.half, this.zoneNow().to) - 1);
      for (let i = 0; i < 20; i++) { const a = this.rand() * 6.28, k = Math.sqrt(this.rand()) * r, x = clamp(this.zone.x + Math.sin(a) * k, 1 - this.half, this.half - 1), z = clamp(this.zone.z + Math.cos(a) * k, 1 - this.half, this.half - 1); if (this.grid.open(x, z)) return (b.roam = { x, z }); }
      return (b.roam = { x: this.zone.x, z: this.zone.z });
    },
    /* Bots go inside before it closes. */
    shelter(f, b) {
      const { zone } = this, z = this.zoneNow(), d = Math.hypot(f.x - zone.x, f.z - zone.z), room = Math.max(0.6, z.to - 1);
      b.hurry = d > z.r - 0.3 || (d > room && (z.closing || z.left < 5));
      if (!b.hurry && d <= Math.max(room, z.r - 2)) return null;
      const k = clamp((z.to * 0.6) / (d || 1), 0, 1), x = zone.x + (f.x - zone.x) * k, y = zone.z + (f.z - zone.z) * k;
      return this.grid.open(x, y) ? { x, z: y } : { x: zone.x, z: zone.z };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
