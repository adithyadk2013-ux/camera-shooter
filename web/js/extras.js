/* Camera Shooter - the rules of what came with version 4.5: the umbrella, the jelly grenade and the invisible cloak.
   No drawing in here: how they look and sound is in extrashow.js.
   An umbrella and a cloak belong to one person, and their own phone decides. A jelly lies on every phone, made from the same
   grenade: everybody bounces on their own phone, the host throws the enemies up, and whoever threw it counts what that does.  */
(function (root) {
  const CS = root.CS, { clamp, wrap } = CS, G = CS.Game.prototype, P = CS.Player.prototype;
  const { sin, cos, hypot, atan2, abs, min, max, PI } = Math;
  /* holds: how much it stops before it turns inside out. wide: how far to the side it still covers you, in radians. fills: seconds
     until it is as good as new, wait: before that begins, torn: seconds until you can open a broken one again. float: how fast you
     come down under it. pace: how fast you walk behind it. */
  CS.BROLLY = { holds: 170, wide: 1.25, fills: 6, wait: 1.2, torn: 5, float: 1.55, pace: 0.86 };
  /* up: how fast you leave it, foe: how fast they do. lasts: seconds, most: how many lie about at once. */
  CS.JELLY = { high: 0.62, lasts: 15, up: 9.6, foe: 8.6, rest: 0.9, most: 5 };
  /* near: this close they notice you anyway. */
  CS.CLOAK = { near: 1.35 };
  const B = CS.BROLLY, J = CS.JELLY;
  const FALL = 14;

  Object.assign(G, {
    stepExtras(dt) { if (this.jellies && this.jellies.length) this.stepJellies(dt); for (const f of this.foes) if (f.boing) this.flyUp(f, dt); },
    clearExtras() { this.jellies = []; for (const f of this.foes) f.boing = null; for (const p of this.players) { p.veil = 0; if (p.brolly) p.brolly.open = false; } },

    /* ================= the jelly ================= */
    addJelly(x, y, z, opt = {}) {
      const q = { x, z, y: this.floorAt(x, z, y + 0.25), t: 0, r: CS.WEAPONS.jelly.radius, wob: 0, dye: abs(Math.round(x * 7 + z * 13)) % 4, met: new Map(), ...opt };
      this.jellies = this.jellies || [];
      if (this.jellies.length >= J.most) this.jellies.shift();
      this.jellies.push(q);
      this.emit('jelly', { jelly: q });
      return q;
    },
    /* The jelly under somebody's feet, if there is one. */
    jellyUnder(x, z, y, more = 0) { return (this.jellies || []).find((q) => q.t > 0.12 && abs(y - q.y) < 0.55 && hypot(q.x - x, q.z - z) < q.r + more) || null; },
    stepJellies(dt) {
      for (const q of this.jellies) {
        q.t += dt; q.wob = max(0, q.wob - dt);
        for (const f of this.foes) {
          const def = CS.ENEMIES[f.kind];
          if (f.dead || f.state === 'rise' || f.kind === 'boss' || f.target || def.flies || def.floats || f.big > 1.3 || f.ice > 0 || f.boing || q.t - (q.met.get(f) || -9) < J.rest) continue;
          if (abs(f.up - q.y) > 0.5 || hypot(f.x - q.x, f.z - q.z) > q.r + def.size * 0.3) continue;
          q.met.set(f, q.t); q.wob = 0.7;
          this.emit('boing', { foe: f, jelly: q });
          /* Only the phone it came from counts what it does, and only the host lets them fly. */
          if (q.mine && f.kind !== 'human') this.hurtFoe(f, q.dmg, { part: 'body', at: [f.x, f.up + 0.5, f.z], dir: [0, 1, 0], by: q.by, weapon: 'jelly' });
          if (!this.host || f.remote || f.dead) continue;
          const a = atan2(f.x - q.x, f.z - q.z) + (this.rand() - 0.5) * 1.4, out = f.kind === 'brute' ? 1 : 2.2 + this.rand() * 1.6, up = J.foe * (f.kind === 'brute' ? 0.62 : 0.85 + this.rand() * 0.3);
          if (f.kind === 'human') { f.vy = J.foe; f.up = max(f.up, q.y) + 0.02; continue; }
          f.hop = f.shove = null;
          f.boing = { vx: sin(a) * out, vz: cos(a) * out, vy: up, spin: 0 };
          this.setState(f, 'stun');
        }
      }
      if (this.jellies.some((q) => q.t > J.lasts)) { for (const q of this.jellies) if (q.t > J.lasts) this.emit('jellygone', { jelly: q }); this.jellies = this.jellies.filter((q) => q.t <= J.lasts); }
    },
    /* Somebody in the air. They cannot bite there. */
    flyUp(f, dt) {
      const h = f.boing, def = CS.ENEMIES[f.kind];
      if (f.dead || f.ice > 0) { f.boing = null; return; }
      f.t = 0;
      f.x += h.vx * dt; f.z += h.vz * dt;
      this.slide(f, def.size * 0.95, f.up);
      h.vy -= FALL * this.pull * dt;
      f.up += h.vy * dt; f.y = f.up;
      const floor = this.floorAt(f.x, f.z, f.up, def.size * 0.9);
      if (h.vy > 0 || f.up > floor) return;
      f.up = f.y = max(0, floor); f.vy = 0; f.boing = null;
      this.emit('plop', { foe: f });
    },

    /* ================= nobody sees you ================= */
    /* Whether somebody under a cloak is hidden from whoever stands at x, z. */
    hidden(p, x, z) { return p.veil > 0 && hypot(p.x - x, p.z - z) > CS.CLOAK.near; },
    /* A bot in a duel shoots at where it saw you last. */
    lostSight(f, p) {
      if (!this.hidden(p, f.x, f.z)) { f.saw = null; return p; }
      f.saw = f.saw || { x: p.x, y: p.y, z: p.z, tall: 1, vx: 0, vz: 0 };
      return f.saw;
    },
  });

  const { clearGadgets } = G;
  G.clearGadgets = function () { clearGadgets.call(this); this.clearExtras(); };

  /* ---------- you ---------- */
  const { step, hurt, fire, useKit, leap, refill, addUtility } = P;
  Object.assign(P, {
    /* Open or close it. */
    shadeUp(on) {
      const b = this.brolly || (this.brolly = { open: false, hp: B.holds, rest: 0 });
      if (b.open === on) return;
      b.open = on; b.rest = on ? 0 : B.wait;
      if (on) { this.aim(false); this.reloading = 0; }
      this.game.emit('brolly', { by: this.id, on });
    },
    unveil() { if (!(this.veil > 0)) return; this.veil = 0; this.game.emit('veil', { by: this.id, on: false }); },

    step(dt, ctl) {
      const b = this.brolly;
      if (b) {
        if (b.open && (!this.alive || !this.kit.def.opens || this.game.phase === 'over' || this.zip)) this.shadeUp(false);
        if (!b.open) { b.rest -= dt; if (b.rest <= 0) { if (b.torn) { b.torn = false; this.game.emit('brollyfixed', {}); } b.hp = min(B.holds, b.hp + (B.holds / B.fills) * dt); } }
      }
      if (this.veil > 0 && (!this.alive || (this.veil -= dt) <= 0)) { this.veil = 0.01; this.unveil(); }
      step.call(this, dt, ctl);
    },
    leap(dt) {
      const { game } = this;
      if (this.shade && !this.grounded && !this.flying) {
        const g = FALL * game.pull * dt;
        if (this.vy - g < -B.float) this.vy = min(-B.float, this.vy + 42 * dt) + g;
        if (!this.floating && this.vy < 0) { this.floating = true; game.emit('floating', { by: this.id, high: this.y - game.floorAt(this.x, this.z, this.y) }); }
      }
      leap.call(this, dt);
      if (this.grounded) this.floating = false;
      if (this.grounded && this.alive && game.jellies && game.jellies.length && !this.big) {
        const q = game.jellyUnder(this.x, this.z, this.y);
        if (q) {
          if (this.skidding > 0) this.endSkid();
          this.vy = J.up * Math.sqrt(game.pull); this.grounded = false; this.on = null; this.off = 1; this.hopped = 0; this.wish = 0; q.wob = 0.7;
          game.emit('boing', { by: this.id, me: true, jelly: q });
        }
      }
    },
    hurt(dmg, x, z, by) {
      const b = this.brolly, { game } = this;
      if (!b || !b.open || !this.alive || this.away || this.safe > 0 || (x === this.x && z === this.z) || x === undefined || abs(wrap(atan2(x - this.x, z - this.z) - this.yaw - PI)) > B.wide) { hurt.call(this, dmg, x, z, by); return; }
      if (game.phase === 'over' || (game.mode !== 'survival' && game.phase !== 'fight')) return;
      const n = max(1, Math.round(dmg * (game.mode === 'survival' ? CS.LEVELS[game.level].dmg : 1))), stops = min(n, b.hp);
      b.hp -= stops;
      game.emit('shaded', { n: stops, x, z });
      if (b.hp > 0) return;
      /* Inside out. What was too much for it goes through. */
      b.hp = 0; b.torn = true; this.shadeUp(false); b.rest = B.torn;
      game.emit('brollytorn', {});
      if (n > stops) hurt.call(this, n - stops, x, z, by);
    },
    fire(ray, slack) {
      /* You cannot shoot through your own umbrella. */
      if (this.shade) { this.shadeUp(false); this.cool = max(this.cool, 0.16); return false; }
      const done = fire.call(this, ray, slack);
      if (done) this.unveil();
      return done;
    },
    useKit(ray) {
      const { kit, game } = this, { def } = kit;
      if (!def.opens && !def.veils) { const done = useKit.call(this, ray); if (done && def.dmg) this.unveil(); return done; }
      this.calm();
      if (!this.alive || this.kitCool > 0 || game.phase === 'over' || (game.mode !== 'survival' && game.phase !== 'fight')) return false;
      if (def.opens) {
        const b = this.brolly;
        if (b && b.torn) { this.kitCool = 0.3; game.emit('nobrolly', { left: b.rest }); return false; }
        this.kitCool = def.rate;
        this.shadeUp(!(b && b.open));
        return true;
      }
      if (kit.count <= 0) { game.emit('nokit', { id: kit.id }); return false; }
      if (this.veil > 0.5) return false;
      kit.count--; this.kitCool = def.rate; this.veil = def.veils;
      game.emit('veil', { by: this.id, on: true });
      return true;
    },
    refill(spot) { refill.call(this, spot); this.veil = 0; this.brolly = null; this.floating = false; },
    addUtility(n) { if (this.kit.def.opens && this.brolly) { this.brolly.hp = B.holds; this.brolly.torn = false; } addUtility.call(this, n); },
  });
  /* shade: you hold an open umbrella. 1 in front of you, 2 above your head. */
  Object.defineProperty(P, 'shade', { configurable: true, get() { const b = this.brolly; return !b || !b.open ? 0 : this.grounded || this.y - this.game.floorAt(this.x, this.z, this.y) < 0.5 ? 1 : 2; } });
  CS.brollyLeft = (p) => (p.brolly ? clamp(p.brolly.hp / B.holds, 0, 1) : 1);
})(typeof window === 'undefined' ? globalThis : window);
