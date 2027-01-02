/* Camera Shooter - every screen you open with a button. */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), store = CS.store;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s; };
  const ICON = {
    damage: 'M9 2h6l1.5 7v11a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V9zm.6 9v2.4h4.8V11z',
    reload: 'M12 4a8 8 0 1 0 7.7 5.8l-2.3.7A5.6 5.6 0 1 1 12 6.4V9.500l5.500-4.300L12 1z',
    mag: 'M8 2h8v3h-1l1.600 14.500a2 2 0 0 1-2 2.200H9.400a2 2 0 0 1-2-2.200L9 5H8zm2.600 6-.3 2.200h3.400L13.400 8zm-.5 4.500-.3 2.200h4.400l-.3-2.200z',
    health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    leech: 'M12 21S3 15.300 3 9.200A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 2.200C21 15.300 12 21 12 21z',
    head: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    blast: 'm12 1 2.300 5.700L20 4l-2.200 5.700L23 12l-5.200 2.300L20 20l-5.700-2.700L12 23l-2.300-5.700L4 20l2.200-5.700L1 12l5.200-2.300L4 4l5.700 2.700z',
    speed: 'M3 4h9l1 8 6.500 2.600a2.500 2.500 0 0 1 1.500 2.300V20H3zm2.500 11.500V18h13v-1.100L13 14.600z',
    medal: 'M12 9a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zm0 3 1.100 2.300 2.500.3-1.800 1.700.5 2.500-2.300-1.200-2.300 1.200.5-2.500-1.800-1.700 2.500-.3zM5 2h4.500l2 5a9 9 0 0 0-3.300.9zm14 0h-4.500l-1.600 4 .9 1.200c.7.100 1.400.400 2 .700z',
  };
  const COIN = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.600a7.400 7.400 0 1 1 0 14.800 7.400 7.400 0 0 1 0-14.800zM13.900 9.300l1.700-1.400A4.800 4.800 0 0 0 12 6.300c-3 0-5.200 2.500-5.200 5.700s2.200 5.700 5.200 5.700a4.800 4.800 0 0 0 3.600-1.600l-1.700-1.400a2.500 2.500 0 0 1-1.900.800c-1.700 0-2.900-1.400-2.900-3.500s1.200-3.500 2.900-3.500c.800 0 1.400.300 1.900.800z';
  /* An amount of money. */
  const CAMERA = 'M8.500 4 7 6.500H3.500A1.500 1.500 0 0 0 2 8v10.500A1.500 1.500 0 0 0 3.500 20h17a1.500 1.500 0 0 0 1.500-1.500V8a1.500 1.500 0 0 0-1.500-1.500H17L15.500 4zM12 8.500a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zm0 2.200a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z';
  const cash = CS.cash = (n) => { const e = make('span', { className: 'cash' }, icon(COIN), n.toLocaleString('en')); e.setAttribute('aria-label', n.toLocaleString('en') + ' coins'); return e; };
  const GEAR = {
    vest: 'M7 2h2.500c0 2 1 3.500 2.500 3.500S14.500 4 14.500 2H17l1 6.500 2 2V22H4V10.500l2-2zM11 9H8v5h3zm5 0h-3v5h3zm-5 7H8v3.500h3zm5 0h-3v3.500h3z',
    boots: 'M4 5h6l1.500 4 6.500 2.500c2 .8 3 2.200 3 4.500H3zM3 18h18v2.500H3zm8-7.500 1.200-1.400 2 .8-1.200 1.500z',
    belt: 'M1 8h7V6.500h8V8h7v8h-7v1.500H8V16H1zm9 .500v7h4v-7zm1.200 2.800H16v1.400h-4.800z',
    pouch: 'M6 3h12v4h2v14H4V7h2zm2.200 2v2h7.600V5zM6.200 9.200v2.600h11.600V9.200zM10.500 13.500h3v3h-3z',
    gloves: 'M8 2.500a1.500 1.500 0 0 1 3 0V9h1V3.500a1.500 1.500 0 0 1 3 0V10h1V5.500a1.500 1.500 0 0 1 3 0V15a7 7 0 0 1-7 7c-3 0-4.500-1.500-5.800-3.800L3 13.500c-.9-1.700 1.200-3.200 2.600-1.800L8 14z',
    start: 'M12 1 5 9h4.500v5h5V9H19zM4 16h16v2.500H4zm0 4h16v2.500H4z',
  };
  CS.gearIcon = (id) => icon(GEAR[id]); CS.coinIcon = () => icon(COIN);
  const PART = {
    scope: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.400a6.600 6.600 0 1 1 0 13.200 6.600 6.600 0 0 1 0-13.200zM11 1h2v7h-2zm0 15h2v7h-2zM1 11h7v2H1zm15 0h7v2h-7z',
    quiet: 'M1 9h12v6H1zm13-1h3v8h-3zm4 1.500h5v5h-5zM3.500 11v2h1.800v-2zm3.300 0v2h1.800v-2zm3.300 0v2h1.800v-2z',
    mag: ICON.mag,
    power: ICON.damage,
  };
  const LOCK = 'M12 2a5 5 0 0 0-5 5v3H5v12h14V10h-2V7a5 5 0 0 0-5-5zm-2.500 8V7a2.500 2.500 0 0 1 5 0v3zM12 13a2 2 0 0 1 1 3.700V19h-2v-2.300A2 2 0 0 1 12 13z';

  CS.Menu = class Menu {
    constructor(app) {
      this.app = app;
      this.at = 'home';
      this.trail = [];
      const { set } = app;

      for (const b of document.querySelectorAll('[data-to]')) b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.open(b.dataset.to); });
      $('next').addEventListener('click', (e) => { app.sound.wake(); this.tap(); this.open(e.currentTarget.dataset.go); });
      for (const b of document.querySelectorAll('.back')) b.addEventListener('click', () => { this.tap(); this.back(); });
      const click = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn(); });
      click('play', () => app.play());
      click('challenge', () => app.callOut($('rival').value));
      click('battle', () => app.openBattle());
      click('joinfriend', () => app.joinBattle(this.hostSide()));
      click('joinrival', () => app.joinBattle(1 - this.hostSide()));
      click('battlelook', () => { const b = app.net.battle(); if (b) app.gazeOn(b.host.id); });
      click('resume', () => app.resume());
      click('restart', () => app.again());
      click('exit', () => app.exit());
      click('again', () => app.again());
      click('rewatch', () => app.rollAgain());
      $('replay').addEventListener('click', (e) => { if (!app.film || e.target === $('replayskip')) app.reelSkip(); });
      click('overexit', () => app.exit());
      click('brag', async () => { const r = await CS.device.share(app.brag(), app.link()); if (r === 'copied') this.toast('Copied. Paste it anywhere.'); if (!r) this.toast('Sharing is not available here.'); });
      click('together', () => app.together());
      click('yes', () => app.net.asking && app.net.reply(app.net.asking, true) || this.asked(null));
      click('no', () => { if (app.net.asking) app.net.reply(app.net.asking, false); this.asked(null); });
      click('copy', async () => { const text = app.link(true) || app.invite(); this.toast((await CS.device.copy(text)) ? 'Invite copied' : text); });
      click('make', () => app.openRoom(CS.makeCode()));
      click('leave', () => app.closeRoom());
      $('joinform').addEventListener('submit', (e) => { e.preventDefault(); const c = CS.readCode($('joincode').value); if (c) app.openRoom(c); else this.roomNote('A room code has 6 letters and numbers.'); });
      $('rival').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('challenge').click(); });

      /* Accounts. Inside Claude there are none, so there you type a name. */
      const acc = app.account, entry = $('entry'), pass = $('pass');
      $('who').hidden = acc.on;
      $('me').hidden = $('toleaders').hidden = !acc.on;
      this.kind = store.get('cs2had') ? 'old' : 'new';
      this.choice($('entrykind'), () => this.kind, (v) => { this.kind = v; this.entry(); });
      $('showpass').addEventListener('change', (e) => { pass.type = e.target.checked ? 'text' : 'password'; });
      entry.addEventListener('submit', async (e) => {
        e.preventDefault();
        app.sound.wake(); this.tap();
        const go = $('entrygo');
        if (go.disabled) return;
        go.disabled = true;
        $('entrynote').textContent = '';
        const fresh = this.kind === 'new', bad = await acc.enter(fresh, $('user').value.trim(), pass.value);
        go.disabled = false;
        if (bad) { $('entrynote').textContent = bad; return; }
        const word = pass.value;
        pass.value = ''; $('showpass').checked = false; pass.type = 'password';
        store.set('cs2had', '1');
        this.toast(fresh ? `Welcome, ${acc.name}. The name is yours.` : `Welcome back, ${acc.name}`);
        if (this.at === 'account') this.back();
        this.offerRescue(word);
      });
      this.rescueStart();
      click('banlogout', async () => { const bad = await acc.leave(); if (bad) this.toast(bad); else { this.kind = 'old'; $('user').value = ''; this.show('home'); } });
      click('logout', async () => { const bad = await acc.leave(); if (bad) this.toast(bad); else { this.kind = 'old'; $('user').value = ''; this.toast('Logged out'); this.entry(); } });

      /* Your name. */
      const name = $('name');
      name.value = store.get('nm', '');
      name.addEventListener('input', () => { store.set('nm', name.value); app.net.last = ''; });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

      /* Choices with one answer. */
      for (const box of document.querySelectorAll('.places')) box.prepend(...CS.PLACES.map((id) => { const b = make('button', { textContent: CS.MAPS[id].name }); b.dataset.v = id; b.setAttribute('role', 'radio'); return b; }));
      const pickPlace = (v) => this.choosePlace(v);
      /* The maps, each with its picture. Your own room is one of them where there is a camera. */
      const maps = $('maplist');
      for (const id of [...CS.PLACES, 'camera']) {
        const m = id === 'camera' ? { name: 'Your room', line: 'They come at you through the camera.' } : CS.MAPS[id], b = make('button', {}, id === 'camera' ? make('i', {}, icon(CAMERA)) : make('img', { src: `maps/${id}.jpg`, alt: '', loading: 'lazy' }), make('b', { textContent: m.name }), make('span', { textContent: m.line }));
        b.dataset.v = id; b.setAttribute('role', 'radio'); maps.append(b);
      }
      this.makerStart();
      this.presentStart();
      this.updateStart();
      this.fileStart();
      this.modeStart(); this.ownStart();
      this.clanStart(); this.cardStart(); this.codeStart(); this.filmStart(); this.photoStart(); this.recStart(); this.watchStart(); this.bookStart(); this.dailyStart();
      this.choice(maps, () => app.spot, (v) => { set.world = v; pickPlace(v); this.back(); });
      for (const box of document.querySelectorAll('.places')) this.choice(box, () => app.place, (v) => { if (set.world !== 'camera') set.world = v; pickPlace(v); });
      for (const box of document.querySelectorAll('.levels')) { CS.LEVELS.forEach((l, i) => { const b = make('button', { textContent: l.name }); b.dataset.v = i; b.setAttribute('role', 'radio'); box.append(b); }); this.choice(box, () => String(set.level), (v) => { set.level = +v; app.save(); document.querySelectorAll('.levels').forEach((q) => q.redraw()); if (app.game && app.solo) app.game.level = +v; }); }
      for (const n of CS.TEAM.sizes) { const b = make('button'); b.dataset.v = n; b.setAttribute('role', 'radio'); $('teamsize').append(b); }
      this.choice($('teamsize'), () => String(this.teamSize()), (v) => { set.size = +v; app.save(); this.teams(); });
      this.choice($('s-quality'), () => set.quality, (v) => { set.quality = v; app.forgetPace(); app.save(); app.requality(); });
      const slide = (id, key, then) => { const e = $(id); e.value = set[key]; e.addEventListener('input', () => { set[key] = +e.value; app.save(); if (then) then(); }); };
      slide('s-sens', 'sens');
      slide('s-sound', 'sound', () => { app.sound.volume = set.sound; app.sound.apply(); });
      slide('s-music', 'music', () => { app.sound.wake(); if (app.music) { app.music.volume = set.music; app.music.level(0.05); } });
      const tick = (id, key, then) => { const e = $(id); e.checked = set[key]; e.addEventListener('change', () => { set[key] = e.checked; app.save(); if (then) then(e.checked); }); };
      tick('s-gyro', 'gyro', (on) => { if (on) app.askMotion(); });
      tick('s-help', 'help');
      tick('s-hold', 'hold');
      tick('s-steps', 'steps', (on) => { if (on) app.askMotion(); });
      tick('s-buzz', 'buzz', (on) => { if (on) CS.device.buzz(30); });
      tick('s-saver', 'saver', () => app.fit()); tick('s-replay', 'replay'); tick('s-seen', 'seen'); tick('s-behind', 'behind', (on) => app.turnView(on));
      tick('s-lefty', 'lefty', () => { set.spots = CS.flipSpots(set.spots); app.save(); app.dress(); });
      this.keyList();
      this.placer();
      this.staff = new CS.Staff(app);
      this.staff.giftStart(this);
      this.job = 'today';
      this.tabs($('jobtabs'), [['today', 'Today'], ['unlock', 'New guns'], ...CS.GROUPS, ['awards', 'Awards']], () => this.job, (v) => { this.job = v; this.awards(); });
      this.kindOf = 'today';
      this.bench = '';
      this.tabs($('shoptabs'), CS.KINDS, () => this.kindOf, (v) => { this.kindOf = v; this.shop(); });
      this.jackets();
      this.me();
    }
    /* ---------- your own controls ---------- */
    /* Every key in a list. Click one, then press the key you want. Esc or a second click leaves it as it was. */
    keyList() {
      const { app } = this, { set } = app, box = $('keylist'), say = (t) => { $('keynote').textContent = t; };
      const name = (id) => CS.ACTIONS.find((a) => a.id === id).name.replace(/[,(].*/, '').trim();
      const paint = () => { for (const b of box.children) { const on = this.asks && this.asks.id === b.dataset.id; b.setAttribute('aria-pressed', Boolean(on)); b.lastChild.textContent = on ? 'Press a key' : set.keys[b.dataset.id][1] || 'none'; b.lastChild.className = on || !set.keys[b.dataset.id][1] ? 'none' : ''; } this.keycaps(); };
      const stop = () => { if (!this.asks) return; removeEventListener('keydown', this.asks.heard, true); this.asks = null; paint(); };
      const ask = (id) => {
        const heard = (e) => {
          if ($('settings').hidden || app.playing) { stop(); return; }
          e.preventDefault(); e.stopPropagation();
          if (e.repeat) return;
          if (e.code === 'Escape') { say(''); stop(); return; }
          const no = CS.keyProblem(e.code);
          if (no) { say(no); return; }
          const { keys, had } = CS.setKey(set.keys, id, e.code, CS.keyName(e.code, e.key));
          set.keys = keys;
          app.save(); this.tap();
          say(`${name(id)} is now ${keys[id][1]}.${had ? (keys[had][1] ? ` ${name(had)} moved to ${keys[had][1]}.` : ` ${name(had)} has no key now.`) : ''}`);
          stop();
        };
        this.asks = { id, heard };
        addEventListener('keydown', heard, true);
        paint();
      };
      for (const { id, name: n } of CS.ACTIONS) {
        const b = make('button', { type: 'button' }, make('span', { textContent: n }), make('kbd'));
        b.dataset.id = id;
        b.addEventListener('click', () => { app.sound.wake(); this.tap(); say(''); const same = this.asks && this.asks.id === id; stop(); if (!same) ask(id); });
        b.addEventListener('blur', stop);
        box.append(b);
      }
      $('keysback').addEventListener('click', () => { app.sound.wake(); this.tap(); stop(); set.keys = CS.plainKeys(); app.save(); paint(); say('All keys are back to how they were.'); });
      this.choice($('s-aimtap'), () => (set.aimTap ? 'tap' : 'hold'), (v) => { set.aimTap = v === 'tap'; app.save(); });
      for (const [what, on] of CS.PAD_HELP) { const d = make('dd', { textContent: on }); if (CS.PAD[on] !== undefined) d.dataset.pad = on; $('padlist').append(make('dt', { textContent: what }), d); }
      paint();
      this.padNote();
    }
    /* The names of keys that stand on the buttons in the game: those of the controller while you use one. */
    keycaps() { const { input } = this.app; if (input) document.querySelectorAll('[data-key]').forEach((k) => { k.textContent = input.label(k.dataset.key); }); }
    padNote() {
      const { input } = this.app, on = input.padId !== undefined;
      $('padnote').textContent = on ? 'Your controller is ready.' : 'Plug one in or pair it with Bluetooth, then press any button on it.';
      $('padlist').hidden = !on;
      document.querySelectorAll('[data-pad]').forEach((d) => { d.textContent = CS.padName(d.dataset.pad, input.padId); });
      this.keycaps();
    }
    /* With a controller in the menus: the stick or the arrows go from button to button, the bottom button presses, the right one goes back. */
    steer(hit, now, mx, my, ly, dt) {
      if (this.app.reel) { if ([CS.PAD.jump, CS.PAD.slide, CS.PAD.pause].some(hit)) this.app.reelSkip(); return; }
      const { app } = this, top = [$('asked'), ...document.querySelectorAll('#menu > .screen')].find((s) => !s.hidden && s.offsetParent !== null || (s.id === 'asked' && !s.hidden));
      if (!top) return;
      const dx = now[15] || mx > 0.55 ? 1 : now[14] || mx < -0.55 ? -1 : 0, dy = now[13] || my > 0.55 ? 1 : now[12] || my < -0.55 ? -1 : 0, way = Math.abs(mx) > Math.abs(my) || now[14] || now[15] ? [dx, 0] : [0, dy], go = way.join();
      if (Math.abs(ly) > 0.05) top.scrollTop += ly * 900 * dt;
      if (hit(CS.PAD.pause) && app.overlay === 'pause') { app.resume(); return; }
      if (hit(CS.PAD.slide)) { const b = top.querySelector('.back, #no, #overexit'); if (b) b.click(); else if (app.overlay === 'pause') app.resume(); return; }
      const all = [...top.querySelectorAll('button, a[href], input')].filter((e) => !e.disabled && e.getClientRects().length), at = all.includes(document.activeElement) ? document.activeElement : null;
      if (hit(CS.PAD.jump)) { if (at) { if (at.type === 'checkbox' || !/INPUT/.test(at.tagName)) at.click(); } else (top.querySelector('.main') || all[0] || top).focus(); return; }
      if (go === '0,0') { this.went = ''; return; }
      this.wentFor = go === this.went ? this.wentFor + dt : 0;
      if (go === this.went && this.wentFor < 0.38) return;
      if (go === this.went) this.wentFor -= 0.13;
      this.went = go;
      if (at && at.type === 'range' && way[0]) { at.value = +at.value + way[0] * +at.step; at.dispatchEvent(new Event('input')); return; }
      if (!at) { (top.querySelector('.main') || all[0] || top).focus(); return; }
      const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(at);
      let best = null, low = 1e9;
      for (const e of all) { if (e === at) continue; const [ex, ey] = mid(e), on = (ex - x) * way[0] + (ey - y) * way[1], off = Math.abs((ex - x) * way[1]) + Math.abs((ey - y) * way[0]); if (on > 4 && on + off * 2 < low) { low = on + off * 2; best = e; } }
      if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }

    /* Dragging the buttons to where your thumbs are. The game's own screen shows, with nothing happening in it. */
    placer() {
      const { app } = this, { set } = app, say = (t) => { $('placesay').textContent = t; }, way = () => (innerWidth > innerHeight ? 'wide' : 'tall');
      let held = null, chosen = '';
      const start = 'Drag a button to where you want it.', editing = () => this.at === 'placing';
      const mark = () => { for (const id of CS.SPOTS) $(id).classList.toggle('chosen', id === chosen); };
      const middle = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const put = (id, x, y, k) => { set.spots[way()][id] = [CS.clamp(x / innerWidth, 0, 1), CS.clamp(y / innerHeight, 0, 1), k]; app.input.place(); };
      const size = (id) => (set.spots[way()][id] || [0, 0, 1])[2];
      /* Two buttons on the same spot would leave you with one. */
      const clash = () => {
        const all = CS.SPOTS.filter((id) => id !== 'ammo').map((id) => ({ id, r: $(id).getBoundingClientRect() })).filter((q) => q.r.width);
        for (const a of all) for (const b of all) if (a.id < b.id) { const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 0 && h > 0 && w * h > 0.28 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) return `${CS.SPOT_NAMES[a.id]} and ${CS.SPOT_NAMES[b.id].toLowerCase()} are on top of each other.`; }
        return '';
      };
      /* The box with the text gets out of the way of the buttons. */
      const aside = () => {
        const box = $('placebar'), rects = CS.SPOTS.map((id) => $(id).getBoundingClientRect()).filter((r) => r.width);
        let best = 0.3, low = Infinity;
        for (const at of [0.3, 0.2, 0.42, 0.55, 0.12, 0.7, 0.88]) {
          box.style.top = at * 100 + '%';
          const b = box.getBoundingClientRect(), over = (b.top < 4 || b.bottom > innerHeight - 4 ? 1e5 : 0) + rects.reduce((n, r) => n + Math.max(0, Math.min(b.right, r.right) - Math.max(b.left, r.left)) * Math.max(0, Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top)), 0);
          if (over < low) { low = over; best = at; }
        }
        box.style.top = best * 100 + '%';
      };
      const which = (e) => { const t = e.target.closest && e.target.closest(CS.SPOTS.map((id) => '#' + id).join()); return t ? t.id : ''; };
      addEventListener('pointerdown', (e) => {
        if (!editing()) return;
        const id = which(e);
        if (!id) return;
        e.preventDefault(); e.stopPropagation();
        const [x, y] = middle($(id));
        held = { id, by: e.pointerId, dx: x - e.clientX, dy: y - e.clientY };
        chosen = id; mark(); say(CS.SPOT_NAMES[id]);
        document.body.classList.add('dragging');
      }, true);
      addEventListener('pointermove', (e) => { if (!held || !editing() || e.pointerId !== held.by) return; e.preventDefault(); e.stopPropagation(); put(held.id, e.clientX + held.dx, e.clientY + held.dy, size(held.id)); }, true);
      for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (!held || e.pointerId !== held.by) return; held = null; document.body.classList.remove('dragging'); app.save(); this.tap(); say(clash() || CS.SPOT_NAMES[chosen]); aside(); }, true);
      const grow = (by) => { if (!chosen) { say('Tap a button first, then change its size.'); return; } const [x, y] = middle($(chosen)); put(chosen, x, y, CS.clamp(Math.round((size(chosen) + by) * 10) / 10, 0.6, 1.7)); app.save(); say(clash() || CS.SPOT_NAMES[chosen]); };
      const click = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn(); });
      click('smaller', () => grow(-0.1));
      click('bigger', () => grow(0.1));
      click('placeback', () => { set.spots[way()] = {}; chosen = ''; mark(); app.input.place(); app.save(); say('Everything is back where it was.'); aside(); });
      addEventListener('resize', () => { if (editing()) setTimeout(() => { chosen = ''; mark(); aside(); }, 60); });
      this.placing = (on) => {
        document.body.classList.toggle('placing', on);
        for (const id of ['slots', 'kit', 'change']) $(id).hidden = false;
        if (!on && app.me) app.hands();
        if (!on) { chosen = ''; held = null; mark(); return; }
        $('hud').hidden = false;
        app.input.touchy(true);
        /* Before the first game these are still empty. */
        const pic = $('kit').querySelector('img'); if (!pic.src) pic.src = app.pics[set.loadout.utility];
        document.querySelectorAll('#slots [data-slot] img').forEach((g, i) => { if (!g.src && i < 3) g.src = app.pics[set.loadout[['primary', 'secondary', 'melee'][i]]]; });
        const n = $('ammo').firstElementChild; if (!n.textContent) n.textContent = '30';
        app.input.place();
        say(start);
        requestAnimationFrame(aside);
      };
    }
    tabs(box, list, get, put) {
      for (const [id, name] of list) { const b = make('button', { textContent: name }); b.dataset.v = id; b.setAttribute('role', 'radio'); box.append(b); }
      this.choice(box, get, (v) => { put(v); box.closest('.screen').scrollTop = 0; });
    }
    tap() { this.app.sound.play('tap', { vol: 0.5 }); }

    /* Where you play: one of our maps, or one that a super admin made. */
    choosePlace(v) {
      const { app } = this, { set } = app;
      app.made = CS.isMade(v) && CS.MAPS[v] ? v : '';
      if (!app.made && v !== 'camera') set.map = CS.PLACES.includes(v) ? v : 'arena';
      app.save();
      this.placeChips();
      app.showPlace();
    }
    /* After our own maps in every row: the made one you chose, and the way to more of them. */
    placeChips() {
      const { app } = this;
      for (const box of document.querySelectorAll('.places')) {
        if (box.redraw) box.redraw();
        box.querySelectorAll('.chip').forEach((b) => b.remove());
        if (!app.account.on) continue;
        if (app.made) { const b = make('button', { className: 'chip', textContent: CS.MAPS[app.made].name }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'true'); box.append(b); }
        const more = make('button', { className: 'chip', textContent: 'More maps' });
        more.addEventListener('click', () => { app.sound.wake(); this.tap(); this.open('maps'); });
        box.append(more);
      }
    }
    choice(box, get, put) {
      const all = [...box.querySelectorAll('[role=radio]')];
      box.redraw = () => all.forEach((b) => b.setAttribute('aria-checked', b.dataset.v === get()));
      all.forEach((b) => b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); put(b.dataset.v); box.redraw(); }));
      box.redraw();
    }

    /* ---------- moving between screens ---------- */
    show(id) {
      /* A banned account sees nothing else. */
      if (this.app.account.banned) { id = 'banned'; this.trail = []; $('banname').textContent = this.app.account.name; }
      if ((this.at === 'placing') !== (id === 'placing')) this.placing(id === 'placing');
      this.at = id;
      for (const s of document.querySelectorAll('#menu > .screen')) s.hidden = s.id !== id;
      if (id !== 'look' && id !== 'book' && this.app.mirror) this.lookAway();
      if (id !== 'clip') this.filmAway();
      if (id === 'watch') this.watchPage(); else this.app.gazeOff();
      if (id === 'look') this.lookPage();
      if (id === 'book') this.bookPage();
      if (id === 'arms') this.rack();
      if (id === 'awards') this.awards();
      if (id === 'road') this.roadPage();
      if (id === 'shop') this.shop();
      if (id === 'maps') { $('maplist').lastElementChild.hidden = !CS.device.can('camera'); $('maplist').redraw(); this.madeMaps(); }
      if (id === 'friends') { this.mateBox(); this.people(); this.app.pals.note(''); this.app.pals.draw(); this.app.pals.tick(true); }
      if (id === 'rescue') this.rescue();
      this.unwrap();
      if (this.app.renew) this.app.renew();
      if (id === 'maker') this.maker.open();
      if (['friends', 'teams', 'duel'].includes(id)) this.placeChips();
      if (id === 'lost') $('lostnote').textContent = '';
      if (id === 'duel') this.duelNote('');
      if (id === 'teams') this.teams();
      if (id === 'modes') this.battleOn();
      if (id === 'account') this.entry();
      if (id === 'leaders') this.boards();
      if (id === 'clan') this.clanLook();
      if (id === 'treat') this.treats();
      if (id === 'news') this.newsBoard();
      this.cardOff();
      if (id === 'settings') { this.staff.peek(); this.fileRow(); this.app.lookAppFile().catch(() => { /* offline */ }); }
      if (id === 'staff') this.staff.ask();
      if (id === 'admin') this.staff.admin();
      if (id === 'chief') this.staff.boss();
      if (id === 'numbers') this.staff.numbersPage();
      if (id === 'over') this.rank();
      if (id === 'home') this.home();
      this.dailyAsk();
      const s = $(id);
      if (s) s.scrollTop = 0;
    }
    open(id) { this.trail.push(this.at); this.show(id); }
    back() { if (this.at === 'seek') this.app.seeking = null; this.show(this.trail.pop() || (this.app.game && !this.app.idle ? 'pause' : 'home')); }

    home() {
      const { set, pics } = this.app, bag = $('kitbag');
      if (pics) this.app.markPics();
      bag.textContent = '';
      if (pics) for (const s of CS.SLOTS) bag.append(make('img', { src: pics[set.loadout[s.id]], alt: CS.WEAPONS[set.loadout[s.id]].name }));
      bag.append(make('span', { textContent: 'Change weapons' }));
      this.record();
      this.greet();
      this.newsBar();
      /* A gun waits for you: a dot on Missions, and a word about it once each time you open the game. */
      const waits = pics ? this.app.toClaim : [];
      this.picked = null;
      $('toawards').classList.toggle('ready', waits.length > 0);
      if (waits.length) this.job = 'unlock';
      if (waits.length && !this.told) { this.told = true; setTimeout(() => { if (this.at === 'home' && $('daily').hidden) this.toast(waits.length > 1 ? `${waits.length} guns to claim in Missions` : `Claim your ${CS.WEAPONS[waits[0]].name} in Missions`); }, 1600); }
      $('toshop').classList.toggle('ready', CS.giftNow(set.gift).ready);
      this.roadDot();
      const { spot } = this.app, go = $('mapnow');
      go.textContent = '';
      go.append(spot === 'camera' ? make('i', {}, icon(CAMERA)) : make('img', { src: CS.mapPic(spot), alt: '' }), make('b', { textContent: spot === 'camera' ? 'Your room' : CS.MAPS[spot].name }), make('span', { textContent: 'Change map' }));
      const { coins } = this.app, purse = cash(coins);
      /* A big fortune in short, so that it fits on the button: 125K, 1.25M. The shop has it in full. */
      if (coins >= 1e5) purse.lastChild.textContent = coins < 1e6 ? Math.floor(coins / 1e3) + 'K' : Math.floor(coins / 1e4) / 100 + 'M';
      $('purse').replaceChildren(purse);
      /* A dot for each mission of today. */
      const day = CS.dayFor(set.daily), done = CS.dailies(day.d).map((m, i) => day.p[i] >= m.n);
      $('daydots').replaceChildren(...done.map((d) => make('i', { className: d ? 'on' : '' })));
      $('daydots').setAttribute('aria-label', `${done.filter(Boolean).length} of 3 missions of today done`);
    }
    record() { const { best } = this.app.set, now = this.app.eventLine; $('record').classList.toggle('event', Boolean(now)); if (now) { $('record').textContent = now; return; } $('record').textContent = best.wave ? `Best run: wave ${best.wave}, ${best.score.toLocaleString('en')} points.` : CS.MAPS[this.app.place].line; }

    /* The card of one gun on the Missions page. */
    toGun(id) { this.job = 'unlock'; this.open('awards'); $('gun-' + id).scrollIntoView({ block: 'center' }); }

    rack() {
      const { set, pics } = this.app, box = $('rack'), bench = $('tobench');
      $('torange').onclick = () => { this.app.sound.wake(); this.tap(); this.app.practise(); };
      bench.onclick = () => { this.app.sound.wake(); this.tap(); this.kindOf = 'part'; this.bench = set.loadout.primary; this.asking = null; this.open('shop'); };
      $('tolook').onclick = () => { this.app.sound.wake(); this.tap(); this.toLook(); };
      const save = this.app.progress(), mine = CS.openGuns(save), waits = this.app.toClaim;
      this.app.markPics();
      this.jackets();
      box.textContent = '';
      for (const s of CS.SLOTS) {
        const row = make('div', { className: 'slot' });
        row.setAttribute('role', 'radiogroup');
        row.setAttribute('aria-label', s.name);
        for (const id of s.picks) {
          const wait = waits.includes(id);
          const w = CS.WEAPONS[id], b = make('button', {}, make('img', { src: pics[id], alt: '' }), make('b', { textContent: w.name.replace('ethrower', 'e\u00adthrower').replace('merang', 'mer\u00adang') }), make('span', { textContent: w.blurb }));
          if (w.shop && !mine.includes(id)) {
            const g = CS.good(id);
            b.className = 'locked';
            b.lastChild.replaceWith(cash(g.price));
            b.setAttribute('aria-label', `${w.name}, ${g.price} coins in the shop`);
            b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.toShop(g); });
            row.append(b);
            continue;
          }
          if (w.earn && !mine.includes(id)) {
            /* Not yours yet: it takes you to its missions instead. */
            const list = CS.progressOf(id, save);
            b.className = 'locked';
            b.prepend(icon(LOCK));
            b.lastChild.textContent = list.length > 1 ? `${list.filter((m) => m.done).length} of ${list.length} missions` : id === 'arx' ? '500,000 kills' : `${list[0].at} of ${list[0].n} awards`;
            b.setAttribute('aria-label', `${w.name}, locked. See its missions`);
            b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.toGun(id); });
            row.append(b);
            continue;
          }
          if (wait) {
            /* Finished, but still on the Missions page. */
            b.className = 'due'; b.lastChild.replaceWith(make('i', { textContent: 'Claim it' }));
            b.setAttribute('aria-label', `${w.name}, ready to claim in Missions`);
            b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.toGun(id); });
            row.append(b);
            continue;
          }
          b.setAttribute('role', 'radio');
          b.dataset.v = id;
          /* How well you know it: a dot for every level, and what is left until the next one. */
          const m = CS.masterOf(save, id);
          if (m) {
            const e = make('em', {}, ...CS.MASTERY.slice(1).map((_, i) => make('i', { className: i < m.level ? 'on' : '' })), m.next ? `${m.at.toLocaleString('en')} / ${m.next.toLocaleString('en')}` : m.name);
            e.style.setProperty('--mark', CS.markColour(m.level) || 'currentColor');
            e.setAttribute('aria-label', `${m.name ? m.name + '. ' : ''}${m.at} enemies${m.next ? `, ${m.next} for ${CS.MASTERY[m.level + 1]}` : ''}`);
            b.append(e);
          }
          row.append(b);
        }
        const part = make('div', {}, make('h3', { textContent: s.name }), row);
        if (s.picks.length > 2) part.style.gridColumn = '1 / -1';
        box.append(part);
        this.choice(row, () => set.loadout[s.id], (v) => { set.loadout[s.id] = v; this.app.save(); });
      }
    }
    jackets() {
      const { set } = this.app, own = CS.owned(set);
      for (const [kind, row] of [['paint', 'paints'], ['edge', 'edges'], ['charm', 'charms'], ['step', 'steps'], ['spray', 'sprays']]) {
        const all = $(row), mine = CS.GOODS.filter((g) => g.kind === kind && own.includes(g.id));
        all.textContent = '';
        all.parentNode.hidden = !mine.length;
        for (const [id, name] of [['', kind === 'spray' ? 'GG' : 'None'], ...mine.map((g) => [g.id, g.name])]) { const b = make('button', { textContent: name }); b.dataset.v = id; b.setAttribute('role', 'radio'); all.append(b); }
        this.choice(all, () => set[kind], (v) => { set[kind] = v; this.app.save(); this.app.dress(); });
      }
    }

    /* ---------- the shop ---------- */
    toShop(g) { this.kindOf = CS.shelfOf(g.kind); this.asking = null; this.open('shop'); const e = $('good-' + g.id); if (e) e.scrollIntoView({ block: 'center' }); }
    /* Pictures of paints and jackets are only made when somebody looks at them. */
    agePics() {
      const { app } = this, { pics } = app;
      /* Paint for blades is shown on the one you carry. */
      const blade = app.set.loadout.melee;
      if (pics.blade !== blade) { for (const id of Object.keys(CS.EDGES)) delete pics[id]; pics.blade = blade; }
      if (pics.coat !== app.set.look) { for (const h of CS.HAT_LIST) delete pics['h-' + h]; pics.coat = app.set.look; }
      if (pics.wearer !== app.set.look) { for (const h of CS.PACK_LIST) delete pics[h]; pics.wearer = app.set.look; }
      return blade;
    }
    picture(g) {
      const { app } = this, { pics } = app, blade = this.agePics();
      if (pics[g.id]) return pics[g.id];
      if (g.kind === 'emote') this.emotePics([g]);
      if (g.kind === 'win') this.winPics([g]);
      if (g.kind === 'paint') pics[g.id] = CS.takePictures(app.renderer, ['rifle'], g.id).rifle;
      if (g.kind === 'jacket') pics[g.id] = CS.takeLooks(app.renderer, [g.look])[g.look];
      if (g.kind === 'edge') pics[g.id] = CS.takePictures(app.renderer, [blade], '', {}, g.id)[blade];
      if (g.kind === 'charm') pics[g.id] = CS.takeCharms(app.renderer, [g.id])[g.id];
      if (g.kind === 'step') pics[g.id] = CS.takeSteps(app.renderer, [g.id])[g.id];
      if (g.kind === 'spray') pics[g.id] = CS.takeSprays([g.id])[g.id];
      if (g.kind === 'hat') pics[g.id] = CS.takeHats(app.renderer, [g.id], app.set.look)[g.id];
      if (g.kind === 'suit') pics[g.id] = CS.takeDress(app.renderer, [{ id: g.id, part: 'suit', look: g.look }])[g.id];
      if (g.kind === 'pack') pics[g.id] = CS.takeDress(app.renderer, [{ id: g.id, part: 'pack', look: app.set.look, pack: g.id }])[g.id];
      app.fit();
      return pics[g.id];
    }
    /* On a long page: only when you scroll to it. */
    pictureLater(g) {
      const pic = make('img', { alt: '' });
      if (this.app.pics[g.id] || !window.IntersectionObserver) { pic.src = this.picture(g); return pic; }
      this.later = this.later || new IntersectionObserver((all) => { for (const { target, isIntersecting } of all) if (isIntersecting) { this.later.unobserve(target); if (target.isConnected) target.src = this.picture(target.good); } }, { rootMargin: '120px' });
      pic.good = g; this.later.observe(pic);
      return pic;
    }
    shop() {
      const { app } = this, { set } = app, box = $('goods'), coins = app.coins;
      $('shoptabs').redraw();
      $('codeform').hidden = this.kindOf !== 'today' || !app.account.on;
      if (this.kindOf !== 'today') $('codenote').textContent = '';
      $('shopcoins').replaceChildren(cash(coins));
      $('shopnote').textContent = { gun: 'A gun you buy is yours in every game mode.', blade: 'A blade you buy is yours in every game mode.', gadget: 'Gadgets work in waves. Duels always use grenades.', gear: 'Gear is always on once you own it. It works in waves, never in duels.', paints: 'One paint covers every gun you carry, and one covers every blade.', charm: 'It hangs from every gun you carry and swings when you move. Your friends see it too.', step: 'You leave them behind wherever you walk, and everybody sees them.', spray: `${app.input && !app.input.isTouch ? `Press ${app.input.label('spray')} near a wall` : 'In a match, tap the smile and then Spray sticker'} to put yours on it. Everybody sees it until the match is over.`, clothes: 'Everybody you play with sees what you wear. Under Weapons, My look shows you from all sides.', win: 'It shows whenever you beat somebody, and your friends see it too. Tap a picture to watch it.', emote: `Tap a picture to see it move. ${app.input && !app.input.isTouch ? `Press ${app.input.label('emote')}` : 'Tap the smile'} while you play to show one.`, part: 'Choose a gun, then what goes on it. Extra damage counts in waves only, so duels and team battles stay fair.' }[this.kindOf];
      box.textContent = '';
      $('bench').hidden = this.kindOf !== 'part';
      if (this.kindOf === 'part') { this.parts(box, coins); return; }
      if (this.kindOf === 'today') { $('shopnote').textContent = this.today(box, cash); return; }
      if (this.kindOf === 'emote') { this.emotes(box); return; }
      /* Some paints and jackets are only for sale on some days. */
      this.agePics();
      for (const [kind, name] of CS.RACKS[this.kindOf] || [[this.kindOf]]) {
        const all = CS.GOODS.filter((q) => q.kind === kind && (CS.owned(set).includes(q.id) || CS.offerOf(q).open));
        if (name && all.length) box.append(make('li', { className: 'group' }, make('h3', { textContent: name })));
        box.append(...all.map((g) => this.card(g)));
      }
    }
    /* One thing in the shop. */
    card(g, day = CS.today()) {
      const { app } = this, { set } = app, coins = app.coins, { cut, price } = CS.offerOf(g, day), tier = CS.TIERS[g.tier], emote = g.kind === 'emote', worn = CS.WORN.includes(g.kind), film = emote || g.kind === 'win';
      const w = CS.WEAPONS[g.id], own = CS.owned(set).includes(g.id), on = w ? set.loadout[w.slot] === g.id : g.kind === 'paint' ? set.paint === g.id : g.look !== undefined ? set.look === g.look : worn ? set[g.kind] === g.id : true, short = price - coins;
      const go = make('button', { className: own ? '' : short > 0 ? 'short' : 'main' });
      if (own) { go.textContent = emote ? 'Yours' : g.kind === 'gear' ? 'Yours, always on' : on ? (g.kind === 'win' ? 'Switch off' : g.kind === 'paint' || worn ? 'Take off' : w ? 'You carry it' : 'Wearing it') : w || g.kind === 'win' ? 'Use it' : 'Put it on'; go.disabled = emote || g.kind === 'gear' || (on && g.kind !== 'paint' && !worn); }
      else if (this.asking === g.id) go.append(short > 0 ? `You need ${short.toLocaleString('en')} more` : 'Tap again to buy');
      else go.append('Buy', cash(price));
      if (!own) go.setAttribute('aria-label', `Buy ${CS.goodName(g)} for ${price} coins${cut ? `, instead of ${g.price}` : ''}`);
      go.addEventListener('click', () => {
        app.sound.wake(); this.tap();
        if (own) app.wear(g.id);
        else if (this.asking !== g.id) { this.asking = g.id; clearTimeout(this.askT); this.askT = setTimeout(() => { this.asking = null; if (this.at === 'shop') this.shop(); }, 4000); }
        else if (app.buy(g.id, price)) { this.asking = null; this.toast(`${CS.goodName(g)} is yours`); }
        this.shop();
        const again = $('good-' + g.id); if (again) again.lastElementChild.focus({ preventScroll: true });
      });
      const art = film ? this.emoteArt(g) : w || CS.shelfOf(g.kind) !== g.kind || g.kind === 'charm' || g.kind === 'step' || g.kind === 'spray' ? this.pictureLater(g) : make('i', {}, icon(GEAR[g.id]));
      const card = make('li', { id: 'good-' + g.id, className: (own ? 'own' : '') + (tier ? ' tiered' : '') }, art, make('b', { textContent: CS.goodName(g) }), make('span', { textContent: w ? w.blurb : tier ? `${g.season ? 'Only for these days' : tier.name + (emote ? ' emote' : '')}` : g.season ? 'Only for these days' : g.text || '' }, ...(cut && !own ? [make('s', { textContent: `Usually ${g.price.toLocaleString('en')}` })] : [])), go);
      if (w && !own) { const t = make('button', { className: 'try', textContent: 'Try it' }); t.setAttribute('aria-label', `Try the ${w.name} at the practice range`); t.addEventListener('click', () => { app.sound.wake(); this.tap(); app.practise(g.id); }); card.insertBefore(t, go); }
      if (!own && ['jacket', 'suit', 'hat', 'pack'].includes(g.kind)) { const t = make('button', { className: 'try', textContent: 'Try it on' }); t.setAttribute('aria-label', `Try on: ${CS.goodName(g)}`); t.addEventListener('click', () => { app.sound.wake(); this.tap(); this.toLook(g); }); card.insertBefore(t, go); }
      if (tier) card.style.setProperty('--tier', tier.color);
      if (cut && !own) card.prepend(make('strong', { textContent: `${CS.CUTS[cut]}% off` }));
      return card;
    }

    /* Upgrades: your guns in a row, the one you chose, and the four things that can go on it. */
    parts(box, coins) {
      const { app } = this, { set, pics } = app, mine = CS.openGuns(app.progress()), guns = CS.TUNED.filter((id) => !CS.locked(id) || mine.includes(id)), row = $('benchrow');
      if (!guns.includes(this.bench)) this.bench = set.loadout.primary;
      const gun = this.bench, on = CS.partsWith(set)[gun] || {}, off = set.off[gun] || [], w = CS.WEAPONS[gun];
      row.textContent = '';
      for (const id of guns) { const b = make('button', {}, make('img', { src: pics[id], alt: '' }), make('span', { textContent: CS.WEAPONS[id].name })); b.dataset.v = id; b.setAttribute('role', 'radio'); row.append(b); }
      this.choice(row, () => this.bench, (v) => { this.bench = v; this.asking = null; this.shop(); });
      const now = row.querySelector('[aria-checked=true]'); if (now) row.scrollLeft = now.offsetLeft - row.clientWidth / 2 + now.clientWidth / 2;
      $('benchpic').src = CS.takePictures(app.renderer, [gun], set.paint, app.parts)[gun]; app.fit();
      $('benchname').textContent = w.name;
      const was = CS.WEAPONS[gun], q = CS.tuned(gun, app.parts[gun]);
      $('benchfacts').replaceChildren(...[['Damage', was.dmg, q.dmg], ['Bullets', was.mag, q.mag], ['Zoom', was.zoom, q.zoom]].filter(([, a]) => a > 0).map(([k, a, b]) => { const f = this.fact(k, (k === 'Zoom' ? '\u00d7' : '') + Math.round(b * 10) / 10); if (b > a) f.className = 'up'; return f; }));
      for (const part of CS.PARTS) {
        const fits = CS.takes(gun, part.id), level = on[part.id] || 0, step = CS.nextPart(set, gun, part.id), key = gun + part.id, go = make('button', { className: 'main' }), dots = make('em');
        if (fits) part.price.forEach((p, i) => dots.append(make('i', { className: i < level ? 'on' : '' })));
        dots.setAttribute('aria-label', `${level} of ${part.price.length}`);
        if (!fits) { go.textContent = 'Does not fit this gun'; go.disabled = true; go.className = ''; }
        else if (!step) { go.textContent = 'All of it is on'; go.disabled = true; go.className = ''; }
        else if (this.asking === key) go.append(step.price > coins ? `You need ${(step.price - coins).toLocaleString('en')} more` : 'Tap again to buy');
        else go.append(level ? 'Next step' : 'Buy', cash(step.price));
        if (step && step.price > coins) go.className = 'short';
        if (step) go.setAttribute('aria-label', `Buy ${part.name} for the ${w.name}, ${step.price} coins`);
        go.addEventListener('click', () => {
          app.sound.wake(); this.tap();
          if (this.asking !== key) { this.asking = key; clearTimeout(this.askT); this.askT = setTimeout(() => { this.asking = null; if (this.at === 'shop') this.shop(); }, 4000); }
          else if (app.mount(gun, part.id)) { this.asking = null; this.toast(`${part.name} is on your ${w.name}`); }
          this.shop();
          const again = $('part-' + part.id); if (again) again.querySelector('button').focus({ preventScroll: true });
        });
        const card = make('li', { id: 'part-' + part.id, className: level && !step ? 'own' : '' }, make('i', {}, icon(PART[part.id])), make('b', { textContent: part.name }, dots), make('span', { textContent: !fits ? '' : step ? step.text : part.text[level - 1] }), go);
        /* What you can see on the gun can come off again. */
        if (level && ['scope', 'quiet'].includes(part.id)) {
          const flip = make('button', { textContent: off.includes(part.id) ? 'Put it on' : 'Take it off' });
          flip.addEventListener('click', () => { this.tap(); app.flip(gun, part.id); this.shop(); });
          go.replaceWith(flip);
        }
        box.append(card);
      }
    }

    awards() {
      const { set, got, pics } = this.app, guns = $('guns'), ul = $('awardlist'), dl = $('stats'), box = $('jobs'), save = this.app.progress(), { job } = this;
      $('jobtabs').redraw();
      guns.textContent = ul.textContent = dl.textContent = box.textContent = '';
      $('jobcount').textContent = `${CS.missionsDone(save)} of ${CS.MISSION_COUNT} missions done`;
      $('jobcoins').replaceChildren(cash(this.app.coins));
      $('tobook').textContent = `Monster book: ${CS.pagesIn(save)} of ${CS.PAGES.length}`;
      guns.hidden = job !== 'unlock'; box.hidden = job === 'unlock' || job === 'awards'; box.classList.toggle('today', job === 'today'); ul.hidden = dl.hidden = job !== 'awards';
      const left = this.dayLeft();
      $('jobnote').textContent = job === 'today' ? `Three new missions every day, and ${CS.DAY_BONUS} more coins if you finish all three. The next ones come in ${left}.` : job === 'unlock' ? 'Finish all the missions of a gun and it is yours to keep, in every game mode.' : job === 'secret' ? 'Every map hides a small golden camera. Shoot it when you play waves, and a secret door opens in the ground. Here is where to look.' : job === 'awards' ? `${CS.awardsIn(got)} of ${CS.AWARDS.length} awards. Each one gives you 100 coins.` : 'Each one pays coins the moment you finish it.';
      const waits = this.app.toClaim, just = this.picked || (this.picked = new Set()), turn = (id) => (waits.includes(id) || just.has(id) ? 0 : CS.progressOf(id, save).every((m) => m.done) ? 2 : 1);
      /* What you can claim comes first, what you have comes last. One you just claimed stays where it is. */
      if (job === 'unlock') for (const id of [...CS.EARNED].sort((a, b) => turn(a) - turn(b))) {
        const w = CS.WEAPONS[id], list = CS.progressOf(id, save), left = list.filter((m) => !m.done).length, jobs = make('ul'), gift = left && save.given.includes(id);
        for (const m of list) {
          const bar = make('i');
          bar.style.transform = `scaleX(${Math.min(1, m.at / m.n)})`;
          jobs.append(make('li', { className: m.done ? 'done' : '' }, make('span', { textContent: m.text }), make('b', { textContent: m.done ? 'Done' : m.n > 1 ? `${m.at.toLocaleString('en')} / ${m.n.toLocaleString('en')}` : 'Not yet' }), make('div', {}, bar)));
        }
        const wait = waits.includes(id), worn = set.loadout[w.slot] === id, card = make('li', { id: 'gun-' + id, className: (left ? '' : 'got') + (wait ? ' due' : '') }, make('img', { src: pics[id], alt: '' }), make('div', {}, make('h3', { textContent: w.name }), make('span', { textContent: gift ? 'A gift, yours already. The missions still pay coins.' : left ? w.blurb : wait ? 'All missions done. It is yours!' : worn ? 'Yours. You carry it now.' : 'Yours. ' + w.blurb })), jobs);
        if (wait || (!left && !worn)) {
          const b = make('button', { type: 'button', textContent: wait ? 'Claim' : 'Use it', className: wait ? 'claim' : 'use' });
          b.setAttribute('aria-label', `${b.textContent}: ${w.name}`);
          b.addEventListener('click', () => {
            this.app.sound.wake();
            if (wait) { just.add(id); this.app.claim(id); this.toast(`${w.name} is yours`); } else { this.tap(); this.app.wear(id); this.toast(`You carry it now: ${w.name}`); }
            this.awards();
            const now = $('gun-' + id), next = now.querySelector('button');
            if (wait) { now.classList.add('fresh'); now.scrollIntoView({ block: 'nearest' }); }
            if (next) next.focus({ preventScroll: true });
          });
          jobs.before(b);
        }
        guns.append(card);
      }
      if (job === 'today') {
        const day = CS.dayFor(set.daily);
        CS.dailies(day.d).forEach((m, i) => {
          const at = Math.min(day.p[i], m.n), bar = make('i');
          bar.style.transform = `scaleX(${at / m.n})`;
          box.append(make('li', { className: at >= m.n ? 'got' : '' }, make('b', { textContent: m.text }), at >= m.n ? make('strong', { textContent: 'Done' }) : cash(m.coins), make('div', {}, bar), make('small', { textContent: `${at.toLocaleString('en')} / ${m.n.toLocaleString('en')}` })));
        });
        box.append(make('li', { className: 'head' }, make('b', { textContent: 'With a friend' }), make('span', { textContent: `What you both do counts together, and you both get the coins. ${CS.MATE_BONUS} more for all three.` })), ...this.mateRows());
        return;
      }
      /* One line for each kind of thing: the next goal, what it pays, and how many there are. */
      if (!box.hidden) for (const r of CS.rowsOf(save).filter((q) => q.group === job)) {
        const all = r.done === r.ns.length, bar = make('i'), dots = make('em');
        bar.style.transform = `scaleX(${all ? 1 : Math.min(1, r.at / r.next)})`;
        r.ns.forEach((n, i) => dots.append(make('i', { className: i < r.done ? 'on' : '' })));
        dots.setAttribute('aria-label', `${r.done} of ${r.ns.length} done`);
        const shut = CS.WEAPONS[r.k] && CS.locked(r.k) && !CS.openGuns(save).includes(r.k);
        box.append(make('li', { className: all ? 'got' : '' }, make('b', { textContent: r.name + (shut ? ' (not yours yet)' : '') }), dots, make('span', { textContent: all ? 'All done' : r.say(r.next) }), all ? make('strong', { textContent: '' }) : cash(r.coins[r.done]), make('div', {}, bar), make('small', { textContent: all ? r.at.toLocaleString('en') : `${r.at.toLocaleString('en')} / ${r.next.toLocaleString('en')}` })));
      }
      if (job !== 'awards') return;
      for (const [name, how] of CS.AWARDS) ul.append(make('li', { className: got.includes(name) ? 'got' : '' }, icon(ICON.medal), make('b', { textContent: name }), make('span', { textContent: how })));
      for (const [k, v] of [['Best wave', set.best.wave], ['Best score', set.best.score], ['Kills', set.total.kills], ['Duels won', set.total.duels]]) dl.append(this.fact(k, v));
    }
    /* How long until midnight. */
    dayLeft() { const now = new Date(), min = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000)), h = Math.floor(min / 60); return h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${min} ${min === 1 ? 'minute' : 'minutes'}`; }
    /* ---------- accounts and the leaderboard ---------- */
    me() {
      const { account: a } = this.app;
      $('me').querySelector('span').textContent = a.name || 'Log in or sign up';
      $('me').setAttribute('aria-label', a.name ? 'Account: ' + a.name : 'Create an account or log in');
      if (this.at === 'account') this.entry();
      if (this.at === 'over') this.rank();
    }
    entry() {
      const { account: a, set, got } = this.app, fresh = this.kind === 'new', dl = $('mystats');
      $('mine').hidden = !a.key;
      $('entry').hidden = Boolean(a.key);
      $('entrynote').textContent = '';
      $('entrykind').redraw();
      $('entrygo').textContent = fresh ? 'Create account' : 'Log in';
      $('pass').autocomplete = fresh ? 'new-password' : 'current-password';
      $('forgot').hidden = fresh;
      $('entryhelp').textContent = fresh ? 'No email needed. Do not use a password you use somewhere else. You get a rescue code afterwards, in case you forget it.' : 'You can log in on as many phones and computers as you like.';
      const typed = store.get('nm', '').trim();
      if (fresh && !$('user').value && !CS.nameFault(typed)) $('user').value = typed;
      $('myname').textContent = a.name;
      dl.textContent = '';
      for (const [k, v] of [['Best score', set.best.score], ['Best wave', set.best.wave], ['Awards', CS.awardsIn(got)]]) dl.append(this.fact(k, v));
    }
    async leaders() {
      const { account: a, set } = this.app, ol = $('board'), note = $('boardnote'), go = (this.asks = (this.asks || 0) + 1);
      $('boardjoin').hidden = Boolean(a.key) || this.board !== 'players';
      if (!ol.children.length) note.textContent = 'Loading';
      try {
        if (a.key) await a.sync();
        const rows = await a.board();
        if (go !== this.asks) return;
        ol.textContent = '';
        rows.forEach((r, i) => ol.append(this.rowOf([make('i', { textContent: i + 1 }), make('b', {}, r.name, ...(r.ok ? [make('em', { textContent: '\u2713', title: 'Timed by the game' })] : [])), make('span', { textContent: 'Wave ' + r.wave }), make('strong', { textContent: r.score.toLocaleString('en') })], r.name, () => this.playerCard(r.key, r.name), r.me)));
        const on = rows.some((r) => r.me), last = rows[rows.length - 1];
        note.textContent = !rows.length ? 'Nobody is on it yet. Be the first.' : on || !a.key ? 'Best score of each player.' + (rows.some((r) => r.ok) ? ' \u2713 means the game timed that run itself.' : '') : set.best.score && last ? `Your best is ${set.best.score.toLocaleString('en')}. Beat ${last.score.toLocaleString('en')} to get on it.` : 'Finish a run to get on it.';
      } catch (e) { console.warn(e); if (go === this.asks) { ol.textContent = ''; note.textContent = e.status === 401 || e.status === 403 ? 'The leaderboard is not switched on yet.' : 'Could not load the leaderboard. Check your internet and try again.'; } }
    }
    /* Under your score: where it puts you, or how to get it on the board. */
    async rank() {
      const { account: a, opt, ended } = this.app, run = Boolean(ended && opt && opt.mode === 'survival');
      $('savescore').hidden = !(run && a.on && !a.key);
      $('rank').textContent = '';
      if (ended && opt && opt.cup) { const q = this.app.cupLine; $('rank').textContent = q && q.id === opt.cup ? q.text : ''; return; }
      if (!run || !a.uid) return;
      const go = (this.ranks = (this.ranks || 0) + 1);
      try { await a.sync(); const rows = await a.board(), i = rows.findIndex((r) => r.me); if (go === this.ranks && i >= 0) $('rank').textContent = `Your best score is number ${i + 1} on the leaderboard.`; } catch (e) { /* offline: it is sent later */ }
    }
    fact(k, v) { return make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: typeof v === 'number' ? v.toLocaleString('en') : v })); }

    /* ---------- between waves ---------- */
    perks(list, then) {
      const box = $('perklist');
      box.textContent = '';
      for (const p of list) { const b = make('button', {}, icon(ICON[p.id]), make('div', {}, make('b', { textContent: p.name }), make('span', { textContent: p.text }))); b.addEventListener('click', () => { this.tap(); then(p.id); }); box.append(b); }
      this.show('perks');
      this.perkAt = performance.now();
    }

    result({ head, line, facts, canShare, again, sides, lists }) {
      $('overhead').textContent = head;
      $('overline').textContent = line;
      $('again').textContent = again || 'Play again';
      $('brag').hidden = !canShare;
      $('rewatch').hidden = !this.app.clip;
      $('filmgo').hidden = !this.app.canFilm;
      $('toover').hidden = !this.app.canPhoto;
      const dl = $('result');
      dl.textContent = '';
      const stars = this.app.run ? CS.starsOf(this.app.set) - this.app.run.stars : 0;
      for (const [k, v] of [...facts, ...(stars > 0 ? [['Stars', '+' + stars.toLocaleString('en')]] : [])]) dl.append(this.fact(k, v));
      const box = $('sides');
      if (sides) lists = sides.map((list, k) => ({ name: k ? 'The others' : 'Your team', kind: k ? 'red' : 'blue', list: list.sort((a, b) => b.kills - a.kills) }));
      box.hidden = !lists;
      box.textContent = '';
      box.classList.toggle('one', Boolean(lists && lists.length === 1));
      if (lists) lists.forEach(({ name, kind, list }) => box.append(make('div', { className: kind }, make('b', { textContent: name }), ...list.map((q) => make('p', { className: q.me ? 'me' : '' }, this.nameTag(q), make('i', { textContent: q.kills }))))));
      this.next();
      this.show('over');
    }

    /* Under the score: the gun you just unlocked, or the one you are closest to. */
    next() {
      const { app } = this, b = $('next'), save = app.progress(), news = app.unlocked || [], fresh = news[news.length - 1];
      const far = (list) => list.reduce((k, m) => k + Math.min(1, m.at / m.n), 0) / list.length;
      const all = CS.EARNED.map((id) => ({ id, list: CS.progressOf(id, save) })).filter((g) => g.list.some((m) => !m.done)).sort((x, y) => far(y.list) - far(x.list)), id = fresh || (all[0] && all[0].id);
      b.hidden = false;
      if (!fresh && this.roadNext(b)) return;
      b.hidden = !id;
      if (!id) return;
      const w = CS.WEAPONS[id], todo = fresh ? null : all[0].list.filter((m) => !m.done).sort((x, y) => y.at / y.n - x.at / x.n)[0];
      b.textContent = '';
      b.append(make('img', { src: app.pics[id], alt: '' }), make('b', { textContent: fresh ? 'You unlocked: ' + news.map((n) => CS.WEAPONS[n].name).join(', ') : 'Next gun: ' + w.name }), make('span', { textContent: fresh ? 'Tap here to claim it.' : `${todo.text}${todo.n > 1 ? `, ${todo.at.toLocaleString('en')} so far` : ''}.` }));
      b.dataset.go = 'awards';
      this.job = 'unlock';
    }

    /* ---------- team battles ---------- */
    /* Eight players only where there is room for them. */
    teamSize() { const { set } = this.app; return Math.min(set.size, Math.max(...CS.TEAM.sizesOf(set.team))); }
    teams() {
      const { app } = this, { set, net } = app, goal = CS.TEAM.goal[set.team][this.teamSize()], late = CS.TEAM.late(set.team), b = this.battleOn();
      $('teamname').textContent = CS.TEAM.names[set.team];
      const alone = CS.TEAM.party(set.team);
      for (const q of $('teamsize').children) q.hidden = !CS.TEAM.sizesOf(set.team).includes(+q.dataset.v);
      $('teamsize').redraw();
      for (const q of $('teamsize').children) q.textContent = alone ? `${q.dataset.v * 2} players` : `${q.dataset.v} against ${q.dataset.v}`;
      $('teamnote').textContent = { fight: `Whenever somebody goes down, the other team gets a point. The first team to ${goal} wins.`, flag: `Take the red flag and bring it to your blue one. The first team to do that ${goal} times wins.`, guns: `Everybody for themselves, and everybody starts with the same gun. Each time you beat somebody you get the next one. The first to finish all ${goal} guns wins.`, infect: 'One of you turns into a zombie. Whoever gets caught is a zombie too. Stay a person until the time is up, or be the last one left.', last: 'Everybody for themselves, and everybody has only one life. The safe zone gets smaller and smaller, and outside of it you lose health. Whoever is left at the end wins.', hide: 'Hiders look like a crate, a barrel or a bin. They get 20 seconds to hide, then the seekers come. Whoever is found helps to search. Stay hidden until the time is up. Seekers, look twice: shooting at a real crate costs you health.', lava: 'Lava floods the ground again and again, and each time it comes higher. When you hear the siren, run to a tower and climb. You only have a bat: it does not hurt much, but it knocks people off. One life each, and the last one left wins.', mix: `Five rounds, and every round has another rule: low gravity, only blades, tiny players, big heads and more. You never know what comes next. Every takedown is a point, and the most points win.`, giant: 'One of you becomes huge, with a club and rocks. When the giant lands after a jump, a ring runs over the ground: jump over it. The others have three lives each and have to beat the giant before the time is up.', paint: 'Two teams with paint guns. Everything you shoot turns blue. On your own colour you run faster, and on theirs you are slow. When the time is up, the team with more of the floor wins.', snow: `No guns, only snowballs. One hit, and you are a snowman until you thaw. A friend can touch you to free you at once. The first team to ${goal} hits wins.`, own: '', bomb: 'Everybody for themselves, and nobody has a gun. One of you gets a ticking bomb: run into somebody, or hit them, and it is theirs. Nobody knows when it goes off. Whoever holds it then is out, and the last one left wins.', king: `Each team has a king with a crown, 150 health and no gun, only a golden stick. Get their king ${goal} times to win. Stay close to your own king and you both get better. When a king goes down, the next one of that team wears the crown.` }[set.team];
      $('battlenote').textContent = `${alone ? '' : 'Your team is always blue. '}${net.ready ? late ? 'Friends in your room have ten seconds to join before it starts. Bots take the empty places.' : 'Friends in your room can join at any time. Bots take the empty places.' : `Bots take all the other places. To play with people, open Friends${late ? '' : ' or choose Quick match'}.`} ${set.team === 'last' ? 'Everyone has 100 health and grenades, so it is fair.' : set.team === 'giant' ? 'The more of you there are, the stronger the giant is.' : set.team === 'paint' || set.team === 'snow' ? 'Everyone has the same things, so it is fair.' : set.team === 'own' ? 'Everyone has the same rules, so it is fair.' : set.team === 'bomb' ? 'Nobody can buy anything that helps here, so it is fair.' : alone ? 'Everyone has the same weapons, so it is fair.' : 'Everyone has 100 health and grenades, so it is fair.'}`;
      $('battle').textContent = b ? 'Start another battle' : 'Start battle';
      $('battle').classList.toggle('main', !b);
    }
    /* Somebody in your room has opened a battle: it stands at the top, whether you look at the game modes or at one of them. */
    battleOn() {
      const { net } = this.app, b = net.ready ? net.battle() : null, box = $('battleon');
      if (this.at === 'modes' || this.at === 'teams') { const head = $(this.at).firstElementChild; if (head.nextElementSibling !== box) head.after(box); }
      box.hidden = !b;
      if (!b) return b;
      const mine = this.hostSide(), free = (k) => b.seats.slice(k * b.size, (k + 1) * b.size).filter((n) => !n).length;
      const solo = CS.TEAM.party(b.kind);
      $('battleline').textContent = solo ? `${b.host.name} is playing ${CS.TEAM.names[b.kind]} ${CS.MAPS[b.world].where}. ${b.full ? 'Every place is taken.' : 'You can join in.'}` : `${b.host.name} is in a battle ${CS.MAPS[b.world].where}: ${CS.TEAM.names[b.kind]}, ${b.points[mine]} to ${b.points[1 - mine]}.`;
      if (b.kind === 'own') $('battleline').textContent += ` The rules: ${CS.ownWords(b.own).join(', ')}.`;
      $('joinrival').hidden = solo;
      if (solo) { $('joinfriend').textContent = b.full ? 'Join (full)' : `Join ${b.host.name}`; $('joinfriend').disabled = b.full; return b; }
      for (const [id, k, text] of [['joinfriend', mine, `Join ${b.host.name}'s team`], ['joinrival', 1 - mine, `Play against ${b.host.name}`]]) { $(id).textContent = free(k) ? text : text + ' (full)'; $(id).disabled = !free(k); }
      return b;
    }
    /* Which side the one who opened the battle is on. */
    hostSide() { const b = this.app.net.battle(); return b && +b.host.raw.y >= b.size ? 1 : 0; }

    /* ---------- friends ---------- */
    people() {
      if (this.at === 'teams') this.teams();
      if (this.at === 'modes') this.battleOn();
      const { net } = this.app, box = $('people'), link = net.link;
      const linked = Boolean(link);
      $('nolink').hidden = linked;
      $('lobby').hidden = !linked;
      if (!linked) return;
      const inRoom = !link.codes || Boolean(link.code);
      $('coderow').hidden = !link.codes;
      $('hascode').hidden = !link.code;
      $('nocode').hidden = Boolean(link.code);
      $('code').textContent = link.code || '';
      $('invites').hidden = $('together').hidden = $('tobattle').hidden = $('where').hidden = !inRoom;
      $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(this.app.invite());
      box.textContent = '';
      if (!inRoom) return;
      const host = net.host('coop');
      $('together').textContent = host ? CS.QUESTS[host.raw.play] ? `Join ${host.name}: ${CS.MODES.find((m) => m.id === host.raw.play).name}` : `Join ${host.name} ${CS.MAPS[CS.placeOf(host.raw.o)].where}, ${host.raw.play === 'rush' ? 'boss' : 'wave'} ${(host.raw.w || [1])[0] || 1}` : 'Play waves together';
      $('where').hidden = Boolean(host);
      const fight = net.battle();
      $('tobattle').textContent = fight ? (CS.TEAM.party(fight.kind) ? `Join ${fight.host.name}: ${CS.TEAM.names[fight.kind]}` : `Join ${fight.host.name}'s team battle`) : 'Game modes';
      for (const p of net.people.values()) {
        const who = p.signed ? this.nameTag(p) : make('b', { textContent: p.name });
        const what = p.raw.s === 'coop' ? (p.raw.play === 'rush' ? 'in a boss rush' : p.raw.play === 'base' ? 'building a base' : { tower: 'in the endless tower', heist: 'robbing a safe', bus: 'saving the bus', diner: 'running a restaurant' }[p.raw.play] || 'fighting waves') : p.raw.s === 'duel' ? 'in a duel' : p.raw.s === 'team' ? 'in a battle' : p.raw.s === 'solo' || p.raw.s === 'show' ? 'playing alone' : p.raw.s === 'watch' ? 'watching' : 'ready', li = make('li', {}, who, make('span', { textContent: what }));
        if (!['duel', 'team'].includes(p.raw.s)) { const b = make('button', { textContent: 'Duel' }); b.addEventListener('click', () => { this.tap(); net.challenge(p.id); this.roomNote(`Challenge sent to ${p.name}. Waiting for an answer.`); }); li.append(b); }
        if (net.seenGame(p)) { const b = make('button', { textContent: 'Watch', className: 'main' }); b.setAttribute('aria-label', `Watch ${p.name} play`); b.addEventListener('click', () => { this.tap(); this.app.gazeOn(p.id); }); li.append(b); }
        box.append(li);
      }
      if (!net.people.size) box.append(make('li', {}, make('span', { textContent: link.codes ? 'Nobody else is in this room yet. Send the invite.' : 'Nobody else has this page open right now. Send them the link.' })));
    }
    roomNote(text) { $('roomnote').textContent = text; }
    duelNote(text) { $('duelnote').textContent = text; this.roomNote(text); }
    asked(a) {
      $('asked').hidden = !a;
      if (!a) return;
      $('askedline').textContent = `${a.name} challenges you to a duel ${CS.MAPS[a.world].where}`;
      this.app.sound.play('award', { vol: 0.5 });
      if (this.app.set.buzz) CS.device.buzz([40, 60, 40]);
      if (this.app.input.locked) this.app.pause();
    }

    toast(text, long = 2600) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), long); }
  };
})();
