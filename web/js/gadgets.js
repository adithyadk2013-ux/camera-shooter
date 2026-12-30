/* Camera Shooter - the rules of what came with version 4.2: the jetpack, the boomerang, the portal gun and the black hole bomb.
   No drawing in here: how they look and sound is in gadgetshow.js.
   Every phone lets them fly. Only the phone they came from counts what a boomerang hits, the host moves the enemies that a
   black hole pulls or that walk through a portal, and everybody walks through a portal on their own phone.                    */
(function (root) {
  const CS = root.CS, { clamp } = CS, G = CS.Game.prototype, P = CS.Player.prototype, { hitRod, covers } = CS.rays;
  const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;
  /* time: seconds in the air with a full tank. fills: seconds on the ground until it is full, wait: before it begins to fill.
     top: how high your feet get. late: how long after a jump it starts, if you keep holding. */
  CS.JET = { time: 2.6, fills: 3.2, wait: 0.3, top: 6.9, up: 4.3, push: 13, late: 0.24 };
  /* out: seconds until it turns round, bend: how far to the side it is by then, touch: how close it has to come, grab: how close to your hand. */
  CS.RANG = { out: 0.55, bend: 0.75, touch: 0.32, grab: 0.85, slow: 6, fast: 25, lost: 3 };
  /* wide: half of how wide a door is, near: how close to it you have to be, rest: seconds until you can go through one again. */
  CS.DOOR = { wide: 0.62, tall: 2.15, far: 42, near: 0.44, rest: 0.35, foeRest: 1.6 };
  /* pull: how far it reaches, lasts: seconds until it goes off, high: how far above the ground it hangs. */
  CS.HOLE = { pull: 6.8, lasts: 2.5, high: 1.15, speed: 7 };
  const J = CS.JET, R = CS.RANG, D = CS.DOOR, H = CS.HOLE;
  const spun = (x, z, a) => [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)];

  Object.assign(G, {
    stepGadgets(dt) {
      if (this.rangs.length) this.stepRangs(dt);
      if (this.holes.length) this.stepHoles(dt);
      /* Something they stood on or hung from is gone, or drove off. */
      for (const q of this.portals) if (q.solid && (q.solid.gone || !this.solids.includes(q.solid) || abs(q.solid.x - q.sx) + abs(q.solid.z - q.sz) > 0.05)) { this.portals = this.portals.filter((p) => p !== q); this.emit('doorgone', { door: q }); }
      if (this.portals.length > 1 && this.host) for (const f of this.foes) this.strayIn(f, dt);
    },
    /* A new round or another floor: nothing is left of it. */
    clearGadgets() { this.rangs = []; this.holes = []; this.portals = []; for (const p of this.players) p.rang = null; },
    /* The lowest thing above somebody's head. */
    roofOver(x, z, y) { let low = Infinity; for (const s of this.solids) if (!s.gone && s.y0 > y + 1.2 && s.y0 < low && covers(s, x, z, 0.3)) low = s.y0; return low; },

    /* ================= the boomerang ================= */

    addRang(o, d, opt) {
      const flat = hypot(d[0], d[2]) || 1, r = { x: o[0], y: o[1], z: o[2], o, d, side: [d[2] / flat, -d[0] / flat], age: 0, back: false, v: 0, spin: 0, hit: new Set(), all: new Set(), far: 13, dmg: 0, ...opt };
      this.rangs.push(r);
      return r;
    },
    /* The hand it comes back to, or nothing if there is none any more. */
    handOfRang(r) {
      if (r.mine) { const p = this.me; return p && p.alive ? [p.x, p.eye - 0.35, p.z] : null; }
      const p = r.who || this.players.find((q) => q.id === r.by) || (this.seatOf && this.seatOf(r.by) && this.standing(this.seatOf(r.by))) || this.foes.find((f) => f.id === r.by && !f.dead);
      return p && p.alive !== false && !p.dead ? [p.x, (p.up === undefined ? p.y || 0 : p.up) + 1.1, p.z] : null;
    },
    stepRangs(dt) {
      for (const r of this.rangs) {
        r.age += dt; r.spin += dt * 19;
        const from = [r.x, r.y, r.z];
        let to;
        if (!r.back) {
          const k = min(1, r.age / R.out), s = r.far * sin((k * PI) / 2), q = R.bend * (1 - cos((k * PI) / 2));
          to = [r.o[0] + r.d[0] * s + r.side[0] * q, r.o[1] + r.d[1] * s, r.o[2] + r.d[2] * s + r.side[1] * q];
          if (k >= 1) this.turnRang(r, [r.side[0] * 0.45 - r.d[0] * 0.55, 0, r.side[1] * 0.45 - r.d[2] * 0.55]);
        } else {
          const home = this.handOfRang(r), v = home && home.map((h, i) => h - from[i]), far = v ? hypot(...v) : 0;
          r.late += dt;
          if (!home || far < R.grab || r.late > R.lost) { this.endRang(r, Boolean(home)); continue; }
          /* It turns towards your hand, harder and harder. */
          const k = 1 - Math.exp(-(5 + r.late * 16) * dt), w = r.way.map((n, i) => n + (v[i] / far - n) * k), len = hypot(...w) || 1;
          r.way = w.map((n) => n / len);
          r.v = min(R.fast, r.v + 42 * dt);
          const go = min(far, r.v * dt);
          to = from.map((n, i) => n + r.way[i] * go);
        }
        this.flyRang(r, from, to);
      }
      this.rangs = this.rangs.filter((r) => !r.gone);
    },
    turnRang(r, way) { r.back = true; r.late = 0; r.v = R.slow; r.way = way; r.hit.clear(); },
    endRang(r, home) {
      r.gone = true;
      if (!r.mine) return;
      const { me } = this;
      if (me && me.rang === r) me.rang = null;
      this.emit('caught', { by: r.by, home, n: r.all.size });
    },
    flyRang(r, from, to) {
      const v = to.map((n, i) => n - from[i]), len = hypot(...v);
      if (len < 1e-5) return;
      const d = v.map((n) => n / len), wall = r.back ? null : this.rayWorld(from, d, len + 0.14);
      if (wall) {
        const go = max(0, wall.t - 0.14), k = 2 * (d[0] * wall.n[0] + d[1] * wall.n[1] + d[2] * wall.n[2]), s = wall.solid;
        to = from.map((n, i) => n + d[i] * go);
        this.turnRang(r, d.map((n, i) => n - k * wall.n[i]));
        this.emit('rangclack', { x: to[0], y: to[1], z: to[2], n: wall.n, solid: s });
        if (r.mine && s && s.blast) this.hurtBarrel(s, r.dmg, { by: r.by, weapon: 'boomerang' });
        if (r.mine && s && s.task) this.quest.struck(s, r.dmg, { by: r.by, weapon: 'boomerang' });
      }
      [r.x, r.y, r.z] = to;
      if (!r.mine) return;
      const range = hypot(...to.map((n, i) => n - from[i]));
      for (const f of this.foes.slice()) {
        if (f.dead || r.hit.has(f)) continue;
        /* Which part of it is closest? A metal plate stops it, but only from the front. */
        let part = '', near = Infinity;
        for (const z of this.zones(f)) {
          const t = hitRod(from, d, z.a, z.b, z.r + R.touch), inside = CS.farFrom(from, z.a, z.b) < z.r + R.touch, at = inside ? 0 : t;
          if (at <= range && at < near) { near = at; part = z.mul > 0 ? 'body' : 'plate'; }
        }
        if (!part) continue;
        r.hit.add(f);
        const at = from.map((n, i) => n + d[i] * near);
        if (part === 'plate' && !r.back) { this.emit('plated', { foe: f, at, by: r.by }); this.turnRang(r, [-d[0], 0.1, -d[2]]); r.hit.add(f); break; }
        r.all.add(f);
        this.hurtFoe(f, r.dmg, { part: 'body', at, dir: [d[0], 0.15, d[2]], by: r.by, weapon: 'boomerang' });
      }
      /* It brings along what lies on the way. */
      for (const q of this.drops) if (q.life > 0 && hypot(q.x - r.x, q.z - r.z) < 1.15 && r.y < 2.6) { this.take(q); this.emit('fetched', { drop: q }); }
    },

    /* ================= the black hole ================= */

    addHole(x, y, z, opt) {
      const q = { x, z, floor: this.floorAt(x, z, y + 0.1), t: 0, dmg: 0, radius: 3.4, mine: false, n: 0, ...opt };
      q.y = q.floor + H.high;
      this.holes.push(q);
      this.emit('hole', { hole: q });
      return q;
    },
    /* How strongly it pulls at each kind. The big ones only lean towards it, and a boss does not care. */
    pullOn(f) { return f.kind === 'boss' || f.kind === 'human' || f.target ? 0 : f.kind === 'brute' ? 0.45 : 1; },
    stepHoles(dt) {
      for (const q of this.holes) {
        q.t += dt;
        let n = 0;
        for (const f of this.foes) {
          const k = f.dead || f.state === 'rise' ? 0 : this.pullOn(f), dx = q.x - f.x, dz = q.z - f.z, d = hypot(dx, dz), flies = CS.ENEMIES[f.kind].flies;
          if (!k || d > H.pull || (!flies && abs(f.up - q.floor) > 3.4) || !this.clear(q.x, q.y + 0.3, q.z, f.x, f.y + 0.9, f.z)) continue;
          n++;
          f.drawn = this.time;
          if (!this.host || f.remote) continue;
          const go = min(max(0, d - 0.35), (2.2 + H.speed * (1 - d / H.pull)) * k * min(1, q.t * 4) * dt);
          if (d > 0.01) { f.x += (dx / d) * go; f.z += (dz / d) * go; }
          if (flies) { f.fly += (q.y + 0.4 - f.fly) * min(1, dt * 3); f.vx = f.vz = 0; continue; }
          this.slide(f, CS.ENEMIES[f.kind].size * 0.95, f.up);
          /* It cannot walk or bite meanwhile. */
          if (f.kind !== 'brute' && f.state !== 'stun') this.setState(f, 'stun'); else if (f.state === 'stun') f.t = min(f.t, 0.2);
        }
        q.n = max(q.n, n);
        if (q.t < H.lasts) continue;
        q.gone = true;
        this.emit('holeend', { hole: q });
        this.blast(q.x, q.y, q.z, q.radius, q.dmg, q.mine ? { by: q.by, weapon: 'blackhole' } : null, { kind: 'hole' });
      }
      this.holes = this.holes.filter((q) => !q.gone);
    },

    /* ================= portals =================
       A door has its feet at x, y, z and looks along n. Two with the same owner belong together: k is 0 for the blue and 1 for the orange one. */
    setPortal(by, k, { x, y, z, yaw, solid = null }) {
      const q = { by, k, x, y, z, yaw, solid, sx: solid && solid.x, sz: solid && solid.z, n: [sin(yaw), cos(yaw)], at: this.time };
      this.portals = this.portals.filter((p) => p.by !== by || p.k !== k);
      this.portals.push(q);
      return q;
    },
    otherDoor(q) { return this.portals.find((p) => p.by === q.by && p.k !== q.k) || null; },
    /* What a friend's phone says stands there. list: [blue, orange], each a door or nothing. */
    copyPortals(by, list) {
      for (const k of [0, 1]) {
        const now = this.portals.find((p) => p.by === by && p.k === k), want = list && list[k];
        if (!want) { if (now) this.portals = this.portals.filter((p) => p !== now); continue; }
        if (now && hypot(now.x - want.x, now.y - want.y, now.z - want.z) < 0.03 && abs(CS.wrap(now.yaw - want.yaw)) < 0.03) continue;
        const door = this.setPortal(by, k, want);
        this.emit('portal', { by, door });
      }
    },
    /* The first open door on the way of something that flies: { t, a, b, turn }, or nothing. turn: by how much its way is turned. */
    doorOn(o, d, range) {
      let best = null;
      for (const a of this.portals) {
        const b = this.otherDoor(a), dn = d[0] * a.n[0] + d[2] * a.n[1];
        if (!b || abs(dn) < 1e-3) continue;
        const t = ((a.x - o[0]) * a.n[0] + (a.z - o[2]) * a.n[1]) / dn;
        if (t < 0 || t > (best ? best.t : range)) continue;
        const side = (o[0] + d[0] * t - a.x) * a.n[1] - (o[2] + d[2] * t - a.z) * a.n[0], up = o[1] + d[1] * t - a.y - D.tall / 2;
        if ((side / D.wide) ** 2 + (up / (D.tall / 2)) ** 2 > 1) continue;
        best = { t, a, b, turn: this.doorTurn(a, b, dn < 0) };
      }
      return best;
    },
    /* From the front you go against its n, from behind along with it. You always come out at the front of the other one. */
    doorTurn(a, b, front) { return atan2(b.n[0], b.n[1]) - atan2(front ? -a.n[0] : a.n[0], front ? -a.n[1] : a.n[1]); },
    /* The same spot on the other side, a little in front of it. */
    beyond({ a, b, turn }, p, out = 0.08) { const [x, z] = spun(p[0] - a.x, p[2] - a.z, turn); return [b.x + x + b.n[0] * out, b.y + p[1] - a.y, b.z + z + b.n[1] * out]; },
    /* A bomb or a rocket on its way. Moves it if there is a door, and says whether there was. */
    sendOn(n, d, range) {
      const q = this.portals.length > 1 && this.doorOn([n.x, n.y, n.z], d, range);
      if (!q) return false;
      const at = [n.x + d[0] * q.t, n.y + d[1] * q.t, n.z + d[2] * q.t];
      [n.x, n.y, n.z] = this.beyond(q, at);
      [n.vx, n.vz] = spun(n.vx, n.vz, q.turn);
      this.emit('whoosh', { a: q.a, b: q.b });
      return true;
    },
    /* Is somebody walking into one? vx, vz: which way they want to go. */
    doorAt(p, y, vx, vz, r = 0.3) {
      for (const a of this.portals) {
        const b = this.otherDoor(a), dx = p.x - a.x, dz = p.z - a.z, off = dx * a.n[0] + dz * a.n[1], h = y - a.y;
        if (!b || abs(off) > max(D.near, r + 0.1) || abs(dx * a.n[1] - dz * a.n[0]) > D.wide * 0.86 || h < -0.9 || h > 1.45) continue;
        const go = vx * a.n[0] + vz * a.n[1], front = off > 0;
        if ((front ? -go : go) < 0.4) continue;
        return { a, b, turn: this.doorTurn(a, b, front) };
      }
      return null;
    },
    /* Where they stand on the other side. */
    comeOut(q, p, y, r) {
      const { a, b, turn } = q, [x, z] = spun(p.x - a.x, p.z - a.z, turn), side = clamp(x * b.n[1] - z * b.n[0], -0.35, 0.35), at = { x: b.x + b.n[0] * (r + 0.16) + b.n[1] * side, z: b.z + b.n[1] * (r + 0.16) - b.n[0] * side }, up = b.y + clamp(y - a.y, 0, 1);
      this.slide(at, r, up);
      return { x: at.x, z: at.z, y: max(up, this.floorAt(at.x, at.z, up)) };
    },
    /* Enemies who bump into one go through as well. */
    strayIn(f, dt) {
      if ((f.sent = max(0, (f.sent || 0) - dt)) > 0 || f.dead || f.remote || f.target || f.state === 'rise' || f.kind === 'boss' || f.kind === 'human' || CS.ENEMIES[f.kind].flies) return;
      const size = CS.ENEMIES[f.kind].size, q = this.doorAt(f, f.up, sin(f.yaw), cos(f.yaw), size);
      if (!q) return;
      const at = this.comeOut(q, f, f.up, size);
      Object.assign(f, { x: at.x, z: at.z, up: at.y, yaw: CS.wrap(f.yaw + q.turn), sent: D.foeRest, vy: 0 });
      if (f.hop) [f.hop.vx, f.hop.vz] = spun(f.hop.vx, f.hop.vz, q.turn);
      this.setHeight(f);
      this.emit('ported', { foe: f, a: q.a, b: q.b, turn: q.turn });
    },
  });

  /* Bullets go through doors too, if whoever asks wants to know. What comes after the door is in `door`: { at, from, end, wall }. */
  const { trace } = G;
  G.trace = function (o, d, opt = {}) {
    const q = opt.doors && this.portals.length > 1 && this.doorOn(o, d, opt.range || 90), here = q ? trace.call(this, o, d, { ...opt, range: q.t }) : trace.call(this, o, d, opt), pierce = opt.pierce || 1;
    if (!q || (here.wall && here.wall.t < q.t - 0.02) || here.hits.length >= pierce) return here;
    const at = o.map((n, i) => n + d[i] * q.t), from = this.beyond(q, at), [dx, dz] = spun(d[0], d[2], q.turn), way = [dx, d[1], dz], there = trace.call(this, from, way, { ...opt, range: (opt.range || 90) - q.t, pierce: pierce - here.hits.length });
    return { ...there, hits: [...here.hits, ...there.hits.map((h) => ({ ...h, t: h.t + q.t }))], drop: here.drop || there.drop, door: { at, from, way, end: there.hits.length && pierce < 2 ? there.hits[0].at : there.end, wall: there.wall, hit: there.hits.length > 0 } };
  };

  /* How far a point is from a line between two others. */
  CS.farFrom = (p, a, b) => { const v = b.map((n, i) => n - a[i]), w = p.map((n, i) => n - a[i]), l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, k = l ? clamp((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l, 0, 1) : 0; return hypot(...w.map((n, i) => n - v[i] * k)); };

  Object.assign(P, {
    /* ---------- the jetpack ---------- */
    /* thrust: the button for a jump, or the one for your gadget, is held down. */
    burn(dt) {
      const { game } = this, was = this.flying;
      /* A press in mid air lights it at once. On the ground the jump comes first. */
      if (this.thrust && !this.pressed) this.lit = this.grounded ? game.time + J.late : 0;
      this.pressed = this.thrust;
      this.flying = Boolean(this.jets && this.alive && this.thrust && this.fuel > 0 && !this.grounded && !this.zip && game.time >= this.lit && (was || this.fuel > 0.06));
      if (this.flying) {
        const top = min(J.top, game.roofOver(this.x, this.z, this.y) - 1.85), g = 14 * game.pull * dt, room = top - this.y;
        this.fuel = max(0, this.fuel - dt / J.time);
        this.vy = min(this.vy > J.up ? max(J.up, this.vy - g) : min(J.up, this.vy + J.push * dt), max(-1, room * 4)) + g;
        this.rested = 0; this.hopped = max(this.hopped, 1);
        if (!this.fuel) game.emit('jetdry', {});
      } else if (this.grounded) { this.rested = (this.rested || 0) + dt; if (this.rested > J.wait) this.fuel = min(1, this.fuel + dt / J.fills); }
      /* first: the first time since your feet left the ground. */
      if (was !== this.flying) { game.emit('jet', { by: this.id, on: this.flying, first: this.flying && !this.soared }); this.soared = true; }
      if (this.grounded) this.soared = false;
    },

    /* ---------- the boomerang ---------- */
    /* You throw it at whatever is under your crosshair, with a little help. It flies on past them and turns round. */
    throwRang(ray, slack, def) {
      if (this.rang) return false;
      const { game } = this, s = sin(this.yaw), c = cos(this.yaw);
      let from = [this.x - s * 0.5 + c * 0.26, this.eye - 0.14, this.z - c * 0.5 - s * 0.26], best = null, low = 0.02 + def.assist * 3 * slack;
      if (!game.clear(this.x, this.eye, this.z, ...from)) from = [this.x, this.eye - 0.05, this.z];
      for (const f of game.foes) {
        if (f.dead) continue;
        const e = CS.ENEMIES[f.kind], mid = f.y + (e.flies ? 0 : e.height * 0.6), v = [f.x - ray.o[0], mid - ray.o[1], f.z - ray.o[2]], d = hypot(...v) || 1, off = Math.acos(clamp((v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]) / d, -1, 1)) - Math.atan(e.size / d) * 0.6;
        if (d < def.comes + 1.5 && off < low && game.clear(...ray.o, f.x, mid, f.z)) { low = off; best = [f.x, mid, f.z]; }
      }
      const wall = game.rayWorld(ray.o, ray.d, def.comes), to = best || [0, 1, 2].map((i) => ray.o[i] + ray.d[i] * (wall ? max(1.5, wall.t) : def.comes)), v = to.map((n, i) => n - from[i]), len = hypot(...v) || 1;
      this.cool = def.rate;
      this.shots++;
      this.rang = game.addRang(from, v.map((n) => n / len), { by: this.id, mine: true, dmg: def.dmg * this.mods.dmg, far: def.comes });
      game.emit('rang', { by: this.id, rang: this.rang });
      return true;
    },

    /* ---------- the portal gun ---------- */
    /* Where a door would stand if you point there: { x, y, z, yaw }, or { why } if it cannot. */
    doorSpot(ray) {
      const { game } = this, hit = game.rayWorld(ray.o, ray.d, D.far), no = (why) => ({ why });
      if (!hit) return no('That is too far away');
      const { solid: s, n } = hit, at = [0, 1, 2].map((i) => ray.o[i] + ray.d[i] * hit.t);
      if (game.half && (abs(at[0]) > game.half + 0.2 || abs(at[2]) > game.half + 0.2)) return no('That is too far away');
      if (n[1] < -0.5) return no('Aim at the ground or a wall');
      if (s && (s.lift || s.door || s.blast || s.task || s.tall || s.fling || s.bounce || s.moves || s.part)) return no('Not on this. Aim at the ground or a wall');
      let x, y, z, nx, nz;
      if (n[1] > 0.5) {
        /* It stands there and looks at you. */
        const c = { x: at[0], z: at[2] }, flat = hypot(this.x - c.x, this.z - c.z);
        if (flat < 1) return no('A bit further away from you');
        y = s ? s.y1 : 0;
        game.slide(c, 0.45, y);
        if (hypot(c.x - at[0], c.z - at[2]) > 0.9 || abs(game.floorAt(c.x, c.z, y + 0.05) - y) > 0.3) return no('There is no room for it');
        x = c.x; z = c.z; nx = (this.x - x) / (hypot(this.x - x, this.z - z) || 1); nz = (this.z - z) / (hypot(this.x - x, this.z - z) || 1);
      } else {
        const flat = hypot(n[0], n[2]) || 1;
        nx = n[0] / flat; nz = n[2] / flat;
        /* On the floor if you aim anywhere near it, or else in the middle of where you point. */
        const floor = game.floorAt(at[0] + nx * 0.5, at[2] + nz * 0.5, at[1]);
        y = at[1] - 1.05 - floor < 0.95 ? floor : at[1] - 1.05;
        if (y > J.top) return no('That is too high');
        x = at[0] + nx * 0.05; z = at[2] + nz * 0.05;
      }
      /* Room to step out of it. */
      const out = { x: x + nx * 0.6, z: z + nz * 0.6 }, want = { ...out };
      game.slide(out, 0.36, y);
      if (hypot(out.x - want.x, out.z - want.z) > 0.4 || game.roofOver(want.x, want.z, y) < y + 1.7) return no('There is no room for it');
      for (const q of game.portals) if ((q.by !== this.id || q.k !== this.nextDoor) && hypot(q.x - x, q.z - z) < 1.15 && abs(q.y - y) < 2) return no('Too close to the other one');
      return { x, y, z, yaw: atan2(nx, nz), solid: s || null };
    },
    /* What you see while you aim: where it would stand. */
    doorLine(ray) {
      const spot = this.doorSpot(ray), ok = !spot.why;
      this.seek = { t: this.game.time, ok, why: spot.why };
      this.ghost = ok ? { ...spot, k: this.nextDoor, t: this.game.time } : null;
      return null;
    },
    openDoor(ray) {
      const { game } = this, spot = this.doorSpot(ray), k = this.nextDoor;
      this.ghost = null;
      if (spot.why) { this.kitCool = 0.25; game.emit('nodoor', { why: spot.why }); return false; }
      this.kitCool = this.kit.def.rate;
      const door = game.setPortal(this.id, k, spot);
      game.emit('portal', { by: this.id, door });
      return true;
    },
    /* You walked into one. You keep your speed, and look the way you go. */
    goThrough(dt) {
      const { game } = this;
      if ((this.sent = max(0, (this.sent || 0) - dt)) > 0 || game.portals.length < 2 || this.zip || this.thing || (this.big || 1) > 1.3) return;
      const real = this.owed > 0.05, q = game.doorAt(this, this.y, this.vx - (real ? sin(this.yaw) * 2 : 0), this.vz - (real ? cos(this.yaw) * 2 : 0));
      if (!q) return;
      /* A bag of gold is too heavy for that. */
      if (game.quest && game.quest.loadOf && game.quest.loadOf(this) > 0) { this.sent = 1.4; game.emit('nodoor', { why: 'The gold is too heavy for a portal' }); return; }
      const at = game.comeOut(q, this, this.y, this.girth), from = { x: this.x, y: this.y, z: this.z }, up = at.y - this.y;
      [this.vx, this.vz] = spun(this.vx, this.vz, q.turn);
      const out = this.vx * q.b.n[0] + this.vz * q.b.n[1];
      if (out < 2.4) { this.vx += q.b.n[0] * (2.4 - out); this.vz += q.b.n[1] * (2.4 - out); }
      if (this.skidding > 0) [this.skidDir.x, this.skidDir.z] = spun(this.skidDir.x, this.skidDir.z, q.turn);
      this.x = at.x; this.y = at.y; this.z = at.z; this.eye += up;
      this.yaw = CS.wrap(this.yaw + q.turn);
      this.on = null; this.grounded = false; this.off = max(this.off, 0.2); this.sent = D.rest; this.flung = 0;
      game.emit('ported', { by: this.id, a: q.a, b: q.b, turn: q.turn, from });
    },
  });
  /* jets: you have the jetpack on. nextDoor: which one comes next: blue, orange, and then in turns. */
  Object.defineProperties(P, {
    jets: { configurable: true, get() { return Boolean(this.kit.def.jets && this.kit.count > 0); } },
    nextDoor: { configurable: true, get() { const mine = this.game.portals.filter((q) => q.by === this.id); return !mine.some((q) => q.k === 0) ? 0 : !mine.some((q) => q.k === 1) ? 1 : mine[0].k; } },
  });
})(typeof window === 'undefined' ? globalThis : window);
