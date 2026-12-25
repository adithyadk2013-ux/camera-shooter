/* Camera Shooter - the place you fight in: ground, sky, fog, light and weather.
   In camera mode it is only light, shadows and a few crates over the real room.  */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp } = CS, shared = CS.shared;

  /* ---------- how detailed to be ---------- */
  CS.QUALITY = {
    low: { ratio: 1, shadow: 512, grass: 260, mist: 5, rain: 260, motes: 60, torch: false },
    medium: { ratio: 1.4, shadow: 1024, grass: 700, mist: 9, rain: 520, motes: 120, torch: true },
    high: { ratio: 2, shadow: 2048, grass: 1400, mist: 13, rain: 800, motes: 180, torch: true },
  };

  /* ---------- moods: three waves each, blended slowly ----------
     Colours are linear light. fog: colour, thickness, ground mist, how low it lies, patches. */
  const C = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace);
  const MOODS = {
    day: { fog: C(0.36, 0.395, 0.385), thick: 0.017, low: 0.036, lie: 0.55, drift: 0.8, glow: C(0.68, 0.67, 0.6), sky: C(0.17, 0.2, 0.21), sunAt: [0.45, 0.62, -0.64], sun: C(1, 0.94, 0.82), power: 2.9, top: C(0.56, 0.64, 0.68), under: C(0.2, 0.175, 0.135), fill: 1.0, env: 0.5, wet: 0.25, torch: 0, rain: 0, motes: 0.5 },
    dusk: { fog: C(0.2, 0.125, 0.09), thick: 0.019, low: 0.036, lie: 0.55, drift: 0.85, glow: C(0.78, 0.36, 0.14), sky: C(0.055, 0.05, 0.075), sunAt: [-0.42, 0.2, -0.88], sun: C(1, 0.52, 0.22), power: 3.3, top: C(0.35, 0.33, 0.5), under: C(0.2, 0.12, 0.08), fill: 1.05, env: 0.4, wet: 0.4, torch: 0, rain: 0, motes: 1 },
    storm: { fog: C(0.028, 0.038, 0.047), thick: 0.026, low: 0.05, lie: 0.5, drift: 0.8, glow: C(0.075, 0.1, 0.125), sky: C(0.009, 0.012, 0.018), sunAt: [0.3, 0.72, 0.4], sun: C(0.55, 0.72, 1), power: 0.75, top: C(0.2, 0.28, 0.4), under: C(0.06, 0.065, 0.07), fill: 0.75, env: 0.18, wet: 1, torch: 1, rain: 1, motes: 0 },
  };
  CS.moodFor = (wave) => ['day', 'dusk', 'storm'][Math.floor((Math.max(1, wave) - 1) / 3) % 3];

  /* ================= ground ================= */

  const GROUND = `
    {
      vec2 w = vRest.xz;
      float mid = w.x - sin(w.y * 0.045) * 0.9, side = abs(mid);
      float big = texture2D(uDetail, w * 0.021).g, mix2 = texture2D(uDetail, w * 0.083 + 0.4).g, fine = texture2D(uDetail, w * 0.9).r, grit = texture2D(uDetail, w * 0.31 + 0.13).r;
      /* Mud, gravel and dead grass. */
      vec3 mud = mix(vec3(0.062, 0.047, 0.032), vec3(0.128, 0.1, 0.068), fine * 0.7 + mix2 * 0.5);
      vec3 dry = mix(vec3(0.105, 0.098, 0.045), vec3(0.21, 0.19, 0.095), fine);
      vec3 earth = mix(mud, dry, smoothstep(0.42, 0.62, big * 0.55 + mix2 * 0.45 + (fine - 0.5) * 0.35));
      /* A broken road, its edges eaten away. */
      float edge = 3.55 + (mix2 - 0.5) * 1.5 + (grit - 0.5) * 0.5, road = 1.0 - smoothstep(edge - 0.12, edge + 0.1, side);
      float hole = smoothstep(0.7, 0.75, texture2D(uDetail, w * 0.047 + 0.71).g * 0.75 + mix2 * 0.25);
      road *= 1.0 - hole;
      vec3 tar = vec3(0.058, 0.059, 0.057) * (0.65 + fine * 0.5 + big * 0.45);
      float c1 = abs(texture2D(uDetail, w * 0.12 + 0.2).g - 0.5), c2 = abs(texture2D(uDetail, w * 0.27 + 0.6).g - 0.47), crack = 1.0 - smoothstep(0.006, 0.02, min(c1, c2 * 1.2));
      tar *= 1.0 - 0.62 * crack;
      float dash = step(fract(w.y / 4.6), 0.52) * (1.0 - smoothstep(0.06, 0.075, abs(mid)));
      float lines = max(dash, 1.0 - smoothstep(0.05, 0.065, abs(side - 3.05)));
      tar = mix(tar, vec3(0.32, 0.29, 0.2), lines * smoothstep(0.34, 0.6, grit * 0.6 + mix2 * 0.4) * 0.75);
      vec3 g = mix(earth * (0.75 + 0.4 * grit), tar, road);
      /* Puddles gather in the dips and grow when it rains. */
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2 + hole * 0.12, pool = smoothstep(0.66 - uWet * 0.13, 0.69 - uWet * 0.12, dip) * step(length(w), 40.0);
      float damp1 = smoothstep(0.5 - uWet * 0.2, 0.7, dip);
      g *= 1.0 - 0.42 * damp1 * uWet;
      g = mix(g, vec3(0.42, 0.44, 0.44), pool);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(mix(0.97, 0.86 - 0.3 * damp1 * uWet, road), 0.05, pool);
      surfMetal = pool * 0.9;
      vec2 wave = texture2D(uDetail, w * 0.22 + uTime * vec2(0.021, 0.013)).ba + texture2D(uDetail, w * 0.31 - uTime * vec2(0.017, 0.024)).ba - 1.0;
      slope = mix(slope * mix(1.3, 0.42, road) * step(0.5, vRestN.y), vec3(wave.x, 0.0, wave.y) * (0.05 + 0.1 * uWet), pool);
      #ifdef RIPPLES
        if (uWet > 0.8 && pool > 0.1) {
          for (int i = 0; i < 2; i++) {
            vec2 q = w * (1.6 + float(i)) + float(i) * 3.7, cell = floor(q), f = fract(q) - 0.5;
            float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), age = fract(uTime * 1.3 + h), d = length(f), ring = (1.0 - age) * smoothstep(0.06, 0.0, abs(d - age * 0.45));
            slope.xz += (d > 0.001 ? f / d : vec2(0.0)) * ring * 0.5;
          }
        }
      #endif
    }`;

  function groundMesh(solids, rings) {
    const k = new CS.Sculpt(), axis = [], half = 22, step = 0.8;
    for (let v = -half; v <= half + 0.01; v += step) axis.push(v);
    const out = [25, 29, 34, 41, 50, 62, 80, 110, 150];
    const line = [...out.slice().reverse().map((v) => -v), ...axis, ...out], n = line.length, p = [], t = [], hill = CS.layers(64, 5, 3, 5);
    for (const z of line) for (const x of line) {
      const d = Math.max(Math.abs(x), Math.abs(z)), h = hill[(Math.abs(Math.round(z * 0.7) + 640) % 64) * 64 + (Math.abs(Math.round(x * 0.7) + 640) % 64)];
      const road = clamp((Math.abs(x) - 5) / 8, 0, 1);
      p.push(x, d > 20 ? (h - 0.35) * clamp((d - 20) / 16, 0, 1) * 2.6 * road : 0, z);
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; t.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    /* Things standing on the ground darken it around their feet. */
    k.raw(p, null, t, {
      rough: 1,
      color: '#ffffff',
      paint: (x, y, z) => {
        let shade = 1;
        for (const s of solids) {
          if (s.y0 > 0.4) continue;
          const dx = x - s.x, dz = z - s.z, d = s.round ? Math.hypot(dx, dz) - s.round : Math.hypot(Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.hw), Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.hd));
          if (d < 1.1) shade = Math.min(shade, 0.42 + 0.58 * Math.pow(clamp(d / 1.1, 0, 1), 0.7));
        }
        return { dim: shade };
      },
    });
    const mesh = new T.Mesh(k.geometry(), CS.surface({ scale: 0.55, bump: 1, ground: (rings ? '\n#define RIPPLES\n' : '') + GROUND }));
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ================= sky ================= */

  function skyMesh(fogColor, top) {
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
      uniforms: { ...shared, fogColor: { value: fogColor }, top: { value: top }, flash: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 fogColor, top;
        uniform float flash, uTime;
        uniform sampler2D uDetail;
        ${CS.fogMath.uniforms}
        ${CS.fogMath.tint}
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = fogTint(d);
          if (d.y > 0.0) {
            vec2 p = d.xz / (d.y + 0.16);
            float a = texture2D(uDetail, p * 0.055 + vec2(uTime * 0.0016, 0.0)).g, b = texture2D(uDetail, p * 0.13 - vec2(uTime * 0.0025, uTime * 0.001)).g, cloud = a * 0.65 + b * 0.35;
            vec3 up = mix(top, c, smoothstep(0.34, 0.72, cloud) * 0.8);
            c = mix(c, up, smoothstep(0.03, 0.55, d.y));
            c += vec3(0.5, 0.62, 0.85) * flash * (0.25 + cloud) * smoothstep(-0.02, 0.4, d.y);
          }
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new T.Mesh(new T.SphereGeometry(1, 24, 16), m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    return mesh;
  }

  /* ================= grass, mist, rain, dust ================= */

  function grassMesh(count, solids, half) {
    const p = [], t = [], r = CS.random(41);
    for (let b = 0; b < 7; b++) {
      const a = r() * 6.283, x = (r() - 0.5) * 0.2, z = (r() - 0.5) * 0.2, h = 0.16 + r() * 0.26, w = 0.013, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lx = (r() - 0.5) * 0.26, lz = (r() - 0.5) * 0.26, i = p.length / 3;
      p.push(x - dx, -0.02, z - dz, x + dx, -0.02, z + dz, x + lx * 0.4 + dx * 0.7, h * 0.6, z + lz * 0.4 + dz * 0.7, x + lx * 0.4 - dx * 0.7, h * 0.6, z + lz * 0.4 - dz * 0.7, x + lx, h, z + lz);
      t.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 3, i + 2, i + 4);
    }
    const g = new T.BufferGeometry(), up = new Float32Array(p.length);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(up, 3));
    g.setIndex(t);
    const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float push = sin(uTime * 1.7 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.4) + 0.5 * sin(uTime * 3.9 + instanceMatrix[3][0]);
          transformed.xz += vec2(0.06, 0.025) * push * transformed.y * 2.2;
        #endif`);
      /* Lit from above like the ground it grows from, and darker at the root. */
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying float vTall;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vTall = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying float vTall;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.35 + 2.0 * clamp(vTall, 0.0, 0.4);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'grass';
    const mesh = new T.InstancedMesh(g, m, count), o = new T.Object3D(), c = new T.Color(), HUES = ['#a89a62', '#8f8a55', '#77743f', '#b3a470', '#6b5f3b'];
    let n = 0;
    for (let go = 0; n < count && go < count * 12; go++) {
      const wide = go % 3 ? half + 1 : 34, x = (r() * 2 - 1) * wide, z = (r() * 2 - 1) * wide, road = Math.abs(x - Math.sin(z * 0.045) * 0.9);
      if (road < 3.9 && r() > 0.05) continue;
      if (Math.sin(x * 0.7 + 3) * Math.sin(z * 0.6) + r() * 0.8 < 0.2) continue;
      if (solids.some((s) => s.y0 < 0.3 && CS.rays.covers(s, x, z, 0.05))) continue;
      o.position.set(x, 0, z);
      o.rotation.y = r() * 6.283;
      o.scale.setScalar(0.65 + r() * 0.95);
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix);
      mesh.setColorAt(n, c.set(HUES[Math.floor(r() * 5)]));
      n++;
    }
    mesh.count = n;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    return mesh;
  }

  /* Big soft sheets of fog that slide past and give the air some depth. */
  function mistMesh(count) {
    const tex = CS.drawTexture(128, 128, (g, w, h) => {
      const r = CS.random(9);
      for (let i = 0; i < 26; i++) {
        const x = w * (0.28 + r() * 0.44), y = h * (0.34 + r() * 0.32), s = w * (0.1 + r() * 0.17), q = g.createRadialGradient(x, y, 0, x, y, s);
        q.addColorStop(0, 'rgba(255,255,255,0.16)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
      }
    }, false);
    const g = new T.InstancedBufferGeometry(), at = new Float32Array(count * 4), r = CS.random(77);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < count; i++) at.set([r(), r(), r(), r()], i * 4);
    g.setAttribute('seed', new T.InstancedBufferAttribute(at, 4));
    g.instanceCount = count;
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { ...shared, tex: { value: tex }, fogColor: { value: new T.Color() }, eye: { value: new T.Vector3() }, power: { value: 1 } },
      vertexShader: `
        attribute vec4 seed; uniform vec3 eye; uniform float uTime; varying vec2 vUv; varying float vA; varying vec3 vDir;
        void main() {
          vec2 span = vec2(34.0, 34.0), w = vec2(uTime * 0.42, uTime * 0.16) + seed.xy * span;
          vec2 p = eye.xz + mod(w - eye.xz, span) - span * 0.5;
          vec2 to = eye.xz - p; float d = length(to); to /= max(d, 0.01);
          float wide = 4.5 + seed.z * 4.0, tall = 1.1 + seed.w * 1.0;
          vec3 pos = vec3(p.x, 0.55 + seed.w * 0.7, p.y) + vec3(-to.y, 0.0, to.x) * position.x * wide + vec3(0.0, position.y * tall, 0.0);
          vUv = position.xy * 0.5 + 0.5; vDir = pos - eye;
          vA = smoothstep(2.2, 6.5, d) * (1.0 - smoothstep(12.0, 17.0, d));
          gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vUv; varying float vA; varying vec3 vDir; uniform sampler2D tex; uniform vec3 fogColor; uniform float power;
        ${CS.fogMath.uniforms} ${CS.fogMath.tint}
        void main() {
          float a = texture2D(tex, vUv).a * vA * power;
          if (a < 0.004) discard;
          gl_FragColor = vec4(fogTint(normalize(vDir)) * 1.06, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 20;
    return mesh;
  }

  /* Rain streaks and floating dust share one trick: a box of points that wraps
     around you, so there is always some nearby and never any to spare.        */
  function weatherMesh(count, rain) {
    const g = new T.InstancedBufferGeometry(), at = new Float32Array(count * 4), r = CS.random(rain ? 5 : 6);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < at.length; i++) at[i] = r();
    g.setAttribute('seed', new T.InstancedBufferAttribute(at, 4));
    g.instanceCount = count;
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: T.DoubleSide,
      uniforms: { uTime: shared.uTime, eye: { value: new T.Vector3() }, power: { value: 0 }, tint: { value: new T.Color() } },
      vertexShader: rain ? `
        attribute vec4 seed; uniform vec3 eye; uniform float uTime; varying float vA; varying vec2 vUv;
        void main() {
          vec3 span = vec2(16.0, 9.0).xyx, fall = vec3(1.6, -(15.0 + seed.w * 5.0), 0.7);
          vec3 p = mod(seed.xyz * span + fall * uTime - eye, span) - span * 0.5 + eye;
          vec3 side = normalize(cross(fall, p - eye));
          vec3 pos = p + side * position.x * 0.0035 + normalize(fall) * -position.y * (0.45 + seed.w * 0.4);
          vA = (1.0 - smoothstep(4.0, 8.0, length(p - eye))) * smoothstep(0.9, 2.2, length(p - eye)); vUv = position.xy;
          gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
        }` : `
        attribute vec4 seed; uniform vec3 eye; uniform float uTime; varying float vA; varying vec2 vUv;
        void main() {
          vec3 span = vec2(13.0, 5.0).xyx, go = vec3(0.32, -0.1 - seed.w * 0.1, 0.12);
          vec3 p = mod(seed.xyz * span + go * uTime + 0.35 * sin(uTime * 0.6 + seed.wxy * 20.0) - eye, span) - span * 0.5 + eye;
          vec4 v = viewMatrix * vec4(p, 1.0);
          vUv = vec2(position.x, position.y * 2.0 - 1.0);
          v.xy += vUv * (0.006 + seed.w * 0.011);
          vA = (1.0 - smoothstep(3.5, 6.0, length(p - eye))) * smoothstep(0.4, 1.0, length(p - eye));
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying float vA; varying vec2 vUv; uniform float power; uniform vec3 tint;
        void main() {
          float a = vA * power * ${rain ? '(1.0 - vUv.y) * 0.34' : 'smoothstep(1.0, 0.1, length(vUv)) * 0.5'};
          if (a < 0.004) discard;
          gl_FragColor = vec4(tint, a);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 30;
    return mesh;
  }

  /* ================= the fence around the arena ================= */

  function fence(k, half, r) {
    const steel = { color: '#5a5f5d', rough: 0.55, metal: 0.8, wear: 0.6, seg: 6 }, uv = [], pos = [], idx = [], step = 2.75, n = Math.round((half * 2) / step), gap = (half * 2) / n;
    for (let side = 0; side < 4; side++) {
      const place = (u, y, out) => { const a = [u, half + out], b = [[a[0], -a[1]], [a[1], a[0]], [-a[0], a[1]], [-a[1], -a[0]]][side]; return [b[0], y, b[1]]; };
      const lean = [];
      for (let i = 0; i <= n; i++) {
        lean.push((r() - 0.35) * 0.42);
        const u = -half + i * gap, l = lean[i], road = side % 2 === 0 && Math.abs(u) < 3;
        if (road) continue;
        k.tube([place(u, -0.1, 0.4), place(u, 1.3, 0.4 + l * 0.4), place(u, 2.5, 0.4 + l)], 0.034, steel);
        k.tube([place(u, 2.48, 0.4 + l), place(u, 2.78, 0.2 + l)], 0.02, steel);
      }
      for (let i = 0; i < n; i++) {
        const u0 = -half + i * gap, u1 = u0 + gap, road = side % 2 === 0 && Math.min(Math.abs(u0), Math.abs(u1)) < 3.4;
        if (road) { if (i % 2) continue; k.place({ at: place((u0 + u1) / 2, 0, 0.7), rot: [0, side % 2 ? 0 : Math.PI / 2, 0] }, () => { k.slab([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.33], [0.1, 0.84], [-0.1, 0.84], [-0.17, 0.33], [-0.3, 0.08]], 2.5, { color: '#7d7b72', rough: 0.95 }); }); continue; }
        const torn = r() < 0.16, h0 = torn ? 1.1 + r() : 2.46, h1 = torn ? 0.7 + r() : 2.46;
        const q = [place(u0, 0.03, 0.4), place(u1, 0.03, 0.4), place(u1, h1, 0.4 + (lean[i + 1] * h1) / 2.5), place(u0, h0, 0.4 + (lean[i] * h0) / 2.5)], b = pos.length / 3;
        q.forEach((v) => pos.push(...v));
        uv.push(0, 0, gap * 4, 0, gap * 4, h1 * 4, 0, h0 * 4);
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        if (!torn) k.tube([place(u0, 2.46, 0.4 + lean[i]), place(u1, 2.46, 0.4 + lean[i + 1])], 0.022, steel);
        for (let w = 0; w < 2; w++) k.tube([0, 1, 2, 3, 4].map((j) => { const t = j / 4, l = lerp(lean[i], lean[i + 1], t); return place(lerp(u0, u1, t), 2.58 + w * 0.14 - Math.sin(t * 3.14) * (torn ? 0.7 : 0.08), 0.33 - w * 0.1 + l); }), 0.008, { color: '#3b2f28', rough: 0.9, seg: 3 });
      }
    }
    const tex = CS.drawTexture(64, 64, (g, w) => {
      g.strokeStyle = 'rgba(150,152,146,0.95)';
      g.lineWidth = 4.5;
      for (const [a, b, c, d] of [[-8, 24, 40, 72], [24, -8, 72, 40], [-8, 40, 40, -8], [24, 72, 72, 24]]) { g.beginPath(); g.moveTo((a * w) / 64, (b * w) / 64); g.lineTo((c * w) / 64, (d * w) / 64); g.stroke(); }
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(0.75, 0.75);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, CS.fogged(new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide, color: '#9a9d96' })));
    mesh.renderOrder = 15;
    return mesh;
  }

  /* ================= putting the place together ================= */

  CS.World = class World {
    constructor({ scene, renderer, kind, game, quality }) {
      this.scene = scene;
      this.renderer = renderer;
      this.kind = kind;
      this.real = kind === 'camera';
      this.quality = CS.QUALITY[quality];
      this.level = quality;
      this.group = new T.Group();
      scene.add(this.group);
      this.time = 0;
      this.shine = 0;
      this.nextFlash = 5;
      this.room = { light: 1, tint: new T.Color(1, 1, 1) };

      this.hemi = new T.HemisphereLight('#ffffff', '#888888', 1);
      this.sun = new T.DirectionalLight('#ffffff', 2);
      this.sun.castShadow = true;
      this.sun.shadow.bias = -0.0008;
      this.sun.shadow.normalBias = 0.035;
      this.setShadow(this.quality.shadow);
      const cam = this.sun.shadow.camera, wide = this.real ? 9 : 14;
      Object.assign(cam, { left: -wide, right: wide, top: wide, bottom: -wide, near: 1, far: 60 });
      this.group.add(this.hemi, this.sun, this.sun.target);

      /* Lamp on your weapon, for the storm. */
      this.torch = new T.SpotLight('#fff3d6', 0, 26, 0.42, 0.75, 1.3);
      if (this.quality.torch && !this.real) this.group.add(this.torch, this.torch.target);

      this.fog = scene.fog = new T.FogExp2(0x000000, 0);
      this.top = new T.Color();
      this.barrels = new Map();
      const near = new CS.Sculpt(), solids = game.solids;
      game.props.forEach((p, n) => {
        if (p.kind !== 'barrel') { CS.addProp(near, p); return; }
        const k = new CS.Sculpt();
        CS.addProp(k, { ...p, x: 0, z: 0 });
        const m = new T.Mesh(k.geometry(), this.stuff || (this.stuff = CS.surface({ scale: 0.9 })));
        m.position.set(p.x, 0, p.z);
        m.rotation.y = p.x * 3;
        m.castShadow = m.receiveShadow = true;
        this.group.add(m);
        this.barrels.set(n, m);
      });
      const props = new T.Mesh(near.geometry(), this.stuff || (this.stuff = CS.surface({ scale: 0.9 })));
      props.castShadow = props.receiveShadow = true;
      this.group.add(props);

      if (this.real) {
        /* Only shadows are drawn on the real floor. */
        const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.42, fog: false }));
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.group.add(floor);
        this.floor = floor;
      } else this.buildArena(game, solids);
      this.mood = null;
      this.now = {};
      this.setMood('day', true);
    }

    buildArena(game, solids) {
      const r = CS.random(2024), far = new CS.Sculpt(), half = game.half, q = this.quality;
      this.group.add((this.ground = groundMesh(solids, q.shadow >= 2048)));
      this.group.add((this.sky = skyMesh(this.fog.color, this.top)));
      this.group.add(fence(far, half, r));
      /* Dead woods all around, thinner near the road. */
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * 6.283 + r() * 0.12, d = 20 + r() * 22, x = Math.sin(a) * d * 1.1, z = Math.cos(a) * d * 1.1;
        if (Math.abs(x) < 5.5) continue;
        CS.addProp(far, { kind: 'tree', x, z, far: true, rot: r() * 6, size: 1 + r() * 0.9, look: i });
      }
      CS.addPylon(far, -30, -44, 0.35);
      CS.addPylon(far, 36, -58, 0.3, 28);
      CS.addPylon(far, -58, 34, 0.9);
      for (const [a, b] of [[5.6, 0.66], [4.6, 0.8], [3.6, 0.93]]) for (const s of [1, -1]) { const p = (x, z, t, h) => [x + Math.cos(t) * s * a * 0.94, h * b - 1.1, z - Math.sin(t) * s * a * 0.94]; CS.addWire(far, p(-30, -44, 0.35, 26), p(36, -58, 0.3, 28), 5, 0.03); CS.addWire(far, p(-30, -44, 0.35, 26), p(-58, 34, 0.9, 26), 6, 0.03); }
      CS.addRuin(far, -24, -36, 0.5, 15, 10, r);
      CS.addRuin(far, 21, -42, -0.35, 13, 13, r);
      CS.addRuin(far, 42, 4, -1.4, 18, 9, r);
      CS.addRuin(far, -41, 6, 1.5, 14, 12, r);
      CS.addRuin(far, 14, 43, 3, 16, 8, r);
      const poles = [-44, -30, -16.9, 3, 19, 33];
      poles.forEach((z, i) => {
        CS.addPole(far, 5.4 + (i % 2) * 0.2, z, [0.03, -0.05, 0.09, -0.03, 0.05, 0][i]);
        if (i) for (const x of [-0.8, 0.8]) CS.addWire(far, [5.4 + ((i - 1) % 2) * 0.2 + x, 7.05, poles[i - 1] + 0.08], [5.4 + (i % 2) * 0.2 + x, 7.05, z + 0.08], 0.9, 0.014);
      });
      /* More wrecks on the road outside. */
      for (const p of [{ kind: 'car', x: -2.2, z: -21.5, rot: 0.5, color: 'white' }, { kind: 'car', x: 2.6, z: -27, rot: -2.7, color: 'blue' }, { kind: 'van', x: -1.8, z: -34, rot: 0.2 }, { kind: 'car', x: 1.2, z: 22.5, rot: 2.2, color: 'green' }, { kind: 'car', x: -22, z: -13, rot: 1.9, color: 'rust' }]) CS.addProp(far, p);
      this.sign(far);
      const m = new T.Mesh(far.geometry(), this.stuff);
      this.group.add(m);
      this.group.add((this.grass = grassMesh(q.grass, solids, half)));
      this.group.add((this.mist = mistMesh(q.mist)));
      this.group.add((this.rain = weatherMesh(q.rain, true)));
      this.group.add((this.motes = weatherMesh(q.motes, false)));
    }

    /* A crooked road sign straight ahead, so the first thing you see tells a story. */
    sign(k) {
      const steel = { color: '#5d6163', rough: 0.5, metal: 0.8, wear: 0.6 };
      for (const x of [-1.15, 1.15]) k.can(0.045, 0.045, 3.6, { at: [-6.6 + x, 1.7, -17.6], rot: [0, 0, 0.07], seg: 7, ...steel });
      const tex = CS.drawTexture(512, 256, (g, w, h) => {
        g.fillStyle = '#28402f'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#b9b7a2'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28);
        g.fillStyle = '#c3c1ad'; g.textAlign = 'center';
        g.font = '700 62px Archivo, Arial, sans-serif'; g.fillText('ROAD CLOSED', w / 2, 102);
        g.font = '600 38px Archivo, Arial, sans-serif'; g.fillText('NO SURVIVORS', w / 2, 158); g.fillText('PAST THIS POINT', w / 2, 206);
        const r = CS.random(3);
        for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(84,46,24,0.4)' : 'rgba(20,26,20,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 26, 2 + r() * 9, r() * 3, 0, 6.3); g.fill(); }
        for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h; g.fillStyle = '#0c0d0b'; g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(190,188,170,0.5)'; g.lineWidth = 2; g.stroke(); }
      });
      const m = new T.Mesh(new T.PlaneGeometry(3, 1.5), CS.fogged(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide })));
      m.position.set(-6.75, 2.75, -17.52);
      m.rotation.z = 0.07;
      this.group.add(m);
    }

    setShadow(size) {
      this.sun.castShadow = size > 0;
      if (!size) return;
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }

    /* A tiny copy of the sky for wet ground and metal to reflect. */
    reflect(m) {
      const pm = new T.PMREMGenerator(this.renderer), s = new T.Scene(), f = m.fog, g = m.glow, t = m.sky;
      const dome = new T.Mesh(new T.SphereGeometry(10, 16, 12), new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false,
        uniforms: { f: { value: f }, g: { value: g }, t: { value: t }, d: { value: new T.Vector3(...m.sunAt).normalize() } },
        vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 v; uniform vec3 f, g, t, d; void main() { vec3 n = normalize(v); float s = max(dot(n, d), 0.0); vec3 c = mix(f, t * 1.6, smoothstep(0.0, 0.8, n.y)); c = mix(c, g * 1.3, pow(s, 4.0) * 0.8); c = mix(c, f * 0.22, smoothstep(0.0, -0.25, n.y)); gl_FragColor = vec4(c, 1.0); }',
      }));
      s.add(dome);
      const rt = pm.fromScene(s, 0.02);
      pm.dispose();
      dome.geometry.dispose();
      dome.material.dispose();
      return rt;
    }

    setMood(name, now = false) {
      if (this.mood === name) return;
      this.mood = name;
      const m = MOODS[name], old = this.env;
      this.env = this.reflect(m);
      this.scene.environment = this.env.texture;
      if (old) old.dispose();
      this.from = now ? null : { ...this.now, fog: this.now.fog.clone(), glow: this.now.glow.clone(), sky: this.now.sky.clone(), sun: this.now.sun.clone(), top: this.now.top.clone(), under: this.now.under.clone(), sunAt: this.now.sunAt.slice() };
      this.blend = now ? 1 : 0;
      this.apply(now ? 1 : 0);
    }

    apply(k) {
      const a = this.from, b = MOODS[this.mood], n = this.now;
      for (const key in b) {
        if (b[key].isColor) (n[key] = n[key] || new T.Color()).copy(a ? a[key] : b[key]).lerp(b[key], k);
        else if (Array.isArray(b[key])) n[key] = b[key].map((v, i) => (a ? lerp(a[key][i], v, k) : v));
        else n[key] = a ? lerp(a[key], b[key], k) : b[key];
      }
    }

    /* How bright and what colour the real room is, 0 to 1 per channel. */
    setRoom(r, g, b) {
      const l = Math.max(0.02, r * 0.3 + g * 0.55 + b * 0.15);
      this.room.want = clamp(0.35 + l * 1.75, 0.35, 1.6);
      this.room.tint.setRGB(lerp(1, r / l, 0.45), lerp(1, g / l, 0.45), lerp(1, b / l, 0.45));
    }

    barrel(prop, there) { const m = this.barrels.get(prop); if (m) m.visible = there; }

    update(dt, camera, eye) {
      this.time += dt;
      shared.uTime.value = this.time % 3600;
      if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / 7); this.apply(this.blend * this.blend * (3 - 2 * this.blend)); }
      const n = this.now, dir = shared.fogEye.value;
      camera.getWorldDirection(dir);

      if (this.real) {
        const l = (this.room.light = damp(this.room.light, this.room.want || 1, 2.5, dt)), day = MOODS.day;
        this.fog.density = 0;
        shared.fogMore.value.set(0, 0.5, 0, 0);
        shared.uWet.value = 0;
        this.hemi.color.copy(this.room.tint);
        this.hemi.groundColor.copy(this.room.tint).multiplyScalar(0.45);
        this.hemi.intensity = 1.55 * l;
        this.sun.color.copy(this.room.tint);
        this.sun.intensity = 1.7 * l;
        this.scene.environmentIntensity = 0.5 * l;
        this.sun.position.set(eye.x + 3, 11, eye.z + 4);
        this.sun.target.position.set(eye.x, 0, eye.z);
        shared.fogSunDir.value.set(...day.sunAt).normalize();
        return;
      }

      /* Lightning: two or three quick flickers, then thunder a moment later. */
      let bolt = 0;
      if (n.rain > 0.6) {
        this.nextFlash -= dt;
        if (this.nextFlash <= 0) { this.nextFlash = 7 + Math.random() * 13; this.flashAt = this.time; if (this.onThunder) this.onThunder(0.5 + Math.random() * 1.6); }
        const q = this.time - (this.flashAt || -9);
        if (q < 0.7) bolt = Math.max(0, Math.sin(q * 34)) * Math.exp(-q * 5) * 1.4 + (q < 0.07 ? 1 : 0);
      }
      this.shine = bolt;

      this.fog.color.copy(n.fog).multiplyScalar(1 + bolt * 5);
      this.fog.density = n.thick;
      const torch = n.torch * (this.quality.torch ? 1 : 0.6);
      shared.fogMore.value.set(n.low, n.lie, torch * 0.035, n.drift);
      const at = this.at || (this.at = new T.Vector3());
      at.set(...n.sunAt).normalize();
      shared.fogSunDir.value.copy(at);
      shared.fogSunColor.value.set(n.glow.r, n.glow.g, n.glow.b).multiplyScalar(1 + bolt * 4);
      shared.uWet.value = n.wet;
      this.top.copy(n.sky);
      this.sky.material.uniforms.flash.value = bolt * 0.35;
      this.hemi.color.copy(n.top);
      this.hemi.groundColor.copy(n.under);
      this.hemi.intensity = n.fill * (1 + bolt * 6) * 1.6;
      this.sun.color.copy(n.sun);
      this.sun.intensity = n.power * (1 + bolt * 7);
      this.scene.environmentIntensity = n.env * (1 + bolt * 3);
      /* The shadow area follows you in whole steps, so edges do not shimmer. */
      const grid = 28 / (this.quality.shadow || 512) * 8, cx = Math.round((eye.x + dir.x * 6) / grid) * grid, cz = Math.round((eye.z + dir.z * 6) / grid) * grid, up = Math.max(0.34, at.y);
      this.sun.target.position.set(cx, 0, cz);
      this.sun.position.set(cx + at.x * 26, up * 26, cz + at.z * 26);
      if (this.torch.parent) {
        this.torch.intensity = n.torch * 62;
        const c = Math.cos(camera.rotation.y), s = Math.sin(camera.rotation.y);
        this.torch.position.set(eye.x + c * 0.18, eye.y - 0.12, eye.z - s * 0.18);
        this.torch.target.position.set(eye.x + dir.x * 8, eye.y + dir.y * 8, eye.z + dir.z * 8);
      }
      for (const m of [this.mist, this.rain, this.motes]) m.material.uniforms.eye.value.copy(eye);
      this.mist.material.uniforms.fogColor.value.copy(this.fog.color);
      this.rain.visible = n.rain > 0.02;
      this.rain.material.uniforms.power.value = n.rain;
      this.rain.material.uniforms.tint.value.setRGB(0.42 + bolt, 0.5 + bolt, 0.56 + bolt);
      this.motes.visible = n.motes > 0.02;
      this.motes.material.uniforms.power.value = n.motes;
      this.motes.material.uniforms.tint.value.copy(n.glow).multiplyScalar(1.15);
    }

    /* Drops detail on phones that struggle. */
    trim(level) {
      const q = CS.QUALITY[level];
      this.quality = q;
      this.level = level;
      this.setShadow(q.shadow);
      if (this.real) return;
      this.grass.count = Math.min(this.grass.count, q.grass);
      this.mist.geometry.instanceCount = Math.min(this.mist.geometry.instanceCount, q.mist);
      this.rain.geometry.instanceCount = Math.min(this.rain.geometry.instanceCount, q.rain);
    }

    dispose() {
      this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (this.sun.shadow.map) this.sun.shadow.map.dispose();
      if (this.env) this.env.dispose();
      this.scene.environment = null;
      this.scene.remove(this.group);
    }
  };
})();
