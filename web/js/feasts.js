/* Camera Shooter - how every map looks on a holiday (days.js says which one it is): the light, strings with things on them,
   the ground, the air, the sky, hats for zombies, and the ten things that are hidden for you to find.
   The present, the line on the first screen and the fireworks are in newyear.js.                                       */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2, { sin, cos, min, max, abs, floor, PI } = Math, { clamp } = CS;
  const rand = (a, b) => a + Math.random() * (b - a), C = (r, g, b) => new T.Color(r, g, b), rgb = (hex, k = 1) => { const c = new T.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
  /* No sky to see, or no weather. */
  const INSIDE = ['mall', 'deep', 'orbit', 'bedroom', 'hospital', 'den', 'house', 'museum', 'mine'], AIRLESS = [...INSIDE, 'moon'];
  /* night: it stays dark. bulbs: the colours of the lights. hang: what is on the strings between them. lie: what is painted on the
     ground. stand: the little things at the walls. air, sky: what flies. find: what is hidden. pop: what happens when you find it.
     hat: what some zombies wear. */
  const LOOK = (CS.FEAST_LOOK = {
    valentine: { night: false, bulbs: ['#ff2f62', '#ffffff', '#ff8fb0'], hang: ['heart'], lie: 'petals', stand: ['rose'], air: 'petals', sky: 'heart', find: 'heart', pop: 'hearts', hat: 'h-cupid', glow: [2.2, 0.4, 0.8] },
    holi: { night: false, bulbs: [], hang: ['flag'], lie: 'splash', stand: ['marigold'], air: 'powder', sky: 'stripe', find: 'powder', pop: 'powder', hat: '', glow: [1.6, 0.9, 1.8] },
    easter: { night: false, bulbs: [], hang: ['egg', 'flag'], lie: 'petals', stand: ['flower'], air: 'blossom', sky: 'egg', find: 'egg', pop: 'confetti', hat: 'h-bunny', glow: [1.8, 1.4, 0.7] },
    diwali: { night: true, bulbs: ['#ffb43a', '#ff7a1f', '#ffd87a'], hang: ['lantern'], lie: 'rangoli', stand: ['marigold'], air: 'sparks', sky: 'lanterns', rockets: 1.6, find: 'lamp', pop: 'lamps', hat: 'h-diya', glow: [2.4, 1.3, 0.4] },
    halloween: { night: true, bulbs: ['#ff8a1c', '#a24bff'], hang: ['pumpkin', 'bat'], lie: 'leaves', stand: ['grave'], air: 'leaves', sky: 'bats', find: 'pumpkin', pop: 'bats', hat: 'h-witch', glow: [2.2, 1, 0.2] },
    christmas: { night: true, bulbs: ['#ff3b30', '#2fd15a', '#ffc53a', '#3f9bff', '#fff2d8'], hang: ['ball', 'star'], lie: '', stand: ['cane'], air: 'snow', sky: 'sleigh', find: 'present', pop: 'confetti', hat: 'h-santa', glow: [2.2, 1.6, 0.6] },
    newyear: { night: true, bulbs: ['#ff3b30', '#ffb21a', '#2fd15a', '#2f9bff', '#ff4fc0'], hang: [], lie: '', stand: [], air: '', sky: '', rockets: 1, find: 'rocket', pop: 'firework', hat: 'h-party', glow: [2.2, 1.6, 0.6] },
  });
  CS.feastDark = (id) => Boolean(LOOK[id] && LOOK[id].night);

  /* The string at the top of the first screen, as a picture for the style sheet. */
  CS.garlandOf = (id) => {
    const heart = 'M0 6C-9 -1 -5 -7 0 -3C5 -7 9 -1 0 6Z', flag = 'M-7 -5H7L0 9Z', egg = 'M0 -7C5 -5 6 6 0 7C-6 6 -5 -5 0 -7Z', ball = 'M-4.5 0A4.5 4.5 0 1 0 4.5 0A4.5 4.5 0 1 0 -4.5 0Z', star = 'M0 -7L2 -2L7 -2L3 2L4 7L0 4L-4 7L-3 2L-7 -2L-2 -2Z', bat = 'M0 3L3 0L6 2L12 -4L9 4L5 3L0 8L-5 3L-9 4L-12 -4L-6 2L-3 0Z', gourd = 'M-8 1C-8 -6 8 -6 8 1C8 8 -8 8 -8 1ZM-1 -4L0 -7L2 -7L1 -4Z';
    const [paths, tones] = { valentine: [[heart], ['#ff2f62', '#ffffff', '#ff8fb0']], holi: [[flag], CS.POWDER], easter: [[egg, flag], ['#ff7aa8', '#ffd84a', '#5cc0ff', '#8fdc6a']], diwali: [[ball, flag], ['#ffb43a', '#ff5a8a', '#ffd87a', '#ff7a1f']], halloween: [[gourd, bat], ['#ff8a1c', '#8a4bd8']], christmas: [[ball, star, ball], ['#ff3b30', '#ffd45a', '#2fd15a', '#3f9bff', '#ffd45a', '#ff3b30']] }[id] || [[ball], LOOK.newyear.bulbs];
    const at = [[15, 14], [42, 21], [78, 21], [105, 14], [135, 14], [162, 21], [198, 21], [225, 14]];
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='40'><path d='M0 3Q60 30 120 3Q180 30 240 3' fill='none' stroke='#222' stroke-width='1.5'/>${at.map(([x, y], i) => `<path transform='translate(${x} ${y})' d='${paths[i % paths.length]}' fill='${tones[i % tones.length]}'/>`).join('')}</svg>`).replace(/'/g, '%27')}")`;
  };

  /* ================= the light =================
     Every map has its own day and night. A holiday starts from one of them and colours it. */
  const mix = (a, b, k) => a.clone().lerp(b, k), FAINT = { moon: 0.12, orbit: 0.12, deep: 0.4, mall: 0.5, bedroom: 0.5, hospital: 0.4, house: 0.45, museum: 0.35, mine: 0.35 };
  const DAY = {
    valentine: (m, k) => ({ fog: mix(m.fog, C(0.66, 0.36, 0.42), 0.62 * k), glow: mix(m.glow, C(1.25, 0.55, 0.52), 0.75 * k), sky: mix(m.sky, C(0.42, 0.2, 0.46), 0.75 * k), sun: mix(m.sun, C(1, 0.78, 0.72), k), top: mix(m.top, C(0.72, 0.46, 0.6), 0.55 * k), under: mix(m.under, C(0.4, 0.22, 0.24), 0.5 * k), power: max(m.power, 2.7), lamp: max(m.lamp, 0.6) }),
    holi: (m, k) => ({ fog: mix(m.fog, C(0.74, 0.62, 0.55), 0.5 * k), glow: mix(m.glow, C(1.2, 0.95, 0.6), 0.6 * k), sky: mix(m.sky, C(0.1, 0.32, 0.74), 0.85 * k), sun: mix(m.sun, C(1, 0.93, 0.8), k), top: mix(m.top, C(0.55, 0.62, 0.74), 0.5 * k), under: mix(m.under, C(0.44, 0.36, 0.3), 0.5 * k), power: max(m.power, 3.4) }),
    easter: (m, k) => ({ fog: mix(m.fog, C(0.42, 0.62, 0.8), 0.8 * k), glow: mix(m.glow, C(1.05, 0.95, 0.7), 0.7 * k), sky: mix(m.sky, C(0.05, 0.3, 0.8), 0.92 * k), sun: mix(m.sun, C(1, 0.95, 0.82), k), top: mix(m.top, C(0.6, 0.7, 0.78), 0.5 * k), under: mix(m.under, C(0.3, 0.42, 0.2), 0.7 * k), power: max(m.power, 3.8) }),
  };
  const NIGHT = {
    diwali: (m, k) => ({ fog: mix(m.fog, C(0.07, 0.035, 0.05), 0.6 * k), glow: mix(m.glow, C(0.5, 0.22, 0.07), 0.7 * k), sky: mix(m.sky, C(0.028, 0.012, 0.05), 0.7 * k), top: mix(m.top, C(0.36, 0.24, 0.34), 0.5 * k), under: mix(m.under, C(0.26, 0.13, 0.05), 0.6 * k), fill: m.fill * 1.35, power: m.power * 1.15 }),
    halloween: (m, k) => ({ fog: mix(m.fog, C(0.045, 0.026, 0.075), 0.8 * k), glow: mix(m.glow, C(0.3, 0.17, 0.4), 0.7 * k), sky: mix(m.sky, C(0.018, 0.006, 0.04), 0.8 * k), sun: mix(m.sun, C(0.8, 0.74, 1), k), top: mix(m.top, C(0.25, 0.19, 0.42), 0.6 * k), under: mix(m.under, C(0.2, 0.09, 0.04), 0.6 * k), low: m.low * 1.7, moon: 1.7, fill: m.fill * 1.5, power: m.power * 1.25 }),
    christmas: (m, k) => ({ fog: mix(m.fog, C(0.045, 0.062, 0.1), 0.7 * k), glow: mix(m.glow, C(0.16, 0.2, 0.3), 0.6 * k), sky: mix(m.sky, C(0.008, 0.016, 0.05), 0.7 * k), top: mix(m.top, C(0.3, 0.38, 0.56), 0.6 * k), under: mix(m.under, C(0.2, 0.23, 0.32), 0.6 * k), fill: m.fill * 1.15, snow: 0, aurora: max(m.aurora, 0.45) }),
    newyear: () => ({}),
  };
  /* The name of the mood for this holiday. It is made the first time somebody asks. */
  CS.feastMood = (moods, id, base) => {
    const look = LOOK[id]; if (!look || !moods.party) return '';
    if (!moods[id]) { const m = look.night ? moods.party : { ...moods.day, rain: 0, sand: 0, snow: 0, thick: moods.day.thick * 0.6, low: moods.day.low * 0.6, wet: moods.day.wet * 0.4, torch: 0 }; moods[id] = { ...m, ...(look.night ? NIGHT : DAY)[id](m, FAINT[base] || 1) }; }
    return id;
  };

  /* ================= strings with lights and things on them ================= */
  const slim = (k, n, i) => {
    if (n === 'heart') { for (const d of [1, -1]) k.ball([0.075, 0.12, 0.045], { at: [d * 0.044, -0.2, 0], rot: [0, 0, -d * 0.66], color: ['#e0142e', '#ff5a8a', '#ffe1e8'][i % 3], rough: 0.3, glow: 0.35, seg: 9, rows: 6 }); }
    else if (n === 'flag') { const c = [...CS.POWDER, '#ffffff'][i % 7]; k.slab(i % 2 ? [[-0.14, 0], [0.14, 0], [0.14, -0.26], [0, -0.19], [-0.14, -0.26]] : [[-0.15, 0], [0.15, 0], [0, -0.32]], 0.008, { color: c, rough: 0.8, glow: 0.22, bevel: 0 }); }
    else if (n === 'egg') k.place({ at: [0, -0.33, 0], scale: 0.27 }, () => CS.TRINKETS.egg(k, i, 8));
    else if (n === 'lantern') { const c = ['#ff9a1f', '#ff3f6a', '#ffd23c', '#38c8b8'][i % 4]; k.loft([[-0.44, 0.05, 0.05], [-0.4, 0.1, 0.1], [-0.27, 0.15, 0.15], [-0.14, 0.1, 0.1], [-0.1, 0.05, 0.05]], { seg: 8, flat: true, color: c, glow: 1.15, rough: 0.8 }); for (const x of [-0.05, 0, 0.05]) k.slab([[-0.012, 0], [0.012, 0], [0.012, -0.16], [-0.012, -0.16]], 0.005, { at: [x, -0.44, 0], color: '#fff0c0', glow: 0.5, bevel: 0 }); }
    else if (n === 'pumpkin') { k.ball([0.15, 0.12, 0.15], { at: [0, -0.18, 0], color: '#ee7414', glow: 0.35, rough: 0.6, seg: 10, rows: 7, paint: (x, y, z) => ({ dim: 0.78 + 0.3 * abs(cos(Math.atan2(x, z) * 5)) }) }); k.can(0.02, 0.014, 0.07, { at: [0, -0.05, 0], color: '#4e7a2c', seg: 6 }); for (const f of [0, PI]) k.place({ rot: [0, f, 0] }, () => { for (const s of [1, -1]) k.slab([[-0.03, 0.02], [0.03, 0.02], [0, -0.025]], 0.02, { at: [s * 0.05, -0.15, 0.137], rot: [0, s * 0.35, 0], color: '#ffd23c', glow: 2.4, bevel: 0 }); k.slab([[-0.075, 0.018], [-0.025, 0], [0.025, 0], [0.075, 0.018], [0.04, -0.03], [0, -0.012], [-0.04, -0.03]], 0.02, { at: [0, -0.21, 0.143], color: '#ffd23c', glow: 2.4, bevel: 0 }); }); }
    else if (n === 'bat') k.slab([[0, -0.12], [0.035, -0.08], [0.05, -0.04], [0.085, -0.02], [0.24, 0.05], [0.2, -0.06], [0.14, -0.05], [0.1, -0.12], [0.04, -0.13], [0, -0.2], [-0.04, -0.13], [-0.1, -0.12], [-0.14, -0.05], [-0.2, -0.06], [-0.24, 0.05], [-0.085, -0.02], [-0.05, -0.04], [-0.035, -0.08]], 0.012, { color: '#241433', rough: 0.7, bevel: 0 });
    else if (n === 'ball') { const c = ['#d81f2e', '#f2b52e', '#2f6fe0', '#1f9a4a', '#d8dfe6'][i % 5]; k.ball(0.1, { at: [0, -0.17, 0], color: c, rough: 0.12, metal: 0.4, glow: 0.12, seg: 12, rows: 8 }); k.can(0.026, 0.026, 0.035, { at: [0, -0.062, 0], color: '#f2b52e', rough: 0.3, metal: 0.6, seg: 8 }); }
    else if (n === 'star') { const p = []; for (let j = 0; j < 10; j++) { const a = (j / 10) * TAU, r = j % 2 ? 0.055 : 0.13; p.push([-sin(a) * r, cos(a) * r - 0.17]); } k.slab(p, 0.03, { color: '#ffd45a', rough: 0.3, glow: 0.9, bevel: 0.006 }); }
  };
  class Strings {
    constructor(view, look) {
      const { game, world } = view, solids = (game.solids || []).filter((s) => !s.gone && !s.lift && !s.door && !s.blast && s.y0 < 0.3 && s.y1 > 1.2 && Math.hypot(s.x, s.z) < 24), spots = [], chains = [];
      this.group = new T.Group();
      for (const s of solids) { const h = max(s.y1 + 0.6, 3.4); if (h < 6.5 && spots.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 3)) spots.push({ x: s.x, z: s.z, low: s.y1, h }); }
      /* Where there is little to tie them to, a few thin posts of their own. */
      for (let i = 0; i < 8 && spots.length < 14; i++) { const a = i * 0.785 + 0.39, x = sin(a) * 8.6, z = cos(a) * 8.6; if (spots.every((q) => Math.hypot(q.x - x, q.z - z) > 3.2) && !(game.solids || []).some((s) => Math.hypot(s.x - x, s.z - z) < max(s.hw || 0, s.hd || 0) + 0.5)) spots.push({ x, z, low: 0, h: 4.4 }); }
      /* The shortest ways first, and no more than two at one post. */
      const ways = spots.flatMap((a, i) => spots.slice(i + 1).map((b) => ({ a, b, d: Math.hypot(a.x - b.x, a.z - b.z) }))).filter((w) => w.d > 3.5 && w.d < 17).sort((p, q) => p.d - q.d), most = world.level === 'low' ? 7 : 13;
      for (const w of ways) { if (chains.length >= most) break; if ((w.a.n || 0) > 1 || (w.b.n || 0) > 1) continue; w.a.n = (w.a.n || 0) + 1; w.b.n = (w.b.n || 0) + 1; chains.push(w); }
      const posts = new CS.Sculpt({ color: '#3a3f42', rough: 0.6, metal: 0.6 }), wire = [], bulbs = [], things = new CS.Sculpt(), lit = look.bulbs.length > 0;
      let thing = 0;
      for (const q of spots) if (q.n) posts.can(0.03, 0.03, q.h - q.low + 0.05, { at: [q.x, (q.h + q.low) / 2, q.z], seg: 6 });
      for (const { a, b, d } of chains) {
        const at = (k) => [a.x + (b.x - a.x) * k, a.h + (b.h - a.h) * k - sin(k * PI) * (0.25 + d * 0.035), a.z + (b.z - a.z) * k], n = max(6, Math.round(d / 0.55)), yaw = Math.atan2(b.x - a.x, b.z - a.z) - PI / 2;
        for (let i = 0; i < n; i++) wire.push(...at(i / n), ...at((i + 1) / n));
        for (let i = 1; i < n; i++) {
          const kind = look.hang.length && (!lit || i % 2) ? look.hang[thing % look.hang.length] : '', p = at(i / n);
          if (kind) k_(things, p, yaw, kind, thing++);
          if (lit && (!kind || !look.hang.length)) { p[1] -= 0.09; bulbs.push(p); }
        }
      }
      if (!wire.length) return;
      const line = new T.BufferGeometry(); line.setAttribute('position', new T.Float32BufferAttribute(wire, 3));
      this.group.add(new T.LineSegments(line, CS.fogged(new T.LineBasicMaterial({ color: '#15181a' }))));
      this.group.add(new T.Mesh(posts.geometry(), CS.surface({ scale: 4 })));
      if (thing) { const m = new T.Mesh(things.geometry(), CS.surface({ scale: 5, bump: 0.25 })); m.castShadow = world.level === 'high'; this.group.add(m); }
      if (!lit) return;
      this.tex = CS.drawTexture(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.16, 'rgba(255,255,255,.85)'); q.addColorStop(0.26, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
      /* The colours take turns to be bright. */
      this.sets = look.bulbs.map((color, n, all) => {
        const g = new T.BufferGeometry(), m = new T.PointsMaterial({ map: this.tex, color, size: 0.55, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
        g.setAttribute('position', new T.Float32BufferAttribute(bulbs.filter((_, i) => i % all.length === n).flat(), 3));
        const p = new T.Points(g, m); p.renderOrder = 24; this.group.add(p);
        return p;
      });
    }
    update(t) { if (this.sets) this.sets.forEach((p, i, all) => { const k = 0.5 + 0.5 * sin(t * 2.1 - (i * TAU) / all.length); p.material.opacity = 0.55 + 0.45 * k; p.material.size = 0.48 + 0.16 * k; }); }
  }
  const k_ = (k, p, yaw, kind, i) => k.place({ at: p, rot: [0, yaw, 0] }, () => slim(k, kind, i));

  /* ================= painted on the ground ================= */
  const blob = (g, x, y, r, n, rough) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = r * (1 + (i % n === 0 ? 0 : (Math.random() - 0.5) * rough)); g[i ? 'lineTo' : 'moveTo'](x + sin(a) * q, y + cos(a) * q); } g.fill(); };
  const PAINT = {
    /* Somebody dropped a bag of powder here. White, so that every quad can have a colour of its own. */
    splash: (g, s) => { g.fillStyle = '#fff'; const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.36); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.55, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); g.fillStyle = 'rgba(255,255,255,.75)'; blob(g, s / 2, s / 2, s * 0.17, 22, 0.7); for (let i = 0; i < 70; i++) { const a = rand(0, TAU), d = s * (0.16 + Math.random() ** 1.6 * 0.3); g.globalAlpha = rand(0.35, 0.9); blob(g, s / 2 + sin(a) * d, s / 2 + cos(a) * d, rand(1.5, s * 0.02), 9, 0.6); } g.globalAlpha = 1; },
    petals: (g, s) => { for (let i = 0; i < 60; i++) { const a = rand(0, TAU), d = s * 0.46 * Math.sqrt(Math.random()), t = s * rand(0.018, 0.034); g.save(); g.translate(s / 2 + sin(a) * d, s / 2 + cos(a) * d); g.rotate(rand(0, TAU)); g.fillStyle = `hsl(0 0% ${rand(74, 100)}%)`; g.beginPath(); g.moveTo(0, t); g.bezierCurveTo(-t * 1.5, 0, -t * 0.9, -t * 1.3, 0, -t * 0.55); g.bezierCurveTo(t * 0.9, -t * 1.3, t * 1.5, 0, 0, t); g.fill(); g.restore(); } },
    leaves: (g, s) => { for (let i = 0; i < 54; i++) { const a = rand(0, TAU), d = s * 0.46 * Math.sqrt(Math.random()), t = s * rand(0.026, 0.046); g.save(); g.translate(s / 2 + sin(a) * d, s / 2 + cos(a) * d); g.rotate(rand(0, TAU)); g.fillStyle = ['#c8641a', '#a83a12', '#d89a24', '#7a3a14', '#b84a10'][i % 5]; g.beginPath(); g.moveTo(0, -t * 1.5); for (const [x, y] of [[0.5, -0.8], [1.1, -0.9], [0.8, -0.2], [1.3, 0.3], [0.5, 0.4], [0, 1], [-0.5, 0.4], [-1.3, 0.3], [-0.8, -0.2], [-1.1, -0.9], [-0.5, -0.8]]) g.lineTo(x * t, y * t); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,16,4,.6)'; g.lineWidth = s * 0.004; g.beginPath(); g.moveTo(0, -t); g.lineTo(0, t * 1.6); g.stroke(); g.restore(); } },
    /* Patterns out of coloured powder, ring after ring. */
    rangoli: (g, s) => {
      g.translate(s / 2, s / 2); const petal = (n, r0, r1, w, fill, line = 'rgba(255,248,230,.95)') => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); g.beginPath(); g.moveTo(0, r0); g.bezierCurveTo(w, r0 + (r1 - r0) * 0.35, w * 0.9, r0 + (r1 - r0) * 0.75, 0, r1); g.bezierCurveTo(-w * 0.9, r0 + (r1 - r0) * 0.75, -w, r0 + (r1 - r0) * 0.35, 0, r0); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = s * 0.0065; g.stroke(); g.restore(); } }, disc = (r, fill) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = 'rgba(255,248,230,.95)'; g.lineWidth = s * 0.007; g.stroke(); }, dots = (n, r, w, fill) => { g.fillStyle = fill; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.beginPath(); g.arc(sin(a) * r, cos(a) * r, w, 0, TAU); g.fill(); } };
      petal(16, s * 0.3, s * 0.47, s * 0.062, '#0c8f8a'); petal(16, s * 0.27, s * 0.4, s * 0.045, '#ffc414'); disc(s * 0.33, '#c4126a'); petal(12, s * 0.16, s * 0.325, s * 0.056, '#ff7a14'); petal(12, s * 0.17, s * 0.27, s * 0.028, '#ffe25a'); disc(s * 0.18, '#5a1a9a'); petal(8, s * 0.04, s * 0.175, s * 0.045, '#ff4f9a'); disc(s * 0.055, '#ffc414'); dots(16, s * 0.445, s * 0.011, '#fff6e0'); dots(24, s * 0.3, s * 0.007, '#fff6e0'); dots(1, 0, s * 0.02, '#e0301a'); g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
  const SHADES = { splash: [...CS.POWDER], petals: null, leaves: ['#ffffff'], rangoli: ['#ffffff'] };
  class Floor {
    constructor(view, id, kind, places) {
      const p = [], u = [], c = [], n = [], t = [], tones = SHADES[kind] || (id === 'easter' ? ['#ff9cc8', '#ffe07a', '#ffffff'] : ['#d8142e', '#ff6a94', '#ffc0d0']);
      places.forEach((q, i) => { const s = q.size / 2, a = q.turn, b = p.length / 3, col = new T.Color(tones[i % tones.length]); for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { p.push(q.x + (x * cos(a) + z * sin(a)) * s, 0.012 + (i % 5) * 0.0016, q.z + (z * cos(a) - x * sin(a)) * s); u.push(x / 2 + 0.5, z / 2 + 0.5); c.push(col.r, col.g, col.b); n.push(0, 1, 0); } t.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(t);
      const s = view.world.quality.shadow <= 512 ? 256 : 512; this.tex = CS.drawTexture(s, s, (q) => PAINT[kind](q, s));
      const glows = kind === 'rangoli' ? 0.13 : 0;
      this.mesh = new T.Mesh(g, CS.fogged(new T.MeshLambertMaterial({ map: this.tex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(glows ? { emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: glows } : {}) })));
      this.mesh.receiveShadow = true; this.mesh.renderOrder = 2;
    }
  }

  /* ================= in the air =================
     A box of little things that goes along with you, so there are always some around. */
  const HEART = 'vec2 q = vUv * 1.25; q.y += 0.18; float a = q.x * q.x + q.y * q.y - 0.55; float s = 1.0 - step(0.0, a * a * a - q.x * q.x * q.y * q.y * q.y);';
  const AIR = {
    petals: { n: 1, span: [15, 8], go: [0.5, -0.55, 0.25], sway: 0.45, spin: 1.5, size: [0.035, 0.03], shape: HEART, tones: ['#e0142e', '#ff5a8a', '#ffb3c6', '#ffffff'] },
    blossom: { n: 1, span: [15, 8], go: [0.55, -0.42, 0.2], sway: 0.5, spin: 1.3, size: [0.02, 0.017], shape: 'float s = 1.0 - step(1.0, length(vec2(vUv.x * (1.5 - 0.5 * vUv.y), vUv.y)));', tones: ['#ff8fbe', '#ffc4dc', '#ffffff', '#ffe98a'] },
    leaves: { n: 0.7, span: [16, 8], go: [1.1, -0.75, 0.5], sway: 0.6, spin: 2.2, size: [0.045, 0.035], shape: 'float s = 1.0 - step(1.0, length(vec2(vUv.x * (1.7 + 0.5 * sin(vUv.y * 9.0)), vUv.y)));', tones: ['#c8641a', '#a83a12', '#d89a24', '#8a4a1a'] },
    powder: { n: 0.42, soft: true, span: [18, 5], go: [0.5, 0.06, 0.3], sway: 0.5, spin: 0, size: [0.6, 0.9], shape: 'float s = smoothstep(1.0, 0.0, length(vUv)); s *= s * 0.15;', tones: CS.POWDER },
    sparks: { n: 0.55, soft: true, add: true, span: [15, 7], go: [0.15, 0.34, 0.1], sway: 0.35, spin: 0, size: [0.012, 0.016], shape: 'float s = smoothstep(1.0, 0.0, length(vUv));', tones: ['#ffc14a', '#ff8a1c', '#ffe6a0'] },
  };
  const f3 = (v) => `vec3(${v.map((x) => x.toFixed(3)).join(', ')})`;
  function airMesh(kind, most) {
    const a = AIR[kind], count = Math.max(8, Math.round(most * a.n)), g = new T.InstancedBufferGeometry(), seed = new Float32Array(count * 4).map(() => Math.random()), tone = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tone.set(rgb(a.tones[i % a.tones.length]), i * 3);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4)); g.setAttribute('tone', new T.InstancedBufferAttribute(tone, 3)); g.instanceCount = count;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: a.add ? T.AdditiveBlending : T.NormalBlending, uniforms: { uTime: CS.shared.uTime, eye: { value: new T.Vector3() }, light: { value: new T.Color(1, 1, 1) } },
      vertexShader: `
        attribute vec4 seed; attribute vec3 tone; uniform vec3 eye; uniform float uTime; varying float vA; varying vec2 vUv; varying vec3 vC;
        void main() {
          vec3 span = ${f3([a.span[0], a.span[1], a.span[0]])};
          vec3 p = mod(seed.xyz * span + ${f3(a.go)} * (0.7 + 0.6 * seed.w) * uTime + ${a.sway.toFixed(3)} * sin(uTime * 0.9 + seed.wxy * 20.0) - eye, span) - span * 0.5 + eye;
          float size = ${a.size[0].toFixed(3)} + seed.w * ${a.size[1].toFixed(3)}; vUv = position.xy; vC = tone; vec4 v;
          ${a.spin ? `float a = uTime * ${a.spin.toFixed(2)} * (0.6 + seed.x) + seed.y * 40.0, b = uTime * ${(a.spin * 0.8).toFixed(2)} * (0.6 + seed.z) + seed.x * 40.0;
          vec3 s = normalize(vec3(cos(a), 0.5 * sin(b), sin(a))), t = normalize(cross(s, vec3(sin(b), 0.4 + abs(cos(b)), 0.3)));
          v = viewMatrix * vec4(p + (s * position.x + t * position.y) * size, 1.0); vC *= 0.72 + 0.4 * abs(normalize(cross(s, t)).y);` : 'v = viewMatrix * vec4(p, 1.0); v.xy += position.xy * size;'}
          float d = length(p - eye); vA = (1.0 - smoothstep(${(a.span[0] * 0.34).toFixed(1)}, ${(a.span[0] * 0.49).toFixed(1)}, d)) * smoothstep(${a.soft && !a.add ? '1.6, 3.6' : '0.7, 1.5'}, d) * step(0.0, p.y);
          ${a.add ? 'vA *= 0.35 + 0.65 * abs(sin(uTime * (1.5 + 3.0 * seed.w) + seed.x * 30.0));' : ''}
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying float vA; varying vec2 vUv; varying vec3 vC; uniform vec3 light;
        void main() {
          ${a.shape}
          float al = s * vA; if (al < 0.004) discard;
          gl_FragColor = vec4(vC${a.add ? ' * 1.6' : ' * light'}, al);
          #include <colorspace_fragment>
        }` });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 30;
    return mesh;
  }

  /* ================= in the sky ================= */
  const SKY = {
    /* A balloon as big as a house, with a basket under it. */
    balloon(k, kind, i) {
      const S = 4.4, rope = { color: '#5a4632', rough: 1 };
      if (kind === 'heart') for (const d of [1, -1]) k.ball([S * 0.62, S * 1.02, S * 0.52], { at: [d * S * 0.36, S * 1.05, 0], rot: [0, 0, -d * 0.62], color: ['#e0142e', '#ff5a8a', '#ffd3de'][i % 3], rough: 0.4, glow: 0.12, seg: 26, rows: 18 });
      else if (kind === 'egg') k.place({ at: [0, 0.1, 0], scale: [S * 2.05, S * 2.2, S * 2.05] }, () => CS.TRINKETS.egg(k, [0, 1, 3, 5][i % 4], 26));
      else { const rings = []; for (let j = 0; j <= 16; j++) { const u = j / 16, y = u * S * 2.1, r = u < 0.45 ? S * (0.16 + 0.86 * sin((u / 0.45) * PI / 2) ** 1.1) : S * 1.02 * Math.sqrt(max(0.0001, 1 - ((u - 0.45) / 0.55) ** 2)); rings.push([y, r, r]); } const c = CS.POWDER; k.loft(rings, { seg: 48, rough: 0.5, glow: 0.12, paint: (x, y, z, a, b, d, n) => ({ color: floor((n % 48) / 4) % 2 ? c[(floor((n % 48) / 8) + i) % 6] : '#fff6e6' }) }); }
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tube([[x * 0.8, 0.9, z * 0.8], [x * 0.5, -1.6, z * 0.5]], 0.045, { ...rope, seg: 5 });
      k.box(1.25, 0.9, 1.25, { at: [0, -2, 0], color: '#a8743c', rough: 0.9, bevel: 0.08 }); k.box(1.4, 0.16, 1.4, { at: [0, -1.55, 0], color: '#6b4422', rough: 0.9, bevel: 0.05 });
    },
    /* Four reindeer, and somebody who has a long night. */
    sleigh(k) {
      const red = { color: '#c4161f', rough: 0.5 }, gold = { color: '#f2b52e', rough: 0.3, metal: 0.4, glow: 0.5 }, fur = { color: '#8a5a34', rough: 0.95 }, dark = { color: '#4a2e1a', rough: 0.95 };
      /* It flies along +x. */
      k.slab([[-1.5, 0.35], [-1.6, 1.5], [-1.2, 1.55], [-1, 0.95], [0.6, 0.85], [0.9, 1.25], [1.35, 1.3], [1.3, 0.75], [0.95, 0.35]], 1.1, { ...red, glow: 0.1, bevel: 0.05 }); k.box(2.7, 0.08, 1.16, { at: [-0.2, 0.36, 0], ...gold, bevel: 0.02 });
      for (const z of [0.55, -0.55]) { k.tube([[-1.7, 0.06, z], [0.9, 0.06, z], [1.5, 0.2, z], [1.7, 0.6, z], [1.45, 0.8, z]], 0.05, gold); for (const x of [-1, 0.6]) k.tube([[x, 0.06, z], [x, 0.4, z * 0.85]], 0.035, gold); }
      k.ball([0.62, 0.68, 0.5], { at: [-0.85, 1.35, 0], color: '#7a2f1a', rough: 0.95, seg: 14, rows: 10 }); k.place({ at: [-0.75, 1.85, 0.1], rot: [0.2, 0.4, 0.2], scale: 0.55 }, () => CS.TRINKETS.present(k, 1)); k.place({ at: [-1.1, 1.75, -0.1], rot: [0.1, 0.9, -0.2], scale: 0.5 }, () => CS.TRINKETS.present(k, 2));
      k.ball([0.34, 0.42, 0.36], { at: [0.05, 1.3, 0], ...red, seg: 14, rows: 9 }); k.ball(0.2, { at: [0.12, 1.86, 0], color: '#d99a7a', rough: 0.6, seg: 12, rows: 8 }); k.ball([0.19, 0.21, 0.2], { at: [0.2, 1.72, 0], color: '#fbfaf4', rough: 1, seg: 12, rows: 8 }); k.can(0.22, 0.2, 0.1, { at: [0.1, 1.97, 0], color: '#fbfaf4', rough: 1 }); k.tube([[0.1, 2.0, 0], [0.02, 2.25, 0], [-0.22, 2.3, 0]], [0.19, 0.1, 0.03], red); k.ball(0.06, { at: [-0.26, 2.27, 0], color: '#fbfaf4', seg: 8, rows: 6 }); k.tube([[0.1, 1.5, 0.25], [0.5, 1.45, 0.2], [0.75, 1.5, 0.1]], 0.09, red); k.tube([[0.1, 1.5, -0.25], [0.5, 1.45, -0.2], [0.75, 1.5, -0.1]], 0.09, red);
      for (let n = 0; n < 2; n++) for (const z of [0.42, -0.42]) {
        const x = 2.9 + n * 1.9, lead = n === 1, l = z > 0 ? 0 : 0.5;
        k.loft([[-0.55, 0.12, 0.12], [-0.4, 0.23, 0.25], [0, 0.22, 0.25], [0.4, 0.21, 0.23], [0.52, 0.1, 0.1]], { at: [x, 0.95, z], rot: [0, 0, -PI / 2], ...fur, seg: 12 });
        k.tube([[x + 0.42, 1.02, z], [x + 0.62, 1.32, z], [x + 0.72, 1.5, z]], [0.15, 0.1, 0.09], { ...fur, seg: 9 }); k.ball([0.21, 0.12, 0.11], { at: [x + 0.84, 1.54, z], rot: [0, 0, -0.25], ...fur, seg: 11, rows: 8 }); k.ball(lead && z > 0 ? 0.085 : 0.05, { at: [x + 1.05, 1.49, z], color: lead && z > 0 ? '#ff2a1a' : '#1a1210', glow: lead && z > 0 ? 5 : 0, seg: 9, rows: 6 });
        for (const s of [1, -1]) { k.tube([[x + 0.72, 1.62, z + s * 0.06], [x + 0.6, 1.85, z + s * 0.2], [x + 0.72, 2.12, z + s * 0.25]], 0.022, dark); k.tube([[x + 0.6, 1.85, z + s * 0.2], [x + 0.4, 2.0, z + s * 0.24]], 0.018, dark); k.ball([0.03, 0.07, 0.03], { at: [x + 0.68, 1.62, z + s * 0.14], rot: [s * 0.8, 0, 0], ...fur, seg: 6, rows: 5 }); k.tube([[x + 0.35, 0.82, z + s * 0.12], [x + 0.62 - l * 0.4, 0.5, z + s * 0.12], [x + 0.85 - l, 0.3, z + s * 0.12]], [0.07, 0.045, 0.035], { ...fur, seg: 7 }); k.tube([[x - 0.38, 0.85, z + s * 0.12], [x - 0.6 + l * 0.3, 0.5, z + s * 0.12], [x - 0.95 + l * 0.8, 0.32, z + s * 0.12]], [0.09, 0.045, 0.035], { ...fur, seg: 7 }); }
        k.ball([0.07, 0.1, 0.06], { at: [x - 0.58, 1.08, z], color: '#f2ead8', seg: 7, rows: 5 }); k.can(0.255, 0.255, 0.07, { at: [x + 0.2, 0.96, z], rot: [0, 0, PI / 2], ...gold, open: true, seg: 14 });
        k.tube([[x + 0.2, 1.1, z], [x - 1, 1.15, z * 0.6], [n ? x - 1.7 : 0.8, n ? 1.1 : 1.45, n ? z : z * 0.3]], 0.014, dark);
      }
    },
    /* On her broom, along +x. */
    witch(k) {
      const black = { color: '#120e18', rough: 0.9 }, wood = { color: '#6b4422', rough: 0.9 };
      k.tube([[-1.5, 0.95, 0], [1.6, 1.12, 0]], 0.04, wood); k.loft([[0, 0.05, 0.05], [0.2, 0.12, 0.12], [0.65, 0.2, 0.2], [0.8, 0.12, 0.12]], { at: [-0.95, 0.98, 0], rot: [0, 0, PI / 2 + 0.05], color: '#c79a4e', rough: 1, seg: 9 });
      k.loft([[0.85, 0.24, 0.2], [1.1, 0.27, 0.2], [1.5, 0.19, 0.15], [1.7, 0.08, 0.08]], { at: [-0.05, 0, 0], ...black, seg: 12 }); k.tube([[0.05, 1.05, 0.12], [0.42, 0.95, 0.14], [0.5, 0.55, 0.14], [0.66, 0.48, 0.14]], [0.12, 0.09, 0.06, 0.04], black); k.tube([[0, 1.55, 0.14], [0.35, 1.32, 0.12], [0.7, 1.12, 0.03]], 0.06, black);
      k.ball(0.16, { at: [0.05, 1.86, 0], color: '#7fae4a', rough: 0.7, seg: 11, rows: 8 }); k.can(0.04, 0.004, 0.16, { at: [0.24, 1.85, 0], rot: [0, 0, -PI / 2 - 0.2], color: '#7fae4a', seg: 6 }); k.loft([[0, 0.36, 0.36], [0.03, 0.34, 0.34], [0.05, 0.17, 0.17], [0.3, 0.1, 0.1, -0.04], [0.55, 0.02, 0.02, -0.16]], { at: [0.03, 1.95, 0], rot: [0, 0, 0.12], ...black, seg: 14 });
      k.slab([[0.0, 1.65], [-0.5, 1.6], [-1.3, 1.75], [-1.15, 1.45], [-1.45, 1.25], [-1.05, 1.15], [-0.95, 0.9], [-0.25, 1.0]], 0.04, { color: '#3a1a5a', rough: 0.9 });
      /* The cat comes along. */
      k.ball([0.17, 0.13, 0.1], { at: [-0.55, 1.12, 0], ...black, seg: 9, rows: 6 }); k.ball(0.09, { at: [-0.42, 1.28, 0], ...black, seg: 8, rows: 6 }); for (const s of [1, -1]) { k.can(0.03, 0.002, 0.07, { at: [-0.42, 1.38, s * 0.045], ...black, seg: 5 }); k.ball(0.016, { at: [-0.345, 1.29, s * 0.035], color: '#d8ff3a', glow: 4, seg: 6, rows: 4 }); } k.tube([[-0.7, 1.15, 0], [-0.9, 1.3, 0], [-0.88, 1.5, 0]], 0.022, black);
    },
    lantern(k) { k.loft([[0, 0.34, 0.34], [0.5, 0.52, 0.52], [1.0, 0.5, 0.5], [1.2, 0.3, 0.3], [1.26, 0.02, 0.02]], { seg: 9, open: 'bottom', color: '#ff9a2a', glow: 1.5, rough: 1, paint: (x, y) => ({ dim: 1.25 - y * 0.62 }) }); },
  };
  /* A fir tree with everything on it. They stand outside, where nobody walks into them. */
  function fir(k, x, z, h, turn) {
    k.place({ at: [x, 0, z], rot: [0, turn, 0], scale: h }, () => {
      k.can(0.045, 0.035, 0.2, { at: [0, 0.08, 0], color: '#5a3a20', rough: 0.95, seg: 7 });
      for (let i = 0; i < 4; i++) { const y = 0.14 + i * 0.2, r = 0.33 - i * 0.075; k.loft([[y, r, r], [y + 0.03, r * 0.94, r * 0.94], [y + 0.27, r * 0.16, r * 0.16]], { seg: 11, twist: i * 0.4, color: '#1f5a34', rough: 0.95, paint: (px, py) => (py > y + 0.1 + 0.05 * sin(px * 60) ? { color: '#dfe8f2' } : {}) }); for (let j = 0; j < 8 - i; j++) { const a = (j / (8 - i)) * TAU + i, q = r * 0.93; k.ball(0.027, { at: [sin(a) * q, y + 0.022, cos(a) * q], color: ['#ff3b30', '#ffc53a', '#3f9bff', '#ff6ec7', '#fff2d8'][(i + j) % 5], glow: 6, seg: 6, rows: 4 }); } }
      const p = []; for (let j = 0; j < 10; j++) { const a = (j / 10) * TAU, r = j % 2 ? 0.028 : 0.068; p.push([-sin(a) * r, cos(a) * r]); } k.slab(p, 0.02, { at: [0, 1.06, 0], color: '#ffd45a', glow: 5 });
    });
  }

  /* ================= everything of one holiday on one map ================= */
  CS.Feast = class Feast {
    constructor(view, id) {
      const { game, world, scene } = view, look = LOOK[id], q = world.quality, low = q.shadow <= 512, seed = [...String(view.kind)].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 99991;
      Object.assign(this, { id, look, view, scene, of: game.solids, group: new T.Group(), flock: null, t: 0, next: rand(3, 7) });
      this.strings = new Strings(view, look); this.group.add(this.strings.group);
      this.stuff = CS.surface({ scale: 3, bump: 0.3, rim: '#20242a' });
      const ask = (n, o) => CS.huntSpots(game, seed + n, o);
      /* Little things at the walls. */
      this.stands = look.stand.length ? ask(1, { n: low ? 8 : 14, away: 0, gap: [2.6, 2] }) : [];
      if (this.stands.length) { const k = new CS.Sculpt(), r = CS.random(seed); for (const [i, s] of this.stands.entries()) { const kind = look.stand[i % look.stand.length], many = { rose: 3, flower: 4, marigold: 1, cane: 2, grave: 1 }[kind]; for (let j = 0; j < many; j++) { const a = r() * TAU, d = many > 1 ? 0.12 + r() * 0.16 : 0; k.place({ at: [s.x + sin(a) * d, 0, s.z + cos(a) * d], rot: [kind === 'grave' ? -0.08 : (r() - 0.5) * 0.3, kind === 'grave' ? Math.round(r() * 4) * PI / 2 + (r() - 0.5) * 0.5 : r() * TAU, (r() - 0.5) * 0.24], scale: { rose: 0.62, flower: 0.5, marigold: 0.55, cane: 0.72, grave: 0.72 }[kind] * (0.85 + r() * 0.3) }, () => CS.TRINKETS[kind](k, i + j)); } } this.put(k); }
      /* Paint on the ground, where nothing stands. */
      if (look.lie) { const r = CS.random(seed + 5), big = look.lie === 'rangoli', places = ask(2, { n: big ? 5 : 16, room: big ? 1.5 : 0.7, wall: 0, away: big ? 3 : 0, gap: big ? [7, 5] : [3.4, 2.4] }).map((p) => ({ ...p, size: big ? 2.9 : 2 + r() * 1.5, turn: r() * TAU })); if (places.length) { this.floor = new Floor(view, id, look.lie, places); this.group.add(this.floor.mesh); } }
      const out = !INSIDE.includes(world.base), cold = id === 'christmas' && !AIRLESS.includes(world.base);
      if (cold) { world.whiten(true); this.white = true; } if (cold && world.base !== 'ship') { const k = new CS.Sculpt(), r = CS.random(seed + 9), half = game.half || 16; for (let i = 0, n = low ? 6 : 10; i < n; i++) { const a = ((i + 0.3 + r() * 0.4) / n) * TAU, side = max(abs(sin(a)), abs(cos(a))), d = (half + 5.5 + r() * 5) / side; fir(k, sin(a) * d, cos(a) * d, 4.6 + r() * 2.4, r() * 6); } this.put(k); }
      /* What flies. */
      if (look.air && (id !== 'christmas' || cold)) { this.air = look.air === 'snow' ? CS.weatherMesh(q.rain, 'snow') : airMesh(look.air, q.rain); this.group.add(this.air); }
      if (out) this.sky(look.sky, low);
      scene.add(this.group);
    }
    put(k) { this.group.add(CS.spread(k.geometry(), this.stuff, { cast: true })); }
    sky(kind, low) {
      this.high = CS.surface({ scale: 0.35, bump: 0.2 });
      const big = (fill) => { const k = new CS.Sculpt(); fill(k); const m = new T.Mesh(k.geometry(), this.high); m.frustumCulled = false; this.group.add(m); return m; };
      if (['heart', 'egg', 'stripe'].includes(kind)) this.balloons = [[0.5, 46, 15], [-0.95, 58, 21], [1.7, 50, 18], [2.9, 62, 24], [-2.1, 48, 14], [0.05, 74, 27]].slice(0, low ? 4 : 6).map(([a, d, y], i) => ({ a, d, y, m: big((k) => SKY.balloon(k, kind, i)) }));
      if (kind === 'bats') { const n = low ? 14 : 30; this.flock = new CS.Bats(n); this.group.add(this.flock.mesh); this.flap = Array.from({ length: n }, (_, i) => ({ r: rand(5, 26), y: rand(5.5, 13), a: rand(0, TAU), v: rand(0.25, 0.5) * (i % 5 ? 1 : -1), s: rand(0.5, 0.95), f: rand(11, 17), x: rand(-4, 4), z: rand(-4, 4) })); this.rider = big(SKY.witch); }
      if (kind === 'sleigh') this.rider = big(SKY.sleigh);
      if (this.rider) this.rider.visible = false;
      if (kind === 'lanterns') { const n = low ? 22 : 46, k = new CS.Sculpt(); SKY.lantern(k); this.fleet = new T.InstancedMesh(k.geometry(), this.high, n); this.fleet.frustumCulled = false; this.group.add(this.fleet); this.lamps = Array.from({ length: n }, () => ({ a: rand(0, TAU), d: rand(20, 66), y: rand(0, 1), v: rand(0.012, 0.022), s: rand(0.8, 1.35), w: rand(0, 6) })); }
    }
    /* Something crosses the sky in front of you every now and then. */
    ride(dt, idle) {
      const { view, rider } = this, { camera, eye, fx } = view, sleigh = this.id === 'christmas';
      if (!this.trip) { if ((this.next -= dt) > 0) return; const wide = innerWidth > innerHeight, way = Math.random() < 0.5 ? 1 : -1; this.trip = { k: 0, way, yaw: camera.rotation.y - (idle && wide ? 0.35 : 0), d: idle ? 32 : 36, h: idle ? (wide ? 9 : 10) : 13, x: eye.x, z: eye.z, len: sleigh ? 11 : 9 }; rider.visible = true; view.sound.play(sleigh ? 'twinkle' : 'laugh', { vol: idle ? 0.12 : 0.3, rate: sleigh ? 1.5 : 1.25 }); }
      const q = this.trip; q.k += dt / q.len;
      if (q.k >= 1) { this.trip = null; rider.visible = false; this.next = idle ? rand(7, 13) : rand(22, 40); return; }
      const at = (k) => { const s = q.way * (k - 0.5) * 2, side = s * q.d * 1.35, h = q.h + sin(k * PI) * 5 + sin(k * 16) * 0.5; return [q.x - sin(q.yaw) * q.d + cos(q.yaw) * side, h, q.z - cos(q.yaw) * q.d - sin(q.yaw) * side]; };
      const a = at(q.k), b = at(q.k + 0.01), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      rider.position.set(...a); rider.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) * 0.8, 'YZX'); rider.scale.setScalar(sleigh ? 1.6 : 2);
      const { glow } = fx.show, l = Math.hypot(dx, dz) || 1; this.trail = (this.trail || 0) + dt;
      while (this.trail > 0.035) { this.trail -= 0.035; const back = sleigh ? 2 : 2.4, r = () => rand(-0.5, 0.5); glow.add({ x: a[0] - (dx / l) * back + r(), y: a[1] + (sleigh ? 0.4 : 1.4) + r(), z: a[2] - (dz / l) * back + r(), vy: -0.7, life: rand(0.9, 1.8), size: 0.5, r: sleigh ? 2.4 : 1.4, g: sleigh ? 1.7 : 0.5, b: sleigh ? 0.7 : 2.4, cell: CS.WIN_CELL.star, spin: rand(-0.1, 0.1), spark: rand(8, 18) }); }
      if (sleigh && (q.bell = (q.bell || 0) - dt) < 0) { q.bell = 0.55; view.sound.play('ping', { vol: idle ? 0.02 : 0.05, rate: rand(1.5, 1.7), vary: 0 }); }
    }
    update(dt, idle) {
      const { world, eye } = this.view, t = (this.t += dt), n = world.now;
      this.strings.update(world.time);
      if (this.air) { const u = this.air.material.uniforms, l = clamp((n.top.g * n.fill + n.sun.g * n.power * 0.35) * 0.95, 0.24, 1.1); u.eye.value.copy(eye); if (u.light) u.light.value.setRGB(l, l, l * 1.04); else { u.power.value = 1; u.tint.value.copy(n.top).lerp(n.glow, 0.3).multiplyScalar(1.3).addScalar(0.22); } }
      if (this.balloons) for (const b of this.balloons) { const a = b.a + t * 0.0035; b.m.position.set(sin(a) * b.d, b.y + sin(t * 0.23 + b.a * 5) * 0.9, -cos(a) * b.d); b.m.rotation.set(sin(t * 0.3 + b.a) * 0.02, -a * 0.6 + t * 0.02, sin(t * 0.27 + b.a * 3) * 0.025); }
      if (this.flock) { this.flock.start(); for (const b of this.flap) { b.a += b.v * dt; const wob = sin(t * 1.3 + b.x * 3) * 1.4; this.flock.bat(b.x + sin(b.a) * (b.r + wob), b.y + sin(t * 0.9 + b.z * 4) * 1.2, b.z + cos(b.a) * (b.r + wob), b.s, b.a + (b.v > 0 ? PI / 2 : -PI / 2), t * b.f + b.x * 9, b.v > 0 ? 0.35 : -0.35); } this.flock.done(); }
      if (this.fleet) { const m = this.m || (this.m = new T.Matrix4()); this.lamps.forEach((l, i) => { l.y = (l.y + l.v * dt) % 1; const h = 3 + l.y * 40, fade = min(1, l.y * 9, (1 - l.y) * 7) * l.s, a = l.a + t * 0.006; m.makeScale(fade, fade, fade); m.setPosition(sin(a) * l.d + sin(t * 0.3 + l.w) * 1.2, h, cos(a) * l.d + cos(t * 0.24 + l.w) * 1.2); this.fleet.setMatrixAt(i, m); }); this.fleet.instanceMatrix.needsUpdate = true; }
      if (this.rider) this.ride(dt, idle);
    }
    dispose() {
      this.scene.remove(this.group); if (this.flock) this.flock.dispose();
      this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      for (const q of [this.strings.tex, this.floor && this.floor.tex]) if (q) q.dispose();
      if (this.white && this.view.world) this.view.world.whiten(false);
    }
  };

  /* ================= hats for zombies ================= */
  const HATTED = ['zombie', 'runner', 'spitter', 'leaper', 'exploder', 'medic', 'riot', 'splitter'];
  CS.feastHat = (f) => (CS.season && HATTED.includes(f.kind) && floor(abs(sin((+f.id || f.look || 0) * 12.9898) * 43758.5)) % 3 === 0 ? LOOK[CS.season].hat : '');

  /* ================= looking for things =================
     Ten are hidden in every wave game while a holiday is on. Everybody finds their own, so nobody can take them from you. */
  class Seek {
    constructor(app, id) {
      const { game, view } = app, look = LOOK[id];
      Object.assign(this, { id, look, game, scene: view.scene, t: 0, got: 0, group: new T.Group(), stuff: CS.surface({ scale: 3, bump: 0.3, rim: '#20242a' }), geo: [] });
      const near = view.feast ? view.feast.stands : [];
      this.list = CS.huntSpots(game, floor(Math.random() * 1e6), { not: near }).map((s, i) => { const k = this.geo[i % 5] || (this.geo[i % 5] = this.make(i % 5)), m = new T.Mesh(k, this.stuff); m.position.set(s.x, 0, s.z); m.scale.setScalar(0.01); m.visible = false; m.castShadow = true; this.group.add(m); return { ...s, m, up: 0, turn: rand(0, TAU) }; });
      this.scene.add(this.group);
    }
    make(i) { const k = new CS.Sculpt(); CS.TRINKETS[this.look.find](k, i); return k.geometry(); }
    get out() { return this.list.filter((q) => q.up && !q.got).length; }
    step(app, dt) {
      const { me, view } = app, { fx } = view, many = min(this.list.length, CS.huntShows(this.game.wave)), t = (this.t += dt), size = { rocket: 0.72, powder: 0.5, lamp: 0.62, heart: 0.5, pumpkin: 0.56, present: 0.56, egg: 0.52 }[this.look.find];
      if (this.game.wave < 1) return;
      this.list.forEach((q, i) => {
        if (q.got || i >= many) return;
        q.up = min(1, q.up + dt * 1.6); q.m.visible = true;
        const pop = q.up * (1 + 0.35 * sin(q.up * PI)), hop = abs(sin(t * 2 + i)) * 0.07;
        q.m.scale.setScalar(size * pop); q.m.position.y = 0.06 + hop; q.m.rotation.y = q.turn + t * 0.8;
        const far = Math.hypot(q.x - view.eye.x, q.z - view.eye.z), [r, g, b] = this.look.glow;
        if (far < 30) { fx.glow(q.x, 0.36, q.z, 1.5 + sin(t * 3 + i) * 0.2, [r, g, b], 0.3); const beat = (t * 0.7 + i * 0.37) % 1; if (beat < 0.3) fx.glow(q.x + sin(i * 9) * 0.18, 0.62 + hop, q.z + cos(i * 9) * 0.18, 0.55 * min(1, far / 7) * sin((beat / 0.3) * PI), [2.4, 2.2, 1.8], 0.9); }
        if (me.alive && !app.vault && !app.ended && me.y < 0.75 && Math.hypot(q.x - me.x, q.z - me.z) < CS.HUNT.near) this.take(app, q);
      });
    }
    take(app, q) {
      const { view, set } = app, { all, coins, prize } = CS.HUNT, [one, many] = CS.FEASTS[this.id].thing, n = ++this.got, done = n >= this.list.length;
      q.got = true; q.m.visible = false;
      app.tally('hunted'); if (!app.training) set.more.bonus = (set.more.bonus || 0) + coins + (done ? prize : 0);
      const { show } = view.fx;
      if (this.look.pop === 'firework') { view.sound.play('whistle', { vol: 0.5, rate: 0.9 }); show.later(show.firework(q.x, q.z, 17, 0.9) + 0.05, () => view.sound.play('bang', { vol: 0.35 })); } else { const many_ = show.many; show.many = many_ * 0.6; show.win(this.look.pop, q.x, 0, q.z, view.sound); show.many = many_; }
      app.sound.play('coin', { vol: 0.7, rate: 1 + n * 0.03, vary: 0 }); app.buzz([25, 30, 25]);
      if (done) { app.hud.banner(`You found all ${this.list.length}!`, `${prize} extra coins for you`, 3); app.sound.play('award', { vol: 0.9 }); app.missions(); app.save(); }
      else app.hud.tip(`${one[0].toUpperCase() + one.slice(1)} ${n} of ${this.list.length}: ${coins} coins`, 2.4);
      if (n === 1 && set.more.hunted <= 1) setTimeout(() => { if (app.playing) app.hud.tip(`${this.list.length - 1} more ${many} are hidden here. New ones come with every wave.`, 4.5); }, 2600);
    }
    dispose() { this.scene.remove(this.group); for (const g of this.geo) if (g) g.dispose(); this.stuff.dispose(); }
  }

  (CS.ADDONS = CS.ADDONS || []).push({
    /* Every frame: is there something to look for? */
    seekStep(dt) {
      const { game, view } = this, wants = Boolean(CS.season) && !this.idle && !this.gaze && this.me && game.mode === 'survival' && !game.play && !game.core && !view.world.real;
      if (this.seek && (!wants || this.seek.game !== game || this.seek.id !== CS.season || this.seek.scene !== view.scene)) { this.seek.dispose(); this.seek = null; }
      if (!wants) return;
      if (!this.seek) {
        this.seek = new Seek(this, CS.season);
        const [, many] = CS.FEASTS[CS.season].thing, { seek } = this;
        if (!this.set.more.hunted) setTimeout(() => { if (this.seek === seek && this.playing) this.hud.tip(`${CS.FEASTS[seek.id].name}: ${seek.list.length} ${many} are hidden on this map. Walk into them!`, 5); }, 5200);
      }
      this.seek.step(this, dt);
    },
  });
})();
