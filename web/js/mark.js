/* Camera Shooter - gun mastery, new in version 3.5: the more enemies you beat with a weapon, the cooler it looks. How many it takes
   is in progress.js. Here is what the levels look like: engraved lines in bronze, silver and gold, then lines that glow, and for a
   legend a black weapon with flowing light and sparks. It works on every weapon by itself, because the metal is what gets engraved. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS;

  /* Goes into the paint of a surface, see CS.surface in shapes.js. uMark is the level. */
  CS.MARKED = `
          if (uMark > 0.5 && (vSurf.y > 0.3 || vSurf.w > 1.5)) {
            vec3 face = abs(vRestN);
            vec2 q = (face.x > max(face.y, face.z) ? vRest.zy : face.y > face.z ? vRest.zx : vRest.xy) * 21.0 + vec2(0.31, 0.5), c = floor(q), f = fract(q) - 0.5;
            float turn = mod(c.x + c.y, 2.0) * 2.0 - 1.0, r = length(f), a = atan(f.y, f.x) * turn, soft = min(0.2, max(length(dFdx(q)), length(dFdy(q))));
            /* A curl in every square, a ring around it and a dot where four of them meet. */
            float curl = abs(fract(a / 6.2832 + r * 2.2) - 0.5) / 2.2, wide = 0.026 + 0.05 * (0.45 - r), line = (1.0 - smoothstep(wide - soft * 0.3, wide + soft * 0.7, curl)) * (1.0 - smoothstep(0.4, 0.43 + soft, r)), dots = 1.0 - smoothstep(0.085 - soft * 0.3, 0.085 + soft * 0.7, length(abs(f) - 0.5)), ring = 1.0 - smoothstep(0.012, 0.014 + soft * 0.7, abs(r - 0.455));
            float on = max(line, max(dots, uMark > 1.5 ? ring : 0.0));
            /* Bronze only takes every other square. From far away it is a sheen, not a flicker. */
            if (uMark < 1.5) on *= step(0.0, turn);
            on = mix(on, 0.4, smoothstep(0.12, 0.2, soft));
            vec3 tone = uMark < 1.5 ? vec3(0.5, 0.19, 0.055) : uMark < 2.5 ? vec3(0.5, 0.56, 0.64) : uMark < 3.5 ? vec3(0.86, 0.43, 0.045) : vec3(1.0, 0.3, 0.02);
            float wave = pow(0.5 + 0.5 * sin(uTime * 2.6 + vRest.z * 13.0 + vRest.y * 9.0), 3.0), lamp = uMark < 3.5 ? 0.04 : uMark < 4.5 ? 0.35 + 1.1 * wave : 0.45 + 1.0 * wave;
            if (uMark > 2.5 && vSurf.w < 1.5) { diffuseColor.rgb *= uMark > 4.5 ? vec3(0.2, 0.16, 0.42) : uMark > 3.5 ? vec3(0.3, 0.24, 0.22) : vec3(0.42, 0.38, 0.35); surfRough = 0.3; }
            if (uMark > 4.5) { float h = fract(vRest.z * 0.8 + vRest.y * 0.6 + uTime * 0.13) * 3.0; tone = mix(mix(vec3(0.0, 0.55, 1.0), vec3(0.45, 0.05, 1.0), clamp(h, 0.0, 1.0)), mix(vec3(1.0, 0.05, 0.45), vec3(0.0, 0.55, 1.0), clamp(h - 2.0, 0.0, 1.0)), clamp(h - 1.0, 0.0, 1.0)); }
            diffuseColor.rgb = mix(diffuseColor.rgb, tone * mix(0.8, 1.15, dt.r) * (uMark > 3.5 ? 0.3 : 1.0), on);
            surfRough = mix(surfRough, 0.26, on); surfMetal = mix(surfMetal, uMark > 3.5 ? 0.0 : 0.55, on);
            surfLight += tone * on * lamp;
            /* A new level: light runs along it once. */
            surfLight += tone * step(0.0001, uSweep) * (1.0 - smoothstep(0.0, 0.08, abs(vRest.z + 0.75 - uSweep * 1.3))) * 1.6;
          }`;

  /* ================= in your hands ================= */
  const A = CS.Arms.prototype, { update } = A;
  Object.assign(A, {
    /* Sparks around a legend. */
    dust(dt, on) {
      if (!this.motes) {
        if (!on) return;
        const g = new T.BufferGeometry(), n = 16;
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
        const dot = CS.drawTexture(32, 32, (c) => { const q = c.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,0.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 32, 32); });
        const m = new T.Points(g, new T.PointsMaterial({ size: 0.013, map: dot, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
        m.frustumCulled = false; this.root.add(m);
        this.motes = { m, dot, list: Array.from({ length: n }, (_, i) => ({ t: 9, long: 1, i })), wait: 0 };
      }
      const { m, list } = this.motes, g = this.now, p = m.geometry.attributes.position, c = m.geometry.attributes.color;
      this.motes.wait -= dt;
      let any = false;
      for (const q of list) {
        q.t += dt;
        if (q.t > q.long && on && this.motes.wait <= 0) {
          this.motes.wait = 0.07; q.t = 0; q.long = 0.7 + Math.random() * 0.7;
          const nose = g.spec.muzzle || [0, 0.34, -0.03], k = Math.random(), v = new T.Vector3(nose[0] * k + (Math.random() - 0.5) * 0.05, (g.spec.muzzle ? 0.03 : 0.05) + (nose[1] - 0.03) * k + (Math.random() - 0.3) * 0.05, nose[2] * k).applyMatrix4(g.root.matrix);
          q.at = v.toArray(); q.v = [(Math.random() - 0.5) * 0.05, 0.03 + Math.random() * 0.06, (Math.random() - 0.5) * 0.04]; q.hue = Math.random();
        }
        const live = q.t < q.long ? Math.sin((q.t / q.long) * Math.PI) : 0;
        if (live) any = true;
        if (q.at) p.setXYZ(q.i, q.at[0] + q.v[0] * q.t, q.at[1] + q.v[1] * q.t, q.at[2] + q.v[2] * q.t);
        c.setXYZ(q.i, (q.hue < 0.5 ? 0.25 : 1) * live, (q.hue < 0.5 ? 0.85 : 0.4) * live, 1 * live);
      }
      p.needsUpdate = c.needsUpdate = true;
      m.visible = any;
    },
    /* A new level: light runs along the weapon. */
    gleam() { this.sweep = 0.0001; },
    update(s) {
      update.call(this, s);
      const level = (this.marks || {})[this.now.id] || 0;
      if (this.sweep) this.sweep = this.sweep >= 1 ? 0 : Math.min(1, this.sweep + s.dt / 0.9);
      for (const m of [this.stuff, this.keen]) { const { own } = m.userData; own.uMark.value = level; own.uSweep.value = this.sweep || 0; }
      this.dust(s.dt, level > 4 && this.now.root.visible);
    },
  });

  /* ================= in the game ================= */
  /* A small row of stars for the lists: as many as you have. */
  CS.markColour = (n) => ['', '#c9793a', '#cfd6dd', '#ffc23c', '#ff9a2a', '#8f7bff'][n] || '';

  (CS.ADDONS = CS.ADDONS || []).push({
    /* How well you know each weapon, for your hands, for your friends and for the lists. */
    knowAll() { this.marks = CS.marksOf(this.set); if (this.view) this.view.arms.marks = this.marks; return this.marks; },
    /* Called for every enemy you beat: is it a new level? */
    mastered(id) {
      const m = CS.masterOf(this.set, id), was = (this.marks || this.knowAll())[id] || 0;
      if (!m || m.level <= was) return;
      this.knowAll();
      if (this.training) return;
      const { name } = CS.WEAPONS[id], last = m.level === CS.MASTERY.length - 1;
      this.hud.banner(`${name}: ${m.name}`, last ? 'Nobody knows it better than you' : m.level > 3 ? 'Now it glows' : 'Your weapon has a new look', 2.6);
      this.sound.play('award', { vol: 0.9, rate: 0.9 + m.level * 0.05 });
      this.buzz([30, 40, 60]);
      this.view.arms.gleam();
    },
    /* The pictures of your weapons show it as well. They are made again when a level is new. */
    markPics() {
      const now = this.knowAll(), had = this.pics.marked || {}, ids = CS.WEAPON_IDS.filter((id) => this.pics[id] && (now[id] || 0) !== (had[id] || 0));
      if (!ids.length) return;
      Object.assign(this.pics, CS.takePictures(this.renderer, ids, '', {}, '', now));
      this.pics.marked = { ...now };
      this.fit();
    },
  });
})();
