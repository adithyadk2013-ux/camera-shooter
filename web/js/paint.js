/* Camera Shooter - Paint battle: two teams colour the floor, and whoever has more of it at the end wins.
   The floor is a sheet of small squares. Every phone paints its own copy from the shots it sees, and the host keeps the
   real one: it sends a few rows with every message, so all copies stay the same.
   On your own colour you are fast, on the other one you are slow. One more kind for teams.js.
   No drawing and no page in here.                                                                                       */
(function (root) {
  const CS = root.CS, { clamp } = CS;
  /* cell: how big a square is. shot, drip, bomb, start: how wide a splash is. fresh: seconds before the host may paint over what you just did.
     rows: how many rows of squares travel at once. */
  CS.PAINT = { cell: 0.8, shot: 1.12, drip: 0.62, bomb: 2.9, start: 1.7, fresh: 1.4, rows: 4, fast: 1.18, slow: 0.72, back: 3 };
  const LETTER = 35;

  Object.assign(CS.Game.prototype, {
    setPaint() {
      const { cell } = CS.PAINT, half = this.half || 16, n = Math.ceil((half * 2) / cell), { grid } = this, flow = grid.flood(0, 0, new Uint16Array(grid.n * grid.n));
      /* own: 0 nothing, 1 the first team, 2 the second. open: squares that count, which you can get to. */
      const f = (this.floor = { n, cell, half, own: new Uint8Array(n * n), when: new Float32Array(n * n).fill(-9), open: new Uint8Array(n * n), many: 0, has: [0, 0], row: 0 });
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * cell - half, z = (j + 0.5) * cell - half;
        if (Math.abs(x) < half && Math.abs(z) < half && grid.open(x, z) && flow[grid.at(z) * grid.n + grid.at(x)] !== 65535) { f.open[j * n + i] = 1; f.many++; }
      }
      this.on((type, d) => {
        const { me } = this;
        if (type === 'shot' && me && d.by === me.id && d.weapon === 'paintgun') { this.streak(me.side, [me.x, me.eye, me.z], d.lines[0].end); return; }
        if (type === 'foeshot' && d.foe && d.foe.seat !== undefined) { this.streak(d.foe.side, d.from, d.to); return; }
        if (type === 'splash' && d.nade.kind === 'paint' && d.nade.side >= 0 && d.nade.y < 2.4) this.splat(d.nade.x, d.nade.z, CS.PAINT.bomb, d.nade.side);
        /* Whoever goes down leaves a big splash in the colour of the others. */
        if (type === 'felled' && d.killer) { const p = d.victim === this.mySeat ? me : d.victim.f; if (p) this.splat(p.x, p.z, CS.PAINT.start, d.killer.side); }
      });
    },
    /* A shot: a splash where it ends, and drops below its way. */
    streak(side, from, to) {
      if (this.phase !== 'fight' || !this.floor) return;
      const { shot, drip } = CS.PAINT, dx = to[0] - from[0], dz = to[2] - from[2], long = Math.hypot(dx, dz);
      for (let d = 1.3; d < long - 0.9; d += 1.5) { const k = d / long; if (from[1] + (to[1] - from[1]) * k < 3) this.splat(from[0] + dx * k, from[2] + dz * k, drip, side); }
      if (to[1] < 2.6) this.splat(to[0], to[2], shot, side);
    },
    splat(x, z, r, side) {
      const f = this.floor, { n, cell, half } = f, a = Math.floor((x - r + half) / cell), b = Math.floor((x + r + half) / cell), c = Math.floor((z - r + half) / cell), d = Math.floor((z + r + half) / cell);
      for (let j = Math.max(0, c); j <= Math.min(n - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) if (Math.hypot((i + 0.5) * cell - half - x, (j + 0.5) * cell - half - z) < r * 0.97) this.tint(j * n + i, side + 1, this.time);
      this.emit('splat', { x, z, r, side });
    },
    tint(c, now, when) {
      const f = this.floor, was = f.own[c];
      if (when !== undefined) f.when[c] = when;
      if (was === now) return false;
      f.own[c] = now;
      if (f.open[c]) { if (was) f.has[was - 1]--; if (now) f.has[now - 1]++; }
      return true;
    },
    /* Whose colour is below somebody: 0, or 1 and 2 for the teams. In the air and up on things it does not matter. */
    colourAt(x, z) { const { n, cell, half, own } = this.floor, i = Math.floor((x + half) / cell), j = Math.floor((z + half) / cell); return i < 0 || j < 0 || i >= n || j >= n ? 0 : own[j * n + i]; },
    slippery(p) {
      if (!this.floor || this.phase !== 'fight' || (p.me ? p.y : p.up) > 0.3) return 1;
      const c = this.colourAt(p.x, p.z);
      return !c ? 1 : c === p.side + 1 ? CS.PAINT.fast : CS.PAINT.slow;
    },
    stepPaint() { if (this.host) this.points = this.floor.has.map((k) => Math.min(99, Math.round((100 * k) / Math.max(1, this.floor.many)))); },
    bombMe() { const { me } = this; me.kit = { id: 'paintbomb', def: CS.WEAPONS.paintbomb, count: CS.WEAPONS.paintbomb.count }; },

    /* ---------- the same floor for everybody ---------- */
    /* Four squares are one letter. */
    packRows() {
      const f = this.floor, out = [f.row], { rows } = CS.PAINT;
      let text = '';
      for (let j = 0; j < rows; j++) { const at = ((f.row + j) % f.n) * f.n; for (let i = 0; i < f.n; i += 4) { let v = 0; for (let k = 3; k >= 0; k--) v = v * 3 + (i + k < f.n ? f.own[at + i + k] : 0); v += LETTER; text += String.fromCharCode(v >= 92 ? v + 1 : v); } }
      out.push(text);
      f.row = (f.row + rows) % f.n;
      return out;
    },
    readRows(a) {
      const f = this.floor, row = Math.round(+a[0]), text = a[1], wide = Math.ceil(f.n / 4);
      if (!(row >= 0 && row < f.n) || typeof text !== 'string' || text.length > 200) return;
      for (let q = 0; q < text.length; q++) {
        const j = (row + Math.floor(q / wide)) % f.n, i = (q % wide) * 4;
        let v = text.charCodeAt(q);
        v = clamp((v > 92 ? v - 1 : v) - LETTER, 0, 80);
        for (let k = 0; k < 4; k++, v = Math.floor(v / 3)) {
          if (i + k >= f.n) break;
          const c = j * f.n + i + k;
          if (f.own[c] === v % 3 || this.time - f.when[c] < CS.PAINT.fresh) continue;
          this.tint(c, v % 3);
          this.emit('repaint', { x: (i + k + 0.5) * f.cell - f.half, z: (j + 0.5) * f.cell - f.half, r: f.cell * 0.72, side: (v % 3) - 1 });
        }
      }
    },

    /* ---------- bots who like to paint ---------- */
    thinkPaint(f, def, dt, seat, b, skill) {
      if ((b.look -= dt) <= 0) {
        b.look = 0.25;
        let low = 9.5;
        b.prey = null;
        for (const p of this.rivals(f.side)) { const d = Math.hypot(p.x - f.x, p.z - f.z); if (d < low && this.clear(f.x, f.up + 1.45, f.z, p.x, p.y + 1.2, p.z)) { low = d; b.prey = p; } }
        if (b.prey !== b.last) { b.last = b.prey; b.see = 0; }
      }
      const p = b.prey, speed = def.speed * 1.5 * (0.88 + skill * 0.12) * this.paceOf(f);
      if (!b.to || (b.new = (b.new || 0) - dt) <= 0 || Math.hypot(b.to.x - f.x, b.to.z - f.z) < 1) { b.to = this.blank(f, seat); b.new = 2.5 + this.rand() * 2; }
      this.goThere(f, def, b, b.to, speed, dt);
      if (p) {
        const lag = 2.2 + skill * 2;
        b.aimx = CS.damp(b.aimx, p.x, lag, dt); b.aimy = CS.damp(b.aimy, p.y, lag, dt); b.aimz = CS.damp(b.aimz, p.z, lag, dt);
        this.face(f, Math.atan2(b.aimx - f.x, b.aimz - f.z), 7, dt);
        const shot = this.botGun(f, dt, b, p, true, skill * 0.9);
        if (!shot) return;
        const far = p.me || !p.remote ? null : this.seats[p.seat], dmg = 13;
        this.emit('botshot', { seat, to: shot.to, hit: shot.hit, target: shot.hit ? (p.me ? this.mySeat : this.seats[p.seat]) : null, dmg });
        if (!shot.hit || far) return;
        if (p.me) p.hurt(dmg, f.x, f.z, f.id); else this.hurtFoe(p, dmg, { by: f.id, part: 'body', at: shot.to, dir: shot.dir });
        return;
      }
      /* Nobody there: the floor. */
      if ((b.shot -= dt) > 0) return;
      b.shot = 0.3 / (0.65 + skill * 0.35);
      const a = f.yaw + (this.rand() * 2 - 1) * 0.75, r = 2.2 + this.rand() * 3.4, from = [f.x + Math.sin(f.yaw) * 0.5, f.up + 1.42, f.z + Math.cos(f.yaw) * 0.5], v = [f.x + Math.sin(a) * r - from[0], -from[1], f.z + Math.cos(a) * r - from[2]], len = Math.hypot(...v), d = v.map((q) => q / len), wall = this.rayWorld(from, d, len + 0.1), far = wall ? wall.t : len, to = from.map((q, i) => q + d[i] * far);
      this.emit('foeshot', { foe: f, from, to, hit: false });
      this.emit('botshot', { seat, to, hit: false, target: null, dmg: 1 });
    },
    /* Where there is a lot to paint, not too far away, and nobody of the own team is. */
    blank(f, seat) {
      const { n, cell, half, own, open } = this.floor;
      let best = null, score = -1e9;
      for (let k = 0; k < 26; k++) {
        const a = this.rand() * 6.28, r = 2.5 + this.rand() * (k < 16 ? 7 : 20), x = clamp(f.x + Math.sin(a) * r, 1 - half, half - 1), z = clamp(f.z + Math.cos(a) * r, 1 - half, half - 1);
        if (!this.grid.open(x, z)) continue;
        const i = Math.floor((x + half) / cell), j = Math.floor((z + half) / cell);
        let gain = 0;
        for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const u = i + p, v = j + q; if (u >= 0 && v >= 0 && u < n && v < n && open[v * n + u]) { const w = own[v * n + u]; gain += w === seat.side + 1 ? 0 : w ? 1.35 : 1; } }
        const crowd = this.seats.some((s) => s !== seat && s.side === seat.side && s.f && s.f.bot && s.f.bot.to && Math.hypot(s.f.bot.to.x - x, s.f.bot.to.z - z) < 3.5) ? 8 : 0, k1 = gain - Math.hypot(x - f.x, z - f.z) * 0.55 - crowd + this.rand() * 3;
        if (k1 > score) { score = k1; best = { x, z }; }
      }
      return best || { x: 0, z: 0 };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
