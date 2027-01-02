/* Camera Shooter - Hot bomb: somebody holds a bomb that ticks. Touch somebody else to pass it on before it goes off.
   Everybody for themselves, one life each, and nobody has a gun: whoever holds the bomb runs a little faster, the others can
   only push. The host knows when it goes off, and the phone of whoever holds it decides whom it touches.
   One more kind for teams.js. No drawing and no page in here.                                                              */
(function (root) {
  const CS = root.CS, { clamp } = CS, G = CS.Game.prototype, { hypot, max, min, abs, sin, cos, atan2 } = Math;
  /* fuse: seconds until it goes off, somewhere between these two, and a little shorter every time. pause: until somebody gets the
     next one. touch: how close is close enough. cool: nobody can pass it on sooner than this. back: and not to whoever it came from.
     wide, push, hop: who flies away when it goes off, and when somebody is pushed. late: a message may need that long. */
  CS.BOMB = { fuse: [12, 20], less: 0.7, least: 8, first: 2.5, pause: 3, touch: 1.15, high: 1.5, cool: 0.85, back: 2, wide: 4.2, push: 7, hop: 3.1, swift: 1.3, late: 0.25 };
  const B = CS.BOMB;

  Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    setBomb() {
      /* by: who has it (-1 nobody), t: seconds left, or until the next one. n counts every time it changes hands, bangs how often it went off. */
      this.bomb = { by: -1, t: B.first, full: 1, n: 0, bangs: 0, gone: -1, from: -1, cool: 0, no: 0, tick: 0, told: -9, lost: 0 };
      this.lull = 0;
      this.on((type, d) => {
        const { me } = this;
        /* A push: every phone moves its own player, the host moves the bots. */
        if (type === 'ouch' && me && me.alive && d.x !== undefined) this.knock(me, me.x - d.x, me.z - d.z, B.push, B.hop);
        if (type !== 'hurt' || d.foe.seat === undefined) return;
        if (this.host && !d.foe.remote && !d.foe.dead && d.info.dir) this.knock(d.foe, d.info.dir[0], d.info.dir[2], B.push, B.hop);
        /* You hit somebody with the bomb: it is theirs now. */
        if (me && d.info.by === me.id && d.info.weapon === 'hotbomb') this.handOver(this.mySeat, this.seats[d.foe.seat]);
      });
    },
    get holder() { return (this.bomb && this.seats[this.bomb.by]) || null; },
    /* Whose name stands behind a takedown. */
    callOf(s) { return !s ? '' : s.who === 'bot' ? 'seat' + s.n : s.who; },

    /* Everybody sees at once who has it: what they hold in their hands changes. */
    give(n, from = -1) {
      const q = this.bomb, was = this.seats[q.by], s = this.seats[n];
      q.by = n; q.from = from; q.cool = B.cool; q.no = from >= 0 ? B.back : 0; q.tick = 0; q.lost = 0;
      for (const o of [was, s]) { if (!o) continue; if (o === this.mySeat) { if (this.me.alive) this.armMe(); } else if (o.f) o.f.gun = this.armOf(o); if (o.body) o.body.gun = this.armOf(o); if (o.f && o.f.bot) Object.assign(o.f.bot, { prey: null, plan: 0, spot: null, slow: 0.25 + this.rand() * 0.45 }); }
      if (s) this.emit('bombgot', { seat: s, from: this.seats[from] || null, mine: s === this.mySeat });
    },
    /* From one to another. Returns whether that worked. */
    handOver(from, to, told = false) {
      const q = this.bomb;
      if (!from || !to || from === to || this.phase !== 'fight' || q.by !== from.n || to.out || (!told && (q.cool > 0 || (to.n === q.from && q.no > 0) || !this.standing(to)))) return false;
      q.n++;
      from.passed = (from.passed || 0) + 1;
      this.give(to.n, from.n);
      if (!this.host) q.told = this.time;
      if (!told && from === this.mySeat) this.emit('passed', { to, n: q.n });
      return true;
    },
    stepBomb(dt) {
      const q = this.bomb, { me } = this, s = this.seats[q.by], p = s && this.standing(s);
      /* Nobody loses health here. */
      if (me && me.alive) me.hp = me.maxHp;
      if (this.host) for (const o of this.seats) if (o.f && !o.f.remote && !o.f.dead) o.f.hp = o.f.max;
      q.cool -= dt; q.no -= dt; q.t -= dt;
      if (q.by < 0) { if (this.host && q.t <= 0) this.nextBomb(); return; }
      /* The shorter the time, the faster it ticks. */
      if (p && (q.tick -= dt) <= 0) { const k = clamp(q.t / (q.full || 1), 0, 1); q.tick = 0.13 + 0.87 * k; this.emit('ticked', { seat: s, x: p.x, y: p.me ? p.y : p.up, z: p.z, k, mine: s === this.mySeat }); }
      if (s === this.mySeat && p && q.cool <= 0) {
        const near = this.reached(me, s);
        if (near) { this.handOver(s, near); return; }
      }
      if (!this.host) return;
      /* Whoever had it fell down a hole, or left. */
      if (!p) { if ((q.lost += dt) > 0.6) { q.by = -1; q.t = 1; q.n++; } return; }
      q.lost = 0;
      if (q.t <= (s.who === 'bot' || s === this.mySeat ? 0 : -B.late)) { q.bangs++; q.n++; q.gone = q.by; this.goBang(s); }
    },
    /* Somebody close enough to touch. */
    reached(p, s) {
      const q = this.bomb, y = p.me ? p.y : p.up;
      let best = null, low = B.touch;
      for (const o of this.seats) {
        if (o === s || o.out || (o.n === q.from && q.no > 0)) continue;
        const f = this.standing(o);
        if (!f) continue;
        const d = hypot(f.x - p.x, f.z - p.z);
        if (d < low && abs((f.me ? f.y : f.up) - y) < B.high) { low = d; best = o; }
      }
      return best;
    },
    nextBomb() {
      const q = this.bomb, up = this.seats.filter((s) => !s.out && this.standing(s)), rest = up.filter((s) => s.n !== q.last), list = rest.length ? rest : up;
      if (list.length < 1 || up.length < 2) { q.t = 0.5; return; }
      const s = list[Math.floor(this.rand() * list.length)], [a, b] = B.fuse;
      q.last = s.n;
      q.full = q.t = max(B.least, a + this.rand() * (b - a) - q.bangs * B.less);
      q.n++;
      this.give(s.n);
    },
    /* It went off. Every phone looks after its own player, the host after the bots. */
    goBang(s) {
      const q = this.bomb, { me } = this, p = this.standing(s) || s.f, from = this.seats[q.from], by = from && from !== s ? this.callOf(from) : '';
      q.by = -1; q.t = B.pause;
      if (!p) return;
      const x = p.x, y = p.me ? p.y : p.up, z = p.z, mine = s === this.mySeat;
      this.emit('bombed', { seat: s, from: from && from !== s ? from : null, x, y, z, mine });
      for (const o of this.seats) {
        if (o === s) continue;
        const f = this.standing(o);
        if (!f || hypot(f.x - x, f.z - z) > B.wide || (o !== this.mySeat && !(this.host && o.who === 'bot'))) continue;
        this.knock(f, f.x - x, f.z - z, B.push * 1.2, B.hop * 1.25);
      }
      if (mine) { me.safe = 0; me.hurt(9999, x, z, by); } else if (this.host && s.who === 'bot' && s.f) this.kill(s.f, { by, part: 'blast', dir: [0, 1, 0] });
    },

    /* ---------- for the others ---------- */
    packBomb() { const q = this.bomb; return [q.by, Math.round(max(0, q.t) * 10), Math.round(q.full * 10), q.n, q.bangs, q.gone, q.from]; },
    copyBomb(a) {
      const q = this.bomb, int = (v, lo, hi) => clamp(Math.round(+v) || 0, lo, hi), most = this.seats.length - 1, by = int(a[0], -1, most), n = int(a[3], 0, 1e6), bangs = int(a[4], 0, 99);
      if (bangs > q.bangs) { q.bangs = bangs; const s = this.seats[int(a[5], -1, most)]; if (s) { q.n = n; this.goBang(s); } }
      /* You just passed it on, and the host does not know yet. */
      if (n < q.n && this.time - q.told < 1) return;
      q.n = n; q.t = int(a[1], 0, 600) / 10; q.full = max(1, int(a[2], 0, 600) / 10);
      if (by !== q.by) { if (by < 0) q.by = -1; else this.give(by, int(a[6], -1, most)); }
    },

    /* ---------- bots who do not want to hold it ---------- */
    thinkBomb(f, def, dt, seat, b, skill) {
      if (f.dazed > 0) { f.dazed -= dt; this.drift(f, def, dt); return; }
      const q = this.bomb, run = def.speed * 1.6 * (0.86 + skill * 0.14) * this.paceOf(f), dist = (p) => hypot(p.x - f.x, p.z - f.z), h = this.holder && this.standing(this.holder);
      for (const k of ['swipe', 'look', 'slow']) b[k] = (b[k] || 0) - dt;
      if (q.by === f.seat) {
        /* Somebody close by, and not whoever it just came from. */
        if (b.look <= 0 || !b.prey) {
          b.look = 0.4;
          let low = 1e9; b.prey = null;
          for (const o of this.seats) { const p = o !== seat && !o.out && !(o.n === q.from && q.no > 0) && this.standing(o); if (!p || p.veil > 0) continue; const d = dist(p) * (p === b.last ? 0.75 : 1); if (d < low) { low = d; b.prey = p; } }
          b.last = b.prey;
        }
        const p = b.prey;
        if (!p || b.slow > 0) { this.stride(f, def, dt, 0, 0, p); return; }
        /* Where they will be, not where they are. */
        const d = dist(p), go = this.paceNow ? this.paceNow(p) : { x: 0, z: 0 }, k = min(0.5, d * 0.07) * (0.5 + skill * 0.4);
        this.goThere(f, def, b, { x: clamp(p.x + go.x * k, 1 - this.half, this.half - 1), z: clamp(p.z + go.z * k, 1 - this.half, this.half - 1) }, run * B.swift, dt);
        if (q.cool > 0) return;
        const near = this.reached(f, seat);
        if (near) { this.handOver(seat, near); return; }
        if (d < 2.1 && b.swipe <= 0 && abs((p.me ? p.y : p.up) - f.up) < B.high && this.clear(f.x, f.up + 1.3, f.z, p.x, (p.me ? p.y : p.up) + 1.2, p.z)) {
          b.swipe = 0.7; f.slash = this.time; this.emit('foeslash', { foe: f });
          if (this.rand() < 0.3 + skill * 0.25) this.handOver(seat, p.me ? this.mySeat : this.seats[p.seat]);
        }
        return;
      }
      /* Away from it. And whoever comes too close gets a push now and then. */
      const d = h ? dist(h) : 99;
      if (h && d < 2.2 && b.swipe <= 0) { b.swipe = 1.3 + this.rand(); if (this.rand() < 0.25 + skill * 0.3) this.shoveOff(f, seat, h); }
      const scared = h && d < 7.5;
      if (!b.spot || (b.goal -= dt) <= 0 || dist(b.spot) < 1 || (scared && !b.scared)) { b.spot = scared ? this.runFrom(f, h) : this.starts[Math.floor(this.rand() * this.starts.length)]; b.goal = scared ? 0.9 + this.rand() * 0.5 : 5; }
      b.scared = scared;
      this.goThere(f, def, b, b.spot, scared ? run * 0.8 : run * 0.5, dt);
      if (scared && f.vy === 0 && d < 3.2 && this.rand() < dt * 0.8) { f.skid = 0.7; this.emit('foeskid', { foe: f }); }
      f.skid = max(0, (f.skid || 0) - dt);
      f.low = CS.damp(f.low, f.skid > 0 ? 1 : 0, 12, dt);
    },
    shoveOff(f, seat, p) {
      const to = [p.x, (p.me ? p.y : p.up) + 1.1, p.z], dir = [sin(atan2(p.x - f.x, p.z - f.z)), 0, cos(atan2(p.x - f.x, p.z - f.z))];
      f.slash = this.time;
      this.emit('foeslash', { foe: f });
      this.emit('botshot', { seat, to, hit: true, target: p.me ? this.mySeat : this.seats[p.seat], dmg: 1, blade: true });
      if (p.me) p.hurt(1, f.x, f.z, f.id); else if (!p.remote) this.hurtFoe(p, 1, { by: f.id, part: 'body', at: to, dir, weapon: 'glove' });
    },
    /* The open place that is farthest from them, and not past them. */
    runFrom(f, h) {
      let best = null, score = -1e9;
      const away = atan2(f.x - h.x, f.z - h.z);
      for (let i = 0; i < 16; i++) {
        const a = away + (this.rand() * 2 - 1) * (i < 10 ? 1.5 : 3.1), r = 4 + this.rand() * 6, x = clamp(f.x + sin(a) * r, 1.2 - this.half, this.half - 1.2), z = clamp(f.z + cos(a) * r, 1.2 - this.half, this.half - 1.2);
        if (!this.grid.open(x, z)) continue;
        const k = min(14, hypot(x - h.x, z - h.z)) - max(0, max(abs(x), abs(z)) - this.half + 4) * 0.8 - (this.grid.straight(f.x, f.z, x, z, 0.3) ? 0 : 2.5) - abs(CS.wrap(a - away)) * 1.2 + this.rand();
        if (k > score) { score = k; best = { x, z }; }
      }
      return best || this.starts[0];
    },
  }));

  const { thinkSeat, armOf, dropOut } = G;
  Object.assign(G, {
    armOf(s) { return this.kind === 'bomb' ? (this.bomb && this.bomb.by === s.n ? 'hotbomb' : 'glove') : armOf.call(this, s); },
    /* Here a takedown gives no health: you have all of it. */
    dropOut(victim, killer) { dropOut.call(this, victim, this.kind === 'bomb' ? null : killer); },
    thinkSeat(f, def, dt) {
      if (this.kind !== 'bomb' || this.phase !== 'fight') { thinkSeat.call(this, f, def, dt); return; }
      const b = f.bot || (f.bot = { plan: 0, goal: 0, look: this.rand() * 0.3, slow: 0.3 });
      this.thinkBomb(f, def, dt, this.seats[f.seat], b, CS.LEVELS[this.level].bot);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
