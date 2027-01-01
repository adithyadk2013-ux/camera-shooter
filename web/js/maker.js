/* Camera Shooter - the map maker, and the list of maps that super admins made.
   Building is only for super admins, and the database checks that as well. Playing is for everybody: from the list, with a code,
   or by joining somebody who plays there. What a map consists of is in plans.js. It adds to main.js, menu.js and staff.js.      */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id), NOW = { '.sv': 'timestamp' }, { clamp, PLAN } = CS;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const tidy = (s) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);

  /* ================= seen from above ================= */

  const GROUND = { arena: '#8b8d78', station: '#dde5ec', desert: '#d6b781', neon: '#2b2e3c', moon: '#8f9196', jungle: '#66803f' }, TREES = ['tree', 'palm', 'pine', 'cactus', 'bigtree'];
  const INK = { crate: '#a8743a', board: '#5d4b40', weakwall: '#c4662e', ledge: '#8a7563', ramp: '#d2a24a', deck: '#9fb0b8', hut: '#7a4a34', bus: '#cf9e2c', car: '#8d3d2a', van: '#e2ded0', barrier: '#b9b6aa', sandbags: '#b79a63', barrel: '#d2392a', tyres: '#1f2022', booster: '#f08a24', lift: '#5c6d78', wall: '#8a4f3c', pillar: '#c0ad8c', rock: '#77756f', streetlight: '#25a7e0', torch: '#f08a24', well: '#8a7d66', stall: '#c0392b', vending: '#b33a6b', snowbank: '#f7fbff', rover: '#d9dcdf', tank: '#c4cacf' };
  const inkOf = (p) => (p.kind === 'container' ? (p.color === 'blue' ? '#3b6488' : '#8c4a2d') : TREES.includes(p.kind) ? '#3f6b34' : INK[p.kind] || '#777');
  const shapeOf = (q) => CS.makeSolids([CS.planProp(q)]).filter((s) => !s.post && !s.left);
  /* g: where to draw, at(x, z) gives the place on it, k: how long one metre is. */
  const drawThing = (g, q, at, k, dark) => {
    const p = CS.planProp(q), ink = inkOf(p), b = CS.BLOCKS[q.n], a = q.turn * PLAN.step * (Math.PI / 180);
    if (b.kind === 'zip') {
      const [x, y] = at(p.x, p.z), [x2, y2] = at(p.to[0], p.to[2]);
      g.strokeStyle = dark ? '#fff' : '#1a1f21'; g.lineWidth = Math.max(1.5, k * 0.09); g.setLineDash([k * 0.4, k * 0.22]); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#e8b21c'; g.beginPath(); g.arc(x, y, Math.max(3.5, k * 0.32), 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(x2, y2, Math.max(2.5, k * 0.18), 0, 7); g.fill(); g.stroke();
      return;
    }
    g.lineWidth = Math.max(1, k * 0.05);
    const list = shapeOf(q), parts = b.kind === 'deck' ? list.slice(0, 1) : b.kind === 'hut' ? list.filter((s) => s.y0 > 2.7) : list;
    for (const s of parts) {
      const [x, y] = at(s.x, s.z);
      g.fillStyle = ink; g.strokeStyle = 'rgba(12, 16, 18, .7)';
      g.globalAlpha = b.kind === 'deck' ? 0.72 : TREES.includes(b.kind) ? 0.85 : 1;
      g.beginPath();
      if (s.round) g.arc(x, y, Math.max(3, (TREES.includes(b.kind) ? 0.95 : Math.max(0.24, s.round)) * k), 0, 7);
      else for (const [u, v, n] of [[1, 1, 0], [1, -1, 1], [-1, -1, 1], [-1, 1, 1]]) { const ux = u * s.hw, uz = v * s.hd, w = at(s.x + ux * s.c + uz * s.s, s.z - ux * s.s + uz * s.c); if (n) g.lineTo(...w); else g.moveTo(...w); }
      g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = 1;
    }
    /* An arrow for whatever has a direction, and a mark for the door. */
    const [x, y] = at(p.x, p.z), dir = [Math.sin(a), Math.cos(a)];
    if (b.kind === 'ramp' || b.kind === 'booster') {
      const r = b.kind === 'ramp' ? 1.1 : 0.5, sx = -dir[1], sz = dir[0];
      g.strokeStyle = '#1a1f21'; g.lineWidth = Math.max(1.5, k * 0.12); g.beginPath();
      g.moveTo(x - dir[0] * r * k, y - dir[1] * r * k); g.lineTo(x + dir[0] * r * k, y + dir[1] * r * k);
      for (const s of [1, -1]) { g.moveTo(x + dir[0] * r * k, y + dir[1] * r * k); g.lineTo(x + (dir[0] * r * 0.45 + s * sx * r * 0.42) * k, y + (dir[1] * r * 0.45 + s * sz * r * 0.42) * k); }
      g.stroke();
    }
    if (b.kind === 'hut') { const sx = dir[1], sz = -dir[0]; g.strokeStyle = '#ffd36a'; g.lineWidth = Math.max(2, k * 0.2); g.beginPath(); for (const s of [1, -1]) g[s > 0 ? 'moveTo' : 'lineTo'](x + (dir[0] * 1.78 + s * sx * 0.8) * k, y + (dir[1] * 1.78 + s * sz * 0.8) * k); g.stroke(); }
    if (b.kind === 'lift') { g.fillStyle = '#ffd36a'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(x - 0.35 * k, y + s * 0.12 * k); g.lineTo(x + 0.35 * k, y + s * 0.12 * k); g.lineTo(x, y + s * 0.6 * k); g.fill(); } }
  };
  const drawGround = (g, w, h, base, at, k, lines) => {
    g.fillStyle = '#1a1f21'; g.fillRect(0, 0, w, h);
    const [x0, y0] = at(-PLAN.half, -PLAN.half), [x1, y1] = at(PLAN.half, PLAN.half);
    g.fillStyle = GROUND[base]; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (!lines) return;
    g.strokeStyle = base === 'neon' ? 'rgba(255,255,255,.1)' : 'rgba(10,14,16,.12)'; g.lineWidth = 1;
    for (let v = -16; v <= 16; v += 2) { const [x, y] = at(v, v); g.beginPath(); g.moveTo(Math.round(x) + 0.5, y0); g.lineTo(Math.round(x) + 0.5, y1); g.moveTo(x0, Math.round(y) + 0.5); g.lineTo(x1, Math.round(y) + 0.5); g.stroke(); }
  };
  /* A map from above, for the lists. */
  const shots = {};
  CS.mapPic = (id) => {
    if (!CS.isMade(id) || !CS.MAPS[id]) return `maps/${id}.jpg`;
    if (shots[id]) return shots[id];
    const c = make('canvas', { width: 480, height: 270 }), g = c.getContext('2d'), k = 480 / (PLAN.half * 2), at = (x, z) => [240 + x * k, 135 + z * k], { plan } = CS.MAPS[id];
    drawGround(g, 480, 270, plan.base, at, k, false);
    for (const q of plan.items) drawThing(g, q, at, k, plan.base === 'neon');
    return (shots[id] = c.toDataURL('image/png'));
  };

  /* ================= fetching and choosing ================= */

  (CS.ADDONS = CS.ADDONS || []).push({
    /* The map with this code, ready to be played. Resolves to its id, or '' when there is none. */
    async fetchPlan(code) {
      const [info, text] = await Promise.all([this.account.ask('maps/' + code, { open: true }), this.account.ask('mapdata/' + code, { open: true })]);
      return this.keepPlan(code, info, text);
    },
    keepPlan(code, info, text) {
      const plan = info && CS.readPlan(text), id = plan && `${code}:${plan.v}`;
      if (!plan || !CS.isMade(id)) return '';
      if (!CS.MAPS[id]) CS.MAPS[id] = { ...CS.planMap(tidy(info.n) || 'A map', CS.cleanName(info.by, 'a super admin'), plan), plan };
      return id;
    },
    /* Somebody in this room plays on a map we do not have yet. */
    async needPlan(id) {
      const asked = (this.plansAsked = this.plansAsked || {});
      if (!this.account.on || !CS.isMade(id) || CS.MAPS[id] || asked[id] > Date.now() - 20000) return;
      asked[id] = Date.now();
      try { await this.fetchPlan(id.slice(0, 6)); } catch (e) { return; }
      if (!CS.MAPS[id]) return;
      this.net.know(id);
      this.menu.people(); if (this.menu.at === 'teams') this.menu.teams();
    },
    /* A quick look at the map you are building: waves that count for nothing. */
    async tryPlan(plan) {
      CS.MAPS.draft = CS.planMap('your map', this.name, plan);
      if (this.view.kind === 'draft') this.view.kind = '';
      await this.start({ mode: 'survival', world: 'draft', level: 0, testing: true });
      this.hud.tip('Pause and exit to go on building', 4);
    },
  });

  /* ================= the screens ================= */

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    makerStart() {
      const { app } = this;
      this.maker = new Maker(app);
      $('newmap').addEventListener('click', () => { app.sound.wake(); this.tap(); this.maker.load({}); this.open('maker'); });
      $('oldmap').addEventListener('click', () => { app.sound.wake(); this.tap(); this.open('maker'); });
      $('mapcode').addEventListener('submit', async (e) => {
        e.preventDefault(); app.sound.wake(); this.tap();
        const code = CS.readCode($('mapfind').value), note = $('madenote');
        if (!code) { note.textContent = 'A map code has 6 letters or numbers.'; return; }
        note.textContent = 'Looking for it';
        try { const id = await app.fetchPlan(code); if (!id) { note.textContent = 'There is no map with that code.'; return; } note.textContent = ''; $('mapfind').value = ''; this.choosePlace(id); this.back(); this.toast(`${CS.MAPS[id].name}, made by ${CS.MAPS[id].by}`); } catch (err) { note.textContent = err.status ? 'Maps by code are not switched on yet.' : 'No internet connection. Try again when you are online.'; }
      });
    },
    /* The maps screen: what the super admins made, newest first. */
    async madeMaps() {
      const { app } = this, box = $('madelist');
      $('madebox').hidden = !app.account.on;
      if (!app.account.on) return;
      $('madenote').textContent = '';
      this.madeTiles([]);
      let all; try { all = await app.account.ask('maps', { open: true }); } catch (e) { $('madebox').hidden = Boolean(e.status) && !app.made; return; }
      const list = Object.entries(all || {}).filter(([code, q]) => CS.isMade(code + ':1') && q && q.n).sort((a, b) => b[1].t - a[1].t).slice(0, 24);
      this.madeTiles(list.map(([code, q]) => ({ code, id: Object.keys(CS.MAPS).find((id) => id === `${code}:${q.v}`), ...q })));
      /* Their pictures come one after the other. */
      for (const [code, q] of list) {
        if (this.at !== 'maps') return;
        if (CS.MAPS[`${code}:${q.v}`]) continue;
        try { const id = app.keepPlan(code, q, await app.account.ask('mapdata/' + code, { open: true })), b = box.querySelector(`[data-code="${code}"]`); if (id && b) { b.dataset.v = id; b.querySelector('img').src = CS.mapPic(id); b.disabled = false; } } catch (e) { return; }
      }
    },
    madeTiles(list) {
      const { app } = this, now = app.made && CS.MAPS[app.made];
      if (now && !list.some((q) => q.id === app.made)) list = [{ code: app.made.slice(0, 6), id: app.made, n: now.name, by: now.by }, ...list.filter((q) => q.code !== app.made.slice(0, 6))];
      $('madelist').replaceChildren(...list.map((q) => {
        const b = make('button', { disabled: !q.id }, make('img', { src: q.id ? CS.mapPic(q.id) : 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '' }), make('b', { textContent: tidy(q.n) }), make('span', { textContent: `Made by ${CS.cleanName(q.by)}. Code ${q.code}` }));
        b.dataset.code = q.code; b.dataset.v = q.id || ''; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', Boolean(q.id) && q.id === app.spot);
        b.addEventListener('click', () => { app.sound.wake(); this.tap(); this.choosePlace(b.dataset.v); this.back(); });
        return b;
      }));
    },
  });

  (CS.STAFF_ADDONS = CS.STAFF_ADDONS || []).push({
    /* The maps you may change: a super admin their own, the owner all of them. */
    async mapBox() {
      const { app } = this, note = $('mapnote'), key = this.account.key;
      $('oldmap').hidden = !(app.menu.maker.fresh && app.menu.maker.items.length);
      let all; try { all = await this.account.ask('maps'); } catch (e) { note.textContent = e.status ? 'This part needs the newest rules in Firebase first.' : 'No internet connection.'; $('newmap').disabled = Boolean(e.status); return; }
      $('newmap').disabled = false;
      const list = Object.entries(all || {}).filter(([code, q]) => CS.isMade(code + ':1') && q && (this.rank.kind === 'owner' || q.by === key)).sort((a, b) => b[1].t - a[1].t);
      note.textContent = list.length ? '' : 'You have not built a map yet. Everybody can play the ones you save.';
      $('mymaps').replaceChildren(...list.map(([code, q]) => {
        const edit = make('button', { type: 'button', textContent: 'Edit', className: 'main' }), gone = make('button', { type: 'button', textContent: 'Delete' });
        edit.setAttribute('aria-label', `Edit ${q.n}`); gone.setAttribute('aria-label', `Delete ${q.n}`);
        edit.addEventListener('click', async () => { app.menu.tap(); edit.disabled = true; try { const plan = CS.readPlan(await this.account.ask('mapdata/' + code)); if (plan) { app.menu.maker.load({ code, name: tidy(q.n), by: q.by, ...plan }); app.menu.open('maker'); } else note.textContent = 'This map cannot be opened.'; } catch (e) { this.fail(e, note); } edit.disabled = false; });
        gone.addEventListener('click', async () => {
          app.menu.tap();
          if (gone.textContent === 'Delete') { gone.textContent = 'Sure?'; setTimeout(() => { gone.textContent = 'Delete'; }, 3500); return; }
          gone.disabled = true;
          try { await this.account.ask('', { method: 'PATCH', body: { [`maps/${code}`]: null, [`mapdata/${code}`]: null } }); app.menu.toast(`${q.n} is gone`); if (app.made.startsWith(code)) app.menu.choosePlace(app.set.map); this.mapBox(); } catch (e) { gone.disabled = false; this.fail(e, note); }
        });
        return make('li', {}, make('b', { textContent: tidy(q.n) }), make('span', { textContent: `Code ${code}${q.by === key ? '' : `, by ${q.by}`}` }), make('em', {}, edit, gone));
      }));
    },
  });

  /* ================= building ================= */

  class Maker {
    constructor(app) {
      this.app = app;
      this.box = $('plan'); this.g = this.box.getContext('2d');
      this.tool = 0; this.zoom = 1; this.mid = [0, 0]; this.fingers = new Map(); this.past = [];
      this.load(this.kept() || {});
      const on = (id, fn) => $(id).addEventListener('click', () => { app.sound.wake(); app.menu.tap(); fn(); });
      on('turnit', () => this.change((q) => { q.turn = (q.turn + 3) % 24; })); on('turnbit', () => this.change((q) => { q.turn = (q.turn + 1) % 24; }));
      on('copyit', () => this.copy()); on('dropit', () => this.drop()); on('undoit', () => this.undo());
      on('nearer', () => this.look(this.zoom * 1.5)); on('wider', () => this.look(this.zoom / 1.5));
      on('trymap', () => { this.keep(); app.tryPlan(this.plan); }); on('savemap', () => this.save());
      on('copycode', async () => { try { await navigator.clipboard.writeText(this.invitation); app.menu.toast('Copied'); } catch (e) { app.menu.toast('Copying does not work here. The code is ' + this.code); } });
      $('mapname').addEventListener('input', () => { this.name = tidy($('mapname').value); this.keep(); });
      $('mapbase').append(...CS.PLACES.map((id) => make('option', { value: id, textContent: CS.MAPS[id].name })));
      $('mapbase').addEventListener('change', () => { this.note(); this.base = $('mapbase').value; this.keep(); this.draw(); });
      this.hands();
      addEventListener('resize', () => { if (app.menu.at === 'maker') this.fit(); });
      addEventListener('keydown', (e) => {
        if (app.menu.at !== 'maker' || /input|select/i.test(document.activeElement.tagName)) return;
        if (e.code === 'Delete' || e.code === 'Backspace') this.drop(); else if (e.code === 'KeyR') this.change((q) => { q.turn = (q.turn + (e.shiftKey ? 1 : 3)) % 24; }); else if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) this.undo(); else return;
        e.preventDefault();
      });
    }
    get plan() { return { v: this.v || 1, base: this.base, items: this.items }; }
    get invitation() { const link = this.app.link(false); return `Play my Camera Shooter map "${this.name}". Tap the map picture, then type the code ${this.code}${link ? ': ' + link : ''}`; }
    /* What you were doing is still there tomorrow. */
    keep() { CS.store.set('cs2plan', JSON.stringify({ code: this.code, name: this.name, by: this.by, fresh: this.fresh, text: CS.writePlan(this.plan) })); }
    kept() { const q = CS.store.json('cs2plan', null), plan = q && CS.readPlan(q.text); return plan && { code: CS.readCode(q.code), name: tidy(q.name), by: q.by, fresh: q.fresh, ...plan }; }
    load({ code = '', name = '', by = '', fresh = false, v = 0, base = 'arena', items = [] }) {
      Object.assign(this, { code, name, by, fresh, v, base, items: items.map((q) => ({ ...q })), on: -1, past: [], zoom: 1, mid: [0, 0], tool: 0 });
      this.note();
      this.keep();
    }
    open() {
      this.palette();
      $('mapname').value = this.name; $('mapbase').value = this.base;
      $('savedbox').hidden = true;
      this.pickTool(this.items.length ? -1 : 0);
      this.fit();
    }
    note(text = '') { $('plannote').textContent = text; }
    say() { const b = CS.BLOCKS[this.tool]; this.note(this.on >= 0 ? '' : this.tool < 0 ? 'Tap something to turn, move or delete it.' : `Tap the map to put down: ${b.name}`); }
    fit() {
      const r = this.box.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!r.width) return;
      this.w = r.width; this.h = r.height; this.d = d;
      this.box.width = Math.round(r.width * d); this.box.height = Math.round(r.height * d);
      this.look(this.zoom);
    }
    get k() { return (Math.min(this.w, this.h) / (PLAN.half * 2 + 0.8)) * this.zoom; }
    look(zoom, mid = this.mid) {
      this.zoom = clamp(zoom, 1, 5);
      const m = PLAN.half + 0.4, lim = (px) => Math.max(0, m - px / 2 / this.k);
      this.mid = [clamp(mid[0], -lim(this.w), lim(this.w)), clamp(mid[1], -lim(this.h), lim(this.h))];
      this.draw();
    }
    at(x, z) { return [this.w / 2 + (x - this.mid[0]) * this.k, this.h / 2 + (z - this.mid[1]) * this.k]; }
    from(px, py) { return [this.mid[0] + (px - this.w / 2) / this.k, this.mid[1] + (py - this.h / 2) / this.k]; }
    draw() {
      const { g, w, h } = this;
      if (!w || this.app.menu.at !== 'maker') return;
      const at = (x, z) => this.at(x, z), k = this.k;
      g.setTransform(this.d, 0, 0, this.d, 0, 0);
      drawGround(g, w, h, this.base, at, k, true);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const f of PLAN.free) { const [x, y] = at(f.x, f.z); g.fillStyle = 'rgba(216, 44, 30, .3)'; g.strokeStyle = '#d82c1e'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, f.r * k, 0, 7); g.fill(); g.stroke(); g.fillStyle = this.base === 'neon' ? '#fff' : '#30110d'; g.font = `700 ${Math.max(9, Math.min(14, k * 0.75))}px Archivo, sans-serif`; g.fillText(f.name, x, y); }
      for (const q of this.items) drawThing(g, q, at, k, this.base === 'neon');
      const q = this.items[this.on];
      if (q) { const [x, y] = at(q.x, q.z), r = Math.max(16, this.reach(q) * k + 6); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = '#d82c1e'; g.lineWidth = 2; g.stroke(); }
      $('plantools').hidden = !q;
      $('undoit').disabled = !this.past.length;
      $('plancount').textContent = `${this.items.length} of ${PLAN.most}`;
    }
    reach(q) { return Math.max(...shapeOf(q).map((s) => Math.hypot(s.x - q.x, s.z - q.z) + (s.round || Math.max(s.hw, s.hd))), 0.5); }
    /* The last thing on top at this point. Small things are easier to hit than they look. */
    hit(x, z) {
      const pad = 9 / this.k;
      for (let i = this.items.length - 1; i >= 0; i--) { const q = this.items[i]; if (CS.BLOCKS[q.n].kind === 'zip' ? Math.hypot(q.x - x, q.z - z) < 0.4 + pad : shapeOf(q).some((s) => CS.covers(s, x, z, pad))) return i; }
      return -1;
    }
    /* Before every change, so that it can be undone. */
    mark() { this.fresh = true; this.past.push(JSON.stringify(this.items)); if (this.past.length > 60) this.past.shift(); $('savedbox').hidden = true; }
    undo() { const was = this.past.pop(); if (!was) return; this.items = JSON.parse(was); this.on = -1; this.keep(); this.say(); this.draw(); }
    done() { CS.settlePlan(this.items); this.keep(); this.draw(); }
    change(fn) { const q = this.items[this.on]; if (!q) return; this.mark(); fn(q); this.done(); }
    drop() { if (this.on < 0) return; this.mark(); this.items.splice(this.on, 1); this.on = -1; this.done(); this.say(); }
    copy() { const q = this.items[this.on]; if (!q || this.full()) return; this.mark(); const far = Math.min(3.8, this.reach(q) * 1.4), [x, z] = this.keepIn(q.x + (q.x > 10 ? -far : far), q.z); this.items.push({ ...q, x, z }); this.on = this.items.length - 1; this.done(); }
    full() { if (this.items.length < PLAN.most) return false; this.note(`A map can have ${PLAN.most} things. Delete something first.`); return true; }
    keepIn(x, z, snap = 0.5) { const m = PLAN.half - 0.9; return [x, z].map((v) => clamp(Math.round(v / snap) * snap, -m, m)).map((v) => Math.round(v * 10) / 10); }
    /* Things that stand on something slip to its middle. */
    spot(n, x, z, not = -1) {
      let [px, pz] = this.keepIn(x, z);
      if (CS.BLOCKS[n].up) { const under = this.items.find((q, i) => i !== not && (not < 0 || i < not) && CS.BLOCKS[q.n].kind === 'crate' && Math.hypot(q.x - x, q.z - z) < 0.75); if (under) { px = under.x; pz = under.z; } }
      return [px, pz];
    }
    put(x, z) {
      if (Math.max(Math.abs(x), Math.abs(z)) > PLAN.half + 0.6 || this.full()) return;
      const n = this.tool, last = [...this.items].reverse().find((q) => q.n === n), [px, pz] = this.spot(n, x, z), near = PLAN.free.find((f) => Math.hypot(f.x - px, f.z - pz) < f.r * 0.8);
      if (near) { this.note('Keep the red circles free. That is where players start.'); return; }
      const q = { n, x: px, z: pz, turn: last ? last.turn : 0, y: 0 };
      if (CS.BLOCKS[n].kind === 'zip' && CS.planTop(this.items, px, pz) < 1.2) { this.note('A zip line starts high up. Put it on a platform, a container or a bus.'); return; }
      this.mark();
      this.items.push(q);
      this.on = this.items.length - 1;
      this.note();
      this.done();
      this.app.sound.play('land', { vol: 0.4 });
    }
    pickTool(n) { this.tool = n; if (n >= 0) this.on = -1; $('palette').querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === n)); this.say(); this.draw(); }
    /* Every thing you can build, with its picture. */
    palette() {
      const box = $('palette');
      if (box.children.length) return;
      const pics = CS.takeBlocks(this.app.renderer);
      this.app.fit();
      const add = (n, name, art) => { const b = make('button', { type: 'button' }, art, make('span', { textContent: name })); b.dataset.n = n; b.addEventListener('click', () => { this.app.sound.wake(); this.app.menu.tap(); this.pickTool(n); }); box.append(b); };
      add(-1, 'Move things', make('i', { innerHTML: '<svg viewBox="0 0 24 24"><path d="M12 2l3.500 4H13v5h5V8.500L22 12l-4 3.500V13h-5v5h2.500L12 22l-3.500-4H11v-5H6v2.500L2 12l4-3.500V11h5V6H8.500z"/></svg>' }));
      CS.BLOCKS.forEach((b, n) => add(n, b.name, make('img', { src: pics[n], alt: '' })));
    }
    /* Fingers and the mouse: tap to put down or choose, drag to move, two fingers or the wheel to zoom. */
    hands() {
      const { box, fingers } = this, where = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      box.addEventListener('pointerdown', (e) => {
        e.preventDefault(); box.setPointerCapture(e.pointerId);
        const p = where(e), [x, z] = this.from(...p);
        fingers.set(e.pointerId, p);
        if (fingers.size === 2) { const [a, b] = [...fingers.values()]; this.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: this.zoom, at: this.from((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; if (this.drag && this.drag.moved && this.drag.i >= 0) this.done(); this.drag = null; return; }
        if (fingers.size > 2) return;
        const i = this.hit(x, z), grab = i >= 0 && (this.tool < 0 || i === this.on);
        this.drag = { i: grab ? i : -1, p, mid: this.mid, from: [x, z], was: grab ? [this.items[i].x, this.items[i].z] : null, hit: i, moved: false };
      });
      box.addEventListener('pointermove', (e) => {
        if (!fingers.has(e.pointerId)) return;
        const p = where(e); fingers.set(e.pointerId, p);
        if (this.pinch && fingers.size === 2) {
          const [a, b] = [...fingers.values()], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          this.zoom = clamp((this.pinch.zoom * Math.hypot(a[0] - b[0], a[1] - b[1])) / Math.max(20, this.pinch.d), 1, 5);
          this.look(this.zoom, [this.pinch.at[0] - (c[0] - this.w / 2) / this.k, this.pinch.at[1] - (c[1] - this.h / 2) / this.k]);
          return;
        }
        const g = this.drag;
        if (!g || (!g.moved && Math.hypot(p[0] - g.p[0], p[1] - g.p[1]) < 7)) return;
        if (!g.moved) { g.moved = true; if (g.i >= 0) { this.mark(); this.on = g.i; this.note(); } }
        if (g.i >= 0) { const q = this.items[g.i], [x, z] = this.from(...p); [q.x, q.z] = this.spot(q.n, g.was[0] + x - g.from[0], g.was[1] + z - g.from[1], g.i); CS.settlePlan(this.items); this.draw(); } else this.look(this.zoom, [g.mid[0] - (p[0] - g.p[0]) / this.k, g.mid[1] - (p[1] - g.p[1]) / this.k]);
      });
      const up = (e) => {
        if (!fingers.delete(e.pointerId)) return;
        if (this.pinch) { if (!fingers.size) this.pinch = null; return; }
        const g = this.drag; this.drag = null;
        if (!g) return;
        if (g.moved) { if (g.i >= 0) this.done(); return; }
        if (e.type === 'pointercancel') return;
        if (this.tool >= 0 && (g.i < 0 || CS.BLOCKS[this.tool].up)) { this.put(...g.from); return; }
        this.on = g.hit; this.say(); this.draw();
      };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.addEventListener('wheel', (e) => { e.preventDefault(); const p = where(e), [x, z] = this.from(...p); this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * 0.0016), 1, 5); this.look(this.zoom, [x - (p[0] - this.w / 2) / this.k, z - (p[1] - this.h / 2) / this.k]); }, { passive: false });
    }
    async save() {
      const { app } = this, { account: a } = app, go = $('savemap');
      this.name = tidy($('mapname').value);
      if (!this.name) { this.note('Give your map a name first.'); $('mapname').focus(); return; }
      const bad = CS.planFault(this.plan);
      if (bad) { this.note(bad); return; }
      go.disabled = true; this.note('Saving');
      try {
        /* A map keeps its code. Its version goes up, so nobody plays an old one by mistake. */
        const old = this.code ? await a.ask('maps/' + this.code) : null, code = old ? this.code : CS.makeCode(), v = Math.max(this.v || 0, old ? old.v : 0) + 1, by = old ? old.by : a.key;
        const text = CS.writePlan({ ...this.plan, v });
        await a.ask('', { method: 'PATCH', body: { [`maps/${code}`]: { n: this.name, by, b: this.base, v, t: NOW }, [`mapdata/${code}`]: text } });
        Object.assign(this, { code, v, by, fresh: false });
        const id = app.keepPlan(code, { n: this.name, by }, text);
        this.keep();
        if (id) app.menu.choosePlace(id, false);
        this.note();
        $('savedcode').textContent = code; $('savedbox').hidden = false;
        app.sound.play('award', { vol: 0.6 });
      } catch (e) { console.warn(e); this.note(e.status ? 'Your map could not be saved. Building needs the newest rules in Firebase, and you have to be a super admin.' : 'No internet connection. Your map is still here, so try again later.'); }
      go.disabled = false;
    }
  }

  /* Pictures of everything you can build. */
  CS.takeBlocks = (renderer) => {
    const T = window.THREE, W = 200, H = 150, scene = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, 0.1, 80), paper = make('canvas', { width: W, height: H }), g = paper.getContext('2d'), stuff = CS.surface({ scale: 0.9 }), was = CS.theme, out = [];
    const key = new T.DirectionalLight('#fff4e2', 3.1), back = new T.DirectionalLight('#cfe2ea', 1.4);
    key.position.set(-3, 6, 5); back.position.set(4, 2, -4);
    scene.add(key, back, new T.HemisphereLight('#f4f6f2', '#8b8f88', 1.8));
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    CS.theme = 'arena';
    for (const b of CS.BLOCKS) {
      const k = new CS.Sculpt(), zip = b.kind === 'zip';
      CS.addProp(k, zip ? { kind: 'zip', x: -1.6, y: 1.6, z: 0, rot: 0, size: 1, to: [2.2, 0, 0.6] } : { ...b.o, kind: b.kind, x: 0, y: 0, z: 0, rot: b.kind === 'ramp' ? 2.5 : b.kind === 'hut' ? 0.5 : 0.6, size: b.o.size || 1 });
      if (b.kind === 'lift') CS.addProp(k, { kind: 'crate', x: 0, y: 0.05, z: 0.1, rot: 0, size: 0.6 });
      const m = new T.Mesh(k.geometry(), stuff); scene.add(m); m.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(m), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3()), far = Math.max(size.length() * 1.24, 2.2) / (2 * Math.tan((12 * Math.PI) / 180)) * 0.86;
      cam.position.set(mid.x, mid.y + far * 0.42, mid.z + far * 0.9); cam.lookAt(mid);
      renderer.clear(); renderer.render(scene, cam);
      g.clearRect(0, 0, W, H); g.drawImage(renderer.domElement, 0, 0);
      out.push(paper.toDataURL('image/png'));
      scene.remove(m); m.geometry.dispose();
    }
    CS.theme = was; stuff.dispose();
    return out;
  };
})();
