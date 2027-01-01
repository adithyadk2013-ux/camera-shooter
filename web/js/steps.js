/* Camera Shooter - footprints, new in version 4.4: what you leave behind wherever you walk. Paws, flowers that grow, fire, ice,
   a rainbow. Everybody sees them, they are gone after a few seconds, and they do nothing at all. Only for show.
   All prints lie flat on the floor and are one draw. What grows out of them (flowers, ice, hearts, stars) is one draw each. */
(function () {
  const CS = window.CS, T = window.THREE, { sin, cos, abs, min, max, PI, hypot, floor, random } = Math, { clamp } = CS, rand = (a, b) => a + random() * (b - a), TAU = PI * 2;

  /* cell: its picture. size: in metres. life: in seconds. glow: how much it shines by itself. every: how far apart two steps are.
     tints: the colours take turns. grows: a little thing that comes out of the floor. long: lies there like a ribbon. */
  CS.PRINTS = {
    't-paws': { cell: 0, size: 0.44, life: 7, glow: 0.15 },
    't-paint': { cell: 1, size: 0.54, life: 8, glow: 0.25, tints: ['#ff3b5c', '#ffb400', '#25c2ff', '#35d45a', '#b65cff'] },
    't-flowers': { cell: 2, size: 0.64, life: 7, glow: 0.1, grows: 'flower', n: 2 },
    't-bubbles': { cell: 3, size: 0.59, life: 5, glow: 0.35 },
    't-hearts': { cell: 4, size: 0.56, life: 5, glow: 0.45, grows: 'heart', n: 1, up: 0.55, turn: 2.6 },
    't-ice': { cell: 5, size: 0.84, life: 7, glow: 0.55, grows: 'ice', n: 3 },
    't-fire': { cell: 6, size: 0.59, life: 5, glow: 1.9 },
    't-neon': { cell: 7, size: 0.79, life: 6.5, glow: 1.25, tints: ['#19e8ff', '#ff2fd0', '#8dff3a', '#ffd21c', '#8a6bff'] },
    't-stars': { cell: 8, size: 0.79, life: 5.5, glow: 1.1, grows: 'star', n: 1, up: 0.4, turn: 3.4 },
    't-rainbow': { cell: 9, size: 0.79, life: 5, glow: 0.3, every: 0.34, long: true },
    't-bolt': { cell: 10, size: 0.92, life: 3.6, glow: 2 },
  };
  const EVERY = 0.84, WIDE = 0.14, CELLS = 4;

  /* ================= the pictures ================= */
  const paint = (g) => {
    const s = 128, r = CS.random(44), at = (n, fn) => { g.save(); g.beginPath(); g.rect((n % CELLS) * s, floor(n / CELLS) * s, s, s); g.clip(); g.translate((n % CELLS) * s + s / 2, floor(n / CELLS) * s + s / 2); fn(); g.restore(); };
    const egg = (x, y, a, b, turn = 0) => { g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill(); }, soft = (x, y, d, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, d); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-s / 2, -s / 2, s, s); };
    /* A shoe seen from above, toes up. */
    const sole = (k = 0) => { g.beginPath(); g.moveTo(-15 - k, -14); g.bezierCurveTo(-19 - k, -40 - k, -8, -52 - k, 3, -52 - k); g.bezierCurveTo(18 + k, -50 - k, 21 + k, -28, 16 + k, -8); g.bezierCurveTo(13 + k, 2, 13 + k, 6, 13 + k, 12); g.lineTo(-12 - k, 12); g.bezierCurveTo(-11 - k, 4, -13 - k, -4, -15 - k, -14); g.closePath(); }, heel = (k = 0) => { g.beginPath(); g.moveTo(-12 - k, 20 - k); g.lineTo(13 + k, 20 - k); g.bezierCurveTo(16 + k, 38, 12 + k, 52 + k, 1, 52 + k); g.bezierCurveTo(-12 - k, 52 + k, -15 - k, 38, -12 - k, 20 - k); g.closePath(); };
    const star = (x, y, a, b = a * 0.42, turn = 0, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const w = (i * PI) / n + turn, d = i % 2 ? b : a; g.lineTo(x + sin(w) * d, y - cos(w) * d); } g.closePath(); g.fill(); };
    const heart = (x, y, k, turn) => { g.save(); g.translate(x, y); g.rotate(turn); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; g.lineTo(k * sin(a) ** 3, -k * (0.84 * cos(a) - 0.32 * cos(2 * a) - 0.13 * cos(3 * a) - 0.06 * cos(4 * a))); } g.closePath(); g.fill(); g.restore(); };
    at(0, () => { for (const [c, k] of [['rgba(60,24,30,0.85)', 4], ['#ffb3c4', 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -8 - k); g.bezierCurveTo(22 + k, -8 - k, 34 + k, 22, 26 + k, 36 + k); g.bezierCurveTo(16, 46 + k, 8, 36 + k, 0, 36 + k); g.bezierCurveTo(-8, 36 + k, -16, 46 + k, -26 - k, 36 + k); g.bezierCurveTo(-34 - k, 22, -22 - k, -8 - k, 0, -8 - k); g.fill(); for (const [x, y, t] of [[-35, -8, -0.5], [-14, -33, -0.14], [14, -33, 0.14], [35, -8, 0.5]]) egg(x, y, 10 + k, 15 + k, t); } g.fillStyle = 'rgba(255,255,255,0.5)'; egg(-7, 6, 9, 5, -0.4); });
    at(1, () => { g.fillStyle = '#fff'; for (let i = 0; i < 15; i++) { const a = r() * TAU, d = 38 + r() * 20; egg(sin(a) * d * 0.9, cos(a) * d, 2 + r() * 5, 2 + r() * 5); } sole(3); g.fill(); heel(3); g.fill(); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = -42; y < 4; y += 9) g.fillRect(-13, y, 26, 3); for (let y = 28; y < 46; y += 8) g.fillRect(-9, y, 18, 3); g.fillStyle = 'rgba(255,255,255,0.9)'; });
    at(2, () => { const c = ['#3f8f2c', '#57ad38', '#2f7526']; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 40; g.fillStyle = c[i % 3]; egg(sin(a) * d, cos(a) * d, 5 + r() * 4, 11 + r() * 7, -a); } for (let i = 0; i < 11; i++) { const a = r() * TAU, d = 14 + r() * 36; g.fillStyle = ['#ff8fc0', '#ffe25a', '#ffffff'][i % 3]; for (let j = 0; j < 5; j++) egg(sin(a) * d + sin(j * 1.257) * 3.4, cos(a) * d + cos(j * 1.257) * 3.4, 2.6, 2.6); g.fillStyle = '#ffb000'; egg(sin(a) * d, cos(a) * d, 2, 2); } });
    at(3, () => { for (let i = 0; i < 30; i++) { const a = r() * TAU, d = r() ** 0.7 * 44, k = 5 + r() * 11, x = sin(a) * d * 0.8, y = cos(a) * d, q = g.createRadialGradient(x, y, k * 0.3, x, y, k); q.addColorStop(0, 'rgba(190,235,255,0.14)'); q.addColorStop(0.72, 'rgba(206,232,255,0.34)'); q.addColorStop(0.92, 'rgba(255,255,255,0.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; egg(x, y, k, k); g.fillStyle = ['rgba(255,170,230,0.5)', 'rgba(150,255,230,0.5)'][i % 2]; egg(x + k * 0.3, y + k * 0.35, k * 0.2, k * 0.14, 0.7); g.fillStyle = '#fff'; egg(x - k * 0.35, y - k * 0.4, k * 0.17, k * 0.12, -0.7); } });
    at(4, () => { soft(0, 0, 62, '255,60,120', 0.5); for (const [x, y, k, t] of [[-4, 4, 33, -0.2], [30, -34, 14, 0.4], [-36, -32, 11, -0.5]]) { g.fillStyle = '#ff2f68'; heart(x, y, k, t); g.fillStyle = 'rgba(255,190,210,0.9)'; g.save(); g.translate(x, y); g.rotate(t); egg(-k * 0.45, -k * 0.38, k * 0.2, k * 0.12, -0.7); g.restore(); } });
    at(5, () => { soft(0, 0, 62, '170,226,255', 0.7); g.strokeStyle = '#f2fbff'; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * PI) / 3); g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -56); g.stroke(); g.lineWidth = 3; for (const [y, l] of [[-18, 11], [-31, 15], [-44, 9]]) { g.beginPath(); g.moveTo(-l, y - l * 0.75); g.lineTo(0, y); g.lineTo(l, y - l * 0.75); g.stroke(); } g.restore(); } });
    at(6, () => { soft(0, 0, 63, '255,90,10', 0.62); g.fillStyle = 'rgba(40,10,4,0.92)'; sole(4); g.fill(); heel(4); g.fill(); const q = g.createLinearGradient(0, -52, 0, 52); q.addColorStop(0, '#ffdf5a'); q.addColorStop(0.5, '#ff7a14'); q.addColorStop(1, '#ffb42e'); g.fillStyle = q; sole(-1); g.fill(); heel(-1); g.fill(); g.strokeStyle = 'rgba(60,8,0,0.75)'; g.lineWidth = 2.4; for (let i = 0; i < 9; i++) { let x = rand2(r, -14, 14), y = rand2(r, -46, 44); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 3; j++) { x += rand2(r, -10, 10); y += rand2(r, -10, 10); g.lineTo(x, y); } g.stroke(); } });
    at(7, () => { soft(0, 0, 63, '255,255,255', 0.34); g.strokeStyle = '#fff'; g.lineJoin = 'round'; for (const [w, a] of [[9, 0.3], [4, 1]]) { g.lineWidth = w; g.globalAlpha = a; sole(-3); g.stroke(); heel(-3); g.stroke(); } g.lineWidth = 3; for (let y = -38; y < 2; y += 10) { g.beginPath(); g.moveTo(-9, y + 4); g.lineTo(1, y - 2); g.lineTo(10, y + 4); g.stroke(); } g.beginPath(); g.moveTo(-6, 36); g.lineTo(7, 36); g.stroke(); });
    at(8, () => { soft(0, 0, 62, '255,170,40', 0.42); g.fillStyle = '#ffc93a'; star(0, 4, 27, 12, 0.2); for (const [x, y, k, t] of [[-34, -26, 12, 0.5], [32, -32, 14, -0.2], [36, 26, 10, 0.3], [-30, 36, 13, 0.1]]) star(x, y, k, k * 0.42, t); g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const a = r() * TAU, d = 16 + r() * 42; star(sin(a) * d, cos(a) * d, 2 + r() * 4.5, 0.8, 0, 4); } });
    at(9, () => { ['#ff3a3a', '#ff9a1f', '#ffe62e', '#3ddb55', '#2fa4ff', '#9a5cff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(-48 + i * 16, -64, 16.6, 128); }); });
    at(10, () => { soft(0, 0, 63, '30,90,255', 0.62); const fork = (x, y, a, l, w) => { if (w < 0.8) return; for (let i = 0; i < 4; i++) { const nx = x + sin(a) * l, ny = y - cos(a) * l; for (const [k, c] of [[3.2, 'rgba(50,120,255,0.55)'], [1, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); } x = nx; y = ny; a += rand2(r, -0.9, 0.9); if (r() < 0.5) fork(x, y, a + (r() < 0.5 ? 0.9 : -0.9), l * 0.7, w * 0.6); w *= 0.82; } }; g.lineCap = 'round'; for (let i = 0; i < 6; i++) fork(0, 0, i * 1.05 + r() * 0.4, 14, 3.4); });
  };
  const rand2 = (r, a, b) => a + r() * (b - a);

  /* ================= what grows ================= */
  const GROW = {
    flower: [0, 1, 2].map((n) => (k) => {
      const c = [['#ff6fae', '#ffd23a'], ['#ffffff', '#ffb41c'], ['#8a7bff', '#fff07a']][n], high = [0.2, 0.15, 0.24][n];
      k.tube([[0, 0, 0], [0.012, high * 0.55, 0.008], [0, high, 0]], 0.0062, { color: '#3f9a33', rough: 0.7, seg: 6 }); for (const s of [1, -1]) k.ball([0.034, 0.005, 0.014], { at: [s * 0.032, high * 0.36, 0], rot: [0, 0, s * 0.5], color: '#4fb03c', rough: 0.7, seg: 9, rows: 6 });
      k.place({ at: [0, high, 0], rot: [0.42, 0, 0.12] }, () => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.ball([0.021, 0.006, 0.031], { at: [sin(a) * 0.036, 0.004, cos(a) * 0.036], rot: [0.28 * cos(a), a, -0.28 * sin(a)], color: c[0], rough: 0.55, glow: 0.18, seg: 10, rows: 6 }); } k.ball([0.018, 0.012, 0.018], { at: [0, 0.01, 0], color: c[1], rough: 0.5, glow: 0.3, seg: 10, rows: 7 }); });
    }),
    ice: [0, 1].map((n) => (k) => { for (let i = 0; i < 4; i++) { const a = i * 1.9 + n, h = [0.24, 0.15, 0.11, 0.17][(i + n) % 4], d = i ? 0.038 : 0; k.place({ at: [sin(a) * d, -0.01, cos(a) * d], rot: [cos(a) * (i ? 0.45 : 0.06), a, -sin(a) * (i ? 0.45 : 0.06)] }, () => { k.loft([[0, h * 0.15, h * 0.15], [h * 0.62, h * 0.13, h * 0.13], [h, 0.002, 0.002]], { seg: 6, crisp: true, color: '#a9e6ff', rough: 0.06, glow: 0.34 }); }); } }),
    heart: [(k) => { k.slab(CS.heartLine(0.078, 26), 0.042, { at: [0, 0.1, 0], bevel: 0.012, color: '#ff2f5e', rough: 0.25, glow: 0.5 }); }],
    star: [(k) => { k.slab(Array.from({ length: 10 }, (_, i) => { const a = (i * PI) / 5, l = i % 2 ? 0.034 : 0.076; return [sin(a) * l, cos(a) * l]; }), 0.034, { at: [0, 0.1, 0], bevel: 0.012, color: '#ffd035', rough: 0.25, metal: 0.3, glow: 0.9 }); }],
  };
  const geos = {}, grown = (kind) => geos[kind] || (geos[kind] = GROW[kind].map((fn) => { const k = new CS.Sculpt(); fn(k); return k.geometry(); }));
  let sheet = null;

  CS.Steps = class Steps {
    /* home: where the prints are drawn. fx: the sparks and the light that come with it. */
    constructor(home, fx, many = 150) {
      Object.assign(this, { home, fx, many, list: [], walks: new Map(), crops: {}, n: 0, t: 0 });
      const geo = new T.InstancedBufferGeometry(), A = (name, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(many * size), size).setUsage(T.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
      /* Cut into strips, so that a long print can go round a corner. */
      const P = [], I = []; for (let i = 0; i <= 4; i++) P.push(-0.5, 0, i / 4 - 0.5, 0.5, 0, i / 4 - 0.5); for (let i = 0; i < 4; i++) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); geo.setIndex(I);
      this.at = A('aAt', 4); this.how = A('aHow', 4); this.tint = A('aTint', 4); this.bent = A('aBend', 2);
      const stuff = new T.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
        blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
        uniforms: { ...CS.shared, tex: { value: sheet || (sheet = CS.drawTexture(128 * CELLS, 128 * CELLS, paint)) }, fogColor: { value: home.fog ? home.fog.color : new T.Color() }, fogDensity: { value: 0 }, uLight: fx.dull.mesh.material.uniforms.uLight },
        vertexShader: `
          /* aAt: where, and which way. aHow: picture, width, length, how much is left of it. aTint: colour, and how much it shines.
             aBend: how the two ends are cut, so that a ribbon goes round a bend without a gap. */
          attribute vec4 aAt, aHow, aTint; attribute vec2 aBend;
          varying vec2 vUv; varying vec4 vTint; varying float vLeft; varying vec3 vRay;
          void main() {
            float c = cos(aAt.w), s = sin(aAt.w); vec2 q = position.xz * aHow.yz; q.y += q.x * mix(aBend.x, aBend.y, position.z + 0.5);
            vec3 p = aAt.xyz + vec3(q.x * c + q.y * s, 0.0, q.y * c - q.x * s);
            vRay = p - cameraPosition;
            vUv = (vec2(position.x, -position.z) * 0.97 + 0.5 + vec2(mod(aHow.x, 4.0), 3.0 - floor(aHow.x / 4.0))) * 0.25;
            vTint = aTint; vLeft = aHow.w;
            gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0));
          }`,
        fragmentShader: `
          varying vec2 vUv; varying vec4 vTint; varying float vLeft; varying vec3 vRay;
          uniform sampler2D tex, uDetail; uniform vec3 fogColor, uLight; uniform float fogDensity, uTime;
          ${CS.fogMath.uniforms} ${CS.fogMath.tint} ${CS.fogMath.amount}
          void main() {
            vec4 m = texture2D(tex, vUv);
            float a = m.a * vLeft;
            if (a < 0.004) discard;
            vec3 c = m.rgb * vTint.rgb * mix(uLight, vec3(0.75 + vTint.w), clamp(vTint.w, 0.0, 1.0));
            gl_FragColor = vec4(mix(c, fogTint(normalize(vRay)), fogAmount(vRay, cameraPosition)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(1.0, 0.72, clamp(vTint.w - 1.0, 0.0, 1.0)));
          }`,
      });
      this.mesh = new T.Mesh(geo, stuff); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; geo.instanceCount = 0; this.mesh.visible = false; home.add(this.mesh);
      this.o = new T.Object3D(); this.ink = new T.Color();
    }
    /* Somebody walks. key: who. p: { x, y, z, size }, floor(x, z): how high the floor is there, or NaN where nothing can lie. */
    walk(key, id, p, floorOf) {
      const kind = CS.PRINTS[id]; let w = this.walks.get(key);
      if (!w) this.walks.set(key, (w = { x: p.x, z: p.z, far: 0, side: 1, px: p.x, pz: p.z }));
      const dx = p.x - w.x, dz = p.z - w.z, d = hypot(dx, dz); w.seen = this.t; w.x = p.x; w.z = p.z;
      if (d > 1.6) { w.far = 0; w.px = p.x; w.pz = p.z; return; }
      w.far += d; if (!kind || d < 1e-4) return;
      const big = p.size || 1, every = (kind.every || EVERY) * big; if (w.far < every) return;
      /* Which way: from where the last one was to here. */
      const ax = p.x - w.px, az = p.z - w.pz, l = hypot(ax, az), ux = l > 0.05 ? ax / l : dx / d, uz = l > 0.05 ? az / l : dz / d; w.far = 0; w.side = -w.side; const fx0 = w.px, fz0 = w.pz; w.px = p.x; w.pz = p.z;
      const side = kind.long ? 0 : w.side * WIDE * big, x = kind.long ? (p.x + fx0) / 2 : p.x + uz * side, z = kind.long ? (p.z + fz0) / 2 : p.z - ux * side, y = floorOf ? floorOf(x, z) : p.y; if (!(abs(y - p.y) < 0.2)) return;
      const turn = Math.atan2(-ux, -uz), q = this.put(id, x, y, z, turn, big, kind.long ? max(l, 0.1) : 0), last = w.last; w.last = q;
      if (kind.long && last && last.id === id && this.t - w.when < 1.2) { const b = Math.tan(clamp(CS.wrap(turn - last.turn), -1.7, 1.7) / 2); last.cut[0] = -b; q.cut[1] = b; }
      w.when = this.t;
    }
    /* One print. turn: which way the toes point, 0 is towards -z. */
    put(id, x, y, z, turn, big = 1, long = 0) {
      const kind = CS.PRINTS[id], n = this.n++, tints = kind.tints; if (this.list.length >= this.many) this.list.shift();
      const q = { id, kind, x, y: y + 0.012 + (n % 7) * 0.0006, z, turn, w: kind.size * big, l: long || kind.size * big, age: 0, life: kind.life, tint: tints ? tints[n % tints.length] : '#ffffff', grows: [], cut: [0, 0], soon: random() * 0.1 };
      if (kind.grows) for (let i = 0; i < kind.n; i++) { const a = n * 2.4 + i * 2.6, d = kind.n > 1 ? kind.size * big * (0.13 + 0.16 * ((n + i) % 3) / 2) : 0; q.grows.push({ x: x + sin(a) * d, z: z + cos(a) * d, kind: (n + i) % GROW[kind.grows].length, turn: a, size: big * (0.82 + ((n * 7 + i * 5) % 5) * 0.09), wait: i * 0.09 }); }
      this.list.push(q);
      if (id === 't-bolt') { this.fx.glow(x, y + 0.1, z, 1.6, [0.7, 1.5, 3.2], 0.9); this.fx.spark(x, y + 0.06, z, [0, 0.8, 0], 5, [1.2, 2, 3.4], 2.6); q.soon = 0; }
      if (id === 't-paint') this.fx.spark(x, y + 0.05, z, [0, 0.5, 0], 3, this.ink.set(q.tint).toArray(), 1.6);
      return q;
    }
    /* Little things in the air over a print. near: nobody looks at what is far away. */
    air(q, dt, left) {
      const { fx } = this, { lit } = fx, C = CS.Fx.CELL, { x, y, z } = q; if ((q.soon -= dt) > 0) return;
      if (q.id === 't-fire') { q.soon = 0.085 / max(0.3, fx.many); const s = 0.13 + 0.1 * left; fx.lick(x + rand(-0.06, 0.06), y + 0.05, z + rand(-0.1, 0.1), s, 0.5 * left); if (random() < 0.12) fx.spark(x, y + 0.08, z, [0, 1, 0], 1, [3, 1.3, 0.3], 2); }
      else if (q.id === 't-bubbles') { q.soon = rand(0.35, 0.8); const s = rand(0.05, 0.13); lit.add({ x: x + rand(-0.12, 0.12), y: y + 0.05, z: z + rand(-0.12, 0.12), vx: rand(-0.12, 0.12), vy: rand(0.25, 0.55), vz: rand(-0.12, 0.12), life: rand(1, 2), size: s, r: 0.65, g: 1.05, b: 1.35, a: 0.8, cell: C.ring, spin: 0, fade: 0.4 }); }
      else if (q.id === 't-stars') { q.soon = rand(0.12, 0.3); lit.add({ x: x + rand(-0.24, 0.24), y: y + 0.04, z: z + rand(-0.24, 0.24), vy: rand(0.15, 0.5), life: rand(0.5, 1.1), size: rand(0.02, 0.05), r: 2.6, g: 1.9, b: 0.8, a: left, cell: C.flash, fade: 2, turn: 0.4 }); }
      else if (q.id === 't-ice') { q.soon = rand(0.3, 0.7); lit.add({ x: x + rand(-0.2, 0.2), y: y + rand(0.05, 0.2), z: z + rand(-0.2, 0.2), vy: rand(0.03, 0.12), life: rand(0.5, 1), size: rand(0.014, 0.03), r: 1.5, g: 2.2, b: 2.8, a: 0.8 * left, cell: C.flash, fade: 2 }); }
      else if (q.id === 't-bolt') { q.soon = rand(0.1, 0.5); const a = random() * TAU, d = rand(0.18, 0.4), h = rand(0.1, 0.34); let p = [x, y + 0.03, z]; for (let i = 1; i <= 4; i++) { const k = i / 4, n = [x + sin(a) * d * k + rand(-0.05, 0.05), y + 0.03 + sin(k * PI) * h, z + cos(a) * d * k + rand(-0.05, 0.05)]; for (const [s, al] of [[0.05, 0.3], [0.013, 1]]) lit.add({ x: (p[0] + n[0]) / 2, y: (p[1] + n[1]) / 2, z: (p[2] + n[2]) / 2, lx: n[0] - p[0], ly: n[1] - p[1], lz: n[2] - p[2], size: s, life: 0.09, r: 1.3, g: 2.3, b: 3.4, a: al * left, cell: C.line, spin: 0 }); p = n; } }
      else q.soon = 9;
    }
    /* same(q): is the floor still there? eye: who looks. */
    update(dt, eye, same) {
      this.t += dt; const A = this.at.array, H = this.how.array, C = this.tint.array, { ink, o } = this, keep = [], crops = {}, t = this.t; let n = 0, turn = floor(t * 60) % 12;
      for (const q of this.list) {
        q.age += dt; if (q.age >= q.life) continue;
        if (same && (keep.length + turn) % 12 === 0 && q.life - q.age > 0.3 && !same(q)) q.life = q.age + 0.3;
        keep.push(q); const { kind } = q, left = clamp((q.life - q.age) / min(1.4, q.life * 0.4), 0, 1), come = min(1, q.age / 0.12), pulse = q.id === 't-bolt' ? 0.55 + 0.45 * abs(sin(t * 19 + q.x * 7)) * (random() < 0.12 ? 0.3 : 1) : q.id === 't-neon' ? 0.86 + 0.14 * sin(t * 4 - n) : q.id === 't-fire' ? 0.8 + 0.2 * sin(t * 11 + q.z * 9) : 1;
        const i = n * 4, s = kind.long ? 1 : 0.7 + 0.3 * come; A[i] = q.x; A[i + 1] = q.y; A[i + 2] = q.z; A[i + 3] = q.turn; H[i] = kind.cell; H[i + 1] = q.w * s; H[i + 2] = q.l * s; H[i + 3] = left * come * (kind.long ? 0.85 : 0.96); ink.set(q.tint); C[i] = ink.r; C[i + 1] = ink.g; C[i + 2] = ink.b; C[i + 3] = kind.glow * pulse; this.bent.array[n * 2] = q.cut[0]; this.bent.array[n * 2 + 1] = q.cut[1]; n++;
        if (dt && left > 0.2 && (!eye || hypot(q.x - eye.x, q.z - eye.z) < 16)) this.air(q, dt, left);
        for (const g of q.grows) {
          const a = q.age - 0.08 - g.wait; if (a <= 0) continue;
          const c = crops[kind.grows] || (crops[kind.grows] = GROW[kind.grows].map(() => 0)), all = this.crop(kind.grows), m = all[g.kind]; if (c[g.kind] >= m.count0) continue;
          let k = min(1, a / 0.32); k = 1 - (1 - k) ** 3 * cos(k * 5); let up = 0, spin = g.turn;
          if (kind.up) { const all2 = 1.7, h = a / all2; if (h >= 1) continue; up = kind.up * (1 - (1 - h) ** 2); k *= 1 - max(0, h - 0.6) / 0.4; spin += a * kind.turn; } else k *= min(1, left * 1.25);
          o.position.set(g.x, q.y - 0.012 + up, g.z); o.rotation.set(0, spin, kind.up ? 0 : sin(t * 1.6 + g.x * 3) * (kind.grows === 'ice' ? 0 : 0.07)); o.scale.setScalar(max(0.001, k * g.size)); o.updateMatrix(); m.setMatrixAt(c[g.kind]++, o.matrix);
        }
      }
      this.list = keep; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; if (this.home.fog) this.mesh.material.uniforms.fogDensity.value = this.home.fog.density;
      if (n) for (const a of [this.at, this.how, this.tint, this.bent]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      for (const [kind, all] of Object.entries(this.crops)) all.forEach((m, i) => { m.count = (crops[kind] || [])[i] || 0; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; });
      for (const [key, w] of this.walks) if (t - w.seen > 2) this.walks.delete(key);
    }
    crop(kind) { return this.crops[kind] || (this.crops[kind] = grown(kind).map((g) => { const m = new T.InstancedMesh(g, this.fx.stuff, 72); m.count0 = 72; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.home.add(m); return m; })); }
    clear() { this.list = []; this.walks.clear(); this.mesh.visible = false; for (const all of Object.values(this.crops)) for (const m of all) { m.count = 0; m.visible = false; } }
    dispose() { this.home.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); for (const all of Object.values(this.crops)) for (const m of all) { this.home.remove(m); m.dispose(); } }
  };

  /* ================= in the game ================= */
  /* What somebody wears: in a battle the computer players have a few things of their own. */
  CS.wornOf = (game, o, kind) => { const s = o.seat === undefined ? null : (game.seats || [])[o.seat]; return s && s.who === 'bot' ? (kind === 'charm' ? CS.TEAM.charms : CS.TEAM.steps)[s.n] || '' : o[kind] || ''; };
  const V = CS.View.prototype, { stageThings, clearThings, dispose } = V;
  Object.assign(V, {
    stageThings(dt) {
      stageThings.call(this, dt);
      const { game, world, me } = this; if (world.real) return;
      /* Whoever hides must not be given away. */
      const quiet = game.kind === 'hide', walk = (key, id, o, y, air) => { if (!id && !(this.prints && this.prints.walks.has(key))) return; if (!this.prints) this.prints = new CS.Steps(this.scene, this.fx, this.fx.many < 0.6 ? 80 : 150); this.prints.walk(key, quiet || air || o.thing !== undefined ? '' : id, { x: o.x, y, z: o.z, size: o.big || 1 }, (x, z) => game.floorAt(x, z, y + 0.1, 0)); };
      if (me && me.alive) walk('me', this.stepOn, me, me.y, !me.grounded || me.skidding > 0 || me.flying);
      for (const f of game.foes) if (f.kind === 'human' && !f.dead) walk(f, CS.wornOf(game, f, 'step'), f, f.y, Boolean(f.vy) || f.skid);
      for (const p of game.players) if (!p.me && p.alive && !p.away) walk(p.id, CS.wornOf(game, p, 'step'), p, p.y || 0, p.jet === 2 || p.skid);
      if (this.prints) this.prints.update(dt, this.eye, (q) => abs(game.floorAt(q.x, q.z, q.y + 0.1, 0) + 0.014 - q.y) < 0.06);
    },
    clearThings() { clearThings.call(this); if (this.prints) this.prints.clear(); },
    dispose() { if (this.prints) { this.prints.dispose(); this.prints = null; } dispose.call(this); },
  });

  /* ================= pictures for the shop ================= */
  CS.takeSteps = function (renderer, ids) {
    const W = 520, H = 230, out = {}, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.1, 40), key = new T.DirectionalLight('#fff4e2', 2.8), paper = document.createElement('canvas'), g = paper.getContext('2d'), ground = new T.Mesh(new T.CircleGeometry(12, 40), new T.MeshLambertMaterial({ color: '#39414a', fog: false }));
    scene.fog = new T.FogExp2('#1a2230', 0); scene.background = new T.Color('#1a212b'); ground.rotation.x = -PI / 2; key.position.set(-2, 4, 3); scene.add(key, new T.HemisphereLight('#c4d2ea', '#3a3f4a', 1.9), ground); paper.width = W; paper.height = H; renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    cam.position.set(0, 1.75, 2.9); cam.lookAt(0, 0.1, 0);
    for (const id of ids) {
      const fx = new CS.Fx({ scene, quality: 'high' }), s = new CS.Steps(scene, fx, 60); let x = -2, t = 0;
      while (t < 2.1) { const dt = 1 / 30; t += dt; x = min(1.95, x + 2.1 * dt); s.walk('a', id, { x, y: 0, z: 0.25 - x * 0.2 + 0.16 * sin(x * 1.7) }); s.update(dt, null); fx.update(dt, cam.position); }
      renderer.clear(); renderer.render(scene, cam); g.drawImage(renderer.domElement, 0, 0); out[id] = paper.toDataURL('image/jpeg', 0.9); s.dispose(); fx.dispose();
    }
    ground.geometry.dispose(); ground.material.dispose(); renderer.setClearColor(renderer.getClearColor(new T.Color()), renderer.getClearAlpha());
    return out;
  };
})();
