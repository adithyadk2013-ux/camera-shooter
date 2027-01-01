/* Camera Shooter - a house where you walk on the walls and on the ceiling, new in version 4.4.
   The rules of the game still think that everything lies flat: the floor in the middle, left and right of it the walls, and the two
   halves of the ceiling at the far ends. This file knows how that long strip is folded into a room, so that shots go straight
   through the air and not around the corner. No drawing in here: that is in foldshow.js.                                         */
(function (root) {
  const CS = root.CS, { sin, cos, abs, hypot, PI, min, max } = Math;

  /* floor: half of how wide the floor is, and the ceiling too. round: how round the corners are. wall: how high the flat part of a wall
     is. end: how far the two end walls are. */
  const F = { floor: 4.2, round: 1.6, wall: 3.6, end: 17.15 }, ARC = (F.round * PI) / 2;
  /* Along the strip: where the corner begins, the wall, the corner above, the ceiling, and the middle of the ceiling. */
  F.foot = F.floor + ARC; F.head = F.foot + F.wall; F.top = F.head + ARC; F.seam = F.top + F.floor;
  /* The room itself: half of how wide it is, and how high. */
  F.side = F.floor + F.round; F.high = F.round * 2 + F.wall;
  /* The flat parts, each with its middle. */
  F.parts = [0, (F.foot + F.head) / 2, -(F.foot + F.head) / 2, (F.top + F.seam) / 2, -(F.top + F.seam) / 2];
  CS.FOLD = F;

  /* Where the spot x of the strip is in the room, and which way the strip runs there: { x, y, tx, ty }. Up is then (-ty, tx). */
  const frame = (at, out = {}) => {
    const s = at < 0 ? -1 : 1, u = abs(at), R = F.round;
    let x = u, y = 0, tx = 1, ty = 0;
    if (u > F.top) { x = F.seam - u; y = F.high; tx = -1; ty = 0; }
    else if (u > F.head) { const a = (u - F.head) / R; x = F.floor + R * cos(a); y = F.high - R + R * sin(a); tx = -sin(a); ty = cos(a); }
    else if (u > F.foot) { x = F.side; y = R + u - F.foot; tx = 0; ty = 1; }
    else if (u > F.floor) { const a = (u - F.floor) / R; x = F.floor + R * sin(a); y = R - R * cos(a); tx = cos(a); ty = sin(a); }
    out.x = x * s; out.y = y; out.tx = tx; out.ty = ty * s;
    return out;
  };
  /* From the strip into the room. */
  const into = (x, y) => { const f = frame(x); return [f.x - f.ty * y, f.y + f.tx * y]; };
  /* From the room back to the nearest floor, wall or ceiling: [x, how high above it]. */
  const back = (X, Y) => {
    const s = X < 0 ? -1 : 1, u = abs(X), R = F.round, low = Y < F.high / 2, h = low ? Y : F.high - Y, side = F.side - u;
    if (u > F.floor && h < R) { const a = Math.atan2(u - F.floor, R - h), d = R - hypot(u - F.floor, R - h); return [s * (low ? F.floor + a * R : F.top - a * R), d]; }
    if (side < h) return [s * (F.foot + Y - R), side];
    return [s * (low ? u : F.seam - u), h];
  };
  /* A spot on the strip, as somebody at px sees it: as if their own floor went on for ever. */
  const seen = (px, x, y) => { const p = frame(px), q = into(x, y), dx = q[0] - p.x, dy = q[1] - p.y; return [px + dx * p.tx + dy * p.ty, dy * p.tx - dx * p.ty]; };
  CS.fold = { frame, into, back, seen };

  /* How far a line goes inside the room until it meets the floor, a wall, the ceiling or one of the two ends. */
  const shell = (X, Y, z, dx, dy, dz) => {
    const R = F.round, a = F.floor, H = F.high;
    let best = Infinity, end = false;
    const take = (t) => { if (t > 1e-5 && t < best) { best = t; end = false; } };
    if (dy < -1e-9) { const t = -Y / dy; if (abs(X + dx * t) <= a) take(t); }
    if (dy > 1e-9) { const t = (H - Y) / dy; if (abs(X + dx * t) <= a) take(t); }
    if (abs(dx) > 1e-9) { const t = ((dx > 0 ? F.side : -F.side) - X) / dx, y = Y + dy * t; if (y >= R && y <= H - R) take(t); }
    const A = dx * dx + dy * dy;
    if (A > 1e-12) for (const cx of [a, -a]) for (const cy of [R, H - R]) {
      const ox = X - cx, oy = Y - cy, B = ox * dx + oy * dy, C = ox * ox + oy * oy - R * R, D = B * B - A * C;
      if (D < 0) continue;
      const t = (-B + Math.sqrt(D)) / A, x = X + dx * t, y = Y + dy * t;
      if ((cx > 0 ? x >= a - 1e-6 : x <= -a + 1e-6) && (cy < H / 2 ? y <= R + 1e-6 : y >= H - R - 1e-6)) take(t);
    }
    if (abs(dz) > 1e-9) { const t = ((dz > 0 ? F.end : -F.end) - z) / dz; if (t > 1e-5 && t < best) { best = t; end = true; } }
    return { t: best, end };
  };
  CS.fold.shell = shell;

  /* A line through the room, as [x, y, z] and a way to go, seen from the strip at p: there it is an ordinary flat line again. */
  const from = (L, p) => {
    const f = frame(p), x = L.X - f.x, y = L.Y - f.y;
    return { o: [p + x * f.tx + y * f.ty, y * f.tx - x * f.ty, L.z], d: [L.dx * f.tx + L.dy * f.ty, L.dy * f.tx - L.dx * f.ty, L.dz] };
  };
  /* Which flat part something stands on. */
  const partOf = (x) => { let n = 0; F.parts.forEach((p, i) => { if (abs(x - p) < abs(x - F.parts[n])) n = i; }); return n; };

  const MORE = {
    /* A line that starts at o, seen by somebody who stands at px. */
    lineIn(o, d, px = o[0]) { const f = frame(px), x = o[0] - px; return { X: f.x + f.tx * x - f.ty * o[1], Y: f.y + f.ty * x + f.tx * o[1], z: o[2], dx: f.tx * d[0] - f.ty * d[1], dy: f.ty * d[0] + f.tx * d[1], dz: d[2] }; },
    /* The first thing on that line: how far, what it is, and where it is on the strip. solids: false for the bare room. */
    meets(L, range, solids = true) {
      const s0 = shell(L.X, L.Y, L.z, L.dx, L.dy, L.dz);
      let t = range, solid = null, n = null;
      if (s0.t < t) { t = s0.t; n = s0.end ? [0, 0, L.dz > 0 ? -1 : 1] : [0, 1, 0]; }
      if (solids) {
        const own = (this.sorted && this.sortedFor === this.solids && this.sortedN === this.solids.length) ? this.sorted : this.sortOut();
        for (let i = 0; i < F.parts.length; i++) {
          if (!own[i].length) continue;
          const q = from(L, F.parts[i]);
          for (const s of own[i]) { if (s.gone) continue; const h = CS.hitSolid(q.o, q.d, s); if (h < t) { t = h; solid = s; n = CS.hitSide(); } }
        }
      }
      if (!n) return null;
      const w = back(L.X + L.dx * t, L.Y + L.dy * t);
      return { t, solid, n, at: [w[0], max(0, w[1]), L.z + L.dz * t] };
    },
    sortOut() { this.sorted = F.parts.map(() => []); for (const s of this.solids) this.sorted[partOf(s.x)].push(s); this.sortedFor = this.solids; this.sortedN = this.solids.length; return this.sorted; },

    /* Everything along one bullet's path, nearest first. The same answer as on any other map, but straight through the room. */
    trace(o, d, { range = 90, slack = 0, pierce = 1, px = o[0] } = {}) {
      const L = this.lineIn(o, d, px), wall = this.meets(L, range), limit = wall ? wall.t : range, hits = [];
      for (const f of this.foes) {
        if (f.dead) continue;
        const q = from(L, f.x), h = this.hitFoe(f, q.o, q.d, limit);
        if (h) { h.at = q.o.map((v, i) => v + q.d[i] * h.t); hits.push(h); }
      }
      hits.sort((a, b) => a.t - b.t);
      if (!hits.length && slack) { const near = this.nearIn(L, range, slack, wall); if (near) hits.push(near); }
      hits.length = min(hits.length, pierce);
      let drop = null;
      for (const p of this.drops) { const q = from(L, p.x), t = CS.hitBall(q.o, q.d, p.x, 0.45, p.z, 0.42); if (t < limit && !hits.some((h) => h.t < t)) drop = p; }
      const end = wall ? wall.at : (() => { const w = back(L.X + L.dx * range, L.Y + L.dy * range); return [w[0], w[1], L.z + L.dz * range]; })();
      return { hits, drop, wall: hits.length >= pierce && hits.length ? null : wall, end };
    },
    /* A near miss, with the same help as everywhere else. */
    nearIn(L, range, slack, wall) {
      let best = null;
      for (const f of this.foes) {
        if (f.dead || f.thing !== undefined) continue;
        const { o, d } = from(L, f.x);
        for (const z of this.zones(f)) for (let i = 0; i <= 2; i++) {
          const k = i / 2, p = [0, 1, 2].map((a) => z.a[a] + (z.b[a] - z.a[a]) * k), v = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
          if (t < 0.3 || t > range) continue;
          const off = hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t), behind = wall && wall.solid && wall.t < t - z.r, angle = Math.atan2(behind ? off : max(0, off - z.r), t);
          if (angle < slack && (!best || angle < best.angle) && p[1] > 0.05) {
            const far = hypot(...v) || 1, w = back(L.X, L.Y), g = frame(f.x), D = { ...L, dx: (g.tx * v[0] - g.ty * v[1]) / far, dy: (g.ty * v[0] + g.tx * v[1]) / far, dz: v[2] / far }, m = this.meets(D, far);
            if (w && m && m.solid && m.t < far - 0.02) continue;
            best = { angle, t, foe: f, part: 'body', mul: min(1, z.mul), at: p };
          }
        }
      }
      return best;
    },
    /* The two end walls stop whatever flies along the strip. */
    rayWorld(o, d, range) {
      const hit = CS.Game.prototype.rayWorld.call(this, o, d, range), t = abs(d[2]) > 1e-9 ? ((d[2] > 0 ? F.end : -F.end) - o[2]) / d[2] : Infinity;
      return t > 0 && t < (hit ? hit.t : range) ? { t, solid: null, n: [0, 0, d[2] > 0 ? -1 : 1] } : hit;
    },
    /* Can somebody whose eyes are at o see the spot (x, y, z) through the room? */
    canSpot(o, x, y, z) {
      const a = into(o[0], o[1]), b = into(x, y), v = [b[0] - a[0], b[1] - a[1], z - o[2]], far = hypot(...v);
      if (far < 1e-6) return true;
      const m = this.meets({ X: a[0], Y: a[1], z: o[2], dx: v[0] / far, dy: v[1] / far, dz: v[2] / far }, far);
      return !m || !m.solid || m.t > far - 0.02;
    },
    /* For a camera: how far it can go from o. */
    roomFor(o, d, range) { const m = this.meets(this.lineIn(o, d), range); return m && { t: m.t, solid: m.solid, n: m.n }; },
    /* What you point at, as a line along the strip: bombs, hooks and portals go that way, around the corner if they have to. */
    along(ray) {
      const h = this.trace(ray.o, ray.d, { range: 60 }), at = h.hits.length ? h.hits[0].at : h.end, v = at.map((n, i) => n - ray.o[i]), len = hypot(...v);
      return len < 0.6 ? ray : { o: ray.o, d: v.map((n) => n / len) };
    },
    /* A rocket goes straight through the room. */
    stepRockets(dt) {
      for (const r of this.rockets) {
        if (!r.in) { const L = this.lineIn([r.x, r.y, r.z], [r.vx, r.vy, r.vz]), v = hypot(L.dx, L.dy, L.dz) || 1; r.in = { ...L, dx: L.dx / v, dy: L.dy / v, dz: L.dz / v, v }; }
        const L = r.in, go = L.v * dt, wall = this.meets(L, go);
        let end = wall ? wall.t : go, met = Boolean(wall);
        for (const f of this.foes) { if (f.dead) continue; const q = from(L, f.x), h = this.hitFoe(f, q.o, q.d, end); if (h) { end = h.t; met = true; } }
        if (met) end = max(0, end - 0.1);
        L.X += L.dx * end; L.Y += L.dy * end; L.z += L.dz * end;
        const w = back(L.X, L.Y), g = frame(w[0]);
        r.x = w[0]; r.y = w[1]; r.z = L.z;
        r.vx = (L.dx * g.tx + L.dy * g.ty) * L.v; r.vy = (L.dy * g.tx - L.dx * g.ty) * L.v; r.vz = L.dz * L.v;
        r.life -= dt;
        if (!met && r.life > 0) continue;
        r.life = 0;
        this.blast(r.x, max(0.15, r.y), r.z, r.radius, r.dmg, r.mine ? { by: r.by, weapon: r.weapon || 'rocket' } : null, r.weapon === 'flare' ? { kind: 'flare', burn: CS.WEAPONS.flare.burn } : undefined);
      }
      this.rockets = this.rockets.filter((r) => r.life > 0);
    },
  };

  CS.folded = (kind) => Boolean(CS.MAPS[kind] && CS.MAPS[kind].fold);
  CS.foldUp = (game) => { game.fold = F; Object.assign(game, MORE); };

  /* ================= you ================= */
  const P = CS.Player.prototype, { torch, useKit, preview, launch, leap, refill } = P, turned = (me, ray) => (me.game.fold ? me.game.along(ray) : ray);
  for (const name of ['pitchIt', 'throwRang']) { const was = P[name]; if (was) P[name] = function (ray, ...more) { return was.call(this, turned(this, ray), ...more); }; }
  /* Fire goes straight through the room as well: everybody it reaches there burns, whichever side they walk on. */
  P.torch = function (ray, def) {
    const { game } = this;
    if (!game.fold) { torch.call(this, ray, def); return; }
    const L = game.lineIn(ray.o, ray.d), wall = game.meets(L, def.cone), far = wall ? wall.t : def.cone, credit = { by: this.id, weapon: this.gun.id };
    const spot = (t) => { const w = back(L.X + L.dx * t, L.Y + L.dy * t); return [w[0], max(0, w[1]), L.z + L.dz * t]; }, off = (q, x, y, z) => { const v = [x - q.o[0], y - q.o[1], z - q.o[2]], d = hypot(...v) || 0.001; return [d, Math.acos(max(-1, min(1, (v[0] * q.d[0] + v[1] * q.d[1] + v[2] * q.d[2]) / d)))]; };
    let any = 0;
    for (const f of game.foes.slice()) {
      if (f.dead) continue;
      const e = CS.ENEMIES[f.kind], mid = f.y + (e.flies ? 0 : e.height * 0.55), q = from(L, f.x), [d, a] = off(q, f.x, mid, f.z);
      if (d - e.size > def.cone || a > def.arc + Math.atan((e.size + e.height * 0.25) / d) || !game.canSpot(ray.o, f.x, max(0.3, mid), f.z)) continue;
      any++;
      game.hurtFoe(f, def.dmg * this.mods.dmg, { part: 'body', at: [f.x, mid, f.z], dir: q.d, ...credit });
      game.ignite(f, [def.burn[0] * this.mods.dmg, def.burn[1]], credit);
    }
    const warm = spot(min(far, def.cone * 0.7));
    for (const s of game.solids) {
      if (s.gone) continue;
      if (s.task && CS.covers(s, warm[0], warm[2], 0.6)) game.quest.struck(s, 8, credit);
      if (s.blast) { const [d, a] = off(from(L, s.x), s.x, (s.y0 + s.y1) / 2, s.z); if (d < def.cone && a < 0.3) game.hurtBarrel(s, 5, credit); }
    }
    if (any) this.hits++;
    game.emit('shot', { weapon: this.gun.id, ray, lines: [{ end: spot(far), hit: any > 0, wall }], by: this.id });
  };
  P.useKit = function (ray) { return useKit.call(this, ray && turned(this, ray)); };
  P.preview = function (ray) { return preview.call(this, turned(this, ray)); };
  P.launch = function (ray, slack, def) {
    const { game } = this;
    if (!game.fold) { launch.call(this, ray, slack, def); return; }
    const s = sin(this.yaw), c = cos(this.yaw), at0 = [this.x - s * 0.5 + c * 0.2, this.eye - 0.1, this.z - c * 0.5 - s * 0.2], hit = game.trace(ray.o, ray.d, { slack: def.assist * slack }), to = hit.hits.length ? hit.hits[0].at : hit.end, q = seen(at0[0], to[0], to[1]);
    const v = [q[0] - at0[0], q[1] - at0[1], to[2] - at0[2]], len = hypot(...v) || 1, near = len < 0.8 || !game.clear(this.x, this.eye, this.z, ...at0);
    this.hits += hit.hits.length ? 1 : 0;
    game.addRocket(near ? ray.o.slice() : at0, near ? ray.d : v.map((n) => n / len), { mine: true, by: this.id, weapon: this.gun.id, dmg: def.dmg * this.mods.dmg * this.mods.blast, radius: def.radius * Math.sqrt(this.mods.blast) });
  };
  /* High enough in the air, the other side pulls you over: from the floor onto the ceiling, and back again. */
  P.leap = function (dt) { leap.call(this, dt); if (this.game.fold && !this.zip) this.fallUp(); };
  P.fallUp = function () {
    const u = abs(this.x), mid = 0.9, half = F.high / 2;
    if (this.grounded || !this.alive) return;
    const flat = u <= F.floor || u >= F.top;
    if (!flat) { const most = F.high / 2 - 0.6; if (this.y > most) { this.y = most; this.vy = min(0, this.vy); } return; }
    if (this.y + mid < half || this.game.time < (this.over || 0)) return;
    /* On the last step of the stairs, or just landing on a roof: you stay there. */
    if (this.game.floorAt(this.x, this.z, this.y + 0.3) > this.y - 0.4) return;
    const [X, Y] = into(this.x, this.y + mid), up = u <= F.floor, s = X < 0 ? -1 : 1, x = s * (up ? F.seam - abs(X) : abs(X));
    /* Not into something that stands on the other side. */
    const spot = { x: max(-this.game.half, min(this.game.half, x)), z: this.z }, y = (up ? F.high - Y : Y) - mid;
    this.game.slide(spot, this.girth, y);
    this.x = spot.x; this.z = spot.z; this.y = max(y, this.game.floorAt(spot.x, spot.z, y + 0.4));
    /* You still look the same way, only your feet are where your head was. */
    this.yaw = CS.wrap(-this.yaw); this.pitch = -this.pitch; this.vx = -this.vx; this.vy = min(-0.4, -this.vy * 0.4); this.off = 1; this.over = this.game.time + 0.35;
    this.eye = this.y + 1.45 * this.game.sizeOf(this);
    this.tipped = (this.tipped || 0) + 1;
    this.game.emit('flipped', { by: this.id });
  };
  if (refill) P.refill = function (spot) { refill.call(this, spot); this.over = 0; };
})(typeof window === 'undefined' ? globalThis : window);
