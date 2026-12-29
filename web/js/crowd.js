/* Camera Shooter - how the four modes of version 3.9 look and sound: people of every size next to each other, a floor full of paint,
   snowmen, and snowballs, rocks and balls of paint in the air. It adds to the view in view.js. The models are in ogre.js.             */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp, shared } = CS, V = CS.View.prototype, { sin, cos, random } = Math, rand = (a, b) => a + random() * (b - a);
  /* Your side is blue and the others are red, as everywhere. For particles, for lamps and for the floor. */
  const TINT = [[0.012, 0.13, 0.72], [0.72, 0.022, 0.014]], sideOf = (game, side) => (side === game.side ? 0 : 1);

  /* ================= the floor =================
     The paint lies in a picture as wide as the map: how much of the first team's in red, of the second one's in green.
     New splashes are stamped into it by the graphics chip, so it costs next to nothing however much there is.           */
  const STAMPS = 256;
  class Sheet {
    constructor(renderer, game, size, quick) {
      const f = game.floor, wide = f.half * 2;
      Object.assign(this, { renderer, wide, queue: [], fresh: true });
      this.target = new T.WebGLRenderTarget(size, size, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
      const g = new T.InstancedBufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      this.at = new T.InstancedBufferAttribute(new Float32Array(STAMPS * 4), 4).setUsage(T.DynamicDrawUsage); this.tone = new T.InstancedBufferAttribute(new Float32Array(STAMPS * 3), 3).setUsage(T.DynamicDrawUsage);
      g.setAttribute('at', this.at); g.setAttribute('tone', this.tone); g.instanceCount = 0;
      const m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: { halfWide: { value: f.half } },
        vertexShader: 'attribute vec4 at; attribute vec3 tone; uniform float halfWide; varying vec2 vP; varying vec3 vT; varying float vS; void main() { vP = position.xy; vT = tone; vS = at.w; gl_Position = vec4((at.xy + position.xy * at.z) / halfWide, 0.0, 1.0); }',
        fragmentShader: `varying vec2 vP; varying vec3 vT; varying float vS;
          void main() {
            float d = length(vP), a = atan(vP.y, vP.x), k;
            if (vT.z < 0.5) k = smoothstep(1.0, 0.55, d);
            else {
              /* A blot with fingers, and a few drops around it. */
              float R = 0.72 + 0.1 * sin(a * 5.0 + vS * 7.0) + 0.07 * sin(a * 8.0 - vS * 11.0) + 0.05 * sin(a * 13.0 + vS * 5.0);
              k = smoothstep(R + 0.14, R - 0.14, d);
              for (int i = 0; i < 4; i++) { float q = vS * 3.1 + float(i) * 1.9 + sin(vS + float(i)) * 0.5; k = max(k, smoothstep(0.12, 0.03, length(vP - vec2(cos(q), sin(q)) * (0.84 + 0.06 * sin(q * 5.0))))); }
            }
            if (k < 0.01) discard;
            gl_FragColor = vec4(vT.xy, 0.0, k);
          }` });
      const mesh = new T.Mesh(g, m); mesh.frustumCulled = false;
      this.scene = new T.Scene(); this.scene.add(mesh); this.stamps = mesh; this.camera = new T.Camera();
      this.mesh = new T.Mesh(new T.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2), this.look(quick, size));
      this.mesh.position.y = 0.014; this.mesh.renderOrder = 2; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
      /* Whatever is on the floor already. */
      for (let c = 0; c < f.own.length; c++) if (f.own[c]) this.add(((c % f.n) + 0.5) * f.cell - f.half, (Math.floor(c / f.n) + 0.5) * f.cell - f.half, f.cell * 1.02, f.own[c] - 1, true);
    }
    add(x, z, r, side, plain) { if (this.queue.length < 6000) this.queue.push([x, z, r * (plain ? 1.2 : 1.32), random() * 6.28, side, plain ? 0 : 1]); }
    look(quick, size) {
      const own = (this.own = { tPaint: { value: this.target.texture }, uOne: { value: new T.Color() }, uTwo: { value: new T.Color() }, uWide: { value: this.wide }, uStep: { value: 1.6 / size } });
      const m = new (quick ? T.MeshLambertMaterial : T.MeshStandardMaterial)({ color: '#ffffff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(quick ? {} : { roughness: 0.5, metalness: 0 }) });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, shared, own);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlat;').replace('#include <project_vertex>', '#include <project_vertex>\nvFlat = (modelMatrix * vec4(transformed, 1.0)).xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#define HAS_DETAIL
          #include <common>
          varying vec2 vFlat; uniform sampler2D uDetail, tPaint; uniform float uTime, uWide, uStep; uniform vec3 uOne, uTwo; float wetEdge = 0.0;`)
          .replace('#include <map_fragment>', `{
            vec2 uvP = vFlat / uWide + 0.5, p = texture2D(tPaint, uvP).rg; float sum = p.r + p.g, grain = texture2D(uDetail, vFlat * 0.55).g - 0.5, thick = sum + grain * 0.34;
            if (thick < 0.36 || max(abs(uvP.x - 0.5), abs(uvP.y - 0.5)) > 0.5) discard;
            wetEdge = smoothstep(0.38, 0.78, thick);
            float who = smoothstep(0.4, 0.6, p.r / max(sum, 0.001) + grain * 0.3);
            diffuseColor.rgb = mix(uTwo, uOne, who) * mix(0.55, 1.0, wetEdge) * (0.88 + 0.3 * grain);
            diffuseColor.a = smoothstep(0.36, 0.46, thick);
          }`)
          /* Thick at the edges, like real paint. */
          .replace('#include <normal_fragment_maps>', quick ? '' : `{
            vec2 uvP = vFlat / uWide + 0.5;
            float dx = dot(texture2D(tPaint, uvP + vec2(uStep, 0.0)).rg - texture2D(tPaint, uvP - vec2(uStep, 0.0)).rg, vec2(1.0)), dz = dot(texture2D(tPaint, uvP + vec2(0.0, uStep)).rg - texture2D(tPaint, uvP - vec2(0.0, uStep)).rg, vec2(1.0));
            vec4 b = texture2D(uDetail, vFlat * 0.35);
            normal = normalize((viewMatrix * vec4(-dx * 0.75 + (b.b - 0.5) * 0.22, 1.0, -dz * 0.75 + (b.a - 0.5) * 0.22, 0.0)).xyz);
          }`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.05;');
      };
      m.customProgramCacheKey = () => 'paintfloor' + (quick ? 'quick' : '');
      return m;
    }
    colours(one, two) { this.own.uOne.value.setRGB(...one); this.own.uTwo.value.setRGB(...two); }
    draw() {
      if (!this.queue.length && !this.fresh) return;
      const { renderer: r } = this, was = r.getRenderTarget();
      r.setRenderTarget(this.target);
      if (this.fresh) { r.clear(); this.fresh = false; }
      for (let k = 0; k < 8 && this.queue.length; k++) {
        const list = this.queue.splice(0, STAMPS);
        list.forEach(([x, z, size, spin, side, blot], i) => { this.at.setXYZW(i, x, z, size, spin); this.tone.setXYZ(i, side === 0 ? 1 : 0, side === 1 ? 1 : 0, blot); });
        this.at.needsUpdate = this.tone.needsUpdate = true; this.stamps.geometry.instanceCount = list.length;
        r.render(this.scene, this.camera);
      }
      r.setRenderTarget(was);
    }
    dispose() { this.target.dispose(); this.stamps.geometry.dispose(); this.stamps.material.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  }

  /* A drop on a wall. */
  const dripTex = () => CS.drawTexture(64, 64, (g) => { /* Not quite nothing around it, or its edge turns grey. */ g.fillStyle = 'rgba(255,255,255,.012)'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; const r = CS.random(3), dot = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }; dot(32, 32, 15); for (let i = 0; i < 11; i++) { const a = i * 0.571, d = 13 + r() * 7; dot(32 + sin(a) * d, 32 + cos(a) * d, 2.5 + r() * 5); } for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 22 + r() * 6; dot(32 + sin(a) * d, 32 + cos(a) * d, 1.2 + r() * 1.8); } });

  const { stageThings, clearThings, follow, lying, stageMe, on_turned, on_kill, on_shot, on_foeshot, on_throw, on_foeslash, on_down } = V;
  Object.assign(V, {
    /* Everybody in their own size, and heads like balloons. */
    sizeUp(b, p) {
      const { game } = this, big = game.sizeOf && p ? game.sizeOf(p) : game.grown || 1, head = (game.mixed && game.mixed.head) || 1;
      if (b.big !== big) { b.big = big; b.mesh.scale.setScalar(big); }
      if (b.skull !== head) { b.skull = head; b.bones.head.scale.setScalar(head); }
    },
    clearThings() {
      clearThings.call(this);
      if (this.sheet) { this.scene.remove(this.sheet.mesh); this.sheet.dispose(); this.sheet = null; }
      if (this.drips) this.drips.wipe();
      for (const [, e] of this.icies || []) this.scene.remove(e.mesh);
      this.icies = new Map();
      this.trod = undefined;
    },
    stageThings(dt) {
      stageThings.call(this, dt);
      const { game } = this;
      if (game.floor) this.stagePaint();
      if (game.kind === 'snow') this.stageSnow();
      if (game.kind === 'giant') this.stageGiant();
    },

    /* ---------- paint ---------- */
    stagePaint() {
      const { game } = this, low = this.quality === 'tiny' || this.quality === 'low';
      if (!this.sheet) { this.sheet = new Sheet(this.renderer, game, low ? 512 : 1024, CS.quick); this.scene.add(this.sheet.mesh); }
      this.sheet.colours(TINT[sideOf(game, 0)], TINT[sideOf(game, 1)]);
      this.sheet.draw();
    },
    on_splat({ x, z, r, side }) { if (this.sheet) this.sheet.add(x, z, r, side); },
    on_repaint({ x, z, r, side }) { if (this.sheet) this.sheet.add(x, z, r, side, true); },
    /* A shot of paint: a row of drops on its way, and a splash where it ends. */
    squirt(from, to, side, wall) {
      const { fx } = this, c = TINT[side], d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...d) || 1, u = d.map((q) => q / len), n = wall ? wall.n : [0, 1, 0];
      for (let i = 0; i < 5; i++) { const life = clamp(len / 46, 0.05, 0.3), k = i * 0.055, go = (len * (1 - k)) / life; fx.dull.add({ x: from[0] + d[0] * k, y: from[1] + d[1] * k, z: from[2] + d[2] * k, vx: u[0] * go, vy: u[1] * go, vz: u[2] * go, life, size: 0.13 - i * 0.012, r: c[0] * 1.25, g: c[1] * 1.25, b: c[2] * 1.25, a: 1, cell: CS.Fx.CELL.dot, spin: 0 }); }
      setTimeout(() => {
        if (this.game.kind !== 'paint' || !this.fx) return;
        for (let i = 0; i < 6 * fx.many; i++) fx.dull.add({ x: to[0], y: to[1], z: to[2], vx: n[0] * rand(0.5, 2) + rand(-1.4, 1.4), vy: Math.max(0, n[1]) * 2 + rand(0.3, 2), vz: n[2] * rand(0.5, 2) + rand(-1.4, 1.4), life: rand(0.25, 0.5), size: rand(0.04, 0.09), r: c[0] * 1.2, g: c[1] * 1.2, b: c[2] * 1.2, a: 1, fall: 9, cell: CS.Fx.CELL.dot, spin: 0 });
        if (wall && wall.solid && Math.abs(wall.n[1]) < 0.9) this.drip(to, wall, side, rand(0.42, 0.62));
      }, clamp(len / 46, 0.05, 0.3) * 900);
    },
    drip(at, wall, side, size) { const { fx } = this; if (!this.drips) this.drips = new fx.splats.constructor(this.scene, dripTex(), 160); this.drips.add(at[0], at[1], at[2], wall.n, size, new T.Color(...TINT[side]).multiplyScalar(0.6), wall.solid || null); },
    on_shot(d) {
      if (d.weapon !== 'paintgun') { on_shot.call(this, d); return; }
      if (d.by !== (this.me && this.me.id)) return;
      const { me } = this, def = me.gun.def;
      this.arms.fired('paintgun');
      this.sound.play('blub', { vol: 0.62, vary: 0.3, gap: 0.04 });
      this.kickUp = (this.kickUp || 0) + def.kick * 0.5;
      const m = this.arms.muzzleIn(this.camera, this.v).clone();
      for (const l of d.lines) this.squirt([m.x, m.y, m.z], l.end, 0, l.hit ? null : l.wall);
    },
    on_foeshot(d) {
      if (this.game.kind !== 'paint') { on_foeshot.call(this, d); return; }
      const { foe: f, from, to } = d, l = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1, wall = this.game.rayWorld(from, [(to[0] - from[0]) / l, (to[1] - from[1]) / l, (to[2] - from[2]) / l], l + 0.3);
      this.squirt(from, to, f && f.side !== undefined ? sideOf(this.game, f.side) : 1, wall);
      if (f && f.kick !== undefined) f.kick = 0.4;
      this.sound.play('blub', { x: from[0], z: from[2], vol: 0.7, far: 26, vary: 0.35, rate: 0.9, gap: 0.05 });
    },

    /* ---------- snowmen ---------- */
    stageSnow() {
      const { game, fx } = this, list = game.icies || game.seats.map((s) => (s.icy && !game.standing(s) ? { ...s.icy, n: s.n, side: s.side } : null)).filter(Boolean);
      for (const q of list) {
        let e = this.icies.get(q.n);
        if (!e) { const mesh = new T.Mesh(CS.snowmanShape(sideOf(game, q.side)), this.world.stuff); mesh.castShadow = mesh.receiveShadow = true; this.scene.add(mesh); e = { mesh, pop: this.t }; this.icies.set(q.n, e); }
        e.used = this.t;
        const since = this.t - e.pop, s = since < 0.16 ? 0.35 + since * 4.6 : 1 + 0.16 * Math.exp(-(since - 0.16) * 9) * cos((since - 0.16) * 26), left = CS.SNOW.thaw - (game.time - q.at), shake = left < 1.6 ? sin(this.t * 38) * 0.035 * (1.6 - left) : 0;
        e.mesh.position.set(q.x, q.y, q.z); e.mesh.rotation.set(shake * 0.6, q.turn, shake); e.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        /* Close behind yourself you would only see white. */
        if (game.mySeat && q.n === game.mySeat.n) e.mesh.visible = Math.hypot(this.eye.x - q.x, this.eye.z - q.z) > 0.8;
        if (random() < 0.12) fx.puff(q.x + rand(-0.4, 0.4), q.y + rand(0.3, 1.5), q.z + rand(-0.4, 0.4), [0, -0.2, 0], 1, [0.86, 0.93, 1], 0.07, 0.6, 0.1);
      }
      for (const [key, e] of this.icies) if (e.used !== this.t) { this.scene.remove(e.mesh); this.icies.delete(key); }
      /* Friends who are snowmen do not lie around as well. */
      for (const p of game.players) if (!p.me && !p.alive) { const q = this.peers.get(p.id); if (q) { q.body.root.visible = false; q.fallen = 0; } }
    },
    on_thawed({ seat, x, y, z, saved }) {
      const c = [0.88, 0.94, 1], mine = seat === this.game.mySeat;
      this.fx.puff(x, y + 0.7, z, [0, 1.2, 0], 14, c, 0.42, 0.7, 1.4); this.flakes(x, y + 0.9, z, 16, 3.4);
      this.sound.play('poof', mine ? { vol: 0.7 } : { x, z, vol: 0.9 }); this.sound.play('snow1', { x, z, vol: 1.3, rate: 0.8 });
      if (saved) { this.sound.play('twinkle', { vol: 0.6 }); this.fx.plus && this.fx.plus(x, y + 1, z, 8); }
    },
    flakes(x, y, z, n, v) { for (let i = 0; i < n * this.fx.many; i++) { const a = rand(0, 6.28), q = rand(0.4, 1) * v; this.fx.dull.add({ x, y, z, vx: sin(a) * q, vy: rand(0.6, 1.2) * v * 0.7, vz: cos(a) * q, life: rand(0.4, 0.9), size: rand(0.05, 0.12), r: 0.93, g: 0.97, b: 1, a: 1, fall: 9, cell: CS.Fx.CELL.dot, spin: 0 }); } },
    /* Hit by snow: no falling down, only a cloud, and there stands a snowman. */
    on_kill(d) {
      if (this.game.kind !== 'snow') { on_kill.call(this, d); return; }
      const b = this.bodies.get(d.foe);
      this.bodies.delete(d.foe);
      if (b) this.store(b);
      this.snowed(d.foe.x, d.foe.up || 0, d.foe.z);
    },
    snowed(x, y, z) { this.fx.puff(x, y + 0.8, z, [0, 0.8, 0], 16, [0.9, 0.95, 1], 0.45, 0.8, 1.2); this.flakes(x, y + 1, z, 14, 2.6); this.sound.play('snow1', { x, z, vol: 1.6, rate: 0.62, far: 30 }); this.sound.play('freeze', { x, z, vol: 0.6, rate: 1.5 }); },
    on_down(d) {
      if (this.game.kind !== 'snow') { on_down.call(this, d); return; }
      this.fall = 0; this.snowed(this.me.x, this.me.y, this.me.z);
    },
    lying(on) { lying.call(this, on && this.game.kind !== 'snow'); if (on && this.self) this.self.mesh.scale.setScalar(this.game.sizeOf ? this.game.sizeOf(this.me) : 1); },
    on_pitched() { this.arms.slashed('snowball'); this.sound.play('swish', { vol: 0.6, rate: 1.25 }); },
    on_throw(d) {
      const { kind } = d.nade || {}, mine = d.by === (this.me && this.me.id);
      if (kind === 'snow') { if (!mine) this.sound.play('swish', { x: d.nade.x, z: d.nade.z, vol: 0.7, rate: 1.2 }); return; }
      if (kind === 'rock' && !mine) { this.sound.play('grunt', { x: d.nade.x, z: d.nade.z, vol: 1.3, rate: 0.55, far: 45 }); this.sound.play('swish', { x: d.nade.x, z: d.nade.z, vol: 1.2, rate: 0.5, far: 40 }); return; }
      on_throw.call(this, d);
    },
    on_splash({ nade: q, n = [0, 1, 0], hit }) {
      const { x, y, z } = q, { fx } = this;
      if (q.kind === 'snow') { fx.puff(x, y, z, n, 5, [0.9, 0.95, 1], 0.2, 0.75, 0.6); this.flakes(x, y, z, hit ? 4 : 8, 1.8); this.sound.play('snow2', { x, z, vol: 0.9, rate: 1.3, gap: 0.04 }); return; }
      if (q.kind === 'rock') { fx.slam(x, z, 2.6, Math.max(0, y - 0.35)); fx.chips(x, y, z, n, Math.round(12 * fx.many), 0.12); fx.shakeAt(x, z, 0.5); this.sound.play('crash', { x, z, vol: 1.3, rate: 0.55, far: 45, echo: true }); this.sound.play('crumble', { x, z, vol: 1, rate: 0.8, far: 40 }); return; }
      const side = sideOf(this.game, q.side), c = TINT[side];
      for (let i = 0; i < 34 * fx.many; i++) { const a = rand(0, 6.28), v = rand(1.4, 5.4); fx.dull.add({ x, y: y + 0.1, z, vx: sin(a) * v, vy: rand(1.4, 5), vz: cos(a) * v, life: rand(0.4, 0.85), size: rand(0.07, 0.2), r: c[0] * 1.2, g: c[1] * 1.2, b: c[2] * 1.2, a: 1, fall: 11, cell: CS.Fx.CELL.dot, spin: 0 }); }
      fx.puff(x, y + 0.2, z, [0, 0.6, 0], 7, c, 0.5, 0.5, 0.8);
      for (let i = 0; i < 10; i++) { const a = i * 0.628, d = [sin(a), 0.12, cos(a)], w = this.game.rayWorld([x, y + 0.25, z], d, 2.6); if (w && w.solid && Math.abs(w.n[1]) < 0.9) this.drip([x + d[0] * w.t, y + 0.25 + d[1] * w.t, z + d[2] * w.t], w, side, rand(0.7, 1.2)); }
      this.sound.play('splash', { x, z, vol: 1.5, rate: 0.7, far: 35 }); this.sound.play('squelch', { x, z, vol: 1.2, rate: 0.8, far: 30 });
    },

    /* ---------- the giant ---------- */
    /* Every step of somebody that heavy can be heard. */
    stageGiant() {
      const { game, me, fx } = this, s = game.giant, p = s && game.standing(s);
      if (!p) { this.trod = undefined; return; }
      if (p !== me) {
        const q = this.peers.get(p.id), n = Math.floor((p.kind ? p.pace : q ? q.pace : 0) / 2.1), up = p.kind ? p.up : p.y || 0;
        if (this.trod !== undefined && n !== this.trod) { this.sound.play('slam', { x: p.x, z: p.z, vol: 0.75, rate: 0.62, far: 34, vary: 0.2 }); fx.shakeAt(p.x, p.z, 0.42); if (!this.world.real) fx.puff(p.x + rand(-0.5, 0.5), up + 0.1, p.z + rand(-0.5, 0.5), [0, 0.5, 0], 2, this.world.soil, 0.4, 0.4, 0.6); }
        this.trod = n;
      } else { const n = Math.floor((me.walked || 0) / 2.1); if (this.trod !== undefined && n !== this.trod && me.grounded) { this.sound.play('slam', { vol: 0.42, rate: 0.6, vary: 0.2 }); fx.shake = Math.max(fx.shake, 0.17); } this.trod = n; }
    },
    on_stomp({ x, y, z, by }) {
      const { fx } = this;
      fx.slam(x, z, 4.4, Math.max(0, y)); fx.slam(x, z, 2.2, Math.max(0, y)); fx.shakeAt(x, z, by === (this.me && this.me.id) ? 0.8 : 1.3);
      this.sound.play('slam', { x, z, vol: 1.9, rate: 0.55, echo: true, far: 70 }); this.sound.play('crumble', { x, z, vol: 1.4, rate: 0.55, far: 55 }); this.sound.play('boom', { x, z, vol: 0.7, rate: 0.5, far: 60 });
    },
    on_giantup({ foe: f }) { f.reared = this.t; this.sound.play('grunt', { x: f.x, z: f.z, vol: 1.3, rate: 0.5, far: 45 }); },
    on_foeslash(d) { on_foeslash.call(this, d); const { foe: f } = d; if (!f.big) return; this.sound.play('swish', { x: f.x, z: f.z, vol: 1.3, rate: 0.45, far: 30 }); this.sound.play('slam', { x: f.x, z: f.z, vol: 1, rate: 0.8, far: 35 }); this.fx.shakeAt(f.x, f.z, 0.45); },
    on_turned(d) {
      if (this.game.kind !== 'giant') { on_turned.call(this, d); return; }
      const f = d.mine ? this.me : d.seat.f, at = f ? { x: f.x, z: f.z } : {};
      if (f) { this.fx.slam(f.x, f.z, 3.4); for (let i = 0; i < 4; i++) this.fx.puff(f.x, 0.6 + i, f.z, [0, 0.8, 0], 5, [0.5, 0.45, 0.38], 0.8, 0.6, 1); this.fx.shakeAt(f.x, f.z, 1); }
      this.sound.play('roar', { ...(d.mine ? {} : at), vol: 1.4, rate: 0.62, far: 70, echo: true }); this.sound.play('slam', { ...(d.mine ? {} : at), vol: 1.5, rate: 0.5, far: 60, echo: true });
    },
    /* You stand further away from a giant, and look up. */
    follow(w, dt) {
      const { game, me } = this, p = w.id === 'stage' ? me : game.players.find((q) => q.id === w.id) || game.foes.find((q) => q.id === w.id), big = p && game.sizeOf ? game.sizeOf(p) : 1;
      return follow.call(this, big > 1.7 ? { ...w, y: w.y + (big - 1) * 1.25, far: 3.1 * big } : w, dt);
    },
    stageMe(dt) { stageMe.call(this, dt); if (this.actor) this.sizeUp(this.actor, this.me); },
  });

  /* Long legs take fewer steps, and before the club comes down both arms go up. */
  const { pose } = CS;
  CS.pose = function (body, f, t) {
    const big = body.kind === 'human' ? body.big || 1 : 1;
    pose(body, big > 1.7 ? { ...f, pace: f.pace / (big * 0.8), speed: (f.speed || 0) / 1.3 } : f, t);
    if (big > 1.7 && f.reared !== undefined && CS.app && CS.app.view) {
      const q = CS.app.view.t - f.reared, k = clamp(q / 0.22, 0, 1) * clamp((0.42 - q) / 0.08, 0, 1);
      if (k > 0) {
        const b = body.bones, to = (q, x, z) => { q.rotation.x = lerp(q.rotation.x, x, k); q.rotation.z = lerp(q.rotation.z, z * Math.sign(q.position.x), k); };
        to(b.armR, -1.25, 0.75); to(b.foreR, -0.55, 0); to(b.armL, -2.3, 0.8); to(b.foreL, -0.5, 0); b.spine.rotation.x -= 0.2 * k;
      }
    }
  };

  /* ================= in the air ================= */
  const F = CS.Fx.prototype, { nades, model } = F;
  F.model = function (kind) {
    if (this.models[kind] || !/^(paint[01]|ball|boulder)$/.test(kind)) return model.call(this, kind);
    const k = new CS.Sculpt();
    if (kind === 'ball') CS.makeSnowball(k, 0.085); else if (kind === 'boulder') CS.makeRock(k); else CS.makePaintball(k, kind === 'paint0' ? '#1f6fff' : '#ff3524');
    return (this.models[kind] = k.geometry());
  };
  F.nades = function (list) {
    if (!list.some((n) => CS.TOSS[n.kind])) { nades.call(this, list); return; }
    nades.call(this, list.filter((n) => !CS.TOSS[n.kind]));
    for (const n of list) {
      if (!CS.TOSS[n.kind]) continue;
      const m = this.thing(n, n.kind === 'snow' ? 'ball' : n.kind === 'rock' ? 'boulder' : 'paint' + (n.side === this.ours || n.side === undefined ? 0 : 1));
      m.position.set(n.x, n.y, n.z); m.rotation.set(n.spin, n.spin * 0.6, 0); m.scale.setScalar(n.kind === 'rock' ? 0.86 : n.kind === 'snow' ? 1.25 : 2);
      if (n.kind === 'snow' && random() < 0.7 * this.many) this.puff(n.x, n.y, n.z, [0, 0, 0], 1, [0.9, 0.95, 1], 0.09, 0.45, 0.1);
      if (n.kind === 'rock' && random() < 0.7) this.puff(n.x, n.y, n.z, [0, 0, 0], 1, [0.4, 0.35, 0.3], 0.26, 0.4, 0.2);
      if (n.kind === 'paint' && random() < 0.8) { const c = TINT[n.side === this.ours || n.side === undefined ? 0 : 1]; this.dull.add({ x: n.x, y: n.y, z: n.z, vx: rand(-0.4, 0.4), vy: rand(-0.3, 0.3), vz: rand(-0.4, 0.4), life: 0.4, size: rand(0.04, 0.09), r: c[0], g: c[1], b: c[2], a: 1, fall: 7, cell: CS.Fx.CELL.dot, spin: 0 }); }
    }
  };
  const { update } = V;
  V.update = function (dt, me, o) { this.fx.ours = this.game.side; update.call(this, dt, me, o); };
})();
