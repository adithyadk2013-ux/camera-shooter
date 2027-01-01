/* Camera Shooter - looking for the secret places: the golden camera on the map, the shot that hits it, the door that opens,
   and your visit to the room below. The room itself is in secrets.js, where everything is hidden in lands.js.              */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, $ = (id) => document.getElementById(id);
  /* tall: the middle of the camera above its feet, wide: how close a shot has to be, stay: seconds in the room while your friends
     fight on, calm: seconds nobody can hurt you when you are back, step: how close to the middle of the door you have to be. */
  const FIND = { tall: 0.35, wide: 0.27, stay: 25, calm: 2.5, step: 0.62 };
  CS.FIND = FIND;

  /* Does a shot from o to end pass the camera at c? */
  CS.passes = (o, end, c, wide = FIND.wide) => {
    const d = [0, 1, 2].map((i) => end[i] - o[i]), len = Math.hypot(...d) || 1e-6, t = clamp([0, 1, 2].reduce((s, i) => s + (c[i] - o[i]) * d[i], 0) / len, 0, len + 0.4);
    return Math.hypot(...[0, 1, 2].map((i) => o[i] + (d[i] / len) * t - c[i])) < wide + t * 0.006;
  };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* A new game: hide the camera. */
    hunt() {
      this.huntOver();
      const { game, view } = this, q = CS.SECRETS[game.world];
      if (!q || game.mode !== 'survival' || game.play || game.core || view.world.real || view.kind !== game.world) return;
      const [x, y, z, yaw] = q.cam, k = new CS.Sculpt();
      CS.filmCamera(k);
      const geo = k.geometry(), mesh = new T.Mesh(geo, view.world.stuff);
      mesh.position.set(x, y, z); mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true;
      view.scene.add(mesh);
      const f = (this.find = { map: game.world, x, y: y + FIND.tall, z, door: { x: q.door[0], z: q.door[1] }, is: 'hidden', t: 0, near: 0, mesh, geo, scene: view.scene });
      game.on((type, d) => {
        if (this.find !== f || f.is !== 'hidden' || !this.me) return;
        const { me } = this, c = [f.x, f.y, f.z], sees = (a, b, e) => game.clear(a, b, e, ...c);
        /* In the house a shot goes straight through the room, so there everything is worked out as the one who shoots sees it. */
        const as = (p) => (game.fold ? [...CS.fold.seen(d.ray.o[0], p[0], p[1]), p[2]] : p);
        if (type === 'shot' && d.by === me.id && d.lines.some((l) => CS.passes(d.ray.o, as(l.end), as(c))) && game.canSpot(d.ray.o, ...c)) this.unhide();
        else if (type === 'blast' && Math.hypot(d.x - f.x, d.y - f.y, d.z - f.z) < Math.min(2.2, d.radius * 0.7) && sees(d.x, Math.max(0.35, d.y + 0.2), d.z)) this.unhide();
        else if (type === 'slash' && d.by === me.id) { const dx = f.x - me.x, dz = f.z - me.z; if (Math.hypot(dx, dz) < 1.9 && Math.abs(f.y - me.eye) < 2 && Math.abs(CS.wrap(Math.atan2(-dx, -dz) - me.yaw)) < 0.8) this.unhide(); }
      });
      if (!CS.secretsIn(this.set) && this.set.total.games > 3 && this.set.total.games % 3 === 1) setTimeout(() => { if (this.find === f && f.is === 'hidden' && this.playing) this.hud.tip('Every map hides a golden camera. Find it and shoot it!', 5); }, 7000);
    },
    huntOver() {
      const f = this.find;
      if (this.vault) this.climb(true);
      if (!f) return;
      this.find = null;
      if (f.mesh) f.scene.remove(f.mesh);
      if (f.hatch) { f.scene.remove(f.hatch.group); f.hatch.dispose(); }
      f.geo.dispose();
    },
    /* You shot it. The door opens. */
    unhide() {
      const f = this.find, { view, sound } = this;
      f.is = 'open'; f.t = 0;
      f.scene.remove(f.mesh); f.mesh = null;
      view.fx.spark(f.x, f.y, f.z, [0, 1, 0], 26, [3.4, 2.2, 0.6], 5); view.fx.glow(f.x, f.y, f.z, 2.6, [2.4, 1.6, 0.5], 1);
      sound.play('clang', { vol: 0.5, rate: 1.7 }); sound.play('secret', { vol: 0.9, vary: 0 });
      this.buzz([30, 40, 60]);
      f.hatch = CS.secretDoor(view.world.stuff, CS.vaultGlow(f.map));
      f.hatch.set(f.door.x, f.door.z); f.scene.add(f.hatch.group); f.hatch.show(0, 0);
      this.hud.banner('A secret door opened', 'Follow the golden light', 3.2);
      /* Get the room ready now, so that nothing stutters when you step in. */
      setTimeout(() => { if (this.find === f && !f.room) { f.room = new CS.Vault(f.map, this.knows(f.map), this.level); try { this.renderer.compile(f.room.scene, f.room.camera); } catch (e) { /* then it takes a moment later */ } } }, 700);
    },
    /* The maps whose room you know, with the one you are in. */
    knows(map) { const { more } = this.set; return Object.keys(CS.SECRETS).filter((id) => id === map || more['sec' + id] > 0); },

    /* Every frame, whether you are outside or in there. */
    findStep(dt) {
      const f = this.find, { me, view, game } = this;
      if (f && me.safe > 0 && !this.vault) me.safe = Math.max(0, me.safe - dt);
      if (this.hud.gild > 0) this.hud.gild = Math.max(0, this.hud.gild - dt * 1.7);
      if (!f) return;
      f.t += dt;
      if (f.is === 'hidden') {
        /* It glints when you are close and can see it, and tinkles now and then. */
        if ((f.look = (f.look || 0) - dt) < 0) { f.look = 0.2; const q = game.fold ? CS.fold.seen(me.x, f.x, f.y) : [f.x, f.y], d = Math.hypot(q[0] - me.x, q[1] - me.eye, f.z - me.z); f.seen = me.alive && d < 10 && game.canSpot([me.x, me.eye, me.z], f.x, f.y, f.z) ? d : 0; }
        const beat = f.t % 2.6;
        if (f.seen) { const k = Math.max(0, 1 - Math.abs(beat - 0.3) * 4); if (k) view.fx.glow(f.x + 0.06, f.y + 0.12, f.z, 0.3 + k * 0.5, [2.2, 1.6, 0.6], k * 0.9); if (f.seen < 6 && beat < dt) this.sound.play('twinkle', { vol: 0.16, rate: 1.7 }); }
        return;
      }
      if (f.is === 'open' || f.is === 'in') f.hatch.show(Math.min(1, f.t / 1.4), f.t);
      if (f.is === 'shut') { const k = 1 - f.t / 1.2; if (k <= 0) { f.is = 'done'; f.scene.remove(f.hatch.group); f.hatch.dispose(); f.hatch = null; } else f.hatch.show(k, f.t); return; }
      if (f.is === 'open') {
        view.fx.glow(f.door.x, 0.5, f.door.z, 2.2, [1.5, 1, 0.35], 0.3);
        if (f.t > 1.4 && me.alive && me.grounded && me.y < 0.4 && !this.ended && Math.hypot(me.x - f.door.x, me.z - f.door.z) < FIND.step) this.descend();
      }
    },
    /* Down the stairs. */
    descend() {
      const f = this.find, { me, game } = this;
      f.is = 'in'; f.t = 1.4;
      this.vault = f.room || new CS.Vault(f.map, this.knows(f.map), this.level);
      f.room = null;
      me.calm(); me.wants = me.scoped = false; me.volley = null; me.queued = null; if (me.skidding > 0) me.endSkid();
      me.vx = me.vz = 0; me.low = 0; me.running = false; me.away = true; me.safe = 9;
      this.home = me.yaw; me.yaw = 0; me.pitch = -0.04;
      this.leaveIn = this.net.mode ? FIND.stay : 0; this.wentIn = 0;
      /* What the screen shows of the game outside: nothing. */
      this.quiet = Object.create(game, Object.fromEntries(['foes', 'players', 'drops', 'mines'].map((k) => [k, { value: [], writable: true }])));
      this.hud.gild = 1; this.hud.pops = []; this.hud.cuts = []; this.view.lift = this.view.veer = 0;
      this.input.clear();
      if (!this.input.isTouch) this.input.lock();
      this.sound.play('skid', { vol: 0.4, rate: 0.7 }); this.sound.play('level', { vol: 0.6, rate: 0.75 });
      this.hud.banner('A secret room', this.input.isTouch ? 'Walk to the chest' : 'Go and look in the chest', 2.6);
    },
    /* Walking around in the room. */
    vaultStep(dt) {
      const { vault: v, me, input } = this, stop = { x: 0, y: 0 }, free = this.playing;
      this.wentIn += dt; me.safe = 9;
      if (this.ended || !me.alive || this.game.phase === 'over') { this.climb(true); return; }
      const cuts = Math.max(1, Math.ceil(dt / 0.034)), ctl = free ? input.move : stop;
      let far = 0;
      for (let i = 0; i < cuts; i++) far += v.walk(dt / cuts, ctl, me.yaw, me.mods.speed);
      me.walked = (me.walked || 0) + far; me.vx = far / Math.max(dt, 1e-4); me.vz = 0; me.running = Boolean(ctl.run && ctl.y > 0.35);
      v.step(dt);
      if (v.near && v.open < 0) this.plunder();
      if (this.leaveIn > 0 && (this.leaveIn -= dt) <= 0) this.climb();
      else if (v.out && this.wentIn > 1.5) this.climb();
    },
    /* The chest. The first time on each map it pays coins, and every time you leave it healthy and with all your bullets. */
    plunder() {
      const { me, set, vault: v } = this, map = this.find.map, first = !(set.more['sec' + map] > 0);
      v.unlock();
      this.sound.play('chest', { vol: 1, vary: 0 }); this.buzz([20, 60, 40, 40, 80]);
      me.hp = me.maxHp;
      for (const g of Object.values(me.bag)) if (g.def.mag) { g.mag = Math.max(g.mag, me.magSize(g)); g.spare = Math.max(g.spare, me.room(g)); }
      me.kit.count = Math.max(me.kit.count, me.kit.def.count + me.belt);
      me.reloading = 0;
      setTimeout(() => this.sound.play('coin', { vol: 0.8 }), 1700);
      if (this.training) return;
      this.tally('sec' + map);
      const n = CS.secretsIn(set), all = Object.keys(CS.SECRETS).length, prize = first && CS.GOODS.find((g) => g.secret === n);
      this.hud.banner(first ? `Secret place ${n} of ${all}` : 'Treasure!', first ? 'Coins, health and all your bullets' : 'Full health and all your bullets', 3.4);
      this.award('Secret Finder'); if (n >= 15) this.award('Nothing Stays Hidden');
      this.save(); this.missions();
      if (prize) setTimeout(() => { this.hud.banner(`New ${{ hat: 'hat', paint: 'gun paint', pack: 'backpack' }[prize.kind]}: ${prize.name}`, 'It waits for you in Weapons', 4); this.sound.play('award', { vol: 0.9 }); this.menu.jackets(); }, 3600);
    },
    /* Back up. quick: the game is over or a new one starts. */
    climb(quick) {
      const { me, vault: v, find: f } = this;
      this.vault = null; this.quiet = null;
      if (v) v.dispose();
      if (me) { me.away = false; me.safe = quick ? 0 : FIND.calm; me.vx = me.vz = 0; if (this.home !== undefined) me.yaw = this.home; me.pitch = 0; }
      if (f && f.is === 'in') { f.is = 'shut'; f.t = 0; }
      if (quick) return;
      this.hud.gild = 1; this.input.clear();
      this.sound.play('poof', { vol: 0.6 }); this.hud.tip('Nobody can hurt you for a moment', 2);
    },
    /* Your buttons in there. */
    actVault(name) {
      if (name === 'pause') this.pause();
      else if (name === 'jump') { if (this.vault.hop()) this.sound.play('jump', { vol: 0.3 }); }
      else if (name === 'about') this.input.spin();
      else if ((name === 'trigger' || name === 'tap') && !this.toldQuiet) { this.toldQuiet = true; this.hud.tip('No shooting in here. The door is behind you', 2.4); }
      return '';
    },
    vaultLine() { return this.leaveIn > 0 ? `Secret room. Back in ${Math.ceil(this.leaveIn)}` : 'Secret room'; },
  });
})();
