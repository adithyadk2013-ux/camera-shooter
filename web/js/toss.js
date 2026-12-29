/* Camera Shooter - things that people throw at each other in the modes of version 3.9: snowballs, the giant's rocks, balls of paint.
   They fly in an arc and stop at the first thing or person they meet. Every phone lets them fly,
   but only the phone they came from decides whom they hit: your own phone for you, the host for the bots.
   No drawing and no page in here, so it can be tested on its own.                                         */
(function (root) {
  const CS = root.CS, { clamp } = CS, { hitRod } = CS.rays, G = CS.GRAVITY;
  /* touch: how close to somebody counts as a hit, r: how thick it is, burst: it also hurts whoever is this close to where it lands, dmg: how much. */
  CS.TOSS = {
    snow: { touch: 0.36, r: 0.06, dmg: 100, weapon: 'snowball' },
    rock: { touch: 0.75, r: 0.34, burst: 2.7, dmg: 46, weapon: 'boulder' },
    paint: { touch: 0.42, r: 0.1, burst: 2.2, dmg: 40, weapon: 'paintbomb' },
  };

  Object.assign(CS.Game.prototype, {
    /* The speed it needs to come through a place after so many seconds. */
    arc(from, to, T) { return { vx: (to[0] - from[0]) / T, vy: (to[1] - from[1]) / T + 0.5 * G * T, vz: (to[2] - from[2]) / T }; },
    /* How fast somebody moves over the ground. Of people on other phones we only know where they are going. */
    paceNow(p) { return p.remote ? { x: clamp((p.tx - p.x) * 6, -7, 7), z: clamp((p.tz - p.z) * 6, -7, 7) } : { x: p.vx || 0, z: p.vz || 0 }; },
    /* Puts one in the air. seat: whose it is, mine: this phone decides whom it hits. */
    pitch(seat, kind, from, v, opt = {}) {
      const n = { kind, x: from[0], y: from[1], z: from[2], ...v, fuse: 4, spin: 0, mine: true, by: 'seat' + seat.n, side: seat.side, seat: seat.n, dmg: 0, radius: CS.TOSS[kind].burst || 1, ...opt };
      this.nades.push(n);
      this.emit('throw', { nade: n, by: n.by });
      return n;
    },
    stepToss(n, dt) {
      const way = CS.TOSS[n.kind];
      if (n.side === undefined) { const s = this.seatOf ? this.seatOf(n.by) : null; n.side = s ? s.side : -1; n.seat = s ? s.n : -1; }
      n.vy -= G * dt;
      const o = [n.x, n.y, n.z], v = [n.vx * dt, n.vy * dt, n.vz * dt], len = Math.hypot(...v) || 1e-6, d = [v[0] / len, v[1] / len, v[2] / len], wall = this.rayWorld(o, d, len + way.r);
      let end = wall ? Math.max(0, wall.t - way.r) : len, hit = null;
      for (const s of this.seats || []) {
        const p = s.side === n.side ? null : this.standing(s);
        if (!p) continue;
        const k = this.sizeOf(p), t = hitRod(o, d, [p.x, p.y + 0.25 * k, p.z], [p.x, p.y + 1.55 * this.tallOf(p), p.z], way.touch * Math.max(0.8, k * 0.8));
        if (t < end) { end = t; hit = s; }
      }
      n.x += d[0] * end; n.y += d[1] * end; n.z += d[2] * end;
      n.spin += dt * 9;
      n.fuse -= dt;
      if (!hit && !wall && n.fuse > 0 && n.y > -1) return;
      n.fuse = 0;
      this.emit('splash', { nade: n, n: hit ? [-d[0], 0.2, -d[2]] : wall ? wall.n : [0, 1, 0], hit });
      if (!n.mine) return;
      const at = [n.x, n.y, n.z], dir = [d[0], 0, d[2]];
      if (!way.burst) { if (hit) this.landOn(n, hit, way.dmg, at, dir); return; }
      for (const s of this.seats) {
        const p = s.side === n.side ? null : this.standing(s);
        if (!p) continue;
        const far = s === hit ? 0 : Math.max(0, Math.hypot(p.x - n.x, Math.max(0, Math.abs(p.y + 0.8 - n.y) - 0.8), p.z - n.z) - 0.3);
        if (far > way.burst || (far && !this.clear(n.x, n.y + 0.25, n.z, p.x, p.y + 1, p.z))) continue;
        this.landOn(n, s, way.dmg * (1 - (0.6 * far) / way.burst), at, [p.x - n.x, 0, p.z - n.z]);
      }
    },
    /* Whoever it is, on whatever phone: this is how a hit gets there. */
    landOn(n, s, dmg, at, dir) {
      const p = this.standing(s), { me } = this, own = me && n.by === me.id, l = Math.hypot(dir[0], dir[2]) || 1, way = [dir[0] / l, 0, dir[2] / l];
      if (!p) return;
      if (p === me) me.hurt(dmg, me.x - way[0], me.z - way[2], n.by);
      else if (own || !p.remote) { if (own) me.hits++; this.hurtFoe(p, dmg, { by: n.by, part: 'body', at, dir: way, ...(own ? { weapon: CS.TOSS[n.kind].weapon } : {}) }); } else this.emit('botshot', { seat: this.seats[n.seat], to: at, hit: true, target: s, dmg: Math.round(dmg), ball: true });
    },
  });

  Object.assign(CS.Player.prototype, {
    /* You throw it at whatever is under your crosshair. With a little help: near somebody it goes for where they will be. */
    pitchIt(ray, slack, def) {
      const { game } = this, s = Math.sin(this.yaw), c = Math.cos(this.yaw), seat = game.mySeat;
      if (!seat) return false;
      this.cool = def.rate;
      this.shots++;
      let from = [this.x - s * 0.45 + c * 0.24, this.eye - 0.1, this.z - c * 0.45 - s * 0.24], best = null, low = 0.03 + 0.1 * slack;
      if (!game.clear(this.x, this.eye, this.z, ...from)) from = [this.x, this.eye, this.z];
      for (const f of game.foes) {
        if (f.dead) continue;
        const v = [f.x - ray.o[0], f.y + 1.05 * game.sizeOf(f) - ray.o[1], f.z - ray.o[2]], d = Math.hypot(...v), off = Math.acos(clamp((v[0] * ray.d[0] + v[1] * ray.d[1] + v[2] * ray.d[2]) / (d || 1), -1, 1));
        if (d < 26 && off < low + 0.35 / (d + 1) && game.clear(ray.o[0], ray.o[1], ray.o[2], f.x, f.y + 1.2, f.z)) { low = off; best = { f, d }; }
      }
      let to, T;
      if (best) { const { f, d } = best, go = game.paceNow(f); T = clamp(d / def.pitch, 0.08, 1.6); to = [f.x + go.x * T * 0.8, f.y + 1.05 * game.sizeOf(f), f.z + go.z * T * 0.8]; } else {
        const wall = game.rayWorld(ray.o, ray.d, 24), far = wall ? wall.t : 24;
        to = [0, 1, 2].map((i) => ray.o[i] + ray.d[i] * far); T = clamp(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / def.pitch, 0.08, 1.4);
      }
      game.pitch(seat, 'snow', from, game.arc(from, to, T), { by: this.id });
      game.emit('pitched', { weapon: this.gun.id });
      return true;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
