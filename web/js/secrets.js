/* Camera Shooter - secret places. Every map hides a small golden film camera. Shoot it, and a door opens in the ground
   somewhere else. Below it is a room with a treasure chest, a golden statue of the big one of that map, and a shelf for
   every map whose room you have found. Only when you play waves. Where the cameras and doors are: CS.SECRETS in lands.js.
   Alone, the game outside stands still while you are in there. With friends it goes on, and nothing can hurt you.      */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS, TAU = Math.PI * 2;
  const ease = (t) => t * t * (3 - 2 * t), GOLD = { color: '#ffb52b', rough: 0.26, metal: 0.5, glow: 0.07 }, DARK = { color: '#2a2016', rough: 0.55, metal: 0.3 };

  /* ================= the golden camera ================= */

  /* An old film camera with two reels. It looks along +z, and stands on the ground with its legs. */
  CS.filmCamera = function (k, legs = true) {
    if (legs) for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI; k.tube([[Math.sin(a) * 0.025, 0.235, Math.cos(a) * 0.025], [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15]], [0.013, 0.009], { ...GOLD, seg: 7 }); k.ball([0.018, 0.012, 0.018], { at: [Math.sin(a) * 0.15, 0.008, Math.cos(a) * 0.15], ...DARK, seg: 8, rows: 5 }); }
    k.place({ at: [0, legs ? 0.25 : 0, 0] }, () => {
      k.can(0.045, 0.05, 0.03, { at: [0, 0, 0], ...DARK, seg: 14 });
      k.box(0.125, 0.15, 0.215, { at: [0, 0.09, -0.01], bevel: 0.014, ...GOLD });
      for (const s of [1, -1]) { k.box(0.006, 0.105, 0.165, { at: [s * 0.063, 0.09, -0.01], bevel: 0.002, color: '#c9821a', rough: 0.4, metal: 0.4 }); k.can(0.028, 0.028, 0.012, { at: [s * 0.067, 0.1, -0.02], rot: [0, 0, Math.PI / 2], seg: 18, ...GOLD }); }
      /* The lens, with a hood in front. */
      k.can(0.04, 0.045, 0.07, { at: [0, 0.095, 0.125], rot: [Math.PI / 2, 0, 0], seg: 20, ...GOLD }); k.can(0.034, 0.034, 0.02, { at: [0, 0.095, 0.165], rot: [Math.PI / 2, 0, 0], seg: 20, ...DARK });
      k.ball([0.03, 0.03, 0.014], { at: [0, 0.095, 0.172], color: '#58c8ff', rough: 0.05, glow: 0.9, seg: 16, rows: 8 });
      for (const [x, y, w, h] of [[0, 0.06, 0.105, 0.012], [0, -0.05, 0.105, 0.012], [0.052, 0.005, 0.012, 0.11], [-0.052, 0.005, 0.012, 0.11]]) k.box(w, h, 0.045, { at: [x, 0.095 + y, 0.182], bevel: 0.003, ...GOLD });
      /* Two reels on top, with holes in them. */
      for (const [y, z, r] of [[0.235, 0.05, 0.078], [0.225, -0.085, 0.066]]) {
        k.can(r, r, 0.03, { at: [0, y, z], rot: [0, 0, Math.PI / 2], seg: 26, ...GOLD }); k.can(r * 0.92, r * 0.92, 0.022, { at: [0, y, z], rot: [0, 0, Math.PI / 2], seg: 22, ...DARK });
        for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + z * 9; k.can(r * 0.22, r * 0.22, 0.004, { at: [s * 0.0155, y + Math.cos(a) * r * 0.56, z + Math.sin(a) * r * 0.56], rot: [0, 0, Math.PI / 2], seg: 10, color: '#5c3a10', rough: 0.7 }); } k.can(r * 0.16, r * 0.16, 0.012, { at: [s * 0.016, y, z], rot: [0, 0, Math.PI / 2], seg: 10, ...GOLD }); }
      }
      /* The bit you look through, and the crank. */
      k.box(0.04, 0.036, 0.07, { at: [0, 0.135, -0.145], bevel: 0.006, ...DARK }); k.can(0.019, 0.024, 0.02, { at: [0, 0.135, -0.186], rot: [-Math.PI / 2, 0, 0], seg: 12, ...DARK });
      k.tube([[0.07, 0.06, -0.05], [0.1, 0.06, -0.05], [0.1, 0.02, -0.075]], 0.006, { ...GOLD, seg: 6 }); k.ball(0.012, { at: [0.108, 0.016, -0.077], color: '#e23b2b', rough: 0.3, seg: 9, rows: 6 });
    });
  };

  /* ---------- what you get for finding many of them ---------- */
  const seat = (k, y, o) => k.loft([[y, 0.112, 0.13], [y + 0.05, 0.116, 0.134], [y + 0.055, 0.106, 0.122]], { seg: 28, at: [0, 0, -0.012], ...o });
  /* A treasure hunter's hat: canvas, a leather band with a red stone, and a lamp in front. */
  CS.HATS.finder = { make(k) {
    const cloth = { color: '#c9a56a', rough: 0.95 }, leather = { color: '#5d3818', rough: 0.7 };
    k.loft([[0.15, 0.112, 0.13], [0.21, 0.111, 0.128], [0.262, 0.094, 0.108], [0.292, 0.06, 0.07], [0.302, 0.02, 0.024], [0.303, 0.002, 0.002]], { seg: 30, ...cloth, at: [0, 0, -0.012], paint: (x, y, z) => ({ dim: Math.abs(Math.sin(Math.atan2(x, z) * 3)) < 0.05 ? 0.72 : 1 }) });
    const p = [], t = [], n = 36; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a), dip = 0.035 * c * c + 0.012; for (const [r, y] of [[0.1, 0.168], [0.155, 0.16 - dip * 0.4], [0.205, 0.158 - dip], [0.205, 0.148 - dip], [0.155, 0.148 - dip * 0.4], [0.1, 0.155]]) p.push(s * r, y, c * r * 1.17 - 0.012); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = ((i + 1) % n) * 6 + j; t.push(a, a + 1, b + 1, a, b + 1, b); }
    k.raw(p, null, t, cloth);
    k.loft([[0.163, 0.1145, 0.1325], [0.198, 0.1135, 0.1315]], { seg: 30, open: true, ...leather, at: [0, 0, -0.012] }); k.ball(0.011, { at: [0.302 * 0, 0.306, -0.012], ...leather, seg: 8, rows: 5 });
    k.can(0.034, 0.03, 0.03, { at: [0, 0.205, 0.128], rot: [Math.PI / 2, 0, 0], seg: 18, ...GOLD }); k.ball([0.025, 0.025, 0.012], { at: [0, 0.205, 0.143], color: '#fff3c4', glow: 2.2, seg: 14, rows: 7 });
    for (const s of [1, -1]) k.ball([0.013, 0.016, 0.009], { at: [s * 0.088, 0.181, 0.078], rot: [0, s * 0.85, 0], color: s > 0 ? '#e5173c' : '#18b45a', rough: 0.08, glow: 0.35, seg: 6, rows: 4 });
  } };
  /* The camera itself, as a hat. The reels turn. */
  CS.HATS.camera = {
    make(k) { seat(k, 0.14, { ...DARK }); k.loft([[0.185, 0.104, 0.12], [0.235, 0.088, 0.1], [0.262, 0.05, 0.058], [0.268, 0.002, 0.002]], { seg: 26, ...GOLD, at: [0, 0, -0.012] }); k.place({ at: [0, 0.262, -0.02], scale: 1.12 }, () => CS.filmCamera(k, false)); },
  };

  /* ================= the door in the ground ================= */

  /* A round hole that is not really there: the picture on the lid is worked out as if you looked down a well with stairs. */
  function door(stuff, hue) {
    const group = new T.Group(), k = new CS.Sculpt(), R = 0.82, c = new T.Color(hue);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.place({ at: [Math.sin(a) * (R + 0.1), 0.045, Math.cos(a) * (R + 0.1)], rot: [0, a, 0] }, () => k.box(0.42, 0.1, 0.24, { bevel: 0.018, color: '#8d8578', rough: 0.9, dim: 0.85 + (i % 3) * 0.1 })); }
    const ring = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; ring.push([Math.sin(a) * R, 0.09, Math.cos(a) * R]); } k.tube(ring, 0.026, { ...GOLD, glow: 0.5, seg: 7 });
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; k.ball([0.04, 0.026, 0.04], { at: [Math.sin(a) * (R + 0.1), 0.1, Math.cos(a) * (R + 0.1)], color: hue, glow: 1.4, seg: 8, rows: 5 }); }
    const geo = k.geometry(), frame = new T.Mesh(geo, stuff);
    frame.receiveShadow = true;
    const time = { value: 0 }, open = { value: 0 }, tint = { value: c };
    const well = new T.Mesh(new T.CircleGeometry(R, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: { time, open, tint, middle: { value: new T.Vector3() } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: 'varying vec3 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 at; uniform float time, open; uniform vec3 tint, middle;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 d = normalize(at - cameraPosition); vec2 p = (at.xz - middle.xz) / ${R.toFixed(2)}, q = d.xz; float a = dot(q, q) + 1e-5, b = dot(p, q), c = dot(p, p) - 1.0;
          float s = (-b + sqrt(max(b * b - a * c, 0.0))) / a, down = max(-d.y, 0.02) * s, DEEP = 3.4;
          vec3 col, warm = mix(vec3(1.0, 0.72, 0.28), tint, 0.25);
          if (down > DEEP) { float f = DEEP / max(-d.y, 0.02); vec2 e = p + q * f; float r = length(e); col = warm * (2.1 - r * 0.9) * (0.92 + 0.08 * sin(time * 2.0 + r * 9.0)); }
          else {
            vec2 e = p + q * s; float ang = atan(e.x, e.y) / 6.28318 + 0.5, turn = fract(ang + down * 0.34), row = down * 4.2, cell = floor(row), brick = ang * 14.0 + mod(cell, 2.0) * 0.5;
            float gap = smoothstep(0.0, 0.09, min(fract(row), 1.0 - fract(row))) * smoothstep(0.0, 0.05, min(fract(brick), 1.0 - fract(brick)));
            vec3 stone = vec3(0.3, 0.27, 0.23) * (0.7 + 0.5 * hash(vec2(floor(brick), cell))) * (0.35 + 0.65 * gap);
            float stairs = step(turn, 0.13); stone = mix(stone, vec3(0.5, 0.42, 0.3) * (0.55 + 0.6 * step(0.5, fract(ang * 22.0))), stairs);
            float glow = pow(clamp(down / DEEP, 0.0, 1.0), 1.7); col = stone * (0.16 + warm * glow * 3.4) + warm * glow * 0.32;
          }
          gl_FragColor = vec4(col * open, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    well.position.y = 0.055;
    const beam = new T.Mesh(new T.CylinderGeometry(R * 1.12, R * 0.92, 6, 32, 1, true).translate(0, 3, 0), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time, open, tint },
      vertexShader: 'varying vec2 q; varying float edge; void main() { q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); edge = abs(dot(normalize(p.xyz), normalize(normalMatrix * normal))); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec2 q; varying float edge; uniform float time, open; uniform vec3 tint;
        void main() { float up = 1.0 - q.y, ray = 0.6 + 0.4 * sin(q.x * 62.0 + time * 0.7) * sin(q.x * 25.0 - time * 1.1), k = up * up * (0.35 + 0.65 * ray) * smoothstep(0.0, 0.5, edge); gl_FragColor = vec4(mix(vec3(1.0, 0.75, 0.32), tint, 0.3) * k * 0.44 * open, 1.0); }` }));
    beam.renderOrder = 7; beam.frustumCulled = false;
    group.add(frame, well, beam);
    return {
      group,
      set(x, z) { group.position.set(x, 0, z); well.material.uniforms.middle.value.set(x, 0, z); },
      show(k, t) { time.value = t; open.value = k; const e = ease(clamp(k * 1.25, 0, 1)); group.scale.set(Math.max(0.01, e), 1, Math.max(0.01, e)); frame.position.y = -0.16 * (1 - e); beam.scale.y = Math.max(0.01, e); },
      dispose() { geo.dispose(); for (const m of [well, beam]) { m.geometry.dispose(); m.material.dispose(); } },
    };
  }

  CS.secretDoor = door;

  /* ================= the room ================= */

  /* cloth: carpet and banners, glow: the way out and the light behind the statue, stone: what the walls are made of. */
  const STYLE = {
    arena: ['#8c2f22', '#ff9a3c', '#8f8a80'], station: ['#1f5f8c', '#7fd0ff', '#9aa3a8'], desert: ['#a8551e', '#ffc04a', '#c2a273'], neon: ['#a3125f', '#ff4fb8', '#6f6a86'], moon: ['#3a4a86', '#9fc4ff', '#8d9096'], jungle: ['#27682f', '#8cff6a', '#7f8a6a'],
    ship: ['#7a1f1f', '#4fe0c8', '#8a7256'], park: ['#6a2a9a', '#ff7ad9', '#8f8398'], volcano: ['#7a1a08', '#ff5a1e', '#67605e'], castle: ['#4a1f6b', '#a06bff', '#7b7f8c'], candy: ['#d13a7c', '#ff9ad0', '#c9a7a0'],
    deep: ['#0f5f73', '#3df0ff', '#7f9492'], mall: ['#b8322c', '#ffd23c', '#a69f95'], school: ['#1f5a3a', '#ffe066', '#a06a52'], orbit: ['#26327a', '#7f8cff', '#8b93a3'],
    bedroom: ['#7a3fb0', '#ffe07a', '#a4b4c4'], train: ['#7a2a24', '#ffb04a', '#8a7a68'], hospital: ['#1f6a5a', '#7affb0', '#9aa8a2'], stadium: ['#1f4fa0', '#ffffff', '#9aa09a'], islands: ['#5a3f9a', '#7affe8', '#c2b8a6'],
    house: ['#1f5f58', '#ffe08a', '#b49a8a'], times: ['#7a4a1a', '#ffc24a', '#8f8a7a'],
    museum: ['#5a1f3a', '#8fb4ff', '#9a93a0'], mine: ['#7a4a1a', '#ffb43a', '#7a6a58'], pixel: ['#3a2a9a', '#7affea', '#8a8ab0'],
  };
  CS.vaultGlow = (map) => (STYLE[map] || STYLE.arena)[1];
  const X = 4.6, BACK = -6.7, FRONT = 5.9, WALL = 2.65, TOP = 4.35, CHEST = -3.75, STAND = -5.45, RIBS = [5.6, 2.7, -0.2, -3.1, -6];
  const roof = (u) => [Math.sin(u) * (X + 0.02), WALL + Math.cos(u) * (TOP - WALL)];
  /* Where the shelves are: twelve on the left, the rest on the right. */
  const SHELVES = [-1, 1].flatMap((side) => RIBS.slice(0, 4).flatMap((z) => [0.88, 0, -0.88].map((d) => [side, z - 1.45 + d])));
  const HEAPS = [[-3.55, -5.6, 0.95, 0.62], [3.55, -5.6, 0.95, 0.66], [-2.15, -5.9, 0.6, 0.36], [2.2, -5.95, 0.62, 0.38], [-3.95, -0.25, 0.42, 0.22], [3.95, -0.25, 0.42, 0.24]];
  /* How high the floor is: two steps up to the chest. */
  const ground = (x, z) => (z < -2.95 && Math.abs(x) < 2.15 ? 0.3 : z < -2.55 && Math.abs(x) < 2.55 ? 0.15 : 0);

  function walls(k, stone, r) {
    const block = (w, h, d, at, rot, tone) => k.box(w, h, d, { at, rot, bevel: 0.022, color: stone, rough: 0.92, dim: tone });
    /* Rows of blocks, none of them the same. */
    const row = (len, y, h, put) => { let s = -len / 2 - r() * 0.5; while (s < len / 2) { const w = Math.min(0.75 + r() * 0.75, len / 2 - s + 0.01); if (w > 0.12) put(s + w / 2, y + h / 2, w - 0.012, h - 0.012, 0.72 + r() * 0.36); s += w; } };
    const rows = 6, h = WALL / rows;
    for (let i = 0; i < rows; i++) for (const s of [1, -1]) row(FRONT - BACK, i * h, h, (at, y, w, hh, tone) => block(0.3, hh, w, [s * (X + 0.15 + r() * 0.03), y, (FRONT + BACK) / 2 + at], [0, 0, 0], tone));
    for (let i = 0; i < 10; i++) for (const s of [1, -1]) row(X * 2 + 0.4, i * h, h, (at, y, w, hh, tone) => { if (s > 0 && Math.abs(at) < 1.05 + w / 2 && y < 2.35) { const cut = 1.02, a = Math.max(cut, Math.abs(at) - w / 2), b = Math.abs(at) + w / 2; if (b - a > 0.05) block(b - a, hh, 0.3, [Math.sign(at) * (a + b) / 2, y, FRONT + 0.15], [0, 0, 0], tone); return; } block(w, hh, 0.3, [at, y, s > 0 ? FRONT + 0.15 : BACK - 0.15], [0, 0, 0], tone); });
    /* Something dark behind the blocks, so that no light comes through between them. */
    const back = { color: stone, rough: 1, dim: 0.28 }, deep = FRONT - BACK, mid = (FRONT + BACK) / 2;
    for (const s of [1, -1]) { k.box(0.1, WALL + 0.3, deep + 0.8, { at: [s * (X + 0.2), WALL / 2, mid], ...back }); k.box(X - 0.85, TOP + 0.6, 0.1, { at: [s * (X + 1.05) / 2 + s * 0.05, TOP / 2, FRONT + 0.17], ...back }); k.box(0.24, 0.24, deep, { at: [s * (X + 0.06), WALL + 0.02, mid], bevel: 0.03, color: stone, rough: 0.9, dim: 0.95 }); }
    k.box(X * 2 + 0.6, TOP + 0.6, 0.1, { at: [0, TOP / 2, BACK - 0.17], ...back }); k.box(2.6, 2.4, 0.1, { at: [0, 3.5, FRONT + 0.17], ...back }); k.box(X * 2 + 0.6, 0.1, deep + 0.8, { at: [0, -0.13, mid], ...back });
    /* A round roof, with ribs that stand on pillars. */
    const p = [], t = [], M = 18, N = 13;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const [x, y] = roof((i / M - 0.5) * Math.PI); p.push(x, y, BACK + ((FRONT - BACK) * j) / N); }
    for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; t.push(a, a + 1, b + 1, a, b + 1, b); }
    k.raw(p, null, t, { color: stone, rough: 0.95, paint: (x, y, z, nx, ny, nz, i) => ({ dim: 0.5 + ((i * 7919) % 13) * 0.012 }) });
    for (const z of RIBS) {
      for (const s of [1, -1]) { k.box(0.34, WALL, 0.46, { at: [s * (X - 0.14), WALL / 2, z], bevel: 0.03, color: stone, rough: 0.9, dim: 1.06 }); k.box(0.46, 0.22, 0.6, { at: [s * (X - 0.18), 0.11, z], bevel: 0.03, color: stone, rough: 0.9 }); k.box(0.46, 0.16, 0.6, { at: [s * (X - 0.18), WALL - 0.08, z], bevel: 0.03, color: stone, rough: 0.9, dim: 1.12 }); k.box(0.4, 0.05, 0.5, { at: [s * (X - 0.16), WALL - 0.2, z], bevel: 0.01, ...GOLD }); }
      for (let i = 0; i < 13; i++) { const u = ((i + 0.5) / 13 - 0.5) * Math.PI, [x, y] = roof(u), slope = Math.atan2(Math.sin(u) * (TOP - WALL), Math.cos(u) * X); block(1.02 - 0.42 * Math.abs(Math.sin(u)), 0.2, 0.4, [x * 0.975, y - 0.09, z], [0, 0, -slope], 0.92 + r() * 0.2); }
    }
    /* The floor, and the steps. */
    const n = 8, m = 11, w = (X * 2) / n, d = (FRONT - BACK) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.box(w - 0.02, 0.12, d - 0.02, { at: [-X + (i + 0.5) * w, -0.06, BACK + (j + 0.5) * d], bevel: 0.016, color: stone, rough: 0.78, dim: (i + j) % 2 ? 0.86 + r() * 0.1 : 0.66 + r() * 0.1 });
    k.box(5.1, 0.15, 4.15, { at: [0, 0.075, BACK + 2.075], bevel: 0.025, color: stone, rough: 0.8, dim: 1.05 }); k.box(4.3, 0.15, 3.75, { at: [0, 0.225, BACK + 1.875], bevel: 0.025, color: stone, rough: 0.8, dim: 1.14 });
    for (const [x, y, z, w] of [[0, 0.152, -2.56, 5.12], [0, 0.302, -2.96, 4.32]]) k.box(w, 0.02, 0.035, { at: [x, y, z], bevel: 0.005, ...GOLD });
  }

  function dress(k, map, r) {
    const [cloth, glow, stone] = STYLE[map] || STYLE.arena, red = { color: cloth, rough: 0.97 };
    /* The carpet runs up the steps. */
    const run = (z0, z1, y) => { k.box(1.7, 0.02, z1 - z0, { at: [0, y + 0.006, (z0 + z1) / 2], bevel: 0.004, ...red }); for (const s of [1, -1]) for (const [x, w] of [[0.79, 0.045], [0.71, 0.018]]) k.box(w, 0.008, z1 - z0, { at: [s * x, y + 0.018, (z0 + z1) / 2], bevel: 0.002, ...GOLD, glow: 0.02 }); };
    run(-2.55, 4.9, 0); run(-2.95, -2.55, 0.15); run(-4.5, -2.95, 0.3); for (const [z, y] of [[-2.55, 0.075], [-2.95, 0.225]]) k.box(1.7, 0.15, 0.02, { at: [0, y, z + 0.008], bevel: 0.004, ...red });
    /* What the statue stands on. */
    k.box(1.75, 0.16, 1.3, { at: [0, 0.38, STAND], bevel: 0.03, color: stone, rough: 0.6, dim: 1.2 }); k.box(1.5, 0.42, 1.08, { at: [0, 0.66, STAND], bevel: 0.03, color: stone, rough: 0.6, dim: 1.05 }); k.box(1.68, 0.1, 1.24, { at: [0, 0.91, STAND], bevel: 0.025, ...GOLD }); k.box(0.95, 0.24, 0.03, { at: [0, 0.66, STAND + 0.545], bevel: 0.01, ...GOLD });
    /* Banners on the wall behind it, with a reel of film on them. */
    for (const s of [1, -1]) k.place({ at: [s * 2.35, 2.45, BACK + 0.1] }, () => {
      k.tube([[-0.62, 0.72, 0.02], [0.62, 0.72, 0.02]], 0.028, { ...GOLD, seg: 8 }); for (const x of [0.65, -0.65]) k.ball(0.05, { at: [x, 0.72, 0.02], ...GOLD, seg: 10, rows: 7 });
      k.slab([[-0.52, 0.72], [0.52, 0.72], [0.52, -0.62], [0, -0.92], [-0.52, -0.62]], 0.03, { bevel: 0.006, ...red }); k.slab([[-0.52, -0.6], [0, -0.9], [0.52, -0.6], [0.52, -0.66], [0, -0.97], [-0.52, -0.66]], 0.036, { bevel: 0.004, ...GOLD });
      k.can(0.29, 0.29, 0.012, { at: [0, 0.03, 0.018], rot: [Math.PI / 2, 0, 0], seg: 30, ...GOLD }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.can(0.07, 0.07, 0.012, { at: [Math.sin(a) * 0.165, 0.03 + Math.cos(a) * 0.165, 0.022], rot: [Math.PI / 2, 0, 0], seg: 14, color: cloth, rough: 0.95 }); } k.can(0.04, 0.04, 0.02, { at: [0, 0.03, 0.022], rot: [Math.PI / 2, 0, 0], seg: 10, ...DARK });
    });
    /* Shelves, torches on the pillars, and the arch of the way out. */
    for (const [s, z] of SHELVES) { k.box(0.42, 0.07, 0.62, { at: [s * (X - 0.19), 1.2, z], bevel: 0.014, color: stone, rough: 0.7, dim: 1.2 }); k.box(0.012, 0.03, 0.62, { at: [s * (X - 0.403), 1.205, z], bevel: 0.003, ...GOLD }); for (const d of [0.2, -0.2]) k.box(0.26, 0.16, 0.06, { at: [s * (X - 0.12), 1.1, z + d], bevel: 0.012, color: stone, rough: 0.8 }); }
    for (const [s, z] of TORCHES) k.place({ at: [s * (X - 0.31), 1.78, z] }, () => { k.tube([[s * 0.05, -0.12, 0], [-s * 0.1, -0.05, 0], [-s * 0.14, 0.06, 0]], [0.018, 0.018, 0.02], { ...DARK, seg: 7 }); k.loft([[0.04, 0.03, 0.03], [0.1, 0.07, 0.07], [0.2, 0.095, 0.095], [0.2, 0.075, 0.075], [0.13, 0.05, 0.05]], { seg: 14, at: [-s * 0.14, 0, 0], ...GOLD }); });
    for (let i = 0; i < 11; i++) { const a = (i / 10) * Math.PI; k.place({ at: [Math.cos(a) * 1.12, 1.42 + Math.sin(a) * 1.0, FRONT - 0.02], rot: [0, 0, a - Math.PI / 2] }, () => k.box(0.36, 0.26, 0.4, { bevel: 0.03, color: stone, rough: 0.85, dim: 1.05 + (i % 2) * 0.12 })); }
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.box(0.28, 0.35, 0.4, { at: [s * 1.12, 0.175 + i * 0.355, FRONT - 0.02], bevel: 0.03, color: stone, rough: 0.85, dim: 1.05 + (i % 2) * 0.12 });
    /* Gold lies about in heaps, with stones and a cup or two in it. */
    HEAPS.forEach(([x, z, R, H], n) => {
      const y = ground(x, z), lump = (a) => 0.88 + 0.12 * Math.sin(a * 3 + n) + 0.05 * Math.sin(a * 7 + n * 2);
      k.place({ at: [x, y, z] }, () => k.loft([[0, R, R], [H * 0.3, R * 0.8, R * 0.8], [H * 0.68, R * 0.46, R * 0.46], [H * 0.93, R * 0.17, R * 0.17], [H, 0.02, 0.02]], { seg: 26, paint: (px, py, pz) => ({ color: '#e59a1c', rough: 0.35, metal: 0.45, glow: 0.05, dim: 0.62 + 0.3 * lump(Math.atan2(px, pz) + py * 3) }) }));
      for (let i = 0; i < Math.round(R * 9); i++) { const a = r() * TAU, u = 0.25 + r() * 0.6, q = R * u, w = 0.035 + r() * 0.03; k.ball([w, w * 1.15, w], { at: [x + Math.sin(a) * q, y + H * (1 - u) * 1.05 + w * 0.35, z + Math.cos(a) * q], rot: [r(), r() * 3, r()], color: ['#ff2f55', '#25d07a', '#3aa0ff', '#c46bff'][i % 4], rough: 0.05, glow: 0.45, seg: 6, rows: 3, flat: true }); }
      if (R > 0.55) k.place({ at: [x + (x < 0 ? 0.42 : -0.42) * R, y + H * 0.5, z + 0.3 * R], rot: [0.5, 0, x < 0 ? -0.45 : 0.45] }, () => k.loft([[0, 0.075, 0.075], [0.015, 0.07, 0.07], [0.03, 0.02, 0.02], [0.11, 0.018, 0.018], [0.14, 0.05, 0.05], [0.24, 0.09, 0.09], [0.24, 0.078, 0.078], [0.15, 0.03, 0.03]], { seg: 18, ...GOLD }));
    });
    /* Jars in the corners by the way out. */
    for (const [x, z, q, c] of [[-3.7, 5.1, 1, cloth], [-3.15, 5.35, 0.7, stone], [3.75, 5.15, 0.9, cloth], [3.2, 5.4, 0.62, stone]]) { k.place({ at: [x, 0, z], scale: q }, () => { k.loft([[0, 0.16, 0.16], [0.03, 0.17, 0.17], [0.3, 0.3, 0.3], [0.52, 0.26, 0.26], [0.66, 0.13, 0.13], [0.74, 0.12, 0.12], [0.79, 0.17, 0.17], [0.79, 0.14, 0.14], [0.7, 0.09, 0.09]], { seg: 24, rough: 0.4, color: c, dim: 0.9 }); k.loft([[0.33, 0.302, 0.302], [0.42, 0.292, 0.292]], { seg: 24, open: true, ...GOLD }); }); }
  }
  const TORCHES = [[-1, 2.7], [1, 2.7], [-1, -3.1], [1, -3.1]];

  /* The chest looks at you. Its lid is a thing of its own, so that it can open. */
  const HALF = 0.68, DEEP = 0.42, HIGH = 0.5;
  function chestBox(k) {
    const wood = (i) => ({ color: ['#6d4220', '#7a4b26', '#62391b'][i % 3], rough: 0.8 });
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) k.box(HALF * 2, HIGH / 4 - 0.008, 0.05, { at: [0, (i + 0.5) * (HIGH / 4), s * (DEEP - 0.025)], bevel: 0.008, ...wood(i + (s > 0 ? 1 : 0)) });
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) k.box(0.05, HIGH / 4 - 0.008, DEEP * 2 - 0.08, { at: [s * (HALF - 0.025), (i + 0.5) * (HIGH / 4), 0], bevel: 0.008, ...wood(i) });
    k.box(HALF * 2 - 0.06, 0.04, DEEP * 2 - 0.06, { at: [0, 0.02, 0], ...DARK });
    for (const s of [1, -1]) { for (const x of [HALF - 0.03, 0.34]) { k.box(0.07, HIGH + 0.012, 0.02, { at: [s * x, HIGH / 2, DEEP + 0.004], bevel: 0.005, ...GOLD }); for (const y of [0.08, 0.42]) k.ball(0.016, { at: [s * x, y, DEEP + 0.016], ...GOLD, seg: 8, rows: 5 }); } k.box(0.02, HIGH + 0.012, 0.07, { at: [s * (HALF + 0.004), HIGH / 2, 0], bevel: 0.005, ...GOLD }); k.tube([[s * (HALF + 0.01), 0.32, -0.12], [s * (HALF + 0.07), 0.27, -0.1], [s * (HALF + 0.07), 0.27, 0.1], [s * (HALF + 0.01), 0.32, 0.12]], 0.014, { ...GOLD, seg: 7 }); }
    k.box(HALF * 2 + 0.02, 0.05, 0.02, { at: [0, HIGH - 0.025, DEEP + 0.006], bevel: 0.005, ...GOLD }); k.box(HALF * 2 + 0.02, 0.05, 0.02, { at: [0, 0.03, DEEP + 0.006], bevel: 0.005, ...GOLD });
    /* Full to the rim. */
    k.loft([[0.3, HALF - 0.07, DEEP - 0.07], [HIGH - 0.06, HALF - 0.08, DEEP - 0.08], [HIGH + 0.02, HALF * 0.6, DEEP * 0.55], [HIGH + 0.05, 0.05, 0.04]], { seg: 24, paint: (x, y, z) => ({ color: '#ffb32a', rough: 0.3, metal: 0.4, glow: 0.35, dim: 0.75 + 0.25 * Math.sin(x * 43) * Math.sin(z * 51) }) });
  }
  function chestLid(k) {
    const n = 7, R = DEEP, wood = (i) => ({ color: ['#6d4220', '#7a4b26', '#62391b'][i % 3], rough: 0.8 });
    k.place({ at: [0, 0, R] }, () => {
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI, w = (Math.PI * R) / n; k.place({ at: [0, Math.sin(a) * R * 0.8, Math.cos(a) * R], rot: [Math.PI / 2 - Math.atan2(Math.sin(a) * 0.8, Math.cos(a)) + 0, 0, 0] }, () => { k.box(HALF * 2, 0.04, w * 0.95, { bevel: 0.008, ...wood(i) }); for (const s of [1, -1]) for (const x of [HALF - 0.03, 0.34]) k.box(0.07, 0.056, w * 1.04, { at: [s * x, 0, 0], bevel: 0.005, ...GOLD }); }); }
      const half = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * (R - 0.01), Math.sin(a) * (R - 0.01) * 0.8]; });
      for (const s of [1, -1]) k.slab(half, 0.04, { at: [s * (HALF - 0.022), 0, 0], rot: [0, Math.PI / 2, 0], bevel: 0.006, ...wood(1) });
      k.box(HALF * 2 + 0.02, 0.045, 0.022, { at: [0, 0.02, R + 0.008], bevel: 0.005, ...GOLD });
      k.slab([[-0.09, 0.06], [0.09, 0.06], [0.09, -0.08], [0, -0.15], [-0.09, -0.08]], 0.03, { at: [0, 0.02, R + 0.022], bevel: 0.008, ...GOLD }); k.can(0.02, 0.02, 0.006, { at: [0, 0.012, R + 0.04], rot: [Math.PI / 2, 0, 0], seg: 12, ...DARK }); k.box(0.014, 0.05, 0.006, { at: [0, -0.02, R + 0.04], bevel: 0.002, ...DARK });
    });
  }

  const coinShape = () => { const k = new CS.Sculpt(); k.loft([[-0.007, 0.046, 0.046], [-0.007, 0.05, 0.05], [0.007, 0.05, 0.05], [0.007, 0.046, 0.046], [0.004, 0.038, 0.038]], { seg: 12, color: '#ffbf38', rough: 0.24, metal: 0.45, glow: 0.12 }); return k.geometry(); };
  /* What the golden statue mirrors: a dark room with warm lamps in it. */
  function gleam(hue) {
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128);
    [[0, '#5a4630'], [0.35, '#a8834e'], [0.5, '#6b4c2a'], [0.56, '#1f150c'], [1, '#33241a']].forEach(([a, b]) => l.addColorStop(a, b)); g.fillStyle = l; g.fillRect(0, 0, 256, 128);
    for (const [x, y, r, q] of [[64, 34, 26, '#fff0cf'], [150, 26, 20, '#ffe2ae'], [214, 42, 24, hue], [18, 46, 16, hue], [104, 52, 12, '#ffd08a']]) { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, q); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 256, 128); }
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; return t;
  }
  const flameLook = () => new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 q; varying float seed; void main() { q = uv; seed = modelMatrix[3][0] * 3.1 + modelMatrix[3][2]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; varying float seed; uniform float time;
      void main() { float t = time * 5.0 + seed, y = q.y, x = (q.x - 0.5) * 2.0 + 0.3 * y * sin(y * 7.0 - t * 1.6) + 0.12 * y * sin(y * 17.0 - t * 2.7), w = 0.62 * sqrt(max(y, 0.0) * 4.0) * (1.0 - y) + 0.02, k = smoothstep(w, w * 0.25, abs(x)) * smoothstep(1.0, 0.7, y) * smoothstep(0.0, 0.06, y);
        vec3 c = mix(vec3(1.9, 0.5, 0.06), vec3(2.2, 1.5, 0.6), smoothstep(0.3, 1.0, k * (1.15 - y))); gl_FragColor = vec4(c * k, 1.0); }`,
  });
  const gateLook = (hue) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, tint: { value: new T.Color(hue) } },
    vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; uniform float time; uniform vec3 tint;
      void main() { vec2 p = q - vec2(0.0, 0.1); float r = length(p * vec2(1.0, 0.72)), a = atan(p.y, p.x), s = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - time * 2.2), s2 = 0.5 + 0.5 * sin(a * 5.0 - r * 14.0 + time * 3.1);
        vec3 c = tint * (0.35 + 0.8 * s * s2) + vec3(1.0, 0.95, 0.8) * smoothstep(0.75, 0.0, r) * 1.2; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  /* The name of each map below its shelf, and what stands on the statue. */
  function signs(found, map) {
    const ids = Object.keys(CS.SECRETS), W = 1024, H = 1024, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), p = [], u = [], t = [];
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const sign = (i, text, color, at, turn, w, h) => {
      const x = (i % 3) * 341, y = Math.floor(i / 3) * 128, n = p.length / 3, cos = Math.cos(turn), sin = Math.sin(turn);
      let size = 58; do { g.font = `800 ${size}px Archivo, sans-serif`; size -= 3; } while (g.measureText(text).width > 322 && size > 20);
      g.fillStyle = color; g.fillText(text, x + 170, y + 66);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(at[0] + (a * w * cos) / 2, at[1] + (b * h) / 2, at[2] - (a * w * sin) / 2); u.push((x + 170 + a * 168) / W, 1 - (y + 64 - b * 63) / H); }
      t.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    ids.slice(0, SHELVES.length).forEach((id, i) => { const [s, z] = SHELVES[i], on = found.includes(id); sign(i, on ? CS.MAPS[id].name : '?', on ? '#ffd978' : '#8f8a80', [s * (X - 0.012), 1.62 + (on ? 0.12 : -0.2), z], -s * (Math.PI / 2), 0.84, 0.31); });
    sign(23, CS.BOSSES[map].name, '#4a2c08', [0, 0.665, STAND + 0.563], 0, 0.86, 0.32);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); geo.setIndex(t);
    const map2 = new T.CanvasTexture(c); map2.colorSpace = T.SRGBColorSpace; map2.anisotropy = 4;
    return new T.Mesh(geo, new T.MeshBasicMaterial({ map: map2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }

  CS.Vault = class Vault {
    /* found: the maps whose room you know already. */
    constructor(map, found, quality) {
      const [, glow, stone] = STYLE[map] || STYLE.arena, r = CS.random(77), scene = (this.scene = new T.Scene()), sharp = CS.QUALITY[quality].shadow > 512, trash = (this.trash = []);
      const stuff = (this.stuff = CS.surface({ scale: 1, bump: 0.8 })), mesh = (fn, cast = true) => { const k = new CS.Sculpt(); fn(k); const geo = k.geometry(), m = new T.Mesh(geo, stuff); m.castShadow = cast && sharp; m.receiveShadow = sharp; trash.push(geo); scene.add(m); return m; };
      scene.background = new T.Color('#0b0806');
      this.camera = new T.PerspectiveCamera(62, 1, 0.05, 40);
      this.camera.rotation.order = 'YXZ';
      this.t = 0; this.open = -1; this.coins = [];
      mesh((k) => walls(k, stone, r), false); mesh((k) => dress(k, map, r));
      this.chest = mesh(chestBox); this.lid = mesh(chestLid);
      this.chest.position.set(0, 0.3, CHEST); this.lid.position.set(0, 0.3 + HIGH, CHEST - DEEP);
      /* The golden cameras you have shot. */
      const ids = Object.keys(CS.SECRETS), mine = ids.map((id, i) => [id, i]).filter(([id, i]) => found.includes(id) && SHELVES[i]), k = new CS.Sculpt(), at = new T.Object3D();
      CS.filmCamera(k); this.shape = k.geometry(); trash.push(this.shape);
      if (mine.length) { const all = new T.InstancedMesh(this.shape, stuff, mine.length); mine.forEach(([, i], n) => { const [s, z] = SHELVES[i]; at.position.set(s * (X - 0.22), 1.236, z); at.rotation.set(0, -s * (Math.PI / 2) + s * 0.35, 0); at.scale.setScalar(0.72); at.updateMatrix(); all.setMatrixAt(n, at.matrix); }); all.castShadow = sharp; all.receiveShadow = sharp; scene.add(all); trash.push(all); }
      /* Loose coins on and around the heaps. */
      const coin = (this.coin = coinShape()), list = []; trash.push(coin);
      for (const [x, z, R, H] of HEAPS) for (let i = 0; i < Math.round(R * (sharp ? 120 : 60)); i++) { const a = r() * TAU, u = Math.sqrt(r()) * 1.28, q = R * u, y = ground(x, z); if (Math.abs(x + Math.sin(a) * q) > X - 0.1) continue; list.push([x + Math.sin(a) * q, u < 1 ? y + H * (1 - u ** 1.3) + 0.016 : ground(x + Math.sin(a) * q, z + Math.cos(a) * q) + 0.01, z + Math.cos(a) * q, u < 1 ? (r() - 0.5) * 1.1 : 0, r() * 6, u < 1 ? (r() - 0.5) * 1.1 : 0]); }
      const loose = new T.InstancedMesh(coin, stuff, list.length); list.forEach(([x, y, z, a, b, c], n) => { at.position.set(x, y, z); at.rotation.set(a, b, c); at.scale.setScalar(0.85 + (n % 5) * 0.07); at.updateMatrix(); loose.setMatrixAt(n, at.matrix); }); loose.receiveShadow = sharp; scene.add(loose); trash.push(loose);
      /* The ones that fly out of the chest. */
      this.fly = new T.InstancedMesh(coin, stuff, 70); this.fly.count = 0; this.fly.frustumCulled = false; scene.add(this.fly); trash.push(this.fly);
      /* The big one of this map, in gold. */
      const b = (this.boss = new CS.Body('boss', CS.PLACES.indexOf(map))), high = b.mesh.geometry.boundingBox || (b.mesh.geometry.computeBoundingBox(), b.mesh.geometry.boundingBox);
      b.mesh.material.dispose(); b.mesh.material = new T.MeshStandardMaterial({ color: '#ffb436', metalness: 0.82, roughness: 0.24, envMap: (this.sheen = gleam(glow)), envMapIntensity: 1.5 }); b.mesh.castShadow = sharp;
      const size = Math.min(2.35 / (high.max.y - high.min.y), 2.3 / (high.max.x - high.min.x)); b.mesh.scale.setScalar(size); b.root.position.set(0, 0.96 - high.min.y * size, STAND); scene.add(b.root);
      if (b.bones.head) b.bones.head.rotation.x = 0.12;
      if (this.sign = signs(found, map)) scene.add(this.sign);
      /* Fire, and the way out. */
      this.flame = flameLook(); const tongue = new T.PlaneGeometry(0.34, 0.62).translate(0, 0.27, 0); trash.push(tongue, this.flame);
      this.flames = TORCHES.map(([s, z]) => { const m = new T.Mesh(tongue, this.flame); m.position.set(s * (X - 0.45), 1.93, z); scene.add(m); return m; });
      const arch = new T.Shape(); arch.moveTo(-0.98, -1.4); arch.lineTo(0.98, -1.4); arch.lineTo(0.98, 0); arch.absellipse(0, 0, 0.98, 0.88, 0, Math.PI, false); arch.lineTo(-0.98, -1.4);
      const gate = (this.gate = new T.Mesh(new T.ShapeGeometry(arch, 20), gateLook(glow))); gate.position.set(0, 1.42, FRONT - 0.02); gate.rotation.y = Math.PI; scene.add(gate); trash.push(gate.geometry, gate.material);
      /* Light. */
      const lamp = (color, power, far, x, y, z) => { const l = new T.PointLight(color, power, far, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
      scene.add(new T.HemisphereLight('#8f9dc4', '#3b2a1a', 0.9));
      this.fires = [lamp('#ff9d4a', 11, 12, -3.5, 2.5, 1.6), lamp('#ff9d4a', 11, 12, 3.5, 2.5, 1.6)]; this.back = lamp(glow, 7, 8, 0, 1.5, BACK + 0.55); this.way = lamp(glow, 5, 7, 0, 1.6, FRONT - 0.8); this.shine = lamp('#ffc860', 0, 7, 0, 1.15, CHEST + 0.15);
      const spot = new T.SpotLight('#ffe9c4', 95, 14, 0.62, 0.7, 1.5); spot.position.set(0.7, 4.0, 0.7); spot.target.position.set(0, 0.9, -4.7); if (sharp) { spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 11; spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; } scene.add(spot, spot.target); this.spot = spot;
      /* Dust in the light. */
      const n = 70, dust = new Float32Array(n * 3); for (let i = 0; i < n; i++) { dust[i * 3] = (r() - 0.5) * 7; dust[i * 3 + 1] = 0.4 + r() * 3; dust[i * 3 + 2] = -5 + r() * 9; }
      this.dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3)), new T.PointsMaterial({ color: '#ffdf9a', size: 0.014, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); scene.add(this.dust); trash.push(this.dust.geometry, this.dust.material);
      this.me = { x: 0, y: 0, z: 4.3, vx: 0, vy: 0, vz: 0, up: true };
    }

    /* Walking about in here. ctl: where you push, yaw: where you look. */
    walk(dt, ctl, yaw, quick) {
      const p = this.me, push = Math.min(1, Math.hypot(ctl.x, ctl.y)), len = Math.hypot(ctl.x, ctl.y) || 1, speed = 3.5 * quick * push * (ctl.run && ctl.y > 0.35 ? 1.45 : 1), s = Math.sin(yaw), c = Math.cos(yaw), x = ctl.x / len, y = ctl.y / len, grip = p.up ? 13 : 3;
      p.vx = damp(p.vx, (x * c - y * s) * speed, grip, dt); p.vz = damp(p.vz, (-x * s - y * c) * speed, grip, dt);
      const x0 = p.x, z0 = p.z;
      for (const [a, v] of [['x', p.vx], ['z', p.vz]]) { const was = p[a]; p[a] += v * dt; if (!this.free(p.x, p.z, p.y)) { p[a] = was; } }
      const floor = ground(p.x, p.z);
      if (p.up && p.vy <= 0) p.y = damp(p.y, floor, 16, dt);
      else { p.vy -= 14 * dt; p.y += p.vy * dt; if (p.y <= floor) { p.y = floor; p.vy = 0; p.up = true; } }
      return Math.hypot(p.x - x0, p.z - z0);
    }
    hop() { const p = this.me; if (p.up) { p.vy = 5.2; p.up = false; return true; } return false; }
    free(x, z, y) {
      if (Math.abs(x) > X - 0.85 || z < BACK + 0.4 || z > FRONT - 0.32) return false;
      if (Math.abs(x) < HALF + 0.34 && Math.abs(z - CHEST) < DEEP + 0.34) return false;
      if (Math.abs(x) < 1.2 && z < STAND + 0.98) return false;
      return HEAPS.every(([a, b, R]) => Math.hypot(x - a, z - b) > R * 0.86 + 0.2) && y < 9;
    }
    get near() { const { x, z } = this.me; return Math.hypot(x, z - CHEST) < 1.95; }
    get out() { return this.me.z > FRONT - 0.75 && Math.abs(this.me.x) < 1; }
    /* The lid goes up and the coins come out. */
    unlock() { if (this.open >= 0) return; this.open = 0; this.coins = Array.from({ length: 70 }, (_, i) => ({ x: (Math.random() - 0.5) * 0.9, y: 0.3 + HIGH, z: CHEST + (Math.random() - 0.4) * 0.4, vx: (Math.random() - 0.5) * 2.6, vy: 3.6 + Math.random() * 2.6, vz: 0.3 + Math.random() * 2.6, a: Math.random() * 6, b: Math.random() * 6, spin: 5 + Math.random() * 9, wait: 0.35 + i * 0.012, life: 0 })); }

    step(dt) {
      const t = (this.t += dt), flick = (n) => 1 + 0.16 * Math.sin(t * 9 + n) * Math.sin(t * 5.3 + n * 2) + 0.07 * Math.sin(t * 23 + n);
      this.flame.uniforms.time.value = this.gate.material.uniforms.time.value = t;
      this.fires.forEach((l, i) => { l.intensity = 11 * flick(i * 4); }); this.way.intensity = 5 + Math.sin(t * 2) * 0.8;
      this.dust.rotation.y = Math.sin(t * 0.05) * 0.12; this.dust.position.y = Math.sin(t * 0.23) * 0.16;
      if (this.open >= 0) {
        this.open += dt;
        const k = clamp(this.open / 0.75, 0, 1), e = 1 - (1 - k) ** 3;
        this.lid.rotation.x = -1.95 * e + 0.12 * Math.sin(Math.min(1, this.open / 1.3) * 9) * (1 - Math.min(1, this.open / 1.3));
        this.shine.intensity = 12 * e * (0.72 + 0.28 * Math.exp(-this.open * 0.9)) * flick(9);
      }
      const at = this.spare || (this.spare = new T.Object3D()), p = this.me; let n = 0;
      for (const c of this.coins) {
        c.life += dt; const u = c.life - c.wait; if (u < 0) continue;
        if (u < 1.35) { c.vy -= 11 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const g = ground(c.x, c.z) + 0.03; if (c.y < g) { c.y = g; c.vy *= -0.42; c.vx *= 0.6; c.vz *= 0.6; } if (Math.abs(c.x) > X - 0.3) c.vx *= -1; }
        else if (!c.gone) { const q = 1 - Math.exp(-7 * dt); c.x += (p.x - c.x) * q; c.y += (p.y + 0.7 - c.y) * q; c.z += (p.z - c.z) * q; if (Math.hypot(p.x - c.x, p.z - c.z) < 0.62) c.gone = true; }
        if (c.gone) continue;
        at.position.set(c.x, c.y, c.z); at.rotation.set(c.a + c.spin * Math.min(u, 1.6), c.b, c.spin * 0.3 * Math.min(u, 1.6)); at.scale.setScalar(1.15); at.updateMatrix(); this.fly.setMatrixAt(n++, at.matrix);
      }
      this.fly.count = n; this.fly.instanceMatrix.needsUpdate = true;
    }
    /* real: the camera of the game outside. This one looks the same way, but stands in the room. lift: how high your eyes are. */
    draw(renderer, real, lift) {
      const c = this.camera, p = this.me;
      c.fov = real.fov; c.aspect = real.aspect; c.quaternion.copy(real.quaternion); c.position.set(p.x, p.y + lift, p.z); c.updateProjectionMatrix();
      for (const f of this.flames) f.rotation.y = Math.atan2(p.x - f.position.x, p.z - f.position.z);
      renderer.render(this.scene, c);
    }
    dispose() { for (const q of this.trash) q.dispose(); this.stuff.dispose(); this.spot.dispose(); this.boss.mesh.material.dispose(); this.sheen.dispose(); this.boss.mesh.skeleton.dispose(); this.sign.geometry.dispose(); this.sign.material.map.dispose(); this.sign.material.dispose(); }
  };
})();
