/* Camera Shooter - how it looks and sounds when things come alive: the museum at night, the carts of the gold mine and the lucky boxes of the pixel world. The rules are in alive.js. */
(function () {
  const CS = window.CS, { clamp, lerp, damp } = CS, { sin, cos, atan2, abs, hypot, PI, max, min } = Math, TAU = PI * 2, rand = (a, b) => a + Math.random() * (b - a);
  const N = CS.NIGHT, L = CS.LIVING, V = CS.View.prototype, { update, restart } = V, ease = (k) => k * k * (3 - 2 * k), part = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

  Object.assign(V, {
    restart(game) { this.coins = null; this.cartFar = new Map(); restart.call(this, game); },
    update(dt, me, o) {
      update.call(this, dt, me, o);
      const g = this.game; if (!g) return;
      if (this.world.living && g.exhibits) this.showNight(g, dt);
      if (g.rails) this.showCarts(g, dt, me);
      if (g.boxes && g.boxes.length) this.showBoxes(g, dt);
    },

    /* ---------- the museum ---------- */
    showNight(g, dt) {
      const { world: w, fx } = this, on = g.awake, tell = g.exhibits.length && !on && g.nightLeft < N.tell ? 1 - g.nightLeft / N.tell : 0;
      w.alive = damp(w.alive, on ? 1 : 0, on ? 2.6 : 1.4, dt);
      const go = w.alive, lit = go > 0.08 || (tell > 0 && sin(this.t * 31) * sin(this.t * 13) > 0.1), all = [...g.players.filter((p) => p.alive !== false && !p.away), ...g.foes.filter((f) => !f.dead && f.state !== 'rise')];
      w.living.forEach((b, i) => {
        const q = g.exhibits[i], { at, n } = q && on ? g.nightAt(q) : { at: -1, n: 0 }, d = L[b.kind], rot = b.p.rot || 0; b.eyes.visible = lit;
        /* Whoever is closest gets looked at. */
        let best = null, far = 11; for (const p of all) { const r = hypot(p.x - b.p.x, p.z - b.p.z); if (r < far) { far = r; best = p; } }
        const look = best && go > 0.05 ? clamp(CS.wrap(atan2(best.x - b.p.x, best.z - b.p.z) - rot), -1.25, 1.25) * go : 0; b.look = damp(b.look || 0, look, 6, dt);
        if (b.kind === 'bigrex') {
          const back = at < 0 ? 0 : ease(part(at, 0.1, d.at - 0.12)) * (1 - part(at, d.at - 0.12, d.at)), snap = at < 0 ? 0 : ease(part(at, d.at - 0.12, d.at)) * (1 - ease(part(at, d.at + 0.15, d.at + 0.7))), open = at < 0 ? 0 : part(at, 0.1, 0.4) * (1 - part(at, d.at - 0.05, d.at + 0.02)), reach = best ? clamp(far - 2.4, 0.2, 1.7) : 0.8, s = sin(b.look), c = cos(b.look);
          b.head.position.set(s * (snap * reach - back * 0.35), 2.96 + back * 0.25 - snap * 1.35 + go * sin(this.t * 1.7) * 0.05, 1.62 - 0.3 * go * (1 - c) + c * (snap * reach - back * 0.35));
          b.head.rotation.set(0.16 * (1 - go) - back * 0.3 + snap * 0.62 + go * sin(this.t * 1.1) * 0.05, b.look, go * sin(this.t * 0.8) * 0.06); b.jaw.rotation.x = 0.06 + open * 0.62 + go * 0.08 * (1 + sin(this.t * 2.3));
          if (lit) for (const e of [1, -1]) { const a = rot + b.look; fx.glow(b.p.x + sin(rot) * 1.62 + sin(a) * 0.4 + cos(a) * e * 0.2, 3.25 - snap * 1.3, b.p.z + cos(rot) * 1.62 + cos(a) * 0.4 - sin(a) * e * 0.2, 0.5, [0.3, 1.3, 2.2], 0.5 * max(go, 0.5)); }
          return;
        }
        /* A knight lifts his axe, swings it all the way round, and stands still again as if nothing happened. */
        const wind = at < 0 ? 0 : ease(part(at, 0.1, d.at - 0.25)) * (1 - part(at, d.at - 0.15, d.at)), spin = at < 0 ? 0 : ease(part(at, d.at - 0.2, d.at + 0.35));
        b.man.rotation.y = -0.7 * wind + spin * TAU + b.look * 0.25 * (at < 0 || spin >= 1 ? 1 : 0); b.man.position.y = 0.35 + 0.05 * sin(PI * clamp(spin, 0, 1)); b.head.rotation.y = b.look * 0.9 * (1 - sin(PI * clamp(spin, 0, 1))); b.head.rotation.z = go * sin(this.t * 1.3 + i) * 0.05; b.arms.rotation.x = -0.35 * wind + 0.12 * sin(PI * clamp(spin, 0, 1));
        if (at > 0 && at < d.at) { if (far < 7) fx.warn({ x: b.p.x, y: 0.02, z: b.p.z }, d.reach, at / d.at); }
        if (spin > 0.02 && spin < 0.98) { const a = rot + b.man.rotation.y; for (let e = 0; e < 3; e++) fx.glow(b.p.x + sin(a - e * 0.22) * 1.55, 1.35, b.p.z + cos(a - e * 0.22) * 1.55, 0.7 - e * 0.15, [0.5, 0.8, 1.2], 0.45); }
      });
      this.showPaintings(g, dt, on);
     
    },
    /* The wind comes right out of the picture, with leaves in it. */
    showPaintings(g, dt, on) {
      const { world: w, fx } = this, list = g.exhibits.filter((q) => q.kind === 'stormart'), d = L.stormart; if (!w.art || !w.artOf) return;
      const col = w.art.geometry.attributes.color; let changed = false;
      list.forEach((q, i) => {
        const { at, n } = on ? g.nightAt(q) : { at: -1, n: 0 }, s = (n + q.look) % 2 ? -1 : 1, blow = at >= d.at && at < d.at + d.lasts, soon = at >= 0 && at < d.at ? at / d.at : 0;
        for (const e of [0, 1]) { const mine = (e ? -1 : 1) === s && (blow || soon), v = mine ? 1 + (blow ? 0.9 + 0.35 * sin(this.t * 22) : soon * 0.8) : 1, from = w.artOf[i][e]; if (abs(col.getX(from) - v) > 0.01) { for (let c = 0; c < 4; c++) col.setXYZ(from + c, v, v, v); changed = true; } }
        if (!blow || !dt) return;
        const wx = cos(q.rot) * s, wz = -sin(q.rot) * s;
        for (let c = 0; c < 2; c++) { const u = rand(-1.05, 1.05), y = rand(0.7, 2.0), x = q.x + wx * 0.25 - wz * u, z = q.z + wz * 0.25 + wx * u; fx.puff(x, y, z, [wx * 7.5, rand(-0.3, 0.5), wz * 7.5], 1, [0.55, 0.66, 0.8], 0.5, 0.75, 0.3); if (Math.random() < 0.5) fx.spark(x, y, z, [wx, 0.05, wz], 1, c ? [0.7, 0.5, 0.15] : [0.4, 0.8, 1.2], 9); }
        this.sound.play('gale', { x: q.x, z: q.z, vol: 1, gap: 1.1, far: 24 });
      });
      if (changed) col.needsUpdate = true;
    },
    on_strikes() { for (let i = 0; i < 3; i++) setTimeout(() => { if (this.game && !this.gone) this.sound.play('gong', { vol: 0.55, rate: 0.72, echo: true }); }, i * 720); if (this.me && this.me.alive && (this.nights = (this.nights || 0) + 1) < 6) this.hud.tip('The clock strikes. Something moves!', 2.4); },
    on_wakes({ on }) {
      const g = this.game; if (!on) { this.sound.play('gong', { vol: 0.35, rate: 1.1 }); return; }
      for (const q of g.exhibits) { if (q.kind === 'bigrex') { this.sound.play('roar', { x: q.x, z: q.z, vol: 1.1, rate: 0.75, far: 60, echo: true }); this.fx.shakeAt(q.x, q.z, 0.4); } this.fx.puff(q.x, 1.4, q.z, [0, 0.8, 0], 5, [0.5, 0.52, 0.6], 0.5, 0.7, 1); }
    },
    on_chop({ q }) { this.sound.play('swish', { x: q.x, z: q.z, vol: 1.1, rate: 0.6, far: 26 }); this.sound.play('clang', { x: q.x, z: q.z, vol: 0.45, rate: 0.8, far: 22 }); this.fx.spark(q.x, 1.3, q.z, [0, 0.3, 0], 8, [1.2, 1.1, 0.8], 5); },
    on_snap({ q, x, z, caught }) { this.sound.play('crack', { x, z, vol: 1, rate: 0.7, far: 30 }); this.sound.play('snarl', { x: q.x, z: q.z, vol: 0.9, rate: 0.6, far: 34 }); if (caught) { this.fx.shakeAt(x, z, 0.5); this.fx.puff(x, 0.5, z, [0, 1, 0], 6, [0.5, 0.5, 0.55], 0.5, 0.5, 1.4); } },
    on_blown() { this.fx.shake = max(this.fx.shake || 0, 0.12); },

    /* ---------- the carts ---------- */
    cartAt(key, at, v, dt) {
      const m = this.fx.thing(key, 'minecart'), { 0: x, 1: y, 2: z, 3: yaw, 4: steep } = at, shake = min(1, v / 8);
      m.rotation.order = 'YXZ'; m.position.set(x, y + 0.13 + shake * 0.008 * sin(this.t * 41), z); m.rotation.set(-steep, yaw, shake * 0.012 * sin(this.t * 33)); void dt; return m;
    },
    showCarts(g, dt, me) {
      const { rails } = g, old = this.cartFar || (this.cartFar = new Map());
      /* The ones that wait. An empty stop gets a new one, which rolls in by itself. */
      for (const c of g.carts) { if (c.off > 1.8) continue; const d = c.d - 5.2 * ease(c.off / 1.8); this.cartAt('cart' + c.n, rails.at(d), c.off > 0 ? 3 : 0, dt); if (c.off > 0 && dt) this.sound.play('whirl', { x: rails.at(d)[0], z: rails.at(d)[2], vol: 0.3, rate: 0.6, gap: 0.35, far: 16 }); }
      /* The ones with somebody in them. */
      const ride = (key, x, z, d) => {
        const at = d === undefined ? CS.cartOf(g, x, z) : rails.at(d); if (!at) return; const q = old.get(key) || { x: at[0], z: at[2], far: 0, v: 0 }, step = hypot(at[0] - q.x, at[2] - q.z);
        if (dt) { q.v = damp(q.v, min(14, step / dt), 8, dt); q.far += step; } q.x = at[0]; q.z = at[2]; q.seen = this.t; old.set(key, q); this.cartAt('ride' + key, at, q.v, dt);
        if (q.far > 1.5) { q.far = 0; const mine = d !== undefined; this.sound.play('clack', { ...(mine ? {} : { x: q.x, z: q.z, far: 26 }), vol: 0.4 + q.v * 0.02, rate: 0.6 + q.v * 0.02, gap: 0.05 }); }
        if (dt && q.v > 7 && Math.random() < 0.5) { const s = Math.random() < 0.5 ? 1 : -1, a = at[3]; this.fx.spark(at[0] + cos(a) * s * 0.33 - sin(a) * 0.4, at[1] + 0.16, at[2] - sin(a) * s * 0.33 - cos(a) * 0.4, [-sin(a), 0.35, -cos(a)], 2, [2.2, 1.2, 0.3], 3.5); }
      };
      for (const p of g.players) { if (p.me && p !== this.me) continue; if (p.zip && p.zip.cart) ride('me', p.x, p.z, p.zip.d); else if (p.cart && p.alive !== false) ride(p.id || 'you', p.x, p.z); }
      for (const f of g.foes) if (f.cart && !f.dead) ride(f.id || 'foe', f.x, f.z);
      if (me && me.alive && !me.zip && me.nearZip && g.phase !== 'over') { const near = g.carts.some((c) => c.off <= 0 && hypot(me.x - rails.at(c.d)[0], me.z - rails.at(c.d)[2]) < CS.CART.grab + 0.6); if (near && this.t > (this.cartTip || 0)) { this.cartTip = this.t + 7; this.hud.tip(this.jumpWord ? `A cart! ${this.jumpWord}: get in` : 'A cart! Jump: get in', 2.2); } }
    },
    on_cart({ by, on }) { const mine = this.me && by === this.me.id; if (mine) { this.sound.play(on ? 'clunk' : 'step1', { vol: 0.8, rate: on ? 0.8 : 1 }); if (on) this.fx.shake = max(this.fx.shake || 0, 0.15); } },
    on_rammed({ foe: f }) { this.sound.play('clang', { x: f.x, z: f.z, vol: 1, rate: 0.7, far: 34 }); this.fx.spark(f.x, (f.up || 0) + 0.9, f.z, [0, 0.6, 0], 14, [2, 1.3, 0.4], 6); this.fx.shakeAt(f.x, f.z, 0.3); },

    /* ---------- lucky boxes ---------- */
    showBoxes(g, dt) {
      const { fx } = this;
      for (const b of g.boxes) { const hop = b.hit < 0.28 ? sin((b.hit / 0.28) * PI) * 0.3 : 0, full = !b.back, m = fx.thing('lucky' + b.n, full ? 'luckybox' : 'luckyused'); m.position.set(b.x, b.y + 0.375 + hop, b.z); m.scale.setScalar(1 + hop * 0.25); m.rotation.y = 0; if (full && Math.random() < dt * 0.8) fx.spark(b.x + rand(-0.4, 0.4), b.y + rand(0.1, 0.7), b.z + rand(-0.4, 0.4), [0, 1, 0], 1, [2, 1.6, 0.4], 0.6); }
      const list = this.coins || []; for (const c of list) { c.t += dt; const k = c.t / 0.75, m = fx.thing('coin' + c.id, 'pixcoin'); m.position.set(c.x, c.y + sin(min(1, k) * PI * 0.62) * 1.25, c.z); m.rotation.y = Math.floor(c.t * 18) * (PI / 4); m.scale.setScalar(1.35 * (1 - part(k, 0.85, 1)) + 0.01); } this.coins = list.filter((c) => c.t < 0.75);
    },
    on_bonk({ box: b, full }) { this.sound.play(full ? 'coin' : 'clunk', { x: b.x, z: b.z, vol: full ? 0.9 : 0.7, rate: full ? 1.15 : 0.9, far: 26 }); this.fx.shake = max(this.fx.shake || 0, 0.1); },
    on_luckyhit({ box: b }) { (this.coins = this.coins || []).push({ x: b.x, y: b.y + 0.85, z: b.z, t: 0, id: b.n + '-' + b.got }); this.fx.spark(b.x, b.y + 0.9, b.z, [0, 1, 0], 18, [2.2, 1.7, 0.4], 5); },
    on_boxfull({ box: b }) { this.fx.spark(b.x, b.y + 0.4, b.z, [0, 0.4, 0], 10, [2, 1.6, 0.4], 2.5); this.sound.play('twinkle', { x: b.x, z: b.z, vol: 0.35, far: 18 }); },
  });

  /* ================= in the game ================= */
  const GIVES = { ammo: 'Ammo!', health: 'Health!', utility: 'One more to throw!' };
  (CS.ADDONS = CS.ADDONS || []).push({
    on_cart({ by, on, far }) { if (by !== this.me.id) return; if (!on) { if (far > 90) this.hud.tip('All the way round!', 2); return; } this.tally('carts'); this.buzz(40); this.missions(); if ((this.set.more.carts || 0) < 4) this.hud.tip('Hold on! Jump to get out', 2.4); },
    on_rammed({ by }) { if (by === this.me.id) this.buzz(50); },
    on_bonk({ full }) { this.buzz(full ? 35 : 15); if (!full) this.hud.tip('Empty. Come back a little later', 1.3); },
    on_luckyhit({ gives }) { this.hud.tip(GIVES[gives] || 'Lucky!', 1.3); },
    on_blown() { this.buzz(60); if ((this.blowns = (this.blowns || 0) + 1) < 3) this.hud.tip('The painting blows you away!', 1.6); },
  });
})();
