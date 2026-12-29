/* Camera Shooter - Snowball fight: two teams and no guns. One snowball, and you are a snowman.
   A snowman thaws after a while, or at once when a friend touches it. Every hit is a point for your team.
   One more kind for teams.js. How snowballs fly is in toss.js. No drawing and no page in here.            */
(function (root) {
  const CS = root.CS, { clamp } = CS;
  /* thaw: seconds you are a snowman, save: how close a friend has to come, from: not before this many seconds. */
  CS.SNOW = { thaw: 7, save: 1.25, from: 0.7 };

  Object.assign(CS.Game.prototype, {
    setSnow() {
      this.on((type, d) => {
        if (type !== 'felled') return;
        /* Every phone knows where the snowman stands: right where they were hit. */
        const s = d.victim, p = s === this.mySeat ? this.me : s.f;
        if (!p) return;
        s.rise = { x: p.x, z: p.z, y: this.floorAt(p.x, p.z, (p.me ? p.y : p.up) + 0.1), yaw: p.yaw };
        s.icy = { ...s.rise, turn: p.me ? p.yaw + Math.PI : p.yaw, at: this.time, saved: false };
        s.back = CS.SNOW.thaw;
      });
    },
    stepSnow() {
      const { me, mySeat } = this;
      for (const s of this.seats) {
        const q = s.icy;
        if (!q) continue;
        if (this.time - q.at > 0.4 && this.standing(s)) { s.icy = null; this.emit('thawed', { seat: s, x: q.x, y: q.y, z: q.z, saved: q.saved }); continue; }
        if (this.time - q.at < CS.SNOW.from) continue;
        /* A friend: whoever it is, your own phone decides about you, and the host about the bots. */
        const pal = this.seats.find((o) => { const p = o.side === s.side && o !== s && this.standing(o); return p && Math.hypot(p.x - q.x, p.z - q.z) < CS.SNOW.save && Math.abs(p.y - q.y) < 1.6; });
        if (!pal) continue;
        q.saved = pal === mySeat;
        if (s === mySeat ? !me.alive : this.host && s.who === 'bot') s.back = Math.min(s.back, 0);
      }
    },
    /* A bot throws: well enough, but not every time. */
    botPitch(f, dt, b, p, sees, seat, skill) {
      if (!sees || !p) { b.see = 0; return; }
      b.see += dt;
      b.shot -= dt;
      const d = Math.hypot(p.x - f.x, p.z - f.z);
      if (b.see < 0.7 / (0.5 + skill * 0.7) || b.shot > 0 || d > 17) return;
      b.shot = (1.15 + this.rand() * 0.7) / (0.65 + skill * 0.45);
      const go = this.paceNow(p), T = clamp(d / 15, 0.12, 1.3), miss = (0.35 + d * 0.075) / (0.55 + skill * 0.55), off = () => (this.rand() + this.rand() + this.rand() - 1.5) * miss * 1.5;
      const from = [f.x + Math.sin(f.yaw) * 0.45 + Math.cos(f.yaw) * -0.2, f.up + 1.5, f.z + Math.cos(f.yaw) * 0.45 + Math.sin(f.yaw) * 0.2];
      f.slash = this.time;
      this.pitch(seat, 'snow', from, this.arc(from, [p.x + go.x * T * 0.75 + off(), p.y + 1 * this.tallOf(p) + off() * 0.5, p.z + go.z * T * 0.75 + off()], T));
    },
    /* A friend is a snowman close by: go and touch them. */
    rescue(f, seat) {
      let best = null, low = 9;
      for (const s of this.seats) { if (s === seat || s.side !== seat.side || !s.icy || this.standing(s)) continue; const d = Math.hypot(s.icy.x - f.x, s.icy.z - f.z); if (d < low) { low = d; best = s.icy; } }
      return best;
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
