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
      click('resume', () => app.resume());
      click('restart', () => app.again());
      click('exit', () => app.exit());
      click('again', () => app.again());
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
        pass.value = ''; $('showpass').checked = false; pass.type = 'password';
        store.set('cs2had', '1');
        this.toast(fresh ? `Welcome, ${acc.name}. The name is yours.` : `Welcome back, ${acc.name}`);
        if (this.at === 'account') this.back();
      });
      click('logout', async () => { const bad = await acc.leave(); if (bad) this.toast(bad); else { this.kind = 'old'; $('user').value = ''; this.toast('Logged out'); this.entry(); } });

      /* Your name. */
      const name = $('name');
      name.value = store.get('nm', '');
      name.addEventListener('input', () => { store.set('nm', name.value); app.net.last = ''; });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

      /* Choices with one answer. */
      for (const box of document.querySelectorAll('.places')) box.prepend(...CS.PLACES.map((id) => { const b = make('button', { textContent: CS.MAPS[id].name }); b.dataset.v = id; b.setAttribute('role', 'radio'); return b; }));
      const pickPlace = (v) => { if (v !== 'camera') set.map = v; app.save(); document.querySelectorAll('.places').forEach((q) => q.redraw()); this.record(); app.showPlace(); };
      this.choice($('worlds'), () => app.spot, (v) => { set.world = v; pickPlace(v); });
      for (const box of document.querySelectorAll('.places:not(#worlds)')) this.choice(box, () => app.place, (v) => { if (set.world !== 'camera') set.world = v; pickPlace(v); });
      for (const box of document.querySelectorAll('.levels')) { CS.LEVELS.forEach((l, i) => { const b = make('button', { textContent: l.name }); b.dataset.v = i; b.setAttribute('role', 'radio'); box.append(b); }); this.choice(box, () => String(set.level), (v) => { set.level = +v; app.save(); document.querySelectorAll('.levels').forEach((q) => q.redraw()); if (app.game && app.solo) app.game.level = +v; }); }
      this.choice($('s-quality'), () => set.quality, (v) => { set.quality = v; app.save(); app.requality(); });
      const slide = (id, key, then) => { const e = $(id); e.value = set[key]; e.addEventListener('input', () => { set[key] = +e.value; app.save(); if (then) then(); }); };
      slide('s-sens', 'sens');
      slide('s-sound', 'sound', () => { app.sound.volume = set.sound; app.sound.apply(); });
      const tick = (id, key, then) => { const e = $(id); e.checked = set[key]; e.addEventListener('change', () => { set[key] = e.checked; app.save(); if (then) then(e.checked); }); };
      tick('s-gyro', 'gyro', (on) => { if (on) app.askMotion(); });
      tick('s-help', 'help');
      tick('s-hold', 'hold');
      tick('s-steps', 'steps', (on) => { if (on) app.askMotion(); });
      tick('s-buzz', 'buzz', (on) => { if (on) CS.device.buzz(30); });
      tick('s-lefty', 'lefty', () => app.dress());
      this.jackets();
      this.me();
    }
    tap() { this.app.sound.play('tap', { vol: 0.5 }); }

    choice(box, get, put) {
      const all = [...box.querySelectorAll('[role=radio]')];
      box.redraw = () => all.forEach((b) => b.setAttribute('aria-checked', b.dataset.v === get()));
      all.forEach((b) => b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); put(b.dataset.v); box.redraw(); }));
      box.redraw();
    }

    /* ---------- moving between screens ---------- */
    show(id) {
      this.at = id;
      for (const s of document.querySelectorAll('#menu > .screen')) s.hidden = s.id !== id;
      if (id === 'arms') this.rack();
      if (id === 'awards') this.awards();
      if (id === 'friends') this.people();
      if (id === 'duel') this.duelNote('');
      if (id === 'account') this.entry();
      if (id === 'leaders') this.leaders();
      if (id === 'over') this.rank();
      if (id === 'home') this.home();
      const s = $(id);
      if (s) s.scrollTop = 0;
    }
    open(id) { this.trail.push(this.at); this.show(id); }
    back() { this.show(this.trail.pop() || (this.app.game && !this.app.idle ? 'pause' : 'home')); }

    home() {
      const { set, pics } = this.app, bag = $('kitbag');
      bag.textContent = '';
      if (pics) for (const s of CS.SLOTS) bag.append(make('img', { src: pics[set.loadout[s.id]], alt: CS.WEAPONS[set.loadout[s.id]].name }));
      bag.append(make('span', { textContent: 'Change weapons' }));
      this.record();
      $('worlds').lastElementChild.hidden = !CS.device.can('camera');
      $('worlds').redraw();
    }
    record() { const { best } = this.app.set; $('record').textContent = best.wave ? `Best run: wave ${best.wave}, ${best.score.toLocaleString('en')} points.` : CS.MAPS[this.app.place].line; }

    rack() {
      const { set, pics } = this.app, box = $('rack'), save = this.app.progress(), mine = CS.earnedGuns(save);
      box.textContent = '';
      for (const s of CS.SLOTS) {
        const row = make('div', { className: 'slot' });
        row.setAttribute('role', 'radiogroup');
        row.setAttribute('aria-label', s.name);
        for (const id of s.picks) {
          const w = CS.WEAPONS[id], b = make('button', {}, make('img', { src: pics[id], alt: '' }), make('b', { textContent: w.name }), make('span', { textContent: w.blurb }));
          if (w.earn && !mine.includes(id)) {
            /* Not yours yet: it takes you to its missions instead. */
            const list = CS.progressOf(id, save);
            b.className = 'locked';
            b.prepend(icon(LOCK));
            b.lastChild.textContent = list.length > 1 ? `${list.filter((m) => m.done).length} of ${list.length} missions` : `${list[0].at} of ${list[0].n} awards`;
            b.setAttribute('aria-label', `${w.name}, locked. See its missions`);
            b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.open('awards'); $('gun-' + id).scrollIntoView({ block: 'center' }); });
            row.append(b);
            continue;
          }
          b.setAttribute('role', 'radio');
          b.dataset.v = id;
          row.append(b);
        }
        const part = make('div', {}, make('h3', { textContent: s.name }), row);
        if (s.picks.length > 2) part.style.gridColumn = '1 / -1';
        box.append(part);
        this.choice(row, () => set.loadout[s.id], (v) => { set.loadout[s.id] = v; this.app.save(); });
      }
    }
    jackets() {
      const box = $('jackets'), { set } = this.app;
      CS.JACKETS.forEach((c, i) => { const b = make('button'); b.style.background = c; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Colour ' + (i + 1)); b.dataset.v = i; box.append(b); });
      this.choice(box, () => String(set.look), (v) => { set.look = +v; this.app.save(); this.app.dress(); });
    }

    awards() {
      const { set, got, pics } = this.app, guns = $('guns'), ul = $('awardlist'), dl = $('stats'), save = this.app.progress();
      guns.textContent = ul.textContent = dl.textContent = '';
      for (const id of CS.EARNED) {
        const w = CS.WEAPONS[id], list = CS.progressOf(id, save), left = list.filter((m) => !m.done).length, jobs = make('ul');
        for (const m of list) {
          const bar = make('i');
          bar.style.transform = `scaleX(${Math.min(1, m.at / m.n)})`;
          jobs.append(make('li', { className: m.done ? 'done' : '' }, make('span', { textContent: m.text }), make('b', { textContent: m.done ? 'Done' : m.n > 1 ? `${m.at.toLocaleString('en')} / ${m.n}` : 'Not yet' }), make('div', {}, bar)));
        }
        guns.append(make('li', { id: 'gun-' + id, className: left ? '' : 'got' }, make('img', { src: pics[id], alt: '' }), make('div', {}, make('h3', { textContent: w.name }), make('span', { textContent: left ? w.blurb : 'Unlocked. Choose it in Weapons.' })), jobs));
      }
      $('awardhead').textContent = `Awards: ${CS.awardsIn(got)} of ${CS.AWARDS.length}`;
      for (const [name, how] of CS.AWARDS) ul.append(make('li', { className: got.includes(name) ? 'got' : '' }, icon(ICON.medal), make('b', { textContent: name }), make('span', { textContent: how })));
      for (const [k, v] of [['Best wave', set.best.wave], ['Best score', set.best.score], ['Kills', set.total.kills], ['Duels won', set.total.duels]]) dl.append(this.fact(k, v));
    }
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
      $('entryhelp').textContent = fresh ? 'No email needed. Write your password down: nobody can look it up or reset it for you. Do not use one you use somewhere else.' : 'You can log in on as many phones and computers as you like.';
      const typed = store.get('nm', '').trim();
      if (fresh && !$('user').value && !CS.nameFault(typed)) $('user').value = typed;
      $('myname').textContent = a.name;
      dl.textContent = '';
      for (const [k, v] of [['Best score', set.best.score], ['Best wave', set.best.wave], ['Awards', CS.awardsIn(got)]]) dl.append(this.fact(k, v));
    }
    async leaders() {
      const { account: a, set } = this.app, ol = $('board'), note = $('boardnote'), go = (this.asks = (this.asks || 0) + 1);
      $('boardjoin').hidden = Boolean(a.key);
      if (!ol.children.length) note.textContent = 'Loading';
      try {
        if (a.key) await a.sync();
        const rows = await a.board();
        if (go !== this.asks) return;
        ol.textContent = '';
        rows.forEach((r, i) => ol.append(make('li', { className: r.me ? 'me' : '' }, make('i', { textContent: i + 1 }), make('b', { textContent: r.name }), make('span', { textContent: 'Wave ' + r.wave }), make('strong', { textContent: r.score.toLocaleString('en') }))));
        const on = rows.some((r) => r.me), last = rows[rows.length - 1];
        note.textContent = !rows.length ? 'Nobody is on it yet. Be the first.' : on || !a.key ? 'Best score of each player.' : set.best.score && last ? `Your best is ${set.best.score.toLocaleString('en')}. Beat ${last.score.toLocaleString('en')} to get on it.` : 'Finish a run to get on it.';
      } catch (e) { console.warn(e); if (go === this.asks) { ol.textContent = ''; note.textContent = e.status === 401 || e.status === 403 ? 'The leaderboard is not switched on yet.' : 'Could not load the leaderboard. Check your internet and try again.'; } }
    }
    /* Under your score: where it puts you, or how to get it on the board. */
    async rank() {
      const { account: a, opt, ended } = this.app, run = Boolean(ended && opt && opt.mode !== 'duel');
      $('savescore').hidden = !(run && a.on && !a.key);
      $('rank').textContent = '';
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

    result({ head, line, facts, canShare, again }) {
      $('overhead').textContent = head;
      $('overline').textContent = line;
      $('again').textContent = again || 'Play again';
      $('brag').hidden = !canShare;
      const dl = $('result');
      dl.textContent = '';
      for (const [k, v] of facts) dl.append(this.fact(k, v));
      this.next();
      this.show('over');
    }

    /* Under the score: the gun you just unlocked, or the one you are closest to. */
    next() {
      const { app } = this, b = $('next'), save = app.progress(), news = app.unlocked || [], fresh = news[news.length - 1];
      const far = (list) => list.reduce((k, m) => k + Math.min(1, m.at / m.n), 0) / list.length;
      const all = CS.EARNED.map((id) => ({ id, list: CS.progressOf(id, save) })).filter((g) => g.list.some((m) => !m.done)).sort((x, y) => far(y.list) - far(x.list)), id = fresh || (all[0] && all[0].id);
      b.hidden = !id;
      if (!id) return;
      const w = CS.WEAPONS[id], todo = fresh ? null : all[0].list.filter((m) => !m.done).sort((x, y) => y.at / y.n - x.at / x.n)[0];
      b.textContent = '';
      b.append(make('img', { src: app.pics[id], alt: '' }), make('b', { textContent: fresh ? 'You unlocked: ' + news.map((n) => CS.WEAPONS[n].name).join(', ') : 'Next gun: ' + w.name }), make('span', { textContent: fresh ? 'Choose it in Weapons.' : `${todo.text}${todo.n > 1 ? `, ${todo.at.toLocaleString('en')} so far` : ''}.` }));
      b.dataset.go = fresh ? 'arms' : 'awards';
    }

    /* ---------- friends ---------- */
    people() {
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
      $('invites').hidden = $('together').hidden = $('where').hidden = !inRoom;
      $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(this.app.invite());
      box.textContent = '';
      if (!inRoom) return;
      const host = net.host('coop');
      $('together').textContent = host ? `Join ${host.name} ${CS.MAPS[CS.placeOf(host.raw.o)].where}, wave ${(host.raw.w || [1])[0] || 1}` : 'Play waves together';
      $('where').hidden = Boolean(host);
      for (const p of net.people.values()) {
        const what = p.raw.s === 'coop' ? 'fighting waves' : p.raw.s === 'duel' ? 'in a duel' : p.raw.s === 'solo' ? 'playing alone' : 'ready', li = make('li', {}, make('b', { textContent: p.name }), make('span', { textContent: what }));
        if (p.raw.s !== 'duel') { const b = make('button', { textContent: 'Duel' }); b.addEventListener('click', () => { this.tap(); net.challenge(p.id); this.roomNote(`Challenge sent to ${p.name}. Waiting for an answer.`); }); li.append(b); }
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

    toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  };
})();
