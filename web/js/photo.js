/* Camera Shooter - photo mode, new in version 3.8. The game stands still, you fly the camera round it, go back a few seconds
   if the best moment is already over, strike a pose, choose colours and a frame, and send the picture to your friends.
   What stands still is a copy made from the tape in replay.js, so nothing in the real game is touched.                    */
(function () {
  const CS = window.CS, AN = window.CSAndroid, $ = (id) => document.getElementById(id), { clamp } = CS, TAU = Math.PI * 2;
  const LEAD = 0.9, LONG = 1920, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const FONT = (px, weight = 700) => `${weight} ${Math.round(px)}px "Archivo", system-ui, sans-serif`;

  /* ================= shapes, colours, frames ================= */

  const SHAPES = [['wide', 'Wide', 16 / 9], ['square', 'Square', 1], ['tall', 'Tall', 9 / 16]];
  /* The same steps for the browser, while you look for the best place, and for the finished picture. */
  const LOOKS = [['', 'Normal', []], ['bright', 'Bright', [['saturate', 1.45], ['contrast', 1.08]]], ['warm', 'Sunny', [['sepia', 0.32], ['saturate', 1.5], ['brightness', 1.06]]], ['cold', 'Icy', [['saturate', 0.75], ['hue-rotate', 14], ['brightness', 1.05], ['contrast', 1.06]]],
    ['old', 'Old photo', [['sepia', 0.85], ['contrast', 0.94], ['brightness', 1.05]]], ['noir', 'Black and white', [['grayscale', 1], ['contrast', 1.28], ['brightness', 1.04]]], ['night', 'Night vision', [['grayscale', 1], ['sepia', 1], ['hue-rotate', 62], ['saturate', 3.2], ['contrast', 1.12]]]];
  const cssOf = (steps) => steps.map(([k, v]) => `${k}(${k === 'hue-rotate' ? v + 'deg' : v})`).join(' ') || 'none';
  /* One step as numbers: three rows of red, green, blue and what is added. */
  const STEP = {
    saturate: (s) => [[0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0], [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0], [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0]],
    grayscale: (a) => { const q = 1 - a; return [[0.2126 + 0.7874 * q, 0.7152 - 0.7152 * q, 0.0722 - 0.0722 * q, 0], [0.2126 - 0.2126 * q, 0.7152 + 0.2848 * q, 0.0722 - 0.0722 * q, 0], [0.2126 - 0.2126 * q, 0.7152 - 0.7152 * q, 0.0722 + 0.9278 * q, 0]]; },
    sepia: (a) => { const q = 1 - a; return [[0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0], [0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0], [0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q, 0]]; },
    'hue-rotate': (deg) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return [[0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0], [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0], [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0]]; },
    brightness: (b) => [[b, 0, 0, 0], [0, b, 0, 0], [0, 0, b, 0]],
    contrast: (c) => [[c, 0, 0, 0.5 - c / 2], [0, c, 0, 0.5 - c / 2], [0, 0, c, 0.5 - c / 2]],
  };
  /* Colours the picture without the help of the browser: Safari cannot do it on a canvas. d: red, green, blue, alpha, red... */
  CS.tintPixels = function (d, steps) {
    let m = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]];
    for (const [k, v] of steps) { const s = STEP[k](v); m = s.map((r) => [0, 1, 2, 3].map((j) => r[0] * m[0][j] + r[1] * m[1][j] + r[2] * m[2][j] + (j === 3 ? r[3] : 0))); }
    const [[a, b, c, w], [e, f, g, x], [h, i, j, y]] = m, W = w * 255, X = x * 255, Y = y * 255, out = d instanceof Uint8ClampedArray ? (v) => v : (v) => clamp(Math.round(v), 0, 255);
    for (let n = 0; n < d.length; n += 4) { const R = d[n], G = d[n + 1], B = d[n + 2]; d[n] = out(a * R + b * G + c * B + W); d[n + 1] = out(e * R + f * G + g * B + X); d[n + 2] = out(h * R + i * G + j * B + Y); }
    return d;
  };

  /* What a frame can write: { name, place, date, site, line }. u is a hundredth of the shorter side. */
  function text(g, words, x, y, px, { weight = 700, color = '#fff', align = 'left', most = 1e9, shade = 0, turn = 0 } = {}) {
    g.save();
    g.font = FONT(px, weight); g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
    const wide = g.measureText(words).width; if (wide > most) g.font = FONT((px * most) / wide, weight);
    g.translate(x, y); g.rotate(turn);
    if (shade) { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = shade; g.shadowOffsetY = shade * 0.18; }
    g.fillText(words, 0, 0);
    g.restore();
  }
  const edge = (g, W, H, [t, r, b, l], color) => { g.fillStyle = color; g.fillRect(0, 0, W, t); g.fillRect(0, H - b, W, b); g.fillRect(0, t, l, H - t - b); g.fillRect(W - r, t, r, H - t - b); };
  const round = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  /* The name of the game, small, and where to play it. */
  const sign = (g, W, H, u, q) => { text(g, 'Camera Shooter', W - u * 3.4, H - u * (q.site ? 6.6 : 4), u * 3.7, { weight: 800, align: 'right', shade: u, most: W * 0.6 }); if (q.site) text(g, q.site, W - u * 3.4, H - u * 3, u * 2.1, { align: 'right', shade: u * 0.8, most: W * 0.75 }); };

  const FRAMES = [
    ['', 'None', (g, W, H, u, q) => sign(g, W, H, u, q)],
    ['snap', 'Snapshot', (g, W, H, u, q) => {
      edge(g, W, H, [u * 4.5, u * 4.5, u * 18, u * 4.5], '#f8f6f0');
      g.strokeStyle = 'rgba(30,26,20,.28)'; g.lineWidth = Math.max(1, u * 0.25); g.strokeRect(u * 4.5, u * 4.5, W - u * 9, H - u * 22.5);
      const wide = W > H * 1.2; text(g, q.place, u * 6, H - u * (wide ? 9 : 11.8), u * 7, { weight: 800, color: '#22282b', most: W * (wide ? 0.5 : 1) - u * 12 });
      const l = [q.name, q.date].filter(Boolean).join(', '); if (wide) { text(g, l, W - u * 6, H - u * 11, u * 4, { color: '#4c565a', align: 'right', most: W * 0.4 }); text(g, 'Camera Shooter', W - u * 6, H - u * 6, u * 3.2, { color: '#c8291b', weight: 800, align: 'right', most: W * 0.4 }); } else { text(g, l, u * 6, H - u * 5.4, u * 3.9, { color: '#4c565a', most: W * 0.55 }); text(g, 'Camera Shooter', W - u * 6, H - u * 5.4, u * 3.2, { color: '#c8291b', weight: 800, align: 'right', most: W * 0.32 }); }
    }],
    ['rec', 'Camcorder', (g, W, H, u, q) => {
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) / 2); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = u * 0.7; g.lineCap = 'square';
      const p = u * 5, l = u * 9; for (const [x, y, a, b] of [[p, p, 1, 1], [W - p, p, -1, 1], [p, H - p, 1, -1], [W - p, H - p, -1, -1]]) { g.beginPath(); g.moveTo(x + a * l, y); g.lineTo(x, y); g.lineTo(x, y + b * l); g.stroke(); }
      g.lineWidth = u * 0.4; g.beginPath(); g.moveTo(W / 2 - u * 3, H / 2); g.lineTo(W / 2 + u * 3, H / 2); g.moveTo(W / 2, H / 2 - u * 3); g.lineTo(W / 2, H / 2 + u * 3); g.stroke();
      g.fillStyle = '#ff3a26'; g.beginPath(); g.arc(p + u * 6, p + u * 6, u * 2, 0, TAU); g.fill();
      text(g, 'REC', p + u * 9.6, p + u * 6.3, u * 5.4, { weight: 800, shade: u * 0.8 });
      const bx = W - p - u * 15, by = p + u * 3.8; g.lineWidth = u * 0.5; g.strokeRect(bx, by, u * 10, u * 4.6); g.fillStyle = '#fff'; g.fillRect(bx + u * 10.3, by + u * 1.4, u, u * 1.8); for (let i = 0; i < 3; i++) g.fillRect(bx + u * (1 + i * 2.8), by + u, u * 2.2, u * 2.6);
      text(g, q.place, p + u * 4, H - p - u * 5.4, u * 4.6, { shade: u * 0.8, most: W * 0.5 }); text(g, 'Camera Shooter', W - p - u * 4, H - p - u * 9.4, u * 3.4, { align: 'right', weight: 800, shade: u * 0.8, most: W * 0.36 }); text(g, q.date, W - p - u * 4, H - p - u * 5, u * 3.6, { align: 'right', shade: u * 0.8, most: W * 0.36 });
    }],
    ['film', 'Film strip', (g, W, H, u, q) => {
      const side = H > W, long = side ? H : W, band = u * 11, n = Math.round(long / (u * 9)), step = long / n;
      edge(g, W, H, side ? [0, band, 0, band] : [band, 0, band, 0], '#0f1012'); g.fillStyle = '#f2efe6';
      for (let i = 0; i < n; i++) for (const far of [0, 1]) { const a = step * (i + 0.5) - u * 2.6, b = (far ? (side ? W : H) - band : 0) + band / 2 - u * (far ? 1 : 2.9); if (side) round(g, b, a, u * 3.9, u * 5.2, u * 0.9); else round(g, a, b, u * 5.2, u * 3.9, u * 0.9); g.fill(); }
      const o = { color: '#ffb23a', weight: 800 }; if (side) { text(g, `Camera Shooter   ${q.place}   24A`, band - u * 1.7, H - u * 5, u * 2.5, { ...o, turn: -Math.PI / 2, most: H * 0.7 }); text(g, q.date, W - band + u * 1.7, u * 5, u * 2.5, { ...o, turn: Math.PI / 2 }); } else { text(g, `Camera Shooter   ${q.place}   24A`, u * 5, band - u * 1.6, u * 2.5, { ...o, most: W * 0.7 }); text(g, q.date, W - u * 5, H - band + u * 1.8, u * 2.5, { ...o, align: 'right' }); }
    }],
    ['wanted', 'Wanted', (g, W, H, u, q) => {
      const t = u * 21, b = u * 21, s = u * 6; edge(g, W, H, [t, s, b, s], '#dcbf87');
      const r = CS.random ? CS.random(7) : Math.random; for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, z = u * (0.4 + r() * 2.6); if (x > s + z && x < W - s - z && y > t + z && y < H - b - z) continue; g.fillStyle = `rgba(${r() < 0.5 ? '96,62,22' : '255,240,200'},${0.05 + r() * 0.1})`; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); }
      g.strokeStyle = '#4a2f14'; g.lineWidth = u * 0.9; g.strokeRect(s, t, W - s * 2, H - t - b); g.lineWidth = u * 0.35; g.strokeRect(u * 2.2, u * 2.2, W - u * 4.4, H - u * 4.4);
      const brown = '#3d2610'; text(g, 'WANTED', W / 2, u * 12, u * 17, { weight: 900, color: brown, align: 'center', most: W - u * 16 });
      text(g, q.name || 'This player', W / 2, H - u * 14.6, u * 7.4, { weight: 800, color: brown, align: 'center', most: W - u * 16 }); text(g, 'Reward: 10,000 coins', W / 2, H - u * 6.8, u * 4.8, { color: brown, align: 'center', most: W - u * 16 });
      for (const [x, y] of [[4.4, 4.4], [-4.4, 4.4], [4.4, -4.4], [-4.4, -4.4]]) { const X = x < 0 ? W + x * u : x * u, Y = y < 0 ? H + y * u : y * u, k = g.createRadialGradient(X - u * 0.4, Y - u * 0.4, 0, X, Y, u * 1.5); k.addColorStop(0, '#e9eef0'); k.addColorStop(1, '#5b6164'); g.fillStyle = k; g.beginPath(); g.arc(X, Y, u * 1.4, 0, TAU); g.fill(); }
      text(g, 'Camera Shooter', W - u * 8, t + u * 4, u * 3, { weight: 800, align: 'right', shade: u });
    }],
    ['comic', 'Comic', (g, W, H, u, q) => {
      edge(g, W, H, [u * 2.6, u * 2.6, u * 2.6, u * 2.6], '#fff'); g.strokeStyle = '#111'; g.lineWidth = u * 1.1; g.strokeRect(u * 2.6, u * 2.6, W - u * 5.2, H - u * 5.2);
      g.font = FONT(u * 4.6, 700); const words = `Meanwhile: ${q.place}...`, w = Math.min(W * 0.72, g.measureText(words).width + u * 6); g.fillStyle = '#ffe14a'; g.fillRect(u * 5, u * 5, w, u * 9.4); g.lineWidth = u * 0.8; g.strokeRect(u * 5, u * 5, w, u * 9.4); text(g, words, u * 8, u * 9.9, u * 4.6, { color: '#111', most: w - u * 6 });
      const cx = W - u * 24, cy = H - u * 21, star = (R, color) => { g.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, k = i % 2 ? 0.66 : 1 + 0.16 * Math.sin(i * 2.3); g.lineTo(cx + Math.cos(a) * R * k * 1.24, cy + Math.sin(a) * R * k * 0.86); } g.closePath(); g.fillStyle = color; g.fill(); g.lineWidth = u * 0.9; g.stroke(); };
      star(u * 17, '#e3271b'); star(u * 13, '#ffd52e'); g.save(); g.translate(cx, cy); g.rotate(-0.13); g.font = FONT(u * 9, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = u * 2; g.strokeText('POW!', 0, 0); g.fillStyle = '#fff'; g.fillText('POW!', 0, 0); g.restore();
      text(g, 'Camera Shooter', u * 6, H - u * 6.6, u * 3.6, { weight: 800, shade: u });
    }],
    ['card', 'Postcard', (g, W, H, u, q) => {
      const v = g.createLinearGradient(0, H * 0.55, 0, H); v.addColorStop(0, 'rgba(8,20,30,0)'); v.addColorStop(1, 'rgba(8,20,30,.72)'); g.fillStyle = v; g.fillRect(0, H * 0.55, W, H * 0.45);
      edge(g, W, H, [u * 3, u * 3, u * 3, u * 3], '#fbf7ec');
      text(g, 'Greetings from', u * 7, H - u * 22, u * 6, { shade: u }); text(g, q.place, u * 7, H - u * 12.5, u * 12.5, { weight: 900, shade: u * 1.4, most: W - u * 14, color: '#ffe27a' });
      const s = u * 15, x = W - s - u * 7, y = u * 7, n = 7; g.save(); g.translate(x + s / 2, y + s * 0.58); g.rotate(0.06); g.translate(-s / 2, -s * 0.58); g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, s, s * 1.16); for (let i = 0; i <= n; i++) for (const [a, b] of [[(i / n) * s, 0], [(i / n) * s, s * 1.16], [0, (i / n) * s * 1.16], [s, (i / n) * s * 1.16]]) { g.beginPath(); g.arc(a, b, u * 0.62, 0, TAU); g.fill(); }
      g.fillStyle = '#c8291b'; g.fillRect(u * 1.6, u * 1.6, s - u * 3.2, s * 1.16 - u * 3.2); g.fillStyle = '#fff'; round(g, u * 3.6, u * 6.6, s - u * 7.2, u * 5.6, u * 0.8); g.fill(); g.beginPath(); g.moveTo(s - u * 4, u * 8.6); g.lineTo(s - u * 2.4, u * 7.2); g.lineTo(s - u * 2.4, u * 11.6); g.lineTo(s - u * 4, u * 10.2); g.fill(); g.fillStyle = '#c8291b'; g.beginPath(); g.arc(s / 2 - u * 0.3, u * 9.4, u * 1.7, 0, TAU); g.fill(); g.restore();
      text(g, 'Camera Shooter', W - u * 6.5, H - u * 6, u * 3.2, { weight: 800, align: 'right', shade: u });
    }],
    /* Only on a holiday. */
    ['season', '', (g, W, H, u, q) => {
      const own = ((CS.FEAST_LOOK || {})[CS.season] || {}).bulbs || [], bulbs = own.length ? own : CS.season === 'holi' ? CS.POWDER : ['#ff7aa8', '#ffd84a', '#5cc0ff', '#8fdc6a'], n = Math.max(3, Math.round(W / (u * 34))), step = W / n; g.lineWidth = u * 0.5; g.strokeStyle = '#1d2a22';
      for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(i * step, u * 2); g.quadraticCurveTo((i + 0.5) * step, u * 15, (i + 1) * step, u * 2); g.stroke(); for (let j = 0; j < 7; j++) { const k = (j + 0.5) / 7, x = (i + k) * step, y = u * 2 + 2 * k * (1 - k) * u * 13 + u * 1.4, c = bulbs[(i * 7 + j) % bulbs.length]; g.save(); g.shadowColor = c; g.shadowBlur = u * 4; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, u * 1.15, u * 1.6, 0, 0, TAU); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - u * 0.35, y - u * 0.5, u * 0.35, 0, TAU); g.fill(); } }
      const v = g.createLinearGradient(0, H * 0.7, 0, H); v.addColorStop(0, 'rgba(10,8,20,0)'); v.addColorStop(1, 'rgba(10,8,20,.7)'); g.fillStyle = v; g.fillRect(0, H * 0.7, W, H * 0.3);
      g.save(); g.shadowColor = bulbs[0]; g.shadowBlur = u * 5; text(g, CS.photoHello(), W / 2, H - u * 13, u * 10, { weight: 900, align: 'center', most: W - u * 10 }); g.restore(); text(g, ['Camera Shooter', q.name].filter(Boolean).join(', '), W / 2, H - u * 5, u * 3.6, { align: 'center', shade: u, most: W - u * 10 });
    }],
  ];
  CS.photoHello = () => (CS.season === 'newyear' ? `Happy New Year ${CS.yearNow()}!` : CS.season ? CS.FEASTS[CS.season].hello : '');
  const frames = () => FRAMES.filter(([id]) => id !== 'season' || CS.season).map(([id, name, draw]) => [id, id === 'season' ? (CS.season === 'newyear' ? 'New Year' : CS.FEASTS[CS.season].name) : name, draw]);
  CS.drawFrame = (g, W, H, id, q) => { const f = frames().find((x) => x[0] === id) || FRAMES[0]; g.save(); f[2](g, W, H, Math.min(W, H) / 100, q); g.restore(); };
  CS.PHOTO = { SHAPES, LOOKS, FRAMES };

  /* ================= standing still ================= */

  /* Everything on the tape up to now, as a clip that can be looked at. Null when there is nothing on it. */
  CS.Tape.prototype.now = function () {
    if (this.closed) return null;
    const last = this.frames[this.frames.length - 1];
    if (!last || last.at < this.clock - 0.01) this.snap();
    const from = Math.max(this.frames[0].at, this.fence), frames = this.frames.filter((f) => f.at >= from - 1e-6), use = frames.length ? frames : this.frames.slice(-1);
    return { from: use[0].at, to: use[use.length - 1].at, at: use[use.length - 1].at, first: use[0].at, score: 0, line: '', mood: this.mood, lifts: this.lifts, frames: use, marks: this.marks.filter((m) => m.at >= use[0].at) };
  };
  /* Straight to a moment, forwards or backwards. */
  CS.Reel.prototype.jump = function (t) {
    const { clip } = this;
    this.t = clamp(t, clip.from, clip.to); this.n = -1; this.m = 0;
    while (this.m < clip.marks.length && clip.marks[this.m].at <= this.t) this.m++;
    for (const [, q] of this.ghosts) delete q.fell;
    this.set();
  };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* While you play: only alone, because friends do not stand still, and what you see from above would be cheating. */
    get canPhoto() {
      if (!this.view || this.view.world.real || this.vault) return false;
      return this.overlay === 'over' ? Boolean(this.clip) : Boolean(this.tape && !this.tape.closed && !this.net.mode);
    },
    /* The same for the whole of this game, for the little camera on the screen. */
    get canSnap() { return Boolean(this.tape && !this.net.mode); },
    /* The key on a computer, or the little camera on the screen: straight in from the game, and straight back into it. */
    snap() {
      if (this.photo) { this.photoBack(); return; }
      const free = this.playing;
      if (free && !this.canPhoto) { this.hud.tip(this.net.mode ? 'Your friends keep playing, so take your photo when the game is over' : this.view.world.real ? 'Not while you look into your own room' : this.vault ? 'Not in the secret room' : this.opt.testing ? 'Not while you try out a map' : 'Not on the practice range', 3); return; }
      this.photoOn();
      if (this.photo && free) this.photo.from = null;
    },
    /* Whether that key means a photo here: on the page you see when you stop, on the last one, and to leave again. */
    snapHere(e) {
      if (!$('card').hidden || (e.target.closest && e.target.closest('input:not([type=range]), textarea, select'))) return false;
      if (this.photo) return !this.photo.shot && !/^(Key[WASDQE]|Arrow|Space|Enter)/.test(e.code);
      return this.canPhoto && this.overlay === this.menu.at && (this.overlay === 'pause' || this.overlay === 'over');
    },
    photoOn() {
      if (this.photo || this.reel || !this.canPhoto) return;
      const from = this.overlay, { view, game } = this, clip = from === 'over' ? this.clip : this.tape.now();
      if (!clip) return;
      this.cover('photo');
      const reel = new CS.Reel(clip, game), keep = {};
      for (const k of ['zoom', 'rush', 'stage', 'watchK', 'fall', 'watchId', 't', 'dip', 'dipV', 'sled', 'still']) keep[k] = view[k];
      const p = (this.photo = { reel, view, clip, from, keep, mood: view.world.mood, t: from === 'over' ? Math.min(clip.to, clip.at + 0.07) : clip.at, act: '', tau: 0, hide: false, fingers: new Map(), dirty: true, shape: innerWidth > innerHeight ? 'wide' : 'tall', look: '', frame: '', ...(this.photoLast || {}), yaw: 0, tip: 0.12, far: 4, at: [0, 1.2, 0], keys: new Set(), spin: 0 });
      if (!frames().some(([id]) => id === p.frame)) p.frame = '';
      if (p.wasTall !== innerHeight > innerWidth) p.shape = innerWidth > innerHeight ? 'wide' : 'tall';
      p.wasTall = innerHeight > innerWidth;
      view.sweep(); view.empty();
      view.still = true; view.zoom = 1; view.rush = view.stage = view.watchK = view.fall = 0;
      view.game = view.staged = reel.game;
      if (clip.mood && clip.mood !== view.world.mood) view.world.setMood(clip.mood, true);
      this.hud.tips = []; $('pain').style.opacity = 0;
      document.body.classList.add('replaying', 'posing');
      $('photo').hidden = false;
      /* The one you beat is still standing a moment before. */
      if (from === 'over') { reel.jump(Math.max(clip.from, clip.at - 0.12)); const foe = this.photoNear(); p.last = foe && { x: foe.x, y: foe.y, z: foe.z }; }
      this.photoSettle(p.t);
      this.photoAim();
      this.menu.photoPage();
      this.sound.play('swish', { vol: 0.4, rate: 0.7 });
    },
    /* A little before that moment and on from there, so that shots and explosions are in the picture. */
    photoSettle(t) {
      const { photo: p, view, sound } = this, { reel } = p;
      view.sweep(); view.fx.update(30, view.eye);
      if (view.fx.show && view.fx.show.update) view.fx.show.update(30, 0);
      reel.jump(Math.max(p.clip.from, t - LEAD));
      this.photoBarrels(reel.t);
      sound.hush = true;
      try {
        for (let n = 0; reel.t < t - 1e-4 && n < 60; n++) {
          const dt = Math.min(0.045, t - reel.t);
          for (const { type, d } of reel.step(dt)) if (type === 'mine') view.shotAgain(d); else if (view['on_' + type]) view['on_' + type](d);
          view.update(dt, null, {});
        }
      } finally { sound.hush = false; }
      view.fx.shake = 0;
      p.t = t; p.settle = 0; p.dirty = true;
    },
    /* Barrels that blow up later on are still there. */
    photoBarrels(t) {
      const { game, view, photo: p } = this;
      for (const s of game.solids) if (s.blast) { const m = p.clip.marks.find((q) => q.type === 'barrel' && q.d.solid === s); view.world.barrel(s.prop, m ? m.at > t : !s.gone); }
    },
    photoNear() { const { you, game } = this.photo.reel, far = (f) => Math.hypot(f.x - you.x, f.z - you.z), foe = game.foes.filter((f) => f.y > -0.5).sort((a, b) => far(a) - far(b))[0] || this.photo.last; return foe && far(foe) < 8 && far(foe) > 0.6 ? foe : null; },
    /* A good place to begin: you and whoever is nearest, seen from the side. */
    photoAim() {
      const { photo: p, view } = this, { you, game } = p.reel, near = this.photoNear();
      p.home = [you.x, you.y || 0, you.z]; p.mine = false;
      const box = (p.box = this.photoBox()), lens = 2 * Math.tan((view.fovBase * Math.PI) / 360) / innerHeight, fit = (wide, high) => clamp(Math.max(wide / (lens * box.w), high / (lens * box.h)), 2.2, 9);
      if (near) { p.at = [(you.x * 1.3 + near.x * 0.7) / 2, (you.y || 0) + 1.15, (you.z * 1.3 + near.z * 0.7) / 2]; p.yaw = Math.atan2(near.x - you.x, near.z - you.z) - 1.25; p.far = fit(Math.hypot(near.x - you.x, near.z - you.z) + 2, 2.8); } else { p.at = [you.x, (you.y || 0) + 1.2, you.z]; p.yaw = you.yaw + Math.PI + 0.55; p.far = fit(2, 2.6); }
      p.tip = 0.12;
      /* Something in the way? Then from another side. */
      const free = (eye, f) => { const d = [f.x - eye[0], (f.y || 0) + 1.2 - eye[1], f.z - eye[2]], l = Math.hypot(...d) || 1, hit = game.roomFor(eye, d.map((v) => v / l), l - 0.3); return hit && hit.solid ? 0 : 1; };
      const good = () => { const r = this.photoRoom(), c = Math.cos(p.tip), eye = [p.at[0] + Math.sin(p.yaw) * c * r, p.at[1] + Math.sin(p.tip) * r, p.at[2] + Math.cos(p.yaw) * c * r]; return Math.min(1, r / p.far) + free(eye, you) + (near ? free(eye, near) : 0); };
      const all = near ? 3 : 2, from = p.yaw; let best = good(), yaw = from;
      for (let i = 1; i < 14 && best < all - 0.05; i++) { p.yaw = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42; const v = good(); if (v > best + 0.05) { best = v; yaw = p.yaw; } }
      p.yaw = yaw;
      p.dirty = true;
    },
    /* How far the camera can go back from what it looks at. */
    photoRoom() {
      const { photo: p } = this, c = Math.cos(p.tip), u = [Math.sin(p.yaw) * c, Math.sin(p.tip), Math.cos(p.yaw) * c], wall = p.reel.game.roomFor(p.at, u, p.far + 0.3), half = this.game.half && !this.game.fold ? this.game.half + 1.5 : 99;
      let far = wall && wall.solid ? Math.max(0.3, wall.t - 0.25) : p.far;
      if (u[1] < 0) far = Math.min(far, Math.max(0.3, (p.at[1] - 0.18) / -u[1]));
      for (const i of [0, 2]) if (Math.abs(p.at[i] + u[i] * far) > half && Math.abs(u[i]) > 1e-3) far = clamp((Math.sign(u[i]) * half - p.at[i]) / u[i], 0.3, far);
      return far;
    },
    /* dx, dy: along the picture, in metres. */
    photoMove(dx, dy, dz = 0) {
      const { photo: p } = this, s = Math.sin(p.yaw), c = Math.cos(p.yaw), half = this.game.half || 60, w = [p.at[0] + c * dx + s * dz, p.at[1] + dy, p.at[2] - s * dx + c * dz], off = [w[0] - p.home[0], w[2] - p.home[2]], l = Math.hypot(...off), k = l > 16 ? 16 / l : 1;
      p.at = [clamp(p.home[0] + off[0] * k, -half, half), clamp(w[1], 0.25, 9), clamp(p.home[2] + off[1] * k, -half, half)]; p.dirty = true;
    },
    photoTurn(dx, dy) { const { photo: p } = this; p.yaw = wrap(p.yaw - dx); p.tip = clamp(p.tip + dy, -0.6, 1.45); p.dirty = true; },
    photoZoom(k) { const { photo: p } = this; p.far = clamp(p.far * k, 0.8, 16); p.dirty = true; },
    /* The part of the screen that will be in the picture. */
    photoBox() {
      const { photo: p } = this, r = $('photostage').getBoundingClientRect(), a = SHAPES.find(([id]) => id === p.shape)[2], w = Math.min(r.width - 12, (r.height - 12) * a);
      return { w, h: w / a, x: r.left + (r.width - w) / 2, y: r.top + (r.height - w / a) / 2 };
    },
    photoStep(dt) {
      const { photo: p, view } = this, { reel } = p, K = (...k) => (k.some((q) => p.keys.has(q)) ? 1 : 0);
      if (p.shot) return;
      const go = 3.4 * dt, x = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), z = K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp'), y = K('KeyE') - K('KeyQ'); if (x || y || z) this.photoMove(x * go, y * go * 0.7, z * go);
      if (p.settle && performance.now() > p.settle) this.photoSettle(p.t);
      if (p.act && p.act !== 'hide') { p.tau += dt; if (p.tau > CS.actTime(p.act) - 0.05) p.tau = 0; p.dirty = true; }
      if (!p.dirty) return;
      p.dirty = false;
      this.photoDraw();
    },
    photoDraw(cut) {
      const { photo: p, view } = this, { reel } = p, { you, game } = reel, { camera } = view, w = innerWidth, h = innerHeight, box = p.box || (p.box = this.photoBox());
      if (p.act) { game.players = game.players.filter((q) => q !== you); if (p.act !== 'hide') { game.players.unshift(you); you.act = { id: p.act, at: game.time - p.tau }; you.yaw = p.facing; you.speed = 0; you.skid = 0; you.low = 0; } } else if (!game.players.includes(you)) { game.players.unshift(you); }
      const far = this.photoRoom(), c = Math.cos(p.tip); view.eye.set(p.at[0] + Math.sin(p.yaw) * c * far, p.at[1] + Math.sin(p.tip) * far, p.at[2] + Math.cos(p.yaw) * c * far);
      camera.position.copy(view.eye); camera.rotation.set(-p.tip, p.yaw, 0);
      const ox = w / 2 - box.x - box.w / 2, oy = h / 2 - box.y - box.h / 2;
      if (cut) camera.setViewOffset(w, h, ox + box.x, oy + box.y, box.w, box.h); else camera.setViewOffset(w, h, ox, oy, w, h);
      this.sound.ear = { x: view.eye.x, z: view.eye.z, yaw: p.yaw };
      this.sound.hush = true; try { view.update(0, null, {}); } finally { this.sound.hush = false; }
      view.render(false);
    },
    /* The slider: at once where everybody was, and a moment later the smoke and the sparks as well. */
    photoTime(t) {
      const { photo: p } = this, { reel, view } = p;
      p.t = clamp(t, p.clip.from, p.clip.to);
      view.sweep(); view.fx.update(30, view.eye); reel.jump(p.t); this.photoBarrels(p.t);
      p.settle = performance.now() + 140; p.dirty = true;
    },
    photoPose(id) { const { photo: p } = this; p.act = id; p.tau = 0; p.facing = p.yaw; if (!id) p.reel.jump(p.t); if (!id || id === 'hide') p.reel.you.act = null; p.dirty = true; },
    /* Click. */
    async photoShoot() {
      const { photo: p, view, renderer: r } = this;
      if (!p || p.shot) return;
      p.shot = true;
      if (p.settle) this.photoSettle(p.t);
      this.sound.play('shutter', { vol: 1 });
      const long = Math.min(this.level === 'tiny' ? 1280 : LONG, r.capabilities.maxTextureSize), { box } = p, k = long / Math.max(box.w, box.h), W = Math.round(box.w * k), H = Math.round(box.h * k), paper = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = paper.getContext('2d', { alpha: false, willReadFrequently: true });
      r.setPixelRatio(1); r.setSize(W, H, false);
      try {
        this.photoDraw(true);
        g.drawImage(r.domElement, 0, 0, W, H);
      } finally { view.camera.clearViewOffset(); this.fit(); p.dirty = true; }
      const steps = LOOKS.find(([id]) => id === p.look)[2];
      if (steps.length) { const d = g.getImageData(0, 0, W, H); CS.tintPixels(d.data, steps); g.putImageData(d, 0, 0); }
      CS.drawFrame(g, W, H, p.frame, this.photoFacts);
      $('photoflash').classList.remove('on'); void $('photoflash').offsetWidth; $('photoflash').classList.add('on');
      const blob = await new Promise((done) => paper.toBlob(done, 'image/jpeg', 0.92));
      if (this.photo !== p) return;
      if (!blob) { p.shot = false; this.menu.toast('The photo did not work. Try again.'); return; }
      this.tally('photos'); this.missions(); this.save();
      this.menu.shotPage(new File([blob], 'camera-shooter-photo.jpg', { type: 'image/jpeg' }));
    },
    /* From the finished picture back to the camera. */
    photoMore() { const { photo: p } = this; if (!p) return; p.shot = false; p.dirty = true; this.overlay = 'photo'; this.menu.at = 'photo'; document.body.classList.add('replaying', 'posing'); $('photo').hidden = false; this.menu.photoFit(); },
    get photoFacts() { return { name: this.account.key ? this.name : '', place: CS.MAPS[this.game.world].name, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), site: String(this.link() || CS.CONFIG.site || '').replace(/^https?:\/\/|\/$/g, '') }; },
    get photoWords() { const at = this.game ? CS.MAPS[this.game.world].name : ''; return `My photo from Camera Shooter${at ? ` (${at})` : ''}. Play it for free: ${this.link() || CS.CONFIG.site}`; },
    /* Everything back to how it was. */
    photoOff() {
      const { photo: p, game } = this;
      if (!p) return;
      this.photo = null;
      this.photoLast = { shape: p.shape, look: p.look, frame: p.frame, wasTall: p.wasTall };
      document.body.classList.remove('replaying', 'posing');
      $('photo').hidden = true; $('gl').style.filter = '';
      const { view, reel } = p;
      if (this.view !== view) return;
      view.camera.clearViewOffset();
      if (view.game !== reel.game) return;
      view.sweep(); view.empty(); view.fx.update(30, view.eye);
      view.game = view.staged = reel.real;
      Object.assign(view, p.keep);
      if (game !== reel.real) return;
      for (const s of game.solids) if (s.blast) view.world.barrel(s.prop, !s.gone);
      if (p.mood && p.mood !== view.world.mood) view.world.setMood(p.mood, true);
      this.dirty = true;
    },
    /* Back to where you came from. */
    photoBack() { const { photo: p } = this; if (!p) return; const to = p.from; this.photoOff(); if (!to) { this.menu.at = 'pause'; this.resume(); return; } this.cover(to); this.menu.show(to); this.dirty = true; },
  });

  /* ================= buttons and fingers ================= */

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    photoStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn(); }), next = (list, id, by = 1) => list[(list.findIndex((q) => q[0] === id) + by + list.length) % list.length][0];
      const turn = (id, key, list) => tap(id, () => { const p = app.photo; p[key] = next(list(), p[key]); this.photoFit(); if (key === 'shape' && !p.mine) app.photoAim(); });
      tap('topause', () => app.photoOn()); tap('toover', () => app.photoOn());
      $('photoside').addEventListener('pointerdown', () => $('photohint').classList.add('gone'));
      tap('photoback', () => app.photoBack()); tap('photogo', () => app.photoShoot());
      turn('photoframe', 'frame', frames); turn('photolook', 'look', () => LOOKS); turn('photoshape', 'shape', () => SHAPES);
      tap('photopose', () => { app.photoPose(next(this.poses(), app.photo.act)); this.photoFit(); });
      $('phototime').addEventListener('input', () => { app.photoTime(+$('phototime').value); this.photoClock(); });
      /* One finger turns, two fingers move and zoom. With a mouse: drag, scroll, and the right button moves. */
      const stage = $('photostage'), F = () => app.photo.fingers, spread = () => { const [a, b] = [...F().values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
      stage.addEventListener('pointerdown', (e) => { if (!app.photo) return; app.sound.wake(); F().set(e.pointerId, { x: e.clientX, y: e.clientY, move: e.button === 2 || e.shiftKey }); try { stage.setPointerCapture(e.pointerId); } catch (q) { /* it left already */ } if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); $('photohint').classList.add('gone'); });
      stage.addEventListener('pointermove', (e) => {
        const f = app.photo && F().get(e.pointerId); if (!f) return;
        const p = app.photo, size = Math.max(280, Math.min(innerWidth, innerHeight));
        p.mine = true;
        if (F().size === 1) { const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (f.move) app.photoMove((-dx / size) * p.far * 1.3, (dy / size) * p.far * 1.3); else app.photoTurn((dx / size) * 2.6, (dy / size) * 2.2); return; }
        const was = spread(); f.x = e.clientX; f.y = e.clientY; const now = spread();
        app.photoZoom(was.d / now.d); app.photoMove((-(now.x - was.x) / size) * p.far * 1.3, ((now.y - was.y) / size) * p.far * 1.3);
      });
      const up = (e) => { if (app.photo) F().delete(e.pointerId); };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('contextmenu', (e) => e.preventDefault());
      stage.addEventListener('wheel', (e) => { if (!app.photo) return; app.photo.mine = true; app.photoZoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0021)); e.preventDefault(); }, { passive: false });
      addEventListener('keydown', (e) => {
        const p = app.photo; if (!p || p.shot || e.ctrlKey || e.metaKey || e.altKey) return;
        if (/^(Key[WASDQE]|Arrow)/.test(e.code) && e.target.type !== 'range') { p.keys.add(e.code); p.mine = true; $('photohint').classList.add('gone'); e.preventDefault(); } else if ((e.code === 'Space' || e.code === 'Enter') && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); if (!e.repeat) app.photoShoot(); }
      });
      addEventListener('keyup', (e) => { if (app.photo) app.photo.keys.delete(e.code); });
      addEventListener('blur', () => { if (app.photo) { app.photo.keys.clear(); app.photo.fingers.clear(); } });
      addEventListener('resize', () => { if (app.photo && !app.photo.shot) this.photoFit(); });
      /* The finished picture. */
      tap('shotmore', () => app.photoMore()); tap('shotback', () => app.photoMore());
      this.giver({ save: 'shotsave', send: 'shotsend', note: 'shotnote', out: 'shotout', name: 'Download photo', file: () => this.shotFile, words: () => app.photoWords });
      tap('shotcopy', async () => { $('shotnote').textContent = (await CS.device.copy(app.photoWords)) ? 'Copied. Paste it under the picture.' : 'That did not work.'; });
    },
    /* As you stood there, not in the picture at all, or an emote: your own, and for a photo the plain ones as well. */
    poses() { const own = CS.owned(this.app.set); return [['', 'As it was'], ['hide', 'Without you'], ...CS.EMOTES.filter((e) => { if (e.duo || e.half) return false; const g = CS.GOODS.find((q) => q.emote === e.id); return !g || e.tier === 'common' || own.includes(g.id); }).map((e) => [e.id, e.name])]; },
    photoPage() {
      const { photo: p } = this.app, s = $('phototime'), long = p.clip.to - p.clip.from;
      this.at = 'photo';
      Object.assign(s, { min: p.clip.from, max: p.clip.to, step: 0.05, value: p.t, disabled: long < 0.2 });
      $('photohint').textContent = this.app.input.isTouch ? 'One finger turns the camera. Two fingers move it and zoom.' : 'Drag to turn, scroll to zoom, W A S D to move, E and Q to go up and down. Space takes the photo, Esc goes back.';
      $('photohint').classList.remove('gone');
      clearTimeout(this.hintGone); this.hintGone = setTimeout(() => $('photohint').classList.add('gone'), this.app.input.isTouch ? 6000 : 10000);
      this.photoClock(); this.photoFit();
      $('photogo').focus({ preventScroll: true });
    },
    photoClock() { const { photo: p } = this.app, ago = p.clip.to - +$('phototime').value; $('photoago').textContent = ago < 0.06 ? 'Now' : `${ago.toFixed(1)} s earlier`; $('phototime').setAttribute('aria-valuetext', $('photoago').textContent); $('phototime').style.setProperty('--at', `${clamp(1 - ago / Math.max(0.01, p.clip.to - p.clip.from), 0, 1) * 100}%`); },
    /* The buttons say what is chosen, and the frame lies over the part that will be in the picture. */
    photoFit() {
      const { app } = this, { photo: p } = app, say = (id, words) => { $(id).lastElementChild.textContent = words; }, name = (list, id) => (list.find((q) => q[0] === id) || list[0])[1];
      say('photoframe', name(frames(), p.frame)); say('photolook', name(LOOKS, p.look)); say('photoshape', name(SHAPES, p.shape)); say('photopose', name(this.poses(), p.act));
      $('gl').style.filter = cssOf(LOOKS.find(([id]) => id === p.look)[2]);
      const b = (p.box = app.photoBox()), c = $('photocut'), k = Math.min(devicePixelRatio || 1, 2);
      Object.assign(c.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
      c.width = Math.max(1, Math.round(b.w * k)); c.height = Math.max(1, Math.round(b.h * k));
      CS.drawFrame(c.getContext('2d'), c.width, c.height, p.frame, app.photoFacts);
      p.dirty = true;
    },
    async shotPage(file) {
      const { app } = this, img = $('shotview');
      this.shotFile = file;
      if (img.src) URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(file);
      const ways = await CS.device.ways(file);
      if (!app.photo) return;
      this.giveNew('shotsave', file, ways);
      document.body.classList.remove('replaying', 'posing'); $('photo').hidden = true;
      this.show('shot');
    },
  });
})();
