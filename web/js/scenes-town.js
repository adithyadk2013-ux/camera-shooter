/* Camera Shooter - how the ghost town looks, and the bus with everybody on it: the road through the town, shops nobody opens any
   more, bus stops with people who wait, the wreck, and the gate at the end. The rules are in bus.js. See scenes.js too.        */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS, { MAKE, light, sides, turned, C, wheel, GLASS } = CS.yard, B = CS.BUS, { shape, STEEL, DARK, WARN } = CS.SCENES;
  const LONG = B.long, TAU = Math.PI * 2, OUT = [-1, 1, 1, -1];

  /* ================= things in the town ================= */

  const SHOPS = [
    { brick: '#8a4b3a', trim: '#d8c9a4', cloth: ['#a83a2c', '#e8dcc0'], name: 'BAKERY' }, { brick: '#6f7f86', trim: '#e6e2d6', cloth: ['#2f6a7a', '#e8dcc0'], name: 'BOOKS' },
    { brick: '#b09a72', trim: '#5a3b28', cloth: ['#4a6a3a', '#e8dcc0'], name: 'MARKET' }, { brick: '#7a6a78', trim: '#d8d2c4', cloth: ['#7a4a86', '#e8dcc0'], name: 'TOYS' },
  ];
  const words = {};
  /* A word in light letters, to put on a wall. */
  function board(text, w, h, back, ink) {
    const key = [text, back, ink].join(), tex = words[key] || (words[key] = CS.drawTexture(512, Math.round((512 * h) / w), (g, x, y) => {
      g.fillStyle = back; g.fillRect(0, 0, x, y); g.strokeStyle = ink; g.lineWidth = 5; g.globalAlpha = 0.5; g.strokeRect(9, 9, x - 18, y - 18); g.globalAlpha = 1;
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = y * 0.68; g.font = `800 ${size}px Archivo, Arial, sans-serif`; size *= Math.min(1, (x * 0.86) / g.measureText(text).width); g.font = `800 ${size}px Archivo, Arial, sans-serif`; g.fillText(text, x / 2, y * 0.54);
      const r = CS.random(text.length * 7); for (let i = 0; i < 46; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,38,22,.4)' : back; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(r() * x, r() * y, 2 + r() * 15, 1 + r() * 6, r() * 3, 0, 7); g.fill(); }
    }));
    return new T.Mesh(new T.PlaneGeometry(w, h), CS.fogged(new T.MeshLambertMaterial({ map: tex })));
  }

  Object.assign(MAKE, {
    /* 4.6 wide, 3.8 deep, with a flat roof and a box next to the door. The front looks along +z. */
    home(k, o, r) {
      const Z = SHOPS[(o.look || 0) % 4], wall = { color: Z.brick, rough: 0.95 }, trim = { color: Z.trim, rough: 0.8, wear: 0.3 }, dark = { color: '#17181a', rough: 0.5 }, wood = ['#7a5f42', '#6a5036', '#8a6d4c'];
      k.box(4.5, 2.7, 3.7, { at: [0, 1.4, 0], bevel: 0.03, ...wall }); k.box(4.62, 0.3, 3.82, { at: [0, 0.15, 0], bevel: 0.03, ...wall, dim: 0.6 });
      /* Rows of bricks here and there, where the plaster came off. */
      for (let i = 0; i < 26; i++) { const s = Math.floor(r() * 4), u = (r() - 0.5) * (s % 2 ? 3.3 : 4.0), y = 0.5 + Math.floor(r() * 18) * 0.11, m = { bevel: 0.008, color: Z.brick, rough: 0.95, dim: 0.7 + r() * 0.5 }; if (s % 2) k.box(0.03, 0.09, 0.3, { at: [(s === 1 ? 1 : -1) * 2.255, y, u], ...m }); else k.box(0.3, 0.09, 0.03, { at: [u, y, (s ? -1 : 1) * 1.855], ...m }); }
      /* A roof you can walk on, with a low edge. */
      k.box(4.6, 0.1, 3.8, { at: [0, 2.83, 0], bevel: 0.02, color: '#3c3d3c', rough: 0.95 }); for (const s of [1, -1]) { k.box(4.7, 0.2, 0.16, { at: [0, 2.82, s * 1.86], bevel: 0.03, ...trim }); k.box(0.16, 0.2, 3.7, { at: [s * 2.28, 2.82, 0], bevel: 0.03, ...trim }); }
      k.box(0.62, 0.06, 0.62, { at: [1.3, 2.9, -0.9], bevel: 0.02, ...STEEL });
      /* The front: a shop window, a door with boards, and an awning. */
      k.box(2.2, 1.35, 0.05, { at: [0.95, 1.32, 1.86], bevel: 0.01, ...dark }); k.block(2.05, 1.2, 0.02, { at: [0.95, 1.32, 1.89], ...GLASS }); for (const x of [-0.16, 0.95, 2.06]) k.box(0.09, 1.45, 0.08, { at: [x, 1.32, 1.89], bevel: 0.015, ...trim }); for (const y of [0.62, 2.02]) k.box(2.35, 0.1, 0.12, { at: [0.95, y, 1.89], bevel: 0.02, ...trim });
      if (r() < 0.75) for (let i = 0; i < 3; i++) k.box(2.3, 0.17, 0.035, { at: [0.95, 0.95 + i * 0.4 + r() * 0.06, 1.95], rot: [0, 0, (r() - 0.5) * 0.24], bevel: 0.008, color: wood[i], rough: 0.95 });
      k.box(0.95, 2.02, 0.06, { at: [-0.8, 1.12, 1.86], bevel: 0.015, color: '#3b2f28', rough: 0.8 }); for (const x of [-1.32, -0.28]) k.box(0.1, 2.12, 0.1, { at: [x, 1.14, 1.88], bevel: 0.015, ...trim });
      for (let i = 0; i < 2; i++) k.box(1.2, 0.17, 0.04, { at: [-0.8, 0.95 + i * 0.62, 1.93], rot: [0, 0, i ? -0.22 : 0.16], bevel: 0.008, color: wood[i], rough: 0.95 });
      for (let i = 0; i < 12; i++) k.flat([-1.36 + i * 0.3, 2.42, 1.87, -1.06 + i * 0.3, 2.42, 1.87, -1.06 + i * 0.3, 2.16, 2.5, -1.36 + i * 0.3, 2.16, 2.5], [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3], { color: Z.cloth[i % 2], rough: 0.95, dim: 0.85 + r() * 0.2 });
      /* Windows on the other sides, dark or with a last light in them. */
      for (const s of [1, -1]) for (const z of [-0.9, 0.7]) { const lit = r() < 0.18; k.box(0.05, 0.95, 0.85, { at: [s * 2.25, 1.62, z], bevel: 0.01, ...(lit ? { color: '#ffce7a', glow: 1.2 } : dark) }); k.box(0.07, 0.07, 1.0, { at: [s * 2.27, 1.1, z], bevel: 0.012, ...trim }); k.box(0.06, 0.95, 0.05, { at: [s * 2.27, 1.62, z], bevel: 0.01, ...trim }); }
      k.box(1.0, 0.95, 0.05, { at: [0.6, 1.62, -1.86], bevel: 0.01, ...dark }); k.can(0.045, 0.045, 2.7, { at: [2.1, 1.4, 1.92], seg: 8, ...STEEL });
      /* The box: an old ice chest. */
      k.box(1.26, 1.26, 1.06, { at: [-1.55, 0.7, 2.45], bevel: 0.05, color: '#c9d2d4', rough: 0.45, wear: 0.5 }); k.box(1.3, 0.12, 1.1, { at: [-1.55, 1.35, 2.45], bevel: 0.03, color: '#3f6f8c', rough: 0.45, wear: 0.4 }); k.box(1.0, 0.36, 0.02, { at: [-1.55, 0.85, 2.985], bevel: 0.004, color: '#3f6f8c', rough: 0.5 }); k.box(0.36, 0.05, 0.05, { at: [-1.55, 1.18, 3.0], bevel: 0.015, ...STEEL });
    },
    /* A roof, a bench and three sheets of glass. The open side looks along +z. */
    busstop(k) {
      const frame = { color: '#3d5560', rough: 0.45, metal: 0.6, wear: 0.4 };
      for (const x of [-1.55, 1.55]) for (const z of [-0.7, 0.55]) k.box(0.08, 2.35, 0.08, { at: [x, 1.18, z], bevel: 0.015, ...frame });
      k.box(3.4, 0.09, 1.7, { at: [0, 2.38, -0.1], bevel: 0.03, ...frame }); k.box(3.42, 0.2, 0.07, { at: [0, 2.35, 0.74], bevel: 0.015, color: '#e0b13a', rough: 0.5 }); k.box(2.6, 0.03, 0.1, { at: [0, 2.32, 0], bevel: 0.008, ...light('#fff2d0', 2.2) });
      for (const x of [-1.03, 0, 1.03]) k.block(0.96, 1.7, 0.02, { at: [x, 1.25, -0.7], color: '#9fc4cc', rough: 0.05, metal: 0.4, dim: 0.5 }); for (const y of [0.36, 2.12]) k.box(3.1, 0.06, 0.06, { at: [0, y, -0.7], bevel: 0.012, ...frame });
      for (let i = 0; i < 3; i++) k.box(2.2, 0.04, 0.12, { at: [-0.3, 0.48, -0.5 + i * 0.14], bevel: 0.012, color: '#8a6138', rough: 0.9 }); for (const x of [-1.2, 0.6]) k.box(0.06, 0.46, 0.4, { at: [x, 0.23, -0.36], bevel: 0.012, ...frame });
      /* A sign on a pole. */
      k.can(0.035, 0.035, 2.9, { at: [1.95, 1.45, 0.7], seg: 8, ...STEEL }); k.can(0.3, 0.3, 0.05, { at: [1.95, 2.75, 0.7], rot: [Math.PI / 2, 0, 0], seg: 24, color: '#2f63a3', rough: 0.4 }); for (const s of [1, -1]) { k.box(0.3, 0.17, 0.012, { at: [1.95, 2.78, 0.7 + s * 0.03], bevel: 0.03, color: '#ffffff', rough: 0.4, glow: 0.3 }); for (const x of [-0.08, 0.08]) k.can(0.03, 0.03, 0.02, { at: [1.95 + x, 2.67, 0.7 + s * 0.03], rot: [Math.PI / 2, 0, 0], seg: 8, color: '#ffffff' }); }
    },
    /* Two cars and what fell on them, right across the road. */
    wreck(k, o, r) {
      const burnt = { color: '#3a2e29', rough: 0.95, metal: 0.4, wear: 0.9 }, rust = { color: '#7d3a24', rough: 0.9, metal: 0.4, wear: 0.9 };
      for (const [x, turn, c, tip] of [[-1.35, 1.35, rust, 0.06], [1.4, 1.75, burnt, -0.1]]) k.place({ at: [x, 0, 0], rot: [tip, turn, tip] }, () => {
        k.box(1.7, 0.55, 2.3, { at: [0, 0.55, 0], bevel: 0.12, ...c }); k.box(1.45, 0.5, 1.2, { at: [0, 1.02, -0.1], bevel: 0.16, ...c, dim: 0.8 }); k.box(1.46, 0.3, 0.9, { at: [0, 1.06, -0.1], bevel: 0.04, color: '#0d0e0f', rough: 0.4 });
        for (const s of [1, -1]) for (const z of [0.72, -0.72]) k.can(0.3, 0.3, 0.2, { at: [s * 0.78, 0.3, z], rot: [0, 0, Math.PI / 2], seg: 12, color: '#191919', rough: 0.95 });
      });
      k.box(5.3, 0.22, 0.3, { at: [0, 1.52, 0.25], rot: [0, 0.12, 0.05], bevel: 0.03, ...STEEL, wear: 0.8 }); k.box(4.4, 0.2, 0.28, { at: [0.2, 1.36, -0.4], rot: [0, -0.2, -0.07], bevel: 0.03, color: '#6a5036', rough: 0.95 });
      for (let i = 0; i < 9; i++) k.box(0.3 + r() * 0.4, 0.2 + r() * 0.2, 0.3 + r() * 0.3, { at: [-2.4 + i * 0.6, 0.14, (r() - 0.5) * 1.5], rot: [r(), r() * 3, r()], bevel: 0.03, color: ['#8a8781', '#6a6762', '#7a4334'][i % 3], rough: 0.95 });
      for (const x of [-2.2, 0, 2.2]) for (let i = 0; i < 3; i++) k.slab([[-0.14, -0.08], [0.02, -0.08], [0.14, 0.08], [-0.02, 0.08]], 0.02, { at: [x + (i - 1) * 0.3, 1.52, 0.42], rot: [0, 0.12, 0.05], ...WARN });
    },
    /* Two towers with a bridge over the road. The town is on the -z side. */
    towngate(k) {
      const conc = { color: '#8d8f8a', rough: 0.95 };
      for (const s of [1, -1]) {
        k.box(1.0, 4.5, 1.0, { at: [s * 3.6, 2.25, 0], bevel: 0.06, ...conc }); k.box(1.2, 0.3, 1.2, { at: [s * 3.6, 0.15, 0], bevel: 0.04, ...conc, dim: 0.7 }); k.box(1.5, 0.9, 1.5, { at: [s * 3.6, 5.1, 0], bevel: 0.06, ...DARK }); k.box(1.56, 0.34, 1.56, { at: [s * 3.6, 5.1, 0], bevel: 0.03, color: '#0f1518', rough: 0.1, metal: 0.5 }); k.box(1.8, 0.12, 1.8, { at: [s * 3.6, 5.6, 0], bevel: 0.03, ...STEEL });
        for (let i = 0; i < 6; i++) k.slab([[-0.5, -0.12], [-0.1, -0.12], [0.5, 0.12], [0.1, 0.12]], 0.02, { at: [s * 3.6, 0.55 + i * 0.44, -0.51], ...WARN }); k.box(0.34, 0.24, 0.2, { at: [s * 2.9, 5.72, -0.6], rot: [0.4, 0, 0], bevel: 0.03, ...light('#fff3d6', 2.4) });
        /* The wings of the gate, pushed open and bent. */
        k.place({ at: [s * 3.08, 0, 0.3], rot: [0, s * 1.2, 0] }, () => { for (const y of [0.25, 1.5, 2.75]) k.box(2.7, 0.1, 0.1, { at: [-s * 1.35, y, 0], bevel: 0.02, ...STEEL, wear: 0.7 }); for (let i = 0; i < 10; i++) k.box(0.05, 2.6, 0.05, { at: [-s * (0.1 + i * 0.28), 1.5, 0], rot: [0, 0, i > 6 ? s * 0.06 * (i - 6) : 0], bevel: 0.012, ...STEEL, wear: 0.7 }); });
      }
      for (const y of [4.75, 5.45]) k.box(7.0, 0.12, 0.12, { at: [0, y, -0.3], bevel: 0.02, ...STEEL }); for (let i = 0; i < 9; i++) k.tube([[-3.2 + i * 0.72, 4.75, -0.3], [-2.84 + i * 0.72, 5.45, -0.3], [-2.48 + i * 0.72, 4.75, -0.3]].slice(0, i === 8 ? 2 : 3), 0.035, { seg: 5, ...STEEL });
    },
    /* A yellow bus with iron over its windows. The front looks along +z, and the roof is flat. */
    bus4(k) {
      const skin = { color: '#e0a526', rough: 0.45, metal: 0.2, wear: 0.42 }, black = { color: '#1c1c1a', rough: 0.7, metal: 0.3, wear: 0.3 }, iron = { color: '#6b7277', rough: 0.45, metal: 0.8, wear: 0.6 };
      /* Low walls, posts and the roof, so that you can look inside. */
      for (const s of [1, -1]) { k.box(0.09, 0.86, 6.44, { at: [s * 1.14, 0.98, -0.35], bevel: 0.03, ...skin }); for (const y of [0.7, 1.02, 1.36]) k.box(0.04, 0.055, 6.4, { at: [s * 1.2, y, -0.35], bevel: 0.01, ...black }); for (let i = 0; i <= 7; i++) k.box(0.07, 0.86, i % 7 ? 0.09 : 0.2, { at: [s * 1.13, 1.82, -3.5 + i * 0.9], bevel: 0.012, ...skin });
        for (const y of [1.62, 1.86, 2.1]) k.tube([[s * 1.2, y, -3.4], [s * 1.2, y, 2.7]], 0.018, { seg: 5, ...iron }); k.box(0.05, 0.5, 1.1, { at: [s * 1.21, 0.98, -2.2], bevel: 0.01, ...iron }); k.box(0.05, 0.44, 0.9, { at: [s * 1.21, 1.0, 1.0], rot: [s * 0.05, 0, 0], bevel: 0.01, ...iron }); }
      k.box(2.3, 0.14, 6.44, { at: [0, 0.52, -0.35], bevel: 0.03, ...black }); k.box(2.36, 0.12, 6.5, { at: [0, 2.38, -0.35], bevel: 0.05, ...skin }); k.box(2.2, 0.1, 6.3, { at: [0, 2.48, -0.35], bevel: 0.04, color: '#cfc6ae', rough: 0.7, wear: 0.3 });
      for (let i = 0; i < 5; i++) k.box(2.1, 0.02, 0.06, { at: [0, 2.54, -3 + i * 1.32], bevel: 0.006, ...black }); for (const s of [1, -1]) k.box(0.05, 0.05, 6.2, { at: [s * 1.1, 2.52, -0.35], bevel: 0.012, ...iron });
      for (let i = 0; i < 6; i++) for (const s of [1, -1]) { k.box(0.8, 0.1, 0.4, { at: [s * 0.62, 0.95, -3.0 + i * 0.98], bevel: 0.03, color: '#3f5a4a', rough: 0.95 }); k.box(0.8, 0.62, 0.09, { at: [s * 0.62, 1.24, -3.22 + i * 0.98], bevel: 0.03, color: '#3f5a4a', rough: 0.95 }); }
      /* The door in the middle of the right side, and the ends. */
      k.box(0.06, 1.5, 0.95, { at: [-1.17, 1.28, 2.2], bevel: 0.012, color: '#2b3338', rough: 0.3 }); k.box(2.2, 0.86, 0.08, { at: [0, 0.98, -3.56], bevel: 0.02, ...skin }); k.box(0.8, 1.6, 0.05, { at: [0, 1.5, -3.6], bevel: 0.015, ...skin, dim: 0.9 }); k.box(0.56, 0.5, 0.06, { at: [0, 1.88, -3.61], bevel: 0.01, ...GLASS });
      k.box(2.2, 0.5, 0.08, { at: [0, 1.2, 2.88], bevel: 0.02, ...skin }); k.box(2.1, 0.8, 0.05, { at: [0, 1.86, 2.88], rot: [-0.06, 0, 0], bevel: 0.02, ...GLASS, dim: 1.5 }); for (const x of [-0.7, 0, 0.7]) k.box(0.04, 0.84, 0.05, { at: [x, 1.86, 2.95], bevel: 0.01, ...iron });
      /* The bonnet. */
      k.box(1.9, 0.72, 1.4, { at: [0, 0.98, 3.5], bevel: 0.12, ...skin }); k.box(1.3, 0.06, 1.2, { at: [0, 1.34, 3.48], bevel: 0.03, ...skin, dim: 1.1 }); k.box(1.4, 0.5, 0.06, { at: [0, 0.92, 4.2], bevel: 0.02, ...black }); for (let i = 0; i < 5; i++) k.box(1.3, 0.035, 0.03, { at: [0, 0.74 + i * 0.09, 4.24], bevel: 0.008, ...iron });
      for (const s of [1, -1]) { k.box(0.42, 0.42, 1.3, { at: [s * 0.92, 0.7, 3.45], bevel: 0.12, ...black }); k.can(0.13, 0.13, 0.06, { at: [s * 0.78, 0.98, 4.22], rot: [Math.PI / 2, 0, 0], seg: 14, color: '#fff3d0', rough: 0.2, glow: 2.2 }); k.can(0.07, 0.07, 0.05, { at: [s * 0.78, 0.74, 4.22], rot: [Math.PI / 2, 0, 0], seg: 10, color: '#ff9a2a', glow: 1 }); }
      /* A plough of iron teeth in front, and a platform with a rail behind that you can jump on. */
      k.box(2.3, 0.16, 0.16, { at: [0, 0.46, 4.36], bevel: 0.03, ...iron }); for (let i = 0; i < 7; i++) k.loft([[0, 0.05, 0.05], [0.3, 0.006, 0.006]], { at: [-0.96 + i * 0.32, 0.46, 4.42], rot: [Math.PI / 2, 0, 0], seg: 6, ...iron });
      k.box(2.2, 0.12, 1.05, { at: [0, 1.03, -4.1], bevel: 0.03, ...iron }); for (let i = 0; i < 6; i++) k.box(2.0, 0.02, 0.05, { at: [0, 1.1, -4.5 + i * 0.16], bevel: 0.005, ...WARN }); for (const s of [1, -1]) { k.tube([[s * 1.0, 1.0, -4.55], [s * 1.0, 0.5, -3.7]], 0.045, { seg: 6, ...iron }); k.box(0.16, 0.22, 0.05, { at: [s * 0.95, 0.82, -3.62], bevel: 0.02, color: '#a31b14', glow: 1.3 }); for (const y of [1.45, 1.8, 2.15]) k.box(0.3, 0.035, 0.05, { at: [s * 0.8, y, -3.66], bevel: 0.01, ...iron }); }
      k.box(2.2, 0.26, 7.6, { at: [0, 0.38, 0.1], bevel: 0.03, ...black });
    },
  });

  /* The people inside, seen through the windows: heads and shoulders on the seats. */
  const CLOTH = ['#c9762b', '#3f7d86', '#8c9a3c', '#8a4a6b', '#4c6fa5', '#a23b32', '#d9c26a', '#6a8f5a'], SKIN = ['#e2b08a', '#a8714a', '#c98f66', '#7a4a30', '#f0c8a4'], HAIR = ['#2a1d14', '#5a3a20', '#b98a4a', '#191919', '#8a8a88'];
  const inside = (n) => shape('riders' + n, (k) => {
    if (!n) k.block(0.01, 0.01, 0.01, { at: [0, 1, 0] });
    for (let i = 0; i < n; i++) {
      const row = 5 - Math.floor(i / 4), x = [-0.84, 0.84, -0.42, 0.42][i % 4], z = -2.94 + row * 0.98 + (i % 3) * 0.05, small = i % 5 === 3 ? 0.8 : 1;
      k.place({ at: [x, 0.96, z], rot: [0, (i * 1.3) % 0.9 - 0.45, 0], scale: small }, () => { k.loft([[0, 0.17, 0.13], [0.3, 0.2, 0.14], [0.46, 0.17, 0.12], [0.52, 0.06, 0.06]], { seg: 9, color: CLOTH[(i * 5) % 8], rough: 0.95 }); k.ball([0.115, 0.14, 0.125], { at: [0, 0.68, 0.01], color: SKIN[(i * 3) % 5], rough: 0.8, seg: 10, rows: 8 }); k.ball([0.125, 0.11, 0.13], { at: [0, 0.745, -0.025], color: HAIR[(i * 7) % 5], rough: 0.95, seg: 9, rows: 6 }); });
    }
  });
  const axle = () => shape('buswheels', (k) => { for (const s of [1, -1]) { k.place({ at: [s * 0.96, 0, 0], rot: [0, 0, Math.PI / 2] }, () => { k.loft([[-0.14, 0.34, 0.34], [-0.1, 0.42, 0.42], [0.1, 0.42, 0.42], [0.14, 0.34, 0.34]], { seg: 16, color: '#1a1a1a', rough: 0.95 }); for (const q of [1, -1]) { k.can(0.24, 0.24, 0.02, { at: [0, q * 0.145, 0], seg: 12, color: '#b9a25a', rough: 0.4, metal: 0.6, wear: 0.5 }); for (let i = 0; i < 5; i++) k.can(0.03, 0.03, 0.03, { at: [Math.sin(i * 1.257) * 0.15, q * 0.16, Math.cos(i * 1.257) * 0.15], seg: 6, ...DARK }); } }); } k.can(0.05, 0.05, 1.8, { rot: [0, 0, Math.PI / 2], seg: 8, ...DARK }); });

  /* ================= the road and all around ================= */

  /* A ribbon along the lane: paving, kerb, asphalt, kerb, paving. */
  function road(w) {
    const wide = 4.25, lane = CS.ROAD_LANE.filter((p, i, a) => i % 6 === 0 || i === a.length - 1), first = lane[0], last = lane[lane.length - 1];
    const line = [[first[0], first[1] - 26, -26], ...lane, [last[0], last[1] + 30, last[2] + 30]], p = [], uv = [], t = [], n = [];
    line.forEach(([x, z, d], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (const s of [1, -1]) { p.push(x + nx * s * wide, 0.012, z + nz * s * wide); uv.push(s > 0 ? 0 : 1, d / 8.5); n.push(0, 1, 0); } if (i) { const q = i * 2; t.push(q - 2, q - 1, q, q, q - 1, q + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(t);
    const tex = CS.drawTexture(512, 512, (c, S) => {
      const r = CS.random(31), X = (m) => ((m + wide) / (wide * 2)) * S;
      c.fillStyle = '#3b3c3b'; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 2600; i++) { c.fillStyle = ['#2e2f2f', '#494a48', '#565650'][i % 3]; c.globalAlpha = 0.35; c.fillRect(r() * S, r() * S, 2 + r() * 3, 2 + r() * 3); } c.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(28,28,29,.65)'; c.beginPath(); c.ellipse(X(-2 + r() * 4), 40 + r() * (S - 80), 10 + r() * 26, 10 + r() * 30, r() * 3, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(16,16,17,.75)'; for (let i = 0; i < 9; i++) { let x = X(-2.4 + r() * 4.8), y = 30 + r() * (S - 60); c.lineWidth = 1 + r() * 1.8; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 8; q++) { x += (r() - 0.5) * 34; y = clamp(y + (r() - 0.4) * 34, 8, S - 8); c.lineTo(x, y); } c.stroke(); }
      c.fillStyle = 'rgba(226,196,96,.8)'; c.fillRect(X(-0.07), S * 0.06, X(0.07) - X(-0.07), S * 0.36); c.fillRect(X(-0.07), S * 0.56, X(0.07) - X(-0.07), S * 0.36);
      /* Paving with a kerb. */
      for (const s of [0, 1]) { const a = s ? X(2.95) : 0, b = s ? S : X(-2.95); c.fillStyle = '#6d6a63'; c.fillRect(a, 0, b - a, S); for (let j = 0; j < 9; j++) for (let i = 0; i < 2; i++) { c.fillStyle = ['#77746c', '#6a675f', '#807d74', '#5f5c55'][Math.floor(r() * 4)]; c.fillRect(a + (i * (b - a)) / 2 + 1.5, (j * S) / 9 + 1.5, (b - a) / 2 - 3, S / 9 - 3); } c.fillStyle = '#9a978d'; const e = s ? X(2.86) : X(-2.98); c.fillRect(e, 0, X(0.13) - X(0), S); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(s ? e - 5 : e + X(0.13) - X(0), 0, 5, S); }
    });
    tex.wrapT = T.RepeatWrapping; tex.anisotropy = 8;
    const m = new T.Mesh(g, CS.fogged(new T.MeshStandardMaterial({ map: tex, roughness: 0.82 }))); m.receiveShadow = true; m.frustumCulled = false; w.group.add(m);
  }

  const wall = (k, half, r) => sides(half, 3.2, [], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, x = (side === 2 ? -1 : 1) * mid, o = OUT[side], way = (side === 0 && Math.abs(x + 20.5) < 4) || (side === 2 && Math.abs(x - 20.5) < 4);
    if (way) return;
    k.place({ at: place(mid, 0, 0.6), rot: turned(side) }, () => { const h = 2.1 + r() * 0.35, tip = r() < 0.08 ? 0.3 : (r() - 0.5) * 0.05; k.box(3.14, h, 0.24, { at: [0, h / 2, 0], rot: [o * tip, 0, 0], bevel: 0.04, color: ['#8d8f8a', '#7f817c', '#989a94'][i % 3], rough: 0.95, dim: 0.85 + r() * 0.2 }); k.box(3.1, 0.3, 0.7, { at: [0, 0.15, 0], bevel: 0.06, color: '#75776f', rough: 0.95 }); if (r() < 0.2) k.box(1.0 + r(), 0.7, 0.02, { at: [(r() - 0.5) * 1.2, 1.2, -o * 0.125], bevel: 0.004, color: ['#a83a2c', '#2f6a7a', '#c9a23a'][i % 3], rough: 0.9, dim: 0.8 }); });
    k.tube([place(a, 2.65, 0.6), place(mid, 2.55, 0.6 + (r() - 0.5) * 0.3), place(b, 2.65, 0.6)], 0.016, { seg: 4, ...STEEL }); k.can(0.03, 0.03, 0.9, { at: place(a, 2.4, 0.6), seg: 6, ...STEEL });
  });

  function outsideRoute(w, far, r) {
    road(w);
    const [x0, z0] = CS.ROAD_LANE[0];
    /* Woods and higher houses beyond the wall. */
    for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + r() * 0.1, d = 38 + r() * 24, x = Math.sin(a) * d * 1.12, z = Math.cos(a) * d * 1.12; if (Math.max(Math.abs(x), Math.abs(z)) < 35 || Math.abs(x - 20.5) < 5.5 || Math.abs(x + 20.5) < 5.5) continue; CS.addProp(far, { kind: 'tree', x, z, far: true, rot: r() * 6, size: 1.1 + r() * 0.8, look: i }); }
    for (const [x, z, s, h, c] of [[-41, -10, 7, 11, '#7a4d40'], [-44, 16, 9, 14, '#6d7076'], [41, -16, 8, 12, '#867a62'], [43, 10, 7, 15, '#64545a'], [2, -43, 10, 12, '#77665a'], [-6, 44, 9, 13, '#5f6f78'], [-36, 40, 8, 10, '#866a52'], [38, 41, 6, 10, '#6d6a72']]) {
      far.box(s, h, s, { at: [x, h / 2, z], bevel: 0.1, color: c, rough: 0.95 }); far.box(s + 0.4, 0.4, s + 0.4, { at: [x, h, z], bevel: 0.08, color: '#4a4a48', rough: 0.9 }); const side = Math.abs(x) > Math.abs(z), q = -Math.sign(side ? x : z) * (s / 2 + 0.03);
      for (let f = 0; f < Math.floor(h / 2.6); f++) for (let i = 0; i < 4; i++) { const u = (i - 1.5) * s * 0.22, lit = r() < 0.16; far.block(side ? 0.06 : s * 0.13, 1.3, side ? s * 0.13 : 0.06, { at: [x + (side ? q : u), 1.9 + f * 2.6, z + (side ? u : q)], ...(lit ? { color: '#ffcf80', glow: 1.3 } : { color: '#14171a', rough: 0.3 }) }); }
    }
    CS.addWaterTower(far, -38, -34, 0.4); CS.addRuin(far, 30, -46, -0.35, 13, 9, r); CS.addRuin(far, 46, 30, -1.4, 14, 9, r);
    CS.addPylon(far, -66, -52, 0.35); CS.addPylon(far, 58, -66, 0.3, 28);
    /* The way in is closed for good. */
    for (const p of [{ kind: 'van', x: x0 - 1.4, z: z0 - 6.5, rot: 1.9 }, { kind: 'car', x: x0 + 2.2, z: z0 - 8, rot: -1.2, color: 'rust' }, { kind: 'barrier', x: x0 - 2.6, z: z0 - 3, rot: 0.2 }, { kind: 'barrier', x: x0 + 2.6, z: z0 - 3, rot: -0.1 }]) CS.addProp(far, { far: true, ...p });
    w.glowLamps();
    /* Names over the shops, and the word everybody is waiting for. */
    for (const p of w.map.props) if (p.kind === 'home') { const Z = SHOPS[(p.look || 0) % 4], m = board(Z.name, 2.6, 0.42, Z.cloth[0], '#f4ead0'), c = Math.cos(p.rot), s = Math.sin(p.rot); m.position.set(p.x + 0.35 * c + 1.93 * s, 2.62, p.z - 0.35 * s + 1.93 * c); m.rotation.y = p.rot; w.group.add(m); }
    const g = board('SAFE ZONE', 5.4, 0.62, '#1f4a34', '#dff7e2'); g.position.set(20.5, 5.1, 27.6 - 0.42); g.rotation.y = Math.PI; w.group.add(g);
  }

  const base = { lie: 0.5, drift: 0.7, fill: 1.0, env: 0.42, torch: 0, rain: 0, motes: 0.6, wet: 0.2 };
  const TOWN = CS.moods({
    day: { ...base, fog: C(0.36, 0.33, 0.3), thick: 0.0115, low: 0.02, glow: C(0.95, 0.7, 0.44), sky: C(0.16, 0.2, 0.3), sunAt: [0.62, 0.36, -0.5], sun: C(1, 0.82, 0.58), power: 3.0, top: C(0.52, 0.55, 0.62), under: C(0.26, 0.21, 0.16), lamp: 0.4 },
    dusk: { ...base, fog: C(0.19, 0.1, 0.1), thick: 0.012, low: 0.022, glow: C(0.95, 0.36, 0.16), sky: C(0.06, 0.05, 0.12), sunAt: [-0.5, 0.2, -0.75], sun: C(1, 0.5, 0.24), power: 3.0, top: C(0.36, 0.32, 0.5), under: C(0.22, 0.13, 0.1), lamp: 0.9, motes: 1 },
    storm: { ...base, fog: C(0.026, 0.036, 0.06), thick: 0.016, low: 0.028, glow: C(0.08, 0.11, 0.19), sky: C(0.006, 0.01, 0.024), sunAt: [0.4, 0.62, 0.5], sun: C(0.58, 0.72, 1), power: 1.1, top: C(0.2, 0.27, 0.42), under: C(0.09, 0.09, 0.11), fill: 0.9, env: 0.2, lamp: 1, moon: 1, torch: 0.6, wet: 0.5 },
    dawn: { ...base, fog: C(0.5, 0.36, 0.3), thick: 0.009, low: 0.018, glow: C(1.2, 0.72, 0.4), sky: C(0.24, 0.32, 0.55), sunAt: [0.3, 0.24, 0.92], sun: C(1, 0.76, 0.5), power: 3.4, top: C(0.56, 0.56, 0.68), under: C(0.34, 0.25, 0.2), fill: 1.1, lamp: 0.3 },
  });
  CS.looks.route = {
    moods: TOWN, soil: [0.2, 0.18, 0.15], steps: ['step1', 'step2'], grass: 0.8, falls: ['rain', 'motes'], edge: wall, outside: outsideRoute, level: () => 1,
    /* The mud and the puddles of the first map, without its road. */
    ground: (map, q) => CS.looks.arena.ground(map, q).replace(/road = 1\.0 - smoothstep\([^;]*;/, 'road = 0.0;'),
    land: (x, z, d, h) => (d > 35 ? (h - 0.3) * clamp((d - 35) / 20, 0, 1) * 3.4 * clamp((Math.min(Math.abs(x - 20.5), Math.abs(x + 20.5)) - 5) / 8, 0, 1) : 0),
    bare: (() => { const cells = new Set(); for (const [x, z] of CS.ROAD_LANE) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) cells.add(Math.round(x / 2.1 + i) + ',' + Math.round(z / 2.1 + j)); return (x, z) => cells.has(Math.round(x / 2.1) + ',' + Math.round(z / 2.1)); })(),
    bulbs: (map) => map.props.filter((p) => p.kind === 'lamp').slice(0, 3).map((p) => ({ at: [p.x - Math.sin(p.rot) * 0.8, 3.2, p.z - Math.cos(p.rot) * 0.8], color: '#ffb45e', power: 26, far: 12 })),
  };

  /* ================= on stage ================= */

  const beam = () => CS.drawTexture(64, 128, (g, x, y) => { const q = g.createLinearGradient(0, 0, 0, y); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, x, y); });
  Object.assign(CS.View.prototype, {
    stage_bus(q, s, dt, fresh) {
      const { fx, t, world, game } = this, { at } = q, c = Math.cos(at.yaw), n = Math.sin(at.yaw), put = (x, y, z) => [at.x + x * c + z * n, y, at.z - x * n + z * c];
      if (fresh) {
        const one = (kind) => shape(kind, (k) => CS.addProp(k, { kind, x: 0, z: 0, y: 0, rot: 0 }));
        s.bus = this.prop(one('bus4')); s.riders = this.prop(inside(q.people)); s.axles = [2.95, -2.35].map(() => this.prop(axle()));
        s.wreck = this.prop(one('wreck'), q.wreck.x, 0, q.wreck.z, Math.atan2(q.wreck.s, q.wreck.c));
        s.name = board('HOME', 1.3, 0.24, '#1c1c1a', '#ffd36b'); world.group.add(s.name); s.all.push(s.name);
        const cone = new T.CylinderGeometry(0.16, 1.5, 7, 18, 1, true).translate(0, -3.5, 0).rotateX(-Math.PI / 2); s.beams = [-0.78, 0.78].map((x) => { const m = new T.Mesh(cone, new T.MeshBasicMaterial({ map: s.ray || (s.ray = beam()), color: '#ffe9b8', transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.renderOrder = 24; world.group.add(m); s.all.push(m); m.userData.x = x; return m; });
        s.folk = []; s.stop = -1; s.walk = []; s.spin = 0; s.lampIn = 0;
        s.off = () => { for (const f of [...s.folk, ...s.walk]) this.store(f.body); s.folk = []; s.walk = []; cone.dispose(); s.ray.dispose(); for (const m of s.beams) m.material.dispose(); };
      }
      const hurt = q.flash > 0 ? 1 : 0, roll = Math.sin(t * 6.1) * 0.004 * Math.min(1, q.v) + Math.sin(t * 60) * 0.012 * hurt, bounce = q.v > 0.1 ? Math.abs(Math.sin(t * 7.3)) * 0.012 : Math.sin(t * 34) * 0.003;
      for (const m of [s.bus, s.riders]) { m.position.set(at.x, bounce, at.z); m.rotation.set(0, at.yaw, roll); m.rotation.order = 'YXZ'; }
      s.spin += (q.v * dt) / 0.42; s.axles.forEach((m, i) => { const [x, , z] = put(0, 0, i ? -2.35 : 2.95); m.position.set(x, 0.42, z); m.rotation.order = 'YXZ'; m.rotation.set(s.spin, at.yaw, 0); });
      { const [x, y, z] = put(0, 2.3 + bounce, 2.985); s.name.position.set(x, y, z); s.name.rotation.y = at.yaw; }
      if (s.had !== q.people) { s.had = q.people; s.riders.geometry = inside(Math.min(24, q.people)); }
      const dark = world.now.lamp === undefined ? 1 : clamp(world.now.lamp, 0.15, 1);
      for (const m of s.beams) { const [x, , z] = put(m.userData.x, 0, 4.3); m.position.set(x, 0.98 + bounce, z); m.rotation.order = 'YXZ'; m.rotation.set(0.07, at.yaw, 0); m.material.opacity = 0.05 + 0.17 * dark; fx.glow(x, 0.98, z, 1.0, [2.4, 2.0, 1.3], 0.45 + 0.3 * dark); }
      for (const a of [-0.95, 0.95]) { const [x, , z] = put(a, 0, -3.7); fx.glow(x, 0.85, z, q.v < 0.2 ? 0.8 : 0.45, [2.2, 0.2, 0.12], 0.6); }
      { const [x, , z] = put(0, 0, -1); fx.glow(x, 1.9, z, 3.0, [1.5, 1.1, 0.6], 0.12 * dark); }

      /* Smoke: a little from the exhaust, much from an engine that gave up, black when it is nearly over. */
      const life = q.hp / q.max;
      if (dt) {
        if (Math.random() < dt * (q.v > 0.2 ? 10 : 4)) { const [x, , z] = put(0.9, 0, -4.4); fx.puff(x, 0.4, z, [-n, 0.3, -c], 1, [0.28, 0.27, 0.26], 0.26, 0.3, 0.7); }
        if (q.stage === 'fix') { const [x, , z] = put((Math.random() - 0.5) * 0.9, 0, 3.6); if (Math.random() < dt * 30) fx.puff(x, 1.35, z, [0, 1, 0], 1, [0.5, 0.5, 0.5], 0.35, 0.5, 1.5); if (Math.random() < dt * 5) fx.spark(x, 1.3, z, [0, 1, 0], 5, [3, 1.8, 0.6], 3); }
        if (life < 0.35 && q.stage !== 'home') { const [x, , z] = put((Math.random() - 0.5) * 1.8, 0, -3 + Math.random() * 6); if (Math.random() < dt * 22) fx.puff(x, 1.6 + Math.random(), z, [0, 1, 0], 1, [0.06, 0.06, 0.06], 0.4, 0.5, 1.4); if (Math.random() < dt * 14) fx.lick(x, 0.8 + Math.random(), z, 0.4); }
        if (game.phase !== 'over' || q.stage === 'home') this.sound.play(q.stage === 'fix' ? 'cough' : 'motor', { x: at.x, z: at.z, vol: q.stage === 'fix' ? 0.5 : 0.3 + 0.16 * Math.min(1, q.v), rate: 0.8 + 0.3 * Math.min(1, q.v / B.speed), gap: q.stage === 'fix' ? 1.7 : 0.92 / (0.8 + 0.3 * Math.min(1, q.v / B.speed)), far: 34, vary: 0 });
      }
      s.wreck.visible = !q.wreck.gone;
      if (!q.wreck.gone && dt) { if (Math.random() < dt * 7) fx.puff(q.wreck.x + (Math.random() - 0.5) * 3, 1.3, q.wreck.z + (Math.random() - 0.5), [0, 1, 0], 1, [0.1, 0.1, 0.1], 0.4, 0.4, 1.2); if (Math.random() < dt * 9) fx.lick(q.wreck.x + 1.2, 1.2, q.wreck.z, 0.5); fx.hearth(q.wreck.x + 1.2, 1.2, q.wreck.z, 0.5); }

      /* The gate: red until the big one is down. */
      const gate = q.stage === 'home'; for (const a of [-3.6, 3.6]) fx.glow(20.5 + a, 5.05, 27, 2.1, gate ? [0.3, 2.4, 0.7] : [2.4, 0.3, 0.16], 0.45 + 0.2 * Math.sin(t * (gate ? 6 : 3)));
      if (gate && dt && Math.random() < dt * 5) { const x = 20.5 + (Math.random() - 0.5) * 12, z = 30 + Math.random() * 3, y = 7 + Math.random() * 4, col = [[3, 1.2, 0.4], [0.5, 2.4, 1], [0.6, 1.4, 3], [3, 0.6, 1.8]][Math.floor(Math.random() * 4)]; fx.glow(x, y, z, 4, col, 0.9); for (let i = 0; i < 5; i++) fx.spark(x, y, z, [Math.sin(i * 1.26), Math.cos(i * 1.26), 0], 8, col, 5); this.sound.play('pop', { x, z, vol: 0.4, gap: 0.3, far: 60 }); }

      this.waiting(q, s, dt, put);
      /* It gets dark on the way, and light again at the end. */
      if (!game.reel) { const far = (q.d - 7) / (LONG - 21); world.setMood(gate ? 'dawn' : far < 0.24 ? 'day' : far < 0.52 ? 'dusk' : 'storm', fresh); }
      /* Only a few lamps give real light: the ones that are close. */
      if (world.bulbs && (s.lampIn -= dt) <= 0) { s.lampIn = 0.6; const eye = this.eye, list = world.look.bulbs({ props: world.map.props.filter((p) => p.kind === 'lamp').sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z)) }); world.bulbs.forEach((b, i) => { if (list[i]) b.l.position.set(...list[i].at); }); }
    },
    /* The people at the next stop. They wave, duck when it gets dangerous, and walk to the door one by one. */
    waiting(q, s, dt, put) {
      const { t } = this, stop = clamp(q.nth, 0, 2), left = q.stage === 'gate' || q.stage === 'home' ? 0 : q.queue[stop] || 0, spot = B.shelter(stop), near = Math.hypot(spot.x - this.eye.x, spot.z - this.eye.z) < 46;
      if (s.stop !== stop) { s.stop = stop; for (const f of s.folk) this.store(f.body); s.folk = []; }
      while (near && s.folk.length < left) { const i = s.folk.length, look = [1, 4, 2, 6, 3][(i + stop * 2) % 5], a = spot.yaw + (spot.side > 0 ? -1 : 1) * Math.PI / 2, u = (i - 2) * 0.62, v = 0.35 + (i % 2) * 0.5; s.folk.push({ body: this.borrow('human', look + CS.BARE), look, x: spot.x + Math.sin(spot.yaw) * u + Math.sin(a) * -v, z: spot.z + Math.cos(spot.yaw) * u + Math.cos(a) * -v, n: i, pace: 0, size: i % 5 === 3 ? 0.78 : 0.94 }); }
      if (!near && s.folk.length) { for (const f of s.folk) this.store(f.body); s.folk = []; }
      while (s.folk.length > left) { const f = s.folk.pop(); s.walk.push(f); f.at = t; this.sound.play('step1', { x: f.x, z: f.z, vol: 0.6 }); }
      const look = Math.atan2(q.at.x - spot.x, q.at.z - spot.z), [dx, , dz] = put(-spot.side * 1.35 * (spot.side > 0 ? 1 : 1), 0, 2.2);
      const stand = (f, x, z, yaw, speed, low, act) => { f.body.wear('', f.look, ''); CS.pose(f.body, { kind: 'human', look: f.look, pace: f.pace, speed, state: 'move', t: 0, n: f.n, pitch: 0, low, act, swipe: -1 }, t + f.n * 3.1); f.body.root.position.set(x, 0, z); f.body.root.rotation.y = yaw; f.body.root.scale.setScalar(f.size); f.body.root.visible = true; };
      for (const f of s.folk) stand(f, f.x, f.z, look + Math.sin(t * 0.4 + f.n * 2) * 0.3, 0, damp(f.low || 0, q.scare ? 0.9 : 0, 6, dt) || 0, !q.scare && Math.hypot(q.at.x - spot.x, q.at.z - spot.z) < 24 && f.n % 2 === 0 ? { id: 'wave', t: (t * 0.9 + f.n) % 2.3 } : null);
      s.walk = s.walk.filter((f) => {
        const ex = dx - f.x, ez = dz - f.z, far = Math.hypot(ex, ez), go = Math.min(far, dt * 3.4);
        if (far < 0.35 || t - f.at > 4) { this.store(f.body); this.fx.plus(f.x, 1.2, f.z, 5, [1.8, 1.3, 0.4]); return false; }
        f.x += (ex / far) * go; f.z += (ez / far) * go; f.pace += go;
        stand(f, f.x, f.z, Math.atan2(ex, ez), 3.4, 0, null);
        return true;
      });
    },
    scene_smashed(d) { const { fx } = this; fx.blast(d.x, 0.9, d.z, 4.2); fx.chips(d.x, 1, d.z, [0, 1, 0], 40, 0.16); for (let i = 0; i < 4; i++) fx.puff(d.x + (Math.random() - 0.5) * 4, 0.7, d.z + (Math.random() - 0.5) * 2, [0, 0.8, 0], 7, [0.2, 0.19, 0.18], 0.9, 0.6); this.sound.play('boom', { x: d.x, z: d.z, vol: 1, far: 60, echo: true }); },
    scene_clang(d) { if (Math.random() < 0.5) this.fx.spark(d.x + (Math.random() - 0.5) * 2, 1, d.z, [0, 1, 0], 4, [3, 1.8, 0.7], 3); },
    scene_bump(d) { this.fx.slam(d.x, d.z, 1.4); this.sound.play('whack', { x: d.x, z: d.z, vol: 0.9, rate: 0.7, far: 34 }); },
    scene_onward(d, s) { const { at } = s.quest; this.sound.play('honk', { x: at.x, z: at.z, vol: 0.6, far: 60 }); this.sound.play('engine', { x: at.x, z: at.z, vol: 0.5, far: 44 }); },
    scene_home(d, s) { const { at } = s.quest; this.sound.play('honk', { x: at.x, z: at.z, vol: 0.9, far: 90 }); },
  });

  CS.QUESTS.bus.prototype.still = function () { const { d, v, stage, act, hp, max, people, queue, fixed, flash, scare } = this; return { d, v, stage, act, hp, max, people, queue: queue.slice(), fixed, flash, scare, wreck: { ...this.wreck }, at: this.at }; };
})();
