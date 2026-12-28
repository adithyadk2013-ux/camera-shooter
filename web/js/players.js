/* Camera Shooter - a card for any player you tap in a list: score, clan, ask to be friends, and report them.
   Reports have fixed reasons, so nobody can write to anybody, and only super admins see them in their bar.
   Super admins can take a false score off the leaderboard. How the database keeps out scores that cannot be
   is in online/database.rules.json; account.js tells it when a run begins. It adds to menu.js and staff.js.  */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, NAME = /^[a-z0-9_]{3,12}$/;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  /* Their place in this list is what is saved, so only ever add at the end. */
  CS.REASONS = ['Cheats', 'Has a rude name', 'Ruins the game on purpose', 'Something else'];

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    cardStart() {
      const { app } = this, tap = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); this.tap(); fn($(id)); });
      tap('cardclose', () => { $('card').hidden = true; });
      $('card').addEventListener('click', (e) => { if (e.target === $('card')) $('card').hidden = true; });
      $('card').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); $('card').hidden = true; } });
      tap('cardfriend', async (b) => { b.disabled = true; await app.pals.add(this.who.name); $('cardnote').textContent = $('palnote').textContent; app.pals.note(''); });
      tap('cardrun', (b) => this.sureOf(b, 'Tap again to take it out', () => this.cupOut()));
      tap('cardreport', () => { $('cardwhy').hidden = false; $('cardgo').hidden = true; $('cardnote').textContent = 'What is wrong? Only super admins see it.'; });
      tap('cardzero', (b) => this.sureOf(b, 'Tap again to take it off', () => this.zero(this.who.key, this.who.name).then((ok) => { $('cardnote').textContent = ok ? 'The score is off the leaderboard.' : 'That did not work.'; b.hidden = ok; })));
      $('cardwhy').append(...CS.REASONS.map((text, i) => { const b = make('button', { type: 'button', textContent: text }); b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.report(i); }); return b; }));
    },
    /* A name in a list that you can tap, if there is an account behind it. */
    nameTag(q) {
      const key = String(q.name).toLowerCase(), text = q.me ? q.name + ' (you)' : q.name;
      if (q.me || !this.app.net.met.has(key)) return make('span', { textContent: text });
      const b = make('button', { type: 'button', className: 'who', textContent: text });
      b.addEventListener('click', () => { this.app.sound.wake(); this.tap(); this.playerCard(key, q.name); });
      return b;
    },
    async playerCard(key, name) {
      const { app } = this, { account: a, pals } = app, me = a.key === key, boss = Boolean(this.staff.rank.kind) && this.staff.rank.key === a.key, facts = $('cardfacts');
      if (!NAME.test(key)) return;
      this.who = { key, name };
      $('cardname').textContent = name;
      facts.textContent = $('cardnote').textContent = '';
      $('cardwhy').hidden = true; $('cardgo').hidden = false;
      $('cardfriend').hidden = me || !a.key || Boolean(pals.list && pals.list[key]) || pals.off; $('cardfriend').disabled = false;
      $('cardreport').hidden = me || !a.key;
      $('cardzero').hidden = !boss; $('cardrun').hidden = true;
      $('card').hidden = false;
      $('cardclose').focus({ preventScroll: true });
      const [row, id] = await Promise.all([a.ask('board/' + key, { open: true }).catch(() => null), a.uid ? a.ask('clanof/' + key).catch(() => '') : '']);
      const clan = id && CS.readClan(id, await a.ask('clans/' + id, { open: true }).catch(() => null));
      if (this.who.key !== key) return;
      facts.replaceChildren(...[['Best score', row ? num(row.s) : 'None yet'], ...(row ? [['Wave', row.w]] : []), ...(clan ? [['Clan', clan.name]] : [])].map(([k, v]) => this.fact(k, v)));
      if (!row) $('cardzero').hidden = true;
    },
    async report(r) {
      const { account: a } = this.app, { key, name } = this.who, note = $('cardnote');
      $('cardwhy').hidden = true; $('cardgo').hidden = false;
      note.textContent = 'Sending';
      try { await a.ask(`reports/${key}/${a.key}`, { method: 'PUT', body: { r, n: a.name, t: NOW } }); note.textContent = `Thank you. The super admins will look at ${name}.`; $('cardreport').hidden = true; } catch (e) { console.warn(e); note.textContent = CS.refused(e) ? 'You reported them today already.' : 'That did not work. Check your internet and try again.'; }
    },
    /* The same score cannot come back by itself. */
    async zero(key, name) {
      const { account: a } = this.app;
      try {
        const row = await a.ask('board/' + key, { open: true });
        if (row) await a.ask('', { method: 'PATCH', body: { ['board/' + key]: null, ['voided/' + key]: row.s } }).catch((e) => { if (!CS.refused(e)) throw e; return a.ask('board/' + key, { method: 'DELETE' }); });
        this.toast(`The score of ${name} is off the leaderboard`);
        if (this.at === 'leaders') this.boards();
        return true;
      } catch (e) { console.warn(e); return false; }
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    async reportBox() {
      const box = $('reportlist'), note = $('reportnote'), { account: a, app } = this;
      let all;
      try { all = (await a.ask('reports')) || {}; } catch (e) { box.textContent = ''; note.textContent = CS.refused(e) ? 'This part needs the newest rules in Firebase first.' : 'Could not load the reports.'; return; }
      const list = Object.entries(all).map(([key, by]) => ({ key, by: Object.values(by || {}) })).sort((x, y) => y.by.length - x.by.length);
      note.textContent = list.length ? '' : 'Nobody has reported anybody.';
      box.replaceChildren(...list.map(({ key, by }) => {
        const why = CS.REASONS.map((text, i) => [text, by.filter((q) => q.r === i).length]).filter(([, n]) => n).map(([text, n]) => (n > 1 ? `${text} (${n})` : text)).join(', ');
        const look = make('button', { type: 'button', textContent: 'Look' }), done = make('button', { type: 'button', textContent: 'Done', className: 'small' });
        look.addEventListener('click', () => { app.sound.wake(); app.menu.tap(); app.menu.playerCard(key, this.nameOf(key)); });
        done.addEventListener('click', async () => { app.menu.tap(); done.disabled = true; try { await a.ask('reports/' + key, { method: 'DELETE' }); this.reportBox(); } catch (e) { done.disabled = false; this.fail(e, note); } });
        look.setAttribute('aria-label', `Look at ${key}`); done.setAttribute('aria-label', `Done with ${key}`);
        return make('li', { className: 'pal' }, make('b', { textContent: this.nameOf(key) }), make('span', { textContent: `${why}. From ${by.slice(0, 3).map((q) => String(q.n)).join(', ')}${by.length > 3 ? ` and ${by.length - 3} more` : ''}.` }), make('em', {}, look, done));
      }));
    },
  });
})();
