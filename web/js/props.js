/* Camera Shooter - the things standing around in each place.
   Each one is built to fill the boxes in data.js, so cover looks exactly as big as it is. */
(function () {
  const CS = window.CS;
  const WOOD = ['#7a664b', '#6d5a42', '#857153', '#5f5140', '#79694f'];
  const RUST = '#6d3a20', RUBBER = { color: '#151515', rough: 0.92, metal: 0, wear: 0 }, GLASS = { color: '#0d1214', rough: 0.1, metal: 0.25, wear: 0 }, STEEL = { color: '#5d6163', rough: 0.5, metal: 0.85, wear: 0.65 };
  const PAINT = { rust: '#7d3a24', blue: '#3e5f76', green: '#56683f', white: '#a9aca2', cream: '#b59a55', orange: '#a3571f', grey: '#5f686d' };

  function wheel(k, x, y, z, r, w, flat = 0) {
    k.place({ at: [x, y - flat * 0.5, z], rot: [0, 0, Math.PI / 2], scale: [1 - flat, 1, 1] }, () => {
      k.loft([[-w / 2, r * 0.82, r * 0.82], [-w / 2 + 0.03, r, r], [w / 2 - 0.03, r, r], [w / 2, r * 0.82, r * 0.82]], { seg: 14, ...RUBBER });
      for (const s of [1, -1]) k.can(r * 0.58, r * 0.5, 0.02, { at: [0, s * (w / 2 + 0.004), 0], seg: 12, ...STEEL });
    });
  }

  const MAKE = {
    crate(k, o, r) {
      const c = (i) => ({ color: WOOD[(i + (o.look || 0)) % WOOD.length], rough: 0.9, dim: 0.85 + r() * 0.3 });
      k.block(0.93, 0.93, 0.93, { at: [0, 0.5, 0], color: '#2a231a', rough: 1 });
      for (let i = 0; i < 5; i++) {
        const u = (i - 2) * 0.176;
        for (const s of [1, -1]) {
          k.box(0.166, 0.84, 0.03, { at: [u, 0.5, s * 0.468], bevel: 0.006, ...c(i) });
          k.box(0.03, 0.84, 0.166, { at: [s * 0.468, 0.5, u], bevel: 0.006, ...c(i + 2) });
        }
        k.box(0.166, 0.03, 0.86, { at: [u, 0.972, 0], bevel: 0.006, ...c(i + 1) });
      }
      for (const s of [1, -1]) {
        for (const y of [0.055, 0.945]) { k.box(1, 0.1, 0.045, { at: [0, y, s * 0.4775], bevel: 0.01, ...c(1) }); k.box(0.045, 0.1, 0.92, { at: [s * 0.4775, y, 0], bevel: 0.01, ...c(3) }); }
        for (const q of [1, -1]) { k.box(0.1, 0.8, 0.05, { at: [q * 0.45, 0.5, s * 0.475], bevel: 0.01, ...c(4) }); k.box(0.05, 0.8, 0.1, { at: [q * 0.475, 0.5, s * 0.45], bevel: 0.01, ...c(0) }); }
        k.box(0.09, 1.05, 0.035, { at: [0, 0.5, s * 0.483], rot: [0, 0, s * 0.8], bevel: 0.008, ...c(2) });
        k.box(0.035, 1.05, 0.09, { at: [s * 0.483, 0.5, 0], rot: [s * 0.8, 0, 0], bevel: 0.008, ...c(2) });
      }
    },

    /* An old school bus, windows gone, tyres flat. Front is -z. */
    bus(k) {
      const skin = { color: PAINT.cream, rough: 0.55, metal: 0.2, wear: 0.66 }, trim = { color: '#23231f', rough: 0.7, metal: 0.4, wear: 0.4 };
      k.box(2.44, 1.0, 8.9, { at: [0, 0.98, 0.1], bevel: 0.05, ...skin });
      k.box(2.36, 0.34, 8.6, { at: [0, 0.38, 0.1], bevel: 0.03, ...trim });
      for (const y of [0.72, 1.12]) for (const s of [1, -1]) k.box(0.05, 0.07, 8.86, { at: [s * 1.23, y, 0.1], bevel: 0.012, ...trim });
      k.block(2.1, 0.05, 8.4, { at: [0, 1.5, 0.1], color: '#171512', rough: 1 });
      /* Window posts, with shards of glass left in some frames. */
      for (let i = 0; i <= 10; i++) for (const s of [1, -1]) k.box(0.07, 0.86, i % 10 ? 0.09 : 0.2, { at: [s * 1.185, 1.9, -4.24 + i * 0.868], bevel: 0.012, ...skin });
      for (let i = 0; i < 10; i++) for (const s of [1, -1]) {
        const z = -3.81 + i * 0.868, a = (i * 7 + (s > 0 ? 3 : 0)) % 5;
        if (a < 2) k.block(0.012, 0.8, 0.77, { at: [s * 1.18, 1.9, z], ...GLASS });
        else if (a < 4) k.slab([[-0.38, -0.4], [0.38, -0.4], [0.38, -0.1], [0.1, -0.24], [-0.05, 0.05], [-0.2, -0.2], [-0.38, 0.18]], 0.014, { at: [s * 1.18, 1.9, z], rot: [0, Math.PI / 2, 0], ...GLASS });
        k.box(0.42, 0.62, 0.09, { at: [s * 0.62, 1.66, z + 0.1], rot: [0.12, 0, 0], color: '#3b2a22', rough: 0.95, bevel: 0.03 });
      }
      k.loft([[-4.38, 1.16, 0.12], [-4.3, 1.2, 0.2], [4.44, 1.2, 0.2], [4.52, 1.16, 0.12]], { at: [0, 2.6, 0], rot: [Math.PI / 2, 0, 0], seg: 18, square: 4.5, ...skin });
      for (let i = 0; i < 6; i++) k.box(2.2, 0.03, 0.08, { at: [0, 2.8, -3.6 + i * 1.45], bevel: 0.01, ...trim });
      k.box(0.9, 0.12, 0.7, { at: [0.2, 2.86, 1.4], bevel: 0.03, ...trim });
      /* Front and back. */
      k.box(2.3, 0.78, 0.05, { at: [0, 1.96, -4.36], bevel: 0.02, ...GLASS });
      k.box(0.07, 0.8, 0.09, { at: [0, 1.96, -4.37], bevel: 0.01, ...skin });
      k.box(2.42, 0.26, 0.16, { at: [0, 0.5, -4.46], bevel: 0.04, ...STEEL });
      k.box(1.2, 0.42, 0.06, { at: [0, 0.98, -4.37], bevel: 0.02, ...trim });
      for (const s of [1, -1]) {
        k.can(0.13, 0.13, 0.06, { at: [s * 0.88, 0.98, -4.38], rot: [Math.PI / 2, 0, 0], color: '#c9c7b4', rough: 0.2, metal: 0.3, seg: 14 });
        k.box(0.2, 0.3, 0.05, { at: [s * 1.02, 1.1, 4.56], color: '#6b1712', rough: 0.35, bevel: 0.015 });
        k.can(0.075, 0.075, 0.05, { at: [s * 0.85, 2.62, -4.42], rot: [Math.PI / 2, 0, 0], color: '#a3521a', rough: 0.3, seg: 10 });
        wheel(k, s * 1.03, 0.42, -2.85, 0.44, 0.32, 0.1);
        wheel(k, s * 1.03, 0.42, 2.75, 0.44, 0.34, s > 0 ? 0.14 : 0.04);
      }
      k.box(0.95, 1.55, 0.04, { at: [0, 1.62, 4.57], bevel: 0.015, ...skin });
      k.box(0.62, 0.55, 0.05, { at: [0, 1.95, 4.585], bevel: 0.01, ...GLASS });
      k.box(1.7, 0.2, 0.02, { at: [0, 2.6, -4.45], color: '#1a1a18', rough: 0.8, bevel: 0.004 });
    },

    car(k, o, r) {
      const paint = { color: PAINT[o.color] || PAINT.rust, rough: 0.42, metal: 0.35, wear: o.color === 'rust' ? 0.86 : 0.58 }, dark = { color: '#1a1a19', rough: 0.8, metal: 0.2, wear: 0.3 };
      /* Side view, front at the left, pulled across the width of the car. */
      const body = [[-2.12, 0.34], [-2.13, 0.6], [-2.02, 0.74], [-1.0, 0.86], [1.35, 0.88], [2.02, 0.84], [2.12, 0.66], [2.1, 0.34], [1.86, 0.26], [1.66, 0.26], [1.6, 0.48], [1.4, 0.62], [1.16, 0.62], [0.96, 0.48], [0.9, 0.24], [-0.86, 0.24], [-0.92, 0.48], [-1.12, 0.62], [-1.36, 0.62], [-1.56, 0.48], [-1.62, 0.26], [-1.86, 0.26]];
      k.slab(body, 1.76, { rot: [0, -Math.PI / 2, 0], bevel: 0.05, ...paint });
      k.block(1.5, 0.34, 3.4, { at: [0, 0.44, 0], ...dark });
      k.block(1.36, 0.02, 2.0, { at: [0, 0.9, 0.2], color: '#15120f', rough: 1 });
      /* Cabin: roof, posts, glass. */
      k.box(1.3, 0.06, 1.24, { at: [0, 1.35, 0.3], bevel: 0.028, ...paint });
      const post = (x, z0, z1) => k.tube([[x * 1.12, 0.86, z0], [x, 1.35, z1]], 0.036, { seg: 5, ...paint });
      for (const s of [1, -1]) {
        post(s * 0.63, -0.86, -0.3); post(s * 0.63, 0.3, 0.34); post(s * 0.63, 1.24, 0.88);
        if (r() < 0.6) k.flat([s * 0.7, 0.9, -0.74, s * 0.7, 0.9, 0.26, s * 0.645, 1.31, 0.3, s * 0.645, 1.31, -0.26], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], GLASS);
        k.flat([s * 0.7, 0.9, 0.36, s * 0.7, 0.9, 1.14, s * 0.645, 1.31, 0.84, s * 0.645, 1.31, 0.38], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], GLASS);
        k.box(0.05, 0.05, 0.16, { at: [s * 0.885, 0.74, 0.12], bevel: 0.01, ...STEEL });
        k.box(0.02, 0.4, 0.015, { at: [s * 0.882, 0.6, 0.38], ...dark });
        k.box(0.02, 0.4, 0.015, { at: [s * 0.882, 0.62, -0.78], ...dark });
        k.box(0.14, 0.1, 0.1, { at: [s * 0.92, 0.95, -0.66], bevel: 0.03, ...paint });
        k.can(0.1, 0.1, 0.05, { at: [s * 0.62, 0.63, -2.11], rot: [Math.PI / 2, 0, 0], color: '#bfbdac', rough: 0.15, metal: 0.4, seg: 12 });
        k.box(0.3, 0.13, 0.04, { at: [s * 0.64, 0.68, 2.11], color: '#641510', rough: 0.3, bevel: 0.012 });
        wheel(k, s * 0.76, 0.33, -1.24, 0.33, 0.22, r() * 0.14);
        if (s < 0 || r() < 0.6) wheel(k, s * 0.76, 0.33, 1.28, 0.33, 0.22, r() * 0.14);
      }
      k.flat([-0.7, 0.9, -0.84, 0.7, 0.9, -0.84, 0.6, 1.32, -0.33, -0.6, 1.32, -0.33], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], { ...GLASS, dim: 1.8 });
      k.flat([-0.7, 0.9, 1.22, 0.7, 0.9, 1.22, 0.6, 1.32, 0.9, -0.6, 1.32, 0.9], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], { ...GLASS, dim: 1.8 });
      k.box(1.8, 0.14, 0.12, { at: [0, 0.42, -2.13], rot: [0, 0, 0.03], bevel: 0.03, ...STEEL });
      k.box(1.8, 0.14, 0.12, { at: [0, 0.42, 2.13], bevel: 0.03, ...STEEL });
      k.box(0.9, 0.12, 0.03, { at: [0, 0.6, -2.135], bevel: 0.01, ...dark });
      /* Bonnet a little open. */
      k.box(1.5, 0.03, 0.98, { at: [0, 0.89, -1.5], rot: [-0.1, 0, 0.02], bevel: 0.01, ...paint });
      for (const s of [1, -1]) k.box(0.5, 0.42, 0.12, { at: [s * 0.34, 1.02, 0.02], rot: [0.16, 0, 0], color: '#2c2420', rough: 0.95, bevel: 0.03 });
    },

    van(k) {
      const paint = { color: PAINT.white, rough: 0.45, metal: 0.25, wear: 0.62 }, dark = { color: '#1c1c1a', rough: 0.75, metal: 0.3, wear: 0.4 };
      k.box(1.98, 1.86, 3.86, { at: [0, 1.29, 0.62], bevel: 0.07, ...paint });
      k.box(1.88, 0.62, 1.3, { at: [0, 0.75, -1.95], bevel: 0.08, ...paint });
      k.box(1.9, 0.3, 5.1, { at: [0, 0.34, 0], bevel: 0.03, ...dark });
      k.flat([-0.84, 1.08, -1.72, 0.84, 1.08, -1.72, 0.78, 2.02, -1.31, -0.78, 2.02, -1.31], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], { ...GLASS, dim: 1.6 });
      for (const s of [1, -1]) {
        k.flat([s * 0.9, 1.08, -1.7, s * 0.95, 1.08, -1.2, s * 0.95, 2.0, -1.2, s * 0.84, 2.0, -1.31], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], paint);
        k.block(0.02, 0.6, 0.8, { at: [s * 0.995, 1.68, -0.82], ...GLASS });
        k.box(0.03, 0.04, 2.5, { at: [s * 1.0, 1.25, 1.1], bevel: 0.008, ...dark });
        k.box(0.04, 0.05, 0.2, { at: [s * 1.0, 1.2, -0.35], bevel: 0.01, ...STEEL });
        k.box(0.2, 0.2, 0.05, { at: [s * 0.7, 0.8, -2.59], color: '#bfbdac', rough: 0.2, metal: 0.3, bevel: 0.02 });
        k.box(0.12, 0.4, 0.04, { at: [s * 0.86, 1.2, 2.56], color: '#641510', rough: 0.35, bevel: 0.01 });
        k.box(0.12, 0.22, 0.12, { at: [s * 1.0, 1.55, -1.35], bevel: 0.03, ...dark });
        wheel(k, s * 0.86, 0.36, -1.72, 0.36, 0.24, 0.06);
        wheel(k, s * 0.86, 0.36, 1.6, 0.36, 0.24, s > 0 ? 0.16 : 0.02);
      }
      k.box(1.86, 0.2, 0.12, { at: [0, 0.42, -2.6], bevel: 0.04, ...STEEL });
      k.box(1.1, 0.18, 0.04, { at: [0, 0.82, -2.6], bevel: 0.01, ...dark });
      k.box(0.02, 1.5, 0.02, { at: [0, 1.3, 2.56], ...dark });
      k.box(0.96, 0.18, 0.03, { at: [-1.0, 1.75, 1.1], rot: [0, Math.PI / 2, 0], color: '#7c2f22', rough: 0.7, bevel: 0.004 });
      for (const x of [-0.6, 0.6]) k.box(0.05, 0.06, 3.0, { at: [x, 2.18, 0.6], bevel: 0.01, ...STEEL });
    },

    /* A broken brick wall. Rows of bricks, missing more towards the top. */
    wall(k, o, r) {
      const RED = ['#7a4334', '#6b3a2e', '#85503d', '#5d352b', '#774a3a'], rowH = 0.112;
      for (const [, z, , d, h] of CS.PROPS.wall.boxes) {
        const rows = Math.floor(h / rowH);
        k.block(0.33, h - 0.14, d, { at: [0, (h - 0.14) / 2, z], color: '#5e574c', rough: 1 });
        for (let j = 0; j < rows; j++) {
          const wide = 0.25, n = Math.round(d / wide), shift = (j % 2) * 0.5, top = j > rows - 3;
          for (let i = 0; i < n; i++) {
            if (top && r() < 0.35) continue;
            const c = { color: RED[Math.floor(r() * RED.length)], rough: 0.92, dim: 0.75 + r() * 0.45 }, zz = z - d / 2 + ((i + shift + 0.25) % n + 0.25) * (d / n), len = d / n - 0.018;
            for (const s of [1, -1]) if (r() > 0.04) k.block(0.09, rowH - 0.016, len, { at: [s * (0.158 + r() * 0.008), (j + 0.5) * rowH, zz], ...c });
            if (top) k.block(0.3, rowH - 0.016, len, { at: [0, (j + 0.5) * rowH, zz], ...c });
          }
        }
      }
      for (let i = 0; i < 26; i++) { const s = r() < 0.5 ? 1 : -1; k.block(0.21, 0.09, 0.1, { at: [s * (0.3 + r() * r() * 1.1), 0.045, (r() - 0.5) * 5.6], rot: [r() * 0.3, r() * 6, r() * 0.4], color: RED[i % 5], dim: 0.8, rough: 0.95 }); }
      for (const z of [-0.2, 0.45, 1.0]) k.tube([[0, 0.5, z], [0.02, 1.2 + r() * 0.5, z + 0.05], [0.12, 1.6 + r() * 0.5, z + 0.12]], 0.012, { color: RUST, rough: 0.9, seg: 4 });
    },

    barrier(k, o, r) {
      const c = { color: '#8a887e', rough: 0.95 };
      k.slab([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.33], [0.115, 0.82], [0.09, 0.84], [-0.09, 0.84], [-0.115, 0.82], [-0.17, 0.33], [-0.3, 0.08]], 2.2, { bevel: 0.02, ...c });
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.slab([[-0.14, -0.09], [0.02, -0.09], [0.14, 0.09], [-0.02, 0.09]], 0.012, { at: [s * 0.139, 0.62, -0.78 + i * 0.52], rot: [0, (s * Math.PI) / 2, 0], color: i % 2 ? '#8d2f20' : '#b7b2a0', dim: 0.8 + r() * 0.3, rough: 0.8, bevel: 0.002 });
      for (const z of [-0.75, 0.75]) k.tube([[0, 0.8, z - 0.1], [0, 0.93, z - 0.06], [0, 0.93, z + 0.06], [0, 0.8, z + 0.1]], 0.014, { color: RUST, rough: 0.8, seg: 5 });
    },

    barrel(k) {
      const red = { color: '#a02418', rough: 0.45, metal: 0.45, wear: 0.42 };
      k.loft([[0, 0.28, 0.28], [0.02, 0.3, 0.3], [0.29, 0.29, 0.29], [0.305, 0.302, 0.302], [0.32, 0.29, 0.29], [0.6, 0.29, 0.29], [0.615, 0.302, 0.302], [0.63, 0.29, 0.29], [0.9, 0.3, 0.3], [0.92, 0.29, 0.29]], { seg: 20, crisp: true, ...red });
      k.loft([[0.38, 0.297, 0.297], [0.55, 0.297, 0.297]], { seg: 20, open: true, color: '#c79a28', rough: 0.55, metal: 0.2, wear: 0.4 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.slab([[-0.05, -0.075], [0, -0.075], [0.05, 0.075], [0, 0.075]], 0.006, { at: [Math.sin(a) * 0.299, 0.465, Math.cos(a) * 0.299], rot: [0, a, 0], color: '#17130f', rough: 0.8, bevel: 0.001 }); }
      k.can(0.045, 0.045, 0.025, { at: [0.14, 0.925, 0.06], seg: 10, ...STEEL });
      k.can(0.025, 0.025, 0.02, { at: [-0.16, 0.925, -0.05], seg: 8, ...STEEL });
    },

    /* A goods wagon: planked sides, a sliding door, and wheels you can see between. */
    wagon(k, o, r) {
      const paint = PAINT[o.color] || PAINT.rust, dark = { color: '#1d1e1e', rough: 0.75, metal: 0.5, wear: 0.55 };
      k.block(2.5, 2.3, 9.2, { at: [0, 2.35, 0], color: '#1c1613', rough: 1 });
      k.box(2.62, 0.28, 9.36, { at: [0, 1.1, 0], bevel: 0.03, ...dark });
      for (const s of [1, -1]) {
        for (let i = 0; i < 24; i++) if (Math.abs(i - 11.5) > 2.6) k.box(0.05, 2.18, 0.372, { at: [s * 1.29, 2.32, -4.39 + i * 0.382], bevel: 0.012, color: paint, dim: 0.72 + r() * 0.5, rough: 0.85, wear: 0.42 });
        k.box(0.08, 2.12, 2.1, { at: [s * 1.3, 2.3, 0.1], bevel: 0.02, color: paint, dim: 0.86, rough: 0.7, metal: 0.3, wear: 0.62 });
        for (const y of [1.6, 2.3, 3.0]) k.box(0.03, 0.09, 2.02, { at: [s * 1.335, y, 0.1], bevel: 0.008, ...dark });
        for (const y of [1.26, 3.4]) k.box(0.06, 0.07, 4.9, { at: [s * 1.33, y, 1.2], bevel: 0.01, ...STEEL });
        k.box(0.04, 0.34, 0.05, { at: [s * 1.345, 2.2, -0.82], bevel: 0.01, ...STEEL });
        for (const z of [-4.58, 4.58, -2.4, 2.4]) k.box(0.09, 2.36, 0.09, { at: [s * 1.3, 2.34, z], bevel: 0.015, ...dark });
        for (let i = 0; i < 6; i++) k.box(0.03, 0.03, 0.34, { at: [s * 1.345, 1.42 + i * 0.34, 4.1], bevel: 0.006, ...STEEL });
        /* Painted number, mostly worn away. */
        k.box(0.012, 0.34, 1.15, { at: [s * 1.322, 2.75, -3.3], bevel: 0.002, color: '#a9a899', rough: 0.9, wear: 0.75 });
        for (const e of [1, -1]) { k.can(0.19, 0.19, 0.06, { at: [s * 0.86, 1.1, e * 4.67], rot: [Math.PI / 2, 0, 0], seg: 14, ...dark }); k.box(2.56 / 2 - 0.02, 2.16, 0.05, { at: [s * 0.64, 2.32, e * 4.6], bevel: 0.012, color: paint, dim: 0.8, rough: 0.85, wear: 0.5 }); }
      }
      k.loft([[-4.7, 1.26, 0.1], [-4.62, 1.34, 0.19], [4.62, 1.34, 0.19], [4.7, 1.26, 0.1]], { at: [0, 3.47, 0], rot: [Math.PI / 2, 0, 0], seg: 18, square: 2.8, color: '#4a4f50', rough: 0.6, metal: 0.5, wear: 0.5 });
      for (let i = 0; i < 9; i++) k.box(2.3, 0.03, 0.06, { at: [0, 3.65, -4 + i], bevel: 0.01, ...dark });
      for (const zz of [-3.1, 3.1]) {
        k.block(1.5, 0.36, 0.8, { at: [0, 0.76, zz], ...dark });
        for (const q of [-0.68, 0.68]) {
          k.can(0.075, 0.075, 1.9, { at: [0, 0.46, zz + q], rot: [0, 0, Math.PI / 2], seg: 8, ...dark });
          for (const s of [1, -1]) { k.can(0.45, 0.45, 0.09, { at: [s * 0.74, 0.46, zz + q], rot: [0, 0, Math.PI / 2], seg: 18, color: '#4b3a30', rough: 0.6, metal: 0.7, wear: 0.6 }); k.can(0.3, 0.3, 0.11, { at: [s * 0.74, 0.46, zz + q], rot: [0, 0, Math.PI / 2], seg: 14, ...dark }); k.box(0.16, 0.24, 0.24, { at: [s * 0.95, 0.48, zz + q], bevel: 0.03, ...dark }); }
        }
        for (const s of [1, -1]) { k.box(0.1, 0.2, 2.2, { at: [s * 0.95, 0.7, zz], bevel: 0.02, ...dark }); for (let i = 0; i < 3; i++) k.can(0.09, 0.09, 0.26, { at: [s * 0.95, 0.45, zz - 0.16 + i * 0.16], seg: 8, ...STEEL }); }
      }
    },

    container(k, o) {
      const skin = { color: PAINT[o.color] || PAINT.blue, rough: 0.5, metal: 0.4, wear: 0.62 }, dark = { ...skin, dim: 0.62 };
      k.block(2.3, 2.44, 5.92, { at: [0, 1.3, 0], ...dark });
      for (const s of [1, -1]) {
        for (let i = 0; i < 21; i++) k.box(0.055, 2.28, 0.15, { at: [s * 1.165, 1.3, -2.7 + i * 0.27], bevel: 0.022, ...skin });
        for (const y of [0.075, 2.515]) k.box(0.13, 0.15, 6.06, { at: [s * 1.155, y, 0], bevel: 0.015, ...skin });
        for (const z of [1, -1]) k.box(0.17, 2.59, 0.17, { at: [s * 1.135, 1.295, z * 2.945], bevel: 0.015, ...skin });
        k.box(1.06, 2.26, 0.05, { at: [s * 0.545, 1.3, 2.965], bevel: 0.015, ...skin });
        for (const x of [0.22, 0.8]) { k.can(0.022, 0.022, 2.34, { at: [s * x, 1.3, 3.0], seg: 6, ...STEEL }); k.box(0.2, 0.05, 0.03, { at: [s * x - s * 0.08, 1.05, 3.01], bevel: 0.006, ...STEEL }); }
        k.box(0.012, 0.42, 1.7, { at: [s * 1.196, 1.95, 1.3], bevel: 0.002, color: '#c5c4b6', rough: 0.8, wear: 0.7 });
      }
      for (const y of [0.075, 2.515]) for (const z of [1, -1]) k.box(2.3, 0.15, 0.13, { at: [0, y, z * 2.965], bevel: 0.015, ...skin });
      for (let i = 0; i < 8; i++) k.box(0.15, 2.28, 0.055, { at: [-0.95 + i * 0.27, 1.3, -2.985], bevel: 0.022, ...skin });
      for (let i = 0; i < 10; i++) k.box(2.2, 0.04, 0.2, { at: [0, 2.555, -2.6 + i * 0.58], bevel: 0.012, ...skin });
    },

    logs(k, o, r) {
      const BARK = ['#4a3a2c', '#54412f', '#3f3228'];
      [[-0.56, 0.27], [0, 0.27], [0.56, 0.27], [-0.28, 0.755], [0.28, 0.755], [0, 1.24]].forEach(([x, y], i) => {
        const a = 0.27 + r() * 0.015, len = 3.4 - r() * 0.22, bark = BARK[i % 3];
        k.loft([[-len / 2, a * 0.95, a * 0.95], [-len / 2 + 0.04, a, a], [0, a * 1.02, a], [len / 2 - 0.04, a * 0.98, a], [len / 2, a * 0.93, a * 0.93]], { at: [x, y, (r() - 0.5) * 0.12], rot: [Math.PI / 2, r() * 6, 0], seg: 12, crisp: true, rough: 0.98, paint: (px, py, pz) => (Math.abs(py) > len / 2 - 0.02 ? { color: Math.hypot(px, pz) < a * 0.5 ? '#a98556' : '#8d6c44', rough: 0.9 } : { color: bark }) });
      });
      for (const s of [1, -1]) for (const z of [-1.1, 1.1]) k.can(0.035, 0.035, 0.75, { at: [s * 0.82, 0.36, z], rot: [0, 0, s * 0.06], seg: 6, color: '#2c2a27', rough: 0.7, metal: 0.6, wear: 0.5 });
    },

    /* Snow pushed aside by a plough. */
    snowbank(k, o, r) {
      const seg = 20, rings = [[-0.05, 0.74, 1.74], [0.18, 0.68, 1.68], [0.4, 0.58, 1.55], [0.6, 0.44, 1.36], [0.76, 0.27, 1.12], [0.86, 0.08, 0.8]], bump = Array.from({ length: seg }, () => 0.9 + r() * 0.22), p = [], t = [];
      rings.forEach(([y, a, b], j) => { for (let i = 0; i < seg; i++) { const w = (i / seg) * 6.283, q = 1 + (bump[i] - 1) * (1 - j * 0.12); p.push(Math.sin(w) * a * q, y + Math.sin(w * 3 + j) * 0.02, Math.cos(w) * b * q); } });
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
      const top = p.length / 3;
      p.push(0, 0.88, 0);
      for (let i = 0; i < seg; i++) t.push(top, (rings.length - 1) * seg + i, (rings.length - 1) * seg + ((i + 1) % seg));
      k.raw(p, null, t, { color: '#c3cedb', rough: 0.95 });
      for (let i = 0; i < 7; i++) k.block(0.1 + r() * 0.14, 0.09, 0.1 + r() * 0.12, { at: [(r() < 0.5 ? 1 : -1) * (0.75 + r() * 0.4), 0.03, (r() - 0.5) * 3.2], rot: [r(), r() * 6, r()], color: '#aebccb', rough: 0.9 });
    },

    /* A station lamp. The light it throws is drawn by the ground and the glow in world.js. */
    lamp(k) {
      const iron = { color: '#22302d', rough: 0.5, metal: 0.6, wear: 0.4 };
      k.can(0.15, 0.11, 0.3, { at: [0, 0.15, 0], seg: 10, ...iron });
      k.can(0.085, 0.055, 3.45, { at: [0, 1.95, 0], seg: 10, ...iron });
      k.can(0.095, 0.095, 0.06, { at: [0, 1.1, 0], seg: 10, ...iron });
      k.tube([[0, 3.55, 0], [0, 3.86, -0.1], [0, 3.95, -0.4], [0, 3.84, -0.72], [0, 3.7, -0.8]], 0.032, { seg: 6, ...iron });
      k.loft([[3.38, 0.27, 0.27], [3.46, 0.25, 0.25], [3.6, 0.11, 0.11], [3.72, 0.06, 0.06]], { at: [0, 0, -0.8], seg: 14, ...iron });
      k.ball([0.12, 0.13, 0.12], { at: [0, 3.36, -0.8], seg: 10, rows: 6, color: '#ffc478', rough: 0.4, glow: 2.4 });
    },

    /* A fir with drooping branches. Near ones start above your head, so cover stays honest. */
    pine(k, o, r) {
      const far = o.far, rows = far ? 5 : 9, seg = far ? 7 : 13, base = far ? 0.7 : 2, tall = far ? 6.4 : 7.2, wide = far ? 1.9 : 1.75;
      k.can(0.2, 0.05, tall - 0.4, { at: [0, tall / 2 - 0.3, 0], seg: far ? 5 : 8, color: '#352b23', rough: 1 });
      for (let j = 0; j < rows; j++) {
        const f = j / rows, y = base + (tall - base) * f, R = wide * Math.pow(1 - f, 0.82) + 0.14, h = ((tall - base) / rows) * 1.75, p = [0, y + h * 0.62, 0], t = [], turn = r() * 6;
        for (let i = 0; i < seg * 2; i++) { const a = turn + (i / (seg * 2)) * 6.283, q = i % 2 ? 0.62 : 0.9 + r() * 0.24; p.push(Math.sin(a) * R * q * 0.5, y + h * 0.22, Math.cos(a) * R * q * 0.5, Math.sin(a) * R * q, y - h * (i % 2 ? 0.02 : 0.2 + r() * 0.12), Math.cos(a) * R * q); }
        for (let i = 0; i < seg * 2; i++) { const a = 1 + i * 2, b = 1 + ((i + 1) % (seg * 2)) * 2; t.push(0, a, b, a, a + 1, b + 1, a, b + 1, b); }
        k.flat(p, t, { color: ['#22382b', '#1d3126', '#2a4132'][j % 3], rough: 0.95, dim: 0.8 + r() * 0.4 });
        const under = [];
        for (let i = 0; i < t.length; i += 3) under.push(t[i], t[i + 2], t[i + 1]);
        k.flat(p, under, { at: [0, -0.015, 0], color: '#101a14', rough: 1 });
      }
    },

    /* A dead tree. `far` trees get by with fewer sides. */
    tree(k, o, r) {
      const seg = o.far ? 4 : 7, bark = { color: o.far ? '#2b2722' : '#4a4138', rough: 0.98, seg };
      const grow = (x, y, z, dx, dy, dz, len, rad, deep) => {
        const pts = [[x, y, z]], rr = [rad], n = deep ? 4 : 6;
        for (let i = 1; i <= n; i++) {
          /* The trunk stays straight as high as bullets are stopped. */
          const bend = !deep && !o.far && i <= 4 ? 0.03 : 0.42;
          dx += (r() - 0.5) * bend; dz += (r() - 0.5) * bend; dy += (r() - 0.35) * 0.18;
          const l = Math.hypot(dx, dy, dz);
          x += (dx / l) * (len / n); y += (dy / l) * (len / n); z += (dz / l) * (len / n);
          pts.push([x, y, z]);
          rr.push(rad * (1 - (i / n) * (deep ? 0.86 : 0.62)));
        }
        k.tube(pts, rr, bark);
        if (deep >= (o.far ? 2 : 3)) return;
        const kids = deep ? 2 + Math.floor(r() * 2) : 4 + Math.floor(r() * 2);
        for (let i = 0; i < kids; i++) {
          const at = deep ? 1 + Math.floor(r() * (n - 1)) : 3 + Math.floor(r() * (n - 2)), q = pts[Math.min(n, at)], a = r() * 6.283, out = 0.7 + r() * 0.5;
          grow(q[0], q[1], q[2], Math.sin(a) * out, 0.35 + r() * 0.7, Math.cos(a) * out, len * (0.42 + r() * 0.24), rr[Math.min(n, at)] * 0.62, deep + 1);
        }
      };
      grow(0, -0.1, 0, 0.01, 1, 0.01, 3.9 + r() * 0.9, 0.21, 0);
      if (!o.far) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.4; k.tube([[Math.sin(a) * 0.08, 0.28, Math.cos(a) * 0.08], [Math.sin(a) * 0.24, 0.07, Math.cos(a) * 0.24], [Math.sin(a) * (0.5 + r() * 0.3), -0.04, Math.cos(a) * (0.5 + r() * 0.3)]], [0.12, 0.075, 0.02], bark); }
    },
  };

  /* Adds one prop to a model, exactly where the rules think it is. */
  CS.addProp = function (k, p) {
    const r = CS.random(Math.round((p.x * 13.7 + p.z * 91.3 + 500) * 10) + (p.look || 0) * 977);
    k.place({ at: [p.x, p.y || 0, p.z], rot: [0, p.rot || 0, 0], scale: p.size || 1 }, () => MAKE[p.kind](k, p, r));
  };

  /* ================= scenery beyond the fence ================= */

  CS.addPylon = function (k, x, z, turn, h = 26) {
    const c = { color: '#3a3f3f', rough: 0.7, metal: 0.5, seg: 4 }, at = (y, sx, sz) => { const w = y < h * 0.62 ? 2.6 - (y / (h * 0.62)) * 1.75 : 0.85 - ((y - h * 0.62) / (h * 0.38)) * 0.6; return [sx * w, y, sz * w]; };
    k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      const lv = [0, 4.4, 8, 11, 13.6, h * 0.62, h * 0.74, h * 0.87, h];
      for (let i = 0; i < lv.length - 1; i++) {
        const y0 = lv[i], y1 = lv[i + 1];
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tube([at(y0, a, b), at(y1, a, b)], 0.11, c);
        for (const s of [1, -1]) { k.tube([at(y0, -1, s), at(y1, 1, s)], 0.055, c); k.tube([at(y0, 1, s), at(y1, -1, s)], 0.055, c); k.tube([at(y0, s, -1), at(y1, s, 1)], 0.055, c); k.tube([at(y0, s, 1), at(y1, s, -1)], 0.055, c); }
      }
      for (const [y, w] of [[h * 0.66, 5.6], [h * 0.8, 4.6], [h * 0.93, 3.6]]) for (const s of [1, -1]) {
        k.tube([[0, y + 0.7, 0], [s * w, y, 0]], 0.09, c); k.tube([[0, y - 0.4, 0.3], [s * w, y, 0]], 0.08, c); k.tube([[0, y - 0.4, -0.3], [s * w, y, 0]], 0.08, c);
        k.tube([[s * w * 0.94, y, 0], [s * w * 0.94, y - 1.1, 0]], 0.09, { ...c, color: '#262a28' });
      }
    });
  };

  /* A ruined building: walls with empty windows and a jagged top. */
  CS.addRuin = function (k, x, z, turn, wide, tall, r) {
    const c = { color: ['#4b4943', '#544a41', '#454a48'][Math.floor(r() * 3)], rough: 1 };
    k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      const n = Math.round(wide / 2.6), step = wide / n;
      for (let i = 0; i <= n; i++) {
        const h = tall * (0.55 + r() * 0.5), px = -wide / 2 + i * step;
        k.block(0.9, h, 0.5, { at: [px, h / 2, 0], ...c, dim: 0.8 + r() * 0.3 });
        if (i < n) for (let y = 0; y < h - 1; y += 3) { if (r() < 0.12) continue; k.block(step, 1.15, 0.45, { at: [px + step / 2, y + 0.55, 0], ...c, dim: 0.75 + r() * 0.3 }); }
      }
      k.block(0.5, tall * 0.5, 7, { at: [-wide / 2, tall * 0.25, -3.5], ...c, dim: 0.7 });
      k.block(0.5, tall * 0.36, 7, { at: [wide / 2, tall * 0.18, -3.5], ...c, dim: 0.7 });
    });
  };

  /* The old station: brick, a snowy roof, a clock that stopped, and a few lights still on. */
  CS.addStation = function (k, x, z, turn) {
    const brick = { color: '#6b4335', rough: 0.95 }, stone = { color: '#857f72', rough: 0.95 }, wood = { color: '#2f4640', rough: 0.7, wear: 0.35 }, slate = { color: '#2a2e33', rough: 0.9 };
    k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      k.block(15, 4.3, 6, { at: [0, 2.15, -3], ...brick });
      k.block(15.3, 0.6, 6.3, { at: [0, 0.3, -3], ...stone });
      k.block(15.4, 0.26, 6.4, { at: [0, 4.4, -3], ...stone });
      k.slab([[-3.9, 0], [3.9, 0], [0, 2.9]], 16, { at: [0, 4.5, -3], rot: [0, Math.PI / 2, 0], bevel: 0.05, ...slate });
      for (const s of [1, -1]) { k.block(0.9, 2.4, 0.9, { at: [s * 5.6, 7, -3.4], ...brick }); k.block(1.1, 0.2, 1.1, { at: [s * 5.6, 8.2, -3.4], ...stone }); }
      /* The middle, with the clock. */
      k.block(3.8, 6.5, 0.8, { at: [0, 3.25, 0.1], ...brick });
      k.slab([[-2.25, 0], [2.25, 0], [0, 1.7]], 1.3, { at: [0, 6.5, 0], bevel: 0.05, ...slate });
      k.can(0.92, 0.92, 0.12, { at: [0, 5.5, 0.5], rot: [Math.PI / 2, 0, 0], seg: 28, ...stone });
      k.can(0.78, 0.78, 0.1, { at: [0, 5.5, 0.55], rot: [Math.PI / 2, 0, 0], seg: 28, color: '#f1e4c2', rough: 0.6, glow: 0.7 });
      for (const [a, l] of [[0.5, 0.42], [2.62, 0.6]]) k.box(0.07, l, 0.03, { at: [Math.sin(a) * l * 0.5, 5.5 + Math.cos(a) * l * 0.5, 0.63], rot: [0, 0, -a], bevel: 0.005, color: '#141414', rough: 0.6 });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.box(0.04, 0.12, 0.02, { at: [Math.sin(a) * 0.66, 5.5 + Math.cos(a) * 0.66, 0.61], rot: [0, 0, -a], bevel: 0.004, color: '#141414' }); }
      k.block(1.7, 2.7, 0.12, { at: [0, 1.6, 0.5], ...wood });
      /* Windows: some still lit, one boarded up. */
      [-6.3, -4.6, -2.9, 2.9, 4.6, 6.3].forEach((wx, i) => {
        k.block(1.26, 2.1, 0.14, { at: [wx, 2.35, 0.02], ...stone });
        k.block(1.02, 1.84, 0.16, { at: [wx, 2.35, 0.04], ...(i === 1 || i === 3 || i === 4 ? { color: '#ffae55', rough: 0.5, glow: 1.3 } : GLASS) });
        k.block(0.06, 1.84, 0.2, { at: [wx, 2.35, 0.04], ...wood });
        for (const y of [1.95, 2.75]) k.block(1.02, 0.05, 0.2, { at: [wx, y, 0.04], ...wood });
        if (i === 0) for (let b = 0; b < 4; b++) k.block(1.4, 0.24, 0.05, { at: [wx, 1.6 + b * 0.48, 0.18], rot: [0, 0, (b % 2 ? 1 : -1) * 0.08], color: WOOD[b], rough: 0.95 });
      });
      /* The canopy over the platform. */
      k.box(16.4, 0.14, 2.9, { at: [0, 3.72, 1.7], rot: [0.05, 0, 0], bevel: 0.03, ...slate });
      for (let i = 0; i < 55; i++) k.slab([[-0.13, 0], [0.13, 0], [0.13, -0.18], [0, -0.32], [-0.13, -0.18]], 0.03, { at: [-8.1 + i * 0.3, 3.66, 3.12], bevel: 0.004, ...wood });
      for (const px of [-7.6, -4.6, -1.7, 1.7, 4.6, 7.6]) { k.can(0.09, 0.07, 3.6, { at: [px, 1.8, 2.8], seg: 8, ...wood }); for (const s of [1, -1]) k.tube([[px, 3.0, 2.8], [px + s * 0.55, 3.62, 2.8]], 0.035, { seg: 5, ...wood }); }
      k.block(17, 0.55, 5, { at: [0, 0.2, 2.2], ...stone });
    });
  };

  CS.addWaterTower = function (k, x, z, turn = 0) {
    const c = { color: '#3c3a37', rough: 0.8, metal: 0.4, seg: 5 };
    k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tube([[a * 2.1, 0, b * 2.1], [a * 1.6, 8, b * 1.6]], 0.13, c);
      for (const y of [2.6, 5.4]) { const w = 2.1 - (y / 8) * 0.5, v = 2.1 - ((y - 2.6) / 8) * 0.5; for (const s of [1, -1]) { k.tube([[-w, y, s * w], [w, y, s * w]], 0.07, c); k.tube([[s * w, y, -w], [s * w, y, w]], 0.07, c); k.tube([[-v, y - 2.6, s * v], [w, y, s * w]], 0.045, c); k.tube([[s * v, y - 2.6, v], [s * w, y, -w]], 0.045, c); } }
      k.loft([[7.9, 2.5, 2.5], [8.1, 2.6, 2.6], [11.6, 2.6, 2.6], [11.7, 2.75, 2.75]], { seg: 20, color: '#5a4636', rough: 0.95, wear: 0.3 });
      for (const y of [8.6, 9.9, 11.1]) k.loft([[y, 2.64, 2.64], [y + 0.1, 2.64, 2.64]], { seg: 20, open: true, color: '#2b2b2a', rough: 0.6, metal: 0.6 });
      k.loft([[11.7, 2.85, 2.85], [13.1, 0.2, 0.2]], { seg: 20, color: '#2f3337', rough: 0.9 });
    });
  };

  /* A dead diesel engine, nose towards you, one lamp still burning. Front is -z. */
  CS.addEngine = function (k, x, z, turn) {
    const paint = { color: '#31536a', rough: 0.45, metal: 0.4, wear: 0.5 }, band = { color: '#c08a24', rough: 0.5, metal: 0.3, wear: 0.45 }, dark = { color: '#191b1c', rough: 0.7, metal: 0.5, wear: 0.4 };
    k.place({ at: [x, 0, z], rot: [0, turn, 0] }, () => {
      k.box(2.8, 0.5, 12.4, { at: [0, 1.15, 0], bevel: 0.05, ...dark });
      k.slab([[-6.1, 1.35], [-6.25, 2.2], [-5.7, 2.55], [-4.9, 3.75], [-4.5, 3.95], [5.9, 3.95], [6.1, 3.7], [6.1, 1.35]], 2.7, { rot: [0, -Math.PI / 2, 0], bevel: 0.12, ...paint });
      k.box(2.74, 0.3, 11.6, { at: [0, 1.75, 0.2], bevel: 0.02, ...band });
      k.slab([[-1.25, 0], [1.25, 0], [1.1, -0.85], [-1.1, -0.85]], 0.3, { at: [0, 1.05, -6.35], bevel: 0.03, ...band });
      for (const s of [1, -1]) {
        k.flat([s * 0.12, 2.68, -5.72, s * 1.15, 2.68, -5.72, s * 1.05, 3.6, -5.06, s * 0.12, 3.6, -5.06], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], GLASS);
        k.can(0.19, 0.19, 0.1, { at: [s * 0.85, 2.0, -6.2], rot: [Math.PI / 2, 0, 0], seg: 14, ...(s > 0 ? { color: '#fff0c4', glow: 2.6, rough: 0.3 } : { color: '#6b6a60', rough: 0.3 }) });
        k.block(0.03, 0.7, 0.8, { at: [s * 1.36, 3.15, -4.1], ...GLASS });
        for (let i = 0; i < 6; i++) k.box(0.04, 0.8, 0.9, { at: [s * 1.355, 2.9, -1.8 + i * 1.2], bevel: 0.02, ...dark });
        for (const z2 of [-4.4, -3.2, 3.2, 4.4]) k.can(0.5, 0.5, 0.12, { at: [s * 0.74, 0.5, z2], rot: [0, 0, Math.PI / 2], seg: 16, ...dark });
        k.box(0.12, 0.5, 2.8, { at: [s * 1.0, 0.65, -3.8], bevel: 0.03, ...dark }); k.box(0.12, 0.5, 2.8, { at: [s * 1.0, 0.65, 3.8], bevel: 0.03, ...dark });
      }
      for (let i = 0; i < 3; i++) k.can(0.5, 0.5, 0.12, { at: [0, 4.0, -1.5 + i * 2.2], seg: 14, ...dark });
    });
  };

  /* Rails on sleepers, running off into the distance both ways. */
  CS.addTrack = function (k, x, long = 78) {
    for (const s of [1, -1]) { k.block(0.075, 0.13, long * 2, { at: [x + s * 0.74, 0.115, 0], color: '#7d7f82', rough: 0.28, metal: 1 }); k.block(0.15, 0.05, long * 2, { at: [x + s * 0.74, 0.04, 0], color: '#3a2a20', rough: 0.8, metal: 0.6 }); }
    for (let z = -34; z <= 34; z += 0.72) k.block(2.35, 0.1, 0.25, { at: [x, 0.012, z], rot: [0, Math.sin(z * 9) * 0.02, 0], color: '#41352a', rough: 1, dim: 0.8 + 0.3 * Math.abs(Math.sin(z * 5)) });
  };

  CS.addPole = function (k, x, z, lean = 0) {
    const c = { color: '#3d342a', rough: 0.95 };
    k.place({ at: [x, 0, z], rot: [0, 0, lean] }, () => {
      k.can(0.13, 0.09, 7.4, { at: [0, 3.6, 0], seg: 7, ...c });
      for (const y of [6.3, 6.95]) { k.box(1.9, 0.1, 0.11, { at: [0, y, 0.08], bevel: 0.01, ...c }); for (const q of [-0.8, -0.3, 0.3, 0.8]) k.can(0.035, 0.03, 0.14, { at: [q, y + 0.12, 0.08], seg: 6, color: '#8b918a', rough: 0.25 }); }
    });
  };

  CS.addWire = function (k, a, b, sag, rad = 0.018) {
    const pts = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
    k.tube(pts, rad, { color: '#171817', rough: 0.9, seg: 3 });
  };
})();
