/* Camera Shooter - three more places, the big ones that live there, and where their secrets are: a museum at night where
   things come alive, an old gold mine with carts you can ride, and a world that is made of blocks.
   No drawing in here: that is in places8.js, places9.js, places10.js and bosses6.js. What comes alive is in alive.js. */
(function (root) {
  const CS = root.CS;
  const at = (kind, x, z, turn = 0, more = {}) => ({ kind, x, z, rot: (turn * Math.PI) / 180, ...more });
  const stairs = (x0, z, n, top, wide = 0.42, deep = 1.15) => Array.from({ length: n }, (_, i) => [x0 + i * wide, z, wide + 0.02, deep, ((i + 1) * top) / n, 0]);

  /* Boxes: [x, z, w, d, h, y0]. */
  Object.assign(CS.PROPS, {
    /* ----- museum at night ----- */
    bigrex: { boxes: [[0, 0, 3, 4.6, 0.5, 0], [0.42, 0.1, 0.4, 0.7, 1.5, 0.5], [-0.42, -0.2, 0.4, 0.7, 1.5, 0.5]] },
    museroom: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    mammoth: { boxes: [[0, -0.35, 2, 3.5, 2.35, 0], [0, 1.85, 1.3, 1.1, 1.9, 0]] },
    armour: { boxes: [[0, 0, 1.3, 1.3, 0.35, 0], [0, 0, 0.8, 0.62, 1.95, 0.35]], tall: true },
    stormart: { boxes: [[0, 0, 0.3, 3, 2.45, 0]], tall: true },
    sarco: { boxes: [[0, 0, 1.15, 0.8, 2.15, 0]], tall: true },
    mummybed: { boxes: [[0, 0, 1.15, 2.5, 0.85, 0]] },
    showcase: { boxes: [[0, 0, 1.5, 0.9, 1.15, 0]] },
    museumseat: { boxes: [[0, 0, 0.75, 2.2, 0.48, 0]] },
    redrope: { boxes: [[0, 0, 0.26, 2.6, 0.95, 0]] },
    hallpillar: { round: 0.52, h: 2.7, tall: true },
    oldvase: { round: 0.58, h: 1.2 },
    bigglobe: { round: 0.9, h: 2, tall: true },
    dinonest: { round: 0.9, h: 0.5, bounce: 9 },
    ticketdesk: { boxes: [[0, 0, 0.95, 3, 1.1, 0]] },
    nightlamp: { round: 0.12, h: 2.9, tall: true },
    /* ----- old gold mine ----- */
    goldrock: { boxes: [[0, 0, 2.7, 2.7, 0.9, 0], [0.15, -0.15, 1.5, 1.5, 0.95, 0.9]] },
    mineshack: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    steamengine: { boxes: [[0, 0, 2, 3.8, 1.9, 0], [0, 2.2, 1.1, 0.7, 1.1, 0]] },
    boulders: { boxes: [[0, 0, 2.1, 1.7, 1.15, 0]] },
    stalag: { round: 0.5, h: 2.7, tall: true },
    bigcrystal: { round: 0.72, h: 2, tall: true },
    oreheap: { boxes: [[0, 0, 1.3, 1.3, 1.05, 0]] },
    shoring: { boxes: [[0, 0, 0.3, 3, 2.3, 0]], tall: true },
    tntboxes: { boxes: [[0, 0, 1.25, 1, 1, 0]] },
    flourbags: { boxes: [[0, 0, 1.6, 1.6, 0.5, 0]], bounce: 9 },
    oldcart: { boxes: [[0, 0, 1.15, 1.8, 0.95, 0]] },
    sluice: { boxes: [[0, 0, 0.85, 3.2, 0.95, 0]] },
    toolbarrel: { round: 0.45, h: 1.05 },
    minelamp: { round: 0.12, h: 2.7, tall: true },
    /* ----- pixel world ----- Everything stands straight, like in an old video game. */
    pixheart: { boxes: [[0, 0, 2.5, 2.5, 0.5, 0], [0, 0, 1.5, 0.5, 2, 0.5]] },
    pixhouse: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    pixtree: { boxes: [[0, 0, 0.5, 0.5, 2, 0], [0, 0, 2, 2, 1.5, 2]], tall: true },
    pixbricks: { boxes: [[0, 0, 0.5, 3, 1, 0]] },
    pixtower: { boxes: [[0, 0, 1.5, 1.5, 2.75, 0]], tall: true },
    pixpipe: { boxes: [[0, 0, 1.5, 1.5, 1, 0]], bounce: 10 },
    pixalien: { boxes: [[0, 0, 1.75, 0.5, 1.5, 0]] },
    pixcrate: { boxes: [[0, 0, 1.25, 1.25, 1.25, 0]] },
    pixarcade: { boxes: [[0, 0, 1, 1, 2.25, 0]], tall: true },
    pixhill: { boxes: [[0, 0, 3, 3, 0.5, 0], [0, 0, 2, 2, 0.5, 0.5], [0, 0, 1, 1, 0.5, 1]] },
    pixship: { boxes: [[0, 0, 2, 3.5, 1, 0], [0, -0.5, 1, 1.5, 0.75, 1]] },
    pixcactus: { boxes: [[0, 0, 0.5, 0.5, 2, 0]], tall: true },
    pixlamp: { boxes: [[0, 0, 0.25, 0.25, 2.75, 0]], tall: true },
    luckybox: { boxes: [[0, 0, 0.75, 0.75, 0.75, 0]] },
  });

  /* Under the rails where they leave the ground: one piece for every step. From two metres on it is a bridge you walk under. */
  for (let i = 1; i <= 10; i++) CS.PROPS['trestle' + i] = { boxes: [[0, 0, 1.3, 1.06, i < 8 ? i * 0.25 : 0.4, i < 8 ? 0 : i * 0.25 - 0.4]] };
  CS.PROPS.bridgepost = { round: 0.15, h: 2, tall: true };

  const hut = (x, z, turn) => at('hut', x, z, turn), lift = (x, z, turn, up) => at('lift', x, z, turn, { up }), booster = (x, z, turn) => at('booster', x, z, turn), zip = (x, y, z, to) => at('zip', x, z, 0, { y, to });
  const place = (o) => ({ half: 16.4, start: { x: 0, z: 3.5 }, walk: CS.MAPS.orbit.walk, fresh: true, ...o });
  /* A box that hangs in the air. What is in it falls out when you jump against it: see alive.js. */
  const lucky = (x, z) => at('luckybox', x, z, 0, { y: 2.5 });

  Object.assign(CS.MAPS, {
    /* Everybody went home hours ago. Every now and then the big clock strikes, and then nothing in here stands still any more. */
    museum: place({
      name: 'Museum at night', where: 'in the museum at night', load: 'Switching off the lights', line: 'When the clock strikes, everything in here wakes up. Hold the museum.', night: true,
      props: [
        at('bigrex', 0.3, -6.1, 24),
        at('museroom', -10, -9.4, 30, { look: 0 }), at('museroom', 10.2, 9, -116, { look: 1 }),
        at('mammoth', 10.4, -8.6, -38),
        at('armour', -5.3, -2.4, 70, { look: 0 }), at('armour', 6.6, -1.2, -70, { look: 1 }), at('armour', -4.2, 9.7, 160, { look: 2 }), at('armour', 4.9, -13.4, 8, { look: 3 }),
        at('stormart', -9.4, 1.5, 12, { look: 0 }), at('stormart', 5.5, 5.6, 62, { look: 1 }), at('stormart', 1.4, 11.4, 84, { look: 2 }), at('stormart', 13.3, 0.7, 4, { look: 3 }), at('stormart', -3.7, -12.7, 64, { look: 4 }),
        at('sarco', -14.3, -4.4, 84, { look: 0 }), at('sarco', -12.9, -14.3, 20, { look: 1 }), at('sarco', 8.2, 14.6, 176, { look: 2 }),
        at('mummybed', -6.6, -6.2, -16, { look: 0 }), at('mummybed', -14.2, 0.8, 8, { look: 1 }),
        at('showcase', 3.7, -2.8, 28, { look: 0 }), at('showcase', -6.6, 4.9, 64, { look: 1 }), at('showcase', 9.4, 3.2, -24, { look: 2 }), at('showcase', -9.6, 13.2, 20, { look: 3 }), at('showcase', 14.7, -9.3, 86, { look: 4 }),
        at('museumseat', -1.2, 7.4, 78), at('museumseat', 9.8, -3.6, 96), at('museumseat', -12.4, 9.8, 30),
        at('redrope', 2.8, -9.6, 40), at('redrope', -2.4, -2.9, -62), at('redrope', 7.4, -5.6, 20), at('redrope', -7.9, 7.9, -40),
        at('hallpillar', -3.6, 2.3), at('hallpillar', 4.3, 1.9), at('hallpillar', -14.2, 5.4), at('hallpillar', 0.9, 15), at('hallpillar', 14.5, -5.4),
        at('oldvase', -7.3, -14.4, 0, { look: 0 }), at('oldvase', 13.6, 13.9, 0, { look: 1 }), at('oldvase', -14.4, 14.2, 0, { look: 2 }),
        at('bigglobe', 7.4, 11.7, 0), at('ticketdesk', -2.8, 13.9, 84),
        at('dinonest', 2.5, 8.4), at('dinonest', -12.2, -2), at('dinonest', 9.2, -14),
        at('nightlamp', 3.4, -4.9), at('nightlamp', -7.6, 1.9), at('nightlamp', 11.5, -1.5), at('nightlamp', -5.9, 12.3),
        at('barrel', -3.3, -7.9), at('barrel', -3.9, -8.5), at('barrel', 11.2, 4.8), at('barrel', -11.2, 5.6), at('barrel', 6.4, -9.8),
        hut(13.4, -13.9, -20), lift(-6.2, -10.6, 30, 2.9), zip(8.9, 2.8, 8, [-1, 0, 4.6]), booster(-15, -9, 120), booster(14.6, 4.6, 200),
      ],
    }),
    /* rails: a track that goes all the way round, as [x, z, how high]. In between it is a smooth line: see alive.js. */
    mine: place({
      name: 'Old gold mine', where: 'in the old gold mine', load: 'Lighting the lamps', line: 'Jump into a cart and hold on tight. Hold the gold mine.',
      rails: [[1.5, -12.2, 0], [7.5, -12.6, 0], [12.4, -10.2, 0], [13.2, -4, 0], [11, 1.2, 0], [12.6, 6.6, 0], [11.6, 11.8, 0.5], [6.4, 13.4, 1.7], [0.6, 12.6, 2.5], [-5, 13, 2.5], [-10, 12.6, 1.6], [-13, 9, 0.3], [-12.2, 3.6, 0], [-9.4, -0.6, 0], [-11.6, -5.6, 0], [-12.4, -10.4, 0], [-8.6, -13, 0], [-3.4, -12.4, 0]],
      stops: [[11, 1.2], [-12.2, 3.6], [1.5, -12.2]],
      props: [
        at('goldrock', 0.4, -5.9, 20),
        at('mineshack', -6.2, -7.8, 14, { look: 0 }), at('mineshack', 6.9, 7.4, -122, { look: 1 }),
        at('steamengine', 7.8, -8, 34),
        at('shoring', -4.3, -1.6, 62, { look: 0 }), at('shoring', 3.7, -10.1, 84, { look: 1 }), at('shoring', 2.9, 10.3, 96, { look: 2 }), at('shoring', 8, 0.2, -62, { look: 3 }), at('shoring', -15, -7.4, 4, { look: 4 }),
        at('boulders', -3.9, 5.9, 30, { look: 0 }), at('boulders', 4.7, -2.3, -20, { look: 1 }), at('boulders', -13.7, 14.2, 40, { look: 2 }), at('boulders', 14.6, 14.4, -45, { look: 3 }), at('boulders', -15, 0.4, 84, { look: 4 }), at('boulders', 3.4, 15.4, 4, { look: 5 }),
        at('stalag', -3.2, 9.9, 0, { look: 0 }), at('stalag', 5.3, 1.8, 0, { look: 1 }), at('stalag', -7.1, 2, 0, { look: 2 }), at('stalag', 9.7, -15, 0, { look: 3 }), at('stalag', -15.2, 6.5, 0, { look: 4 }), at('stalag', 15.5, -7.4, 0, { look: 5 }), at('stalag', 14.9, 2.7, 0, { look: 6 }), at('stalag', -5.4, -15.2, 0, { look: 7 }),
        at('bigcrystal', 0.1, -10.1, 0, { look: 0 }), at('bigcrystal', 10.3, -5.6, 0, { look: 1 }), at('bigcrystal', 15.2, 8.9, 0, { look: 2 }), at('bigcrystal', -14.9, -13.9, 0, { look: 3 }), at('bigcrystal', -7.6, 4.8, 0, { look: 4 }), at('bigcrystal', 14.6, -13.8, 0, { look: 5 }),
        at('oreheap', 4.1, -7.5, 20, { look: 0 }), at('oreheap', -0.9, 7.4, -15, { look: 1 }), at('oreheap', 9, 2.7, 30, { look: 2 }),
        at('tntboxes', 5, -14.6, 14), at('tntboxes', 0.4, -2.4, 15), at('tntboxes', 14.9, -1.6, 80),
        at('flourbags', -2.6, -10.3, 12), at('flourbags', -4.6, 15.2, 10), at('flourbags', 15, 5.7, 0),
        at('oldcart', 2.9, 0.2, 40, { look: 0 }), at('oldcart', -5.5, 2.9, 80, { look: 1 }), at('oldcart', -8.6, -15.3, 84, { look: 2 }),
        at('sluice', -1.1, 10.4, 84), at('sluice', 7.4, -3.6, 70),
        at('toolbarrel', 1.3, -8.8), at('toolbarrel', 7, 2.9), at('toolbarrel', -8.5, -3.8),
        at('minelamp', -2.6, -2.9), at('minelamp', 4.2, 4.4), at('minelamp', 10.1, -1.4), at('minelamp', -5.6, 5),
        at('barrel', 2.5, -4.4), at('barrel', 3.1, -3.9), at('barrel', -7.6, -3), at('barrel', 6.1, 10.8), at('barrel', 3.9, 2.4),
        hut(-7.5, 8.6, 140), lift(-9.7, -6.9, 14, 2.9), zip(6, 2.8, 6.4, [0.6, 0, -1.4]), booster(1.8, -15, 80), booster(-15, -3.6, 170),
      ],
    }),
    /* One step is half a metre here, and nothing stands crooked. */
    pixel: place({
      name: 'Pixel world', where: 'in the pixel world', load: 'Insert coin', line: 'Jump against the lucky boxes. Hold the pixel world.', blocks: true,
      props: [
        at('pixheart', 0, -6),
        at('pixhouse', -9, -9, 0, { look: 0 }), at('pixhouse', 10, 9, 180, { look: 1 }),
        at('pixship', 9.5, -8.5, 0),
        at('pixtree', -4.5, 6.5, 0, { look: 0 }), at('pixtree', 5.5, -13.5, 0, { look: 1 }), at('pixtree', -14, 3.5, 0, { look: 2 }), at('pixtree', 13.5, 3, 0, { look: 3 }), at('pixtree', -12.5, 13.5, 0, { look: 4 }), at('pixtree', 3, 13.5, 0, { look: 5 }),
        at('pixbricks', -4, -2.5, 0, { look: 0 }), at('pixbricks', 4.5, 1.5, 0, { look: 0 }), at('pixbricks', -7.5, 4, 90, { look: 1 }), at('pixbricks', 6.5, -3.5, 90, { look: 1 }), at('pixbricks', -1, 9, 90, { look: 0 }), at('pixbricks', 13.5, -4, 0, { look: 1 }), at('pixbricks', -3.5, -13, 0, { look: 0 }),
        at('pixtower', -13.5, -4, 0, { look: 0 }), at('pixtower', 4.5, 6.5, 0, { look: 1 }), at('pixtower', 14, -13.5, 0, { look: 2 }),
        at('pixpipe', -6, -4.5, 0, { look: 0 }), at('pixpipe', 7, 4.5, 0, { look: 1 }), at('pixpipe', -8.5, 9.5, 0, { look: 2 }), at('pixpipe', 1, -12.5, 0, { look: 3 }),
        at('pixalien', -9.5, 0.5, 0, { look: 0 }), at('pixalien', 9.5, -0.5, 90, { look: 1 }), at('pixalien', -5, 13.5, 0, { look: 2 }),
        at('pixcrate', 3.5, -3, 0, { look: 0 }), at('pixcrate', -14, -14, 0, { look: 1 }), at('pixcrate', 7.5, 12.5, 0, { look: 0 }), at('pixcrate', -13.5, 8, 0, { look: 1 }),
        at('pixarcade', -2.5, 3.5, 90, { look: 0 }), at('pixarcade', 13.5, -9, -90, { look: 1 }), at('pixarcade', -9, 13.5, 180, { look: 2 }),
        at('pixhill', -11, 4.5, 0, { look: 0 }), at('pixhill', 13, 14, 0, { look: 1 }),
        at('pixcactus', -7, -14, 0), at('pixcactus', 2.5, 4.5, 0), at('pixcactus', 9, -13.5, 0),
        at('pixlamp', -3, -4.5), at('pixlamp', 3.5, 4), at('pixlamp', 11.5, -5), at('pixlamp', -8.5, 7),
        lucky(-1.5, -2), lucky(7.5, 1.5), lucky(-6, 1), lucky(2, 10.5), lucky(-10.5, 7.5), lucky(11.5, -12),
        at('barrel', -2.5, -8), at('barrel', -3, -8.5), at('barrel', 10, 3.5), at('barrel', -9.5, 2.5), at('barrel', 6, 9.5),
        hut(-13, 0, 0), lift(-5, -10.5, 0, 2.9), zip(8.5, 2.8, 8, [0.5, 0, 1]), booster(-15, -9, 180), booster(14.5, 0, 180),
      ],
    }),
  });
  /* ================= rails ================= */
  /* A smooth line through the points, and back to where it began: { p: [[x, y, z]...] every quarter of a metre, len }. */
  const made = {};
  CS.railsOf = (world) => {
    const map = CS.MAPS[world];
    if (!map || !map.rails) return null;
    if (made[world]) return made[world];
    const q = map.rails, n = q.length, raw = [], p = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) {
      const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], d = q[(i + 2) % n], t = j / 40, mix = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t), s = t * t * (3 - 2 * t);
      raw.push([mix(0), b[2] + (c[2] - b[2]) * s, mix(1)]);
    }
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), len = raw.reduce((s, a, i) => s + far(a, raw[(i + 1) % raw.length]), 0), m = Math.round(len / 0.25);
    let i = 0, gone = 0;
    for (let k = 0; k < m; k++) {
      const want = (k / m) * len;
      while (gone + far(raw[i], raw[(i + 1) % raw.length]) < want) { gone += far(raw[i], raw[(i + 1) % raw.length]); i++; }
      const a = raw[i], b = raw[(i + 1) % raw.length], t = (want - gone) / (far(a, b) || 1);
      p.push(a.map((v, j) => v + (b[j] - v) * t));
    }
    const near = (x, z) => p.reduce((best, a, j) => { const d = Math.hypot(a[0] - x, a[2] - z); return d < best.d ? { j, d } : best; }, { j: 0, d: 1e9 }).j;
    const track = { p, len, near: (x, z) => (near(x, z) * len) / m,
      /* Where you are d metres along it: [x, y, z, the way it goes, how steep]. */
      at(d) { const v = ((((d % len) + len) % len) / len) * m, a = Math.floor(v) % m, b = (a + 1) % m, t = v - Math.floor(v), c = p[(b + 1) % m], o = p[(a + m - 1) % m], P = p[a], R = p[b]; return [P[0] + (R[0] - P[0]) * t, P[1] + (R[1] - P[1]) * t, P[2] + (R[2] - P[2]) * t, Math.atan2(c[0] - o[0], c[2] - o[2]), Math.atan2(c[1] - o[1], Math.hypot(c[0] - o[0], c[2] - o[2]))]; } };
    track.stops = map.stops.map(([x, z]) => track.near(x, z));
    return (made[world] = track);
  };
  /* The wood under the rails. */
  {
    const t = CS.railsOf('mine'), { props } = CS.MAPS.mine, list = [];
    for (let d = 0; d < t.len; d += 1) { const [x, y, z, rot] = t.at(d), n = Math.min(10, Math.round(y / 0.25)); if (n > 0) list.push({ kind: 'trestle' + n, x, z, rot });
      if (n > 7 && Math.round(d) % 3 === 0) for (const k of [-0.62, 0.62]) list.push({ kind: 'bridgepost', x: x + Math.cos(rot) * k, z: z - Math.sin(rot) * k, rot, size: 1 });
    }
    /* Before the things that move: those come last on every map. */
    props.splice(props.findIndex((p) => CS.PROPS[p.kind].moves), 0, ...list);
  }
  CS.PLACES.push('museum', 'mine', 'pixel');

  Object.assign(CS.BOSSES, {
    museum: { name: 'King Bonesaurus', trick: 'bones', minions: 'splitter', speed: 0.95, line: 'King Bonesaurus stamps, and bones shoot out of the floor. Stand between the rows.' },
    mine: { name: 'Old Molehead', trick: 'burrow', minions: 'exploder', line: 'Old Molehead digs his way to you. When the earth moves towards you, run.' },
    pixel: { name: 'Mega Glitch', trick: 'snake', minions: 'mini', speed: 1.05, line: 'Mega Glitch lets his snake out. Run away from it, or jump over it.' },
  });
  Object.assign(CS.SECRETS, {
    museum: { cam: [15.3, 0, 15.2, -2.4], door: [-8.6, -4.2], hint: 'In the corner, behind a vase that nobody may touch' },
    mine: { cam: [-15.4, 0, 14.9, 2.3], door: [-3.2, 2.4], hint: 'Behind the rocks, where no cart ever goes' },
    pixel: { cam: [15.4, 0, -15.3, -2.4], door: [-1.5, 6.5], hint: 'Behind a tower, in the top right corner of the map' },
  });
})(typeof window === 'undefined' ? globalThis : window);
