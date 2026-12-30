/* Camera Shooter - the rules of the special bullets that came with version 4.2: grenades from a launcher, a ray that freezes,
   lightning that jumps from one enemy to the next, and pellets that burn. No drawing in here: that is in newguns.js.
   Only the phone they came from counts the damage, and only the host can turn an enemy to ice.                              */
(function (root) {
  const CS = root.CS, { clamp } = CS, G = CS.Game.prototype, P = CS.Player.prototype, { sin, cos, hypot, max } = Math;
  /* far: how far a grenade from a launcher can come down, late: how long after that it goes off if it met nothing.
     thaw: how much of the cold is gone after a second, boss: how much of it a boss feels. */
  CS.LOB = { far: 40, late: 0.3 };
  CS.CHILL = { thaw: 0.22, boss: 0.3, bossIce: 0.35 };

  Object.assign(G, {
    /* One more cold bullet. When they are cold enough they stand still, as if a freeze bomb had gone off. */
    chill(f, def, n = 1) {
      if (f.dead || f.kind === 'human' || f.ice > 0 || f.state === 'rise') return;
      const boss = f.kind === 'boss';
      f.cold = max(0, (f.cold || 0) - (this.time - (f.coldAt || 0)) * CS.CHILL.thaw) + def.chill * n * (boss ? CS.CHILL.boss : 1);
      f.coldAt = this.time;
      if (f.cold < 1) return;
      /* A guest sees them get white, the ice itself comes from the host. */
      if (!(this.host || this.chills)) { f.cold = 0.99; return; }
      f.cold = 0; f.shove = null;
      f.ice = def.cold * (boss ? CS.CHILL.bossIce : 1);
      this.emit('frozen', { foe: f, ray: true });
    },
    /* The first one in its way. From a friend it also counts when it comes close: over there they stood a little further on. */
    stepShell(n, v, d, len) {
      for (const f of this.foes) {
        if (f.dead) continue;
        const def = CS.ENEMIES[f.kind], up = f.up === undefined ? f.y || 0 : f.up, near = !n.mine && hypot(f.x - n.x, f.z - n.z) < (def.size || 0.35) + 0.4 && n.y > up - 0.2 && n.y < up + def.height + 0.2;
        const h = this.hitFoe(f, [n.x - v[0], n.y - v[1], n.z - v[2]], d, len) || (near && { t: len });
        if (h) { n.x += d[0] * h.t - v[0]; n.y += d[1] * h.t - v[1]; n.z += d[2] * h.t - v[2]; n.fuse = 0; return; }
      }
    },
    /* How cold somebody is right now, from 0 to 1. */
    coldOf(f) { return f.ice > 0 ? 1 : f.cold ? max(0, f.cold - (this.time - f.coldAt) * CS.CHILL.thaw) : 0; },
    /* Who the lightning jumps to from here: the next one that is near, still stands and has nothing in between. */
    nextArc(from, met, far) {
      let best = null, least = far;
      for (const f of this.foes) {
        if (f.dead || f.safe > 0 || f.state === 'rise' || f.thing !== undefined || met.has(f)) continue;
        const at = this.midOf(f), d = hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
        if (d < least && this.clear(...from, ...at)) { least = d; best = f; }
      }
      return best;
    },
    midOf(f) { const e = CS.ENEMIES[f.kind]; return [f.x, (f.up === undefined ? f.y || 0 : f.up) + (e.flies ? 0 : e.height * 0.55), f.z]; },
    sparkOn(first, dmg, [most, far, less], credit) {
      const met = new Set([first]), path = [this.midOf(first)];
      for (let i = 0; i < most; i++) {
        const from = path[path.length - 1], f = this.nextArc(from, met, far);
        if (!f) break;
        const at = this.midOf(f), len = hypot(at[0] - from[0], at[2] - from[2]) || 1;
        met.add(f); path.push(at); dmg *= less;
        this.hurtFoe(f, dmg, { part: 'body', at, dir: [(at[0] - from[0]) / len, 0.2, (at[2] - from[2]) / len], ...credit });
      }
      if (path.length > 1) this.emit('arced', { by: credit.by, path });
    },
  });

  Object.assign(P, {
    /* A grenade from a launcher: it comes down where you aim. */
    lobIt(ray, slack, def) {
      const { game } = this, s = sin(this.yaw), c = cos(this.yaw), hit = game.trace(ray.o, ray.d, { slack: def.assist * slack, range: CS.LOB.far });
      let from = [this.x - s * 0.5 + c * 0.16, this.eye - 0.12, this.z - c * 0.5 - s * 0.16];
      const to = hit.hits.length ? hit.hits[0].at : hit.end;
      if (!game.clear(this.x, this.eye, this.z, ...from)) from = ray.o.slice();
      const far = hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), T = clamp(far / def.lob, 0.03, 1.7);
      const nade = { x: from[0], y: from[1], z: from[2], vx: (to[0] - from[0]) / T, vy: (to[1] - from[1]) / T + 0.5 * CS.GRAVITY * T, vz: (to[2] - from[2]) / T, fuse: T + CS.LOB.late, spin: 0, kind: 'shell', weapon: this.gun.id, mine: true, by: this.id, dmg: def.dmg * this.mods.dmg * this.mods.blast, radius: def.radius * Math.sqrt(this.mods.blast) };
      this.hits += hit.hits.length ? 1 : 0;
      game.nades.push(nade);
      game.emit('lobbed', { nade, by: this.id });
      game.emit('shot', { weapon: this.gun.id, ray, lines: [{ end: from.map((v, i) => v + ray.d[i] * 0.6), hit: false, wall: null }], by: this.id });
    },
    /* What a special bullet does on top of its damage. */
    sting(def, tally) {
      const { game } = this, credit = { by: this.id, weapon: this.gun.id };
      for (const [f, t] of tally) {
        if (t.best.mul <= 0) continue;
        /* People burn less, or one good shot would always be enough. */
        if (def.burn) game.ignite(f, [def.burn[0] * this.mods.dmg * (f.kind === 'human' ? 0.4 : 1), def.burn[1]], credit);
        if (def.chill) game.chill(f, def);
        if (def.arcs) { game.sparkOn(f, def.dmg * this.mods.dmg, def.arcs, credit); break; }
      }
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
