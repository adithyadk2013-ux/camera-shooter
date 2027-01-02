/* Camera Shooter - ties everything together and keeps the clock. */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, $ = (id) => document.getElementById(id), store = CS.store, device = CS.device;
  const EVENTS = { rest: 3 };

  class App {
    constructor() {
      const kept = store.json('cs2', {}), base = { sens: 1, sound: 0.8, music: 0.6, gyro: true, help: true, hold: true, steps: true, buzz: true, lefty: false, aimTap: false, replay: true, seen: true, behind: false, saver: false, quality: 'auto', level: 1, world: 'arena', map: 'arena', look: 0, team: 'fight', size: 2, loadout: {}, best: { wave: 0, score: 0 }, total: { kills: 0, duels: 0, games: 0 }, tally: {}, more: {}, house: [], own: [], paint: '', win: '', parts: {}, daily: null, cuts: {}, gift: null, off: {}, claim: [], claimed: [] };
      const set = (this.set = { ...base, ...(kept && typeof kept === 'object' ? kept : {}) });
      /* Anything odd in what was saved falls back to a sensible choice. */
      set.level = CS.LEVELS[set.level] ? set.level : 1;
      set.map = CS.PLACES.includes(set.map) ? set.map : 'arena';
      set.keys = CS.readKeys(set.keys, [set.slideKey, set.slideName]);
      set.spots = CS.readSpots(set.spots);
      set.world = set.world === 'camera' ? 'camera' : set.map;
      if (!CS.TEAM.kinds.includes(set.team)) set.team = 'fight';
      if (!CS.TEAM.sizes.includes(set.size)) set.size = 2;
      if (!set.off || typeof set.off !== 'object') set.off = {};
      this.wearing({ ...set, got: store.json('ach', []) });
      this.account = new CS.Account(this);
      this.account.recall();
      this.sound = new CS.Sound();
      this.sound.volume = set.sound;
      this.hud = new CS.Hud();
      this.input = new CS.Input(this, set);
      this.net = new CS.Net(this);
      this.menu = new CS.Menu(this);
      this.pals = new CS.Pals(this);
      this.made = '';
      this.overlay = 'home';
      this.idle = true;
      this.scale = 1;
      this.slow = { n: 0, ms: 0, bad: 0 };
      this.last = 0;
      this.dress();
    }
    /* What belongs to the player, not the phone. A guest's is kept with the settings, an account's by itself. */
    progress() { const { best, total, tally, more, own, given, present, paint, look, loadout, parts, daily, cuts, gift, road, free } = this.set; return JSON.parse(JSON.stringify({ best, total, tally, more, own, given, present, paint, look, ...Object.fromEntries(CS.WORN.map((k) => [k, this.set[k]])), loadout, parts, daily, cuts, gift, road, free, got: this.got })); }
    /* What is on your guns: every part you bought, less the ones you took off on this phone. */
    get parts() { const { off } = this.set, parts = CS.partsWith(this.set); return Object.fromEntries(Object.entries(parts).map(([id, on]) => [id, Object.fromEntries(Object.entries(on).filter(([k]) => !(off[id] || []).includes(k)))])); }
    wearing(p) {
      const { got, when, ...rest } = CS.tidySave(p);
      Object.assign(this.set, rest);
      this.got = got;
      this.rows = null;
      this.paidAt = CS.playedCoins(this.progress());
      this.milestone = undefined;
      if (this.menu) { this.menu.me(); this.menu.jackets(); if (['home', 'arms', 'awards', 'shop', 'road'].includes(this.menu.at)) this.menu.show(this.menu.at); this.dress(); }
    }
    save() {
      this.bank();
      const { key, guest } = this.account, { got, ...mine } = key ? guest : this.progress();
      store.set('cs2', JSON.stringify({ ...this.set, ...mine }));
      store.set('ach', JSON.stringify(got));
      if (key) this.account.keep();
    }
    get name() { const a = this.account; return !a.on ? CS.cleanName($('name').value) : a.name || (this.net.myId ? CS.guestName(this.net.myId) : 'Guest'); }
    get playing() { return !this.idle && !this.overlay; }
    get solo() { return !this.net.mode; }
    /* The map you picked, and where Play takes you: that map, or your own room. */
    /* made: a map that a super admin built, for as long as the game is open. */
    get place() { return this.made || this.set.map; }
    get spot() { return this.made ? this.made : this.set.world === 'camera' && device.can('camera') ? 'camera' : this.set.map; }
    dress() {
      document.body.classList.toggle('lefty', this.set.lefty);
      this.input.place();
      if (this.idle) this.clothe(); else this.stale = true;
      this.net.last = '';
    }
    /* What you picked goes on you and your hands. After a match that is when the next one starts. */
    clothe() {
      const { view, set } = this;
      if (!view) return;
      this.stale = false;
      view.arms.dispose(); view.arms = new CS.Arms(set.look, set.paint, this.parts, set.edge); view.look = set.look; view.hat = set.hat; view.pack = set.pack; view.charm = set.charm; view.stepOn = set.step; view.arms.charmOn(set.charm);
      this.knowAll();
    }

    /* ================= getting ready ================= */

    async boot() {
      const step = async (k, text) => { $('load').querySelector('i').style.transform = `scaleX(${k})`; if (text) $('loadnote').textContent = text; await new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); }); };
      await step(0.1);
      let renderer;
      try { renderer = CS.makeRenderer($('gl')); } catch (e) { $('loadnote').textContent = 'This browser cannot draw 3D (WebGL is off). Try Chrome, Edge, Firefox or Safari.'; return; }
      this.renderer = renderer;
      renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pause(); this.dead = true; this.menu.toast('The picture was lost. Reloading.'); setTimeout(() => location.reload(), 1600); });
      const chip = (() => { try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch (e) { return ''; } })();
      const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
      this.guess = CS.guessTier({ chip, mem, cores, touch: device.touch });
      await step(0.2, 'Laying out the weapons');
      this.pics = CS.takePictures(renderer, undefined, '', {}, '', this.knowAll()); this.pics.marked = { ...this.marks };
      await step(0.4, CS.MAPS[this.place].load);
      this.feast();
      await this.build(this.place);
      await step(0.85, 'Waking something up');
      this.warm();
      this.menu.show('home');
      this.slots();
      addEventListener('resize', () => this.fit());
      addEventListener('orientationchange', () => setTimeout(() => this.fit(), 250));
      document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pause(); this.sound.rest(); if (!this.idle) this.save(); } else if (this.sound.ac) this.sound.wake(); });
      this.fit();
      this.idleGame();
      this.last = performance.now();
      const { render } = renderer.info;
      const loop = (now) => { requestAnimationFrame(loop); if (this.dead || !this.due(now)) return; const drawn = render.frame; this.frame(now); if (this.recorder) this.recorder.tick(now, render.frame !== drawn); };
      requestAnimationFrame(loop);
      await step(1);
      document.body.classList.remove('loading');
      this.doors();
    }

    /* Connections and install buttons turn up later, when they are ready. */
    async doors() {
      this.recLook = this.recLeft();
      device.peek().then(() => { if (this.menu.at === 'home') this.menu.home(); this.sensorNote(); });
      try { if (sessionStorage.getItem('cs2back')) { sessionStorage.removeItem('cs2back'); this.menu.toast('Allowed. Press Play to start.'); } } catch (e) { /* only a nicety */ }
      try {
        this.lookEvents();
        await this.account.start();
        this.pals.start();
        const link = device.kind === 'claude' ? await CS.claudeLink() : await CS.firebaseLink(this.account);
        if (link) {
          this.net.use(link);
          link.onstate = (s) => { if (s === 'refused' && !(performance.now() < this.asked)) { this.asked = performance.now() + 4000; this.account.gifts(); } if (s === 'lost') { this.menu.roomNote('This room closed. Make a new one.'); this.closeRoom(); } if (s === 'break' && this.net.mode) this.hud.tip('Connection lost, trying again'); };
          const code = CS.readCode(location.hash.slice(1));
          if (link.codes && code) { this.menu.open('friends'); this.openRoom(code); }
          if (link.codes) addEventListener('hashchange', () => { const c = CS.readCode(location.hash.slice(1)); if (c && c !== link.code && this.idle) { this.menu.open('friends'); this.openRoom(c); } });
        }
      } catch (e) { console.warn('Friends are unavailable:', e); }
      const b = $('install');
      if (device.kind === 'claude') {
        const d = await device.use('desktop');
        try { if (d && d.install && (await d.install.state()) === 'available') { b.hidden = false; b.onclick = () => d.install.request(); } } catch (e) { /* not in this window */ }
      } else if (device.kind === 'web') {
        const alone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
        addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); b.hidden = false; b.onclick = async () => { b.hidden = true; e.prompt(); }; });
        if (!alone && /iphone|ipad/i.test(navigator.userAgent)) { b.hidden = false; b.onclick = () => this.menu.toast('In Safari, tap Share, then Add to Home Screen.'); }
      }
      this.watchUpdates();
      this.menu.fileDoor();
    }
    sensorNote() { $('sensornote').textContent = device.kind === 'claude' && !device.can('motion') ? "Claude's phone app does not let pages use the camera or motion. Open this page in your phone's browser for those." : ''; }

    async build(kind) {
      const level = this.startPace();
      if (this.view) this.view.dispose();
      this.view = new CS.View({ renderer: this.renderer, kind, game: new CS.Game({ world: kind }), quality: level, sound: this.sound, hud: this.hud, wear: this.set.look, paint: this.set.paint, parts: this.parts, edge: this.set.edge });
      this.view.look = this.set.look; this.view.hat = this.set.hat; this.view.pack = this.set.pack; this.view.charm = this.set.charm; this.view.stepOn = this.set.step; this.view.arms.charmOn(this.set.charm);
      this.showBehind();
      this.knowAll();
      document.body.classList.toggle('dark', CS.feastDark(CS.season) || ['neon', 'moon', 'deep', 'orbit', 'hospital', 'museum', 'mine'].includes(CS.baseOf(kind)));
      this.view.video = $('cam');
      this.fit();
    }
    /* Get the first use of everything over with now, so nothing stutters later. */
    warm() { const mine = CS.openGuns(this.progress()); this.view.warm(CS.WEAPON_IDS.filter((id) => !CS.WEAPONS[id].hidden && (!CS.locked(id) || mine.includes(id)))); }
    /* The map behind the menu follows your choice. Building one takes a moment, so let the button light up first. */
    showPlace() {
      clearTimeout(this.placeT);
      this.placeT = setTimeout(async () => { if (!this.idle || this.busy || this.view.kind === this.place) return; await this.build(this.place); this.warm(); this.idleGame(); }, 60);
    }
    async requality() { await this.build(this.view.kind); this.warm(); this.idleGame(); }

    fit() {
      const w = innerWidth, h = innerHeight;
      if (!this.view || !w || !h) return;
      const q = CS.QUALITY[this.level];
      this.view.resize(w, h, Math.min(devicePixelRatio || 1, this.set.saver ? Math.min(q.ratio, 1.25) : q.ratio) * this.scale);
      this.hud.resize(w, h, { tiny: 1.2, low: 1.5 }[this.level] || (this.set.saver ? 1.6 : 2));
      this.input.place();
      this.dirty = true;
    }

    slots() {
      const box = $('slots');
      box.textContent = '';
      const tap = (key, inside, fn) => { const b = document.createElement('button'), k = document.createElement('kbd'); k.dataset.key = key; b.append(inside, k); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.pointerType !== 'mouse') this.input.touchy(true); fn(); }); return b; };
      const pic = () => { const img = document.createElement('img'); img.alt = ''; return img; };
      const swap = document.createElement('span');
      swap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h11.500l-3-3L14 3.500 19.500 9 14 14.500 12.500 13l3-3H4zM20 16H8.500l3 3L10 20.500 4.500 15 10 9.500l1.500 1.500-3 3H20z"/></svg>';
      const change = tap('browse', swap, () => this.act('browse'));
      change.id = 'change';
      change.setAttribute('aria-label', 'Change weapon');
      change.setAttribute('aria-expanded', 'false');
      box.append(change);
      /* The last one is only there while you carry the rocket launcher. */
      for (let i = 0; i < 4; i++) { const b = tap('gun' + (i + 1), pic(), () => this.act('slot', i)); b.dataset.slot = i; b.hidden = i === 3; box.append(b); }
      this.forgeStart();
      $('kit').querySelector('b').id = 'kitn';
      const strip = $('strip');
      strip.textContent = '';
      for (const id of CS.CYCLE) {
        const w = CS.WEAPONS[id];
        const b = document.createElement('button'), img = pic(), n = document.createElement('span');
        img.src = this.pics[id]; n.textContent = w.short || w.name; b.setAttribute('aria-label', w.name); b.dataset.id = id; b.append(img, n);
        /* On release, so a long row can be scrolled with a finger. */
        b.addEventListener('click', (e) => { e.preventDefault(); this.act('pick', id); });
        strip.append(b);
      }
    }
    /* What you are carrying, on the buttons. */
    hands() {
      const now = this.me.gun.def;
      this.sound.soon(this.me.gun.id, ...(now.spin ? ['spin'] : []), ...(now.reach ? ['swish', 'slice', 'whack'] : []), ...(now.draw ? ['pull', 'taut', 'nock', 'stick'] : []), ...({ firebomb: ['fireup', 'crash'], icebomb: ['freeze', 'crack'], mine: ['clunk', 'beep'], shield: ['guard', 'block'], hook: ['hookshot', 'hookbite', 'reel'], jetpack: ['jet', 'jetup', 'jetout'], portal: ['portal', 'zap', 'through'], blackhole: ['holein', 'holeout', 'boom'], umbrella: ['unfold', 'refold', 'ping'], jelly: ['plop', 'boing'], cloak: ['veilon', 'veiloff'] }[this.me.kit.id] || []), ...(now.comes ? ['swish', 'whir', 'caught', 'clack', 'whack'] : []));
      const { me, pics } = this;
      if (!me) return;
      /* Gun game and Infection give you one weapon, so there is nothing to change to. */
      $('change').hidden = Boolean(me.only); $('kit').hidden = Boolean(me.only) && !me.kit.def.hidden;
      $('reload').hidden = Boolean(me.only) && !me.gun.def.mag;
      this.picture(me.gun.id, me.kit.id);
      if (pics[me.kit.id]) $('kit').querySelector('img').src = pics[me.kit.id];
      $('slots').hidden = Boolean(me.only) && !pics[me.gun.id];
      for (const b of $('slots').querySelectorAll('[data-slot]')) { const i = +b.dataset.slot, g = me.guns[i]; b.hidden = !g; if (!g) continue; if (pics[g.id]) b.querySelector('img').src = pics[g.id]; b.setAttribute('aria-label', g.def.name); b.setAttribute('aria-pressed', i === me.slot); }
      const all = me.arsenal;
      $('strip').classList.toggle('many', all.length > 8);
      $('strip').classList.toggle('lots', all.length > 15);
      for (const b of $('strip').children) { b.hidden = !all.includes(b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === me.gun.id); }
    }
    /* The row of all your weapons, over the running game. It goes away by itself. */
    strip(open, time = 1.7) {
      this.stripFor = open ? time : 0;
      if (this.stripOn === open) return;
      this.stripOn = open;
      if (open) setTimeout(() => { const now = $('strip').querySelector('[aria-pressed=true]'); if (now) now.scrollIntoView({ block: 'nearest' }); }, 0);
      $('strip').hidden = !open;
      $('change').setAttribute('aria-expanded', open);
    }

    /* ================= the scene behind the menu ================= */

    idleGame() {
      if (!this.idle || this.gaze) return;
      this.huntOver();
      const g = (this.demo = new CS.Game({ world: this.view.kind, seed: 7 }));
      g.clock = 1e9;
      this.view.restart(g);
      this.view.world.setMood('day', true);
      this.walkers = (CS.MAPS[this.view.kind].walk || []).map(([kind, x0, z0, x1, z1, v, look], i) => { const f = g.spawn(kind, { x: x0, z: z0 }, { remote: true, quiet: true, look }); f.state = 'move'; f.t = 9; return { f, x0, z0, x1, z1, v, k: 0.32 + i * 0.13 }; });
    }
    idleStep(dt) {
      const v = this.view, t = (this.idleT = (this.idleT || 0) + dt), tall = innerHeight > innerWidth;
      for (const w of this.walkers || []) {
        const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
        w.k += (w.v * dt) / len;
        if (w.k > 1 && w.f.kind !== 'drone') w.k = 1;
        const k = w.f.kind === 'drone' ? 0.5 + Math.sin(t * 0.3) * 0.5 : w.k;
        w.f.tx = w.x0 + (w.x1 - w.x0) * k; w.f.tz = w.z0 + (w.z1 - w.z0) * k;
        w.f.tyaw = Math.atan2((tall ? 0 : -0.4) - w.f.x, 6.4 - w.f.z);
        if (w.f.x === w.x0 && w.f.z === w.z0) { w.f.x = w.f.tx; w.f.z = w.f.tz; }
      }
      this.demo.step(dt);
      this.feastStep(dt);
      v.eye.set(tall ? 1.2 : 0.1, 1.32, 5.4);
      v.camera.position.copy(v.eye);
      v.camera.rotation.set(tall ? -0.25 : 0.03 + Math.sin(t * 0.23) * 0.008, (tall ? -0.05 : 0.02) + Math.sin(t * 0.17) * 0.02, Math.sin(t * 0.2) * 0.004);
      v.sound.ear = { x: v.eye.x, z: v.eye.z, yaw: 0 };
      v.update(dt, null, {});
      v.render(false);
    }

    /* ================= starting ================= */

    /* Straight from a tap: this is the only moment phones let us ask for things. */
    async ready(camera) {
      this.sound.wake();
      const motion = device.touch && (this.set.gyro || this.set.steps) && device.can('motion');
      device.fill();
      const got = await device.allow(camera, motion);
      if (got.motion || (device.kind !== 'claude' && motion)) this.input.listen();
      return got;
    }
    async askMotion() { if (!device.can('motion')) { this.menu.toast("Motion is not available here. Try your phone's browser."); return; } const got = await device.allow(false, true); if (got.motion) this.input.listen(); }

    /* play: '' for ordinary waves, 'rush' for one boss after the other. */
    async play(play = '') {
      if (this.busy) return;
      this.busy = true;
      try {
        /* A base needs a map to stand on. */
        const camera = this.spot === 'camera' && play !== 'base' && !CS.QUESTS[play], got = await this.ready(camera);
        await this.start({ mode: 'survival', play, world: camera && got.camera ? 'camera' : CS.mapFor(play, this.place), wanted: camera });
      } finally { this.busy = false; }
    }
    /* A duel with whoever has that name, or with a bot that borrows it. */
    async callOut(text) {
      const want = String(text || '').trim().toLowerCase(), p = want && [...this.net.people.values()].find((q) => q.name.toLowerCase() === want);
      if (p) { this.net.challenge(p.id); this.menu.duelNote(`Challenge sent to ${p.name}. Waiting for an answer.`); this.ready(false); return; }
      if (this.busy) return;
      this.busy = true;
      try { await this.ready(false); await this.start({ mode: 'duel', world: this.place, bot: CS.cleanName(text, 'Rook') }); } finally { this.busy = false; }
    }
    async duel({ rival, gid, side, world, rounds }) { this.menu.asked(null); await this.ready(false); await this.start({ mode: 'duel', world, net: 'duel', rival, gid, side, rounds }); }
    async together(play) {
      if (this.busy) return;
      this.busy = true;
      try { const wait = this.ready(false); const o = this.net.together(play); await wait; await this.start({ mode: 'survival', play: o.play, world: o.world, net: 'coop', gid: o.gid, guest: o.guest, level: o.guest ? o.level : this.set.level }); } finally { this.busy = false; }
    }
    /* ---------- team battles ---------- */
    /* A battle of your own. In a room your friends can join it, and bots take the empty places. */
    async openBattle({ kind = this.set.team, size = this.set.size, world = this.place, level = this.set.level, side = 0 } = {}) {
      if (CS.TEAM.party(kind)) side = 0;
      size = Math.min(size, Math.max(...CS.TEAM.sizesOf(kind)));
      if (this.busy) return;
      this.busy = true;
      try { await this.ready(false); await this.start({ mode: 'team', kind, size, world, level, seat: side * size, own: kind === 'own' ? CS.ownCode(this.house) : 0, ...(this.net.ready ? { net: 'team', gid: Math.random().toString(36).slice(2, 10) } : {}) }); } finally { this.busy = false; }
    }
    /* Take a bot's place in the battle that is on. */
    async joinBattle(side) {
      const on = this.net.battle(); if (on && CS.TEAM.party(on.kind)) side = undefined;
      if (this.busy) return;
      const b = this.net.battle();
      if (!b || b.full) { this.menu.toast(b ? 'That battle is full.' : 'That battle is over.'); return; }
      this.busy = true;
      try { const wait = this.ready(false); await wait; await this.start({ mode: 'team', net: 'team', guest: true, gid: b.gid, kind: b.kind, size: b.size, luck: b.luck, own: b.own, world: b.world, level: b.level, seat: this.net.freeSeat(b, side) }); } finally { this.busy = false; }
    }
    crowded() { this.menu.toast('That battle is full.'); this.exit(); }
    /* Quick match: into any battle that is on, or a new one with bots until somebody comes. */
    async quick() {
      if (this.busy) return;
      this.busy = true;
      const { net } = this, { link } = net, me = (this.seeking = {}), off = () => this.seeking !== me, nap = (ms) => new Promise((r) => setTimeout(r, ms));
      const look = async () => {
        for (let n = 0; n < 16 && !off(); n++) { const b = net.battle(); if (b) return b; await nap(100); }
        /* Somebody else is looking as well: whoever waits longer joins the other. */
        for (let n = Math.random() * 14; n > 0 && net.people.size && !off(); n--) { const b = net.battle(); if (b) return b; await nap(100); }
        return null;
      };
      let b = null, alone = !net.ready && !(link && link.codes);
      try {
        this.menu.open('seek');
        const wait = this.ready(false);
        if (link && link.codes) {
          if (this.roomBefore === undefined) this.roomBefore = link.code || '';
          try { for (const code of CS.OPEN_ROOMS) { await link.open(code); net.use(link); if (off()) break; b = await look(); if (!b || !b.full) break; } } catch (e) { console.warn(e); alone = true; await link.close(); net.use(link); }
        } else if (!alone) b = await look();
        await wait;
        if (off()) { this.quickOver(); return; }
        this.seeking = null;
        const one = (list) => list[Math.floor(Math.random() * list.length)];
        if (b && !b.full) await this.start({ mode: 'team', net: 'team', quick: true, guest: true, gid: b.gid, kind: b.kind, size: b.size, luck: b.luck, own: b.own, world: b.world, level: b.level, seat: net.freeSeat(b) });
        else await this.start({ mode: 'team', quick: true, kind: one(CS.TEAM.kinds.filter((k) => !CS.TEAM.late(k))), size: 3, world: one(CS.PLACES), level: 1, seat: 0, ...(alone ? {} : { net: 'team', gid: Math.random().toString(36).slice(2, 10) }) });
        this.hud.tip(alone ? 'You are offline, so you play with bots' : b && !b.full ? `You joined ${b.host.name}` : 'Bots fill in until somebody joins', 4);
      } finally { this.busy = false; }
    }
    /* Out of the open rooms, and back to your friends if you came from there. */
    async quickOver() {
      const { link } = this.net, code = this.roomBefore;
      this.roomBefore = undefined;
      if (!link || !link.codes || code === undefined) return;
      try { await link.close(); if (code) await link.open(code); } catch (e) { console.warn(e); }
      this.net.use(link);
    }
    async openRoom(code) {
      const link = this.net.link;
      if (!link || !link.codes || this.account.banned) return;
      this.menu.roomNote('Connecting');
      try { await link.open(code); this.menu.roomNote(''); if (device.kind === 'web') try { history.replaceState(null, '', '#' + code); } catch (e) { /* the code is on screen anyway */ } } catch (e) { console.warn(e); this.menu.roomNote(e.message === 'twice' ? `${this.name} is already in that room on another phone or window. Leave it there first, or log in to another account here.` : 'Could not connect. Check your internet and try again.'); }
      this.net.use(link);
    }
    async closeRoom() { const link = this.net.link; if (!link || !link.codes) return; await link.close(); if (device.kind === 'web') try { history.replaceState(null, '', location.pathname); } catch (e) { /* harmless */ } this.net.use(link); }

    async start(opt) {
      this.reelOff();
      this.gazeOff(true);
      this.menu.cardOff();
      this.net.leave();
      this.opt = opt;
      const kind = opt.world, video = $('cam');
      let real = false;
      if (kind === 'camera') { real = await device.openCamera(video); if (!real) opt.world = this.place; }
      if (opt.wanted && !real) this.menu.toast(device.kind === 'claude' ? `The camera is not available here, so you're ${CS.MAPS[opt.world].where}. Try your phone's browser.` : `No camera, so you're ${CS.MAPS[opt.world].where}.`);
      if (!real) device.closeCamera(video);
      document.body.classList.toggle('real', real);
      if (this.view.kind !== opt.world || (opt.den && this.denStale())) { await this.build(opt.world); this.warm(); } else if (this.stale) this.clothe();

      const game = new CS.Game({ world: opt.world, mode: opt.mode, seed: (Math.random() * 1e9) | 0, level: opt.level === undefined ? this.set.level : opt.level, rounds: opt.mode !== 'duel' ? 1 : opt.net ? opt.rounds || 1 : CS.DUEL_ROUNDS, kind: opt.kind, size: opt.size, luck: opt.guest && opt.luck ? opt.luck : 1 + Math.floor(Math.random() * 1e6), own: opt.own || 0, play: opt.mode === 'survival' ? opt.play || '' : '', twist: opt.mode === 'range' || opt.cup ? '' : this.twist });
      if (!this.rows) this.missions();
      const range = opt.mode === 'range', mine = this.progress(), load = { ...this.set.loadout, earned: range ? Object.keys(CS.WEAPONS) : CS.openGuns(mine), gear: CS.owned(mine).filter((id) => CS.good(id).kind === 'gear'), parts: this.parts };
      if (opt.mode !== 'survival') load.utility = 'grenade';
      if (range && (CS.WEAPONS[opt.trying] || {}).slot === 'utility') load.utility = opt.trying;
      const me = new CS.Player(game, load, this.net.myId || 'me', this.name);
      me.sight = () => this.ray();
      if (opt.net === 'coop') { const n = this.net.people.size; me.x += opt.guest ? 1.4 + (n % 3) : 0; }
      if (opt.mode === 'duel') { me.side = opt.side || 0; me.refill(CS.DUEL_SPOTS[me.side]); }
      game.slide(me, 0.36);
      game.players.push(me);
      if (opt.mode === 'team') game.sitDown(opt.seat || 0);
      this.game = game; this.me = me;
      this.idle = false;
      this.menu.dailyAway();
      this.demo = this.walkers = null;
      this.ended = null;
      this.offer = null;
      /* Counted for this game only, and what you unlocked in it. */
      this.forge = null;
      this.run = { top: this.set.more.basebest || 0, tower: this.set.more.towerbest || 0, high: 0, blades: 0, flags: 0, downs: 0, time: 0, walked: 0, friends: false, rush: false, coins: CS.earnedCoins(mine), stars: CS.starsOf(mine) };
      this.watchId = null;
      this.knowAll();
      this.newTape();
      this.unlocked = [];
      this.input.clear();
      this.input.gyro.fresh = true; this.input.gyro.off = 0;
      this.hud.reset();
      this.view.restart(game);
      this.view.world.setMood(CS.moodFor(1), true);
      this.view.lift = this.view.veer = this.view.tiltV = this.view.fall = 0;
      this.view.zoom = 1;
      game.on((type, d) => { if (this.game === game && this['on_' + type]) this['on_' + type](d); });
      this.hunt();
      this.raceNew();
      if (opt.net) this.net.enter(game, opt);
      if (opt.bot) game.spawn('human', CS.DUEL_SPOTS[2], { name: opt.bot, look: (this.set.look + 3) % 8, hat: CS.hatAt([...opt.bot].reduce((n, c) => n + c.charCodeAt(0), 0) % 15) });
      /* One life, or a place to hide: friends in your room get a moment to join before it starts. */
      if (opt.mode === 'team' && opt.net && !opt.guest && CS.TEAM.late(opt.kind)) { game.clock = 10; this.hud.tip('Friends in your room can join now', 5); }
      if (opt.mode === 'team') this.hud.banner(CS.TEAM.names[game.kind], { fight: `First team to ${game.goal} points`, flag: `Bring their flag home ${game.goal} times`, guns: `Beat somebody and you get the next gun. ${game.goal} guns to go`, infect: 'One of you is about to turn into a zombie', last: `${game.seats.length} players, one life each. Stay inside the zone`, hide: `${CS.seekersOf(game.size) > 1 ? 'Two of you have' : 'One of you has'} to find the others`, lava: 'Climb the towers, and knock the others down', mix: game.mixed ? `First: ${game.mixed.name}. ${game.mixed.line}` : '' }[game.kind] || this.openWords(game), game.kind === 'mix' || game.kind === 'own' ? 4 : 2.6);
      if (opt.mode === 'duel') this.hud.banner(opt.bot || (this.net.people.get(opt.rival) || {}).name || 'Duel', game.rounds > 1 ? game.rounds + ' rounds. Get ready' : 'Get ready', 1.5);
      if (game.calm) this.denKit(); else if (range) this.rangeKit(me, opt.trying);
      /* What is in your hands, on the buttons. */
      this.hands();
      this.strip(false);
      $('kit').querySelector('img').src = this.pics[me.kit.id];
      this.hud.shown = {};
      $('snap').hidden = !this.canSnap;
      this.hints();
      this.uncover();
      if (opt.mode === 'survival' && !opt.testing) { this.warFrom = this.pals.now; this.account.began(); }
      if (opt.mode === 'survival' && CS.owned(mine).includes('start')) setTimeout(() => { if (this.game === game && !this.offer && (game.quest || (game.phase === 'rest' && !game.wave)) && this.playing) this.offerPerks(); }, 900);
      if (!this.training) this.set.total.games++;
      this.countGame(opt, game);
      this.day('games');
      this.save();
      device.awake(true);
      if (device.kind === 'web' && !(history.state && history.state.play)) try { history.pushState({ play: 1 }, ''); } catch (e) { /* the back button just leaves */ }
    }
    hints() {
      if (this.game.calm) return;
      this.hintBehind(this.game);
      this.hintGadget(this.game); this.hintExtra(this.game);
      if (this.me.hops && !this.set.more.daggers) setTimeout(() => { if (this.playing) this.hud.tip('Daggers: jump, then jump again in the air', 4); }, this.set.total.games > 3 ? 3500 : 9500);
      if (this.game.core) { this.hud.banner('Build your base', 'Keep the power core safe', 3); this.forgeHint(); return; }
      if (this.game.quest) { this.questHints(); return; }
      if (this.set.total.games > 3) return;
      const t = this.input.isTouch, K = (id) => this.input.label(id);
      $('hint').textContent = t ? `Left thumb walks. ${this.input.tilting ? 'Slide the screen or tilt your phone to look.' : 'Slide the screen to look, flick it to turn fast.'} Hold the red button to fire. Jump onto cars and roofs, or slide while you walk.` : this.input.isPad ? `Left stick walks, right stick looks. ${K('fire')} fires, ${K('aim')} aims, ${K('jump')} jumps onto things, ${K('slide')} slides while you walk, ${K('browse')} changes weapon, ${K('reload')} reloads, ${K('kit')} throws, ${K('emote')} opens emotes and signals.` : `${['forward', 'left', 'back', 'right'].map(K).join(' ')} to walk, ${K('run')} to sprint, ${K('jump')} to jump onto things, ${K('slide')} to slide while you walk, mouse to look, click to fire, right click to aim, ${K('browse')} to change weapon, ${K('reload')} to reload, ${K('kit')} for your utility, ${K('emote')} for emotes and signals${this.canSnap && K('photo') ? `, ${K('photo')} for photo mode` : ''}.`;
      clearTimeout(this.hintT);
      this.hintT = setTimeout(() => { $('hint').textContent = ''; }, 9000);
    }

    /* ================= screens over the game ================= */

    uncover() {
      this.reelOff();
      this.overlay = null;
      document.body.classList.remove('in-menu');
      document.body.classList.add('playing');
      $('hud').hidden = false;
      this.input.clear();
      if (!this.input.isTouch) this.input.lock();
    }
    cover(id) {
      if (id !== 'replay') this.reelOff();
      this.overlay = id;
      document.body.classList.remove('playing');
      this.input.clear();
      this.input.unlock();
      this.menu.trail = [];
    }
    pause() {
      if (!this.playing || this.ended) return;
      this.cover('pause');
      $('pausenote').textContent = this.homely ? 'Nobody can be hurt in the clan house.' : this.net.mode ? (this.opt.mode === 'team' ? 'The battle goes on. You can be hurt while this is open.' : 'Your friends are still playing. You can be hurt while this is open.') : '';
      $('restart').hidden = Boolean(this.net.mode) || this.homely;
      $('exit').textContent = this.homely ? 'Leave the house' : 'Exit to menu';
      $('topause').hidden = !this.canPhoto;
      this.menu.show('pause');
    }
    resume() { if (this.idle) return; this.sound.wake(); if (this.offer) { this.cover('perks'); this.offerAgain(); return; } this.uncover(); device.awake(true); if (device.touch) device.fill(); }
    async again() {
      if (this.busy) return;
      const o = this.opt;
      if (o.cup) { this.cupDone(); this.playCup(o.cup); return; }
      if (o.net === 'coop') { this.net.leave(); this.together(o.play || ''); return; }
      if (o.net === 'team') { const { side } = this.game, b = this.net.battle(); if (b && !b.full) this.joinBattle(side); else this.openBattle({ ...o, side }); return; }
      if (o.net === 'duel') { const p = this.net.people.get(o.rival); if (!p) { this.menu.toast('They have left.'); return; } this.net.leave(); this.net.challenge(p.id, o.world); $('overline').textContent = `Rematch sent to ${p.name}. Waiting for an answer.`; return; }
      this.busy = true;
      try { this.sound.wake(); await this.start({ ...o, world: o.wanted && this.view.kind === 'camera' ? 'camera' : o.world }); } finally { this.busy = false; }
    }
    async exit() {
      this.reelOff();
      if (!this.idle) { this.save(); this.cupDone(); this.warDone(); this.raceDone(); }
      this.denOff();
      this.net.leave();
      if (this.roomBefore !== undefined) this.quickOver();
      this.idle = true;
      this.game = this.me = null;
      this.ended = null;
      this.cover('home');
      document.body.classList.add('in-menu');
      document.body.classList.remove('real');
      $('hud').hidden = true;
      $('pain').style.opacity = 0;
      device.closeCamera($('cam'));
      device.awake(false);
      this.menu.show(this.opt && this.opt.testing ? 'maker' : 'home');
      if (this.view.kind !== this.place) { await this.build(this.place); this.warm(); }
      this.idleGame();
      this.dress();
    }
    /* The Back button on Android. Returns true if there was something to close. */
    goBack() {
      if (!$('card').hidden) { this.menu.cardOff(); return true; }
      if (this.reel) { this.reelSkip(); return true; }
      if (this.photo) { if (this.photo.shot) this.photoMore(); else this.photoBack(); return true; }
      if (this.playing) { this.pause(); return true; }
      if (this.menu.at === 'pause') { this.resume(); return true; }
      if (this.menu.at === 'perks') return true;
      if (this.menu.at === 'over') { this.exit(); return true; }
      if (this.menu.at !== 'home') { this.menu.back(); return true; }
      return false;
    }

    /* ================= buttons and keys ================= */

    ray(x, y) {
      const me = this.me, v = this.view, o = [me.x, me.eye, me.z];
      let yaw = me.yaw + (me.veer || 0), pitch = me.pitch + (me.lift || 0);
      if (x !== undefined) { const p = new T.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(v.camera).sub(v.camera.position).normalize(), d = [p.x, p.y, p.z]; return v.behind ? v.through(o, d) : { o, d }; }
      const c = Math.cos(pitch), line = { o, d: [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c] };
      return v.behind ? v.through(line.o, line.d) : line;
    }
    get slack() { return this.input.isTouch ? 1 : this.input.isPad ? 0.8 : 0.35; }

    act(name, data) {
      const { me, game } = this;
      if (name === 'back') { this.goBack(); return ''; }
      if (name === 'photo') { this.snap(); return ''; }
      if (name === 'record') { this.recSwitch(); return ''; }
      if (!this.playing || !me) return '';
      /* Down: every tap or shot shows you somebody else. */
      if (name === 'emote') { if (!this.duoAct()) this.wheel(!this.wheelOn); return ''; }
      if (name === 'behind') { this.turnView(); return ''; }
      if (this.vault) return this.actVault(name);
      if (this.denAct(name)) return '';
      if (me.thing || me.blind) return this.actThing(name, data);
      if (game.core && me.alive && this.actForge(name, data)) return '';
      if (!me.alive && /^(tap|trigger|jump|slide|browse|wheel|scope)$/.test(name)) { if (data !== false) this.watchNext(); return ''; }
      switch (name) {
        case 'trigger': me.fire(this.ray(), this.slack); break;
        case 'tap': me.fire(this.ray(data.x, data.y), this.slack); break;
        case 'pause': this.pause(); break;
        case 'reload': me.reload(); break;
        case 'slot': me.equip(data); break;
        case 'last': me.equip(me.last === undefined ? 1 : me.last); break;
        case 'wheel': if (this.stripOn) { me.browse(data); this.strip(true); } else me.equip((me.slot + data + me.guns.length) % me.guns.length); break;
        /* One weapon further each time. The row of all of them shows for a moment, and you can also pick from it. */
        case 'browse': me.browse(1); this.strip(true, this.input.isTouch ? 3 : 1.7); break;
        case 'pick': me.swap(data); this.strip(false); break;
        case 'jump': me.jump(); break;
        case 'slide': me.skid(); break;
        case 'scope': if (me.gun.def.zoom) me.aim(data === undefined ? !me.wants : data); break;
        case 'about': if (me.alive && !this.view.world.real) this.input.spin(); break;
        case 'spray': this.spray(); break;
        case 'step': if (me.alive) { me.stride(data); this.sound.play(this.view.world.steps[me.steps % 2], { vol: 0.3 }); } break;
        case 'kitdown': if (me.sets && me.kit.count > 0 && me.alive) return 'hold'; me.useKit(this.ray()); break;
        case 'kit': if (data === 'quick' && !this.toldHold && this.set.total.games <= 3) { this.toldHold = true; this.hud.tip('Hold it to see where it lands, let go to throw', 4); } me.useKit(this.ray()); break;
        default:
      }
      return '';
    }

    /* ================= what happens in the game ================= */

    award(name) {
      if (this.training || this.got.includes(name)) return;
      this.got.push(name);
      this.save();
      this.hud.tip('Award: ' + name, 3.6);
      this.sound.play('award', { vol: 0.8 });
      this.missions();
    }
    /* Count something for the missions. Some of them keep the best there was instead. */
    tally(k, n = 1) { if (this.training) return; const t = CS.TALLY.includes(k) ? this.set.tally : CS.COUNTED.includes(k) ? this.set.more : null; if (t) t[k] = CS.MOST.includes(k) ? Math.max(t[k] || 0, n) : (t[k] || 0) + n; this.day(k, n); }
    /* The three missions of today. */
    day(k, n = 1) {
      if (this.training) return;
      this.mate(k, n);
      const { set } = this, { daily, news, all } = CS.countDay(CS.dayFor(set.daily), k, n);
      set.daily = daily;
      if (!news.length) return;
      set.more.dailies = (set.more.dailies || 0) + news.length;
      const paid = news.reduce((s, m) => s + m.coins, 0) + (all ? CS.DAY_BONUS : 0);
      this.save();
      this.hud.tip(all ? `All three missions of today: +${paid} coins` : `Mission of the day. ${news[0].text}: +${paid} coins`, 4.2);
      this.sound.play('coin', { vol: 0.9, gap: 0.3 });
      if (all) this.award('Full Day');
      this.missions();
    }
    get coins() { return CS.coins(this.progress()); }
    /* Did that finish one? The wave you are in counts right away, not only once the game is over. */
    missions() {
      const { got, set, game } = this, wave = !this.idle && game && game.mode === 'survival' && !game.play && !CS.MAPS[game.world].made ? game.wave : 0, now = { ...set, got, best: { ...set.best, wave: Math.max(set.best.wave, wave) } };
      for (const id of CS.EARNED) {
        const list = CS.progressOf(id, now), news = list.filter((m) => m.done && !got.includes(m.tag)), done = list.filter((m) => m.done).length;
        if (!news.length) continue;
        got.push(...news.map((m) => m.tag));
        this.save();
        if (done === list.length) { this.unlock(id); continue; }
        this.hud.tip(`Mission done. ${CS.WEAPONS[id].name}: ${done} of ${list.length}`, 4);
        this.sound.play('award', { vol: 0.7 });
      }
      this.roadTip();
      /* The ones that pay coins. */
      const rows = CS.rowsOf(now), was = this.rows;
      this.rows = rows.map((r) => r.done);
      if (!was) return;
      let paid = 0, line = '';
      rows.forEach((r, i) => { for (let j = was[i]; j < r.done; j++) { paid += r.coins[j]; line = r.hint ? 'A secret place' : r.say(r.ns[j]); } });
      if (!paid) return;
      this.save();
      this.hud.tip(`${line}: +${paid}${this.eventOn('coins') ? ' and ' + paid + ' more' : ''} coins`, 3.6);
      this.sound.play('coin', { vol: 0.8, gap: 0.3 });
      if (!got.includes('Hundred Club') && CS.missionsDone(now) >= 100) this.award('Hundred Club');
    }
    /* Shopping. */
    buy(id, seen) {
      const g = CS.good(id), { set } = this;
      if (!g || CS.owned(set).includes(id)) return false;
      /* What it costs today, and never more than what the shop showed. */
      const { cut, price, open } = CS.offerOf(g);
      if (!open || this.coins < price || (seen !== undefined && price > seen)) return false;
      if (cut) set.cuts = { ...set.cuts, [id]: cut };
      set.own = CS.GOODS.filter((q) => q.id === id || set.own.includes(q.id)).map((q) => q.id);
      this.wear(id);
      this.sound.play('coin', { vol: 1 });
      this.award('Shopper');
      if (set.own.length >= 10) this.award('Big Spender');
      if (CS.GOODS.filter((q) => q.kind === 'emote' && set.own.includes(q.id)).length >= 5) this.award('Party Animal');
      this.missions();
      return true;
    }
    /* The next step of a part for one of your guns. */
    mount(gun, id) {
      const { set } = this, step = CS.nextPart(set, gun, id);
      if (!step || this.coins < step.price || (CS.locked(gun) && !CS.openGuns(this.progress()).includes(gun))) return false;
      set.parts = { ...set.parts, [gun]: { ...set.parts[gun], [id]: step.level } };
      set.off = { ...set.off, [gun]: (set.off[gun] || []).filter((k) => k !== id) };
      this.save(); this.dress();
      this.sound.play('coin', { vol: 1 });
      if (CS.partCount(set.parts) >= 10) this.award('Gunsmith');
      this.missions();
      return true;
    }
    /* Take a part off, or put it back. */
    flip(gun, id) { const { set } = this, was = set.off[gun] || []; set.off = { ...set.off, [gun]: was.includes(id) ? was.filter((k) => k !== id) : [...was, id] }; this.save(); this.dress(); }
    /* Put on or pick what you own. Gear is always on. */
    wear(id) {
      const g = CS.good(id) || {}, { set } = this, slot = CS.WEAPONS[id] && CS.WEAPONS[id].slot;
      if (slot) set.loadout[slot] = id;
      if (g.kind === 'paint') set.paint = set.paint === id ? '' : id;
      if (g.look !== undefined) set.look = g.look;
      if (CS.WORN.includes(g.kind)) set[g.kind] = set[g.kind] === id ? '' : id;
      this.save();
      this.menu.me(); this.menu.jackets(); this.dress();
    }
    /* The super admin banned this account, or let it back in. */
    async thrownOut() {
      if (this.account.banned) { this.seeking = null; if (!this.idle) await this.exit(); await this.closeRoom(); } else this.menu.toast('You can play again');
      this.menu.trail = [];
      this.menu.show('home');
    }
    /* A new gun, ready to use in the very same game. */
    unlock(id) {
      const { name, slot } = CS.WEAPONS[id], { me } = this, all = CS.earnedGuns(this.progress()), kind = slot === 'melee' ? 'blade' : 'gun';
      if (id === 'arx') this.award('ARX Legend');
      if (this.unlocked) this.unlocked.push(id);
      if (!this.set.claim.includes(id)) this.set.claim = [...this.set.claim, id];
      this.save();
      if (this.idle || !me) this.menu.toast(`New ${kind} unlocked: ${name}`);
      else {
        if (!this.ended) { me.own(id); this.hands(); }
        this.hud.banner(name, this.ended ? `New ${kind}, yours to keep` : this.input.isTouch ? `New ${kind}, yours to keep. Tap the arrows to change to it.` : `New ${kind}, yours to keep. Press ${this.input.label('browse')} to change to it.`, 4.5);
      }
      this.sound.play('award', { vol: 1 });
      this.award('New Toy');
      if (['uzi', 'crossbow', 'lmg', 'raygun'].every((g) => all.includes(g))) this.award('Collector');
    }
    get toClaim() { return CS.toClaim(this.progress(), this.set); }
    /* Pick it up on the Missions page. */
    claim(id) {
      const { set } = this;
      if (!this.toClaim.includes(id)) return false;
      set.claimed = [...set.claimed, id]; set.claim = set.claim.filter((k) => k !== id);
      this.save();
      this.sound.play('award', { vol: 1 }); this.buzz(60);
      return true;
    }
    buzz(ms) { if (!this.set.buzz) return; if (this.input.isTouch) device.buzz(ms); else if (this.input.isPad) this.input.rumble(typeof ms === 'number' ? ms : ms[0]); }

    on_equip() { this.hands(); if (this.input.squint) this.me.aim(true); }
    on_spent() { this.hands(); this.hud.tip('That was the last rocket'); }
    /* 3, 2, 1. */
    on_count({ n }) {
      const { game, opt } = this, duel = opt.mode !== 'survival';
      if (duel) this.hud.banner(String(n), game.rounds > 1 ? `Round ${game.round} of ${game.rounds}` : 'Get ready', 1.05);
      else this.hud.banner(String(n), 'Wave ' + (game.wave + 1), 1.05);
      this.sound.play('beep', { vol: 0.6, vary: 0 });
    }
    get rivalName() { return this.opt.bot || (this.net.foe && this.net.foe.name) || 'Your rival'; }
    on_round({ how, last }) {
      const { game } = this;
      if (how === 'won' && this.opt.mode === 'duel') { this.tally('rounds'); this.missions(); }
      if (this.opt.mode !== 'duel' || last) return;
      this.hud.banner(how === 'won' ? 'You win this round' : `${this.rivalName} wins this round`, `You ${game.won}, ${this.rivalName} ${game.lost}`, 2.2);
      this.sound.play(how === 'won' ? 'clear' : 'out', { vol: 0.9 });
    }
    on_draw({ round }) { if (round === this.game.round && this.game.phase !== 'over') this.hud.banner('Draw', 'You got each other. Nobody gets a point.', 2); }
    on_fresh() { this.hands(); this.view.lift = this.view.veer = this.view.tiltV = this.view.fall = 0; this.view.sweep(); this.input.gyro.fresh = true; }
    on_match() { const { game } = this; this.finish({ won: game.won > game.lost, draw: game.won === game.lost }); }

    on_wave({ wave, boss }) {
      if (this.offer) this.takePerk(this.offer[Math.floor(Math.random() * this.offer.length)].id);
      const { game } = this, rush = game.play === 'rush';
      if (game.quest) { this.questWave(wave, boss); return; }
      this.hud.banner(rush ? `Boss ${wave} of ${CS.RUSH.length}` : 'Wave ' + wave, boss ? CS.BOSSES[game.lair].line : wave === 1 ? 'Here they come' : '');
      this.sound.play('wave', { vol: 0.9 });
      if (!this.view.world.real) this.view.world.setMood(CS.moodFor(wave));
      this.me.waveHurt = 0;
      if (rush) { if (wave === 1) this.run.rush = true; return; }
      if (game.core) { this.baseWave(wave, boss); return; }
      this.day('wave', wave);
      if (wave >= 5) this.award('Survivor');
      if (wave >= 10) this.award('Night Shift');
      this.missions();
    }
    on_cleared({ wave }) {
      const me = this.me, clean = me.alive && me.waveHurt === 0;
      me.resupply(wave);
      if (this.game.play === 'rush') { this.save(); this.bigShow(9); this.hud.banner(`${wave} of ${CS.RUSH.length} down`, 'The clock waits for you', 1.6); this.sound.play('clear', { vol: 0.8 }); this.offerPerks(1300); return; }
      if (this.game.core) { this.baseClear(wave); return; }
      if (this.game.quest) { this.questClear(wave, clean); return; }
      this.tally('waves');
      this.tally('on' + this.game.world);
      if (clean) this.tally('clean');
      if (CS.PLACES.filter((p) => this.set.more['on' + p]).length >= 6) this.award('World Tour');
      if (clean) { me.score += 250; this.hud.tip('Not a scratch: +250'); if (wave >= 3) this.award('Not a Scratch'); }
      this.missions();
      this.save();
      this.bigShow(9);
      this.hud.banner('Clear', '', 1.5);
      this.sound.play('clear', { vol: 0.8 });
      this.offerPerks(1300);
    }
    /* Three upgrades to choose from. */
    offerPerks(wait = 0) {
      const { me } = this, pool = CS.PERKS.filter((p) => me.perks.filter((q) => q === p.id).length < (p.id === 'reload' || p.id === 'speed' ? 3 : 5)), list = [];
      while (list.length < 3 && pool.length) list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      /* Very long runs can own every upgrade there is. */
      if (!list.length) return;
      this.offer = list;
      if (this.solo) this.game.hold = true;
      const game = this.game;
      setTimeout(() => { if (this.game === game && this.offer === list && this.playing) { this.cover('perks'); this.offerAgain(); } }, wait);
    }
    offerAgain() { this.menu.perks(this.offer, (id) => { this.takePerk(id); if (this.solo) this.game.clock = Math.min(this.game.clock, EVENTS.rest); if (this.overlay === 'perks') this.uncover(); }); }
    takePerk(id) {
      this.offer = null;
      if (this.game) this.game.hold = false;
      this.me.addPerk(id);
      this.tally('perks'); this.missions();
      const p = CS.PERKS.find((q) => q.id === id);
      this.hud.tip(p.name + ': ' + p.text, 3);
      this.sound.play('take', { vol: 0.8 });
      if (this.overlay === 'perks') this.uncover();
    }
    on_go() { this.hud.banner('Fight', '', 1.3); this.sound.play('wave', { vol: 0.8, rate: 1.3 }); }
    /* Your win effect, for everybody to see. When a lot of them go at once, a few are enough. */
    flair(x, y, z) {
      const g = CS.good(this.set.win), { time } = this.game;
      if (!g || (time - this.flairAt < 0.35 && time >= this.flairAt)) return;
      this.flairAt = time;
      this.game.emit('flair', { by: this.me.id, id: g.win, x, y, z });
    }
    on_kill({ foe, info }) {
      const me = this.me;
      if (me && info.by === me.id) this.flair(foe.x, Math.max(0, foe.up || 0), foe.z);
      if (foe.kind === 'human') return;
      if (this.game.mode === 'range') { if (info.by === me.id) this.sound.play('dead', { vol: 0.5 }); return; }
      /* You beat the big one together. */
      if (foe.kind === 'boss' && !this.ended) { this.tally('boss'); const den = 'boss' + (this.game.play ? foe.base : this.game.world); this.tally(den); this.pageNews(den); this.award('Boss Down'); if (CS.PLACES.filter((p) => this.set.more['boss' + p]).length >= 6) this.award('Big Game Hunter'); this.missions(); }
      if (info.by !== me.id) return;
      const head = info.part === 'head' || info.part === 'eye', points = me.credit(foe, info);
      this.sound.play('dead', { vol: 0.6 });
      this.hud.score(info.at || [foe.x, foe.y + 1, foe.z], points, head ? 'headshot' : '');
      this.award('First Blood');
      if (!this.training) this.set.total.kills++;
      this.day('kills');
      if (me.heads >= 10) this.award('Headhunter');
      if (me.kills >= 50) this.award('Slayer');
      if (me.streak >= 20) this.award('Unstoppable');
      if (head) this.tally('heads');
      if (foe.kind === 'drone') this.tally('drones');
      const far = Math.hypot(foe.x - me.x, foe.z - me.z), KIND = { zombie: 'zombies', runner: 'runners', brute: 'brutes', spitter: 'spitters', riot: 'riots', leaper: 'leapers', exploder: 'exploders', ghost: 'ghosts', medic: 'medics', splitter: 'jellies' };
      if (info.weapon && info.weapon !== 'icebomb') { this.tally(info.weapon); this.mastered(info.weapon); }
      if (KIND[foe.kind]) { this.tally(KIND[foe.kind]); this.pageNews(foe.kind); }
      if (foe.kind === 'ghost' && this.set.more.ghosts >= 25) this.award('Ghost Hunter');
      if (!me.grounded) this.tally('air');
      if (me.skidding > 0) this.tally('slick');
      if (far >= 15) this.tally('far');
      if (far <= 2.2) this.tally('close');
      if (me.hp < 25) this.tally('weak');
      this.tally('streak', me.streak); this.tally('spree', me.kills); this.tally('aces', me.heads);
      if (CS.WEAPONS[info.weapon] && (CS.WEAPONS[info.weapon].reach || info.weapon === 'boomerang')) { this.tally('blades'); if (++this.run.blades >= 15) this.award('Blade Master'); }
      if (me.high) { this.tally('high'); if (++this.run.high >= 10) this.award('Roof Party'); }
      this.missions();
      if (me.streak % 10 === 0 || me.streak === 5) this.hud.tip(me.streak + ' kill streak');
      if (foe.kind === 'boss') this.hud.tip(CS.BOSSES[foe.base].name + ' down', 3.5);
    }
    on_multikill({ kills }) { this.hud.tip(kills + ' in one blast'); this.tally('blast', kills); if (kills >= 5) this.award('Big Bang'); this.missions(); }
    on_ouch({ dmg }) { this.buzz(clamp(dmg * 4, 20, 140)); if (this.overlay === 'perks' && this.net.mode) this.menu.toast('You are being hit'); }
    on_down() {
      this.buzz([90, 50, 160]);
      if (this.opt.mode === 'team') { const k = this.game.seatOf(this.me.slain); if (this.game.kind === 'infect') return; if (CS.TEAM.late(this.game.kind)) { this.lateDown(k); return; } this.hud.banner('Down', k ? k.name + ' got you' : '', 1.8); return; }
      if (this.game.quest) { this.questDown(); return; }
      if (this.game.core) document.getElementById('hint').textContent = '';
      if (this.game.core || this.game.players.some((p) => !p.me && p.alive)) this.hud.banner('Down', '', this.game.core ? 1.6 : 3);
    }
    /* ---------- team battles ---------- */
    on_back() { this.hands(); this.view.lift = this.view.veer = this.view.tiltV = this.view.fall = this.view.watchK = 0; this.view.lying(false); this.input.gyro.fresh = true; }
    on_felled({ victim, killer }) {
      const { game, me } = this, mine = game.mySeat;
      this.hud.feed(killer && { name: killer.name, ours: killer.side === game.side, me: killer === mine }, { name: victim.name, ours: victim.side === game.side, me: victim === mine });
      if (victim === mine) this.run.downs++;
      if (killer !== mine || victim === mine) return;
      me.kills++; me.streak++; me.score += 100;
      const p = victim.f || me;
      this.hud.kill(); this.hud.score([p.x, (p.up || 0) + 1.4, p.z], 100, '');
      this.flair(p.x, Math.max(0, p.up || 0), p.z);
      this.sound.play('dead', { vol: 0.6 });
      if (me.streak >= 3 && !game.party) this.hud.tip(me.streak + ' in a row');
      this.tally('takedowns');
      if (game.kind === 'infect' && mine.side) { this.tally('catches'); this.buzz(40); }
      if (game.kind === 'hide' && mine.side && victim.side === 0) { this.tally('found'); this.buzz(40); }
      this.missions();
    }
    on_flag({ flag, what, seat }) {
      const { game, me } = this, ours = flag.side === game.side, mine = seat && seat === game.mySeat, friend = seat && seat.side === game.side, who = seat ? seat.name : '';
      if (what === 'scored') {
        this.hud.banner(friend ? 'Point!' : 'They score', mine ? 'You brought their flag home' : `${who} brought ${friend ? 'their' : 'your'} flag home`, 2.2);
        this.sound.play(friend ? 'award' : 'out', { vol: 0.9 });
        if (mine) { me.score += 300; this.tally('flags'); if (++this.run.flags >= 3) this.award('Flag Runner'); this.missions(); this.buzz(60); }
        return;
      }
      if (what === 'taken') { this.hud.tip(mine ? 'You have their flag! Bring it to your own flag.' : ours ? `${who} has your flag! Stop them.` : `${who} has their flag. Keep ${who} safe.`, 3.2); this.sound.play(ours ? 'beep' : 'take', { vol: 0.9 }); if (mine || ours) this.buzz(30); }
      if (what === 'dropped') this.hud.tip(ours ? 'Your flag is on the ground. Touch it to save it.' : 'Their flag is on the ground. Pick it up!', 3);
      if (what === 'back') { this.hud.tip(ours ? 'Your flag is safe again' : 'Their flag is back in its place', 2.4); if (ours) this.sound.play('take', { vol: 0.6 }); }
    }
    on_teamover(r) { this.finish(r); }
    /* Gun game: the next gun. */
    on_level({ n, weapon }) {
      const { game } = this, last = n === game.goal - 1;
      this.hands();
      this.hud.banner(last ? 'Last one!' : CS.WEAPONS[weapon].name, last ? `Beat one more with the ${CS.WEAPONS[weapon].name.toLowerCase()} and you win` : `Gun ${n + 1} of ${game.goal}`, 1.8);
      this.buzz(30);
    }
    /* Infection: somebody was caught. */
    on_turned({ seat, first, mine }) {
      const { game } = this, left = game.uncaught().length;
      if (game.kind === 'hide') { this.hideTurned(seat, first, mine, left); return; }
      if (game.kind === 'giant') { this.giantTurned(seat, mine); return; }
      if (mine) { this.hands(); this.hud.banner(first ? 'You are the zombie' : 'You are a zombie now', first ? 'Catch everybody else' : 'Help to catch the others', 3); this.buzz([60, 40, 90]); } else if (first) this.hud.banner(`${seat.name} is the zombie`, 'Do not get caught', 3);
      else if (left === 1 && game.uncaught()[0] === game.mySeat) this.hud.banner('Only you are left', 'Hold out until the time is up', 3);
      else this.hud.tip(`${seat.name} is a zombie now. ${left} ${left === 1 ? 'person' : 'people'} left`, 3);
      this.sound.play('snarl', { vol: 0.8 });
    }
    on_zip({ by, on }) { if (by !== this.me.id || !on) return; this.tally('zips'); this.buzz(25); if ((this.set.more.zips || 0) >= 25) this.award('High Wire'); this.missions(); }
    on_plated({ by }) { if (by === this.me.id && !this.toldPlate) { this.toldPlate = true; this.hud.tip('The shield stops bullets. Shoot the head, get behind it or use a blast.', 4.5); } }
    on_shot({ weapon, by }) { const def = CS.WEAPONS[weapon]; if (by === this.me.id) this.buzz(def.cone ? 6 : def.auto ? 12 : def.slot === 'secondary' ? 18 : 32); }
    on_jump({ by }) { if (by === this.me.id) this.tally('jumps'); }
    on_skid({ by }) { if (by !== this.me.id) return; this.tally('slides'); this.buzz(18); }
    on_froze({ n }) { this.tally('icebomb', n); if (n >= 5) this.award('Deep Freeze'); this.missions(); }
    on_guard({ on }) { this.hud.tip(on ? 'Shield up: it stops ' + this.me.kit.def.holds + ' damage' : 'Shield gone'); }
    on_blocked({ n }) { this.tally('shield', n); this.buzz(20); }
    on_laid() { this.buzz(20); }
    on_empty() { this.hud.tip('Out of ammo'); }
    on_nokit() { this.hud.tip(`No ${this.kitName(2)} left`); }
    kitName(n) { const { name } = this.me.kit.def, s = name.toLowerCase(); return n === 1 ? s : s + 's'; }
    on_full() { this.hud.tip(this.me.kit.id === 'shield' ? 'Your shield is still whole' : 'Health is already full'); }
    on_heal() { this.tally('heals'); this.missions(); this.hud.tip('+' + this.me.kit.def.heal + ' health'); }
    on_drop({ drop }) { if (drop.type === 'rocket') { this.hud.tip('A rocket launcher is here. Follow the arrow.', 4.5); this.sound.play('award', { vol: 0.5, rate: 0.8 }); } }
    on_take({ drop, mine }) {
      if (mine) { this.tally('boxes'); this.missions(); }
      if (drop.type === 'rocket') { this.hands(); this.hud.tip(mine ? 'Rocket launcher: 3 rockets' : 'Your friend took the rocket launcher', 3.2); if (mine) { this.sound.play('award', { vol: 0.7 }); this.buzz(40); } return; }
      if (mine) { this.hud.tip(drop.type === 'health' ? '+30 health' : drop.type === 'ammo' ? 'Ammo' : '+1 ' + this.kitName(1)); this.buzz(15); }
    }
    on_launch({ by }) { if (by === this.me.id) this.buzz(60); }
    on_spring() { this.buzz(20); }
    on_host() { this.hud.tip('The host left. The game goes on.', 3); }
    on_over() { this.finish({ won: false }); }
    /* All of them, one after the other. */
    on_rushed({ time }) {
      const old = CS.rushTime(this.set.more.rushbest), first = this.run.rush;
      if (first) { this.tally('rushes'); this.tally('rushbest', CS.rushMark(time)); this.award('Titan Slayer'); }
      this.hud.banner('All of them!', CS.clock(time), 2.6);
      this.finish({ won: true, time, fresh: first && (!old || time < old) });
    }
    joined(name) { if (this.game && this.game.calm) { this.hud.tip(name + ' came in', 3); this.sound.play('door', { vol: 0.4 }); return; } this.hud.tip(name + ' joined', 3); this.award('Squad Up'); this.withFriend(); }
    withFriend() { if (this.run.friends) return; this.run.friends = true; this.tally('friends'); this.missions(); }
    left(name) { this.hud.tip(name + ' left', 3); }

    /* ================= while you are down ================= */

    /* Somebody to look at until you are back: the one who got you in a duel, a friend who is still up in waves. */
    watched() {
      const { me, game } = this;
      if (!me || me.alive || !game) return null;
      if (this.opt.mode === 'duel') {
        const f = game.foes.find((q) => q.kind === 'human' && !q.dead);
        return f ? { id: f.id, name: f.name || this.rivalName, x: f.x, y: f.up, z: f.z, yaw: f.yaw + Math.PI, orbit: true } : null;
      }
      if (this.opt.mode === 'team') { const on = this.lateWatch(); if (on !== undefined) return on; const k = game.seatOf(me.slain), f = k && game.standing(k); if (f && f !== me) return { id: f.id, name: k.name, x: f.x, y: f.up, z: f.z, yaw: f.yaw + Math.PI, orbit: true }; }
      if (CS.TEAM.once(game.kind)) return this.watchLast();
      if (game.core) return { id: 'core', name: 'Your base', x: game.core.x, y: 0, z: game.core.z, yaw: me.yaw, orbit: true, far: 7 };
      const job = game.quest && game.quest.show();
      if (job) return { y: 0, yaw: me.yaw, orbit: true, ...job };
      const up = game.players.filter((p) => !p.me && p.alive), p = up.find((q) => q.id === this.watchId) || up.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
      if (!p) return null;
      this.watchId = p.id;
      return { id: p.id, name: p.name, x: p.x, y: p.y || 0, z: p.z, yaw: p.yaw, many: up.length > 1 };
    }
    watchNext() {
      if (this.game.outs) { this.watchLast(true); return; }
      const up = this.game.players.filter((p) => !p.me && p.alive), i = up.findIndex((p) => p.id === this.watchId);
      if (up.length > 1) this.watchId = up[(i + 1) % up.length].id;
    }

    finish(r) {
      if (this.ended || !this.game) return;
      this.ended = r;
      const { game, me, set } = this, duel = this.opt.mode === 'duel', team = this.opt.mode === 'team', rush = game.play === 'rush', base = Boolean(game.core), waves = !duel && !team && !rush && !base && !game.quest, rival = this.rivalName;
      const words = game.party || CS.TEAM.late(game.kind);
      if (team && words) { if (r.won) { if (game.kind === 'guns') { this.tally('gunwins'); this.award('Gun Master'); } else if (CS.TEAM.late(game.kind)) this.lateWin(r); else if (r.left && !game.side) { this.tally('survived'); this.award('Never Caught'); } } } else if (team && r.won) { this.tally('teams'); this.award('Team Player'); }
      if (this.opt.testing) { this.menu.toast(`Wave ${game.wave || 1} got you`); this.exit(); return; }
      if (duel) game.phase = 'over';
      if (duel && r.won) { set.total.duels++; this.day('duels'); }
      this.strip(false);
      if (duel && this.net.mode) { this.award('Squad Up'); this.withFriend(); }
      if (duel && r.won) { this.award('Duelist'); if (!r.left && game.rounds > 1 && !game.lost) { this.award('Flawless'); this.tally('flawless'); } }
      if (set.total.games >= 20) this.award('Regular');
      /* Runs on maps that people made stay out of your best run and the leaderboard. */
      const made = Boolean(CS.MAPS[game.world].made), best = waves && !made && (game.wave > set.best.wave || (game.wave === set.best.wave && me.score > set.best.score));
      this.lastRun = { wave: game.wave || 1, score: me.score, guest: waves && !made && !this.account.key };
      if (waves && !made) this.credit(this.lastRun);
      this.cupDone();
      this.warDone();
      this.raceDone();
      this.missions();
      this.save();
      this.offer = null;
      if (r.won) this.sound.play('award', { vol: 1 });
      const aim = me.shots ? Math.round(Math.min(1, me.hits / me.shots) * 100) + '%' : '0%', paid = Math.max(0, CS.earnedCoins(this.progress()) - this.run.coins);
      const show = () => {
        if (this.game !== game) return;
        this.cover('over');
        /* On two phones the last round can turn into a draw a moment later. */
        const { won, lost } = game, even = !r.left && won === lost, up = r.left || won > lost;
        if (team && words) this.partyOver(r, aim, paid);
        else if (team) { const a = game.points[game.side], b = game.points[1 - game.side], me2 = game.mySeat || { downs: 0 }; this.menu.result({ head: r.draw ? 'A draw' : r.won ? 'Your team wins' : 'They win', line: `${CS.TEAM.names[game.kind]}: ${a} to ${b}.`, facts: [['Takedowns', me.kills], ['Went down', this.run.downs || me2.downs], ...(game.kind === 'flag' ? [['Flags', this.run.flags]] : []), ['Aim', aim], ['Coins', '+' + paid.toLocaleString('en')]], sides: [0, 1].map((k) => game.seats.filter((q) => (q.side === game.side) === !k).map((q) => ({ name: q.name, kills: q === game.mySeat ? me.kills : q.kills, me: q === game.mySeat }))), canShare: false }); }
        else if (duel) this.menu.result({ head: even ? 'A draw' : up ? 'You win' : 'You lose', line: r.left ? `${rival} left the duel.` : game.rounds > 1 ? `Rounds: you ${won}, ${rival} ${lost}.` : up ? `${rival} is down. You had ${Math.ceil(me.hp)} health left.` : even ? 'You got each other.' : `${rival} got you.`, facts: [['Aim', aim], ['Coins', '+' + paid.toLocaleString('en')]], canShare: false, again: this.opt.net ? 'Ask for a rematch' : 'Play again' });
        else if (this.opt.race) this.raceOver(aim, paid);
        else if (base) this.baseOver(paid);
        else if (game.quest) this.questOver(r, paid);
        else if (rush) { const top = CS.rushTime(set.more.rushbest), all = CS.RUSH.length; this.menu.result({ head: r.won ? (r.fresh ? 'New best time' : `All ${all} beaten`) : `The ${CS.BOSSES[game.lair].name} got you`, line: r.won ? `You beat all ${all} bosses in ${CS.clock(r.time)}.${top && !r.fresh ? ` Your best is ${CS.clock(top)}.` : ''}` : `You beat ${Math.max(0, game.wave - 1)} of ${all} bosses.${top ? ` Your best time is ${CS.clock(top)}.` : ''}`, facts: [...(r.won ? [['Time', CS.clock(r.time)]] : [['Bosses', Math.max(0, game.wave - 1)]]), ['Kills', me.kills], ['Headshots', me.heads], ['Aim', aim], ['Coins', '+' + paid.toLocaleString('en')]], canShare: false }); }
        else this.menu.result({ head: best && game.wave > 1 ? 'New best run' : `Wave ${game.wave || 1} got you`, line: best && game.wave > 1 ? `You reached wave ${game.wave}.` : `Your best is wave ${set.best.wave}, ${set.best.score.toLocaleString('en')} points.`, facts: [['Score', me.score], ['Kills', me.kills], ['Headshots', me.heads], ['Aim', aim], ['Coins', '+' + paid.toLocaleString('en')]], canShare: true });
      };
      /* Time to see who got you. */
      setTimeout(() => { if (this.game === game) this.replay(show); }, duel && !r.left && !me.alive ? 4200 : r.won ? 1700 : 2100);
    }
    credit(run) { const { best } = this.set, top = run.score > best.score; this.set.best = { wave: Math.max(best.wave, run.wave), score: top ? run.score : best.score, at: top ? run.wave : best.at }; }
    brag() { const r = this.lastRun || this.set.best; return `I reached wave ${r.wave} with ${r.score.toLocaleString('en')} points in Camera Shooter.`; }
    link(invite) {
      const own = /^https?:$/.test(location.protocol) && device.kind === 'web' ? location.origin + location.pathname.replace(/index\.html$/, '') : '';
      const site = CS.CONFIG.site || own, code = this.net.link && this.net.link.code;
      return site && site + (invite && code ? '#' + code : '');
    }
    /* The app opens on its own, not from a link, so the code is written out as well. */
    invite() {
      const code = this.net.link && this.net.link.code, link = this.link(true);
      return 'Play Camera Shooter with me.' + (code ? ' Room code: ' + code : '') + (link ? ' ' + link : '');
    }

    /* ================= every frame ================= */

    frame(now) {
      const raw = (now - this.last) / 1000;
      this.last = now;
      let dt = clamp(raw, 0, 0.1);
      this.pace(raw);
      this.net.update(dt);
      this.input.poll(dt);
      this.tuneStep(dt);
      if (this.idle) { if (this.mirror) this.mirrorStep(dt); else if (this.gaze) this.gazeStep(dt); else if (this.demo) this.idleStep(dt); return; }
      if (this.photo && !this.net.mode) { this.photoStep(dt); return; }
      const { game, me, view, input } = this, still = this.overlay && !this.net.mode && !this.reel && this.overlay !== 'over';
      if (still && this.mirror) { this.mirrorStep(dt); return; }
      if (still) { if (!this.dirty && this.overlay !== 'perks') return; dt = 0; this.dirty = false; }
      let turn = { x: 0, y: 0 };
      if (dt) {
        if (this.playing && me.alive && !me.blind) {
          turn = input.turn(dt, me, view, game, this.locked);
          if (input.firing && !me.queued && !this.forge && !this.vault && !game.calm) me.fire(this.ray(), this.slack); else if (me.taut) this.vault || this.forge ? (me.taut = 0) : me.loose();
        } else input.turnX = input.turnY = 0;
        input.move.up = input.lifts;
        const cuts = Math.max(1, Math.ceil(dt / 0.034)), stop = { x: 0, y: 0 };
        /* In a secret room you walk about in there. Alone, the game outside waits for you. */
        const away = Boolean(this.vault), waits = away && !this.net.mode;
        for (let i = 0; i < cuts && this.game === game; i++) { if (!away) me.step(dt / cuts, this.playing && !me.blind ? input.move : stop); if (!waits) game.step(dt / cuts); }
        if (this.game !== game) return;
        if (this.vault) this.vaultStep(dt);
        this.findStep(dt);
        this.trapHint();
        this.mateHint();
        if (dt) this.raceStep(dt);
        this.duoHint(dt);
        if (!waits) this.tapeStep(dt);
      }
      if (this.reel) { this.reelStep(dt); return; }
      if (this.photo) { this.photoStep(dt); return; }
      if (this.mirror) { this.mirrorStep(dt); return; }
      const ray = this.ray(), watch = this.watched();
      if (dt) this.forgeStep(dt);
      if (dt && !this.ended) this.wander(dt);
      /* The sights do not give away who looks like a crate. */
      if (this.vault) this.locked = false;
      else if (this.playing && me.alive && (this.lookN = (this.lookN || 0) + 1) % 3 === 0) { const h = game.trace(ray.o, ray.d, { slack: (me.gun.def.assist || 0.02) * this.slack, range: me.gun.def.reach || me.gun.def.comes || 60 }); this.locked = !me.thing && h.hits.length > 0 && !CS.veiled(h.hits[0].foe, view.t); }
      if (dt) this.feastStep(dt);
      view.indoors = Boolean(this.vault);
      view.update(dt, me, { ray, watch, holding: input.holding, turnX: turn.x, turnY: turn.y, roll: view.world.real && input.tilting ? input.roll : 0 });
      if (view.world.real) this.lookRound(dt);
      if (this.vault) this.sound.mood({ wind: 0.08, rain: 0, fear: 0.05 });
      view.render(me.alive && !me.thing && !this.forge && !game.calm && !(view.stage > 0.3), this.vault);
      if (this.overlay === 'perks') { $('perkclock').textContent = this.net.mode && !game.quest ? `Next wave in ${Math.max(0, Math.ceil(game.clock))}` : ''; if (still) return; }
      if (this.game.calm) this.denStep(dt); else if (this.game.mode === 'range') this.rangeStep();
      const line = this.vault ? this.vaultLine() : this.game.calm ? this.denLine : this.game.mode === 'range' ? 'Practice range' : this.opt.mode === 'team' ? game.party || CS.TEAM.late(game.kind) ? this.partyLine() : (game.kind === 'fight' ? `Team fight to ${game.goal}` : `First to ${game.goal} flags`) : this.opt.mode === 'duel' ? (game.rounds > 1 ? `Round ${game.round} of ${game.rounds}. You ${game.won}, ${this.rivalName} ${game.lost}` : 'Duel') : game.core ? this.baseLine() : game.quest ? game.quest.line() : game.play === 'rush' ? (game.phase === 'rest' ? (game.wave ? 'Next boss in ' : 'First boss in ') + Math.max(1, Math.ceil(game.clock)) : `Boss ${Math.max(1, game.wave)} of ${CS.RUSH.length}. ${CS.clock(game.raced)}`) : game.phase === 'rest' ? (game.wave ? 'Next wave in ' : 'First wave in ') + Math.max(1, Math.ceil(game.clock)) : `Wave ${game.wave}, ${game.left} left`;
      if (this.stripOn && (this.stripFor -= dt) <= 0) this.strip(false);
      this.hud.update({ me, game: this.quiet || game, find: this.find, view, dt, line, locked: this.locked, watch, race: this.race, forge: this.forge, hurry: this.canHurry(), back: game.core ? game.phase === 'over' ? '' : 'Back in ' + Math.max(1, Math.ceil(me.backIn || 0)) : game.quest ? this.questBack(watch) : this.opt.mode === 'team' ? (game.phase === 'fight' && game.mySeat && game.mySeat.down ? this.backIn(game) : '') : this.opt.mode !== 'duel' ? 'You are back when the wave is cleared' + (watch && watch.many ? `. ${input.isTouch ? 'Tap' : input.isPad ? 'Shoot' : 'Click'} to see another friend` : '') : '' });
    }
    /* Minutes played and metres walked. */
    wander(dt) {
      const { run, me } = this, far = Math.floor(me.walked || 0);
      run.time += dt;
      if (far > run.walked) { this.tally('metres', far - run.walked); run.walked = far; }
      if (run.time >= 60) { run.time -= 60; this.tally('minutes'); this.missions(); }
    }

    /* Match the light in your room, twice a second. */
    lookRound(dt) {
      if ((this.lookIn = (this.lookIn || 0) - dt) > 0) return;
      this.lookIn = 0.5;
      const v = $('cam');
      if (!v.videoWidth) return;
      try {
        const c = this.tiny || (this.tiny = Object.assign(document.createElement('canvas'), { width: 8, height: 8 })), g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(v, 0, 0, 8, 8);
        const d = g.getImageData(0, 0, 8, 8).data, s = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k];
        this.view.world.setRoom(s[0] / 16320, s[1] / 16320, s[2] / 16320);
      } catch (e) { /* keep the last light */ }
      if (v.videoWidth !== this.vw) { this.vw = v.videoWidth; this.fit(); }
    }
  }

  CS.addTo(App, CS.ADDONS); CS.addTo(CS.Menu, CS.MENU_ADDONS); CS.addTo(CS.Account, CS.ACCOUNT_ADDONS); CS.addTo(CS.Staff, CS.STAFF_ADDONS);
  CS.App = App;
  const app = (CS.app = new App());
  window.onAndroidBack = () => app.goBack();
  addEventListener('popstate', () => { if (app.playing) { app.pause(); try { history.pushState({ play: 1 }, ''); } catch (e) { /* fine */ } } });
  app.boot().catch((e) => { console.error(e); $('loadnote').textContent = 'Something went wrong while loading. Please reload the page.'; });
})();
