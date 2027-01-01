/* Camera Shooter - emotes for two: how they look and sound, and what the app says about them. Who does what with whom is in duo.js.
   Loaded after behind.js, whose picture of yourself from the back it uses while you carry somebody, or are carried.               */
(function () {
  const CS = window.CS, { clamp, damp } = CS, { sin, cos, PI, abs, floor, max, hypot } = Math, $ = (id) => document.getElementById(id), D = CS.DUO;
  const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, hop = (v) => abs(sin(v * PI));
  const squat = (q, v) => { q.legL -= v; q.legR -= v; q.shinL += v * 1.9; q.shinR += v * 1.9; };
  /* When the hands meet. */
  const HIT = 0.62;

  /* ================= the moves ================= */
  const five = (q, t) => {
    const back = ease(t / 0.36) * (1 - ease((t - 0.4) / 0.2)), up = ease((t - 0.38) / 0.22) * (1 - ease((t - HIT - 0.08) / 0.3)), air = clamp((t - 0.42) / 0.5, 0, 1), down = ease((t - 0.92) / 0.1) * (1 - ease((t - 1.02) / 0.25)), glad = ease((t - 1.1) / 0.2) * ease((2.1 - t) / 0.2);
    squat(q, 0.42 * back + 0.35 * down); q.up = sin(air * PI) * 0.3;
    q.aR = -1.5 * back - 2.16 * up - 2.3 * glad - hop(t * 3.2) * 0.35 * glad; q.oR = -0.13 - 0.45 * back + 0.52 * up - 0.2 * glad; q.fR = -0.18 - 1.5 * back + 0.1 * up - 0.6 * glad;
    q.twist = -0.35 * back + 0.28 * up; q.bend = 0.12 * back; q.nod = -0.28 * up; q.look = 0.2 * back - 0.15 * up;
    q.aL = 0.45 * back - 0.5 * up; q.oL = 0.13 + 0.35 * up + 0.1 * glad; q.fL = -0.18 - 0.5 * back;
    q.legL -= 0.55 * sin(air * PI); q.shinL += 1.1 * sin(air * PI);
  };
  const pair = (role) => (q, t) => {
    const s = role === 1 ? 1 : -1, end = ease((9 - t) * 4), a = ease(t * 3) * (1 - ease((t - 2.5) * 4)), b1 = ease((t - 2.5) * 4) * (1 - ease((t - 4.2) * 4)), b2 = ease((t - 4.2) * 4) * (1 - ease((t - 5.9) * 4)), c = ease((t - 5.9) * 4) * (1 - ease((t - 8.1) * 4)), d = ease((t - 8.1) * 5) * end;
    const beat = t * 1.667, h = hop(beat), sway = sin(beat * PI), spins = role === 2 ? b1 : b2, leads = role === 2 ? b2 : b1, u = clamp((t - (role === 2 ? 2.6 : 4.3)) / 1.5, 0, 1), hands = a + c;
    squat(q, (0.13 + 0.12 * (1 - h)) * end);
    /* Hand in hand, from side to side. What goes up on your left goes up on their right. */
    const see = sway * 0.34 * a * s;
    q.side = s * sway * 0.2 * a; q.tilt = -s * sway * 0.1 * a;
    q.aL = (-1.32 * hands) + see; q.aR = (-1.32 * hands) - see; q.oL = 0.13 + 0.06 * hands; q.oR = -q.oL; q.fL = q.fR = -0.18 - 0.14 * hands;
    /* One of you turns around under the other one's arm. */
    q.aR += -2.95 * spins - 2.45 * leads; q.oR += 0.16 * spins + 0.05 * leads; q.fR += -0.1 * leads; q.zL += -0.75 * leads; q.aL += -0.15 * leads + 0.3 * spins; q.oL += 0.5 * leads + 0.3 * spins; q.fL += -1.2 * leads;
    /* Then round and round, still hand in hand. */
    const round = ease((t - 6) / 2.1) * PI * 2, goes = t > 5.95 && t < 8.15 ? 1 : 0;
    if (goes) { q.on = (1 - cos(round)) * 0.5; q.side += sin(round) * 0.5; q.yaw = -round; }
    q.yaw += spins > 0.01 ? ease(u) * PI * 4 : 0;
    /* And ta-da, both to the same side. */
    q.yaw += s * 0.95 * d;
    q.aR += -2.5 * d; q.oR += -0.55 * d; q.aL += -2.5 * d; q.oL += 0.55 * d; q.nod = (-0.06 + (1 - h) * 0.12) * end - 0.15 * d; q.look = sway * 0.1 * a * s;
    q.legR -= 0.35 * max(0, sway) * (a + c); q.shinR += 0.6 * max(0, sway) * (a + c); q.legL -= 0.35 * max(0, -sway) * (a + c); q.shinL += 0.6 * max(0, -sway) * (a + c);
  };
  Object.assign(CS.MOVES, {
    /* Asking: a hand up in the air, a back to climb on, and an open hand. */
    five(q, t) { const u = ease(t * 5) * ease((6.9 - t) * 4), h = hop(t * 1.8); q.aR = (-2.62 - h * 0.12) * u; q.oR = -0.13 - (0.05 - sin(t * 7) * 0.09) * u; q.fR = -0.18 + 0.08 * u; q.aL = -0.2 * u; q.oL = 0.13 + 0.42 * u; q.fL = -0.18 - 1.1 * u; q.zL = -0.9 * u; q.up = h * 0.05 * u; squat(q, 0.12 * (1 - h) * u); q.nod = -0.12 * u; q.look = sin(t * 1.4) * 0.3 * u; },
    back(q, t) { const u = ease(t * 4) * ease((6.9 - t) * 4), b = sin(t * 3.4); squat(q, (0.72 + b * 0.03) * u); q.bend = 0.03 + 0.62 * u; q.nod = -0.2 * u; q.look = sin(t * 1.5) * 0.75 * u; q.aL = q.aR = 0.55 * u; q.oL = 0.13 + 0.25 * u; q.oR = -q.oL; q.fL = q.fR = -0.18 - (0.5 + max(0, sin(t * 6)) * 0.35) * u; q.outL = 0.05 + 0.18 * u; q.outR = -q.outL; },
    pair(q, t) { const u = ease(t * 4) * ease((6.9 - t) * 4), s = sin(t * 5.2), h = hop(t * 1.66); q.aR = (-1.38 + s * 0.06) * u; q.oR = -0.13 + 0.02 * u; q.fR = -0.18 - 0.12 * u - max(0, sin(t * 7)) * 0.22 * u; q.aL = 0.35 * u; q.oL = 0.13 + 0.1 * u; q.fL = -0.18 - 1.5 * u; q.zL = -0.5 * u; q.tilt = s * 0.1 * u; q.side = s * 0.06 * u; squat(q, (0.08 + 0.1 * (1 - h)) * u); q.bend = 0.03 + 0.12 * u; q.nod = 0.06 * u; },
    five1: five, five2: five, pair1: pair(1), pair2: pair(2),
  });
  Object.assign(CS.EMOTE_SOUND, { five: ['hop', 0], back: ['grunt', 0], pair: ['take', 0], pair1: ['tune2', 2.4] });

  /* ================= on somebody's back ================= */
  /* The legs of the one on top go round the other one, whose arms hold them, unless there is a gun in those hands. */
  const { pose } = CS, set = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);
  CS.pose = function (body, f, t) {
    pose(body, body.ride && f.act ? { ...f, act: null } : f, t);
    if (!body.ride || body.kind !== 'human') return;
    const b = body.bones, free = !body.has, k = body.rideK === undefined ? 1 : body.rideK;
    if (body.ride === 2) {
      const sway = sin(t * 2.2) * 0.03;
      set(b.legL, -1.32, 0, 0.5); set(b.legR, -1.32, 0, -0.5); set(b.shinL, 1.02, 0, -0.1); set(b.shinR, 1.02, 0, 0.1);
      b.hips.position.y = 0.86; b.hips.rotation.set(0, 0, sway); b.spine.rotation.x = 0.16; b.head.rotation.x -= 0.08;
      if (free) { set(b.armL, -0.78, 0, -0.02); set(b.armR, -0.78, 0, 0.02); set(b.foreL, -0.7, 0, -0.5); set(b.foreR, -0.7, 0, 0.5); }
      body.mesh.rotation.set(0, 0, 0);
    } else {
      b.spine.rotation.x += 0.2 * k; b.head.rotation.x -= 0.18 * k;
      if (free) { set(b.armL, 0.42, 0, 0.34); set(b.armR, 0.42, 0, -0.34); set(b.foreL, -1.35, 0, 0); set(b.foreR, -1.35, 0, 0); }
    }
  };

  const V = CS.View.prototype, { sizeUp, borrow, stageMe, follow, acting } = V;
  Object.assign(V, {
    borrow(kind, look) { const b = borrow.call(this, kind, look); b.ride = 0; return b; },
    sizeUp(b, p) { sizeUp.call(this, b, p); b.ride = !p || p.alive === false ? 0 : p === this.me ? (p.ride ? p.ride.role : 0) : p.ride || 0; },
    /* You want to see that. So while it lasts you look from behind, unless you switch back yourself. */
    stageMe(dt) { const was = this.wish; if (this.me.ride && this.rideSee !== false) this.wish = true; try { stageMe.call(this, dt); } finally { this.wish = was; } if (!this.me.ride) this.rideSee = true; },
    /* The camera goes round the two of you, and starts where it sees you both. */
    follow(w, dt) {
      const { me, game } = this, q = w.id === 'stage' && me.act && CS.duoOf(me.act.id), m = q && q.role && game.mateOf ? game.mateOf(me) : null;
      if (m) { const p = CS.duoAt(m); w = { ...w, x: (w.x + p.x) / 2, z: (w.z + p.z) / 2, yaw: w.yaw - 0.8 }; }
      return follow.call(this, w, dt);
    },
    acting(p) {
      const act = acting.call(this, p), q = act && CS.duoOf(act.id);
      if (!q || !q.role) return act;
      const { game, fx } = this, m = game.mateOf ? game.mateOf(p) : null, a = CS.duoAt(p), t = act.t;
      if (q.kind === 'five' && t >= HIT && t < HIT + 0.4 && p.metAt !== p.act.at) {
        p.metAt = p.act.at;
        /* Once for the two of you: at the first one that gets there. */
        if (m && m.metAt !== undefined && abs(m.metAt - p.act.at) < 1 && game.time - m.metAt < 2) return act;
        const e = m ? CS.duoAt(m) : { x: a.x - sin(a.yaw) * 0.9, z: a.z - cos(a.yaw) * 0.9 }, x = (a.x + e.x) / 2, y = a.y + 2.05, z = (a.z + e.z) / 2;
        this.sound.play('clap', { x, z, vol: 1, rate: 0.82 }); this.sound.play('award', { x, z, vol: 0.35 });
        for (const c of [[2.6, 1.9, 0.5], [0.6, 1.6, 2.8], [2.6, 0.7, 1.4]]) for (let i = 0; i < 3; i++) { const r = Math.random() * 6.28; fx.spark(x, y, z, [sin(r), 0.35, cos(r)], 4, c, 3.6); }
        fx.glow(x, y, z, 0.9, [2.2, 1.8, 1], 0.6); p.shineAt = game.time;
      }
      if (q.kind === 'five' && p.shineAt && game.time - p.shineAt < 0.25) { const e = m ? CS.duoAt(m) : a, k = 1 - (game.time - p.shineAt) * 4; fx.glow((a.x + e.x) / 2, a.y + 2.05, (a.z + e.z) / 2, 0.5 + (1 - k) * 0.9, [2.2, 1.8, 1], 0.6 * k); }
      /* Little lights go round you while you dance. */
      if (q.kind === 'pair' && q.role === 1 && m && t > 0.5 && t < 8.8) {
        const e = CS.duoAt(m), x = (a.x + e.x) / 2, z = (a.z + e.z) / 2, k = Math.min(1, (t - 0.5) * 2, (8.8 - t) * 2);
        for (let i = 0; i < 8; i++) { const r = t * 1.5 + i * 0.785, c = [[2.4, 0.5, 1.2], [0.5, 1.3, 2.6], [2.3, 1.7, 0.4], [0.6, 2.2, 0.9]][i % 4]; fx.glow(x + sin(r) * 1.35, a.y + 0.25 + 0.9 * (0.5 + 0.5 * sin(t * 2 + i * 1.9)), z + cos(r) * 1.35, 0.34, c, 0.75 * k); }
        if (t > 8.15 && !p.taDa) { p.taDa = true; for (let i = 0; i < 9; i++) { const r = Math.random() * 6.28; fx.spark(x, a.y + 2.3, z, [sin(r), 0.9, cos(r)], 3, [[2.6, 0.6, 1.3], [0.5, 1.4, 2.7], [2.5, 1.9, 0.5]][i % 3], 4); } this.sound.play('award', { x, z, vol: 0.5 }); }
        if (t < 1) p.taDa = false;
      }
      return act;
    },
  });

  /* ================= what the app does ================= */
  const SAY = { five: 'High five?', back: 'Hop on my back!', pair: 'Shall we dance?' }, far = (a, b) => hypot(a.x - b.x, a.z - b.z);
  (CS.ADDONS = CS.ADDONS || []).push({
    /* The smile (or its key): joins in with somebody who asks, or ends a ride. Otherwise it opens the panel. */
    duoAct() {
      const { me, game } = this;
      if (!me || this.wheelOn || this.vault || !game.askNear) return false;
      if (me.ride) { me.hopOff(); return true; }
      const a = me.alive && !me.thing && !me.blind ? game.askNear() : null;
      return a ? me.join(a) : false;
    },
    get smileKey() { const { input } = this; return input.isTouch ? 'Tap the smile' : `Press ${input.label('emote')}`; },
    /* Somebody near you asks: then you are told how to join in. */
    duoHint(dt) {
      const { game, me } = this;
      if (!game || !game.askNear || (this.duoIn = (this.duoIn || 0) - dt) > 0) return;
      this.duoIn = 0.2;
      const a = me && me.alive && !this.idle && !this.vault && !me.thing ? game.askNear() : null;
      $('emote').classList.toggle('calls', Boolean(a));
      if (!a || (this.duoSaid === a.by + a.at && game.time < (this.duoAgain || 0))) return;
      this.duoSaid = a.by + a.at; this.duoAgain = game.time + 3.4;
      this.hud.tip(`${a.name}: ${SAY[a.kind].toLowerCase()} ${this.smileKey} to join in`, 3.2);
    },
    /* You picked one of them in the panel. */
    duoAsk(q) {
      const { game, me, hud } = this, kind = q.id, why = game.canAsk ? game.canAsk(kind) : 'Not in this game';
      if (why) { hud.tip(why, 2.6); return; }
      /* Somebody is asking for the same thing already: then that is your answer. */
      const a = game.askNear();
      if (a && a.kind === kind) { me.join(a); return; }
      if (!me.show(kind)) { hud.tip('Stand still for an emote'); return; }
      this.tally('emotes'); this.missions();
      hud.tip(game.seats && kind !== 'back' ? 'Waiting for a friend to join in' : 'Now somebody has to come close and press their smile', 3);
    },
    on_duo({ kind, role, who }) {
      const { hud } = this, name = (who && who.name) || 'Your friend';
      this.tally('duos'); this.missions(); this.buzz(30); $('emote').classList.remove('calls');
      if (kind === 'back') hud.tip(role === 1 ? `${name} is on your back. ${this.smileKey} to put them down` : 'Here we go! Jump to get off', 3.4);
    },
    on_offback() { this.sound.play('hop', { vol: 0.5 }); },
  });
  /* A speech bubble over whoever asks, the same as for the quick signals. */
  const { emit } = CS.Game.prototype;
  CS.Game.prototype.emit = function (type, d = {}) {
    emit.call(this, type, d);
    const q = type === 'emote' && CS.duoOf(d.id), app = CS.app;
    if (!q || q.role || !app || app.game !== this || app.idle || !app.hud || !app.me) return;
    const mine = d.by === app.me.id, p = mine ? app.me : this.whoIs(d.by) || d.who;
    if (p && (mine || far(CS.duoAt(p), app.me) < 30)) app.hud.call({ by: d.by, name: mine ? 'You' : p.name || 'Somebody', text: SAY[q.kind], who: p, mine, quiet: true });
  };
})();
