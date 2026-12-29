/* Camera Shooter - events for everybody: double coins, a boss day, moon jump. A super admin starts them in the
   super admin bar, and every game looks now and then whether one is on. It adds to main.js, menu.js and staff.js. */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  CS.EVENTS = {
    coins: { name: 'Double coins', text: 'Everybody earns twice the coins.' },
    boss: { name: 'Boss day', text: 'A boss comes in every second wave.' },
    moon: { name: 'Moon jump', text: 'Everybody jumps as high as on the moon.' },
  };
  const PLAIN = Object.keys(CS.EVENTS);
  /* The holidays (days.js). The other word of each is not one to start: it keeps it off on the days it would come by itself. */
  for (const id of CS.FEAST_IDS) { const { name, text, off } = CS.FEASTS[id]; CS.EVENTS[id] = { name, text }; CS.EVENTS[off] = { name: '', text: '' }; }
  const SHOWN = Object.keys(CS.EVENTS).filter((k) => CS.EVENTS[k].name);
  /* For how long. The weekend ends when Monday begins. */
  const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return +d; };
  const TIMES = [['1 hour', () => Date.now() + 36e5], ['1 day', () => Date.now() + 864e5], ['Until Monday', monday], ['1 week', () => Date.now() + 6048e5]];
  CS.until = (t) => { const d = new Date(t), day = new Date(); const h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; if (d.toDateString() === day.toDateString()) return h; if (!d.getHours() && !d.getMinutes()) return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]; return `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]} ${h}`; };

  (CS.ADDONS = CS.ADDONS || []).push({
    async lookEvents() {
      if (!this.account.on) return;
      clearTimeout(this.eventsT);
      this.eventsT = setTimeout(() => this.lookEvents(), 3e5);
      if (document.hidden && this.events) return;
      this.lookNews();
      try { this.heard(await this.account.ask('events', { open: true })); } catch (e) { if (e.status) this.events = null; }
    },
    heard(all) {
      this.events = {};
      for (const k in CS.EVENTS) { const u = all && all[k] && +all[k].u; if (u > Date.now()) this.events[k] = { u }; }
      this.feast();
      if (this.menu.at === 'home') this.menu.record();
    },
    eventOn(k) { const q = this.events && this.events[k]; return Boolean(q) && q.u > Date.now(); },
    get twist() { return ['boss', 'moon'].filter((k) => this.eventOn(k)).join(' '); },
    /* A holiday needs no line: the greeting and the lights say it. */
    get eventLine() { const on = SHOWN.filter((k) => !CS.FEASTS[k] && this.eventOn(k)); return on.length ? on.map((k) => `${CS.EVENTS[k].name} until ${CS.until(this.events[k].u)}`).join('. ') + '.' : ''; },
    /* Coins are worked out from what you did. While double coins are on, whatever comes in is put on top once more. */
    bank() {
      const { set } = this, now = CS.playedCoins(this.progress()), more = now - this.paidAt;
      if (more > 0 && this.eventOn('coins')) set.more.bonus = (set.more.bonus || 0) + more;
      this.paidAt = now;
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    eventBox() {
      const box = $('eventtime');
      if (!box.children.length) {
        this.eventFor = 1;
        TIMES.forEach(([name], i) => { const b = make('button', { type: 'button', textContent: name }); b.setAttribute('role', 'radio'); b.addEventListener('click', () => { this.eventFor = i; this.app.menu.tap(); this.eventRows(); }); box.append(b); });
      }
      this.eventRows();
      this.app.lookEvents().then(() => this.eventRows());
    },
    eventRows() {
      const { app } = this;
      [...$('eventtime').children].forEach((b, i) => b.setAttribute('aria-checked', i === this.eventFor));
      $('eventnote').textContent = app.events === null ? 'This part needs the newest rules in Firebase first.' : 'Everybody gets it within five minutes. It stops by itself.';
      const row = (k) => {
        const q = CS.EVENTS[k], feast = CS.FEASTS[k], on = feast ? app.feastNow === k : app.eventOn(k), byItself = Boolean(feast) && on && !app.eventOn(k), go = make('button', { type: 'button', textContent: on ? 'Stop' : 'Start', className: on ? '' : 'main', disabled: app.events === null });
        go.setAttribute('aria-label', `${go.textContent} ${q.name}`);
        go.addEventListener('click', async () => {
          app.menu.tap(); go.disabled = true;
          try {
            const u = Math.round(TIMES[this.eventFor][1]()), put = (id, until) => this.account.ask('events/' + id, until ? { method: 'PUT', body: { u: until, by: this.account.key, t: NOW } } : { method: 'DELETE' }), now = { ...app.events };
            if (feast) {
              /* On its own days it would come back by itself, so say that it should not. */
              const off = on && feast.on(new Date()) ? Date.now() + 8 * 864e5 : 0; if (off || app.eventOn(feast.off)) { await put(feast.off, off); now[feast.off] = off ? { u: off } : undefined; }
              /* One holiday at a time. */
              if (!on) for (const id of CS.FEAST_IDS) if (id !== k && app.eventOn(id)) { await put(id, 0); now[id] = undefined; }
            }
            await put(k, on ? 0 : u);
            now[k] = on ? undefined : { u };
            app.events = now;
            app.feast();
            app.menu.toast(on ? `${q.name} is over` : `${q.name} is on until ${CS.until(u)}`);
            this.eventRows();
          } catch (e) { go.disabled = false; if (feast && (e.status === 401 || e.status === 403)) $('eventnote').textContent = 'The switch for holidays needs the newest rules in Firebase first.'; else this.fail(e, $('eventnote')); }
        });
        return make('li', { className: on ? 'on' : '' }, make('b', { textContent: q.name }), make('span', { textContent: byItself ? `On by itself ${feast.when}.` : on ? `On until ${CS.until(app.events[k].u)}` : feast ? `${q.text} Comes by itself ${feast.when}.` : q.text }), go);
      };
      $('eventlist').replaceChildren(...PLAIN.map(row), make('li', { className: 'heading' }, make('h4', { textContent: 'Holidays' }), make('span', { textContent: 'Each comes with its own look for every map, ten hidden things to find, a present, and things in the shop. One at a time.' })), ...CS.FEAST_IDS.map(row));
    },
  });
})();
