/* Camera Shooter - the holidays: when each one is, what it is called, and what lies around on the maps that day.
   No drawing in here: that is in feasts.js, and the fireworks of New Year are in newyear.js. */
(function (root) {
  const CS = root.CS;
  /* Two of them follow the moon, so their days are written down: month and day of the main day. */
  const MOON = {
    holi: { 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20], 2031: [3, 9], 2032: [3, 27], 2033: [3, 16], 2034: [3, 5], 2035: [3, 24], 2036: [3, 12] },
    diwali: { 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2], 2033: [10, 22], 2034: [11, 10], 2035: [10, 30], 2036: [10, 18] },
  };
  /* Easter Sunday. */
  CS.easter = (y) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return [Math.floor(n / 31), (n % 31) + 1]; };
  /* Whole days from the main day to today: -1 is the day before it. */
  const away = (now, day) => (day ? Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), day[0] - 1, day[1])) / 864e5) : 999);
  /* 2 on the main day itself, 1 on the days around it. */
  const near = (now, day, before, after) => { const n = away(now, day); return n === 0 ? 2 : n >= -before && n <= after ? 1 : 0; };

  /* off: the word that keeps it away on the days it would come by itself. year: where the last present you opened is counted.
     thing: what you look for on the maps, one and many. Where two meet, the one with its main day wins, or else the first one in this list. */
  CS.FEASTS = {
    valentine: { name: "Valentine's Day", text: 'A pink sky, hearts everywhere, and heart balloons.', when: 'from 12 to 15 February', hello: "Happy Valentine's Day!", off: 'novalentine', year: 'yvalentine', thing: ['heart', 'hearts'], on: (now) => near(now, [2, 14], 2, 1) },
    holi: { name: 'Holi', text: 'Colours fly through the air, flags and bright balloons.', when: 'around Holi in March', hello: 'Happy Holi!', off: 'noholi', year: 'yholi', thing: ['bag of colour', 'bags of colour'], on: (now) => near(now, MOON.holi[now.getFullYear()], 1, 1) },
    easter: { name: 'Easter', text: 'Painted eggs, flowers, and balloons like eggs.', when: 'from Good Friday to Easter Monday', hello: 'Happy Easter!', off: 'noeaster', year: 'yeaster', thing: ['Easter egg', 'Easter eggs'], on: (now) => near(now, CS.easter(now.getFullYear()), 2, 1) },
    diwali: { name: 'Diwali', text: 'Lanterns in the sky, patterns on the ground, fireworks.', when: 'around Diwali in October or November', hello: 'Happy Diwali!', off: 'nodiwali', year: 'ydiwali', thing: ['lamp', 'lamps'], on: (now) => near(now, MOON.diwali[now.getFullYear()], 1, 1) },
    halloween: { name: 'Halloween', text: 'Night, pumpkins with a light inside, and bats.', when: 'from 25 to 31 October', hello: 'Happy Halloween!', off: 'nohalloween', year: 'yhalloween', thing: ['pumpkin', 'pumpkins'], on: (now) => near(now, [10, 31], 6, 0) },
    christmas: { name: 'Christmas', text: 'Snow on every map, lights, and a sleigh in the sky.', when: 'from 20 to 26 December', hello: 'Merry Christmas!', off: 'nochristmas', year: 'ychristmas', thing: ['present', 'presents'], on: (now) => near(now, [12, 25], 5, 1) },
    newyear: { name: 'New Year party', text: 'Fireworks, lights, a present and special things in the shop.', when: 'from 31 December to 2 January', hello: '', off: 'noparty', year: 'nyear', thing: ['rocket', 'rockets'], on: (now) => near(now, [12, 31], 0, 0) || near(now, [1, 1], 0, 1) },
  };
  CS.FEAST_IDS = Object.keys(CS.FEASTS);
  /* Which one it is now, or ''. What a super admin started counts most, then the calendar. runs(kind): is that event on? */
  CS.feastOf = (runs, now = new Date()) => { const by = (n) => CS.FEAST_IDS.find((id) => CS.FEASTS[id].on(now) >= n && !runs(CS.FEASTS[id].off)); return CS.FEAST_IDS.find((id) => runs(id)) || by(2) || by(1) || ''; };
  /* A present a year for each. Around New Year it is the year that begins. */
  CS.feastYear = (id, now = new Date()) => (id === 'newyear' ? CS.yearNow(now) : now.getFullYear());
  CS.presentWaits = (id, more, now = new Date()) => Boolean(id) && (more[CS.FEASTS[id].year] || 0) < CS.feastYear(id, now);
  /* The year the fireworks write: until spring it is this one, after that the next. */
  CS.yearNow = (now = new Date()) => (now.getMonth() < 6 ? now.getFullYear() : now.getFullYear() + 1);

  /* Looking for things: ten on a map, three at the start and two more after each wave you clear. */
  CS.HUNT = { all: 10, first: 3, more: 2, coins: 10, prize: 100, near: 0.95 };
  CS.huntShows = (wave) => Math.min(CS.HUNT.all, CS.HUNT.first + CS.HUNT.more * (Math.max(1, wave) - 1));
  /* Places on the ground: n of them, with so much room around, no further than `wall` from something you can look behind (0: anywhere),
     so far away from where you start, a gap between them (a smaller one when the first is too much to ask), and not near those in `not`.
     Never where nobody can walk. */
  CS.huntSpots = (game, seed = 1, { n = CS.HUNT.all, room = 0.42, wall = 1.1, away = 4, gap = [5, 3], not = [] } = {}) => {
    const r = CS.random(seed), half = Math.min(game.half || 16, 16) - Math.max(1, room), solids = (game.solids || []).filter((s) => !s.gone), out = [], start = game.start || { x: 0, z: 0 }, near_ = (s, x, z) => { const dx = x - s.x, dz = z - s.z; return s.round ? Math.hypot(dx, dz) - s.round : Math.hypot(Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.hw), Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.hd)); };
    const free = (x, z, w) => !solids.some((s) => s.y0 < 1.2 && near_(s, x, z) < w);
    /* From where you start you can walk there. */
    const g = game.grid, way = g && g.flood(start.x, start.z, new Uint16Array(g.n * g.n)), open = (x, z) => { if (!g) return true; const i = g.at(x), j = g.at(z); return g.inside(i, j) && way[j * g.n + i] < 65535; };
    for (let i = 0; i < 1100 && out.length < n; i++) {
      const x = (r() * 2 - 1) * half, z = (r() * 2 - 1) * half, d = gap[i < 600 ? 0 : 1];
      if (!free(x, z, room) || (wall && i < 500 && free(x, z, wall)) || !open(x, z) || Math.hypot(x - start.x, z - start.z) < away || out.some((q) => Math.hypot(q.x - x, q.z - z) < d) || not.some((q) => Math.hypot(q.x - x, q.z - z) < 0.9)) continue;
      out.push({ x, z });
    }
    return out;
  };
})(typeof window === 'undefined' ? globalThis : window);
