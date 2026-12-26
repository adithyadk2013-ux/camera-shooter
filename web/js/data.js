/* Camera Shooter - every number you might want to tune lives in this file.
   Distances are metres, times are seconds, angles are radians. */
(function (root) {
  const CS = (root.CS = root.CS || {});

  CS.VERSION = '2.0';

  /* ---------- small helpers used everywhere ---------- */
  CS.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  CS.lerp = (a, b, t) => a + (b - a) * t;
  /* Frame-rate independent smoothing: higher rate = snappier. */
  CS.damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  CS.wrap = (a) => {
    a = (a + Math.PI) % (Math.PI * 2);
    return a < 0 ? a + Math.PI : a - Math.PI;
  };
  /* Repeatable random numbers, so tests and shared maps always agree. */
  CS.random = (seed) => {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- weapons ----------
     dmg      damage per bullet (or per swing)
     rate     seconds between shots
     spread   how far bullets wander, in radians
     fall     damage starts fading at the first distance and bottoms out at the second
     assist   how forgiving a near miss is, in radians
     kick     how much the view jumps                                            */
  CS.WEAPONS = {
    rifle: { slot: 'primary', name: 'Rifle', dmg: 20, rate: 0.105, auto: true, mag: 30, spare: 150, reload: 1.7, spread: 0.007, bloom: 0.006, fall: [16, 34, 0.6], assist: 0.026, kick: 0.007, shake: 0.12, blurb: 'Fast and steady' },
    shotgun: { slot: 'primary', name: 'Shotgun', dmg: 15, pellets: 8, rate: 0.72, mag: 6, spare: 36, reload: 0.42, shells: true, spread: 0.05, bloom: 0, fall: [4, 14, 0.25], assist: 0.03, kick: 0.045, shake: 0.6, blurb: 'Brutal up close' },
    sniper: { slot: 'primary', name: 'Sniper', dmg: 130, rate: 1.1, mag: 5, spare: 30, reload: 2.2, spread: 0.022, scoped: 0, zoom: 3, pierce: 3, bloom: 0, assist: 0.012, kick: 0.06, shake: 0.7, blurb: 'Scope in, one shot' },
    pistol: { slot: 'secondary', name: 'Pistol', dmg: 34, rate: 0.2, mag: 12, spare: Infinity, reload: 1.1, spread: 0.006, bloom: 0.008, fall: [14, 30, 0.6], assist: 0.03, kick: 0.013, shake: 0.18, blurb: 'Never runs dry' },
    revolver: { slot: 'secondary', name: 'Revolver', dmg: 62, rate: 0.46, mag: 6, spare: Infinity, reload: 1.7, spread: 0.004, bloom: 0.012, fall: [18, 36, 0.7], assist: 0.026, kick: 0.034, shake: 0.4, blurb: 'Slow, heavy hits' },
    katana: { slot: 'melee', name: 'Katana', dmg: 85, rate: 0.52, reach: 3.1, arc: 1.05, assist: 0, kick: 0, shake: 0.12, blurb: 'Wide, long swing' },
    knife: { slot: 'melee', name: 'Knife', dmg: 48, rate: 0.24, reach: 2.3, arc: 0.6, assist: 0, kick: 0, shake: 0.06, blurb: 'Very quick' },
    grenade: { slot: 'utility', name: 'Grenade', dmg: 170, radius: 4.2, rate: 0.7, count: 3, max: 5, blurb: 'Hold to aim, let go to throw' },
    medkit: { slot: 'utility', name: 'Medkit', heal: 45, rate: 0.8, count: 2, max: 4, blurb: 'Heals 45 health' },
    /* You cannot choose this one. It turns up twice in a run of waves, and never in a duel. */
    rocket: { slot: 'special', name: 'Rocket launcher', short: 'Rocket', dmg: 650, radius: 6, launch: 30, rate: 0.9, mag: 1, spare: 2, reload: 1.5, spread: 0.004, bloom: 0, assist: 0.03, kick: 0.07, shake: 1.2, blurb: 'Three rockets, then it is gone' },
    /* These have to be earned: see MISSIONS. */
    uzi: { slot: 'secondary', earn: true, name: 'Uzi', dmg: 14, rate: 0.066, auto: true, mag: 32, spare: 256, reload: 1.3, spread: 0.016, bloom: 0.0045, fall: [9, 22, 0.5], assist: 0.03, kick: 0.006, shake: 0.1, blurb: 'Tiny and very fast' },
    crossbow: { slot: 'primary', earn: true, name: 'Crossbow', dmg: 230, rate: 0.4, mag: 1, spare: 30, reload: 1.05, spread: 0.003, pierce: 2, bloom: 0, assist: 0.03, kick: 0.02, shake: 0.25, blurb: 'One bolt, through two' },
    lmg: { slot: 'primary', earn: true, name: 'Machine gun', dmg: 25, rate: 0.092, auto: true, mag: 100, spare: 200, reload: 3.6, spread: 0.014, bloom: 0.004, fall: [16, 34, 0.6], assist: 0.026, kick: 0.009, shake: 0.2, blurb: '100 bullets in one go' },
    raygun: { slot: 'secondary', earn: true, name: 'Ray gun', dmg: 52, rate: 0.23, auto: true, mag: 20, spare: Infinity, reload: 1.4, spread: 0, pierce: 4, bloom: 0, assist: 0.034, kick: 0.012, shake: 0.2, blurb: 'Burns through a crowd' },
    gold: { slot: 'secondary', earn: true, name: 'Gold revolver', short: 'Gold gun', dmg: 98, rate: 0.42, mag: 6, spare: Infinity, reload: 1.4, spread: 0.003, pierce: 2, bloom: 0.01, fall: [20, 38, 0.8], assist: 0.028, kick: 0.036, shake: 0.45, blurb: 'Shiny, and hits like a truck' },
  };
  CS.WEAPON_IDS = Object.keys(CS.WEAPONS); /* Their order travels between phones, so only add at the end. */
  CS.EARNED = CS.WEAPON_IDS.filter((id) => CS.WEAPONS[id].earn);
  CS.ROCKET_WAVES = [2, 4];
  CS.DUEL_ROUNDS = 5;
  /* Where the two of you stand when a round starts. A bot takes the last one. */
  CS.DUEL_SPOTS = [{ x: 1.6, z: 7.6, yaw: 0 }, { x: -1.6, z: -9.2, yaw: Math.PI }, { x: -1.2, z: -9.4, yaw: 0 }];
  CS.SLOTS = [
    { id: 'primary', name: 'Primary', picks: ['rifle', 'shotgun', 'sniper', 'crossbow', 'lmg'] },
    { id: 'secondary', name: 'Secondary', picks: ['pistol', 'revolver', 'uzi', 'raygun', 'gold'] },
    { id: 'melee', name: 'Melee', picks: ['katana', 'knife'] },
    { id: 'utility', name: 'Utility', picks: ['grenade', 'medkit'] },
  ];

  /* The order you go through them while playing: long guns, handguns, blades, and the rocket launcher last. */
  CS.CYCLE = [...CS.SLOTS.slice(0, 3).flatMap((s) => s.picks), 'rocket'];

  /* ---------- enemies ----------
     zones are the parts a bullet can hit, in the enemy's own space (it faces +z).
     Each is a line from a to b with a thickness r. mul is the damage multiplier.  */
  const two = (zone) => [zone, { ...zone, a: [-zone.a[0], zone.a[1], zone.a[2]], b: [-zone.b[0], zone.b[1], zone.b[2]] }];
  const ball = (part, x, y, z, r, mul) => ({ part, a: [x, y, z], b: [x, y, z], r, mul });
  const rod = (part, a, b, r, mul) => ({ part, a, b, r, mul });

  CS.ENEMIES = {
    zombie: {
      name: 'Zombie', hp: 100, speed: 1.05, dmg: 14, size: 0.36, height: 1.8, points: 100,
      reach: 1.55, windup: 0.5, swing: 1.25, rise: 1.3, stun: 55,
      zones: [ball('head', 0, 1.635, 0.18, 0.165, 2), rod('body', [0, 0.95, 0], [0, 1.34, 0.05], 0.235, 1), rod('legs', [0, 0.12, 0], [0, 0.85, 0], 0.2, 0.8), ...two(rod('arm', [0.2, 1.4, 0.1], [0.19, 1.16, 0.6], 0.085, 0.6))],
    },
    runner: {
      name: 'Runner', hp: 55, speed: 2.7, dmg: 9, size: 0.34, height: 1.5, points: 120,
      reach: 1.45, windup: 0.28, swing: 0.8, rise: 0.8, stun: 30,
      zones: [ball('head', 0, 1.38, 0.43, 0.165, 2), rod('body', [0, 0.88, 0], [0, 1.2, 0.25], 0.21, 1), rod('legs', [0, 0.12, 0], [0, 0.75, 0], 0.2, 0.8), ...two(rod('arm', [0.2, 1.24, 0.22], [0.3, 0.8, 0.58], 0.08, 0.6))],
    },
    drone: {
      name: 'Drone', hp: 40, speed: 2.1, dmg: 8, size: 0.4, height: 0.5, points: 80, flies: 2.1,
      range: 6.5, charge: 0.75, pause: 2.4, rise: 1, stun: 999,
      zones: [ball('eye', 0, -0.02, 0.2, 0.13, 2), ball('body', 0, 0, 0, 0.29, 1), rod('rotor', [-0.46, 0.06, -0.4], [0.46, 0.06, 0.4], 0.13, 0.8), rod('rotor', [-0.46, 0.06, 0.4], [0.46, 0.06, -0.4], 0.13, 0.8)],
    },
    brute: {
      name: 'Brute', hp: 300, speed: 0.72, dmg: 28, size: 0.62, height: 2.4, points: 260,
      reach: 2.1, windup: 0.85, swing: 1.9, slam: 3.2, rise: 1.1, stun: 140,
      zones: [ball('head', 0, 2, 0.42, 0.2, 2), rod('body', [0, 1.15, 0], [0, 1.72, 0.06], 0.5, 0.85), ...two(rod('legs', [0.24, 0.14, 0], [0.22, 0.95, 0], 0.2, 0.7)), ...two(rod('arm', [0.62, 1.8, 0.06], [0.82, 0.78, 0.26], 0.2, 0.5))],
    },
    boss: {
      name: 'Scrap Titan', hp: 1500, speed: 0.95, dmg: 36, size: 1, height: 3.6, points: 1500, scale: 1.5,
      reach: 3.1, windup: 1, swing: 2.1, slam: 4.6, rise: 1.6, stun: 9999,
      zones: [ball('head', 0, 2, 0.42, 0.2, 2), ball('core', 0, 1.46, 0.5, 0.19, 2.5), rod('body', [0, 1.15, 0], [0, 1.72, 0.06], 0.5, 0.75), ...two(rod('legs', [0.24, 0.14, 0], [0.22, 0.95, 0], 0.2, 0.6)), ...two(rod('arm', [0.62, 1.8, 0.06], [0.82, 0.78, 0.26], 0.2, 0.4))],
    },
    /* Bots and real opponents share one human body. */
    human: {
      name: 'Player', hp: 100, speed: 2.4, dmg: 8, size: 0.34, height: 1.82, points: 0, rise: 0.4, stun: 9999,
      zones: [ball('head', 0, 1.64, 0.06, 0.155, 2), rod('body', [0, 1, 0], [0, 1.38, 0], 0.23, 1), rod('legs', [0, 0.12, 0], [0, 0.85, 0], 0.19, 0.8), ...two(rod('arm', [0.2, 1.42, 0.02], [0.07, 1.31, 0.5], 0.08, 0.7))],
    },
  };
  CS.ENEMY_IDS = Object.keys(CS.ENEMIES);

  CS.LEVELS = [
    { id: 'easy', name: 'Easy', dmg: 0.55, count: 0.8, speed: 0.9, bot: 0.55 },
    { id: 'normal', name: 'Normal', dmg: 1, count: 1, speed: 1, bot: 1 },
    { id: 'hard', name: 'Hard', dmg: 1.4, count: 1.25, speed: 1.12, bot: 1.6 },
  ];

  /* ---------- upgrades offered after each wave ---------- */
  CS.PERKS = [
    { id: 'damage', name: 'Hollow points', text: '+20% gun damage', apply: (m) => { m.dmg += 0.2; } },
    { id: 'reload', name: 'Fast hands', text: 'Reload 30% faster', apply: (m) => { m.reload *= 0.7; } },
    { id: 'mag', name: 'Long magazine', text: '+40% bullets per magazine', apply: (m) => { m.mag += 0.4; } },
    { id: 'health', name: 'Thick jacket', text: '+25 maximum health', apply: (m, p) => { p.maxHp += 25; p.hp = Math.min(p.maxHp, p.hp + 25); } },
    { id: 'leech', name: 'Second wind', text: 'Each kill heals 4 health', apply: (m) => { m.leech += 4; } },
    { id: 'head', name: 'Sharp eye', text: 'Headshots hit 35% harder', apply: (m) => { m.head += 0.35; } },
    { id: 'blast', name: 'Heavy blast', text: 'Bigger blasts, +1 grenade or medkit', apply: (m, p) => { m.blast += 0.25; p.addUtility(1); } },
    { id: 'speed', name: 'Light boots', text: 'Move 15% faster', apply: (m) => { m.speed += 0.15; } },
  ];

  /* ---------- the places ----------
     A prop is something you see. Its boxes are what stops feet and bullets, in the
     prop's own space, so the two always match. Boxes are [x, z, width, depth, height, y].
     You can stand on anything you can jump onto, except what is marked tall. */
  CS.PROPS = {
    crate: { boxes: [[0, 0, 1, 1, 1, 0]] },
    bus: { boxes: [[0, 0, 2.5, 9.2, 2.85, 0.12]] },
    car: { boxes: [[0, 0, 1.78, 4.3, 0.78, 0.1], [0, 0.22, 1.5, 2.05, 0.5, 0.88]] },
    van: { boxes: [[0, 0.62, 2, 3.9, 2.1, 0.12], [0, -1.95, 1.9, 1.3, 1, 0.12]] },
    /* A broken brick wall, in steps. */
    wall: { boxes: [[0, -2.5, 0.42, 1.1, 2.5, 0], [0, -1.45, 0.42, 1, 2.1, 0], [0, -0.45, 0.42, 1, 1.35, 0], [0, 0.5, 0.42, 0.9, 0.7, 0], [0, 1.5, 0.42, 1.1, 1.6, 0], [0, 2.55, 0.42, 1, 2.3, 0]] },
    barrier: { boxes: [[0, 0, 0.6, 2.2, 0.84, 0]] },
    barrel: { round: 0.3, h: 0.92, hp: 30, blast: true },
    tree: { round: 0.22, h: 2.5, tall: true },
    /* A goods wagon stands on its wheels, so you can see and shoot under it, but not walk under it. */
    wagon: { boxes: [[0, 0, 2.7, 9.4, 2.72, 0.95], [0, -3.1, 2, 2.3, 0.95, 0], [0, 3.1, 2, 2.3, 0.95, 0]] },
    container: { boxes: [[0, 0, 2.44, 6.06, 2.59, 0]] },
    logs: { boxes: [[0, 0, 1.68, 3.4, 0.54, 0], [0, 0, 1.12, 3.4, 0.49, 0.54], [0, 0, 0.56, 3.4, 0.49, 1.03]] },
    snowbank: { boxes: [[0, 0, 1.3, 3.3, 0.55, 0], [0, 0, 0.72, 2.5, 0.33, 0.55]] },
    lamp: { round: 0.09, h: 3.7, tall: true },
    pine: { round: 0.2, h: 2.1, tall: true },
    /* Jump on these and they throw you up. */
    tyres: { round: 0.6, h: 0.62, bounce: 9 },
    /* Desert town. */
    well: { round: 0.95, h: 0.82 },
    house: { boxes: [[0, 0, 4.6, 3.8, 2.9, 0], [-1.55, 2.45, 1.3, 1.1, 1.4, 0]] },
    adobe: { boxes: [[0, -2.4, 0.5, 1.2, 2.3, 0], [0, -1.3, 0.5, 1, 1.5, 0], [0, -0.35, 0.5, 0.9, 0.75, 0], [0, 0.9, 0.5, 1.6, 1.1, 0], [0, 2.25, 0.5, 1.1, 1.9, 0]] },
    stall: { boxes: [[0, 0, 2.3, 0.95, 0.95, 0]] },
    sandbags: { boxes: [[0, 0, 0.75, 2.6, 0.84, 0]] },
    blocks: { boxes: [[0, 0, 1.7, 1.7, 0.62, 0], [-0.22, 0.2, 1.1, 1.1, 0.55, 0.62]] },
    pillar: { round: 0.42, h: 3.3, tall: true },
    cactus: { round: 0.2, h: 1.9, tall: true },
    palm: { round: 0.2, h: 2.6, tall: true },
  };

  const deg = Math.PI / 180;
  const at = (kind, x, z, turn = 0, more = {}) => ({ kind, x, z, rot: turn * deg, y: 0, size: 1, ...more });

  CS.MAPS = {
    /* The wasteland. It keeps the lanes of the original arena: a crate in the
       middle of the road, big cover to the left and right, and more behind you. */
    arena: {
      name: 'Wasteland',
      where: 'in the wasteland',
      load: 'Raising the fog',
      line: 'Something is walking out of the fog. Hold the road.',
      half: 16.4,
      start: { x: 0, z: 3.5 },
      /* Who walks about behind the menu: kind, from x z, to x z, speed, looks. */
      walk: [['zombie', 1.5, -9.5, 1.9, 0.4, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3.4, -15.2, 4.2, -5.5, 0.3, 4], ['zombie', -1, -13, 0.6, -3, 0.38, 21], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('crate', 0.4, -5.2, 12, { size: 1.35 }),
        at('bus', -8.6, -8.6, 74),
        at('car', 6.6, -7.6, 38, { color: 'rust' }),
        at('van', 11.2, -11.6, -28, { color: 'white' }),
        at('wall', -12.4, 1.4, 4),
        at('wall', 12.6, 0.6, -6),
        at('car', 1.2, 10.8, 96, { color: 'blue' }),
        at('crate', -4.6, -2.4, 20, { size: 1.25 }),
        at('crate', -5.9, -3, -8, { size: 1.05 }),
        at('crate', -5.1, -2.65, 41, { size: 0.85, y: 1.25 }),
        at('crate', 5.6, -1.8, -15, { size: 1.35 }),
        at('crate', -5.6, 5.8, 30, { size: 1.2 }),
        at('crate', 6.4, 6.4, -22, { size: 1.35 }),
        at('barrier', -2, -11.8, 98),
        at('barrier', 2, -12.2, 82),
        at('barrier', -9.4, 8.8, 100),
        at('barrier', 10, 7.4, 8),
        at('car', -10.6, 12.4, -25, { color: 'green' }),
        at('tree', -4.2, -13.6, 0, { look: 1 }),
        at('tree', 6.1, -13.9, 0, { look: 2 }),
        at('tree', 13.4, -5.6, 0, { look: 3 }),
        at('tree', -13.6, -3.6, 0, { look: 4 }),
        at('tree', 6.6, 13.2, 0, { look: 5 }),
        at('barrel', -2.6, -7.2),
        at('barrel', -2, -7.8),
        at('barrel', 9.4, -4.6),
        at('barrel', -9, 5.2),
        at('barrel', 4.6, 9),
        /* Ways up: tyres or crates to the roof of the bus, tyres to the van. */
        at('tyres', -5.4, -5.5),
        at('crate', -11.4, -5.4, 74, { size: 1.35 }),
        at('crate', -11.3, -5.5, 58, { size: 0.95, y: 1.35 }),
        at('tyres', 9.2, -9.2),
        at('tyres', 9.6, 3.6),
      ],
    },
    /* A railway yard in deep snow. Two tracks run past you, with wagons left on them. */
    station: {
      name: 'Snow station',
      where: 'at the snow station',
      load: 'Letting it snow',
      line: 'Something is coming down the tracks. Hold the station.',
      half: 16.4,
      start: { x: 0, z: 3.5 },
      tracks: [-6.6, 7.2],
      walk: [['zombie', 1.7, -9.5, 2, 0.2, 0.42, 3], ['zombie', 4, -12.5, 3.5, -1.8, 0.36, 12], ['brute', 2.6, -15.2, 3.4, -6.4, 0.3, 4], ['runner', -1.6, -13, -0.6, -3.4, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('logs', 0.5, -5.6, 81),
        at('wagon', -6.6, -7.8, 0, { color: 'rust' }),
        at('wagon', 8.1, -9.4, 17, { color: 'green' }),
        at('container', 12, 2.6, 9, { color: 'blue' }),
        at('container', 12.2, 1.2, 4, { color: 'rust', y: 2.59 }),
        at('container', -11.6, 4.6, 82, { color: 'orange' }),
        at('wagon', 1.4, 12.2, 90, { color: 'grey' }),
        at('crate', 4.9, -2.1, -15, { size: 1.35 }),
        at('crate', -4.2, -0.9, 20, { size: 1.25 }),
        at('crate', -5.5, -1.3, -8, { size: 1.05 }),
        at('crate', -4.7, -1.1, 41, { size: 0.85, y: 1.25 }),
        at('crate', 5.9, 5.8, -22, { size: 1.3 }),
        at('logs', -5.4, 7.6, 24),
        at('snowbank', -2, -12, 96),
        at('snowbank', 2.6, -12.6, 80),
        at('snowbank', 10.6, 8.6, 12),
        at('snowbank', -12.2, -2.4, 6),
        at('van', -11.4, 11.6, 35),
        at('lamp', -3, -4.6, 90),
        at('lamp', 3.5, 4.4, -90),
        at('lamp', 11.6, -3.2, -120),
        at('lamp', -8.6, 9.6, 60),
        at('pine', -4.3, -15, 0, { look: 1 }),
        at('pine', -13.8, -7.6, 0, { look: 2 }),
        at('pine', 14.3, -14, 0, { look: 3 }),
        at('pine', 13.6, 13.2, 0, { look: 4 }),
        at('pine', -14.4, 14.6, 0, { look: 5 }),
        at('barrel', -2.7, -7.6),
        at('barrel', -2.1, -8.2),
        at('barrel', 9.2, -2.4),
        at('barrel', -8.9, 2.2),
        at('barrel', 4.4, 9.2),
        /* Ways up: a crate to the container, and from there to the wagon roofs. */
        at('crate', 9.9, 4.7, 9, { size: 1.35 }),
        at('crate', -9.3, 6.6, -8, { size: 1.35 }),
        at('tyres', 12.3, 4.95, 0, { size: 0.75, y: 2.59 }),
        at('tyres', -4.2, -5.6),
        at('tyres', 5.6, -6.2),
        at('tyres', 3.4, 9.9),
      ],
    },
    /* A little town in the desert, half buried. Made for climbing: low roofs, steps and tyres. */
    desert: {
      name: 'Desert town',
      where: 'in the desert town',
      load: 'Heating up the sand',
      line: 'Something is digging its way out of the sand. Hold the town.',
      half: 16.4,
      start: { x: 0, z: 3.5 },
      walk: [['zombie', 1.7, -9.7, 2.3, 0.3, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3.4, -15.2, 4, -6.2, 0.3, 4], ['runner', -1.4, -13, -0.6, -3.2, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('well', 0.5, -5.7),
        at('house', -8.4, -8.4, 16, { look: 0 }),
        at('house', 9.4, -9.8, -18, { look: 1 }),
        at('house', 12.4, 4, -84, { look: 2 }),
        at('house', -11.6, 9.6, 118, { look: 3 }),
        at('adobe', -12.3, 0.8, 5),
        at('adobe', 1.6, 12.2, 93),
        at('stall', 5.1, -2.6, -16, { color: 'red' }),
        at('stall', -5.4, 6.3, 30, { color: 'blue' }),
        at('crate', -4.3, -1.7, 20, { size: 1.2 }),
        at('crate', -5.6, -2.3, -8, { size: 1.3 }),
        at('crate', -5.5, -2.4, 33, { size: 0.85, y: 1.3 }),
        at('crate', 9.7, 3, 6, { size: 1.35 }),
        at('crate', 6.2, -8.6, -18, { size: 1.3 }),
        at('blocks', 5.7, 6.2, 24),
        at('blocks', -11.6, -4.2, -12),
        at('blocks', 3.9, -13, 40),
        at('sandbags', -2, -11.6, 97),
        at('sandbags', 9.8, 9.6, 34),
        at('sandbags', -8.6, 3.1, 84),
        at('car', 6, 11.4, 62, { color: 'rust' }),
        at('van', 13.2, -3.2, 172),
        at('pillar', -4.2, -13.6, 0, { look: 1 }),
        at('pillar', 5.9, -14.6, 0, { look: 2 }),
        at('pillar', -13.8, -12.6, 0, { look: 3 }),
        at('cactus', 3, -9.6, 40, { look: 1 }),
        at('cactus', -13.6, 4.8, 120, { look: 2 }),
        at('cactus', 14.4, 12.4, 200, { look: 3 }),
        at('cactus', -3.4, 10.6, 80, { look: 4 }),
        at('palm', -4.9, -10.4, 0, { look: 1 }),
        at('palm', 13.9, -13.4, 0, { look: 2 }),
        at('palm', 8.6, 13.8, 0, { look: 3 }),
        at('palm', -14, 14, 0, { look: 4 }),
        at('lamp', 4.1, 3.7, -90),
        at('lamp', -3, -4.4, 90),
        at('lamp', 11, -5.6, -150),
        at('lamp', -7.4, 9.8, 40),
        at('barrel', -2.7, -7.7),
        at('barrel', -2.1, -8.3),
        at('barrel', 9.4, -5.2),
        at('barrel', -9.6, 5.2),
        at('barrel', 3.4, 9),
        at('tyres', -5.2, -5.4),
        at('tyres', 7.6, 1.2),
        at('tyres', -8.6, 12.4),
      ],
    },
    /* Camera mode: a few crates standing on your real floor, like the original. */
    camera: {
      half: 0,
      start: { x: 0, z: 0 },
      props: [-70, 18, 105, 190].map((a, i) => {
        const far = 4 + (i % 2) * 2;
        return at('crate', +(Math.sin(a * deg) * far).toFixed(2), +(-Math.cos(a * deg) * far).toFixed(2), a + 20, { size: 1.05 });
      }),
    },
  };

  /* The maps you can choose, in order. Their place in this list travels between phones, so only add at the end. */
  CS.PLACES = ['arena', 'station', 'desert'];

  /* Turns the props of a map into the solid shapes the rules work with. */
  CS.makeSolids = (props) => {
    const list = [];
    props.forEach((p, n) => {
      const def = CS.PROPS[p.kind], c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), k = p.size || 1, y = p.y || 0;
      const base = { prop: n, kind: p.kind, c, s, gone: false, hp: def.hp || 0, full: def.hp || 0, blast: Boolean(def.blast), tall: Boolean(def.tall), bounce: def.bounce || 0, round: 0, hw: 0, hd: 0 };
      if (def.round) list.push({ ...base, x: p.x, z: p.z, round: def.round * k, hw: def.round * k, hd: def.round * k, y0: y, y1: y + def.h * k });
      else for (const [bx, bz, w, d, h, by] of def.boxes) list.push({ ...base, x: p.x + (bx * c + bz * s) * k, z: p.z + (-bx * s + bz * c) * k, hw: (w * k) / 2, hd: (d * k) / 2, y0: y + by * k, y1: y + (by + h) * k });
    });
    list.forEach((s, i) => { s.id = i; });
    return list;
  };

  /* Names are typed by people and arrive from other phones, so tidy them once. */
  CS.cleanName = (text, fallback = 'Player') => {
    const s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 12);
    return s || fallback;
  };

  /* ---------- accounts ---------- */
  /* Firebase signs people in with an email address, so a username travels as one that can never exist
     (example.com belongs to nobody). It keeps every address unique, which is what keeps usernames unique.
     online/database.rules.json has the same ending.                                                  */
  CS.NAMES_AT = '@camera-shooter.example.com';
  /* What is wrong with this username? '' when it is fine. Names that start with Guest are for people without an account. */
  CS.nameFault = (text) => {
    const s = String(text || '');
    if (s.length < 3 || s.length > 12) return 'A username has 3 to 12 letters or numbers.';
    if (!/^[A-Za-z0-9_]+$/.test(s)) return 'Use only letters, numbers and _ in a username.';
    if (/^guest/i.test(s)) return 'A username cannot start with Guest.';
    return '';
  };
  CS.guestName = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'Guest' + (1000 + (h % 9000)); };

  /* ---------- awards and missions ---------- */
  CS.AWARDS = [
    ['First Blood', 'Beat your first enemy'], ['Squad Up', 'Play with a friend'], ['Survivor', 'Reach wave 5'], ['Night Shift', 'Reach wave 10'],
    ['Headhunter', '10 headshots in one game'], ['Slayer', '50 kills in one game'], ['Unstoppable', '20 kills in a row without being hit'], ['Not a Scratch', 'Clear wave 3 or later without being hit'],
    ['Boss Down', 'Beat the Scrap Titan'], ['Big Bang', 'Beat 5 enemies with one blast'], ['Roof Party', 'Beat 10 enemies from up high in one game'], ['Blade Master', '15 kills with a katana or knife in one game'],
    ['Duelist', 'Win a duel'], ['Flawless', 'Win a duel without losing a round'], ['Regular', 'Play 20 games'], ['New Toy', 'Unlock a new gun'], ['Collector', 'Unlock the Uzi, the crossbow, the machine gun and the ray gun'],
  ];
  /* Finish every mission of a gun and it is yours. k is what is counted, n how much of it you need.
     A finished one is kept among the awards as its gun and number (uzi1), which every version of the app keeps safe. */
  CS.MISSIONS = {
    uzi: [{ k: 'kills', n: 75, text: 'Beat 75 enemies' }, { k: 'heads', n: 25, text: 'Make 25 headshots' }, { k: 'wave', n: 4, text: 'Reach wave 4' }],
    crossbow: [{ k: 'sniper', n: 30, text: 'Beat 30 enemies with the sniper' }, { k: 'blades', n: 20, text: 'Beat 20 enemies with the katana or knife' }, { k: 'duels', n: 3, text: 'Win 3 duels' }],
    lmg: [{ k: 'high', n: 30, text: 'Beat 30 enemies while standing on something' }, { k: 'blast', n: 4, text: 'Beat 4 enemies with one blast' }, { k: 'boss', n: 1, text: 'Beat the Scrap Titan in wave 5' }],
    raygun: [{ k: 'drones', n: 30, text: 'Shoot down 30 drones' }, { k: 'kills', n: 500, text: 'Beat 500 enemies' }, { k: 'wave', n: 10, text: 'Reach wave 10' }],
    gold: [{ k: 'awards', n: 10, text: 'Earn 10 awards' }],
  };
  CS.TALLY = ['heads', 'sniper', 'blades', 'high', 'blast', 'boss', 'drones'];
  CS.awardsIn = (got) => CS.AWARDS.filter(([name]) => got.includes(name)).length;
  /* How far along each mission of a gun is. save: { best, total, tally, got } */
  CS.progressOf = (id, save) => {
    const have = { ...save.tally, ...save.total, wave: save.best.wave, awards: CS.awardsIn(save.got) };
    return CS.MISSIONS[id].map((m, i) => { const tag = id + (i + 1), done = save.got.includes(tag) || (have[m.k] || 0) >= m.n; return { ...m, tag, done, at: done ? m.n : have[m.k] || 0 }; });
  };
  CS.earnedGuns = (save) => CS.EARNED.filter((id) => CS.progressOf(id, save).every((m) => m.done));

  /* Everything that belongs to a player rather than to a phone, with anything odd put right. */
  const count = (v) => (Number.isFinite(+v) && +v > 0 ? Math.min(Math.round(+v), 1e7) : 0);
  CS.tidySave = (p) => {
    p = p && typeof p === 'object' ? p : {};
    const best = p.best || {}, total = p.total || {}, tally = p.tally || {}, mine = p.loadout || {};
    const s = {
      best: { wave: count(best.wave), score: count(best.score), at: count(best.at) || count(best.wave) },
      total: { kills: count(total.kills), duels: count(total.duels), games: count(total.games) },
      tally: Object.fromEntries(CS.TALLY.map((k) => [k, count(tally[k])])),
      got: Array.isArray(p.got) ? [...new Set(p.got.filter((g) => typeof g === 'string' && g.length < 40))].slice(0, 80) : [],
      look: Number.isInteger(+p.look) && p.look >= 0 && p.look < 8 ? +p.look : 0,
      loadout: {},
      when: Number.isFinite(p.when) ? p.when : 0,
    };
    for (const id of CS.EARNED) for (const m of CS.progressOf(id, s)) if (m.done && !s.got.includes(m.tag)) s.got.push(m.tag);
    const open = CS.earnedGuns(s);
    for (const { id, picks } of CS.SLOTS) { const w = mine[id]; s.loadout[id] = picks.includes(w) && (!CS.WEAPONS[w].earn || open.includes(w)) ? w : picks[0]; }
    return s;
  };
  /* The same account may have been played on two phones: keep the best of both, and the newest choices.
     a is this phone and b the account, which also wins when neither was changed since. */
  CS.mergeSaves = (a, b) => {
    a = CS.tidySave(a); b = CS.tidySave(b);
    const top = b.best.score > a.best.score ? b.best : a.best, last = b.when >= a.when ? b : a, most = (k) => Math.max(a.total[k], b.total[k]);
    const tally = Object.fromEntries(CS.TALLY.map((k) => [k, Math.max(a.tally[k], b.tally[k])]));
    return { best: { wave: Math.max(a.best.wave, b.best.wave), score: top.score, at: top.at }, total: { kills: most('kills'), duels: most('duels'), games: most('games') }, tally, got: [...new Set([...a.got, ...b.got])], look: last.look, loadout: last.loadout, when: last.when };
  };
})(typeof window === 'undefined' ? globalThis : window);
