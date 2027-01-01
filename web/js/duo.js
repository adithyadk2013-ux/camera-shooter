/* Camera Shooter - emotes for two, new in version 4.4: a high five, a piggyback ride, and a dance together.
   One of you asks (from the smile panel), and somebody who stands close by joins in with a single press. In team battles the
   computer players join in too. This file knows who is doing what with whom; how it looks is in duoshow.js.                  */
(function (root) {
  const CS = root.CS, { hypot, sin, cos, atan2, PI, abs, max, min } = Math;

  /* gap: how far apart you stand. Every one of them is three emotes: asking, the one who asked, and the one who joined. */
  CS.DUOS = { five: { name: 'High five', gap: 0.94 }, back: { name: 'Piggyback ride', gap: 0 }, pair: { name: 'Dance together', gap: 1 } };
  /* near: from how close you can join in. up and behind: where you sit on somebody's back. */
  CS.DUO = { near: 5, asks: 7, up: 0.5, behind: 0.2, wait: 2.6 };
  const D = CS.DUO, parse = (id) => { const m = /^(five|back|pair)([12])?$/.exec(id || ''); return m ? { kind: m[1], role: +(m[2] || 0) } : null; };
  CS.duoOf = parse;

  /* Where somebody is, whoever it is: fighters keep their height in `up` and look the other way round. */
  const at = (o) => (o.kind === 'human' ? { x: o.x, y: o.up === undefined ? o.y || 0 : o.up, z: o.z, yaw: o.yaw + PI } : { x: o.x, y: o.y || 0, z: o.z, yaw: o.yaw || 0 });
  const up = (o) => Boolean(o) && !o.dead && o.alive !== false && !o.away && o.thing === undefined;
  CS.duoAt = at;

  /* ================= the game ================= */
  const G = CS.Game.prototype, { emit, step } = G;
  Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    emit(type, data = {}) { emit.call(this, type, data); if (type === 'emote') this.duoHeard(data); },
    /* Everybody who could be meant by an id: you, friends, and the other side. In a duel the other one is called something else. */
    whoIs(id) {
      const { me } = this; if (me && me.id === id) return me;
      if (this.seats) { const s = this.seats.find((q) => q.who === id || 'seat' + q.n === id); if (s) return s.body || s.f; }
      return this.players.find((p) => p.id === id) || this.foes.find((f) => f.id === id) || (this.mode === 'duel' && this.foes.find((f) => f.id === 'rival')) || null;
    },
    get asks() { return this.asking2 || (this.asking2 = []); },
    duoHeard({ by, id, who }) {
      const q = parse(id), p = (this.me && by === this.me.id ? this.me : this.whoIs(by)) || who; this.asking2 = this.asks.filter((a) => a.by !== by);
      if (!q || !p) return;
      /* The one who asked begins now, so the other one starts again with them: then it fits. */
      if (q.role === 1 && q.kind !== 'back') { const m = [this.me, ...this.players, ...this.foes].find((o) => o && o !== p && o.act && o.act.id === q.kind + '2' && this.time - o.act.at < 1.6 && this.duoClose(p, o)); if (m) m.act = { id: m.act.id, at: this.time }; if (p.act) p.act.at = this.time; }
      if (!q.role) { this.asks.push({ by, kind: q.kind, at: this.time, until: this.time + D.asks }); return; }
      const { me } = this, mine = me && me.act && parse(me.act.id);
      /* Somebody joins in with you. The first one counts. */
      if (q.role === 2 && me && p !== me && mine && !mine.role && mine.kind === q.kind && this.duoClose(me, p, 2)) me.pairUp(p, q.kind, by);
    },
    duoClose(a, b, more = 0) { const p = at(a), q = at(b); return hypot(p.x - q.x, p.z - q.z) < D.near + more && abs(p.y - q.y) < 1.3; },
    /* Carrying somebody only works for friends, and not where it would spoil the game. */
    get rides() { return this.calm || this.mode === 'survival' || this.mode === 'coop' || Boolean(this.seats && !['hide', 'giant', 'infect', 'lava'].includes(this.kind) && !CS.TEAM.alone(this.kind)); },
    canRide(by) {
      if (!this.rides || !this.seats || this.calm) return Boolean(this.rides);
      const a = this.mySeat, b = this.seats.find((s) => s.who === by || 'seat' + s.n === by); return Boolean(a && b && a.side === b.side);
    },
    /* Why you cannot ask for this one here, or nothing. */
    canAsk(kind) {
      if (kind === 'back' && !this.rides) return 'No piggyback rides in this game';
      if (kind === 'back' && this.me && (this.me.big || 1) > 1.3) return 'You are much too big for that';
      const n = this.seats ? this.seats.length - 1 : this.players.length - 1 + (this.mode === 'duel' ? 1 : 0); return n > 0 ? '' : 'This one needs a friend in your game';
    },
    /* The one you could join in with right now, the closest first. */
    askNear() {
      const { me } = this; if (!me || !me.alive || me.ride || !me.grounded) return null; let best = null, low = 99;
      for (const a of this.asks) {
        if (a.by === me.id || a.until < this.time) continue; const p = this.whoIs(a.by); if (!up(p) || !this.duoClose(me, p) || (a.kind === 'back' && (p.ride || !this.canRide(a.by)))) continue;
        const q = at(p), d = hypot(q.x - me.x, q.z - me.z), o = [me.x, me.y + 1.2, me.z], wall = d > 0.3 && this.rayWorld(o, [(q.x - me.x) / d, (q.y - me.y) / d, (q.z - me.z) / d], d - 0.3);
        if (!wall && d < low) { low = d; best = { ...a, who: p, name: p.name || 'Somebody' }; }
      }
      return best;
    },
    step(dt) {
      step.call(this, dt);
      this.carry();
      if (this.asks.length) { this.asking2 = this.asks.filter((a) => a.until > this.time && up(this.whoIs(a.by))); if (this.host && this.seats && this.phase !== 'over') this.botsJoin(); }
    },
    /* Friends who ride on somebody: always right behind them, however late the news about the two of them comes in. */
    carry() {
      for (const p of this.players) {
        if (p.me || p === this.me || p.ride !== 2 || p.alive === false) continue;
        let best = null, low = 3.2; const a = at(p);
        for (const o of [this.me, ...this.players]) { if (!o || o === p || (o === this.me ? !(o.ride && o.ride.role === 1) : o.ride !== 1)) continue; const q = at(o), d = hypot(q.x - a.x, q.z - a.z); if (d < low) { low = d; best = q; } }
        if (!best) continue;
        p.x = best.x + sin(best.yaw) * D.behind; p.z = best.z + cos(best.yaw) * D.behind; p.y = best.y + D.up;
        const s = this.seats && this.seats.find((q) => q.body === p); if (s && s.f) { s.f.x = p.x; s.f.z = p.z; s.f.up = s.f.y = p.y; }
      }
    },
    /* Computer players like it when somebody asks. The host decides which one comes. */
    botsJoin() {
      for (const a of this.asks) {
        if (a.kind === 'back' || this.time - a.at < 0.7) continue; const s0 = this.seats.find((s) => s.who === a.by), p = s0 && this.whoIs(a.by); if (!p) continue;
        const mates = this.seats.filter((s) => s.who === 'bot' && s.f && !s.f.dead && !s.f.duo && s.f.vy === 0 && !s.f.big && s.side === s0.side && !CS.TEAM.alone(this.kind) && this.duoClose(p, s.f, 3)); if (!mates.length) continue;
        const q = at(p), s = mates.sort((m, n) => hypot(m.f.x - q.x, m.f.z - q.z) - hypot(n.f.x - q.x, n.f.z - q.z))[0]; s.f.duo = { kind: a.kind, by: a.by, at: this.time };
        this.botDuo(s, CS.EMOTES.findIndex((e) => e.id === a.kind + '2')); this.emit('botduo', { seat: s, n: CS.EMOTES.findIndex((e) => e.id === a.kind + '2') });
        return;
      }
    },
    /* One of them shows its half. Also told by the host of an online battle. */
    botDuo(s, n) { const e = CS.EMOTES[n], q = e && parse(e.id); if (!q || q.role !== 2 || !s || !s.f) return; s.f.act = { id: e.id, at: this.time }; if (s.body) s.body.act = s.f.act; this.emit('emote', { by: 'seat' + s.n, id: e.id, who: s.body || s.f }); },
    /* Who does the other half of what this one is doing? */
    mateOf(o, far = 3.4) {
      const q = o && o.act && parse(o.act.id); if (!q || !q.role) return null;
      const want = q.kind + (3 - q.role), p = at(o); let best = null, low = far;
      for (const m of [this.me, ...this.players, ...this.foes]) { if (!m || m === o || !m.act || m.act.id !== want || !up(m)) continue; const k = at(m), d = hypot(k.x - p.x, k.z - p.z); if (d < low) { low = d; best = m; } }
      return best;
    },
  }));

  /* A computer player stands still for it, and looks at whoever asked. */
  const { thinkSeat } = G;
  if (thinkSeat) G.thinkSeat = function (f, def, dt) {
    const d = f.duo; if (!d) return thinkSeat.call(this, f, def, dt);
    const p = this.whoIs(d.by), t = this.time - d.at, all = CS.EMOTES.find((e) => e.id === d.kind + '2').time;
    if (!up(p) || t > all || (t > 1.5 && !(p.act && parse(p.act.id) && parse(p.act.id).role))) { f.duo = null; f.act = null; return thinkSeat.call(this, f, def, dt); }
    const q = at(p), dx = q.x - f.x, dz = q.z - f.z, far = hypot(dx, dz) || 1, gap = CS.DUOS[d.kind].gap, go = far - gap;
    f.yaw = atan2(dx, dz); f.vx = f.vz = 0; f.pitch = 0;
    if (abs(go) > 0.03) { const k = Math.sign(go) * min(abs(go), dt * 5.5); f.x += (dx / far) * k; f.z += (dz / far) * k; f.pace += abs(k); this.slide(f, 0.32, f.up); }
    this.footing(f, def, dt, null);
  };

  /* ================= you ================= */
  const P = CS.Player.prototype, old = { step: P.step, show: P.show, glide: P.glide, letGo: P.letGo };
  Object.assign(P, {
    faceTo(o) { const q = at(o); this.yaw = atan2(-(q.x - this.x), -(q.z - this.z)); },
    /* You asked, and somebody came. */
    pairUp(p, kind, by) {
      const { game } = this;
      if (kind === 'back') { this.act = null; this.ride = { role: 1, with: by, since: game.time }; } else { this.faceTo(p); this.act = { id: kind + '1', at: game.time }; }
      game.emit('emote', { by: this.id, id: kind + '1' }); game.emit('duo', { kind, role: 1, who: p, by });
    },
    /* Somebody near you asks, and you come. */
    join(a = this.game.askNear()) {
      if (!a) return false; const { game } = this, q = at(a.who);
      this.aim(false); this.skidding = 0;
      if (a.kind === 'back') { this.act = null; this.ride = { role: 2, with: a.by, since: game.time }; this.zip = { ride: true }; this.grounded = false; this.vx = this.vz = this.vy = 0; } else {
        const dx = this.x - q.x, dz = this.z - q.z, d = hypot(dx, dz) || 1, gap = CS.DUOS[a.kind].gap;
        this.faceTo(a.who); this.act = { id: a.kind + '2', at: game.time }; this.comes = { x: q.x + (dx / d) * gap, z: q.z + (dz / d) * gap, t: 0.45 };
      }
      game.emit('emote', { by: this.id, id: a.kind + '2' }); game.emit('duo', { kind: a.kind, role: 2, who: a.who, by: a.by });
      return true;
    },
    show(id) { const q = parse(id); if (this.ride || (q && q.role) || (q && q.kind === 'back' && (this.big || 1) > 1.3)) return false; return old.show.call(this, id); },
    /* Off somebody's back, or putting down whoever you carry. */
    hopOff(hop = true) {
      const r = this.ride; if (!r) return; this.ride = null;
      if (r.role === 2) { const q = this.zip && this.zip.ride; if (q) this.zip = null; this.off = 1; this.hopped = 0; this.vy = hop ? 2.6 : 0; const s = sin(this.yaw), c = cos(this.yaw); this.vx = s * 1.6; this.vz = c * 1.6; this.game.slide(this, this.girth, this.y); }
      this.game.emit('emote', { by: this.id, id: '' }); this.game.emit('offback', { role: r.role });
    },
    letGo(vy) { if (this.zip && this.zip.ride) { this.hopOff(); return; } old.letGo.call(this, vy); },
    glide(dt) {
      if (!this.zip.ride) { old.glide.call(this, dt); return; }
      const p = this.ride && this.game.whoIs(this.ride.with); if (!p) return; const q = at(p), s = sin(q.yaw), c = cos(q.yaw), k = min(1, dt * 16), x = q.x + s * D.behind, z = q.z + c * D.behind, y = q.y + D.up;
      /* A little soft, so that it does not shake. After a jump through a portal you are there at once. */
      if (hypot(x - this.x, z - this.z) > 3) { this.x = x; this.z = z; this.y = y; } else { this.x += (x - this.x) * k; this.z += (z - this.z) * k; this.y += (y - this.y) * k; }
      this.vx = this.vz = this.vy = 0; this.grounded = false; this.eye = this.y + 1.5;
    },
    step(dt, ctl) {
      const { game, ride: r } = this;
      if (r) {
        const p = game.whoIs(r.with), late = game.time - r.since > D.wait;
        /* It is over when one of you falls, leaves, or got off. */
        if (!this.alive || !up(p) || (late && p.ride !== 3 - r.role) || game.phase === 'over') this.hopOff(false);
      }
      const g = this.comes;
      if (g) { if ((g.t -= dt) <= 0 || !this.act) this.comes = null; else { const k = min(1, dt * 9); this.x += (g.x - this.x) * k; this.z += (g.z - this.z) * k; game.slide(this, this.girth, this.y); } }
      /* Nobody does the other half: somebody else was faster. */
      if (this.act && /2$/.test(this.act.id) && game.time - this.act.at > 1.6 && !game.mateOf(this)) this.calm();
      old.step.call(this, dt, ctl);
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
