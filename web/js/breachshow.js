/* Camera Shooter - how walls that break look: cracks you can see from far, a hole with rough edges, and the pieces that fly.
   The wall around the hole stands still and is drawn with the map. The middle is a piece of its own that goes away.        */
(function () {
  const CS = window.CS, T = window.THREE, { random, sin, cos, abs, max, min, round } = Math, rand = (a, b) => a + random() * (b - a), PI = Math.PI;
  const MAKE = CS.yard.MAKE, DARK = { color: '#14110f', rough: 1 }, MARK = '#ff6a2a';
  /* The edge of the hole, from the ground on the left over the top to the ground on the right. It is a bit wider than what you can walk through. */
  const EDGE = [[-0.82, 0], [-0.75, 0.42], [-0.9, 0.86], [-0.76, 1.3], [-0.86, 1.72], [-0.62, 2.02], [-0.38, 2.2], [-0.1, 2.12], [0.2, 2.3], [0.5, 2.1], [0.78, 1.88], [0.72, 1.42], [0.9, 0.98], [0.75, 0.5], [0.84, 0]];
  /* Where the edge is at this height, on the left or on the right. */
  const edgeAt = (s, y) => { for (let i = 1; i < EDGE.length; i++) { const [a, b] = EDGE[i - 1], [c, d] = EDGE[i]; if (a * s > 0.3 && c * s > 0.3 && y >= min(b, d) && y <= max(b, d)) return a + ((c - a) * (y - b)) / (d - b || 1); } return s * 0.6; };
  /* Cracks that run from the middle to the edge, drawn on a face that looks to +z, and a mark somebody sprayed on it. */
  const RUNS = [[[0.02, 1.1], [-0.16, 1.3], [-0.1, 1.52], [-0.42, 1.74], [-0.56, 2]], [[0.02, 1.1], [0.22, 1.36], [0.18, 1.6], [0.5, 1.8], [0.68, 1.84]], [[0.02, 1.1], [0.3, 1], [0.44, 1.1], [0.82, 1.02]], [[0.02, 1.1], [0.16, 0.78], [0.08, 0.56], [0.42, 0.34], [0.5, 0.02]], [[0.02, 1.1], [-0.28, 0.98], [-0.4, 0.74], [-0.72, 0.72]], [[-0.28, 0.98], [-0.22, 0.6], [-0.46, 0.36], [-0.42, 0.02]], [[-0.1, 1.52], [0.02, 1.84], [-0.06, 2.1]], [[0.18, 1.6], [0.14, 1.94], [0.24, 2.24]]];
  const cracks = (k, z) => { for (const run of RUNS) for (let i = 1; i < run.length; i++) { const [a, b] = run[i - 1], [c, d] = run[i], len = Math.hypot(c - a, d - b), w = 0.034 - i * 0.005; k.slab([[-len / 2 - 0.006, -w / 2], [len / 2 + 0.006, -w / 3], [len / 2 + 0.006, w / 3], [-len / 2 - 0.006, w / 2]], 0.012, { at: [(a + c) / 2, (b + d) / 2, z], rot: [0, 0, Math.atan2(d - b, c - a)], bevel: 0.001, ...DARK }); } };
  const spray = (k, z) => {
    const n = 22, at = [0.02, 1.1], ring = (r, w) => { for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; if (i % 11 === 4) continue; k.box(w, (2 * PI * r) / n + 0.01, 0.008, { at: [at[0] + cos(a) * r, at[1] + sin(a) * r, z], rot: [0, 0, a], bevel: 0.001, color: MARK, rough: 0.9, glow: 0.55 }); } };
    ring(0.36, 0.05); for (const q of [1, -1]) k.box(0.05, 0.42, 0.008, { at: [at[0], at[1], z], rot: [0, 0, q * 0.785], bevel: 0.001, color: MARK, rough: 0.9, glow: 0.55 });
  };
  const ROWS = 13, TALL = 2.6 / ROWS, LONG = 0.425, HALF = 1.7, THICK = 0.34;
  /* All stones of the wall that stands alone: [middle, row, length, is it part of what falls out]. */
  const STONES = []; for (let j = 0; j < ROWS; j++) for (let x = -HALF - (j % 2 ? LONG / 2 : 0); x < HALF - 0.01; x += LONG) { const a = max(x, -HALF), b = min(x + LONG, HALF), m = (a + b) / 2, y = (j + 0.5) * TALL; if (b - a > 0.05) STONES.push([m, j, b - a, y < 2.28 && m > edgeAt(-1, min(y, 1.9)) - 0.02 && m < edgeAt(1, min(y, 1.8)) + 0.02 && !(y > 2.02 && abs(m) > 0.62)]); }
  const stones = (k, st, out) => {
    for (const [x, j, w, gone] of STONES) {
      if (gone !== out) continue;
      const q = abs(sin(x * 91.7 + j * 47.3) * 437.5) % 1;
      k.box(w - 0.018, TALL - 0.018, THICK - q * 0.022, { at: [x, (j + 0.5) * TALL, 0], bevel: 0.016, color: q > 0.86 ? st.rib : st.wall, rough: 0.9, metal: st.metal * 0.4, wear: st.wear * 0.5, dim: 0.8 + q * 0.34 });
    }
  };
  /* What holds the stones together, a bit thinner than they are, and the stones on top. */
  MAKE.weakwall = (k) => {
    const st = CS.moverStyle(), grout = { color: st.rib, rough: 1, dim: 0.5 };
    stones(k, st, false);
    for (const s of [1, -1]) for (let j = 0; j < 11; j++) { const a = edgeAt(s, min((j + 0.5) * TALL, 1.9)) + s * 0.1, b = s * (HALF - 0.02); k.box(abs(b - a), TALL, THICK - 0.06, { at: [(a + b) / 2, (j + 0.5) * TALL, 0], bevel: 0.002, ...grout }); }
    k.box(HALF * 2 - 0.04, TALL * 2, THICK - 0.06, { at: [0, 2.6 - TALL, 0], bevel: 0.002, ...grout });
    for (let i = 0; i < 6; i++) { const q = abs(sin(i * 12.9 + 3) * 43.7) % 1; k.box(0.55, 0.1, THICK + 0.1, { at: [-1.42 + i * 0.57, 2.64, 0], rot: [0, 0, (q - 0.5) * 0.03], bevel: 0.022, color: st.roof, rough: 0.9, dim: 0.85 + q * 0.2 }); }
  };
  /* One wall of a hut, seen from outside (+z), with the hole already in it. w, h: how big. Used by MAKE.hut. */
  const ribs = (w) => { const n = max(1, round(w / 0.32)); return Array.from({ length: n + 1 }, (_, i) => -w / 2 + 0.025 + (i * (w - 0.05)) / n); };
  const topAt = (x) => { for (let i = 1; i < EDGE.length; i++) { const [a, b] = EDGE[i - 1], [c, d] = EDGE[i]; if (b > 1.6 && d > 1.6 && x >= a && x <= c) return b + ((d - b) * (x - a)) / (c - a); } return 0; };
  CS.hutWall = (k, w, h, st) => {
    const wall = { color: st.wall, rough: 0.85, metal: st.metal, wear: st.wear }, rib = { color: st.rib, rough: 0.85, metal: st.metal, wear: st.wear }, inside = { color: st.rib, rough: 0.95, dim: 0.75 }, e = w / 2;
    k.slab([...EDGE, [e, 0], [e, h], [-e, h], [-e, 0]], 0.12, { bevel: 0.008, ...wall });
    k.slab([...EDGE, [e - 0.01, 0], [e - 0.01, h], [0.01 - e, h], [0.01 - e, 0]], 0.02, { at: [0, 0, -0.068], bevel: 0.003, ...inside });
    for (const x of ribs(w)) { const y = abs(x) < 0.8 ? topAt(x) + 0.02 : 0; k.box(0.05, h - y, 0.04, { at: [x, y + (h - y) / 2, 0.062], bevel: 0.01, ...rib }); }
  };
  /* The piece that flies out of a wall of the hut. */
  const hutPiece = (k, w, st, whole) => {
    if (whole) { k.slab(EDGE, 0.12, { bevel: 0, color: st.wall, rough: 0.85, metal: st.metal, wear: st.wear }); k.slab(EDGE, 0.02, { at: [0, 0, -0.068], bevel: 0, color: st.rib, rough: 0.95, dim: 0.75 }); for (const x of ribs(w)) if (abs(x) < 0.8) { const y = topAt(x) + 0.03; k.box(0.05, y, 0.04, { at: [x, y / 2, 0.062], bevel: 0, color: st.rib, rough: 0.85, metal: st.metal, wear: st.wear }); } return; }
    const wall = { color: st.wall, rough: 0.9, metal: st.metal, wear: min(1, st.wear + 0.2), dim: 0.88 }, rib = { color: st.rib, rough: 0.9, metal: st.metal, wear: st.wear, dim: 0.9 }, shape = EDGE.map(([x, y]) => [x * 0.985, y ? y * 0.992 : 0.005]);
    k.slab(shape, 0.11, { bevel: 0.01, ...wall });
    k.slab(shape, 0.02, { at: [0, 0, -0.066], bevel: 0.003, color: st.rib, rough: 0.95, dim: 0.66 });
    for (const x of ribs(w)) if (abs(x) < 0.8) { const y = topAt(x) - 0.03; k.box(0.05, y, 0.036, { at: [x, y / 2, 0.058], bevel: 0.01, ...rib }); }
    cracks(k, 0.083); spray(k, 0.09); k.place({ rot: [0, PI, 0] }, () => cracks(k, 0.08));
  };
  const stonePiece = (k, st) => {
    stones(k, st, true); for (let j = 0; j < 11; j++) { const y = (j + 0.5) * TALL, a = edgeAt(-1, min(y, 1.9)) + 0.06, b = edgeAt(1, min(y, 1.8)) - 0.06; k.box(b - a, TALL, THICK - 0.06, { at: [(a + b) / 2, y, 0], bevel: 0.002, color: st.rib, rough: 1, dim: 0.5 }); }
    for (const q of [0, PI]) k.place({ rot: [0, q, 0] }, () => { cracks(k, THICK / 2 + 0.003); spray(k, THICK / 2 + 0.008); });
  };

  /* ---------- in the world ---------- */
  const PIECES = 20;
  CS.Movers = class extends CS.Movers {
    constructor(world, game) {
      super(world, game);
      this.world = world;
      const st = CS.moverStyle(), made = {}, make = (id, fill) => made[id] || (made[id] = (() => { const k = new CS.Sculpt(); fill(k); return k.geometry(); })());
      this.walls = new Map();
      game.solids.forEach((s) => {
        const c = s.crack || s.whole; if (!c) return;
        const hut = s.kind === 'hut', w = hut ? (c.side ? 3.4 : 3.8) : 3.4, m = new T.Mesh(make((hut ? 'h' + w : 'stone') + (s.crack ? '' : 'whole'), (k) => (hut ? hutPiece(k, w, st, !s.crack) : stonePiece(k, st))), world.stuff), p = game.props[s.prop], size = p.size || 1;
        /* Which way the outside of a hut is. */
        const dx = s.x - p.x, dz = s.z - p.z;
        m.position.set(s.x, s.y0, s.z); m.rotation.y = hut ? Math.atan2(dx, dz) : p.rot || 0; m.scale.setScalar(size); m.castShadow = m.receiveShadow = true;
        if (game.fold) m.userData.fold = 'each';
        world.group.add(m); if (s.crack) this.walls.set(s.id, { m, id: s.id });
      });
      if (!this.walls.size) return;
      /* The pieces: they fly, they fall, and they lie there until the wall stands again. */
      const k = new CS.Sculpt(); k.box(0.3, 0.16, 0.2, { bevel: 0.03, color: st.wall, rough: 0.95, metal: st.metal * 0.3, wear: st.wear });
      this.bits = new T.InstancedMesh(k.geometry(), world.stuff, this.walls.size * PIECES); this.bits.frustumCulled = false; this.bits.castShadow = this.bits.receiveShadow = true; this.bits.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.o = new T.Object3D(); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < this.bits.count; i++) this.bits.setMatrixAt(i, this.o.matrix);
      this.flies = []; this.bits.visible = false; world.group.add(this.bits); let n = 0; for (const q of this.walls.values()) q.n = n++;
    }
    /* s: the wall. there: does it stand? from: where the blast was, when you are to see the pieces fly. */
    crack(s, there, from) {
      const q = this.walls.get(s.id); if (!q) return;
      q.m.visible = there; this.flies = this.flies.filter((p) => p.n !== q.n);
      if (there) { this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < PIECES; i++) this.bits.setMatrixAt(q.n * PIECES + i, this.o.matrix); this.bits.instanceMatrix.needsUpdate = true; return; }
      const a = s.crack.side ? [s.s, s.c] : [s.c, -s.s], out = [-a[1], a[0]], way = from && (from.x - s.x) * out[0] + (from.z - s.z) * out[1] > 0 ? -1 : 1, size = s.crack.half / (CS.CRACK.wide / 2);
      for (let i = 0; i < PIECES; i++) {
        const u = rand(-0.7, 0.7) * size, y = rand(0.15, 2.05) * size, v = way * rand(1, 4.6) * (i % 5 ? 1 : -0.45);
        this.flies.push({ n: q.n, i: q.n * PIECES + i, x: s.x + a[0] * u, y: s.y0 + y, z: s.z + a[1] * u, low: s.y0 + 0.07, vx: out[0] * v + a[0] * u * 1.6, vy: rand(0.6, 3.6), vz: out[1] * v + a[1] * u * 1.6, r: [rand(0, 6), rand(0, 6), rand(0, 6)], w: [rand(-9, 9), rand(-5, 5), rand(-9, 9)], size: rand(0.5, 1.35) * size, still: false, fresh: true });
      }
      this.bits.visible = true; if (!from) for (let i = 0; i < 90; i++) this.fly(1 / 45);
    }
    fly(dt) {
      for (const p of this.flies) {
        if (p.still) continue;
        p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; for (let i = 0; i < 3; i++) p.r[i] += p.w[i] * dt;
        const low = p.low * 1 + 0.02;
        if (p.y < low) { p.y = low; if (p.vy < -1.6) { p.vy *= -0.32; p.vx *= 0.55; p.vz *= 0.55; for (let i = 0; i < 3; i++) p.w[i] *= 0.5; } else { p.still = true; p.r[0] = round(p.r[0] / PI) * PI + rand(-0.14, 0.14); p.r[2] = round(p.r[2] / PI) * PI + rand(-0.14, 0.14); } }
      }
    }
    update(game) {
      super.update(game);
      if (!this.walls || !this.walls.size || !this.flies.length) return;
      const now = this.world.time, dt = min(0.05, max(0, now - (this.at === undefined ? now : this.at))); this.at = now;
      const busy = this.flies.some((p) => !p.still || p.fresh); if (!busy) return;
      this.fly(dt);
      const { o } = this; for (const p of this.flies) { o.position.set(p.x, p.y, p.z); o.rotation.set(...p.r); o.scale.setScalar(p.size); o.updateMatrix(); this.bits.setMatrixAt(p.i, o.matrix); p.fresh = false; }
      this.bits.instanceMatrix.needsUpdate = true;
    }
  };

  /* ---------- what you see and hear ---------- */
  Object.assign(CS.View.prototype, {
    on_breach({ solid: s, x, z }) {
      const from = { x, z }, { fx } = this, a = s.crack.side ? [s.c, -s.s] : [s.s, s.c], way = (x - s.x) * a[0] + (z - s.z) * a[1] > 0 ? -1 : 1, n = [a[0] * way, 0.35, a[1] * way];
      if (this.world.movers) this.world.movers.crack(s, false, from);
      fx.holes.clearOn(s); this.sound.play('breakwall', { x: s.x, z: s.z, vol: 1.5, far: 55, echo: true });
      fx.chips(s.x, 1.2, s.z, n, round(12 * fx.many), 0.1);
      for (let i = 0; i < 5; i++) fx.puff(s.x + rand(-0.7, 0.7), rand(0.3, 1.9), s.z + rand(-0.7, 0.7), n, 2, [0.42, 0.38, 0.33], 0.55, 0.42);
      if (fx.shakeAt) fx.shakeAt(s.x, s.z, 0.45);
    },
    on_walled({ solid: s }) { if (this.world.movers) this.world.movers.crack(s, true); for (const b of s.crack.bits) this.fx.holes.clearOn(b); for (let i = 0; i < 4; i++) this.fx.puff(s.x + rand(-0.7, 0.7), rand(0.2, 1.8), s.z + rand(-0.7, 0.7), [0, 0.5, 0], 1, [0.5, 0.48, 0.44], 0.5, 0.3); },
  });
  CS.World.prototype.cracks = function (game, open = (s) => s.gone) { if (this.movers && this.movers.crack) for (const s of game.solids) if (s.crack) { const q = this.movers.walls.get(s.id); if (q && q.m.visible === open(s)) this.movers.crack(s, !open(s)); } };

  CS.ADDONS.push({
    on_breach({ mine }) {
      if (!mine || this.training) return;
      this.tally('holes'); this.missions(); this.buzz(40); if ((this.set.more.holes || 0) < 4) this.hud.tip('You blew a hole in the wall. Run through!', 2.2);
    },
  });
})();
