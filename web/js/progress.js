/* Camera Shooter - what a player has done, earned and bought: awards, missions, coins, the shop,
   and how all of it is saved. No drawing and no page in here, so it can be tested on its own. */
(function (root) {
  const CS = root.CS, { clamp } = CS;

  /* ================= awards ================= */

  CS.AWARDS = [
    ['First Blood', 'Beat your first enemy'], ['Squad Up', 'Play with a friend'], ['Survivor', 'Reach wave 5'], ['Night Shift', 'Reach wave 10'],
    ['Headhunter', '10 headshots in one game'], ['Slayer', '50 kills in one game'], ['Unstoppable', '20 kills in a row without being hit'], ['Not a Scratch', 'Clear wave 3 or later without being hit'],
    ['Boss Down', 'Beat the Scrap Titan'], ['Big Bang', 'Beat 5 enemies with one blast'], ['Roof Party', 'Beat 10 enemies from up high in one game'], ['Blade Master', '15 kills with a blade in one game'],
    ['Duelist', 'Win a duel'], ['Flawless', 'Win a duel without losing a round'], ['Regular', 'Play 20 games'], ['New Toy', 'Unlock a new gun'], ['Collector', 'Unlock the Uzi, the crossbow, the machine gun and the ray gun'],
    ['Shopper', 'Buy something in the shop'], ['Big Spender', 'Own 10 things from the shop'], ['World Tour', 'Clear a wave on all six maps'], ['Deep Freeze', 'Freeze 5 enemies with one bomb'], ['Hundred Club', 'Finish 100 missions'], ['ARX Legend', 'Unlock the ARX'],
  ];
  CS.awardsIn = (got) => CS.AWARDS.filter(([name]) => got.includes(name)).length;

  /* ================= what is counted ================= */

  /* The first seven are as old as missions are, and are saved by name. The rest came later and are saved
     by their place in this list, so only ever add at the end. A gun's own name counts its kills. */
  CS.TALLY = ['heads', 'sniper', 'blades', 'high', 'blast', 'boss', 'drones'];
  CS.MORE = [
    'rifle', 'shotgun', 'pistol', 'revolver', 'katana', 'knife', 'grenade', 'rocket', 'uzi',
    'crossbow', 'lmg', 'raygun', 'gold', 'arx', 'burst', 'double', 'flame', 'minigun',
    'rail', 'twin', 'flare', 'bat', 'axe', 'hammer', 'saber', 'firebomb', 'icebomb',
    'mine', 'shield', 'zombies', 'runners', 'brutes', 'waves', 'clean', 'minutes', 'metres',
    'jumps', 'boxes', 'perks', 'friends', 'barrel', 'air', 'far', 'close', 'weak',
    'streak', 'spree', 'aces', 'rounds', 'flawless', 'onarena', 'onstation', 'ondesert', 'onneon',
    'onmoon', 'onjungle', 'heals', 'slides', 'slick',
  ];
  /* These keep the best there was. Everything else adds up. */
  CS.MOST = ['blast', 'streak', 'spree', 'aces'];

  /* ================= missions ================= */

  /* Finish every one of these and the gun is yours. k is what is counted, n how much of it you need.
     A finished one is kept among the awards as its gun and number (uzi1), which every version of the app keeps safe. */
  CS.MISSIONS = {
    uzi: [{ k: 'kills', n: 75, text: 'Beat 75 enemies' }, { k: 'heads', n: 25, text: 'Make 25 headshots' }, { k: 'wave', n: 4, text: 'Reach wave 4' }],
    crossbow: [{ k: 'sniper', n: 30, text: 'Beat 30 enemies with the sniper' }, { k: 'blades', n: 20, text: 'Beat 20 enemies with a blade' }, { k: 'duels', n: 3, text: 'Win 3 duels' }],
    lmg: [{ k: 'high', n: 30, text: 'Beat 30 enemies while standing on something' }, { k: 'blast', n: 4, text: 'Beat 4 enemies with one blast' }, { k: 'boss', n: 1, text: 'Beat the Scrap Titan in wave 5' }],
    raygun: [{ k: 'drones', n: 30, text: 'Shoot down 30 drones' }, { k: 'kills', n: 500, text: 'Beat 500 enemies' }, { k: 'wave', n: 10, text: 'Reach wave 10' }],
    gold: [{ k: 'awards', n: 10, text: 'Earn 10 awards' }],
    arx: [{ k: 'kills', n: 500000, text: 'Beat 500,000 enemies' }],
  };
  const GUN_COINS = 75;

  /* All the others come in rows: finish one and the next, bigger one opens. Each pays coins.
     They are worked out from what is counted, so nothing about them has to be saved.       */
  const PAY = { 3: [40, 120, 300], 4: [30, 80, 200, 500], 5: [30, 80, 200, 500, 1200] };
  const row = (group, k, name, text, ns, coins) => ({ id: group + ':' + k, group, k, name, text, ns, coins: coins || PAY[ns.length] });
  const num = (n) => n.toLocaleString('en-US');
  const named = (id) => { const w = CS.WEAPONS[id]; return w.a || (/^(ARX|Uzi)/.test(w.name) ? w.name : w.name[0].toLowerCase() + w.name.slice(1)); };
  const GUNS = [...CS.SLOTS.slice(0, 2).flatMap((s) => s.picks), 'rocket'], BLADES = CS.SLOTS[2].picks;
  const gun = (id) => row('guns', id, CS.WEAPONS[id].name, `Beat {n} enemies with the ${named(id)}`, id === 'rocket' ? [5, 25, 75, 200] : id === 'arx' ? [100, 1000, 5000, 20000] : [20, 100, 300, 1000]);
  CS.GROUPS = [['guns', 'Guns'], ['blades', 'Blades and gadgets'], ['foes', 'Enemies'], ['skill', 'Skills'], ['waves', 'Waves and maps'], ['play', 'Duels and more']];
  CS.ROWS = [
    ...GUNS.map(gun),
    ...BLADES.map((id) => row('blades', id, CS.WEAPONS[id].name, `Beat {n} enemies with the ${named(id)}`, [10, 50, 200, 600])),
    row('blades', 'grenade', 'Grenade', 'Beat {n} enemies with grenades', [10, 50, 150, 500]),
    row('blades', 'firebomb', 'Fire bomb', 'Beat {n} enemies with fire bombs', [10, 50, 150, 500]),
    row('blades', 'mine', 'Mine', 'Beat {n} enemies with mines', [10, 50, 150, 500]),
    row('blades', 'icebomb', 'Freeze bomb', 'Freeze {n} enemies', [10, 50, 200, 600]),
    row('blades', 'shield', 'Shield', 'Let your shield stop {n} damage', [100, 500, 2000, 6000]),
    row('blades', 'heals', 'Medkit', 'Use {n} medkits', [5, 25, 75, 200]),
    row('foes', 'kills', 'Everyone', 'Beat {n} enemies', [100, 1000, 5000, 25000, 100000], [50, 200, 800, 3000, 8000]),
    row('foes', 'zombies', 'Zombies', 'Beat {n} zombies', [50, 250, 1000, 4000]),
    row('foes', 'runners', 'Runners', 'Beat {n} runners', [20, 100, 400, 1500]),
    row('foes', 'drones', 'Drones', 'Shoot down {n} drones', [20, 100, 400, 1500]),
    row('foes', 'brutes', 'Brutes', 'Beat {n} brutes', [10, 50, 200, 750]),
    row('foes', 'boss', 'Scrap Titan', 'Beat the Scrap Titan {n} times', [2, 5, 15, 50], [100, 200, 500, 1500]),
    row('skill', 'heads', 'Sharp eye', 'Make {n} headshots', [50, 250, 1000, 4000]),
    row('skill', 'aces', 'Head after head', 'Make {n} headshots in one game', [5, 15, 30, 60]),
    row('skill', 'spree', 'Busy day', 'Beat {n} enemies in one game', [25, 60, 120, 250]),
    row('skill', 'streak', 'Untouched', 'Beat {n} enemies in a row without being hit', [10, 25, 50, 100]),
    row('skill', 'blast', 'Boom', 'Beat {n} enemies with one blast', [3, 5, 7, 10]),
    row('skill', 'high', 'King of the hill', 'Beat {n} enemies while standing on something', [50, 200, 800, 3000]),
    row('skill', 'air', 'Flying start', 'Beat {n} enemies while you are in the air', [5, 30, 120, 500]),
    row('skill', 'slick', 'Smooth', 'Beat {n} enemies while you slide', [5, 30, 120, 500]),
    row('skill', 'far', 'Long shot', 'Beat {n} enemies from 15 metres or more', [10, 60, 250, 1000]),
    row('skill', 'close', 'Too close', 'Beat {n} enemies within arm\'s reach', [20, 100, 400, 1500]),
    row('skill', 'weak', 'Last breath', 'Beat {n} enemies with less than 25 health left', [5, 30, 120, 500]),
    row('skill', 'barrel', 'Red barrel', 'Beat {n} enemies with exploding barrels', [5, 25, 100, 400]),
    row('waves', 'wave', 'Deeper', 'Reach wave {n}', [3, 7, 12, 18, 25]),
    row('waves', 'waves', 'Wave after wave', 'Clear {n} waves', [5, 30, 120, 500]),
    row('waves', 'clean', 'Spotless', 'Clear {n} waves without being hit', [2, 10, 40, 150]),
    row('waves', 'perks', 'Upgraded', 'Choose {n} upgrades', [5, 30, 120, 400]),
    row('waves', 'boxes', 'Finders keepers', 'Pick up {n} things', [10, 60, 250, 1000]),
    ...CS.PLACES.map((id) => row('waves', 'on' + id, CS.MAPS[id].name, `Clear {n} waves ${CS.MAPS[id].where}`, [3, 15, 50])),
    row('play', 'duels', 'Duels', 'Win {n} duels', [1, 5, 20, 75], [50, 150, 400, 1200]),
    row('play', 'rounds', 'Round by round', 'Win {n} duel rounds', [5, 25, 100, 350]),
    row('play', 'flawless', 'Five nil', 'Win {n} duels without losing a round', [1, 5, 20], [60, 200, 600]),
    row('play', 'friends', 'Together', 'Play {n} games with a friend', [1, 5, 20, 75]),
    row('play', 'games', 'One more go', 'Play {n} games', [5, 25, 100, 400]),
    row('play', 'minutes', 'Night owl', 'Play for {n} minutes', [15, 60, 300, 1200]),
    row('play', 'metres', 'Long legs', 'Walk {n} metres', [500, 3000, 15000, 60000]),
    row('play', 'jumps', 'Spring heels', 'Jump {n} times', [50, 300, 1500, 6000]),
    row('play', 'slides', 'Slip and slide', 'Slide {n} times', [30, 200, 1000, 4000]),
    row('play', 'awards', 'Trophy shelf', 'Earn {n} awards', [3, 8, 15], [100, 250, 750]),
    row('play', 'owned', 'Good customer', 'Own {n} things from the shop', [1, 5, 15, 30], [30, 100, 300, 1000]),
  ];
  CS.ROWS.forEach((r) => { r.say = (n) => r.text.replace('{n}', num(n)); });
  CS.MISSION_COUNT = CS.ROWS.reduce((s, r) => s + r.ns.length, 0) + Object.values(CS.MISSIONS).reduce((s, l) => s + l.length, 0);

  /* Every number a mission can ask for. save: { best, total, tally, more, own, got } */
  const have = (save) => ({ ...save.more, ...save.tally, ...save.total, wave: save.best.wave, awards: CS.awardsIn(save.got), owned: (save.own || []).length });
  /* How far along each mission of a gun is. */
  CS.progressOf = (id, save) => {
    const all = have(save);
    return CS.MISSIONS[id].map((m, i) => { const tag = id + (i + 1), done = save.got.includes(tag) || (all[m.k] || 0) >= m.n; return { ...m, tag, done, at: done ? m.n : all[m.k] || 0 }; });
  };
  CS.earnedGuns = (save) => CS.EARNED.filter((id) => CS.progressOf(id, save).every((m) => m.done));
  /* How many of each row are done, and how far along the next one is. */
  CS.rowsOf = (save) => { const all = have(save); return CS.ROWS.map((r) => { const at = all[r.k] || 0, done = r.ns.filter((n) => at >= n).length; return { ...r, at, done, next: r.ns[done] }; }); };
  CS.missionsDone = (save) => CS.rowsOf(save).reduce((s, r) => s + r.done, 0) + CS.EARNED.reduce((s, id) => s + CS.progressOf(id, save).filter((m) => m.done).length, 0);

  /* ================= the shop ================= */

  /* Only ever add at the end: what you own is saved by its place in this list. */
  CS.GOODS = [
    { id: 'burst', kind: 'gun', price: 500 }, { id: 'double', kind: 'gun', price: 800 }, { id: 'twin', kind: 'gun', price: 1000 }, { id: 'flare', kind: 'gun', price: 1400 },
    { id: 'flame', kind: 'gun', price: 2600 }, { id: 'rail', kind: 'gun', price: 3800 }, { id: 'minigun', kind: 'gun', price: 5000 },
    { id: 'bat', kind: 'blade', price: 250 }, { id: 'axe', kind: 'blade', price: 700 }, { id: 'hammer', kind: 'blade', price: 1500 }, { id: 'saber', kind: 'blade', price: 3500 },
    { id: 'firebomb', kind: 'gadget', price: 400 }, { id: 'icebomb', kind: 'gadget', price: 600 }, { id: 'mine', kind: 'gadget', price: 900 }, { id: 'shield', kind: 'gadget', price: 1800 },
    { id: 'vest', kind: 'gear', price: 800, name: 'Padded vest', text: '20 more health in every wave' },
    { id: 'boots', kind: 'gear', price: 900, name: 'Running shoes', text: 'Walk and sprint 8% faster in waves' },
    { id: 'belt', kind: 'gear', price: 700, name: 'Bigger belt', text: 'Start with one more of your utility' },
    { id: 'pouch', kind: 'gear', price: 600, name: 'Ammo pouch', text: 'Carry 30% more bullets in waves' },
    { id: 'gloves', kind: 'gear', price: 1100, name: 'Shooting gloves', text: 'Reload 12% faster in waves' },
    { id: 'start', kind: 'gear', price: 2200, name: 'Head start', text: 'Choose an upgrade before wave 1' },
    { id: 'p-snow', kind: 'paint', price: 300, name: 'Snow camo' }, { id: 'p-leaf', kind: 'paint', price: 300, name: 'Jungle camo' }, { id: 'p-sea', kind: 'paint', price: 500, name: 'Deep sea' },
    { id: 'p-candy', kind: 'paint', price: 700, name: 'Candy' }, { id: 'p-lava', kind: 'paint', price: 1200, name: 'Lava' }, { id: 'p-neon', kind: 'paint', price: 1600, name: 'Neon' }, { id: 'p-gold', kind: 'paint', price: 6000, name: 'Solid gold' },
    { id: 'j-camo', kind: 'jacket', price: 250, name: 'Camo jacket', look: 8 }, { id: 'j-ice', kind: 'jacket', price: 350, name: 'Ice jacket', look: 9 }, { id: 'j-fire', kind: 'jacket', price: 500, name: 'Fire jacket', look: 10 },
    { id: 'j-neon', kind: 'jacket', price: 900, name: 'Neon jacket', look: 11 }, { id: 'j-space', kind: 'jacket', price: 1300, name: 'Space suit', look: 12 }, { id: 'j-gold', kind: 'jacket', price: 4000, name: 'Gold jacket', look: 13 },
  ];
  CS.KINDS = [['gun', 'Guns'], ['blade', 'Blades'], ['gadget', 'Gadgets'], ['gear', 'Gear'], ['paint', 'Paint'], ['jacket', 'Jackets']];
  CS.good = (id) => CS.GOODS.find((g) => g.id === id);
  CS.goodName = (g) => g.name || CS.WEAPONS[g.id].name;
  const FREE_LOOKS = 8;
  CS.looksOf = (own) => [...Array(FREE_LOOKS).keys(), ...CS.GOODS.filter((g) => g.look !== undefined && own.includes(g.id)).map((g) => g.look)];
  /* Every weapon that is not there from the start but is yours now: unlocked with missions, or bought. */
  CS.openGuns = (save) => [...CS.earnedGuns(save), ...CS.WEAPON_IDS.filter((id) => CS.WEAPONS[id].shop && save.own.includes(id))];

  /* Coins are worked out, never stored: what you did, minus what you bought. So playing on two phones
     can never lose or double them, and everybody starts with coins for what they did before there was a shop. */
  CS.earnedCoins = (save) => save.total.kills + save.total.duels * 30 + CS.awardsIn(save.got) * 100
    + CS.EARNED.reduce((s, id) => s + CS.progressOf(id, save).filter((m) => m.done).length * GUN_COINS, 0)
    + CS.rowsOf(save).reduce((s, r) => s + r.coins.slice(0, r.done).reduce((a, b) => a + b, 0), 0);
  CS.spentCoins = (save) => save.own.reduce((s, id) => s + CS.good(id).price, 0);
  CS.coins = (save) => Math.max(0, CS.earnedCoins(save) - CS.spentCoins(save));

  /* ================= saving ================= */

  /* Everything that belongs to a player rather than to a phone, with anything odd put right. */
  const TOP = 1e7, count = (v) => (Number.isFinite(+v) && +v > 0 ? Math.min(Math.round(+v), TOP) : 0);

  /* What came after version 2.4 travels to the account as a few short words that start with ~, in the list of awards.
     Older versions of the app do not know them, but carry that list along whole, so nothing is lost when
     somebody still opens an old one. ~o is what you own, ~0 to ~9 what is counted, ~w what you wear.       */
  const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', PER = 9;
  const digit = (n) => ABC[n & 63], value = (c) => Math.max(0, ABC.indexOf(c));
  const four = (n) => digit(n >> 18) + digit(n >> 12) + digit(n >> 6) + digit(n), unfour = (s) => (value(s[0]) << 18) + (value(s[1]) << 12) + (value(s[2]) << 6) + value(s[3]);
  const WEAR = CS.SLOTS.map((s) => s.id);
  CS.packSave = (p) => {
    const words = [], bits = [];
    CS.GOODS.forEach((g, i) => { if (p.own.includes(g.id)) bits[Math.floor(i / 6)] = (bits[Math.floor(i / 6)] || 0) | (1 << (i % 6)); });
    if (bits.length) words.push('~o' + Array.from(bits, (b) => digit(b || 0)).join(''));
    for (let i = 0; i * PER < CS.MORE.length; i++) { const some = CS.MORE.slice(i * PER, (i + 1) * PER).map((k) => p.more[k] || 0); if (some.some(Boolean)) words.push('~' + i + some.map(four).join('').replace(/0+$/, '')); }
    words.push('~w' + WEAR.map((s) => digit(CS.WEAPON_IDS.indexOf(p.loadout[s]))).join('') + digit(p.look) + digit(CS.GOODS.findIndex((g) => g.id === p.paint) + 1) + Math.round(p.when || 0).toString(36));
    const { own, more, paint, ...old } = p;
    return { ...old, look: p.look % FREE_LOOKS, got: [...words, ...p.got] };
  };
  const unpack = (s, words, p) => {
    for (const w of words) {
      const body = w.slice(2);
      if (w[1] === 'o') CS.GOODS.forEach((g, i) => { if (value(body[Math.floor(i / 6)] || '0') & (1 << (i % 6))) s.own.push(g.id); });
      else if (/\d/.test(w[1])) for (let i = 0; i < PER; i++) { const k = CS.MORE[+w[1] * PER + i]; if (k) s.more[k] = Math.max(s.more[k], count(unfour((body.slice(i * 4, i * 4 + 4) + '0000').slice(0, 4)))); }
      /* An older app cannot keep a choice it does not know, but it does not touch the time of that choice either. */
      else if (w[1] === 'w' && p.own === undefined && parseInt(body.slice(6), 36) === s.when) { WEAR.forEach((slot, i) => { p.loadout = { ...p.loadout, [slot]: CS.WEAPON_IDS[value(body[i])] }; }); p.look = value(body[4]); p.paint = (CS.GOODS[value(body[5]) - 1] || {}).id; }
    }
  };
  CS.tidySave = (p) => {
    p = p && typeof p === 'object' ? { ...p } : {};
    const best = p.best || {}, total = p.total || {}, tally = p.tally || {}, more = p.more && typeof p.more === 'object' ? p.more : {}, words = (Array.isArray(p.got) ? p.got : []).filter((g) => typeof g === 'string' && g.length < 40);
    const s = {
      best: { wave: count(best.wave), score: count(best.score), at: count(best.at) || count(best.wave) },
      total: { kills: count(total.kills), duels: count(total.duels), games: count(total.games) },
      tally: Object.fromEntries(CS.TALLY.map((k) => [k, count(tally[k])])),
      more: Object.fromEntries(CS.MORE.map((k) => [k, count(more[k])])),
      own: Array.isArray(p.own) ? p.own.filter((id) => CS.good(id)) : [],
      got: [...new Set(words.filter((g) => g[0] !== '~'))].slice(0, 80),
      look: 0, paint: '',
      loadout: {},
      when: Number.isFinite(p.when) ? p.when : 0,
    };
    unpack(s, words.filter((g) => g[0] === '~' && g.length > 2), p);
    s.own = CS.GOODS.filter((g) => s.own.includes(g.id)).map((g) => g.id);
    for (const id of CS.EARNED) for (const m of CS.progressOf(id, s)) if (m.done && !s.got.includes(m.tag)) s.got.push(m.tag);
    if (Number.isInteger(+p.look) && CS.looksOf(s.own).includes(+p.look)) s.look = +p.look;
    if (typeof p.paint === 'string' && s.own.includes(p.paint) && CS.good(p.paint).kind === 'paint') s.paint = p.paint;
    const open = CS.openGuns(s), mine = p.loadout || {};
    for (const { id, picks } of CS.SLOTS) { const w = mine[id]; s.loadout[id] = picks.includes(w) && (!CS.locked(w) || open.includes(w)) ? w : picks[0]; }
    return s;
  };
  /* The same account may have been played on two phones: keep the best of both, and the newest choices.
     a is this phone and b the account, which also wins when neither was changed since. */
  CS.mergeSaves = (a, b) => {
    a = CS.tidySave(a); b = CS.tidySave(b);
    const top = b.best.score > a.best.score ? b.best : a.best, last = b.when >= a.when ? b : a, most = (k) => Object.fromEntries(Object.keys(a[k]).map((q) => [q, Math.max(a[k][q], b[k][q])]));
    return CS.tidySave({ best: { wave: Math.max(a.best.wave, b.best.wave), score: top.score, at: top.at }, total: most('total'), tally: most('tally'), more: most('more'), own: [...a.own, ...b.own], got: [...new Set([...a.got, ...b.got])], look: last.look, paint: last.paint, loadout: last.loadout, when: last.when });
  };
  CS.count = count;
})(typeof window === 'undefined' ? globalThis : window);
