/* Camera Shooter - five more places to play: a pirate ship, a theme park at night, a volcano, a haunted castle and candy land.
   Only what stands where, and what stops feet and bullets. What it all looks like is in places2.js, who lives there in bosses2.js. */
(function (root) {
  const CS = root.CS, { at } = CS;
  /* A staircase along the front of something: n steps from x0 on, up to `top`. */
  const stairs = (x0, z, n, top, wide = 1.1, deep = 0.42) => Array.from({ length: n }, (_, i) => [x0 + i * deep, z, deep, wide, ((i + 1) * top) / n, 0]);

  Object.assign(CS.PROPS, {
    /* ----- pirate ship ----- */
    bigmast: { round: 0.5, h: 7, tall: true },
    cabin: { boxes: [[0, 0, 5, 4, 2.7, 0], ...stairs(-2.29, 2.55, 8, 2.7)] },
    cannon: { boxes: [[0, 0, 0.95, 1.9, 0.78, 0]] },
    hatch: { boxes: [[0, 0, 2.6, 2.6, 0.46, 0]] },
    capstan: { round: 0.72, h: 1.05 },
    rowboat: { boxes: [[0, 0, 1.6, 4.4, 0.72, 0], [0, 0, 0.7, 3.4, 0.28, 0.72]] },
    chest: { boxes: [[0, 0, 1.3, 0.85, 0.85, 0]] },
    kegs: { boxes: [[0, 0, 2.2, 1.5, 0.92, 0], [0, 0, 1.15, 1.5, 0.8, 0.92]] },
    rail: { boxes: [[0, 0, 0.26, 3, 1, 0]] },
    helm: { boxes: [[0, 0, 0.9, 0.55, 1.35, 0]] },
    coil: { round: 0.64, h: 0.5, bounce: 9 },
    shiplamp: { round: 0.1, h: 2.6, tall: true },
    /* ----- theme park ----- You can walk onto the merry-go-round, and there is a roof over it. */
    tent: { round: 2.7, h: 3.3, tall: true },
    booth: { boxes: [[0, 0, 3, 2, 2.4, 0], [1.98, 0.1, 0.9, 1, 1.2, 0]] },
    carousel: { boxes: [[0, 0, 5.4, 5.4, 0.3, 0], [0, 0, 1.3, 1.3, 2.6, 0.3], [0, 0, 5.4, 5.4, 0.3, 2.9], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 2.45, b * 2.45, 0.2, 0.2, 2.6, 0.3])] },
    striker: { round: 0.34, h: 5, tall: true },
    dodgem: { boxes: [[0, 0, 1.3, 1.95, 0.72, 0]] },
    bench: { boxes: [[0, 0, 0.62, 2, 0.48, 0]] },
    popcorn: { boxes: [[0, 0, 1.6, 0.95, 2.1, 0]], tall: true },
    bouncy: { boxes: [[0, 0, 3.6, 3.6, 0.5, 0], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 1.55, b * 1.55, 0.5, 0.5, 1, 0.5])], bounce: 9 },
    balloons: { round: 0.12, h: 1.7, tall: true },
    parklamp: { round: 0.1, h: 3.8, tall: true },
    hedge: { boxes: [[0, 0, 0.7, 3, 1.05, 0]] },
    /* ----- volcano ----- */
    basalt: { boxes: [[0, 0, 2.2, 2.2, 0.8, 0], [-0.25, 0.2, 1.3, 1.3, 0.75, 0.8]] },
    spire: { round: 0.62, h: 3.6, tall: true },
    lavarock: { round: 1.05, h: 0.95 },
    vent: { round: 0.62, h: 0.42, bounce: 9 },
    lab: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    drill: { boxes: [[0, 0, 1.9, 3.4, 1.25, 0]] },
    skull: { boxes: [[0, 0, 1.7, 2.5, 1.2, 0]] },
    arch: { boxes: [[-1.75, 0, 1, 1.2, 2.3, 0], [1.75, 0, 1, 1.2, 2.3, 0], [0, 0, 4.6, 1.2, 0.6, 2.3]] },
    ribs: { boxes: [[0, 0, 0.5, 4.4, 0.5, 0]] },
    /* ----- haunted castle ----- */
    turret: { boxes: [[0, 0, 4.4, 4, 3, 0], ...stairs(-1.99, 2.55, 9, 3), ...[-1.9, -0.65, 0.65, 1.9].map((x) => [x, -1.8, 0.6, 0.4, 0.55, 3])] },
    crypt: { boxes: [[0, 0, 3.4, 4.2, 2.5, 0], [0, 2.75, 1.7, 1.3, 1.25, 0]] },
    tomb: { boxes: [[0, 0, 0.95, 0.34, 1.12, 0]] },
    coffin: { boxes: [[0, 0, 0.95, 2.3, 0.66, 0]] },
    knight: { boxes: [[0, 0, 1.1, 1.1, 2.4, 0]] },
    fountain: { round: 1.3, h: 0.7 },
    hay: { boxes: [[0, 0, 1.15, 1.7, 0.7, 0]], bounce: 9 },
    haycart: { boxes: [[0, 0, 1.8, 3.3, 1.2, 0]] },
    rampart: { boxes: [[0, -2.4, 0.7, 1.2, 2.3, 0], [0, -1.3, 0.7, 1, 1.5, 0], [0, -0.35, 0.7, 0.9, 0.75, 0], [0, 0.9, 0.7, 1.6, 1.1, 0], [0, 2.25, 0.7, 1.1, 1.9, 0]] },
    brazier: { round: 0.26, h: 1.15, tall: true },
    /* ----- candy land ----- Three layers of a cake are three props, one on top of the other. */
    ginger: { boxes: [[0, 0, 4.6, 3.8, 2.8, 0], [-1.55, 2.45, 1.3, 1.1, 1.4, 0]] },
    cake: { round: 3, h: 0.95 },
    cake2: { round: 2.1, h: 0.95 },
    cake3: { round: 1.2, h: 0.95 },
    donuts: { round: 0.9, h: 1.05 },
    mallow: { round: 0.66, h: 0.6, bounce: 9 },
    lolly: { round: 0.12, h: 3, tall: true },
    cane: { round: 0.1, h: 3.4, tall: true },
    choc: { boxes: [[0, 0, 0.46, 3, 1.12, 0]] },
    wafer: { boxes: [[0, 0, 1, 3.6, 0.72, 0]] },
    gumdrop: { round: 0.95, h: 0.95 },
    cupcake: { round: 1.05, h: 1.15 },
    icecone: { round: 0.95, h: 2.6, tall: true },
    jelly: { boxes: [[0, 0, 1.3, 1.3, 1, 0]] },
    gumball: { round: 0.55, h: 2.1, tall: true },
  });

  const hut = (x, z, turn) => at('hut', x, z, turn), lift = (x, z, turn, up) => at('lift', x, z, turn, { up }), booster = (x, z, turn) => at('booster', x, z, turn), zip = (x, y, z, to) => at('zip', x, z, 0, { y, to });
  const WALK = [['zombie', 1.7, -9.7, 2.3, 0.3, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3, -15.2, 3.4, -6.4, 0.3, 4], ['runner', -1.4, -13, -0.6, -3.2, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]];
  const place = (o) => ({ half: 16.4, start: { x: 0, z: 3.5 }, walk: WALK, ...o });

  Object.assign(CS.MAPS, {
    /* The deck of a ship that is much too big, far out at sea. The front is ahead of you. */
    ship: place({
      name: 'Pirate ship', where: 'on the pirate ship', load: 'Raising the sails', line: 'Something is climbing over the rail. Hold the deck.',
      props: [
        at('bigmast', 0.5, -5.9, 0, { look: 0 }),
        at('cabin', 9.6, -10.2, -14, { look: 0 }),
        at('cabin', -10.7, 9.4, 128, { look: 1 }),
        at('helm', 9.9, -9.4, 166, { y: 2.7 }),
        at('bigmast', -0.4, 12.6, 0, { look: 1 }),
        at('bigmast', -6.4, -13.4, 0, { look: 2 }),
        at('hatch', -5.2, -2.2, 0),
        at('hatch', 11.3, 11.6, 0),
        at('capstan', 6, 6.2),
        at('rowboat', -10.3, -9.2, 68, { look: 0 }),
        at('rowboat', 12, 2.4, 4, { look: 1 }),
        at('rowboat', 4.6, 12.4, 104, { look: 2 }),
        at('cannon', -14.9, -5.2, -90), at('cannon', -14.9, -0.4, -90), at('cannon', -14.9, 4.2, -90),
        at('cannon', 14.9, -4.4, 90), at('cannon', 14.9, 6.6, 90),
        at('kegs', 5.5, -2.7, -20, { look: 0 }),
        at('kegs', -5.4, 6.4, 34, { look: 1 }),
        at('chest', -4.2, -11.4, 24),
        at('chest', 8.6, 9.2, -40),
        at('crate', 8.4, 0.6, 10, { size: 1.3 }),
        at('crate', 8.5, 0.5, 34, { size: 0.85, y: 1.3 }),
        at('crate', -9.2, 2.6, -12, { size: 1.25 }),
        at('crate', 5.6, -7.2, -18, { size: 1.3 }),
        at('rail', -2, -12.2, 97), at('rail', 2.6, -12.8, 82), at('rail', -12.2, 1.6, 6),
        at('shiplamp', -3, -4.4), at('shiplamp', 4.1, 3.7), at('shiplamp', 12.6, -5.8), at('shiplamp', -6.3, 11.4), at('shiplamp', 6.2, 15),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.6, -3.4), at('barrel', -8.2, 4.2), at('barrel', 2.4, 10),
        at('coil', -5.8, -5.8), at('coil', 9.2, 4.4), at('coil', -13.2, 13.6),
        hut(-13, -13.2, 40), lift(5.5, -11.2, -14, 2.8), zip(8.2, 2.7, -9, [-3.4, 0, 2.2]), booster(12.8, 14.6, 215), booster(-10.4, -3, 90),
      ],
    }),
    /* Closing time was long ago, and all the lights are still on. */
    park: place({
      name: 'Theme park', where: 'in the theme park', load: 'Switching on the rides', line: 'The rides are running, and nobody bought a ticket. Hold the park.',
      props: [
        at('fountain', 0.5, -6, 0, { look: 1 }),
        at('carousel', -9.4, -8.4, 12),
        at('tent', 10.6, -10.8, 0, { look: 0 }),
        at('tent', -12.4, 9.8, 0, { look: 1 }),
        at('booth', 12.6, 4.6, -86, { look: 0 }),
        at('booth', 5.6, 6.4, 204, { look: 1 }),
        at('booth', -5.5, 6.4, 152, { look: 2 }),
        at('bouncy', 11.6, -3.4, 8),
        at('dodgem', 5.4, -2.6, 40, { look: 0 }), at('dodgem', -4.6, -1.4, 110, { look: 1 }), at('dodgem', -6.7, -1.7, 20, { look: 2 }), at('dodgem', 1.8, 12.2, 80, { look: 3 }),
        at('striker', 5.8, -13.6),
        at('popcorn', -13.8, 1.6, 90, { look: 0 }), at('popcorn', 5.4, -8.2, -24, { look: 1 }), at('popcorn', 8.2, 12.4, 200, { look: 2 }),
        at('bench', -2, -11.8, 97), at('bench', 9.8, 9, 34), at('bench', -8.8, 3.2, 84),
        at('hedge', 2.4, -12.4, 82), at('hedge', -13.9, -2.2, 4), at('hedge', -3.4, 11.4, 60),
        at('crate', 8.8, 1.4, 8, { size: 1.3 }), at('crate', -5.2, -12.6, -14, { size: 1.3 }),
        at('balloons', -3.8, -5.2, 0, { look: 0 }), at('balloons', 7.8, 8.2, 0, { look: 1 }), at('balloons', -9.6, 12.8, 0, { look: 2 }),
        at('parklamp', -3, -4.4, 90, { color: 'pink' }), at('parklamp', 4, 3.7, -90, { color: 'blue' }), at('parklamp', 7.4, -5.8, -150, { color: 'amber' }), at('parklamp', -8.4, 8.6, 40, { color: 'green' }), at('parklamp', -5, -15, 160, { color: 'violet' }), at('parklamp', 5.6, 14.4, -20, { color: 'pink' }),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 14.6, 0.4), at('barrel', -9.4, 5.6), at('barrel', 3.4, 9.4),
        hut(-13.2, -13.6, 45), lift(-7.3, -4.5, 12, 3.1), zip(-7.6, 3.2, -8.0, [4.2, 0, 1.2]), booster(13, 12.6, 215), booster(-9.4, 0.6, 80),
      ],
    }),
    /* On the side of a volcano that has not finished. Where the ground glows orange you had better not stand. */
    volcano: place({
      name: 'Volcano', where: 'on the volcano', load: 'Warming up the lava', line: 'Something is walking out of the smoke. Hold the mountain.',
      burns: [[-5.6, -5.4, 1.35], [7.4, 0.8, 1.2], [-1.6, 13.4, 1.5], [13.6, -13.4, 1.6], [-14, 1, 1.3]],
      props: [
        at('lavarock', 0.5, -5.8, 0, { look: 1 }),
        at('lab', 9.6, -9.2, -16, { look: 0 }),
        at('lab', -11.2, 9.6, 126, { look: 1 }),
        at('arch', -8.8, -9.2, 24, { look: 0 }),
        at('arch', 12.4, 5, -78, { look: 1 }),
        at('skull', 5.5, -2.8, -40),
        at('ribs', 2.6, -2.2, -48),
        at('drill', 4.6, 11.8, 104),
        at('drill', -12.8, -3.6, 8),
        at('basalt', -4.7, -1.6, 16, { look: 0 }), at('basalt', 5.8, 6.4, 40, { look: 1 }), at('basalt', -5.5, 6.4, -20, { look: 2 }), at('basalt', 13.6, -3.4, 10, { look: 3 }), at('basalt', -10.8, 3.4, 30, { look: 4 }), at('basalt', -6.2, -13.8, 0, { look: 5 }),
        at('lavarock', 4.6, -13.2, 0, { look: 2, size: 1.1 }), at('lavarock', 8.2, 14.2, 0, { look: 3, size: 0.9 }), at('lavarock', -14.2, -13.8, 0, { look: 4, size: 1.2 }), at('lavarock', 9.4, 3, 0, { look: 5, size: 0.8 }),
        at('spire', -2.4, -12, 0, { look: 1 }), at('spire', 2.6, -14.6, 0, { look: 2 }), at('spire', 14.2, -7.4, 0, { look: 3 }), at('spire', -13.6, 14, 0, { look: 4 }), at('spire', -7.4, 13.2, 0, { look: 5 }), at('spire', 15, 10, 0, { look: 6 }),
        at('crate', 5.9, -6.4, -18, { size: 1.3 }), at('crate', -4.6, 9.6, 12, { size: 1.2 }),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 10.4, -5.0), at('barrel', -8.2, 5.8), at('barrel', 3.4, 9),
        at('vent', -8.5, -6.9), at('vent', 8.8, -1.2), at('vent', 0.6, 15),
        hut(11.6, 14, 215), lift(5.9, -10.3, -16, 2.9), zip(8.3, 2.8, -8.2, [-3, 0, 2.6]), booster(-9.8, 0.6, 100), booster(-1.4, -15.2, 10),
      ],
    }),
    /* The yard of an old castle. Not everybody who lives here is alive. */
    castle: place({
      name: 'Haunted castle', where: 'in the haunted castle', load: 'Waking up the ghosts', line: 'The gate is open, and something is coming in. Hold the yard.',
      props: [
        at('fountain', 0.5, -5.9, 0, { look: 0 }),
        at('turret', -9, -9.4, 16, { look: 0 }),
        at('turret', 11.8, 8.4, -112, { look: 1 }),
        at('crypt', 9.8, -9.6, -22, { look: 0 }),
        at('crypt', -11.8, 9.8, 112, { look: 1 }),
        at('rampart', -12.6, 0.6, 5), at('rampart', 1.8, 12.6, 93), at('rampart', 12.6, -2.2, -5),
        at('knight', -4.4, -13.8, 14, { look: 0 }), at('knight', 5.4, -14, -14, { look: 1 }), at('knight', -5, 6.6, 150, { look: 2 }),
        at('haycart', 5.6, -2.8, -34), at('haycart', -4.8, 11.8, 70),
        at('coffin', -4.8, -1.6, 24, { look: 0 }), at('coffin', 6.2, 5.6, -30, { look: 1 }), at('coffin', 8, 3.4, 60, { look: 2 }),
        at('tomb', -2, -11.8, 10, { look: 0 }), at('tomb', 2.6, -12.4, -8, { look: 1 }), at('tomb', -8.4, 4.4, 60, { look: 2 }), at('tomb', -7.6, 2.8, 80, { look: 3 }), at('tomb', 5.4, -7.2, -20, { look: 4 }), at('tomb', 6.6, -6.6, -34, { look: 5 }), at('tomb', 8.6, 13, 200, { look: 6 }),
        at('crate', -5.4, -4, -8, { size: 1.3 }), at('crate', 9, 0.4, 6, { size: 1.3 }),
        at('tree', 14.4, -13.8, 0, { look: 2 }), at('tree', -14, 4.6, 0, { look: 3 }), at('tree', 6.4, 14, 0, { look: 5 }),
        at('brazier', -3, -4.4), at('brazier', 4.1, 3.7), at('brazier', 7, -10.8), at('brazier', -7.8, 8), at('brazier', -4.7, -6.3),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.4, -4.8), at('barrel', -9.4, 5.8), at('barrel', 3.4, 9),
        at('hay', -7.4, -5, 30), at('hay', 9, -2.2, -20), at('hay', -13.4, 13.6, 10),
        hut(13.4, 13.9, 225), lift(-5.4, -10.4, 16, 3.1), zip(-7.8, 3, -8.6, [4.2, 0, 0.8]), booster(-9.4, 0.2, 90), booster(12.8, 2.6, 200),
      ],
    }),
    /* Everything here is sweet, except for who is walking about in it. */
    candy: place({
      name: 'Candy land', where: 'in candy land', load: 'Pouring the chocolate', line: 'Something sticky is coming. Hold the candy.',
      props: [
        at('gumdrop', 0.5, -5.8, 0, { look: 0 }),
        at('cake', -9.4, -9, 0), at('cake2', -9.4, -9, 0, { y: 0.95 }), at('cake3', -9.4, -9, 0, { y: 1.9 }),
        at('ginger', 9.5, -9.8, -18, { look: 0 }),
        at('ginger', 12.4, 4.2, -84, { look: 1 }),
        at('ginger', -11.6, 9.8, 118, { look: 2 }),
        at('wafer', 5.6, -2.7, 62), at('wafer', -12.6, -1.8, 6), at('wafer', 7.4, 11, 40),
        at('choc', -2, -11.8, 97), at('choc', 2.5, -12.3, 82), at('choc', 13.6, -3.8, 174), at('choc', 1.6, 12.4, 94),
        at('donuts', -4.6, -1.4, 0, { look: 0 }), at('donuts', 5.3, -6.8, 0, { look: 1 }), at('donuts', 9.2, 7.6, 0, { look: 2 }), at('donuts', -13.4, 3.4, 0, { look: 3 }),
        at('cupcake', 5.8, 6.3, 0, { look: 0 }), at('cupcake', -5.6, 6.4, 0, { look: 1 }), at('cupcake', -4.6, -14, 0, { look: 2 }),
        at('jelly', -6, -2.6, 20, { look: 0 }), at('jelly', 8.5, 2.6, 8, { look: 1 }), at('jelly', -7.7, 5.2, 40, { look: 2 }), at('jelly', 6, -14, 12, { look: 3 }),
        at('gumdrop', -3.8, 10.8, 0, { look: 1, size: 0.9 }), at('gumdrop', 14.8, 9.4, 0, { look: 2, size: 1.1 }), at('gumdrop', -14, -14, 0, { look: 3, size: 1.2 }),
        at('icecone', 14, -13.8, 0, { look: 0 }), at('icecone', -13.8, 14.2, 0, { look: 1 }),
        at('gumball', -8.4, 2.6, 0, { look: 0 }), at('gumball', 4.8, 14.4, 0, { look: 1 }),
        at('lolly', -3, -4.4, 0, { look: 0 }), at('lolly', 4.4, -10.4, 0, { look: 1 }), at('lolly', -5.2, 13.8, 0, { look: 2 }), at('lolly', 9.8, -14.4, 0, { look: 3 }), at('lolly', -14.4, -5.8, 0, { look: 4 }),
        at('cane', 4.1, 3.7, -90), at('cane', 11.2, -5.6, -150), at('cane', -7.4, 10, 40), at('cane', -5.4, -11.6, 100),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.4, -5.2), at('barrel', -9.6, 5.6), at('barrel', 3.4, 9),
        at('mallow', -5.4, -5.3), at('mallow', 8, 0.2), at('mallow', -8.4, 13),
        hut(12.8, 14.2, 215), lift(8.1, -6.2, 0, 2.9), zip(7.7, 2.8, -8.8, [-3.6, 0, 2.4]), booster(-9.6, 0.2, 100), booster(3.6, -15.2, 350),
      ],
    }),
  });

  /* Only add at the end: the place in this list travels between phones. */
  CS.PLACES.push('ship', 'park', 'volcano', 'castle', 'candy');
  /* How many there were before 3.1: phones with an older app only know these. */
  CS.OLD_PLACES = 6;

  /* Their big ones, each with a trick of its own:
       bombs   three round bombs with burning fuses       pies    cream in your face, and you see next to nothing
       meteor  fire falls from the sky, where the rings are    charge  runs at you in a straight line: step aside
       roll    gumballs that bounce along the ground: jump over them                                                  */
  Object.assign(CS.BOSSES, {
    ship: { name: 'Captain Bones', trick: 'bombs', minions: 'runner', speed: 0.95, line: 'Captain Bones is on board. Run from his bombs.' },
    park: { name: 'Giggles the Clown', trick: 'pies', minions: 'exploder', speed: 1.05, line: 'Giggles is here. Duck when the pies fly.' },
    volcano: { name: 'Lava Lord', trick: 'meteor', minions: 'zombie', speed: 0.9, line: 'The Lava Lord is awake. Stay out of the red rings.' },
    castle: { name: 'Dark Knight', trick: 'charge', minions: 'riot', line: 'The Dark Knight rides no horse. Step aside when he charges.' },
    candy: { name: 'Gummy King', trick: 'roll', minions: 'mini', speed: 0.9, line: 'The Gummy King is hungry. Jump over his gumballs.' },
  });
})(typeof window === 'undefined' ? globalThis : window);
