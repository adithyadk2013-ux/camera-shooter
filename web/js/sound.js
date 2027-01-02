/* Camera Shooter - every sound, made from scratch when it is first needed.
   Nothing is downloaded: each one is a short recipe of noise and tones.      */
(function () {
  const CS = window.CS, { clamp } = CS, TAU = Math.PI * 2;

  /* A tiny studio: fills an array with sound. t is seconds, d the whole length. */
  function bake(rate, len, fn) {
    const n = Math.floor(rate * len), out = new Float32Array(n);
    fn(out, n, rate);
    let top = 0;
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(out[i]));
    const k = top > 0 ? 0.95 / top : 1, tail = Math.min(n, Math.floor(rate * 0.012));
    for (let i = 0; i < n; i++) out[i] *= k * (i > n - tail ? (n - i) / tail : 1);
    return out;
  }
  const hiss = () => Math.random() * 2 - 1;
  /* Adds filtered noise. cut can move from a to b. */
  function wind(out, rate, { from = 0, len, a, b = a, vol = 1, shape = 8, low = 0, rise = 0 }) {
    let y = 0, y2 = 0, h = 0;
    const s = Math.floor(from * rate), n = Math.min(out.length - s, Math.floor(len * rate));
    for (let i = 0; i < n; i++) {
      const t = i / rate, k = 1 - Math.exp((-TAU * (a + (b - a) * (t / len))) / rate);
      y += (hiss() - y) * k; y2 += (y - y2) * k;
      h += (y2 - h) * (low ? 1 - Math.exp((-TAU * low) / rate) : 0);
      out[s + i] += (y2 - h) * vol * Math.exp(-t * shape) * (rise ? Math.min(1, t / rise) : 1);
    }
  }
  function tone(out, rate, { from = 0, len, a, b = a, vol = 1, shape = 8, kind = 'sine', bend = 10, wob = 0, wobAt = 0 }) {
    let p = 0;
    const s = Math.floor(from * rate), n = Math.min(out.length - s, Math.floor(len * rate));
    for (let i = 0; i < n; i++) {
      const t = i / rate, f = b + (a - b) * Math.exp(-t * bend) + (wob ? Math.sin(t * TAU * wobAt) * wob : 0);
      p += f / rate;
      const w = kind === 'sine' ? Math.sin(p * TAU) : kind === 'saw' ? (p % 1) * 2 - 1 : Math.sign(Math.sin(p * TAU)) * 0.7;
      out[s + i] += w * vol * Math.exp(-t * shape) * Math.min(1, i / 40);
    }
  }
  /* A little tune: one number for each step, the key on a piano, 0 for a rest. And a drum: x low, o a clap, . nothing. */
  const tune = (out, rate, step, keys, kind) => keys.forEach((k, i) => { if (!k) return; const f = 440 * Math.pow(2, (k - 69) / 12); tone(out, rate, { from: i * step, len: step * 1.7, a: f, shape: 3.2 / step * 0.5, vol: 0.42, kind }); tone(out, rate, { from: i * step, len: step * 1.7, a: f * 2, shape: 5 / step * 0.5, vol: 0.2 }); });
  const beat = (out, rate, step, line) => [...line].forEach((c, i) => { if (c === 'x') tone(out, rate, { from: i * step, len: 0.16, a: 150, b: 46, bend: 34, shape: 20, vol: 1 }); if (c === 'o') wind(out, rate, { from: i * step, len: 0.12, a: 5200, b: 2200, low: 1200, shape: 34, vol: 0.8 }); });
  const crush = (out, k) => { for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * k); };
  const click = (out, rate, from, f, vol) => { tone(out, rate, { from, len: 0.03, a: f, shape: 160, vol, kind: 'square' }); wind(out, rate, { from, len: 0.03, a: 6000, low: 1500, shape: 170, vol: vol * 1.6 }); };

  /* A throat: a buzzing tone pushed through moving mouth shapes. */
  function voice(out, rate, { base, end, len, open = [600, 1000], shut = [300, 700], growl = 0.4, air = 0.3, rough = 28 }) {
    const f = [0, 1].map(() => ({ a: 0, b: 0 }));
    let p = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate, u = t / len, env = Math.min(1, u * 7) * Math.pow(Math.max(0, 1 - u), 0.7), pitch = base + (end - base) * u + Math.sin(t * 5.3) * base * 0.05;
      p += (pitch * (1 + hiss() * 0.02)) / rate;
      const buzz = ((p % 1) * 2 - 1) * (1 - growl + growl * Math.sin(t * TAU * rough)) + hiss() * air, mouth = Math.sin(Math.min(1, u * 1.3) * Math.PI);
      let y = 0;
      for (let k = 0; k < 2; k++) {
        const c = shut[k] + (open[k] - shut[k]) * mouth, w = (TAU * c) / rate, r = 1 - (Math.PI * (110 + k * 60)) / rate, q = f[k];
        const v = buzz * (1 - r) + 2 * r * Math.cos(w) * q.a - r * r * q.b;
        q.b = q.a; q.a = v; y += v * (k ? 0.7 : 1);
      }
      out[i] += y * env;
    }
  }

  const RECIPE = {
    rifle: [0.34, (o, n, r) => { wind(o, r, { len: 0.3, a: 5200, b: 900, shape: 24, vol: 1.6 }); wind(o, r, { len: 0.02, a: 11000, low: 2500, shape: 200, vol: 2 }); tone(o, r, { len: 0.2, a: 210, b: 62, bend: 32, shape: 19, vol: 1.1 }); crush(o, 2.6); }],
    shotgun: [0.75, (o, n, r) => { wind(o, r, { len: 0.7, a: 3600, b: 260, shape: 9, vol: 2 }); wind(o, r, { len: 0.03, a: 12000, low: 2000, shape: 130, vol: 2 }); tone(o, r, { len: 0.45, a: 150, b: 38, bend: 20, shape: 9, vol: 1.5 }); crush(o, 3); }],
    sniper: [1.2, (o, n, r) => { wind(o, r, { len: 1.1, a: 5200, b: 220, shape: 6.5, vol: 1.7 }); wind(o, r, { len: 0.03, a: 14000, low: 3000, shape: 120, vol: 3 }); tone(o, r, { len: 0.5, a: 190, b: 34, bend: 18, shape: 8, vol: 1.4 }); wind(o, r, { from: 0.13, len: 0.9, a: 1300, b: 300, shape: 5, vol: 0.6 }); crush(o, 2.8); }],
    pistol: [0.3, (o, n, r) => { wind(o, r, { len: 0.26, a: 6200, b: 1100, shape: 27, vol: 1.4 }); wind(o, r, { len: 0.02, a: 12000, low: 3000, shape: 220, vol: 2 }); tone(o, r, { len: 0.16, a: 330, b: 90, bend: 40, shape: 24, vol: 0.9 }); crush(o, 2.4); }],
    uzi: [0.2, (o, n, r) => { wind(o, r, { len: 0.17, a: 6800, b: 1400, shape: 38, vol: 1.3 }); wind(o, r, { len: 0.015, a: 12000, low: 3000, shape: 240, vol: 1.8 }); tone(o, r, { len: 0.1, a: 290, b: 105, bend: 44, shape: 34, vol: 0.8 }); crush(o, 2.3); }],
    lmg: [0.42, (o, n, r) => { wind(o, r, { len: 0.36, a: 4300, b: 600, shape: 19, vol: 1.7 }); wind(o, r, { len: 0.025, a: 10000, low: 2200, shape: 170, vol: 2.2 }); tone(o, r, { len: 0.26, a: 170, b: 46, bend: 28, shape: 15, vol: 1.4 }); crush(o, 2.8); }],
    /* The string slaps, the bolt whispers off. */
    crossbow: [0.45, (o, n, r) => { tone(o, r, { len: 0.36, a: 175, b: 118, bend: 14, shape: 12, vol: 1.3, wob: 14, wobAt: 34 }); wind(o, r, { len: 0.03, a: 3000, low: 500, shape: 90, vol: 1.7 }); wind(o, r, { from: 0.02, len: 0.3, a: 4200, b: 1500, low: 900, shape: 12, vol: 0.5, rise: 0.02 }); }],
    /* A bow: the string goes back with a creak, a click when it is all the way, and off it goes. */
    pull: [0.6, (o, n, r) => { for (let i = 0; i < 13; i++) { const t = 0.02 + i * 0.042 + Math.random() * 0.012; tone(o, r, { from: t, len: 0.03, a: 210 + i * 17, shape: 90, vol: 0.5, kind: 'saw' }); wind(o, r, { from: t, len: 0.025, a: 1800 + i * 90, low: 500, shape: 130, vol: 0.5 }); } wind(o, r, { len: 0.55, a: 700, b: 1500, low: 300, shape: 1.5, vol: 0.12 }); }],
    taut: [0.12, (o, n, r) => { tone(o, r, { len: 0.1, a: 880, shape: 40, vol: 0.7 }); tone(o, r, { from: 0.02, len: 0.09, a: 1320, shape: 46, vol: 0.5 }); }],
    bow: [0.5, (o, n, r) => { tone(o, r, { len: 0.42, a: 138, b: 96, bend: 12, shape: 9, vol: 1.2, wob: 11, wobAt: 29 }); tone(o, r, { len: 0.2, a: 276, b: 190, bend: 16, shape: 20, vol: 0.4, wob: 9, wobAt: 31 }); wind(o, r, { len: 0.025, a: 3600, low: 700, shape: 110, vol: 1.5 }); wind(o, r, { from: 0.02, len: 0.36, a: 5200, b: 1300, low: 1000, shape: 9, vol: 0.6, rise: 0.025 }); }],
    nock: [0.14, (o, n, r) => { wind(o, r, { len: 0.06, a: 2600, low: 700, shape: 50, vol: 0.6 }); tone(o, r, { from: 0.06, len: 0.05, a: 640, shape: 110, vol: 0.8, kind: 'square' }); }],
    stick: [0.3, (o, n, r) => { tone(o, r, { len: 0.1, a: 210, b: 95, bend: 40, shape: 40, vol: 1.3 }); wind(o, r, { len: 0.03, a: 4200, low: 600, shape: 130, vol: 1.2 }); tone(o, r, { from: 0.015, len: 0.26, a: 118, shape: 15, vol: 0.5, wob: 40, wobAt: 24 }); }],
    /* The hook: a bang of air, iron on stone, and the winch. */
    hookshot: [0.4, (o, n, r) => { wind(o, r, { len: 0.3, a: 2600, b: 700, low: 200, shape: 14, vol: 1.6 }); tone(o, r, { len: 0.12, a: 300, b: 80, bend: 36, shape: 28, vol: 1 }); for (let i = 0; i < 9; i++) wind(o, r, { from: 0.06 + i * 0.034, len: 0.02, a: 5200, low: 1600, shape: 180, vol: 0.45 }); }],
    hookbite: [0.35, (o, n, r) => { for (const [f, v] of [[1460, 0.5], [2210, 0.35], [3170, 0.25], [690, 0.6]]) tone(o, r, { len: 0.32, a: f, shape: 17, vol: v }); wind(o, r, { len: 0.03, a: 9000, low: 1800, shape: 120, vol: 1.2 }); }],
    shutter: [0.3, (o, n, r) => { for (const [t, a, v] of [[0, 5200, 1], [0.012, 2400, 0.7], [0.13, 3800, 0.8], [0.145, 1700, 0.5]]) { wind(o, r, { from: t, len: 0.03, a, low: a * 0.3, shape: 130, vol: v }); } tone(o, r, { from: 0.03, len: 0.1, a: 880, b: 620, vol: 0.1 }); }],
    reel: [0.9, (o, n, r) => { for (let i = 0; i < 30; i++) { const t = (i / 30) ** 0.8 * 0.85; wind(o, r, { from: t, len: 0.02, a: 3800, low: 1000, shape: 160, vol: 0.55 }); tone(o, r, { from: t, len: 0.02, a: 420 + i * 9, shape: 150, vol: 0.35, kind: 'square' }); } wind(o, r, { len: 0.85, a: 900, b: 2200, low: 400, shape: 1.2, vol: 0.35 }); }],
    raygun: [0.4, (o, n, r) => { tone(o, r, { len: 0.34, a: 1900, b: 190, bend: 11, shape: 9, vol: 0.9, kind: 'saw' }); tone(o, r, { len: 0.3, a: 2600, b: 320, bend: 13, shape: 11, vol: 0.5 }); tone(o, r, { len: 0.18, a: 160, b: 60, bend: 20, shape: 18, vol: 0.9 }); wind(o, r, { len: 0.12, a: 7000, low: 2200, shape: 30, vol: 0.5 }); }],
    gold: [0.75, (o, n, r) => { wind(o, r, { len: 0.7, a: 4300, b: 340, shape: 10, vol: 1.8 }); wind(o, r, { len: 0.03, a: 12500, low: 2500, shape: 140, vol: 2.6 }); tone(o, r, { len: 0.42, a: 215, b: 40, bend: 22, shape: 10, vol: 1.5 }); tone(o, r, { from: 0.02, len: 0.6, a: 2093, shape: 8, vol: 0.12 }); crush(o, 2.8); }],
    revolver: [0.6, (o, n, r) => { wind(o, r, { len: 0.55, a: 4600, b: 420, shape: 12, vol: 1.7 }); wind(o, r, { len: 0.03, a: 12000, low: 2500, shape: 150, vol: 2.4 }); tone(o, r, { len: 0.32, a: 240, b: 48, bend: 26, shape: 12, vol: 1.3 }); crush(o, 2.8); }],
    arx: [0.36, (o, n, r) => { wind(o, r, { len: 0.32, a: 6000, b: 800, shape: 22, vol: 1.6 }); wind(o, r, { len: 0.02, a: 13000, low: 3000, shape: 210, vol: 2.4 }); tone(o, r, { len: 0.24, a: 190, b: 50, bend: 30, shape: 16, vol: 1.4 }); tone(o, r, { len: 0.12, a: 900, b: 300, bend: 30, shape: 34, vol: 0.35 }); crush(o, 2.8); }],
    burst: [0.26, (o, n, r) => { wind(o, r, { len: 0.22, a: 6400, b: 1000, shape: 30, vol: 1.5 }); wind(o, r, { len: 0.018, a: 12000, low: 2800, shape: 220, vol: 2 }); tone(o, r, { len: 0.16, a: 250, b: 74, bend: 36, shape: 24, vol: 1 }); crush(o, 2.5); }],
    double: [1, (o, n, r) => { wind(o, r, { len: 0.95, a: 3000, b: 190, shape: 6.5, vol: 2.2 }); wind(o, r, { len: 0.04, a: 12000, low: 1600, shape: 110, vol: 2.4 }); tone(o, r, { len: 0.6, a: 125, b: 30, bend: 17, shape: 7, vol: 1.8 }); crush(o, 3.2); }],
    /* A roar of burning air. */
    flame: [0.42, (o, n, r) => { wind(o, r, { len: 0.4, a: 1500, b: 700, low: 90, shape: 3.4, vol: 1.5, rise: 0.05 }); wind(o, r, { len: 0.4, a: 5200, b: 2600, low: 1500, shape: 4, vol: 0.5, rise: 0.06 }); }],
    minigun: [0.18, (o, n, r) => { wind(o, r, { len: 0.16, a: 5200, b: 900, shape: 34, vol: 1.5 }); wind(o, r, { len: 0.014, a: 11000, low: 2600, shape: 240, vol: 1.8 }); tone(o, r, { len: 0.12, a: 180, b: 60, bend: 36, shape: 28, vol: 1.2 }); crush(o, 2.6); }],
    spin: [0.75, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (70 + u * 330) / r; o[i] = (((p % 1) * 2 - 1) * 0.5 + Math.sin(p * TAU * 3) * 0.3 + hiss() * 0.12) * Math.min(1, u * 5) * (1 - u * u * 0.6); } }],
    rail: [1.1, (o, n, r) => { tone(o, r, { len: 0.9, a: 3200, b: 70, bend: 13, shape: 5, vol: 0.9, kind: 'saw' }); tone(o, r, { len: 0.5, a: 130, b: 32, bend: 18, shape: 7, vol: 1.6 }); wind(o, r, { len: 0.9, a: 8000, b: 500, low: 600, shape: 6, vol: 1.1 }); crush(o, 2.4); }],
    twin: [0.26, (o, n, r) => { wind(o, r, { len: 0.22, a: 6600, b: 1200, shape: 31, vol: 1.4 }); wind(o, r, { len: 0.018, a: 12000, low: 3000, shape: 230, vol: 1.9 }); tone(o, r, { len: 0.13, a: 310, b: 95, bend: 42, shape: 28, vol: 0.9 }); crush(o, 2.4); }],
    flare: [0.9, (o, n, r) => { tone(o, r, { len: 0.16, a: 220, b: 70, bend: 26, shape: 20, vol: 1.4 }); wind(o, r, { len: 0.05, a: 5200, shape: 70, vol: 1.4 }); wind(o, r, { from: 0.03, len: 0.85, a: 6200, b: 2400, low: 1400, shape: 4.5, vol: 1, rise: 0.04 }); crush(o, 1.8); }],
    fireup: [1.3, (o, n, r) => { for (const [f, t] of [[3900, 0], [5200, 0.02], [2900, 0.035], [6100, 0.05]]) tone(o, r, { from: t, len: 0.18, a: f, shape: 26, vol: 0.35 }); wind(o, r, { from: 0.03, len: 1.2, a: 1900, b: 420, low: 80, shape: 3.2, vol: 2, rise: 0.05 }); crush(o, 1.8); }],
    freeze: [1.1, (o, n, r) => { wind(o, r, { len: 0.9, a: 9000, b: 2600, low: 1800, shape: 5, vol: 1.1, rise: 0.02 }); for (let i = 0; i < 16; i++) tone(o, r, { from: Math.random() * 0.5, len: 0.14, a: 2200 + Math.random() * 4200, shape: 30, vol: 0.3 }); tone(o, r, { len: 0.5, a: 260, b: 60, shape: 9, vol: 0.9 }); }],
    crack: [0.35, (o, n, r) => { for (let i = 0; i < 9; i++) tone(o, r, { from: Math.random() * 0.16, len: 0.1, a: 1800 + Math.random() * 3600, shape: 40, vol: 0.4 }); wind(o, r, { len: 0.2, a: 7000, low: 2000, shape: 26, vol: 0.7 }); }],
    clunk: [0.3, (o, n, r) => { tone(o, r, { len: 0.1, a: 210, b: 120, shape: 34, vol: 1.2 }); wind(o, r, { len: 0.05, a: 2600, low: 400, shape: 70, vol: 0.9 }); tone(o, r, { from: 0.13, len: 0.09, a: 1480, shape: 34, vol: 0.4 }); }],
    guard: [0.8, (o, n, r) => { for (const f of [220, 331, 442]) tone(o, r, { len: 0.75, a: f * 0.6, b: f, bend: 7, shape: 4, vol: 0.45, wob: 4, wobAt: 9 }); wind(o, r, { len: 0.4, a: 5000, b: 1500, low: 900, shape: 9, vol: 0.4, rise: 0.05 }); }],
    block: [0.3, (o, n, r) => { tone(o, r, { len: 0.28, a: 520, b: 300, shape: 14, vol: 0.8 }); tone(o, r, { len: 0.2, a: 1240, shape: 22, vol: 0.4 }); wind(o, r, { len: 0.08, a: 5000, low: 900, shape: 46, vol: 0.7 }); }],
    coin: [0.5, (o, n, r) => { tone(o, r, { len: 0.12, a: 988, shape: 18, vol: 0.6 }); tone(o, r, { from: 0.07, len: 0.42, a: 1319, shape: 9, vol: 0.8 }); tone(o, r, { from: 0.07, len: 0.3, a: 2638, shape: 14, vol: 0.2 }); }],
    whack: [0.3, (o, n, r) => { tone(o, r, { len: 0.18, a: 300, b: 85, shape: 22, vol: 1.3 }); wind(o, r, { len: 0.09, a: 2400, low: 300, shape: 44, vol: 1.3 }); tone(o, r, { len: 0.12, a: 1250, shape: 40, vol: 0.25 }); }],
    hum: [0.42, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 120 + Math.sin(u * Math.PI) * 190; p += f / r; o[i] = (((p % 1) * 2 - 1) * 0.6 + Math.sin(p * TAU * 2.01) * 0.5) * Math.pow(Math.sin(u * Math.PI), 1.3); } }],
    /* 4.2, the guns you earn. A heavy bullet that rolls away over the desert. */
    lever: [0.9, (o, n, r) => { wind(o, r, { len: 0.8, a: 3900, b: 260, shape: 8, vol: 1.9 }); wind(o, r, { len: 0.03, a: 12000, low: 2200, shape: 140, vol: 2.3 }); tone(o, r, { len: 0.4, a: 190, b: 40, bend: 24, shape: 10, vol: 1.5 }); wind(o, r, { from: 0.12, len: 0.7, a: 900, b: 200, low: 60, shape: 5, vol: 0.5, rise: 0.08 }); crush(o, 2.9); }],
    /* Old and wooden: a knock with a little bell in it. */
    tommy: [0.26, (o, n, r) => { wind(o, r, { len: 0.2, a: 3600, b: 600, shape: 24, vol: 1.7 }); wind(o, r, { len: 0.02, a: 10000, low: 2600, shape: 190, vol: 1.9 }); tone(o, r, { len: 0.16, a: 205, b: 74, bend: 34, shape: 25, vol: 1.5 }); tone(o, r, { len: 0.1, a: 940, b: 820, shape: 44, vol: 0.26 }); crush(o, 2.4); }],
    /* A shotgun and a roar at once. */
    dragon: [1.15, (o, n, r) => { wind(o, r, { len: 0.7, a: 2900, b: 210, shape: 8, vol: 2 }); wind(o, r, { len: 0.03, a: 11000, low: 1800, shape: 120, vol: 2 }); tone(o, r, { len: 0.5, a: 140, b: 34, bend: 18, shape: 8, vol: 1.7 }); let p = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 96 - 46 * Math.min(1, t) + 9 * Math.sin(t * 151); p += f / r; o[i] += (((p % 1) * 2 - 1) * 0.55 + hiss() * 0.16) * Math.min(1, t * 22) * Math.exp(-t * 4.6); } wind(o, r, { from: 0.04, len: 1, a: 1900, b: 700, low: 120, shape: 4, vol: 0.9, rise: 0.08 }); crush(o, 2.6); }],
    /* A hollow cough. */
    lobber: [0.5, (o, n, r) => { tone(o, r, { len: 0.3, a: 330, b: 92, bend: 26, shape: 15, vol: 1.7 }); wind(o, r, { len: 0.18, a: 1500, b: 420, low: 120, shape: 22, vol: 1.5 }); tone(o, r, { from: 0.02, len: 0.4, a: 150, b: 60, bend: 12, shape: 11, vol: 0.9 }); wind(o, r, { from: 0.03, len: 0.4, a: 3200, b: 900, low: 700, shape: 10, vol: 0.35, rise: 0.03 }); }],
    /* Cold air with ice singing in it. */
    icegun: [0.24, (o, n, r) => { for (const [f, v] of [[1810, 0.24], [2460, 0.2], [3390, 0.13]]) tone(o, r, { len: 0.23, a: f * 1.06, b: f, shape: 9, vol: v, wob: 60, wobAt: 27 }); wind(o, r, { len: 0.23, a: 7600, b: 4200, low: 2300, shape: 9, vol: 1.1, rise: 0.02 }); tone(o, r, { len: 0.16, a: 260, b: 190, shape: 12, vol: 0.3 }); }],
    /* A whip of lightning, and what is left of it on somebody else. */
    zapper: [0.5, (o, n, r) => { wind(o, r, { len: 0.03, a: 13000, low: 3000, shape: 130, vol: 2.4 }); let g = 0, left = 0; for (let i = 0; i < n; i++) { const t = i / r; if (left-- <= 0) { left = r * (0.001 + Math.random() * 0.006); g = Math.random() < 0.6 ? 0.2 + Math.random() : 0; } o[i] += (hiss() * 0.7 + Math.sign(Math.sin(t * TAU * 116)) * 0.5) * g * Math.exp(-t * 9); } tone(o, r, { len: 0.22, a: 1700, b: 150, bend: 30, shape: 16, vol: 0.8, kind: 'saw' }); tone(o, r, { len: 0.3, a: 120, b: 52, shape: 12, vol: 0.9 }); }],
    crackle: [0.34, (o, n, r) => { let g = 0, left = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / r; if (left-- <= 0) { left = r * (0.001 + Math.random() * 0.012); g = Math.random() < 0.45 ? 0.3 + Math.random() : 0; } y += (hiss() - y) * 0.6; o[i] = (y + Math.sign(Math.sin(t * TAU * 122)) * 0.25) * g * Math.exp(-t * 8); } }],
    /* 4.2. A jetpack: a rush of hot air that never quite repeats, a cough when it starts and a sigh when it stops. */
    jet: [0.55, (o, n, r) => { wind(o, r, { len: 0.55, a: 1500, b: 1150, low: 110, shape: 2.4, vol: 1.5, rise: 0.07 }); wind(o, r, { len: 0.55, a: 5200, b: 4200, low: 1700, shape: 3, vol: 0.4, rise: 0.09 }); tone(o, r, { len: 0.5, a: 74, b: 66, shape: 3, vol: 0.5, wob: 9, wobAt: 31 }); crush(o, 1.5); for (let i = 0; i < n; i++) o[i] *= Math.min(1, (n - i) / (r * 0.2)); }],
    jetup: [0.5, (o, n, r) => { wind(o, r, { len: 0.46, a: 900, b: 4200, low: 160, shape: 6, vol: 1.7, rise: 0.05 }); tone(o, r, { len: 0.3, a: 52, b: 105, bend: 9, shape: 9, vol: 1.1 }); crush(o, 1.7); }],
    jetout: [0.55, (o, n, r) => { wind(o, r, { len: 0.5, a: 3400, b: 300, low: 120, shape: 7, vol: 1.2 }); for (const t of [0.05, 0.13, 0.24]) tone(o, r, { from: t, len: 0.07, a: 96, b: 48, bend: 30, shape: 40, vol: 0.9 }); }],
    /* The boomerang: it whirs past your ear, clacks on stone and slaps into your hand. */
    whir: [0.16, (o, n, r) => { let y = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, c = 420 + Math.sin(u * Math.PI) * 1900, k = 1 - Math.exp((-TAU * c) / r); y += (hiss() - y) * k; h += (y - h) * 0.05; o[i] = (y - h) * Math.pow(Math.sin(u * Math.PI), 2.2); } }],
    clack: [0.2, (o, n, r) => { tone(o, r, { len: 0.09, a: 1250, b: 760, bend: 60, shape: 46, vol: 1.1 }); tone(o, r, { from: 0.004, len: 0.12, a: 540, b: 410, bend: 40, shape: 34, vol: 0.9 }); wind(o, r, { len: 0.02, a: 7000, low: 1500, shape: 180, vol: 1.2 }); }],
    caught: [0.18, (o, n, r) => { tone(o, r, { len: 0.1, a: 320, b: 150, bend: 40, shape: 36, vol: 1.2 }); wind(o, r, { len: 0.05, a: 3600, low: 500, shape: 80, vol: 1.2 }); }],
    /* A portal: it opens like a zip in the air, and going through is one deep gulp. */
    portal: [1, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 130 + 520 * (1 - Math.exp(-t * 9)) + 34 * Math.sin(t * 61); p += f / r; o[i] += (Math.sin(p * TAU) + 0.35 * Math.sin(p * 2.01 * TAU)) * Math.exp(-t * 4.6) * Math.min(1, t * 60) * 0.8; } wind(o, r, { len: 0.7, a: 900, b: 5200, low: 300, shape: 6, vol: 0.9, rise: 0.03 }); for (let i = 0; i < 9; i++) tone(o, r, { from: 0.08 + i * 0.045, len: 0.16, a: 900 + i * 170, shape: 24, vol: 0.14 }); }],
    through: [0.6, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 520 * Math.exp(-t * 7) + 70 + 260 * Math.max(0, t - 0.16) * 2; p += f / r; o[i] += Math.sin(p * TAU) * Math.exp(-t * 5.5) * Math.min(1, t * 90); } wind(o, r, { len: 0.5, a: 500, b: 3800, low: 200, shape: 7, vol: 1.1, rise: 0.09 }); }],
    /* The black hole: everything is drawn in, lower and louder, until it lets go. */
    holein: [2.6, (o, n, r) => { let p = 0, y = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / r, u = i / n, c = 300 + 2600 * u * u, k = 1 - Math.exp((-TAU * c) / r); p += (46 + 34 * u * u + 5 * Math.sin(t * 39)) / r; y += (hiss() - y) * k; h += (y - h) * 0.03; const a = Math.min(1, t * 7) * (0.45 + 0.75 * u * u) * Math.min(1, (n - i) / (r * 0.05)); o[i] = (Math.sin(p * TAU) * 1.1 + 0.45 * Math.sin(p * 2 * TAU) + (y - h) * 1.7 * (0.75 + 0.25 * Math.sin(t * (22 + 30 * u)))) * a; } crush(o, 1.3); }],
    holeout: [1.5, (o, n, r) => { tone(o, r, { len: 1.4, a: 190, b: 30, bend: 5, shape: 3, vol: 1.4, wob: 6, wobAt: 17 }); wind(o, r, { len: 1.1, a: 5200, b: 240, low: 60, shape: 4.5, vol: 1.1 }); for (let i = 0; i < 12; i++) tone(o, r, { from: 0.03 + i * 0.05, len: 0.2, a: 2600 - i * 150, shape: 20, vol: 0.12 }); crush(o, 1.5); }],
    /* 4.5. An umbrella: cloth that snaps tight, and folds up again. Inside out it tears. */
    unfold: [0.42, (o, n, r) => { wind(o, r, { len: 0.2, a: 900, b: 3600, low: 160, shape: 13, vol: 1.5, rise: 0.05 }); wind(o, r, { from: 0.11, len: 0.12, a: 2400, b: 500, low: 120, shape: 30, vol: 2 }); tone(o, r, { from: 0.11, len: 0.16, a: 190, b: 82, bend: 30, shape: 22, vol: 1.2 }); tone(o, r, { from: 0.15, len: 0.05, a: 1900, shape: 90, vol: 0.4 }); }],
    refold: [0.34, (o, n, r) => { wind(o, r, { len: 0.28, a: 3200, b: 500, low: 180, shape: 10, vol: 1.2, rise: 0.03 }); tone(o, r, { from: 0.2, len: 0.05, a: 1500, shape: 80, vol: 0.5 }); tone(o, r, { from: 0.23, len: 0.06, a: 900, shape: 70, vol: 0.5 }); }],
    rip: [0.6, (o, n, r) => { for (let i = 0; i < 22; i++) wind(o, r, { from: i * 0.011 + Math.random() * 0.01, len: 0.03, a: 3200 + i * 90, low: 700, shape: 90, vol: 0.9 }); wind(o, r, { from: 0.22, len: 0.35, a: 2200, b: 300, low: 100, shape: 9, vol: 1.3 }); tone(o, r, { from: 0.24, len: 0.2, a: 150, b: 60, bend: 20, shape: 14, vol: 0.9 }); }],
    /* A jelly: it lands with a fat plop, and throws you up with a wobble. */
    plop: [0.4, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 92 + 230 * Math.exp(-t * 26) + 60 * Math.min(1, t * 6); p += f / r; o[i] += Math.sin(p * TAU) * Math.exp(-t * 12) * Math.min(1, t * 160) * 1.3; } wind(o, r, { len: 0.12, a: 1500, b: 300, low: 120, shape: 26, vol: 1.1 }); }],
    boing: [0.7, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 120 + 250 * (1 - Math.exp(-t * 7)) + 46 * Math.sin(t * 74) * Math.exp(-t * 3); p += f / r; o[i] += (Math.sin(p * TAU) + 0.4 * Math.sin(p * 2 * TAU) + 0.18 * Math.sin(p * 3 * TAU)) * Math.exp(-t * 5.6) * Math.min(1, t * 120) * 0.9; } wind(o, r, { len: 0.07, a: 900, low: 90, shape: 40, vol: 1 }); }],
    /* A cloak: glass bells that run away upwards, and come back down. */
    veilon: [0.9, (o, n, r) => { for (let i = 0; i < 11; i++) tone(o, r, { from: i * 0.042, len: 0.4, a: 620 * Math.pow(1.122, i * 1.5), shape: 11, vol: 0.28 }); wind(o, r, { len: 0.8, a: 1200, b: 7600, low: 900, shape: 4, vol: 0.6, rise: 0.2 }); }],
    veiloff: [0.7, (o, n, r) => { for (let i = 0; i < 9; i++) tone(o, r, { from: i * 0.036, len: 0.32, a: 2300 / Math.pow(1.122, i * 1.5), shape: 13, vol: 0.28 }); wind(o, r, { len: 0.5, a: 6500, b: 900, low: 500, shape: 6, vol: 0.5, rise: 0.04 }); }],
    swish: [0.26, (o, n, r) => { let y = 0, h = 0; for (let i = 0; i < n; i++) { const u = i / n, c = 700 + Math.sin(u * Math.PI) * 4200, k = 1 - Math.exp((-TAU * c) / r); y += (hiss() - y) * k; h += (y - h) * 0.09; o[i] = (y - h) * Math.pow(Math.sin(u * Math.PI), 1.8); } }],
    slice: [0.22, (o, n, r) => { wind(o, r, { len: 0.2, a: 3000, b: 500, shape: 22, vol: 1.2 }); tone(o, r, { len: 0.12, a: 190, b: 70, shape: 26, vol: 0.8 }); tone(o, r, { len: 0.2, a: 3100, b: 2700, shape: 20, vol: 0.22 }); }],
    thud: [0.2, (o, n, r) => { wind(o, r, { len: 0.16, a: 900, b: 250, shape: 26, vol: 1.6 }); tone(o, r, { len: 0.16, a: 170, b: 60, shape: 24, vol: 1 }); }],
    ping: [0.4, (o, n, r) => { for (const [f, v] of [[2310, 0.6], [3470, 0.4], [5190, 0.25]]) tone(o, r, { len: 0.38, a: f, shape: 14, vol: v }); wind(o, r, { len: 0.02, a: 9000, low: 2000, shape: 190, vol: 1 }); }],
    tick: [0.05, (o, n, r) => { tone(o, r, { len: 0.045, a: 1900, b: 1300, shape: 80, vol: 1 }); }],
    crit: [0.16, (o, n, r) => { tone(o, r, { len: 0.15, a: 2300, shape: 26, vol: 0.8 }); tone(o, r, { len: 0.15, a: 3450, shape: 30, vol: 0.5 }); }],
    dead: [0.2, (o, n, r) => { tone(o, r, { len: 0.08, a: 620, b: 440, shape: 28, vol: 0.9 }); tone(o, r, { from: 0.055, len: 0.14, a: 930, shape: 24, vol: 0.9 }); }],
    boom: [2.1, (o, n, r) => { wind(o, r, { len: 2, a: 1700, b: 90, shape: 3.2, vol: 2.2 }); wind(o, r, { len: 0.06, a: 9000, shape: 60, vol: 2 }); tone(o, r, { len: 1.1, a: 105, b: 26, bend: 8, shape: 3.6, vol: 1.8 }); for (let i = 0; i < 9; i++) wind(o, r, { from: 0.25 + Math.random() * 1.1, len: 0.06, a: 2600, low: 500, shape: 60, vol: 0.28 }); crush(o, 2.4); }],
    slam: [0.7, (o, n, r) => { wind(o, r, { len: 0.6, a: 700, b: 110, shape: 8, vol: 2 }); tone(o, r, { len: 0.6, a: 88, b: 30, bend: 9, shape: 6, vol: 1.6 }); crush(o, 2); }],
    clang: [0.5, (o, n, r) => { for (const [f, v] of [[410, 0.8], [763, 0.6], [1187, 0.5], [1933, 0.3]]) tone(o, r, { len: 0.48, a: f, shape: 9, vol: v }); wind(o, r, { len: 0.03, a: 5000, shape: 120, vol: 1 }); }],
    zap: [0.45, (o, n, r) => { tone(o, r, { len: 0.4, a: 1500, b: 210, bend: 9, shape: 8, vol: 0.7, kind: 'saw' }); tone(o, r, { len: 0.4, a: 760, b: 130, bend: 9, shape: 8, vol: 0.5, kind: 'square' }); }],
    charge: [0.75, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (300 + u * u * 1500) / r; o[i] = (Math.sin(p * TAU) + 0.4 * ((p * 2) % 1)) * u * u * (0.7 + 0.3 * Math.sin(u * 190)); } }],
    fizz: [0.4, (o, n, r) => { wind(o, r, { len: 0.38, a: 7000, b: 1500, low: 900, shape: 11, vol: 1.2 }); tone(o, r, { len: 0.2, a: 500, b: 130, shape: 16, vol: 0.5 }); }],
    moan1: [1.5, (o, n, r) => voice(o, r, { base: 88, end: 66, len: 1.45, open: [620, 1050], shut: [310, 700] })],
    moan2: [1.25, (o, n, r) => voice(o, r, { base: 104, end: 78, len: 1.2, open: [500, 860], shut: [280, 620], rough: 21 })],
    moan3: [1.8, (o, n, r) => voice(o, r, { base: 74, end: 92, len: 1.75, open: [700, 1180], shut: [340, 780], air: 0.5 })],
    snarl: [0.6, (o, n, r) => { voice(o, r, { base: 150, end: 96, len: 0.58, open: [820, 1500], shut: [420, 900], growl: 0.75, air: 0.8, rough: 46 }); crush(o, 2); }],
    shriek: [0.75, (o, n, r) => { voice(o, r, { base: 430, end: 250, len: 0.72, open: [1100, 2300], shut: [700, 1500], growl: 0.5, air: 0.7, rough: 62 }); crush(o, 2); }],
    grunt: [0.7, (o, n, r) => { voice(o, r, { base: 62, end: 46, len: 0.68, open: [460, 760], shut: [230, 480], growl: 0.8, air: 0.4, rough: 24 }); crush(o, 2.4); }],
    roar: [1.8, (o, n, r) => { voice(o, r, { base: 78, end: 44, len: 1.75, open: [620, 1200], shut: [260, 520], growl: 0.85, air: 0.9, rough: 31 }); tone(o, r, { len: 1.6, a: 70, b: 34, shape: 1.6, vol: 0.3 }); crush(o, 3); }],
    crumble: [0.6, (o, n, r) => { wind(o, r, { len: 0.55, a: 1500, b: 260, shape: 6, vol: 1, rise: 0.05 }); for (let i = 0; i < 7; i++) wind(o, r, { from: Math.random() * 0.4, len: 0.04, a: 2200, low: 300, shape: 90, vol: 0.7 }); }],
    crash: [0.6, (o, n, r) => { for (let i = 0; i < 6; i++) { const f = 500 + Math.random() * 2600; tone(o, r, { from: Math.random() * 0.16, len: 0.3, a: f, shape: 15, vol: 0.35 }); } wind(o, r, { len: 0.4, a: 5000, b: 700, shape: 12, vol: 1.2 }); }],
    out: [0.13, (o, n, r) => { click(o, r, 0, 900, 0.7); wind(o, r, { from: 0.02, len: 0.1, a: 3000, low: 600, shape: 40, vol: 0.5 }); }],
    in: [0.14, (o, n, r) => { wind(o, r, { len: 0.05, a: 2600, low: 500, shape: 50, vol: 0.5 }); click(o, r, 0.05, 620, 1); tone(o, r, { from: 0.05, len: 0.07, a: 240, b: 130, shape: 40, vol: 0.8 }); }],
    rack: [0.24, (o, n, r) => { click(o, r, 0, 1100, 0.8); wind(o, r, { from: 0.01, len: 0.09, a: 3400, low: 700, shape: 24, vol: 0.5 }); click(o, r, 0.12, 760, 1.1); }],
    /* The tube coughs, then the rocket tears away. */
    rocket: [1.5, (o, n, r) => { tone(o, r, { len: 0.3, a: 130, b: 40, bend: 22, shape: 11, vol: 1.6 }); wind(o, r, { len: 0.12, a: 5200, b: 900, shape: 26, vol: 1.8 }); wind(o, r, { from: 0.03, len: 1.4, a: 2600, b: 420, low: 160, shape: 2.6, vol: 2, rise: 0.06 }); wind(o, r, { from: 0.05, len: 1.2, a: 7000, b: 1500, low: 1800, shape: 3.4, vol: 0.8, rise: 0.05 }); crush(o, 2.2); }],
    /* A shot through a silencer. */
    hush: [0.22, (o, n, r) => { wind(o, r, { len: 0.17, a: 3100, b: 620, low: 260, shape: 24, vol: 1.3, rise: 0.003 }); tone(o, r, { len: 0.12, a: 190, b: 74, bend: 34, shape: 30, vol: 0.9 }); click(o, r, 0.045, 1250, 0.35); }],
    /* A slide: boots and trousers over grit, slowing down. */
    skid: [0.8, (o, n, r) => { let y = 0, h = 0, g = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 1 - Math.exp((-TAU * (2600 - 1700 * u)) / r); y += (hiss() - y) * k; h += (y - h) * 0.05; g += (Math.abs(hiss()) - g) * 0.004; o[i] = (y - h) * Math.min(1, u * 22) * Math.pow(1 - u, 1.3) * (0.55 + 1.1 * g) * 1.5; } tone(o, r, { len: 0.22, a: 105, b: 60, shape: 16, vol: 0.5 }); }],
    hop: [0.2, (o, n, r) => { wind(o, r, { len: 0.18, a: 1500, b: 500, low: 220, shape: 18, vol: 1, rise: 0.02 }); tone(o, r, { len: 0.1, a: 95, b: 150, shape: 26, vol: 0.5 }); }],
    spring: [0.5, (o, n, r) => { tone(o, r, { len: 0.46, a: 90, b: 330, bend: 8, shape: 7, vol: 1, wob: 26, wobAt: 19 }); wind(o, r, { len: 0.1, a: 800, b: 260, shape: 30, vol: 1.1 }); }],
    /* A belly full of slime, and what comes out of it. */
    gurgle: [0.8, (o, n, r) => { voice(o, r, { base: 70, end: 118, len: 0.78, open: [420, 760], shut: [180, 420], growl: 0.9, air: 0.2, rough: 17 }); for (let i = 0; i < 9; i++) tone(o, r, { from: 0.06 + i * 0.075, len: 0.07, a: 170 + Math.random() * 160, b: 380 + Math.random() * 260, bend: 22, shape: 26, vol: 0.4 }); }],
    spit: [0.36, (o, n, r) => { wind(o, r, { len: 0.14, a: 3800, b: 900, low: 500, shape: 22, vol: 1.6, rise: 0.01 }); tone(o, r, { len: 0.2, a: 260, b: 90, bend: 20, shape: 16, vol: 0.9 }); wind(o, r, { from: 0.08, len: 0.26, a: 1500, b: 500, low: 200, shape: 12, vol: 0.8 }); }],
    /* Five beeps, each a little sooner than the one before, over a hiss. */
    fuse: [0.95, (o, n, r) => { let t = 0; for (let i = 0; i < 8; i++) { tone(o, r, { from: t, len: 0.05, a: 1150 + i * 110, shape: 26, vol: 0.9, kind: 'square' }); t += 0.2 - i * 0.021; } wind(o, r, { len: 0.93, a: 5200, b: 8200, low: 2600, shape: 0.6, vol: 0.4, rise: 0.4 }); }],
    /* A breath through a keyhole. */
    ghostly: [1.7, (o, n, r) => { voice(o, r, { base: 250, end: 170, len: 1.65, open: [560, 900], shut: [300, 640], growl: 0.05, air: 1.6, rough: 5 }); for (const f of [311, 466]) { let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (TAU * (f + Math.sin(u * 22) * 9 - u * 40)) / r; o[i] += Math.sin(p) * 0.16 * Math.sin(u * Math.PI); } } }],
    /* A drop of paint leaves the gun. */
    blub: [0.2, (o, n, r) => { tone(o, r, { len: 0.16, a: 190, b: 640, bend: 20, shape: 24, vol: 1.1 }); tone(o, r, { from: 0.015, len: 0.1, a: 420, b: 900, bend: 26, shape: 38, vol: 0.4 }); wind(o, r, { len: 0.07, a: 2600, b: 700, low: 300, shape: 46, vol: 0.7 }); }],
    squelch: [0.4, (o, n, r) => { for (let i = 0; i < 5; i++) tone(o, r, { from: i * 0.05, len: 0.13, a: 420 - i * 45, b: 120, bend: 26, shape: 15, vol: 0.7, wob: 60, wobAt: 31 }); wind(o, r, { len: 0.3, a: 1300, b: 300, low: 140, shape: 11, vol: 1.3, rise: 0.01 }); }],
    /* A party popper, a rocket going up, the bang at the end of it, and little bells. */
    popper: [0.9, (o, n, r) => { wind(o, r, { len: 0.12, a: 7000, b: 900, low: 200, shape: 34, vol: 2 }); tone(o, r, { len: 0.1, a: 320, b: 90, bend: 30, shape: 30, vol: 1 }); for (let i = 0; i < 26; i++) wind(o, r, { from: 0.08 + Math.random() * 0.7, len: 0.025, a: 8000, low: 4200, shape: 130, vol: 0.22 }); }],
    whistle: [0.75, (o, n, r) => { tone(o, r, { len: 0.62, a: 900, b: 2600, bend: 2.6, shape: 1.6, vol: 0.3, wob: 40, wobAt: 23 }); wind(o, r, { len: 0.7, a: 3200, b: 6500, low: 1500, shape: 2.2, vol: 0.5, rise: 0.08 }); }],
    bang: [1.8, (o, n, r) => { wind(o, r, { len: 0.7, a: 2400, b: 160, low: 40, shape: 9, vol: 2 }); tone(o, r, { len: 0.5, a: 150, b: 45, bend: 12, shape: 8, vol: 1.2 }); for (let i = 0; i < 46; i++) wind(o, r, { from: 0.22 + Math.random() * 1.3, len: 0.022, a: 7600, low: 2800, shape: 150, vol: 0.5 * Math.random() }); crush(o, 1.5); }],
    /* Hide and seek: a short whistle with two notes, a puff when you turn into something else. And the horn when the zone moves. */
    pipe: [0.8, (o, n, r) => { tone(o, r, { len: 0.2, a: 1500, b: 1950, bend: 14, shape: 5, vol: 0.55 }); tone(o, r, { from: 0.2, len: 0.55, a: 2250, b: 1480, bend: 4.5, shape: 5, vol: 0.6 }); wind(o, r, { len: 0.6, a: 5200, b: 4200, low: 2400, shape: 5, vol: 0.35 }); }],
    poof: [0.4, (o, n, r) => { wind(o, r, { len: 0.36, a: 1500, b: 260, low: 90, shape: 13, vol: 2.2, rise: 0.012 }); tone(o, r, { len: 0.14, a: 210, b: 110, bend: 22, shape: 26, vol: 0.6 }); }],
    siren: [1.9, (o, n, r) => { let p = 0, q = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 185 + 165 * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.62); p += f / r; q += (f * 1.503) / r; o[i] = (Math.tanh(((p % 1) * 2 - 1) * 1.4) * 0.34 + Math.sin(q * TAU) * 0.28 + Math.sin(p * TAU) * 0.3) * Math.min(1, u * 14) * Math.pow(1 - u, 0.8); } }],
    twinkle: [1.1, (o, n, r) => { [1319, 1568, 2093, 2637, 3136].forEach((f, i) => { tone(o, r, { from: i * 0.07, len: 0.7, a: f, shape: 7, vol: 0.3 }); tone(o, r, { from: i * 0.07, len: 0.3, a: f * 2.76, shape: 16, vol: 0.08 }); }); }],
    /* A secret door: stone that grinds, and a chord that climbs. And a chest full of gold. */
    secret: [2.6, (o, n, r) => { wind(o, r, { len: 1.5, a: 190, b: 90, low: 30, shape: 2.2, vol: 2.4, rise: 0.2 }); tone(o, r, { len: 1.3, a: 52, b: 44, shape: 2, vol: 0.5 }); [392, 494, 587, 740, 880, 1175].forEach((f, i) => { tone(o, r, { from: 0.35 + i * 0.12, len: 1.4, a: f, shape: 3.6, vol: 0.3 }); tone(o, r, { from: 0.35 + i * 0.12, len: 0.6, a: f * 2.01, shape: 8, vol: 0.1 }); }); }],
    chest: [2.2, (o, n, r) => { let p = 0; const c = Math.floor(r * 0.55); for (let i = 0; i < c; i++) { const u = i / c; p += (95 + 60 * u + 25 * Math.sin(u * 40)) / r; o[i] += ((p % 1) * 2 - 1) * 0.16 * Math.sin(u * Math.PI) * (0.5 + 0.5 * Math.sin(u * 190)); } tone(o, r, { from: 0.02, len: 0.12, a: 240, b: 120, shape: 30, vol: 0.8 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(o, r, { from: 0.4 + i * 0.075, len: 1.3, a: f, shape: 4, vol: 0.32 })); for (let i = 0; i < 26; i++) { const f = 2300 + ((i * 797) % 2600); tone(o, r, { from: 0.55 + i * 0.043 + ((i * 37) % 10) * 0.004, len: 0.16, a: f, shape: 26, vol: 0.13 }); } }],
    /* The door of the clan house: old hinges, and wood that falls to. */
    door: [1.1, (o, n, r) => { let p = 0; for (let i = 0; i < r * 0.55; i++) { const u = i / (r * 0.55); p += (150 + 95 * Math.sin(u * 5) + 22 * Math.sin(u * 61)) / r; o[i] += ((p % 1) * 2 - 1) * 0.16 * Math.sin(u * Math.PI); } wind(o, r, { from: 0.58, len: 0.4, a: 900, b: 130, low: 45, shape: 15, vol: 2.2 }); tone(o, r, { from: 0.58, len: 0.35, a: 120, b: 62, bend: 20, shape: 12, vol: 0.9 }); wind(o, r, { from: 0.72, len: 0.08, a: 4200, b: 1500, low: 900, shape: 60, vol: 0.7 }); }],
    /* A wheel singing on a wire. */
    zip: [1.5, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += (420 + u * 520 + Math.sin(u * 240) * 18) / r; o[i] = (((p % 1) * 2 - 1) * 0.3 + Math.sin(p * TAU * 2.02) * 0.35 + hiss() * 0.22) * Math.min(1, u * 9) * (1 - u * u); } }],
    level: [0.45, (o, n, r) => { [587, 880, 1175].forEach((f, i) => tone(o, r, { from: i * 0.055, len: 0.32, a: f, shape: 10, vol: 0.5 })); wind(o, r, { len: 0.05, a: 5000, low: 1500, shape: 70, vol: 0.5 }); }],
    /* For the modes with a job: an engine that starts, one that runs, one that gives up, a horn, a drill, a lift and its bell. */
    engine: [2.2, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, on = t > 0.55, f = on ? 34 + 62 * Math.min(1, (t - 0.55) * 1.5) * Math.exp(-Math.max(0, t - 1.2) * 0.7) : 13 + 3 * Math.sin(t * 40); p += f / r; const w = (p % 1) * 2 - 1; o[i] = (Math.tanh(w * 2.4) * (on ? 0.7 : 0.4) + Math.sin(p * TAU * 0.5) * 0.6 + hiss() * (on ? 0.1 : 0.22)) * Math.min(1, t * 14) * Math.min(1, (2.2 - t) * 1.6); } let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * 0.09; o[i] = y; } }],
    motor: [1, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r; p += (43 + Math.sin(t * TAU * 3) * 1.6) / r; const w = (p % 1) * 2 - 1; o[i] = (Math.tanh(w * 2) * 0.6 + Math.sin(p * TAU * 0.5) * 0.7 + hiss() * 0.07) * Math.min(1, t * 24, (1 - t) * 24); } let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * 0.06; o[i] = y; } }],
    cough: [1.5, (o, n, r) => { for (const [f, a] of [[0, 70], [0.24, 52], [0.42, 64], [0.78, 40]]) { tone(o, r, { from: f, len: 0.3, a, b: a * 0.5, bend: 9, shape: 11, vol: 0.9, kind: 'saw' }); wind(o, r, { from: f, len: 0.24, a: 900, b: 200, low: 40, shape: 14, vol: 1.1 }); } let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * 0.16; o[i] = y; } }],
    honk: [1, (o, n, r) => { for (const [f, l] of [[0, 0.3], [0.38, 0.55]]) for (const a of [311, 392, 311.9]) for (let i = Math.floor(f * r), s = i, e = Math.min(n, s + Math.floor(l * r)); i < e; i++) { const t = (i - s) / r; o[i] += Math.tanh((((t * a) % 1) * 2 - 1) * 1.7) * 0.4 * Math.min(1, t * 50, (l - t) * 26); } let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * 0.24; o[i] = y; } }],
    steam: [1.1, (o, n, r) => { wind(o, r, { len: 1.05, a: 9500, b: 3800, low: 1700, shape: 2.6, vol: 1.3, rise: 0.03 }); wind(o, r, { len: 0.7, a: 900, b: 300, low: 90, shape: 6, vol: 0.9 }); for (const a of [392, 494, 587]) tone(o, r, { len: 0.8, a: a * 0.94, b: a, bend: 14, shape: 3.4, vol: 0.3, kind: 'square' }); }],
    gale: [1.5, (o, n, r) => { for (let i = 0; i < 3; i++) wind(o, r, { from: i * 0.36, len: 0.75, a: 700 + i * 240, b: 380, low: 140, shape: 3.4, vol: 0.9, rise: 0.22 }); wind(o, r, { len: 1.45, a: 2600, b: 1400, low: 900, shape: 1.6, vol: 0.45, rise: 0.3 }); }],
    drill: [1, (o, n, r) => { let p = 0, q = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / r, f = 128 + Math.sin(t * TAU * 5) * 6 + (Math.random() - 0.5) * 9; p += f / r; q += (f * 7.03) / r; y += (hiss() - y) * 0.55; o[i] = (((p % 1) * 2 - 1) * 0.42 + Math.sin(q * TAU) * 0.16 + y * 0.5) * (0.8 + 0.2 * Math.sin(t * TAU * 24)) * Math.min(1, t * 22, (1 - t) * 22); } }],
    lift: [1.02, (o, n, r) => { let p = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / r; p += (92 + Math.sin(t * TAU * 2) * 0.8) / r; y += (hiss() - y) * 0.04; o[i] = (Math.sin(p * TAU) * 0.5 + Math.sin(p * TAU * 2.01) * 0.22 + ((p * 0.5) % 1 - 0.5) * 0.2 + y * 1.3) * Math.min(1, t * 20, (1.02 - t) * 20); } }],
    /* 4.4: a big old clock, china that breaks, a clock that ticks, the whole world turning over, and a wall that comes down. */
    gong: [3.2, (o, n, r) => { for (const [f, v, s] of [[98, 1, 1.1], [196.5, 0.6, 1.5], [233, 0.42, 1.9], [294, 0.36, 2.2], [392, 0.28, 2.8], [523, 0.16, 3.6], [784, 0.1, 5]]) tone(o, r, { len: 3.1, a: f, vol: v * 0.6, shape: s }); wind(o, r, { len: 0.12, a: 2600, low: 500, shape: 40, vol: 0.9 }); }],
    china: [0.8, (o, n, r) => { wind(o, r, { len: 0.06, a: 9000, low: 2600, shape: 60, vol: 1.6 }); let t = 0; for (let i = 0; i < 13; i++) { const f = 1900 + Math.random() * 3600; tone(o, r, { from: t, len: 0.14, a: f, shape: 34 - i, vol: 0.34 * Math.exp(-i * 0.16) }); tone(o, r, { from: t, len: 0.08, a: f * 1.71, shape: 50, vol: 0.14 * Math.exp(-i * 0.16) }); t += 0.008 + Math.random() * 0.055; } }],
    tock: [0.5, (o, n, r) => { [[0, 2100], [0.25, 1500]].forEach(([f, a]) => { tone(o, r, { from: f, len: 0.05, a, shape: 90, vol: 0.9, kind: 'square' }); tone(o, r, { from: f, len: 0.09, a: a * 0.31, shape: 46, vol: 0.8 }); }); }],
    flip: [0.75, (o, n, r) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / r, u = i / n, f = 210 + 420 * Math.sin(u * Math.PI); p += f / r; o[i] += Math.sin(p * TAU) * 0.42 * Math.pow(Math.sin(u * Math.PI), 1.4) * (0.8 + 0.2 * Math.sin(t * 60)); } wind(o, r, { len: 0.7, a: 600, b: 2600, low: 200, shape: 3.5, vol: 1.1, rise: 0.16 }); }],
    breakwall: [1.5, (o, n, r) => { wind(o, r, { len: 1.3, a: 1500, b: 240, low: 30, shape: 5, vol: 2 }); tone(o, r, { len: 0.5, a: 120, b: 36, shape: 7, vol: 1.3 }); for (let i = 0; i < 16; i++) wind(o, r, { from: 0.05 + Math.pow(Math.random(), 1.6) * 1.05, len: 0.1, a: 900 + Math.random() * 3200, low: 260, shape: 42, vol: 0.9 * Math.random() + 0.25 }); crush(o, 1.5); }],
    ding: [1.4, (o, n, r) => { [[0, 1319], [0.22, 1047]].forEach(([f, a]) => { tone(o, r, { from: f, len: 1.1, a, shape: 4.4, vol: 0.5 }); tone(o, r, { from: f, len: 0.6, a: a * 2.76, shape: 9, vol: 0.16 }); }); }],
    /* For emotes: two hands, a hen, a skirt of air, a firework, a choir, and three little tunes. */
    clap: [0.16, (o, n, r) => { for (const f of [0, 0.011, 0.02]) wind(o, r, { from: f, len: 0.1, a: 2600, b: 1100, low: 600, shape: 55, vol: 1.2 }); }],
    cluck: [0.62, (o, n, r) => { [[0, 0.09, 520, 420], [0.14, 0.08, 560, 430], [0.27, 0.3, 480, 980]].forEach(([f, l, a, b]) => { tone(o, r, { from: f, len: l, a, b, bend: 9, shape: 9 / l * 0.6, vol: 0.55 }); tone(o, r, { from: f, len: l, a: a * 2.02, b: b * 2.02, bend: 9, shape: 9 / l * 0.6, vol: 0.3 }); wind(o, r, { from: f, len: l * 0.5, a: 3000, low: 900, shape: 40, vol: 0.4 }); }); }],
    whirl: [2.9, (o, n, r) => { for (let i = 0; i < 4; i++) wind(o, r, { from: i * 0.66, len: 0.75, a: 900 + i * 160, b: 500, low: 260, shape: 4, vol: 0.5, rise: 0.3 }); }],
    pop: [0.9, (o, n, r) => { tone(o, r, { len: 0.22, a: 500, b: 1500, bend: 5, shape: 14, vol: 0.25 }); wind(o, r, { from: 0.2, len: 0.3, a: 3000, b: 500, low: 60, shape: 14, vol: 1.4 }); for (let i = 0; i < 16; i++) wind(o, r, { from: 0.3 + Math.random() * 0.5, len: 0.03, a: 6000, low: 2400, shape: 120, vol: 0.5 }); }],
    hymn: [3, (o, n, r) => { for (const f of [220, 277.2, 329.6, 440]) for (const d of [0.997, 1.004]) { let p = Math.random() * TAU; for (let i = 0; i < n; i++) { const u = i / n; p += (TAU * f * d) / r; o[i] += Math.sin(p) * 0.1 * Math.sin(u * Math.PI); } } }],
    tune1: [2.4, (o, n, r) => { tune(o, r, 0.15, [57, 0, 64, 0, 60, 57, 0, 64, 55, 0, 62, 0, 59, 55, 62, 67], 'square'); beat(o, r, 0.15, 'x.o.x.o.x.o.x.oo'); }],
    tune2: [2.4, (o, n, r) => { tune(o, r, 0.15, [42, 0, 0, 42, 45, 0, 42, 0, 40, 0, 0, 40, 47, 45, 0, 40], 'saw'); beat(o, r, 0.15, 'x..xo..xx..xo.xo'); }],
    tune3: [2.4, (o, n, r) => { tune(o, r, 0.1, [69, 0, 69, 72, 0, 0, 64, 0, 69, 0, 76, 0, 74, 72, 0, 0, 67, 0, 67, 71, 0, 0, 62, 0], 'square'); beat(o, r, 0.2, 'x.ox.xo.x.oo'); }],
    laugh: [1.4, (o, n, r) => { for (let i = 0; i < 6; i++) { tone(o, r, { from: i * 0.2, len: 0.14, a: 262 - i * 13, b: 196 - i * 9, bend: 12, shape: 13, vol: 0.55, kind: 'saw' }); tone(o, r, { from: i * 0.2, len: 0.13, a: 780 - i * 26, b: 640, shape: 17, vol: 0.28 }); wind(o, r, { from: i * 0.2 - (i ? 0.02 : 0), len: 0.08, a: 2300, low: 800, shape: 42, vol: 0.5 }); } }],
    /* For the owner of the game: glow sticks, and somebody who is very calm. */
    rave: [2.4, (o, n, r) => { tune(o, r, 0.15, [69, 76, 72, 76, 81, 76, 72, 76, 67, 74, 71, 74, 79, 74, 71, 74], 'square'); tune(o, r, 0.6, [45, 45, 43, 43], 'saw'); crush(o, 1.5); beat(o, r, 0.15, 'x.o.x.o.x.o.x.oo'); }],
    aura: [3.2, (o, n, r) => { tune(o, r, 0.2, [69, 0, 69, 72, 0, 69, 0, 67, 64, 0, 64, 67, 0, 64, 62, 0], 'square'); tune(o, r, 0.4, [33, 33, 0, 33, 28, 28, 0, 31], 'saw'); crush(o, 2.4); beat(o, r, 0.2, 'x..xo..x.x..o.xo'); }],
    riff: [2.4, (o, n, r) => { tune(o, r, 0.15, [45, 0, 45, 48, 0, 45, 50, 0, 51, 50, 48, 0, 45, 43, 45, 0], 'saw'); crush(o, 2.6); beat(o, r, 0.15, 'x.o.x.o.x.o.x.oo'); }],
    /* A little tune of squeaks. */
    squeaks: [1.92, (o, n, r) => { tune(o, r, 0.12, [45, 0, 52, 0, 45, 0, 52, 53, 45, 0, 52, 0, 43, 0, 50, 47], 'square'); beat(o, r, 0.12, 'x.o.x.o.x.o.x.oo'); [[0, 1500], [2, 1500], [4, 1780], [7, 1340], [8, 1500], [10, 1500], [12, 2000], [14, 1780]].forEach(([i, f]) => tone(o, r, { from: i * 0.12, len: 0.1, a: f * 0.82, b: f * 1.12, bend: 9, shape: 17, vol: 0.32 })); }],
    beep: [0.22, (o, n, r) => { tone(o, r, { len: 0.2, a: 660, shape: 13, vol: 0.9 }); tone(o, r, { len: 0.2, a: 1320, shape: 18, vol: 0.25 }); }],
    sand1: [0.2, (o, n, r) => { wind(o, r, { len: 0.17, a: 2300, b: 620, low: 260, shape: 17, vol: 1, rise: 0.02 }); tone(o, r, { len: 0.07, a: 110, b: 60, shape: 34, vol: 0.4 }); }],
    sand2: [0.2, (o, n, r) => { wind(o, r, { len: 0.17, a: 1900, b: 540, low: 230, shape: 18, vol: 1, rise: 0.024 }); tone(o, r, { len: 0.07, a: 98, b: 55, shape: 34, vol: 0.4 }); }],
    empty: [0.06, (o, n, r) => click(o, r, 0, 1500, 1)],
    step1: [0.16, (o, n, r) => { wind(o, r, { len: 0.12, a: 700, b: 260, shape: 34, vol: 1.4 }); wind(o, r, { from: 0.02, len: 0.1, a: 4200, low: 1300, shape: 38, vol: 0.35 }); }],
    step2: [0.16, (o, n, r) => { wind(o, r, { len: 0.12, a: 560, b: 220, shape: 32, vol: 1.4 }); wind(o, r, { from: 0.03, len: 0.1, a: 3600, low: 1100, shape: 34, vol: 0.4 }); }],
    /* Snow squeaks and crunches. */
    snow1: [0.24, (o, n, r) => { wind(o, r, { len: 0.2, a: 3000, b: 900, low: 420, shape: 13, vol: 0.9, rise: 0.03 }); for (let i = 0; i < 7; i++) wind(o, r, { from: 0.01 + i * 0.021, len: 0.026, a: 5200, low: 1300, shape: 90, vol: 0.55 }); tone(o, r, { len: 0.09, a: 120, b: 70, shape: 30, vol: 0.5 }); }],
    snow2: [0.24, (o, n, r) => { wind(o, r, { len: 0.18, a: 2500, b: 760, low: 380, shape: 14, vol: 0.95, rise: 0.03 }); for (let i = 0; i < 6; i++) wind(o, r, { from: 0.015 + i * 0.024, len: 0.028, a: 4500, low: 1100, shape: 85, vol: 0.55 }); tone(o, r, { len: 0.09, a: 108, b: 62, shape: 30, vol: 0.5 }); }],
    splash: [0.24, (o, n, r) => { wind(o, r, { len: 0.22, a: 2600, b: 900, low: 300, shape: 16, vol: 1, rise: 0.01 }); tone(o, r, { from: 0.03, len: 0.1, a: 380, b: 700, bend: 14, shape: 30, vol: 0.3 }); }],
    take: [0.3, (o, n, r) => { tone(o, r, { len: 0.1, a: 520, shape: 20, vol: 0.6 }); tone(o, r, { from: 0.07, len: 0.2, a: 780, shape: 14, vol: 0.7 }); }],
    heal: [0.6, (o, n, r) => { [392, 523, 659].forEach((f, i) => tone(o, r, { from: i * 0.09, len: 0.4, a: f, shape: 8, vol: 0.5 })); wind(o, r, { len: 0.2, a: 6000, low: 2500, shape: 16, vol: 0.3 }); }],
    ouch: [0.3, (o, n, r) => { tone(o, r, { len: 0.26, a: 180, b: 58, shape: 13, vol: 1.2 }); wind(o, r, { len: 0.2, a: 800, shape: 18, vol: 1.2 }); crush(o, 1.8); }],
    beat: [0.42, (o, n, r) => { tone(o, r, { len: 0.16, a: 74, b: 44, shape: 19, vol: 1.2 }); tone(o, r, { from: 0.18, len: 0.18, a: 62, b: 38, shape: 18, vol: 0.9 }); }],
    wave: [2.4, (o, n, r) => { for (const [f, v] of [[55, 1], [82.4, 0.55], [110.6, 0.35]]) tone(o, r, { len: 2.3, a: f, shape: 1.5, vol: v, kind: 'saw' }); let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * (0.012 + 0.05 * Math.exp((-i / r) * 3)); o[i] = y; } }],
    clear: [1.5, (o, n, r) => { [196, 246.9, 293.7].forEach((f, i) => { tone(o, r, { from: i * 0.1, len: 1.3, a: f, shape: 2.6, vol: 0.4 }); tone(o, r, { from: i * 0.1, len: 1.3, a: f * 2.003, shape: 4, vol: 0.14 }); }); }],
    over: [2.4, (o, n, r) => { [146.8, 138.6, 110].forEach((f, i) => tone(o, r, { from: i * 0.36, len: 1.6, a: f, shape: 2, vol: 0.5, kind: 'saw' })); let y = 0; for (let i = 0; i < n; i++) { y += (o[i] - y) * 0.05; o[i] = y; } }],
    /* Hot bomb: the clock inside it, and the bomb in somebody else's hands. */
    /* A little ball rattles in the can, and then it hisses. */
    spraycan: [0.8, (o, n, r) => { for (const at of [0, 0.055, 0.1, 0.16]) tone(o, r, { from: at, len: 0.03, a: 2300, b: 1700, shape: 120, vol: 0.5 }); wind(o, r, { from: 0.22, len: 0.5, a: 7000, b: 5200, low: 2600, shape: 5, vol: 0.9, rise: 0.03 }); }],
    bombtick: [0.09, (o, n, r) => { tone(o, r, { len: 0.07, a: 1250, b: 900, shape: 55, vol: 1 }); tone(o, r, { from: 0.004, len: 0.05, a: 2900, shape: 90, vol: 0.5 }); wind(o, r, { len: 0.02, a: 6000, low: 2000, shape: 160, vol: 0.6 }); }],
    passon: [0.34, (o, n, r) => { wind(o, r, { len: 0.16, a: 700, b: 3200, low: 200, shape: 14, vol: 1.1, rise: 0.03 }); tone(o, r, { from: 0.05, len: 0.26, a: 330, b: 740, bend: 16, shape: 12, vol: 0.9 }); tone(o, r, { from: 0.05, len: 0.2, a: 660, b: 1480, bend: 16, shape: 16, vol: 0.3 }); }],
    /* Guard the king: somebody gets the crown, and your own king goes down. */
    crown: [1.0, (o, n, r) => { [[0, 523], [0.11, 523], [0.2, 659], [0.34, 784]].forEach(([at, f], i) => { for (const [m, v] of [[1, 0.5], [2, 0.26], [3, 0.14]]) tone(o, r, { from: at, len: i === 3 ? 0.6 : 0.13, a: f * m, shape: i === 3 ? 5 : 14, vol: v * 0.8, wob: i === 3 ? 5 : 0, wobAt: 6 }); }); }],
    kingfell: [1.0, (o, n, r) => { [[0, 440], [0.17, 415], [0.34, 392], [0.52, 330]].forEach(([at, f], i) => { for (const [m, v] of [[1, 0.5], [2, 0.24], [3, 0.12]]) tone(o, r, { from: at, len: i === 3 ? 0.45 : 0.19, a: f * m, shape: i === 3 ? 6 : 10, vol: v * 0.8 }); }); }],
    award: [0.9, (o, n, r) => { [523, 659, 784, 1046].forEach((f, i) => tone(o, r, { from: i * 0.075, len: 0.6, a: f, shape: 6, vol: 0.4 })); }],
    tap: [0.05, (o, n, r) => { tone(o, r, { len: 0.045, a: 720, b: 480, shape: 80, vol: 1 }); }],
    thunder: [4.2, (o, n, r) => { wind(o, r, { len: 0.25, a: 3800, b: 700, shape: 12, vol: 0.6 }); wind(o, r, { len: 4.1, a: 420, b: 60, shape: 0.9, vol: 2.4, rise: 0.12 }); wind(o, r, { from: 0.7, len: 3, a: 300, b: 70, shape: 1.4, vol: 2, rise: 0.3 }); }],
  };

  CS.Sound = class Sound {
    constructor() {
      this.on = true;
      this.volume = 0.8;
      this.bank = {};
      this.last = {};
    }
    /* Must first be called from a tap or key press: phones insist. */
    wake() {
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try { this.ac = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
        const ac = this.ac;
        this.master = ac.createGain();
        this.limit = ac.createDynamicsCompressor();
        this.limit.threshold.value = -14; this.limit.ratio.value = 7; this.limit.attack.value = 0.002; this.limit.release.value = 0.14;
        this.master.connect(this.limit).connect(ac.destination);
        /* Open-air echo. */
        this.echo = ac.createConvolver();
        const len = Math.floor(ac.sampleRate * 1.5), b = ac.createBuffer(2, len, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const t = i / ac.sampleRate; y += (hiss() - y) * (0.08 + 0.5 * Math.exp(-t * 6)); d[i] = y * Math.exp(-t * 4.6) * (t < 0.03 ? t / 0.03 : 1); } }
        this.echo.buffer = b;
        this.wetness = ac.createGain();
        this.wetness.gain.value = 0.5;
        this.echo.connect(this.wetness).connect(this.master);
        this.apply();
        this.beds();
        for (const id of ['rifle', 'shotgun', 'sniper', 'pistol', 'revolver', 'tick', 'crit', 'dead', 'thud', 'moan1', 'moan2', 'boom', 'step1', 'step2', 'snow1', 'snow2', 'sand1', 'sand2', 'in', 'out', 'rack', 'hop', 'skid', 'spring', 'beep', 'rocket']) setTimeout(() => this.buffer(id), 30 + Math.random() * 900);
      }
      if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
    }
    rest() { if (this.ac && this.ac.state === 'running') this.ac.suspend().catch(() => {}); }
    apply() { if (this.master) this.master.gain.setTargetAtTime(this.on ? this.volume : 0, this.ac.currentTime, 0.03); }

    /* Work out a sound a moment before it is needed, so the first shot never stutters. */
    soon(...ids) { if (this.ac) for (const id of ids) if (RECIPE[id] && !this.bank[id]) setTimeout(() => this.buffer(id), 60 + Math.random() * 200); }
    buffer(id) {
      if (this.bank[id]) return this.bank[id];
      const [len, fn] = RECIPE[id], rate = this.ac.sampleRate, data = bake(rate, len, fn), b = this.ac.createBuffer(1, data.length, rate);
      b.copyToChannel(data, 0);
      return (this.bank[id] = b);
    }

    /* o: vol, rate, vary, x/z (where it happens), far (how far it carries), echo */
    play(id, o = {}) {
      const ac = this.ac;
      if (!ac || !this.on || this.hush || ac.state !== 'running' || !RECIPE[id]) return;
      const now = ac.currentTime, gap = o.gap === undefined ? 0.03 : o.gap;
      if (now - (this.last[id] || -9) < gap) return;
      let vol = (o.vol === undefined ? 1 : o.vol) * 0.5, pan = 0, dull = 0;
      if (o.x !== undefined && this.ear) {
        const dx = o.x - this.ear.x, dz = o.z - this.ear.z, d = Math.hypot(dx, dz), far = o.far || 26;
        vol *= Math.pow(clamp(1 - d / far, 0, 1), 1.6) / (1 + d * 0.045);
        if (vol < 0.004) return;
        const c = Math.cos(this.ear.yaw), s = Math.sin(this.ear.yaw);
        pan = clamp(((dx * c - dz * s) / Math.max(d, 1)) * 0.85, -0.85, 0.85);
        dull = d / far;
      }
      this.last[id] = now;
      const src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = this.buffer(id);
      src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - 0.5) * (o.vary === undefined ? 0.1 : o.vary));
      g.gain.value = vol;
      let out = src;
      if (dull > 0.12) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 15000 * Math.pow(1 - dull, 3); out.connect(f); out = f; }
      out.connect(g);
      if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.master); if (o.echo) p.connect(this.echo); } else { g.connect(this.master); if (o.echo) g.connect(this.echo); }
      src.start();
    }

    /* Sounds that never stop: wind, rain and a low uneasy hum. */
    beds() {
      const ac = this.ac, make = (len, fn) => {
        const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); fn(d, n, ac.sampleRate, c); const fade = Math.floor(n * 0.12); for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[n - fade + i] * (1 - k); } }
        const s = ac.createBufferSource(), g = ac.createGain();
        s.buffer = b; s.loop = true; s.loopEnd = len * 0.88; g.gain.value = 0;
        s.connect(g).connect(this.master); s.start();
        return g;
      };
      this.windBed = make(9, (d, n, r, c) => { let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / r, k = 0.006 + 0.02 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.7 + c + Math.sin(t * 0.31) * 2), 2); y += (hiss() - y) * k * 3; z += (y - z) * k; d[i] = z * 5.5; } });
      this.rainBed = make(4, (d, n, r) => { let y = 0, h = 0; for (let i = 0; i < n; i++) { y += (hiss() - y) * 0.42; h += (y - h) * 0.07; d[i] = (y - h) * 0.32 * (0.85 + Math.random() * 0.3) + (Math.random() < 0.0009 ? hiss() * 0.7 : 0); } });
      /* Lava: a deep rumble, and bubbles that burst. */
      this.lavaBed = make(6, (d, n, r, c) => { let y = 0, z = 0, p = 0, f = 0, a = 0; for (let i = 0; i < n; i++) { y += (hiss() - y) * 0.012; z += (y - z) * 0.02; if (Math.random() < 5.5 / r) { f = 70 + Math.random() * 150; a = 0.35 + Math.random() * 0.4; p = 0; } p += f / r; f *= 1 + 3.2 / r; a *= 1 - 13 / r; d[i] = z * 9 + Math.sin(p * TAU) * a; } });
      this.humBed = make(11, (d, n, r, c) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / r; y += (((t * 41.2) % 1) + ((t * 43.65 + c * 0.3) % 1) + ((t * 61.8) % 1) * 0.6 - 1.3 - y) * 0.008; d[i] = y * 0.7 * (0.8 + 0.2 * Math.sin(t * 0.9)); } });
    }
    lava(k) { if (this.lavaBed && k !== this.lavaK) { this.lavaK = k; this.lavaBed.gain.setTargetAtTime(k * 0.5, this.ac.currentTime, 0.4); } }
    mood({ wind = 0, rain = 0, fear = 0 }) {
      if (!this.windBed) return;
      const t = this.ac.currentTime;
      this.windBed.gain.setTargetAtTime(wind * 0.5, t, 0.8);
      this.rainBed.gain.setTargetAtTime(rain * 0.3, t, 0.8);
      this.humBed.gain.setTargetAtTime(fear * 0.32, t, 1.2);
    }
  };
})();
