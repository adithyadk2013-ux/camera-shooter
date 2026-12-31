/* Camera Shooter - how many people play, and which maps and modes they like.
   Every phone counts its own games and adds them to one number for the day. Only counts: no names, no accounts, nothing about
   who it was. The owner sees them in the super admin bar. A day is the same for everybody, wherever they are (UTC).
   It adds to main.js, menu.js and staff.js.                                                                               */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), DAY = 864e5, WAIT = 20000, KEEP = 100;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const today = () => Math.floor(Date.now() / DAY), many = (n, one, more = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : more}`;
  /* Nobody has played on this phone before. Asked now, before the game keeps anything. */
  const fresh = !CS.store.json('cs2', null);

  CS.modeKey = (opt) => opt.testing || opt.mode === 'range' ? '' : opt.cup ? 'cup' : opt.mode === 'survival' ? opt.play || 'waves' : opt.mode === 'team' ? opt.kind : opt.mode;
  CS.placeKey = (world) => world === 'camera' ? 'room' : CS.isMade(world) ? 'made' : world;
  /* books: what still has to be sent, one for each day. */
  CS.countIn = (books, day, map, mode, who = {}) => {
    const list = books.filter((b) => b && b.d >= day - 1 && b.d <= day).map((b) => ({ ...b, m: { ...b.m }, k: { ...b.k } }));
    let b = list.find((q) => q.d === day);
    if (!b) list.push((b = { d: day, p: 0, n: 0, g: 0, m: {}, k: {} }));
    b.g++; b.m[map] = (b.m[map] || 0) + 1; b.k[mode] = (b.k[mode] || 0) + 1;
    if (who.first) b.p = 1;
    if (who.fresh) b.n = 1;
    return list;
  };
  /* One day as the database wants it: every number goes up by what this phone has. */
  CS.countBody = (b) => {
    const up = (n) => ({ '.sv': { increment: Math.min(50, n) } }), out = { d: b.d };
    for (const k of ['p', 'n', 'g']) if (b[k]) out[k] = up(b[k]);
    for (const k of ['m', 'k']) for (const [id, n] of Object.entries(b[k])) if (/^[a-z]{2,12}$/.test(id) && n > 0) out[`${k}/${id}`] = up(n);
    return out;
  };

  /* All days from `from` to `to`, also the ones on which nobody played. */
  CS.readNumbers = (all, to = today(), days = 30) => {
    const num = (v) => Math.max(0, Math.floor(+v || 0)), sums = { p: 0, n: 0, g: 0, m: {}, k: {} };
    const list = Array.from({ length: days }, (_, i) => { const d = to - days + 1 + i, q = (all || {})[d] || {}, out = { d, p: num(q.p), n: num(q.n), g: num(q.g) }; for (const k of ['p', 'n', 'g']) sums[k] += out[k]; for (const k of ['m', 'k']) for (const [id, v] of Object.entries(q[k] || {})) sums[k][id] = (sums[k][id] || 0) + num(v); return out; });
    const rank = (o) => Object.entries(o).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    return { list, sums, maps: rank(sums.m), modes: rank(sums.k) };
  };

  (CS.ADDONS = CS.ADDONS || []).push({
    /* A game counts when it has gone on for a little while. Tests by a computer do not count. */
    countGame(opt, game) {
      const mode = CS.modeKey(opt);
      if (!mode || !this.account.on || (navigator.webdriver && !CS.countTests)) return;
      setTimeout(() => {
        if (this.game !== game || this.idle) return;
        const day = today(), first = CS.store.json('cs2day', 0) !== day, isNew = first && fresh && !CS.store.json('cs2day', 0);
        CS.store.set('cs2count', JSON.stringify(CS.countIn(CS.store.json('cs2count', []), day, CS.placeKey(opt.world), mode, { first, fresh: isNew })));
        CS.store.set('cs2day', String(day));
        this.sendCounts();
      }, CS.countTests || WAIT);
    },
    async sendCounts() {
      if (this.counting || this.countOff || !this.account.on) return;
      const books = CS.store.json('cs2count', []), day = today(), b = books.find((q) => q && q.d >= day - 1);
      if (!b) { if (books.length) CS.store.set('cs2count', '[]'); return; }
      this.counting = true;
      /* Taken off the list first: a number that got lost is better than one that counts twice. */
      CS.store.set('cs2count', JSON.stringify(books.filter((q) => q !== b && q && q.d >= day - 1)));
      try { await this.account.ask('numbers/' + b.d, { method: 'PATCH', open: true, body: CS.countBody(b) }); } catch (e) {
        /* Rules from before do not know the numbers. */
        if (e.status) this.countOff = true;
      }
      this.counting = false;
      if (!this.countOff && CS.store.json('cs2count', []).length) this.sendCounts();
    },
  });

  /* ---------- the page of the owner ---------- */
  const NAMES = { made: 'Maps from the map maker', room: 'Your own room, with the camera' };
  const mapName = (id) => NAMES[id] || (CS.MAPS[id] ? CS.MAPS[id].name : id), modeName = (id) => (CS.MODES.find((m) => m.id === id) || { name: id }).name;
  const date = (d, how = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d * DAY + DAY / 2).toLocaleDateString('en-GB', { timeZone: 'UTC', ...how });
  /* The top of a scale: 1, 2 or 5 with zeros behind it. */
  CS.roundUp = (n) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, n))); return Math.max(2, [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= n && v % 2 === 0) || 10 * p); };

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    /* Only the owner, not the super admins they added. */
    numbersBox() {
      const b = $('tonumbers');
      b.hidden = Boolean(this.added);
      if (this.numbersReady) return;
      this.numbersReady = true; this.numDays = 30;
      b.addEventListener('click', () => { this.app.sound.wake(); this.app.menu.tap(); this.app.menu.open('numbers'); });
      const box = $('numdays');
      for (const n of [7, 30, 90]) { const q = make('button', { type: 'button', textContent: `${n} days` }); q.dataset.v = String(n); q.setAttribute('role', 'radio'); box.append(q); }
      this.app.menu.choice(box, () => String(this.numDays), (v) => { this.numDays = +v; if (this.numbers) this.numDraw(); });
    },
    async numbersPage() {
      const note = $('numnote'), { account: a } = this;
      if (this.added || !this.numbersReady) { this.app.menu.show('settings'); return; }
      note.textContent = this.numbers ? '' : 'Loading';
      $('numbody').hidden = !this.numbers;
      if (this.numbers) this.numDraw();
      try { this.numbers = (await a.ask('numbers')) || {}; } catch (e) { note.textContent = CS.refused(e) ? 'This part needs the newest rules in Firebase first.' : 'Could not load the numbers.'; return; }
      note.textContent = Object.keys(this.numbers).length ? '' : 'Nobody has been counted yet. The counting starts with version 4.3 of the game.';
      $('numbody').hidden = !Object.keys(this.numbers).length;
      for (const d of Object.keys(this.numbers)) if (+d < today() - KEEP) a.ask('numbers/' + d, { method: 'DELETE' }).catch(() => {});
      this.numDraw();
    },
    numDraw() {
      const day = today(), now = CS.readNumbers(this.numbers, day, 2).list, r = CS.readNumbers(this.numbers, day, this.numDays), [was, is] = now;
      const tile = (k, name) => make('div', {}, make('dt', { textContent: name }), make('dd', { textContent: is[k].toLocaleString('en') }), make('small', { textContent: `Yesterday ${was[k].toLocaleString('en')}` }));
      $('numtoday').replaceChildren(tile('p', 'Players'), tile('g', 'Games'), tile('n', 'New players'));
      $('numline').textContent = r.sums.g ? `In ${this.numDays} days: ${many(r.sums.g, 'game')}, ${many(r.sums.n, 'new player')}.` : `Nobody played in the last ${this.numDays} days.`;
      this.numChart(r.list);
      $('numclock').textContent = `A new day starts at ${new Date(day * DAY).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} your time.`;
      this.numBars($('nummaps'), r.maps, mapName); this.numBars($('nummodes'), r.modes, modeName);
      $('numtable').replaceChildren(make('tr', {}, ...['Day', 'People', 'New', 'Games'].map((t) => make('th', { textContent: t, scope: 'col' }))), ...r.list.slice().reverse().map((q) => make('tr', {}, make('th', { textContent: date(q.d), scope: 'row' }), ...[q.p, q.n, q.g].map((n) => make('td', { textContent: n.toLocaleString('en') })))));
    },
    /* One column for each day. Touch it, or use the arrow keys, to read a day. */
    numChart(list) {
      const box = $('numcols'), top = CS.roundUp(Math.max(...list.map((q) => q.p))), says = $('numsay'), usual = () => { says.replaceChildren('Touch a day to read it'); for (const c of box.children) c.classList.remove('on'); };
      $('numtop').textContent = top.toLocaleString('en'); $('nummid').textContent = (top / 2).toLocaleString('en');
      box.replaceChildren(...list.map((q) => { const c = make('i'); c.style.setProperty('--h', (q.p / top).toFixed(4)); if (!q.p) c.className = 'none'; return c; }));
      box.setAttribute('aria-label', `People who played on each of the last ${list.length} days. The table below has all numbers.`);
      const pick = (i) => { this.numAt = i = Math.max(0, Math.min(list.length - 1, i)); [...box.children].forEach((c, n) => c.classList.toggle('on', n === i)); says.replaceChildren(make('b', { textContent: many(list[i].p, 'person', 'people') }), `, ${many(list[i].g, 'game')} on ${date(list[i].d, { weekday: 'short', day: 'numeric', month: 'long' })}`); };
      box.classList.toggle('many', list.length > 40);
      box.onpointermove = box.onpointerdown = (e) => { const r = box.getBoundingClientRect(); pick(Math.floor(((e.clientX - r.left) / r.width) * list.length)); };
      box.onpointerleave = (e) => { if (e.pointerType === 'mouse') usual(); };
      box.onfocus = () => pick(list.length - 1); box.onblur = usual;
      box.onkeydown = (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); pick(this.numAt + by); } };
      $('numfrom').textContent = date(list[0].d, { day: 'numeric', month: 'short' }); $('numto').textContent = 'Today';
      usual();
    },
    numBars(box, list, name, all = false) {
      const most = list.length ? list[0][1] : 1, some = all ? list : list.slice(0, 8), more = list.length - some.length;
      box.replaceChildren(...some.map(([id, n]) => { const li = make('li', {}, make('span', { textContent: name(id) }), make('i'), make('b', { textContent: n.toLocaleString('en') })); li.style.setProperty('--part', (n / most).toFixed(4)); li.title = many(n, 'game'); return li; }));
      const go = box.nextElementSibling;
      go.hidden = !more; go.textContent = `Show ${more} more`;
      go.onclick = () => { this.app.menu.tap(); this.numBars(box, list, name, true); };
    },
  });
})();
