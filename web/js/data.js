/* Camera Shooter - every number you might want to tune lives in this file.
   Distances are metres, times are seconds, angles are radians. */
(function (root) {
  const CS = (root.CS = root.CS || {});

  CS.VERSION = '4.5.0';
  /* Whose game this is: a name to show. What the owner may do is decided in the database, not here. */
  CS.OWNER = 'BLOXER';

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
     zoom     how much closer things look while you aim. glass: you look through a scope
     kick     how much the view jumps                                            */
  CS.WEAPONS = {
    rifle: { slot: 'primary', name: 'Rifle', dmg: 20, rate: 0.105, auto: true, mag: 30, spare: 150, reload: 1.7, spread: 0.007, zoom: 1.5, bloom: 0.006, fall: [16, 34, 0.6], assist: 0.026, kick: 0.007, shake: 0.12, blurb: 'Fast and steady' },
    shotgun: { slot: 'primary', name: 'Shotgun', dmg: 15, pellets: 8, rate: 0.72, mag: 6, spare: 36, reload: 0.42, shells: true, spread: 0.05, zoom: 1.25, bloom: 0, fall: [4, 14, 0.25], assist: 0.03, kick: 0.045, shake: 0.6, blurb: 'Brutal up close' },
    sniper: { slot: 'primary', name: 'Sniper', dmg: 130, rate: 1.1, mag: 5, spare: 30, reload: 2.2, spread: 0.022, scoped: 0, zoom: 3, glass: true, pierce: 3, bloom: 0, assist: 0.012, kick: 0.06, shake: 0.7, blurb: 'Scope in, one shot' },
    pistol: { slot: 'secondary', name: 'Pistol', dmg: 34, rate: 0.2, mag: 12, spare: Infinity, reload: 1.1, spread: 0.006, zoom: 1.3, bloom: 0.008, fall: [14, 30, 0.6], assist: 0.03, kick: 0.013, shake: 0.18, blurb: 'Never runs dry' },
    revolver: { slot: 'secondary', name: 'Revolver', dmg: 62, rate: 0.46, mag: 6, spare: Infinity, reload: 1.7, spread: 0.004, zoom: 1.35, bloom: 0.012, fall: [18, 36, 0.7], assist: 0.026, kick: 0.034, shake: 0.4, blurb: 'Slow, heavy hits' },
    katana: { slot: 'melee', name: 'Katana', dmg: 85, rate: 0.52, reach: 3.1, arc: 1.05, assist: 0, kick: 0, shake: 0.12, blurb: 'Wide, long swing' },
    knife: { slot: 'melee', name: 'Knife', dmg: 48, rate: 0.24, reach: 2.3, arc: 0.6, assist: 0, kick: 0, shake: 0.06, blurb: 'Very quick' },
    grenade: { slot: 'utility', name: 'Grenade', dmg: 170, radius: 4.2, rate: 0.7, count: 3, max: 5, blurb: 'Hold to aim, let go to throw' },
    medkit: { slot: 'utility', name: 'Medkit', heal: 45, rate: 0.8, count: 2, max: 4, blurb: 'Heals 45 health' },
    /* You cannot choose this one. It turns up twice in a run of waves, and never in a duel. */
    rocket: { slot: 'special', name: 'Rocket launcher', short: 'Rocket', dmg: 650, radius: 6, launch: 30, rate: 0.9, mag: 1, spare: 2, reload: 1.5, spread: 0.004, zoom: 1.35, bloom: 0, assist: 0.03, kick: 0.07, shake: 1.2, blurb: 'Three rockets, then it is gone' },
    /* These have to be earned: see MISSIONS. */
    uzi: { slot: 'secondary', earn: true, name: 'Uzi', dmg: 14, rate: 0.066, auto: true, mag: 32, spare: 256, reload: 1.3, spread: 0.016, zoom: 1.3, bloom: 0.0045, fall: [9, 22, 0.5], assist: 0.03, kick: 0.006, shake: 0.1, blurb: 'Tiny and very fast' },
    crossbow: { slot: 'primary', earn: true, name: 'Crossbow', dmg: 230, rate: 0.4, mag: 1, spare: 30, reload: 1.05, spread: 0.003, zoom: 1.7, pierce: 2, bloom: 0, assist: 0.03, kick: 0.02, shake: 0.25, blurb: 'One bolt, through two' },
    lmg: { slot: 'primary', earn: true, name: 'Machine gun', dmg: 25, rate: 0.092, auto: true, mag: 100, spare: 200, reload: 3.6, spread: 0.014, zoom: 1.45, bloom: 0.004, fall: [16, 34, 0.6], assist: 0.026, kick: 0.009, shake: 0.2, blurb: '100 bullets in one go' },
    raygun: { slot: 'secondary', earn: true, name: 'Ray gun', dmg: 52, rate: 0.23, auto: true, mag: 20, spare: Infinity, reload: 1.4, spread: 0, zoom: 1.35, pierce: 4, bloom: 0, assist: 0.034, kick: 0.012, shake: 0.2, blurb: 'Burns through a crowd' },
    gold: { slot: 'secondary', earn: true, name: 'Gold revolver', short: 'Gold gun', dmg: 98, rate: 0.42, mag: 6, spare: Infinity, reload: 1.4, spread: 0.003, zoom: 1.35, pierce: 2, bloom: 0.01, fall: [20, 38, 0.8], assist: 0.028, kick: 0.036, shake: 0.45, blurb: 'Shiny, and hits like a truck' },
    arx: { slot: 'primary', earn: true, vs: 0.75, name: 'ARX', dmg: 42, rate: 0.082, auto: true, mag: 50, spare: 350, reload: 1.2, spread: 0.003, zoom: 1.7, bloom: 0.0025, pierce: 2, fall: [30, 60, 0.85], assist: 0.03, kick: 0.005, shake: 0.14, blurb: 'The best gun there is' },
    /* These are for sale: see GOODS in progress.js.
       vs      how much of the damage counts against a person, to keep duels fair
       burst   bullets for one press, gap seconds apart
       cone    how far a flame reaches. It hurts everything in front of you
       burn    damage per second, and for how long
       spin    seconds before the barrels are fast enough to fire                  */
    burst: { slot: 'primary', shop: true, name: 'Burst rifle', dmg: 27, burst: 3, gap: 0.055, rate: 0.34, auto: true, mag: 36, spare: 180, reload: 1.5, spread: 0.004, zoom: 1.6, bloom: 0.003, fall: [20, 42, 0.7], assist: 0.026, kick: 0.008, shake: 0.14, blurb: 'Three bullets at a time' },
    double: { slot: 'primary', shop: true, vs: 0.55, name: 'Double barrel', dmg: 17, pellets: 14, rate: 0.28, mag: 2, spare: 60, reload: 1.35, spread: 0.075, zoom: 1.2, bloom: 0, fall: [4, 13, 0.2], assist: 0.03, kick: 0.07, shake: 0.9, blurb: 'Two huge shots, then reload' },
    flame: { slot: 'primary', shop: true, vs: 0.7, name: 'Flamethrower', short: 'Flame', dmg: 11, rate: 0.07, auto: true, cone: 7.5, arc: 0.26, burn: [28, 2.4], mag: 120, spare: 240, reload: 2.3, spread: 0, zoom: 1.15, bloom: 0, assist: 0.05, kick: 0.001, shake: 0.05, blurb: 'Sets everything near you on fire' },
    minigun: { slot: 'primary', shop: true, vs: 0.65, name: 'Minigun', dmg: 20, rate: 0.045, auto: true, spin: 0.6, slow: 0.78, mag: 250, spare: 250, reload: 4.2, spread: 0.02, zoom: 1.2, bloom: 0.0006, fall: [16, 34, 0.6], assist: 0.026, kick: 0.005, shake: 0.2, blurb: 'Slow to start, then nothing is left' },
    rail: { slot: 'primary', shop: true, vs: 0.19, name: 'Rail gun', dmg: 480, rate: 1.2, mag: 4, spare: 24, reload: 2.1, spread: 0, zoom: 1.8, bloom: 0, pierce: 99, assist: 0.024, kick: 0.07, shake: 0.9, blurb: 'One line of light through all of them' },
    twin: { slot: 'secondary', shop: true, name: 'Twin pistols', short: 'Twins', dmg: 25, rate: 0.1, auto: true, mag: 30, spare: Infinity, reload: 1.5, spread: 0.014, zoom: 1.2, bloom: 0.005, fall: [11, 24, 0.5], assist: 0.03, kick: 0.008, shake: 0.14, blurb: 'One in each hand' },
    flare: { slot: 'secondary', shop: true, vs: 0.8, name: 'Flare gun', dmg: 90, radius: 2.4, launch: 26, burn: [38, 3.5], rate: 0.3, mag: 1, spare: Infinity, reload: 0.95, spread: 0.002, zoom: 1.3, bloom: 0, assist: 0.03, kick: 0.03, shake: 0.35, blurb: 'A burning star that never runs out' },
    bat: { slot: 'melee', shop: true, name: 'Baseball bat', short: 'Bat', dmg: 70, rate: 0.42, reach: 2.8, arc: 0.95, push: 3.2, assist: 0, kick: 0, shake: 0.2, blurb: 'Knocks them flying' },
    axe: { slot: 'melee', shop: true, vs: 0.62, name: 'Fire axe', short: 'Axe', dmg: 135, rate: 0.68, reach: 2.8, arc: 0.8, assist: 0, kick: 0, shake: 0.26, blurb: 'Heavy chops' },
    hammer: { slot: 'melee', shop: true, vs: 0.42, name: 'War hammer', short: 'Hammer', dmg: 210, rate: 0.95, reach: 3.3, arc: 1.5, push: 4.5, assist: 0, kick: 0.02, shake: 0.7, blurb: 'Hits everything around you' },
    saber: { slot: 'melee', shop: true, vs: 0.6, name: 'Light blade', dmg: 150, rate: 0.4, reach: 3.5, arc: 1.15, assist: 0, kick: 0, shake: 0.12, blurb: 'Cuts through anything' },
    firebomb: { slot: 'utility', shop: true, name: 'Fire bomb', dmg: 45, radius: 3.1, burn: [55, 7], rate: 0.7, count: 3, max: 5, throws: 'fire', blurb: 'Burns the ground for 7 seconds' },
    icebomb: { slot: 'utility', shop: true, name: 'Freeze bomb', dmg: 12, radius: 5, freeze: 4.5, rate: 0.7, count: 3, max: 5, throws: 'ice', blurb: 'Nobody near it moves for 4 seconds' },
    mine: { slot: 'utility', shop: true, name: 'Mine', dmg: 280, radius: 4.4, rate: 0.6, count: 3, max: 5, blurb: 'Put it down and walk away' },
    shield: { slot: 'utility', shop: true, name: 'Shield', holds: 120, lasts: 14, rate: 0.8, count: 2, max: 3, blurb: 'Stops the next 120 damage' },
    /* hops: how many more times you can jump in mid air while these are your blade. Earned with missions. */
    daggers: { slot: 'melee', earn: true, vs: 0.75, name: 'Daggers', dmg: 64, rate: 0.26, reach: 2.5, arc: 0.8, hops: 1, assist: 0, kick: 0, shake: 0.07, blurb: 'Jump again in mid air' },
    /* What a zombie has in Infection. Nobody can choose it. */
    claws: { slot: 'melee', hidden: true, name: 'Claws', dmg: 52, rate: 0.55, reach: 2.4, arc: 0.95, swift: 1.2, assist: 0, kick: 0, shake: 0.12, blurb: 'Catch them all' },
    /* These came with version 3.5: see reach.js.
       draw   seconds until the string is all the way back. The further, the harder it hits */
    bow: { slot: 'primary', shop: true, vs: 0.62, name: 'Bow', dmg: 250, draw: 0.62, rate: 0.22, mag: 1, spare: 45, reload: 0.42, spread: 0.0015, wild: 0.05, zoom: 1.6, pierce: 2, bloom: 0, assist: 0.034, kick: 0.012, shake: 0.12, blurb: 'Hold to pull the string, let go to shoot' },
    hook: { slot: 'utility', shop: true, name: 'Grappling hook', short: 'Hook', rate: 2.6, count: Infinity, max: Infinity, pulls: true, blurb: 'Pulls you up onto roofs, again and again' },
    /* These came with version 3.9. The game hands them out in its new modes, so nobody can choose them.
       pitch  how fast it leaves your hand: you throw it, see toss.js
       far    how far it reaches                                      */
    snowball: { slot: 'melee', hidden: true, name: 'Snowballs', dmg: 100, pitch: 19, rate: 0.5, auto: true, assist: 0.02, kick: 0, shake: 0.05, blurb: 'One hit and they are a snowman' },
    paintgun: { slot: 'primary', hidden: true, name: 'Paint gun', dmg: 21, rate: 0.13, auto: true, far: 14, mag: 45, spare: 999, reload: 1.1, spread: 0.012, zoom: 1.25, bloom: 0.002, assist: 0.03, kick: 0.004, shake: 0.06, blurb: 'Paint the floor, and them' },
    paintbomb: { slot: 'utility', hidden: true, name: 'Paint bomb', dmg: 40, radius: 2.7, rate: 0.7, count: 2, max: 2, throws: 'paint', blurb: 'A big splash' },
    club: { slot: 'melee', hidden: true, name: 'Giant club', dmg: 75, rate: 0.95, reach: 4.2, arc: 0.95, assist: 0, kick: 0, shake: 0.5, blurb: 'Sends them flying' },
    boulder: { slot: 'utility', hidden: true, name: 'Rock', dmg: 46, radius: 2.7, rate: 3, count: Infinity, max: Infinity, throws: 'rock', blurb: 'As big as a car tyre' },
    /* These came with version 4.2: see gadgets.js.
       comes  how far it flies before it turns round and comes back to your hand
       jets   you wear it, and it burns while you hold the button for a jump or the one for your gadget
       doors  a portal gun: two doors that belong together                                                */
    boomerang: { slot: 'melee', shop: true, vs: 0.5, name: 'Boomerang', dmg: 105, comes: 13, rate: 0.3, auto: true, assist: 0.03, kick: 0, shake: 0.06, blurb: 'Hits them on the way out and on the way back' },
    jetpack: { slot: 'utility', shop: true, name: 'Jetpack', rate: 0.2, count: Infinity, max: Infinity, jets: true, blurb: 'Hold jump to fly. It fills up on the ground' },
    portal: { slot: 'utility', shop: true, name: 'Portal gun', short: 'Portal', rate: 0.6, count: Infinity, max: Infinity, doors: true, blurb: 'In at the blue door, out at the orange one' },
    blackhole: { slot: 'utility', shop: true, name: 'Black hole bomb', short: 'Black hole', dmg: 240, radius: 3.6, rate: 0.7, count: 2, max: 4, throws: 'hole', blurb: 'Pulls them all together, and then it blows up' },
    /* Six more guns to earn, also from version 4.2: see newguns.js.
       lob    a grenade that comes down where you aim, how fast it flies there
       chill  how much colder a bullet makes them. At 1 they are ice for cold seconds
       arcs   lightning that jumps on: to how many, how far, and what is left of it each time */
    lever: { slot: 'primary', earn: true, vs: 0.8, name: 'Cowboy rifle', dmg: 92, rate: 0.52, mag: 8, spare: 64, reload: 0.34, shells: true, spread: 0.003, zoom: 1.7, pierce: 2, bloom: 0, fall: [24, 48, 0.7], assist: 0.028, kick: 0.03, shake: 0.38, blurb: 'Eight heavy bullets, and a lever to flip' },
    tommy: { slot: 'primary', earn: true, name: 'Tommy gun', dmg: 21, rate: 0.078, auto: true, mag: 50, spare: 250, reload: 2.2, spread: 0.013, zoom: 1.35, bloom: 0.0045, fall: [11, 26, 0.5], assist: 0.028, kick: 0.007, shake: 0.14, blurb: 'A big round drum full of bullets' },
    dragon: { slot: 'primary', earn: true, vs: 0.7, name: 'Dragon shotgun', short: 'Dragon', dmg: 12, pellets: 9, burn: [30, 2.6], rate: 0.76, mag: 6, spare: 36, reload: 0.42, shells: true, spread: 0.055, zoom: 1.25, bloom: 0, fall: [4, 13, 0.25], assist: 0.03, kick: 0.05, shake: 0.65, blurb: 'Spits fire, and they keep on burning' },
    lobber: { slot: 'primary', earn: true, vs: 0.4, name: 'Grenade launcher', short: 'Launcher', dmg: 165, radius: 3.4, lob: 24, rate: 0.6, mag: 6, spare: 30, reload: 2.8, spread: 0.003, zoom: 1.35, bloom: 0, assist: 0.03, kick: 0.045, shake: 0.6, blurb: 'Six grenades, one after the other' },
    icegun: { slot: 'secondary', earn: true, vs: 0.8, name: 'Freeze ray', dmg: 15, rate: 0.1, auto: true, chill: 0.16, cold: 2.6, mag: 45, spare: Infinity, reload: 1.5, spread: 0.003, zoom: 1.3, bloom: 0, fall: [14, 30, 0.5], assist: 0.034, kick: 0.003, shake: 0.05, blurb: 'Keep it on them until they are ice' },
    zapper: { slot: 'primary', earn: true, vs: 0.6, name: 'Lightning gun', short: 'Lightning', dmg: 58, rate: 0.34, auto: true, arcs: [4, 5.5, 0.72], mag: 24, spare: 120, reload: 1.9, spread: 0, zoom: 1.4, bloom: 0, assist: 0.045, kick: 0.014, shake: 0.22, blurb: 'Lightning that jumps from one to the next' },
    /* These came with version 4.5: see extras.js.
       opens  an umbrella: it stops what comes from the front, and lets you float down
       veils  for how many seconds nobody sees you
       glove, hotbomb and sceptre are for Hot bomb and Guard the king, so nobody can choose them */
    umbrella: { slot: 'utility', shop: true, name: 'Umbrella', rate: 0.28, count: Infinity, max: Infinity, opens: true, blurb: 'Stops bullets, and you float down slowly' },
    jelly: { slot: 'utility', shop: true, name: 'Jelly grenade', short: 'Jelly', dmg: 60, radius: 1.75, rate: 0.7, count: 3, max: 5, throws: 'jelly', blurb: 'A big bouncy jelly. Jump on it!' },
    cloak: { slot: 'utility', shop: true, name: 'Invisible cloak', short: 'Cloak', veils: 7, rate: 0.8, count: 2, max: 3, blurb: 'Nobody sees you for 7 seconds' },
    glove: { slot: 'melee', hidden: true, name: 'Boxing glove', dmg: 1, rate: 0.7, reach: 2.5, arc: 0.85, assist: 0, kick: 0, shake: 0.2, blurb: 'Push them away' },
    hotbomb: { slot: 'melee', hidden: true, name: 'Hot bomb', dmg: 1, rate: 0.4, reach: 2.2, arc: 1, swift: 1.14, assist: 0, kick: 0, shake: 0.12, blurb: 'Touch somebody, quick!' },
    sceptre: { slot: 'melee', hidden: true, name: 'Royal sceptre', dmg: 45, rate: 0.5, reach: 2.7, arc: 0.95, assist: 0, kick: 0, shake: 0.14, blurb: 'A king has no gun' },
    /* For the Zombie restaurant: you throw what is on it, and hit with it when it is empty. See diner.js. */
    tray: { slot: 'melee', hidden: true, food: true, name: 'Tray', dmg: 48, pitch: 13.5, rate: 0.4, auto: false, assist: 0.02, kick: 0, shake: 0.06, hits: { reach: 2.7, arc: 0.9, rate: 0.52, push: 6.5 }, blurb: 'Dinner is served' },
  };
  CS.WEAPON_IDS = Object.keys(CS.WEAPONS); /* Their order travels between phones, so only add at the end. */
  CS.EARNED = CS.WEAPON_IDS.filter((id) => CS.WEAPONS[id].earn);
  /* Not there from the start: unlocked with missions, or bought. */
  CS.locked = (id) => Boolean(CS.WEAPONS[id].earn || CS.WEAPONS[id].shop || CS.WEAPONS[id].hidden);
  /* ---------- parts for your guns ----------
     Bought with coins, one gun at a time, step by step.
     scope  you look through glass, much closer and steadier     quiet  no flash, a soft sound and little kick
     mag    more bullets before you reload                       power  more damage, in waves only              */
  CS.PARTS = [
    { id: 'scope', name: 'Scope', price: [400], text: ['Aim much closer, and steadier'] },
    { id: 'quiet', name: 'Silencer', price: [300], text: ['Quiet, no flash, and half the kick. Robots and bots notice you later'] },
    { id: 'mag', name: 'Bigger magazine', price: [350, 900], text: ['50% more bullets before you reload', 'Twice the bullets before you reload'] },
    { id: 'power', name: 'More damage', price: [500, 1200, 2500], text: ['10% more damage in waves', '20% more damage in waves', '35% more damage in waves'] },
  ];
  /* Only ever add at the end: what each gun wears is saved by its place in this list. */
  CS.TUNED = ['rifle', 'shotgun', 'sniper', 'crossbow', 'lmg', 'burst', 'double', 'flame', 'rail', 'minigun', 'arx', 'pistol', 'revolver', 'uzi', 'raygun', 'gold', 'twin', 'flare', 'lever', 'tommy', 'dragon', 'lobber', 'icegun', 'zapper'];
  const NOT = { scope: ['flame', 'lobber'], quiet: ['crossbow', 'double', 'flame', 'rail', 'minigun', 'raygun', 'flare', 'dragon', 'lobber', 'icegun', 'zapper'], mag: ['double', 'flare'], power: [] };
  /* Whether this part goes on this gun. */
  CS.takes = (id, part) => CS.TUNED.includes(id) && !NOT[part].includes(id);
  CS.POWER = [1, 1.1, 1.2, 1.35];
  /* The numbers of a gun with its parts on. fair: against people everybody's bullets hurt the same. */
  CS.tuned = (id, on = {}, fair = false) => {
    const w = CS.WEAPONS[id], d = { ...w };
    if (on.scope) { d.zoom = w.glass ? 4.6 : Math.round(Math.max(2.1, w.zoom * 1.7) * 100) / 100; if (!w.glass) d.fitted = true; d.glass = true; if (d.scoped === undefined) d.scoped = w.pellets ? w.spread * 0.55 : w.spread * 0.2; }
    if (on.quiet) { d.quiet = true; d.kick = w.kick * 0.5; d.shake = w.shake * 0.5; d.bloom = w.bloom * 0.6; }
    if (on.mag) d.mag = Math.ceil(w.mag * (1 + on.mag * 0.5));
    if (on.power && !fair) { d.dmg = w.dmg * CS.POWER[on.power]; if (w.burn) d.burn = [w.burn[0] * CS.POWER[on.power], w.burn[1]]; }
    return d;
  };
  CS.ROCKET_WAVES = [2, 4];
  CS.DUEL_ROUNDS = 5;
  /* Rooms with a code everybody knows: that is where Quick match looks for people. */
  CS.OPEN_ROOMS = ['QUCKA2', 'QUCKB3', 'QUCKC4', 'QUCKD5', 'QUCKE6', 'QUCKF7', 'QUCKG8', 'QUCKH9'];
  /* From the last shot of a round to the start of the next: time to watch the other one, then 3, 2, 1. */
  CS.DUEL_PAUSE = 6.9;
  /* Where the two of you stand when a round starts. A bot takes the last one. */
  CS.DUEL_SPOTS = [{ x: 1.6, z: 7.6, yaw: 0 }, { x: -1.6, z: -9.2, yaw: Math.PI }, { x: -1.2, z: -9.4, yaw: 0 }];
  CS.SLOTS = [
    { id: 'primary', name: 'Primary', picks: ['rifle', 'shotgun', 'sniper', 'bow', 'crossbow', 'lmg', 'lever', 'tommy', 'dragon', 'lobber', 'zapper', 'burst', 'double', 'flame', 'rail', 'minigun', 'arx'] },
    { id: 'secondary', name: 'Secondary', picks: ['pistol', 'revolver', 'uzi', 'raygun', 'icegun', 'gold', 'twin', 'flare'] },
    { id: 'melee', name: 'Melee', picks: ['katana', 'knife', 'daggers', 'bat', 'axe', 'hammer', 'saber', 'boomerang'] },
    { id: 'utility', name: 'Utility', picks: ['grenade', 'medkit', 'firebomb', 'icebomb', 'mine', 'shield', 'hook', 'jetpack', 'portal', 'blackhole', 'umbrella', 'jelly', 'cloak'] },
  ];

  /* ---------- emotes and signals ----------
     The higher the class, the more it costs. The ones without a price are everybody's. How they look is in emotes.js.
     The order of both lists travels between phones, so only ever add at the end.                                       */
  CS.TIERS = { common: { name: 'Common', color: '#8e9a9f' }, rare: { name: 'Rare', color: '#2f86e0' }, epic: { name: 'Epic', color: '#9a4be0' }, legendary: { name: 'Legendary', color: '#e08a12' }, mythic: { name: 'Mythic', color: '#d92f52' }, owner: { name: 'Rarest', color: '#16b364' } };
  CS.EMOTES = [
    { id: 'wave', name: 'Wave', time: 2.4 }, { id: 'clap', name: 'Clap', time: 2.6 },
    { id: 'thumbs', name: 'Thumbs up', tier: 'common', price: 150, time: 2 }, { id: 'shrug', name: 'Shrug', tier: 'common', price: 200, time: 2 }, { id: 'bow', name: 'Bow', tier: 'common', price: 250, time: 2.4 }, { id: 'cheer', name: 'Cheer', tier: 'common', price: 300, time: 2.6 },
    { id: 'salute', name: 'Salute', tier: 'rare', price: 700, time: 2.2 }, { id: 'bounce', name: 'Bounce', tier: 'rare', price: 900, time: 5 }, { id: 'strong', name: 'Strong one', tier: 'rare', price: 1100, time: 3.2 }, { id: 'chicken', name: 'Chicken', tier: 'rare', price: 1300, time: 4 },
    { id: 'robot', name: 'Robot', tier: 'epic', price: 2500, time: 5 }, { id: 'twirl', name: 'Twirl', tier: 'epic', price: 3000, time: 3 }, { id: 'flip', name: 'Backflip', tier: 'epic', price: 3500, time: 1.7 },
    { id: 'moonwalk', name: 'Moonwalk', tier: 'legendary', price: 7000, time: 5 }, { id: 'groove', name: 'Zombie dance', tier: 'legendary', price: 8000, time: 6 }, { id: 'headspin', name: 'Headspin', tier: 'legendary', price: 9000, time: 4 },
    { id: 'sparks', name: 'Fireworks', tier: 'mythic', price: 18000, time: 5 }, { id: 'float', name: 'Floating', tier: 'mythic', price: 25000, time: 6 },
    /* From here on they came with version 2.7.1. */
    { id: 'point', name: 'Point', tier: 'common', price: 200, time: 2.2 }, { id: 'facepalm', name: 'Facepalm', tier: 'common', price: 300, time: 2.6 },
    { id: 'laugh', name: 'Laugh', tier: 'rare', price: 800, time: 3 }, { id: 'dab', name: 'Dab', tier: 'rare', price: 1000, time: 3 }, { id: 'guitar', name: 'Air guitar', tier: 'rare', price: 1400, time: 5 },
    { id: 'pushups', name: 'Push-ups', tier: 'epic', price: 2800, time: 5 }, { id: 'floss', name: 'Floss', tier: 'epic', price: 3200, time: 5 }, { id: 'kick', name: 'Spin kick', tier: 'epic', price: 3600, time: 1.8 },
    { id: 'cartwheel', name: 'Cartwheel', tier: 'legendary', price: 7500, time: 3.2 }, { id: 'rat', name: 'Rat dance', tier: 'legendary', price: 8000, time: 6 }, { id: 'kicks', name: 'Kick dance', tier: 'legendary', price: 8500, time: 5 },
    { id: 'hearts', name: 'Big heart', tier: 'mythic', price: 16000, time: 5 }, { id: 'thunder', name: 'Thunder', tier: 'mythic', price: 22000, time: 5 },
    /* From version 3.6, for the owner of the game alone: see glow.js. */
    { id: 'glow', name: 'Glow stick dance', tier: 'owner', price: 50000, time: 6 }, { id: 'aura', name: 'Aura farming', tier: 'owner', price: 50000, time: 8 },
    /* From version 4.4, for two: see duo.js. Everybody has them. First the one who asks, then both halves. */
    { id: 'five', name: 'High five', time: 7, duo: true }, { id: 'back', name: 'Piggyback ride', time: 7, duo: true }, { id: 'pair', name: 'Dance together', time: 7, duo: true },
    { id: 'five1', name: 'High five', time: 2.1, half: true }, { id: 'five2', name: 'High five', time: 2.1, half: true }, { id: 'back1', name: 'Piggyback ride', time: 0.01, half: true }, { id: 'back2', name: 'Piggyback ride', time: 0.01, half: true }, { id: 'pair1', name: 'Dance together', time: 9, half: true }, { id: 'pair2', name: 'Dance together', time: 9, half: true },
  ];
  /* Quick signals: no typing, only these. place: it marks the spot you are looking at. */
  CS.SIGNALS = [{ id: 'help', name: 'Help me!' }, { id: 'go', name: 'Go there!', place: true }, { id: 'follow', name: 'Follow me!' }, { id: 'wait', name: 'Wait!' }, { id: 'nice', name: 'Nice one!' }, { id: 'thanks', name: 'Thank you!' }];

  /* The order you go through them while playing: long guns, handguns, blades, and the rocket launcher last. */
  CS.CYCLE = [...CS.SLOTS.slice(0, 3).flatMap((s) => s.picks), 'rocket'];
  /* Gun game: everybody starts with the first one, and every takedown gives you the next. */
  CS.LADDER = ['pistol', 'uzi', 'shotgun', 'rifle', 'twin', 'burst', 'double', 'lmg', 'crossbow', 'raygun', 'sniper', 'gold', 'knife'];
  /* A few less when there are only four of you. */
  CS.ladder = (size) => (size > 2 ? CS.LADDER : CS.LADDER.filter((id) => !['twin', 'lmg', 'raygun'].includes(id)));

  /* ---------- enemies ----------
     zones are the parts a bullet can hit, in the enemy's own space (it faces +z).
     Each is a line from a to b with a thickness r. mul is the damage multiplier.  */
  const two = (zone) => [zone, { ...zone, a: [-zone.a[0], zone.a[1], zone.a[2]], b: [-zone.b[0], zone.b[1], zone.b[2]] }];
  const ball = (part, x, y, z, r, mul) => ({ part, a: [x, y, z], b: [x, y, z], r, mul });
  const rod = (part, a, b, r, mul) => ({ part, a, b, r, mul });
  /* The big jelly and the little ones have the same shape. */
  const JELLY = [ball('head', 0, 1.24, 0.3, 0.2, 2), ball('body', 0, 0.82, 0.02, 0.47, 1), ball('body', 0, 1.18, 0, 0.32, 1), ...two(rod('legs', [0.17, 0.1, 0.02], [0.16, 0.42, 0], 0.15, 0.8)), ...two(rod('arm', [0.38, 1.02, 0.1], [0.42, 0.86, 0.5], 0.1, 0.6))];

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
      /* Where the same parts are while sliding. */
      low: [[[0, 0.88, -0.34], [0, 0.88, -0.34]], [[0, 0.36, -0.06], [0, 0.66, -0.27]], [[0, 0.17, 0.82], [0, 0.22, 0.05]], [[0.2, 0.66, -0.24], [0.07, 0.56, 0.24]], [[-0.2, 0.66, -0.24], [-0.07, 0.56, 0.24]]],
    },
    /* Their order travels between phones, so only add at the end. These came with version 2.7. */
    spitter: {
      name: 'Spitter', hp: 120, speed: 0.95, dmg: 12, size: 0.42, height: 1.75, points: 180,
      reach: 1.5, windup: 0.5, swing: 1.3, rise: 1.3, stun: 60, spits: 9.5, charge: 0.7, pause: 3.4,
      zones: [ball('head', 0, 1.6, 0.2, 0.175, 2), ball('body', 0, 1.02, 0.2, 0.34, 1.2), rod('body', [0, 0.95, 0], [0, 1.34, 0.05], 0.25, 1), rod('legs', [0, 0.12, 0], [0, 0.8, 0], 0.2, 0.8), ...two(rod('arm', [0.24, 1.36, 0.06], [0.3, 0.8, 0.16], 0.085, 0.6))],
    },
    /* The plate stops everything that comes from the front. Go round it, throw something, or use a blade. */
    riot: {
      name: 'Shield zombie', hp: 170, speed: 0.85, dmg: 18, size: 0.42, height: 1.85, points: 220, plate: true,
      reach: 1.65, windup: 0.55, swing: 1.5, rise: 1.3, stun: 90,
      zones: [...[-0.34, -0.12, 0.12, 0.34].map((x) => rod('plate', [x, 0.28, 0.6], [x, 1.42, 0.6], 0.13, 0)), ball('head', 0, 1.67, 0.14, 0.165, 2), rod('body', [0, 0.95, 0], [0, 1.36, 0.05], 0.24, 1.3), rod('legs', [0, 0.12, 0], [0, 0.85, 0], 0.2, 0.8), ...two(rod('arm', [0.24, 1.4, 0.08], [0.3, 1.0, 0.46], 0.085, 0.6))],
    },
    leaper: {
      name: 'Jumper', hp: 80, speed: 1.9, dmg: 16, size: 0.36, height: 1.3, points: 170,
      reach: 1.5, windup: 0.25, swing: 0.8, rise: 0.8, stun: 45, leaps: 8.5, charge: 0.5, pause: 2.6,
      zones: [ball('head', 0, 1.14, 0.42, 0.17, 2), rod('body', [0, 0.72, -0.12], [0, 0.98, 0.22], 0.23, 1), ...two(rod('legs', [0.2, 0.1, -0.02], [0.16, 0.62, -0.1], 0.13, 0.8)), ...two(rod('arm', [0.24, 0.98, 0.2], [0.28, 0.42, 0.46], 0.08, 0.6))],
    },
    /* Only on the practice range. */
    dummy: {
      name: 'Target', hp: 300, speed: 0, dmg: 0, size: 0.36, height: 1.8, points: 0, rise: 0.4, stun: 9999, reach: 0, windup: 1, swing: 1,
      zones: [ball('head', 0, 1.62, 0, 0.17, 2), rod('body', [0, 0.95, 0], [0, 1.32, 0], 0.27, 1), rod('legs', [0, 0.1, 0], [0, 0.7, 0], 0.07, 0.8)],
    },
    /* These came with version 2.8.
       It runs at you, lights up and blows up. Shoot it early, best of all in the middle of the others. */
    exploder: {
      name: 'Exploder', hp: 70, speed: 1.75, dmg: 38, size: 0.44, height: 1.75, points: 170, bang: 3.3,
      reach: 2, windup: 0.5, swing: 1, rise: 1, stun: 9999, charge: 0.85,
      zones: [ball('head', 0, 1.6, 0.18, 0.165, 2), ball('body', 0, 1.06, 0.06, 0.37, 1), rod('body', [0, 0.95, 0], [0, 1.34, 0.05], 0.25, 1), rod('legs', [0, 0.12, 0], [0, 0.8, 0], 0.2, 0.8), ...two(rod('arm', [0.24, 1.38, 0.08], [0.24, 1.1, 0.56], 0.085, 0.6))],
    },
    /* You can hardly see it until it is close, and walls do not stop it. */
    ghost: {
      name: 'Ghost', hp: 62, speed: 1.2, dmg: 13, size: 0.36, height: 1.85, points: 210, floats: true,
      reach: 1.5, windup: 0.5, swing: 1.3, rise: 1.2, stun: 40,
      zones: [ball('head', 0, 1.62, 0.16, 0.175, 2), rod('body', [0, 0.95, 0], [0, 1.34, 0.05], 0.25, 1), rod('legs', [0, 0.3, -0.08], [0, 0.85, 0], 0.21, 0.8), ...two(rod('arm', [0.2, 1.4, 0.1], [0.19, 1.16, 0.6], 0.09, 0.6))],
    },
    /* It keeps behind the others and makes them well again. Get it first. */
    medic: {
      name: 'Healer', hp: 130, speed: 1, dmg: 10, size: 0.38, height: 1.8, points: 240, mends: 7,
      reach: 1.5, windup: 0.5, swing: 1.3, rise: 1.3, stun: 60, charge: 0.9, pause: 3.4,
      zones: [ball('head', 0, 1.635, 0.18, 0.17, 2), rod('body', [0, 0.95, 0], [0, 1.34, 0.05], 0.245, 1), rod('legs', [0, 0.12, 0], [0, 0.85, 0], 0.21, 0.8), ...two(rod('arm', [0.2, 1.4, 0.1], [0.19, 1.16, 0.6], 0.085, 0.6))],
    },
    /* A walking lump of jelly. When it goes down, two small ones come out. */
    splitter: {
      name: 'Jelly', hp: 150, speed: 0.95, dmg: 15, size: 0.5, height: 1.5, points: 150, splits: 2,
      reach: 1.65, windup: 0.55, swing: 1.4, rise: 1.2, stun: 80, zones: JELLY,
    },
    mini: {
      name: 'Little jelly', hp: 30, speed: 2.35, dmg: 6, size: 0.27, height: 0.83, points: 60, scale: 0.55,
      reach: 1.15, windup: 0.3, swing: 0.9, rise: 0.45, stun: 20, zones: JELLY,
    },
  };
  CS.ENEMY_IDS = Object.keys(CS.ENEMIES);

  /* ---------- the big one of each map ----------
     They are all the same size and just as tough, and travel between phones as "boss". Which one it is
     follows from the map. Each has its own trick, for when you keep your distance:
       rocks  throws a rock     snow   throws three snowballs that make you slow      curse  sends out a fan of glowing orbs
       laser  fires a row of fast bolts        leap   jumps right on top of you       quake  a ring runs over the ground: jump over it
     In between they all throw rocks. minions is what comes when it calls for help.                                            */
  CS.BOSSES = {
    arena: { name: 'Scrap Titan', trick: 'rocks', minions: 'runner', line: 'The Scrap Titan is coming. Hit the glowing core.' },
    station: { name: 'Yeti', trick: 'snow', minions: 'runner', speed: 1.1, line: 'The Yeti is coming. Its snowballs make you slow.' },
    desert: { name: 'Mummy King', trick: 'curse', minions: 'zombie', line: 'The Mummy King is awake. Slip between his orbs.' },
    neon: { name: 'Mega Robot', trick: 'laser', minions: 'drone', speed: 0.9, line: 'The Mega Robot is here. Take cover when its eye lights up.' },
    moon: { name: 'Moon Beast', trick: 'leap', minions: 'runner', speed: 1.05, line: 'The Moon Beast is hungry. Run when it jumps.' },
    jungle: { name: 'Stone Guardian', trick: 'quake', minions: 'brute', speed: 0.85, line: 'The Stone Guardian is awake. Jump over the ring.' },
  };
  /* A map somebody made has the big one of the place it looks like. */
  CS.baseOf = (world) => (CS.MAPS[world] && CS.MAPS[world].base) || world;
  CS.bossOf = (world) => CS.BOSSES[CS.baseOf(world)] || CS.BOSSES.arena;
  /* Boss rush: one after the other, all on the map you picked. */
  CS.RUSH = ['arena', 'station', 'desert', 'neon', 'moon', 'jungle'];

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
    /* Neon city. A bar has a cooling unit beside it to climb on, a kiosk a stack of boxes. */
    bar: { boxes: [[0, 0, 5, 4, 3, 0], [-1.75, 2.5, 1.3, 1, 1.45, 0]] },
    kiosk: { boxes: [[0, 0, 3.1, 1.7, 2.35, 0], [2, 0.1, 0.9, 1, 1.15, 0]] },
    vending: { boxes: [[0, 0, 1, 0.8, 1.9, 0]] },
    dumpster: { boxes: [[0, 0, 2, 1.15, 1.25, 0]] },
    planter: { boxes: [[0, 0, 0.75, 2.4, 0.7, 0]] },
    holo: { round: 0.95, h: 0.75 },
    streetlight: { round: 0.1, h: 4, tall: true },
    pad: { round: 0.62, h: 0.4, bounce: 9 },
    /* Moon base. The lander stands on legs: you can shoot under it. */
    hab: { boxes: [[0, 0, 2.9, 6.6, 2.7, 0]] },
    lander: { boxes: [[0, 0, 3.1, 3.1, 1.75, 0.95], [0, 0, 1.9, 1.9, 1.15, 2.7], [1.75, 1.75, 0.4, 0.4, 0.95, 0], [-1.75, 1.75, 0.4, 0.4, 0.95, 0], [1.75, -1.75, 0.4, 0.4, 0.95, 0], [-1.75, -1.75, 0.4, 0.4, 0.95, 0]] },
    rover: { boxes: [[0, 0, 1.9, 3.3, 0.85, 0.2], [0, -0.35, 1.5, 1.4, 0.6, 1.05]] },
    solar: { boxes: [[0, 0, 3.4, 1.5, 1.05, 0]] },
    tank: { round: 0.85, h: 2.2 },
    rock: { round: 1.05, h: 0.95 },
    'case': { boxes: [[0, 0, 1, 1, 1, 0]] },
    plate: { boxes: [[0, 0, 0.4, 2.4, 1.05, 0]] },
    mast: { round: 0.12, h: 4.5, tall: true },
    /* Jungle temple. */
    temple: { boxes: [[0, 0, 7, 7, 0.95, 0], [0, 0, 5, 5, 0.95, 0.95], [0, 0, 3, 3, 0.95, 1.9]] },
    shrine: { boxes: [[0, 0, 4.4, 3.8, 2.8, 0], [1.5, 2.4, 1.3, 1, 1.4, 0]] },
    ruin: { boxes: [[0, -2.4, 0.6, 1.2, 2.3, 0], [0, -1.3, 0.6, 1, 1.5, 0], [0, -0.35, 0.6, 0.9, 0.75, 0], [0, 0.9, 0.6, 1.6, 1.1, 0], [0, 2.25, 0.6, 1.1, 1.9, 0]] },
    trunk: { boxes: [[0, 0, 1, 5, 0.95, 0]] },
    idol: { boxes: [[0, 0, 1.4, 1.3, 2.3, 0]] },
    bigtree: { round: 0.42, h: 3.2, tall: true },
    torch: { round: 0.1, h: 1.7, tall: true },
    mushroom: { round: 0.62, h: 0.62, bounce: 9 },
    fern: { boxes: [] },
    /* ----- things that move, on every map -----
       A lift goes up and down all the time: `up` is how far. It has a mast at the back.
       A hut is a room with a door you open and close, and a flat roof. Its other walls break (breach.js).
       A booster throws you far, the way it points. A zip line runs from here to `to`. */
    lift: { boxes: [[0, 0, 1.9, 1.9, 0.16, 0, 'lift'], [0, -1.14, 0.5, 0.24, 1, 0, 'mast']], moves: true },
    hut: { boxes: [[0, -1.72, 3.8, 0.16, 2.9, 0, 'crack'], [-1.82, 0, 0.16, 3.28, 2.9, 0, 'crack'], [1.82, 0, 0.16, 3.28, 2.9, 0, 'crack'], [-1.375, 1.72, 1.05, 0.16, 2.9, 0], [1.375, 1.72, 1.05, 0.16, 2.9, 0], [0, 1.72, 1.7, 0.16, 0.6, 2.3], [0, 0, 4.1, 3.9, 0.18, 2.9], [0, 1.72, 1.7, 0.08, 2.3, 0, 'door']], moves: true },
    booster: { round: 0.78, h: 0.2, fling: 8.6, moves: true },
    zip: { boxes: [], moves: true },
    /* For Hide and seek: small things that stand around everywhere. */
    bin: { round: 0.33, h: 0.98 },
    box: { boxes: [[0, 0, 0.86, 0.66, 0.68, 0]] },
    keg: { round: 0.36, h: 0.94 },
    pot: { round: 0.31, h: 0.98 },
    hydrant: { round: 0.24, h: 0.88 },
    /* For Floor is lava: four steps, once around to get to the top (CS.STEPS in lava.js). */
    tower: { boxes: [[-0.7, 0.7, 1.4, 1.4, 0.9, 0], [0.7, 0.7, 1.4, 1.4, 1.7, 0], [0.7, -0.7, 1.4, 1.4, 2.5, 0], [-0.7, -0.7, 1.4, 1.4, 3.2, 0]] },
  };
  /* What hiders can look like. The place in this list travels between phones, so only add at the end. */
  CS.HIDES = ['crate', 'barrel', 'bin', 'box', 'tyres', 'keg', 'pot', 'hydrant'];
  CS.HIDE_NAMES = { crate: 'a crate', barrel: 'a barrel', bin: 'a bin', box: 'a box', tyres: 'a stack of tyres', keg: 'a wooden keg', pot: 'a plant', hydrant: 'a hydrant' };
  /* How long a lift waits at both ends, and how fast it goes. How high the wire is over your feet, and how fast you slide. */
  CS.LIFT = { rest: 3.2, speed: 1.7 };
  CS.ZIP = { hang: 2.15, speed: 8.5, grab: 1.7 };

  const deg = Math.PI / 180;
  const at = (CS.at = (kind, x, z, turn = 0, more = {}) => ({ kind, x, z, rot: turn * deg, y: 0, size: 1, ...more }));

  /* What moves on each map. Always the last ones of a map, so everything before them keeps its number. */
  const hut = (x, z, turn) => at('hut', x, z, turn), lift = (x, z, turn, up) => at('lift', x, z, turn, { up }), booster = (x, z, turn) => at('booster', x, z, turn), zip = (x, y, z, to) => at('zip', x, z, 0, { y, to });
  const MOVERS = {
    arena: [hut(11.4, 12.2, 215), lift(-7.5, -11.3, 180, 3.1), zip(-4.4, 2.97, -7.3, [6.2, 0, 1.8]), booster(-8, 1.2, 90), booster(8.8, -0.4, 200)],
    station: [hut(-12, -12, 40), lift(-9.5, -7.4, 270, 3.8), zip(11.4, 5.18, 0.6, [-5.6, 0, 3]), booster(13.2, -9, 330), booster(-6, 12.6, 150)],
    desert: [hut(-10.2, -13.2, 0), lift(8.1, -6.2, 0, 3.0), zip(7.7, 2.9, -8.8, [-3.6, 0, 2.4]), booster(-9.6, 0, 100), booster(13.4, 9, 215)],
    neon: [hut(-13, -13, 45), lift(-7.8, -5.35, 0, 3.1), zip(7.7, 3, -9, [-3.6, 0, 2.4]), booster(12.6, 12.4, 215), booster(-9, -1.6, 70)],
    moon: [hut(13, 13, 225), lift(9.6, 4.4, 270, 2.8), zip(9, 3.85, -9.2, [-2.4, 0, 1.6]), booster(-9.6, -3.8, 60), booster(3, -9, 340)],
    jungle: [hut(13.2, 9.3, 270), lift(9.0, 4.3, 270, 2.9), zip(-8.4, 2.85, -8.3, [4.6, 0, 0.8]), booster(-9, 1.4, 90), booster(11, -14, 330)],
  };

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
        ...MOVERS.arena,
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
        ...MOVERS.station,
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
        ...MOVERS.desert,
      ],
    },
    /* A crossing in the middle of a city that never sleeps. It is always night here. */
    neon: {
      name: 'Neon city',
      where: 'in the neon city',
      load: 'Switching on the lights',
      line: 'Something is coming between the lights. Hold the crossing.',
      half: 16.4,
      start: { x: 0, z: 3.5 },
      walk: [['zombie', 1.7, -9.7, 2.3, 0.3, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3, -15.2, 3.4, -6.4, 0.3, 4], ['runner', -1.4, -13, -0.6, -3.2, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('holo', 0.5, -5.8),
        at('bar', -9, -8.7, 14, { look: 0 }),
        at('bar', 9.7, -10, -16, { look: 1 }),
        at('bar', 12.5, 4.2, -86, { look: 2 }),
        at('bar', -11.6, 10, 116, { look: 3 }),
        at('kiosk', -5.4, 6.2, 152, { look: 0 }),
        at('kiosk', 5.7, 6.3, 204, { look: 1 }),
        at('car', 5.6, -3, 24, { color: 'taxi' }),
        at('car', 1.6, 12, 96, { color: 'pink' }),
        at('van', 13.4, -3.8, 174, { color: 'white' }),
        at('car', -12.9, -1.6, 4, { color: 'teal' }),
        at('dumpster', -4.7, -1.6, 24),
        at('dumpster', 8.4, 11.8, 64),
        at('vending', -13.9, 3.4, 90, { look: 0 }),
        at('vending', -13.9, 4.6, 90, { look: 1 }),
        at('vending', 5.6, -13.6, -8, { look: 2 }),
        at('crate', 8.6, 2.2, 8, { size: 1.3 }),
        at('crate', -5.4, -11.4, -14, { size: 1.3 }),
        at('planter', -2, -11.6, 97),
        at('planter', 2.4, -12.1, 82),
        at('planter', 9.9, 8.5, 30),
        at('planter', -8.4, 3.1, 84),
        at('streetlight', -3, -4.4, 90, { color: 'pink' }),
        at('streetlight', 4, 3.7, -90, { color: 'blue' }),
        at('streetlight', 11, -5.6, -150, { color: 'pink' }),
        at('streetlight', -7.6, 10.4, 40, { color: 'blue' }),
        at('streetlight', -4.2, -14, 160, { color: 'violet' }),
        at('streetlight', 5.6, 14.4, -20, { color: 'violet' }),
        at('barrel', -2.7, -7.7),
        at('barrel', -2.1, -8.3),
        at('barrel', 9.4, -5.2),
        at('barrel', -9.4, 5.6),
        at('barrel', 3.4, 9),
        at('pad', -5.6, -5.2),
        at('pad', 7.9, 0),
        at('pad', -7.6, 12.6),
        ...MOVERS.neon,
      ],
    },
    /* A base on the moon. You weigh next to nothing: pull is how much of the usual gravity there is. */
    moon: {
      name: 'Moon base',
      where: 'on the moon base',
      load: 'Counting down',
      line: 'Something is walking across the moon. Hold the base.',
      half: 16.4,
      pull: 0.48,
      start: { x: 0, z: 3.5 },
      walk: [['zombie', 1.7, -9.7, 2.3, 0.3, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3, -15.2, 3.4, -6.4, 0.3, 4], ['runner', -1.4, -13, -0.6, -3.2, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('rock', 0.5, -5.8, 0, { look: 1 }),
        at('hab', -8.9, -8.6, 72, { look: 0 }),
        at('hab', 12.4, 3.4, 6, { look: 1 }),
        at('hab', -11.4, 9.8, 104, { look: 2 }),
        at('lander', 9.6, -9.8, 18),
        at('rover', 5.4, -2.6, -36),
        at('rover', 1.6, 12, 98),
        at('solar', -5.4, 6.4, 24),
        at('solar', 5.8, 6.6, -26),
        at('solar', 7.6, 12.6, 40),
        at('tank', -13, -1.6),
        at('tank', -13, 0.6),
        at('tank', 14, -3.6),
        at('case', -4.4, -1.6, 20, { size: 1.25, look: 0 }),
        at('case', -5.7, -2.2, -8, { size: 1.3, look: 1 }),
        at('case', -5.6, -2.3, 33, { size: 0.85, y: 1.3, look: 2 }),
        at('case', 9.7, 1.2, 6, { size: 1.35, look: 0 }),
        at('case', 6.1, -7, -18, { size: 1.3, look: 1 }),
        at('case', -5.2, -11.6, 10, { size: 1.3, look: 2 }),
        at('plate', -2, -11.6, 97),
        at('plate', 2.4, -12.1, 82),
        at('plate', 10, 9.2, 34),
        at('plate', -8.6, 3.1, 84),
        at('rock', -4.4, -14.2, 0, { look: 2, size: 0.9 }),
        at('rock', 5.4, -14.2, 0, { look: 3, size: 1.1 }),
        at('rock', 14.2, -13.8, 0, { look: 4, size: 1.2 }),
        at('rock', -3.6, 10.6, 0, { look: 5, size: 0.8 }),
        at('mast', -3, -4.4, 0, { look: 0 }),
        at('mast', 4.1, 3.7, 0, { look: 1 }),
        at('mast', 13.6, -7, 0, { look: 0 }),
        at('mast', -7.6, 13.2, 0, { look: 1 }),
        at('barrel', -2.7, -7.7),
        at('barrel', -2.1, -8.3),
        at('barrel', 9.4, -4.6),
        at('barrel', -9.4, 5.4),
        at('barrel', 3.4, 9),
        at('pad', -5.3, -5.3),
        at('pad', 8.2, -0.8),
        at('pad', -7.9, 7.2),
        ...MOVERS.moon,
      ],
    },
    /* What is left of a temple, with the forest growing over it. */
    jungle: {
      name: 'Jungle temple',
      where: 'at the jungle temple',
      load: 'Cutting through the vines',
      line: 'Something is moving between the trees. Hold the temple.',
      half: 16.4,
      start: { x: 0, z: 3.5 },
      walk: [['zombie', 1.7, -9.7, 2.3, 0.3, 0.42, 3], ['zombie', 4.2, -12.5, 3.6, -1.6, 0.36, 12], ['brute', 3, -15.2, 3.4, -6.4, 0.3, 4], ['runner', -1.4, -13, -0.6, -3.2, 0.38, 8], ['drone', 6, -9, 3, -3, 0.5, 5]],
      props: [
        at('blocks', 0.6, -5.8, 14, { color: 'moss' }),
        at('temple', -9.3, -9.2, 8),
        at('shrine', 9.7, -9.9, -18, { look: 0 }),
        at('shrine', 12.5, 4.4, -86, { look: 1 }),
        at('ruin', -12.5, 1.4, 6),
        at('ruin', 1.6, 12.2, 93),
        at('ruin', 13.4, -3.4, -4),
        at('trunk', 5.6, -2.8, 64),
        at('trunk', -5.6, 6.4, 34),
        at('trunk', -10.6, 11.6, 100),
        at('idol', -4.6, -14.2, 20, { look: 0 }),
        at('idol', 5.6, -14.4, -20, { look: 1 }),
        at('idol', -4.6, -1.8, 58, { look: 2 }),
        at('blocks', 5.7, 6.2, 24, { color: 'moss' }),
        at('blocks', 9.4, 11.2, -12, { color: 'moss' }),
        at('blocks', 5.7, -7.2, 40, { color: 'moss' }),
        at('blocks', -5.9, -2.4, 12, { color: 'moss' }),
        at('pillar', -2, -11.8, 0, { look: 1, color: 'moss' }),
        at('pillar', 2.6, -12.2, 0, { look: 2, color: 'moss' }),
        at('pillar', -13.8, -14, 0, { look: 3, color: 'moss' }),
        at('pillar', 9.2, 1.4, 0, { look: 4, color: 'moss' }),
        at('bigtree', -13.4, 6, 0, { look: 1 }),
        at('bigtree', 14.2, -14, 0, { look: 2 }),
        at('bigtree', 4.6, 14.4, 0, { look: 3 }),
        at('bigtree', -4, 10.6, 0, { look: 4 }),
        at('bigtree', 14, 12.6, 0, { look: 5 }),
        at('torch', -3, -4.4),
        at('torch', 4.1, 3.7),
        at('torch', 11.4, -5.9),
        at('torch', -7.6, 9.4),
        at('torch', -4.9, -9.4),
        at('fern', -2.6, 1.6, 20, { look: 1 }),
        at('fern', 7.6, 8.8, 80, { look: 2 }),
        at('fern', -8.4, 1.8, 140, { look: 3 }),
        at('fern', 3.6, -9.8, 200, { look: 4 }),
        at('fern', 7.8, -5.4, 260, { look: 5 }),
        at('fern', -1.8, 9.4, 310, { look: 6 }),
        at('barrel', -2.7, -7.7),
        at('barrel', -2.1, -8.3),
        at('barrel', 9.4, -5.2),
        at('barrel', -9.4, 5.2),
        at('barrel', 3.4, 9),
        at('mushroom', -4.9, -5.2),
        at('mushroom', 8.8, -1.2),
        at('mushroom', -8, 13.4),
        ...MOVERS.jungle,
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
  CS.PLACES = ['arena', 'station', 'desert', 'neon', 'moon', 'jungle'];

  /* Turns the props of a map into the solid shapes the rules work with. */
  CS.makeSolids = (props) => {
    const list = [];
    props.forEach((p, n) => {
      const def = CS.PROPS[p.kind], c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), k = p.size || 1, y = p.y || 0;
      const base = { prop: n, kind: p.kind, c, s, gone: false, hp: def.hp || 0, full: def.hp || 0, blast: Boolean(def.blast), tall: Boolean(def.tall), bounce: def.bounce || 0, round: 0, hw: 0, hd: 0 };
      if (def.round) list.push({ ...base, x: p.x, z: p.z, round: def.round * k, hw: def.round * k, hd: def.round * k, y0: y, y1: y + def.h * k });
      else for (const [bx, bz, w, d, h, by, part] of def.boxes) {
        const box = { ...base, x: p.x + (bx * c + bz * s) * k, z: p.z + (-bx * s + bz * c) * k, hw: (w * k) / 2, hd: (d * k) / 2, y0: y + by * k, y1: y + (by + h) * k };
        if (part === 'lift') box.lift = { lo: box.y1, hi: y + (p.up || 3), thick: h * k, go: 'low', t: 0 };
        if (part === 'crack' && CS.CRACK) box.crack = {};
        if (part === 'mast') { box.y1 = y + (p.up || 3) + 1.1; box.tall = true; }
        if (part === 'door') box.door = { shut: 1, open: false, hold: 0, bash: 0, y0: box.y0, y1: box.y1 };
        list.push(box);
      }
      if (def.fling) list[list.length - 1].fling = { v: def.fling, x: s, z: c };
      /* The two posts of a zip line. */
      if (p.to) for (const [x, py, z] of [[p.x, y, p.z], p.to]) list.push({ ...base, tall: true, x, z, round: 0.09, hw: 0.09, hd: 0.09, y0: 0, y1: py + 0.15, post: true });
    });
    /* A wall that breaks: what is left of it, both sides and the top, waits at the end of the list until there is a hole. */
    for (const s of list.slice()) if (s.crack) {
      const side = s.hd > s.hw, long = side ? s.hd : s.hw, half = (CS.CRACK.wide / 2) * (props[s.prop].size || 1), high = s.y0 + CS.CRACK.high * (props[s.prop].size || 1), part = (long - half) / 2;
      s.crack = { side, half, mend: 0, bits: [[-half - part, part, s.y0, s.y1], [half + part, part, s.y0, s.y1], [0, half, high, s.y1]].map(([u, h, y0, y1]) => ({ ...s, crack: null, left: true, gone: true, x: s.x + u * (side ? s.s : s.c), z: s.z + u * (side ? s.c : -s.s), hw: side ? s.hw : h, hd: side ? h : s.hd, y0, y1 })) };
      list.push(...s.crack.bits);
    }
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
})(typeof window === 'undefined' ? globalThis : window);
