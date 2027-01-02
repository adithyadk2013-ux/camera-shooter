/* Camera Shooter - Race your ghost, new in version 4.5: ordinary waves, but the best game you ever played on that map runs next to
   you as a see-through copy of yourself. You are ahead as long as you have more points than it had at the same moment, and you win
   when you have more than it had in the end.
   Every game of waves that you play alone is written down on this device only: where you were four times a second, and your points.  */
(function (root) {
  const CS = root.CS, { clamp } = CS, { abs, floor, hypot, max, min, round, sin, cos, PI } = Math, TAU = PI * 2;
  /* every: seconds between two steps. long: the longest game it keeps. maps: of how many maps (and difficulties) it remembers one. */
  CS.RACE = { every: 0.25, long: 900, maps: 14, store: 'cs2ghosts' };
  const R = CS.RACE, SIZE = 9;

  /* ---------- a game, step by step ---------- */
  CS.Track = class Track {
    constructor() { this.b = []; this.n = 0; this.points = []; this.waves = []; this.score = 0; this.wave = 1; }
    get long() { return this.n * R.every; }
    /* me: where you are. time: of the game. */
    add(me, time, wave = 1) {
      if (me.score !== this.score) { this.score = me.score; this.points.push([round(time * 10), me.score]); }
      if (wave !== this.wave) { this.wave = wave; this.waves.push([round(time * 10), wave]); }
      if (time > R.long || this.n * R.every > time) return;
      const x = clamp(round(me.x * 100), -32768, 32767) & 65535, z = clamp(round(me.z * 100), -32768, 32767) & 65535, y = clamp(round((me.y || 0) * 20), 0, 1023), yaw = round((((me.yaw % TAU) + TAU) % TAU) / TAU * 256) & 255;
      const gun = me.gun ? max(0, CS.WEAPON_IDS.indexOf(me.gun.id)) : 0, pitch = clamp(round(((me.pitch || 0) + 1.6) * 40), 0, 127);
      do { this.b.push(x & 255, x >> 8, z & 255, z >> 8, y & 255, (y >> 8) | (me.low > 0.3 ? 4 : 0) | (me.alive ? 8 : 0), yaw, gun, pitch); this.n++; } while (this.n * R.every <= time && this.n < 1e4);
    }
    pack() { let s = ''; for (let i = 0; i < this.b.length; i += 3000) s += String.fromCharCode(...this.b.slice(i, i + 3000)); return { b: btoa(s), p: this.points.flat(), w: this.waves.flat(), s: this.score, n: this.wave }; }
    /* What was kept, as long as it makes sense. */
    static read(q) {
      if (!q || typeof q.b !== 'string' || !(q.s > 0)) return null;
      const t = new Track(), pairs = (l) => { const out = []; if (Array.isArray(l)) for (let i = 0; i + 1 < l.length; i += 2) if (Number.isFinite(l[i]) && Number.isFinite(l[i + 1])) out.push([l[i], l[i + 1]]); return out; };
      try { const s = atob(q.b); t.b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) t.b[i] = s.charCodeAt(i); } catch (e) { return null; }
      t.n = floor(t.b.length / SIZE); t.points = pairs(q.p); t.waves = pairs(q.w); t.score = +q.s; t.wave = +q.n || 1;
      return t.n > 3 ? t : null;
    }
    spot(i) {
      const b = this.b, o = clamp(i, 0, this.n - 1) * SIZE, two = (a) => { const v = b[a] | (b[a + 1] << 8); return v > 32767 ? v - 65536 : v; };
      return { x: two(o) / 100, z: two(o + 2) / 100, y: (b[o + 4] | ((b[o + 5] & 3) << 8)) / 20, low: b[o + 5] & 4 ? 1 : 0, alive: Boolean(b[o + 5] & 8), yaw: (b[o + 6] / 256) * TAU, holds: CS.WEAPON_IDS[b[o + 7]] || 'rifle', pitch: b[o + 8] / 40 - 1.6 };
    }
    /* Where it was at that moment, smoothly. over: it was already out by then. */
    at(time, out = {}) {
      const k = time / R.every, i = floor(k), f = k - i, a = this.spot(i), b = this.spot(i + 1), far = hypot(a.x - b.x, a.z - b.z) > 4, m = (p, q) => (far ? p : p + (q - p) * f);
      let turn = b.yaw - a.yaw; if (turn > PI) turn -= TAU; if (turn < -PI) turn += TAU;
      return Object.assign(out, a, { x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), yaw: a.yaw + turn * f, pitch: m(a.pitch, b.pitch), over: i >= this.n - 1 });
    }
    /* Its points at that moment. */
    had(time, list = this.points, or = 0) { const t = time * 10; let n = or; for (const q of list) { if (q[0] > t) break; n = q[1]; } return n; }
    waveAt(time) { return this.had(time, this.waves, 1); }
  };
  /* Keeps the best of each map. kept: { 'arena1': { b, p, w, s, n, t, look, hat, pack } }. Gives back what to keep now. */
  CS.keepTrack = (kept, key, track, more = {}) => {
    const all = kept && typeof kept === 'object' && !Array.isArray(kept) ? { ...kept } : {}, old = all[key];
    if (!(track.score > 0) || track.n < 20 || (old && old.s >= track.score)) return null;
    all[key] = { ...track.pack(), ...more, t: more.t || Date.now() };
    const list = Object.keys(all).sort((a, b) => (all[b].t || 0) - (all[a].t || 0));
    for (const k of list.slice(R.maps)) delete all[k];
    return all;
  };

  if (!CS.View) return;
  const T = root.THREE, $ = (id) => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a);

  /* ================= the game ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    async raceGo() {
      if (this.busy) return;
      this.busy = true;
      try { await this.ready(false); await this.start({ mode: 'survival', play: '', world: this.place, race: true }); } finally { this.busy = false; }
    },
    /* A new game begins, of any kind. */
    raceNew() {
      const { opt, game } = this, alone = opt.mode === 'survival' && !opt.net && !opt.testing && !opt.play && !opt.cup && !this.view.world.real && !CS.MAPS[game.world].made;
      this.race = null; this.view.echo = null; this.track = alone ? new CS.Track() : null;
      if (!alone) return;
      this.trackKey = game.world + (opt.level === undefined ? this.set.level : opt.level);
      if (!opt.race) return;
      const q = CS.store.json(R.store, {})[this.trackKey], ghost = CS.Track.read(q), map = CS.MAPS[game.world].name;
      this.race = { ghost, now: 0, score: 0, won: false, over: false, line: null };
      if (!ghost) { this.hud.banner('No ghost here yet', `Play now. Next time you race against this game on ${map}`, 4.5); return; }
      Object.assign(this.race, { look: Number.isInteger(q.look) ? q.look : this.set.look, hat: q.hat || '', pack: q.pack || '', line: 0 });
      this.hud.banner('Race your ghost', `It got ${ghost.score.toLocaleString('en')} points and reached wave ${ghost.wave}`, 4);
    },
    raceStep(dt) {
      const { game, me, track, race, view } = this;
      if (!track || this.ended) return;
      if (!game.training && game.phase !== 'over') track.add(me, game.time, game.wave || 1);
      if (!race || !race.ghost) return;
      const { ghost } = race, r = race;
      r.pose = ghost.at(game.time, r.pose); r.score = ghost.had(game.time); r.wave = ghost.waveAt(game.time);
      Object.assign(r.pose, { look: r.look, hat: r.hat, pack: r.pack });
      view.echo = r.pose.over ? null : r.pose;
      /* The moment it went down. */
      if (r.pose.over && !r.over) { r.over = true; view.echoGone(r.pose); if (!r.won) this.hud.tip(`This is where your ghost fell, on wave ${ghost.wave}. Get more than ${ghost.score.toLocaleString('en')} points`, 5); }
      if (!r.won && me.score > ghost.score) {
        r.won = true;
        this.hud.banner('You beat your ghost!', `More than ${ghost.score.toLocaleString('en')} points`, 3.4);
        this.sound.play('award', { vol: 1 }); this.buzz([40, 40, 90]); this.bigShow(10);
        this.tally('ghostwins'); this.missions(); this.save();
      }
    },
    /* The game is over, or you leave: the better one is kept for the next time. */
    raceDone() {
      const { track, set } = this;
      this.view.echo = null;
      if (!track || this.training) { this.track = null; return; }
      const all = CS.keepTrack(CS.store.json(R.store, {}), this.trackKey, track, { look: set.look, hat: set.hat || '', pack: set.pack || '' });
      this.track = null;
      if (all) CS.store.set(R.store, JSON.stringify(all));
      if (this.race) this.race.kept = Boolean(all);
    },
    /* The page at the end. */
    raceOver(aim, paid) {
      const { race, me, game } = this, n = (v) => v.toLocaleString('en'), g = race.ghost;
      this.menu.result({
        head: !g ? 'Your first ghost' : race.won ? 'You beat your ghost' : 'Your ghost was better',
        line: !g ? (race.kept ? `This game is your ghost on ${CS.MAPS[game.world].name} now. Play again and race it.` : 'Get some points, and that game becomes your ghost.') : race.won ? `${n(me.score)} to ${n(g.score)} points. From now on this game is your ghost.` : `${n(me.score)} to ${n(g.score)} points. It reached wave ${g.wave}.`,
        facts: [['Score', n(me.score)], ...(g ? [['Your ghost', n(g.score)]] : []), ['Wave', game.wave || 1], ['Kills', me.kills], ['Aim', aim], ['Coins', '+' + n(paid)]], canShare: false,
      });
    },
  });

  /* ================= the ghost ================= */
  const V = CS.View.prototype, { stageThings, restart, dispose } = V;
  Object.assign(V, {
    stageThings(dt) { stageThings.call(this, dt); this.echoStep(dt); },
    restart(game) { this.echo = null; this.echoStep(0); restart.call(this, game); },
    dispose() { this.echo = null; this.echoStep(0); dispose.call(this); },
    echoStep(dt) {
      const p = this.echo, { fx } = this;
      let q = this.echoed;
      if (!p) { if (q) { this.echoed = null; q.body.root.traverse((m) => { if (m.isMesh && m.userData.solid) { m.material = m.userData.solid; m.userData.solid = null; m.castShadow = Boolean(m.userData.cast); } }); this.store(q.body); } return; }
      if (!q) { q = this.echoed = { body: this.borrow('human', p.look), x: p.x, z: p.z, pace: 0, speed: 0, rise: 0 }; q.skin = CS.glass(1.15); q.things = CS.glass(1.15); q.things.uniforms.uK = q.skin.uniforms.uK; }
      const b = q.body, went = hypot(p.x - q.x, p.z - q.z), pal = { id: 'echo', look: p.look, holds: p.holds, yaw: p.yaw, x: p.x, y: p.y, z: p.z, alive: true, mark: 0 };
      b.wear(p.hat, p.look, p.pack); this.arm(b, pal, null);
      q.rise = CS.damp(q.rise, clamp((p.y - (q.y === undefined ? p.y : q.y)) / max(dt, 1e-3), -9, 9), 9, dt); q.y = p.y; q.x = p.x; q.z = p.z;
      if (went < 1) q.pace += went;
      q.speed = CS.damp(q.speed, went / max(dt, 1e-4), 10, dt);
      CS.pose(b, { kind: 'human', flying: abs(q.rise) > 0.9, act: null, look: p.look, pace: q.pace, speed: min(q.speed, 5), state: 'move', t: 0, n: 0, pitch: p.pitch, swipe: -1, low: p.low, lean: this.legs(q, pal, p.yaw + PI, dt) }, this.t);
      b.root.visible = true; b.root.position.set(p.x, p.y, p.z); b.root.rotation.y = p.yaw + PI; b.mesh.rotation.x = 0; b.mesh.position.y = 0;
      /* All of it turns to glass: clothes and the gun too. Thinner the closer you are, so that it never blocks your sight. */
      b.root.traverse((m) => { if (!m.isMesh) return; const now = m.isSkinnedMesh ? q.skin : q.things; if (m.material === now) return; m.userData.solid = m.material; m.userData.cast = m.castShadow; m.castShadow = false; m.material = now; });
      const near = this.me ? hypot(p.x - this.me.x, p.z - this.me.z) : 9; q.skin.uniforms.uK.value = 1.15 * clamp((near - 0.7) / 1.3, 0, 1);
      if (dt && Math.random() < 0.35 * fx.many && near > 1.6) fx.lit.add({ x: p.x + rand(-0.3, 0.3), y: p.y + rand(0.1, 1.5), z: p.z + rand(-0.3, 0.3), vx: 0, vy: 0.3, vz: 0, life: 0.9, size: 0.05, r: 0.5, g: 1, b: 1.8, a: 0.7, cell: 6, spin: 1 });
    },
    echoGone(p) {
      const { fx } = this;
      for (let i = 0; i < 40 * fx.many; i++) { const a = rand(0, TAU), s = rand(0.3, 1.5); fx.lit.add({ x: p.x + sin(a) * 0.25, y: p.y + rand(0.1, 1.7), z: p.z + cos(a) * 0.25, vx: sin(a) * s, vy: rand(0.4, 2), vz: cos(a) * s, life: rand(0.8, 1.6), size: 0.07, r: 0.5, g: 1, b: 1.8, a: 0.9, cell: 6, spin: 2 }); }
      fx.glow(p.x, p.y + 1, p.z, 2.4, [0.5, 1, 1.9], 0.8); this.sound.play('ghostly', { x: p.x, z: p.z, vol: 0.9 });
    },
  });

  /* ================= on the screen ================= */
  Object.assign(CS.Hud.prototype, {
    raceMarks(s, cx, cy, u) {
      const { race: r, me, view } = s, g = this.g;
      if (!r || !r.ghost) return;
      const tall = this.h >= this.w, st = parseFloat((this.safe || (this.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0, y = st + 9 * u, mid = tall ? this.w / 2 + 42 * u : this.w / 2, far = me.score - r.score, wide = (tall ? 66 : 78) * u, gap = (tall ? 62 : 76) * u;
      const box = (x, color, n, name) => {
        g.fillStyle = 'rgba(8,11,12,.45)'; g.fillRect(x - wide / 2 - 2, y - 2, wide + 4, 30 * u + 4); g.fillStyle = color; g.fillRect(x - wide / 2, y, wide, 30 * u);
        g.font = `800 ${round(19 * u)}px Archivo, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(n.toLocaleString('en'), x, y + 22 * u); this.write(name, x, y + 45 * u, 12.5 * u, 650, '#fff');
      };
      box(mid - gap, '#2467c4', me.score, 'You'); box(mid + gap, '#4a8f9c', r.score, 'Ghost');
      this.write((far > 0 ? '+' : '') + far.toLocaleString('en'), mid, y + 20 * u, 15 * u, 800, far >= 0 ? '#8dffa6' : '#ffb39a');
      const e = view.echo, p = e && hypot(e.x - me.x, e.z - me.z) > 1.6 && view.place(e.x, e.y + 2.05, e.z);
      if (p) this.write('Your ghost', p.x, p.y, 13 * u, 700, '#aef0ff');
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
