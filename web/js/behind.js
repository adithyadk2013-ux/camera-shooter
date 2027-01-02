/* Camera Shooter - seeing what you wear while you play, new in version 3.9.1. In a team battle everybody keeps their own
   costume now, and a coloured ring at their feet says whose side they are on. And with one button, or the key V, you
   see yourself from behind, over your own shoulder. You still shoot at whatever is in the middle of the screen.        */
(function () {
  const CS = window.CS, T = window.THREE, $ = (id) => document.getElementById(id), { clamp, lerp, damp } = CS, V = CS.View.prototype;
  /* Where there are two sides that look alike otherwise. In hide and seek a ring would give you away. */
  const SIDES = ['fight', 'flag', 'paint', 'snow', 'king'];

  /* ================= whose side somebody is on ================= */
  const RIM = [null, new T.Color(0.03, 0.16, 0.6), new T.Color(0.66, 0.06, 0.02)], TONE = [null, '#2f86ff', '#ff3b22'];
  let ringGeo = null; const ringStuff = [];
  const ring = (n) => {
    ringGeo = ringGeo || new T.RingGeometry(0.4, 0.5, 40).rotateX(-Math.PI / 2);
    ringStuff[n] = ringStuff[n] || CS.fogged(new T.MeshBasicMaterial({ color: TONE[n], transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    return new T.Mesh(ringGeo, ringStuff[n]);
  };
  /* n: 0 nobody's, 1 yours, 2 the others'. */
  const mark = (b, n, me) => {
    if ((b.team || 0) === n) return;
    b.team = n;
    const rim = b.own.uRim.value;
    b.rim0 = b.rim0 || rim.clone();
    rim.copy(me ? b.rim0 : RIM[n] || b.rim0);
    if (b.ring) { b.root.remove(b.ring); b.ring = null; }
    if (n) { b.ring = ring(n); b.ring.position.y = 0.045; b.root.add(b.ring); }
  };

  /* Is that what you see right now? */
  Object.defineProperty(V, 'behind', { get() { return (this.backK || 0) > 0.35; } });
  const { sizeUp, borrow, stageThings, stageMe, update, render, on_shot, on_slash, handOf, empty } = V;
  Object.assign(V, {
    borrow(kind, look) { const b = borrow.call(this, kind, look); mark(b, 0); return b; },
    sizeUp(b, p) {
      sizeUp.call(this, b, p);
      const { game } = this, two = p && game.mode === 'team' && SIDES.includes(game.kind);
      mark(b, !two ? 0 : p.kind === 'human' ? 2 : 1, p === this.me);
      if (b.ring) { b.ring.visible = p.alive !== false; b.ring.scale.setScalar(b.big || 1); }
    },
    stageThings(dt) { stageThings.call(this, dt); for (const d of this.dead) if (d.body.ring) d.body.ring.visible = false; },

    /* ================= over your own shoulder ================= */
    /* wish: you asked for it. It lets go while you look through the sights, are a crate, or see your own room. */
    stageMe(dt) {
      const { me, game, camera } = this, on = this.wish && !this.world.real && !me.scoped && !me.thing && !me.blind && !this.indoors;
      this.backK = clamp((this.backK || 0) + (on ? dt / 0.3 : -dt / 0.2), 0, 1);
      if (!this.backK) this.putAway(); else this.overShoulder(dt, me, game, camera);
      stageMe.call(this, dt);
      if (this.double) this.double.body.root.visible = this.double.on && !this.self && !(this.actor && this.actor.root.visible);
    },
    overShoulder(dt, me, game, camera) {
      const k = this.backK, looks = me.alive ? 0 : this.watchK || 0, q = k * k * (3 - 2 * k) * (1 - looks), big = game.sizeOf ? game.sizeOf(me) : 1, slim = camera.aspect < 0.8;
      const yaw = me.yaw + (this.veer || 0), c = Math.cos(me.pitch), fx = -Math.sin(yaw) * c, fy = Math.sin(me.pitch), fz = -Math.cos(yaw) * c, side = (slim ? 0.3 : 0.55) * big, far = (slim ? 3.2 : 2.7) * big, up = 0.24 * big;
      const high = me.alive ? me.eye + 0.1 * big : me.y + 1.2 * big;
      this.backY = this.backY === undefined || Math.abs(this.backY - high) > 3 ? high : damp(this.backY, high, 16, dt);
      const from = [me.x, this.backY, me.z], d = [Math.cos(yaw) * side - fx * far, up - fy * far, -Math.sin(yaw) * side - fz * far], len = Math.hypot(...d), u = d.map((n) => n / len), wall = game.roomFor(from, u, len + 0.3);
      let free = wall ? Math.max(0.3, wall.t - 0.28) : len;
      const half = game.half && !game.fold ? game.half + 0.4 : 99;
      for (const i of [0, 2]) if (Math.abs(from[i] + u[i] * free) > half && Math.abs(u[i]) > 1e-3) free = Math.max(0.3, Math.min(free, (Math.sign(u[i]) * half - from[i]) / u[i]));
      /* A wall pushes it closer at once. Then it goes back slowly. */
      this.backFar = this.backFar === undefined || free < this.backFar ? free : damp(this.backFar, free, 5, dt);
      const r = this.backFar;
      this.eye.lerp(this.w.set(from[0] + u[0] * r, Math.max(0.25, from[1] + u[1] * r), from[2] + u[2] * r), q);
      camera.position.copy(this.eye);
      camera.rotation.z *= 1 - q;
      if (!me.alive) camera.rotation.x -= 0.34 * q * (this.fall || 0);
      this.drawDouble(dt, me, game, k > 0.3 && Math.hypot(this.eye.x - me.x, this.eye.z - me.z) > 0.62 * big);
    },
    /* You, the way your friends see you. */
    drawDouble(dt, me, game, on) {
      const own = this.myLook, look = own + (game.calm ? CS.BARE : 0);
      if (this.double && this.double.look !== look) this.putAway();
      const q = this.double || (this.double = { body: this.borrow('human', look), look, pace: me.walked || 0, speed: 0, lean: 0, px: me.x, pz: me.z }), b = q.body, now = Math.hypot(me.vx, me.vz), frozen = game.kind === 'snow' && !me.alive;
      q.on = on && !frozen;
      b.wear(this.hat, own, this.back); b.burns = me.jets ? me.flying : undefined;
      this.sizeUp(b, me);
      this.arm(b, { look, gun: me.gun.id, holds: me.gun.id, mark: (this.arms.marks || {})[me.gun.id] || 0, charm: this.charm });
      q.speed = damp(q.speed, me.alive ? now : 0, 12, dt);
      const swipe = q.cut === undefined ? -1 : game.time - q.cut, air = me.flying || (!me.grounded && Math.abs(me.vy || 0) > 0.9);
      CS.pose(b, { kind: 'human', flying: air, act: null, easy: game.calm, look: own, pace: me.walked || 0, speed: Math.min(q.speed, 5), state: 'move', t: 0, n: 0, pitch: me.pitch, swipe, low: me.low || 0, lean: this.legs(q, { x: me.x, y: me.y, z: me.z, low: me.low, skid: 0 }, me.yaw + Math.PI, dt) }, this.t);
      b.root.position.set(me.x, me.y, me.z); b.root.rotation.y = me.yaw + Math.PI;
      const down = me.alive ? 0 : this.fall || 0;
      /* You fall forwards, away from the camera, so that you still see yourself. */
      if (down) { const f = down * down * (3 - 2 * down); b.mesh.rotation.x = 1.42 * f; b.mesh.position.y = 0.17 * f; }
      if (me.guard && q.on) this.fx.bubble(me.x, me.y, me.z);
    },
    putAway() { if (this.double) { this.store(this.double.body); this.double = null; } this.backFar = this.backY = undefined; },
    /* A line from the middle of the screen, or from where you tapped, turned into one from your own eyes. */
    through(o, d) {
      const c = this.camera.position, { game } = this, ahead = Math.max(0, (o[0] - c.x) * d[0] + (o[1] - c.y) * d[1] + (o[2] - c.z) * d[2]), from = [c.x + d[0] * ahead, c.y + d[1] * ahead, c.z + d[2] * ahead];
      const h = game.trace(from, d, { range: 90, px: o[0] }), spot = h.hits.length ? h.hits[0].at : h.drop ? [h.drop.x, 0.45, h.drop.z] : h.end, bent = game.fold ? CS.fold.seen(o[0], spot[0], spot[1]) : spot, at = [bent[0], bent[1], spot[2]], to = at.map((n, i) => n - o[i]), len = Math.hypot(...to);
      return { o, d: len < 1 ? d : to.map((n) => n / len) };
    },
    /* The front end of what your double holds, or its left hand. */
    tipOf(bone = 'foreR', y = -0.78) { const b = this.double.body; b.root.updateMatrixWorld(true); return this.v.set(0, y, 0.05).applyMatrix4(b.bones[bone].matrixWorld); },
    handOf(by, mine) { if (!mine || !this.behind || !this.double) return handOf.call(this, by, mine); const v = this.tipOf('foreL', -0.32); return [v.x, v.y, v.z]; },
    on_shot(d) {
      if (!this.behind || !this.double || !this.me || d.by !== this.me.id) { on_shot.call(this, d); return; }
      /* Empty shells fall out next to you, not next to the camera. */
      const { me } = this, was = [this.eye.x, this.eye.y, this.eye.z];
      this.eye.set(me.x, me.eye, me.z);
      try { on_shot.call(this, d); } finally { this.eye.set(...was); }
      if (!me.gun.def.quiet && !/crossbow|bow|flame|paintgun|snowball/.test(d.weapon)) { const m = this.tipOf(); this.fx.dot(m.x, m.y, m.z, 0.42, CS.SHOTS[d.weapon] ? CS.SHOTS[d.weapon].color : d.weapon === 'raygun' ? [0.8, 2.8, 1.4] : d.weapon === 'rail' ? [0.7, 1.7, 3.2] : [2.6, 1.7, 0.8], 1, 'flash'); }
    },
    on_slash(d) { on_slash.call(this, d); if (this.double && this.me && d.by === this.me.id) this.double.cut = this.game.time; },
    update(dt, me, o) { if (!me) { this.putAway(); this.backK = 0; } update.call(this, dt, me, o); },
    render(withArms, vault) { render.call(this, withArms && !(this.behind && this.double), vault); },
    empty() { this.putAway(); this.backK = 0; empty.call(this); },
  });
  const muzzle = CS.Arms.prototype.muzzleIn;
  CS.Arms.prototype.muzzleIn = function (camera, out) { const v = CS.app && CS.app.view; return v && v.arms === this && v.behind && v.double ? out.copy(v.tipOf()) : muzzle.call(this, camera, out); };

  /* ================= the button ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    turnView(on = !(this.homely ? this.view.wish : this.set.behind)) {
      const { set, view } = this;
      /* On somebody's back, or with somebody on yours, it is only for that ride. */
      if (this.me && this.me.ride && this.playing) { view.rideSee = view.rideSee === false; return; }
      /* In the clan house it is only for as long as you are in there. */
      if (this.homely) { view.wish = Boolean(on); this.showBehind(); return; }
      set.behind = Boolean(on); set.sawBehind = true;
      this.showBehind();
      this.save();
      const not = view.world.real ? 'Not while you look into your own room' : this.vault ? 'In here you look through your own eyes' : this.me && this.me.thing ? 'You see yourself already' : '';
      this.hud.tips = this.hud.tips.filter((t) => t !== this.toldView);
      if (this.playing) this.hud.tip(not || (set.behind ? 'You see yourself' : 'Through your own eyes'), not ? 2.4 : 1.6);
      this.toldView = this.hud.tips.at(-1);
    },
    showBehind() { const home = this.homely, behind = home ? this.view.wish : this.set.behind; if (this.view) this.view.wish = Boolean(behind); $('behind').classList.toggle('on', Boolean(behind)); $('behind').setAttribute('aria-pressed', Boolean(behind)); $('s-behind').checked = Boolean(this.set.behind); },
    /* Until you have tried it, a few games tell you that it is there. */
    hintBehind(game) {
      const { set } = this;
      if (set.sawBehind || (set.toldBehind || 0) >= 3 || this.view.world.real || (game.kind === 'hide')) return;
      setTimeout(() => {
        if (this.game !== game || !this.playing || set.sawBehind || !this.me.alive) return;
        set.toldBehind = (set.toldBehind || 0) + 1;
        this.hud.tip(this.input.isTouch ? 'See your costume: tap the little person at the top' : this.input.isPad ? 'See your costume: Settings, See yourself from behind' : `See your costume: press ${this.input.label('behind')}`, 5);
        $('behind').classList.add('new'); setTimeout(() => $('behind').classList.remove('new'), 6000);
      }, set.total.games > 3 ? 6500 : 14000);
    },
  });
})();
