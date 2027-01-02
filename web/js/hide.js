/* Camera Shooter - Hide and seek. Hiders look like something that stands around: a crate, a barrel, a bin.
   Seekers keep their eyes shut first, then they have to find them. Whoever is found becomes a seeker too.
   Extra crates and barrels stand on the map. Where they are comes from the number of the battle (luck),
   so every phone puts them in the same places. One more kind for teams.js. No drawing in here.        */
(function (root) {
  const CS = root.CS, { clamp, damp, wrap } = CS, T = CS.TEAM;
  const LEAP = 6;
  /* first: seconds the seekers have to wait. cost: health a shot at a real crate costs. pipes: when hiders whistle, in seconds after that. */
  CS.HIDE = { first: 20, cost: 8, pipes: [25, 48, 70, 88, 100, 109, 117, 124], each: 4 };
  const seekersOf = (CS.seekersOf = (size) => (size > 2 ? 2 : 1));

  Object.defineProperties(CS.Game.prototype, Object.getOwnPropertyDescriptors({
    setThings() {
      const rand = CS.random(this.luck * 13 + 5), { grid } = this, kinds = CS.HIDES, list = [];
      /* Nothing blows up in this one: a red barrel is just a barrel. */
      for (const s of this.solids) { s.blast = false; s.hp = s.full = 0; }
      const mid = grid.flood(0, 0, new Uint16Array(grid.n * grid.n)), most = this.half - 1.6;
      const spots = this.spots.flatMap((q) => [q.flag, ...q.start]).concat(this.starts);
      /* It may stand here if it leaves a way around it: all open ground in a ring, or in one piece of it. */
      const fits = (x, z) => {
        if (!grid.open(x, z) || mid[grid.at(z) * grid.n + grid.at(x)] === 65535) return 0;
        if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 1.9) || list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.7)) return 0;
        let turns = 0, open = 0, was = null, first = null;
        for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, on = grid.open(x + Math.sin(a) * 1.15, z + Math.cos(a) * 1.15); if (was !== null && on !== was) turns++; if (first === null) first = on; was = on; open += on ? 1 : 0; }
        if (was !== first) turns++;
        return open >= 7 && turns <= 2 ? (open === 16 ? 1 : 2) : 0;
      };
      for (let n = 0; n < kinds.length * CS.HIDE.each; n++) {
        let best = null, score = 0;
        for (let i = 0; i < 14; i++) { const x = (rand() * 2 - 1) * most, z = (rand() * 2 - 1) * most, k = fits(x, z) * (1 + rand() * 0.4); if (k > score) { score = k; best = { x, z }; } }
        if (best) list.push({ kind: kinds[n % kinds.length], ...best, y: 0, rot: rand() * 6.28 });
      }
      /* Crates that shut off a piece of the map go away again, the one that helps most first. */
      const real = this.solids, room = (things) => { if (things) grid.rebuild(real.concat(CS.makeSolids(things))); let k = 0; for (const v of grid.flood(this.starts[0].x, this.starts[0].z, new Uint16Array(grid.n * grid.n))) if (v < 65535) k++; return k; };
      const all = room(); for (let n = 0; n < 4 && room(list) < all * 0.88; n++) { let best = 0, at = 0; list.forEach((_, i) => { const k = room(list.filter((q, j) => j !== i)); if (k > best) { best = k; at = i; } }); list.splice(at, 1); }
      this.things = list;
      const more = CS.makeSolids(list);
      for (const s of more) { s.id += this.solids.length; s.extra = true; s.blast = false; s.hp = s.full = 0; }
      this.solids = this.solids.concat(more);
      grid.rebuild(this.solids);
      this.piped = 0;
      for (const s of this.seats) s.thing = Math.floor(rand() * kinds.length);
      this.on((type, d) => {
        if (type === 'shot' && this.me && d.by === this.me.id) this.fooled(d.lines);
        /* Whoever is hit is no secret any more. */
        if (type === 'hurt' && d.foe.seat !== undefined) this.seats[d.foe.seat].hitAt = this.time;
        if (type === 'ouch' && this.mySeat) this.mySeat.hitAt = this.time;
      });
    },
    /* How long the seekers still have to wait. */
    get hiding() { return this.kind === 'hide' && this.phase !== 'over' ? Math.max(0, CS.HIDE.first - (this.phase === 'rest' ? 0 : T.time.hide - this.timeLeft)) : 0; },
    /* What this place looks like: a number of CS.HIDES, or undefined for a person. */
    thingFor(s) { return this.kind === 'hide' && !s.side ? s.thing : undefined; },
    /* Your own hands: hiders have nothing in them. */
    dressUp() {
      const { me, mySeat: s } = this;
      me.thing = Boolean(s && !s.side);
      if (me.thing) { me.kit.count = 0; me.aim(false); me.reloading = 0; }
    },
    pickSeekers() {
      const list = this.seats.slice(), n = seekersOf(this.size);
      for (let i = 0; i < n; i++) this.turn(list.splice(Math.floor(this.rand() * list.length), 1)[0], true);
    },
    /* You turn into the next thing. */
    swapThing(by = 1) {
      const { me, mySeat: s } = this, n = CS.HIDES.length;
      if (!s || !me.alive || !me.thing || this.phase === 'over' || this.time < (this.swapAt || 0)) return false;
      this.swapAt = this.time + 0.22;
      s.thing = (s.thing + by + n) % n;
      this.emit('swapped', { seat: s, who: me, mine: true });
      return true;
    },
    /* A shot at something that really is a crate costs you a little. */
    fooled(lines) {
      const { me, mySeat: s } = this;
      if (this.kind !== 'hide' || !s || !s.side || this.phase !== 'fight' || lines.some((l) => l.hit)) return;
      const hit = lines.find((l) => l.wall && l.wall.solid && CS.HIDES.includes(l.wall.solid.kind));
      if (!hit) return;
      this.emit('fooled', { kind: hit.wall.solid.kind });
      me.hurt(CS.HIDE.cost, hit.wall.solid.x, hit.wall.solid.z);
    },
    stepHide(dt) {
      const { me, mySeat } = this, wait = this.hiding, gone = T.time.hide - this.timeLeft - CS.HIDE.first;
      if (me) {
        me.blind = Boolean(mySeat && mySeat.side && wait > 0);
        /* Seekers get better again after a while. */
        me.rest = me.hp < (me.wasHp || 0) ? 3 : (me.rest || 0) - dt;
        if (mySeat && mySeat.side && me.alive && me.rest <= 0) me.hp = Math.min(me.maxHp, me.hp + 5 * dt);
        me.wasHp = me.hp;
      }
      for (const s of this.seats) {
        const p = this.standing(s);
        if (!p) { s.px = undefined; continue; }
        const dx = s.px === undefined ? 0 : p.x - s.px, dz = s.px === undefined ? 0 : p.z - s.pz;
        s.px = p.x; s.pz = p.z;
        s.pace = damp(s.pace || 0, Math.hypot(dx, dz) / Math.max(dt, 1e-3), 8, dt);
        /* It turns the way it moves, and never while it stands still. */
        if (!s.side && s.pace > 0.6) { const a = Math.atan2(dx, dz); s.rot = s.rot === undefined ? a : wrap(s.rot + wrap(a - s.rot) * (1 - Math.exp(-9 * dt))); }
        p.rot = s.rot || 0;
        if (s.side && this.host && s.who === 'bot' && s.f) s.f.hp = Math.min(s.f.max, s.f.hp + 5 * dt);
      }
      const n = CS.HIDE.pipes.filter((t) => gone >= t).length;
      if (n > this.piped) for (const s of this.uncaught()) { const p = this.standing(s); if (p) { this.emit('pipe', { seat: s, x: p.x, y: p === me ? me.y : p.up, z: p.z, mine: s === mySeat }); s.pipedAt = this.time; } }
      this.piped = n;
    },

    /* ---------- bots ---------- */
    thinkHide(f, def, dt, seat, b, skill) {
      let to = null, speed = 0, prey = null, sees = false;
      const seeker = Boolean(seat.side);
      if (this.phase === 'fight') {
        if (!seeker) { to = this.nestOf(f, seat, b, dt); speed = 1.5; } else if (!this.hiding) {
          [prey, sees] = this.search(f, b, dt, skill);
          if (prey) { const d = Math.hypot(prey.x - f.x, prey.z - f.z); to = sees && d < 6 ? null : prey; speed = 1.5; } else { to = this.lookout(f, b, dt); speed = 1.05; }
        }
      }
      this.goThere(f, def, b, to, def.speed * speed * (0.9 + skill * 0.1), dt);
      if (!prey) { b.see = 0; return; }
      const lag = 2.2 + skill * 2;
      b.aimx = damp(b.aimx, prey.x, lag, dt); b.aimy = damp(b.aimy, prey.up === undefined ? prey.y : prey.up, lag, dt); b.aimz = damp(b.aimz, prey.z, lag, dt);
      if (sees) this.face(f, Math.atan2(b.aimx - f.x, b.aimz - f.z), 6, dt);
      const shot = this.botGun(f, dt, b, { x: prey.x, y: prey.up === undefined ? prey.y : prey.up, z: prey.z, tall: 0.6 }, sees, skill * 0.8);
      if (!shot) return;
      const far = prey.me || !prey.remote ? null : this.seats[prey.seat], who = prey.me ? this.mySeat : this.seats[prey.seat];
      this.emit('botshot', { seat, to: shot.to, hit: shot.hit, target: shot.hit ? who : null, dmg: def.dmg });
      if (!shot.hit || far) return;
      if (prey.me) prey.hurt(def.dmg, f.x, f.z, f.id); else this.hurtFoe(prey, def.dmg, { by: f.id, part: 'body', at: shot.to, dir: shot.dir });
    },
    /* Walking somewhere, around whatever is in between, and standing still without a place to go. */
    goThere(f, def, b, to, speed, dt) {
      let gx = 0, gz = 0;
      const left = to ? Math.hypot(to.x - f.x, to.z - f.z) : 0;
      if (to && left > 0.35) {
        if (!b.flow || (b.plan -= dt) <= 0 || Math.hypot(to.x - b.fx, to.z - b.fz) > 2) { b.plan = 0.6; b.fx = to.x; b.fz = to.z; b.flow = this.grid.flood(to.x, to.z, b.flow || new Uint16Array(this.grid.n * this.grid.n)); }
        const way = this.way;
        if (this.grid.straight(f.x, f.z, to.x, to.z, 0.3)) { gx = (to.x - f.x) / left; gz = (to.z - f.z) / left; } else if (this.grid.downhill(f.x, f.z, b.flow, way)) { gx = way.x; gz = way.z; } else { gx = (to.x - f.x) / left; gz = (to.z - f.z) / left; }
        speed *= clamp(left * 1.4, 0.3, 1);
      } else speed = 0;
      f.vx = damp(f.vx, gx * speed, 8, dt);
      f.vz = damp(f.vz, gz * speed, 8, dt);
      const ox = f.x, oz = f.z;
      f.x += f.vx * dt; f.z += f.vz * dt;
      this.slide(f, def.size, f.up);
      b.stuck = speed > 1 && Math.hypot(f.x - ox, f.z - oz) < speed * dt * 0.25 ? (b.stuck || 0) + dt : 0;
      if (b.stuck > 0.5 && f.vy === 0) { b.stuck = 0; f.vy = LEAP * 0.92; this.emit('foejump', { foe: f }); }
      if (speed > 0.4) this.face(f, Math.atan2(gx, gz), 7, dt);
      this.footing(f, def, dt, null);
      return left;
    },
    /* A good place to stand: next to something, and not where somebody else already is. */
    nestFor(seat, from, near = 99) {
      const at = this.seats.filter((s) => s.side).map((s) => this.standing(s)).filter(Boolean), all = this.solids.filter((s) => !s.gone && s.y0 < 0.5 && !s.lift && !s.door && !s.post);
      let best = null, score = -1e9;
      for (let i = 0; i < 40; i++) {
        const s = all[Math.floor(this.rand() * all.length)], a = this.rand() * 6.28, r = Math.max(s.hw, s.hd) + 0.55 + this.rand() * 0.7, x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
        if (Math.abs(x) > this.half - 1 || Math.abs(z) > this.half - 1 || !this.grid.open(x, z) || this.seats.some((q) => q !== seat && q.nest && Math.hypot(q.nest.x - x, q.nest.z - z) < 2.4)) continue;
        const go = Math.hypot(from.x - x, from.z - z), away = at.reduce((k, p) => Math.min(k, Math.hypot(p.x - x, p.z - z)), 12), k = Math.min(away, 12) * 0.5 - (go > near ? (go - near) * 2 : 0) + (s.extra ? 2 : 0) + this.rand() * 4;
        if (k > score) { score = k; best = { x, z }; }
      }
      return best || { x: from.x, z: from.z };
    },
    nestOf(f, seat, b, dt) {
      if (!seat.nest) { seat.nest = this.nestFor(seat, f, 16); b.sit = 20 + this.rand() * 25; }
      const hurt = f.hp < (b.hp === undefined ? f.hp : b.hp);
      b.hp = f.hp;
      /* Found: run, and try to look like something else again. */
      if (hurt && !(b.fled > 0)) { b.fled = 2.5; seat.nest = this.nestFor(seat, f); }
      b.fled = Math.max(0, (b.fled || 0) - dt);
      if (Math.hypot(seat.nest.x - f.x, seat.nest.z - f.z) < 0.5 && !this.hiding && (b.sit -= dt) <= 0) {
        b.sit = 18 + this.rand() * 24;
        const near = this.seats.some((s) => { const p = s.side && this.standing(s); return p && Math.hypot(p.x - f.x, p.z - f.z) < 11; });
        if (!near) seat.nest = this.nestFor(seat, f, 6);
      }
      return Math.hypot(seat.nest.x - f.x, seat.nest.z - f.z) < 0.4 ? null : seat.nest;
    },
    /* A seeker looks around. The longer something seems odd, the surer it gets: moving is what gives you away. */
    search(f, b, dt, skill) {
      b.doubt = b.doubt || [];
      if ((b.look -= dt) <= 0) {
        b.look = 0.2;
        for (const s of this.seats) {
          const p = !s.side && this.standing(s), old = b.doubt[s.n] || 0;
          if (!p) { b.doubt[s.n] = 0; continue; }
          const up = p.up === undefined ? p.y : p.up, d = Math.hypot(p.x - f.x, p.z - f.z), off = Math.abs(wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.yaw)), sees = d < 24 && this.clear(f.x, f.up + 1.45, f.z, p.x, up + 0.55, p.z);
          const hot = s.hitAt !== undefined && this.time - s.hitAt < 2.5, odd = !sees || (off > 1.2 && !hot) ? -0.05 : hot ? 3 : s.pace > 0.8 ? 1.9 * (1 - d / 26) : d < 2 ? 0.55 : d < 5 ? 0.11 : 0.015;
          b.doubt[s.n] = clamp(old + odd * 0.2 * (odd > 0 ? 0.6 + skill * 0.4 : 1), 0, 1.2);
          if (sees) { if (s === b.prey) b.lost = 0; } else if (s === b.prey) b.lost = (b.lost || 0) + 0.2;
        }
        if (b.prey && (b.prey.side || !this.standing(b.prey) || b.lost > 3)) { b.doubt[b.prey.n] = 0.4; b.prey = null; }
        if (!b.prey) { const s = this.seats.filter((q) => (b.doubt[q.n] || 0) >= 1).sort((x, y) => b.doubt[y.n] - b.doubt[x.n])[0]; if (s) { b.prey = s; b.lost = 0; b.see = 0; } }
      }
      const p = b.prey && this.standing(b.prey);
      if (!p) return [null, false];
      return [p, !(b.lost > 0)];
    },
    /* Where to look next: whatever whistled close by, otherwise from one crate to the next. */
    lookout(f, b, dt) {
      const loud = this.uncaught().find((s) => s.pipedAt !== undefined && this.time - s.pipedAt < 0.3 && s.px !== undefined && Math.hypot(s.px - f.x, s.pz - f.z) < 16);
      if (loud && b.heard !== loud.pipedAt) { b.heard = loud.pipedAt; b.spot = { x: loud.px + (this.rand() - 0.5) * 6, z: loud.pz + (this.rand() - 0.5) * 6 }; b.stay = 0; }
      if (b.stay > 0) { b.stay -= dt; f.yaw = wrap(f.yaw + dt * 1.6 * b.side); return null; }
      if (b.spot && Math.hypot(b.spot.x - f.x, b.spot.z - f.z) < 1.9) { b.stay = 0.5 + this.rand() * 0.9; b.side = this.rand() < 0.5 ? -1 : 1; (b.seen = b.seen || []).push(b.spot.n); if (b.seen.length > this.things.length * 0.7) b.seen.shift(); b.spot = null; return null; }
      if (!b.spot) {
        const next = this.things.map((q, n) => ({ x: q.x, z: q.z, n, d: Math.hypot(q.x - f.x, q.z - f.z) })).filter((q) => !(b.seen || []).includes(q.n)).sort((x, y) => x.d - y.d).slice(0, 5);
        b.spot = next[Math.floor(this.rand() * next.length)] || { ...this.starts[Math.floor(this.rand() * this.starts.length)], n: -1 };
        b.late = 12;
      }
      if ((b.late -= dt) <= 0) b.spot = null;
      return b.spot;
    },
  }));
})(typeof window !== 'undefined' ? window : globalThis);
