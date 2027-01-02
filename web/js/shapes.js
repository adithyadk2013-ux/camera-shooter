/* Camera Shooter - tools for making 3D shapes, surfaces and fog in code.
   Nothing is loaded from outside: every model and texture is built at start-up. */
(function () {
  const CS = window.CS, T = window.THREE;

  /* ================= noise and textures ================= */

  /* Smooth random hills on a square that repeats without a seam. */
  function noise(size, cells, seed) {
    const r = CS.random(seed), grid = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(size * size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells, v = (y / size) * cells, i = Math.floor(u), j = Math.floor(v);
        let a = u - i, b = v - j;
        a = a * a * (3 - 2 * a);
        b = b * b * (3 - 2 * b);
        const at = (p, q) => grid[((q % cells) * cells) + (p % cells)];
        out[y * size + x] = (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
      }
    return out;
  }
  function layers(size, cells, count, seed) {
    const out = new Float32Array(size * size);
    let size2 = 1, sum = 0;
    for (let k = 0; k < count; k++) {
      const n = noise(size, cells << k, seed + k * 31);
      for (let i = 0; i < out.length; i++) out[i] += n[i] * size2;
      sum += size2;
      size2 *= 0.55;
    }
    let lo = 1e9, hi = -1e9;
    for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
    return out;
  }
  CS.noise = noise;
  CS.layers = layers;

  function texture(size, fill, srgb) {
    const data = new Uint8Array(size * size * 4), px = [0, 0, 0, 255];
    for (let i = 0; i < size * size; i++) {
      px[3] = 255;
      fill(i % size, Math.floor(i / size), px, i);
      data[i * 4] = px[0]; data[i * 4 + 1] = px[1]; data[i * 4 + 2] = px[2]; data[i * 4 + 3] = px[3];
    }
    const t = new T.DataTexture(data, size, size, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }
  CS.texture = texture;

  /* One small texture gives every surface its grain (red) and stains (green).
     Blue and alpha hold the slope of its bumps, so relief stays smooth up close. */
  function detailTexture() {
    const n = 256, grain = layers(n, 24, 3, 11), stain = layers(n, 4, 5, 57), h = grain.map((g, i) => g * 0.6 + stain[i] * 1.6);
    const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
    return texture(n, (x, y, px, i) => {
      px[0] = grain[i] * 255;
      px[1] = stain[i] * 255;
      px[2] = CS.clamp(128 + (at(x + 1, y) - at(x - 1, y)) * 620, 0, 255);
      px[3] = CS.clamp(128 + (at(x, y + 1) - at(x, y - 1)) * 620, 0, 255);
    });
  }

  /* ================= fog =================
     Thicker near the ground, brighter towards the sun, drifting with the wind.
     It replaces the 3D engine's plain fog for everything at once.              */
  const shared = (CS.shared = {
    uDetail: { value: detailTexture() },
    uTime: { value: 0 },
    uWet: { value: 0 },
    uLamp: { value: 0 },
    fogSunDir: { value: new T.Vector3(0, 0.2, -1).normalize() },
    fogSunColor: { value: new T.Vector3(1, 1, 1) },
    /* x: ground fog, y: how fast it thins with height, z: torch glow, w: drifting patches */
    fogMore: { value: new T.Vector4(0.05, 0.5, 0, 0.5) },
    fogEye: { value: new T.Vector3(0, 0, -1) },
  });

  const fogUniforms = `
    uniform vec3 fogSunDir;
    uniform vec3 fogSunColor;
    uniform vec4 fogMore;
    uniform vec3 fogEye;`;
  const fogMath = `
    vec3 fogTint(vec3 dir) {
      float s = max(dot(dir, fogSunDir), 0.0);
      vec3 c = mix(fogColor, fogSunColor, 0.75 * pow(s, 5.0) + 0.25 * s * s);
      return c + vec3(0.62, 0.66, 0.6) * fogMore.z * smoothstep(0.86, 1.0, dot(dir, fogEye));
    }`;
  const fogAmount = `
    float fogAmount(vec3 ray, vec3 eye) {
      float d = length(ray), y0 = max(eye.y, 0.0), y1 = max(eye.y + ray.y, 0.0), k = fogMore.y;
      float thick = abs(y1 - y0) < 0.02 ? exp(-k * y0) : (exp(-k * y0) - exp(-k * y1)) / (k * (y1 - y0));
      float drift = texture2D(uDetail, (eye.xz + ray.xz) * 0.017 + vec2(uTime * 0.006, uTime * 0.0023)).g;
      float od = d * (fogDensity + fogMore.x * thick) * mix(1.0, 0.45 + 1.15 * drift, fogMore.w);
      return 1.0 - exp(-od - od * od * 0.35);
    }`;
  T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor;
    uniform float fogDensity;
    varying vec3 vFogRay;
    ${fogUniforms}
    #ifndef HAS_DETAIL
      uniform sampler2D uDetail;
      uniform float uTime;
    #endif
    ${fogMath}
    ${fogAmount}
  #endif`;
  T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogTint(normalize(vFogRay)), fogAmount(vFogRay, cameraPosition));
  #endif`;
  CS.fogMath = { uniforms: fogUniforms, tint: fogMath, amount: fogAmount };

  /* ================= one surface for (almost) everything =================
     Colour comes from the corners of the model. `surf` carries
     x: roughness, y: metal, z: glow, w: rust and wear.
     `snow` lets snow lie on whatever faces up. Bare polished steel stays clear. */
  const SNOW = `
          float lie = smoothstep(0.62, 0.86, normalize(vRestN).y + (dt.r - 0.5) * 0.3 + (dw.g - 0.5) * 0.42) * (1.0 - step(0.95, vSurf.y)) * (1.0 - step(0.01, vSurf.z));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.77, 0.85) * (0.84 + 0.3 * dt.r), lie);
          surfMetal *= 1.0 - lie;
          surfRough = mix(surfRough, 0.92, lie);
          slope *= 1.0 - 0.6 * lie;`;
  /* The same for the ground: deep in most places, thin where it is trodden, and none where something glows. */
  CS.SNOWED = `
          { float far = smoothstep(17.0, 24.0, max(abs(vRest.x), abs(vRest.z))), sn = smoothstep(0.33 - 0.3 * far, 0.6 - 0.3 * far, dw.g * 0.75 + dt.r * 0.32 + 0.1) * (1.0 - clamp(dot(surfLight, vec3(5.0)), 0.0, 1.0)) * step(max(abs(vRest.x), abs(vRest.z)), DRY);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7, 0.76, 0.86) * (0.8 + 0.32 * dt.r) * mix(0.62, 1.0, vColor.r), sn * 0.94);
          surfMetal *= 1.0 - sn; surfRough = mix(surfRough, 0.95, sn); slope *= 1.0 - 0.5 * sn; }`;
  const ERA = `
          { float off = length(vRest.xz - vec2(-0.5, -5.9)) - uWave.z + (dw.g - 0.5) * 1.6; if (abs((off < 0.0 ? uWave.y : uWave.x) - uEra) > 0.5) discard; float rim = 1.0 - smoothstep(0.0, 1.5, abs(off)); surfLight += vec3(2.4, 1.35, 0.4) * rim * rim * uWave.w; }`;
  /* For the slowest phones: one look at the pattern instead of three, no small dents, and a simpler way to catch the light. */
  const QUICK = `
          vec4 detail(float k) {
            vec3 w = abs(vRestN), q = vRest * k;
            bumps = vec3(0.0);
            return texture2D(uDetail, w.y > w.x && w.y > w.z ? q.xz + 0.31 : w.x > w.z ? q.zy : q.xy + 0.67);
          }`;
  CS.surface = function ({ scale = 1.6, rim = 0, bump = 1, material = {}, ground = '', snow = false, era, wave } = {}) {
    const quick = CS.quick && !material.envMap;
    const m = quick ? new T.MeshLambertMaterial({ vertexColors: true, ...material }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...material });
    const own = { uFlash: { value: 0 }, uGone: { value: 0 }, uRim: { value: new T.Color(rim) }, uScale: { value: scale }, uBump: { value: bump }, uGlow: { value: 1 }, uIce: { value: 0 }, uMark: { value: 0 }, uSweep: { value: 0 } }, timed = era !== undefined;
    /* The time machine: a ring runs out from the middle, and only what belongs to the time on your side of it is there. */
    if (wave) own.uWave = wave;
    if (timed) own.uEra = { value: era };
    m.userData.own = own;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared, own);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 surf;
          varying vec4 vSurf;
          varying vec3 vRest;
          varying vec3 vRestN;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vSurf = surf;
          vRest = position;
          vRestN = normal;
          #ifdef USE_INSTANCING
            vRest += vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]) * 0.37;
          #endif`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          #define HAS_DETAIL
          uniform sampler2D uDetail;
          uniform float uTime, uWet, uLamp, uFlash, uGone, uScale, uBump, uGlow, uIce, uMark, uSweep;
          uniform vec3 uRim;
          ${wave ? 'uniform vec4 uWave;' : ''}${timed ? 'uniform float uEra;' : ''}
          varying vec4 vSurf;
          varying vec3 vRest;
          varying vec3 vRestN;
          vec3 bumps;
          ${quick ? QUICK : `vec4 detail(float k) {
            vec3 w = pow(abs(vRestN), vec3(5.0));
            w /= w.x + w.y + w.z + 1e-4;
            vec3 q = vRest * k;
            vec4 a = texture2D(uDetail, q.zy), b = texture2D(uDetail, q.xz + 0.31), c = texture2D(uDetail, q.xy + 0.67);
            vec2 sa = a.ba - 0.5, sb = b.ba - 0.5, sc = c.ba - 0.5;
            bumps = vec3(0.0, sa.y, sa.x) * w.x + vec3(sb.x, 0.0, sb.y) * w.y + vec3(sc.x, sc.y, 0.0) * w.z;
            return a * w.x + b * w.y + c * w.z;
          }`}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec4 dw = detail(uScale * 0.31);
          vec3 slope = bumps * 0.7;
          vec4 dt = detail(uScale);
          slope += bumps;
          vec3 surfLight = vec3(0.0);
          float surfRough = vSurf.x, surfMetal = vSurf.y, surfUp = clamp(vRestN.y, 0.0, 1.0);
          diffuseColor.rgb *= mix(0.72, 1.2, dt.r) * mix(0.72, 1.16, dw.g);
          float rust = smoothstep(0.8 - vSurf.w * 0.52, 0.9 - vSurf.w * 0.42, dw.g * 0.6 + dt.g * 0.3 + dt.r * 0.12) * step(0.01, vSurf.w);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075, 0.032, 0.017), vec3(0.2, 0.088, 0.04), dt.r * 0.8 + dw.g * 0.3), rust);
          surfMetal *= 1.0 - rust;
          surfRough = mix(surfRough, 0.95, rust) + (dt.g - 0.5) * 0.24;
          ${timed ? ERA : ''}
          if (uGone > 0.0) {
            float ash = dw.r * 0.35 + dt.g * 0.4 + dt.r * 0.25 - uGone;
            if (ash < 0.0) discard;
            diffuseColor.rgb *= smoothstep(0.0, 0.22, ash);
          }
          if (uIce > 0.0) {
            float rime = uIce * (0.72 + 0.28 * smoothstep(0.35, 0.6, dw.g));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.6, 0.82) * (0.7 + 0.6 * dt.r), rime);
            surfRough = mix(surfRough, 0.12, rime);
            surfLight += vec3(0.02, 0.07, 0.12) * uIce;
          }
          ${snow ? SNOW : ''}
          ${ground}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(surfRough, surfRough * 0.35, uWet * (0.25 + 0.75 * surfUp)), 0.06, 1.0);`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = surfMetal;')
        .replace('#include <normal_fragment_maps>', quick ? '' : `#include <normal_fragment_maps>
          {
            vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
            float det = dot(px, r1) * (gl_FrontFacing ? 1.0 : -1.0);
            vec3 tilt = sign(det) * (dot(slope, dFdx(vRest)) * r1 + dot(slope, dFdy(vRest)) * r2);
            normal = normalize(abs(det) * normal - tilt * uBump);
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vColor.rgb * vSurf.z * uGlow + surfLight;`)
        .replace('#include <opaque_fragment>', `
          float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          outgoingLight += uRim * edge * edge * edge;
          outgoingLight = mix(outgoingLight, vec3(1.7, 1.5, 1.25), uFlash);
          if (uGone > 0.0) {
            float ash2 = dw.r * 0.35 + dt.g * 0.4 + dt.r * 0.25 - uGone;
            outgoingLight += vec3(2.2, 0.75, 0.16) * smoothstep(0.075, 0.0, ash2);
          }
          #include <opaque_fragment>`);
    };
    const key = (quick ? 'quick' : 'surface') + (snow ? ' snow ' : '') + (timed ? ' timed ' : '') + (wave ? ' wave ' : '') + ground;
    m.customProgramCacheKey = () => key;
    return m;
  };

  /* For simple see-through or unlit materials that still sit in the fog. */
  CS.fogged = function (m) {
    m.onBeforeCompile = (sh) => Object.assign(sh.uniforms, shared);
    m.customProgramCacheKey = () => 'fogged';
    return m;
  };

  /* ================= sculpting =================
     Collects pieces into one model, so a whole character is a single draw.     */
  const v = new T.Vector3(), nm = new T.Matrix3(), tint = new T.Color();
  class Sculpt {
    constructor(look = {}) {
      this.p = []; this.n = []; this.c = []; this.s = []; this.b = []; this.i = [];
      this.look = { color: '#888888', rough: 0.8, metal: 0, glow: 0, wear: 0, bone: 0, ...look };
      this.m = new T.Matrix4();
      this.skinned = false;
    }
    /* Changes the look for everything inside fn. */
    with(look, fn) {
      const old = this.look;
      this.look = { ...old, ...look };
      fn(this);
      this.look = old;
      return this;
    }
    /* Moves, turns or scales everything inside fn. */
    place({ at = [0, 0, 0], rot = [0, 0, 0], scale = 1 }, fn) {
      const old = this.m, s = typeof scale === 'number' ? [scale, scale, scale] : scale;
      this.m = old.clone().multiply(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...s)));
      fn(this);
      this.m = old;
      return this;
    }
    /* verts: [x,y,z,...], norms the same length or null to work them out, tris: indices. */
    raw(verts, norms, tris, o = {}) {
      const k = { ...this.look, ...o }, base = this.p.length / 3;
      let mat = this.m;
      if (o.at || o.rot || o.scale) {
        const s = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : o.scale || [1, 1, 1];
        mat = mat.clone().multiply(new T.Matrix4().compose(new T.Vector3(...(o.at || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))), new T.Vector3(...s)));
      }
      const flip = mat.determinant() < 0;
      if (!norms) {
        norms = new Array(verts.length).fill(0);
        for (let t = 0; t < tris.length; t += 3) {
          const [a, b, c] = [tris[t] * 3, tris[t + 1] * 3, tris[t + 2] * 3];
          const ux = verts[b] - verts[a], uy = verts[b + 1] - verts[a + 1], uz = verts[b + 2] - verts[a + 2], wx = verts[c] - verts[a], wy = verts[c + 1] - verts[a + 1], wz = verts[c + 2] - verts[a + 2];
          const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
          for (const q of [a, b, c]) { norms[q] += nx; norms[q + 1] += ny; norms[q + 2] += nz; }
        }
      }
      if (k.bone) this.skinned = true;
      nm.getNormalMatrix(mat);
      for (let q = 0; q < verts.length; q += 3) {
        const lx = verts[q], ly = verts[q + 1], lz = verts[q + 2];
        v.set(norms[q], norms[q + 1], norms[q + 2]);
        const paint = k.paint ? k.paint(lx, ly, lz, v.x, v.y, v.z, q / 3) || {} : null;
        v.applyMatrix3(nm).normalize();
        this.n.push(v.x, v.y, v.z);
        v.set(lx, ly, lz).applyMatrix4(mat);
        this.p.push(v.x, v.y, v.z);
        const f = paint ? { ...k, ...paint } : k;
        tint.set(f.color);
        const d = f.dim === undefined ? 1 : f.dim;
        this.c.push(tint.r * d, tint.g * d, tint.b * d);
        this.s.push(f.rough, f.metal, f.glow, f.wear);
        this.b.push(k.bone);
      }
      for (let t = 0; t < tris.length; t += 3) this.i.push(base + tris[t], base + tris[t + (flip ? 2 : 1)], base + tris[t + (flip ? 1 : 2)]);
      return this;
    }
    /* The same, but every triangle keeps its own flat face. */
    flat(verts, tris, o) {
      const p = [], t = [];
      tris.forEach((q, i) => { p.push(verts[q * 3], verts[q * 3 + 1], verts[q * 3 + 2]); t.push(i); });
      return this.raw(p, null, t, o);
    }

    /* A box with softened edges that catch the light. */
    box(w, h, d, o = {}) {
      const b = Math.min(o.bevel === undefined ? 0.012 : o.bevel, w / 2.2, h / 2.2, d / 2.2), X = w / 2, Y = h / 2, Z = d / 2, p = [], n = [], t = [], id = {};
      const tx = (o.taper && o.taper[0]) || 1, tz = (o.taper && o.taper[1]) || 1;
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1])
        for (const a of [0, 1, 2]) {
          id[[x, y, z, a]] = p.length / 3;
          const sx = y > 0 ? tx : 1, sz = y > 0 ? tz : 1;
          p.push(x * (a === 0 ? X : X - b) * sx, y * (a === 1 ? Y : Y - b), z * (a === 2 ? Z : Z - b) * sz);
          n.push(a === 0 ? x : 0, a === 1 ? y : 0, a === 2 ? z : 0);
        }
      const quad = (a, b2, c, d2) => {
        /* Make the corner order face outwards. */
        const A = p.slice(a * 3, a * 3 + 3), B = p.slice(b2 * 3, b2 * 3 + 3), C = p.slice(c * 3, c * 3 + 3);
        const u = B.map((q, i) => q - A[i]), w2 = C.map((q, i) => q - A[i]), cx = u[1] * w2[2] - u[2] * w2[1], cy = u[2] * w2[0] - u[0] * w2[2], cz = u[0] * w2[1] - u[1] * w2[0];
        const out = cx * (A[0] + C[0]) + cy * (A[1] + C[1]) + cz * (A[2] + C[2]) > 0;
        if (d2 === undefined) t.push(...(out ? [a, b2, c] : [a, c, b2]));
        else t.push(...(out ? [a, b2, c, a, c, d2] : [a, c, b2, a, d2, c]));
      };
      for (const s of [-1, 1]) {
        quad(id[[s, -1, -1, 0]], id[[s, 1, -1, 0]], id[[s, 1, 1, 0]], id[[s, -1, 1, 0]]);
        quad(id[[-1, s, -1, 1]], id[[1, s, -1, 1]], id[[1, s, 1, 1]], id[[-1, s, 1, 1]]);
        quad(id[[-1, -1, s, 2]], id[[1, -1, s, 2]], id[[1, 1, s, 2]], id[[-1, 1, s, 2]]);
        for (const r of [-1, 1]) {
          quad(id[[s, r, -1, 0]], id[[s, r, 1, 0]], id[[s, r, 1, 1]], id[[s, r, -1, 1]]);
          quad(id[[s, -1, r, 0]], id[[s, 1, r, 0]], id[[s, 1, r, 2]], id[[s, -1, r, 2]]);
          quad(id[[-1, s, r, 1]], id[[1, s, r, 1]], id[[1, s, r, 2]], id[[-1, s, r, 2]]);
          for (const q of [-1, 1]) quad(id[[s, r, q, 0]], id[[s, r, q, 1]], id[[s, r, q, 2]]);
        }
      }
      return this.raw(p, n, t, o);
    }

    /* A plain sharp block: bricks, planks, girders. Twelve triangles. */
    block(w, h, d, o = {}) {
      const X = w / 2, Y = h / 2, Z = d / 2, p = [], n = [], t = [];
      for (const [ax, u, q] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) {
        const b = p.length / 3, half = [X, Y, Z];
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [0, 0, 0], m = [0, 0, 0]; c[ax] = s * half[ax]; c[u] = i * half[u]; c[q] = j * half[q]; m[ax] = s; p.push(...c); n.push(...m); }
        t.push(...(s > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
      }
      return this.raw(p, n, t, o);
    }

    /* A soft tube through rings [y, half width, half depth, x, z]. square 2 = round, 4+ = boxy.
       The numbers in { 0: y, 1: rx } are there for the iPhone. Its newest browser has a fault: it stops with "undefined is not a function"
       when [a, b, c, d] is read from lists that are two or more short. So lists that can be shorter are always read this way. */
    loft(rings, o = {}) {
      const seg = o.seg || 10, e = 2 / (o.square || 2), p = [], t = [];
      const pow = (q) => Math.sign(q) * Math.pow(Math.abs(q), e);
      for (const { 0: y, 1: rx, 2: rz, 3: x = 0, 4: z = 0 } of rings)
        for (let s = 0; s < seg; s++) {
          const a = ((s + (o.twist || 0)) / seg) * Math.PI * 2;
          p.push(x + pow(Math.sin(a)) * rx, y, z + pow(Math.cos(a)) * rz);
        }
      const up = rings[rings.length - 1][0] > rings[0][0];
      const tri = (a, b, c) => (up ? t.push(a, b, c) : t.push(a, c, b));
      for (let r = 0; r < rings.length - 1; r++)
        for (let s = 0; s < seg; s++) {
          const a = r * seg + s, b = r * seg + ((s + 1) % seg), c = a + seg, d = b + seg;
          tri(a, b, d); tri(a, d, c);
        }
      for (const end of [0, rings.length - 1]) {
        if (o.open === (end ? 'top' : 'bottom') || o.open === true) continue;
        const { 0: y, 3: x = 0, 4: z = 0 } = rings[end], c = p.length / 3;
        let at = end * seg;
        if (o.crisp) { for (let s = 0; s < seg; s++) p.push(p[(at + s) * 3], p[(at + s) * 3 + 1], p[(at + s) * 3 + 2]); at = c; }
        const mid = p.length / 3;
        p.push(x, y, z);
        for (let s = 0; s < seg; s++) { const a = at + s, b = at + ((s + 1) % seg); if (end) tri(mid, a, b); else tri(mid, b, a); }
      }
      return o.flat ? this.flat(p, t, o) : this.raw(p, null, t, o);
    }

    /* A cylinder or cone standing along y. */
    can(r0, r1, h, o = {}) {
      return this.loft([[-h / 2, r0, r0], [h / 2, r1, r1]], { crisp: true, seg: 12, ...o });
    }

    ball(r, o = {}) {
      const R = typeof r === 'number' ? [r, r, r] : r, rows = o.rows || 7, rings = [];
      for (let i = 0; i <= rows; i++) { const a = -Math.PI / 2 + (Math.PI * i) / rows, c = Math.max(0.001, Math.cos(a)); rings.push([Math.sin(a) * R[1], c * R[0], c * R[2]]); }
      return this.loft(rings, { seg: 10, ...o });
    }

    /* A tube along any line: branches, cables, fingers, straps. */
    tube(points, radii, o = {}) {
      const seg = o.seg || 6, n = points.length, p = [], t = [], P = points.map((q) => new T.Vector3(...q)), side = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3();
      const first = P[1].clone().sub(P[0]).normalize();
      side.set(Math.abs(first.y) > 0.9 ? 1 : 0, Math.abs(first.y) > 0.9 ? 0 : 1, 0).cross(first).normalize();
      for (let i = 0; i < n; i++) {
        dir.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
        side.addScaledVector(dir, -side.dot(dir)).normalize();
        up.crossVectors(dir, side);
        const r = typeof radii === 'number' ? radii : radii[i];
        for (let s = 0; s < seg; s++) {
          const a = (s / seg) * Math.PI * 2, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
          p.push(P[i].x + side.x * ca + up.x * sa, P[i].y + side.y * ca + up.y * sa, P[i].z + side.z * ca + up.z * sa);
        }
      }
      for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const a = i * seg + s, b = i * seg + ((s + 1) % seg); t.push(a, b, b + seg, a, b + seg, a + seg); }
      for (const end of [0, n - 1]) { const mid = p.length / 3; p.push(P[end].x, P[end].y, P[end].z); for (let s = 0; s < seg; s++) { const a = end * seg + s, b = end * seg + ((s + 1) % seg); if (end) t.push(mid, a, b); else t.push(mid, b, a); } }
      return this.raw(p, null, t, o);
    }

    /* A flat outline [[x,y],...] given a thickness along z. Good for blades, doors and guns. */
    slab(outline, thick, o = {}) {
      const pts = outline.map((q) => new T.Vector2(q[0], q[1]));
      if (T.ShapeUtils.isClockWise(pts)) pts.reverse();
      const faces = T.ShapeUtils.triangulateShape(pts, []), n = pts.length, z = thick / 2, b = o.bevel === undefined ? Math.min(0.006, z * 0.6) : o.bevel, p = [], nn = [], t = [];
      const cen = pts.reduce((s, q) => s.add(q), new T.Vector2()).multiplyScalar(1 / n);
      const inset = pts.map((q, i) => {
        const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], e1 = q.clone().sub(a).normalize(), e2 = c.clone().sub(q).normalize(), out = new T.Vector2(e1.y + e2.y, -e1.x - e2.x);
        if (out.lengthSq() < 1e-8) out.copy(q).sub(cen);
        return { q, out: out.normalize() };
      });
      for (const s of [1, -1]) {
        const base = p.length / 3;
        for (const { q, out } of inset) { p.push(q.x - out.x * b, q.y - out.y * b, s * z); nn.push(0, 0, s); }
        for (const [a, c, d] of faces) {
          const turn = (pts[c].x - pts[a].x) * (pts[d].y - pts[a].y) - (pts[c].y - pts[a].y) * (pts[d].x - pts[a].x);
          t.push(...(turn * s > 0 ? [base + a, base + c, base + d] : [base + a, base + d, base + c]));
        }
      }
      const rim = p.length / 3;
      for (const { q, out } of inset) for (const s of [1, -1]) { p.push(q.x, q.y, s * (z - b)); nn.push(out.x, out.y, 0); }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = rim + i * 2, c = rim + j * 2;
        t.push(a, a + 1, c + 1, a, c + 1, c);
        t.push(i, a, c, i, c, j);
        t.push(n + i, c + 1, a + 1, n + i, n + j, c + 1);
      }
      return this.raw(p, nn, t, o);
    }

    geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setAttribute('surf', new T.Float32BufferAttribute(this.s, 4));
      if (this.skinned) {
        const count = this.b.length, idx = new Uint8Array(count * 4), w = new Float32Array(count * 4);
        for (let k = 0; k < count; k++) { idx[k * 4] = this.b[k]; w[k * 4] = 1; }
        g.setAttribute('skinIndex', new T.Uint8BufferAttribute(idx, 4));
        g.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4));
      }
      g.setIndex(this.i);
      /* Made of blocks from the start: see blocks.js. */
      if (this.blocks) g.userData.blocks = true;
      return g;
    }
  }
  CS.Sculpt = Sculpt;

  /* A big shape in pieces, so the parts behind you are never drawn and what is close is drawn first.
     cell: metres to a side. Beyond `rim` metres from the middle the pieces are slices, like a cake. */
  CS.pieces = function (geo, { cell = 9, rim = 20, slices = 12 } = {}) {
    const I = geo.index.array, P = geo.attributes.position.array, bins = new Map(), names = Object.keys(geo.attributes);
    if (I.length < 9000) return [geo];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x = (P[a] + P[b] + P[c]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
      const key = Math.hypot(x, z) > rim ? 1e4 + Math.floor((Math.atan2(x, z) / 6.28319 + 0.5) * slices * 0.99999) : (Math.floor(x / cell) + 50) * 100 + Math.floor(z / cell) + 50;
      const bin = bins.get(key); if (bin) bin.push(t); else bins.set(key, [t]);
    }
    const seat = new Int32Array(P.length / 3), out = [];
    for (const list of bins.values()) {
      seat.fill(-1);
      const from = [], index = [];
      for (const t of list) for (let k = 0; k < 3; k++) { const v = I[t + k]; if (seat[v] < 0) { seat[v] = from.length; from.push(v); } index.push(seat[v]); }
      const g = new T.BufferGeometry();
      for (const n of names) {
        const { array, itemSize: w } = geo.attributes[n], part = new Float32Array(from.length * w);
        for (let i = 0; i < from.length; i++) for (let k = 0; k < w; k++) part[i * w + k] = array[from[i] * w + k];
        g.setAttribute(n, new T.BufferAttribute(part, w));
      }
      g.setIndex(index);
      out.push(g);
    }
    return out;
  };
  /* The same, as one thing to put in the scene. */
  CS.spread = function (geo, stuff, { cast = false, catches = cast, ...how } = {}) {
    const root = new T.Group();
    for (const g of CS.pieces(geo, how)) { const m = new T.Mesh(g, stuff); m.castShadow = cast; m.receiveShadow = catches; m.matrixAutoUpdate = false; root.add(m); }
    return root;
  };

  /* A soft round picture on a canvas: glows, smoke, shadows. */
  CS.drawTexture = function (w, h, draw, srgb = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
})();
