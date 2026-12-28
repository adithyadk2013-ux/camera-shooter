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
      try { this.heard(await this.account.ask('events', { open: true })); } catch (e) { if (e.status) this.events = null; }
    },
    heard(all) {
      this.events = {};
      for (const k in CS.EVENTS) { const u = all && all[k] && +all[k].u; if (u > Date.now()) this.events[k] = { u }; }
      if (this.menu.at === 'home') this.menu.record();
    },
    eventOn(k) { const q = this.events && this.events[k]; return Boolean(q) && q.u > Date.now(); },
    get twist() { return ['boss', 'moon'].filter((k) => this.eventOn(k)).join(' '); },
    get eventLine() { const on = Object.keys(CS.EVENTS).filter((k) => this.eventOn(k)); return on.length ? on.map((k) => `${CS.EVENTS[k].name} until ${CS.until(this.events[k].u)}`).join('. ') + '.' : ''; },
    /* Coins are worked out from what you did. While double coins are on, whatever comes in is put on top once more. */
    bank() {
      const { set } = this, now = CS.earnedCoins(this.progress()) - (set.more.bonus || 0), more = now - this.paidAt;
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
      $('eventlist').replaceChildren(...Object.entries(CS.EVENTS).map(([k, q]) => {
        const on = app.eventOn(k), go = make('button', { type: 'button', textContent: on ? 'Stop' : 'Start', className: on ? '' : 'main', disabled: app.events === null });
        go.setAttribute('aria-label', `${go.textContent} ${q.name}`);
        go.addEventListener('click', async () => {
          app.menu.tap(); go.disabled = true;
          try {
            const u = Math.round(TIMES[this.eventFor][1]());
            await this.account.ask('events/' + k, on ? { method: 'DELETE' } : { method: 'PUT', body: { u, by: this.account.key, t: NOW } });
            app.menu.toast(on ? `${q.name} is over` : `${q.name} is on until ${CS.until(u)}`);
            app.events = { ...app.events, [k]: on ? undefined : { u } };
            this.eventRows();
          } catch (e) { go.disabled = false; this.fail(e, $('eventnote')); }
        });
        return make('li', { className: on ? 'on' : '' }, make('b', { textContent: q.name }), make('span', { textContent: on ? `On until ${CS.until(app.events[k].u)}` : q.text }), go);
      }));
    },
  });
})();
