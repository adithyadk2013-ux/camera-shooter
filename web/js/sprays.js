/* Camera Shooter - stickers that you spray on walls, new in version 4.5. Point at a wall, the floor or anything else that stands
   still, press the key, and your sticker is on it for everybody, until the match is over. Everybody has the one that says GG,
   the others are in the shop. They are fixed pictures, never words of your own.
   A sticker is cut out of the real surface behind it, so it goes round corners and never hangs in the air.
   Only for show: it changes nothing in the game.                                                                            */
(function () {
  const CS = window.CS, T = window.THREE, { sin, cos, abs, min, max, hypot, random, PI, round } = Math, { clamp } = CS, TAU = PI * 2, rand = (a, b) => a + random() * (b - a);
  /* size: in metres. far: how far your arm reaches. each, all: how many stay at most, of one player and together.
     wait: seconds between two. whole, part: how much of it has to land on something, for a big one and a small one. */
  CS.SPRAY = { size: 1.15, far: 4.2, each: 4, all: 28, wait: 1.1, whole: 0.84, part: 0.62, free: 'a-gg' };
  const S = CS.SPRAY;
  /* The one you have chosen, or GG. */
  CS.sprayOf = (id) => (CS.SPRAY_LIST.includes(id) ? id : S.free);

  /* ================= the pictures =================
     Each is drawn in a square from -100 to 100 and then gets a white edge, like a real sticker. */
  const INK = '#14161b';
  const ART = {
    'a-gg': (d) => { const q = d.fade('#ffe14a', '#ff8a1f', -52, 58); d.word('GG', 0, 6, 118, q, 15, -0.09); d.line([[-78, 66], [-20, 58], [80, 52]], '#ff3b6b', 9); d.star(74, -62, 17, '#ffffff', 0.3); d.star(-82, -50, 11, '#ffffff', 0); },
    'a-smile': (d) => { d.disc(0, 0, 82, d.glowing('#fff07a', '#ffbf1f')); d.egg(-28, -22, 11, 19, 0, INK); d.egg(28, -22, 11, 19, 0, INK); d.dot(-24, -29, 5, '#fff'); d.dot(32, -29, 5, '#fff'); d.shape((g) => { g.moveTo(-50, 14); g.quadraticCurveTo(0, 30, 50, 14); g.quadraticCurveTo(44, 62, 0, 62); g.quadraticCurveTo(-44, 62, -50, 14); }, '#7a1420', 8); d.shape((g) => { g.ellipse(2, 52, 22, 11, 0, PI, 0); }, '#ff6a78', 0); d.dot(-58, 10, 10, 'rgba(255,120,80,.55)'); d.dot(58, 10, 10, 'rgba(255,120,80,.55)'); },
    'a-star': (d) => { d.star(0, 4, 90, d.fade('#fff3a0', '#ffae12', -80, 80), 0, 0.5, 10); d.star(0, 3, 46, 'rgba(255,255,255,.5)', 0, 0.5, 0); d.egg(-15, -4, 6, 11, 0, INK); d.egg(15, -4, 6, 11, 0, INK); d.line([[-15, 20], [0, 30], [15, 20]], INK, 6); },
    'a-arrow': (d) => { d.shape((g) => { for (const [x, y] of [[-88, -26], [4, -30], [0, -72], [90, 2], [6, 74], [6, 30], [-84, 32], [-62, 2]]) g.lineTo(x, y); g.closePath(); }, d.fade('#6ff7ff', '#157dff', -70, 70), 11); d.line([[-50, -8], [18, -11], [18, -34]], 'rgba(255,255,255,.75)', 8); },
    'a-heart': (d) => { const h = (k) => (g) => { g.moveTo(0, 74 * k); g.bezierCurveTo(-96 * k, 8 * k, -84 * k, -72 * k, -42 * k, -70 * k); g.bezierCurveTo(-18 * k, -70 * k, -4 * k, -52 * k, 0, -36 * k); g.bezierCurveTo(4 * k, -52 * k, 18 * k, -70 * k, 42 * k, -70 * k); g.bezierCurveTo(84 * k, -72 * k, 96 * k, 8 * k, 0, 74 * k); }; d.shape(h(1.08), d.fade('#ff6b8d', '#e3123f', -70, 70), 11); d.egg(-42, -36, 17, 10, -0.7, 'rgba(255,255,255,.85)'); d.dot(-58, -14, 5, 'rgba(255,255,255,.8)'); },
    'a-skull': (d) => { d.shape((g) => { g.moveTo(-34, 78); g.lineTo(-36, 46); g.bezierCurveTo(-92, 30, -92, -82, 0, -84); g.bezierCurveTo(92, -82, 92, 30, 36, 46); g.lineTo(34, 78); g.closePath(); }, d.fade('#ffffff', '#c9d6d2', -80, 80), 11); d.egg(-32, -8, 20, 24, 0.15, INK); d.egg(32, -8, 20, 24, -0.15, INK); d.dot(-30, -6, 7, '#7dff3a'); d.dot(30, -6, 7, '#7dff3a'); d.shape((g) => { g.moveTo(0, 16); g.lineTo(-9, 34); g.lineTo(9, 34); g.closePath(); }, INK, 0); for (const x of [-17, 0, 17]) d.line([[x, 54], [x, 76]], INK, 6); d.line([[20, -78], [30, -58], [20, -48]], INK, 4); },
    'a-cat': (d) => { const c = d.fade('#ffb45a', '#f07a1c', -70, 70); for (const s of [1, -1]) { d.shape((g) => { g.moveTo(s * 22, -50); g.lineTo(s * 76, -88); g.lineTo(s * 78, -14); g.closePath(); }, c, 10); d.shape((g) => { g.moveTo(s * 42, -54); g.lineTo(s * 66, -70); g.lineTo(s * 67, -34); g.closePath(); }, '#ffb3b8', 0); } d.egg(0, 8, 84, 68, 0, c, 10); for (const s of [1, -1]) { d.egg(s * 34, -4, 17, 20, 0, '#d8ff6a', 5); d.egg(s * 34, -3, 5, 17, 0, INK); for (const y of [24, 36]) d.line([[s * 40, y], [s * 92, y + (y - 30) * 1.6]], INK, 4); d.line([[s * 2, 32], [s * 12, 42], [s * 24, 36]], INK, 5); } d.shape((g) => { g.moveTo(-9, 20); g.lineTo(9, 20); g.lineTo(0, 31); g.closePath(); }, '#ff5a78', 4); for (const x of [-16, 0, 16]) d.line([[x, -56], [x * 0.8, -36]], '#b9500c', 7); },
    'a-crown': (d) => { d.shape((g) => { for (const [x, y] of [[-80, 56], [-90, -42], [-44, -4], [0, -76], [44, -4], [90, -42], [80, 56]]) g.lineTo(x, y); g.closePath(); }, d.fade('#fff08a', '#f0a30c', -76, 60), 11); d.shape((g) => { g.rect(-80, 34, 160, 26); }, '#d98a06', 8); for (const [x, y, c] of [[-90, -46, '#ff3b5c'], [0, -80, '#3aa8ff'], [90, -46, '#ff3b5c']]) d.disc(x * 0.97, y, 12, c, 7); for (const [x, c] of [[-50, '#37d67a'], [0, '#ff3b5c'], [50, '#37d67a']]) d.shape((g) => { g.moveTo(x, 36); g.lineTo(x + 11, 47); g.lineTo(x, 58); g.lineTo(x - 11, 47); g.closePath(); }, c, 4); d.line([[-62, 18], [-66, -14]], 'rgba(255,255,255,.8)', 7); },
    'a-boom': (d) => { const burst = (a, b, n, k) => (g) => { for (let i = 0; i < n * 2; i++) { const w = (i * PI) / n + 0.1, r = (i % 2 ? b : a) * (1 + 0.13 * sin(i * 2.7)) * k; g.lineTo(sin(w) * r * 1.06, -cos(w) * r * 0.9); } g.closePath(); }; d.shape(burst(98, 64, 12, 0.96), '#ff3b1f', 10); d.shape(burst(92, 58, 12, 0.76), d.glowing('#fff3a0', '#ffb31f'), 0); d.word('BOOM!', 0, 4, 46, '#ffffff', 11, -0.13); },
    'a-flame': (d) => { const f = (k, y) => (g) => { g.moveTo(0, 82 * k + y); g.bezierCurveTo(-66 * k, 80 * k + y, -74 * k, 18 * k + y, -38 * k, -14 * k + y); g.bezierCurveTo(-34 * k, 4 * k + y, -24 * k, 8 * k + y, -18 * k, 4 * k + y); g.bezierCurveTo(-28 * k, -36 * k + y, -6 * k, -70 * k + y, 18 * k, -90 * k + y); g.bezierCurveTo(12 * k, -54 * k + y, 34 * k, -44 * k + y, 48 * k, -14 * k + y); g.bezierCurveTo(56 * k, -22 * k + y, 56 * k, -32 * k + y, 54 * k, -42 * k + y); g.bezierCurveTo(88 * k, 8 * k + y, 70 * k, 80 * k + y, 0, 82 * k + y); }; d.shape(f(1, 0), d.fade('#ff9a1f', '#f02a10', -60, 80), 11); d.shape(f(0.64, 30), '#ffc22e', 0); d.shape(f(0.34, 52), '#fff7c2', 0); },
    'a-ghost': (d) => { d.shape((g) => { g.moveTo(-64, 76); g.lineTo(-62, -14); g.bezierCurveTo(-58, -104, 58, -104, 62, -14); g.lineTo(64, 76); g.lineTo(42, 58); g.lineTo(22, 80); g.lineTo(0, 60); g.lineTo(-22, 80); g.lineTo(-42, 58); g.closePath(); }, d.fade('#ffffff', '#b9c8ff', -80, 80), 11); d.egg(-22, -24, 12, 17, 0, INK); d.egg(22, -24, 12, 17, 0, INK); d.dot(-18, -30, 4.5, '#fff'); d.dot(26, -30, 4.5, '#fff'); d.egg(0, 14, 11, 15, 0, INK); d.egg(0, 21, 7, 7, 0, '#ff6a8a'); d.dot(-42, -2, 9, 'rgba(255,120,170,.6)'); d.dot(42, -2, 9, 'rgba(255,120,170,.6)'); },
    'a-alien': (d) => { for (const s of [1, -1]) { d.line([[s * 20, -58], [s * 44, -86]], INK, 15); d.line([[s * 20, -58], [s * 44, -86]], '#5fdc3a', 6); d.disc(s * 46, -88, 10, '#ffe14a', 6); } d.shape((g) => { g.moveTo(0, 84); g.bezierCurveTo(-36, 70, -88, 18, -76, -26); g.bezierCurveTo(-64, -76, 64, -76, 76, -26); g.bezierCurveTo(88, 18, 36, 70, 0, 84); }, d.glowing('#b6ff6a', '#3fbf2f'), 11); for (const s of [1, -1]) { d.egg(s * 34, -2, 17, 30, s * 0.55, INK); d.egg(s * 27, -14, 6, 10, s * 0.55, '#ffffff'); } d.line([[-15, 50], [0, 57], [15, 50]], INK, 6); },
    'a-dragon': (d) => {
      const c = d.fade('#45e08a', '#0b8f5b', -80, 80);
      d.shape((g) => { g.moveTo(6, -62); g.bezierCurveTo(24, -96, 58, -92, 88, -76); g.bezierCurveTo(66, -72, 60, -58, 54, -44); g.closePath(); }, '#ffe9b0', 9); d.shape((g) => { g.moveTo(-18, -60); g.bezierCurveTo(-10, -92, 8, -98, 30, -94); g.bezierCurveTo(16, -82, 16, -66, 16, -52); g.closePath(); }, '#ffe9b0', 9);
      d.shape((g) => { g.moveTo(-92, 4); g.bezierCurveTo(-72, -30, -48, -32, -28, -58); g.bezierCurveTo(10, -76, 62, -60, 74, -12); g.bezierCurveTo(84, 32, 66, 66, 40, 88); g.lineTo(-4, 84); g.bezierCurveTo(8, 66, 4, 56, -12, 52); g.lineTo(-66, 46); g.lineTo(-58, 30); g.lineTo(-84, 26); g.closePath(); }, c, 11);
      for (const [x, y] of [[62, -44], [78, -10], [74, 26]]) d.shape((g) => { g.moveTo(x - 6, y - 12); g.lineTo(x + 20, y + 4); g.lineTo(x - 8, y + 16); g.closePath(); }, '#ff8a2a', 6);
      d.shape((g) => { g.moveTo(-22, -24); g.quadraticCurveTo(0, -38, 20, -22); g.quadraticCurveTo(0, -10, -22, -24); }, '#ffe83a', 6); d.egg(0, -23, 4, 10, 0, INK); d.line([[-34, -34], [22, -38]], INK, 8); d.dot(-76, 2, 5, INK); for (const x of [-60, -42, -24]) d.shape((g) => { g.moveTo(x - 8, 27); g.lineTo(x + 8, 28); g.lineTo(x, 45); g.closePath(); }, '#ffffff', 4); d.line([[-82, 25], [-20, 28], [14, 14]], INK, 6);
    },
    'a-space': (d) => {
      const { g, r } = d; d.disc(0, 0, 90, d.glowing('#2a1a6a', '#05040f'), 12);
      g.save(); g.beginPath(); g.arc(0, 0, 84, 0, 7); g.clip();
      for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 90; i++) { const k = i / 90, a = arm * 2.094 + k * 5.4, q = 8 + k * 78, x = sin(a) * q, y = cos(a) * q, w = 17 * (1 - k * 0.5), c = [[255, 120, 230], [110, 160, 255], [150, 255, 240]][arm], s = g.createRadialGradient(x, y, 0, x, y, w); s.addColorStop(0, `rgba(${c},.26)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - w, y - w, w * 2, w * 2); }
      for (let i = 0; i < 90; i++) { const a = r() * TAU, q = r() ** 0.6 * 82; d.dot(sin(a) * q, cos(a) * q, 0.7 + r() * 1.9, '#fff'); }
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 34); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.3, 'rgba(255,225,255,.8)'); s.addColorStop(1, 'rgba(255,160,255,0)'); g.fillStyle = s; g.fillRect(-40, -40, 80, 80); g.restore();
      d.line(Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU; return [sin(a) * 90, cos(a) * 90]; }), '#b46aff', 6);
    },
  };
  /* Paint dust around it, in these colours. */
  const DUST = { 'a-gg': '255,150,40', 'a-smile': '255,205,50', 'a-star': '255,196,40', 'a-arrow': '50,160,255', 'a-heart': '255,50,90', 'a-skull': '215,235,225', 'a-cat': '255,140,40', 'a-crown': '255,190,40', 'a-boom': '255,80,30', 'a-flame': '255,110,20', 'a-ghost': '190,205,255', 'a-alien': '110,230,70', 'a-dragon': '40,200,120', 'a-space': '150,90,255' };
  const SIZE = 256;
  const canvas = (w = SIZE) => { const c = document.createElement('canvas'); c.width = c.height = w; return c; };
  const drawn = {};
  CS.sprayArt = (id) => {
    if (drawn[id]) return drawn[id];
    const art = canvas(), g = art.getContext('2d'), r = CS.random(7 + Object.keys(ART).indexOf(id)), FONT = 'Archivo, "Arial Black", sans-serif';
    g.translate(SIZE / 2, SIZE / 2); g.scale(1.06, 1.06); g.lineJoin = g.lineCap = 'round';
    const d = {
      g, r,
      shape(fn, fill, line = 9) { g.beginPath(); fn(g); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } g.fillStyle = fill; g.fill(); },
      egg(x, y, a, b, turn, fill, line = 0) { d.shape((q) => q.ellipse(x, y, a, b, turn, 0, 7), fill, line); },
      disc(x, y, a, fill, line = 11) { d.egg(x, y, a, a, 0, fill, line); }, dot(x, y, a, fill) { d.egg(x, y, a, a, 0, fill); },
      line(list, color, wide) { g.beginPath(); for (const { 0: x, 1: y } of list) g.lineTo(x, y); g.strokeStyle = color; g.lineWidth = wide; g.stroke(); },
      star(x, y, a, fill, turn = 0, b = 0.45, line = 6) { d.shape((q) => { for (let i = 0; i < 10; i++) { const w = (i * PI) / 5 + turn, l = a * (i % 2 ? b : 1); q.lineTo(x + sin(w) * l, y - cos(w) * l); } q.closePath(); }, fill, line); },
      fade(a, b, from, to) { const q = g.createLinearGradient(0, from, 0, to); q.addColorStop(0, a); q.addColorStop(1, b); return q; },
      glowing(a, b) { const q = g.createRadialGradient(-26, -32, 6, 0, 0, 94); q.addColorStop(0, a); q.addColorStop(1, b); return q; },
      word(text, x, y, size, fill, line, turn) { g.save(); g.translate(x, y); g.rotate(turn); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const wide = g.measureText(text).width; if (wide > 168) g.scale(168 / wide, 1); g.strokeStyle = INK; g.lineWidth = line; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); },
    };
    (ART[id] || ART[S.free])(d);
    /* The same shape in white, a little bigger on every side, behind it. */
    const white = canvas(), w = white.getContext('2d'); w.drawImage(art, 0, 0); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#f6f8f6'; w.fillRect(0, 0, SIZE, SIZE);
    const out = canvas(), o = out.getContext('2d'), dust = DUST[id] || DUST[S.free];
    o.translate(SIZE / 2, SIZE / 2);
    for (let i = 0; i < 260; i++) { const a = r() * TAU, l = 74 + r() * 50, x = sin(a) * l, y = cos(a) * l; o.fillStyle = `rgba(${dust},${(0.5 * (1 - (l - 74) / 52)).toFixed(3)})`; o.beginPath(); o.arc(x, y, 0.5 + r() * 1.7, 0, 7); o.fill(); }
    o.translate(-SIZE / 2, -SIZE / 2);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; o.drawImage(white, sin(a) * 6.5, cos(a) * 6.5); }
    o.drawImage(art, 0, 0);
    return (drawn[id] = out);
  };

  /* ================= on the wall ================= */

  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), flat = new T.Vector3(), M = new T.Matrix4(), M2 = new T.Matrix4(), ball = new T.Sphere();
  /* Everything that stands still and can carry paint. */
  const surfaces = (world) => {
    const out = [];
    world.group.updateMatrixWorld();
    world.group.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.visible || !m.geometry || !m.geometry.attributes.position || m === world.sky || m === world.mist || m.userData.spray === false) return;
      if (!(m.material === world.stuff || m === world.ground || (world.ground && m.parent === world.ground) || m.receiveShadow) || (m.material.transparent && m !== world.ground)) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      out.push(m);
    });
    return out;
  };
  const shown = (m) => { for (let q = m; q; q = q.parent) if (!q.visible) return false; return true; };
  const each = (m, fn) => { const { index, attributes: { position: p } } = m.geometry, range = m.geometry.drawRange, n = min(index ? index.count : p.count, range.start + range.count); for (let i = range.start; i + 2 < n; i += 3) fn(index ? index.getX(i) : i, index ? index.getX(i + 1) : i + 1, index ? index.getX(i + 2) : i + 2); };
  /* Where a line really meets something, between near and far. o, d: lists of three. */
  CS.trueSurface = (list, o, d, near, far) => {
    let best = far, hit = null;
    const ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2], mid = (near + far) / 2, half = (far - near) / 2;
    for (const m of list) {
      if (!shown(m)) continue;
      ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
      /* The stretch of the line we care about is a ball as well. */
      if (hypot(ball.center.x - ox - dx * mid, ball.center.y - oy - dy * mid, ball.center.z - oz - dz * mid) > ball.radius + half) continue;
      M2.copy(m.matrixWorld).invert();
      const q = v1.set(ox, oy, oz).applyMatrix4(M2), lx = q.x, ly = q.y, lz = q.z, w = v2.set(dx, dy, dz).transformDirection(M2), k = v3.set(dx, dy, dz).applyMatrix3(new T.Matrix3().setFromMatrix4(M2)).length(), ex = w.x, ey = w.y, ez = w.z, p = m.geometry.attributes.position;
      each(m, (a, b, c) => {
        const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a), ux = p.getX(b) - ax, uy = p.getY(b) - ay, uz = p.getZ(b) - az, vx = p.getX(c) - ax, vy = p.getY(c) - ay, vz = p.getZ(c) - az;
        const px = ey * vz - ez * vy, py = ez * vx - ex * vz, pz = ex * vy - ey * vx, det = ux * px + uy * py + uz * pz;
        if (det < 1e-9) return;
        const sx = lx - ax, sy = ly - ay, sz = lz - az, u = sx * px + sy * py + sz * pz;
        if (u < 0 || u > det) return;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = ex * qx + ey * qy + ez * qz;
        if (v < 0 || u + v > det) return;
        const t = (vx * qx + vy * qy + vz * qz) / det / k;
        if (t < near || t >= best) return;
        best = t; hit = [m, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      });
    }
    if (!hit) return null;
    flat.set(hit[1], hit[2], hit[3]).transformDirection(hit[0].matrixWorld);
    return { t: best, n: [flat.x, flat.y, flat.z] };
  };
  /* Cuts a square out of everything that is there. at, n: the middle and where it faces. up: which way is up on it.
     Returns the shape, and how much of the square landed on something. */
  CS.cutSticker = (list, at, n, up, size, deep = 0.24) => {
    const Z = new T.Vector3(n[0], n[1], n[2]).normalize(), X = new T.Vector3(up[0], up[1], up[2]).cross(Z).normalize(), Y = new T.Vector3().crossVectors(Z, X), h = size / 2;
    const home = new T.Matrix4().makeBasis(X, Y, Z).setPosition(at[0], at[1], at[2]), back = home.clone().invert(), pos = [], uv = [];
    let area = 0;
    const cut = (poly, axis, s) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p = s * a[axis] - h, q = s * b[axis] - h; if (p <= 0) out.push(a); if ((p < 0 && q > 0) || (p > 0 && q < 0)) { const k = p / (p - q); out.push([0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * k)); } } return out; };
    for (const m of list) {
      if (!shown(m)) continue;
      ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
      if (hypot(ball.center.x - at[0], ball.center.y - at[1], ball.center.z - at[2]) > ball.radius + size) continue;
      M.multiplyMatrices(back, m.matrixWorld);
      const e = M.elements, p = m.geometry.attributes.position, put = (i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
      each(m, (ia, ib, ic) => {
        const a = put(ia), b = put(ib), c = put(ic);
        if ((a[0] > h && b[0] > h && c[0] > h) || (a[0] < -h && b[0] < -h && c[0] < -h) || (a[1] > h && b[1] > h && c[1] > h) || (a[1] < -h && b[1] < -h && c[1] < -h) || min(a[2], b[2], c[2]) > deep || max(a[2], b[2], c[2]) < -deep) return;
        const face = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], whole = hypot(uy * vz - uz * vy, uz * vx - ux * vz, face);
        if (face < whole * 0.3 || whole < 1e-10) return;
        let poly = [a, b, c]; for (const [axis, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { poly = cut(poly, axis, s); if (poly.length < 3) return; }
        if (poly.every((q) => abs(q[2]) > deep)) return;
        for (let i = 1; i + 1 < poly.length; i++) { const q = [poly[0], poly[i], poly[i + 1]]; area += ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])) / 2; for (const w of q) { pos.push(w[0], w[1], w[2] + 0.006); uv.push(w[0] / size + 0.5, w[1] / size + 0.5); } }
      });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return { geometry: g, part: area / (size * size), home };
  };

  CS.Stickers = class Stickers {
    constructor(world, fx) { Object.assign(this, { world, fx, root: new T.Group(), list: [], stuff: {}, t: 0 }); world.group.parent.add(this.root); }
    get walls() { return this.solid || (this.solid = surfaces(this.world)); }
    paint(id) {
      if (this.stuff[id]) return this.stuff[id];
      const map = new T.CanvasTexture(CS.sprayArt(id)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
      const m = CS.fogged(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
      if (id === 'a-space') { map.center.set(0.5, 0.5); }
      return (this.stuff[id] = m);
    }
    /* Returns whether there was room for it. solid: what it is on, in case that breaks. must: put it there anyway. */
    add({ id, at, n, up, by, solid = null }, must = false) {
      let cut = CS.cutSticker(this.walls, at, n, up, S.size);
      /* A smaller one where a big one would hang over the edge. */
      if (cut.part < S.whole) { cut.geometry.dispose(); cut = CS.cutSticker(this.walls, at, n, up, S.size * 0.66); if (cut.part < S.part && !must) { cut.geometry.dispose(); return false; } }
      if (!cut.geometry.attributes.position.count) { cut.geometry.dispose(); return false; }
      const mesh = new T.Mesh(cut.geometry, CS.fogged(this.paint(id).clone())); mesh.material.opacity = 0;
      cut.home.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.renderOrder = 5; this.root.add(mesh);
      const q = { id, mesh, by, solid, age: 0 };
      this.list.push(q);
      const own = this.list.filter((o) => o.by === by && !o.old); if (own.length > S.each) own[0].old = true;
      if (this.list.length > (this.fx.many < 0.5 ? S.all / 2 : S.all)) this.drop(this.list[0]);
      return true;
    }
    drop(q) { this.list.splice(this.list.indexOf(q), 1); this.root.remove(q.mesh); q.mesh.geometry.dispose(); if (q.age < 1 || q.old) q.mesh.material.dispose(); }
    /* What it was on is gone. */
    off(solid) { for (const q of this.list.filter((o) => o.solid && o.solid === solid)) this.drop(q); }
    update(dt) {
      this.t += dt;
      const l = this.fx.dull.mesh.material.uniforms.uLight.value;
      for (const id in this.stuff) { const k = id === 'a-space' ? 0.7 : 0.1; this.stuff[id].color.setRGB(min(0.9, k + l.r * 0.8), min(0.9, k + l.g * 0.8), min(0.9, k + l.b * 0.8)); }
      if (this.stuff['a-space']) this.stuff['a-space'].map.rotation = this.t * 0.35;
      for (const q of [...this.list]) {
        const was = q.age; q.age += dt;
        if (q.old) { if (was >= 1 && !q.going) q.mesh.material = CS.fogged(this.stuff[q.id].clone()); q.going = (q.going || 0) + dt; q.mesh.material.opacity = 1 - q.going / 0.5; if (q.going > 0.5) this.drop(q); continue; }
        if (was >= 1) continue;
        /* It grows darker while the can hisses. Then they all share one paint. */
        if (q.age < 1) { q.mesh.material.opacity = clamp(q.age / 0.55, 0, 1); q.mesh.material.color.copy(this.stuff[q.id].color); } else { q.mesh.material.dispose(); q.mesh.material = this.stuff[q.id]; }
      }
    }
    clear() { for (const q of [...this.list]) this.drop(q); this.solid = null; }
    dispose() { this.clear(); this.root.removeFromParent(); for (const m of Object.values(this.stuff)) { m.map.dispose(); m.dispose(); } this.stuff = {}; }
  };
  /* A floor or a ceiling. */
  const lies = (n) => abs(n[1]) > 0.8;

  const V = CS.View.prototype, { stageThings, restart, dispose } = V;
  Object.defineProperties(V, Object.getOwnPropertyDescriptors({
    get stickers() { return this.stuck || (this.stuck = new CS.Stickers(this.world, this.fx)); },
    /* Where you point at: the real surface, not the box around it. Nothing if that is too far, or moves. */
    sprayPlace(line) {
      const { game, me } = this, { o, d } = line, hit = game.fold ? game.meets(game.lineIn(o, d, me.x), 14) : game.rayWorld(o, d, 14);
      if (!hit || (hit.solid && (hit.solid.blast || ((CS.BLOCKS[hit.solid.kind] || {}).moves && !hit.solid.crack)))) return null;
      const real = CS.trueSurface(this.stickers.walls, game.fold ? [hit.at[0] + hit.n[0] * 0.6, hit.at[1] + hit.n[1] * 0.6, hit.at[2] + hit.n[2] * 0.6] : o, game.fold ? hit.n.map((v) => -v) : d, 0, game.fold ? 1.6 : hit.t + 1.3);
      if (!real) return null;
      const at = game.fold ? hit.at.map((v, i) => v + hit.n[i] * (0.6 - real.t)) : o.map((v, i) => v + d[i] * real.t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n = dot(real.n, hit.n) > 0.82 ? hit.n : real.n;
      if ((game.fold ? hit.t : hypot(at[0] - me.x, at[1] - me.eye, at[2] - me.z)) > S.far) return null;
      /* On the floor its top points away from you. */
      const a = me.yaw; return { at, n, up: lies(n) ? [-sin(a) * (n[1] < 0 ? -1 : 1), 0, -cos(a) * (n[1] < 0 ? -1 : 1)] : [0, 1, 0], solid: hit.solid };
    },
    stageThings(dt) { stageThings.call(this, dt); if (this.stuck) this.stuck.update(dt); },
    restart(game) { if (this.stuck) { this.stuck.dispose(); this.stuck = null; } restart.call(this, game); },
    dispose() { if (this.stuck) { this.stuck.dispose(); this.stuck = null; } dispose.call(this); },
    on_sprayed({ id, at, n, mine }) {
      const c = (DUST[id] || DUST[S.free]).split(',').map((v) => (v / 255) ** 2), { fx } = this;
      this.sound.play('spraycan', mine ? { vol: 0.8 } : { x: at[0], z: at[2], vol: 0.8, far: 22 });
      for (let i = 0; i < 16 * fx.many; i++) fx.puff(at[0] + n[0] * 0.1 + rand(-0.35, 0.35), at[1] + n[1] * 0.1 + rand(-0.35, 0.35) * (1 - abs(n[1])), at[2] + n[2] * 0.1 + rand(-0.35, 0.35) * (1 - abs(n[2])), n, 1, c, 0.12, 0.3, 0.3);
      if (mine) this.arms.shakeCan();
    },
  }));
  if (V.on_breach) { const { on_breach } = V; V.on_breach = function (d) { if (this.stuck) this.stuck.off(d.solid); on_breach.call(this, d); }; }

  /* ================= the can in your hand ================= */
  const { KIT, fist, SILVER, BLACK } = CS.forge;
  KIT.spraycan = () => {
    const item = new CS.Sculpt(), hand = new CS.Sculpt();
    item.loft([[-0.09, 0.0, 0.0], [-0.09, 0.03, 0.03], [-0.084, 0.032, 0.032], [0.06, 0.032, 0.032], [0.066, 0.033, 0.033], [0.082, 0.02, 0.02], [0.086, 0.012, 0.012]], { seg: 22, ...SILVER });
    item.loft([[-0.07, 0.0328, 0.0328], [0.05, 0.0328, 0.0328]], { seg: 22, open: true, rough: 0.35, color: '#ff8a1f', paint: (x, y, z) => ({ color: abs(y + 0.012 + 0.018 * sin(Math.atan2(x, z) * 3)) < 0.012 ? '#fff3c4' : y > 0.02 ? '#ff4d7a' : '#ff8a1f' }) });
    item.can(0.0105, 0.0095, 0.02, { at: [0, 0.088, 0], seg: 12, color: '#f5f5f0', rough: 0.4 }); item.can(0.0025, 0.0025, 0.004, { at: [0, 0.098, -0.009], rot: [PI / 2, 0, 0], seg: 6, ...BLACK });
    hand.place({ rot: [0, 0.4, 0] }, () => fist(hand, -1, { thick: 0.033 }));
    return { item, hand, wrist: [-0.03, -0.012, 0.062] };
  };
  const A = CS.Arms.prototype, { update } = A, LONG = 0.85;
  /* The left hand lets go of the gun for a moment: see busy in guns.js. */
  A.shakeCan = function () { this.used(''); this.canT = 0; };
  A.update = function (s) {
    update.call(this, s);
    const on = this.canT !== undefined && (this.canT += s.dt) < LONG, k = this.kits.spraycan || (on && this.kit('spraycan'));
    if (!k) return;
    k.root.visible = on;
    if (!on) return;
    /* Up, one shake, and out it comes. */
    const q = this.canT / LONG, up = clamp(q / 0.16, 0, 1) * clamp((1 - q) / 0.2, 0, 1), e = up * up * (3 - 2 * up), shake = q < 0.3 ? sin(q * 90) * 0.02 * (1 - q / 0.3) : 0, tall = s.aspect < 1, wide = clamp(s.aspect / 1.25, tall ? 0.34 : 0.62, 1);
    k.root.position.set(-0.13 * wide, -0.34 + 0.2 * e + shake, tall ? -0.5 : -0.42); k.root.rotation.set(-0.08, -0.32 * wide, 0.1);
    k.root.updateMatrixWorld(true); this.reach(1, k.wrist, k.root, [-0.34 * wide, -0.5, 0.02]);
  };

  /* ================= in the game ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    spray() {
      const { game, me, view } = this, now = game.time;
      if (!me.alive || this.photo) return false;
      if (view.world.real) { this.hud.tip('Not in your own room', 1.6); return false; }
      if (now - (this.sprayedAt === undefined || this.sprayedIn !== game ? -9 : this.sprayedAt) < S.wait) return false;
      const p = view.sprayPlace(this.ray()), id = CS.sprayOf(this.set.spray);
      if (!p) { this.hud.tip('Go closer to a wall', 1.6); return false; }
      if (!view.stickers.add({ ...p, id, by: me.id })) { this.hud.tip('Not enough room here', 1.6); return false; }
      this.sprayedAt = now; this.sprayedIn = game;
      game.emit('sprayed', { by: me.id, id, at: p.at, n: p.n, up: p.up, mine: true });
      this.buzz(25); this.tally('sprays'); this.missions();
      return true;
    },
    /* Somebody else's. */
    sprayHere(by, id, at, n, up) {
      const { view, game } = this, kin = game.solids;
      if (view.world.real) return;
      let solid = null; for (const s of kin) if (s.crack && !s.gone && hypot(s.x - at[0], s.z - at[2]) < hypot(s.w, s.d) / 2 + 0.3) solid = s;
      if (view.stickers.add({ id, at, n, up, by, solid }, true)) game.emit('sprayed', { by, id, at, n, up, mine: false });
    },
  });

  /* ================= pictures for the shop: on a wall of bricks ================= */
  CS.takeSprays = (ids) => {
    const W = 520, H = 230, c = document.createElement('canvas'), g = c.getContext('2d'), r = CS.random(9), out = {}; c.width = W; c.height = H;
    const wall = document.createElement('canvas'), b = wall.getContext('2d'); wall.width = W; wall.height = H; b.fillStyle = '#3d2a26'; b.fillRect(0, 0, W, H);
    for (let y = 0, k = 0; y < H; y += 23, k++) for (let x = -(k % 2) * 30; x < W; x += 60) { const q = 0.82 + r() * 0.3; b.fillStyle = `rgb(${round(128 * q)},${round(72 * q)},${round(58 * q)})`; b.fillRect(x + 1.5, y + 1.5, 57, 20); b.fillStyle = 'rgba(255,255,255,.06)'; b.fillRect(x + 1.5, y + 1.5, 57, 3); }
    const s = b.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 300); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.62)'); b.fillStyle = s; b.fillRect(0, 0, W, H);
    for (const id of ids) { g.drawImage(wall, 0, 0); g.drawImage(CS.sprayArt(id), W / 2 - 108, H / 2 - 108, 216, 216); out[id] = c.toDataURL('image/jpeg', 0.9); }
    return out;
  };
})();
