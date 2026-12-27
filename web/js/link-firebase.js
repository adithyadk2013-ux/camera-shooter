/* Camera Shooter - friends anywhere, through your own Firebase project.
   A room is a secret 6-character code. There is no public list of rooms. */
(function () {
  const CS = window.CS, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  CS.makeCode = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return [...a].map((v) => LETTERS[v % LETTERS.length]).join(''); };
  CS.readCode = (text) => { const s = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 6 && [...s].every((c) => LETTERS.includes(c)) ? s : ''; };

  const denied = (e) => /permission/i.test(e && (e.code + ' ' + e.message));

  CS.firebaseLink = async function (account) {
    if (!account.on) return null;
    const { F, auth, db } = await CS.firebase();
    const slots = new Map();
    let mine = null, stops = [], wait = false, next = null, sign = {};
    const put = (d) => F.set(mine, { d, t: F.serverTimestamp(), ...sign });
    const link = {
      kind: 'firebase', codes: true, code: '', id: '', ready: false, onstate: null,
      async open(code) {
        await this.close();
        if (!auth.currentUser) await F.signInAnonymously(auth);
        this.id = auth.currentUser.uid;
        const all = F.ref(db, 'rooms/' + code + '/p');
        const spot = F.ref(db, 'rooms/' + code + '/p/' + this.id);
        /* One account has one place in a room. If something is still moving there, it is in use on another phone. */
        const was = (await F.get(spot)).val();
        if (was) { await new Promise((r) => setTimeout(r, 3500)); const now = (await F.get(spot)).val(); if (now && now.t !== was.t) throw new Error('twice'); }
        mine = spot;
        await F.onDisconnect(mine).remove();
        /* The database only lets the owner of a username sign with it, so a signed name can be trusted. */
        sign = account.uid === this.id ? { n: account.name } : {};
        try { await put('{}'); } catch (e) { if (!sign.n || !denied(e)) throw e; console.warn('The database rules are from before there were accounts.'); sign = {}; await put('{}'); }
        const hear = (s) => { if (s.key === this.id) return; const v = s.val(); let state = null; try { state = typeof v.d === 'string' && v.d.length < 6000 ? JSON.parse(v.d) : null; } catch (e) { /* not from this game */ } slots.set(s.key, { state, name: typeof v.n === 'string' ? v.n.slice(0, 12) : CS.guestName(s.key) }); };
        const lost = () => { if (this.onstate) this.onstate('lost'); };
        stops = [F.onChildAdded(all, hear, lost), F.onChildChanged(all, hear, lost), F.onChildRemoved(all, (s) => slots.delete(s.key), lost)];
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
          put(JSON.stringify(s)).then(done, (e) => { done(); if (denied(e) && this.onstate) this.onstate('refused'); });
          setTimeout(done, 250);
        };
        go();
      },
      peers() { return [...slots].map(([id, s]) => ({ id, ...s })); },
    };
    return link;
  };
})();
