/* Camera Shooter - the viewfinder: everything drawn flat on top of the 3D picture. */
(function () {
  const CS = window.CS, { clamp, lerp, damp, wrap } = CS, $ = (id) => document.getElementById(id);
  const BLUE = '#a9d0ff', RED = '#ff9c8a';
  const TAU = Math.PI * 2, FACE = "Archivo, 'Helvetica Neue', Arial, sans-serif";

  CS.Hud = class Hud {
    constructor() {
      this.cv = $('glass');
      this.g = this.cv.getContext('2d');
      this.shown = {};
      this.reset();
    }
    reset() {
      this.pops = [];
      this.cuts = [];
      this.hits = 0;
      this.headHit = false;
      this.big = null;
      this.tips = [];
      this.fed = [];
      this.calls = [];
      this.pain = 0;
      this.gap = 10;
      this.killed = this.plate = 0;
      this.time = 0;
      this.text('hint', '');
    }
    resize(w, h, top = 2) {
      this.w = w; this.h = h;
      this.k = Math.min(top, window.devicePixelRatio || 1);
      this.cv.width = Math.round(w * this.k);
      this.cv.height = Math.round(h * this.k);
      this.u = clamp(Math.min(w, h) / 420, 0.85, 1.5);
      /* The dark ring seen through a scope is drawn once, then reused. */
      this.lens = null;
    }

    /* Only touch the page when a value has really changed. */
    text(id, v) { if (this.shown[id] === v) return; this.shown[id] = v; $(id).textContent = v; }
    flag(id, name, on) { const k = id + '.' + name; if (this.shown[k] === on) return; this.shown[k] = on; $(id).classList.toggle(name, on); }
    bar(id, v) { v = Math.round(clamp(v, 0, 1) * 200) / 200; if (this.shown[id] === v) return; this.shown[id] = v; $(id).style.transform = `scaleX(${v})`; }
    hide(id, on) { const k = id + '.hide'; if (this.shown[k] === on) return; this.shown[k] = on; $(id).hidden = on; }

    /* ---------- moments ---------- */
    /* Who got whom, in team battles. */
    feed(by, who) { this.fed.push({ by, who, t: 0 }); if (this.fed.length > 4) this.fed.shift(); }
    /* A quick signal: over the head of whoever sent it, and where they pointed. */
    call(c) { this.calls = this.calls.filter((q) => q.by !== c.by); this.calls.push({ ...c, t: 0 }); if (!c.mine && !c.quiet) this.tip(`${c.name}: ${c.text}`, 3); }
    calling(s, dt, cx, cy, u) {
      const { game, view } = s;
      this.calls = this.calls.filter((c) => (c.t += dt) < (c.at ? 7 : 4));
      for (const c of this.calls) {
        if (c.at) this.treasure(s, { x: c.at[0], z: c.at[1] }, cx, cy, u, c.mine ? 'Go there' : `${c.name}: go there`, '#ffd84a', '#fff0b8');
        if (c.mine) { if (c.t < 1.6) { this.g.globalAlpha = clamp((1.6 - c.t) * 3, 0, 1); this.write(c.text, cx, this.h * 0.66, 20 * u, 750); this.g.globalAlpha = 1; } continue; }
        const p = c.who && (c.who.seats ? null : c.who.f || c.who.body || c.who);
        if (!p || p.x === undefined || c.t > 4) continue;
        const at = view.place(p.x, (p.up === undefined ? p.y || 0 : p.up) + 2.45, p.z);
        if (!at) continue;
        const g = this.g, size = 15 * u;
        g.globalAlpha = clamp((4 - c.t) * 3, 0, 1);
        g.font = `750 ${Math.round(size)}px ${FACE}`;
        const wide = g.measureText(c.text).width + 18 * u, high = 25 * u, x = at.x - wide / 2, y = at.y - 24 * u - high;
        g.fillStyle = '#f7f8f4'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + wide, y); g.lineTo(x + wide, y + high); g.lineTo(at.x + 6 * u, y + high); g.lineTo(at.x, y + high + 8 * u); g.lineTo(at.x - 6 * u, y + high); g.lineTo(x, y + high); g.closePath(); g.fill();
        g.fillStyle = '#101415'; g.fillText(c.text, at.x, y + high * 0.7);
        g.globalAlpha = 1;
      }
    }
    hit(head) { this.hits = 1; this.headHit = head; }
    kill() { this.killed = 1; }
    pop(at, dmg, kind) {
      /* A burst of shotgun pellets or rifle fire adds up in one number. */
      const near = this.pops.find((p) => p.t < 0.22 && p.kind === kind && Math.hypot(p.x - at[0], p.z - at[2]) < 0.9);
      if (near) { near.n += dmg; near.t = Math.min(near.t, 0.08); return; }
      if (this.pops.length > 16) this.pops.shift();
      this.pops.push({ x: at[0], y: at[1], z: at[2], n: dmg, kind, t: 0, side: Math.random() - 0.5 });
    }
    score(at, points, text) { this.pops.push({ x: at[0], y: at[1] + 0.35, z: at[2], text: '+' + points + (text ? ' ' + text : ''), kind: 'score', t: 0, side: 0 }); }
    hurt(dmg, x, z) { this.pain = Math.min(1, this.pain + 0.25 + dmg / 45); this.cuts.push({ x, z, t: 0 }); if (this.cuts.length > 5) this.cuts.shift(); }
    /* Your shield took it. */
    block() { this.blocked = 1; }
    /* Theirs did. */
    stopped() { this.plate = 1; }
    banner(text, sub = '', time = 2.4) { this.big = { text, sub, t: 0, time }; }
    tip(text, time = 2.6) { this.tips = this.tips.filter((q) => q.text !== text); this.tips.push({ text, t: 0, time }); if (this.tips.length > 3) this.tips.shift(); }

    /* ---------- the parts that are ordinary page elements ---------- */
    panel(s) {
      const { me, game } = s, gun = me.gun, low = me.hp <= 30;
      const sec = Math.floor(game.time);
      this.text('clock', Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'));
      this.text('hp', String(Math.ceil(me.hp)));
      this.bar('hpbar', me.hp / me.maxHp);
      this.flag('batt', 'weak', low);
      this.text('wave', s.line);
      this.flag('hud', 'team', game.mode === 'team');
      this.flag('hud', 'range', game.mode === 'range');
      this.flag('hud', 'thing', Boolean(me.thing));
      this.hide('tried', game.mode !== 'range' || game.calm);
      this.flag('hud', 'calm', Boolean(game.calm));
      this.basePanel(s); this.questPanel(s);
      this.text('score', me.score.toLocaleString('en'));
      this.flag('hud', 'race', Boolean(s.race && s.race.ghost));
      this.text('combo', me.combo > 1 ? 'x' + (1 + (me.combo - 1) * 0.1).toFixed(1) + ' combo' : '');
      const melee = Boolean(gun.def.reach || gun.def.pitch || gun.def.comes), clip = me.magSize();
      if (this.shown.down !== !me.alive) { this.shown.down = !me.alive; document.body.classList.toggle('down', !me.alive); }
      const key = melee ? gun.id + (gun.def.food ? me.dish + ',' + me.plates : '') : gun.mag + '/' + (gun.spare === Infinity || me.only ? '∞' : gun.spare) + (me.reloading > 0 ? 'r' : '');
      if (this.shown.ammo !== key && !this.shown.price) { this.shown.ammo = key; const [b, r] = $('ammo').children; b.textContent = melee ? '' : gun.mag; r.textContent = gun.def.food && me.plates > 0 ? `${CS.DINER.dishes[me.dish].name} x${me.plates}` : gun.def.food ? 'Empty tray' : melee ? gun.def.name : me.reloading > 0 ? 'Reloading' : '/ ' + (gun.spare === Infinity || me.only ? '∞' : gun.spare); }
      if (!this.shown.price) this.flag('ammo', 'low', !melee && gun.mag <= clip * 0.25);
      this.text('kitn', me.jets ? Math.round(me.fuel * 100) + '%' : me.kit.def.opens ? Math.round(CS.brollyLeft(me) * 100) + '%' : me.kit.count === Infinity ? me.kitCool > 0.95 ? String(Math.ceil(me.kitCool)) : '∞' : String(me.kit.count));
      this.flag('kit', 'none', me.jets ? me.fuel < 0.06 : me.kit.def.opens ? Boolean(me.brolly && me.brolly.torn) : me.kit.count <= 0 || (me.kit.count === Infinity && me.kitCool > 0));
      this.flag('slide', 'none', !me.canSkid && me.skidding <= 0);
      const guard = me.guard ? me.guard.hp / me.guard.full : 0;
      /* The same bar shows how much is left in your jetpack. */
      const tank = me.jets && me.alive && (me.flying || me.fuel < 1);
      /* And how long nobody sees you, or what your umbrella can still take. */
      const veil = me.alive && me.veil > 0 ? me.veil / CS.WEAPONS.cloak.veils : 0, cover = me.alive && me.brolly && me.kit.def.opens && (me.shade || me.brolly.hp < CS.BROLLY.holds) ? Math.max(0.01, CS.brollyLeft(me)) : 0;
      this.hide('shieldbar', !(guard > 0 || tank || veil || cover)); this.flag('shieldbar', 'fuel', tank); this.flag('shieldbar', 'low', (tank && me.fuel < 0.25) || Boolean(!veil && cover && (cover < 0.3 || me.brolly.torn))); this.flag('shieldbar', 'veil', Boolean(veil));
      if (guard > 0 || tank || veil || cover) this.bar('guardbar', guard || veil || (tank ? me.fuel : cover));
      this.hide('scope', !gun.def.zoom);
      this.flag('scope', 'on', me.wants);
      if (this.shown.slot !== me.slot) { this.shown.slot = me.slot; $('slots').querySelectorAll('[data-slot]').forEach((b, i) => b.setAttribute('aria-pressed', i === me.slot)); }
      const boss = game.foes.find((f) => f.kind === 'boss' && !f.dead);
      this.hide('boss', !boss);
      if (boss) { const b = $('boss').querySelector('i'), v = Math.round((boss.hp / boss.max) * 200) / 200; if (this.shown.bossv !== boss.base + v) { this.shown.bossv = boss.base + v; b.style.transform = `scaleX(${v})`; $('boss').firstElementChild.textContent = CS.BOSSES[boss.base].name; } }
      this.pain = Math.max(0, this.pain - s.dt * 1.4);
      const red = Math.round(clamp(this.pain + (low && me.alive ? 0.32 + Math.sin(this.time * 6) * 0.1 : 0) + (me.alive ? 0 : 0.7 * (1 - (s.view.watchK || 0))), 0, 1) * 50) / 50;
      if (this.shown.red !== red) { this.shown.red = red; $('pain').style.opacity = red; }
    }

    write(text, x, y, size, weight = 700, color = '#fff', wide = 100, fit = false) {
      const g = this.g;
      const face = () => { g.font = `${weight} ${Math.round(size)}px ${FACE}`; if ('fontStretch' in g) g.fontStretch = wide > 105 ? 'expanded' : 'normal'; };
      face();
      if (fit) { const long = g.measureText(text).width, room = this.w * (fit === true ? 0.9 : fit); if (long > room) { size *= room / long; face(); } }
      g.lineWidth = clamp(size * 0.15, 2.5, 6);
      g.strokeStyle = 'rgba(8,11,12,.6)';
      g.strokeText(text, x, y);
      g.fillStyle = color;
      g.fillText(text, x, y);
    }

    /* You looked into the lamp: all white, and then it comes back slowly. */
    blind() { this.dazzled = this.time + 2.4; }
    white(w, h) { const g = this.g, left = this.dazzled - this.time; g.globalAlpha = clamp(left * 0.62, 0, 0.97); g.fillStyle = '#fbfdff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }

    /* A pie in the face: blobs of cream that slide off the glass. The middle stays free, so you can still play. */
    cream() { const r = Math.random; this.creamed = this.time + 2.6; this.blobs = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283 + r() * 0.4, d = 0.36 + r() * 0.24; return [0.5 + Math.sin(a) * d, 0.5 + Math.cos(a) * d * 0.95, 0.07 + r() * 0.09, 0.6 + r()]; }); }
    splat(w, h) {
      const g = this.g, left = this.creamed - this.time, gone = 2.6 - left, m = Math.min(w, h);
      g.globalAlpha = clamp(left * 1.4, 0, 0.94);
      for (const [x, y, r, v] of this.blobs) {
        /* A round splash with small drops around it, and two thin runs that creep down. */
        const R = r * m, px = x * w, py = y * h + gone * gone * v * m * 0.045, dot = (dx, dy, q) => { g.moveTo(px + dx * R + q * R, py + dy * R); g.arc(px + dx * R, py + dy * R, q * R, 0, 6.3); };
        const shape = (grow, down) => {
          g.beginPath();
          for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + r * 70, q = 0.62 + 0.16 * Math.sin(i * 2.4 + r * 200); dot(Math.cos(a) * q, Math.sin(a) * q + down, 0.3 * grow); }
          dot(0, down, 0.72 * grow); dot(1.15 * Math.cos(r * 300), 1.15 * Math.sin(r * 300) + down, 0.1 * grow); dot(1.2 * Math.cos(r * 510), 1.2 * Math.sin(r * 510) + down, 0.07 * grow);
          for (const [dx, wide, long] of [[-0.34, 0.09, 0.95], [0.28, 0.07, 1.15]]) { const end = long + gone * v * 0.35; g.rect(px + (dx - wide * grow) * R, py, wide * 2 * grow * R, (end + down) * R); dot(dx, end + down, wide * 1.35 * grow); }
          g.fill();
        };
        g.fillStyle = '#dccdbb'; shape(1.03, 0.05);
        g.fillStyle = '#fffaf2'; shape(0.97, 0);
      }
      g.globalAlpha = 1;
    }

    /* s: { me, game, view, dt, line, names, holding, touch } */
    update(s) {
      const { me, game, view, dt } = s, g = this.g, { w, h, u } = this, cx = w / 2, cy = h / 2;
      this.time += dt;
      this.panel(s);
      g.setTransform(this.k, 0, 0, this.k, 0, 0);
      g.clearRect(0, 0, w, h);
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.lineJoin = 'round';

      const scoped = me.scoped && me.gun.def.glass && view.zoom > 1.9;
      if (this.creamed > this.time) this.splat(w, h);
      if (this.dazzled > this.time) this.white(w, h);
      if (this.gild > 0) { g.globalAlpha = clamp(this.gild * 1.25, 0, 1); g.fillStyle = '#fff1cf'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
      if (scoped) this.scope(cx, cy, Boolean(me.gun.def.fitted));
      else this.frame(w, h, u);

      /* ---- bars and names over heads ---- */
      for (const f of game.foes) {
        const rival = f.kind === 'human', def = CS.ENEMIES[f.kind], since = view.t - (f.seenHurt === undefined ? -9 : f.seenHurt);
        if (CS.veiled(f, view.t) || f.kind === 'boss' || (!rival && f.kind !== 'dummy' && since > 2.6) || f.y < -0.5) continue;
        const p = view.place(f.x, f.y + def.height * (rival && game.sizeOf ? game.sizeOf(f) : 1) + 0.28, f.z);
        if (!p) continue;
        if (rival && s.watch && view.watchK > 0 && (s.watch.id === f.id || game.mode !== 'team')) continue;
        if (rival && !game.canSpot([view.eye.x, view.eye.y, view.eye.z], f.x, f.y + 1.5, f.z)) continue;
        const d = Math.hypot(f.x - view.eye.x, f.z - view.eye.z), wide = clamp((210 * view.zoom) / d, 26, 84) * u, a = rival ? 1 : clamp((2.6 - since) * 2, 0, 1);
        if (since < 2.6 || rival) this.health(p.x, p.y, wide, f.hp / f.max, a, false);
        if (f.kind === 'dummy') { if (Math.abs(p.x - cx) < 46 * u) this.write(Math.round(d) + ' m', p.x, p.y - 8 * u, 13 * u, 700, '#fff'); continue; }
        if (rival) this.write(f.name || 'Rival', p.x, p.y - 8 * u, 14 * u, 700, game.mode === 'team' ? RED : '#fff');
      }
      for (const q of game.players) {
        if (q.me || (s.watch && view.watchK > 0 && s.watch.id === q.id) || (!q.alive && game.kind === 'snow')) continue;
        const p = view.place(q.x, (q.y || 0) + (q.alive ? (q.thing === undefined ? 1.82 * (game.sizeOf ? game.sizeOf(q) : 1) : 1.05) : 0.6) + 0.3, q.z);
        if (!p) continue;
        if (!game.calm) this.health(p.x, p.y, 54 * u, (q.hp || 0) / (q.maxHp || 100), 1, true, game.mode === 'team' && BLUE);
        this.write(q.alive ? q.name : q.name + ' is down', p.x, p.y - 8 * u, 14 * u, 700, !q.alive ? '#ff9a8a' : game.mode === 'team' ? BLUE : '#fff');
      }

      if (me.alive && game.mode !== 'range') this.threats(s, cx, cy, u);
      if (me.alive) for (const d of game.drops) if (d.type === 'rocket') this.treasure(s, d, cx, cy, u);
      if (game.mode === 'team') { if (CS.TEAM.late(game.kind)) this.late(s, cx, cy, u); else if (game.party) this.party(s, cx, cy, u); else this.battle(s, cx, cy, u); }
      if (game.core) this.baseMarks(s, cx, cy, u);
      if (game.quest) this.questMarks(s, cx, cy, u);
      if (s.race) this.raceMarks(s, cx, cy, u);
      if (s.find && s.find.is === 'open' && me.alive) this.treasure(s, s.find.door, cx, cy, u, 'Secret door', '#ffc83c', '#ffeeb8');
      if (this.calls.length) this.calling(s, dt, cx, cy, u);

      /* ---- numbers that fly off ---- */
      this.pops = this.pops.filter((p) => (p.t += dt) < 0.85);
      for (const p of this.pops) {
        const at = view.place(p.x, p.y, p.z);
        if (!at) continue;
        const a = clamp((0.85 - p.t) * 4, 0, 1), rise = (1 - Math.exp(-p.t * 5)) * 34 * u, big = p.kind === 'head' ? 25 : p.kind === 'score' ? 16 : p.kind === 'blast' ? 23 : p.kind === 'burn' ? 15 : 19;
        g.globalAlpha = a;
        this.write(p.text || Math.round(p.n), at.x + p.side * 46 * u * Math.min(1, p.t * 4), at.y - rise - 10, big * u * (1 + Math.max(0, 0.09 - p.t) * 5), 800, p.kind === 'head' ? '#ffd84a' : p.kind === 'blast' || p.kind === 'burn' ? '#ffb07a' : p.kind === 'score' ? '#d9f2dc' : '#fff');
        g.globalAlpha = 1;
      }

      /* ---- where the pain came from ---- */
      this.cuts = this.cuts.filter((c) => (c.t += dt) < 1.1);
      for (const c of this.cuts) {
        const a = -wrap(Math.atan2(-(c.x - me.x), -(c.z - me.z)) - me.yaw) - Math.PI / 2, r = 92 * u;
        g.globalAlpha = 1 - c.t / 1.1;
        g.strokeStyle = '#ff3b28'; g.lineWidth = 9 * u; g.lineCap = 'round';
        g.beginPath(); g.arc(cx, cy, r, a - 0.32, a + 0.32); g.stroke();
        g.globalAlpha = 1; g.lineCap = 'butt';
      }

      if (me.alive && !scoped && !me.thing && !me.blind && !game.calm && !(view.stage > 0.2)) this.reticle(s, cx, cy, u);
      if (this.hits > 0) {
        const r = (8 + (1 - this.hits) * 5) * u, l = 7 * u;
        g.strokeStyle = this.headHit ? '#ffd84a' : '#fff'; g.lineWidth = 2.6; g.globalAlpha = this.hits;
        g.beginPath();
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(cx + a * r, cy + b * r); g.lineTo(cx + a * (r + l), cy + b * (r + l)); }
        g.stroke(); g.globalAlpha = 1;
        this.hits = Math.max(0, this.hits - dt * 5.5);
      }

      if (this.plate > 0) {
        /* A small shield where the cross of a hit would be. */
        const r = 11 * u, y = cy + 30 * u;
        g.globalAlpha = this.plate;
        for (const [w, c] of [[5, 'rgba(8,11,12,.6)'], [2.4, '#cfe4ff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(cx - r, y - r); g.lineTo(cx + r, y - r); g.lineTo(cx + r, y + r * 0.2); g.lineTo(cx, y + r * 1.15); g.lineTo(cx - r, y + r * 0.2); g.closePath(); g.stroke(); }
        g.globalAlpha = 1; this.plate = Math.max(0, this.plate - dt * 3);
      }
      if (!me.alive && view.watchK > 0 && s.watch) this.looking(s, cx, h, u);
      if (this.blocked > 0) {
        g.globalAlpha = this.blocked; g.strokeStyle = '#7fd0ff'; g.lineWidth = 7 * u;
        g.beginPath(); g.arc(cx, cy, 70 * u, 0, TAU); g.stroke();
        g.globalAlpha = 1; this.blocked = Math.max(0, this.blocked - dt * 4);
      }
      this.words(dt, cx, h, u);
    }
    /* Who you are looking at while you are down. */
    looking(s, cx, h, u) {
      const { watch, view, game } = s, a = view.watchK, g = this.g, y = h - (s.touch ? 34 : 44) * u;
      const who = game.foes.find((f) => watch.orbit && f.kind === 'human' && !f.dead && f.id === watch.id) || game.players.find((p) => p.id === watch.id);
      g.globalAlpha = a;
      this.write((watch.orbit ? '' : 'Watching ') + watch.name, cx, y - 46 * u, 27 * u, 800, '#fff', 112, true);
      if (who) this.health(cx, y - 34 * u, 190 * u, (who.hp || 0) / (who.max || who.maxHp || 100), a, !watch.orbit);
      g.globalAlpha = a;
      if (s.back) this.write(s.back, cx, y - 8 * u, 15 * u, 650, '#fff', 100, true);
      g.globalAlpha = 1;
    }

    health(x, y, wide, v, a, friend, color) {
      const g = this.g, h = 5;
      g.globalAlpha = a;
      g.fillStyle = 'rgba(8,11,12,.6)';
      g.fillRect(x - wide / 2 - 1.5, y - 1.5, wide + 3, h + 3);
      g.fillStyle = color || (friend ? '#7fe08f' : v > 0.35 ? '#fff' : '#ff5a44');
      g.fillRect(x - wide / 2, y, wide * clamp(v, 0, 1), h);
      g.globalAlpha = 1;
    }

    /* Four corner brackets, like a camcorder. */
    frame(w, h, u) {
      const g = this.g, m = Math.max(12, Math.min(w, h) * 0.03), l = 26 * u;
      const st = this.safe || (this.safe = getComputedStyle(document.documentElement)), px = (n) => parseFloat(st.getPropertyValue(n)) || 0;
      const L = Math.max(m, px('--sl')), R = w - Math.max(m, px('--sr')), T = m, B = h - m;
      g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 2;
      g.beginPath();
      for (const [x, y, a, b] of [[L, T, 1, 1], [R, T, -1, 1], [L, B, 1, -1], [R, B, -1, -1]]) { g.moveTo(x + a * l, y); g.lineTo(x, y); g.lineTo(x, y + b * l); }
      g.stroke();
    }

    /* The focus square. It opens up as your aim gets worse and closes on a target. */
    reticle(s, cx, cy, u) {
      const { me, dt } = s, g = this.g, gun = me.gun.def;
      const wide = (gun.spread || 0.012) + (gun.draw ? (1 - me.taut) * 0.03 : 0) + me.bloom + Math.hypot(me.vx, me.vz) * 0.0018, px = this.h / ((s.view.camera.fov * Math.PI) / 180);
      this.gap = damp(this.gap, clamp(wide * px * 1.5, 9, 78) + (s.locked ? -2 : 0), 18, dt);
      const r = this.gap, l = 7 * u;
      g.lineWidth = 2;
      for (const [w, c] of [[4.2, 'rgba(8,11,12,.42)'], [2, s.locked ? '#ff4a35' : '#fff']]) {
        g.lineWidth = w; g.strokeStyle = c;
        g.beginPath();
        /* The sights on the gun do the job while you aim. */
        if (me.scoped) break;
        if (gun.reach) { g.arc(cx, cy, 13 * u, -2.5, -0.64); } else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(cx + a * r, cy + b * (r - l)); g.lineTo(cx + a * r, cy + b * r); g.lineTo(cx + a * (r - l), cy + b * r); }
        g.stroke();
      }
      g.fillStyle = s.locked ? '#ff4a35' : '#fff';
      g.beginPath(); g.arc(cx, cy, 1.9, 0, TAU); g.fill();
      /* How far the string is back. */
      if (me.taut) { const q = (me.scoped ? 26 : 30) * u, full = me.taut >= 1; for (const [w, c] of [[6, 'rgba(8,11,12,.45)'], [3.4, full ? '#ffcf3f' : '#fff']]) { g.lineWidth = w * u; g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, q, Math.PI * 0.5 - Math.PI * 0.8 * me.taut, Math.PI * 0.5 + Math.PI * 0.8 * me.taut); g.stroke(); } }
      /* Looking for something the hook can hold on to. */
      if (me.seek && s.game.time - me.seek.t < 0.12 && me.kit.def.pulls && !me.zip) this.write(me.seek.ok ? me.kitCool > 0 ? 'Not ready yet' : 'Let go to fly there' : 'Aim at a roof or a wall', cx, cy + 58 * u, 15 * u, 700, me.seek.ok && me.kitCool <= 0 ? '#ffcf3f' : '#ffb3a6');
      /* Or for a place where a door could stand. */
      if (me.seek && s.game.time - me.seek.t < 0.12 && me.kit.def.doors) this.write(me.seek.ok ? `Let go to open the ${me.nextDoor ? 'orange' : 'blue'} door` : me.seek.why, cx, cy + 58 * u, 15 * u, 700, me.seek.ok ? me.nextDoor ? '#ffb25e' : '#8cc4ff' : '#ffb3a6');
      if (me.reloading > 0 && me.reloadFor && !gun.draw) { g.strokeStyle = 'rgba(8,11,12,.45)'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r + 13 * u, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r + 13 * u, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - me.reloading / me.reloadFor)); g.stroke(); }
    }

    /* Team battles: the score at the top, the flags, and who got whom. */
    battle(s, cx, cy, u) {
      const { me, game, dt } = s, g = this.g, mid = this.w > this.h ? cx : cx + 17 * u, a = game.points[game.side], b = game.points[1 - game.side], left = Math.ceil(game.timeLeft), top = (parseFloat((this.safe || (this.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0) + 9 * u;
      const box = (x, color, n) => { g.fillStyle = 'rgba(8,11,12,.45)'; g.fillRect(x - 21 * u, top - 2, 42 * u, 32 * u + 4); g.fillStyle = color; g.fillRect(x - 19 * u, top, 38 * u, 32 * u); g.font = `800 ${Math.round(23 * u)}px ${FACE}`; g.fillStyle = '#fff'; g.fillText(n, x, top + 24 * u); };
      box(mid - 53 * u, '#2467c4', a); box(mid + 53 * u, '#c4331f', b);
      this.write(Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), mid, top + 23 * u, 19 * u, 750, left <= 20 && game.phase === 'fight' && left % 2 ? '#ffd84a' : '#fff');
      if (me.alive && game.phase === 'fight') for (const q of game.flags) {
        const ours = q.side === game.side, seat = q.at === 'held' && game.seats[q.by], who = seat && game.standing(seat);
        if (who === me) { const h = game.spots[game.side].flag; this.treasure(s, { x: h.x, z: h.z }, cx, cy, u, 'Bring it here', '#5aa9ff', '#cfe4ff'); continue; }
        if (ours && q.at === 'home') continue;
        /* Your own flag's place matters less than the flag you have in your hands. */
        this.treasure(s, { x: who ? who.x : q.x, z: who ? who.z : q.z }, cx, cy, u, ours ? (seat ? seat.name + ' has your flag' : 'Your flag') : seat ? seat.name + ' has it' : 'Their flag', ours ? '#5aa9ff' : '#ff6a50', ours ? '#cfe4ff' : '#ffd0c4');
      }
      this.news(dt, top, u);
    }
    /* Who got whom, at the right side. */
    news(dt, top, u) {
      const g = this.g;
      this.fed = this.fed.filter((f) => (f.t += dt) < 4.5);
      /* On an upright phone the first lines of help are in the same place. */
      if (this.h > this.w && $('hint').textContent) top += 104 * u;
      const flat = this.w > this.h;
      let y = (flat ? 74 : 104) * u + top;
      /* On a phone, next to the button for seeing yourself. */
      const right = this.w - Math.max(14, parseFloat(this.safe.getPropertyValue('--sr')) || 0) - 10 * u - (document.body.classList.contains('mouse') ? 0 : 48), font = `700 ${Math.round(14 * u)}px ${FACE}`;
      g.textAlign = 'right';
      for (const f of this.fed) {
        g.globalAlpha = clamp((4.5 - f.t) * 2, 0, 1);
        const name = (p, x) => { this.write(p.me ? 'You' : p.name, x, y, 14 * u, 700, p.ours ? BLUE : RED); g.font = font; return x - g.measureText(p.me ? 'You' : p.name).width; };
        const x = name(f.who, right);
        if (f.by) { this.write(' got ', x - 1 * u, y, 14 * u, 600); g.font = `600 ${Math.round(14 * u)}px ${FACE}`; name(f.by, x - 2 * u - g.measureText(' got ').width); } else this.write('Down: ', x - 1 * u, y, 14 * u, 600);
        y += 20 * u;
      }
      g.textAlign = 'center'; g.globalAlpha = 1;
    }

    /* Gun game: how far you are, and how far the best of the others. Infection: how many people are left, and how many zombies there are. */
    party(s, cx, cy, u) {
      const { me, game, dt } = s, g = this.g, tall = this.h >= this.w, mid = tall ? cx + 47 * u : cx, gap = (tall ? 48 : 60) * u, left = Math.ceil(game.timeLeft), top = (parseFloat((this.safe || (this.safe = getComputedStyle(document.documentElement))).getPropertyValue('--st')) || 0) + 9 * u, mine = game.mySeat;
      const box = (x, color, n, name) => { g.fillStyle = 'rgba(8,11,12,.45)'; g.fillRect(x - 21 * u, top - 2, 42 * u, 32 * u + 4); g.fillStyle = color; g.fillRect(x - 19 * u, top, 38 * u, 32 * u); g.font = `800 ${Math.round(23 * u)}px ${FACE}`; g.fillStyle = '#fff'; g.fillText(n, x, top + 24 * u); this.write(name, x, top + 48 * u, 12.5 * u, 700); };
      this.write(Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), mid, top + 23 * u, 19 * u, 750, left <= 20 && game.phase === 'fight' && left % 2 ? '#ffd84a' : '#fff');
      if (game.ladder) {
        const best = game.seats.filter((q) => q !== mine).sort((a, b) => b.kills - a.kills)[0];
        box(mid - gap, '#2467c4', Math.min(game.goal, (mine ? mine.kills : 0) + 1), 'You');
        if (best) box(mid + gap, '#c4331f', Math.min(game.goal, best.kills + 1), best.name);
      } else {
        const people = game.seats.filter((q) => !q.side), zombies = game.seats.length - people.length;
        box(mid - gap, '#2467c4', people.length, people.length === 1 ? 'Person' : 'People');
        box(mid + gap, '#5d7f22', zombies, zombies === 1 ? 'Zombie' : 'Zombies');
        /* So nobody can hide for ever: the last one, and everybody near the end. */
        if (me.alive && game.side && game.phase === 'fight' && (people.length === 1 || game.timeLeft < 45)) for (const q of people) { const p = game.standing(q); if (p) this.treasure(s, { x: p.x, z: p.z }, cx, cy, u, q.name, '#5aa9ff', '#cfe4ff'); }
      }
      this.news(dt, top + 12 * u, u);
    }

    /* Something worth finding: a marker you can follow from anywhere. */
    treasure(s, d, cx, cy, u, name = 'Rocket launcher', color = '#ff9d3c', light = '#ffd9a8', top = 74) {
      const { me, view } = s, g = this.g, far = Math.hypot(d.x - me.x, d.z - me.z), p = view.place(d.x, 1.75, d.z), text = Math.max(1, Math.round(far)) + ' m';
      const gem = (x, y, r) => { for (const [k, c] of [[r + 3, 'rgba(8,11,12,.6)'], [r, color]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - k); g.lineTo(x + k * 0.72, y); g.lineTo(x, y + k); g.lineTo(x - k * 0.72, y); g.closePath(); g.fill(); } };
      if (p && p.x > 26 && p.x < this.w - 26) {
        const y = clamp(p.y, top * u, this.h * 0.62);
        gem(p.x, y, 9 * u);
        this.write(name, p.x, y - 16 * u, 14 * u, 700, light);
        this.write(text, p.x, y + 26 * u, 14 * u, 700);
        return;
      }
      const side = wrap(Math.atan2(-(d.x - me.x), -(d.z - me.z)) - me.yaw) > 0 ? -1 : 1, x = cx + side * Math.min(cx - 44, 250 * u), y = cy - 62 * u;
      gem(x, y, 9 * u);
      g.fillStyle = color;
      g.beginPath(); g.moveTo(x + side * 24 * u, y); g.lineTo(x + side * 14 * u, y - 7 * u); g.lineTo(x + side * 14 * u, y + 7 * u); g.closePath(); g.fill();
      this.write(text, x, y + 26 * u, 14 * u, 700);
    }

    /* Arrows for enemies you cannot see. The ones about to hit you are red. */
    threats(s, cx, cy, u) {
      const { me, game, view } = s, g = this.g, half = Math.atan(Math.tan((view.camera.fov * Math.PI) / 360) * view.camera.aspect);
      const list = [];
      for (const f of game.foes) {
        if (f.dead || f.calmly || CS.veiled(f, view.t) || f.y < -1 || (f.kind === 'ghost' && Math.hypot(f.x - me.x, f.z - me.z) > 6)) continue;
        const dx = f.x - me.x, dz = f.z - me.z, off = wrap(Math.atan2(-dx, -dz) - me.yaw);
        if (Math.abs(off) < half * 0.96 || (game.mode === 'team' && Math.hypot(dx, dz) > 9)) continue;
        list.push({ off, d: Math.hypot(dx, dz), hot: f.state === 'attack' || f.state === 'charge' || f.state === 'throw' });
      }
      list.sort((a, b) => a.d - b.d);
      const rx = Math.min(this.w * 0.36, 330 * u), ry = Math.min(this.h * 0.36, 190 * u);
      for (const t of list.slice(0, 5)) {
        const a = -t.off, x = cx + Math.sin(a) * rx, y = cy - Math.cos(a) * ry, size = (t.d < 5 ? 13 : 10) * u;
        g.save();
        g.translate(x, y); g.rotate(Math.atan2(Math.sin(a) * rx, Math.cos(a) * ry));
        g.globalAlpha = clamp(1.3 - t.d / 20, 0.3, 1);
        g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.9, size * 0.55); g.lineTo(0, size * 0.1); g.lineTo(-size * 0.9, size * 0.55); g.closePath();
        g.lineWidth = 3; g.strokeStyle = 'rgba(8,11,12,.55)'; g.stroke();
        g.fillStyle = t.hot || t.d < 3 ? '#ff3b28' : '#fff'; g.fill();
        g.restore();
      }
    }

    /* light: the scope you can buy, with a wider and thinner ring than the one of the sniper. */
    scope(cx, cy, light) {
      const g = this.g, { w, h } = this, r = Math.min(w, h) * (light ? 0.47 : 0.44);
      if (this.lens && this.lens.light !== light) this.lens = null;
      if (!this.lens) {
        const c = (this.lens = document.createElement('canvas'));
        c.width = w; c.height = h; c.light = light;
        const q = c.getContext('2d');
        q.fillStyle = '#07090a'; q.beginPath(); q.rect(0, 0, w, h); q.arc(cx, cy, r, 0, TAU, true); q.fill('evenodd');
        const s = q.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
        s.addColorStop(0, 'rgba(7,9,10,0)'); s.addColorStop(0.75, 'rgba(7,9,10,.35)'); s.addColorStop(1, 'rgba(7,9,10,1)');
        q.fillStyle = s; q.beginPath(); q.arc(cx, cy, r + 1, 0, TAU); q.fill();
        q.strokeStyle = light ? 'rgba(8,10,11,.8)' : 'rgba(8,10,11,.95)';
        if (light) { q.lineWidth = 2; q.beginPath(); q.arc(cx, cy, r * 0.16, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { q.moveTo(cx + a * r * 0.16, cy + b * r * 0.16); q.lineTo(cx + a * r * 0.34, cy + b * r * 0.34); } q.stroke(); }
        else {
        q.lineWidth = 1.4; q.beginPath(); q.moveTo(cx - r, cy); q.lineTo(cx + r, cy); q.moveTo(cx, cy - r); q.lineTo(cx, cy + r); q.stroke();
        q.lineWidth = 6; q.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) { q.moveTo(cx + a * r, cy + b * r); q.lineTo(cx + a * r * 0.52, cy + b * r * 0.52); } q.stroke();
        q.lineWidth = 1.6; q.beginPath(); for (let i = 1; i < 5; i++) { const d = i * r * 0.1; q.moveTo(cx - 5, cy + d); q.lineTo(cx + 5, cy + d); q.moveTo(cx + d, cy - 5); q.lineTo(cx + d, cy + 5); q.moveTo(cx - d, cy - 5); q.lineTo(cx - d, cy + 5); } q.stroke();
        }
      }
      g.drawImage(this.lens, 0, 0, w, h);
      g.fillStyle = '#ff3b28'; g.beginPath(); g.arc(cx, cy, 2.4, 0, TAU); g.fill();
    }

    words(dt, cx, h, u) {
      const g = this.g, b = this.big;
      let under = 0;
      if (b) {
        b.t += dt;
        const a = Math.min(clamp(b.t * 6, 0, 1), clamp((b.time - b.t) * 3, 0, 1)), z = 1 + Math.max(0, 0.16 - b.t) * 1.6;
        g.globalAlpha = a;
        /* Long ones stay clear of the lines at the top left of a low screen. */
        const flat = this.w > h && h < 460 && b.text.length > 7, y = h * (flat ? 0.36 : this.w > h ? 0.29 : h < 720 ? 0.245 : 0.325);
        this.write(b.text, cx, y, clamp(this.w * 0.09, 40, 82) * z, 840, '#fff', 118, flat ? 0.36 : this.w > h ? 0.54 : 0.9);
        if (b.sub) { this.write(b.sub, cx, y + (flat ? 24 : 30) * u, 18 * u, 650, '#fff', 100, true); under = y + (flat ? 49 : 56) * u; }
        g.globalAlpha = 1;
        if (b.t > b.time) this.big = null;
      }
      let y = Math.max(under, h * (b ? (this.w > h ? 0.44 : 0.41) : 0.3));
      this.tips = this.tips.filter((t) => (t.t += dt) < t.time);
      for (const t of this.tips) { g.globalAlpha = Math.min(clamp(t.t * 7, 0, 1), clamp((t.time - t.t) * 3, 0, 1)); this.write(t.text, cx, y, 20 * u, 750, '#fff', 100, true); y += 27 * u; }
      g.globalAlpha = 1;
    }
  };
  CS.Hud.lerp = lerp;
})();
