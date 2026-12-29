/* Camera Shooter - the rules of the bow and the grappling hook, new in version 3.5. No drawing in here:
   how they look and sound is in bow.js. Both are part of the player in rules.js.                       */
(function (root) {
  const CS = root.CS, { clamp } = CS;
  /* far: how long the rope is. high: the highest edge it holds on to. The rope starts slowly and gains speed. */
  CS.HOOK = { far: 21, high: 6.4, start: 6, gain: 46, speed: 17, flies: 75 };
  const H = CS.HOOK, along = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), apart = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

  Object.assign(CS.Player.prototype, {
    /* ---------- the bow ---------- */
    /* You hold the button: the string goes back. Asked for again in every frame, so it always knows where you point. */
    tension(ray, slack) {
      this.aimed = { ray, slack };
      if (!this.taut) { this.taut = 0.001; this.game.emit('draw', { by: this.id }); }
      return true;
    },
    strain(dt) {
      const def = this.gun.def, was = this.taut;
      if (!def.draw || !this.alive || this.reloading > 0) { this.taut = 0; return; }
      this.taut = Math.min(1, was + dt / def.draw);
      if (was < 1 && this.taut >= 1) this.game.emit('drawn', { by: this.id });
    },
    /* You let go. */
    loose() {
      if (!this.taut) return false;
      this.cool = this.gun.def.rate;
      this.shoot(this.aimed.ray, this.aimed.slack);
      this.taut = 0;
      return true;
    },

    /* ---------- the grappling hook ---------- */
    /* Where the hook would hold when you point there: { hold, over, land, pole }, or nothing.
       hold is where it bites, over the way past the edge, and land where you end up. A bit too high counts as the edge below. */
    hookSpot(ray) {
      const flat = Math.hypot(ray.d[0], ray.d[2]) || 1e-6, up = Math.atan2(ray.d[1], flat);
      for (const dip of [0, 0.03, 0.07, 0.12, 0.18]) {
        const a = up - dip, c = Math.cos(a) / flat, d = dip ? [ray.d[0] * c, Math.sin(a), ray.d[2] * c] : ray.d, hit = this.game.rayWorld(ray.o, d, H.far);
        if (hit) return hit.solid ? this.holdOn([0, 1, 2].map((i) => ray.o[i] + d[i] * hit.t), hit) : null;
      }
      return null;
    },
    holdOn(at, { solid: s, n }) {
      const game = this.game, top = n[1] > 0.5;
      if (n[1] < -0.5) return null;
      /* A lamp or a tree: it pulls you there, and then you drop. */
      if (s.tall) return top || Math.hypot(at[0] - this.x, at[2] - this.z) < 1.4 ? null : { hold: at, over: null, land: [at[0] + n[0] * 0.55, clamp(at[1] - 1.5, 0, H.high), at[2] + n[2] * 0.55], pole: true };
      /* Onto it, but never past the other side of something thin. */
      const thin = s.round || (Math.abs(n[0] * s.c - n[2] * s.s) > 0.5 ? s.hw : s.hd), deep = Math.min(0.5, thin), x = top ? at[0] : at[0] - n[0] * deep, z = top ? at[2] : at[2] - n[2] * deep;
      /* What stands on top of it counts as well: up to the very top. */
      let y = s.y1;
      for (let more = true; more;) {
        more = false;
        for (const q of game.solids) if (!q.gone && q.y1 > y + 0.01 && q.y0 < y + 1.25 && CS.covers(q, x, z, 0.02)) { if (q.tall) return null; y = q.y1; more = true; }
        if (y > H.high) return null;
      }
      const p = { x, z };
      game.slide(p, 0.36, y);
      if (Math.hypot(p.x - x, p.z - z) > 0.8 || game.floorAt(p.x, p.z, y + 0.05) < y - 0.5) return null;
      const over = top ? null : [at[0] + n[0] * 0.45, y + 0.15, at[2] + n[2] * 0.45];
      /* Nothing in between that you would fly through. */
      if (over && !game.clear(this.x, this.eye, this.z, over[0], y + 0.9, over[2])) return null;
      if (Math.hypot(p.x - this.x, p.z - this.z) < 0.7 && Math.abs(y - this.y) < 0.5) return null;
      return { hold: top ? at : [at[0], y, at[2]], over, land: [p.x, y, p.z], pole: false };
    },
    /* What you see while you aim: the rope, and a ring where you will stand. */
    hookLine(ray) {
      const spot = this.hookSpot(ray), s = Math.sin(this.yaw), c = Math.cos(this.yaw), hand = [this.x - s * 0.55 - c * 0.24, this.eye - 0.16, this.z - c * 0.55 + s * 0.24];
      this.seek = { t: this.game.time, ok: Boolean(spot) };
      if (!spot) return null;
      return { path: Array.from({ length: 9 }, (_, i) => along(hand, spot.hold, i / 8)), at: spot.pole ? [spot.land[0], this.game.floorAt(spot.land[0], spot.land[2], spot.land[1]), spot.land[2]] : spot.land, radius: 0.6 };
    },
    shootHook(ray) {
      const spot = this.zip ? null : this.hookSpot(ray);
      if (this.zip) return false;
      if (!spot) { this.kitCool = 0.3; this.game.emit('nohold', {}); return false; }
      const pts = [[this.x, this.y, this.z], ...(spot.over ? [spot.over] : []), spot.land], long = pts.slice(1).map((q, i) => apart(pts[i], q));
      this.kitCool = this.kit.def.rate;
      this.aim(false);
      this.zip = { rope: true, ...spot, pts, long, len: long.reduce((a, b) => a + b, 0), d: 0, v: H.start, wait: Math.min(0.28, apart([this.x, this.eye, this.z], spot.hold) / H.flies) };
      this.grounded = false; this.on = null; this.wish = 0; this.vx = this.vy = this.vz = 0;
      if (this.skidding > 0) this.endSkid();
      this.game.emit('hook', { by: this.id, on: true, at: spot.hold });
      return true;
    },
    /* On the rope. */
    reelIn(dt) {
      const q = this.zip;
      if ((q.wait -= dt) <= 0) {
        q.v = Math.min(H.speed, q.v + H.gain * dt);
        q.d = Math.min(q.len, q.d + q.v * dt);
        let left = q.d, i = 0;
        while (i < q.long.length - 1 && left > q.long[i]) left -= q.long[i++];
        const a = q.pts[i], b = q.pts[i + 1], k = q.long[i] ? left / q.long[i] : 1, at = along(a, b, Math.min(1, k)), all = q.d / (q.len || 1);
        q.way = b.map((v, j) => (v - a[j]) / (q.long[i] || 1));
        this.x = at[0]; this.z = at[2];
        /* Down onto a roof you look at from above: over its edge in a small bow. */
        this.y = Math.max(0, at[1] + (q.over || q.pole ? 0 : Math.sin(all * Math.PI) * Math.min(0.6, q.len * 0.1)));
        this.vx = q.way[0] * q.v; this.vz = q.way[2] * q.v;
        if (q.d >= q.len) this.arrive();
      }
      this.eye = (1.45 - 0.62 * this.low) * (this.game.grown || 1) + this.y;
    },
    arrive() {
      const q = this.zip;
      this.zip = null;
      this.vx *= 0.15; this.vz *= 0.15; this.vy = 0; this.hopped = 0;
      if (q.pole) this.off = 1; else { this.y = this.game.floorAt(this.x, this.z, q.land[1] + 0.05); this.on = this.game.under; this.grounded = true; this.off = 0; }
      this.game.emit('hook', { by: this.id, on: false, up: !q.pole });
    },
    /* Jump on the way: you let go of the rope and fly on. */
    unhook(vy) {
      const q = this.zip, way = q.way || [0, 0, 0], v = Math.min(q.v, 9.5);
      this.zip = null;
      this.vx = way[0] * v; this.vz = way[2] * v; this.vy = clamp(way[1] * v * 0.7 + vy * 0.6, 1.5, 7.5);
      this.off = 1; this.hopped = 0;
      this.game.emit('hook', { by: this.id, on: false, up: false });
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
