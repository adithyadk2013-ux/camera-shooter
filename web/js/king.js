/* Camera Shooter - Guard the king: two teams, and each of them has a king with a crown and no gun, only a golden sceptre.
   When a king goes down the other team gets a point, and the next one of that team wears the crown. Whoever stays close to
   their king gets health back, and so does the king. One more kind for teams.js. No drawing and no page in here.            */
(function (root) {
  const CS = root.CS, { clamp } = CS, T = CS.TEAM, G = CS.Game.prototype, { hypot, min, max, sin, cos, atan2 } = Math;
  /* hp: a king can take more. near: how close you have to stay, heal and own: health in a second for you and for the king, but not
     before you were left alone for so many seconds (calm). safe: seconds in which nobody can hurt a new king. */
  CS.KING = { hp: 150, near: 6, heal: 7, own: 3, calm: 2.5, safe: 3, beat: 0.5 };
  const K = CS.KING;

  const { thinkSeat, errand, armOf, armMe, fullOf, felled, mirror } = G;
  Object.assign(G, {
    /* kings: the place of each king. falls: how often a king of that side went down. Everybody begins with the same two. */
    setKing() {
      this.kings = [0, 1].map((side) => side * this.size + (Math.floor(this.luck / 3) % this.size)); this.falls = [0, 0]; this.crownBeat = 0;
      this.on((type, d) => { if (type === 'ouch' && this.me) this.me.sore = this.time; if (type === 'hurt') d.foe.sore = this.time; });
    },
    isKing(s) { return Boolean(s && this.kings && this.kings[s.side] === s.n); },
    kingOf(side) { return this.kings ? this.seats[this.kings[side]] : null; },

    armOf(s) { return this.kind === 'king' ? (this.isKing(s) ? 'sceptre' : '') : armOf.call(this, s); },
    fullOf(s) { return this.kind === 'king' ? (this.isKing(s) ? K.hp : 100) : fullOf.call(this, s); },
    mirror(s) { mirror.call(this, s); if (s.body && this.kind === 'king') s.body.hat = this.hatFor(s); },
    /* Nobody keeps their own hat under a crown, and only kings wear one. */
    hatFor(s) { return this.isKing(s) ? T.royal.crown : s.hat === T.royal.crown ? '' : s.hat; },
    armMe() { if (this.kind === 'king') this.robe(); armMe.call(this); },
    /* You are the king now, or not any more: your weapons wait for you. */
    robe() {
      const { me, mySeat } = this, on = this.isKing(mySeat);
      if (on === Boolean(me.royal)) return;
      if (on) {
        me.royal = { bag: me.bag, guns: me.guns, slot: me.slot, last: me.last, kit: { ...me.kit } };
        if (me.guard) me.unguard();
        if (me.brolly) me.brolly.open = false;
        me.veil = 0;
        me.maxHp = K.hp;
        if (me.alive) me.hp = K.hp;
      } else {
        Object.assign(me, me.royal, { royal: null, only: undefined, maxHp: 100, reloading: 0, wants: false, scoped: false });
        me.hp = min(me.hp, 100);
        this.emit('equip', { weapon: me.gun.id });
      }
    },

    /* The crown goes to somebody else. Only the host decides who, the others are told. */
    crown(side, n, fell = false) {
      const old = this.kingOf(side), s = this.seats[n];
      if (!s || s.side !== side) return;
      this.kings[side] = n;
      if (old) old.reigned = this.time;
      for (const o of new Set([old, s])) {
        if (!o) continue;
        if (o === this.mySeat) { if (this.me.alive || o !== s) this.armMe(); } else if (o.f && !o.f.dead) Object.assign(o.f, { gun: this.armOf(o), max: this.fullOf(o), ...(o.f.remote ? {} : { hp: o === s ? K.hp : min(o.f.hp, 100) }) }, o.f.bot ? { bot: null } : {});
        if (o.body) Object.assign(o.body, { gun: this.armOf(o), hat: this.hatFor(o) });
      }
      const p = this.standing(s);
      if (p && !p.remote) p.safe = max(p.safe || 0, K.safe);
      this.emit('crowned', { side, seat: s, old: old === s ? null : old, fell, mine: s === this.mySeat });
    },
    /* Who is next: somebody who stands, in turn. */
    heir(side) {
      const from = this.kings[side] % this.size, list = Array.from({ length: this.size - 1 }, (_, i) => this.seats[side * this.size + ((from + 1 + i) % this.size)]);
      return (list.find((s) => this.standing(s)) || list[0]).n;
    },
    felled(victim, killer) {
      const was = this.kind === 'king' && this.phase === 'fight' && (this.isKing(victim) || this.time - (victim.reigned === undefined ? -9 : victim.reigned) < 1.2);
      if (was && killer && killer === this.mySeat && killer.side !== victim.side) this.emit('gotking', { victim });
      const king = was && this.host && this.isKing(victim);
      felled.call(this, victim, killer);
      if (!king || this.phase !== 'fight') return;
      this.points[1 - victim.side]++;
      this.falls[victim.side]++;
      this.crown(victim.side, this.heir(victim.side), true);
    },
    stepKing(dt) {
      if ((this.crownBeat -= dt) > 0) return;
      this.crownBeat = K.beat;
      for (const side of [0, 1]) {
        const s = this.kingOf(side), p = s && this.standing(s);
        if (!p) continue;
        let close = 0;
        for (const o of this.seats) {
          const f = o !== s && o.side === side && this.standing(o);
          if (!f || hypot(f.x - p.x, f.z - p.z) > K.near) continue;
          close++;
          this.better(f, K.heal * K.beat, 100);
          if (f.me) this.emit('guarding', { seat: s });
        }
        if (close) this.better(p, K.own * K.beat, K.hp);
      }
    },
    /* A little more health. Every phone looks after its own player, the host after the bots. */
    better(p, n, most) { if (this.time - (p.sore === undefined ? -9 : p.sore) < K.calm) return; if (p.me) { if (p.hp < most) p.hp = min(most, p.hp + n); } else if (this.host && !p.remote && p.hp < most) p.hp = min(most, p.hp + n); },
    copyKings(a) {
      for (const side of [0, 1]) {
        const n = clamp(Math.round(+a[side]) || 0, 0, this.seats.length - 1), k = clamp(Math.round(+a[2 + side]) || 0, 0, 99), fell = k > this.falls[side];
        this.falls[side] = k;
        if (n !== this.kings[side] || fell) this.crown(side, n, fell);
      }
    },

    /* ---------- bots who know what a king is ---------- */
    /* They rather shoot at the king than at anybody else. */
    worth(p) { return this.kind === 'king' && this.isKing(p.me ? this.mySeat : this.seats[p.seat]) ? 0.35 : 1; },
    /* Some look after their own king, the others go for the other one. */
    errand(f, seat, b) {
      if (this.kind !== 'king') return errand.call(this, f, seat, b);
      const own = this.standing(this.kingOf(f.side)), other = this.standing(this.kingOf(1 - f.side)), dist = (p) => hypot(p.x - f.x, p.z - f.z);
      if (b.guards === undefined) { const pals = this.seats.filter((s) => s.side === f.side && s !== seat && s.f && s.f.bot && s.f.bot.guards).length; b.guards = this.size > 2 ? pals < Math.floor((this.size - 1) / 2) && this.rand() < 0.8 : this.rand() < 0.3; }
      if (b.guards && own) {
        /* Whoever comes too close to the king has to deal with you. */
        if (b.prey && hypot(b.prey.x - own.x, b.prey.z - own.z) < 7) return { x: b.prey.x, z: b.prey.z };
        if (!b.post || (b.postFor -= 0.5) <= 0 || dist(own) > K.near) { const a = this.rand() * 6.28, r = 1.8 + this.rand() * 2.4; b.at = [sin(a) * r, cos(a) * r]; b.post = true; b.postFor = 3 + this.rand() * 2; }
        return { x: clamp(own.x + b.at[0], 1 - this.half, this.half - 1), z: clamp(own.z + b.at[1], 1 - this.half, this.half - 1) };
      }
      if (other && !(b.prey && b.sees && dist(b.prey) < 4 && b.prey !== other)) return { x: other.x, z: other.z };
      return b.prey ? { x: b.prey.x, z: b.prey.z } : { x: this.spots[1 - f.side].flag.x, z: this.spots[1 - f.side].flag.z };
    },
    thinkSeat(f, def, dt) {
      if (this.kind !== 'king' || this.phase !== 'fight' || this.kings[f.side] !== f.seat) { thinkSeat.call(this, f, def, dt); return; }
      const b = f.bot || (f.bot = { look: 0, plan: 0, goal: 0 }), skill = CS.LEVELS[this.level].bot, seat = this.seats[f.seat], dist = (p) => hypot(p.x - f.x, p.z - f.z);
      if ((b.look -= dt) <= 0) {
        b.look = 0.25; b.near = []; b.prey = null;
        for (const p of this.rivals(f.side)) { const d = dist(p); if (d < 16 && this.clear(f.x, f.up + 1.45, f.z, p.x, p.y + 1.2, p.z)) { b.near.push(p); if (!b.prey || d < dist(b.prey)) b.prey = p; } }
      }
      const p = b.prey, d = p ? dist(p) : 99, home = this.spots[f.side].flag;
      /* A king goes where nobody shoots at the king, and where friends are. */
      if (!b.spot || (b.goal -= dt) <= 0 || dist(b.spot) < 0.8) {
        b.goal = b.near && b.near.length ? 1 + this.rand() * 0.8 : 2.5 + this.rand() * 2;
        let best = home, score = -1e9;
        for (let i = 0; i < 14; i++) {
          const a = this.rand() * 6.28, r = 2 + this.rand() * 6, x = clamp(f.x + sin(a) * r, 1.2 - this.half, this.half - 1.2), z = clamp(f.z + cos(a) * r, 1.2 - this.half, this.half - 1.2);
          if (!this.grid.open(x, z)) continue;
          let k = -hypot(x - home.x, z - home.z) * 0.5 + this.rand() * 1.5;
          for (const q of b.near || []) k += min(12, hypot(x - q.x, z - q.z)) * 0.5 - (this.clear(x, 1.45, z, q.x, q.y + 1.2, q.z) ? 3 : 0);
          for (const o of this.seats) { const c = o !== seat && o.side === f.side && this.standing(o); if (c) k -= min(8, hypot(x - c.x, z - c.z)) * 0.18; }
          if (k > score) { score = k; best = { x, z }; }
        }
        b.spot = best;
      }
      const fights = p && d < 2.7;
      this.goThere(f, def, b, fights ? (d > 1.5 ? p : null) : b.spot, def.speed * (b.near && b.near.length ? 1.5 : 0.85) * (0.88 + skill * 0.12), dt);
      if (fights) { this.face(f, atan2(p.x - f.x, p.z - f.z), 9, dt); this.claw(f, seat, b, p, d, true, dt); }
      f.low = CS.damp(f.low, 0, 12, dt);
    },
  });
  T.royal = { crown: 'h-crown' };
})(typeof window !== 'undefined' ? window : globalThis);
