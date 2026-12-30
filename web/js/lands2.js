/* Camera Shooter - five more places, the big ones that live there, and where their secrets are:
   a giant bedroom, a moving train, a haunted hospital, a football stadium and islands in the sky.
   No drawing in here: that is in places4.js, places5.js and bosses4.js. The first nine are in lands.js. */
(function (root) {
  const CS = root.CS;
  const at = (kind, x, z, turn = 0, more = {}) => ({ kind, x, z, rot: (turn * Math.PI) / 180, ...more });
  /* Steps up to something: n of them, the first one lowest. */
  const stairs = (x0, z, n, top, wide = 0.42, deep = 1.15) => Array.from({ length: n }, (_, i) => [x0 + i * wide, z, wide + 0.02, deep, ((i + 1) * top) / n, 0]);

  /* Boxes: [x, z, w, d, h, y0]. */
  Object.assign(CS.PROPS, {
    /* ----- giant bedroom: you are as small as a toy ----- */
    abc: { boxes: [[0, 0, 2.6, 2.6, 0.9, 0], [0.25, -0.15, 1.3, 1.3, 0.9, 0.9]] },
    dollhouse: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    bigbooks: { boxes: [[0, 0, 3.2, 2.3, 0.6, 0], [0.1, 0, 2.8, 2, 0.55, 0.6], [0.2, 0.1, 2.3, 1.7, 0.5, 1.15]] },
    pencil: { boxes: [[0, 0, 0.5, 4.6, 0.48, 0]] },
    sneaker: { boxes: [[0, 0.95, 1.5, 2, 0.95, 0], [0, -0.95, 1.5, 1.8, 1.75, 0]] },
    toycar: { boxes: [[0, 0, 1.8, 3.4, 0.9, 0], [0, -0.2, 1.5, 1.7, 0.6, 0.9]] },
    dice: { boxes: [[0, 0, 1.2, 1.2, 1.15, 0]] },
    mug: { round: 0.95, h: 1.95, tall: true },
    crayons: { boxes: [[0, 0, 0.46, 3, 1.1, 0]] },
    pillow: { boxes: [[0, 0, 1.6, 1.6, 0.5, 0]], bounce: 9 },
    toybot: { boxes: [[0, 0, 1.1, 0.85, 2.2, 0]], tall: true },
    duck: { boxes: [[0, 0, 1.6, 2, 0.95, 0], [0, 0.45, 0.95, 0.95, 0.8, 0.95]] },
    spool: { round: 0.75, h: 1.12 },
    clock: { boxes: [[0, 0, 1.9, 0.9, 2.3, 0]], tall: true },
    beachball: { round: 1.05, h: 2.1, tall: true },
    pinlamp: { round: 0.12, h: 3, tall: true },
    /* ----- moving train ----- */
    coalbin: { boxes: [[0, 0, 2.6, 2.6, 0.95, 0], [0, 0, 1.6, 1.6, 0.6, 0.95]] },
    coach: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    tanker: { boxes: [[0, 0, 2.1, 4.2, 1.95, 0], [0, 2.45, 1, 0.7, 0.95, 0]] },
    timber: { boxes: [[0, 0, 1.9, 3.2, 0.75, 0], [0, 0, 1.1, 3.2, 0.6, 0.75]] },
    trunks: { boxes: [[0, 0, 1.4, 1.1, 0.8, 0], [0.1, 0, 0.95, 0.8, 0.55, 0.8]] },
    handcar: { boxes: [[0, 0, 1.7, 2.4, 0.7, 0]] },
    semaphore: { round: 0.14, h: 3.8, tall: true },
    milkcans: { round: 0.66, h: 1.05 },
    trainseat: { boxes: [[0, 0, 1.2, 2.3, 0.5, 0], [-0.5, 0, 0.22, 2.3, 0.65, 0.5]] },
    mailbags: { boxes: [[0, 0, 1.7, 1.7, 0.5, 0]], bounce: 9 },
    wheelset: { boxes: [[0, 0, 1.9, 1, 1, 0]] },
    sleepers: { boxes: [[0, 0, 0.5, 3, 1.1, 0]] },
    chimney: { round: 0.5, h: 2.7, tall: true },
    piano: { boxes: [[0, 0, 1.75, 0.95, 1.22, 0]] },
    stationbell: { boxes: [[0, 0, 1.1, 0.7, 2.3, 0]], tall: true },
    trainlamp: { round: 0.12, h: 2.9, tall: true },
    /* ----- haunted hospital ----- The beds bounce, of course. */
    optable: { boxes: [[0, 0, 2.5, 2.8, 0.28, 0], [0, 0, 1.15, 2.3, 0.68, 0.28]] },
    ward: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    ambulance: { boxes: [[0, -0.5, 2.3, 4.2, 2.4, 0], [0, 2.2, 2.1, 1.2, 1.25, 0]] },
    hospbed: { boxes: [[0, 0, 1.2, 2.4, 0.62, 0]], bounce: 9 },
    curtain: { boxes: [[0, 0, 0.24, 3, 2.1, 0]], tall: true },
    pillcase: { boxes: [[0, 0, 1.3, 0.7, 2.05, 0]], tall: true },
    xray: { boxes: [[0, 0, 2.1, 0.42, 2, 0]], tall: true },
    wheelchair: { boxes: [[0, 0, 0.9, 1.05, 0.95, 0]] },
    reception: { boxes: [[0, 0, 0.95, 3.3, 1.1, 0]] },
    stretcher: { boxes: [[0, 0, 0.85, 2.2, 0.9, 0]] },
    skeleton: { round: 0.34, h: 1.95, tall: true },
    drip: { round: 0.22, h: 2.1, tall: true },
    bigjar: { round: 0.75, h: 2.5, tall: true },
    waitseats: { boxes: [[0, 0, 0.8, 2.6, 0.48, 0], [-0.32, 0, 0.16, 2.6, 0.5, 0.48]] },
    pillbox: { boxes: [[0, 0, 1.25, 1.25, 1.1, 0]] },
    medlamp: { round: 0.12, h: 3, tall: true },
    /* ----- football stadium ----- */
    trophy: { boxes: [[0, 0, 2.4, 2.4, 0.5, 0], [0, 0, 1.2, 1.2, 1.7, 0.5]] },
    tvbox: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    goal: { boxes: [[-2.2, 0, 0.18, 0.18, 2.2, 0], [2.2, 0, 0.18, 0.18, 2.2, 0], [0, 0, 4.58, 0.18, 0.18, 2.2]] },
    teambench: { boxes: [[0, 0, 1.4, 3.8, 1.95, 0]], tall: true },
    adboard: { boxes: [[0, 0, 0.36, 3, 1, 0]] },
    bigball: { round: 1, h: 2, tall: true },
    ballcage: { boxes: [[0, 0, 1.25, 1.25, 1.12, 0]] },
    tacklebag: { round: 0.42, h: 1.75, tall: true },
    podium: { boxes: [[0, 0, 1.22, 1.15, 1.05, 0], [-1.2, 0, 1.2, 1.15, 0.72, 0], [1.2, 0, 1.2, 1.15, 0.45, 0]] },
    tvcam: { boxes: [[0, 0, 1.7, 1.7, 0.6, 0], [0, 0, 0.7, 1.1, 1.3, 0.6]] },
    cooler: { boxes: [[0, 0, 1.5, 0.85, 0.95, 0]] },
    mower: { boxes: [[0, 0, 1.35, 2.2, 0.72, 0], [0, -0.35, 0.75, 0.7, 0.5, 0.72]] },
    crashmat: { boxes: [[0, 0, 1.7, 2.2, 0.48, 0]], bounce: 9 },
    cornerflag: { round: 0.08, h: 1.75, tall: true },
    fandrum: { round: 0.72, h: 0.95 },
    foamhand: { round: 0.4, h: 2.4, tall: true },
    pitchlamp: { round: 0.12, h: 3.3, tall: true },
    /* ----- sky islands ----- */
    skygem: { round: 1.3, h: 0.8 },
    skyhouse: { boxes: [[0, 0, 4.8, 3.6, 2.8, 0], ...stairs(-2.19, 2.35, 8, 2.8)] },
    stonegate: { boxes: [[-1.75, 0, 1, 1.2, 2.3, 0], [1.75, 0, 1, 1.2, 2.3, 0], [0, 0, 4.6, 1.2, 0.6, 2.3]] },
    skyboat: { boxes: [[0, 0, 1.9, 4, 1.12, 0]] },
    marble: { round: 0.5, h: 2.7, tall: true },
    fallen: { boxes: [[0, 0, 0.8, 3.2, 0.78, 0]] },
    gems: { boxes: [[0, 0, 1.3, 1.3, 1.1, 0]] },
    cloudpad: { round: 0.85, h: 0.45, bounce: 10 },
    nest: { round: 1.2, h: 0.75 },
    basket: { boxes: [[0, 0, 1.5, 1.5, 1.05, 0]] },
    blossom: { round: 0.36, h: 3, tall: true },
    oldwall: { boxes: [[0, 0, 0.5, 3, 1.1, 0]] },
    angel: { boxes: [[0, 0, 1.15, 1.15, 0.55, 0], [0, 0, 0.8, 0.7, 1.9, 0.55]], tall: true },
    toadstool: { round: 0.85, h: 1.1 },
    skyrock: { boxes: [[0, 0, 2.1, 2.1, 0.8, 0], [-0.2, 0.2, 1.25, 1.25, 0.72, 0.8]] },
    skylamp: { round: 0.12, h: 2.9, tall: true },
  });

  const hut = (x, z, turn) => at('hut', x, z, turn), lift = (x, z, turn, up) => at('lift', x, z, turn, { up }), booster = (x, z, turn) => at('booster', x, z, turn), zip = (x, y, z, to) => at('zip', x, z, 0, { y, to });
  const place = (o) => ({ half: 16.4, start: { x: 0, z: 3.5 }, walk: CS.MAPS.orbit.walk, ...o });

  Object.assign(CS.MAPS, {
    /* The floor of a child's room, at night. The bed is as high as a house. */
    bedroom: place({
      name: 'Giant bedroom', where: 'in the giant bedroom', load: 'Winding up the toys', line: 'You are as small as a toy, and the toys are awake. Hold the bedroom.',
      props: [
        at('abc', 0.5, -5.9, 8, { look: 0 }),
        at('dollhouse', 9.6, -9.2, -16, { look: 0 }),
        at('dollhouse', -11.2, 9.6, 126, { look: 1 }),
        at('bigbooks', -9.7, -10.1, 24, { look: 0 }), at('bigbooks', 12.2, 5.2, -78, { look: 1 }),
        at('sneaker', 5.5, -2.7, -40, { look: 0 }), at('sneaker', 7.0, -1.45, -40, { look: 1 }),
        at('toycar', -5, 11.6, 74, { look: 0 }), at('toycar', 13, -1.4, 6, { look: 1 }),
        at('pencil', -12.9, -3.2, 8, { look: 0 }), at('pencil', 3.6, 11.9, 104, { look: 1 }), at('pencil', -2.2, -12.4, 97, { look: 2 }),
        at('dice', -4.9, -1.6, 24, { look: 0 }), at('dice', -6.3, -2.5, 60, { look: 1 }), at('dice', 7.4, 12.6, 12, { look: 2 }),
        at('mug', -4.4, -14, 30, { look: 0 }), at('mug', -14.2, 3.8, 200, { look: 1 }),
        at('crayons', 2.6, -12.4, 82, { look: 0 }), at('crayons', -9.4, 14.4, 88, { look: 1 }), at('crayons', 9.2, 0.7, 4, { look: 2 }),
        at('toybot', -10.8, 3.2, 96, { look: 0 }), at('toybot', 14.4, -13.6, -40, { look: 1 }),
        at('duck', 5.9, 6.5, 200, { look: 0 }), at('duck', -13.8, -13.8, 40, { look: 1 }),
        at('spool', 5.6, -6.8, 0, { look: 0 }), at('spool', -5, -5.4, 0, { look: 1 }), at('spool', -5.2, 6.8, 0, { look: 2 }), at('spool', 14.4, -5.6, 0, { look: 3 }),
        at('clock', 4.8, -14.4, -12), at('beachball', 14.3, 9.9, 0, { look: 0 }),
        at('pinlamp', -3, -4.4), at('pinlamp', 4.1, 3.7), at('pinlamp', 11.4, -5.2), at('pinlamp', -8.4, 6.8),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.8, -4.4), at('barrel', -9, 5), at('barrel', 3.4, 9),
        at('pillow', -8.2, -6.2, 20, { look: 0 }), at('pillow', 9.4, 3.4, 14, { look: 1 }), at('pillow', -1.4, 14.4, 5, { look: 2 }),
        hut(11.8, 14.4, 215), lift(5.9, -10.3, -16, 2.9), zip(8.3, 2.8, -8.2, [-3, 0, 2.6]), booster(-9.8, 0.4, 100), booster(-1, -15.2, 10),
      ],
    }),
    /* The widest train in the world, and it has no driver. */
    train: place({
      name: 'Moving train', where: 'on the moving train', load: 'Shovelling the coal', line: 'Next stop: nowhere. Hold the train.',
      props: [
        at('coalbin', 0.5, -5.9, 0),
        at('coach', -9, -9.4, 16, { look: 0 }),
        at('coach', 11.6, 8.2, -112, { look: 1 }),
        at('tanker', 9.8, -9.6, -22, { look: 0 }), at('tanker', -11.6, 9.4, 28, { look: 1 }),
        at('timber', 5.6, -2.6, 62), at('timber', -12.8, -2.4, 6),
        at('trunks', -4.8, -1.5, 24, { look: 0 }), at('trunks', 6.2, 5.8, -30, { look: 1 }), at('trunks', -5.4, -4.2, -8, { look: 2 }), at('trunks', 4.4, 14.4, 20, { look: 3 }), at('trunks', 8.4, 1.6, 6, { look: 4 }),
        at('handcar', -5.2, 12.2, 84), at('handcar', 13.6, -5.8, 8),
        at('semaphore', 7.4, -14.6, -30, { look: 0 }), at('semaphore', -14.6, 13.8, 40, { look: 1 }),
        at('milkcans', 5.4, -6.9, 0), at('milkcans', -8.4, 3.2, 40), at('milkcans', 9.4, 13.4, 80),
        at('trainseat', -2.2, -11.8, 100, { look: 0 }), at('trainseat', 1.6, 12.2, -88, { look: 1 }), at('trainseat', 13.9, 1.2, 180, { look: 0 }),
        at('wheelset', -13.6, 3.6, 70), at('wheelset', 4.6, -13.8, -14),
        at('sleepers', 2.6, -12.2, 82), at('sleepers', 12.6, -1.9, -5), at('sleepers', -5, 6.8, 62),
        at('chimney', -4.6, -14, 0), at('chimney', 14.4, -13.4, 0), at('chimney', -8.6, 14.2, 0),
        at('piano', -14.2, -13.4, 40), at('stationbell', 6.8, 9.8, 200),
        at('trainlamp', -3, -4.4), at('trainlamp', 4.1, 3.7), at('trainlamp', 7, -11.6), at('trainlamp', -7.8, 7.6),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.4, -5), at('barrel', -9.4, 5.4), at('barrel', 3.4, 9),
        at('mailbags', -8.2, -5.2, 30), at('mailbags', 9.6, -1.6, -20), at('mailbags', -2.4, 14.4, 6),
        hut(13.4, 13.9, 225), lift(-5.4, -10.4, 16, 2.9), zip(-7.8, 2.8, -8.6, [4.2, 0, 0.8]), booster(-9.4, 0.2, 90), booster(11.4, 3.4, 200),
      ],
    }),
    /* Nobody has been ill here for a hundred years. Somebody still makes the beds. */
    hospital: place({
      name: 'Haunted hospital', where: 'in the haunted hospital', load: 'Calling the doctor', line: 'Visiting hours are over. Hold the hospital.',
      props: [
        at('optable', 0.5, -5.9, 0),
        at('ward', 9.6, -9.2, -16, { look: 0 }),
        at('ward', -11.2, 9.6, 126, { look: 1 }),
        at('ambulance', 12.8, 4.4, 6),
        at('reception', -9.4, -9.6, 60), at('reception', -13, -3.4, 8),
        at('curtain', -5.4, -2, 24, { look: 0 }), at('curtain', 5.6, -13.2, 78, { look: 1 }), at('curtain', -4.4, 7.2, 62, { look: 2 }), at('curtain', 9.2, 0.8, 4, { look: 3 }),
        at('hospbed', -7.4, -5.2, 30, { look: 0 }), at('hospbed', 7.8, 6.6, 40, { look: 1 }), at('hospbed', -0.8, 14.2, 88, { look: 2 }), at('hospbed', -14.2, 3.6, 4, { look: 3 }),
        at('pillcase', -4.2, -14, 12, { look: 0 }), at('pillcase', -10.6, 3.2, 96, { look: 1 }), at('pillcase', 14.6, -6, -86, { look: 2 }),
        at('xray', 5.4, 9.2, 200, { look: 0 }), at('xray', -13.4, -8, 84, { look: 1 }),
        at('wheelchair', 5.6, -2.9, -40, { look: 0 }), at('wheelchair', -8.2, 2, 100, { look: 1 }), at('wheelchair', 9.6, 12.6, 160, { look: 0 }),
        at('stretcher', 5.6, -6.8, -18, { look: 0 }), at('stretcher', -4, 11.8, 74, { look: 1 }), at('stretcher', 13, -1.6, 10, { look: 0 }),
        at('skeleton', 7, -4.8, -60), at('skeleton', -7.4, 13.8, 150),
        at('drip', -6.4, -6.9, 0), at('drip', 9.6, 8.6, 0), at('drip', 1.4, -8.4, 0),
        at('bigjar', 14.2, -13.6, 0, { look: 0 }), at('bigjar', -14.2, -13.6, 0, { look: 1 }), at('bigjar', 6.8, 14.4, 0, { look: 2 }),
        at('waitseats', -2, -11.8, 97), at('waitseats', 2.2, 12.2, -88), at('waitseats', 2.6, -12.2, 82),
        at('pillbox', 6.4, 4.4, 12, { look: 0 }), at('pillbox', -5.8, 5, 34, { look: 1 }),
        at('medlamp', -3, -4.4), at('medlamp', 4.1, 3.7), at('medlamp', 11.6, -5.2), at('medlamp', -8.6, 6.6),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.8, -4.4), at('barrel', -9.2, 5.2), at('barrel', 3.4, 9),
        hut(12.9, 14, 215), lift(5.9, -10.3, -16, 2.9), zip(8.3, 2.8, -8.2, [-3, 0, 2.6]), booster(-9.8, 0.2, 100), booster(-1, -15.2, 10),
      ],
    }),
    /* The last whistle was hours ago, and nobody went home. */
    stadium: place({
      name: 'Football stadium', where: 'in the football stadium', load: 'Switching on the floodlights', line: 'The match is over, but the fans want more. Hold the pitch.',
      props: [
        at('trophy', 0.5, -5.9, 0),
        at('tvbox', -9, -9.4, 16, { look: 0 }),
        at('tvbox', 11.6, 8.2, -112, { look: 1 }),
        at('goal', 8.8, -9.4, -28), at('goal', -11.4, 9.4, 128),
        at('teambench', -14.4, -2.6, 0, { look: 0 }), at('teambench', 1.6, 14.6, 90, { look: 1 }),
        at('adboard', -2, -11.8, 97, { look: 0 }), at('adboard', 2.6, -12.2, 82, { look: 1 }), at('adboard', 12.6, -1.8, -5, { look: 2 }), at('adboard', -10.2, 2.2, 6, { look: 3 }), at('adboard', 5.8, 11.6, 100, { look: 1 }),
        at('bigball', 5.7, -2.7, 20), at('bigball', -7.6, 12.8, 80),
        at('ballcage', -4.8, -1.6, 24), at('ballcage', 9.2, 0.6, 8), at('ballcage', 5.4, -14, -14),
        at('tacklebag', 5.2, -7, 0, { look: 0 }), at('tacklebag', 6.4, -6.2, 0, { look: 1 }), at('tacklebag', -5.2, 6.4, 0, { look: 2 }), at('tacklebag', -4.3, 7.4, 0, { look: 0 }), at('tacklebag', -8.2, 3.8, 0, { look: 1 }),
        at('podium', 6.4, 5.8, -30), at('podium', -13.6, -13.4, 40),
        at('tvcam', 13.8, -6, -70), at('tvcam', -4.6, -14, 14), at('tvcam', -14, 5.4, 100),
        at('cooler', -5.4, -4.3, -8), at('cooler', 8.8, 13.2, 200),
        at('mower', -2.8, 11.4, 70),
        at('fandrum', 7.8, 2.8, 0, { look: 0 }), at('fandrum', -8.4, 14.6, 0, { look: 1 }), at('fandrum', 14.4, 1.4, 0, { look: 2 }),
        at('foamhand', 13.2, -13.4, -20, { look: 0 }), at('foamhand', -14.6, 13.8, 140, { look: 1 }),
        at('cornerflag', -15.2, -7.2), at('cornerflag', 15.2, 4.2), at('cornerflag', -6.2, 9.6), at('cornerflag', 9.6, -13.8),
        at('pitchlamp', -3, -4.4), at('pitchlamp', 4.1, 3.7), at('pitchlamp', 7, -11.6), at('pitchlamp', -7.8, 7.6),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.4, -4.8), at('barrel', -9.4, 5.6), at('barrel', 3.4, 9),
        at('crashmat', -7.6, -5, 30, { look: 0 }), at('crashmat', 9.4, -2.4, -20, { look: 1 }), at('crashmat', -1.6, 15, 90, { look: 2 }),
        hut(13.4, 13.9, 225), lift(-5.4, -10.4, 16, 2.9), zip(-7.8, 2.8, -8.6, [4.2, 0, 0.8]), booster(-11.6, 0.2, 90), booster(12, 2.6, 200),
      ],
    }),
    /* Green islands above the clouds. You weigh a little less up here, and it is a long way down. */
    islands: place({
      name: 'Sky islands', where: 'on the sky islands', load: 'Catching the wind', line: 'Something is climbing up through the clouds. Hold the island.', pull: 0.82,
      props: [
        at('skygem', 0.5, -5.9),
        at('skyhouse', 9.6, -9.2, -16, { look: 0 }),
        at('skyhouse', -11.2, 9.6, 126, { look: 1 }),
        at('stonegate', -8.8, -9.2, 24, { look: 0 }), at('stonegate', 12.4, 5, -78, { look: 1 }),
        at('skyboat', 5.4, -2.9, -40, { look: 0 }), at('skyboat', -4.6, 12, 74, { look: 1 }),
        at('oldwall', -2, -11.8, 97), at('oldwall', 2.6, -12.2, 82), at('oldwall', -12.8, -2.2, 6), at('oldwall', 9, 0.6, 4),
        at('fallen', 2.6, -2.2, -48), at('fallen', 3.8, 12.2, 104), at('fallen', -7.8, -13.2, 60),
        at('marble', -4.4, -13.8), at('marble', 14.2, -7.4), at('marble', -14, 13.6), at('marble', 6.2, 14.4), at('marble', -10.6, 3.4),
        at('gems', -4.8, -1.5, 24, { look: 0 }), at('gems', 13.4, -2.6, 40, { look: 1 }), at('gems', -5.4, 6.6, 10, { look: 2 }), at('gems', 6.4, -14.2, 30, { look: 3 }),
        at('nest', 5.9, 6.6, 0), at('nest', -14, -13.6, 0),
        at('basket', 5, -6.5, -18, { look: 0 }), at('basket', -13.8, 4.6, 20, { look: 1 }),
        at('blossom', -7.2, 13.8, 0, { look: 0 }), at('blossom', 14.6, 10.4, 0, { look: 1 }), at('blossom', 14.4, -13.8, 0, { look: 2 }), at('blossom', -14.6, -7.6, 0, { look: 3 }),
        at('angel', 8.8, 12.4, 200), at('angel', 2.2, -15, 0),
        at('toadstool', -5.8, -4.6, 0, { look: 0 }), at('toadstool', 9.6, 3.4, 0, { look: 1 }), at('toadstool', 1.4, 14.8, 0, { look: 2 }),
        at('skyrock', -7.6, 2.2, 40), at('skyrock', 7.2, 9.4, 14),
        at('skylamp', -3, -4.4), at('skylamp', 4.1, 3.7), at('skylamp', 11.4, -5.2), at('skylamp', -8.4, 6.8),
        at('barrel', -2.7, -7.7), at('barrel', -2.1, -8.3), at('barrel', 9.8, -4.2), at('barrel', -9.4, 5.2), at('barrel', 3.4, 9),
        at('cloudpad', -8.4, -6.4), at('cloudpad', 9, -1.8), at('cloudpad', -1.6, 14.4),
        hut(12, 14.2, 215), lift(5.9, -10.3, -16, 2.9), zip(8.3, 2.8, -8.2, [-3, 0, 2.6]), booster(-10.4, 0.2, 100), booster(-1, -15.2, 10),
      ],
    }),
  });

  /* Only add at the end: the place in this list travels between phones. */
  CS.PLACES.push('bedroom', 'train', 'hospital', 'stadium', 'islands');

  /* What they do from far away:
       yoyo    a yo-yo as big as a wheel rolls out in a straight line and comes back: step aside twice, or jump over it
       steam   hot steam out of the floor, one row after the other: stand where it does not hiss
       potion  bottles that break, and what was in them stays on the floor for a while
       kick    a football that bounces off everything
       gust    his wings make a storm: stand behind something, or it blows you away     */
  Object.assign(CS.BOSSES, {
    bedroom: { name: 'Big Ted', trick: 'yoyo', minions: 'mini', speed: 0.95, line: 'Big Ted wants to play. Watch his yo-yo: it comes back.' },
    train: { name: 'The Conductor', trick: 'steam', minions: 'runner', line: 'The Conductor wants to see your ticket. Keep away from the steam.' },
    hospital: { name: 'Doctor Dread', trick: 'potion', minions: 'medic', speed: 0.95, line: 'Doctor Dread will see you now. Do not step in his potions.' },
    stadium: { name: 'Captain Kick', trick: 'kick', minions: 'riot', speed: 1.05, line: 'Captain Kick is on the pitch. His ball bounces off everything.' },
    islands: { name: 'Stormbeak', trick: 'gust', minions: 'drone', line: 'Stormbeak is above the clouds. Hide behind something when he flaps his wings.' },
  });

  Object.assign(CS.SECRETS, {
    bedroom: { cam: [-14, 0, 2.4, 2.4], door: [-12, -6.5], hint: 'Somebody forgot it behind a mug as high as a house' },
    train: { cam: [-14.6, 0, -11.9, 2], door: [-9.2, -3], hint: 'Next to the piano that nobody plays' },
    hospital: { cam: [14.4, 0, -11.9, -1.4], door: [-12, -6.2], hint: 'Something in a jar is looking at it' },
    stadium: { cam: [-15.4, 0, 3.4, 1.2], door: [-10.6, -4], hint: 'A cameraman left it on the side of the pitch' },
    islands: { cam: [-14.6, 0, -11.6, 1.6], door: [-7.2, 7.2], hint: 'A big bird collects shiny things' },
  });
})(typeof window === 'undefined' ? globalThis : window);
