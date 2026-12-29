/* Camera Shooter - accounts and the leaderboard.
   An account is a username and a password, kept by Firebase. Nobody can take a username twice.
   Without one you play as a guest: everything works, but your score is not on the leaderboard.
   Scores and progress go over plain requests, so somebody playing alone keeps no line open.   */
(function () {
  const CS = window.CS, store = CS.store, AT = CS.NAMES_AT;
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('offline')); }; document.head.append(s); });

  /* Firebase, loaded once for accounts and friends. */
  let opened = null;
  CS.firebase = () => (opened = opened || (async () => {
    const cfg = CS.CONFIG.firebase;
    if (!window.FB) await load('vendor/firebase.min.js');
    const F = window.FB, app = F.initializeApp(cfg), auth = F.getAuth(app), db = F.getDatabase(app);
    if (cfg.test) { F.connectAuthEmulator(auth, cfg.test.auth, { disableWarnings: true }); F.connectDatabaseEmulator(db, cfg.test.host, cfg.test.port); }
    /* Whoever was logged in last time comes back first, so nobody is taken for a guest by mistake. */
    await auth.authStateReady();
    return { F, auth, db };
  })().catch((e) => { opened = null; throw e; }));

  CS.refused = (e) => e.status === 401 || e.status === 403;
  /* A name for something new in the database. */
  CS.newId = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');

  const WHY = {
    'auth/email-already-in-use': 'That username is taken. Choose another one, or press Log in if it is yours.',
    'auth/weak-password': 'Use a password with at least 6 characters.', 'auth/password-does-not-meet-requirements': 'Choose a stronger password.',
    'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/network-request-failed': 'No internet connection. Try again when you are online.',
    'auth/operation-not-allowed': 'Accounts are not switched on yet.', 'auth/user-disabled': 'This account has been switched off.',
  };
  for (const c of ['invalid-credential', 'wrong-password', 'user-not-found', 'invalid-login-credentials', 'invalid-email']) WHY['auth/' + c] = 'Wrong username or password.';

  CS.Account = class Account {
    constructor(app) {
      this.app = app;
      this.on = Boolean(CS.CONFIG.firebase) && CS.device.kind !== 'claude';
      this.key = this.name = this.uid = '';
      this.guest = null;
      this.top = null;
      this.when = 0;
      this.line = Promise.resolve();
    }
    /* Straight away, even without internet: whoever was logged in here last time. */
    recall() {
      const who = this.on && store.json('cs2who', null);
      if (who && typeof who.key === 'string' && !CS.nameFault(who.key)) this.wear(who.key, who.name);
    }

    async start() {
      if (!this.on) return;
      const { F, auth } = await CS.firebase();
      F.onAuthStateChanged(auth, (u) => this.became(u));
      addEventListener('online', () => this.sync());
      /* Somebody may give you a gun while you play. */
      setInterval(() => { if (this.uid && !document.hidden && performance.now() > (this.noGifts || 0)) { this.gifts(); this.openParcels(); } }, 45000);
    }

    /* ---------- whose progress is on the screen ---------- */
    wear(key, name, carry) {
      const { app } = this, old = this.key ? this.guest : app.progress();
      this.guest = carry ? CS.tidySave({ look: old.look, loadout: old.loadout }) : old;
      this.key = key;
      this.banned = store.get('cs2ban', '') === key;
      this.name = String(name || '').toLowerCase() === key ? name : key;
      this.top = null;
      store.set('cs2who', JSON.stringify({ key, name: this.name }));
      /* A new account starts with what you did as a guest; that then belongs to the account alone. */
      const mine = store.json('cs2:' + key, null);
      this.when = (!carry && mine && +mine.when) || 0;
      app.wearing(carry ? old : mine || { look: old.look, loadout: old.loadout });
      this.dressed = this.outfit();
      app.save();
    }
    shed() {
      const old = this.guest;
      this.key = this.name = this.uid = '';
      this.banned = false;
      this.guest = this.top = null;
      clearTimeout(this.later);
      store.set('cs2who', 'null');
      this.app.wearing(old);
      this.app.save();
    }
    became(u) {
      const key = u && !u.isAnonymous && u.email && u.email.endsWith(AT) ? u.email.slice(0, -AT.length) : '';
      if (!key) { if (this.key) this.shed(); return; }
      const name = [u.displayName, this.typed, key].find((n) => n && n.toLowerCase() === key);
      if (!u.displayName) CS.firebase().then(({ F }) => F.updateProfile(u, { displayName: name })).catch(() => { /* it is written in small letters then */ });
      if (this.key !== key) this.wear(key, name, this.fresh);
      this.name = name;
      this.uid = u.uid;
      this.app.menu.me();
      this.synced = this.sync();
    }

    /* ---------- creating, logging in and out ---------- */
    /* Resolves to '' when it worked, or to what went wrong. */
    async enter(fresh, name, pass) {
      const bad = fresh ? CS.nameFault(name) : name ? '' : 'Type your username.';
      if (bad) return bad;
      if (!pass || (fresh && pass.length < 6)) return fresh ? WHY['auth/weak-password'] : 'Type your password.';
      const run = this.app.lastRun;
      return this.change(async ({ F, auth }) => {
        this.typed = name;
        this.fresh = fresh;
        try {
          const mail = name.toLowerCase() + AT, { user } = await (fresh ? F.createUserWithEmailAndPassword : F.signInWithEmailAndPassword)(auth, mail, pass);
          this.became(user);
          /* You played, then logged in from the score screen: that run counts for this account. */
          if (!fresh && run && run.guest && this.app.ended) { run.guest = false; if (this.guest.best.score === run.score) this.guest.best = CS.tidySave({}).best; this.app.credit(run); this.app.save(); }
          await Promise.race([this.synced, new Promise((r) => setTimeout(r, 4000))]);
        } finally { this.fresh = false; }
      });
    }
    leave() { return this.change(({ F, auth }) => F.signOut(auth)); }
    /* Your place in a room belongs to whoever you were, so step out and back in. */
    async change(work) {
      const { app } = this, code = app.net.link && app.net.link.code;
      try {
        const fb = await CS.firebase();
        if (code) await app.closeRoom();
        try { await work(fb); } finally { if (code) app.openRoom(code); }
        return '';
      } catch (e) {
        if (!WHY[e.code]) console.warn(e);
        return WHY[e.code] || (e.message === 'offline' ? WHY['auth/network-request-failed'] : 'That did not work. Try again.');
      }
    }

    /* ---------- progress ---------- */
    /* Called after every change: this phone at once, the account a moment later. */
    keep() {
      const p = this.app.progress(), dressed = this.outfit();
      /* The newest choice of weapons and jacket wins, so remember when it was made. */
      if (dressed !== this.dressed) this.when = Date.now();
      this.dressed = dressed;
      store.set('cs2:' + this.key, JSON.stringify({ ...p, when: this.when }));
      clearTimeout(this.later);
      if (this.top !== null) this.later = setTimeout(() => this.next(() => this.send()).catch((e) => console.warn(e)), 1500);
    }
    outfit() { const { look, paint, loadout } = this.app.set; return JSON.stringify([look, paint, loadout, ...CS.WORN.map((k) => this.app.set[k])]); }
    /* One thing at a time, so two saves never cross. */
    next(work) { const p = this.line.then(work); this.line = p.catch(() => {}); return p; }
    async ask(path, { method = 'GET', body, open, time = 12000, ...more } = {}) {
      const { auth } = open ? {} : await CS.firebase(), at = new URL(CS.CONFIG.firebase.databaseURL), url = new URL(at.origin + '/' + path + '.json');
      for (const [k, v] of [...at.searchParams, ...Object.entries(more)]) url.searchParams.set(k, v);
      if (!open) url.searchParams.set('auth', await auth.currentUser.getIdToken());
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), time);
      try {
        const r = await fetch(url, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: stop.signal });
        if (!r.ok) throw Object.assign(new Error('The database said ' + r.status + ' to ' + path.split('/')[0]), { status: r.status });
        return await r.json();
      } finally { clearTimeout(t); }
    }
    /* Bring this phone and the account together. */
    sync() { return this.next(() => this.meet()); }
    async meet() {
      const { key, uid } = this;
      if (!uid) return;
      try {
        const [save, row] = await Promise.all([this.ask('saves/' + uid), this.ask('board/' + key, { open: true }), this.gifts()]);
        if (this.uid !== uid) return;
        let far = null;
        try { far = save && JSON.parse(save.d); } catch (e) { /* start over from this phone */ }
        if (far) {
          const near = this.app.progress(), both = CS.mergeSaves({ ...near, when: this.when }, far);
          this.when = both.when;
          if (JSON.stringify(CS.tidySave({ ...near, when: both.when })) !== JSON.stringify(CS.tidySave(both))) { this.app.wearing(both); this.dressed = this.outfit(); this.app.save(); }
        }
        this.top = (row && row.s) || 0;
        this.sent = save && save.d;
        await this.send();
        this.openParcels();
        this.clanSync();
      } catch (e) { console.warn('Progress is only on this phone for now:', e); }
    }
    async send() {
      const { uid, key, name } = this, p = this.app.progress(), { best } = p, now = { '.sv': 'timestamp' }, d = JSON.stringify(CS.packSave({ ...p, when: this.when }));
      if (!uid || this.top === null) return;
      if (d !== this.sent) { await this.ask('saves/' + uid, { method: 'PUT', body: { d, t: now } }); if (this.uid === uid) this.sent = d; }
      if (best.score > this.top && !this.banned) { await this.record(key, { n: name, s: best.score, w: Math.max(1, best.at), t: now }); if (this.uid === uid) { this.top = best.score; this.clanSync(); } }
      if (this.uid === uid) await this.showCard();
    }
    /* A new best score. v says that the database timed this run itself. Runs without internet, or from before there was a
       clock, go on the board without it. A score that cannot be, or one that was taken off, is refused: then it stays here. */
    async record(key, row) {
      try { await this.ask('board/' + key, { method: 'PUT', body: { ...row, v: true } }); return; } catch (e) { if (!CS.refused(e)) throw e; }
      try { await this.ask('board/' + key, { method: 'PUT', body: row }); } catch (e) { if (!CS.refused(e)) throw e; console.warn('This score was not taken.'); }
    }
    /* A run in waves begins: what is still on its way goes first, then the clock starts again. */
    began() {
      const { uid, key } = this;
      if (!uid || this.top === null || this.noClock) return;
      this.next(async () => { await this.send(); if (this.uid === uid) await this.ask('starts/' + key, { method: 'PUT', body: { t: { '.sv': 'timestamp' } } }); }).catch((e) => { if (CS.refused(e)) this.noClock = true; });
    }

    /* ---------- gifts from an admin, and whether this account may still play ---------- */
    async gifts() {
      const { uid, key, name } = this;
      if (!uid) return;
      try {
        const [all, out] = await Promise.all(['gifts/' + key, 'bans/' + key].map((p) => this.ask(p)));
        /* The owner of the game has a few things that nobody else can get. Who that is only Firebase knows, and it says so once for each login. */
        if (this.crownOf !== uid) { const crown = await this.ask('staff/owner').then(() => true, (e) => { if (!CS.refused(e)) throw e; return false; }); if (this.uid === uid) { this.crownOf = uid; this.crown = crown; } }
        if (this.uid !== uid) return;
        this.app.gifts(all || {}, this.crown);
        if (Boolean(out) !== this.banned) {
          this.banned = Boolean(out);
          store.set('cs2ban', out ? key : '');
          this.app.thrownOut();
          /* Back again, and back on the leaderboard. */
          if (!out) { clearTimeout(this.again); this.again = setTimeout(() => this.sync(), 500); }
        }
        /* So that an admin can find you in the list of players. */
        if (this.shown !== key) { this.shown = key; await this.ask('people/' + key, { method: 'PUT', body: { n: name, t: { '.sv': 'timestamp' } } }); }
      } catch (e) { if (e.status) this.noGifts = performance.now() + 600000; }
    }

    /* ---------- the leaderboard ---------- */
    async board(most = 50) {
      const all = (await this.ask('board', { open: true, orderBy: '"s"', limitToLast: most })) || {};
      return Object.entries(all).map(([key, r]) => ({ key, name: String(r.n), score: +r.s || 0, wave: +r.w || 1, t: +r.t || 0, ok: r.v === true, me: key === this.key })).sort((a, b) => b.score - a.score || a.t - b.t);
    }
  };
  CS.addTo = (Class, list) => { for (const more of list || []) Object.defineProperties(Class.prototype, Object.getOwnPropertyDescriptors(more)); };
})();
