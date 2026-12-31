/* Camera Shooter - your friends: who is online, and one tap to invite them into your room.
   Two people are friends when both said yes. Only friends see that you are online and can invite you; there is no chat.
   Everything goes over plain requests now and then, so nobody keeps a line open.                                        */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, NAME = /^[a-z0-9_]{3,12}$/;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const refused = (e) => e.status === 401 || e.status === 403, DOING = ['In the menu', 'Fighting waves', 'In a battle', 'In a duel', 'At the practice range', 'In the clan house'];
  const BEAT = 60000, GONE = 150000, MOST = 60;

  CS.Pals = class Pals {
    constructor(app) { this.app = app; this.clear(''); this.ahead = 0; this.quiet = 0; }
    get account() { return this.app.account; }
    /* list: { key: { n, s: 'wait' | 'yes', doing, t } }. asks: who wants to be your friend. calls: invitations. */
    clear(key) { this.key = key; this.list = null; this.asks = {}; this.calls = {}; this.sent = {}; this.seen = new Set(); this.beatAt = 0; this.off = false; }
    get now() { return Date.now() + this.ahead; }
    start() {
      const { app } = this;
      if (!app.account.on) return;
      setInterval(() => this.tick(), 5000);
      addEventListener('visibilitychange', () => { if (!document.hidden) this.tick(true); });
      $('paladd').addEventListener('submit', (e) => { e.preventDefault(); app.sound.wake(); app.menu.tap(); this.add($('palname').value); });
      $('callyes').addEventListener('click', () => { app.sound.wake(); app.menu.tap(); this.answer(true); });
      $('callno').addEventListener('click', () => { app.menu.tap(); this.answer(false); });
    }
    /* Every few seconds: the post, and that you are here. The list itself only while you look at it. */
    async tick(now) {
      const { key, uid, banned } = this.account;
      if (this.key !== key) { this.clear(key); this.draw(); }
      if (!uid || banned || document.hidden || this.busy || performance.now() < this.quiet) return;
      this.busy = true;
      const watching = this.app.menu.at === 'friends' && !this.app.playing;
      try {
        if (!this.list) this.list = this.read(await this.account.ask('friends/' + key));
        if (this.key !== key) return;
        const some = Object.keys(this.list).length > 0;
        if (now || watching || !this.mailAt || performance.now() - this.mailAt > (some ? 14000 : 60000)) { this.mailAt = performance.now(); this.post(await this.account.ask('mail/' + key)); }
        if (some && (performance.now() - this.beatAt > BEAT || !this.beatAt)) { this.beatAt = performance.now(); const r = await this.beat(); if (r && r.t) this.ahead = r.t - Date.now(); }
        if (watching && (now || !this.lookAt || performance.now() - this.lookAt > 9000)) { this.lookAt = performance.now(); await this.look(); }
        this.off = false;
        this.draw();
      } catch (e) { if (refused(e)) { this.off = true; this.quiet = performance.now() + 600000; this.draw(); } else this.quiet = performance.now() + 15000; } finally { this.busy = false; }
    }
    get doing() { const { app } = this; return app.idle || !app.opt ? 0 : app.opt.den ? 5 : { survival: 1, team: 2, duel: 3, range: 4 }[app.opt.mode] || 0; }
    read(all) { const out = {}; for (const [k, q] of Object.entries(all || {})) if (NAME.test(k)) out[k] = { n: String((q && q.n) || k), s: 'wait' }; return out; }
    /* Whoever lets you see them is a friend. */
    async look() {
      const { key } = this;
      await Promise.all(Object.keys(this.list).slice(0, MOST).map(async (k) => {
        try { const q = await this.account.ask('online/' + k); if (this.key === key && this.list[k]) Object.assign(this.list[k], { s: 'yes', t: q ? +q.t || 0 : 0, doing: q ? +q.s || 0 : 0, w: Boolean(q && q.w === 1) }); } catch (e) { if (!refused(e)) throw e; if (this.key === key && this.list[k]) this.list[k].s = 'wait'; }
      }));
    }
    here(q) { return q.s === 'yes' && q.t > this.now - GONE; }
    post(box) {
      const { app } = this, clean = (all, old) => Object.fromEntries(Object.entries(all || {}).filter(([k, q]) => NAME.test(k) && q && String(q.n).toLowerCase() === k && (!old || q.t > this.now - old)));
      const before = Object.keys(this.asks).length;
      this.asks = clean(box && box.a); this.calls = clean(box && box.i, 9e5);
      for (const k in this.asks) if (this.list[k]) { this.list[k].s = 'yes'; this.quietly('mail/' + this.key + '/a/' + k); delete this.asks[k]; }
      if (Object.keys(this.asks).length > before && app.idle) app.menu.toast(`${Object.values(this.asks)[0].n} wants to be your friend`);
      for (const [k, q] of Object.entries(this.calls)) {
        const id = k + q.t, own = app.net.link && app.net.link.code === q.c;
        if (own || !CS.readCode(q.c)) { this.quietly('mail/' + this.key + '/i/' + k); delete this.calls[k]; continue; }
        if (this.seen.has(id)) continue;
        this.seen.add(id);
        app.sound.play('award', { vol: 0.6 });
        if (app.set.buzz) CS.device.buzz([40, 60, 40]);
        if (app.playing) app.hud.tip(`${q.n} invites you. Pause to join`, 5);
      }
    }
    quietly(path) { this.account.ask(path, { method: 'DELETE' }).catch(() => {}); }
    get call() { const [k] = Object.keys(this.calls); return k ? { k, ...this.calls[k] } : null; }
    async answer(yes) {
      const { app } = this, q = this.call;
      if (!q) return;
      delete this.calls[q.k];
      this.quietly('mail/' + this.key + '/i/' + q.k);
      this.draw();
      if (!yes) return;
      app.seeking = null;
      if (!app.idle) await app.exit();
      app.menu.trail = ['home'];
      app.menu.show('friends');
      await app.openRoom(q.c);
    }
    inRoom(k) { const { net } = this.app; return Boolean(net.link && net.link.code) && [...net.people.values()].some((p) => p.signed && p.name.toLowerCase() === k); }
    note(text) { $('palnote').textContent = text; }
    async add(typed) {
      const k = String(typed || '').trim().toLowerCase(), { key, name } = this.account;
      if (!NAME.test(k) || k.startsWith('guest')) { this.note('Type the username of a player.'); return; }
      if (k === key) { this.note('That is you.'); return; }
      if (this.list && this.list[k]) { this.note(this.list[k].s === 'yes' ? 'You are friends already.' : 'You asked already. Now they have to say yes.'); return; }
      if (this.list && Object.keys(this.list).length >= MOST) { this.note(`You can have up to ${MOST} friends.`); return; }
      const asked = this.asks[k], n = asked ? asked.n : typed.trim();
      this.note('');
      try {
        /* Your side of it, and either a letter to them or their letter out of your box. */
        await this.account.ask('', { method: 'PATCH', body: { [`friends/${key}/${k}`]: { n, t: NOW }, ...(asked ? { [`mail/${key}/a/${k}`]: null } : { [`mail/${k}/a/${key}`]: { n: name, t: NOW } }) } });
        this.list = { ...this.list, [k]: { n, s: asked ? 'yes' : 'wait' } };
        delete this.asks[k];
        $('palname').value = '';
        this.note(asked ? `You and ${n} are friends now.` : `Done. ${n} has to say yes.`);
        this.lookAt = this.beatAt = 0;
        this.draw(); this.tick(true);
      } catch (e) { console.warn(e); this.note(refused(e) ? (this.off ? 'Friends are not switched on yet.' : `There is no player called ${k}, or they have not played for a long time.`) : 'That did not work. Check your internet and try again.'); }
    }
    async drop(k, asked) {
      try {
        if (asked) { await this.account.ask(`mail/${this.key}/a/${k}`, { method: 'DELETE' }); delete this.asks[k]; } else { await this.account.ask('', { method: 'PATCH', body: { [`friends/${this.key}/${k}`]: null, [`mail/${k}/a/${this.key}`]: null, [`mail/${k}/i/${this.key}`]: null } }); delete this.list[k]; }
        this.draw();
      } catch (e) { console.warn(e); this.note('That did not work. Try again.'); }
    }
    /* One tap: a room if there is none yet, and a letter with its code. */
    async invite(k) {
      const { app } = this, { link } = app.net;
      this.note('');
      if (!link || !link.codes) { this.note('You are offline.'); return; }
      try {
        if (!link.code) await app.openRoom(CS.makeCode());
        if (!link.code) return;
        await this.account.ask(`mail/${k}/i/${this.key}`, { method: 'PUT', body: { n: this.account.name, c: link.code, t: NOW } });
        this.sent[k] = Date.now();
        this.draw();
        this.note(`${this.list[k].n} got your invitation.`);
      } catch (e) { console.warn(e); this.note(refused(e) ? 'They are not your friend any more.' : 'That did not work. Try again.'); }
    }
    draw() {
      const { app, asks } = this, { key } = this.account, call = this.call, list = Object.entries(this.list || {}), menu = app.menu;
      $('call').hidden = !call || app.playing;
      if (call) $('callline').textContent = `${call.n} invites you to play`;
      $('palbar').hidden = !this.account.on;
      if (!this.account.on) return;
      const n = Object.keys(asks).length;
      $('tofriends').classList.toggle('ready', n > 0);
      if (menu.at !== 'friends') return;
      $('palguest').hidden = Boolean(key); $('palbox').hidden = !key;
      if (this.off) this.note('The friends list is not switched on yet.');
      const row = (k, name, text, ...more) => { const b = make('button', { type: 'button', className: 'who', textContent: name }); b.setAttribute('aria-label', `Look at ${name}`); b.addEventListener('click', () => { app.sound.wake(); menu.tap(); menu.playerCard(k, name); }); return make('li', { className: 'pal' }, make('b', {}, b), make('span', { textContent: text }), ...more); };
      const btn = (text, say, fn, kind = '') => { const b = make('button', { type: 'button', textContent: text, className: kind }); b.setAttribute('aria-label', say); b.addEventListener('click', () => { app.sound.wake(); menu.tap(); fn(b); }); return b; };
      list.sort(([a, x], [b, y]) => this.here(y) - this.here(x) || (y.s === 'yes') - (x.s === 'yes') || (y.t || 0) - (x.t || 0) || a.localeCompare(b));
      const at = document.activeElement && document.activeElement.getAttribute('aria-label'), box = $('pallist');
      box.replaceChildren(
        ...Object.entries(asks).map(([k, q]) => row(k, q.n, 'wants to be your friend', make('em', {}, btn('Yes', `Yes, be friends with ${q.n}`, () => this.add(k), 'main'), btn('No', `No, not ${q.n}`, () => this.drop(k, true))))),
        ...list.map(([k, q]) => {
          const on = this.here(q), sure = this.sure === k, just = this.sent[k] > Date.now() - 30000, inn = this.inRoom(k);
          const li = row(k, q.n, inn ? 'In your room' : q.s === 'wait' ? 'Has to say yes first' : on ? DOING[q.doing] || 'Online' : q.t ? 'Last here ' + ago(this.now - q.t) : 'Offline',
            make('em', {}, ...(q.s === 'yes' ? [btn('Gift', `Give ${q.n} a present`, () => menu.treatOpen(k, q.n))] : []), ...(!inn && this.canPeek(q) ? [btn('Watch', `Watch ${q.n} play`, () => this.peek(k), 'main')] : []), ...(on && !inn ? [btn(just ? 'Invited' : 'Invite', `Invite ${q.n}`, (b) => { b.disabled = true; this.invite(k).finally(() => this.draw()); }, just || this.canPeek(q) ? '' : 'main')] : []),
              btn(sure ? 'Sure?' : '\u00d7', `Remove ${q.n}`, () => { if (sure) { this.sure = ''; this.drop(k); return; } this.sure = k; setTimeout(() => { if (this.sure === k) { this.sure = ''; this.draw(); } }, 3500); this.draw(); }, 'small')));
          li.classList.toggle('here', on || inn);
          return li;
        }));
      if (at) { const b = [...box.querySelectorAll('button')].find((q) => q.getAttribute('aria-label') === at); if (b) b.focus({ preventScroll: true }); }
      $('palempty').hidden = Boolean(n || list.length || !this.list);
    }
  };
  const ago = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} ${m < 2160 ? 'day' : 'days'} ago`; };
})();
