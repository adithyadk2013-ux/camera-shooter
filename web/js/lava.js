/* Camera Shooter - Floor is lava: everybody for themselves, one life each, and nothing but a bat in your hands.
   Lava floods the ground again and again, every time higher than before. So climb, and knock the others down.
   How high it stands comes from the clock, and where the towers are from the number of the battle (luck),
   so every phone knows both by itself. One more kind for teams.js. No drawing and no page in here.         */
(function (root) {
  const CS = root.CS, { clamp, damp } = CS, T = CS.TEAM;
  const LEAP = 6;
  /* tops: how high the lava comes each time. The steps of a tower are 0.9, 1.7, 2.5 and 3.2 metres high, so every time
     one step fewer is safe. calm: seconds until the first time, rest: between two of them, warn: how long before it you
     hear the siren, then how long it rises, stays and falls. After the last one it comes once more and never stops rising.
     dmg: health it costs, more every time, every so many seconds. soft: what is left of the damage of the bat. push: how far it knocks you. */
  CS.LAVA = { tops: [0.5, 1.25, 2.05, 2.8], calm: 13, rest: 8, warn: 5, rise: 2, stay: 8, fall: 2, sudden: 1.6, creep: 0.28, dmg: [8, 10, 13, 16, 20], every: 0.4, soft: 0.12, push: 8.6, hop: 3.4, blame: 5, prize: 40 };
  /* The four steps of a tower: where they are in its own space and how high. You go round once to get to the top. */
  CS.STEPS = [[-0.7, 0.7, 0.9], [0.7, 0.7, 1.7], [0.7, -0.7, 2.5], [-0.7, -0.7, 3.2]];

  Object.assign(CS.Game.prototype, {
    setLava() {
      const rand = CS.random(this.luck * 17 + 11), { grid } = this, list = [], most = this.half - 2.6, many = this.size + 3;
      for (const s of this.solids) { s.blast = false; s.hp = s.full = 0; }
      const mid = grid.flood(0, 0, new Uint16Array(grid.n * grid.n));
      /* Room for a tower, and a way around it. */
      const ring = (x, z, r) => { let n = 0; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; n += grid.open(x + Math.sin(a) * r, z + Math.cos(a) * r) ? 1 : 0; } return n; };
      const fits = (x, z, strict) => grid.open(x, z) && mid[grid.at(z) * grid.n + grid.at(x)] !== 65535 && !this.starts.some((q) => Math.hypot(q.x - x, q.z - z) < 2.5) && ring(x, z, 0.8) === 16 && ring(x, z, 1.5) === 16 && ring(x, z, 2.3) >= (strict ? 15 : 11);
      for (let n = 0; n < many; n++) {
        let best = null, far = 0;
        /* Of many places the one that is farthest from the other towers and not right at the edge. */
        for (let i = 0; i < 260; i++) {
          const x = (rand() * 2 - 1) * most, z = (rand() * 2 - 1) * most, d = list.reduce((k, q) => Math.min(k, Math.hypot(q.x - x, q.z - z)), n ? 99 : 14 - Math.hypot(x, z));
          if (d > far && d > 4.6 && fits(x, z, i < 170)) { far = d; best = { x, z }; }
        }
        /* Nothing, on a map that is full of things: look everywhere, step by step. */
        if (!best) for (let x = -most; x <= most; x += 0.5) for (let z = -most; z <= most; z += 0.5) { const d = list.reduce((k, q) => Math.min(k, Math.hypot(q.x - x, q.z - z)), n ? 99 : 14 - Math.hypot(x, z)); if (d > far && d > 4.6 && fits(x, z, false)) { far = d; best = { x, z }; } }
        if (!best) break;
        /* You step onto it from a side that is open. */
        let rot = 0, free = -1;
        for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, foot = CS.footOf({ ...best, rot: a }), score = foot.reduce((s, q) => s + (grid.open(q.x, q.z) ? 1 : 0), 0) + rand() * 0.5; if (score > free) { free = score; rot = a; } }
        list.push({ kind: 'tower', ...best, y: 0, rot, look: n });
      }
      /* A tower that shuts somebody in goes away again. */
      const real = this.solids, open = () => { const flow = grid.flood(0, 0, mid); return this.starts.find((q) => !grid.open(q.x, q.z) || flow[grid.at(q.z) * grid.n + grid.at(q.x)] === 65535); };
      const stuck = open();
      for (let k = 0; k < many && list.length > 3; k++) {
        grid.rebuild(real.concat(CS.makeSolids(list)));
        const q = open();
        if (!q || stuck) break;
        list.splice(list.reduce((a, t, n) => (Math.hypot(t.x - q.x, t.z - q.z) < Math.hypot(list[a].x - q.x, list[a].z - q.z) ? n : a), 0), 1);
      }
      list.forEach((t, n) => { t.look = n; });
      this.things = list;
      this.towers = list.map((p, n) => ({ n, x: p.x, z: p.z, rot: p.rot, foot: CS.footOf(p), steps: CS.STEPS.map(([x, z, h]) => ({ ...CS.turnBy(p, x, z), h })) }));
      const more = CS.makeSolids(list);
      for (const s of more) { s.id += this.solids.length; s.extra = true; }
      this.solids = this.solids.concat(more);
      grid.rebuild(this.solids);
      this.soft = CS.LAVA.soft;
      this.lull = 0;
      this.sting = 0;
      this.on((type, d) => {
        /* The bat: whoever is hit flies away from it. Every phone moves its own player, the host moves the bots. */
        if (type === 'ouch' && this.me && this.me.alive && d.x !== undefined) this.knock(this.me, this.me.x - d.x, this.me.z - d.z);
        if (type === 'hurt' && d.foe.seat !== undefined && this.host && !d.foe.remote && d.info.dir) { this.knock(d.foe, d.info.dir[0], d.info.dir[2]); d.foe.hitBy = { by: d.info.by, at: this.time }; }
      });
    },
    knock(p, x, z, push = CS.LAVA.push, hop = CS.LAVA.hop) {
      const len = Math.hypot(x, z);
      if (len < 0.05) return;
      if (p === this.me) {
        if (p.zip) p.letGo(0);
        if (p.skidding > 0) p.endSkid();
        p.vx = (x / len) * push; p.vz = (z / len) * push; p.vy = Math.max(p.vy, hop); p.grounded = false; p.on = null; p.off = 1; p.flung = 0.45;
      } else { p.vx = (x / len) * push; p.vz = (z / len) * push; p.vy = Math.max(p.vy, hop); p.dazed = 0.42; }
      this.emit('knocked', { who: p, mine: p === this.me });
    },
    /* How high it stands now. is: calm, warn, rise, stay, fall or last. left: seconds until that changes. top: how high it comes next. */
    lavaNow(t = this.phase === 'rest' ? 0 : T.time.lava - this.timeLeft) {
      const L = CS.LAVA;
      for (let n = 0; n < L.tops.length; n++) {
        const top = L.tops[n], wait = n ? L.rest : L.calm;
        if (t < wait) return { n, y: 0, top, is: wait - t <= L.warn ? 'warn' : 'calm', left: wait - t };
        t -= wait;
        if (t < L.rise) return { n, y: (top * t) / L.rise, top, is: 'rise', left: L.rise - t };
        t -= L.rise;
        if (t < L.stay) return { n, y: top, top, is: 'stay', left: L.stay - t };
        t -= L.stay;
        if (t < L.fall) return { n, y: top * (1 - t / L.fall), top, is: 'fall', left: L.fall - t };
        t -= L.fall;
      }
      if (t < L.rest) return { n: L.tops.length, y: 0, top: 9, is: L.rest - t <= L.warn ? 'warn' : 'calm', left: L.rest - t, last: true };
      t -= L.rest;
      return { n: L.tops.length, y: t < L.rise ? (L.sudden * t) / L.rise : L.sudden + L.creep * (t - L.rise), top: 9, is: 'last', left: 0, last: true };
    },
    /* The lowest step of a tower that stays dry this time. */
    drySteps(top = this.lavaNow().top) { const n = CS.STEPS.findIndex(([, , h]) => h > top + 0.1); return n < 0 ? CS.STEPS.length - 1 : n; },
    /* The one closest to you, for the arrow on the screen. */
    nearTower(p) { return this.towers.reduce((a, b) => (!a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), null); },
    stepLava(dt) {
      const { me } = this, L = CS.LAVA, now = this.lavaNow();
      if (now.is !== this.flow) { this.flow = now.is; this.emit('lava', { is: now.is, n: now.n, top: now.top, last: Boolean(now.last) }); }
      if ((this.sting -= dt) > 0) return;
      this.sting = L.every;
      if (now.y < 0.06) return;
      const dmg = L.dmg[Math.min(now.n, L.dmg.length - 1)], blamed = (p) => (p.hitBy && this.time - p.hitBy.at < L.blame ? p.hitBy.by : '');
      /* Every phone looks after its own player, the host after the bots. Whoever knocked you in gets the point. */
      if (me && me.alive && me.y < now.y - 0.12) { me.hurt(dmg, me.x, me.z, blamed(me)); this.emit('burnt', { lava: true }); }
      if (this.host) for (const s of this.seats) { const { f } = s; if (s.who === 'bot' && f && !f.dead && f.up < now.y - 0.12) { f.hp -= dmg; f.flash = 0.1; this.emit('sizzle', { x: f.x, y: now.y, z: f.z }); if (f.hp <= 0) this.kill(f, { by: blamed(f) }); } }
    },

    /* ---------- bots who know what is coming ---------- */
    /* Which tower: a close one without too many others on it. */
    pickTower(f, seat) {
      const { grid } = this, flow = grid.flood(f.x, f.z, new Uint16Array(grid.n * grid.n));
      let best = null, low = 1e9;
      for (const t of this.towers) {
        const crowd = this.seats.reduce((n, s) => { if (s === seat) return n; const p = this.standing(s); return n + ((s.f && s.f.bot && s.f.bot.tower === t) || (p && Math.hypot(p.x - t.x, p.z - t.z) < 2.4 && p.y > 0.5) ? 1 : 0); }, 0);
        const way = Math.min(...t.foot.map((q) => { const d = grid.open(q.x, q.z) ? flow[grid.at(q.z) * grid.n + grid.at(q.x)] : 65535; return d === 65535 ? 900 : d / 20; }), 900);
        const d = Math.max(way, Math.hypot(t.x - f.x, t.z - f.z)) + crowd * 4 + this.rand() * 2;
        if (d < low) { low = d; best = t; }
      }
      return best;
    },
    /* Returns false when there is nothing to be afraid of: then it goes after the others like in any battle. */
    thinkLava(f, def, dt, b, skill) {
      const now = this.lavaNow(), danger = now.is !== 'calm', wait = now.is === 'warn' ? CS.LAVA.warn - now.left : 9;
      f.dazed = Math.max(0, (f.dazed || 0) - dt);
      if (f.dazed > 0) { this.drift(f, def, dt); return true; }
      if (now.is === 'warn' && b.round !== now.n) { b.round = now.n; b.tower = null; b.late = 0.2 + this.rand() * (2.4 / (0.5 + skill)); b.step = -1; }
      /* It is over: down again, away from the middle of the tower. */
      if (!danger) {
        b.tower = null;
        if (f.up < 0.35) return false;
        const t = this.nearTower(f), foot = t && Math.hypot(f.x - t.x, f.z - t.z) < 2.6 ? t.foot[f.seat % 2] : null, x = foot ? foot.x - f.x : Math.sin(f.yaw), z = foot ? foot.z - f.z : Math.cos(f.yaw), l = Math.hypot(x, z) || 1;
        this.stride(f, def, dt, (x / l) * 2.6, (z / l) * 2.6);
        return true;
      }
      if (wait < b.late) return false;
      if (!b.tower) { b.tower = this.pickTower(f, this.seats[f.seat]); b.step = -1; b.plan = 0; }
      const t = b.tower;
      if (!t) return false;
      const goal = Math.min(CS.STEPS.length - 1, Math.max(this.drySteps(now.top), f.seat % 3 === 0 ? 2 : 0));
      /* Which step it stands on: the highest one below its feet. */
      let on = -1;
      if (Math.hypot(f.x - t.x, f.z - t.z) < 2.6) t.steps.forEach((s, n) => { if (f.up > s.h - 0.2 && Math.max(Math.abs(f.x - s.x), Math.abs(f.z - s.z)) < 0.95) on = n; });
      if (on < 0 && f.up < 0.35) b.step = -1; else if (on >= 0) b.step = on;
      const prey = this.batAt(f, dt, b);
      if (b.step >= goal && f.up >= t.steps[goal].h - 0.3) {
        /* Up there: stay in the middle of the step, look at whoever comes. */
        const s = t.steps[Math.max(goal, b.step)], x = s.x - f.x + Math.sin(this.time * 1.7 + f.seat) * 0.2, z = s.z - f.z + Math.cos(this.time * 1.3 + f.seat) * 0.2;
        this.stride(f, def, dt, clamp(x * 3, -1.4, 1.4), clamp(z * 3, -1.4, 1.4), prey || { x: f.x * 2 - t.x, z: f.z * 2 - t.z });
        return true;
      }
      const next = t.steps[Math.min(CS.STEPS.length - 1, b.step + 1)], away = Math.hypot(next.x - f.x, next.z - f.z);
      if (b.step < 0 && f.up < 0.35) {
        /* To the foot of the tower first. */
        const foot = t.foot.reduce((a, q) => (Math.hypot(q.x - f.x, q.z - f.z) < Math.hypot(a.x - f.x, a.z - f.z) ? q : a)), far = Math.hypot(foot.x - f.x, foot.z - f.z);
        if (far > 0.7 && away > 1.9) {
          if ((b.plan -= dt) <= 0) { b.plan = 0.5; b.flow = this.grid.flood(foot.x, foot.z, b.flow || new Uint16Array(this.grid.n * this.grid.n)); }
          let x = 0, z = 0;
          if (this.grid.straight(f.x, f.z, foot.x, foot.z, 0.4)) { x = (foot.x - f.x) / far; z = (foot.z - f.z) / far; } else if (this.grid.downhill(f.x, f.z, b.flow, this.way)) { x = this.way.x; z = this.way.z; }
          const v = def.speed * 1.75, ox = f.x, oz = f.z;
          this.stride(f, def, dt, x * v, z * v);
          b.stuck = Math.hypot(f.x - ox, f.z - oz) < v * dt * 0.25 ? (b.stuck || 0) + dt : 0;
          if (b.stuck > 0.5 && f.vy === 0) { b.stuck = 0; f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); }
          return true;
        }
      }
      /* The next step up. Not everybody jumps at the right moment. */
      if (f.vy === 0 && f.up < next.h - 0.1 && away < 2) { b.ready = (b.ready === undefined ? 0.1 : b.ready) - dt; if (b.ready <= 0) { b.ready = 0.12 + this.rand() * (0.5 / (0.4 + skill)); f.vy = LEAP; this.emit('foejump', { foe: f }); } }
      const l = away || 1, v = f.vy !== 0 || f.up >= next.h - 0.35 ? 3 : 1.6;
      this.stride(f, def, dt, ((next.x - f.x) / l) * Math.min(v, away * 5), ((next.z - f.z) / l) * Math.min(v, away * 5));
      return true;
    },
    /* One step at this speed, and a look where it goes or at somebody. */
    stride(f, def, dt, vx, vz, at) {
      f.vx = damp(f.vx, vx, 9, dt); f.vz = damp(f.vz, vz, 9, dt);
      this.drift(f, def, dt);
      const x = at ? at.x - f.x : f.vx, z = at ? at.z - f.z : f.vz;
      if (Math.hypot(x, z) > 0.3) this.face(f, Math.atan2(x, z), 8, dt);
    },
    drift(f, def, dt) { f.x += f.vx * dt; f.z += f.vz * dt; this.slide(f, def.size, f.up); this.footing(f, def, dt, null); },
    /* Somebody within reach of the bat? Then it swings. */
    batAt(f, dt, b) {
      const seat = this.seats[f.seat], p = this.rivals(f.side).reduce((a, q) => { const d = Math.hypot(q.x - f.x, q.z - f.z); return d < 2.4 && Math.abs(q.y - f.up) < 1.7 && (!a || d < a.d) ? { q, d } : a; }, null);
      if (!p) return null;
      this.claw(f, seat, b, p.q, p.d, this.clear(f.x, f.up + 1.3, f.z, p.q.x, p.q.y + 1.2, p.q.z), dt);
      return p.q;
    },
  });
  /* From the space of a tower to the map, and the two places in front of its lowest step. */
  CS.turnBy = (p, x, z) => { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0); return { x: p.x + x * c + z * s, z: p.z - x * s + z * c }; };
  CS.footOf = (p) => [CS.turnBy(p, -0.7, 2.05), CS.turnBy(p, -2.05, 0.7)];
})(typeof window !== 'undefined' ? window : globalThis);
