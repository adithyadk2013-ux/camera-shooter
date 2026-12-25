/* Camera Shooter - friends anywhere, through your own Firebase project.
   A room is a secret 6-character code. There is no public list of rooms. */
(function () {
  const CS = window.CS, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  CS.makeCode = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return [...a].map((v) => LETTERS[v % LETTERS.length]).join(''); };
  CS.readCode = (text) => { const s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 6 && [...s].every((c) => LETTERS.includes(c)) ? s : ''; };

  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });

  CS.firebaseLink = async function () {
    const cfg = CS.CONFIG && CS.CONFIG.firebase;
    if (!cfg || CS.device.kind === 'claude') return null;
    await load('vendor/firebase.min.js');
    const F = window.FB, app = F.initializeApp(cfg), auth = F.getAuth(app), db = F.getDatabase(app);
    if (cfg.test) { F.connectAuthEmulator(auth, cfg.test.auth, { disableWarnings: true }); F.connectDatabaseEmulator(db, cfg.test.host, cfg.test.port); }
    const slots = new Map();
    let mine = null, stops = [], wait = false, next = null;
    const link = {
      kind: 'firebase', codes: true, code: '', id: '', ready: false, onstate: null,
      async open(code) {
        await this.close();
        if (!auth.currentUser) await F.signInAnonymously(auth);
        this.id = auth.currentUser.uid;
        const all = F.ref(db, 'rooms/' + code + '/p');
        mine = F.ref(db, 'rooms/' + code + '/p/' + this.id);
        await F.onDisconnect(mine).remove();
        await F.set(mine, { d: '{}', t: F.serverTimestamp() });
        const put = (s) => { if (s.key === this.id) return; const v = s.val(); try { slots.set(s.key, typeof v.d === 'string' && v.d.length < 6000 ? JSON.parse(v.d) : null); } catch (e) { slots.set(s.key, null); } };
        const lost = () => { if (this.onstate) this.onstate('lost'); };
        stops = [F.onChildAdded(all, put, lost), F.onChildChanged(all, put, lost), F.onChildRemoved(all, (s) => slots.delete(s.key), lost)];
        /* After a break in the line our place in the room is gone, so take it again. */
        let first = true;
        stops.push(F.onValue(F.ref(db, '.info/connected'), (s) => { if (first) { first = false; return; } if (s.val() && mine) F.onDisconnect(mine).remove().catch(() => {}); if (this.onstate) this.onstate(s.val() ? 'back' : 'break'); }));
        this.code = code;
        this.ready = true;
      },
      async close() {
        this.ready = false; this.code = '';
        stops.forEach((f) => f());
        stops = []; slots.clear(); next = null;
        if (mine) { const m = mine; mine = null; try { await F.remove(m); } catch (e) { /* it is cleared when the line drops */ } }
      },
      /* Never more than one message on its way: if the line is slow, only the newest matters. */
      send(state) {
        next = state;
        if (wait || !mine) return;
        const go = () => {
          if (!next || !mine) { wait = false; return; }
          const s = next;
          next = null; wait = true;
          let over = false;
          const done = () => { if (over) return; over = true; if (next) go(); else wait = false; };
          F.set(mine, { d: JSON.stringify(s), t: F.serverTimestamp() }).then(done, done);
          setTimeout(done, 250);
        };
        go();
      },
      peers() { return [...slots].map(([id, state]) => ({ id, state })); },
    };
    return link;
  };
})();
