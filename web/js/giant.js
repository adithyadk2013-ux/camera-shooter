/* Camera Shooter - Against the giant: one of you grows as tall as a house, and all the others have to bring the giant down.
   The giant has a club, throws rocks, and shakes the ground after every jump. The others keep their own weapons and
   have three lives each. Side 0: the small ones, side 1: the giant. One more kind for teams.js.
   No drawing and no page in here.                                                                                        */
(function (root) {
  const CS = root.CS, { clamp } = CS, LEAP = 6;
  /* size: how many times as big, pace: how fast it walks. hp: health to begin with, and more for every person and every bot against it.
     ring: what runs over the ground after a jump, and how long until the next one. swing: what a bot's club does. push, hop: how far it throws you. */
  CS.GIANT = { size: 2.5, pace: 1.08, lives: 3, hp: [-1150, 2200, 980], ring: { dmg: 24, far: 11, fast: 8.5, rest: 2.2 }, swing: 50, reach: 3.7, push: 9.5, hop: 4.2, most: 20000 };

  Object.assign(CS.Game.prototype, {
    setGiant() {
      this.lives = CS.GIANT.lives;
      this.giantFull = 0;
      this.quakeIn = 0;
      this.on((type, d) => {
        const { me } = this;
        /* Whoever is hit by the club or a rock flies away from it. Every phone moves its own player, the host moves the bots. */
        if (type === 'ouch' && me && me.alive && !me.big && d.x !== undefined && d.dmg > 20) this.knock(me, me.x - d.x, me.z - d.z, d.dmg > 30 ? CS.GIANT.push : 3.5, d.dmg > 30 ? CS.GIANT.hop : 2.6);
        if (type === 'hurt' && this.host && d.foe.seat !== undefined && !d.foe.big && !d.foe.remote && !d.foe.dead && d.dmg > 20 && d.info.dir && this.first >= 0 && this.seatOf(d.info.by) === this.seats[this.first]) this.knock(d.foe, d.info.dir[0], d.info.dir[2], CS.GIANT.push * 0.8, CS.GIANT.hop);
        /* You are the giant and come down again. */
        if (type === 'landed' && me && me.big && me.alive && d.fast > 4.5) this.quake(me.x, me.y, me.z, me.id);
      });
    },
    /* More people against it: more health. */
    giantHp() {
      const [base, person, bot] = CS.GIANT.hp, small = this.seats.filter((s) => !s.side), g = this.giant;
      return Math.round((base + small.reduce((n, s) => n + (s.who === 'bot' ? bot : person), 0)) * (g && g.who !== 'bot' ? 1 : 0.8 + 0.2 * this.level));
    },
    pickGiant() { this.turn(this.seats[Math.floor(this.rand() * this.seats.length)], true); },
    /* How big this place is, and how much health it has when it is new. */
    bigOf(s) { return this.kind === 'giant' && s.side ? CS.GIANT.size : undefined; },
    fullOf(s) { return this.kind === 'giant' && s.side ? this.giantFull || (this.giantFull = this.giantHp()) : 100; },
    growMe() {
      const { me, mySeat: s } = this, big = this.bigOf(s);
      me.big = big;
      if (!big) { me.maxHp = 100; return; }
      me.maxHp = this.fullOf(s);
      me.kit = { id: 'boulder', def: CS.WEAPONS.boulder, count: Infinity };
      me.kitCool = 1;
    },
    /* A low roof: the giant ducks. */
    duck(p, dt) {
      let top = 99;
      for (const s of this.solids) if (!s.gone && s.y0 > p.y + 1.4 && s.y0 < p.y + 6 && CS.rays.covers(s, p.x, p.z, 0.5)) top = Math.min(top, s.y0);
      const want = Math.min(p.eye - p.y, Math.max(1.2, top - p.y - 0.35));
      p.stoop = p.stoop === undefined ? want : CS.damp(p.stoop, want, 9, dt);
      return p.y + p.stoop;
    },
    /* The ground shakes, and a ring runs out from there. */
    quake(x, y, z, by, told) {
      if (!told && this.quakeIn > 0) return;
      const { ring } = CS.GIANT;
      this.quakeIn = ring.rest;
      this.rings.push({ x, y, z, r: 1.4, far: ring.far, fast: ring.fast, dmg: ring.dmg, by, hits: new Set() });
      this.emit('stomp', { x, y, z, by, told: Boolean(told) });
    },
    stepGiant(dt) {
      const g = this.giant, p = g && this.standing(g);
      this.quakeIn = Math.max(0, this.quakeIn - dt);
      if (p) g.left = p.hp;
      if (!this.host || !g) return;
      /* The ring and the bots: some of them jump in time. */
      const dodge = 0.3 + CS.LEVELS[this.level].bot * 0.35;
      for (const o of this.rings) for (const s of this.seats) {
        const { f } = s;
        if (!o.hits || s.side || s.who !== 'bot' || !f || f.dead || o.hits.has(s.n)) continue;
        const d = Math.hypot(f.x - o.x, f.z - o.z);
        if (d - o.r < 1.7 && d > o.r && f.wary !== o) { f.wary = o; if (f.vy === 0 && this.rand() < dodge) { f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); } }
        if (Math.abs(d - o.r) > 0.4) continue;
        o.hits.add(s.n);
        if (Math.abs(f.up - o.y) < 0.35) this.hurtFoe(f, o.dmg, { by: o.by, part: 'blast', at: [f.x, f.up + 0.6, f.z], dir: [(f.x - o.x) / (d || 1), 0, (f.z - o.z) / (d || 1)] });
      }
    },
    small() { return this.seats.filter((s) => !s.side); },
    giantDone(dt) {
      const g = this.giant;
      if (!g) return false;
      if (g.fell || !this.small().some((s) => !s.out)) return true;
      this.lull = this.seats.some((s) => s.who !== 'bot' && !s.out) ? 0 : (this.lull || 0) + dt;
      return this.lull > 20;
    },
    endGiant() {
      const { mySeat: me, giant: g } = this, beaten = Boolean(g && g.fell);
      if (this.winner < 0) this.winner = beaten ? 1 : 0;
      const won = this.winner === 1;
      this.emit('teamover', { won: Boolean(me) && (me.side ? !won : won), draw: false, beaten: won, winner: g, left: this.small().filter((s) => !s.out).length });
    },

    /* ---------- a bot who is the giant ---------- */
    thinkGiant(f, def, dt, seat, b, skill) {
      f.dazed = 0;
      for (const k of ['rest', 'rock', 'stomp', 'hold']) b[k] = (b[k] === undefined ? { rest: 0.8, rock: 3, stomp: 4, hold: 0 }[k] : b[k]) - dt;
      const all = this.rivals(1), dist = (p) => Math.hypot(p.x - f.x, p.z - f.z);
      if (!b.prey || b.hold <= 0 || !all.includes(b.prey)) { b.prey = all.reduce((a, p) => (!a || dist(p) * (p === b.last ? 0.75 : 1) < dist(a) * (a === b.last ? 0.75 : 1) ? p : a), null); b.last = b.prey; b.hold = 2.5; }
      const p = b.prey, d = p ? dist(p) : 99, eye = f.up + 3.4, sees = Boolean(p) && this.clear(f.x, eye, f.z, p.x, p.y + 1.2, p.z);
      /* Halfway through something: a swing, a throw or a jump. */
      if (b.act) {
        b.act.t += dt;
        const { is, t } = b.act;
        f.vx *= 1 - 5 * dt; f.vz *= 1 - 5 * dt;
        f.x += f.vx * dt; f.z += f.vz * dt;
        this.slide(f, def.size, f.up);
        if (p && t < 0.3) this.face(f, Math.atan2(p.x - f.x, p.z - f.z), 5, dt);
        const was = f.vy;
        this.footing(f, def, dt, null);
        if (is === 'swing' && t >= 0.36 && !b.act.done) { b.act.done = true; this.clubAll(f, seat, all); }
        if (is === 'rock' && t >= 0.5 && !b.act.done) { b.act.done = true; if (p) this.hurl(f, seat, p, skill); }
        if (is === 'stomp' && ((was < 0 && f.vy === 0) || t > 3)) { this.quake(f.x, f.up, f.z, f.id); b.act = null; return; }
        if (is !== 'stomp' && t > 0.75) b.act = null;
        return;
      }
      const near = all.filter((q) => dist(q) < 8.5).length;
      if (p && d < CS.GIANT.reach - 0.4 && Math.abs(p.y - f.up) < 3.2 && b.rest <= 0) { b.rest = 1.5 / (0.65 + skill * 0.45); b.act = { is: 'swing', t: 0 }; this.emit('giantup', { foe: f }); return; }
      if (near && b.stomp <= 0 && f.vy === 0) { b.stomp = (5 + this.rand() * 3) / (0.7 + skill * 0.35); b.act = { is: 'stomp', t: 0 }; f.vy = LEAP * 1.25; this.emit('foejump', { foe: f }); this.emit('giantup', { foe: f }); return; }
      if (p && sees && d > 5.5 && b.rock <= 0) { b.rock = (4.5 + this.rand() * 3) / (0.7 + skill * 0.35); b.act = { is: 'rock', t: 0 }; this.emit('giantup', { foe: f }); return; }
      this.goThere(f, def, b, p && d > 1.9 ? { x: p.x, z: p.z } : null, def.speed * 1.55 * CS.GIANT.pace * (0.86 + skill * 0.14), dt);
      if (p && d < 7) this.face(f, Math.atan2(p.x - f.x, p.z - f.z), 5, dt);
    },
    clubAll(f, seat, all) {
      f.slash = this.time;
      this.emit('foeslash', { foe: f });
      for (const p of all) {
        const d = Math.hypot(p.x - f.x, p.z - f.z), dir = [(p.x - f.x) / (d || 1), 0, (p.z - f.z) / (d || 1)];
        if (d > CS.GIANT.reach || Math.abs(p.y - f.up) > 3.4 || Math.abs(CS.wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.yaw)) > 0.95 + 0.4 / (d + 0.1) || !this.clear(f.x, f.up + 2.6, f.z, p.x, p.y + 1.3, p.z)) continue;
        const s = p.me ? this.mySeat : this.seats[p.seat], at = [p.x, p.y + 1.1, p.z];
        this.emit('botshot', { seat, to: at, hit: true, target: s, dmg: CS.GIANT.swing, blade: true });
        if (p.me) p.hurt(CS.GIANT.swing, f.x, f.z, f.id); else if (!p.remote) this.hurtFoe(p, CS.GIANT.swing, { by: f.id, part: 'body', at, dir });
      }
    },
    hurl(f, seat, p, skill) {
      const from = [f.x + Math.sin(f.yaw) * 0.9, f.up + 3.9, f.z + Math.cos(f.yaw) * 0.9], go = this.paceNow(p), d = Math.hypot(p.x - from[0], p.z - from[2]), T1 = clamp(d / 12, 0.55, 1.5), off = () => (this.rand() * 2 - 1) * (1.1 - skill * 0.3);
      this.pitch(seat, 'rock', from, this.arc(from, [p.x + go.x * T1 * 0.7 + off(), p.y + 0.4, p.z + go.z * T1 * 0.7 + off()], T1));
    },
  });
  /* The one who is the giant, once that is known. */
  Object.defineProperty(CS.Game.prototype, 'giant', { get() { return this.kind === 'giant' && this.first >= 0 ? this.seats[this.first] : null; }, configurable: true });
})(typeof window !== 'undefined' ? window : globalThis);
