/* Camera Shooter - watching a friend play, new in version 3.6.
   In a room you can look on at anybody's waves, battle or duel. You are not in their game: your phone only listens.
   Somebody who plays alone tells nobody about it, so your phone asks theirs first; theirs then describes the game for as long as you look.
   From your list of friends it works as well: a short letter asks them to open a room, and the room closes again by itself.
   Whoever is watched sees who it is, and can switch it off in Settings.                                                        */
(function () {
  const CS = window.CS, T = window.THREE, { clamp } = CS, N = CS.Net.prototype, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), rid = () => Math.random().toString(36).slice(2, 10);
  /* The words in a message, and what they mean: mode and kind of waves. */
  const WORDS = { coop: ['coop', ''], coop2: ['coop', ''], rush: ['coop', 'rush'], base: ['coop', 'base'], tower: ['coop', 'tower'], heist: ['coop', 'heist'], bus: ['coop', 'bus'], diner: ['coop', 'diner'], team: ['team', ''], party: ['team', ''], party2: ['team', ''], party3: ['team', ''], party4: ['team', ''], party5: ['team', ''], duel: ['duel', ''] };
  const whole = (v, lo, hi, or) => (Number.isInteger(v) ? clamp(v, lo, hi) : or);
  const COLOUR = ['#9cc9ff', '#ff9d8f'];

  /* ================= the messages ================= */
  const { describe, local, update } = N;
  Object.assign(N, {
    describe() {
      const { app, gaze, show } = this;
      /* We only look: our own name, whose game it is, and how often we cheered. */
      if (gaze) return { v: 2, x: CS.ERA, n: app.name, k: Math.min(app.set.look, 15) % 8, j: this.born, s: 'watch', g: gaze.gid, to: gaze.to, ...(gaze.cheers ? { ch: gaze.cheers } : {}) };
      if (show) {
        /* For a moment as if this was a game for several people, which it is not: everything else here stays as it is alone. */
        const s = this.asIf(show, () => describe.call(this));
        s.sm = s.s; s.s = 'show';
        if (app.overlay && !app.ended) s.pa = app.overlay === 'perks' ? 2 : 1;
        const bot = show.mode === 'duel' && show.game.foes.find((f) => f.kind === 'human');
        if (show.mode === 'duel') { s.o = Math.max(0, CS.PLACES.indexOf(show.game.world)); if (CS.isMade(show.game.world)) s.o = show.game.world; }
        if (bot) s.bt = [Math.round(bot.x * 100), Math.round(bot.z * 100), Math.round(bot.up * 100), Math.round(CS.wrap(bot.yaw) * 100), Math.ceil(Math.max(0, bot.hp)), bot.dead ? 0 : 1, bot.look || 0, CS.hatNo(bot.hat || ''), bot.skid > 0 ? 1 : 0, show.game.won, show.game.lost], (s.bn = String(bot.name || 'Rook').slice(0, 12));
        return s;
      }
      const s = describe.call(this);
      if (app.set.seen === false) { if (!app.idle) s.nw = 1; return s; }
      if (this.mode === 'duel' && this.game) s.o = CS.isMade(this.game.world) ? this.game.world : Math.max(0, CS.PLACES.indexOf(this.game.world));
      if (this.soloId) s.sg = this.soloId;
      return s;
    },
    asIf(show, work) {
      const was = [this.mode, this.gid, this.epoch, this.game];
      this.mode = show.mode; this.gid = show.gid; this.epoch = 1; this.game = show.game;
      try { return work(); } finally { [this.mode, this.gid, this.epoch, this.game] = was; }
    },
    /* ---------- being watched ---------- */
    showOn(game, mode) {
      const show = (this.show = { game, mode, gid: this.soloId });
      Object.assign(this, { out: [], tomb: new Map(), took: new Map(), burstAt: new Map(), claims: new Map(), dealt: 0, felt: 0, mask: 0, acked: 0, sentAt: -9 });
      game.on((type, d) => { if (this.show === show) this.asIf(show, () => local.call(this, type, d)); });
    },
    /* Which of the games that you play alone others can look at. */
    alone() {
      const { app } = this, { game, opt } = app;
      if (app.idle || !game || this.mode || !this.ready || app.set.seen === false || app.training || opt.testing || game.world === 'camera') return '';
      return { survival: 'coop', team: 'team', duel: 'duel' }[opt.mode] || '';
    },
    /* Who is looking. */
    spotters() {
      const { app } = this, mode = this.gaze ? '' : this.alone(), was = this.eyes || (this.eyes = new Map());
      if (!mode) this.soloId = ''; else if (this.soloOf !== app.game || !this.soloId) { this.soloOf = app.game; this.soloId = rid(); }
      if (this.show && this.show.game !== app.game) this.show = null;
      const gid = this.gaze ? '' : this.mode ? this.gid : this.soloId || (this.show && this.show.gid), now = new Map();
      if (gid && !app.idle) for (const p of this.people.values()) if (p.raw && p.raw.s === 'watch' && p.raw.g === gid && this.time - p.seen < 6) now.set(p.id, p);
      for (const [id, p] of now) {
        const cheers = whole(p.raw.ch, 0, 1e6, 0), old = was.get(id);
        if (!old) { if (app.playing) app.hud.tip(p.raw.to === this.myId ? `${p.name} is watching you` : `${p.name} is watching`, 3); was.set(id, { cheers, at: -9 }); this.eyeAt = this.time; } else if (cheers > old.cheers) { old.cheers = cheers; if (this.time - old.at > 1.6 && p.raw.to === this.myId) { old.at = this.time; app.cheered(p.name); } }
      }
      for (const id of was.keys()) if (!now.has(id)) was.delete(id);
      if (now.size) this.eyeAt = this.time;
      if (mode && now.size && !this.show) this.showOn(app.game, mode);
      if (this.show && !now.size && this.time - this.eyeAt > 3) { this.show = null; this.out = []; }
      if (this.eyesN !== now.size) { this.eyesN = now.size; $('eyes').hidden = !now.size; $('eyes').lastElementChild.textContent = now.size; $('eyes').setAttribute('aria-label', `${now.size} watching`); }
    },
    update(dt) { if (this.ready) this.spotters(); update.call(this, dt); this.app.lentStep(); },

    /* ---------- looking on ---------- */
    /* What somebody is playing, if we can look at it: { gid, mode, play, world, kind, size, luck, level }. ask: they play alone, so ask first. */
    seenGame(p) {
      const s = p && p.raw;
      if (!s || s.nw || this.time - p.seen > 5) return null;
      if (s.s !== 'show' && typeof s.sg === 'string') return { gid: s.sg.slice(0, 20), ask: true };
      const word = s.s === 'show' ? WORDS[s.sm] : [s.s, s.play || ''];
      if (!word || !/^(coop|team|duel)$/.test(word[0]) || (word[0] === 'duel' && s.o === undefined) || typeof s.g !== 'string') return null;
      const [mode, play] = word, host = s.s === 'show' || mode === 'duel' ? p : this.host(mode, s.g), world = host && CS.mapFor(play, CS.placeOf(host.raw.o)), w = (host && Array.isArray(host.raw.w) && host.raw.w) || [];
      if (!host || !world || !CS.MAPS[world]) return null;
      const at = { gid: s.g, mode, play, world, level: 1 };
      if (mode === 'coop') at.level = whole(w[5], 0, 2, 1);
      if (mode === 'team') Object.assign(at, { kind: CS.TEAM.kinds[whole(w[4], 0, CS.TEAM.kinds.length - 1, 0)], size: whole(w[5], 2, 4, 2), level: whole(w[6], 0, 2, 1), luck: whole(w[9], 0, 1e9, 1), own: whole(w[10], 0, 2 ** 40, 0) });
      return at;
    },
    look(game, at, to) {
      this.leave();
      this.gaze = { gid: at.gid, to, at, cheers: 0 };
      Object.assign(this, { game, mode: at.mode === 'duel' ? 'coop' : at.mode, gid: at.gid, rival: null, epoch: 0, began: this.time, heardHost: this.time, tomb: new Map(), took: new Map(), burstAt: new Map(), claims: new Map(), dealt: 0, felt: 0, mask: 0, acked: 0, sentAt: -9 });
      game.host = false;
      for (const p of this.people.values()) { p.inGame = false; p.body = null; }
    },
    lookAway() { for (const p of this.people.values()) { p.inGame = false; p.body = null; } this.gaze = null; this.leave(); },
    /* Does this message belong to the game we look at? */
    fits(s) { const w = s.s === 'show' ? (WORDS[s.sm] || [])[0] : s.s; return w === this.gaze.at.mode; },
    /* A bot in a duel is not a person, so whoever plays against it describes it. */
    lookBot(p, s) {
      const { game } = this, b = Array.isArray(s.bt) ? s.bt.map((v) => clamp(+v || 0, -1e4, 1e4)) : null;
      if (!b) return;
      let q = game.players.find((o) => o.id === 'bot');
      if (!q) { q = { id: 'bot', me: false, name: CS.cleanName(s.bn, 'Rook'), look: clamp(Math.round(b[6]), 0, 15), hat: CS.hatAt(b[7]), pack: '', x: b[0] / 100, z: b[1] / 100, y: 0, yaw: 0, pitch: 0, maxHp: 100, gun: 'rifle', low: 0 }; game.players.push(q); }
      Object.assign(q, { tx: clamp(b[0] / 100, -game.half, game.half), tz: clamp(b[1] / 100, -game.half, game.half), ty: clamp(b[2] / 100, 0, 12), tyaw: b[3] / 100 + Math.PI, hp: b[4], alive: b[5] > 0, skid: b[8] ? 1 : 0 });
      p.won = whole(b[9], 0, 9, 0); q.won = whole(b[10], 0, 9, 0);
    },
  });

  /* ================= the app ================= */
  (CS.ADDONS = CS.ADDONS || []).push({
    cheered(name) { const s = CS.EMOTE_SOUND.clap; if (this.playing) this.hud.tip(`${name} cheers for you!`, 2.4); if (s) this.sound.play(s[0], { vol: 0.6 }); },
    /* Look at what this person is playing. */
    async gazeOn(id) {
      const { net, menu } = this, me = (this.gazing = {}), off = () => this.gazing !== me || !this.idle, p = () => net.people.get(id);
      let at = net.seenGame(p());
      this.sound.wake();
      if (menu.at !== 'watch') menu.open('watch'); else menu.watchPage();
      if (!this.idle) return;
      const name = p() ? p().name : 'your friend';
      menu.watchSay(`Looking for ${name}`);
      if (at && at.ask) {
        this.gazeClear();
        net.gaze = { gid: at.gid, to: id, at, cheers: 0 }; net.sentAt = -9;
        for (let n = 0; n < 60 && !off() && p() && !(at && !at.ask); n++) { await nap(150); at = net.seenGame(p()); if (at && at.ask && net.gaze) net.gaze.gid = at.gid; }
      }
      if (off()) return;
      if (!at || at.ask) { net.gaze = null; menu.watchSay(`${name} is not playing any more.`, true); return; }
      this.gazeClear();
      if (this.view.kind !== at.world) { await this.build(at.world); this.warm(); if (off()) { if (this.idle && this.menu.at !== 'watch') this.gazeHome(); return; } }
      const team = at.mode === 'team', game = new CS.Game({ world: at.world, mode: team ? 'team' : 'survival', seed: 1, level: at.level, rounds: 1, kind: at.kind, size: at.size, luck: at.luck, own: at.kind === 'own' ? at.own : 0, play: at.mode === 'coop' ? at.play : '', twist: this.twist });
      this.demo = this.walkers = null;
      this.view.restart(game);
      this.view.world.setMood(CS.moodFor(1), true);
      this.view.watchId = null; this.view.zoom = 1; this.view.fall = this.view.lift = this.view.veer = this.view.tiltV = 0;
      net.look(game, at, id);
      if (at.mode === 'duel') { game.hold = true; game.clock = 1e9; }
      this.gaze = { game, at, id, who: id, name, t: 0, gone: 0, say: 0, last: null };
      document.body.classList.add('gazing');
      menu.watchSay('');
    },
    gazeClear() { document.body.classList.remove('gazing'); if (this.gaze) { this.gaze = null; this.net.lookAway(); } this.net.gaze = null; },
    /* Back to the menu, and to the room where you were. */
    gazeOff(stay) {
      if (!this.gazing) return;
      const there = Boolean(this.gaze);
      this.gazing = null;
      this.gazeClear();
      this.net.sentAt = -9;
      if (this.pals) this.pals.peeking = '';
      if (stay) return;
      if (this.roomBefore !== undefined) this.quickOver();
      if (there) this.gazeHome();
    },
    async gazeHome() { if (this.view.kind !== this.place) { await this.build(this.place); this.warm(); } if (this.idle && !this.gaze) { this.view.watchId = null; this.idleGame(); this.dress(); } },
    /* Everybody in that game: { id, name, x, y, z, yaw, hp, max, alive, side, gun }. */
    gazeList() {
      const { game, at } = this.gaze, { net } = this;
      if (at.mode === 'team') return game.seats.map((s) => { const f = game.standing(s), p = net.people.get(s.who); return { id: s.who === 'bot' ? 'seat' + s.n : s.who, name: s.name, side: game.party ? undefined : s.side, kills: s.kills, out: s.out, ...(f ? { x: f.x, y: f.up, z: f.z, yaw: f.yaw + Math.PI, hp: f.hp, max: f.max, alive: true, gun: (p && p.weapon) || f.gun || '', thing: f.thing } : { alive: false }) }; });
      return game.players.map((q) => { const p = net.people.get(q.id); return { id: q.id, name: q.name, x: q.x, y: q.y || 0, z: q.z, yaw: q.yaw, hp: q.hp, max: q.maxHp, alive: q.alive && !q.away, away: q.away, gun: q.gun, kills: at.mode === 'duel' ? undefined : q.score, won: p ? p.won : q.won }; });
    },
    gazeStep(dt) {
      const g = this.gaze, { game } = g, v = this.view, { net } = this;
      g.t += dt;
      const cuts = Math.max(1, Math.ceil(dt / 0.034));
      for (let i = 0; i < cuts; i++) game.step(dt / cuts);
      /* The bot in a duel glides like everybody else. */
      const bot = game.players.find((q) => q.id === 'bot');
      if (bot && bot.tx !== undefined) { const far = Math.hypot(bot.tx - bot.x, bot.tz - bot.z) > 4, k = far ? 1 : 1 - Math.exp(-11 * dt); bot.x += (bot.tx - bot.x) * k; bot.z += (bot.tz - bot.z) * k; bot.y += (bot.ty - bot.y) * (1 - Math.exp(-14 * dt)); bot.yaw += CS.wrap(bot.tyaw - bot.yaw) * (1 - Math.exp(-12 * dt)); bot.low += ((bot.skid ? 1 : 0) - bot.low) * (1 - Math.exp(-14 * dt)); }
      const all = this.gazeList(), up = all.filter((q) => q.alive);
      let on = up.find((q) => q.id === g.who);
      if (on) g.lost = 0; else if ((g.lost = (g.lost || 0) + dt) > 1.6 && up.length) { on = up[0]; g.who = on.id; }
      if (on) g.last = { ...on }; else on = g.last;
      if (on) {
        const c = v.follow({ id: on.id, x: on.x, y: on.y, z: on.z, yaw: on.yaw, ...(on.thing === undefined || on.thing === null ? {} : { orbit: true }) }, dt);
        v.eye.set(...c.eye); v.camera.position.copy(v.eye); v.camera.rotation.set(c.pitch, c.yaw, 0);
        v.sound.ear = { x: v.eye.x, z: v.eye.z, yaw: c.yaw };
      } else { v.eye.set(0, 6, game.half ? game.half * 0.7 : 9); v.camera.position.copy(v.eye); v.camera.rotation.set(-0.5, 0, 0); }
      this.feastStep(dt);
      v.update(dt, null, {});
      v.render(false);
      this.menu.watchTags(all, g.who, v);
      if ((g.say -= dt) < 0) { g.say = 0.2; this.gazeSay(all, all.find((q) => q.id === g.who) || on); }
    },
    /* The words on the page, five times a second. */
    gazeSay(all, on) {
      const g = this.gaze, { game, at } = g, { net, menu } = this, friend = net.people.get(g.id), here = [...net.people.values()].some((p) => p.inGame && net.time - p.seen < 4), now = net.seenGame(friend);
      if (game.wave && game.wave !== g.wave) { g.wave = game.wave; this.view.world.setMood(CS.moodFor(game.wave)); }
      /* They began something else: come along. */
      if (now && now.gid !== at.gid && !this.busy) { this.gazeOn(g.id); return; }
      g.gone = here ? 0 : g.gone + 0.2;
      const s = (friend && friend.raw) || {}, over = game.phase === 'over' || (g.gone > 4 && g.t > 5);
      let line = '';
      if (at.mode === 'coop') line = game.quest ? game.quest.line() : at.play === 'rush' ? `Boss ${game.wave || 1} of ${CS.RUSH.length}` : game.phase === 'rest' ? (game.wave ? `Wave ${game.wave} is done` : 'It starts in a moment') : `Wave ${game.wave}${game.left ? `, ${game.left} to beat` : ''}`;
      else if (at.mode === 'team') line = CS.TEAM.names[game.kind] + (game.party ? (game.kind === 'infect' || game.kind === 'hide' ? `, ${game.uncaught().length} left` : game.kind === 'giant' ? `, ${game.small().filter((q) => !q.out).length} left` : game.outs ? `, ${game.inGame().length} left` : '') : game.kind === 'paint' ? `. Blue ${game.points[0]}%, red ${game.points[1]}%` : `. Blue ${game.points[0]}, red ${game.points[1]}`);
      else { const two = all.map((q) => { const p = net.people.get(q.id), them = [...net.people.values()].find((o) => o !== p && o.inGame), lost = (n) => { let k = 0; for (; n; n >>>= 1) k += n & 1; return k; }; return `${q.name} ${q.won !== undefined ? q.won : them ? lost(whole(them.mask, 0, 1 << 20, 0) || whole((them.raw.r || [])[1], 0, 1 << 20, 0)) : 0}`; }); line = 'Duel. ' + two.join(', '); }
      if (s.pa && !over) line = s.pa === 2 ? `${g.name} picks an upgrade` : `${g.name} has paused the game`;
      if (over) line = 'This game is over';
      menu.watchLine(line, on, all.filter((q) => q.alive).length, { over, join: over ? '' : friend && friend.raw && friend.raw.s === 'show' ? '' : at.mode === 'coop' ? 'coop' : at.mode === 'team' && net.battle(at.gid) && !net.battle(at.gid).full ? 'team' : '', gone: over && !now ? g.name : '' });
    },
    gazeNext() { const g = this.gaze; if (!g) return; const up = this.gazeList().filter((q) => q.alive), i = up.findIndex((q) => q.id === g.who); if (up.length) { g.who = up[(i + 1) % up.length].id; g.say = 0; } },
    gazeCheer() { const { gaze } = this.net; if (!gaze) return; gaze.cheers++; const s = CS.EMOTE_SOUND.clap; if (s) this.sound.play(s[0], { vol: 0.5 }); },
    gazeJoin() {
      const g = this.gaze;
      if (!g) return;
      const { at } = g;
      this.gazeOff(true);
      if (at.mode === 'coop') this.together(at.play); else this.joinBattle();
    },

    /* ---------- a room that is only open because somebody looks on ---------- */
    async letIn() {
      const { net, account } = this, { link } = net;
      if (!link || !link.codes || account.banned || this.idle || this.set.seen === false || this.training || this.lending) return;
      if (!link.code) {
        const code = CS.makeCode();
        this.lending = true;
        try { await link.open(code); this.lent = { code, at: performance.now() }; net.use(link); } catch (e) { console.warn(e); return; } finally { this.lending = false; }
      }
      this.pals.beatAt = 0;
    },
    lentStep() {
      const { lent, net } = this, { link } = net;
      if (!lent) return;
      if (!link || link.code !== lent.code || this.menu.at === 'friends') { this.lent = null; return; }
      if (net.people.size) { lent.at = performance.now(); return; }
      if (performance.now() - lent.at < 25000 || net.mode) return;
      this.lent = null;
      link.close().then(() => { net.use(link); this.pals.beatAt = 0; });
    },
  });

  /* ================= the page ================= */
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    watchStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); app.sound.wake(); this.tap(); fn(); });
      tap('watchnext', () => app.gazeNext()); tap('watchjoin', () => app.gazeJoin());
      $('watchclap').addEventListener('click', (e) => { e.stopPropagation(); app.sound.wake(); app.gazeCheer(); $('watchclap').disabled = true; setTimeout(() => { $('watchclap').disabled = false; }, 1700); });
      $('watch').addEventListener('click', (e) => { if (!e.target.closest('button')) app.gazeNext(); });
    },
    watchPage() { this.watchSay('Looking'); $('watchtags').textContent = ''; this.tags = []; },
    /* Before there is something to see, or when there is nothing any more. */
    watchSay(text, stop) {
      const on = !text;
      $('watchwait').hidden = on; $('watchwait').lastElementChild.textContent = text; $('watchwait').firstElementChild.hidden = Boolean(stop);
      $('watchfoot').hidden = !on; $('watchline').textContent = '';
    },
    watchLine(line, on, many, { join, over, gone }) {
      const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
      put('watchline', gone ? `${gone} has stopped playing` : line);
      put('watchname', on ? on.name : '');
      const w = on && CS.WEAPONS[on.gun];
      put('watchgun', !on ? '' : on.away ? 'In a secret room' : on.alive === false ? 'Down' : w ? w.name + (on.kills ? `, ${on.kills.toLocaleString('en')} ${this.app.gaze.at.mode === 'team' ? 'beaten' : 'points'}` : '') : '');
      $('watchlife').style.transform = `scaleX(${on && on.alive !== false ? clamp(on.hp / (on.max || 100), 0, 1) : 0})`;
      $('watchnext').hidden = many < 2; $('watchclap').hidden = Boolean(over); $('watchjoin').hidden = !join;
      put('watchjoin', join === 'team' ? 'Join the battle' : 'Join in');
    },
    /* Names over their heads. The one you follow has theirs at the bottom of the page. */
    watchTags(all, who, v) {
      const box = $('watchtags'), tags = this.tags || (this.tags = []);
      while (tags.length < all.length) { const t = make('span', {}, make('b'), make('i')); tags.push(t); box.append(t); }
      tags.forEach((t, i) => {
        const q = all[i], at = q && q.alive && q.id !== who && (q.thing === undefined || q.thing === null) ? v.place(q.x, q.y + 2.1, q.z) : null;
        t.hidden = !at;
        if (!at) return;
        if (t.firstChild.textContent !== q.name) t.firstChild.textContent = q.name;
        t.style.color = q.side === undefined ? '#fff' : COLOUR[q.side];
        t.lastChild.style.transform = `scaleX(${clamp(q.hp / (q.max || 100), 0, 1)})`;
        t.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -100%)`;
      });
    },
  });

  /* ================= from the list of friends ================= */
  const P = CS.Pals.prototype, { post } = P;
  Object.assign(P, {
    /* Friends see whether they may look on, and where. Rules from before 3.6 do not know that. */
    async beat() {
      const { app } = this, { link } = app.net, playing = !app.idle && this.doing > 0 && this.doing < 4 && !app.training, may = app.set.seen !== false && !(app.game && app.game.world === 'camera');
      const body = { s: this.doing, t: NOW }, more = { w: may ? 1 : 0, ...(may && playing && link && link.codes && link.code ? { c: link.code } : {}) }, put = (b) => this.account.ask('online/' + this.key, { method: 'PUT', body: b });
      if (!this.plain) try { return await put({ ...body, ...more }); } catch (e) { if (!CS.refused(e)) throw e; this.plain = true; }
      return put(body);
    },
    post(box) {
      post.call(this, box);
      for (const [k, q] of Object.entries((box && box.w) || {})) {
        this.quietly('mail/' + this.key + '/w/' + k);
        if (this.list && this.list[k] && q && q.t > this.now - 60000) this.app.letIn();
      }
    },
    canPeek(q) { return Boolean(q.w) && this.here(q) && q.doing > 0 && q.doing < 4; },
    /* Watch somebody from your list. */
    async peek(k) {
      const { app, account: a } = this, { menu, net } = app, { link } = net, name = this.list[k].n;
      if (!link || !link.codes) { this.note('You are offline.'); return; }
      const on = () => this.peeking === k && menu.at === 'watch';
      menu.open('watch'); app.gazing = {}; this.peeking = k;
      menu.watchSay(`Asking the phone of ${name}. This can take a quarter of a minute.`);
      try {
        const code = (q) => (q && q.t > this.now - 150000 && CS.readCode(q.c)) || '', read = () => a.ask('online/' + k);
        let c = code(await read());
        if (!c) {
          await a.ask(`mail/${k}/w/${this.key}`, { method: 'PUT', body: { n: a.name, t: NOW } });
          for (let n = 0; n < 12 && !c && on(); n++) { await nap(2400); if (on()) c = code(await read()); }
        }
        if (!on()) return;
        if (!c) { menu.watchSay(`${name} did not answer. Maybe the game is over, or their screen is off.`, true); return; }
        menu.watchSay(`Going to ${name}`);
        if (link.code !== c) { if (app.roomBefore === undefined) app.roomBefore = link.code || ''; await link.open(c); net.use(link); }
        const find = () => [...net.people.values()].find((p) => p.signed && p.name.toLowerCase() === k && net.seenGame(p));
        let p = null;
        for (let n = 0; n < 40 && on() && !(p = find()); n++) await nap(200);
        if (!on()) { if (!app.gazing && app.roomBefore !== undefined && app.idle) app.quickOver(); return; }
        if (!p) { menu.watchSay(`${name} is not playing any more.`, true); return; }
        await app.gazeOn(p.id);
      } catch (e) { console.warn(e); if (on()) menu.watchSay(CS.refused(e) ? `${name} is not your friend any more, or this is not switched on yet.` : 'That did not work. Check your internet and try again.', true); }
    },
  });
})();
