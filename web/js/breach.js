/* Camera Shooter - walls that break. A bomb, a rocket or a brute that runs into it blows a hole in a cracked wall, and then
   you can run, look and shoot through it. The hut on every map has three of them, and a few stand on their own where they
   close a short cut. Everything here is the same on every phone: whoever blew it up tells the others which wall it was.
   No drawing in here: that is in breachshow.js.                                                                          */
(function (root) {
  const CS = root.CS, { clamp } = CS;

  /* wide, high: the hole. near: how close a blast has to be, at most. back: in a battle a wall stands again after this long. */
  CS.CRACK = { wide: 1.5, high: 2.15, near: 1.9, back: 32, first: 16 };
  const Q = CS.CRACK;
  CS.PROPS.weakwall = { tall: true, boxes: [[0, 0, 3.4, 0.34, 2.6, 0, 'crack']] };

  /* Where they stand: x, z, turn in degrees. The test looks after these. */
  CS.CRACKS = {
    arena: [[-8.1, -5.1, 105], [6.4, -4.1, 90]], station: [[-13.6, 7.4, 105], [-9.1, -1.6, 45]], desert: [[-7.6, -3.6, 120], [9.9, -0.1, 30]],
    neon: [[-8.1, 7.4, 75], [11.4, -0.1, 75]], moon: [[12.4, 8.9, 75], [4.4, 13.9, 165]], jungle: [[6.4, 12.4, 15], [10.9, -0.1, 15]],
    ship: [[7.9, -5.6, 60], [-11.6, 4.9, 135]], park: [[9.4, 5.9, 0], [13.4, -7.1, 105]], volcano: [[-12.6, -7.1, 60], [3.4, -7.6, 165]],
    castle: [[6.4, 0.4, 150], [-12.6, 5.9, 120]], candy: [[3.9, -9.1, 90], [-8.1, 7.9, 45]], deep: [[-12.6, -7.1, 60], [3.4, -7.6, 165]],
    mall: [[-8.1, 10.9, 150], [-13.1, -8.1, 45]], school: [[12.9, 9.4, 90], [-2.1, 9.4, 135]], orbit: [[3.4, -8.1, 0], [10.9, -2.1, 15]],
    bedroom: [[3.4, -7.6, 15], [-7.1, -13.1, 30]], train: [[8.4, -13.1, 150], [13.9, 4.4, 60]], hospital: [[2.4, -9.6, 75], [9.4, 4.4, 15]],
    stadium: [[-12.6, -6.1, 45], [6.9, 0.4, 150]], islands: [[-9.1, 13.4, 150], [5.9, 0.4, 150]], house: [[-0.1, -12.6, 150], [-1.6, 7.9, 135]],
    times: [[7.4, 9.4, 30], [-6.6, 0.4, 15]], museum: [[6.9, 3.9, 30], [-5.1, 6.9, 150]], mine: [[-6.6, -0.1, 45], [-14.6, -11.1, 75]], pixel: [[7.9, -5.6, 90], [-8.6, -3.1, 0]],
  };
  for (const [id, list] of Object.entries(CS.CRACKS)) for (const [x, z, deg] of list) CS.MAPS[id].props.push({ kind: 'weakwall', x, z, y: 0, rot: (deg * Math.PI) / 180, size: 1 });

  /* Is (x, z) in the hole of this wall, or right in front of it? more: how far in front. */
  const inHole = (s, x, z, more) => {
    const dx = x - s.x, dz = z - s.z, u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c, [a, b, thick] = s.crack.side ? [v, u, s.hw] : [u, v, s.hd];
    return Math.abs(a) < s.crack.half + more && Math.abs(b) < thick + more;
  };
  CS.inHole = inHole;
  /* How far (x, z) is from the middle part of the wall. */
  const farFrom = (s, x, z) => {
    const dx = x - s.x, dz = z - s.z, u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c, [a, b, thick] = s.crack.side ? [v, u, s.hw] : [u, v, s.hd];
    return Math.hypot(a - clamp(a, -s.crack.half, s.crack.half), b - clamp(b, -thick, thick));
  };

  const { blast, restoreBarrels } = CS.Game.prototype;
  Object.defineProperties(CS.Game.prototype, Object.getOwnPropertyDescriptors({
    /* Every wall of this battle that can break, in an order that is the same on every phone. */
    get cracks() { return this.solids.filter((s) => s.crack); },

    layWalls() {
      /* A hole that leads nowhere is no fun: the walls of a hut that stand right in front of something stay whole. */
      for (const s of this.solids) if (s.crack && s.kind === 'hut') {
        const p = this.props[s.prop], far = Math.hypot(s.x - p.x, s.z - p.z), a = (s.x - p.x) / far, b = (s.z - p.z) / far;
        const shut = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > (this.half || 99) - 0.5 || this.solids.some((o) => o.prop !== s.prop && !o.gone && o.y0 < 1.8 && CS.covers(o, x, z, 0.36));
        if ([-0.15, 0, 0.15].some((u) => [0.4, 0.75, 1.05].some((v) => shut(s.x + a * v - b * u, s.z + b * v + a * u)))) { s.whole = s.crack; s.crack = null; }
      }
      /* A brute that runs into one goes straight through. Only the phone that moves the enemies knows for sure. */
      this.on((type, d) => {
        if (type !== 'crash' || !this.host || !d.foe) return;
        const f = d.foe, x = f.x + Math.sin(f.yaw) * 0.7, z = f.z + Math.cos(f.yaw) * 0.7;
        for (const s of this.solids) if (s.crack && !s.gone && f.up < 1.5 && farFrom(s, x, z) < 1) this.breach(s, { tell: true, x: f.x, z: f.z });
      });
    },
    /* mine: you did it, so it counts for you. tell: the others have to hear it from this phone. */
    breach(s, { mine = false, tell = mine, x = s.x, z = s.z } = {}) {
      if (!s || !s.crack || s.gone) return false;
      s.gone = true;
      s.crack.mend = this.mode === 'team' ? Q.back : 0;
      for (const b of s.crack.bits) b.gone = false;
      this.grid.rebuild(this.solids);
      this.emit('breach', { solid: s, mine, tell, x, z });
      return true;
    },
    /* The wall is whole again. Not while somebody stands in the hole. */
    wall(s, force = false) {
      if (!s.gone) return true;
      const me = this.me, full = (q) => q && (q.up === undefined ? q.y : q.up) < 2.3 && inHole(s, q.x, q.z, 0.5);
      if (!force && ((me && me.alive && full(me)) || this.foes.some((f) => !f.dead && full(f)))) return false;
      s.gone = false; s.crack.mend = 0;
      for (const b of s.crack.bits) b.gone = true;
      this.grid.rebuild(this.solids);
      this.emit('walled', { solid: s });
      return true;
    },
    stepWalls(dt) { for (const s of this.solids) if (s.crack && s.gone && s.crack.mend > 0 && (s.crack.mend -= dt) <= 0 && !this.wall(s)) s.crack.mend = 1; },

    blast(x, y, z, radius, dmg, credit, more) {
      blast.call(this, x, y, z, radius, dmg, credit, more);
      /* Only the phone of whoever threw it says so, or every phone would have its own holes. */
      if (credit && y < 3.4) for (const s of this.solids) if (s.crack && !s.gone && farFrom(s, x, z) < Math.min(Q.near, radius * 0.62)) this.breach(s, { mine: !this.me || credit.by === undefined || credit.by === this.me.id, tell: true, x, z });
    },
    /* A new wave or a new round: everything is whole again. */
    restoreBarrels() {
      restoreBarrels.call(this);
      for (const s of this.solids) if (s.crack && s.gone) s.crack.mend = 0.01;
    },

    /* Which ones are open, as a number, and the other way round: what the host of a wave game sends with every picture. */
    holesNow() { return this.cracks.reduce((m, s, i) => (i < 14 && s.gone ? m | (1 << (Q.first + i)) : m), 0); },
    holesAre(mask, sure) {
      this.cracks.forEach((s, i) => {
        if (i >= 14 || !sure(s)) return;
        if (mask & (1 << (Q.first + i))) this.breach(s); else if (s.gone) this.wall(s);
      });
    },
  }));
})(typeof window === 'undefined' ? globalThis : window);
