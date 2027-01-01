/* Camera Shooter - how the house with its walls and ceiling looks: what fold.js knows, for the graphics chip.
   Everything is still built and lit flat. Only at the very end, when the chip works out where a corner of a shape is on the
   screen, the strip is folded into a room around whoever looks. People and things keep their shape while they go round a corner. */
(function () {
  const CS = window.CS, T = window.THREE, F = CS.FOLD, { frame, seen, back, into } = CS.fold, { max, abs } = Math;

  /* ================= for the graphics chip ================= */
  /* How each thing is folded: not at all, by itself, already in the room, every corner on its own, or as one piece around a spot. */
  const OFF = 0, AUTO = 1, ROOM = 2, EACH = 3, FIRST = 4, MANY = 120, STEP = 256;
  const f1 = (v) => v.toFixed(5);
  const CODE = `
layout(std140) uniform CsBend { mat4 cbView; mat4 cbBack; vec4 cbLens; vec4 cbEye; vec4 cbWay; };
vec4 csFrame(float at) {
  float s = at < 0.0 ? -1.0 : 1.0, u = abs(at); vec4 f;
  if (u <= ${f1(F.floor)}) f = vec4(u, 0.0, 1.0, 0.0);
  else if (u < ${f1(F.foot)}) { float a = (u - ${f1(F.floor)}) / ${f1(F.round)}; f = vec4(${f1(F.floor)} + ${f1(F.round)} * sin(a), ${f1(F.round)} - ${f1(F.round)} * cos(a), cos(a), sin(a)); }
  else if (u <= ${f1(F.head)}) f = vec4(${f1(F.side)}, ${f1(F.round)} + u - ${f1(F.foot)}, 0.0, 1.0);
  else if (u < ${f1(F.top)}) { float a = (u - ${f1(F.head)}) / ${f1(F.round)}; f = vec4(${f1(F.floor)} + ${f1(F.round)} * cos(a), ${f1(F.high - F.round)} + ${f1(F.round)} * sin(a), -sin(a), cos(a)); }
  else f = vec4(${f1(F.seam)} - u, ${f1(F.high)}, -1.0, 0.0);
  return vec4(f.x * s, f.y, f.z, f.w * s);
}
vec3 csFold(vec3 p, float px) {
  if (cbWay.x < 0.5) return p;
  vec2 q = p.xy;
  if (cbWay.x < 1.5 || cbWay.x > 2.5) { vec4 f = csFrame(px); q = f.xy + f.zw * (p.x - px) + vec2(-f.w, f.z) * p.y; }
  q -= cbEye.xy;
  return vec3(cbWay.z + dot(q, cbEye.zw), dot(q, vec2(-cbEye.w, cbEye.z)), p.z);
}
vec4 csAt(vec3 p, float px) { return viewMatrix * vec4(csFold(p, px), 1.0); }
`, PIVOT = `
float csPivot(vec3 p) {
  if (cbWay.x > 3.5) return cbWay.y;
  if (cbWay.x > 2.5) return p.x;
#ifdef USE_INSTANCING
  return (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).x;
#else
  vec3 o = modelMatrix[3].xyz; return abs(o.x) + abs(o.z) < 0.0001 ? p.x : o.x;
#endif
}
`, LAST = `
void main() {
  csMain();
  if (cbWay.x < 0.5) return;
  vec4 c = gl_Position;
  vec3 v = vec3(c.x / cbLens.x, c.y / cbLens.y, -c.w), w = (cbBack * vec4(v, 1.0)).xyz;
  vec3 n = (cbView * vec4(csFold(w, csPivot(w)), 1.0)).xyz;
  gl_Position = vec4(n.x * cbLens.x, n.y * cbLens.y, n.z * cbLens.z + cbLens.w + (c.z - (v.z * cbLens.z + cbLens.w)), -n.z);
  /* DOTS */
}`;
  /* Changes the program of everything that is drawn in the house. */
  const bend = (src) => {
    if (!src.includes('#define CS_BEND') || /SHADER_TYPE Mesh(Depth|Distance)Material/.test(src) || !/projectionMatrix \*/.test(src) || !/gl_Position/.test(src)) return src;
    let n = 0;
    /* Pictures that always look at you: first the spot is folded, and then the picture is put there. */
    let s = src.replace(/viewMatrix \* vec4\(aPos\.xyz( [-+] aLong\.xyz \* 0\.5)?, 1\.0\)/g, (m, more = '') => { n++; return `csAt(aPos.xyz${more}, aPos.x)`; })
      .replace(/viewMatrix \* vec4\((p|q|at\.xyz), 1\.0\)/g, (m, p) => { n++; return `csAt(${p}, ${p === 'at.xyz' ? 'at.x' : p + '.x'})`; })
      .replace(/modelViewMatrix \* vec4\(aPos\.xyz, 1\.0\)/g, () => { n++; return 'csAt((modelMatrix * vec4(aPos.xyz, 1.0)).xyz, csPivot((modelMatrix * vec4(aPos.xyz, 1.0)).xyz))'; })
      .replace(/modelViewMatrix\[ 3 \]/g, () => { n++; return 'csAt(modelMatrix[3].xyz, csPivot(modelMatrix[3].xyz))'; });
    const at = s.search(/void main\s*\(\s*(void)?\s*\)/);
    if (at < 0) return src;
    /* What the code above needs has to stand in front of everything that uses it. */
    const head = s.slice(0, at), body = s.slice(at), first = head.search(/\n(vec[234]|float|mat[234]) \w+\s*\(/), cut = first > 0 && /csAt|csPivot/.test(head.slice(first)) ? first : at;
    s = s.slice(0, cut) + CODE + PIVOT + s.slice(cut);
    if (n) return s;
    s = s.slice(0, cut) + CODE + PIVOT + head.slice(cut) + body.replace(/void main\s*\(\s*(void)?\s*\)/, 'void csMain()');
    return s + LAST.replace('/* DOTS */', /gl_PointSize/.test(src) ? 'gl_PointSize *= c.w / max(0.01, -n.z);' : '');
  };
  CS.bendCode = bend;

  /* A flat sheet over the whole floor: cut finely enough to go round the corners in the house, and one big square elsewhere. */
  CS.floorSheet = (map, wide) => {
    if (!CS.folded(map)) return new T.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2);
    const g = new T.PlaneGeometry(F.seam * 2, F.end * 2, 300, 1).rotateX(-Math.PI / 2); return g;
  };

  const chips = new WeakMap();
  /* One set of numbers for each way of folding, all in one block of memory. */
  class Chip {
    constructor(renderer) {
      const gl = (this.gl = renderer.getContext()), was = gl.shaderSource;
      gl.shaderSource = function (shader, src) { return was.call(gl, shader, bend(src)); };
      this.data = new Float32Array((MANY * STEP) / 4);
      this.block = gl.createBuffer();
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.block); gl.bufferData(gl.UNIFORM_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.UNIFORM_BUFFER, null);
      this.use(OFF);
    }
    use(n) { this.now = n; this.gl.bindBufferRange(this.gl.UNIFORM_BUFFER, 0, this.block, n * STEP, STEP); }
    /* eye: where on the strip whoever looks stands. spots: what is folded as one piece, and around where. */
    fill(camera, eye, spots) {
      const { data, gl } = this, e = camera.projectionMatrix.elements, f = frame(eye), n = FIRST + spots.length;
      for (let i = 0; i < n; i++) {
        const o = (i * STEP) / 4;
        data.set(camera.matrixWorldInverse.elements, o); data.set(camera.matrixWorld.elements, o + 16);
        data[o + 32] = e[0]; data[o + 33] = e[5]; data[o + 34] = e[10]; data[o + 35] = e[14];
        data[o + 36] = f.x; data[o + 37] = f.y; data[o + 38] = f.tx; data[o + 39] = f.ty;
        data[o + 40] = i < FIRST ? i : FIRST; data[o + 41] = i < FIRST ? 0 : spots[i - FIRST]; data[o + 42] = eye; data[o + 43] = 0;
      }
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.block); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data, 0, (n * STEP) / 4); gl.bindBuffer(gl.UNIFORM_BUFFER, null);
    }
  }

  /* ================= what is where ================= */
  let now = null;
  const ball = new T.Sphere(), spot = new T.Vector3();
  const before = function (...a) { const c = this.userData.cbChip; if (c && now) c.use(this.userData.cbSlot); if (this.userData.cbWas) this.userData.cbWas.apply(this, a); };
  const after = function (...a) { const c = this.userData.cbChip; if (c && now) c.use(AUTO); if (this.userData.cbThen) this.userData.cbThen.apply(this, a); };
  /* Goes through everything that will be drawn: which materials need the new program, and what belongs together. */
  function look(scene, chip, touched) {
    const spots = [], set = (o, n) => {
      const d = o.userData;
      if (n === AUTO && !d.cbChip) return;
      if (!d.cbChip) { d.cbChip = chip; if (o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) d.cbWas = o.onBeforeRender; if (o.onAfterRender !== T.Object3D.prototype.onAfterRender) d.cbThen = o.onAfterRender; o.onBeforeRender = before; o.onAfterRender = after; }
      d.cbSlot = n;
    };
    const one = (o, n) => {
      if (!o.visible) return;
      if (o.isLight) { if (o.shadow && o.shadow.getFrustum) o.shadow.getFrustum().cbFlat = true; } else if (o.material) {
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!touched.has(m)) { touched.add(m); (m.defines = m.defines || {}).CS_BEND = 1; m.needsUpdate = true; }
        set(o, n);
      }
      for (const c of o.children) one(c, n);
    };
    const top = (o) => {
      const way = o.userData.fold, { x, z } = o.position;
      if (way) { one(o, way === 'room' ? ROOM : way === 'each' ? EACH : add(way.at)); return; }
      if (abs(x) + abs(z) < 1e-4) { if (!o.visible) return; if (o.material || o.isLight) { const kids = o.children; o.children = []; one(o, AUTO); o.children = kids; } for (const c of o.children) top(c); return; }
      one(o, o.children.length || o.isSprite ? add(x) : AUTO);
    };
    const add = (x) => { if (spots.length >= MANY - FIRST) return AUTO; spots.push(x); return FIRST + spots.length - 1; };
    for (const c of scene.children) top(c);
    return spots;
  }

  /* Is it anywhere in the picture? Worked out flat and folded afterwards. Folding never makes anything wider. */
  const wasObject = T.Frustum.prototype.intersectsObject, wasSprite = T.Frustum.prototype.intersectsSprite;
  const inView = (f, o) => {
    const d = o.userData, n = d.cbChip ? d.cbSlot : AUTO, { x, z } = spot.setFromMatrixPosition(o.matrixWorld), mid = ball.center;
    if (n === ROOM) { const q = frame(now.eye), a = mid.x - q.x, b = mid.y - q.y; mid.x = now.eye + a * q.tx + b * q.ty; mid.y = b * q.tx - a * q.ty; } else {
      const px = n >= FIRST ? now.spots[n - FIRST] : n === EACH || abs(x) + abs(z) < 1e-4 ? mid.x : x, p = frame(px), q = frame(now.eye), X = p.x + p.tx * (mid.x - px) - p.ty * mid.y - q.x, Y = p.y + p.ty * (mid.x - px) + p.tx * mid.y - q.y;
      mid.x = now.eye + X * q.tx + Y * q.ty; mid.y = Y * q.tx - X * q.ty;
    }
    ball.radius = ball.radius * 1.15 + 0.3;
    return f.intersectsSphere(ball);
  };
  T.Frustum.prototype.intersectsObject = function (o) {
    if (!now || this.cbFlat) return wasObject.call(this, o);
    if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); ball.copy(o.boundingSphere); } else { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); ball.copy(g.boundingSphere); }
    ball.applyMatrix4(o.matrixWorld);
    return inView(this, o);
  };
  T.Frustum.prototype.intersectsSprite = function (o) { if (!now || this.cbFlat) return wasSprite.call(this, o); ball.center.setFromMatrixPosition(o.matrixWorld); ball.radius = max(o.scale.x, o.scale.y) * 0.75; return inView(this, o); };

  /* From now on this drawing machine can fold the scene of this view. */
  function teach(renderer) {
    if (chips.has(renderer)) return chips.get(renderer);
    const chip = new Chip(renderer), draw = renderer.render;
    chips.set(renderer, chip);
    renderer.render = function (scene, camera) {
      const view = chip.view;
      if (!view || scene !== view.scene || now) { draw.call(this, scene, camera); return; }
      if (camera.parent === null) camera.updateMatrixWorld();
      const eye = camera === view.camera ? view.standsAt() : camera.position.x, spots = look(scene, chip, chip.touched);
      chip.fill(camera, eye, spots);
      now = { eye, spots };
      chip.use(AUTO);
      try { draw.call(this, scene, camera); } finally { chip.use(OFF); now = null; }
    };
    return chip;
  }

  /* ================= shots and sparks that cross the room ================= */
  /* Particles that are kept in the room itself. px: where on the strip whoever makes them stands. */
  const roomy = (fx, like) => {
    const c = new like.constructor(like.max, like.mesh.material.uniforms.tex.value, like.mesh.renderOrder === 26, fx.scene.fog), { add } = c;
    c.mesh.material = like.mesh.material; c.mesh.userData.fold = 'room'; c.px = 0;
    c.add = function (p) { const f = frame(this.px), x = (p.x || 0) - this.px, y = p.y || 0, q = { ...p, x: f.x + f.tx * x - f.ty * y, y: f.y + f.ty * x + f.tx * y }, vx = p.vx || 0, vy = p.vy || 0; q.vx = f.tx * vx - f.ty * vy; q.vy = f.ty * vx + f.tx * vy; if (p.lx !== undefined) { q.lx = f.tx * p.lx - f.ty * p.ly; q.ly = f.ty * p.lx + f.tx * p.ly; } if (f.tx < 0.5) q.fall = 0; add.call(this, q); };
    fx.group.add(c.mesh);
    return c;
  };
  const Fx = CS.Fx.prototype, { update: fxUpdate, aimAt } = Fx;
  Object.assign(Fx, {
    update(dt, eye) { fxUpdate.call(this, dt, eye); if (this.across) for (const c of this.across) c.update(dt); },
    /* Whatever `draw` shows goes straight through the room. Its numbers are as seen from px. */
    acrossRoom(px, draw) {
      const { lit, dull } = this, two = this.across || (this.across = [roomy(this, lit), roomy(this, dull)]);
      two[0].px = two[1].px = px;
      this.lit = two[0]; this.dull = two[1];
      try { draw(); } finally { this.lit = lit; this.dull = dull; }
    },
    /* The white line of a throw: turned towards you wherever it goes. */
    aimAt(show, small) {
      const view = this.view;
      if (!view || !view.fold || !show || small || !show.path) { aimAt.call(this, show, small); if (this.line && this.line.userData.fold) this.line.userData.fold = null; return; }
      const px = view.standsAt(), flat = show.path;
      aimAt.call(this, { ...show, path: flat.map(([x, y, z]) => { const q = seen(px, x, y); return [q[0], q[1], z]; }) }, small);
      if (this.line) this.line.userData.fold = { at: px };
    },
  });

  /* ================= the view ================= */
  const V = CS.View.prototype, { update, place, on_shot, on_foeshot, shootArrow, arrowStep, follow, stageMe, overShoulder, dispose, render } = V;
  /* Rings on the floor that are wider than one wall: every corner of them goes round the room on its own. */
  const { stageZone, stageFort } = V, ringed = (m) => { if (m && m.userData.fold !== 'each') { m.userData.fold = 'each'; m.frustumCulled = false; } };
  const lineUp = (px, to) => { const q = seen(px, to[0], to[1]); return [q[0], q[1], to[2]]; };
  Object.defineProperty(V, 'fold', { get() { return this.folds === undefined ? (this.folds = CS.folded(this.kind)) : this.folds; } });
  Object.assign(V, {
    /* Where on the strip whoever looks stands: in the picture that is where down is. */
    standsAt() { return this.around === undefined || this.around === null ? this.camera.position.x : this.around; },
    follow(w, dt) { const g = follow.call(this, w, dt); this.around = this.cam2.x; return g; },
    overShoulder(...a) { overShoulder.apply(this, a); if (this.backK > 0) this.around = this.me.x; },
    stageMe(dt) { stageMe.call(this, dt); if (this.self) this.around = this.me.x; },
    update(dt, me, o) {
      this.around = null;
      if (this.fold) { this.fx.view = this; if (me) { const n = me.tipped || 0; if (this.tippedN === undefined || this.tipMe !== me) { this.tippedN = n; this.tipMe = me; } if (n !== this.tippedN) { this.tippedN = n; this.tip = 1; } } this.tip = max(0, (this.tip || 0) - dt / 0.55); }
      update.call(this, dt, me, o);
      if (this.fold && this.tip > 0 && me && me.alive) { const k = this.tip * this.tip * (3 - 2 * this.tip); this.camera.rotation.z += Math.PI * k * (me.x < 0 ? -1 : 1); this.camera.updateMatrixWorld(); }
    },
    render(withArms, vault) {
      if (this.fold) { const chip = teach(this.renderer); if (chip.view !== this) { chip.view = this; chip.touched = chip.touched || new Set(); } this.chip = chip; }
      render.call(this, withArms, vault);
    },
    stageZone(dt) { stageZone.call(this, dt); if (this.fold) { ringed(this.zoneArt.wall); ringed(this.zoneArt.line); } },
    stageFort(dt) { stageFort.call(this, dt); if (this.fold && this.fort) ringed(this.fort.plan.ring); },
    place(x, y, z) { if (!this.fold) return place.call(this, x, y, z); const q = seen(this.standsAt(), x, y); return place.call(this, q[0], q[1], z); },
    /* Your shot: the line goes through the air, and what it does to the wall happens on the wall. */
    on_shot(d) {
      const mine = this.me && d.by === this.me.id;
      if (!this.fold || !mine) { on_shot.call(this, d); return; }
      const px = this.me.x;
      if (d.weapon === 'bow') { on_shot.call(this, d); return; }
      this.fx.acrossRoom(px, () => on_shot.call(this, { ...d, lines: d.lines.map((l) => ({ ...l, hit: true, end: lineUp(px, l.end) })) }));
      d.lines.forEach((l, i) => { if (!l.hit && l.wall) { this.fx.impact(l.end, l.wall); if (i < 2) this.sound.play(l.wall.solid && /bus|car|van|barrel/.test(l.wall.solid.kind) ? 'ping' : 'thud', { x: l.end[0], z: l.end[2], vol: 0.35, vary: 0.4 }); } });
    },
    on_foeshot(d) {
      if (!this.fold || d.weapon === 'bow') { on_foeshot.call(this, d); return; }
      const px = d.from[0], wall = d.hit || (CS.WEAPONS[d.weapon] && CS.WEAPONS[d.weapon].cone) ? null : this.game.meets(this.game.lineIn(d.from, CS.toward(d.from, lineUp(px, d.to)), px), 90);
      this.fx.acrossRoom(px, () => on_foeshot.call(this, { ...d, hit: true, to: lineUp(px, d.to) }));
      if (wall) this.fx.impact(wall.at, wall);
    },
    shootArrow(from, to, wall, k) {
      if (!this.fold) { shootArrow.call(this, from, to, wall, k); return; }
      const px = this.standsAt(), near = abs(from[0] - px) < 3 ? px : from[0];
      shootArrow.call(this, from, lineUp(near, to), wall, k);
      const q = this.arrows[this.arrows.length - 1]; q.px = near; q.true = to; q.mesh.userData.fold = { at: near };
    },
    arrowStep(dt) {
      if (!this.fold || !this.arrows) { arrowStep.call(this, dt); return; }
      const all = this.arrows, { impact } = this.fx;
      for (const q of all) { this.arrows = [q]; this.fx.impact = (at, w) => { const { lit, dull } = this.fx, two = this.fx.across; if (two) { this.fx.lit = this.flatLit; this.fx.dull = this.flatDull; } impact.call(this.fx, q.true || at, w); this.fx.lit = lit; this.fx.dull = dull; }; this.flatLit = this.fx.lit; this.flatDull = this.fx.dull; this.fx.acrossRoom(q.px || 0, () => arrowStep.call(this, dt)); }
      this.arrows = all; delete this.fx.impact;
    },
    dispose() {
      const c = this.chip;
      dispose.call(this);
      /* The next map is drawn the ordinary way again. */
      if (c && c.view === this) { c.view = null; for (const m of c.touched) { if (m.defines) delete m.defines.CS_BEND; m.needsUpdate = true; } c.touched = null; }
    },
  });
  /* ================= what the app does ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    on_flipped({ by }) {
      const { me } = this;
      if (this.idle || !me || by !== me.id) return;
      this.sound.play('flip', { vol: 0.8 }); this.buzz(30);
      if (!this.training) { this.tally('flips'); this.missions(); }
      this.turns = (this.turns || 0) + 1;
      if (this.turns <= 3) this.hud.tip(abs(me.x) > F.head ? 'You fell onto the ceiling!' : 'Back on the floor!', 1.8);
    },
  });
  CS.toward = (a, b) => { const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v) || 1; return v.map((n) => n / len); };
})();
