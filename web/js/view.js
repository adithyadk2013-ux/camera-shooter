/* Camera Shooter - turns what happens in the rules into what you see and hear. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp, damp, lerp } = CS;
  const pick = (list) => list[Math.floor(Math.random() * list.length)], rand = (a, b) => a + Math.random() * (b - a);

  CS.makeRenderer = function (canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0);
    r.autoClear = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    return r;
  };

  /* Everything that walks and moans. What their eyes shine like. */
  const WALKERS = ['zombie', 'runner', 'spitter', 'riot', 'leaper', 'exploder', 'medic', 'splitter', 'mini'];
  const EYES = { drone: [0.25, 1, 1.5], zombie: [1.5, 0.95, 0.25], riot: [1.5, 0.95, 0.25], spitter: [0.75, 1.5, 0.15], leaper: [0.95, 0.35, 1.6], exploder: [1.9, 0.75, 0.1], ghost: [0.25, 0.9, 1.2], medic: [0.25, 1.4, 0.7], splitter: [0, 0, 0], mini: [0, 0, 0] };
  const VOICE = { ghost: ['ghostly'], splitter: ['squelch'], mini: ['squelch'], exploder: ['gurgle', 'moan2'] };

  /* What the jelly is made of. */
  const JAM = [[0.12, 0.6, 0.2], [0.7, 0.14, 0.42], [0.1, 0.42, 0.75]];

  CS.View = class View {
    /* opt: { renderer, kind, game, quality, sound, hud, wear, paint, parts, edge } */
    constructor(opt) {
      Object.assign(this, opt);
      /* On a map somebody made: which of ours it looks like. */
      this.base = CS.baseOf(this.kind);
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(62, 1, 0.06, 230);
      this.camera.rotation.order = 'YXZ';
      this.world = new CS.World({ scene: this.scene, renderer: this.renderer, kind: this.kind, game: this.game, quality: this.quality });
      this.fx = new CS.Fx({ scene: this.scene, world: this.world, quality: this.quality });
      this.arms = new CS.Arms(this.wear, this.paint, this.parts, this.edge);
      this.pool = {};
      this.extras = new Map();
      this.bodies = new Map();
      this.peers = new Map();
      this.dead = [];
      this.eye = new T.Vector3(0, 1.45, 0);
      this.t = 0;
      this.zoom = 1;
      this.roll = 0;
      this.v = new T.Vector3();
      this.w = new T.Vector3();
      this.fovBase = 62;
      this.steps = 0;
      this.beatIn = 0;
      this.world.onThunder = (wait) => setTimeout(() => this.sound.play('thunder', { vol: rand(0.5, 1), vary: 0.3, gap: 1 }), wait * 1000);
      this.listen(this.game);
    }

    /* Less detail, in the middle of a game. */
    trim(level) { this.quality = level; this.world.trim(level); }

    listen(game) {
      this.game = game;
      game.on((type, d) => { if (this.game === game && this['on_' + type]) this['on_' + type](d); });
    }
    /* Same place, new game. */
    restart(game) {
      for (const [, b] of this.bodies) this.store(b);
      for (const [, b] of this.peers) this.store(b.body);
      for (const d of this.dead) this.store(d.body);
      this.bodies.clear();
      this.peers.clear();
      this.dead = [];
      this.lying(false);
      if (this.actor) { this.store(this.actor); this.actor = null; }
      this.watchK = this.stage = 0;
      this.clearThings();
      for (const [, m] of this.world.barrels) m.visible = true;
      this.fx.holes.wipe(); this.fx.splats.wipe();
      this.listen(game);
    }
    /* A new round: the fallen are cleared away. */
    sweep() { for (const d of this.dead) this.store(d.body); this.dead = []; for (const [, b] of this.bodies) this.store(b); this.bodies.clear(); this.peers.forEach((q) => { q.fallen = 0; }); this.fall = this.watchK = 0; this.lying(false); }

    resize(w, h, ratio) {
      this.size = { w, h };
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      /* Wide screens see more to the sides, tall ones more up and down. */
      this.fovBase = w > h ? 62 : 74;
      if (this.kind === 'camera') this.fovBase = this.lens(w, h);
    }
    /* Match the phone's own camera: about 66 degrees along its long side. */
    lens(w, h) {
      const video = this.video, long = Math.tan((66 * Math.PI) / 360);
      const vw = (video && video.videoWidth) || (w > h ? 16 : 9), vh = (video && video.videoHeight) || (w > h ? 9 : 16);
      const tall = vh >= vw ? long : (long * vh) / vw, cover = Math.max(w / vw, h / vh), seen = h / (vh * cover);
      return (Math.atan(tall * seen) * 360) / Math.PI;
    }

    /* ---------- bodies are reused, never thrown away mid-fight ---------- */
    /* A big one looks like the place it comes from. */
    lookOf(f) { return f.kind === 'boss' ? Math.max(0, CS.PLACES.indexOf(f.base || this.base)) : f.look; }
    borrow(kind, look) {
      const list = this.pool[kind] || (this.pool[kind] = []), want = CS.buildModel(kind, look);
      const i = list.findIndex((b) => b.mesh.geometry === want);
      const b = i >= 0 ? list.splice(i, 1)[0] : new CS.Body(kind, look);
      b.asked = look; b.burns = undefined;
      b.own.uGone.value = 0;
      b.own.uFlash.value = 0;
      b.own.uIce.value = 0;
      b.mesh.rotation.set(0, 0, 0);
      b.mesh.position.set(0, 0, 0);
      b.mesh.scale.setScalar(b.size);
      if (kind === 'ghost') b.mesh.material.opacity = 0.2;
      b.root.visible = true;
      this.scene.add(b.root);
      return b;
    }
    store(b) { this.scene.remove(b.root); (this.pool[b.kind] = this.pool[b.kind] || []).push(b); }
    /* Build one of everything early, so nothing hitches when it first shows up. */
    /* have: the weapons this player owns. The others are only built if they are ever picked up. */
    warm(have = CS.WEAPON_IDS) {
      const made = ['zombie', 'zombie', 'runner', 'drone', 'brute', 'boss', 'human', 'spitter', 'riot', 'leaper', 'exploder', 'ghost', 'medic', 'splitter'].map((k, i) => this.borrow(k, this.lookOf({ kind: k, look: i })));
      made.forEach((b, i) => { b.root.position.set((i - 6) * 1.4, 0, -9); b.own.uGone.value = 0.2; });
      for (const id of have) if (CS.WEAPONS[id].slot !== 'utility') this.arms.gun(id); else this.arms.kit(id);
      for (const id in this.arms.guns) this.arms.guns[id].root.visible = true;
      this.fx.blast(0, -50, 0, 1);
      this.fx.update(0.001, this.eye);
      this.renderer.compile(this.scene, this.camera);
      this.arms.light(this.world, null, this.camera);
      this.renderer.compile(this.arms.scene, this.arms.camera);
      for (const id in this.arms.guns) this.arms.guns[id].root.visible = false;
      made.forEach((b) => this.store(b));
      for (const p of this.fx.rubble.list) if (p) p.life = 0;
      this.fx.boom = this.fx.shake = 0;
      this.fx.splats.wipe();
    }

    /* ================= events ================= */

    on_spawn({ foe: f }) {
      this.bodies.set(f, this.borrow(f.kind, this.lookOf(f)));
      if (f.quiet) return;
      if (f.kind === 'ghost') { this.fx.puff(f.x, 0.4, f.z, [0, 0.5, 0], 5, [0.42, 0.55, 0.65], 0.4, 0.25); this.sound.play('ghostly', { x: f.x, z: f.z, vol: 0.8 }); return; }
      if (f.kind === 'mini') { this.sound.play('squelch', { x: f.x, z: f.z, vol: 0.8, rate: 1.6 }); return; }
      if (WALKERS.includes(f.kind)) { if (!this.world.real) this.fx.dirt(f.x, f.z, 1); this.sound.play('crumble', { x: f.x, z: f.z, vol: 0.8 }); }
      if (f.kind === 'drone') this.sound.play('charge', { x: f.x, z: f.z, vol: 0.25, rate: 0.6 });
    }
    on_land({ foe: f }) { this.fx.slam(f.x, f.z, f.kind === 'boss' ? 4.6 : 2.6); this.sound.play('slam', { x: f.x, z: f.z, vol: 1.3, echo: true, far: 40 }); if (f.kind === 'boss') this.sound.play('roar', { vol: 1, echo: true, gap: 1 }); }
    on_windup({ foe: f }) {
      if (f.kind === 'spitter' && f.state === 'charge') { this.sound.play('gurgle', { x: f.x, z: f.z, vol: 1 }); return; }
      if (f.kind === 'leaper' && f.state === 'charge') { this.sound.play('snarl', { x: f.x, z: f.z, vol: 1, rate: 1.35 }); return; }
      if (f.kind === 'exploder' && f.state === 'charge') { this.sound.play('fuse', { x: f.x, z: f.z, vol: 1.3, vary: 0 }); return; }
      if (f.kind === 'medic' && f.state === 'charge') { this.sound.play('hymn', { x: f.x, z: f.z, vol: 0.5, rate: 2.2 }); return; }
      if (f.kind === 'ghost') { this.sound.play('ghostly', { x: f.x, z: f.z, vol: 1.1, rate: 1.7 }); return; }
      if (f.state === 'charge') { this.sound.play('charge', { x: f.x, z: f.z, vol: 0.55 }); return; }
      const id = WALKERS.includes(f.kind) ? 'snarl' : 'grunt';
      this.sound.play(id, { x: f.x, z: f.z, vol: 0.8, rate: f.kind === 'zombie' || f.kind === 'riot' ? 0.76 : f.kind === 'boss' ? 0.62 : 1 });
    }
    on_roar({ foe: f }) { this.sound.play('roar', { x: f.x, z: f.z, vol: 1.6, far: 60, echo: true }); this.fx.shakeAt(f.x, f.z, 0.7); }
    on_strike({ foe: f, slam }) {
      if (slam) { const s = f.kind === 'boss' ? 1.4 : 0.8; this.fx.slam(f.x + Math.sin(f.yaw) * s, f.z + Math.cos(f.yaw) * s, slam, Math.max(0, f.y)); this.sound.play('slam', { x: f.x, z: f.z, vol: 1.2, echo: true, far: 40 }); }
      else this.sound.play('swish', { x: f.x, z: f.z, vol: 0.6, rate: 0.8 });
    }
    on_quake({ foe: f }) { this.fx.slam(f.x, f.z, 4, Math.max(0, f.up)); this.sound.play('slam', { x: f.x, z: f.z, vol: 1.6, rate: 0.7, echo: true, far: 60 }); this.sound.play('crumble', { x: f.x, z: f.z, vol: 1.3, rate: 0.6, far: 50 }); this.fx.shakeAt(f.x, f.z, 1); }
    on_leap({ foe: f }) { if (f.kind !== 'boss') { this.fx.dirt(f.x, f.z, 0.5); this.sound.play('hop', { x: f.x, z: f.z, vol: 1, rate: 0.8 }); this.sound.play('shriek', { x: f.x, z: f.z, vol: 0.55, rate: 1.4 }); return; } this.fx.dirt(f.x, f.z, 1.6); this.sound.play('hop', { x: f.x, z: f.z, vol: 1.6, rate: 0.5, far: 40 }); this.sound.play('snarl', { x: f.x, z: f.z, vol: 1.3, rate: 0.55, far: 40 }); }
    /* The healer: a ring runs out, and a green thread to everybody it reaches. */
    on_mend({ foe: f, list }) {
      this.sound.play('heal', { x: f.x, z: f.z, vol: 1, rate: 0.8 });
      this.fx.mended(f.x, f.y + 1, f.z, CS.ENEMIES.medic.mends);
      for (const q of list.slice(0, 8)) { const h = q.y + CS.ENEMIES[q.kind].height * 0.55; this.fx.beam([f.x, f.y + 1.9, f.z], [q.x, h, q.z], [0.3, 1.9, 0.8]); this.fx.plus(q.x, q.y + 0.5, q.z, 5); }
    }
    on_pounced({ foe: f }) { if (f.up < 0.1) this.fx.dirt(f.x, f.z, 0.6); this.sound.play('step2', { x: f.x, z: f.z, vol: 1, rate: 0.7 }); }
    /* The plate stopped it. */
    on_plated({ at, by }) { this.fx.spark(at[0], at[1], at[2], [0, 0.4, 0], 7, [2.4, 1.9, 1], 5); this.sound.play('clang', { x: at[0], z: at[2], vol: 0.55, rate: 1.5, vary: 0.2, gap: 0.05 }); if (by === undefined || by === (this.me && this.me.id)) this.hud.stopped(); }
    on_lift({ solid: s, go }) { this.sound.play(go === 'up' || go === 'down' ? 'hum' : 'clunk', { x: s.x, z: s.z, vol: go === 'low' ? 0.4 : 0.7, rate: go === 'up' ? 0.5 : go === 'down' ? 0.42 : 0.8 }); }
    on_door({ solid: s, open }) { this.sound.play('rack', { x: s.x, z: s.z, vol: 1, rate: open ? 0.5 : 0.42 }); }
    on_thud({ solid: s }) { this.sound.play('clang', { x: s.x, z: s.z, vol: 1, rate: 0.55, far: 40 }); this.fx.puff(s.x, 1, s.z, [0, 0.2, 0], 2, [0.3, 0.28, 0.25], 0.25, 0.3); }
    on_broken({ solid: s }) { this.sound.play('crash', { x: s.x, z: s.z, vol: 1.1, far: 45, echo: true }); this.fx.puff(s.x, 1.1, s.z, [0, 0.4, 0], 8, [0.32, 0.3, 0.27], 0.5, 0.5); }
    on_zip({ by, on }) { if (by !== (this.me && this.me.id)) return; this.sound.play(on ? 'clunk' : 'step1', { vol: 0.7 }); if (on) this.sound.play('zip', { vol: 0.6 }); }
    /* Somebody was caught: the old body is swapped for a green one, in a cloud. */
    on_turned({ seat, first, mine }) {
      const f = mine ? this.me : seat.f;
      if (f) { this.fx.puff(f.x, 1, f.z, [0, 0.4, 0], 10, [0.25, 0.42, 0.1], 0.6, 0.8); this.fx.spark(f.x, 1.2, f.z, [0, 1, 0], 16, [0.9, 2.2, 0.2], 4); }
      this.sound.play('roar', mine ? { vol: first ? 1 : 0.8, rate: 1.3 } : { x: f ? f.x : 0, z: f ? f.z : 0, vol: 0.8, rate: 1.4, far: 50 });
    }
    on_level() { this.sound.play('level', { vol: 0.8 }); }
    on_foeslash({ foe: f }) { f.slash = this.game.time; this.sound.play('swish', { x: f.x, z: f.z, vol: 0.8, rate: f.look === CS.TEAM.zed ? 0.7 : 1.2 }); if (f.look === CS.TEAM.zed) this.sound.play('snarl', { x: f.x, z: f.z, vol: 0.6, gap: 0.4 }); }
    on_chilled() { this.sound.play('freeze', { vol: 0.6 }); this.hud.tip('Snow! You are slow for a moment', 1.6); }
    on_bolt({ bolt: b }) { if (b.kind === 'plate') this.sound.play('swish', { x: b.x, z: b.z, vol: 1, rate: 1.3, gap: 0.05 }); else if (b.kind === 'book') this.sound.play('swish', { x: b.x, z: b.z, vol: 1, rate: 0.8, gap: 0.05 }); else if (b.kind === 'spit') this.sound.play('spit', { x: b.x, z: b.z, vol: 1.1 }); else if (b.kind === 'snow') this.sound.play('swish', { x: b.x, z: b.z, vol: 1.2, rate: 0.6 }); else if (b.kind === 'laser') this.sound.play('raygun', { x: b.x, z: b.z, vol: 0.55, rate: 1.3, gap: 0.07 }); else if (b.kind === 'orb') this.sound.play('zap', { x: b.x, z: b.z, vol: 0.8, rate: 0.55, gap: 0.2 }); else if (b.kind === 'plasma') this.sound.play('zap', { x: b.x, z: b.z, vol: 0.6 }); else if (b.kind === 'meteor') this.sound.play('whistle', { x: b.x, z: b.z, vol: 0.7, rate: 0.8, far: 60, gap: 0.12 }); else if (b.kind === 'pie' || b.kind === 'gum') this.sound.play('swish', { x: b.x, z: b.z, vol: 1, rate: 0.7, gap: 0.05 }); else if (b.kind === 'bomb') this.sound.play('fuse', { x: b.x, z: b.z, vol: 0.9, rate: 1.4, gap: 0.1 }); else this.sound.play('grunt', { x: b.x, z: b.z, vol: 1.2, rate: 0.7 }); }
    on_gumhop({ bolt: b }) { this.sound.play('hop', { x: b.x, z: b.z, vol: 0.6, rate: 0.6, gap: 0.05, far: 25 }); }
    on_whirl({ foe: f }) { this.sound.play('whirl', { x: f.x, z: f.z, vol: 1.7, rate: 0.75, far: 45 }); this.sound.play('gurgle', { x: f.x, z: f.z, vol: 1.2, rate: 0.6, far: 40 }); if (this.me && this.me.alive && Math.hypot(this.me.x - f.x, this.me.z - f.z) < CS.TRICKS.whirl.far) this.hud.tip('Run away from the whirlpool!', 1.6); }
    on_whirled({ foe: f }) { this.fx.slam(f.x, f.z, CS.TRICKS.whirl.slam, Math.max(0, f.up)); this.fx.shakeAt(f.x, f.z, 0.8); for (let i = 0; i < 14; i++) { const a = i * 0.449; this.fx.puff(f.x + Math.sin(a) * 1.4, f.up + 0.3, f.z + Math.cos(a) * 1.4, [Math.sin(a) * 2.4, 1.4, Math.cos(a) * 2.4], 1, [0.62, 0.8, 0.86], 0.4, 0.45, 1.2); } this.sound.play('splash', { x: f.x, z: f.z, vol: 1.8, rate: 0.5, far: 40 }); this.sound.play('slam', { x: f.x, z: f.z, vol: 1.5, rate: 0.8, echo: true, far: 50 }); }
    on_flash({ foe: f }) { this.sound.play('zap', { x: f.x, z: f.z, vol: 1.4, rate: 1.7, far: 50 }); this.sound.play('bang', { x: f.x, z: f.z, vol: 0.8, rate: 1.4, far: 50 }); }
    on_dazzled() { this.hud.blind(); this.sound.play('beep', { vol: 0.5, rate: 2.6 }); this.hud.tip('Dazzled! Look away next time', 2); }
    on_sweep({ foe: f }) { this.sound.play('raygun', { x: f.x, z: f.z, vol: 1.3, rate: 0.5, far: 50 }); this.sound.play('spin', { x: f.x, z: f.z, vol: 1.2, rate: 0.6, far: 40 }); if (this.me && this.me.alive && Math.hypot(this.me.x - f.x, this.me.z - f.z) < CS.TRICKS.spin.far) this.hud.tip('Jump over the beams!', 1.6); }
    on_creamed() { this.hud.cream(); this.sound.play('snow1', { vol: 1.2, rate: 0.55 }); this.hud.tip('Pie in the face!', 1.6); }
    on_scorched() { this.sound.play('fizz', { vol: 0.9, rate: 0.8, gap: 0.3 }); this.fx.puff(this.game.me.x, 0.2, this.game.me.z, [0, 1, 0], 3, [0.2, 0.17, 0.15], 0.3, 0.5); this.hud.tip('Hot! Get off the lava', 1.4); }
    on_charge({ foe: f }) { this.sound.play('roar', { x: f.x, z: f.z, vol: 1.3, rate: 1.15, far: 60, echo: true }); }
    on_crash({ foe: f }) { const x = f.x + Math.sin(f.yaw) * 0.9, z = f.z + Math.cos(f.yaw) * 0.9; this.fx.slam(x, z, 2.6, Math.max(0, f.up)); this.fx.spark(x, f.up + 1.6, z, [-Math.sin(f.yaw), 0.6, -Math.cos(f.yaw)], 22, [2.4, 1.6, 0.6], 6); this.fx.shakeAt(f.x, f.z, 0.7); this.sound.play('crash', { x, z, vol: 1.5, rate: 0.7, far: 55, echo: true }); this.sound.play('crumble', { x, z, vol: 1.1, far: 45 }); }
    on_boltend({ bolt: b, n }) {
      if (b.kind === 'spit') { this.fx.spark(b.x, b.y, b.z, n || [0, 0.8, 0], 14, [1, 2.2, 0.2], 3); this.fx.puff(b.x, Math.max(0.1, b.y), b.z, [0, 0.5, 0], 5, [0.3, 0.45, 0.08], 0.35, 0.45); this.sound.play('fizz', { x: b.x, z: b.z, vol: 0.7, rate: 0.7 }); return; }
      if (b.kind === 'snow') { this.fx.puff(b.x, Math.max(0.15, b.y), b.z, [0, 1, 0], 9, [0.82, 0.9, 0.97], 0.5, 0.55, 1.4); this.fx.shakeAt(b.x, b.z, 0.35); this.sound.play('snow1', { x: b.x, z: b.z, vol: 1.6, rate: 0.6, far: 30 }); return; }
      if (b.kind === 'laser' || b.kind === 'orb') { const c = b.kind === 'orb' ? [0.6, 2.6, 0.6] : [3, 0.5, 1.8]; this.fx.spark(b.x, b.y, b.z, n || [0, 0.4, 0], b.kind === 'orb' ? 12 : 5, c, 4); this.fx.glow(b.x, b.y, b.z, b.kind === 'orb' ? 1.4 : 0.6, c.map((v) => v * 0.6), 1); this.sound.play('fizz', { x: b.x, z: b.z, vol: 0.35, rate: b.kind === 'orb' ? 0.8 : 1.6, gap: 0.08 }); return; }
      if (b.kind === 'bomb' || b.kind === 'meteor') { const big = b.kind === 'bomb'; this.fx.blast(b.x, Math.max(0.1, b.y), b.z, big ? 3 : 2.3); this.sound.play('boom', { x: b.x, z: b.z, vol: big ? 1.4 : 1, rate: big ? 1 : 1.25, far: 60, echo: true, gap: 0.06 }); return; }
      if (b.kind === 'pie') { this.fx.puff(b.x, Math.max(0.1, b.y), b.z, n || [0, 0.8, 0], 9, [1, 0.94, 0.86], 0.3, 0.5, 1.1); this.fx.spark(b.x, b.y, b.z, n || [0, 0.8, 0], 9, [1.4, 0.5, 0.6], 2.6); this.sound.play('snow1', { x: b.x, z: b.z, vol: 1.5, rate: 0.5, gap: 0.05 }); return; }
      if (b.kind === 'book') { this.fx.puff(b.x, Math.max(0.1, b.y), b.z, n || [0, 0.8, 0], 7, [0.95, 0.9, 0.78], 0.22, 0.6, 1); this.fx.spark(b.x, b.y, b.z, n || [0, 0.6, 0], 10, [1.4, 0.7, 2.6], 3.4); this.sound.play('clap', { x: b.x, z: b.z, vol: 1.1, rate: 0.7, gap: 0.05 }); return; }
      if (b.kind === 'potion') { this.fx.gobs(b.x, Math.max(0.1, b.y), b.z, [0.35, 1, 0.2], 16); this.fx.spark(b.x, b.y, b.z, [0, 0.8, 0], 16, [0.8, 2.4, 0.4], 4); this.sound.play('crack', { x: b.x, z: b.z, vol: 1.2, gap: 0.05 }); this.sound.play('fizz', { x: b.x, z: b.z, vol: 0.8, rate: 0.6 }); return; }
      if (b.kind === 'plate') { this.fx.spark(b.x, b.y, b.z, n || [0, 0.8, 0], 16, [1.5, 1.6, 1.8], 4); this.fx.puff(b.x, Math.max(0.1, b.y), b.z, n || [0, 0.8, 0], 4, [0.95, 0.95, 0.96], 0.2, 0.4, 1); this.sound.play('china', { x: b.x, z: b.z, vol: 1, gap: 0.05, vary: 0.3 }); return; }
      if (b.kind === 'ball') { this.fx.puff(b.x, b.y, b.z, n || [0, 0.6, 0], 10, [0.95, 0.95, 0.92], 0.35, 0.5, 1); this.sound.play('pop', { x: b.x, z: b.z, vol: 1.1, rate: 0.6, gap: 0.05 }); return; }
      if (b.kind === 'gum') { this.fx.spark(b.x, b.y, b.z, n || [0, 0.8, 0], 14, [[2, 0.4, 0.8], [0.4, 1.4, 2], [2, 1.6, 0.4]][b.id % 3], 3.4); this.sound.play('pop', { x: b.x, z: b.z, vol: 0.9, gap: 0.05 }); return; }
      if (b.kind === 'rock') { this.fx.slam(b.x, b.z, 2.4); this.sound.play('crash', { x: b.x, z: b.z, vol: 1, rate: 0.6, echo: true }); return; }
      this.fx.spark(b.x, b.y, b.z, n || [0, 0.4, 0], 12, [0.7, 2, 3], 4);
      this.fx.glow(b.x, b.y, b.z, 1.4, [0.4, 1.2, 1.8], 1);
      this.sound.play('fizz', { x: b.x, z: b.z, vol: 0.45 });
    }
    on_bounce({ nade: n }) { this.sound.play('ping', { x: n.x, z: n.z, vol: 0.35, rate: 0.6 }); }
    on_blast({ x, y, z, radius, kind }) {
      if (kind === 'fire' || kind === 'flare') { this.fx.fireball(x, y, z, radius); this.sound.play('fireup', { x, z, vol: kind === 'fire' ? 1.3 : 0.9, far: 45, echo: true, gap: 0.05, rate: kind === 'fire' ? 1 : 1.3 }); return; }
      if (kind === 'ice') { this.fx.frost(x, y, z, radius); this.sound.play('freeze', { x, z, vol: 1.4, far: 50, echo: true, gap: 0.05 }); return; }
      this.fx.blast(x, y, z, radius); this.sound.play('boom', { x, z, vol: 1.7, far: 70, echo: true, gap: 0.06 });
    }
    on_thaw({ foe: f }) { this.fx.thaw(f.x, f.y, f.z, CS.ENEMIES[f.kind].height); this.sound.play('crack', { x: f.x, z: f.z, vol: 0.7, gap: 0.06 }); }
    on_laid({ mine: m }) { this.arms.used('mine'); this.sound.play('clunk', { x: m.x, z: m.z, vol: 0.9 }); }
    on_guard({ on }) { if (on) this.arms.used('shield'); this.sound.play('guard', { vol: on ? 0.7 : 0.45, rate: on ? 1 : 0.6 }); }
    on_blocked() { this.sound.play('block', { vol: 0.8 }); this.hud.block(); }
    on_spin() { this.sound.play('spin', { vol: 0.5 }); }
    on_barrel({ solid: s }) { this.world.barrel(s.prop, false); this.fx.holes.clearOn(s); }
    on_restock({ solid: s }) { this.world.barrel(s.prop, true); }
    on_clang({ solid: s }) { this.sound.play('clang', { x: s.x, z: s.z, vol: 0.5 }); }

    on_hurt({ foe: f, dmg, info }) {
      const at = info.at || [f.x, f.y + 1.2, f.z], head = info.part === 'head' || info.part === 'eye' || info.part === 'core';
      f.seenHurt = this.t;
      if (info.part === 'burn') { if (info.by === (this.me && this.me.id)) this.hud.pop(at, dmg, 'burn'); return; }
      const blade = CS.WEAPONS[info.weapon] && CS.WEAPONS[info.weapon].reach;
      if (blade) this.sound.play(/bat|hammer/.test(info.weapon) ? 'whack' : 'slice', { vol: 0.8 });
      else if (f.kind === 'drone' || info.part === 'core') this.sound.play('ping', { x: f.x, z: f.z, vol: 0.4 });
      else this.sound.play('thud', { x: f.x, z: f.z, vol: 0.7 });
      if (info.part !== 'blast' && info.weapon !== 'flame') this.fx.hit(f, at, info.dir || [0, 0, -1], dmg > 60);
      const mine = info.by === (this.me && this.me.id);
      if (mine) { this.sound.play(head ? 'crit' : 'tick', { vol: head ? 0.6 : 0.4, vary: 0.05 }); this.hud.hit(head); this.hud.pop(at, dmg, head ? 'head' : info.part === 'blast' ? 'blast' : ''); }
    }
    on_kill({ foe: f, info }) {
      const b = this.bodies.get(f);
      this.bodies.delete(f);
      if (!b) return;
      if (f.thing !== undefined) this.unmask(f, b);
      /* Nothing is left of this one. The bang itself comes from the rules. */
      if (f.kind === 'exploder' && !info.calm) { this.store(b); this.fx.spark(f.x, f.y + 1, f.z, [0, 0.7, 0], 26, [3.4, 1.3, 0.25], 8); this.fx.gobs(f.x, f.y + 1, f.z, [0.5, 0.2, 0.06], 12); return; }
      const dir = info.dir || [0, 0, -1], front = dir[0] * Math.sin(f.yaw) + dir[2] * Math.cos(f.yaw) < 0;
      this.dead.push({ body: b, kind: f.kind, t: 0, back: front ? -1 : 1, spin: Math.random() < 0.5 ? 1 : -1, y: f.y, x: f.x, z: f.z, foe: f });
      const at = { x: f.x, z: f.z };
      if (f.kind === 'drone') { this.sound.play('crash', { ...at, vol: 0.9 }); this.fx.spark(f.x, f.y, f.z, [0, 0.5, 0], 16, [1.4, 2.2, 3], 6); this.fx.puff(f.x, f.y, f.z, [0, 0.5, 0], 4, [0.12, 0.12, 0.12], 0.4, 0.5); }
      else if (f.kind === 'boss') { this.sound.play('roar', { vol: 1.3, rate: 0.7, echo: true }); setTimeout(() => { if (this.fx) { this.fx.blast(f.x, 1.4, f.z, 5); this.sound.play('boom', { ...at, vol: 1.8, echo: true }); } }, 900); }
      else if (f.kind === 'ghost') { this.sound.play('ghostly', { ...at, vol: 1.2, rate: 2.1 }); this.fx.puff(f.x, f.y + 1, f.z, [0, 1.2, 0], 8, [0.5, 0.66, 0.78], 0.4, 0.4); this.fx.spark(f.x, f.y + 1.1, f.z, [0, 1, 0], 14, [0.5, 1.6, 2.4], 3); }
      else if (f.kind === 'splitter' || f.kind === 'mini') { const c = JAM[(f.look % 3 + 3) % 3], big = f.kind === 'splitter'; this.sound.play('squelch', { ...at, vol: 1.2, rate: big ? 0.8 : 1.5 }); this.fx.gobs(f.x, f.y + (big ? 0.8 : 0.4), f.z, c, big ? 16 : 7); }
      else if (f.kind !== 'human') this.sound.play(f.kind === 'brute' ? 'grunt' : f.kind === 'runner' ? 'shriek' : pick(['moan1', 'moan2']), { ...at, vol: 0.8, rate: f.kind === 'brute' ? 0.7 : f.kind === 'leaper' ? 1.5 : 1.25 });
      if (f.kind === 'spitter') { this.fx.spark(f.x, 1.1, f.z, [0, 0.8, 0], 22, [1, 2.2, 0.2], 5); this.sound.play('spit', { ...at, vol: 1, rate: 0.7 }); }
    }
    on_launch({ rocket: r, by }) {
      const mine = r.mine && by === (this.me && this.me.id), flare = r.weapon === 'flare', v = Math.hypot(r.vx, r.vy, r.vz) || 1, d = [r.vx / v, r.vy / v, r.vz / v];
      if (flare) {
        this.sound.play('flare', mine ? { vol: 1.1, echo: true } : { x: r.x, z: r.z, vol: 1.1, far: 50, echo: true });
        this.fx.muzzle(r.x, r.y, r.z, 1.4);
        if (mine) { this.arms.fired('flare'); this.kickUp = (this.kickUp || 0) + CS.WEAPONS.flare.kick; this.fx.shake = Math.max(this.fx.shake, 0.25); }
        return;
      }
      if (!mine) { this.sound.play('rocket', { x: r.x, z: r.z, vol: 1.3, far: 60, echo: true }); this.fx.muzzle(r.x, r.y, r.z, 1.6); this.fx.backblast(r.x - d[0], r.y, r.z - d[2], d); return; }
      this.arms.fired('rocket');
      this.sound.play('rocket', { vol: 1.3, echo: true });
      const def = CS.WEAPONS.rocket;
      this.kickUp = (this.kickUp || 0) + def.kick;
      this.fx.shake = Math.max(this.fx.shake, 0.55);
      this.fx.muzzle(r.x, r.y, r.z, 2);
      this.fx.backblast(this.eye.x - d[0] * 1.1, this.eye.y - 0.2, this.eye.z - d[2] * 1.1, d);
    }
    on_jump({ by, again }) {
      const { me } = this;
      if (!me || by !== me.id) return;
      this.sound.play('hop', again ? { vol: 0.5, rate: 1.4 } : { vol: 0.35 });
      /* A push of air under your feet. */
      if (again) { this.fx.puff(me.x, Math.max(0, me.y - 0.1), me.z, [0, -0.6, 0], 5, [0.34, 0.4, 0.42], 0.22, 0.35); this.dipV = (this.dipV || 0) - 0.7; }
    }
    on_skid({ by }) { if (by !== (this.me && this.me.id)) return; this.sound.play('skid', { vol: 0.75, vary: 0.15 }); this.tiltV = (this.tiltV || 0) + 0.9; }
    on_foeskid({ foe: f }) { this.sound.play('skid', { x: f.x, z: f.z, vol: 0.6, far: 22, vary: 0.2 }); }
    on_foejump({ foe: f }) { this.sound.play('hop', { x: f.x, z: f.z, vol: 0.5 }); }
    on_spring({ solid: s }) {
      if (s.fling) { this.sound.play('spring', { vol: 0.9, rate: 0.7 }); this.sound.play('swish', { vol: 0.6, rate: 0.6 }); this.fx.puff(s.x, s.y1, s.z, [0, 0.6, 0], 8, [0.4, 0.42, 0.42], 0.3, 0.4); this.dipV = -2; return; }
      this.sound.play('spring', { vol: 0.75, vary: 0.12 }); this.fx.puff(s.x, s.y1, s.z, [0, 0.5, 0], 4, [0.3, 0.27, 0.23], 0.2, 0.3); this.dipV = -1.6; }
    on_landed({ fast }) {
      const k = clamp(fast / 10, 0.25, 1.2);
      this.dipV = -1.9 * k;
      this.sound.play(this.steps0(), { vol: 0.35 + 0.35 * k, rate: 0.8 });
      if (fast > 6 && this.me && this.me.y < 0.1 && !this.world.real) this.fx.dirt(this.me.x, this.me.z, 0.5);
    }
    /* What your feet sound like where you stand. */
    steps0(n = 0) { const w = this.world, g = this.me && this.me.y > 0.1; return g ? ['step1', 'step2'][n % 2] : w.now.wet > 0.8 ? 'splash' : w.steps[n % 2]; }

    on_drop({ drop: d }) { this.sound.play('step1', { x: d.x, z: d.z, vol: 0.6 }); }
    on_take({ drop: d, mine }) {
      const c = d.type === 'health' ? [0.4, 1.6, 0.6] : d.type === 'ammo' ? [1.8, 1.3, 0.4] : d.type === 'rocket' ? [2.6, 1.2, 0.3] : [0.6, 1.1, 2];
      this.fx.spark(d.x, 0.5, d.z, [0, 1, 0], 14, c, 3);
      if (mine) { this.sound.play('take', { vol: 0.8 }); if (d.type === 'health') this.fx.healed(this.eye.x, this.eye.z); }
    }

    /* Your own gun. */
    on_shot({ weapon, ray, lines, by }) {
      const mine = by === (this.me && this.me.id), def = mine && this.me.gun.id === weapon ? this.me.gun.def : CS.WEAPONS[weapon];
      if (!mine) return;
      this.arms.fired(weapon);
      const own = CS.SHOTS && CS.SHOTS[weapon];
      if (def.quiet) this.hushed(weapon); else this.sound.play(weapon, { vol: own && own.vol ? own.vol : def.cone ? 0.6 : def.auto ? 0.85 : 1.15, vary: 0.07, echo: !def.cone, gap: def.cone ? 0.11 : def.spin ? 0.06 : 0.02 });
      this.kickUp = (this.kickUp || 0) + def.kick * (this.me.scoped ? 0.6 : 1);
      this.kickSide = (this.kickSide || 0) + (Math.random() - 0.5) * def.kick * 0.8;
      this.fx.shake = Math.max(this.fx.shake, def.shake * 0.35);
      const m = this.arms.muzzleIn(this.camera, this.v).clone(), from = [m.x, m.y, m.z];
      if (def.cone) { this.fx.stream(from, lines[0].end); this.fx.muzzle(m.x, m.y, m.z, 0.5); return; }
      const zap = weapon === 'raygun' || weapon === 'rail', bolt = weapon === 'crossbow', quick = def.auto && !zap;
      if (def.quiet) this.fx.puff(m.x, m.y, m.z, [0, 0.4, 0], 1, [0.5, 0.5, 0.5], 0.05, 0.3, 0.5);
      else if (!bolt) this.fx.muzzle(m.x, m.y, m.z, def.pellets ? 1.7 : quick ? 0.8 : 1.2);
      lines.forEach((l, i) => {
        if (own) own.line(this, from, l.end, i === 0); else if (weapon === 'rail') { this.fx.beam(from, l.end, [0.7, 1.7, 3.2]); this.fx.beam(from, l.end, [0.5, 1.2, 2.8]); } else if (zap) this.fx.beam(from, l.end);
        else if (!quick || this.me.gun.mag % 2) this.fx.tracer(from, l.end, bolt ? [0.9, 0.86, 0.74] : undefined, weapon === 'sniper' ? 0.03 : bolt ? 0.022 : 0.014, def.pellets ? 0.4 : 0.8);
        if (!l.hit && l.wall) { this.fx.impact(l.end, l.wall); if (i < 2) this.sound.play(l.wall.solid && /bus|car|van|barrel/.test(l.wall.solid.kind) ? 'ping' : 'thud', { x: l.end[0], z: l.end[2], vol: 0.35, vary: 0.4 }); }
      });
      const s = Math.sin(this.me.yaw), c = Math.cos(this.me.yaw);
      if (['rifle', 'pistol', 'uzi', 'lmg', 'arx', 'burst', 'minigun', 'twin', 'tommy'].includes(weapon) && (!def.spin || this.me.gun.mag % 2)) this.fx.shell(this.eye.x + c * 0.16 - s * 0.35, this.eye.y - 0.12, this.eye.z - s * 0.16 - c * 0.35, [c, -s], Math.random() < 0.5 ? () => this.sound.play('ping', { vol: 0.07, rate: 1.7, vary: 0.4 }) : null);
    }
    /* Through a silencer: a cough, with only a little of the gun left in it. */
    hushed(weapon, at = {}) { const heavy = CS.WEAPONS[weapon].dmg > 50 || CS.WEAPONS[weapon].pellets; this.sound.play('hush', { ...at, vol: heavy ? 0.95 : 0.7, rate: heavy ? 0.78 : 1.05, vary: 0.14, gap: 0.02 }); this.sound.play(weapon, { ...at, vol: 0.09, gap: 0.05 }); }
    on_slash({ weapon, by }) { if (by !== (this.me && this.me.id)) return; this.arms.slashed(weapon); this.sound.play(weapon === 'saber' ? 'hum' : 'swish', { vol: 0.75, rate: { knife: 1.35, daggers: 1.5, axe: 0.8, hammer: 0.65 }[weapon] || 0.95 }); if (weapon === 'hammer') setTimeout(() => { if (this.me && this.me.alive && this.me.gun.id === 'hammer') { this.sound.play('slam', { vol: 0.6 }); this.fx.shake = Math.max(this.fx.shake, 0.3); } }, 300); }
    /* Somebody else's gun: bots, rivals and friends. */
    on_foeshot({ foe: f, from, to, hit, weapon, quiet }) {
      if (weapon === 'flame') { this.fx.stream(from, to); this.sound.play('flame', { x: from[0], z: from[2], vol: 0.8, gap: 0.11 }); if (f && f.kick !== undefined) f.kick = 1; return; }
      const own = CS.SHOTS && CS.SHOTS[weapon];
      if (own) own.line(this, from, to, true); else if (weapon === 'raygun') this.fx.beam(from, to); else if (weapon === 'rail') this.fx.beam(from, to, [0.7, 1.7, 3.2]); else this.fx.tracer(from, to, [2.6, 1.3, 0.6], 0.02, 0.9);
      if (weapon !== 'crossbow' && !quiet) { this.fx.muzzle(from[0], from[1], from[2], 0.7); this.fx.dot(from[0], from[1], from[2], 0.42, own ? own.color : weapon === 'raygun' ? [0.8, 2.8, 1.4] : weapon === 'rail' ? [0.7, 1.7, 3.2] : [2.6, 1.7, 0.8], 1, 'flash'); }
      if (f && f.kick !== undefined) f.kick = 1;
      if (quiet) this.hushed(weapon, { x: from[0], z: from[2], far: 16 });
      else this.sound.play(weapon && CS.WEAPONS[weapon] && CS.WEAPONS[weapon].mag ? weapon : 'pistol', { x: from[0], z: from[2], vol: own && own.vol ? own.vol : 0.95, far: 45, echo: true });
      if (!hit) { const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(...d) || 1, w = this.game.rayWorld(from, d.map((v) => v / l), l + 0.3); if (w) this.fx.impact(to, w); if (this.me && this.me.alive) { const e = this.eye, t = clamp(((e.x - from[0]) * d[0] + (e.z - from[2]) * d[2]) / (l * l), 0, 1), near = Math.hypot(from[0] + d[0] * t - e.x, from[2] + d[2] * t - e.z); if (near < 1.2) this.sound.play('swish', { vol: 0.3, rate: 2.4 }); } }
    }
    on_botheal({ foe: f }) { this.fx.healed(f.x, f.z); this.sound.play('heal', { x: f.x, z: f.z, vol: 0.5 }); }

    on_reload({ weapon, time }) {
      const def = CS.WEAPONS[weapon], cue = (at, id, v = 0.6) => setTimeout(() => { if (this.me && this.me.gun.id === weapon && this.me.alive) this.sound.play(id, { vol: v }); }, time * at * 1000);
      if (def.shells) return;
      if (weapon === 'double' || weapon === 'flare') { cue(0.1, 'rack', 0.5); cue(0.56, 'in'); cue(0.82, 'rack'); return; }
      if (weapon === 'crossbow') { cue(0.3, 'out', 0.4); cue(0.78, 'in'); return; }
      if (weapon === 'lobber') { cue(0.08, 'rack', 0.5); for (let i = 0; i < 4; i++) cue(0.34 + i * 0.12, 'in', 0.5); cue(0.86, 'rack'); return; }
      if (weapon === 'revolver' || weapon === 'gold') { cue(0.12, 'rack', 0.45); cue(0.32, 'ping', 0.3); cue(0.58, 'in', 0.5); cue(0.86, 'rack'); return; }
      cue(0.17, 'out'); cue(0.56, 'in'); cue(0.78, 'rack');
    }
    on_shell() { this.sound.play('in', { vol: 0.6 }); }
    on_loaded({ weapon }) { if (CS.WEAPONS[weapon].shells) { this.sound.play('in', { vol: 0.6 }); setTimeout(() => this.sound.play('rack', { vol: 0.7 }), 150); } }
    on_empty() { this.sound.play('empty', { vol: 0.7 }); }
    on_equip() { this.arms.equipped(); this.sound.play('out', { vol: 0.35, rate: 1.2 }); }
    on_throw({ by }) { if (by === (this.me && this.me.id)) this.arms.used(this.me.kit.id); this.sound.play('swish', { vol: 0.5, rate: 0.7 }); }
    on_heal() { this.arms.used('medkit'); this.sound.play('heal', { vol: 0.8 }); this.fx.healed(this.eye.x, this.eye.z); }
    on_nokit() { this.sound.play('empty', { vol: 0.5, rate: 0.7 }); }
    on_ouch({ dmg, x, z }) {
      this.sound.play('ouch', { vol: clamp(0.5 + dmg / 40, 0.5, 1.2) });
      this.fx.shake = Math.max(this.fx.shake, clamp(dmg / 30, 0.25, 1));
      const a = Math.atan2(this.eye.x - x, this.eye.z - z) - this.me.yaw;
      this.tiltV = (this.tiltV || 0) + Math.sin(a) * clamp(dmg / 14, 0.5, 1.8);
      this.hud.hurt(dmg, x, z);
    }
    on_down() { this.sound.play('over', { vol: 0.8 }); this.fall = 0; }
    /* Emotes: who is the player's id, a fighter of a team or a friend. */
    on_emote({ id, by, who = this.me && this.me.id === by ? this.me : null }) { if (id && who) this.tuneOf(who, id); }
    /* Its sound, right away and again for as long as it lasts. */
    tuneOf(p, id) { const s = CS.EMOTE_SOUND[id]; if (s) this.sound.play(s[0], { x: p.x, z: p.z, vol: p.me ? 0.5 : 0.7, vary: 0 }); p.tuneAt = this.game.time; }
    /* What somebody is showing at this moment, for pose(). */
    acting(p) {
      if (!p.act) return null;
      const t = this.game.time - p.act.at, id = p.act.id, again = (CS.EMOTE_SOUND[id] || [])[1], up = p.up === undefined ? p.y || 0 : p.up;
      if (t > CS.actTime(id)) { if (!p.me) p.act = null; return null; }
      if (again && this.game.time - (p.tuneAt || 0) >= again && CS.actTime(id) - t > again * 0.5) this.tuneOf(p, id);
      if (id === 'sparks' && t > 0.35 && (p.shell || 0) < this.game.time) {
        p.shell = this.game.time + 0.2;
        const a = Math.random() * 6.28, r = 0.4 + Math.random() * 1.1, c = pick([[2.4, 0.5, 0.4], [0.5, 1.4, 2.6], [2.4, 1.9, 0.4], [0.6, 2.3, 0.7], [2, 0.6, 2.4]]), at = [p.x + Math.sin(a) * r, up + 2.5 + Math.random() * 0.9, p.z + Math.cos(a) * r];
        for (let i = 0; i < 7; i++) { const b = (i / 7) * 6.28; this.fx.spark(...at, [Math.sin(b), 0.5, Math.cos(b)], 3, c, 4); }
        this.fx.glow(...at, 2.2, c, 0.6);
      }
      if (id === 'float' && t > 0.3) { const k = Math.min(1, t - 0.3, CS.actTime(id) - t); this.fx.glow(p.x, up + 0.12, p.z, 1.9, [0.4, 1.1, 2.2], 0.55 * k); this.fx.glow(p.x, up + 1.1, p.z, 2.6, [0.25, 0.5, 1.1], 0.16 * k); if (Math.random() < 0.3) { const a = Math.random() * 6.28; this.fx.spark(p.x + Math.sin(a) * 0.7, up + 0.1, p.z + Math.cos(a) * 0.7, [0, 1, 0], 1, [0.6, 1.5, 2.6], 1.4); } }
      /* A heart of light over your head, and small ones that fly off. */
      if (id === 'hearts' && t > 0.35) {
        const k = Math.min(1, (t - 0.35) * 2.5, (CS.actTime(id) - t) * 2.5), beat = 1 + 0.12 * Math.max(0, Math.sin(t * 7.2)), yaw = p.yaw || 0, rx = Math.cos(yaw), rz = -Math.sin(yaw), at = up + 2.3;
        for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), s = 0.021 * beat * k; this.fx.glow(p.x + rx * hx * s, at + hy * s, p.z + rz * hx * s, 0.26, [2.8, 0.25, 0.7], 0.8 * k); }
        this.fx.glow(p.x, at, p.z, 1.9, [1.6, 0.15, 0.45], 0.3 * k);
        if (Math.random() < 0.25) { const a = Math.random() * 6.28; this.fx.spark(p.x + Math.sin(a) * 0.6, up + 0.8 + Math.random(), p.z + Math.cos(a) * 0.6, [0, 1, 0], 1, [2.6, 0.3, 0.8], 1.3); }
      }
      /* Lightning comes down whenever the arms do. */
      if (id === 'thunder' && t > 0.5 && t < 4.7 && ((t - 0.5) / 1.1) % 1 > 0.62 && (p.shell || 0) < this.game.time) {
        p.shell = this.game.time + 0.7;
        const a = Math.random() * 6.28, gx = p.x + Math.sin(a) * 1.5, gz = p.z + Math.cos(a) * 1.5, blue = [1.5, 2.2, 3.6];
        for (let bolt = 0; bolt < 3; bolt++) {
          let from = [gx + (Math.random() - 0.5) * 2, up + 9, gz + (Math.random() - 0.5) * 2];
          for (let i = 1; i <= 7; i++) { const u = i / 7, w = i === 7 ? 0 : 0.9, to = [from[0] + (gx - from[0]) * u + (Math.random() - 0.5) * w, up + 9 * (1 - u) + 0.03, from[2] + (gz - from[2]) * u + (Math.random() - 0.5) * w]; this.fx.beam(from, to, blue); from = to; }
        }
        this.fx.spark(gx, up + 0.1, gz, [0, 1, 0], 14, blue, 5); this.fx.glow(gx, up + 0.4, gz, 3.4, blue, 0.7);
        this.sound.play('zap', { x: p.x, z: p.z, vol: 0.7, rate: 0.6 }); this.sound.play('slam', { x: p.x, z: p.z, vol: 0.7 });
      }
      return { id, t };
    }
    /* Somebody was beaten, and whoever did it has a win effect. */
    on_flair({ id, x, y, z }) { this.fx.show.win(id, x, y, z, this.sound); }
    on_revive() { this.sound.play('heal', { vol: 0.9 }); }

    /* ================= every frame ================= */

    /* Your own body on the ground, for when you look on from somewhere else. */
    lying(on) {
      if (!on) { if (this.self) { this.store(this.self); this.self = null; } return; }
      const { me } = this;
      if (!this.self) { this.self = this.borrow('human', this.myLook); CS.pose(this.self, { kind: 'human', look: 0, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0 }, 0); this.self.wear(this.hat, this.myLook, this.back); this.arm(this.self, { look: this.myLook, gun: me.gun.id, holds: me.gun.id, mark: (this.arms.marks || {})[me.gun.id], charm: this.charm }); }
      const b = this.self;
      b.root.position.set(me.x, me.y, me.z); b.root.rotation.y = me.yaw + Math.PI;
      b.mesh.rotation.x = -1.45; b.mesh.position.y = 0.14;
    }
    /* A real jetpack takes the place of your backpack. */
    get back() { return this.me && this.me.jets ? 'k-jet' : this.pack; }
    get myLook() { const g = this.game, s = g.mySeat, now = s && g.guiseOf ? g.guiseOf(s) : undefined; return now === undefined ? this.look || 0 : now; }
    /* In a battle a hat belongs to a place, because bots and people come and go. */
    hatOf(o) { const s = o.seat === undefined ? null : (this.game.seats || [])[o.seat]; return (s ? s.hat : o.hat) || ''; }
    packOf(o) { const s = o.seat === undefined ? null : (this.game.seats || [])[o.seat]; return (s ? s.pack : o.pack) || ''; }
    /* Showing an emote: you see yourself from the front for as long as it lasts. */
    stageMe(dt) {
      const { me, camera } = this, act = me.alive && !this.world.real ? this.acting(me) : null;
      if (this.world.real && me.act) this.acting(me);
      this.stage = clamp((this.stage || 0) + (act ? dt / 0.35 : -dt / 0.22), 0, 1);
      if (!me.alive) this.stage = 0;
      if (!this.stage) { if (this.actor) { this.store(this.actor); this.actor = null; if (me.alive) this.watchId = null; } return; }
      const q = this.stage * this.stage * (3 - 2 * this.stage), g = this.follow({ id: 'stage', x: me.x, y: me.y, z: me.z, yaw: me.yaw, orbit: true }, dt), look = this.myLook + CS.BARE;
      this.eye.lerp(this.w.set(...g.eye), q);
      camera.position.copy(this.eye);
      camera.rotation.set(lerp(me.pitch, g.pitch, q), me.yaw + CS.wrap(g.yaw - me.yaw) * q, 0);
      if (this.actor && this.actor.asked !== look) { this.store(this.actor); this.actor = null; }
      if (!this.actor) this.actor = this.borrow('human', look);
      const b = this.actor;
      b.wear(this.hat, this.myLook, this.back); b.burns = me.jets ? false : undefined;
      b.hold('');
      CS.pose(b, { kind: 'human', look: this.myLook, pace: 0, speed: 0, state: 'move', t: 0, n: 0, pitch: 0, act }, this.t);
      b.root.position.set(me.x, me.y, me.z); b.root.rotation.y = me.yaw + Math.PI;
      b.root.visible = q > 0.35;
    }
    /* Which way a sliding person's legs point, seen from where they look. */
    legs(q, o, yaw, dt) {
      const dx = o.x - q.px, dz = o.z - q.pz;
      q.px = o.x; q.pz = o.z;
      if (!(o.low > 0.05)) return (q.lean = 0);
      if (dx * dx + dz * dz > 1e-4) { const a = CS.wrap(Math.atan2(dx, dz) - yaw); q.lean = damp(q.lean || 0, Math.abs(a) > 2.2 ? 0 : clamp(a, -1.3, 1.3), 12, dt); }
      if (o.skid && (q.dust = (q.dust || 0) - dt) < 0) { q.dust = 0.05; this.scrape(o.x, o.z, o.up === undefined ? o.y : o.up); }
      return q.lean || 0;
    }
    /* What a slide kicks up. */
    scrape(x, z, y) { if (!this.world.real) this.fx.puff(x, y + 0.06, z, [0, 0.3, 0], 2, y > 0.3 ? [0.3, 0.29, 0.27] : this.world.soil, 0.26, 0.32, 0.5); }
    /* While you are down: a camera on somebody who is not. w: { x, y, z, yaw, orbit }, yaw 0 looks along -z.
       orbit walks around them, otherwise it follows behind their shoulder. Walls push it closer.          */
    follow(w, dt) {
      const c = this.cam2 || (this.cam2 = { x: 0, y: 0, z: 0, yaw: 0, far: 3 }), jump = this.watchId !== w.id;
      if (jump) { this.watchId = w.id; c.yaw = w.orbit ? w.yaw + Math.PI - 0.7 : w.yaw; c.x = w.x; c.y = w.y; c.z = w.z; c.far = 2; }
      const near = Math.hypot(w.x - c.x, w.z - c.z) < 5;
      c.x = near ? damp(c.x, w.x, 12, dt) : w.x; c.y = damp(c.y, w.y, 9, dt); c.z = near ? damp(c.z, w.z, 12, dt) : w.z;
      if (w.orbit) c.yaw += dt * 0.42; else c.yaw += CS.wrap(w.yaw - c.yaw) * (1 - Math.exp(-5 * dt));
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), side = w.orbit ? 0 : 0.5, want = w.far || (w.orbit ? 3.3 : 3), hy = c.y + 1.55, up = w.far ? 0.42 : w.orbit ? 0.18 : 0.3, all = this.game.solids;
      /* Round your base: over the things that you built. */
      if (w.far) this.game.solids = all.filter((s) => !s.core && !s.built && !s.rolls && s.kind !== 'bigsafe' && s.kind !== 'busstop');
      const d = [s * want + k * side, up * want, k * want - s * side], len = Math.hypot(...d), u = d.map((q) => q / len), wall = this.game.roomFor([c.x, hy, c.z], u, len + 0.3);
      this.game.solids = all;
      let far = wall && (wall.solid || this.game.fold) ? Math.max(0.7, wall.t - 0.3) : len;
      const half = this.game.half && !this.game.fold ? this.game.half + 0.4 : 99;
      for (const [p, q] of [[c.x, u[0]], [c.z, u[2]]]) if (Math.abs(p + q * far) > half && Math.abs(q) > 1e-3) far = Math.max(0.7, Math.min(far, (Math.sign(q) * half - p) / q));
      c.far = far < c.far ? damp(c.far, far, 22, dt) : damp(c.far, far, 3, dt);
      const eye = [c.x + u[0] * c.far, Math.max(0.35, hy + u[1] * c.far), c.z + u[2] * c.far], look = [c.x - eye[0] + k * side * 0.6, hy - 0.2 - eye[1], c.z - eye[2] - s * side * 0.6];
      return { eye, yaw: Math.atan2(-look[0], -look[2]), pitch: Math.atan2(look[1], Math.hypot(look[0], look[2])) };
    }

    update(dt, me, o) {
      const { fx, world, camera, game } = this, t = (this.t += dt);
      this.me = me;

      /* --- where you look from --- */
      if (me) {
        const walk = (me.walked || 0) * 2.1, go = clamp(Math.hypot(me.vx, me.vz) / 3.5, 0, 1);
        this.fall = me.alive ? 0 : Math.min(1, (this.fall || 0) + dt * 1.6);
        const f = this.fall * this.fall * (3 - 2 * this.fall);
        /* Knees bend when you land, and the lens opens a little when you sprint. */
        for (let left = Math.min(dt, 0.05); left > 1e-4;) { const h = Math.min(left, 0.008); left -= h; this.dipV = (this.dipV || 0) + (-(this.dip || 0) * 170 - (this.dipV || 0) * 19) * h; this.dip = (this.dip || 0) + this.dipV * h; }
        this.rush = damp(this.rush || 0, me.skidding > 0 ? 1.6 : me.running && go > 0.6 ? 1 : 0, 7, dt);
        /* Sliding leans you a little, and throws up dust in front. */
        this.sled = damp(this.sled || 0, me.low, 14, dt);
        if (me.skidding > 0 && (this.dust = (this.dust || 0) - dt) < 0) { const d = me.skidDir; this.dust = 0.045; this.scrape(me.x + d.x * 0.9 + rand(-0.25, 0.25), me.z + d.z * 0.9 + rand(-0.25, 0.25), me.y); }
        this.eye.set(me.x, lerp(me.eye + this.dip + (world.real || !me.grounded ? 0 : Math.abs(Math.cos(walk)) * (0.03 + 0.025 * this.rush) * go), me.y + 0.4, f), me.z);
        /* Recoil lifts the view, then most of it settles back by itself. */
        const up = (this.kickUp || 0) * Math.min(1, dt * 22), side = (this.kickSide || 0) * Math.min(1, dt * 22);
        this.kickUp = (this.kickUp || 0) - up; this.kickSide = (this.kickSide || 0) - side;
        this.lift = damp((this.lift || 0) + up, 0, 6, dt);
        this.veer = damp((this.veer || 0) + side, 0, 6, dt);
        this.tiltV = damp(this.tiltV || 0, 0, 7, dt);
        this.tilt = damp(this.tilt || 0, (this.tiltV || 0) * 0.06, 14, dt);
        const s = fx.shake * fx.shake * 0.024, n = (k) => (Math.sin(t * 61 * k) + Math.sin(t * 37.7 * k + 2)) * 0.5;
        me.lift = this.lift; me.veer = this.veer;
        camera.rotation.set(me.pitch + this.lift + n(1) * s, me.yaw + this.veer + n(1.17) * s, (o.roll || 0) + this.tilt + this.sled * 0.045 + n(0.9) * s * 0.8 + f * 0.5);
        camera.position.copy(this.eye);
        this.sound.ear = { x: me.x, z: me.z, yaw: me.yaw };
        /* Down: first you fall, then you look on. */
        const on = !me.alive && o.watch && this.fall >= 1;
        this.watchK = me.alive ? 0 : clamp((this.watchK || 0) + (on ? dt / 0.5 : -dt / 0.3), 0, 1);
        if (o.watch && !me.alive && this.watchK > 0) {
          const g = this.follow(o.watch, dt), q = this.watchK * this.watchK * (3 - 2 * this.watchK), at = this.w.set(...g.eye);
          this.eye.lerp(at, q);
          camera.position.copy(this.eye);
          camera.rotation.set(lerp(me.pitch, g.pitch, q), me.yaw + CS.wrap(g.yaw - me.yaw) * q, 0.5 * (1 - q));
          this.sound.ear = { x: this.eye.x, z: this.eye.z, yaw: g.yaw };
          this.lying(q > 0.35);
        } else { this.lying(false); if (!o.watch) this.watchId = null; }
        this.stageMe(dt);
        this.thingMe(dt);
        this.zoom = damp(this.zoom, me.scoped ? me.gun.def.zoom || 1 : 1, 18, dt);
        const gait = Math.floor(walk / Math.PI);
        if (gait !== this.steps && me.alive && me.grounded && go > 0.15) { this.steps = gait; this.sound.play(this.steps0(gait), { vol: (0.32 + 0.14 * this.rush) * go, vary: 0.2 }); }
        if (me.alive && me.hp < 30) { this.beatIn -= dt; if (this.beatIn <= 0) { this.beatIn = 0.62 + (me.hp / 30) * 0.4; this.sound.play('beat', { vol: 0.9, vary: 0 }); } }
      }
      const fov = (2 * Math.atan((Math.tan((this.fovBase * Math.PI) / 360) * (1 + (world.real ? 0 : 0.09 * (this.rush || 0)))) / this.zoom) * 180) / Math.PI;
      if (Math.abs(camera.fov - fov) > 0.01 || this.wide !== camera.aspect) { camera.fov = fov; this.wide = camera.aspect; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();

      world.update(dt, camera, this.eye);
      if (world.movers) {
        world.movers.update(game);
        const c = world.movers.color;
        for (const s of world.movers.spots) { const d = Math.hypot(s.x - this.eye.x, s.z - this.eye.z); if (d < 26) fx.glow(s.x, s.y + 0.1, s.z, 1.5 + Math.sin(t * 4) * 0.25, [c.r, c.g, c.b], 0.28); }
      }

      /* --- enemies --- */
      let fear = 0;
      for (const f of game.foes) {
        let b = this.bodies.get(f);
        if (!b) { if (f.dead) continue; b = this.borrow(f.kind, this.lookOf(f)); this.bodies.set(f, b); }
        if (f.thing !== undefined) { b.root.visible = false; this.showThing(f.id, f, f.up); continue; }
        if (f.kind === 'human') {
          const act = f.act ? this.acting(f) : null, want = f.look + (act ? CS.BARE : 0);
          f.showing = act;
          if (b.asked !== want) { const { stepN } = f; this.store(b); b = this.borrow('human', want); this.bodies.set(f, b); f.stepN = stepN; }
          b.wear(this.hatOf(f), f.look, this.packOf(f));
          b.rise = damp(b.rise || 0, clamp((f.y - (b.wasY === undefined ? f.y : b.wasY)) / Math.max(dt, 1e-3), -9, 9), 9, dt); b.wasY = f.y; f.flying = Math.abs(b.rise) > 0.9;
          this.sizeUp(b, f);
          this.arm(b, f, act);
        }
        else if (!f.dead) b.wear(CS.season ? CS.feastHat(f) : this.world.eraHat(f));
        if (f.kind === 'human') { f.lean = this.legs(b, f, f.yaw, dt); f.swipe = f.slash === undefined ? -1 : game.time - f.slash; }
        if (!(f.ice > 0 && b.own.uIce.value > 0.4)) CS.pose(b, f.showing ? { ...f, act: f.showing } : f.act ? { ...f, act: null } : f, t + (f.look % 50));
        b.root.position.set(f.x, f.y, f.z);
        b.root.rotation.y = f.yaw;
        b.own.uFlash.value = f.flash > 0 ? (b.big > 1.7 ? 0.1 : 0.5) * clamp(f.flash / 0.1, 0, 1) : 0;
        b.own.uIce.value = damp(b.own.uIce.value, f.ice > 0 ? 1 : f.cold ? game.coldOf(f) * 0.62 : 0, f.ice > 0 ? 20 : 9, dt);
        if (f.fire && dt) fx.burning(f, CS.ENEMIES[f.kind].height, CS.ENEMIES[f.kind].size * 0.6);
        if (f.kind === 'human' && f.guard) fx.bubble(f.x, f.y, f.z);
        const dx = f.x - this.eye.x, dz = f.z - this.eye.z, d = Math.hypot(dx, dz);
        if (f.kind === 'ghost') this.haze(b, f, d, dt);
        fear = Math.max(fear, 1 - d / 14);
        b.root.visible = f.y > -CS.ENEMIES[f.kind].height;
        if (f.kind !== 'human' && f.kind !== 'dummy' && f.y > -0.4) this.eyes(b, f, d);
        if (f.kind === 'human' && !f.vy) { const st = Math.floor(f.pace / 0.85); if (st !== f.stepN) { f.stepN = st; this.sound.play(world.steps[st % 2], { x: f.x, z: f.z, vol: 0.5, far: 14 }); } }
        if ((f.kind === 'brute' || f.kind === 'boss') && f.state === 'attack' && f.t < CS.ENEMIES[f.kind].windup) fx.warn(f, CS.ENEMIES[f.kind].slam, clamp(f.t / CS.ENEMIES[f.kind].windup, 0, 1));
        if (f.kind === 'boss' && f.state === 'throw') {
          f.trick = game.trickOf(f);
          const q = CS.TRICKS[f.trick];
          this.bossTrick(f, q, game, dt);
          if (f.trick === 'leap' && f.t > q.at && f.t < q.till) fx.warn({ x: f.hop ? f.hop.tx : f.x, y: f.up, z: f.hop ? f.hop.tz : f.z }, q.slam, clamp((f.t - q.at) / (q.till - q.at), 0, 1));
          if (f.trick === 'quake' && f.t < q.at) fx.warn(f, 2.4, clamp(f.t / q.at, 0, 1));
          /* A red lane on the ground: this way he comes. */
          if (f.trick === 'charge' && f.t < q.at) { const h = clamp(f.t / q.at, 0, 1), sx = Math.sin(f.yaw), sz = Math.cos(f.yaw); for (let i = 1; i <= 12; i++) for (const e of [1, -1]) fx.dot(f.x + sx * i * h + sz * e * 1.2, f.up + 0.05, f.z + sz * i * h - sx * e * 1.2, 0.1, [2, 0.35, 0.12], 0.6 * h); }
          if (f.trick === 'whirl' && f.t < q.till + 0.2) { const k = clamp(f.t / q.at, 0, 1) * clamp((q.till + 0.2 - f.t) * 5, 0, 1); fx.whirl(f, q.far * (0.35 + 0.65 * k), k * (f.t < q.at ? 0.6 : 1), this.t); if (f.t > q.at) fx.warn({ x: f.x, y: f.up, z: f.z }, q.slam, clamp((f.t - q.at) / (q.till - q.at), 0, 1)); }
          /* Look away: blue, red, blue, red, and the lamp gets brighter. */
          if (f.trick === 'flash' && f.t < q.at + 0.25) {
            const h = clamp(f.t / q.at, 0, 1), on = Math.sin(f.t * (14 + h * 22)) > 0, s = Math.sin(f.yaw), c = Math.cos(f.yaw), lx = f.x + s * 1.35 - c * 0.5, ly = f.up + 2.35, lz = f.z + c * 1.35 + s * 0.5;
            if (f.t < q.at) { fx.glow(f.x, f.up + 3.35, f.z, 2.6, on ? [0.2, 0.5, 2.6] : [2.6, 0.2, 0.2], 0.8); fx.glow(lx, ly, lz, 0.5 + h * h * 2.2, [2.4, 2.4, 2.2], 0.3 + h * 0.7); for (let i = 0; i < 5; i++) { const a = f.t * 2 + i * 1.257; fx.ray([lx, ly, lz], [lx + s * 1.5 + Math.cos(a) * c * 1.4 * h, ly + Math.sin(a) * 1.4 * h, lz + c * 1.5 - Math.cos(a) * s * 1.4 * h], 0.03 * h, [2, 2, 1.8], 0.5 * h); } if (f.hint !== f.n && this.me && this.me.alive) { f.hint = f.n; this.hud.tip('Look away from his lamp!', 1.5); } }
            else fx.glow(lx, ly, lz, 9, [3.4, 3.4, 3.2], 1);
          }
          /* Two beams like the hands of a clock. Thin at first, so you can see where they start. */
          if (f.trick === 'spin' && f.t < q.till + 0.15) {
            const on = f.t >= q.at && f.t < q.till, h = clamp(f.t / q.at, 0, 1);
            for (const r of game.beams(f, q)) {
              const from = [f.x + r.d[0] * 0.35, r.y, f.z + r.d[2] * 0.35], to = [f.x + r.d[0] * r.len, r.y, f.z + r.d[2] * r.len];
              fx.ray(from, to, on ? 0.075 : 0.012 + 0.01 * h, [2.2, 0.35, 1.5], on ? 0.85 + 0.15 * Math.sin(this.t * 50) : 0.25 + 0.4 * h);
              if (on) { fx.glow(to[0], to[1], to[2], 0.7, [2.2, 0.4, 1.5], 0.9); fx.glow(from[0], from[1], from[2], 0.8, [2.2, 0.5, 1.7], 0.8); for (let i = 1; i < r.len; i += 1.4) fx.glow(f.x + r.d[0] * i, f.up + 0.05, f.z + r.d[2] * i, 0.9, [0.9, 0.1, 0.6], 0.28); if (Math.random() < 0.4) fx.spark(to[0], to[1], to[2], [-r.d[0], 0.4, -r.d[2]], 2, [3, 0.9, 2], 3); }
            }
          }
          if (f.trick === 'charge' && f.t > q.at && f.t < q.till && Math.random() < 0.8) fx.puff(f.x - Math.sin(f.yaw) * 0.6, f.up + 0.2, f.z - Math.cos(f.yaw) * 0.6, [0, 0.5, 0], 2, [0.34, 0.31, 0.3], 0.45, 0.4);
        }
        if (f.kind === 'boss' && !['neon', 'moon', 'station', 'park', 'candy', 'castle', 'ship', 'deep', 'mall', 'school', 'orbit', 'bedroom', 'hospital', 'stadium', 'islands', 'house', 'times', 'museum', 'mine', 'pixel'].includes(f.base) && Math.random() < 0.3) fx.puff(f.x - Math.sin(f.yaw) * 0.5, f.y + 3.2, f.z - Math.cos(f.yaw) * 0.5, [0, 1, 0], 1, f.base === 'train' ? [0.85, 0.86, 0.88] : [0.05, 0.045, 0.04], 0.3, 0.4, 1.5);
        /* A moan now and then, from whoever feels like it. */
        if (f.state === 'move' && !['human', 'drone', 'dummy'].includes(f.kind) && (f.moan = (f.moan === undefined ? rand(0, 6) : f.moan) - dt) < 0) { f.moan = rand(3.5, 9); this.sound.play(f.kind === 'runner' || f.kind === 'leaper' ? 'snarl' : f.kind === 'spitter' && Math.random() < 0.5 ? 'gurgle' : VOICE[f.kind] ? pick(VOICE[f.kind]) : WALKERS.includes(f.kind) ? pick(['moan1', 'moan2', 'moan3']) : 'grunt', { x: f.x, z: f.z, vol: f.kind === 'boss' ? 1.1 : 0.75, vary: 0.3, rate: f.kind === 'boss' ? 0.6 : f.kind === 'mini' ? 1.7 : 1, gap: 0.25 }); }
      }
      for (const [f, b] of this.bodies) if (f.dead || !game.foes.includes(f)) { this.bodies.delete(f); this.store(b); }

      /* --- the fallen --- */
      this.dead = this.dead.filter((d) => {
        const on = CS.poseDead(d.body, d, dt), T1 = d.kind === 'boss' || d.kind === 'brute' ? 0.85 : 0.55;
        if (!d.down && d.t > T1 && d.kind !== 'drone' && d.kind !== 'human') { d.down = true; this.sound.play('step2', { x: d.x, z: d.z, vol: 1, rate: 0.6 }); if (!world.real) { fx.puff(d.x, 0.1, d.z, [0, 0.3, 0], 3, world.soil, 0.4, 0.35); fx.splatter({ kind: d.kind, x: d.x + d.back * Math.sin(d.foe.yaw) * 0.6, z: d.z + d.back * Math.cos(d.foe.yaw) * 0.6 }); } }
        if (d.landed) { d.landed = false; this.sound.play('clang', { x: d.x, z: d.z, vol: 0.5, rate: 1.4 }); fx.spark(d.x, 0.2, d.z, [0, 1, 0], 10, [2, 1.5, 0.8], 4); }
        if (d.kind === 'drone' && d.t < 1) fx.puff(d.x, d.y + d.body.mesh.position.y, d.z, [0, 0.4, 0], 1, [0.07, 0.07, 0.07], 0.2, 0.4);
        const g = d.body.own.uGone.value;
        if (g > 0.02 && g < 0.9) { const k = d.back * 0.8 * d.body.size; for (let i = 0; i < (d.kind === 'boss' ? 4 : 1); i++) { const r = Math.random(); fx.ash(d.x + Math.sin(d.foe.yaw) * k * r * (d.kind === 'drone' ? 0 : 1), 0.1, d.z + Math.cos(d.foe.yaw) * k * r * (d.kind === 'drone' ? 0 : 1), 0.3, 1); } }
        if (!on) this.store(d.body);
        return on;
      });

      /* --- friends --- */
      for (const p of game.players) {
        if (p.me) continue;
        let q = this.peers.get(p.id);
        /* Somebody who was caught looks different from then on, and for an emote they put the gun away. */
        const act = p.alive && p.act ? this.acting(p) : null, look = (p.look || 0) + (act || game.calm ? CS.BARE : 0);
        if (q && q.look !== look) { this.store(q.body); q.body = this.borrow('human', look); q.look = look; }
        if (!q) { q = { body: this.borrow('human', look), look, pace: 0, x: p.x, z: p.z, speed: 0 }; this.peers.set(p.id, q); }
        q.body.wear(p.hat, p.look || 0, p.jet ? 'k-jet' : p.pack); q.body.burns = p.jet ? p.jet === 2 : undefined;
        q.rise = damp(q.rise || 0, clamp(((p.y || 0) - (q.wasY === undefined ? p.y || 0 : q.wasY)) / Math.max(dt, 1e-3), -9, 9), 9, dt); q.wasY = p.y || 0;
        this.sizeUp(q.body, p);
        this.arm(q.body, p, act);
        const went = Math.hypot(p.x - q.x, p.z - q.z);
        q.x = p.x; q.z = p.z;
        if (went < 1) q.pace += went;
        q.speed = damp(q.speed, went / Math.max(dt, 1e-4), 10, dt);
        q.fallen = damp(q.fallen || 0, p.alive ? 0 : 1, 6, dt);
        CS.pose(q.body, { kind: 'human', flying: Math.abs(q.rise) > 0.9 || p.jet === 2, act, easy: game.calm, look: p.look || 0, pace: q.pace, speed: Math.min(q.speed, 5), state: 'move', t: 0, n: 0, pitch: p.pitch || 0, swipe: p.slash === undefined ? -1 : game.time - p.slash, low: p.low || 0, lean: this.legs(q, p, p.yaw + Math.PI, dt) }, t);
        q.y = damp(q.y === undefined ? p.y || 0 : q.y, p.y || 0, 24, dt);
        q.body.root.visible = (p.thing === undefined || !p.alive) && !p.away;
        if (p.away) continue;
        if (!q.body.root.visible) { this.showThing(p.id, p, q.y); continue; }
        q.body.root.position.set(p.x, q.y, p.z);
        q.body.root.rotation.y = p.yaw + Math.PI;
        q.body.mesh.rotation.x = -1.45 * q.fallen;
        q.body.mesh.position.y = 0.14 * q.fallen;
        if (p.guard) fx.bubble(p.x, q.y, p.z);
      }
      for (const [id, q] of this.peers) if (!game.players.some((p) => p.id === id)) { this.peers.delete(id); this.store(q.body); }

      if (world.spots) world.spots.under(game, this.eye);
      this.stageThings(dt);
      if (!fx.floor) fx.floor = (x, z, y) => this.game.floorAt(x, z, y);
      fx.nades(game.nades);
      fx.rockets(game.rockets, dt);
      fx.bolts(game.bolts, dt, game);
      if (game.ticks.length && this.showTicks) this.showTicks(game);
      if (dt) fx.rings(game.rings);
      fx.mines(game.mines);
      if (dt) fx.fires(game.fires);
      fx.drops(game.drops);
      if (game.flags || fx.poles) fx.flags(game, dt);
      /* Aiming something you throw: see where it goes. Aiming a gun: a small mark for where a throw would land. */
      if (me && me.alive && me.kit.count > 0 && (o.holding ? me.sets : me.scoped && me.lobs && !me.gun.def.glass)) { fx.keepSpot = o.holding ? 2 : 1; fx.eye = this.eye; fx.aimAt(me.preview(o.ray), !o.holding); }
      fx.update(dt, this.eye);

      if (me) {
        this.arms.light(world, fx, camera);
        this.arms.update({ player: me, dt, turnX: o.turnX || 0, turnY: o.turnY || 0, walked: me.walked || 0, speed: Math.hypot(me.vx, me.vz), rush: me.skidding > 0 ? 0 : Math.min(1, this.rush), low: this.sled, fly: me.grounded ? 0 : me.vy, holding: Boolean(o.holding) && me.kit.count > 0 && me.sets, aspect: camera.aspect });
      }
      this.fear = damp(this.fear || 0, clamp(fear, 0, 1), 1.5, dt);
      this.sound.mood({ wind: world.real ? 0.12 : 0.75, rain: world.real ? 0 : world.now.rain, fear: 0.35 + this.fear * 0.65 });
    }

    /* You can hardly see a ghost until it is close, strikes, or was hit. */
    haze(b, f, d, dt) {
      const near = clamp((7.5 - d) / 5, 0, 1), hit = this.t - (f.seenHurt === undefined ? -9 : f.seenHurt), want = f.ice > 0 ? 0.9 : Math.max(0.09 + 0.05 * Math.sin(this.t * 1.9 + f.look), near * 0.5, f.state === 'attack' ? 0.75 : 0, hit < 1.2 ? 0.8 : 0);
      b.mesh.material.opacity = damp(b.mesh.material.opacity, want, 7, dt);
      if (dt && Math.random() < 0.1) this.fx.puff(f.x, f.y + rand(0.2, 1.4), f.z, [0, 0.2, 0], 1, [0.4, 0.52, 0.62], 0.3, 0.1);
    }

    /* Eyes that glow through the fog, but only when they look your way. */
    eyes(b, f, d) {
      const big = f.kind === 'boss' ? CS.GLOWS[f.base] || CS.GLOWS.arena : null, bone = b.bones.head || b.bones.eye, c = big ? big.eyes : EYES[f.kind] || [1.7, 0.4, 0.12];
      b.root.updateMatrixWorld(true);
      this.w.set(0, f.kind === 'drone' ? 0 : 0.12, f.kind === 'drone' ? 0.1 : 0.14).applyMatrix4(bone.matrixWorld);
      const look = ((this.eye.x - f.x) * Math.sin(f.yaw) + (this.eye.z - f.z) * Math.cos(f.yaw)) / (d || 1);
      if (look < 0.1) return;
      const k = clamp(look * 1.3, 0, 1) * clamp(d / 4, 0.25, 1), night = this.world.real ? 0.4 : this.world.mood === 'day' ? 0.35 : 0.75;
      this.fx.glow(this.w.x, this.w.y, this.w.z, (f.kind === 'boss' ? 1.3 : f.kind === 'brute' ? 0.62 : 0.4) * (0.7 + night * 0.6), c, k * night * 0.5);
      if (f.kind === 'boss') { this.w.set(0, 0.42, 0.5).applyMatrix4(b.bones.spine.matrixWorld); this.fx.glow(this.w.x, this.w.y, this.w.z, 2.6, big.core, k * 0.5); }
      /* Charging up: the eye lights, or the ground around it glows. */
      if (big && f.state === 'throw') { const trick = this.game.trickOf(f), q = CS.TRICKS[trick], h = clamp(f.t / q.at, 0, 1); if (f.t < q.at && ['laser', 'curse', 'meteor', 'books', 'whirl', 'spin'].includes(trick)) this.fx.glow(this.w.x, this.w.y + (trick === 'laser' ? 0.9 : 0), this.w.z, 0.6 + h * 2.6, ({ laser: [2.6, 0.4, 1.6], meteor: [2.6, 0.9, 0.15], books: [1.2, 0.5, 2.4], whirl: [0.3, 1.6, 2], spin: [2.4, 0.5, 1.7] })[trick] || [0.5, 2.2, 0.5], h); }
      if (f.kind === 'exploder') { const h = f.state === 'charge' ? clamp(f.t / 0.85, 0, 1) : 0; this.fx.glow(f.x, f.y + 1.05, f.z, 1.1 + h * 2.4, [1.5, 0.5, 0.06], 0.28 + h * (0.4 + 0.5 * Math.sin(h * h * 34))); }
      if (f.kind === 'medic') this.fx.glow(f.x, f.y + 1.35, f.z, f.state === 'charge' ? 1.2 + f.t * 2 : 0.9, [0.1, 0.9, 0.4], f.state === 'charge' ? 0.7 : 0.22);
      if (f.kind === 'spitter' && f.state === 'charge') this.fx.glow(f.x + Math.sin(f.yaw) * 0.6, f.y + 1.02, f.z + Math.cos(f.yaw) * 0.6, 0.7 + f.t * 0.7, [0.35, 0.85, 0.06], clamp(f.t * 0.8, 0, 0.6));
      if (f.kind === 'drone' && f.state === 'charge') this.fx.glow(this.w.x, this.w.y, this.w.z, 0.5 + f.t * 1.5, [0.5, 1.8, 2.5], clamp(f.t, 0, 1));
    }

    /* vault: the secret room you are in, which is shown in place of the map. */
    render(withArms, vault) {
      const r = this.renderer;
      r.clear();
      if (vault) vault.draw(r, this.camera, this.camera.position.y - this.me.y);
      else {
        /* On slower phones the shadows move every second or fourth picture. Nobody sees it, and it is a lot less work. */
        const every = { tiny: 4, low: 2 }[this.world.level] || 1, { shadow } = this.world.sun;
        r.shadowMap.autoUpdate = every === 1 || !shadow.map || (this.drawn = (this.drawn || 0) + 1) % every === 0;
        r.render(this.scene, this.camera);
        r.shadowMap.autoUpdate = true;
      }
      if (withArms) { r.clearDepth(); r.render(this.arms.scene, this.arms.camera); }
    }

    /* World spot to screen spot. Returns null when it is behind you. */
    place(x, y, z) {
      const v = this.v.set(x, y, z).project(this.camera);
      if (v.z > 1 || v.z < -1) return null;
      return { x: (v.x * 0.5 + 0.5) * this.size.w, y: (0.5 - v.y * 0.5) * this.size.h };
    }

    dispose() {
      if (this.feast) this.feast.dispose();
      this.clearThings();
      for (const k in this.pool) for (const b of this.pool[k]) b.dispose();
      for (const [, b] of this.bodies) b.dispose();
      for (const [, q] of this.peers) q.body.dispose();
      for (const d of this.dead) d.body.dispose();
      this.fx.dispose();
      this.world.dispose();
      this.arms.dispose();
      this.fx = this.world.onThunder = null;
    }
  };
})();
