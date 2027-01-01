/* Camera Shooter - how the newer game modes look: the safe zone of Last one standing, and the crates,
   barrels and bins of Hide and seek, with you as one of them. It adds to the view in view.js.          */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, lerp } = CS, { MAKE } = CS.yard;

  /* ================= more small things ================= */

  Object.assign(MAKE, {
    /* A bin with a lid. */
    bin(k, o) {
      const tin = { color: ['#8b9294', '#5f7a68', '#6d7f93'][(o.look || 0) % 3], rough: 0.45, metal: 0.7, wear: 0.45 };
      k.loft([[0, 0.25, 0.25], [0.03, 0.262, 0.262], [0.8, 0.312, 0.312], [0.83, 0.325, 0.325]], { seg: 20, ...tin });
      for (const y of [0.2, 0.42, 0.64]) k.loft([[y - 0.02, 0.262 + y * 0.06, 0.262 + y * 0.06], [y, 0.278 + y * 0.06, 0.278 + y * 0.06], [y + 0.02, 0.262 + y * 0.06, 0.262 + y * 0.06]], { seg: 20, ...tin });
      k.loft([[0.82, 0.335, 0.335], [0.85, 0.34, 0.34], [0.9, 0.27, 0.27], [0.93, 0.12, 0.12], [0.935, 0.02, 0.02]], { seg: 20, ...tin, dim: 1.12 });
      k.tube([[-0.09, 0.92, 0], [-0.07, 0.985, 0], [0.07, 0.985, 0], [0.09, 0.92, 0]], 0.014, { seg: 6, ...tin });
      for (const s of [1, -1]) k.tube([[s * 0.3, 0.6, -0.08], [s * 0.36, 0.62, -0.06], [s * 0.36, 0.62, 0.06], [s * 0.3, 0.6, 0.08]], 0.012, { seg: 6, ...tin });
    },
    /* A cardboard box with tape over the top. */
    box(k, o, r) {
      const card = { color: ['#a87b4c', '#b58a5b', '#9a6f45'][(o.look || 0) % 3], rough: 0.95 };
      k.box(0.86, 0.66, 0.66, { at: [0, 0.33, 0], bevel: 0.012, ...card });
      for (const s of [1, -1]) k.box(0.84, 0.012, 0.32, { at: [0, 0.664, s * 0.166], rot: [s * -0.02, 0, 0], bevel: 0.003, ...card, dim: 0.92 + r() * 0.12 });
      k.box(0.862, 0.006, 0.085, { at: [0, 0.673, 0], color: '#c9b184', rough: 0.35, bevel: 0.002 });
      for (const s of [1, -1]) { k.box(0.005, 0.2, 0.085, { at: [s * 0.432, 0.57, 0], color: '#c9b184', rough: 0.35, bevel: 0.002 }); k.box(0.2, 0.05, 0.004, { at: [0, 0.5, s * 0.332], color: '#3a2a1b', rough: 1, bevel: 0.002 }); }
      k.box(0.24, 0.17, 0.004, { at: [0.22, 0.3, 0.332], color: '#ded9cc', rough: 0.8, bevel: 0.002 });
      for (let i = 0; i < 4; i++) k.box(0.17 - i * 0.02, 0.012, 0.005, { at: [0.21, 0.35 - i * 0.03, 0.334], color: '#4a4a48', rough: 1, bevel: 0.001 });
      for (const s of [-1, 1]) k.box(0.02, 0.13, 0.004, { at: [-0.24 + s * 0.045, 0.3, 0.332], color: '#7a2f1f', rough: 1, bevel: 0.002 });
    },
    /* A wooden keg with iron hoops. */
    keg(k, o, r) {
      const wood = ['#7a5632', '#6b4a2b', '#86603a'][(o.look || 0) % 3], bulge = (y) => 0.275 + 0.085 * Math.sin((y / 0.94) * Math.PI);
      const rings = [0, 0.1, 0.24, 0.47, 0.7, 0.84, 0.94];
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, dim = 0.82 + r() * 0.34; k.place({ rot: [0, a, 0] }, () => { for (let j = 0; j < rings.length - 1; j++) { const y0 = rings[j], y1 = rings[j + 1], r0 = bulge(y0), r1 = bulge(y1), h = y1 - y0, w = (r0 + r1) * Math.tan(Math.PI / 14) * 0.985; k.box(w, h + 0.004, 0.03, { at: [0, (y0 + y1) / 2, (r0 + r1) / 2 - 0.012], rot: [Math.atan2(r1 - r0, h), 0, 0], bevel: 0.004, color: wood, rough: 0.85, dim }); } }); }
      for (const y of [0.09, 0.27, 0.67, 0.85]) { const q = bulge(y) + 0.012; k.loft([[y - 0.028, q - 0.004, q - 0.004], [y, q + 0.004, q + 0.004], [y + 0.028, q - 0.004, q - 0.004]], { seg: 28, open: true, color: '#4a4744', rough: 0.5, metal: 0.8, wear: 0.4 }); }
      k.can(0.265, 0.265, 0.02, { at: [0, 0.915, 0], seg: 20, color: wood, rough: 0.9, dim: 0.75 });
      for (let i = -2; i <= 2; i++) k.box(0.085, 0.008, 2 * Math.sqrt(Math.max(0.001, 0.0676 - (i * 0.095) ** 2)), { at: [i * 0.095, 0.927, 0], bevel: 0.002, color: wood, rough: 0.9, dim: 0.85 + (i & 1) * 0.15 });
    },
    /* A plant in a pot. */
    pot(k, o, r) {
      const clay = { color: ['#a5562f', '#8c8f8d', '#4d6b78'][(o.look || 0) % 3], rough: 0.85 };
      k.loft([[0, 0.19, 0.19], [0.03, 0.2, 0.2], [0.36, 0.27, 0.27], [0.365, 0.3, 0.3], [0.44, 0.305, 0.305], [0.445, 0.26, 0.26], [0.4, 0.25, 0.25]], { seg: 20, ...clay });
      k.can(0.25, 0.25, 0.02, { at: [0, 0.4, 0], seg: 16, color: '#2a1d13', rough: 1 });
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4, out = 0.1 + (i % 5) * 0.045, up = 0.5 - (i % 5) * 0.055 + r() * 0.06, s = Math.sin(a), c = Math.cos(a), w = 0.05 + r() * 0.025, green = ['#3f6b2c', '#56823a', '#2f5a28'][i % 3];
        const P = (u) => [s * (0.03 + out * 1.75 * u), 0.4 + up * (1.55 * u - 0.6 * u * u) + 0.02, c * (0.03 + out * 1.75 * u)], p = [], t = [];
        for (let j = 0; j <= 5; j++) { const u = j / 5, q = P(u), e = w * Math.sin(Math.min(1, u * 0.95 + 0.06) * Math.PI); p.push(q[0] - c * e, q[1], q[2] + s * e, q[0], q[1] - e * 0.35, q[2], q[0] + c * e, q[1], q[2] - s * e); }
        for (let j = 0; j < 5; j++) { const b = j * 3; for (const x of [0, 1]) t.push(b + x, b + x + 1, b + x + 4, b + x, b + x + 4, b + x + 3, b + x, b + x + 4, b + x + 1, b + x, b + x + 3, b + x + 4); }
        k.raw(p, null, t, { color: green, rough: 0.7, dim: 0.85 + r() * 0.3 });
      }
    },
    /* Something the fire brigade needs. */
    hydrant(k, o) {
      const red = { color: ['#b3281c', '#c98a1d', '#2f63a3'][(o.look || 0) % 3], rough: 0.45, metal: 0.3, wear: 0.4 }, iron = { color: '#c9c4b4', rough: 0.4, metal: 0.6, wear: 0.4 };
      k.loft([[0, 0.2, 0.2], [0.05, 0.2, 0.2], [0.055, 0.135, 0.135], [0.6, 0.128, 0.128], [0.605, 0.165, 0.165], [0.66, 0.165, 0.165], [0.665, 0.14, 0.14], [0.76, 0.1, 0.1], [0.81, 0.045, 0.045], [0.815, 0.04, 0.04], [0.87, 0.036, 0.036], [0.875, 0.01, 0.01]], { seg: 18, ...red });
      for (const s of [1, -1]) { k.can(0.062, 0.062, 0.1, { at: [s * 0.16, 0.45, 0], rot: [0, 0, Math.PI / 2], seg: 12, ...red }); k.can(0.05, 0.045, 0.035, { at: [s * 0.215, 0.45, 0], rot: [0, 0, Math.PI / 2], seg: 6, ...iron }); }
      k.can(0.085, 0.085, 0.09, { at: [0, 0.42, 0.155], rot: [Math.PI / 2, 0, 0], seg: 14, ...red }); k.can(0.07, 0.065, 0.035, { at: [0, 0.42, 0.21], rot: [Math.PI / 2, 0, 0], seg: 6, ...iron });
      for (let i = 0; i < 6; i++) k.can(0.018, 0.018, 0.03, { at: [Math.sin(i * 1.047) * 0.165, 0.065, Math.cos(i * 1.047) * 0.165], seg: 6, ...iron });
    },
  });

  /* Built once each, for as long as the page is open. */
  const shape = {}, shapeOf = (kind, look = 0) => { const key = kind + look; if (!shape[key]) { const k = new CS.Sculpt(); CS.addProp(k, { kind, x: 0, z: 0, y: 0, look }); shape[key] = k.geometry(); } return shape[key]; };
  CS.thingShape = shapeOf;

  /* ================= the wall of the zone ================= */

  function zoneWall() {
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false,
      uniforms: { time: { value: 0 }, wide: { value: 1 }, hot: { value: 0 }, high: { value: 9 } },
      vertexShader: 'varying vec3 at; varying float far; void main() { at = position; vec4 p = modelViewMatrix * vec4(position, 1.0); far = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec3 at; varying float far; uniform float time, wide, hot, high;
        void main() {
          float a = atan(at.x, at.z) * wide, y = at.y * high;
          vec2 q = vec2(a * 0.9, y * 0.9 - time * 0.5);
          float net = max(smoothstep(0.94, 1.0, abs(sin(q.x * 1.5708 + q.y * 1.5708))), smoothstep(0.94, 1.0, abs(sin(q.x * 1.5708 - q.y * 1.5708))));
          float wave = 0.5 + 0.5 * sin(y * 1.6 - time * 3.0 + sin(a * 0.7) * 1.4), up = 1.0 - smoothstep(0.0, 1.0, at.y);
          float k = (0.07 + 0.3 * net * up + 0.06 * wave) * up + 0.8 * exp(-y * 5.0);
          vec3 c = mix(vec3(0.12, 0.42, 1.0), vec3(0.55, 0.3, 1.0), wave * 0.5) * (1.0 + hot * 0.7);
          gl_FragColor = vec4(c * k * smoothstep(0.3, 2.0, far), 1.0);
        }`,
    });
    const wall = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), mat);
    wall.frustumCulled = false; wall.renderOrder = 6;
    /* Where it will be next: a thin line on the ground. */
    const line = new T.Mesh(new T.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
    line.position.y = 0.06; line.renderOrder = 5;
    return { wall, line };
  }

  Object.assign(CS.View.prototype, {
    /* The body of somebody who looks like a crate. key: one for each of them. */
    showThing(key, p, y = 0) {
      let q = this.extras.get(key);
      const kind = CS.HIDES[p.thing];
      if (!q || q.kind !== kind) {
        if (q) this.scene.remove(q.mesh);
        const mesh = new T.Mesh(shapeOf(kind), this.world.stuff);
        mesh.castShadow = mesh.receiveShadow = true;
        this.scene.add(mesh);
        q = { kind, mesh, pop: this.t };
        this.extras.set(key, q);
      }
      q.used = this.t;
      const since = this.t - q.pop, s = since < 0.22 ? 1 + 0.25 * Math.sin((since / 0.22) * Math.PI) : 1, hit = clamp(1 - (this.t - (p.seenHurt === undefined ? -9 : p.seenHurt)) * 5, 0, 1);
      q.mesh.position.set(p.x, y || 0, p.z);
      q.mesh.rotation.set(Math.sin(this.t * 60) * 0.06 * hit, p.rot || 0, Math.cos(this.t * 53) * 0.06 * hit);
      q.mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      q.mesh.visible = true;
      return q.mesh;
    },
    clearThings() { for (const [, q] of this.extras) this.scene.remove(q.mesh); this.extras.clear(); this.staged = null; if (this.zoneArt) { this.scene.remove(this.zoneArt.wall, this.zoneArt.line); this.zoneArt = null; } this.thingK = 0; },
    /* Everything that these modes put on the map. */
    stageThings(dt) {
      const { game } = this;
      if (this.staged !== game) {
        this.clearThings();
        this.staged = game;
        (game.things || []).forEach((p, n) => {
          const mesh = new T.Mesh(shapeOf(p.kind, p.look), this.world.stuff);
          mesh.castShadow = mesh.receiveShadow = true;
          mesh.position.set(p.x, 0, p.z); mesh.rotation.y = p.rot;
          this.scene.add(mesh);
          this.extras.set('spot' + n, { kind: p.kind, mesh, stays: true });
        });
      }
      for (const [key, q] of this.extras) if (!q.stays && q.used !== this.t) { this.scene.remove(q.mesh); this.extras.delete(key); }
      if (game.zone) this.stageZone(dt);
    },
    stageZone() {
      const { game } = this, art = this.zoneArt || (this.zoneArt = zoneWall()), z = game.zoneNow(), { x, z: y } = game.zone;
      if (!art.wall.parent) this.scene.add(art.wall, art.line);
      const on = game.phase !== 'over' || z.r > 0.2;
      art.wall.visible = on && z.r > 0.15;
      /* In the house it goes round the room, and the room is not that high. */
      const high = this.fold ? 3 : 9; art.wall.material.uniforms.high.value = high;
      art.wall.position.set(x, 0, y); art.wall.scale.set(Math.max(0.01, z.r), high, Math.max(0.01, z.r));
      art.wall.material.uniforms.time.value = this.t; art.wall.material.uniforms.wide.value = Math.max(1, z.r); art.wall.material.uniforms.hot.value = z.closing ? 1 : 0;
      art.line.visible = on && z.to > 0.3 && game.phase === 'fight';
      art.line.position.set(x, 0.06, y); art.line.scale.set(Math.max(0.01, z.to), 1, Math.max(0.01, z.to));
      art.line.material.opacity = 0.35 + 0.2 * Math.sin(this.t * 4);
    },
    /* You are a crate: you see yourself from behind. */
    thingMe(dt) {
      const { me, camera, game } = this, on = me.alive && me.thing && game.mySeat;
      this.thingK = clamp((this.thingK || 0) + (on ? dt / 0.35 : -dt / 0.3), 0, 1);
      if (!this.thingK) return;
      const c = Math.cos(me.pitch), d = [Math.sin(me.yaw) * c, -Math.sin(me.pitch), Math.cos(me.yaw) * c], from = [me.x, me.y + 1.3, me.z], half = game.half && !game.fold ? game.half + 0.4 : 99;
      const wall = game.roomFor(from, d, 3.3);
      let far = wall ? Math.max(0.5, wall.t - 0.22) : 3.05;
      for (const i of [0, 2]) { const to = from[i] + d[i] * far; if (Math.abs(to) > half && Math.abs(d[i]) > 1e-3) far = Math.max(0.5, Math.min(far, (Math.sign(d[i]) * half - from[i]) / d[i])); }
      this.thingFar = far < (this.thingFar || 0) ? far : lerp(this.thingFar || far, far, 1 - Math.exp(-6 * dt));
      const q = this.thingK * this.thingK * (3 - 2 * this.thingK), k = this.thingFar;
      this.eye.lerp(this.w.set(from[0] + d[0] * k, Math.max(0.25, from[1] + d[1] * k), from[2] + d[2] * k), q);
      camera.position.copy(this.eye);
      if (on) { const mesh = this.showThing('me', { thing: game.mySeat.thing, x: me.x, z: me.z, rot: me.rot, seenHurt: me.sting }, me.y); mesh.visible = k > 0.85; }
    },
    /* It was one of them! */
    unmask(f, b) {
      b.root.visible = true;
      b.root.position.set(f.x, f.up || 0, f.z); b.root.rotation.y = f.yaw;
      this.fx.puff(f.x, (f.up || 0) + 0.7, f.z, [0, 0.5, 0], 9, [0.55, 0.5, 0.42], 0.5, 0.6);
      this.fx.spark(f.x, (f.up || 0) + 0.8, f.z, [0, 1, 0], 14, [2.6, 2, 0.8], 4);
      this.sound.play('poof', { x: f.x, z: f.z, vol: 1 });
    },
    on_swapped({ who, mine }) {
      if (!who || !this.fx) return;
      this.fx.puff(who.x, (mine ? who.y : who.up || 0) + 0.4, who.z, [0, 0.5, 0], 4, [0.5, 0.48, 0.44], 0.3, 0.35);
    },
    /* A whistle, and a few sparks above whoever it was. */
    on_pipe({ x, y, z, mine }) { this.sound.play('pipe', mine ? { vol: 0.6 } : { x, z, vol: 1.3, far: 45, vary: 0.08 }); this.fx.spark(x, y + 1.5, z, [0, 1, 0], 6, [2.2, 1.9, 0.7], 2); },
  });
  const turned = CS.View.prototype.on_turned, ouch = CS.View.prototype.on_ouch;
  CS.View.prototype.on_turned = function (d) {
    if (this.game.kind !== 'hide') { turned.call(this, d); return; }
    const f = d.mine ? this.me : d.seat.f;
    if (f && !d.first) this.fx.puff(f.x, 1, f.z, [0, 0.4, 0], 6, [0.5, 0.46, 0.4], 0.5, 0.6);
  };
  CS.View.prototype.on_ouch = function (d) { if (this.me) this.me.sting = this.t; ouch.call(this, d); };
})();
