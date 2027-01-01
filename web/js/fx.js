/* Camera Shooter - everything that flashes, smokes, sparks or bounces.
   All particles share two draws: one that glows (adds light) and one that covers. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, shared = CS.shared;
  const rand = (a, b) => a + Math.random() * (b - a), any = (list) => list[Math.floor(Math.random() * list.length)];

  /* One picture with eight little shapes: 4 across, 2 down. */
  const CELL = { glow: 0, smoke: 1, flash: 2, ring: 3, blob: 4, line: 5, dot: 6, cross: 7 };
  function atlas() {
    const s = 128;
    return CS.drawTexture(s * 4, s * 2, (g) => {
      const at = (n, fn) => { g.save(); g.beginPath(); g.rect((n % 4) * s, Math.floor(n / 4) * s, s, s); g.clip(); g.translate((n % 4) * s + s / 2, Math.floor(n / 4) * s + s / 2); fn(); g.restore(); };
      const soft = (x, y, r, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([k, a]) => q.addColorStop(k, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-s / 2, -s / 2, s, s); };
      const r = CS.random(12);
      at(0, () => soft(0, 0, 62, [[0, 1], [0.12, 0.62], [0.35, 0.2], [0.7, 0.045], [1, 0]]));
      at(1, () => { for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = r() * 30; soft(Math.sin(a) * d, Math.cos(a) * d, 12 + r() * 20, [[0, 0.2], [0.6, 0.1], [1, 0]]); } });
      at(2, () => {
        soft(0, 0, 40, [[0, 1], [0.3, 0.7], [1, 0]]);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r() * 0.4, l = 34 + r() * 26, w = 5 + r() * 6; g.rotate(a); const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,0.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * 0.5, -w * 0.5, l, 0); g.quadraticCurveTo(l * 0.5, w * 0.5, 0, w); g.fill(); g.rotate(-a); }
      });
      at(3, () => soft(0, 0, 62, [[0, 0], [0.68, 0], [0.86, 0.9], [0.94, 0.35], [1, 0]]));
      at(4, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * 6.283, d = 26 + (i % 18 ? r() * 18 : 9); g.lineTo(Math.sin(a) * d, Math.cos(a) * d); } g.fill(); for (let i = 0; i < 7; i++) { const a = r() * 6.28; g.beginPath(); g.arc(Math.sin(a) * 47, Math.cos(a) * 47, 2 + r() * 6, 0, 7); g.fill(); } });
      at(5, () => { for (let y = -60; y < 60; y++) { const k = 1 - Math.abs(y) / 60; g.fillStyle = `rgba(255,255,255,${k * k})`; g.fillRect(-s / 2, y, s, 1); } });
      at(6, () => soft(0, 0, 60, [[0, 1], [0.55, 1], [0.8, 0.6], [1, 0]]));
      at(7, () => { g.fillStyle = '#fff'; g.fillRect(-14, -44, 28, 88); g.fillRect(-44, -14, 88, 28); });
    }, false);
  }

  class Cloud {
    constructor(max, tex, add, fog) {
      this.max = max;
      this.list = [];
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const make = (name) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
      this.a = make('aPos'); this.b = make('aTint'); this.c = make('aLong');
      g.instanceCount = 0;
      const m = new T.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false,
        ...(add ? { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor } : {}),
        uniforms: { ...shared, tex: { value: tex }, fogColor: { value: fog.color }, fogDensity: { value: 0 }, uLight: { value: new T.Color(1, 1, 1) } },
        vertexShader: `
          attribute vec4 aPos, aTint, aLong;
          varying vec2 vUv; varying vec4 vTint; varying vec3 vRay;
          void main() {
            float cell = floor(aLong.w + 0.01), spin = fract(aLong.w) * 6.2832;
            vec4 v = viewMatrix * vec4(aPos.xyz, 1.0);
            vRay = aPos.xyz - cameraPosition;
            if (dot(aLong.xyz, aLong.xyz) > 1e-8) {
              /* A streak: stretched along the way it is going. */
              vec4 a = viewMatrix * vec4(aPos.xyz - aLong.xyz * 0.5, 1.0), b = viewMatrix * vec4(aPos.xyz + aLong.xyz * 0.5, 1.0);
              vec3 d = b.xyz - a.xyz, side = normalize(cross(d, v.xyz) + vec3(0.0, 1e-6, 0.0));
              v.xyz = mix(a.xyz, b.xyz, position.x + 0.5) + side * position.y * aPos.w;
            } else {
              float c = cos(spin), s = sin(spin);
              v.xy += mat2(c, s, -s, c) * position.xy * aPos.w;
            }
            vUv = (position.xy + 0.5) * vec2(0.25, 0.5) * 0.98 + 0.0025 + vec2(mod(cell, 4.0) * 0.25, 0.5 - floor(cell / 4.0) * 0.5);
            vTint = aTint;
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: `
          varying vec2 vUv; varying vec4 vTint; varying vec3 vRay;
          uniform sampler2D tex, uDetail; uniform vec3 fogColor, uLight; uniform float fogDensity, uTime;
          ${CS.fogMath.uniforms} ${CS.fogMath.tint} ${CS.fogMath.amount}
          void main() {
            float a = texture2D(tex, vUv).a * vTint.a;
            if (a < 0.003) discard;
            float f = fogAmount(vRay, cameraPosition);
            ${add ? 'gl_FragColor = vec4(vTint.rgb * a * (1.0 - f * 0.8), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.a = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) * 0.7;' : 'gl_FragColor = vec4(mix(vTint.rgb * uLight, fogTint(normalize(vRay)), f), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>'}
          }`,
      });
      this.mesh = new T.Mesh(g, m);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = add ? 26 : 25;
    }
    add(p) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, age: 0, size: 0.1, grow: 0, r: 1, g: 1, b: 1, a: 1, drag: 0, fall: 0, spin: Math.random(), turn: 0, streak: 0, cell: 0, fade: 1, ...p });
    }
    update(dt) {
      let n = 0;
      const A = this.a.array, B = this.b.array, L = this.c.array, keep = [];
      for (const p of this.list) {
        const once = p.life <= 0;
        if (!once) {
          p.age += dt;
          if (p.age >= p.life) continue;
          const k = Math.exp(-p.drag * dt);
          p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.fall * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.fall > 0 && p.y < 0.02 && p.vy < 0) { p.y = 0.02; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
          p.size += p.grow * dt;
          p.spin += p.turn * dt;
          keep.push(p);
        }
        const t = once ? 0 : p.age / p.life, a = p.a * (p.fade === 2 ? Math.min(1, t * 7) * (1 - t) : p.fade ? Math.pow(1 - t, p.fade) : 1), i = n * 4;
        A[i] = p.x; A[i + 1] = p.y; A[i + 2] = p.z; A[i + 3] = p.size;
        B[i] = p.r; B[i + 1] = p.g; B[i + 2] = p.b; B[i + 3] = a;
        if (p.lx !== undefined) { L[i] = p.lx; L[i + 1] = p.ly; L[i + 2] = p.lz; } else { L[i] = p.vx * p.streak; L[i + 1] = p.vy * p.streak; L[i + 2] = p.vz * p.streak; }
        L[i + 3] = p.cell + (((p.spin % 1) + 1) % 1) * 0.98;
        n++;
      }
      this.list = keep;
      this.mesh.geometry.instanceCount = n;
      for (const q of [this.a, this.b, this.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true; }
    }
  }

  /* Little solid things that fly, bounce and lie still: shells and rubble. */
  class Bits {
    constructor(scene, geo, mat, max) {
      this.mesh = new T.InstancedMesh(geo, mat, max);
      this.mesh.frustumCulled = false;
      this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.max = max;
      this.next = 0;
      this.list = Array.from({ length: max }, () => null);
      this.o = new T.Object3D();
      this.o.scale.setScalar(0);
      this.o.updateMatrix();
      for (let i = 0; i < max; i++) this.mesh.setMatrixAt(i, this.o.matrix);
      scene.add(this.mesh);
    }
    add(p) { this.list[this.next] = { size: 1, bounce: 0.35, life: 4, rx: Math.random() * 6, ry: Math.random() * 6, rz: 0, wx: rand(-14, 14), wy: rand(-14, 14), rest: 0.01, ...p }; this.next = (this.next + 1) % this.max; }
    update(dt) {
      let any2 = false;
      for (let i = 0; i < this.max; i++) {
        const p = this.list[i];
        if (!p) continue;
        any2 = true;
        p.life -= dt;
        if (!p.still) {
          p.vy -= 11 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.rx += p.wx * dt; p.ry += p.wy * dt;
          if (p.y < p.rest) { p.y = p.rest; if (p.onland && p.vy < -1) { p.onland(); p.onland = null; } if (Math.abs(p.vy) < 0.8) { p.still = true; p.rx = 0; } p.vy *= -p.bounce; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; }
        }
        const o = this.o, k = p.size * clamp(p.life * 2.5, 0, 1);
        o.position.set(p.x, p.y, p.z);
        o.rotation.set(p.rx, p.ry, p.rz);
        o.scale.setScalar(Math.max(k, 0));
        o.updateMatrix();
        this.mesh.setMatrixAt(i, o.matrix);
        if (p.life <= 0) this.list[i] = null;
      }
      if (any2) this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* Marks left on walls and ground. The oldest one is reused. */
  class Marks {
    constructor(scene, tex, max) {
      const m = CS.fogged(new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, max);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = 5;
      this.max = max;
      this.next = 0;
      this.o = new T.Object3D();
      this.zero = new T.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, this.zero); this.mesh.setColorAt(i, new T.Color(1, 1, 1)); }
      this.up = new T.Vector3();
      this.solid = new Array(max).fill(null);
      scene.add(this.mesh);
    }
    add(x, y, z, n, size, color, solid = null) {
      const o = this.o, i = this.next;
      this.up.set(x + n[0], y + n[1], z + n[2]);
      o.up.set(0, Math.abs(n[1]) > 0.9 ? 0 : 1, Math.abs(n[1]) > 0.9 ? 1 : 0);
      o.position.set(x + n[0] * 0.006, y + n[1] * 0.006, z + n[2] * 0.006);
      o.lookAt(this.up);
      o.rotateZ(Math.random() * 6.28);
      o.scale.setScalar(size);
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
      this.mesh.setColorAt(i, color);
      this.solid[i] = solid;
      this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
      this.next = (i + 1) % this.max;
    }
    wipe() { for (let i = 0; i < this.max; i++) this.mesh.setMatrixAt(i, this.zero); this.solid.fill(null); this.mesh.instanceMatrix.needsUpdate = true; }
    clearOn(solid) { this.solid.forEach((s, i) => { if (s && s === solid) { this.mesh.setMatrixAt(i, this.zero); this.solid[i] = null; } }); this.mesh.instanceMatrix.needsUpdate = true; }
  }

  const METAL = new Set(['bus', 'car', 'van', 'barrel', 'wagon', 'container', 'lamp', 'bar', 'kiosk', 'vending', 'dumpster', 'holo', 'streetlight', 'pad', 'hab', 'lander', 'rover', 'solar', 'tank', 'case', 'plate', 'mast', 'torch']), DUSTY = new Set(['house', 'adobe', 'well', 'blocks', 'pillar', 'sandbags']);
  const GOO = { zombie: [0.13, 0.2, 0.03], runner: [0.2, 0.16, 0.04], brute: [0.2, 0.07, 0.2], boss: [0.5, 0.17, 0.02], spitter: [0.16, 0.3, 0.02], riot: [0.13, 0.2, 0.03], leaper: [0.22, 0.12, 0.2], exploder: [0.45, 0.2, 0.05], ghost: [0.36, 0.5, 0.62], medic: [0.13, 0.26, 0.1], splitter: [0.15, 0.42, 0.25], mini: [0.15, 0.42, 0.25] };
  /* What comes off the big one of each map. */
  const OOZE = { station: [0.45, 0.6, 0.75], desert: [0.42, 0.36, 0.22], neon: [0.1, 0.12, 0.16], moon: [0.3, 0.1, 0.4], jungle: [0.3, 0.29, 0.24] };

  CS.Fx = class Fx {
    constructor({ scene, world, quality }) {
      this.scene = scene;
      this.world = world;
      this.soil = (world && world.soil) || [0.18, 0.155, 0.12];
      this.many = quality === 'tiny' ? 0.3 : quality === 'low' ? 0.45 : quality === 'medium' ? 0.75 : 1;
      this.group = new T.Group();
      scene.add(this.group);
      const tex = (this.tex = atlas());
      this.lit = new Cloud(420, tex, true, scene.fog);
      this.dull = new Cloud(260, tex, false, scene.fog);
      this.group.add(this.lit.mesh, this.dull.mesh);
      /* These lamps always exist, so firing never makes the graphics chip stop to think. */
      this.gunLight = new T.PointLight('#ffb765', 0, 13, 1.7);
      this.boomLight = new T.PointLight('#ff8a3c', 0, 26, 1.5);
      this.group.add(this.gunLight, this.boomLight);

      const brass = new CS.Sculpt({ color: '#b98a3e', rough: 0.3, metal: 0.95 });
      brass.can(0.006, 0.0055, 0.032, { seg: 7 });
      this.stuff = CS.surface({ scale: 5 });
      this.shells = new Bits(this.group, brass.geometry(), this.stuff, 26);
      const rock = new CS.Sculpt({ color: '#4c443a', rough: 0.95 });
      rock.loft([[-0.5, 0.2, 0.25], [-0.1, 0.5, 0.42], [0.25, 0.42, 0.5], [0.5, 0.16, 0.12]], { seg: 5, flat: true });
      this.rubble = new Bits(this.group, rock.geometry(), this.stuff, 40);
      this.rubble.mesh.castShadow = true;

      const hole = CS.drawTexture(64, 64, (g) => {
        const q = g.createRadialGradient(32, 32, 2, 32, 32, 30);
        q.addColorStop(0, 'rgba(8,7,6,1)'); q.addColorStop(0.22, 'rgba(12,10,8,0.95)'); q.addColorStop(0.34, 'rgba(120,112,98,0.55)'); q.addColorStop(0.6, 'rgba(60,54,46,0.24)'); q.addColorStop(1, 'rgba(40,36,30,0)');
        g.fillStyle = q; g.fillRect(0, 0, 64, 64);
      });
      const splat = CS.drawTexture(128, 128, (g) => {
        const r = CS.random(8);
        for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * r() * 52, s = 3 + (1 - d / 52) * 17 * r(), q = g.createRadialGradient(64 + Math.sin(a) * d, 64 + Math.cos(a) * d, 0, 64 + Math.sin(a) * d, 64 + Math.cos(a) * d, s); q.addColorStop(0, 'rgba(255,255,255,0.85)'); q.addColorStop(0.6, 'rgba(255,255,255,0.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
      });
      this.holes = new Marks(this.group, hole, 60);
      this.splats = new Marks(this.group, splat, 34);
      this.white = new T.Color(1, 1, 1);
      this.tone = new T.Color();
      this.things = new Map();
      this.models = {};
      this.shake = 0;
      this.time = 0;
    }

    /* ---------- one-frame dots, for glows that follow something ---------- */
    glow(x, y, z, size, color, a = 1) { this.lit.add({ x, y, z, size, r: color[0], g: color[1], b: color[2], a, life: 0, cell: CELL.glow, spin: 0 }); }
    dot(x, y, z, size, color, a = 1, cell = 'dot') { this.lit.add({ x, y, z, size, r: color[0], g: color[1], b: color[2], a, life: 0, cell: CELL[cell], spin: 0 }); }

    spark(x, y, z, n, count, color = [3, 1.7, 0.6], speed = 5) {
      for (let i = 0; i < count * this.many; i++) {
        const v = rand(0.3, 1) * speed;
        this.lit.add({ x, y, z, vx: (n[0] + rand(-0.8, 0.8)) * v, vy: (n[1] + rand(-0.3, 1)) * v, vz: (n[2] + rand(-0.8, 0.8)) * v, life: rand(0.12, 0.42), size: 0.014, r: color[0], g: color[1], b: color[2], drag: 1.5, fall: 11, streak: 0.025, cell: CELL.dot });
      }
    }
    puff(x, y, z, n, count, color, size = 0.2, a = 0.4, up = 0.4) {
      for (let i = 0; i < Math.ceil(count * this.many); i++) this.dull.add({ x, y, z, vx: n[0] * rand(0.4, 1.4) + rand(-0.4, 0.4), vy: n[1] * rand(0.4, 1.4) + rand(0, up), vz: n[2] * rand(0.4, 1.4) + rand(-0.4, 0.4), life: rand(0.5, 1.2), size: size * rand(0.6, 1.2), grow: size * 2.2, drag: 2.6, r: color[0], g: color[1], b: color[2], a, turn: rand(-0.1, 0.1), cell: CELL.smoke, fade: 1.4 });
    }

    /* ---------- shooting ---------- */
    muzzle(x, y, z, power = 1) {
      this.gunLight.position.set(x, y, z);
      this.flash = Math.max(this.flash || 0, power);
      if (Math.random() < 0.6) this.puff(x, y, z, [0, 0.4, 0], 1, [0.5, 0.5, 0.48], 0.09, 0.12, 0.5);
    }
    tracer(from, to, color = [2.4, 1.6, 0.75], wide = 0.016, a = 0.75) {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...d);
      if (len < 1) return;
      /* A short bright dash that runs along the path. */
      const dash = Math.min(len, 7), u = d.map((v) => v / len), go = Math.max(0.001, len - dash), life = clamp(go / 170, 0.03, 0.12);
      this.lit.add({ x: from[0] + u[0] * dash * 0.5, y: from[1] + u[1] * dash * 0.5, z: from[2] + u[2] * dash * 0.5, vx: (u[0] * go) / life, vy: (u[1] * go) / life, vz: (u[2] * go) / life, lx: u[0] * dash, ly: u[1] * dash, lz: u[2] * dash, size: wide, life, r: color[0], g: color[1], b: color[2], a, cell: CELL.line, spin: 0, fade: 0 });
    }
    shell(x, y, z, right, onland) { this.shells.add({ x, y, z, vx: right[0] * rand(1.4, 2.4) + rand(-0.3, 0.3), vy: rand(1.4, 2.4), vz: right[1] * rand(1.4, 2.4) + rand(-0.3, 0.3), rz: 1.57, onland }); }

    /* The ray gun: one bright line from end to end that burns out. */
    beam(from, to, color = [0.7, 2.8, 1.3]) {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...d);
      if (len < 0.3) return;
      const line = (size, a, life, c) => this.lit.add({ x: from[0] + d[0] / 2, y: from[1] + d[1] / 2, z: from[2] + d[2] / 2, lx: d[0], ly: d[1], lz: d[2], size, life, r: c[0], g: c[1], b: c[2], a, cell: CELL.line, spin: 0, fade: 1.5 });
      line(0.09, 0.5, 0.24, color);
      line(0.026, 1, 0.15, [2.4, 3, 2.6]);
      this.dot(to[0], to[1], to[2], 0.3, color, 1, 'flash');
    }

    /* A bullet meets the world. */
    impact(at, wall) {
      const n = wall.n, s = wall.solid, k = s ? s.kind : 'ground', soft = k === 'ground' || k === 'snowbank', [x, y, z] = at;
      if (METAL.has(k)) { this.spark(x, y, z, n, 9, [3.4, 2, 0.8], 5.5); this.puff(x, y, z, n, 1, [0.3, 0.28, 0.25], 0.1, 0.25); this.glow(x, y, z, 0.35, [1.6, 0.9, 0.35], 0.8); }
      else if (k === 'crate' || k === 'tree' || k === 'logs' || k === 'pine' || k === 'stall' || k === 'palm' || k === 'cactus' || k === 'trunk' || k === 'bigtree') { this.puff(x, y, z, n, 3, [0.33, 0.26, 0.18], 0.13, 0.42); this.chips(x, y, z, n, 2, 0.02); }
      else if (DUSTY.has(k)) { this.puff(x, y, z, n, 4, [0.45, 0.33, 0.21], 0.16, 0.42); if (k !== 'sandbags') this.chips(x, y, z, n, 2, 0.02); }
      else if (k === 'tyres' || k === 'mushroom') this.puff(x, y, z, n, 2, [0.1, 0.1, 0.1], 0.1, 0.3);
      else { this.puff(x, y, z, n, 3, soft ? this.soil : [0.4, 0.38, 0.35], soft ? 0.2 : 0.15, 0.42, soft ? 1.6 : 0.4); if (k !== 'snowbank') this.spark(x, y, z, n, 3, [2, 1.3, 0.6], 4); }
      if (!(this.world && this.world.real && !s)) this.holes.add(x, y, z, n, k === 'ground' ? 0.13 : 0.085, this.white, s);
    }
    chips(x, y, z, n, count, size) { for (let i = 0; i < count; i++) this.rubble.add({ x, y, z, vx: n[0] * rand(1, 3) + rand(-1, 1), vy: rand(1, 3.4), vz: n[2] * rand(1, 3) + rand(-1, 1), size: size * rand(0.6, 1.5), life: rand(1, 2), rest: size * 0.4 }); }

    /* A bullet meets something that fights back. No blood: goo, dust or sparks. */
    hit(foe, at, dir, heavy) {
      const [x, y, z] = at, back = [-dir[0], 0.25, -dir[2]];
      if (foe.kind === 'drone') { this.spark(x, y, z, back, heavy ? 16 : 9, [1.4, 2.4, 3.2], 6); this.glow(x, y, z, 0.6, [0.8, 1.6, 2.2], 0.8); return; }
      if (foe.kind === 'human') { this.spark(x, y, z, back, 7, [2.6, 2.2, 1.4], 4); this.puff(x, y, z, back, 2, [0.42, 0.4, 0.36], 0.14, 0.35); return; }
      if (foe.kind === 'dummy') { this.puff(x, y, z, back, 2, [0.62, 0.5, 0.28], 0.13, 0.4); return; }
      const c = (foe.kind === 'boss' && OOZE[foe.base]) || GOO[foe.kind] || GOO.zombie;
      this.puff(x, y, z, back, heavy ? 4 : 2, c.map((v) => v * 1.5), heavy ? 0.26 : 0.17, 0.5);
      for (let i = 0; i < (heavy ? 9 : 5) * this.many; i++) this.dull.add({ x, y, z, vx: back[0] * rand(0.5, 2.4) + rand(-1.2, 1.2), vy: rand(0.4, 2.6), vz: back[2] * rand(0.5, 2.4) + rand(-1.2, 1.2), life: rand(0.35, 0.7), size: rand(0.025, 0.065), r: c[0], g: c[1], b: c[2], a: 0.95, fall: 9, cell: CELL.blob, fade: 0.4 });
      if (foe.kind === 'boss') this.spark(x, y, z, back, 6, [3, 1.4, 0.4], 5);
    }
    splatter(foe) {
      const c = (foe.kind === 'boss' && OOZE[foe.base]) || GOO[foe.kind];
      if (foe.kind === 'ghost') return;
      if (!c || (this.world && this.world.real)) return;
      if ((foe.y || 0) > 0.3) return;
      this.splats.add(foe.x, 0.004, foe.z, [0, 1, 0], foe.kind === 'boss' ? 4.4 : foe.kind === 'brute' ? 2.2 : rand(1, 1.5), this.tone.setRGB(c[0] * 0.55, c[1] * 0.55, c[2] * 0.55));
    }
    /* Ash and embers as a body burns away. */
    ash(x, y, z, tall, hot) {
      if (Math.random() < 0.75 * this.many) this.dull.add({ x: x + rand(-0.3, 0.3), y: y + rand(0, tall), z: z + rand(-0.3, 0.3), vx: rand(0.1, 0.7), vy: rand(0.2, 0.9), vz: rand(-0.1, 0.4), life: rand(0.8, 1.7), size: rand(0.06, 0.2), grow: 0.16, r: 0.09, g: 0.085, b: 0.08, a: 0.4, cell: CELL.smoke, drag: 0.6 });
      if (Math.random() < 0.6 * this.many) this.lit.add({ x: x + rand(-0.3, 0.3), y: y + rand(0, tall), z: z + rand(-0.3, 0.3), vx: rand(0, 0.9), vy: rand(0.4, 1.5), vz: rand(-0.2, 0.5), life: rand(0.6, 1.6), size: rand(0.012, 0.028), r: 2.6 * hot, g: 0.9 * hot, b: 0.2 * hot, a: 0.9, cell: CELL.dot, drag: 0.5 });
    }

    blast(x, y, z, radius) {
      const big = radius / 4;
      this.boomLight.position.set(x, Math.max(y, 0.4) + 0.9, z);
      this.boom = 1;
      this.shakeAt(x, z, 1.25 * big);
      this.lit.add({ x, y: y + 0.4, z, size: 2.4 * big, grow: 22 * big, life: 0.14, r: 2.6, g: 2.1, b: 1.4, a: 1, cell: CELL.flash });
      this.lit.add({ x, y: y + 0.35, z, size: 0.6, grow: 26 * big, life: 0.3, r: 0.7, g: 0.5, b: 0.32, a: 0.6, cell: CELL.ring });
      for (let i = 0; i < 15 * this.many; i++) { const a = rand(0, 6.28), v = rand(1, 5.5) * big; this.lit.add({ x, y: y + rand(0.1, 0.5), z, vx: Math.sin(a) * v, vy: rand(1, 6) * big, vz: Math.cos(a) * v, life: rand(0.25, 0.62), size: rand(0.5, 1.1) * big, grow: 2.6 * big, drag: 4.5, r: 2.7, g: rand(0.75, 1.2), b: 0.17, a: 0.85, turn: rand(-0.4, 0.4), cell: CELL.smoke, fade: 1.6 }); }
      for (let i = 0; i < 20 * this.many; i++) { const a = rand(0, 6.28), v = rand(0.6, 4) * big, g = rand(0.035, 0.12); this.dull.add({ x, y: y + rand(0.1, 0.6), z, vx: Math.sin(a) * v, vy: rand(0.6, 3.6) * big, vz: Math.cos(a) * v, life: rand(1.1, 2.6), size: rand(0.5, 1) * big, grow: 1.1 * big, drag: 2.3, r: g * 1.1, g, b: g * 0.92, a: 0.62, turn: rand(-0.12, 0.12), cell: CELL.smoke, fade: 2 }); }
      this.spark(x, y + 0.3, z, [0, 0.6, 0], 34, [3.6, 1.8, 0.5], 11 * big);
      if (!(this.world && this.world.real) && y < 1.2) this.splats.add(x, 0.005, z, [0, 1, 0], 3.2 * big, this.tone.setRGB(0.008, 0.007, 0.006));
      this.chips(x, 0.2, z, [0, 1, 0], Math.round(12 * this.many), 0.09);
    }
    /* ---------- fire and ice ---------- */

    /* A bottle breaks and the ground catches fire. Also a flare that hits something. */
    fireball(x, y, z, radius) {
      const big = radius / 3;
      this.boomLight.position.set(x, y + 0.9, z);
      this.boom = Math.max(this.boom || 0, 0.75);
      this.shakeAt(x, z, 0.35 * big);
      this.lit.add({ x, y: y + 0.4, z, size: 1.4 * big, grow: 12 * big, life: 0.16, r: 2.4, g: 1.3, b: 0.4, a: 0.9, cell: CELL.flash });
      for (let i = 0; i < 16 * this.many; i++) { const a = rand(0, 6.28), v = rand(1, 5) * big; this.lit.add({ x, y: y + rand(0.1, 0.4), z, vx: Math.sin(a) * v, vy: rand(0.6, 3.4), vz: Math.cos(a) * v, life: rand(0.3, 0.75), size: rand(0.35, 0.8) * big, grow: 1.2, drag: 4, r: 2.6, g: rand(0.6, 1.1), b: 0.14, a: 0.8, turn: rand(-0.4, 0.4), cell: CELL.smoke, fade: 1.6 }); }
      this.spark(x, y + 0.2, z, [0, 0.8, 0], 18, [3.4, 1.5, 0.35], 6);
      if (!(this.world && this.world.real) && y < 0.4) this.splats.add(x, 0.005, z, [0, 1, 0], radius * 1.9, this.tone.setRGB(0.01, 0.008, 0.006));
    }
    /* One tongue of flame going up. */
    lick(x, y, z, size, a = 0.75) { this.lit.add({ x, y, z, vx: rand(-0.25, 0.25), vy: rand(0.9, 2), vz: rand(-0.25, 0.25), life: rand(0.28, 0.6), size: size * rand(0.6, 1.1), grow: -size * 0.5, drag: 0.6, r: 2.5, g: rand(0.65, 1.15), b: 0.16, a, turn: rand(-0.5, 0.5), cell: CELL.smoke, fade: 2 }); }
    hearth(x, y, z, power) { const d = Math.hypot(x - this.eyeX, z - this.eyeZ); if (!this.warm || d < this.warm.d) this.warm = { x, y, z, d, power }; }
    fires(list) {
      for (const q of list) {
        const k = clamp(q.t * 1.2, 0, 1) * clamp((q.full - q.t) * 4, 0.3, 1), n = q.r * 1.5 * this.many * k;
        this.hearth(q.x, q.y + 0.8, q.z, k);
        this.glow(q.x, q.y + 0.3, q.z, q.r * 2.1, [1.6, 0.6, 0.12], 0.3 * k);
        for (let i = 0; i < n; i++) { if (Math.random() > 0.55) continue; const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * q.r; this.lick(q.x + Math.sin(a) * r, q.y + 0.08, q.z + Math.cos(a) * r, 0.52 * (1.15 - r / q.r / 2)); }
        if (Math.random() < 0.22 * k) this.puff(q.x + rand(-1, 1), q.y + 1.3, q.z + rand(-1, 1), [0, 0.8, 0], 1, [0.07, 0.065, 0.06], 0.42, 0.3, 1.2);
      }
    }
    burning(f, tall, wide) {
      this.hearth(f.x, f.y + tall * 0.5, f.z, 0.55);
      this.glow(f.x, f.y + tall * 0.5, f.z, tall * 1.1, [1.5, 0.55, 0.12], 0.32);
      for (let i = 0; i < 2 * this.many; i++) if (Math.random() < 0.75) this.lick(f.x + rand(-wide, wide), f.y + rand(0.1, tall * 0.85), f.z + rand(-wide, wide), 0.34 * Math.min(1.6, tall / 1.8), 0.65);
    }
    /* What comes out of the flamethrower. */
    stream(from, to) {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...d) || 1, u = d.map((v) => v / len);
      this.hearth(from[0] + u[0] * 2, from[1] + u[1] * 2, from[2] + u[2] * 2, 1);
      for (let i = 0; i < 5 * this.many; i++) { const v = rand(11, 15), life = Math.min(rand(0.34, 0.5), len / v + 0.05), q = rand(0, 0.06); this.lit.add({ x: from[0] + d[0] * q, y: from[1] + d[1] * q, z: from[2] + d[2] * q, vx: u[0] * v + rand(-1, 1), vy: u[1] * v + rand(-0.7, 1.1), vz: u[2] * v + rand(-1, 1), life, size: 0.07, grow: rand(1.5, 2.6), drag: 0.8, r: 2.4, g: rand(0.65, 1.3), b: 0.2, a: 0.5, turn: rand(-0.6, 0.6), cell: CELL.smoke, fade: 1.1 }); }
      if (len > 2 && Math.random() < 0.35) this.puff(to[0], to[1] + 0.2, to[2], [0, 1, 0], 1, [0.08, 0.075, 0.07], 0.3, 0.25, 1.2);
    }
    frost(x, y, z, radius) {
      this.boomLight.position.set(x, y + 0.9, z);
      this.shakeAt(x, z, 0.4);
      this.lit.add({ x, y: y + 0.3, z, size: 1, grow: radius * 9, life: 0.2, r: 0.5, g: 1.3, b: 2.2, a: 0.9, cell: CELL.flash });
      this.lit.add({ x, y: y + 0.3, z, size: 0.6, grow: radius * 5.4, life: 0.36, r: 0.35, g: 0.9, b: 1.5, a: 0.8, cell: CELL.ring });
      for (let i = 0; i < 26 * this.many; i++) { const a = rand(0, 6.28), v = rand(2, radius * 2.2); this.dull.add({ x, y: y + rand(0.05, 0.5), z, vx: Math.sin(a) * v, vy: rand(0.1, 1.4), vz: Math.cos(a) * v, life: rand(0.9, 2), size: rand(0.4, 0.9), grow: 0.8, drag: 3, r: 0.72, g: 0.86, b: 0.98, a: 0.42, turn: rand(-0.1, 0.1), cell: CELL.smoke, fade: 1.8 }); }
      this.spark(x, y + 0.3, z, [0, 0.8, 0], 30, [1.2, 2.2, 3], 8);
      if (!(this.world && this.world.real) && y < 0.4) this.splats.add(x, 0.005, z, [0, 1, 0], radius * 1.7, this.tone.setRGB(0.42, 0.55, 0.66));
    }
    /* Ice breaks off somebody who can move again. */
    thaw(x, y, z, tall) { for (let i = 0; i < 12 * this.many; i++) this.lit.add({ x: x + rand(-0.35, 0.35), y: y + rand(0.2, tall), z: z + rand(-0.35, 0.35), vx: rand(-1.6, 1.6), vy: rand(0.2, 2.2), vz: rand(-1.6, 1.6), life: rand(0.3, 0.7), size: rand(0.025, 0.06), r: 0.9, g: 1.7, b: 2.3, a: 0.9, fall: 8, cell: CELL.dot }); }
    /* Somebody's shield. */
    bubble(x, y, z, k = 1) { this.dot(x, y + 0.95, z, 2.5 + Math.sin(this.time * 6) * 0.04, [0.25, 0.75, 1.5], 0.5 * k, 'ring'); this.glow(x, y + 0.95, z, 2.2, [0.15, 0.45, 0.9], 0.16 * k); }
    mines(list) {
      for (const m of list) {
        const o = this.thing(m, 'mine'), on = m.age > 0.7 && Math.sin(m.age * 7) > 0.2;
        o.position.set(m.x, m.y + 0.045, m.z); o.scale.setScalar(1.9);
        if (on || m.age < 0.7) this.glow(m.x, m.y + 0.13, m.z, 0.5, m.age < 0.7 ? [2, 1.4, 0.3] : [2.4, 0.25, 0.12], 0.9);
      }
    }

    dirt(x, z, power = 1) {
      this.puff(x, 0.1, z, [0, 0.8, 0], 5 * power, this.soil, 0.42 * power, 0.5, 1.2);
      this.chips(x, 0.1, z, [0, 1, 0], Math.round(5 * power), 0.05);
    }
    slam(x, z, radius, up = 0) {
      for (let i = 0; i < 18 * this.many; i++) { const a = (i / 18) * 6.28 + rand(-0.2, 0.2), v = radius * 2.3; this.dull.add({ x: x + Math.sin(a) * 0.6, y: up + 0.15, z: z + Math.cos(a) * 0.6, vx: Math.sin(a) * v, vy: rand(0.2, 1.1), vz: Math.cos(a) * v, life: rand(0.6, 1.2), size: 0.5, grow: 1.3, drag: 3.2, r: this.soil[0] * 1.1, g: this.soil[1] * 1.1, b: this.soil[2] * 1.1, a: 0.55, cell: CELL.smoke, fade: 1.6 }); }
      this.chips(x, up + 0.1, z, [0, 1, 0], Math.round(9 * this.many), 0.08);
      this.shakeAt(x, z, radius * 0.24);
    }
    shakeAt(x, z, power) { const e = this.eye || { x: 0, z: 0 }; this.shake = Math.max(this.shake, clamp(power * (1 - Math.hypot(x - e.x, z - e.z) / 24), 0, 1.4)); }
    /* Fire and smoke behind somebody who fires a rocket. */
    backblast(x, y, z, d) {
      for (let i = 0; i < 7 * this.many; i++) this.dull.add({ x, y, z, vx: -d[0] * rand(1, 5) + rand(-0.6, 0.6), vy: rand(-0.2, 0.8), vz: -d[2] * rand(1, 5) + rand(-0.6, 0.6), life: rand(0.6, 1.4), size: rand(0.2, 0.4), grow: 0.9, drag: 3, r: 0.42, g: 0.4, b: 0.37, a: 0.4, cell: CELL.smoke, spin: Math.random() });
      this.spark(x, y, z, [-d[0], 0.2, -d[2]], 10, [3.2, 1.6, 0.5], 6);
    }
    rockets(list, dt) {
      for (const r of list) {
        if (r.weapon === 'flare') {
          /* Never a white screen when it has only just left your hand. */
          const near = clamp(Math.hypot(r.x - this.eyeX, r.z - this.eyeZ) / 5 - 0.1, 0, 1);
          this.glow(r.x, r.y, r.z, 0.3 + 1.4 * near, [2.4, 0.7, 0.3], 0.9 * near);
          this.glow(r.x, r.y, r.z, 0.12 + 0.33 * near, [3.6, 2.4, 1.6], 0.2 + 0.8 * near);
          this.hearth(r.x, r.y, r.z, 1);
          const v = Math.hypot(r.vx, r.vy, r.vz) || 1;
          for (let q = 0; q < v * dt; q += 0.3) { const k = q / v; this.lit.add({ x: r.x - r.vx * k, y: r.y - r.vy * k, z: r.z - r.vz * k, vx: rand(-0.4, 0.4), vy: rand(-0.2, 0.6), vz: rand(-0.4, 0.4), life: rand(0.25, 0.6), size: rand(0.1, 0.2), r: 2.2, g: 0.6, b: 0.25, a: 0.7, cell: CELL.smoke, fade: 1.6 }); if (Math.random() < 0.5) this.dull.add({ x: r.x - r.vx * k, y: r.y - r.vy * k, z: r.z - r.vz * k, vy: rand(0, 0.5), life: rand(0.6, 1.3), size: 0.15, grow: 0.4, r: 0.5, g: 0.42, b: 0.4, a: 0.3, cell: CELL.smoke }); }
          continue;
        }
        const m = this.thing(r, 'missile'), v = Math.hypot(r.vx, r.vy, r.vz) || 1, d = [r.vx / v, r.vy / v, r.vz / v];
        m.position.set(r.x, r.y, r.z);
        m.rotation.order = 'YXZ';
        m.rotation.set(Math.asin(clamp(d[1], -1, 1)), Math.atan2(-d[0], -d[2]), this.time * 9);
        const tail = [r.x - d[0] * 0.2, r.y - d[1] * 0.2, r.z - d[2] * 0.2];
        this.glow(tail[0], tail[1], tail[2], 1.5, [2.2, 1.05, 0.35], 0.9);
        this.glow(tail[0], tail[1], tail[2], 0.4, [3.4, 2.6, 1.5], 1);
        /* The trail is laid along the way it came, so it has no gaps at any speed. */
        const step = 0.45, far = v * dt;
        for (let q = r.trail || 0; q < far; q += step) this.dull.add({ x: tail[0] - d[0] * q, y: tail[1] - d[1] * q, z: tail[2] - d[2] * q, vx: rand(-0.25, 0.25), vy: rand(0, 0.4), vz: rand(-0.25, 0.25), life: rand(0.7, 1.5), size: rand(0.16, 0.26), grow: 0.5, drag: 1.5, r: 0.5, g: 0.48, b: 0.45, a: 0.42, cell: CELL.smoke, spin: Math.random() });
        this.gunLight.position.set(tail[0], tail[1], tail[2]);
        this.flash = Math.max(this.flash || 0, 1);
      }
    }
    healed(x, z) { for (let i = 0; i < 9; i++) this.lit.add({ x: x + rand(-0.5, 0.5), y: rand(0.7, 1.4), z: z + rand(-0.5, 0.5), vy: rand(0.4, 1.1), life: rand(0.5, 1), size: rand(0.05, 0.1), r: 0.35, g: 1.3, b: 0.55, a: 0.9, spin: 0, cell: CELL.cross }); }

    plus(x, y, z, n, color = [0.35, 1.5, 0.6]) { for (let i = 0; i < n; i++) this.lit.add({ x: x + rand(-0.4, 0.4), y: y + rand(0, 1), z: z + rand(-0.4, 0.4), vy: rand(0.5, 1.2), life: rand(0.5, 1), size: rand(0.06, 0.12), r: color[0], g: color[1], b: color[2], a: 0.95, spin: 0, cell: CELL.cross }); }
    mended(x, y, z, far) {
      this.lit.add({ x, y, z, size: 0.4, grow: far * 1.9, life: 0.7, r: 0.2, g: 1.2, b: 0.55, a: 0.7, spin: 0, cell: CELL.ring });
      this.lit.add({ x, y: y + 0.6, z, size: 0.8, grow: 5, life: 0.3, r: 0.4, g: 1.8, b: 0.8, a: 0.8, cell: CELL.flash });
      this.plus(x, y - 0.3, z, 7);
    }
    /* Lumps that fly and stay where they fall. */
    gobs(x, y, z, c, n) {
      for (let i = 0; i < n * this.many; i++) { const a = rand(0, 6.28), v = rand(0.6, 3.4); this.dull.add({ x, y, z, vx: Math.sin(a) * v, vy: rand(1.2, 4.6), vz: Math.cos(a) * v, life: rand(0.6, 1.2), size: rand(0.05, 0.14), r: c[0], g: c[1], b: c[2], a: 0.95, fall: 9, cell: CELL.blob, fade: 0.4 }); }
      if (!(this.world && this.world.real) && y < 1.3) this.splats.add(x, 0.004, z, [0, 1, 0], n > 10 ? 2 : 1.1, this.tone.setRGB(c[0] * 0.55, c[1] * 0.55, c[2] * 0.55));
    }

    /* ---------- things in flight and on the ground ---------- */
    model(kind) {
      if (this.models[kind]) return this.models[kind];
      const k = new CS.Sculpt();
      if (kind === 'grenade') CS.makeGrenade(k);
      if (kind === 'rock') { k.with({ color: '#5a4e42', rough: 0.95 }, () => k.loft([[-0.42, 0.16, 0.2], [-0.2, 0.42, 0.36], [0.12, 0.46, 0.44], [0.34, 0.3, 0.32], [0.44, 0.1, 0.1]], { seg: 7, flat: true })); for (let i = 0; i < 4; i++) k.tube([[0.2, 0.1 * i - 0.1, 0.2], [0.5, 0.16 * i - 0.2, 0.5]], 0.018, { color: '#6d3a20', rough: 0.8, seg: 4 }); }
      if (kind === 'bomb') { k.ball(0.26, { color: '#1c1d21', rough: 0.35, metal: 0.6, seg: 18, rows: 12 }); k.can(0.09, 0.1, 0.09, { at: [0, 0.26, 0], seg: 12, color: '#33353a', metal: 0.6, rough: 0.4 }); k.tube([[0, 0.29, 0], [0.03, 0.38, 0], [0.1, 0.42, 0.03]], 0.016, { color: '#c9b27a', seg: 5 }); for (const s of [1, -1]) { k.ball([0.075, 0.07, 0.02], { at: [0, 0.03, s * 0.245], color: '#e8e2cf', seg: 10, rows: 5 }); k.box(0.07, 0.04, 0.02, { at: [0, -0.05, s * 0.243], bevel: 0.006, color: '#e8e2cf' }); for (const e of [1, -1]) k.ball([0.02, 0.022, 0.01], { at: [e * 0.028, 0.03, s * 0.266], color: '#1c1d21', seg: 6, rows: 4 }); } }
      if (kind === 'pie') { k.loft([[-0.09, 0.2, 0.2], [0.02, 0.29, 0.29], [0.05, 0.3, 0.3]], { seg: 20, color: '#c98a4a', rough: 0.9 }); k.can(0.27, 0.27, 0.04, { at: [0, 0.05, 0], seg: 20, color: '#fff6ee' }); for (let i = 0; i < 9; i++) k.ball([0.07, 0.06, 0.07], { at: [Math.sin(i * 0.785) * 0.2 * (i < 8 ? 1 : 0), 0.09, Math.cos(i * 0.785) * 0.2 * (i < 8 ? 1 : 0)], color: '#fff6ee', rough: 0.7, seg: 9, rows: 5 }); k.ball(0.055, { at: [0, 0.17, 0], color: '#e0203a', rough: 0.12, seg: 10, rows: 7 }); }
      /* An open book that flies with its covers for wings. */
      if (kind.startsWith('book')) { const c = ['#8c1f2a', '#1f4f8c', '#2c6b3a', '#6a3a8c'][+kind[4]]; for (const s of [1, -1]) k.place({ rot: [0, 0, s * 0.42] }, () => { k.box(0.34, 0.022, 0.46, { at: [s * 0.18, 0, 0], color: c, rough: 0.6, bevel: 0.006 }); k.box(0.31, 0.05, 0.42, { at: [s * 0.165, 0.035, 0], color: '#f2ead2', rough: 0.95, bevel: 0.012 }); for (let i = 0; i < 6; i++) k.box(0.22, 0.004, 0.012, { at: [s * 0.17, 0.062, -0.15 + i * 0.058], color: '#5a5048', bevel: 0.001 }); }); k.box(0.05, 0.03, 0.47, { at: [0, -0.01, 0], color: '#d8b45a', metal: 0.4, rough: 0.4, bevel: 0.006 }); }
      if (kind === 'meteor') { const r = CS.random(4); k.loft([[-0.4, 0.14, 0.16], [-0.2, 0.36, 0.33], [0.1, 0.4, 0.38], [0.3, 0.26, 0.28], [0.4, 0.08, 0.08]], { seg: 8, flat: true, color: '#2a2422', rough: 1 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball([0.13, 0.11, 0.13], { at: [Math.sin(a) * 0.29, (r() - 0.5) * 0.5, Math.cos(a) * 0.29], color: '#ff4a0a', glow: 2.2, seg: 6, rows: 4 }); } }
      if (kind.startsWith('gum')) { const c = ['#ff3f8a', '#35b4ff', '#ffc22a'][+kind[3]]; k.ball(0.42, { color: c, rough: 0.08, glow: 0.2, seg: 24, rows: 14 }); k.loft([[-0.06, 0.419, 0.419], [0.06, 0.419, 0.419]], { seg: 24, open: true, color: '#fff6f8', rough: 0.1 }); }
      if (CS.THINGS && CS.THINGS[kind]) CS.THINGS[kind](k);
      if (kind === 'snowball') k.ball(0.34, { color: '#e9f1f6', rough: 0.95, seg: 9, rows: 7 });
      if (kind === 'health') { k.box(0.42, 0.28, 0.2, { color: '#b9b5a6', rough: 0.5, wear: 0.12, bevel: 0.035 }); for (const s of [1, -1]) { k.box(0.17, 0.055, 0.02, { at: [0, 0, s * 0.098], color: '#a32018', rough: 0.4, bevel: 0.004 }); k.box(0.055, 0.17, 0.02, { at: [0, 0, s * 0.098], color: '#a32018', rough: 0.4, bevel: 0.004 }); } k.tube([[-0.08, 0.13, 0], [-0.07, 0.19, 0], [0.07, 0.19, 0], [0.08, 0.13, 0]], 0.012, { color: '#2a2a28', seg: 6 }); }
      if (kind === 'ammo') { k.box(0.38, 0.25, 0.19, { color: '#4b5236', rough: 0.55, metal: 0.4, wear: 0.4, bevel: 0.014 }); k.box(0.4, 0.05, 0.21, { at: [0, 0.13, 0], color: '#41472f', rough: 0.55, metal: 0.4, wear: 0.4, bevel: 0.012 }); for (let i = 0; i < 5; i++) { k.can(0.016, 0.016, 0.1, { at: [-0.12 + i * 0.06, 0.19, 0], color: '#b98a3e', metal: 0.95, rough: 0.3, seg: 8 }); k.loft([[0, 0.014, 0.014], [0.045, 0.003, 0.003]], { at: [-0.12 + i * 0.06, 0.24, 0], color: '#8a4a2a', metal: 0.9, rough: 0.35, seg: 8 }); } k.box(0.2, 0.06, 0.01, { at: [0, 0.01, 0.097], color: '#c7a64a', rough: 0.6, bevel: 0.002 }); }
      if (kind === 'utility') { k.box(0.3, 0.3, 0.17, { color: '#5b5140', rough: 0.95, bevel: 0.05 }); k.box(0.32, 0.12, 0.19, { at: [0, 0.11, 0], color: '#4a4233', rough: 0.95, bevel: 0.03 }); k.box(0.05, 0.08, 0.02, { at: [0, 0.04, 0.095], color: '#9b8d62', metal: 0.8, rough: 0.4, bevel: 0.006 }); k.tube([[-0.13, 0.15, 0], [-0.1, 0.27, 0], [0.1, 0.27, 0], [0.13, 0.15, 0]], 0.016, { color: '#3a3327', seg: 6 }); }
      if (kind === 'firebomb') CS.makeBottle(k);
      if (kind === 'icebomb') CS.makeIce(k);
      if (kind === 'mine') CS.makeMine(k);
      if (kind === 'missile') CS.makeRocket(k);
      if (kind === 'rocket') { CS.makeLauncher(k); k.place({ at: [0, 0.07, -0.41] }, () => CS.makeRocket(k, false)); }
      return (this.models[kind] = k.geometry());
    }
    thing(key, kind) {
      let m = this.things.get(key);
      if (!m) { m = new T.Mesh(this.model(kind), this.solid || (this.solid = CS.surface({ scale: 2.4 }))); m.castShadow = true; this.group.add(m); this.things.set(key, m); }
      m.used = this.time;
      return m;
    }
    nades(list) {
      for (const n of list) {
        if (n.kind) {
          const m = this.thing(n, n.kind === 'fire' ? 'firebomb' : 'icebomb');
          m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin, n.spin * 0.4, 0); m.scale.setScalar(1.5);
          if (n.kind === 'fire') { this.lick(n.x, n.y + 0.1, n.z, 0.22); this.glow(n.x, n.y + 0.1, n.z, 0.6, [2, 0.8, 0.2], 0.8); } else this.glow(n.x, n.y, n.z, 0.6, [0.4, 1.2, 2], 0.8);
          continue;
        }
        const m = this.thing(n, 'grenade'); m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin, n.spin * 0.6, 0); m.scale.setScalar(1.15); if (n.fuse < 0.35 || Math.sin(n.fuse * 30) > 0) this.glow(n.x, n.y + 0.07, n.z, 0.24, [2, 0.3, 0.1], 0.9); }
    }
    bolts(list, dt, game) {
      for (const b of list) {
        if (b.kind === 'snow') { const m = this.thing(b, 'snowball'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 6; m.rotation.z += dt * 3; if (Math.random() < 0.8) this.puff(b.x, b.y, b.z, [0, 0, 0], 1, [0.8, 0.88, 0.95], 0.2, 0.3); continue; }
        if (b.kind === 'laser') { const v = Math.hypot(b.vx, b.vy, b.vz) || 1; for (let i = 0; i < 6; i++) { const q = i * 0.13 / v; this.glow(b.x - b.vx * q, b.y - b.vy * q, b.z - b.vz * q, 0.34 - i * 0.03, [2.6, 0.35, 1.5], 0.9 - i * 0.12); } this.glow(b.x, b.y, b.z, 0.14, [3.4, 2.4, 3], 1); continue; }
        if (b.kind === 'orb') {
          this.glow(b.x, b.y, b.z, 0.95, [0.2, 0.9, 0.24], 0.7); this.glow(b.x, b.y, b.z, 0.34, [2, 3, 1.6], 1);
          if (Math.random() < 0.9) this.lit.add({ x: b.x, y: b.y, z: b.z, vx: rand(-0.4, 0.4), vy: rand(-0.1, 0.7), vz: rand(-0.4, 0.4), life: 0.5, size: 0.2, r: 0.3, g: 1.3, b: 0.3, a: 0.6 });
          continue;
        }
        if (b.kind === 'bomb') { const m = this.thing(b, 'bomb'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 4; m.rotation.z += dt * 2.4; this.glow(b.x, b.y + 0.32, b.z, 0.5, [2.6, 1.3, 0.3], 1); this.lit.add({ x: b.x, y: b.y + 0.32, z: b.z, vx: rand(-0.8, 0.8), vy: rand(0, 1.2), vz: rand(-0.8, 0.8), life: 0.3, size: 0.05, r: 2.6, g: 1.4, b: 0.3, a: 1 }); this.landing(b, 3, game); continue; }
        if (b.kind === 'book') {
          const m = this.thing(b, 'book' + (b.id % 4)); m.position.set(b.x, b.y + Math.sin(this.time * 9 + b.id) * 0.06, b.z); m.rotation.order = 'YXZ'; m.rotation.set(0.35 + Math.sin(this.time * 13 + b.id) * 0.3, Math.atan2(b.vx, b.vz), Math.sin(this.time * 7 + b.id) * 0.25);
          this.glow(b.x, b.y, b.z, 1, [0.7, 0.3, 1.4], 0.55);
          if (Math.random() < 0.6) this.lit.add({ x: b.x + rand(-0.2, 0.2), y: b.y, z: b.z + rand(-0.2, 0.2), vx: rand(-0.2, 0.2), vy: rand(-0.4, 0.2), vz: rand(-0.2, 0.2), life: 0.6, size: 0.05, r: 1.2, g: 0.7, b: 2.2, a: 0.9 });
          continue;
        }
        if (b.kind === 'potion') { const m = this.thing(b, 'potion'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 7; m.rotation.z += dt * 3; this.glow(b.x, b.y, b.z, 1.1, [0.3, 1.5, 0.2], 0.7); if (Math.random() < 0.8) this.lit.add({ x: b.x, y: b.y, z: b.z, vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.4), vz: rand(-0.3, 0.3), life: 0.5, size: 0.1, r: 0.5, g: 1.8, b: 0.3, a: 0.7 }); this.landing(b, CS.FLY.potion.spill[0], game); continue; }
        if (b.kind === 'plate') { const m = this.thing(b, 'plate'); m.position.set(b.x, b.y, b.z); m.rotation.order = 'ZXY'; m.rotation.set(0.16, this.time * 16 + b.id, 0.1); this.glow(b.x, b.y, b.z, 0.8, [0.3, 0.7, 1.2], 0.35); continue; }
        if (b.kind === 'ball') { const m = this.thing(b, 'football'), v = Math.hypot(b.vx, b.vz); m.position.set(b.x, b.y, b.z); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(b.vx, b.vz); m.rotation.x += (v / 0.5) * dt; if (v > 5 && Math.random() < 0.5) this.puff(b.x, b.y - 0.3, b.z, [0, 0.3, 0], 1, [0.9, 0.9, 0.86], 0.2, 0.2); continue; }
        if (b.kind === 'pie') { const m = this.thing(b, 'pie'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 5; m.rotation.y += dt * 7; continue; }
        if (b.kind === 'meteor') {
          const m = this.thing(b, 'meteor'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 6; m.rotation.z += dt * 4;
          this.glow(b.x, b.y, b.z, 1.7, [2, 0.6, 0.08], 0.8);
          for (let i = 0; i < 3; i++) { const u = i * 0.05 + 0.03; this.lit.add({ x: b.x - b.vx * u + rand(-0.12, 0.12), y: b.y - b.vy * u, z: b.z - b.vz * u + rand(-0.12, 0.12), vx: rand(-0.3, 0.3), vy: 0.6, vz: rand(-0.3, 0.3), life: 0.4, size: 0.5, r: 2, g: 0.6, b: 0.1, a: 0.6 }); }
          this.landing(b, 2.3, game); continue;
        }
        if (b.kind === 'gum') { const m = this.thing(b, 'gum' + (b.id % 3)), v = Math.hypot(b.vx, b.vz); m.position.set(b.x, b.y, b.z); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(b.vx, b.vz); m.rotation.x += (v / 0.42) * dt; continue; }
        if (b.kind === 'rock') { const m = this.thing(b, 'rock'); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 5; m.rotation.y += dt * 3; if (Math.random() < 0.5) this.puff(b.x, b.y, b.z, [0, 0, 0], 1, [0.2, 0.17, 0.14], 0.2, 0.25); continue; }
        if (b.kind === 'spit') {
          this.glow(b.x, b.y, b.z, 0.62, [0.5, 1.2, 0.08], 0.75); this.glow(b.x, b.y, b.z, 0.26, [2.1, 3, 0.7], 1);
          if (Math.random() < 0.8) this.lit.add({ x: b.x, y: b.y, z: b.z, vx: rand(-0.3, 0.3), vy: rand(-0.6, 0.1), vz: rand(-0.3, 0.3), life: 0.4, size: 0.12, r: 0.7, g: 1.4, b: 0.15, a: 0.7 });
          continue;
        }
        this.glow(b.x, b.y, b.z, 0.85, [0.25, 1.1, 1.7], 0.9);
        this.glow(b.x, b.y, b.z, 0.26, [2, 2.6, 2.8], 1);
        if (Math.random() < 0.8) this.lit.add({ x: b.x, y: b.y, z: b.z, vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), vz: rand(-0.3, 0.3), life: 0.3, size: 0.16, r: 0.2, g: 0.9, b: 1.4, a: 0.6 });
      }
    }
    /* A red ring where something that is still falling will come down. */
    landing(b, r, game) {
      if (!b.land) {
        const p = { ...b }, g = 12 * (CS.FLY[b.kind].g || 0), step = 0.05; let t = 0, wall = null;
        while (!wall && t < 4) { p.vy -= g * step; const v = [p.vx * step, p.vy * step, p.vz * step], len = Math.hypot(...v), d = v.map((q) => q / len); wall = game.rayWorld([p.x, p.y, p.z], d, len); const end = wall ? wall.t : len; p.x += d[0] * end; p.y += d[1] * end; p.z += d[2] * end; t += step; }
        b.land = { x: p.x, y: p.y, z: p.z, at: b.life - t };
      }
      this.warn(b.land, r, clamp(1.25 - (b.life - b.land.at) * 0.6, 0.35, 1));
    }
    drops(list) {
      const HUE = { health: [0.25, 1, 0.4], ammo: [1.1, 0.8, 0.25], utility: [0.35, 0.7, 1.3], rocket: [1.7, 0.72, 0.16] };
      for (const d of list) {
        const m = this.thing(d, d.type), low = d.life < 5 && Math.sin(d.life * 11) < -0.2, k = Math.min(1, d.age * 4), big = d.type === 'rocket';
        m.visible = !low;
        m.position.set(d.x, (big ? 0.7 : 0.42) + Math.sin(this.time * 2.2 + d.x) * 0.05, d.z);
        m.rotation.y = this.time * 1.1 + d.z;
        m.scale.setScalar(k * (big ? 1.7 : 1));
        const c = HUE[d.type];
        /* Easy to spot from the other side of the map. */
        if (big) { m.rotation.x = 0.35; this.glow(d.x, 0.75, d.z, 2.1, c, 0.4); this.lit.add({ x: d.x, y: 4.2, z: d.z, lx: 0, ly: 8.4, lz: 0, size: 0.6, r: c[0], g: c[1], b: c[2], a: 0.2, life: 0, cell: CELL.line, spin: 0 }); if (Math.random() < 0.3) this.lit.add({ x: d.x + rand(-0.6, 0.6), y: rand(0.1, 0.6), z: d.z + rand(-0.6, 0.6), vy: rand(0.5, 1.3), life: rand(0.6, 1.2), size: 0.03, r: 2.4, g: 1.2, b: 0.3, a: 0.9, cell: CELL.dot, spin: 0 }); continue; }
        if (!low) { this.glow(d.x, 0.45, d.z, 1.1, c, 0.32); this.lit.add({ x: d.x, y: 1.1, z: d.z, lx: 0, ly: 2.1, lz: 0, size: 0.24, r: c[0], g: c[1], b: c[2], a: 0.13, life: 0, cell: CELL.line, spin: 0 }); }
      }
    }
    /* Where a held grenade would go. */
    /* Before you throw: white dashes fly along the way it will go, and a white shadow lies where it lands.
       show: { path, at, radius }. small: only a marker on the ground, for while you aim a gun.          */
    aimAt(show, small) {
      /* A hook that would hold on to nothing. */
      if (!show) { this.keepSpot = 0; return; }
      const m = this.spot || (this.spot = this.makeSpot()), [x, y, z] = show.at, far = Math.hypot(x - this.eye.x, z - this.eye.z);
      m.visible = true;
      m.position.set(x, y + 0.03 + far * 0.002, z);
      m.scale.setScalar(small ? 0.6 + far * 0.035 : show.radius * (0.985 + Math.sin(this.time * 7) * 0.015));
      m.material.map = small ? this.dotTex : this.areaTex;
      m.material.opacity = small ? 0.7 : 1;
      if (small || !show.path) return;
      const l = this.line || (this.line = this.makeLine()), p = l.geometry.attributes.position, uv = l.geometry.attributes.uv, n = p.count / 2, list = show.path, e = this.eye;
      l.visible = true;
      let along = 0;
      for (let i = 0; i < n; i++) {
        const a = list[Math.min(i, list.length - 1)], b = list[Math.min(i + 1, list.length - 1)], c = i ? list[Math.min(i - 1, list.length - 1)] : a;
        const d = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], w = [a[0] - e.x, a[1] - e.y, a[2] - e.z], side = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]], len = Math.hypot(...side) || 1, wide = 0.004 + Math.hypot(...w) * 0.0062;
        along += Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
        for (const [k, s] of [[0, 1], [1, -1]]) { p.setXYZ(i * 2 + k, a[0] + (side[0] / len) * wide * s, a[1] + (side[1] / len) * wide * s, a[2] + (side[2] / len) * wide * s); uv.setXY(i * 2 + k, k, along / 0.55 - this.time * 3); }
      }
      p.needsUpdate = uv.needsUpdate = true;
    }
    makeLine() {
      const n = 27, g = new T.BufferGeometry(), idx = [];
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 4), 2).setUsage(T.DynamicDrawUsage));
      for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
      g.setIndex(idx);
      const map = CS.drawTexture(32, 64, (c) => { c.lineCap = 'round'; for (const [w, s] of [[24, 'rgba(10,14,16,.45)'], [15, '#fff']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(16, 15); c.lineTo(16, 38); c.stroke(); } });
      map.wrapT = T.RepeatWrapping;
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, toneMapped: false }));
      m.frustumCulled = false; m.renderOrder = 25;
      this.group.add(m);
      return m;
    }
    makeSpot() {
      /* White with a thin dark edge, so it shows on snow as well as at night. */
      const ring = (c, r, w, s) => { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.arc(128, 128, r, 0, 6.3); c.stroke(); }, disc = (c, r, s) => { c.fillStyle = s; c.beginPath(); c.arc(128, 128, r, 0, 6.3); c.fill(); };
      this.areaTex = CS.drawTexture(256, 256, (c) => { const q = c.createRadialGradient(128, 128, 0, 128, 128, 120); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,.28)'); disc(c, 120, q); ring(c, 119, 9, 'rgba(10,14,16,.4)'); ring(c, 119, 5, '#fff'); disc(c, 11, 'rgba(10,14,16,.45)'); disc(c, 8, '#fff'); });
      this.dotTex = CS.drawTexture(256, 256, (c) => { disc(c, 112, 'rgba(255,255,255,.28)'); ring(c, 106, 30, 'rgba(10,14,16,.35)'); ring(c, 106, 18, '#fff'); disc(c, 24, '#fff'); });
      const m = new T.Mesh(new T.PlaneGeometry(2.13, 2.13), new T.MeshBasicMaterial({ map: this.areaTex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 24;
      this.group.add(m);
      return m;
    }
    /* The two flags of a team battle: yours is blue, theirs is red. */
    makeFlag(rgb) {
      const color = new T.Color(...rgb);
      const root = new T.Group(), dark = new T.MeshStandardMaterial({ color: '#30363a', roughness: 0.6, metalness: 0.5 }), cloth = new T.MeshBasicMaterial({ color, vertexColors: true, side: T.DoubleSide, toneMapped: false, fog: false });
      const pole = new T.Mesh(new T.CylinderGeometry(0.028, 0.034, 2.5, 8), dark), top = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), dark), sheet = new T.Mesh(new T.PlaneGeometry(1.15, 0.7, 10, 3), cloth);
      pole.position.y = 1.25; top.position.y = 2.52; sheet.position.set(0, 2.1, 0);
      pole.castShadow = sheet.castShadow = true;
      sheet.geometry.translate(0.575, 0, 0);
      sheet.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(sheet.geometry.attributes.position.count * 3).fill(1), 3));
      root.add(pole, top, sheet);
      const base = new T.Mesh(new T.RingGeometry(1.0, 1.28, 40), new T.MeshBasicMaterial({ color: new T.Color(...rgb.map((v) => v * 1.1 + 0.03)), transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false }));
      base.rotation.x = -Math.PI / 2;
      this.group.add(root, base);
      return { root, sheet, base, flat: sheet.geometry.attributes.position.array.slice() };
    }
    flags(game) {
      const list = game.flags || [];
      if (!this.poles) this.poles = [this.makeFlag([0.03, 0.17, 0.7]), this.makeFlag([0.7, 0.05, 0.03])];
      this.poles.forEach((o) => { o.root.visible = o.base.visible = false; });
      for (const q of list) {
        const ours = q.side === game.side, o = this.poles[ours ? 0 : 1], home = game.spots[q.side].flag, seat = q.at === 'held' && game.seats[q.by], who = seat && game.standing(seat), hue = ours ? [0.35, 0.9, 2.2] : [2.3, 0.45, 0.25];
        o.base.visible = true;
        o.base.position.set(home.x, 0.045, home.z);
        /* In your own hands it would only be in the way. */
        if (who && who.me) continue;
        o.root.visible = true;
        const yaw = who ? who.yaw : 0, x = who ? who.x - Math.sin(yaw) * 0.26 : q.x, z = who ? who.z - Math.cos(yaw) * 0.26 : q.z, y = who ? who.up + 0.55 : q.y || 0;
        o.root.position.set(x, y, z);
        o.root.rotation.set(0, who ? yaw + Math.PI / 2 : 0.6, q.at === 'down' ? 0.5 : who ? 0.12 : 0);
        o.root.scale.setScalar(who ? 0.72 : 1);
        const p = o.sheet.geometry.attributes.position, c = o.sheet.geometry.attributes.color, t = this.time * 5 + q.side * 2;
        for (let i = 0; i < p.count; i++) { const u = o.flat[i * 3], k = u / 1.15; p.array[i * 3 + 2] = Math.sin(t - u * 5) * 0.13 * k; p.array[i * 3 + 1] = o.flat[i * 3 + 1] - k * k * 0.09 + Math.sin(t * 0.7 - u * 3) * 0.03 * k; const s = 0.78 + 0.22 * Math.cos(t - u * 5) * Math.min(1, k * 2); c.setXYZ(i, s, s, s); }
        /* Its colour is the same in every light, so you always know whose it is. */
        p.needsUpdate = c.needsUpdate = true;
        this.glow(x, y + 1.5, z, 1.9, hue, 0.16);
        this.lit.add({ x, y: y + 4.6, z, lx: 0, ly: 6.5, lz: 0, size: 0.4, r: hue[0], g: hue[1], b: hue[2], a: 0.16, life: 0, cell: CELL.line, spin: 0 });
      }
    }

    /* A blow that runs outwards over the ground: jump when it gets to you. */
    rings(list) {
      for (const o of list) {
        const n = Math.round(clamp(o.r * 9, 24, 90) * (0.55 + 0.45 * this.many)), k = clamp(((o.far || 16) - o.r) / 5, 0, 1);
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + o.r; this.dot(o.x + Math.sin(a) * o.r, o.y + 0.12, o.z + Math.cos(a) * o.r, 0.3, [1.7, 1.5, 0.35], 0.55 * k); }
        for (let i = 0; i < 5 * this.many; i++) { const a = rand(0, 6.28); this.puff(o.x + Math.sin(a) * o.r, o.y + 0.1, o.z + Math.cos(a) * o.r, [Math.sin(a), 0.5, Math.cos(a)], 1, this.soil, 0.36, 0.4, 1); }
      }
    }
    /* Warns where a slam is about to land. */
    /* Water that runs round and round, and in to the middle. k: how strong. */
    whirl(f, far, k, t) {
      const y = f.up + 0.08, n = Math.round(64 * this.many) + 20;
      for (let i = 0; i < n; i++) {
        const u = (i * 0.618 + t * (0.22 + k * 0.3)) % 1, r = 0.5 + (far - 0.5) * (1 - u) ** 1.25, a = i * 2.4 - u * 7 - t * 1.4, on = Math.min(1, u * 5) * k;
        this.lit.add({ x: f.x + Math.sin(a) * r, y: y + (i % 4) * 0.1 * (1 - r / far), z: f.z + Math.cos(a) * r, lx: Math.cos(a) * (0.35 + 0.05 * r), ly: 0, lz: -Math.sin(a) * (0.35 + 0.05 * r), size: 0.035 + (i % 3) * 0.02, r: 0.25, g: 1.2, b: 1.6, a: 0.75 * on, life: 0, cell: CELL.line, spin: 0 });
      }
      if (Math.random() < 0.7 * k) { const a = Math.random() * 6.283, r = rand(0.6, 3); this.puff(f.x + Math.sin(a) * r, f.up + 0.2, f.z + Math.cos(a) * r, [Math.cos(a) * 1.2, 0.6, -Math.sin(a) * 1.2], 1, [0.6, 0.78, 0.84], 0.3, 0.22, 0.8); }
    }
    /* One frame of a beam of light, for beams that stay on. */
    ray(from, to, wide, color, a = 1) {
      const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      for (const [size, q, c] of [[wide * 3.2, 0.32, color], [wide, 1, [Math.min(3.4, color[0] + 1.3), Math.min(3.4, color[1] + 1.3), Math.min(3.4, color[2] + 1.3)]]]) this.lit.add({ x: from[0] + d[0] / 2, y: from[1] + d[1] / 2, z: from[2] + d[2] / 2, lx: d[0], ly: d[1], lz: d[2], size, r: c[0], g: c[1], b: c[2], a: a * q, life: 0, cell: CELL.line, spin: 0 });
    }
    warn(foe, radius, k) { for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; this.dot(foe.x + Math.sin(a) * radius * k, (foe.y || 0) + 0.05, foe.z + Math.cos(a) * radius * k, 0.09, [2, 0.35, 0.12], 0.5 * k); } }

    /* Call last, once everything for this frame has been added. */
    update(dt, eye) {
      this.time += dt;
      this.eye = eye;
      this.eyeX = eye.x; this.eyeZ = eye.z;
      /* The nearest fire borrows the lamp for explosions while nothing explodes. */
      const w0 = this.warm;
      this.warmth = Math.max(0, Math.min(1, (this.warmth || 0) + (w0 ? dt * 5 : -dt * 4)));
      if (w0 && (this.boom || 0) < 0.35) this.boomLight.position.set(w0.x, w0.y, w0.z);
      this.warm = null;
      this.shake = Math.max(0, this.shake - dt * (1.6 + this.shake * 2));
      this.flash = Math.max(0, (this.flash || 0) - dt * 14);
      this.boom = Math.max(0, (this.boom || 0) - dt * 3);
      this.gunLight.intensity = this.flash * 24;
      this.boomLight.intensity = this.boom * this.boom * 260 + this.warmth * (26 + Math.sin(this.time * 23) * 4 + Math.sin(this.time * 37) * 3);
      if (this.spot) { if (!this.keepSpot) this.spot.visible = false; if (this.line && this.keepSpot !== 2) this.line.visible = false; this.keepSpot = 0; }
      const w = this.world, light = this.dull.mesh.material.uniforms.uLight.value;
      if (w && !w.real) { const n = w.now, k = 1 + w.shine * 5; light.setRGB((n.top.r * 1.1 + n.sun.r * n.power * 0.28) * k + this.boom * 1.2, (n.top.g * 1.1 + n.sun.g * n.power * 0.28) * k + this.boom * 0.6, (n.top.b * 1.1 + n.sun.b * n.power * 0.28) * k + this.boom * 0.25); } else light.setScalar(1.5 * (w ? w.room.light : 1));
      for (const c of [this.lit, this.dull]) { c.mesh.material.uniforms.fogDensity.value = this.scene.fog.density; c.update(dt); }
      if (this.shown) this.shown.update(dt, this.scene.fog.density);
      this.shells.update(dt);
      this.rubble.update(dt);
      for (const [key, m] of this.things) if (this.time - m.used > dt * 1.5) { this.group.remove(m); this.things.delete(key); }
    }
    dispose() { this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); this.tex.dispose(); if (this.shown) this.shown.tex.dispose(); this.scene.remove(this.group); }
  };
  CS.Fx.CELL = CELL;
  CS.Fx.Cloud = Cloud;
  CS.Fx.any = any;
})();
