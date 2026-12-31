/* Camera Shooter - clans: a team with a name and a colour, up to twenty players, and a list of the best ones.
   The points of a clan are the best scores of its members, added up. Whoever made it leads it. Nobody can write to
   anybody. Firebase checks that the numbers fit the list of members (online/database.rules.json).
   The leaderboard has three lists: players, clans and tournaments (cups.js). It adds to main.js and menu.js.     */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, MOST = 20, ID = /^[a-z0-9_]{3,16}$/;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const OLD = 'Clans are not switched on yet.', PROBLEM = 'That did not work. Check your internet and try again.';

  /* Only ever add at the end. */
  CS.CLAN_COLOURS = [['Red', '#cf2a1c'], ['Orange', '#e07a10'], ['Yellow', '#e0b010'], ['Green', '#3f9b3a'], ['Mint', '#22a58a'], ['Sky', '#2f95d6'], ['Blue', '#3553c8'], ['Purple', '#7a3fc4'], ['Pink', '#d4448f'], ['Brown', '#7d5533'], ['Grey', '#6b7476'], ['Black', '#1b2224']];
  const paint = (i) => (CS.CLAN_COLOURS[i] || CS.CLAN_COLOURS[10])[1];
  CS.clanName = (text) => String(text || '').replace(/\s+/g, ' ').trim();
  CS.clanFault = (text) => { const s = CS.clanName(text); return s.length < 3 || s.length > 16 ? 'A clan name has 3 to 16 letters.' : /^[A-Za-z0-9 ]+$/.test(s) ? '' : 'Use only letters, numbers and spaces.'; };
  CS.clanKey = (name) => CS.clanName(name).toLowerCase().replace(/ /g, '_');
  const readClan = (id, q) => (ID.test(id) && q && typeof q === 'object' && !CS.clanFault(q.n) ? { id, name: CS.clanName(q.n), colour: Math.abs(q.c | 0), owner: String(q.o), locked: q.l === true, count: q.k | 0, score: +q.s || 0 } : null);
  CS.readClan = readClan;

  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* Which clan you are in: undefined while nobody knows, '' for none. */
    async myClan(again) {
      const { key } = this;
      if (!this.uid) return '';
      if (again || this.clanFor !== key || this.clan === undefined) { const id = (await this.ask('clanof/' + key)) || ''; if (this.key !== key) return ''; this.clanFor = key; this.clan = id; }
      return this.clan;
    },
    /* One change to a clan. How many are in it and its points have to fit the list, so it all goes in one go,
       and if somebody else was faster it looks again. step gets the clan and its members, and gives back
       { put: { member: row or null }, set: {...} } or a sentence that says why not. */
    async clanStep(id, step) {
      for (let i = 0; ; i++) {
        const [q, list] = await Promise.all([this.ask('clans/' + id), this.ask('members/' + id)]), all = list || {}, next = step(q, all);
        if (typeof next === 'string') return next;
        const body = {}, who = next.x || this.key;
        let count = q ? q.k : 0, sum = q ? q.s : 0;
        for (const [k, row] of Object.entries(next.put || {})) {
          count += (row ? 1 : 0) - (all[k] ? 1 : 0); sum += (row ? row.s : 0) - (all[k] ? +all[k].s || 0 : 0);
          body[`members/${id}/${k}`] = row; if (!row || !all[k]) body['clanof/' + k] = row ? id : null;
        }
        if (!count) body['clans/' + id] = null;
        else if (!q) body['clans/' + id] = { ...next.set, k: count, s: sum, x: who, t: NOW };
        else for (const [k, v] of Object.entries({ ...next.set, k: count, s: sum, x: who, t: NOW })) body[`clans/${id}/${k}`] = v;
        try { await this.ask('', { method: 'PATCH', body }); return ''; } catch (e) { if (!CS.refused(e) || i > 2) throw e; await new Promise((r) => setTimeout(r, 200 + Math.random() * 900)); }
      }
    },
    /* Your line in the list of members: your score as it is on the leaderboard. */
    async clanRow() { const q = await this.ask('board/' + this.key, { open: true }); return { n: this.name, s: (q && +q.s) || 0, t: NOW }; },
    /* A new best score counts for your clan as well. */
    async clanSync() {
      if (!this.uid || this.banned || this.noClans > performance.now()) return;
      const { key } = this;
      try {
        const id = await this.myClan();
        if (!id) return;
        const [row, was] = await Promise.all([this.clanRow(), this.ask(`members/${id}/${key}`)]);
        if (this.key !== key) return;
        if (!was) { this.clan = undefined; return; }
        if (was.s !== row.s) await this.clanStep(id, (q, all) => (q && all[key] ? { put: { [key]: row } } : 'gone'));
      } catch (e) { if (e.status) this.noClans = performance.now() + 600000; }
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    clanStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn($(id)); });
      this.board = 'players';
      $('toclans').hidden = !app.account.on;
      tap('toclans', () => this.goBoard('clans'));
      this.choice($('boardtabs'), () => this.board, (v) => { this.board = v; this.boards(); });
      const colours = (box, get, put) => { box.append(...CS.CLAN_COLOURS.map(([name, c], i) => { const b = make('button', { type: 'button' }); b.style.setProperty('--c', c); b.dataset.v = String(i); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); return b; })); this.choice(box, () => String(get()), (v) => put(+v)); };
      this.shade = Math.floor(Math.random() * 10);
      colours($('newshade'), () => this.shade, (v) => { this.shade = v; });
      colours($('clanshade'), () => (this.seen ? this.seen.clan.colour : -1), (v) => this.clanSet({ c: v }));
      $('clanform').addEventListener('submit', (e) => { e.preventDefault(); app.sound.wake(); this.tap(); this.clanMake(); });
      $('clanlock').addEventListener('change', (e) => this.clanSet({ l: e.target.checked }));
      tap('clanjoin', () => this.clanJoin()); tap('clanleave', (b) => this.sureOf(b, 'Tap again to leave', () => this.clanLeave())); tap('clandrop', (b) => this.sureOf(b, 'Tap again to delete', () => this.clanDrop()));
    },
    /* For things that cannot be undone: the first tap asks. */
    sureOf(b, text, fn) {
      if (b.dataset.sure) { clearTimeout(+b.dataset.sure); b.textContent = b.dataset.was; delete b.dataset.sure; fn(); return; }
      b.dataset.was = b.textContent; b.textContent = text;
      b.dataset.sure = setTimeout(() => { b.textContent = b.dataset.was; delete b.dataset.sure; }, 3500);
    },
    /* The leaderboard and its three lists. */
    boards() {
      for (const k of ['players', 'clans', 'cups']) $('board' + k).hidden = this.board !== k;
      $('boardtabs').redraw();
      $('boardnote').textContent = '';
      $('boardjoin').hidden = true;
      if (this.board === 'clans') this.clans(); else if (this.board === 'cups') this.cups(); else this.leaders();
    },
    goBoard(kind) { this.board = kind; this.open('leaders'); },
    flagOf(q) { const i = make('i', { className: 'flag' }); i.style.setProperty('--c', paint(q.colour)); return i; },

    async clans() {
      const { account: a } = this.app, note = $('boardnote'), ol = $('clanlist'), go = (this.asks = (this.asks || 0) + 1);
      $('clanguest').hidden = Boolean(a.key);
      if (!ol.children.length) note.textContent = 'Loading';
      try {
        const [all, mine] = await Promise.all([a.ask('clans', { open: true, orderBy: '"s"', limitToLast: 50 }), a.myClan(true)]);
        if (go !== this.asks) return;
        const list = Object.entries(all || {}).map(([id, q]) => readClan(id, q)).filter(Boolean).sort((x, y) => y.score - x.score || y.count - x.count);
        ol.replaceChildren(...list.map((q, i) => this.rowOf([make('i', { textContent: i + 1 }), make('b', {}, this.flagOf(q), q.name), make('span', { textContent: many(q.count, 'player') }), make('strong', { textContent: num(q.score) })], q.name, () => this.clanOpen(q.id), q.id === mine)));
        $('clanform').hidden = !a.key || Boolean(mine);
        $('myclan').hidden = !mine;
        $('myclan').onclick = () => { this.app.sound.wake(); this.tap(); this.clanOpen(mine); };
        note.textContent = list.length ? 'The points of a clan are the best scores of its players, added up.' : 'There are no clans yet. Make the first one.';
      } catch (e) { console.warn(e); if (go === this.asks) { ol.textContent = ''; $('clanform').hidden = $('myclan').hidden = true; note.textContent = CS.refused(e) ? OLD : 'Could not load the clans. Check your internet and try again.'; } }
    },
    /* A line in one of the lists that you can tap. */
    rowOf(parts, name, fn, mine) {
      const li = make('li', { className: (mine ? 'me ' : '') + 'tap' }, ...parts);
      li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-label', name);
      const go = () => { this.app.sound.wake(); this.tap(); fn(); };
      li.addEventListener('click', go);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      return li;
    },

    async clanMake() {
      const { account: a } = this.app, name = CS.clanName($('newclan').value), bad = CS.clanFault(name), note = $('boardnote'), id = CS.clanKey(name);
      if (bad) { note.textContent = bad; return; }
      if (this.clanBusy) return;
      this.clanBusy = true; note.textContent = '';
      try {
        const row = await a.clanRow(), why = await a.clanStep(id, (q) => (q ? 'That name is taken. Choose another one.' : { put: { [a.key]: row }, set: { n: name, c: this.shade, o: a.key, l: false } }));
        if (why) { note.textContent = why; return; }
        a.clan = id; a.clanFor = a.key;
        $('newclan').value = '';
        this.toast(`${name} is your clan now`);
        this.clanOpen(id);
      } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? 'That did not work. Maybe the name is taken, or you are in a clan already.' : PROBLEM; } finally { this.clanBusy = false; }
    },

    /* ---------- one clan ---------- */
    clanOpen(id) { if (this.clanAt !== id) { this.seen = null; $('clanpeople').textContent = $('clanfacts').textContent = $('clannote').textContent = ''; $('clanname').textContent = 'Clan'; } this.clanAt = id; if (this.at === 'clan') this.clanLook(); else this.open('clan'); },
    async clanLook() {
      const { account: a } = this.app, id = this.clanAt, note = $('clannote');
      if (!this.seen) { note.textContent = 'Loading'; $('clanrun').hidden = $('clango').hidden = $('clanwar').hidden = true; }
      try {
        const [q, all] = await Promise.all([a.ask('clans/' + id, { open: true }), a.ask('members/' + id).catch(() => ({})), a.myClan(true)]);
        if (this.clanAt !== id || this.at !== 'clan') return;
        const clan = readClan(id, q);
        if (!clan) { this.toast('That clan is gone.'); this.back(); return; }
        this.seen = { clan, list: Object.entries(all || {}).map(([k, p]) => ({ key: k, name: String((p && p.n) || k), score: (p && +p.s) || 0 })).sort((x, y) => y.score - x.score || x.key.localeCompare(y.key)) };
        if (note.textContent === 'Loading') note.textContent = '';
        this.clanDraw();
        this.denDraw();
        this.warDraw();
        a.warLook().then(() => { if (this.at === 'clan') this.warDraw(); }, () => {});
      } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? OLD : PROBLEM; }
    },
    clanDraw() {
      const { app, seen } = this, { account: a } = app, { clan, list } = seen, inIt = a.clan === clan.id, lead = inIt && clan.owner === a.key;
      $('clanname').replaceChildren(this.flagOf(clan), clan.name);
      $('clanfacts').textContent = `${num(clan.score)} points, ${many(clan.count, 'player')}.`;
      $('clanpeople').replaceChildren(...list.map((p) => {
        const li = make('li', { className: 'pal' }, make('b', { textContent: p.name }), make('span', { textContent: (p.key === clan.owner ? 'Leader. ' : '') + (p.score ? `Best score ${num(p.score)}` : 'No score yet') }));
        const more = make('em'), btn = (text, say, fn, kind = '') => { const b = make('button', { type: 'button', textContent: text, className: kind }); b.setAttribute('aria-label', say); b.addEventListener('click', () => { app.sound.wake(); this.tap(); fn(b); }); more.append(b); };
        if (lead && p.key !== a.key) { btn('Leader', `Make ${p.name} the leader`, (b) => this.sureOf(b, 'Sure?', () => this.clanSet({ o: p.key })), 'small'); btn('Out', `Take ${p.name} out of the clan`, (b) => this.sureOf(b, 'Sure?', () => this.clanOut(p.key)), 'small'); } else if (p.key !== a.key) btn('Look', `Look at ${p.name}`, () => this.playerCard(p.key, p.name), 'small');
        if (more.children.length) li.append(more);
        return li;
      }));
      $('clanrun').hidden = !lead;
      $('clanlock').checked = clan.locked;
      $('clanshade').redraw();
      $('clango').hidden = false;
      const join = $('clanjoin'), full = clan.count >= MOST;
      join.hidden = inIt || !a.key; join.disabled = full || Boolean(a.clan);
      join.textContent = full ? 'This clan is full' : 'Join this clan';
      $('clanleave').hidden = !inIt; $('clanleave').textContent = 'Leave the clan'; delete $('clanleave').dataset.sure;
      $('clandrop').hidden = !(app.menu.staff.rank.kind && app.menu.staff.rank.key === a.key);
      $('clanhint').textContent = inIt ? (lead && list.length > 1 ? 'If you leave, the player with the most points leads it.' : '') : a.clan ? 'You are in another clan. Leave that one first.' : !a.key ? 'Log in to join a clan.' : clan.locked ? 'Only friends of the leader can join this one.' : '';
    },
    async clanDo(id, step, done) {
      const { account: a } = this.app, note = $('clannote');
      if (this.clanBusy) return;
      this.clanBusy = true; note.textContent = '';
      try { const why = await a.clanStep(id, step); if (why) note.textContent = why; else done(); } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? 'That was not allowed.' : PROBLEM; } finally { this.clanBusy = false; }
      if (this.at === 'clan') this.clanLook();
    },
    async clanJoin() {
      const { account: a } = this.app, { clan } = this.seen;
      let row; try { row = await a.clanRow(); } catch (e) { $('clannote').textContent = PROBLEM; return; }
      if (clan.locked) { try { await a.ask(`friends/${clan.owner}/${a.key}`); } catch (e) { $('clannote').textContent = 'Only friends of the leader can join this clan. Ask the leader to add you as a friend first.'; return; } }
      await this.clanDo(clan.id, (q) => (!q ? 'That clan is gone.' : q.k >= MOST ? 'This clan is full.' : { put: { [a.key]: row } }), () => { a.clan = clan.id; a.clanFor = a.key; this.toast(`Welcome to ${clan.name}`); });
    },
    async clanLeave() {
      const { account: a } = this.app, { clan } = this.seen, { key } = a;
      await this.clanDo(clan.id, (q, all) => {
        if (!q || !all[key]) return 'That clan is gone.';
        const heir = Object.entries(all).filter(([k]) => k !== key).sort((x, y) => y[1].s - x[1].s)[0];
        return { put: { [key]: null }, set: q.o === key && heir ? { o: heir[0] } : {} };
      }, () => { a.clan = ''; this.toast(`You left ${clan.name}`); });
      if (!a.clan && this.at === 'clan') this.back();
    },
    async clanOut(k) { await this.clanDo(this.seen.clan.id, (q, all) => (all[k] ? { put: { [k]: null }, x: k } : 'They have left already.'), () => {}); },
    async clanSet(set) { await this.clanDo(this.seen.clan.id, (q) => (q ? { set } : 'That clan is gone.'), () => {}); },
    /* Only super admins. */
    async clanDrop() {
      const { account: a } = this.app, { clan, list } = this.seen;
      try { await a.ask('', { method: 'PATCH', body: { ['clans/' + clan.id]: null, ['members/' + clan.id]: null, ...Object.fromEntries(list.map((p) => ['clanof/' + p.key, null])) } }); a.clan = undefined; this.toast(`${clan.name} is deleted`); this.back(); } catch (e) { console.warn(e); $('clannote').textContent = CS.refused(e) ? 'That was not allowed.' : PROBLEM; }
    },
  });
})();
