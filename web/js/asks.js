/* Camera Shooter - ask everybody. A super admin writes a question with two to four answers, and it stands on the news board.
   Everybody with an account has one vote. Nobody can see who voted for what, only how many.
   It adds to main.js, menu.js, account.js and staff.js.                                                              */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, KEYS = ['a', 'b', 'c', 'd'], DAY = 864e5;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const tidy = (s, long) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, long);
  const FOR = [['1 day', DAY], ['3 days', DAY * 3], ['1 week', DAY * 7]], AFTER = DAY * 3;
  const votes = (n) => (n === 1 ? '1 vote' : `${n.toLocaleString('en')} votes`);

  /* What the database has, as a list: questions that are open first, then what everybody decided in the last three days. */
  CS.readAsks = (all, now = Date.now()) => Object.entries(all && typeof all === 'object' ? all : {}).map(([id, q]) => {
    if (!/^[a-z0-9]{6,12}$/.test(id) || !q || !q.a || !(q.u > now - AFTER)) return null;
    const a = KEYS.filter((k) => tidy(q.a[k], 30)).map((k) => ({ k, text: tidy(q.a[k], 30), n: Math.max(0, Math.floor(+(q.n || {})[k] || 0)) })), sum = a.reduce((s, x) => s + x.n, 0), top = Math.max(...a.map((x) => x.n));
    for (const x of a) { x.part = sum ? x.n / sum : 0; x.wins = top > 0 && x.n === top; }
    return tidy(q.q, 120) && a.length > 1 ? { id, text: tidy(q.q, 120), u: +q.u, t: +q.t || 0, open: q.u > now, a, sum } : null;
  }).filter(Boolean).sort((p, q) => q.open - p.open || q.t - p.t).slice(0, 10);
  /* What came out of it, in one line. */
  CS.askLine = (q) => { const w = q.a.filter((x) => x.wins); return !q.sum ? 'Nobody voted.' : w.length > 1 ? `A tie between ${w.slice(0, -1).map((x) => x.text).join(', ')} and ${w[w.length - 1].text}.` : `${w[0].text} wins.`; };

  (CS.ADDONS = CS.ADDONS || []).push({
    asksHeard(all) { this.asks = CS.readAsks(all); },
    /* What you voted, kept on this phone. The database knows it too, for when you log in somewhere else. */
    votes(key = this.account.key) { return key ? CS.store.json('cs2voted', {})[key] || {} : {}; },
    voted(id, k) {
      const { key } = this.account, all = CS.store.json('cs2voted', {}), mine = { ...all[key], [id]: k }, ids = Object.keys(mine);
      for (const old of ids.slice(0, Math.max(0, ids.length - 40))) delete mine[old];
      CS.store.set('cs2voted', JSON.stringify({ ...all, [key]: mine }));
    },
    /* '' when it worked, or what went wrong. The vote and the number go up together, or not at all. */
    async vote(q, k) {
      const { account: a } = this, { key } = a;
      if (!key) return 'Log in to vote.';
      try {
        await a.ask('', { method: 'PATCH', body: { [`voted/${q.id}/${key}`]: k, [`asks/${q.id}/n/${k}`]: { '.sv': { increment: 1 } } } });
        this.voted(q.id, k);
        const x = q.a.find((w) => w.k === k); x.n++; q.sum++;
        const top = Math.max(...q.a.map((w) => w.n)); for (const w of q.a) { w.part = w.n / q.sum; w.wins = w.n === top; }
        return '';
      } catch (e) {
        if (!CS.refused(e)) return 'That did not work. Try again.';
        /* You voted already, on another phone. */
        const before = await a.ask(`voted/${q.id}/${key}`).catch(() => null);
        if (KEYS.includes(before)) { this.voted(q.id, before); return 'You voted already.'; }
        return q.u <= Date.now() ? 'The voting is over.' : 'You cannot vote on this one.';
      }
    },
  });

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    /* The question that still waits for your vote. */
    openAsk() { const { app } = this, mine = app.votes(); return (app.asks || []).find((q) => q.open && !mine[q.id]); },
    askRows() {
      const { app } = this, mine = app.votes(), { key } = app.account;
      return (app.asks || []).map((q) => {
        const my = mine[q.id], choose = q.open && key && !my, li = make('li', { className: 'ask' }, make('p', {}, make('b', { textContent: q.text }))), note = make('span', { textContent: '' });
        note.setAttribute('role', 'status');
        li.dataset.ask = q.id;
        if (choose) {
          const box = make('div', { className: q.a.length === 2 ? 'answers pair' : 'answers' }, ...q.a.map((x) => {
            const b = make('button', { type: 'button', textContent: x.text });
            b.addEventListener('click', async () => {
              app.sound.wake(); this.tap();
              for (const w of box.children) w.disabled = true;
              this.askNote = { id: q.id, text: await app.vote(q, x.k) };
              this.newsBar(); if (this.at === 'news') this.newsBoard();
            });
            return b;
          }));
          li.append(box);
        } else li.append(make('ol', { className: 'answers' }, ...q.a.map((x) => {
          const row = make('li', { className: (my === x.k ? 'mine ' : '') + (x.wins && !q.open ? 'wins' : '') }, make('b', { textContent: x.text }), make('em', { textContent: `${Math.round(x.part * 100)}%` }), make('i'));
          row.style.setProperty('--part', x.part.toFixed(3));
          row.title = votes(x.n);
          return row;
        })));
        const said = this.askNote && this.askNote.id === q.id ? this.askNote.text : '';
        note.textContent = said || (q.open ? `${choose ? 'Tap your answer. ' : my ? 'Thank you for your vote. ' : ''}${votes(q.sum)}, ${CS.leftOf(q.u)} left` : `The voting is over. ${CS.askLine(q)} ${q.sum ? votes(q.sum) + '.' : ''}`);
        li.append(note);
        if (q.open && !key) { const b = make('button', { type: 'button', className: 'main', textContent: 'Log in to vote' }); b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.open('account'); }); li.append(b); }
        return li;
      });
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    askBox() {
      const box = $('askfor'), { app } = this;
      if (!box.children.length) {
        this.askTime = 1;
        FOR.forEach(([name], i) => { const b = make('button', { type: 'button', textContent: name }); b.dataset.v = String(i); b.setAttribute('role', 'radio'); box.append(b); });
        app.menu.choice(box, () => String(this.askTime), (v) => { this.askTime = +v; });
        $('askanswers').append(...KEYS.map((k, i) => { const e = make('input', { type: 'text', maxLength: 30, placeholder: `Answer ${i + 1}${i > 1 ? ' (optional)' : ''}`, autocomplete: 'off' }); e.setAttribute('aria-label', `Answer ${i + 1}`); return e; }));
        $('askform').addEventListener('submit', (e) => { e.preventDefault(); app.sound.wake(); app.menu.tap(); this.askSend(); });
      }
      this.askList();
    },
    async askList() {
      const { app } = this, note = $('asknote');
      let all;
      try { all = await this.account.ask('asks', { open: true }); } catch (e) { note.textContent = CS.refused(e) ? 'This part needs the newest rules in Firebase first.' : 'Could not load the questions.'; $('askgo').disabled = CS.refused(e); return; }
      $('askgo').disabled = false;
      app.asksHeard(all); app.menu.newsBar();
      /* What nobody sees any more goes away for good, together with the votes. */
      for (const [id, q] of Object.entries(all || {})) if (/^[a-z0-9]{6,12}$/.test(id) && !(q && q.u > Date.now() - AFTER)) this.askDrop(id).catch(() => {});
      $('askrows').replaceChildren(...app.asks.map((q) => {
        const act = (name, work) => { const b = make('button', { type: 'button', textContent: name }); b.addEventListener('click', async () => { app.menu.tap(); b.disabled = true; try { await work(); this.askList(); } catch (e) { b.disabled = false; this.fail(e, note); } }); return b; };
        const end = q.open ? act('End it', () => this.account.ask(`asks/${q.id}/u`, { method: 'PUT', body: NOW })) : null, drop = act('Delete', () => this.askDrop(q.id));
        return make('li', {}, make('b', { textContent: q.text }), make('span', { textContent: `${q.a.map((x) => `${x.text}: ${x.n}`).join(', ')}. ${q.open ? CS.leftOf(q.u) + ' left' : 'Over'}` }), make('div', { className: 'two' }, ...(end ? [end] : []), drop));
      }));
    },
    askDrop(id) { return this.account.ask('', { method: 'PATCH', body: { ['asks/' + id]: null, ['voted/' + id]: null } }); },
    async askSend() {
      const text = tidy($('asktext').value, 120), said = [...$('askanswers').children].map((e) => tidy(e.value, 30)).filter(Boolean), note = $('asknote'), go = $('askgo');
      if (!text) { note.textContent = 'Write a question first.'; return; }
      if (said.length < 2) { note.textContent = 'A question needs two answers or more.'; return; }
      if (new Set(said.map((s) => s.toLowerCase())).size < said.length) { note.textContent = 'Two answers are the same.'; return; }
      go.disabled = true;
      try {
        await this.account.ask('asks/' + CS.newId(8), { method: 'PUT', body: { q: text, a: Object.fromEntries(said.map((s, i) => [KEYS[i], s])), u: Date.now() + FOR[this.askTime][1], t: NOW } });
        for (const e of [$('asktext'), ...$('askanswers').children]) e.value = '';
        note.textContent = 'Everybody can vote within five minutes.'; this.askList();
      } catch (e) { go.disabled = false; this.fail(e, note); }
    },
  });
})();
