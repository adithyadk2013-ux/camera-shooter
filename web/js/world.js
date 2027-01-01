/* Camera Shooter - the place you fight in: ground, sky, fog, light and weather.
   In camera mode it is only light, shadows and a few crates over the real room.  */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp, damp } = CS, shared = CS.shared;

  /* ---------- how detailed to be ---------- */
  CS.QUALITY = {
    tiny: { ratio: 0.8, shadow: 0, grass: 70, mist: 0, rain: 130, motes: 30, torch: false },
    low: { ratio: 1, shadow: 512, grass: 260, mist: 5, rain: 260, motes: 60, torch: false },
    medium: { ratio: 1.4, shadow: 1024, grass: 700, mist: 9, rain: 520, motes: 120, torch: true },
    high: { ratio: 2, shadow: 2048, grass: 1400, mist: 13, rain: 800, motes: 180, torch: true },
  };

  /* ---------- moods: three waves each, blended slowly ----------
     Colours are linear light. fog: colour, thickness, ground mist, how low it lies, patches. */
  const C = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace);
  const BASE = { snow: 0, sand: 0, aurora: 0, lamp: 0, moon: 0 };
  const ROAD = {
    day: { fog: C(0.36, 0.395, 0.385), thick: 0.017, low: 0.036, lie: 0.55, drift: 0.8, glow: C(0.68, 0.67, 0.6), sky: C(0.17, 0.2, 0.21), sunAt: [0.45, 0.62, -0.64], sun: C(1, 0.94, 0.82), power: 2.9, top: C(0.56, 0.64, 0.68), under: C(0.2, 0.175, 0.135), fill: 1.0, env: 0.5, wet: 0.25, torch: 0, rain: 0, motes: 0.5 },
    dusk: { fog: C(0.2, 0.125, 0.09), thick: 0.019, low: 0.036, lie: 0.55, drift: 0.85, glow: C(0.78, 0.36, 0.14), sky: C(0.055, 0.05, 0.075), sunAt: [-0.42, 0.2, -0.88], sun: C(1, 0.52, 0.22), power: 3.3, top: C(0.35, 0.33, 0.5), under: C(0.2, 0.12, 0.08), fill: 1.05, env: 0.4, wet: 0.4, torch: 0, rain: 0, motes: 1 },
    storm: { fog: C(0.028, 0.038, 0.047), thick: 0.026, low: 0.05, lie: 0.5, drift: 0.8, glow: C(0.075, 0.1, 0.125), sky: C(0.009, 0.012, 0.018), sunAt: [0.3, 0.72, 0.4], sun: C(0.55, 0.72, 1), power: 0.75, top: C(0.2, 0.28, 0.4), under: C(0.06, 0.065, 0.07), fill: 0.75, env: 0.18, wet: 1, torch: 1, rain: 1, motes: 0 },
  };
  const SNOW = {
    day: { fog: C(0.47, 0.53, 0.6), thick: 0.011, low: 0.022, lie: 0.45, drift: 0.7, glow: C(0.86, 0.84, 0.8), sky: C(0.2, 0.31, 0.46), sunAt: [0.5, 0.5, -0.7], sun: C(1, 0.93, 0.82), power: 2.5, top: C(0.4, 0.5, 0.66), under: C(0.3, 0.34, 0.4), fill: 0.85, env: 0.45, wet: 0, torch: 0, rain: 0, motes: 0, snow: 0.55 },
    dusk: { fog: C(0.23, 0.155, 0.2), thick: 0.013, low: 0.028, lie: 0.5, drift: 0.8, glow: C(0.95, 0.4, 0.25), sky: C(0.075, 0.075, 0.17), sunAt: [-0.4, 0.2, -0.88], sun: C(1, 0.52, 0.3), power: 2.7, top: C(0.3, 0.3, 0.52), under: C(0.2, 0.16, 0.22), fill: 0.85, env: 0.4, wet: 0, torch: 0, rain: 0, motes: 0, snow: 0.35, lamp: 0.7 },
    storm: { fog: C(0.022, 0.036, 0.062), thick: 0.016, low: 0.03, lie: 0.5, drift: 0.8, glow: C(0.07, 0.115, 0.17), sky: C(0.004, 0.009, 0.026), sunAt: [-0.42, 0.42, -0.8], sun: C(0.55, 0.72, 1), power: 0.85, top: C(0.13, 0.2, 0.36), under: C(0.06, 0.08, 0.12), fill: 0.75, env: 0.16, wet: 0, torch: 0.8, rain: 0, motes: 0, snow: 1, aurora: 1, lamp: 1, moon: 1 },
  };
  /* Bright heat, a red evening, then a sandstorm in the dark. */
  const SAND = {
    day: { fog: C(0.62, 0.5, 0.36), thick: 0.008, low: 0.016, lie: 0.5, drift: 0.7, glow: C(1.05, 0.9, 0.66), sky: C(0.11, 0.27, 0.5), sunAt: [0.5, 0.72, -0.5], sun: C(1, 0.93, 0.78), power: 3.5, top: C(0.42, 0.5, 0.62), under: C(0.42, 0.3, 0.18), fill: 0.8, env: 0.45, wet: 0, torch: 0, rain: 0, motes: 0.6, sand: 0.25 },
    dusk: { fog: C(0.42, 0.19, 0.095), thick: 0.01, low: 0.022, lie: 0.5, drift: 0.8, glow: C(1.15, 0.45, 0.13), sky: C(0.1, 0.07, 0.17), sunAt: [-0.42, 0.2, -0.88], sun: C(1, 0.48, 0.2), power: 3.5, top: C(0.34, 0.28, 0.46), under: C(0.34, 0.17, 0.09), fill: 0.9, env: 0.4, wet: 0, torch: 0, rain: 0, motes: 1, sand: 0.4, lamp: 0.7 },
    storm: { fog: C(0.085, 0.05, 0.026), thick: 0.024, low: 0.034, lie: 0.4, drift: 1, glow: C(0.22, 0.13, 0.062), sky: C(0.012, 0.012, 0.022), sunAt: [-0.42, 0.42, -0.8], sun: C(0.72, 0.72, 0.9), power: 0.8, top: C(0.21, 0.19, 0.24), under: C(0.12, 0.08, 0.05), fill: 0.75, env: 0.18, wet: 0, torch: 0.8, rain: 0, motes: 0, sand: 1, lamp: 1, moon: 0.8 },
  };
  /* Nights on every map while it is on: like the darkest hours, but clear and dry. */
  CS.partyMood = (m) => { const n = { ...m, rain: 0, sand: 0, thick: m.thick * 0.5, low: m.low * 0.55, wet: m.wet * 0.5, torch: Math.min(m.torch, 0.45), power: m.power * 1.5, fill: m.fill * 1.35, lamp: 1, moon: Math.max(m.moon || 0, 0.7), motes: Math.max(m.motes || 0, 0.25) }; if (m.snow) n.snow = Math.min(m.snow, 0.5); return n; };
  CS.moods = (set) => { for (const m in set) set[m] = { ...BASE, ...set[m] }; if (set.storm && !set.party) set.party = CS.partyMood({ ...BASE, ...set.storm }); return set; };
  for (const set of [ROAD, SNOW, SAND]) CS.moods(set);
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

  /* Deep snow, trodden to slush where people walk, with gravel along the tracks and frozen pools. */
  const snowGround = (tracks, lamps) => `
    {
      vec2 w = vRest.xz;
      float big = texture2D(uDetail, w * 0.021).g, mix2 = texture2D(uDetail, w * 0.083 + 0.4).g, fine = texture2D(uDetail, w * 0.9).r, grit = texture2D(uDetail, w * 0.31 + 0.13).r;
      vec3 g = vec3(0.66, 0.715, 0.8) * (0.8 + 0.2 * fine + 0.18 * big);
      float path = (1.0 - smoothstep(0.9, 3.4, abs(w.x - 0.5 - sin(w.y * 0.23) * 0.9) + (mix2 - 0.5) * 3.0)) * (1.0 - smoothstep(15.0, 19.0, abs(w.y)));
      vec3 slush = mix(vec3(0.15, 0.135, 0.12), vec3(0.4, 0.42, 0.45), fine * 0.55 + mix2 * 0.55);
      g = mix(g, slush, path * smoothstep(0.38, 0.62, grit * 0.45 + mix2 * 0.55) * 0.82);
      float rail = min(${tracks.map((x) => `abs(w.x - ${x.toFixed(2)})`).join(', ')}), bed = 1.0 - smoothstep(1.1, 1.8, rail + (mix2 - 0.5) * 1.1);
      vec3 stones = mix(vec3(0.045, 0.043, 0.042), vec3(0.17, 0.16, 0.15), fine * 0.8 + grit * 0.3);
      g = mix(g, stones, bed * smoothstep(0.4, 0.6, grit * 0.5 + big * 0.5));
      float dip = texture2D(uDetail, w * 0.036 + 0.33).g * 0.8 + mix2 * 0.2, ice = smoothstep(0.655, 0.685, dip) * step(length(w), 40.0) * (1.0 - bed);
      float vein = 1.0 - smoothstep(0.004, 0.02, abs(texture2D(uDetail, w * 0.17 + 0.2).g - 0.5));
      g = mix(g, vec3(0.2, 0.29, 0.36) * (0.8 + 0.5 * fine) + 0.22 * vein, ice);
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = mix(0.93 - 0.25 * path, 0.1 + 0.25 * fine, ice);
      surfMetal = 0.35 * ice;
      slope = mix(slope * mix(0.75, 1.2, max(path, bed)) * step(0.5, vRestN.y), vec3(0.0), ice * 0.95);
      /* Warm pools under the lamps. */
      if (uLamp > 0.01) {
        float warm = 0.0;
        ${lamps.map(([x, z]) => `warm += exp(-0.2 * dot(w - vec2(${x.toFixed(2)}, ${z.toFixed(2)}), w - vec2(${x.toFixed(2)}, ${z.toFixed(2)})));`).join('\n        ')}
        surfLight = diffuseColor.rgb * vec3(1.0, 0.58, 0.24) * min(warm, 1.2) * uLamp * 0.62;
      }
    }`;

  /* Blown sand in ripples, with hard cracked clay where the wind has cleaned it, and wheel tracks through the middle. */
  const sandGround = (lamps) => `
    {
      vec2 w = vRest.xz;
      float big = texture2D(uDetail, w * 0.021).g, mix2 = texture2D(uDetail, w * 0.083 + 0.4).g, fine = texture2D(uDetail, w * 0.9).r, grit = texture2D(uDetail, w * 0.31 + 0.13).r;
      vec3 g = mix(vec3(0.33, 0.19, 0.085), vec3(0.5, 0.325, 0.16), clamp(fine * 0.45 + big * 0.75, 0.0, 1.0));
      float clay = smoothstep(0.6, 0.68, big * 0.6 + mix2 * 0.4) * step(length(w), 60.0);
      float vein = 1.0 - smoothstep(0.006, 0.028, min(abs(texture2D(uDetail, w * 0.16 + 0.2).g - 0.5), 1.2 * abs(texture2D(uDetail, w * 0.29 + 0.6).g - 0.47)));
      vec3 hard = mix(vec3(0.27, 0.16, 0.085), vec3(0.39, 0.25, 0.14), grit) * (1.0 - 0.5 * vein);
      g = mix(g, hard, clay);
      float mid = w.x - sin(w.y * 0.045) * 0.9, rut = (1.0 - smoothstep(0.16, 0.34, abs(abs(mid) - 0.85) + (mix2 - 0.5) * 0.3)) * smoothstep(0.3, 0.55, grit * 0.5 + big * 0.5);
      g *= 1.0 - 0.3 * rut;
      /* Wind ripples. */
      float bend = texture2D(uDetail, w * 0.05 + 0.6).g * 9.0 + mix2 * 3.0, wave = w.x * 7.5 + w.y * 4.2 + bend, soft = (1.0 - clay) * (1.0 - rut) * smoothstep(0.3, 0.6, big * 0.5 + texture2D(uDetail, w * 0.03 + 0.8).g * 0.5);
      g *= 1.0 + 0.1 * sin(wave) * soft;
      diffuseColor.rgb = g * vColor.rgb;
      surfRough = 0.96;
      surfMetal = 0.0;
      slope = (slope * mix(0.55, 1.1, clay) + vec3(0.87, 0.0, 0.49) * cos(wave) * 0.26 * soft) * step(0.5, vRestN.y);
      if (uLamp > 0.01) {
        float warm = 0.0;
        ${lamps.map(([x, z]) => `warm += exp(-0.2 * dot(w - vec2(${x.toFixed(2)}, ${z.toFixed(2)}), w - vec2(${x.toFixed(2)}, ${z.toFixed(2)})));`).join('\n        ')}
        surfLight = diffuseColor.rgb * vec3(1.0, 0.58, 0.24) * min(warm, 1.2) * uLamp * 0.8;
      }
    }`;

  /* land: for places where the ground outside is somewhere else altogether, such as down in the sea. */
  function groundMesh(solids, code, level, land, wave) {
    const k = new CS.Sculpt(), axis = [], half = 22, step = 0.8;
    for (let v = -half; v <= half + 0.01; v += step) axis.push(v);
    const out = [25, 29, 34, 41, 50, 62, 80, 110, 150];
    const line = [...out.slice().reverse().map((v) => -v), ...axis, ...out], n = line.length, p = [], t = [], hill = CS.layers(64, 5, 3, 5);
    for (const z of line) for (const x of line) {
      const d = Math.max(Math.abs(x), Math.abs(z)), h = hill[(Math.abs(Math.round(z * 0.7) + 640) % 64) * 64 + (Math.abs(Math.round(x * 0.7) + 640) % 64)];
      const road = level(x);
      p.push(x, land ? land(x, z, d, h) : d > 20 ? (h - 0.35) * clamp((d - 20) / 16, 0, 1) * 2.6 * road : 0, z);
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
    const mesh = new T.Mesh(k.geometry(), CS.surface({ scale: 0.55, bump: 1, ground: code, wave }));
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ================= sky ================= */

  /* Without air: black, full of stars, with the sun and the Earth in it. */
  /* earth: where it is, and how big it looks. */
  const spaceSky = ([ex, ey, ez, wide = 0.135]) => `
          vec3 a3 = abs(d);
          vec2 fc = a3.x > a3.y && a3.x > a3.z ? d.yz / a3.x : a3.y > a3.z ? d.xz / a3.y : d.xy / a3.z;
          c = top + mix(fogColor * 0.6, vec3(0.0), smoothstep(0.0, 0.2, d.y));
          float band = exp(-14.0 * pow(dot(d, normalize(vec3(0.55, 0.6, 0.35))), 2.0)), milk = texture2D(uDetail, fc * 0.9).g * 0.6 + texture2D(uDetail, fc * 2.7).g * 0.4;
          c += vec3(0.05, 0.055, 0.085) * band * smoothstep(0.35, 0.75, milk);
          for (int l = 0; l < 2; l++) {
            vec2 s = fc * (l == 0 ? 38.0 : 83.0) + float(l) * 7.7, cell = floor(s), at = fract(s) - 0.5;
            float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), h2 = fract(h * 91.7);
            c += mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.66), h2) * step(l == 0 ? 0.9 : 0.84 - band * 0.12, h) * smoothstep(0.17, 0.02, length(at + vec2(h2 - 0.5, fract(h2 * 7.3) - 0.5) * 0.6)) * (l == 0 ? 0.35 + 1.1 * h2 : 0.3);
          }
          float near = dot(d, fogSunDir);
          c += (vec3(9.0, 8.6, 7.8) * smoothstep(0.99935, 0.9996, near) + vec3(1.0, 0.93, 0.8) * (pow(max(near, 0.0), 900.0) * 0.9 + pow(max(near, 0.0), 60.0) * 0.1)) * moon;
          vec3 E = normalize(vec3(${[ex, ey, ez].map((v) => v.toFixed(3)).join(', ')})), U = normalize(cross(vec3(0.0, 1.0, 0.0), E)), V = cross(E, U), L = moon > 0.5 ? fogSunDir : -E;
          vec2 q = vec2(dot(d, U), dot(d, V)) / ${wide.toFixed(3)};
          float rr = length(q), rim = max(fwidth(rr), 0.002);
          if (dot(d, E) > 0.0) {
            c = mix(c, vec3(0.0), smoothstep(1.0 + rim, 1.0 - rim, rr));
            if (rr < 1.0) {
              vec3 n = q.x * U + q.y * V - sqrt(1.0 - rr * rr) * E;
              float lit = clamp(dot(n, L) * 1.25 + 0.08, 0.0, 1.0);
              vec2 m = vec2(atan(q.x, sqrt(1.0 - rr * rr)) * 0.21 + uTime * 0.0006, asin(q.y) * 0.2);
              float land = texture2D(uDetail, m * 0.9 + 0.17).g * 0.7 + texture2D(uDetail, m * 2.6).g * 0.3, cloud = texture2D(uDetail, m * vec2(1.5, 2.6) + vec2(uTime * 0.0004, 0.4)).g * 0.6 + texture2D(uDetail, m * 5.0 + 0.7).g * 0.4;
              vec3 ball = mix(vec3(0.012, 0.07, 0.24), mix(vec3(0.06, 0.15, 0.045), vec3(0.28, 0.2, 0.1), smoothstep(0.55, 0.7, land)), smoothstep(0.5, 0.54, land));
              ball = mix(ball, vec3(0.86), smoothstep(0.5, 0.68, cloud) * 0.9);
              ball = mix(ball, vec3(0.8, 0.86, 0.92), smoothstep(0.86, 0.95, abs(q.y)));
              ball += vec3(0.1, 0.28, 0.62) * pow(rr, 6.0) * 0.8;
              c = mix(c, ball * lit * 1.5, smoothstep(1.0, 1.0 - rim * 1.5, rr));
            }
            c += vec3(0.12, 0.34, 0.85) * exp(-max(rr - 1.0, 0.0) * 13.0) * step(1.0, rr) * 0.55 * clamp(dot(q.x * U + q.y * V, L) + 0.55, 0.0, 1.0);
          }`;

  function skyMesh(fogColor, top, space) {
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
      uniforms: { ...shared, fogColor: { value: fogColor }, top: { value: top }, flash: { value: 0 }, aurora: { value: 0 }, moon: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 fogColor, top;
        uniform float flash, uTime, aurora, moon;
        uniform sampler2D uDetail;
        ${CS.fogMath.uniforms}
        ${CS.fogMath.tint}
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = fogTint(d);
          ${space ? spaceSky(space) : ''}
          if (${space ? 'false' : 'd.y > 0.0'}) {
            vec2 p = d.xz / (d.y + 0.16);
            float a = texture2D(uDetail, p * 0.055 + vec2(uTime * 0.0016, 0.0)).g, b = texture2D(uDetail, p * 0.13 - vec2(uTime * 0.0025, uTime * 0.001)).g, cloud = a * 0.65 + b * 0.35;
            vec3 up = mix(top, c, smoothstep(0.34, 0.72, cloud) * 0.8);
            c = mix(c, up, smoothstep(0.03, 0.55, d.y));
            c += vec3(0.5, 0.62, 0.85) * flash * (0.25 + cloud) * smoothstep(-0.02, 0.4, d.y);
            if (moon > 0.01) {
              float open = 1.0 - smoothstep(0.42, 0.7, cloud), near = dot(d, fogSunDir);
              /* Stars: one possible star in each little square of sky. */
              vec2 s = p * 34.0, cell = floor(s), at = fract(s) - 0.5;
              float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), h2 = fract(h * 91.7);
              c += vec3(0.75, 0.85, 1.0) * step(0.93, h) * smoothstep(0.16, 0.02, length(at + vec2(h2 - 0.5, fract(h2 * 7.3) - 0.5) * 0.6)) * (0.35 + 0.65 * h2) * open * moon * smoothstep(0.1, 0.4, d.y) * 0.8;
              float wide = max(moon - 1.0, 0.0) * 0.004, disc = smoothstep(0.99895 - wide, 0.99915 - wide, near), seas = texture2D(uDetail, d.xy * 9.0).g;
              c = mix(c, vec3(0.95, 0.97, 1.0) * (0.72 + 0.4 * seas), disc * min(moon, 1.0));
              c += vec3(0.3, 0.42, 0.62) * (pow(max(near, 0.0), 350.0) * 0.5 + pow(max(near, 0.0), 40.0) * 0.1) * moon;
            }
            /* Northern lights: a slow, folded curtain. */
            if (aurora > 0.01) {
              vec2 q = d.xz / (d.y + 0.22);
              float bend = (texture2D(uDetail, q * 0.035 + vec2(uTime * 0.0021, 0.0)).g - 0.5) * 3.4 + sin(q.x * 0.8 + uTime * 0.045) * 0.5;
              float line = abs(fract((q.y + bend) * 0.27) - 0.5) * 2.0, ray = texture2D(uDetail, vec2((q.x + bend * 0.4) * 0.16 + uTime * 0.004, q.y * 0.012)).r;
              float veil = pow(1.0 - line, 3.2) * (0.3 + 1.1 * ray * ray) * smoothstep(0.05, 0.24, d.y) * (1.0 - smoothstep(0.62, 0.98, d.y));
              c += mix(vec3(0.05, 0.72, 0.36), vec3(0.32, 0.16, 0.66), smoothstep(0.16, 0.62, d.y + (ray - 0.5) * 0.2)) * veil * aurora * 0.42;
            }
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

  function grassMesh(count, solids, half, bare, HUES = ['#a89a62', '#8f8a55', '#77743f', '#b3a470', '#6b5f3b']) {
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
    const mesh = new T.InstancedMesh(g, m, count), o = new T.Object3D(), c = new T.Color();
    let n = 0;
    for (let go = 0; n < count && go < count * 12; go++) {
      const wide = go % 3 ? half + 1 : 34, x = (r() * 2 - 1) * wide, z = (r() * 2 - 1) * wide;
      if (bare(x, z) && r() > 0.05) continue;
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

  /* Rain, snow and floating dust share one trick: a box of points that wraps
     around you, so there is always some nearby and never any to spare.        */
  function weatherMesh(count, kind) {
    const rain = kind === 'rain', snow = kind === 'snow', sand = kind === 'sand';
    const g = new T.InstancedBufferGeometry(), at = new Float32Array(count * 4), r = CS.random(rain ? 5 : snow ? 8 : 6);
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
          vec3 span = ${snow ? 'vec2(15.0, 8.0)' : 'vec2(13.0, 5.0)'}.xyx, go = ${sand ? 'vec3(6.5 + seed.w * 3.0, -0.35, 2.4)' : snow ? 'vec3(0.75, -0.95 - seed.w * 0.75, 0.3)' : 'vec3(0.32, -0.1 - seed.w * 0.1, 0.12)'};
          vec3 p = mod(seed.xyz * span + go * uTime + ${snow ? '0.28 * sin(uTime * 1.1 + seed.wxy * 20.0)' : '0.35 * sin(uTime * 0.6 + seed.wxy * 20.0)'} - eye, span) - span * 0.5 + eye;
          vec4 v = viewMatrix * vec4(p, 1.0);
          vUv = vec2(position.x, position.y * 2.0 - 1.0);
          ${sand ? 'vec2 run = normalize((viewMatrix * vec4(6.5, -0.35, 2.4, 0.0)).xy + 1e-4); v.xy += run * vUv.x * (0.05 + seed.w * 0.09) + vec2(-run.y, run.x) * vUv.y * 0.004;' : ''}
          v.xy += vUv * ${sand ? '0.0' : snow ? '(0.011 + seed.w * 0.016)' : '(0.006 + seed.w * 0.011)'};
          vA = (1.0 - ${snow ? 'smoothstep(5.0, 7.4, length(p - eye))) * smoothstep(0.7, 1.6, length(p - eye)) * step(0.0, p.y)' : 'smoothstep(3.5, 6.0, length(p - eye))) * smoothstep(0.4, 1.0, length(p - eye))'};
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying float vA; varying vec2 vUv; uniform float power; uniform vec3 tint;
        void main() {
          float a = vA * power * ${rain ? '(1.0 - vUv.y) * 0.34' : `smoothstep(1.0, 0.1, length(vUv)) * ${snow ? '0.85' : '0.5'}`};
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
  CS.weatherMesh = weatherMesh;

  /* ================= the fence around the arena ================= */

  /* gaps: where a road or a track goes through. */
  function fence(k, half, r, gaps) {
    const steel = { color: '#5a5f5d', rough: 0.55, metal: 0.8, wear: 0.6, seg: 6 }, uv = [], pos = [], idx = [], step = 2.75, n = Math.round((half * 2) / step), gap = (half * 2) / n;
    for (let side = 0; side < 4; side++) {
      const place = (u, y, out) => { const a = [u, half + out], b = [[a[0], -a[1]], [a[1], a[0]], [-a[0], a[1]], [-a[1], -a[0]]][side]; return [b[0], y, b[1]]; };
      const lean = [];
      for (let i = 0; i <= n; i++) {
        lean.push((r() - 0.35) * 0.42);
        const u = -half + i * gap, l = lean[i], road = side % 2 === 0 && gaps.some((g) => Math.abs((side ? -u : u) - g.x) < g.post);
        if (road) continue;
        k.tube([place(u, -0.1, 0.4), place(u, 1.3, 0.4 + l * 0.4), place(u, 2.5, 0.4 + l)], 0.034, steel);
        k.tube([place(u, 2.48, 0.4 + l), place(u, 2.78, 0.2 + l)], 0.02, steel);
      }
      for (let i = 0; i < n; i++) {
        const u0 = -half + i * gap, u1 = u0 + gap, mid = ((u0 + u1) / 2) * (side ? -1 : 1), road = side % 2 === 0 && gaps.find((g) => Math.abs(mid - g.x) < g.wide);
        if (road) { if (road.thin && i % 2) continue; k.place({ at: place((u0 + u1) / 2, 0, 0.7), rot: [0, side % 2 ? 0 : Math.PI / 2, 0] }, () => { k.slab([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.33], [0.1, 0.84], [-0.1, 0.84], [-0.17, 0.33], [-0.3, 0.08]], 2.5, { color: '#7d7b72', rough: 0.95 }); }); continue; }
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

  /* ================= what makes each place itself ================= */

  /* moods, ground, where the fence opens, where nothing grows, what lies on things,
     the colour of loose ground (snow or dirt), footsteps, and the scenery outside.  */
  const LOOKS = {
    arena: {
      moods: ROAD, snow: false, soil: [0.18, 0.155, 0.12], steps: ['step1', 'step2'], grass: 1, falls: ['rain', 'motes'],
      ground: (map, q) => (q.shadow >= 2048 ? '\n#define RIPPLES\n' : '') + GROUND,
      level: (x) => clamp((Math.abs(x) - 5) / 8, 0, 1),
      bare: (x, z) => Math.abs(x - Math.sin(z * 0.045) * 0.9) < 3.9,
      gaps: () => [{ x: 0, post: 3, wide: 4.5, thin: true }],
      outside: (w, far, r) => w.outsideRoad(far, r),
    },
    desert: {
      moods: SAND, snow: false, soil: [0.5, 0.36, 0.21], steps: ['sand1', 'sand2'], grass: 0.3, falls: ['motes', 'sand'],
      ground: (map) => sandGround(lampsOf(map).map((l) => [l.x, l.z])),
      level: (x) => 0.25 + 1.75 * clamp((Math.abs(x) - 4) / 12, 0, 1),
      bare: (x) => Math.abs(x) < 3 || Math.abs(x * 13.7) % 1 > 0.45,
      gaps: () => [{ x: 0, post: 3, wide: 4.5, thin: true }],
      outside: (w, far, r) => w.outsideDesert(far, r),
    },
    station: {
      moods: SNOW, snow: true, soil: [0.5, 0.55, 0.63], steps: ['snow1', 'snow2'], grass: 0.4, falls: ['snow'],
      ground: (map) => snowGround(map.tracks, lampsOf(map).map((l) => [l.x, l.z])),
      level: (x) => clamp((Math.min(Math.abs(x + 6.6), Math.abs(x - 7.2)) - 3) / 6, 0, 1),
      bare: (x) => Math.abs(x) < 2.6 || Math.abs(x + 6.6) < 1.9 || Math.abs(x - 7.2) < 1.9,
      gaps: (map) => map.tracks.map((x) => ({ x, post: 0.9, wide: 1.4 })),
      outside: (w, far, r) => w.outsideStation(far, r),
    },
  };
  CS.looks = LOOKS;
  /* Where the bulbs of a map's lamps hang. */
  const lampsOf = (map) => map.props.filter((p) => p.kind === 'lamp').map((p) => ({ x: p.x - Math.sin(p.rot) * 0.8, y: 3.36, z: p.z - Math.cos(p.rot) * 0.8 }));

  /* ================= putting the place together ================= */

  /* Where there are no real shadows: a soft dark spot under everybody's feet. */
  class Spots {
    constructor() {
      const tex = CS.drawTexture(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,0.62)'); q.addColorStop(0.45, 'rgba(0,0,0,0.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
      this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), CS.fogged(new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 40);
      this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.count = 0;
      this.at = new T.Object3D();
    }
    under(game, eye) {
      let n = 0; const { mesh, at } = this;
      const put = (x, z, y, size) => { if (n >= 40 || Math.hypot(x - eye.x, z - eye.z) > 26) return; at.position.set(x, game.floorAt(x, z, y + 0.3) + 0.012, z); at.scale.setScalar(size); at.updateMatrix(); mesh.setMatrixAt(n++, at.matrix); };
      for (const f of game.foes) if (!f.dead && f.kind !== 'ghost' && f.thing === undefined && f.y > -0.5) put(f.x, f.z, f.y, (CS.ENEMIES[f.kind].size || 0.5) * 2.6);
      for (const p of game.players) if (!p.me && p.alive && !p.away && p.thing === undefined) put(p.x, p.z, p.y || 0, 1.15);
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    }
  }

  CS.World = class World {
    constructor({ scene, renderer, kind, game, quality }) {
      this.scene = scene;
      this.renderer = renderer;
      this.kind = kind;
      this.real = kind === 'camera';
      this.base = CS.theme = CS.baseOf(kind);
      this.look = LOOKS[this.base] || LOOKS.arena;
      this.map = CS.MAPS[kind];
      this.moods = this.look.moods;
      this.soil = this.look.soil;
      this.steps = this.look.steps;
      this.falls = [];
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
      this.stuff = CS.surface({ scale: 0.9, bump: this.look.bump || 1, snow: this.look.snow && !this.real });
      const near = new CS.Sculpt(), solids = game.solids;
      game.props.forEach((p, n) => {
        if (p.kind !== 'barrel') { CS.addProp(near, p); return; }
        const k = new CS.Sculpt();
        CS.addProp(k, { ...p, x: 0, z: 0 });
        const m = new T.Mesh(k.geometry(), this.stuff);
        m.position.set(p.x, 0, p.z);
        m.rotation.y = p.x * 3;
        m.castShadow = m.receiveShadow = true;
        this.group.add(m);
        this.barrels.set(n, m);
      });
      this.group.add(CS.spread(near.geometry(), this.stuff, { cast: true }));
      this.movers = new CS.Movers(this, game);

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
      if (!this.quality.shadow) this.group.add((this.spots = new Spots()).mesh);
    }

    buildArena(game, solids) {
      const r = CS.random(2024), far = new CS.Sculpt(), half = game.half, q = this.quality, { look, map } = this;
      const code = look.ground(map, q);
      if (look.wave) this.wave = { value: new T.Vector4(0, 0, 999, 0) };
      this.group.add((this.ground = look.shell ? look.shell(this, solids, code) : groundMesh(solids, code, look.level, look.land, this.wave)));
      this.group.add((this.sky = skyMesh(this.fog.color, this.top, look.space)));
      if (look.edge) look.edge(far, half, r); else this.group.add(fence(far, half, r, look.gaps(map)));
      look.outside(this, far, r);
      this.group.add(CS.spread(far.geometry(), this.stuff));
      this.group.add((this.grass = grassMesh(Math.round(q.grass * look.grass), solids, half, look.bare, look.hues)));
      this.group.add((this.mist = mistMesh(q.mist)));
      this.mist.visible = look.mist !== 0;
      /* A few lamps that really light up whoever walks under them. */
      if (look.bulbs && q.shadow > 512) this.bulbs = look.bulbs(map).slice(0, q.shadow > 1024 ? 3 : 1).map((b) => { const l = new T.PointLight(b.color, b.power, b.far, 1.6); l.position.set(...b.at); this.group.add(l); return { ...b, l }; });
      for (const kind of look.falls) { const mesh = weatherMesh(kind === 'motes' ? q.motes : q.rain, kind); this.falls.push({ kind, mesh }); this.group.add(mesh); }
    }

    outsideRoad(far, r) {
      /* Dead woods all around, thinner near the road. */
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * 6.283 + r() * 0.12, d = 20 + r() * 22, x = Math.sin(a) * d * 1.1, z = Math.cos(a) * d * 1.1;
        if (Math.abs(x) < 5.5) continue;
        CS.addProp(far, { kind: 'tree', x, z, far: true, rot: r() * 6, size: 1 + r() * 0.9, look: i });
      }
      this.pylons(far);
      CS.addRuin(far, -24, -36, 0.5, 15, 10, r);
      CS.addRuin(far, 21, -42, -0.35, 13, 13, r);
      CS.addRuin(far, 42, 4, -1.4, 18, 9, r);
      CS.addRuin(far, -41, 6, 1.5, 14, 12, r);
      CS.addRuin(far, 14, 43, 3, 16, 8, r);
      this.poles(far, 5.4, [-44, -30, -16.9, 3, 19, 33]);
      /* More wrecks on the road outside. */
      for (const p of [{ kind: 'car', x: -2.2, z: -21.5, rot: 0.5, color: 'white' }, { kind: 'car', x: 2.6, z: -27, rot: -2.7, color: 'blue' }, { kind: 'van', x: -1.8, z: -34, rot: 0.2 }, { kind: 'car', x: 1.2, z: 22.5, rot: 2.2, color: 'green' }, { kind: 'car', x: -22, z: -13, rot: 1.9, color: 'rust' }]) CS.addProp(far, p);
      this.sign(far);
    }

    outsideStation(far, r) {
      const [a, b] = this.map.tracks;
      for (const x of [a, b]) CS.addTrack(far, x);
      CS.addStation(far, 0.4, -25.5, 0);
      CS.addWaterTower(far, -15.5, -27, 0.4);
      CS.addEngine(far, b, -26, Math.PI);
      for (const p of [{ kind: 'wagon', x: a, z: -25, color: 'green' }, { kind: 'wagon', x: a, z: -35.5, color: 'rust' }, { kind: 'wagon', x: b, z: 25, color: 'rust' }, { kind: 'wagon', x: a, z: 27, color: 'grey' }, { kind: 'container', x: 22, z: -9, rot: 0.3, color: 'orange' }, { kind: 'container', x: 23, z: 3, rot: -0.2, color: 'blue' }, { kind: 'container', x: -22.5, z: -4, rot: 0.1, color: 'grey' }]) CS.addProp(far, p);
      /* Fir woods on every side, right up to the fence. */
      for (let i = 0; i < 76; i++) {
        const t = (i / 76) * 6.283 + r() * 0.1, d = 21 + r() * r() * 30, x = Math.sin(t) * d * 1.08, z = Math.cos(t) * d * 1.08;
        if (Math.min(Math.abs(x - a), Math.abs(x - b)) < 3.4 || (Math.abs(x) < 11.5 && z < -18 && z > -34) || Math.hypot(x + 15.5, z + 27) < 4) continue;
        CS.addProp(far, { kind: 'pine', x, z, far: true, rot: r() * 6, size: 0.9 + r() * 1.05, look: i });
      }
      this.pylons(far);
      this.poles(far, -10.4, [-46, -33, -19.5, 18.5, 31, 44]);
      this.sign(far, { x: -2.6, z: -17.9, tilt: -0.05, back: '#e4e2d4', ink: '#1f3550', lines: ['LAST STOP', 'ALL TRAINS', 'CANCELLED'] });
      this.glowLamps([[b - 0.85, 2, -19.7, 4.2]]);
    }

    outsideDesert(far, r) {
      for (const [x, z, w, h] of [[-46, -62, 17, 21], [30, -84, 24, 27], [-8, -104, 15, 17], [78, -30, 21, 24], [-86, 8, 22, 19], [62, 58, 20, 22], [-44, 78, 24, 26], [8, 96, 17, 15]]) CS.addMesa(far, x, z, w, h, r);
      CS.addTower(far, -23.5, -27, r);
      /* The rest of the town, too far gone to walk through. */
      for (const p of [{ x: 12, z: -24, rot: 0.3, look: 2 }, { x: 25.5, z: -14, rot: -1.2, look: 0 }, { x: -24, z: -5, rot: 1.4, look: 1 }, { x: 23.5, z: 9, rot: -1.7, look: 3 }, { x: -12, z: 25, rot: 2.9, look: 2 }, { x: 13, z: 26, rot: 3.4, look: 1 }, { x: -13.5, z: -31, rot: 0.15, look: 3 }]) CS.addProp(far, { kind: 'house', size: 1.12, ...p });
      for (const p of [{ kind: 'adobe', x: 21, z: -4, rot: 0.2 }, { kind: 'adobe', x: -21.5, z: 14, rot: -0.3 }, { kind: 'car', x: 2.4, z: -23, rot: 0.7, color: 'white' }, { kind: 'van', x: -2.6, z: -32, rot: -0.3 }, { kind: 'car', x: -1.6, z: 23.5, rot: 2.5, color: 'blue' }]) CS.addProp(far, p);
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * 6.283 + r() * 0.12, d = 20.5 + r() * r() * 34, x = Math.sin(a) * d * 1.08, z = Math.cos(a) * d * 1.08;
        if (Math.abs(x) < 4.6 || Math.hypot(x + 23.5, z + 27) < 4) continue;
        CS.addProp(far, { kind: i % 5 < 3 ? 'palm' : 'cactus', x, z, far: true, rot: r() * 6, size: (i % 5 < 3 ? 1 : 1.3) + r() * 0.5, look: i });
      }
      this.poles(far, 5.6, [-46, -33, -19.5, 18.5, 31, 44]);
      this.sign(far, { x: -6.1, z: -17.7, tilt: 0.05, back: '#7a4a26', ink: '#efe0b8', lines: ['OASIS TOWN', 'NO WATER LEFT', 'TURN BACK'] });
      this.glowLamps();
    }

    /* A soft halo around every lamp, and around anything else that shines at night. */
    glowLamps(more = []) {
      const tex = CS.drawTexture(64, 64, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,0.42)'); q.addColorStop(0.5, 'rgba(255,255,255,0.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
      this.haloTex = tex;
      this.halos = [...lampsOf(this.map).map((l) => [l.x, l.y - 0.05, l.z, 2.5]), ...more].map(([x, y, z, size, color = '#ffb45e']) => {
        const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
        s.position.set(x, y, z);
        s.scale.setScalar(size);
        s.renderOrder = 25;
        this.group.add(s);
        return s;
      });
    }

    pylons(far) {
      CS.addPylon(far, -30, -44, 0.35);
      CS.addPylon(far, 36, -58, 0.3, 28);
      CS.addPylon(far, -58, 34, 0.9);
      for (const [a, b] of [[5.6, 0.66], [4.6, 0.8], [3.6, 0.93]]) for (const s of [1, -1]) { const p = (x, z, t, h) => [x + Math.cos(t) * s * a * 0.94, h * b - 1.1, z - Math.sin(t) * s * a * 0.94]; CS.addWire(far, p(-30, -44, 0.35, 26), p(36, -58, 0.3, 28), 5, 0.03); CS.addWire(far, p(-30, -44, 0.35, 26), p(-58, 34, 0.9, 26), 6, 0.03); }
    }
    poles(far, x0, poles) {
      poles.forEach((z, i) => {
        CS.addPole(far, x0 + (i % 2) * 0.2, z, [0.03, -0.05, 0.09, -0.03, 0.05, 0][i]);
        if (i) for (const x of [-0.8, 0.8]) CS.addWire(far, [x0 + ((i - 1) % 2) * 0.2 + x, 7.05, poles[i - 1] + 0.08], [x0 + (i % 2) * 0.2 + x, 7.05, z + 0.08], 0.9, 0.014);
      });
    }

    /* A crooked sign straight ahead, so the first thing you see tells a story. */
    sign(k, { x: sx = -6.6, z: sz = -17.6, tilt = 0.07, back = '#28402f', ink = '#c3c1ad', lines = ['ROAD CLOSED', 'NO SURVIVORS', 'PAST THIS POINT'] } = {}) {
      const steel = { color: '#5d6163', rough: 0.5, metal: 0.8, wear: 0.6 };
      for (const x of [-1.15, 1.15]) k.can(0.045, 0.045, 3.6, { at: [sx + x, 1.7, sz], rot: [0, 0, tilt], seg: 7, ...steel });
      const tex = CS.drawTexture(512, 256, (g, w, h) => {
        g.fillStyle = back; g.fillRect(0, 0, w, h);
        g.strokeStyle = ink; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28);
        g.fillStyle = ink; g.textAlign = 'center';
        g.font = '700 62px Archivo, Arial, sans-serif'; g.fillText(lines[0], w / 2, 102);
        g.font = '600 38px Archivo, Arial, sans-serif'; g.fillText(lines[1], w / 2, 158); g.fillText(lines[2], w / 2, 206);
        const r = CS.random(3);
        for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(84,46,24,0.4)' : 'rgba(20,26,20,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 26, 2 + r() * 9, r() * 3, 0, 6.3); g.fill(); }
        for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h; g.fillStyle = '#0c0d0b'; g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(190,188,170,0.5)'; g.lineWidth = 2; g.stroke(); }
      });
      const m = new T.Mesh(new T.PlaneGeometry(3, 1.5), CS.fogged(new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide })));
      m.position.set(sx - tilt * 2.1, 2.75, sz + 0.08);
      m.rotation.z = tilt;
      this.group.add(m);
    }

    /* size 0: none at all. */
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
      if (CS.season && !this.real) name = CS.feastMood(this.moods, CS.season, this.base) || name;
      if (this.mood === name) return;
      this.mood = name;
      if (this.turned && this.turned !== name) this.haste = this.turned = 0;
      const m = this.moods[name], old = this.env;
      this.env = this.reflect(m);
      this.scene.environment = this.env.texture;
      if (old) old.dispose();
      this.from = now ? null : { ...this.now, fog: this.now.fog.clone(), glow: this.now.glow.clone(), sky: this.now.sky.clone(), sun: this.now.sun.clone(), top: this.now.top.clone(), under: this.now.under.clone(), sunAt: this.now.sunAt.slice() };
      this.blend = now ? 1 : 0;
      this.apply(now ? 1 : 0);
    }

    /* Snow on everything that faces up, and on the ground, for as long as it is asked for. */
    whiten(on) {
      if (this.real || this.white === on || this.look.snow) return;
      this.white = on;
      const old = this.stuff, dirt = this.ground.material, lamp = old.userData.own.uGlow.value;
      this.stuff = CS.surface({ scale: 0.9, bump: this.look.bump || 1, snow: on }); this.stuff.userData.own.uGlow.value = lamp;
      this.group.traverse((o) => { if (o.material === old) o.material = this.stuff; });
      this.ground.material = CS.surface({ scale: 0.55, bump: 1, ground: this.look.ground(this.map, this.quality) + (on ? CS.SNOWED.replace('DRY', this.look.dry || '999.0') : ''), wave: this.wave });
      dirt.dispose(); this.old = old;
      this.soil = on ? [0.5, 0.55, 0.63] : this.look.soil; this.steps = on ? ['snow1', 'snow2'] : this.look.steps;
    }

    apply(k) {
      const a = this.from, b = this.moods[this.mood], n = this.now;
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

    /* Which hat an enemy wears here. Only the time machine has any. */
    eraHat() { return ''; }
    barrel(prop, there) { const m = this.barrels.get(prop); if (m) m.visible = there; }

    update(dt, camera, eye) {
      this.time += dt;
      shared.uTime.value = this.time % 3600;
      if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / (this.haste || 7)); this.apply(this.blend * this.blend * (3 - 2 * this.blend)); }
      const n = this.now, dir = shared.fogEye.value;
      camera.getWorldDirection(dir);

      if (this.real) {
        const l = (this.room.light = damp(this.room.light, this.room.want || 1, 2.5, dt)), day = ROAD.day;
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
      this.mist.material.uniforms.eye.value.copy(eye);
      this.mist.material.uniforms.fogColor.value.copy(this.fog.color);
      for (const { kind, mesh } of this.falls) {
        const u = mesh.material.uniforms, power = n[kind];
        mesh.visible = power > 0.02;
        u.eye.value.copy(eye);
        u.power.value = power;
        if (kind === 'rain') u.tint.value.setRGB(0.42 + bolt, 0.5 + bolt, 0.56 + bolt);
        else if (kind === 'motes' || kind === 'sand') u.tint.value.copy(n.glow).multiplyScalar(1.15);
        else u.tint.value.copy(n.top).lerp(n.glow, 0.5).multiplyScalar(1.25).addScalar(0.16);
      }
      const sky = this.sky.material.uniforms;
      sky.aurora.value = n.aurora;
      sky.moon.value = n.moon;
      shared.uLamp.value = n.lamp;
      if (this.tick) this.tick(dt, this.time);
      if (this.bulbs) this.bulbs.forEach((b, i) => { b.l.intensity = b.power * n.lamp * (b.fire ? 0.85 + 0.15 * Math.sin(this.time * 11 + i * 2) * Math.sin(this.time * 7.3 + i) : 1); });
      if (this.halos) {
        this.stuff.userData.own.uGlow.value = 0.3 + 0.7 * n.lamp;
        /* One lamp has a bad connection. */
        this.halos.forEach((h, i) => { h.material.opacity = n.lamp * (i === 1 && Math.sin(this.time * 9) + Math.sin(this.time * 23.7) > 1.45 ? 0.12 : this.flicker ? 0.5 + 0.12 * Math.sin(this.time * 9 + i * 2.1) * Math.sin(this.time * 6.1 + i) : 0.62); });
      }
    }

    /* Drops detail on phones that struggle. Doing without shadows waits for the next map: it would mean a long pause now. */
    trim(level) {
      const q = CS.QUALITY[level];
      this.quality = q;
      this.level = level;
      if (this.sun.castShadow) this.setShadow(q.shadow || 512);
      if (this.real) return;
      this.grass.count = Math.min(this.grass.count, q.grass);
      this.mist.geometry.instanceCount = Math.min(this.mist.geometry.instanceCount, q.mist);
      for (const { mesh } of this.falls) mesh.geometry.instanceCount = Math.min(mesh.geometry.instanceCount, q.rain);
    }

    dispose() {
      this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const t of [o.material.map, ((o.material.uniforms || {}).tex || {}).value]) if (t) t.dispose(); o.material.dispose(); } });
      if (this.sun.shadow.map) this.sun.shadow.map.dispose();
      if (this.env) this.env.dispose();
      this.scene.environment = null;
      this.scene.remove(this.group);
    }
  };
})();
