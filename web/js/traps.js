/* Camera Shooter - traps you can switch on. Two on every map, each with a switch a few steps away: shoot it or walk up to it,
   and the trap runs for a while. Then it has to rest. Whoever switched it on does the damage, so it works with friends who
   have an older version too; everybody else only sees it. No drawing in here: that is in trapshow.js.                      */
(function (root) {
  const CS = root.CS, { clamp } = CS;

  /* long, wide: how big it is on the ground, or round. every: how often it hits, dmg: how hard, high: how far up it reaches.
     flies: it gets drones as well. chill: how long it freezes, burn: [damage a second, how long]. */
  CS.TRAPS = {
    saw: { name: 'Saw blades', long: 4.4, wide: 1.3, every: 0.25, dmg: 30, high: 1 },
    zap: { name: 'Electric fence', long: 4.6, wide: 1.1, every: 0.45, dmg: 58, high: 2.2, flies: true },
    fire: { name: 'Flame jets', round: 1.9, every: 0.3, dmg: 16, high: 2, burn: [34, 2.4], flies: true },
    ice: { name: 'Ice vents', round: 2.1, every: 1.5, dmg: 34, high: 2, chill: 1.35 },
    stamp: { name: 'Big hammer', round: 1.8, every: 1.7, first: 0.55, dmg: 240, high: 2.4, flies: true },
  };
  CS.TRAP_KINDS = Object.keys(CS.TRAPS);
  /* on: how long it runs, rest: how long until the next time, near: how close you have to be to use the switch, and for how long,
     tall: how high the button is, wide: how close a shot has to be, boss: what is left of a hit when it is a big one. */
  CS.TRAP = { on: 9, rest: 26, near: 0.95, hold: 0.25, tall: 1.16, wide: 0.24, boss: 0.45, plays: ['', 'rush'], teams: ['fight', 'flag', 'last', 'mix', 'giant', 'own', 'king'] };
  const Q = CS.TRAP;

  /* Where they are: kind, x, z, turn in degrees, and x, z of the switch. The test looks after these: nothing stands in the way,
     you can walk to the switch, and enemies come by. */
  CS.TRAP_SPOTS = {
    arena: [['saw', 4.5, 2.5, 90, 8.5, 1], ['fire', -5, 2, 0, -4.25, 6.25]],
    station: [['zap', -4.5, 12, 90, -3.75, 7.75], ['stamp', 5, 2, 195, 3, 4.75]],
    desert: [['fire', -6, 1, 0, -4.25, 5], ['stamp', 5, 1.5, 225, 4, 5.75]],
    neon: [['zap', -0.5, -1, 90, 1.5, -4.75], ['saw', 7, 9.5, 0, 2.75, 8.5]],
    moon: [['ice', 5, 1.5, 0, 3.75, 5.5], ['zap', -4, 7.5, 30, -3.75, 4.5]],
    jungle: [['stamp', 6, 3, 225, 4.5, 7], ['fire', -5.5, 2, 0, -4.5, 6]],
    ship: [['saw', 5, 8.5, 0, 4.5, 4.25], ['stamp', 5, 0.5, 210, 8.25, 3.5]],
    park: [['stamp', -1.5, 8, 75, 2.75, 6.5], ['zap', 0, -1, 90, 3.75, 3]],
    volcano: [['ice', -6, 2, 0, -2.75, -0.5], ['fire', 4.5, 2.5, 0, 1, 0]],
    castle: [['fire', 5.5, 10, 0, 5, 5.75], ['stamp', -5.5, 1.5, 330, -3.25, -1]],
    candy: [['stamp', -6, 1.5, 330, -3.25, -1.75], ['ice', 5.5, 2, 0, 4.25, 6]],
    deep: [['zap', 0, -1, 90, 3.75, 3], ['ice', -7, 3, 0, -3.5, 5.5]],
    mall: [['zap', 5.5, 2, 30, 4.75, 6], ['saw', -5.5, 0.5, 0, -5.75, 5.5]],
    school: [['stamp', 4.5, 1.5, 210, 4.25, 4.5], ['saw', -6, 3, 90, -4, -0.75]],
    orbit: [['ice', 3, 0, 0, 3.5, 4.25], ['zap', -6.5, 2, 90, -3.25, -0.75]],
    bedroom: [['stamp', 1.5, -2.5, 225, -3.5, -1.5], ['zap', 7.5, 8.5, 0, 3.5, 9.75]],
    train: [['fire', 1.5, -2.5, 0, -3.25, -1.25], ['saw', -5.5, 1.5, 0, -5, 5.75]],
    hospital: [['zap', -6.5, 2, 60, -6, 6.25], ['ice', 5, 1.5, 0, 4.25, -2.75]],
    stadium: [['saw', 4.5, 2.5, 0, 4, 5.75], ['ice', -5, 1.5, 0, -5, -2.75]],
    islands: [['zap', 0, -1, 90, 4.25, 3], ['stamp', 9, 6, 150, 4.5, 5.75]],
    house: [['saw', 0.3, -1.4, 90, 3.6, -1.6], ['zap', -8.4, 4.6, 90, -7.1, 7.25]],
    times: [['fire', 4, 2.3, 0, 3.25, 5.25], ['stamp', -6.6, 4.6, 270, -3.4, 6.6]],
    museum: [['stamp', 0, 0.5, 0, -2, 4], ['zap', -6, 0, 0, -5.5, 4]], mine: [['saw', -0.5, 0, 120, 3, 2], ['zap', 2.5, 5.5, 120, 2.5, 1.5]], pixel: [['zap', 0, 0, 0, -3.5, 0], ['ice', 3.5, -6, 0, 5.5, -2.5]],
  };

  /* What sticks out of the ground: a mast at one edge of the hammer, a coil at both ends of the fence. */
  CS.trapPosts = (q) => (q.kind === 'stamp' ? [-2] : q.kind === 'zap' ? [-2.3, 2.3] : []).map((u) => ({ x: q.x + u * Math.cos(q.turn), z: q.z - u * Math.sin(q.turn) }));
  /* Is (x, z) on it? more: how wide what stands there is. */
  CS.onTrap = (q, x, z, more = 0) => {
    const d = CS.TRAPS[q.kind], dx = x - q.x, dz = z - q.z;
    if (d.round) return Math.hypot(dx, dz) < d.round + more;
    const c = Math.cos(q.turn), s = Math.sin(q.turn);
    return Math.abs(dx * c - dz * s) < d.long / 2 + more && Math.abs(dx * s + dz * c) < d.wide / 2 + more;
  };
  CS.trapsFor = (world) => (CS.TRAP_SPOTS[world] || []).map(([kind, x, z, deg, sx, sz], n) => ({ n, kind, x, z, turn: (deg * Math.PI) / 180, sx, sz, on: 0, rest: 0, t: 0, tick: 0, held: 0, by: null }));
  /* In which games there are any. */
  CS.trapsIn = (game) => (game.quest || game.core ? false : game.mode === 'survival' ? Q.plays.includes(game.play) : game.mode === 'team' && Q.teams.includes(game.kind));

  /* How far a shot from o to end passes from the point c. */
  const misses = (o, end, c) => { const d = [0, 1, 2].map((i) => end[i] - o[i]), len = Math.hypot(...d) || 1e-6, t = clamp([0, 1, 2].reduce((s, i) => s + (c[i] - o[i]) * d[i], 0) / len, 0, len + 0.3); return Math.hypot(...[0, 1, 2].map((i) => o[i] + (d[i] / len) * t - c[i])) - t * 0.008; };

  Object.defineProperties(CS.Game.prototype, Object.getOwnPropertyDescriptors({
    layTraps() {
      this.traps = CS.trapsIn(this) ? CS.trapsFor(this.world) : [];
      if (!this.traps.length) return;
      this.on((type, d) => {
        const me = this.me;
        if (!me || me.away || !(type === 'shot' || type === 'blast' || type === 'slash')) return;
        for (const q of this.traps) {
          if (q.on > 0 || q.rest > 0) continue;
          /* In the house with its walls and ceiling a shot goes straight through the room. */
          const c = [q.sx, Q.tall, q.sz], as = (p) => (this.fold ? [...CS.fold.seen(me.x, p[0], p[1]), p[2]] : p);
          if (type === 'shot' && d.by === me.id && d.lines.some((l) => misses(d.ray.o, as(l.end), as(c)) < Q.wide) && this.canSpot(d.ray.o, ...c)) this.switchOn(q, true);
          else if (type === 'slash' && d.by === me.id && Math.hypot(q.sx - me.x, q.sz - me.z) < 1.8 && Math.abs(CS.wrap(Math.atan2(me.x - q.sx, me.z - q.sz) - me.yaw)) < 0.8) this.switchOn(q, true);
        }
      });
    },
    /* mine: this phone switched it on and counts what it does. */
    switchOn(q, mine, by = null) {
      if (!q || q.on > 0 || (mine && (q.rest > 0 || this.phase === 'over'))) return false;
      q.on = Q.on; q.rest = 0; q.t = 0; q.tick = CS.TRAPS[q.kind].first || 0.35; q.hits = 0;
      q.by = mine ? this.me && this.me.id : by; q.mine = Boolean(mine);
      this.emit('trapon', { trap: q, n: q.n, mine: q.mine });
      return true;
    },
    stepTraps(dt) {
      const me = this.me;
      for (const q of this.traps) {
        q.t += dt;
        if (q.on > 0) {
          if ((q.tick -= dt) <= 0) { q.tick += CS.TRAPS[q.kind].every; this.trapHits(q); }
          if ((q.on -= dt) <= 0) { q.on = 0; q.rest = Q.rest; q.t = 0; this.emit('trapoff', { trap: q }); }
          continue;
        }
        if (q.rest > 0) { if ((q.rest -= dt) <= 0) { q.rest = 0; q.t = 0; this.emit('trapready', { trap: q }); } continue; }
        /* Somebody who only stands there has to walk away once before it works again. */
        const close = me && me.alive && !me.away && me.y < 1 && Math.hypot(me.x - q.sx, me.z - q.sz) < Q.near;
        if (!close) q.held = 0;
        else if (q.held >= 0 && (q.held += dt) > Q.hold) { q.held = -1; this.switchOn(q, true); }
      }
    },
    /* One stroke. Every phone shows it, one of them does the damage, and whoever runs the enemies freezes them. */
    trapHits(q) {
      const d = CS.TRAPS[q.kind], credit = q.mine && this.me ? { by: this.me.id, weapon: 'trap' } : null;
      this.emit('trapstroke', { trap: q, n: ++q.hits });
      if (d.chill && this.host) for (const f of this.foes) if (this.inTrap(q, f) && f.kind !== 'human' && f.state !== 'rise') { const was = f.ice > 0; f.ice = Math.max(f.ice || 0, d.chill * (f.kind === 'boss' ? 0.3 : 1)); f.shove = null; if (!was) this.emit('frozen', { foe: f }); }
      if (!credit) return;
      let kills = 0;
      for (const f of this.foes.slice()) {
        if (!this.inTrap(q, f)) continue;
        const def = CS.ENEMIES[f.kind], len = Math.hypot(f.x - q.x, f.z - q.z) || 1;
        if (this.hurtFoe(f, d.dmg * (f.kind === 'boss' || f.big > 2 ? Q.boss : f.kind === 'human' ? 0.35 : 1), { part: 'blast', at: [f.x, f.y + Math.min(d.high * 0.6, def.height * 0.5), f.z], dir: [((f.x - q.x) / len) * 0.4, 0.5, ((f.z - q.z) / len) * 0.4], ...credit })) kills++;
        else if (d.burn && f.kind !== 'human') this.ignite(f, d.burn, credit);
      }
      if (kills >= 3) this.emit('multikill', { kills });
    },
    inTrap(q, f) {
      const d = CS.TRAPS[q.kind], def = CS.ENEMIES[f.kind];
      return !f.dead && f.target === undefined && (d.flies || !def.flies) && (f.up || 0) < (def.flies ? 9 : d.high) && !(f.kind === 'human' && f.y > d.high) && CS.onTrap(q, f.x, f.z, def.size * 0.6);
    },
  }));
})(typeof window === 'undefined' ? globalThis : window);
