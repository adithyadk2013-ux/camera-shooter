/* Camera Shooter - the admin bar and the super admin bar, at the bottom of Settings.
   An admin gives guns to players. The super admin sees who the admins are, takes their access away or gives it
   back, bans players, and switches the whole admin bar on and off. One account is the owner, and only the owner
   adds more super admins. Firebase checks the passwords and who may do what
   (online/database.rules.json), so nothing here can be opened by changing the page.                          */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' };
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const hash = async (pass) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('camera-shooter:' + pass)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const refused = (e) => e.status === 401 || e.status === 403, many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const PROBLEM = 'That did not work. Check your internet and try again.', NAME = /^[a-z0-9_]{3,12}$/;
  const SCREEN = { admin: 'admin', boss: 'chief' };
  const GIVE = CS.WEAPON_IDS.filter((id) => CS.locked(id) && !CS.WEAPONS[id].hidden);

  CS.Staff = class Staff {
    constructor(app) {
      this.app = app;
      this.want = 'admin';
      this.rank = { key: '', kind: '' };
      this.shut();
      const click = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); app.menu.tap(); fn(); });
      $('staffdoors').hidden = !app.account.on;
      click('adminbar', () => this.door('admin'));
      click('superbar', () => this.door('boss'));
      click('toadmin', () => app.menu.open('admin'));
      click('give', () => this.give());
      $('staffshow').addEventListener('change', (e) => { $('staffpass').type = e.target.checked ? 'text' : 'password'; });
      $('staffform').addEventListener('submit', (e) => { e.preventDefault(); app.sound.wake(); app.menu.tap(); this.enter(); });
      $('findplayer').addEventListener('input', () => this.names());
      $('findplayer').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = $('playerlist').querySelector('button'); if (b) b.click(); } });
      $('findban').addEventListener('input', () => this.bans());
      $('findchief').addEventListener('input', () => this.pick());
      $('barswitch').addEventListener('change', (e) => this.flip(e.target.checked));
    }
    get account() { return this.app.account; }
    /* Which bars are open, until the game is closed or somebody else logs in. */
    shut() { this.open = { key: '', admin: false, boss: false }; this.picked = new Set(); this.guns = new Set(); this.people = new Map(); this.gifts = {}; }
    can(kind) { if (this.open.key !== this.account.key) { this.shut(); this.open.key = this.account.key; } return Boolean(this.account.key) && (this.open[kind] || (kind === 'admin' && this.open.boss)); }

    /* Only super admins get to see that button. Firebase says who they are. owner: the one with the password. chief: added by the owner. */
    async peek() {
      const { account: a } = this, { key } = a, show = () => { $('superbar').hidden = !this.rank.kind; };
      const may = async (at) => { try { return [await a.ask(at)]; } catch (e) { if (refused(e)) return null; throw e; } };
      if (this.rank.key !== key) this.rank = { key, kind: '' };
      show();
      if (!key) return;
      try {
        const added = await may('staff/chiefs/' + key), kind = added && added[0] === true ? 'chief' : (await may('staff/owner')) ? 'owner' : '';
        if (a.key === key) { this.rank = { key, kind }; show(); }
      } catch (e) { console.warn(e); }
    }
    get added() { return this.rank.kind === 'chief' && this.rank.key === this.account.key; }

    /* ---------- the password ---------- */
    /* An added super admin needs no password: the account is enough. */
    door(kind) { this.want = kind; this.can(kind); if (this.added) this.open.boss = true; this.app.menu.open(this.can(kind) ? SCREEN[kind] : 'staff'); }
    ask() {
      const boss = this.want === 'boss', inn = Boolean(this.account.key);
      $('stafftitle').textContent = boss ? 'Super admin' : 'Admin';
      $('staffline').textContent = !inn ? 'Log in to your account first. Then come back here.' : boss ? 'This bar is only for the super admin.' : 'Type the admin password. With it you can give guns to players.';
      $('staffform').hidden = !inn; $('stafflogin').hidden = inn;
      $('staffnote').textContent = $('staffpass').value = '';
      $('staffshow').checked = false; $('staffpass').type = 'password';
    }
    async enter() {
      const { account: a, want } = this, pass = $('staffpass').value, go = $('staffgo'), note = $('staffnote'), key = a.key;
      if (go.disabled) return;
      if (!pass) { note.textContent = 'Type the password.'; return; }
      go.disabled = true; note.textContent = '';
      let bad = '';
      try { bad = await this.check(want, key, await hash(pass)); } catch (e) { console.warn(e); bad = PROBLEM; }
      go.disabled = false;
      if (this.app.menu.at !== 'staff' || a.key !== key) return;
      note.textContent = bad;
      if (bad) return;
      $('staffpass').value = '';
      this.can(want);
      this.open[want] = true;
      this.app.menu.show(SCREEN[want]);
    }
    /* Resolves to '' when the bar may open, or to why not. */
    async check(kind, key, k) {
      const { account: a } = this;
      const state = await this.state(key);
      if (state === 'new') return 'The admin bars are not switched on yet.';
      try {
        if (kind === 'boss') await a.ask('staff/owner', { method: 'PUT', body: { n: key, k, t: NOW } });
        else if (state === 'barred') return 'The super admin took your access away.';
        else await a.ask('staff/admins/' + key, { method: 'PUT', body: { k, t: NOW } });
      } catch (e) {
        if (!refused(e)) throw e;
        return kind === 'boss' ? 'Wrong password, or this account may not open it.' : 'Wrong password.';
      }
      return state === 'off' && kind === 'admin' ? 'The super admin switched the admin bar off for now.' : '';
    }
    /* new: Firebase does not know about admins yet. barred: thrown out. off: nobody may, except the super admin. */
    async state(key = this.account.key) {
      try { const [on, barred] = await Promise.all([this.account.ask('staff/on'), this.account.ask('staff/barred/' + key)]); return barred ? 'barred' : on === false ? 'off' : 'on'; } catch (e) { if (refused(e)) return 'new'; throw e; }
    }
    /* Something was refused while a bar was open: say why, and close it. */
    async fail(e, note) {
      console.warn(e);
      if (!refused(e)) { note.textContent = PROBLEM; return; }
      const state = await this.state().catch(() => 'on'), lost = this.added;
      this.shut();
      if (lost) this.rank = { key: '', kind: '' };
      this.app.menu.toast(lost ? 'You are not a super admin any more.' : state === 'barred' ? 'The super admin took your access away.' : state === 'off' ? 'The super admin switched the admin bar off.' : 'That was not allowed.');
      if (['admin', 'chief'].includes(this.app.menu.at)) this.app.menu.back();
    }

    /* ---------- giving guns ---------- */
    async admin() {
      if (!this.can('admin')) { this.app.menu.show('staff'); return; }
      const note = $('givenote'), { account: a } = this;
      $('findplayer').value = '';
      note.textContent = 'Loading';
      this.armory(); this.names(); this.given();
      try {
        const [people, gifts, board] = await Promise.all([a.ask('people'), a.ask('gifts'), a.board(100).catch(() => [])]);
        for (const r of board) if (NAME.test(r.key)) this.people.set(r.key, { name: r.name, t: r.t });
        for (const [k, p] of Object.entries(people || {})) this.people.set(k, { name: String(p.n), t: +p.t || 0 });
        this.gifts = gifts || {};
        note.textContent = '';
        this.names(); this.given(); this.button();
      } catch (e) { this.fail(e, note); }
    }
    /* Everybody who has an account, newest first. A name that is not there can be typed. */
    names() {
      const box = $('playerlist'), typed = $('findplayer').value.trim().toLowerCase(), all = new Map(this.people);
      for (const k of this.picked) if (!all.has(k)) all.set(k, { name: k, t: Infinity });
      const rows = [...all].filter(([k]) => k.includes(typed)).sort((x, y) => this.picked.has(y[0]) - this.picked.has(x[0]) || y[1].t - x[1].t).slice(0, 60);
      if (NAME.test(typed) && !typed.startsWith('guest') && !all.has(typed)) rows.push([typed, { name: typed, extra: true }]);
      box.replaceChildren(...rows.map(([k, p]) => {
        const b = make('button', { type: 'button', textContent: p.extra ? `Add ${p.name}` : p.name });
        b.setAttribute('aria-pressed', this.picked.has(k));
        b.addEventListener('click', () => { this.app.menu.tap(); if (this.picked.has(k)) this.picked.delete(k); else this.picked.add(k); if (p.extra) $('findplayer').value = ''; if (p.extra) this.names(); else b.setAttribute('aria-pressed', this.picked.has(k)); this.button(); });
        return b;
      }));
      $('noplayer').hidden = rows.length > 0;
      this.button();
    }
    armory() {
      const { pics } = this.app;
      $('gunlist').replaceChildren(...GIVE.map((id) => {
        const b = make('button', { type: 'button' }, make('img', { src: pics[id], alt: '' }), make('span', { textContent: CS.WEAPONS[id].name }));
        b.setAttribute('aria-pressed', this.guns.has(id));
        b.addEventListener('click', () => { this.app.menu.tap(); if (this.guns.has(id)) this.guns.delete(id); else this.guns.add(id); b.setAttribute('aria-pressed', this.guns.has(id)); this.button(); });
        return b;
      }));
    }
    button() {
      const p = this.picked.size, g = this.guns.size, go = $('give');
      go.disabled = !p || !g || Boolean(this.busy);
      go.textContent = !p ? 'Choose a player' : !g ? 'Choose a gun' : `Give ${many(g, 'gun')} to ${p === 1 ? this.nameOf([...this.picked][0]) : many(p, 'player')}`;
    }
    nameOf(k) { const p = this.people.get(k); return p ? p.name : k; }
    async give() {
      const { account: a } = this, note = $('givenote'), all = {}, by = a.key;
      for (const k of this.picked) for (const id of this.guns) if (!(this.gifts[k] || {})[id]) all[`${k}/${id}`] = { by, t: NOW };
      const n = Object.keys(all).length;
      if (!n) { note.textContent = 'They have that already.'; return; }
      this.busy = true; this.button();
      try {
        await a.ask('gifts', { method: 'PATCH', body: all });
        for (const at of Object.keys(all)) { const [k, id] = at.split('/'); this.gifts[k] = { ...this.gifts[k], [id]: { by, t: Date.now() } }; }
        note.textContent = `Done. ${this.picked.size === 1 ? this.nameOf([...this.picked][0]) + ' gets it' : 'They get it'} within a minute, or the next time they open the game.`;
        this.picked.clear(); this.guns.clear();
        this.armory(); this.names(); this.given();
        if (all[Object.keys(all).find((at) => at.startsWith(by + '/'))]) a.gifts();
      } catch (e) { await this.fail(e, note); } finally { this.busy = false; this.button(); }
    }
    /* What was given so far, with a way back. */
    given() {
      const rows = Object.entries(this.gifts).flatMap(([k, on]) => Object.entries(on || {}).filter(([id]) => CS.WEAPONS[id]).map(([id, q]) => ({ k, id, by: String(q.by), t: +q.t || 0 }))).sort((x, y) => y.t - x.t);
      $('giftlist').replaceChildren(...rows.slice(0, 200).map(({ k, id, by }) => {
        const b = make('button', { type: 'button', textContent: 'Take back' });
        b.setAttribute('aria-label', `Take the ${CS.WEAPONS[id].name} back from ${this.nameOf(k)}`);
        b.addEventListener('click', async () => {
          this.app.menu.tap(); b.disabled = true;
          try { await this.account.ask(`gifts/${k}/${id}`, { method: 'DELETE' }); delete this.gifts[k][id]; this.given(); if (k === this.account.key) this.account.gifts(); } catch (e) { b.disabled = false; this.fail(e, $('givenote')); }
        });
        return make('li', {}, make('b', { textContent: this.nameOf(k) }), make('span', { textContent: `${CS.WEAPONS[id].name}, from ${this.nameOf(by)}` }), b);
      }));
      $('gifthead').hidden = !rows.length;
    }

    /* ---------- the super admin ---------- */
    async boss() {
      if (!this.can('boss')) { this.app.menu.show('staff'); return; }
      const note = $('bossnote'), { account: a } = this;
      note.textContent = 'Loading';
      $('adminlist').textContent = '';
      try {
        /* Rules from before there could be more super admins do not know about them. */
        const [on, admins, barred, gifts, people, bans, board, chiefs, owner] = await Promise.all([...['staff/on', 'staff/admins', 'staff/barred', 'gifts', 'people', 'bans'].map((p) => a.ask(p)), a.board(100).catch(() => []), a.ask('staff/chiefs').catch((e) => { if (refused(e) && !this.added) return false; throw e; }), this.added ? a.ask('staff/owner/n') : a.key]);
        for (const r of board) if (NAME.test(r.key)) this.people.set(r.key, { name: r.name, t: r.t });
        for (const [k, p] of Object.entries(people || {})) this.people.set(k, { name: String(p.n), t: +p.t || 0 });
        this.gifts = gifts || {};
        this.team = { admins: admins || {}, barred: barred || {}, bans: bans || {}, chiefs: chiefs || {}, owner };
        $('barswitch').checked = on !== false;
        $('findban').value = $('findchief').value = '';
        $('chiefs').hidden = chiefs === false;
        this.admins(); this.chiefs(); this.bans(); this.eventBox(); this.mapBox();
      } catch (e) { this.fail(e, note); }
    }
    admins() {
      const { admins, barred, chiefs, owner } = this.team, me = this.account.key, names = [...new Set([...Object.keys(admins), ...Object.keys(barred)])].filter((k) => k !== me && k !== owner && !chiefs[k]).sort();
      const gave = (k) => Object.values(this.gifts).reduce((s, on) => s + Object.values(on || {}).filter((q) => q.by === k).length, 0);
      $('bossnote').textContent = names.length ? '' : 'Nobody else has opened the admin bar yet.';
      $('adminlist').replaceChildren(...names.map((k) => {
        const out = Boolean(barred[k]);
        /* Only the owner gives access back. */
        if (out && this.added) return make('li', { className: 'out' }, make('b', { textContent: this.nameOf(k) }), make('span', { textContent: `No access. Only ${this.nameOf(owner)} can let them back in.` }), make('i'));
        const b = make('button', { type: 'button', textContent: out ? 'Let back in' : 'Take access away', className: out ? '' : 'main' });
        b.addEventListener('click', async () => {
          this.app.menu.tap(); b.disabled = true;
          try { await this.account.ask('staff/barred/' + k, out ? { method: 'DELETE' } : { method: 'PUT', body: true }); if (out) delete barred[k]; else barred[k] = true; this.admins(); } catch (e) { b.disabled = false; this.fail(e, $('bossnote')); }
        });
        return make('li', { className: out ? 'out' : '' }, make('b', { textContent: this.nameOf(k) }), make('span', { textContent: out ? 'No access' : `Admin, gave ${many(gave(k), 'gun')}` }), b);
      }));
    }
    /* The other super admins. Only the owner can change this list. */
    chiefs() {
      const { chiefs, owner } = this.team, mine = !this.added;
      const row = (k, text, more = make('i')) => make('li', {}, make('b', { textContent: this.nameOf(k) }), make('span', { textContent: text }), more);
      $('chieflist').replaceChildren(...(mine ? [] : [row(owner, 'The owner')]), ...Object.keys(chiefs).sort().map((k) => {
        if (!mine) return row(k, k === this.account.key ? 'Super admin, you' : 'Super admin');
        const b = make('button', { type: 'button', textContent: 'Remove' });
        b.setAttribute('aria-label', `Remove ${this.nameOf(k)} as super admin`);
        b.addEventListener('click', async () => {
          this.app.menu.tap(); b.disabled = true;
          try { await this.account.ask('staff/chiefs/' + k, { method: 'DELETE' }); delete chiefs[k]; this.app.menu.toast(`${this.nameOf(k)} is not a super admin any more`); this.admins(); this.chiefs(); this.bans(); } catch (e) { b.disabled = false; this.fail(e, $('chiefnote')); }
        });
        return row(k, 'Super admin', b);
      }));
      $('findchief').hidden = !mine;
      $('chiefinfo').textContent = mine ? 'Super admins you add can ban, unban, give guns and take admin access away. They need no password. Only you can add or remove them, and only you can give admin access back.' : `Only ${this.nameOf(owner)} can add or remove super admins, and give admin access back.`;
      this.pick();
    }
    /* Only accounts that are really there, so nobody can grab a name you typed wrong. */
    pick() {
      if (!this.team) return;
      const { chiefs, bans } = this.team, typed = $('findchief').value.trim().toLowerCase(), me = this.account.key;
      const rows = typed && !this.added ? [...this.people].filter(([k]) => k !== me && !chiefs[k] && !bans[k] && k.includes(typed)).sort((x, y) => (y[0] === typed) - (x[0] === typed) || y[1].t - x[1].t).slice(0, 5) : [];
      $('chiefpick').replaceChildren(...rows.map(([k, p]) => {
        const sure = this.sure === 'chief ' + k, b = make('button', { type: 'button', textContent: sure ? 'Tap again to add' : 'Add', className: 'main' });
        b.setAttribute('aria-label', `${b.textContent}: ${p.name}`);
        b.addEventListener('click', async () => {
          this.app.menu.tap();
          clearTimeout(this.sureT);
          if (!sure) { this.sure = 'chief ' + k; this.sureT = setTimeout(() => { this.sure = ''; this.pick(); }, 4000); this.pick(); return; }
          this.sure = ''; b.disabled = true;
          try { await this.account.ask('', { method: 'PATCH', body: { ['staff/chiefs/' + k]: true, ['staff/barred/' + k]: null } }); chiefs[k] = true; delete this.team.barred[k]; $('findchief').value = ''; this.app.menu.toast(`${p.name} is a super admin now`); this.admins(); this.chiefs(); this.bans(); } catch (e) { b.disabled = false; this.fail(e, $('chiefnote')); }
        });
        return make('li', {}, make('b', { textContent: p.name }), b);
      }));
      $('chiefnote').textContent = !typed || rows.length || this.added ? '' : chiefs[typed] ? 'Already a super admin.' : bans[typed] ? 'That account is banned.' : typed === me ? 'That is you.' : 'No account with that name yet. They have to log in once in the new version first.';
    }
    /* Everybody who is banned, then the players you can ban. A name that is not there can be typed. */
    bans() {
      if (!this.team) return;
      const { bans, chiefs, owner } = this.team, me = this.account.key, typed = $('findban').value.trim().toLowerCase(), all = new Map(this.people);
      for (const k in bans) if (!all.has(k)) all.set(k, { name: k, t: 0 });
      if (NAME.test(typed) && !typed.startsWith('guest') && !all.has(typed)) all.set(typed, { name: typed, t: 0, extra: true });
      const rows = [...all].filter(([k]) => k !== me && k !== owner && !chiefs[k] && k.includes(typed)).sort((x, y) => Boolean(bans[y[0]]) - Boolean(bans[x[0]]) || y[1].t - x[1].t);
      $('banlist').replaceChildren(...rows.slice(0, typed ? 30 : 8 + Object.keys(bans).length).map(([k, p]) => {
        const out = Boolean(bans[k]), sure = this.sure === k, b = make('button', { type: 'button', textContent: out ? 'Unban' : sure ? 'Tap again to ban' : 'Ban', className: out ? '' : 'main' });
        b.setAttribute('aria-label', `${b.textContent}: ${p.name}`);
        b.addEventListener('click', async () => {
          this.app.menu.tap();
          clearTimeout(this.sureT);
          if (!out && !sure) { this.sure = k; this.sureT = setTimeout(() => { this.sure = ''; this.bans(); }, 4000); this.bans(); return; }
          this.sure = ''; b.disabled = true;
          /* A banned account leaves the leaderboard as well. Its score comes back when it may play again. */
          try { if (out) await this.account.ask('bans/' + k, { method: 'DELETE' }); else await this.account.ask('', { method: 'PATCH', body: { ['bans/' + k]: true, ['board/' + k]: null } }); if (out) delete bans[k]; else bans[k] = true; this.app.menu.toast(out ? `${p.name} can play again` : `${p.name} is banned`); this.bans(); } catch (e) { b.disabled = false; this.fail(e, $('bannote')); }
        });
        return make('li', { className: out ? 'out' : '' }, make('b', { textContent: p.name }), ...(out || p.extra ? [make('span', { textContent: out ? 'Banned' : 'Not seen yet. Check the spelling.' })] : []), b);
      }));
      $('bannote').textContent = rows.length ? '' : 'No player with that name yet. Type the whole username to ban it.';
    }
    async flip(on) {
      const box = $('barswitch');
      box.disabled = true;
      try { await this.account.ask('staff/on', { method: 'PUT', body: on }); this.app.menu.toast(on ? 'The admin bar is on' : 'The admin bar is off for everybody but you'); } catch (e) { box.checked = !on; this.fail(e, $('bossnote')); }
      box.disabled = false;
    }
  };
})();
