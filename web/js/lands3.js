/* Camera Shooter - two more places, the big ones that live there, and where their secrets are: a house where you walk on the
   walls and on the ceiling, and a time machine that takes you from the dinosaurs to the knights and on to the future.
   No drawing in here: that is in places6.js, places7.js and bosses5.js. How the house is folded is in fold.js. */
(function (root) {
  const CS = root.CS;
  const at = (kind, x, z, turn = 0, more = {}) => ({ kind, x, z, rot: (turn * Math.PI) / 180, ...more });
  const stairs = (x0, z, n, top, wide = 0.42, deep = 1.15) => Array.from({ length: n }, (_, i) => [x0 + i * wide, z, wide + 0.02, deep, ((i + 1) * top) / n, 0]);

  /* Boxes: [x, z, w, d, h, y0]. */
  Object.assign(CS.PROPS, {
    /* ----- upside-down house ----- The living room is on the floor, the kitchen and the bedroom are on the walls, and
       the dining room is on the ceiling. Nothing there is so high that somebody on top of it would stand in the middle of the air. */
    teatable: { round: 1.2, h: 0.72 },
    loosestairs: { boxes: stairs(-1.47, 0, 8, 2.72, 0.42, 1.5) },
    settee: { boxes: [[0, 0, 0.95, 2.5, 0.5, 0], [-0.4, 0, 0.24, 2.5, 0.45, 0.5]] },
    armchair: { boxes: [[0, 0, 1, 1.05, 0.5, 0], [-0.4, 0, 0.24, 1.05, 0.55, 0.5]] },
    bookcase: { boxes: [[0, 0, 0.5, 2.1, 2.05, 0]], tall: true },
    grandclock: { boxes: [[0, 0, 0.72, 0.56, 2.2, 0]], tall: true },
    fireside: { boxes: [[0, 0, 2.3, 0.7, 1.35, 0]] },
    houseplant: { round: 0.42, h: 1.5, tall: true },
    bigbed: { boxes: [[0, 0, 1.9, 2.4, 0.6, 0]], bounce: 9 },
    wardrobe: { boxes: [[0, 0, 1.6, 0.75, 2, 0]], tall: true },
    dresser: { boxes: [[0, 0, 0.7, 1.7, 1, 0]] },
    nightbox: { boxes: [[0, 0, 0.72, 0.72, 0.75, 0]] },
    worktop: { boxes: [[0, 0, 0.85, 2.8, 1, 0]] },
    fridge: { boxes: [[0, 0, 0.95, 0.9, 1.95, 0]], tall: true },
    cooker: { boxes: [[0, 0, 0.9, 0.9, 1, 0]] },
    bathtub: { boxes: [[0, 0, 1.05, 2.2, 0.72, 0]] },
    throne: { boxes: [[0, 0, 0.6, 0.85, 0.5, 0], [0, -0.3, 0.6, 0.28, 0.5, 0.5]] },
    dinner: { boxes: [[0, 0, 1.5, 3.2, 0.8, 0]] },
    chandelier: { round: 0.4, h: 1.7, tall: true },
    sideboard: { boxes: [[0, 0, 0.66, 2.3, 1.05, 0]] },
    wing: { boxes: [[0, 0, 1.7, 2.1, 1, 0]] },
    homelamp: { round: 0.12, h: 1.75, tall: true },
    /* ----- time machine ----- Everything here has three shapes: one for each time. */
    timegear: { round: 1.3, h: 0.8 },
    keep: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    timegate: { boxes: [[-1.75, 0, 1, 1.2, 2.3, 0], [1.75, 0, 1, 1.2, 2.3, 0], [0, 0, 4.6, 1.2, 0.6, 2.3]] },
    wagon3: { boxes: [[0, 0, 1.9, 4, 1.12, 0]] },
    column3: { round: 0.5, h: 2.7, tall: true },
    fence3: { boxes: [[0, 0, 0.5, 3, 1.1, 0]] },
    chest3: { boxes: [[0, 0, 1.3, 1.3, 1.1, 0]] },
    keg3: { round: 0.72, h: 1.05 },
    block3: { boxes: [[0, 0, 2.1, 2.1, 0.8, 0], [-0.2, 0.2, 1.25, 1.25, 0.72, 0.8]] },
    guard3: { boxes: [[0, 0, 1.15, 1.15, 0.55, 0], [0, 0, 0.8, 0.7, 1.9, 0.55]], tall: true },
    tree3: { round: 0.36, h: 3, tall: true },
    hop3: { round: 0.85, h: 0.45, bounce: 10 },
    timelamp: { round: 0.12, h: 2.9, tall: true },
  });

  const hut = (x, z, turn) => at('hut', x, z, turn), lift = (x, z, turn, up) => at('lift', x, z, turn, { up }), booster = (x, z, turn) => at('booster', x, z, turn), zip = (x, y, z, to) => at('zip', x, z, 0, { y, to });
  const place = (o) => ({ half: 16.4, start: { x: 0, z: 3.5 }, walk: CS.MAPS.orbit.walk, ...o });

  Object.assign(CS.MAPS, {
    /* x runs up the walls here: the floor is between -4.2 and 4.2, the walls are from 6.7 to 10.3, and the ceiling begins at 12.8.
       In between are the round corners, and nothing stands in those. */
    house: place({
      name: 'Upside-down house', where: 'in the upside-down house', load: 'Turning the house over', line: 'Walk up the wall. Run over the ceiling. So can they. Hold the house.', fold: true, fresh: true,
      walk: [['zombie', 1.5, -9.5, 1.9, 0.4, 0.42, 3], ['zombie', 8.2, -10.5, 7.2, 1.6, 0.36, 12], ['brute', -14.6, -9.2, -13.6, 1.5, 0.3, 4], ['zombie', -8, -1, -8.6, 3, 0.38, 21], ['drone', 2, -9, 3, -3, 0.5, 5]],
      props: [
        /* The floor: a living room. */
        at('teatable', 0.5, -5.9), at('loosestairs', 2.55, -12, -90),
        at('settee', -2.5, -1.2, 12, { look: 0 }), at('settee', 2.9, 1.2, 176, { look: 1 }),
        at('armchair', -2.6, -5, -34, { look: 0 }), at('armchair', 3.5, 7, 168, { look: 1 }),
        at('bookcase', -3.7, -11.8, 0, { look: 0 }), at('bookcase', 3.75, 9.2, 180, { look: 1 }),
        at('fireside', -1.2, -15.4, 0), at('grandclock', 3.6, -4.2, -90), at('houseplant', -3.5, 7.2, 0, { look: 0 }), at('houseplant', 3.6, -7.8, 0, { look: 1 }),
        at('homelamp', -3.6, 2.6, 0, { look: 0 }), at('homelamp', 3.7, 5.2, 0, { look: 1 }),
        /* The wall on the right: a bedroom. */
        at('bigbed', 8.4, -9.4, 0, { look: 0 }), at('bigbed', 8.7, 8.6, 180, { look: 1 }),
        at('wardrobe', 9.6, -4.6, -90, { look: 0 }), at('wardrobe', 7.6, 12.6, 20, { look: 1 }),
        at('dresser', 7.3, -1.2, 0, { look: 0 }), at('dresser', 9.7, 2.4, 180, { look: 1 }), at('nightbox', 9.8, -11.2, 0, { look: 0 }), at('nightbox', 7.3, -12.9, 20, { look: 1 }), at('homelamp', 9.8, 5.6, 0, { look: 0 }), at('homelamp', 7.1, -6.6, 0, { look: 1 }),
        /* The wall on the left: a kitchen and a bathroom. */
        at('worktop', -9.6, -6.6, 0, { look: 0 }), at('worktop', -7.5, -11.4, 0, { look: 1 }), at('fridge', -9.6, -9.2, 90), at('cooker', -9.6, -4.1, 90), at('worktop', -7.6, 0.2, 180, { look: 2 }),
        at('bathtub', -8.3, 8.8, 14), at('throne', -9.8, 5.6, 90), at('homelamp', -9.9, 2.4, 0, { look: 2 }), at('homelamp', -7.1, -3.4, 0, { look: 2 }), at('nightbox', -9.6, 12.4, 10, { look: 2 }),
        /* The ceiling: a dining room, in two halves. */
        at('dinner', 14.5, -4.4, 0, { look: 0 }), at('dinner', -14.7, 5.4, 0, { look: 1 }),
        at('chandelier', 14.6, 1.8, 0, { look: 0 }), at('chandelier', -14.6, -3.4, 0, { look: 1 }), at('chandelier', 14.7, -12, 0, { look: 2 }), at('chandelier', -14.8, 12.8, 0, { look: 3 }),
        at('sideboard', 15.7, 7.4, 180, { look: 0 }), at('sideboard', -13.4, 0.6, 0, { look: 1 }), at('wing', -14.6, -9.4, 30), at('loosestairs', 14, 12.2, 90),
        at('armchair', 13.6, -8.6, 40, { look: 1 }), at('armchair', -15.7, 9.4, 180, { look: 0 }), at('houseplant', -13.6, -14.4, 0, { look: 1 }), at('houseplant', 15.7, -14.6, 0, { look: 0 }),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.9, -7.4), at('barrel', -9.7, 0.4), at('barrel', 13.3, 4.4), at('barrel', -13.4, -6),
        hut(-2.1, 12, 180), lift(-2.1, 15.3, 180, 2.9), zip(2.55, 2.72, -10.5, [-0.9, 0, -2.9]), booster(1.9, 10.4, 90), booster(-8.2, -14.6, 100), booster(8.4, 0.6, -90),
      ],
    }),
    /* The same place, a very long time ago, a long time ago, and a long time from now. */
    times: place({
      name: 'Time machine', where: 'in the time machine', load: 'Winding back the clock', line: 'Listen for the big clock: when it strikes, the time changes. Hold the time machine.', eras: true, fresh: true,
      props: [
        at('timegear', -0.5, -5.9),
        at('keep', -9, -9.4, 16, { look: 0 }), at('keep', 11.6, 8.2, -112, { look: 1 }),
        at('timegate', 8.8, -9.2, -24, { look: 0 }), at('timegate', -12.4, 5, 78, { look: 1 }),
        at('wagon3', -5.4, -2.9, 40, { look: 0 }), at('wagon3', 4.6, 12, -74, { look: 1 }),
        at('fence3', 2, -11.8, -97), at('fence3', -2.6, -12.2, -82), at('fence3', 12.8, -2.2, -6), at('fence3', -9, 0.8, -4),
        at('column3', 4.4, -13.8), at('column3', -14.2, -7.4), at('column3', 14, 13.6), at('column3', -6.2, 14.4), at('column3', 10.4, 2.6),
        at('chest3', 4.8, -1.5, -24, { look: 0 }), at('chest3', -13.4, -2.6, -40, { look: 1 }), at('chest3', 5.4, 6.6, -10, { look: 2 }), at('chest3', -4.6, -15, -30, { look: 3 }),
        at('keg3', 5.9, -5.2, 0, { look: 0 }), at('keg3', -9.4, 3.8, 0, { look: 1 }), at('keg3', -1.4, 14.8, 0, { look: 2 }), at('keg3', 14, -13.6, 0, { look: 3 }),
        at('tree3', 7.2, 13.8, 0, { look: 0 }), at('tree3', -14.6, 10.4, 0, { look: 1 }), at('tree3', -14.4, -13.8, 0, { look: 2 }), at('tree3', 14.6, -7.6, 0, { look: 3 }),
        at('guard3', -8.8, 12.4, -200, { look: 0 }), at('guard3', 7.4, -15, 0, { look: 1 }),
        at('block3', 7.6, 1.9, -40, { look: 0 }), at('block3', -7.2, 8.6, -14, { look: 1 }),
        at('timelamp', 3, -4.4), at('timelamp', -4.1, 3.7), at('timelamp', -11.4, -5.2), at('timelamp', 8.4, 6.8),
        at('barrel', 2.7, -7.7), at('barrel', 2.1, -8.3), at('barrel', -9.8, -4.2), at('barrel', 9.4, 5), at('barrel', -3.4, 9),
        at('hop3', 8.4, -5.6), at('hop3', -8.6, -1.8), at('hop3', 1.8, 14.2),
        hut(-12.6, 14, 145), lift(-5.4, -10.4, 16, 2.9), zip(-7.8, 2.8, -8.6, [2.2, 0, -1.2]), booster(10.4, -0.4, -100), booster(1, -15.2, -10),
      ],
    }),
  });

  /* Only add at the end: the place in this list travels between phones. */
  CS.PLACES.push('house', 'times');

  /* What they do from far away:
       plates   three fans of plates, one after the other: the gaps of one are where the next one flies
       clocks   he remembers where you were: a clock appears there, and a moment later it goes off. Never walk back */
  Object.assign(CS.BOSSES, {
    house: { name: 'The Butler', trick: 'plates', minions: 'ghost', speed: 0.95, line: 'The Butler is serving dinner. Slip through between his plates.' },
    times: { name: 'Professor Tock', trick: 'clocks', minions: 'runner', line: 'Professor Tock knows where you were. Keep moving, and never go back.' },
  });

  Object.assign(CS.SECRETS, {
    house: { cam: [-15.8, 0, -12.6, 1.2], door: [-8.2, 14.6], hint: 'Look up: it is on the ceiling, behind the piano' },
    times: { cam: [15.4, 0, -10.6, -1.2], door: [12.7, 0.9], hint: 'It was lost a hundred million years ago, next to a tree' },
  });

  /* ================= which time it is ================= */
  /* In waves a new time begins with every wave. In all other games it changes by the clock. */
  CS.ERAS = ['dinosaurs', 'knights', 'future'];
  CS.ERA_TIME = 40;
  CS.eraOf = (game) => (game.mode === 'survival' && !game.calm && game.play !== 'rush' ? Math.max(0, game.wave - (game.phase === 'rest' && game.wave > 1 ? 0 : 1)) % 3 : Math.floor(Math.max(0, game.time || 0) / CS.ERA_TIME) % 3);
})(typeof window === 'undefined' ? globalThis : window);
