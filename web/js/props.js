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

  /* Old tractor tyres. They throw you up when you land on them. */
  MAKE.tyres = (k, o, r) => {
    [0.115, 0.31, 0.505].forEach((y, i) => {
      const x = (r() - 0.5) * 0.06, z = (r() - 0.5) * 0.06, w = 0.105, R = 0.585;
      k.place({ at: [x, y, z], rot: [0, r() * 6, 0] }, () => {
        k.loft([[-w, 0.33, 0.33], [-w * 0.92, 0.46, 0.46], [-w * 0.7, R - 0.02, R - 0.02], [-w * 0.4, R, R], [w * 0.4, R, R], [w * 0.7, R - 0.02, R - 0.02], [w * 0.92, 0.46, 0.46], [w, 0.33, 0.33]], { seg: 22, open: true, ...RUBBER, color: i === 1 ? '#1d1d1d' : '#232322' });
        for (let q = 0; q < 22; q++) { const a = (q / 22) * 6.283; k.block(0.075, 0.07, 0.035, { at: [Math.sin(a) * (R - 0.004), q % 2 ? 0.03 : -0.03, Math.cos(a) * (R - 0.004)], rot: [0, a, q % 2 ? 0.5 : -0.5], color: '#191919', rough: 0.95 }); }
        k.loft([[-w, 0.33, 0.33], [w, 0.33, 0.33]], { seg: 18, open: true, color: '#0b0b0b', rough: 1, scale: [-1, 1, 1] });
      });
    });
    /* A sheet of old conveyor belt on top: this is the springy part. */
    k.can(0.45, 0.45, 0.02, { at: [0, 0.607, 0], seg: 20, color: '#3a2f26', rough: 0.9 });
    k.loft([[0, 0.45, 0.45], [0.012, 0.44, 0.44]], { at: [0, 0.612, 0], seg: 20, open: true, color: '#b7922f', rough: 0.7 });
    for (const a of [0.4, 2.0, 3.5, 5.1]) k.can(0.022, 0.022, 0.016, { at: [Math.sin(a) * 0.36, 0.618, Math.cos(a) * 0.36], seg: 7, ...STEEL });
  };

  /* ---------- desert town ---------- */
  const MUD = ['#a97f52', '#b58a5a', '#a1774b', '#ad8250'], CLOTH = { red: ['#8e2f22', '#c7b48d'], blue: ['#2c5a68', '#c9bb98'] };
  /* Sun-dried plaster: darker and damp at the foot, bleached on top. */
  const plaster = (i, r, top = 3) => { const n = r() * 9; return { color: MUD[i % MUD.length], rough: 0.97, metal: 0, wear: 0, paint: (x, y, z) => ({ dim: 0.86 + 0.1 * Math.sin(x * 2.3 + n) * Math.sin(z * 1.9 + n) + 0.06 * Math.sin(y * 4 + n * 2) + Math.min(0, (y + top / 2 - 0.35) * 0.35) }) }; };
  /* Walls in sheets small enough for the shading to vary across them. */
  function wall(k, w, h, d, at, look) { const n = Math.max(1, Math.round(Math.max(w, d) / 0.9)), along = w >= d; for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (along ? w : d); k.block(along ? w / n : w, h, along ? d : d / n, { at: [at[0] + (along ? u : 0), at[1], at[2] + (along ? 0 : u)], ...look }); } }

  MAKE.house = (k, o, r) => {
    const look = o.look || 0, skin = plaster(look, r, 2.9), beam = { color: '#4a3626', rough: 0.95 }, DOOR = ['#3d6470', '#6d4a2c', '#4d6b4a', '#6f3a2a'][look % 4], W = 2.3, D = 1.9, H = 2.9;
    for (const s of [1, -1]) { wall(k, 0.1, H, D * 2, [s * (W - 0.05), H / 2, 0], skin); wall(k, W * 2, H, 0.1, [0, H / 2, s * (D - 0.05)], skin); }
    /* Flat roof with a worn rim, the beam ends sticking out below it. */
    k.box(W * 2, 0.08, D * 2, { at: [0, H - 0.04, 0], bevel: 0.03, color: '#9c7850', rough: 1 });
    for (const s of [1, -1]) { k.box(W * 2 + 0.05, 0.16, 0.12, { at: [0, H - 0.085, s * (D - 0.035)], bevel: 0.035, ...skin, dim: 1.1, paint: undefined }); k.box(0.12, 0.16, D * 2 + 0.05, { at: [s * (W - 0.035), H - 0.085, 0], bevel: 0.035, ...skin, dim: 1.1, paint: undefined }); }
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) k.can(0.06, 0.055, 0.26, { at: [-1.95 + i * 0.65, H - 0.4, s * (D + 0.06)], rot: [Math.PI / 2, 0, 0], seg: 7, ...beam, dim: 0.8 + r() * 0.4 });
    for (let i = 0; i < 3; i++) k.box(0.5 + r() * 0.5, 0.02, 0.4 + r() * 0.5, { at: [(r() - 0.5) * 2.6, H + 0.002, (r() - 0.5) * 2.2], rot: [0, r() * 3, 0], bevel: 0.004, color: i ? '#8c6a45' : '#7a5b3c', rough: 1 });
    /* Door in front, beside the step you climb. */
    const dx = 0.55;
    k.block(1.02, 2.08, 0.05, { at: [dx, 1.04, D + 0.002], color: '#20160f', rough: 1 });
    for (let i = 0; i < 5; i++) k.box(0.175, 1.94, 0.045, { at: [dx - 0.37 + i * 0.185, 0.98, D + 0.024], bevel: 0.006, color: DOOR, rough: 0.8, dim: 0.8 + r() * 0.4, wear: 0 });
    for (const y of [0.4, 1.6]) k.box(0.9, 0.09, 0.03, { at: [dx, y, D + 0.055], bevel: 0.006, ...beam });
    k.box(1.24, 0.16, 0.14, { at: [dx, 2.12, D + 0.02], bevel: 0.02, ...beam });
    for (const s of [1, -1]) k.box(0.11, 2.08, 0.1, { at: [dx + s * 0.55, 1.04, D + 0.01], bevel: 0.015, ...beam });
    k.can(0.025, 0.025, 0.05, { at: [dx + 0.34, 1.02, D + 0.07], rot: [Math.PI / 2, 0, 0], seg: 8, color: '#b98a3e', metal: 0.9, rough: 0.3 });
    /* Small windows with shutters, some hanging. */
    const hole = (x, z, turn, bad) => k.place({ at: [x, 1.7, z], rot: [0, turn, 0] }, () => {
      k.block(0.62, 0.72, 0.04, { color: '#0f0b08', rough: 1 });
      for (const q of [-0.36, 0.36]) k.box(0.08, 0.86, 0.09, { at: [q, 0, 0.02], bevel: 0.01, ...beam });
      for (const q of [-0.41, 0.41]) k.box(0.84, 0.08, 0.1, { at: [0, q, 0.02], bevel: 0.01, ...beam });
      for (let i = 0; i < 3; i++) k.can(0.012, 0.012, 0.76, { at: [-0.18 + i * 0.18, 0, 0.02], seg: 5, ...STEEL });
      k.box(0.34, 0.74, 0.03, { at: [-0.56, 0, 0.055], rot: [0, 0, bad ? 0.24 : 0], bevel: 0.006, color: DOOR, rough: 0.85, dim: 0.9 });
      if (!bad) k.box(0.34, 0.74, 0.03, { at: [0.56, 0, 0.055], bevel: 0.006, color: DOOR, rough: 0.85, dim: 1.05 });
    });
    hole(W + 0.003, 0.5, Math.PI / 2, look % 2);
    hole(-W - 0.003, -0.4, -Math.PI / 2, look % 3 === 1);
    hole(-0.9, -D - 0.003, Math.PI, look % 2 === 0);
    hole(1.1, -D - 0.003, Math.PI, look === 2);
    /* Bare bricks where the plaster fell off. */
    for (let i = 0; i < 12; i++) k.block(0.24, 0.09, 0.03, { at: [-1.98 + (i % 3) * 0.27 + (Math.floor(i / 3) % 2) * 0.13, 1.72 + Math.floor(i / 3) * 0.11, D + 0.002], color: '#8a5a3a', rough: 1, dim: 0.75 + r() * 0.45 });
    /* The mud oven: your step up to the roof. */
    const S = plaster(look + 1, r, 1.4);
    k.box(1.3, 1.4, 1.1, { at: [-1.55, 0.7, 2.45], bevel: 0.09, ...S, paint: undefined, dim: 1.02 });
    k.box(1.34, 0.1, 1.14, { at: [-1.55, 1.35, 2.45], bevel: 0.03, color: '#c29a66', rough: 0.98 });
    k.slab([[-0.27, 0], [0.27, 0], [0.27, 0.28], [0.17, 0.44], [0, 0.5], [-0.17, 0.44], [-0.27, 0.28]], 0.03, { at: [-1.55, 0.42, 2.995], bevel: 0.004, color: '#120c08', rough: 1 });
    for (let i = 0; i < 7; i++) { const a = -1.5 + (i / 6) * 3.0; k.block(0.13, 0.09, 0.05, { at: [-1.55 + Math.sin(a) * 0.34, 0.66 + Math.cos(a) * 0.32, 3.0], rot: [0, 0, -a + Math.PI / 2], color: '#7f4f34', rough: 1, dim: 0.8 + r() * 0.4 }); }
    /* Sand blown up against the walls. */
    for (const [x, z, a, b] of [[-2.2, -1.2, 0.35, 0.9], [1.4, -1.95, 1.2, 0.3], [2.3, -0.8, 0.3, 1]]) k.loft([[-0.05, a * 1.2, b * 1.2], [0.1, a * 0.85, b * 0.85], [0.19, a * 0.3, b * 0.35]], { at: [x, 0, z], seg: 12, color: '#b98d58', rough: 1 });
  };

  /* What is left of a wall, stepped like a staircase. Runs along z. */
  MAKE.adobe = (k, o, r) => {
    const parts = CS.PROPS.adobe.boxes;
    parts.forEach(([x, z, w, d, h], i) => {
      const rows = Math.round(h / 0.19), y0 = h / rows;
      k.block(w - 0.06, h - 0.02, d, { at: [x, h / 2 - 0.01, z], color: '#8c6540', rough: 1 });
      for (let y = 0; y < rows; y++) {
        const n = Math.max(2, Math.round(d / 0.42)), step = d / n;
        for (let j = 0; j < n; j++) { const bare = (y * 5 + j * 3 + i * 7) % 4 === 0 || y > rows - 3; k.box(bare ? w - 0.02 : w, y0 - (bare ? 0.018 : 0.004), step - (bare ? 0.018 : 0.004), { at: [x + (r() - 0.5) * 0.012, (y + 0.5) * y0, z - d / 2 + (j + 0.5) * step], bevel: bare ? 0.012 : 0.004, color: bare ? '#96653f' : MUD[i % 4], rough: 1, dim: (bare ? 0.75 : 0.92) + r() * 0.2 }); }
      }
    });
    for (let i = 0; i < 12; i++) k.block(0.1 + r() * 0.2, 0.09, 0.09 + r() * 0.12, { at: [(r() < 0.5 ? 1 : -1) * (0.36 + r() * 0.5), 0.03, (r() - 0.5) * 5], rot: [r() * 0.5, r() * 6, r() * 0.5], color: '#8f6340', rough: 1, dim: 0.75 + r() * 0.4 });
  };

  MAKE.well = (k, o, r) => {
    /* A ring of rough stones around dark water. */
    for (let y = 0; y < 3; y++) for (let i = 0; i < 13; i++) { const a = ((i + (y % 2) * 0.5) / 13) * 6.283; k.box(0.44, 0.25, 0.27, { at: [Math.sin(a) * 0.81, 0.13 + y * 0.245, Math.cos(a) * 0.81], rot: [0, a, 0], bevel: 0.045, color: ['#93795a', '#a38763', '#85694c'][(i + y) % 3], rough: 1, dim: 0.75 + r() * 0.4 }); }
    k.loft([[0.72, 0.95, 0.95], [0.82, 0.95, 0.95]], { seg: 22, open: true, color: '#a98c66', rough: 0.95 });
    k.can(0.95, 0.95, 0.02, { at: [0, 0.808, 0], seg: 22, color: '#5c4630', rough: 1 });
    /* Planks laid across, so you can stand on it. */
    for (let i = 0; i < 7; i++) { const x = -0.72 + i * 0.24, l = 2 * Math.sqrt(0.9 - x * x); k.box(0.21, 0.035, l, { at: [x, 0.812, (r() - 0.5) * 0.05], bevel: 0.008, color: WOOD[i % 5], rough: 0.95, dim: 0.8 + r() * 0.35 }); }
    k.can(0.16, 0.19, 0.26, { at: [0.62, 0.13, 1.1], seg: 12, ...STEEL });
  };

  /* A market table. Its cloth roof hangs high enough to stand under. */
  MAKE.stall = (k, o, r) => {
    const [a, b] = CLOTH[o.color] || CLOTH.red, wood = (i) => ({ color: WOOD[i % 5], rough: 0.95, dim: 0.8 + r() * 0.35 }), W = 1.15, D = 0.475;
    for (let i = 0; i < 5; i++) k.box(W * 2, 0.05, 0.18, { at: [0, 0.925, -0.38 + i * 0.19], bevel: 0.008, ...wood(i) });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) k.box(W * 2 - 0.02, 0.19, 0.03, { at: [0, 0.16 + i * 0.21, s * (D - 0.02)], bevel: 0.006, ...wood(i + 1) }); for (let i = 0; i < 4; i++) k.box(0.03, 0.19, D * 2 - 0.04, { at: [s * (W - 0.02), 0.16 + i * 0.21, 0], bevel: 0.006, ...wood(i + 2) }); }
    for (const x of [1, -1]) for (const z of [1, -1]) k.can(0.034, 0.028, 3.25, { at: [x * (W - 0.05), 1.6, z * (D - 0.05)], rot: [0, 0, x * 0.012], seg: 6, color: '#54402c', rough: 0.95 });
    /* Striped cloth with a scalloped edge, sagging between the poles. */
    const n = 10, m = 5, p = [], t = [], X = W + 0.22, Z = D + 0.3;
    for (let i = 0; i < n; i++) for (const side of [0, 1]) {
      const base = p.length / 3, x0 = -X + (i / n) * 2 * X, x1 = x0 + (2 * X) / n;
      for (let j = 0; j <= m; j++) for (const x of [x0, x1]) { const v = j / m, z = -Z + v * 2 * Z; p.push(x, 3.34 - v * 0.24 - Math.sin(v * Math.PI) * 0.07 * (1 - (x / X) ** 2) - (side ? 0.006 : 0), z); }
      for (const [y, q] of [[-0.11, 0.5]]) p.push((x0 + x1) / 2, 3.1 + y * 1.7, Z + 0.02 + q * 0.02);
      const T = []; for (let j = 0; j < m; j++) { const c = base + j * 2; T.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); }
      const e = base + m * 2; T.push(e, base + m * 2 + 2, e + 1);
      for (let q = 0; q < T.length; q += 3) t.push(...(side ? [T[q], T[q + 2], T[q + 1]] : [T[q], T[q + 1], T[q + 2]]));
    }
    const per = (m + 1) * 2 + 1;
    k.raw(p, null, t, { rough: 0.95, paint: (x, y, z, nx, ny, nz, q) => ({ color: Math.floor(q / per / 2) % 2 ? b : a, dim: 0.8 + 0.2 * Math.sin(x * 7 + z * 3) }) });
    /* Clay pots under the table edge and a few on the ground beside it. */
    for (const [x, z, s] of [[W + 0.3, 0.2, 1], [W + 0.42, -0.24, 0.7], [-W - 0.26, -0.1, 0.85]]) k.loft([[0, 0.07, 0.07], [0.08, 0.14, 0.14], [0.2, 0.16, 0.16], [0.3, 0.09, 0.09], [0.34, 0.08, 0.08], [0.37, 0.1, 0.1]], { at: [x, 0, z], scale: s, seg: 12, color: '#8f4b2b', rough: 0.8, dim: 0.9 + r() * 0.2 });
  };

  MAKE.sandbags = (k, o, r) => {
    const LOOK = ['#9a8560', '#8c7752', '#a48f69'];
    for (let y = 0; y < 5; y++) {
      const wide = 0.75, n = y % 2 ? 4 : 5, step = 2.6 / n, h = 0.168;
      for (let j = 0; j < n; j++) for (const s of [1, -1]) k.ball([wide / 4 + 0.012, 0.105, step / 2 + 0.02], { at: [s * wide * 0.245, y * h + 0.084, -1.3 + (j + 0.5) * step], rot: [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.08], square: 3.2, seg: 12, rows: 6, color: LOOK[(j + y) % 3], rough: 1, dim: 0.72 + r() * 0.35 });
    }
    k.block(0.6, 0.76, 2.46, { at: [0, 0.4, 0], color: '#4d3f2a', rough: 1 });
  };

  /* Two big cut stones, one on the other: stairs for jumpers. */
  MAKE.blocks = (k, o, r) => {
    const wet = o.color === 'moss', stone = { color: wet ? '#71746a' : '#a78c67', rough: 0.98 }, cut = wet ? '#4b5046' : '#7a6346';
    k.box(1.7, 0.62, 1.7, { at: [0, 0.31, 0], bevel: 0.06, ...stone, dim: 0.92 });
    k.box(1.1, 0.55, 1.1, { at: [-0.22, 0.895, 0.2], bevel: 0.055, ...stone, dim: 1.04 });
    /* Old carvings around the lower one. */
    for (let side = 0; side < 4; side++) k.place({ rot: [0, (side * Math.PI) / 2, 0] }, () => {
      for (const y of [0.13, 0.49]) k.box(1.5, 0.025, 0.012, { at: [0, y, 0.85], bevel: 0.003, color: cut, rough: 1 });
      for (let i = 0; i < 7; i++) { const x = -0.6 + i * 0.2, a = (i * 3 + side) % 4; if (a === 0) k.can(0.05, 0.05, 0.012, { at: [x, 0.31, 0.85], rot: [Math.PI / 2, 0, 0], seg: 10, color: cut, rough: 1 }); else if (a === 1) k.box(0.03, 0.2, 0.012, { at: [x, 0.31, 0.85], bevel: 0.003, color: cut, rough: 1 }); else if (a === 2) k.slab([[-0.07, -0.08], [0.07, -0.08], [0, 0.09]], 0.012, { at: [x, 0.31, 0.85], bevel: 0.003, color: cut, rough: 1 }); else for (const q of [-0.05, 0.05]) k.box(0.12, 0.028, 0.012, { at: [x, 0.31 + q, 0.85], bevel: 0.003, color: cut, rough: 1 }); }
    });
    if (wet) for (const [x, y, z, a, q] of [[0.5, 0.625, -0.45, 0.3, 0.24], [0.55, 0.625, 0.4, 0.22, 0.4], [-0.2, 1.175, 0.3, 0.42, 0.3], [-0.45, 1.175, 0.0, 0.25, 0.3], [-0.3, 0.625, -0.62, 0.4, 0.16]]) k.loft([[-0.02, a, q], [0.02, a * 0.7, q * 0.7]], { at: [x, y, z], seg: 10, color: '#4d6b33', rough: 1, dim: 0.8 + r() * 0.4 });
    for (let i = 0; i < 6; i++) k.block(0.09 + r() * 0.14, 0.08, 0.1 + r() * 0.1, { at: [(r() - 0.5) * 2.3, 0.03, (r() < 0.5 ? 1 : -1) * (0.95 + r() * 0.2)], rot: [r(), r() * 6, r()], ...stone, dim: 0.8 });
  };

  MAKE.pillar = (k, o, r) => {
    const stone = { color: o.color === 'moss' ? '#777a6c' : '#b29872', rough: 0.95 }, tall = 3.3, n = 6;
    k.box(1.02, 0.2, 1.02, { at: [0, 0.1, 0], bevel: 0.03, ...stone, dim: 0.85 });
    for (let i = 0; i < n; i++) { const h = (tall - 0.2) / n, a = 0.42 - i * 0.006, b = 0.42 - (i + 1) * 0.006; k.loft([[0, a * 0.97, a * 0.97], [0.03, a, a], [h - 0.03, b, b], [h, b * 0.97, b * 0.97]], { at: [(r() - 0.5) * 0.02, 0.2 + i * h, (r() - 0.5) * 0.02], rot: [0, r() * 6, 0], seg: 16, crisp: true, ...stone, dim: 0.84 + r() * 0.24 }); }
    if ((o.look || 0) % 2) { k.loft([[0, 0.36, 0.36], [0.14, 0.5, 0.5], [0.22, 0.52, 0.52]], { at: [0, tall, 0], seg: 16, ...stone }); k.box(1.08, 0.16, 1.08, { at: [0, tall + 0.29, 0], bevel: 0.02, ...stone, dim: 0.95 }); } else k.loft([[0, 0.38, 0.38], [0.2, 0.3, 0.26, 0.06, 0], [0.42, 0.1, 0.12, 0.16, -0.05]], { at: [0, tall, 0], seg: 9, flat: true, ...stone, dim: 0.95 });
    for (let i = 0; i < 5; i++) k.block(0.1 + r() * 0.16, 0.1, 0.1 + r() * 0.14, { at: [(r() - 0.5) * 1.7, 0.03, (r() < 0.5 ? 1 : -1) * (0.62 + r() * 0.3)], rot: [r(), r() * 6, r()], ...stone, dim: 0.75 + r() * 0.3 });
  };

  /* A tall cactus with ribs and arms that turn up. */
  MAKE.cactus = (k, o, r) => {
    const seg = o.far ? 7 : 16, stem = (pts, rad) => k.tube(pts, rad, { seg, rough: 0.85, color: '#4f6b3a', paint: (x, y, z, nx, ny, nz, q) => ({ dim: (q % 2 ? 0.62 : 1.12) * (0.85 + 0.15 * Math.sin(y * 3)) }) });
    const tall = 2.5 + r() * 0.5;
    stem([[0, -0.1, 0], [0, 0.5, 0], [0, 1.4, 0], [0, tall - 0.16, 0], [0, tall, 0], [0, tall + 0.05, 0]], [0.17, 0.2, 0.2, 0.185, 0.12, 0.02]);
    for (let i = 0; i < 2 + ((o.look || 0) % 2); i++) { const a = i * 2.4 + (o.look || 0), y = 0.95 + i * 0.32, s = Math.sin(a), c = Math.cos(a), h = 0.65 + r() * 0.5; stem([[s * 0.1, y, c * 0.1], [s * 0.34, y + 0.02, c * 0.34], [s * 0.47, y + 0.16, c * 0.47], [s * 0.5, y + h * 0.6, c * 0.5], [s * 0.5, y + h, c * 0.5], [s * 0.5, y + h + 0.04, c * 0.5]], [0.1, 0.105, 0.115, 0.115, 0.07, 0.01]); }
    if (!o.far) for (let i = 0; i < 4; i++) k.ball(0.045, { at: [Math.sin(i * 1.6) * 0.09, tall + 0.03, Math.cos(i * 1.6) * 0.09], seg: 6, rows: 4, color: '#a8335a', rough: 0.7 });
  };

  /* A date palm. The leaves start well above your head. */
  MAKE.palm = (k, o, r) => {
    const far = o.far, tall = 4.3 + r() * 1.1, a0 = r() * 6, bx = Math.sin(a0) * 0.55, bz = Math.cos(a0) * 0.55, at = (u) => [bx * Math.pow(Math.max(0, u - 0.5) * 2, 1.6), -0.1 + tall * u, bz * Math.pow(Math.max(0, u - 0.5) * 2, 1.6)];
    const n = far ? 5 : 12, pts = [], rad = [];
    for (let i = 0; i <= n; i++) { const u = i / n; pts.push(at(u)); rad.push((0.2 - 0.07 * u) * (i % 2 && !far ? 1.12 : 0.94)); }
    k.tube(pts, rad, { seg: far ? 5 : 9, color: '#6d5338', rough: 1, paint: (x, y, z, nx, ny, nz, q) => ({ dim: 0.7 + 0.45 * ((Math.floor(q / 9) * 7) % 3) / 3 }) });
    const [tx, ty, tz] = at(1), leaves = far ? 8 : 15;
    for (let i = 0; i < leaves; i++) {
      const a = (i / leaves) * 6.283 * 2.4 + r() * 0.3, up = 0.75 - (i / leaves) * 1.0, len = 1.9 + r() * 0.7, s = Math.sin(a), c = Math.cos(a), m = far ? 4 : 8, p = [], t = [];
      /* Each leaf is a bent spine with a comb of blades hanging off both sides. */
      const spine = (u) => { const out = len * u * (0.92 - 0.12 * u); return [tx + s * out, ty + up * len * u * 0.8 - u * u * len * 0.72, tz + c * out]; };
      for (let j = 0; j < m; j++) for (const q of [1, -1]) {
        const u0 = 0.06 + (j / m) * 0.92, u1 = u0 + 0.7 / m, P = spine(u0), Q = spine(u1), w = 0.52 * Math.sin(Math.min(1, u0 + 0.22) * Math.PI * 0.82) + 0.08, end = spine(Math.min(1.08, u0 + 0.22)), b = p.length / 3;
        p.push(...P, ...Q, end[0] + c * q * w, end[1] - w * 0.55, end[2] - s * q * w);
        t.push(b, b + 1, b + 2, b, b + 2, b + 1);
      }
      k.flat(p, t, { color: i % 4 === 3 ? '#8a7a3e' : ['#5c6e33', '#4e612c', '#66763a'][i % 3], rough: 0.9, dim: 0.75 + r() * 0.4 });
    }
    if (!far) for (let i = 0; i < 9; i++) { const a = i * 0.7; k.ball(0.055, { at: [tx + Math.sin(a) * 0.2, ty - 0.22 - (i % 3) * 0.08, tz + Math.cos(a) * 0.2], seg: 6, rows: 4, color: '#7d431d', rough: 0.6 }); }
  };

  /* For the places in places.js. */
  CS.yard = { MAKE, wheel, PAINT, STEEL, GLASS };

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

  /* A flat-topped rock mountain in bands of colour. */
  CS.addMesa = function (k, x, z, wide, tall, r) {
    const BAND = ['#8a4f30', '#a8683d', '#93573a', '#b87a4a', '#9c5f3c'], seg = 22, rough = Array.from({ length: seg }, () => 0.8 + r() * 0.4), rows = 9, p = [], t = [], deep = 0.7 + r() * 0.3;
    for (let j = 0; j <= rows; j++) { const u = j / rows, R = wide * (u < 0.35 ? 1.55 - u * 1.35 : 1.08 - (u - 0.35) * 0.16) * (j % 2 ? 1 : 0.96); for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.283; p.push(Math.sin(a) * R * rough[i], u * tall - 0.6, Math.cos(a) * R * rough[(i + (u > 0.35 ? 0 : 3)) % seg] * deep); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
    const top = p.length / 3; p.push(0, tall - 0.6, 0);
    for (let i = 0; i < seg; i++) t.push(top, rows * seg + i, rows * seg + ((i + 1) % seg));
    k.flat(p, t, { at: [x, 0, z], rough: 1, paint: (px, y) => ({ color: BAND[Math.floor(((y + 0.6) / tall) * 11 + Math.sin(px * 0.3) * 0.4 + 5) % 5], dim: 0.8 + 0.2 * Math.sin(px * 1.7) }) });
  };
  /* The town tower, seen from everywhere. */
  CS.addTower = function (k, x, z, r) {
    const mud = { color: '#a97f52', rough: 0.98 };
    k.place({ at: [x, 0, z], rot: [0, 0.4, 0] }, () => {
      for (let i = 0; i < 6; i++) { const w = 3.4 - i * 0.24; k.box(w, 2.1, w, { at: [0, 1 + i * 2, 0], taper: [0.94, 0.94], bevel: 0.08, ...mud, dim: 0.85 + r() * 0.2 }); for (let s = 0; s < 4; s++) k.place({ rot: [0, (s * Math.PI) / 2, 0] }, () => { for (const q of [-0.7, 0, 0.7]) k.can(0.06, 0.06, 0.5, { at: [q, 1.7 + i * 2, w / 2 + 0.05], rot: [Math.PI / 2, 0, 0], seg: 5, color: '#4a3626' }); if (i % 2) k.block(0.4, 0.8, 0.06, { at: [0, 1 + i * 2, w / 2 - 0.02], color: '#120c08' }); }); }
      k.box(2.7, 0.3, 2.7, { at: [0, 12.2, 0], bevel: 0.05, ...mud });
      for (const a of [1, -1]) for (const b of [1, -1]) { k.box(0.32, 1.7, 0.32, { at: [a * 0.95, 13.1, b * 0.95], bevel: 0.04, ...mud }); k.loft([[0, 0.2, 0.2], [0.5, 0.02, 0.02]], { at: [a * 1.1, 12.35, b * 1.1], seg: 6, ...mud }); }
      k.loft([[13.9, 1.35, 1.35], [14.1, 1.42, 1.42], [14.7, 1.25, 1.25], [15.3, 0.75, 0.75], [15.7, 0.08, 0.08]], { seg: 16, color: '#4f7a78', rough: 0.45, metal: 0.2 });
      k.can(0.03, 0.02, 1.1, { at: [0, 16.1, 0], seg: 6, color: '#b98a3e', metal: 0.9, rough: 0.3 });
    });
  };

  CS.addWire = function (k, a, b, sag, rad = 0.018) {
    const pts = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
    k.tube(pts, rad, { color: '#171817', rough: 0.9, seg: 3 });
  };
})();
