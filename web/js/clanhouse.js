/* Camera Shooter - the clan house, new in version 4.3: a hall where everybody in a clan can meet, walk about, dance and look at
   the trophies of the clan. Nobody has a gun in there and nobody can be hurt. The trophies are worked out from what the database
   knows about the clan already: how many are in it, its points, its battles and the tournaments. The house of a clan is a room
   like the ones for friends, and its code comes from the name of the clan. Whoever is not in the clan is not let in: every phone
   looks at the signed names (rooms in online/database.rules.json). What it looks like is in hall.js.
   It adds to clans.js, wars.js, main.js and menu.js.                                                                        */
(function () {
  const CS = globalThis.CS, $ = (id) => document.getElementById(id), { at } = CS;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const num = (n) => (+n || 0).toLocaleString('en'), many = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PROBLEM = 'You need the internet to open the clan house.';

  /* ---------- the trophies. how: what the clan has to do. of: how far it is, and how far it has to go ---------- */
  const TROPHIES = [
    { id: 'key', name: 'Golden key', how: 'Start a clan', of: () => [1, 1], unit: '' },
    { id: 'five', name: 'Five stars', how: '5 players in the clan', of: (f) => [f.count, 5], unit: 'players' },
    { id: 'ten', name: 'Shield of ten', how: '10 players in the clan', of: (f) => [f.count, 10], unit: 'players' },
    { id: 'full', name: 'Golden house', how: '20 players in the clan', of: (f) => [f.count, 20], unit: 'players' },
    { id: 'robots', name: 'Robot head', how: 'Beat the robots in a clan battle', of: (f) => [f.robots, 1], unit: 'battles' },
    { id: 'swords', name: 'Crossed swords', how: 'Win a battle against another clan', of: (f) => [f.wins, 1], unit: 'battles' },
    { id: 'bronze', name: 'Bronze cup', how: '10,000 clan points', of: (f) => [f.score, 1e4], unit: 'points' },
    { id: 'silver', name: 'Silver cup', how: '50,000 clan points', of: (f) => [f.score, 5e4], unit: 'points' },
    { id: 'gold', name: 'Golden cup', how: '250,000 clan points', of: (f) => [f.score, 25e4], unit: 'points' },
    { id: 'diamond', name: 'Diamond', how: '1,000,000 clan points', of: (f) => [f.score, 1e6], unit: 'points' },
    { id: 'crown', name: 'Crown', how: 'Win 5 battles against other clans', of: (f) => [f.wins, 5], unit: 'battles' },
    { id: 'champion', name: 'Champion', how: 'One of you wins a tournament', of: (f) => [f.cups, 1], unit: 'tournaments' },
  ];

  /* ---------- the hall. Everything in metres. steps: place, x and height of the stand for the best three ---------- */
  const DEN = CS.DEN = {
    half: 12, up: 2.8, most: 20, bpm: 116, dance: 3.2, trophies: TROPHIES,
    stage: [13, 4.2, 0.3], standZ: -10.2, steps: [[0, 0, 1], [1, -1.62, 0.7], [2, 1.62, 0.45]],
    gallery: [23.8, 3.1], stairs: Array.from({ length: 10 }, (_, i) => [0, -1.8 + i * 0.4, 1.66, 0.4, (i + 1) * 0.28, 0]), rails: [[-3.75, 12.3], [7.92, 7.86]], posts: [-7.6, -2.6, 2.6, 7.6],
    nobody: { id: '', name: 'Clan', colour: 6, list: [], best: [], keys: new Set(), won: {}, far: {}, wins: 0, war: null },
  };
  const [SW, SD, SH] = DEN.stage, [GW, GD] = DEN.gallery;
  Object.assign(CS.PROPS, {
    denstage: { boxes: [[0, 0, SW, SD, SH, 0]] },
    denstand: { boxes: DEN.steps.map(([, x, h]) => [x, 0, 1.58, 1.42, h, 0]) },
    gallery: { boxes: [[0, 0, GW, GD, 0.24, DEN.up - 0.24], ...DEN.rails.map(([x, w]) => [x, -GD / 2 + 0.12, w, 0.14, 0.98, DEN.up]), ...DEN.posts.map((x) => [x, -GD / 2 + 0.25, 0.32, 0.32, DEN.up - 0.24, 0])] },
    denstairs: { boxes: DEN.stairs },
    couch: { boxes: [[0.08, 0, 1.0, 2.1, 0.5, 0], [-0.4, 0, 0.26, 2.1, 0.98, 0]], bounce: 9 },
    lowtable: { round: 0.62, h: 0.42 }, hearth: { boxes: [[0, 0, 3.0, 1.0, 6, 0]], tall: true }, deck: { boxes: [[0, 0, 2.2, 0.86, 1.04, 0]] }, speaker: { boxes: [[0, 0, 0.94, 0.8, 2, 0]], tall: true },
    plinth: { boxes: [[0, 0, 0.84, 0.84, 1.75, 0]], tall: true },
  });
  const WALL = 11.42, ROW = [-7.1, -5.1, -3.1, -1.1, 0.9, 2.9];
  CS.MAPS.den = {
    name: 'Clan house', where: 'in the clan house', load: 'Opening the door', line: 'Your clan is at home here.', calm: true,
    half: DEN.half, tight: true, start: { x: 0, z: 7, yaw: 0 },
    props: [
      at('denstage', 0, -9.9), at('denstand', 0, DEN.standZ, 0, { y: SH }), at('deck', -4.7, -10, 0, { y: SH }), at('speaker', -5.95, -10.9, 14, { y: SH }), at('speaker', 5.95, -10.9, -14, { y: SH }), at('piano', 4.55, -9.7, -24, { y: SH }),
      at('gallery', 0, DEN.half - GD / 2 - 0.12), at('denstairs', -10.95, DEN.half - GD - 0.12 - 2), at('zip', 3.2, 9.5, 0, { y: DEN.up, to: [3.95, 0, -6.4] }),
      ...ROW.map((z, i) => at('plinth', -WALL, z, 90, { look: i })), ...ROW.map((z, i) => at('plinth', WALL, z, -90, { look: 6 + i })),
      at('hearth', 11.55, 6, -90), at('couch', 7.9, 6, 0), at('couch', 9.7, 7.7, 90), at('lowtable', 9.6, 5.9),
      at('bouncy', -5.7, 5.7), at('arcades', 6.4, 11.3, 90, { look: 1 }), at('popcorn', -4.4, 11, 180), at('foodtable', -6.6, 10.7, 0, { look: 2 }), at('potpalm', -8.6, 11), at('potpalm', 9.4, 11),
    ],
  };
  /* What there is to read, and from how near. */
  DEN.spots = [...ROW.map((z, i) => ({ x: -WALL, z, n: i })), ...ROW.map((z, i) => ({ x: WALL, z, n: 6 + i }))];

  /* ---------- working it out ---------- */
  const seen = (list) => (Array.isArray(list) ? list.filter((s) => typeof s === 'string') : []);
  /* f: { count, score, robots, wins, cups }. had: the trophies that this phone has seen there before. They stay, whatever happens later. */
  CS.denTrophies = (f, had = []) => {
    const won = {}, far = {};
    for (const q of TROPHIES) { const [n, all] = q.of(f); far[q.id] = [Math.max(0, +n || 0), all]; won[q.id] = n >= all || had.includes(q.id); }
    return { won, far };
  };
  /* How a battle that is over ended for this clan: 'c' won against a clan, 'r' won against the robots, '' for anything else. */
  CS.denWar = (w, hits, id, now) => { if (CS.warState(w, now) !== 'over') return null; const { lead } = CS.warTable(w, hits, now); return (lead === 'a' ? w.a : lead === 'b' ? w.b : '') === id ? (w.robots ? 'r' : 'c') : ''; };
  /* The room of a clan: always the same six letters for the same clan. */
  CS.denCode = (id) => {
    const spin = (seed) => { let h = seed; for (const c of `den:${id}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
    for (let go = 0; ; go++) { const a = spin(2166136261 + go), b = spin(40503 + go * 7), code = [0, 1, 2].map((i) => LETTERS[Math.floor(a / 31 ** i) % 31] + LETTERS[Math.floor(b / 31 ** i) % 31]).join(''); if (!CS.OPEN_ROOMS.includes(code)) return code; }
  };
  /* How often a phone tells the others where it is: with many people a little less, and hardly ever while nobody is there. */
  CS.denBeat = (others) => (!others ? 1.5 : others < 4 ? 1 / 9 : others < 9 ? 1 / 6 : 1 / 4);
  const kept = (id) => { const q = CS.store.json('cs2den', {})[id] || {}; return { war: q.war && typeof q.war === 'object' ? q.war : {}, had: seen(q.had), told: seen(q.told) }; };
  const keep = (id, q) => { const all = CS.store.json('cs2den', {}), ids = Object.keys(all).filter((k) => k !== id).slice(-4); CS.store.set('cs2den', JSON.stringify({ ...Object.fromEntries(ids.map((k) => [k, all[k]])), [id]: q })); };

  /* ---------- the database ---------- */
  (CS.ACCOUNT_ADDONS = CS.ACCOUNT_ADDONS || []).push({
    /* Everything about your clan that hangs on the walls. null: you are in none. Throws without the internet. */
    async denLook() {
      const { app, key } = this, id = await this.myClan(true);
      if (!id) return null;
      const soft = (p) => p.catch((e) => { console.warn(e); return null; }), now = app.pals.now;
      const [q, all] = await Promise.all([this.ask('clans/' + id, { open: true }), this.ask('members/' + id)]), clan = CS.readClan(id, q);
      if (!clan || !all || !all[key]) return null;
      const list = Object.entries(all).map(([k, p]) => ({ key: k, name: String((p && p.n) || k).slice(0, 12), score: (p && +p.s) || 0 })).sort((x, y) => y.score - x.score || x.key.localeCompare(y.key)), store = kept(id);
      const [cards] = await Promise.all([
        Promise.all(list.slice(0, 3).map((p) => soft(this.ask('cards/' + p.key, { open: true })))),
        soft(this.warLook()),
        /* Battles that are over never change, so each of them is only read once. */
        soft((async () => {
          const of = (side) => this.ask('wars', { orderBy: JSON.stringify(side), equalTo: JSON.stringify(id), limitToLast: 10 }), both = await Promise.all([of('a'), of('b')]);
          const news = Object.entries({ ...both[0], ...both[1] }).map(([k, w]) => CS.readWar(k, w)).filter((w) => w && store.war[w.id] === undefined && CS.warState(w, now) === 'over');
          await Promise.all(news.map(async (w) => { const how = CS.denWar(w, (await this.ask('hits/' + w.id, { orderBy: '"s"', limitToLast: 100 })) || {}, id, now); if (how !== null) store.war[w.id] = how; }));
        })()),
      ]);
      if (this.key !== key) return null;
      const ends = Object.values(store.war), facts = { count: list.length, score: clan.score, robots: ends.filter((w) => w === 'r').length, wins: ends.filter((w) => w === 'c').length, cups: (app.cupsOver || []).filter((c) => c.top && all[c.top.key]).length };
      const { won, far } = CS.denTrophies(facts, store.had), have = TROPHIES.filter((t) => won[t.id]).map((t) => t.id), fresh = have.filter((t) => !store.told.includes(t));
      keep(id, { war: store.war, had: have, told: have });
      const best = list.slice(0, 3).map((p, i) => { const mine = p.key === key, card = mine ? { look: app.set.look, hat: app.set.hat, pack: app.set.pack } : CS.readCard(cards[i]) || {}; return { ...p, look: card.look || 0, hat: card.hat || '', pack: card.pack || '' }; });
      return { id, name: clan.name, colour: clan.colour, list, best, keys: new Set(list.map((p) => p.key)), won, far, fresh, wins: facts.wins + facts.robots, war: this.denFight(id) };
    },
    /* The battle that is on, for the board on the wall. */
    denFight(id) {
      const w = this.war && this.war.on, now = this.app.pals.now;
      if (!w) return null;
      const t = CS.warTable(w, this.war.hits[w.id], now), mine = w.a === id ? 'a' : 'b', side = (k) => ({ name: w.names[k], colour: w.colours[k], ...t[k] });
      return { left: CS.warState(w, now) === 'on' ? CS.leftOf(w.began + CS.WAR.time - now + Date.now()) + ' left' : 'Last games', sides: [side(mine), side(mine === 'a' ? 'b' : 'a')] };
    },
    /* Who is in the house at this moment. */
    async denWho(id, list) {
      const all = (await this.ask(`rooms/${CS.denCode(id)}/p`)) || {}, now = this.app.pals.now, names = new Set(list.map((p) => p.key));
      return [...new Set(Object.values(all).filter((p) => p && typeof p.n === 'string' && now - p.t < 20000 && names.has(p.n.toLowerCase())).map((p) => p.n))];
    },
  });

  /* ---------- the game ---------- */
  const HANDS = /^(trigger|tap|reload|slot|last|wheel|browse|pick|scope|kitdown|kit)$/;
  (CS.ADDONS = CS.ADDONS || []).push({
    /* Are you in there? */
    get homely() { return Boolean(!this.idle && this.game && this.game.calm); },
    denAct(name) { return this.homely && HANDS.test(name); },
    async denGo() {
      if (this.busy) return;
      this.busy = true;
      const { net, account: a, menu } = this, { link } = net;
      try {
        const wait = this.ready(false);
        let den = null, why = '';
        try { den = await a.denLook(); if (!den) why = 'You are not in a clan any more.'; } catch (e) { console.warn(e); why = CS.refused(e) ? 'That was not allowed.' : PROBLEM; }
        if (!den) { menu.toast(why); return; }
        /* Your friends' room waits for you: you go back to it when you leave the house. */
        let on = false;
        if (link && link.codes && !a.banned) {
          if (this.roomBefore === undefined) this.roomBefore = link.code || '';
          try { await link.open(CS.denCode(den.id)); on = true; } catch (e) { console.warn(e); why = e.message === 'twice' ? 'You are in the house on another phone already, so you walk about alone here.' : 'You are alone in here, because the line to the others is down.'; await link.close(); }
          net.use(link);
        }
        await wait;
        CS.den = den;
        /* A prize from a battle that has just ended waits until you are back on the first screen. */
        $('present').hidden = true;
        await this.start({ mode: 'range', world: 'den', level: 1, den: den.id, ...(on ? { net: 'den', gid: den.id } : {}) });
        if (why) this.hud.tip(why, 5);
      } finally { this.busy = false; }
    },
    /* The hall is built anew when something on its walls has changed. */
    denStale() { const { id, name, colour, list, best, won, war } = CS.den || DEN.nobody, now = JSON.stringify([id, name, colour, list, best, won, war]), same = this.denBuilt === now; this.denBuilt = now; return !same; },
    /* You have just come in. */
    denKit() {
      const { me, hud, view, game } = this, den = CS.den || DEN.nobody;
      me.x += (Math.random() - 0.5) * 2; me.z += Math.random() * 0.8; game.slide(me, 0.36);
      /* In here you see yourself, unless you say otherwise. That does not change what you chose for the games. */
      view.wish = true; this.showBehind();
      this.denAt = -1; this.denIn = 0;
      hud.banner(den.name, 'Welcome to the clan house', 2.8);
      this.sound.play('door', { vol: 0.6 });
      const t = this.input.isTouch, K = (id) => this.input.label(id);
      $('hint').textContent = t ? 'Walk up to a trophy to read about it. The smile has your emotes: dance!' : `Walk up to a trophy to read about it. ${K('emote')}: emotes and dances. ${K('behind')}: change the view.`;
      clearTimeout(this.hintT); this.hintT = setTimeout(() => { $('hint').textContent = ''; }, 9000);
      const news = (den.fresh || []).map((id) => TROPHIES.find((q) => q.id === id));
      if (news.length) setTimeout(() => {
        if (this.game !== game) return;
        hud.banner(news.length === 1 ? news[0].name : `${news.length} new trophies`, news.length === 1 ? 'A new trophy for your clan!' : news.slice(0, 3).map((q) => q.name).join(', ') + (news.length > 3 ? ' and more' : ''), 3.6);
        this.sound.play('award', { vol: 1 });
        for (const x of [-3, 0, 3]) for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28; view.fx.spark(x, 2.2, -6.6, [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], 1, [[2.4, 1.7, 0.4], [0.5, 1.4, 2.6], [2.4, 0.5, 1.2]][i % 3], 5); }
        den.fresh = [];
      }, 3300);
    },
    /* Every frame: who stands on the dance floor, and what you stand in front of. */
    denStep(dt) {
      const { me, game, view } = this, den = CS.den || DEN.nobody;
      if ((this.denIn = (this.denIn || 0) - dt) > 0) return;
      this.denIn = 0.12;
      view.world.feet = [me, ...game.players].filter((p) => (p.y || 0) < 0.4).map((p) => [p.x, p.z]);
      let got = -1, near = 2.1;
      for (const q of DEN.spots) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < near && me.y < 1.5) { near = d; got = q.n; } }
      if (got === this.denAt) return;
      this.denAt = got;
      const box = $('plaque'), q = TROPHIES[got];
      box.hidden = !q;
      if (!q) return;
      const [n, all] = den.far[q.id] || [0, 1], won = den.won[q.id];
      box.classList.toggle('won', Boolean(won));
      box.replaceChildren(make('b', { textContent: q.name }), make('span', { textContent: q.how }), make('em', { textContent: won ? 'Your clan has it' : all > 1 ? `${num(Math.min(n, all))} of ${num(all)} ${q.unit}` : 'Not yet' }));
      if (!won && all > 1) { const bar = make('i'); bar.style.setProperty('--at', ((Math.min(n, all) / all) * 100).toFixed(1) + '%'); box.append(bar); }
    },
    denOff() { $('plaque').hidden = true; },
    get denLine() { const n = this.game.players.length, { name } = CS.den || DEN.nobody; return this.net.mode === 'den' ? `${name}: ${n === 1 ? 'only you are here' : n + ' of you are here'}` : `${name}: you are alone, offline`; },
    /* Only whoever is in the clan comes in. A new member may be in the list since a moment ago, so look again now and then. */
    denKnows(p) {
      const { keys, id } = CS.den || DEN.nobody, k = p.signed && p.name.toLowerCase();
      if (!k) return false;
      if (!keys.has(k) && !(this.denAsked > performance.now() - 20000)) {
        this.denAsked = performance.now();
        this.account.ask('members/' + id).then((all) => { if (all && CS.den && CS.den.id === id) CS.den.keys = new Set(Object.keys(all)); }, () => {});
      }
      return keys.has(k);
    },
  });

  /* ---------- on the page of your clan ---------- */
  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    denStart() { const { app } = this; $('denenter').addEventListener('click', async () => { const b = $('denenter'); app.sound.wake(); this.tap(); if (app.busy) return; b.disabled = true; b.textContent = 'Opening the door'; try { await app.denGo(); } finally { b.disabled = false; b.textContent = 'Visit the clan house'; } }); },
    denDraw() {
      const { app, seen: s } = this, inIt = Boolean(s && app.account.uid && app.account.clan === s.clan.id);
      $('denrow').hidden = !inIt;
      if (!inIt) return;
      const { clan, list } = s, say = $('denwho');
      if (this.denFor !== clan.id) { this.denFor = clan.id; say.textContent = ''; }
      app.account.denWho(clan.id, list).then((all) => { if (this.at !== 'clan' || this.denFor !== clan.id) return; const others = all.filter((n) => n.toLowerCase() !== app.account.key); say.textContent = others.length ? `${others.slice(0, 2).join(' and ')}${others.length > 2 ? ` and ${many(others.length - 2, 'other')}` : ''} ${others.length === 1 ? 'is' : 'are'} in there now.` : 'Look at your trophies, dance, and meet your clan.'; }, () => { say.textContent = 'Look at your trophies, dance, and meet your clan.'; });
    },
  });

  /* ---------- what is played in there: a tune to dance to, 116 beats a minute like the lights in the floor ---------- */
  if (CS.Music) CS.Music.songs.den = { bpm: DEN.bpm, bars: 16, vol: 0.5, write(b, at1, beat) {
    const Am = [57, 60, 64, 67], F = [53, 57, 60, 64], C = [55, 60, 64, 67], G = [55, 59, 62, 67], Dm = [53, 57, 62, 65], E = [56, 59, 62, 64];
    const way = [[Am, 45], [F, 41], [C, 36], [G, 43], [Am, 45], [F, 41], [Dm, 38], [E, 40], [F, 41], [G, 43], [Am, 45], [C, 36], [F, 41], [G, 43], [Dm, 38], [E, 40]];
    way.forEach(([notes, root], n) => {
      const low = root > 42 ? root - 12 : root;
      /* The bass walks up and down in octaves. */
      for (let i = 0; i < 8; i++) if (i !== 3) b.bass(at1(n, i / 2), low + (i % 2 ? 12 : 0) + (i === 7 ? -2 : 0), beat * (i % 2 ? 0.3 : 0.42), i % 2 ? 0.16 : 0.24, 0.35);
      for (let i = 0; i < 4; i++) { b.kick(at1(n, i), 0.55); if (i % 2) b.snare(at1(n, i), 0.34); b.hat(at1(n, i + 0.5), 0.15, true, 0.2); }
      for (let i = 0; i < 16; i++) if (n > 1) b.hat(at1(n, i / 4), i % 4 === 0 ? 0.03 : 0.055, false, i % 2 ? -0.3 : 0.1);
      /* A guitar on the off beats, and strings that answer. */
      for (const k of [0.75, 1.5, 2.75, 3.5]) for (const q of notes.slice(1)) b.pluck(at1(n, k), q + 12, 0.07, 0.4, 0.16);
      b.pad(at1(n, 0), notes, beat * 4, n < 8 ? 0.045 : 0.065, 1300);
      if (n >= 8) [0, 1, 2, 3, 2, 1, 3, 2].forEach((k, i) => b.string(at1(n, i * 0.5), notes[k] + 24, 0.055, i % 2 ? 0.45 : -0.45));
      if (n % 4 === 3) b.brass(at1(n, 3), notes.slice(1).map((q) => q + 12), beat * 0.4, 0.13);
    });
    for (const n of [0, 8]) b.crash(at1(n, 0), 0.22);
    for (const [n, k, note, len] of [[2, 0, 76, 1], [2, 1, 79, 0.5], [2, 1.5, 76, 1.5], [3, 0, 74, 1.5], [3, 1.5, 71, 1.5], [4, 0, 72, 1], [4, 1, 76, 0.5], [4, 1.5, 81, 1.5], [5, 0, 79, 1], [5, 1, 77, 2], [6, 0, 77, 1], [6, 1, 76, 0.5], [6, 1.5, 74, 1.5], [7, 0, 76, 3], [8, 0, 81, 1.5], [8, 1.5, 79, 0.5], [8, 2, 77, 1.5], [9, 0, 79, 1.5], [9, 1.5, 77, 0.5], [9, 2, 74, 1.5], [10, 0, 76, 2.5], [11, 0, 79, 1], [11, 1, 76, 1], [11, 2, 72, 1.5], [12, 0, 81, 1.5], [12, 1.5, 84, 1.5], [13, 0, 83, 1.5], [13, 1.5, 79, 1.5], [14, 0, 77, 1], [14, 1, 81, 1], [14, 2, 77, 1.5], [15, 0, 76, 2], [15, 2, 80, 1.5]]) b.sing(at1(n, k), note, len * beat, 0.16);
  } };
})();
