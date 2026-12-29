/* Camera Shooter - win effects, which everybody around you sees when you beat somebody, and fireworks.
   They have paper, coins, hearts and stars of their own, on top of the sparks and smoke in fx.js.      */
(function () {
  const CS = window.CS, TAU = Math.PI * 2, { clamp } = CS;
  const rand = (a, b) => a + Math.random() * (b - a), any = (list) => list[Math.floor(Math.random() * list.length)];
  /* Only ever add at the end: which one it is travels to the others as its place in this list. */
  CS.WINS = ['confetti', 'snow', 'hearts', 'coins', 'stars', 'bolt', 'rocket', 'rainbow', 'hole', 'year', 'glow'];
  const PAPER = [[0.95, 0.02, 0.04], [1, 0.5, 0.01], [0.02, 0.5, 0.08], [0.01, 0.17, 0.95], [0.9, 0.04, 0.45], [0.95, 0.9, 0.8], [0.28, 0.03, 0.9]];
  const SPARK = [[1.8, 0.16, 0.12], [0.12, 0.5, 2], [1.7, 0.95, 0.12], [0.14, 1.4, 0.3], [1.3, 0.2, 1.7], [1.3, 1.35, 1.5]], GOLD = [1.9, 1, 0.2];
  const RAINBOW = [[1.7, 0.1, 0.1], [1.7, 0.6, 0.06], [1.5, 1.2, 0.08], [0.12, 1.3, 0.2], [0.08, 0.75, 1.7], [0.25, 0.2, 1.8], [1.1, 0.14, 1.6]];
  CS.SPARKS = SPARK;

  /* Eight little pictures: 4 across, 2 down, like the ones in fx.js. */
  const CELL = { glow: 0, paper: 1, coin: 2, heart: 3, flake: 4, star: 5, dot: 6, ring: 7 };
  CS.WIN_CELL = CELL;
  function atlas() {
    const s = 128;
    return CS.drawTexture(s * 4, s * 2, (g) => {
      const at = (n, fn) => { g.save(); g.translate((n % 4) * s + s / 2, Math.floor(n / 4) * s + s / 2); g.fillStyle = g.strokeStyle = '#fff'; fn(); g.restore(); };
      const soft = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([k, a]) => q.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-s / 2, -s / 2, s, s); };
      at(0, () => soft(62, [[0, 1], [0.1, 0.7], [0.3, 0.2], [0.7, 0.04], [1, 0]]));
      at(1, () => g.fillRect(-58, -58, 116, 116));
      at(2, () => { g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 39, 0, 7); g.stroke(); g.globalAlpha = 0.6; g.font = '900 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 4); });
      at(3, () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; g.lineTo(3.3 * 16 * Math.sin(a) ** 3, -3.3 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); } g.fill(); });
      at(4, () => { g.lineCap = 'round'; g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-15, -44); g.lineTo(0, -30); g.lineTo(15, -44); g.stroke(); } });
      at(5, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 24 : 56; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.fill(); });
      at(6, () => soft(60, [[0, 1], [0.5, 1], [0.8, 0.5], [1, 0]]));
      at(7, () => soft(62, [[0, 0], [0.66, 0], [0.84, 0.9], [0.93, 0.35], [1, 0]]));
    }, false);
  }

  /* Numbers made of lights: seven rows of five. */
  const DIGITS = { 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C' };
  const lights = (text) => [...text].flatMap((c, n) => { const rows = (DIGITS[c] || '').match(/../g) || []; return rows.flatMap((h, y) => [0, 1, 2, 3, 4].filter((x) => (parseInt(h, 16) >> (4 - x)) & 1).map((x) => [n * 6 + x - (text.length * 6 - 2) / 2, 3 - y])); });

  CS.Show = class Show {
    constructor(fx) {
      const { Cloud } = CS.Fx, fog = fx.scene.fog;
      this.fx = fx;
      this.tex = atlas();
      this.glow = new Cloud(640, this.tex, true, fog);
      this.solid = new Cloud(240, this.tex, false, fog);
      this.many = fx.many;
      this.jobs = [];
      fx.group.add(this.glow.mesh, this.solid.mesh);
    }
    /* Later: fn once, after so many seconds. For so long: fn(how far along, seconds since the last time) every frame. */
    later(t, fn) { this.jobs.push({ t, fn, len: 0 }); }
    during(len, fn, wait = 0) { this.jobs.push({ t: wait, fn, len, at: 0 }); }

    /* Paper that turns over and over while it sails down. */
    paper(x, y, z, c, v, life = 2.6, size = 0.105, cell = CELL.paper) {
      const a = rand(0, TAU), up = rand(0.5, 1);
      this.solid.add({ x, y, z, vx: Math.sin(a) * v * rand(0.15, 0.8), vy: v * up, vz: Math.cos(a) * v * rand(0.15, 0.8), life: life * rand(0.8, 1.2), r: c[0], g: c[1], b: c[2], drag: 2.1, fall: 3.2, cell, fade: 0.25, size, full: size, flip: rand(6, 14), roll: cell === CELL.paper ? rand(3, 8) : 0, at: rand(0, 6) });
    }
    /* A ball of light that comes apart. Good ones hang in the air for a while and glitter. */
    shell(x, y, z, c, { n = 60, v = 6, life = 1.3, size = 0.13, second, glitter = 0, ring = false } = {}) {
      n = Math.round(n * this.many);
      const tip = rand(0, 3), turn = rand(0, 3);
      for (let i = 0; i < n; i++) {
        let dx, dy, dz;
        if (ring) { const a = (i / n) * TAU; dx = Math.cos(a); dy = Math.sin(a) * Math.sin(tip); dz = Math.sin(a) * Math.cos(tip); } else { const h = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - h * h), a = i * 2.39996 + turn; dx = Math.sin(a) * r; dy = h; dz = Math.cos(a) * r; }
        const q = second && i % 3 === 0 ? second : c, s = v * (ring ? 1 : rand(0.82, 1));
        this.glow.add({ x, y, z, vx: dx * s, vy: dy * s, vz: dz * s, life: life * rand(0.75, 1.1), size, r: q[0], g: q[1], b: q[2], drag: 1.9, fall: v * 0.17, streak: 0.075, cell: CELL.dot, fade: 0.8, spark: Math.random() < glitter ? rand(14, 30) : 0 });
      }
      this.glow.add({ x, y, z, size: v * 0.5, grow: v, life: 0.22, r: c[0] * 0.6, g: c[1] * 0.6, b: c[2] * 0.6, cell: CELL.glow });
      this.glow.add({ x, y, z, size: v * 1.3, life: life * 0.7, r: c[0] * 0.2, g: c[1] * 0.2, b: c[2] * 0.2, a: 0.6, cell: CELL.glow });
    }
    /* A number written in lights, turned to whoever looks. */
    write(text, x, y, z, step, c, life, size = step * 1.5) {
      const dx = this.fx.eyeX - x, dz = this.fx.eyeZ - z, d = Math.hypot(dx, dz) || 1, rx = dz / d, rz = -dx / d;
      for (const [u, v] of lights(text)) this.glow.add({ x: x + rx * u * step, y: y + v * step, z: z + rz * u * step, life: life * rand(0.85, 1.1), size, r: c[0], g: c[1], b: c[2], cell: CELL.glow, fade: 0.4 });
    }
    /* One rocket of a firework, high above: up it goes, and then one of several kinds of flower. */
    firework(x, z, h, big = 1, c = any(SPARK)) {
      const from = { x: x + rand(-3, 3), z: z + rand(-3, 3) }, len = 0.9;
      this.during(len, (k) => { const u = 1 - (1 - k) ** 2; this.glow.add({ x: from.x + (x - from.x) * u, y: h * (0.25 + 0.75 * u), z: from.z + (z - from.z) * u, vy: -1.5, life: 0.45, size: 0.4 * big, r: 2.4, g: 1.5, b: 0.6, a: 0.7, cell: CELL.glow }); });
      this.later(len, () => {
        const kind = Math.random(), second = any(SPARK);
        this.shell(x, h, z, c, { n: 74, v: 13 * big, life: 2.1, size: 0.42 * big, second: kind < 0.45 ? second : undefined, glitter: kind > 0.7 ? 1 : 0.25 });
        if (kind > 0.45 && kind < 0.75) this.shell(x, h, z, second, { n: 34, v: 17 * big, life: 1.9, size: 0.4 * big, ring: true });
        this.burst = { x, z, h };
      });
      return len;
    }

    /* ---------- what happens where somebody was beaten ---------- */
    win(id, x, y, z, sound) {
      const { fx } = this, say = (what, o = {}) => sound && sound.play(what, { x, z, vol: 0.9, far: 34, ...o }), n = (v) => Math.round(v * this.many), mid = y + 1.1;
      switch (id) {
        case 'confetti':
          say('popper');
          for (let i = 0; i < n(54); i++) this.paper(x + rand(-0.2, 0.2), mid, z + rand(-0.2, 0.2), any(PAPER), rand(2.6, 6.2));
          this.glow.add({ x, y: mid, z, size: 0.6, grow: 9, life: 0.16, r: 2, g: 1.7, b: 1.2, cell: CELL.glow });
          break;
        case 'snow':
          say('freeze', { vol: 0.5, rate: 1.3 }); say('snow1', { vol: 1.2, rate: 0.7 });
          for (let i = 0; i < n(34); i++) this.paper(x + rand(-0.3, 0.3), mid, z + rand(-0.3, 0.3), [0.82, 0.93, 1], rand(1.8, 4.6), 2.8, rand(0.1, 0.2), CELL.flake);
          fx.puff(x, y + 0.5, z, [0, 0.8, 0], 9, [0.86, 0.93, 1], 0.6, 0.45);
          this.glow.add({ x, y: mid, z, size: 0.5, grow: 8, life: 0.45, r: 0.5, g: 1, b: 1.7, a: 0.8, cell: CELL.ring, spin: 0 });
          fx.spark(x, mid, z, [0, 0.8, 0], 20, [1, 1.8, 2.8], 5);
          break;
        case 'hearts':
          say('twinkle');
          for (let i = 0; i < n(16); i++) { const a = rand(0, TAU), r = rand(0.1, 0.8), k = rand(0.7, 1.2); this.solid.add({ x: x + Math.sin(a) * r, y: mid + rand(-0.8, 0.3), z: z + Math.cos(a) * r, vx: Math.sin(a) * 0.5, vy: rand(0.9, 2.2), vz: Math.cos(a) * 0.5, drag: 0.6, life: rand(1.2, 2.2), size: 0.05, grow: 0.17 * k, r: 1, g: rand(0.01, 0.06), b: rand(0.06, 0.2), cell: CELL.heart, spin: rand(-0.05, 0.05), fade: 0.4 }); }
          this.glow.add({ x, y: mid + 0.3, z, size: 2.6, life: 1, r: 1.6, g: 0.2, b: 0.6, a: 0.6, cell: CELL.glow });
          break;
        case 'coins':
          say('coin', { vol: 0.8 }); this.later(0.12, () => say('coin', { vol: 0.5, rate: 1.2 }));
          for (let i = 0; i < n(30); i++) { const a = rand(0, TAU), v = rand(0.5, 2.6); this.solid.add({ x, y: mid, z, vx: Math.sin(a) * v, vy: rand(3, 6.4), vz: Math.cos(a) * v, fall: 9.5, life: rand(1.4, 2.3), r: 1, g: rand(0.48, 0.6), b: 0.02, cell: CELL.coin, size: 0.2, full: 0.2, flip: rand(9, 18), at: rand(0, 6), fade: 0.2 }); }
          fx.spark(x, mid, z, [0, 1, 0], 18, GOLD, 5);
          this.glow.add({ x, y: mid, z, size: 2.4, life: 0.6, r: 1.8, g: 1.1, b: 0.25, a: 0.7, cell: CELL.glow });
          break;
        case 'stars':
          say('twinkle', { rate: 1.3 });
          this.during(1.15, (k, dt, q) => { for (let i = 0; i < 3; i++) { const a = k * 15 + (i / 3) * TAU, r = 0.95 * (1 - k * 0.55); if ((q.odd = !q.odd) || this.many === 1) this.glow.add({ x: x + Math.sin(a) * r, y: y + 0.1 + k * 2.7, z: z + Math.cos(a) * r, vy: -0.25, life: 0.6, size: 0.24, r: 1.7, g: 1.15 - i * 0.4, b: 0.12 + i * 0.6, cell: CELL.star, turn: 0.4 }); } });
          this.later(1.15, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; this.glow.add({ x, y: y + 2.8, z, vx: Math.sin(a) * 3, vy: Math.cos(a) * 1.2, vz: Math.cos(a) * 3, drag: 2, life: 0.9, size: 0.3, r: 1.8, g: 1.1, b: 0.2, cell: CELL.star, turn: 0.6 }); } });
          break;
        case 'bolt': {
          const blue = [1.5, 2.2, 3.8];
          say('zap', { rate: 0.55, vol: 1.1 }); say('slam', { rate: 1.2 });
          const strike = (gx, gz) => {
            for (let b = 0; b < 3; b++) {
              let from = [gx + rand(-1.2, 1.2), y + 9, gz + rand(-1.2, 1.2)];
              for (let i = 1; i <= 11; i++) { const u = i / 11, w = i === 11 ? 0 : 0.6, to = [from[0] + (gx - from[0]) * u + rand(-w, w), y + 9 * (1 - u) + 0.04, from[2] + (gz - from[2]) * u + rand(-w, w)]; fx.beam(from, to, blue); from = to; }
            }
            fx.spark(gx, y + 0.15, gz, [0, 1, 0], 22, blue, 6);
            this.glow.add({ x: gx, y: y + 0.8, z: gz, size: 5, life: 0.28, r: 0.9, g: 1.4, b: 2.6, cell: CELL.glow });
            this.glow.add({ x: gx, y: y + 0.3, z: gz, size: 0.6, grow: 10, life: 0.35, r: 0.6, g: 1.1, b: 2.2, a: 0.7, cell: CELL.ring, spin: 0 });
          };
          strike(x, z); this.later(0.16, () => strike(x + rand(-0.6, 0.6), z + rand(-0.6, 0.6)));
          break;
        }
        case 'rocket': {
          const h = y + 3.5, c = any(SPARK);
          say('whistle', { vol: 0.8 });
          this.during(0.5, (k) => { const u = 1 - (1 - k) ** 2; this.glow.add({ x, y: y + 0.6 + (h - y - 0.6) * u, z, vy: -1.6, life: 0.4, size: 0.3, r: 3, g: 1.8, b: 0.7, cell: CELL.glow }); fx.spark(x, y + 0.5 + (h - y - 0.6) * u, z, [0, -1, 0], 1, GOLD, 2); });
          this.later(0.5, () => { say('bang', { vol: 1.1 }); this.shell(x, h, z, c, { n: 70, v: 4.8, life: 1.35, size: 0.12, second: any(SPARK), glitter: 0.3 }); this.shell(x, h, z, any(SPARK), { n: 30, v: 6.2, life: 1.2, size: 0.12, ring: true }); });
          break;
        }
        case 'rainbow':
          say('twinkle', { rate: 0.8 }); say('whirl', { vol: 0.5 });
          RAINBOW.forEach((c, i) => this.later(i * 0.075, () => { this.glow.add({ x, y: y + 0.35 + i * 0.3, z, size: 1.3, life: 0.5, r: c[0] * 0.35, g: c[1] * 0.35, b: c[2] * 0.35, cell: CELL.glow }); const m = n(26); for (let k = 0; k < m; k++) { const a = (k / m) * TAU + i * 0.3; this.glow.add({ x, y: y + 0.35 + i * 0.3, z, vx: Math.sin(a) * 4.2, vy: 0.5, vz: Math.cos(a) * 4.2, drag: 2, life: 1.25, size: 0.2, r: c[0], g: c[1], b: c[2], cell: k % 4 ? CELL.dot : CELL.star, turn: k % 4 ? 0 : 0.5, fade: 0.7 }); } }));
          break;
        case 'hole':
          say('charge', { rate: 0.6, vol: 0.9 });
          this.during(1.1, (k, dt) => {
            const r = 0.34 * Math.min(1, k * 4) * (1 - Math.max(0, k - 0.85) * 5);
            /* Black in the middle, with a burning edge, and everything around it falls in. */
            this.solid.add({ x, y: mid + 0.3, z, size: r * 2.3, r: 0, g: 0, b: 0.01, life: 0, cell: CELL.dot, spin: 0 });
            this.glow.add({ x, y: mid + 0.3, z, size: r * 3.5, r: 2, g: 0.5, b: 3, life: 0, cell: CELL.ring, spin: 0 });
            this.glow.add({ x, y: mid + 0.3, z, size: r * 8, r: 0.5, g: 0.12, b: 0.95, life: 0, a: 0.5, cell: CELL.glow, spin: 0 });
            for (let i = 0; i < 3; i++) if (k < 0.75) { const a = rand(0, TAU), h = rand(-1, 1), w = Math.sqrt(1 - h * h), d = rand(1.6, 2.6), dx = Math.sin(a) * w, dz = Math.cos(a) * w, q = any([[1.2, 0.2, 1.7], [0.25, 0.35, 1.8], [1.7, 0.5, 1]]); this.glow.add({ x: x + dx * d, y: mid + 0.3 + h * d, z: z + dz * d, vx: -dx * d * 2 + dz * 1.7, vy: -h * d * 2, vz: -dz * d * 2 - dx * 1.7, life: 0.46, size: 0.09, streak: 0.09, r: q[0], g: q[1], b: q[2], cell: CELL.dot, fade: 0 }); }
          });
          this.later(1.1, () => { say('bang', { rate: 0.6, vol: 1.2 }); this.shell(x, mid + 0.3, z, [0.8, 0.16, 1.9], { n: 54, v: 6, life: 0.95, size: 0.11, second: [1.8, 0.5, 1.2] }); this.glow.add({ x, y: mid + 0.3, z, size: 0.4, grow: 15, life: 0.4, r: 1.5, g: 0.6, b: 2.8, cell: CELL.ring, spin: 0 }); });
          break;
        case 'year':
          say('popper', { rate: 0.9 }); say('twinkle', { vol: 0.7 });
          this.write(String(CS.yearNow()), x, y + 2.55, z, 0.115, GOLD, 1.8, 0.19);
          for (let i = 0; i < n(30); i++) this.paper(x, mid, z, any([[1, 0.5, 0.03], [1, 0.9, 0.7], [0.8, 0.32, 0.02]]), rand(2.4, 5.6), 2.2, 0.06);
          this.later(0.25, () => { say('bang', { vol: 0.8, rate: 1.2 }); for (const s of [-1, 1]) this.shell(x + s * 1.5, y + 3.3, z + s * 0.4, s < 0 ? GOLD : [1.4, 1.4, 1.5], { n: 34, v: 3.2, life: 1.1, size: 0.09, glitter: 0.6 }); });
          break;
        case 'glow': CS.glowSplash(this, x, y, z, say); break;
        default:
      }
    }

    update(dt, density) {
      const { jobs } = this;
      this.jobs = [];
      for (const j of jobs) {
        if (j.t > 0) { j.t -= dt; if (j.t > 0) { this.jobs.push(j); continue; } if (!j.len) { j.fn(); continue; } }
        if (!j.len) { j.fn(); continue; }
        j.at += dt;
        j.fn(clamp(j.at / j.len, 0, 1), dt, j);
        if (j.at < j.len) this.jobs.push(j);
      }
      /* Paper and coins turn over: they get thin and wide again. Sparks that glitter blink. */
      for (const p of this.solid.list) if (p.full) {
        const w = Math.abs(Math.cos(p.age * p.flip + p.at));
        if (p.roll) { const a = p.age * p.roll + p.at; p.size = p.full * (0.15 + 0.85 * w); p.lx = Math.sin(a) * p.full * 1.7; p.ly = Math.cos(a * 0.8) * p.full; p.lz = Math.cos(a) * p.full * 1.7; p.vx += Math.sin(p.age * 3 + p.at * 9) * dt * 1.6; p.vz += Math.cos(p.age * 2.6 + p.at * 7) * dt * 1.6; } else if (p.cell === CELL.coin && p.vy) { p.lx = p.full * w; p.ly = 0; p.lz = p.full * Math.sin(p.at) * w * 0.4; p.size = p.full; } else p.spin += dt * 0.15;
      }
      for (const p of this.glow.list) if (p.spark) p.a = Math.sin(p.age * p.spark + p.spark * 9) > -0.2 ? 1 : 0.12;
      const light = this.fx.dull.mesh.material.uniforms.uLight.value, own = this.solid.mesh.material.uniforms.uLight.value;
      /* Paper has to be seen at night too. */
      own.setRGB(clamp(light.r, 0.6, 0.9), clamp(light.g, 0.6, 0.9), clamp(light.b, 0.6, 0.9));
      this.glow.mesh.material.uniforms.fogDensity.value = density * 0.3; this.solid.mesh.material.uniforms.fogDensity.value = density * 0.6;
      this.glow.update(dt); this.solid.update(dt);
      this.busy = this.jobs.length + this.glow.list.length + this.solid.list.length > 0;
    }
  };
  /* The year the fireworks write: until spring it is this one, after that the next. */
  CS.yearNow = (now = new Date()) => (now.getMonth() < 6 ? now.getFullYear() : now.getFullYear() + 1);
  Object.defineProperty(CS.Fx.prototype, 'show', { get() { return this.shown || (this.shown = new CS.Show(this)); } });
})();
