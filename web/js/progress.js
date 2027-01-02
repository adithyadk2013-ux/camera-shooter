/* Camera Shooter - what a player has done, earned and bought: awards, missions, coins, the shop,
   and how all of it is saved. No drawing and no page in here, so it can be tested on its own. */
(function (root) {
  const CS = root.CS, { clamp } = CS;

  /* ================= awards ================= */

  CS.AWARDS = [
    ['First Blood', 'Beat your first enemy'], ['Squad Up', 'Play with a friend'], ['Survivor', 'Reach wave 5'], ['Night Shift', 'Reach wave 10'],
    ['Headhunter', '10 headshots in one game'], ['Slayer', '50 kills in one game'], ['Unstoppable', '20 kills in a row without being hit'], ['Not a Scratch', 'Clear wave 3 or later without being hit'],
    ['Boss Down', 'Beat a boss'], ['Big Bang', 'Beat 5 enemies with one blast'], ['Roof Party', 'Beat 10 enemies from up high in one game'], ['Blade Master', '15 kills with a blade in one game'],
    ['Duelist', 'Win a duel'], ['Flawless', 'Win a duel without losing a round'], ['Regular', 'Play 20 games'], ['New Toy', 'Unlock a new gun'], ['Collector', 'Unlock the Uzi, the crossbow, the machine gun and the ray gun'],
    ['Shopper', 'Buy something in the shop'], ['Big Spender', 'Own 10 things from the shop'], ['World Tour', 'Clear a wave on six different maps'], ['Deep Freeze', 'Freeze 5 enemies with one bomb'], ['Hundred Club', 'Finish 100 missions'], ['ARX Legend', 'Unlock the ARX'],
    ['Big Game Hunter', 'Beat the bosses of six different maps'], ['Team Player', 'Win a team battle'], ['Flag Runner', 'Bring home 3 flags in one battle'], ['Gunsmith', 'Put 10 parts on your guns'], ['Full Day', 'Finish all three missions of a day'],
    ['Gun Master', 'Win a Gun game'], ['Never Caught', 'Win Infection without being caught'], ['High Wire', 'Ride 25 zip lines'], ['Party Animal', 'Own 5 emotes'],
    ['Titan Slayer', 'Beat all six bosses in a Boss rush'], ['Ghost Hunter', 'Beat 25 ghosts'],
    ['Last One Standing', 'Win Last one standing'], ['Master of Disguise', 'Stay hidden until the end in Hide and seek'], ['Eagle Eye', 'Find everybody in Hide and seek'], ['Architect', 'Reach wave 10 in Build your base'],
    ['End of the Road', 'Take the last prize of a reward road'],
    ['Hot Feet', 'Win Floor is lava'], ['Full of Surprises', 'Win Surprise mode'],
    ['Secret Finder', 'Find a secret place'], ['Nothing Stays Hidden', 'Find 15 secret places'],
    ['Giant Slayer', 'Beat the giant together'], ['Big Foot', 'Win as the giant'], ['Painter', 'Win a Paint battle'], ['Cold Hands', 'Win a Snowball fight'], ['House Rules', 'Win with Your own rules'],
    ['Top Floor', 'Reach floor 10 of the Endless tower'], ['Skyscraper', 'Reach floor 25 of the Endless tower'], ['Clean Getaway', 'Get away with a Treasure robbery'], ['Diamond Hands', 'Bring the diamond to the van'], ['Everybody Home', 'Save everybody in Save the bus'], ['Five Stars', 'Close the Zombie restaurant with all five stars'],
    ['Hot Potato', 'Win Hot bomb'], ['Royal Guard', 'Win Guard the king'],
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
  /* The same again, from version 2.6 on: see LATER WORDS below. */
  CS.LATER = ['teams', 'takedowns', 'flags', 'dailies', 'bossarena', 'bossstation', 'bossdesert', 'bossneon', 'bossmoon', 'bossjungle', 'daggers'];
  /* And once more, from version 2.7 on: see NEWEST WORDS below. bonus is coins that were given to you: by an event, or in the shop of the day. */
  CS.NEWER = ['bonus', 'gunwins', 'survived', 'catches', 'spitters', 'riots', 'leapers', 'zips', 'emotes'];
  /* From version 2.8 on: see FRESH WORDS below. rushbest is the best time in a Boss rush, turned round so that more is better,
     and nyear the last year whose New Year present you took. gave is the coins you spent on presents for friends. */
  CS.FRESH = ['rushes', 'rushbest', 'exploders', 'ghosts', 'medics', 'jellies', 'nyear', 'gave', 'treats',
    /* 3.0: wins in Last one standing, times nobody found you, people you found, and the best wave in Build your base. */
    'lastwins', 'unseen', 'found', 'bases', 'basebest',
    'bossship', 'bosspark', 'bossvolcano', 'bosscastle', 'bosscandy', 'onship', 'onpark', 'onvolcano', 'oncastle', 'oncandy',
    /* 3.2: prizes you took on a reward road. */
    'stops',
    /* 3.3: wins in Floor is lava and in Surprise mode. */
    'lavawins', 'mixwins',
    /* 3.4: four more maps, and how often you were in the secret room of each map. */
    'bossdeep', 'bossmall', 'bossschool', 'bossorbit', 'ondeep', 'onmall', 'onschool', 'onorbit',
    'secarena', 'secstation', 'secdesert', 'secneon', 'secmoon', 'secjungle', 'secship', 'secpark', 'secvolcano', 'seccastle', 'seccandy', 'secdeep', 'secmall', 'secschool', 'secorbit',
    /* 3.5: enemies you beat with the bow, and roofs the grappling hook pulled you onto. */
    'bow', 'hooks',
    /* 3.6: clan battles that your clan won with you in it. */
    'clanwins',
    /* 3.7: what you found on the maps on holidays, and the last year whose present you opened on each of them. */
    'hunted', 'yvalentine', 'yholi', 'yeaster', 'ydiwali', 'yhalloween', 'ychristmas',
    /* 3.8: photos you took, and how many presents of the day you opened. */
    'photos', 'gifts',
    /* 3.9: wins in the four new modes, and friends you turned back from a snowman. */
    'giantwins', 'paintwins', 'snowwins', 'ownwins', 'thawed',
    /* 4.0: the highest floor of the Endless tower and all the floors you cleared, robberies that worked out, the most gold in one of
       them and all of it, buses you brought home and the people in them. */
    'towerbest', 'floors', 'heists', 'heistbest', 'spare40', 'buses', 'people', 'bags',
    /* 4.1: five more maps, enemies you beat with a trap, and traps you switched on. */
    'bossbedroom', 'bosstrain', 'bosshospital', 'bossstadium', 'bossislands', 'onbedroom', 'ontrain', 'onhospital', 'onstadium', 'onislands',
    'secbedroom', 'sectrain', 'sechospital', 'secstadium', 'secislands', 'trap', 'levers',
    /* 4.2: enemies you beat with the boomerang and with a black hole, flights with the jetpack, trips through a portal, and
       things that the boomerang brought you. */
    'boomerang', 'blackhole', 'flights', 'doors', 'fetched',
    /* and what you beat with the six new guns. */
    'lever', 'tommy', 'dragon', 'lobber', 'icegun', 'zapper',
    /* 4.4: two more maps, walls you broke, times you fell onto the ceiling, and emotes for two that you did with somebody. */
    'bosshouse', 'bosstimes', 'onhouse', 'ontimes', 'sechouse', 'sectimes', 'holes', 'flips', 'duos',
    /* 4.5: three more maps, wins in Hot bomb and how often you passed it on, wins in Guard the king and kings you caught, nights in the
       Zombie restaurant, guests you fed and the most in one night, races you won against your own ghost, */
    'bossmuseum', 'bossmine', 'bosspixel', 'onmuseum', 'onmine', 'onpixel', 'secmuseum', 'secmine', 'secpixel',
    'bombwins', 'passes', 'kingwins', 'kings', 'diners', 'fed', 'dinerbest', 'ghostwins',
    /* enemies you beat with a jelly and bounces on one, damage your umbrella stopped, how often nobody saw you, rides in a mine cart,
       stickers you sprayed, missions with a friend, and how far along today's three are: see mates.js. */
    'jelly', 'boings', 'shades', 'veils', 'carts', 'sprays', 'pals', 'pal1', 'pal2', 'pal3'];
  /* No two counters may share a name. The bags of gold were called 'gold' in 4.0.0, like the gold revolver. The place they had in the
     saves stays empty (spare40), so that nobody's enemies turn into bags. */
  CS.COUNTED = [...CS.MORE, ...CS.LATER, ...CS.NEWER, ...CS.FRESH];
  const SLOWEST = 36000;
  /* 95.4 seconds is 1:35.4 */
  CS.clock = (s) => { const t = Math.max(0, Math.round(s * 10)), m = Math.floor(t / 600), r = t - m * 600; return `${m}:${String(Math.floor(r / 10)).padStart(2, '0')}.${r % 10}`; };
  CS.rushTime = (n) => (n > 0 ? (SLOWEST - n) / 10 : 0);
  CS.rushMark = (seconds) => Math.max(1, SLOWEST - Math.max(1, Math.round(seconds * 10)));
  /* These keep the best there was. Everything else adds up. */
  CS.MOST = ['blast', 'streak', 'spree', 'aces', 'rushbest', 'nyear', 'basebest', 'yvalentine', 'yholi', 'yeaster', 'ydiwali', 'yhalloween', 'ychristmas', 'gifts', 'towerbest', 'heistbest', 'dinerbest', 'pal1', 'pal2', 'pal3'];

  /* ================= missions ================= */

  /* Finish every one of these and the gun is yours. k is what is counted, n how much of it you need.
     A finished one is kept among the awards as its gun and number (uzi1), which every version of the app keeps safe. */
  CS.MISSIONS = {
    uzi: [{ k: 'kills', n: 75, text: 'Beat 75 enemies' }, { k: 'heads', n: 25, text: 'Make 25 headshots' }, { k: 'wave', n: 4, text: 'Reach wave 4' }],
    crossbow: [{ k: 'sniper', n: 30, text: 'Beat 30 enemies with the sniper' }, { k: 'blades', n: 20, text: 'Beat 20 enemies with a blade' }, { k: 'duels', n: 3, text: 'Win 3 duels' }],
    lmg: [{ k: 'high', n: 30, text: 'Beat 30 enemies while standing on something' }, { k: 'blast', n: 4, text: 'Beat 4 enemies with one blast' }, { k: 'boss', n: 1, text: 'Beat the boss in wave 5' }],
    raygun: [{ k: 'drones', n: 30, text: 'Shoot down 30 drones' }, { k: 'kills', n: 500, text: 'Beat 500 enemies' }, { k: 'wave', n: 10, text: 'Reach wave 10' }],
    gold: [{ k: 'awards', n: 10, text: 'Earn 10 awards' }],
    arx: [{ k: 'kills', n: 500000, text: 'Beat 500,000 enemies' }],
    daggers: [{ k: 'jumps', n: 150, text: 'Jump 150 times' }, { k: 'blades', n: 40, text: 'Beat 40 enemies with a blade' }, { k: 'air', n: 10, text: 'Beat 10 enemies while you are in the air' }],
    /* From version 4.2 on, from easy to hard. */
    lever: [{ k: 'zombies', n: 150, text: 'Beat 150 zombies' }, { k: 'far', n: 15, text: 'Beat 15 enemies from 15 metres or more' }, { k: 'ondesert', n: 5, text: 'Clear 5 waves in the desert town' }],
    tommy: [{ k: 'kills', n: 300, text: 'Beat 300 enemies' }, { k: 'close', n: 40, text: 'Beat 40 enemies within arm\'s reach' }, { k: 'waves', n: 40, text: 'Clear 40 waves' }],
    dragon: [{ k: 'shotgun', n: 75, text: 'Beat 75 enemies with the shotgun' }, { k: 'barrel', n: 15, text: 'Beat 15 enemies with exploding barrels' }, { k: 'onvolcano', n: 5, text: `Clear 5 waves ${CS.MAPS.volcano.where}` }],
    lobber: [{ k: 'grenade', n: 40, text: 'Beat 40 enemies with grenades' }, { k: 'blast', n: 6, text: 'Beat 6 enemies with one blast' }, { k: 'brutes', n: 25, text: 'Beat 25 brutes' }],
    icegun: [{ k: 'runners', n: 80, text: 'Beat 80 runners' }, { k: 'slides', n: 100, text: 'Slide 100 times' }, { k: 'onstation', n: 5, text: 'Clear 5 waves at the snow station' }],
    zapper: [{ k: 'drones', n: 120, text: 'Shoot down 120 drones' }, { k: 'boss', n: 10, text: 'Beat 10 bosses' }, { k: 'wave', n: 15, text: 'Reach wave 15' }],
  };
  const GUN_COINS = 75;

  /* All the others come in rows: finish one and the next, bigger one opens. Each pays coins.
     They are worked out from what is counted, so nothing about them has to be saved.       */
  const PAY = { 3: [40, 120, 300], 4: [30, 80, 200, 500], 5: [30, 80, 200, 500, 1200] };
  const row = (group, k, name, text, ns, coins) => ({ id: group + ':' + k, group, k, name, text, ns, coins: coins || PAY[ns.length] });
  const num = (n) => n.toLocaleString('en-US');
  const named = (id) => { const w = CS.WEAPONS[id]; return w.a || (/^(ARX|Uzi)/.test(w.name) ? w.name : w.name[0].toLowerCase() + w.name.slice(1)); };
  const GUNS = [...CS.SLOTS.slice(0, 2).flatMap((s) => s.picks), 'rocket'], BLADES = CS.SLOTS[2].picks;
  /* The Yeti, but Captain Bones. */
  const called = (name) => (name.startsWith('The ') ? 'the ' + name.slice(4) : /^(Captain|Giggles|Sergeant|Professor|Commander|Doctor|Big Ted|Stormbeak)/.test(name) ? name : 'the ' + name);
  const gun = (id) => row('guns', id, CS.WEAPONS[id].name, `Beat {n} enemies with the ${named(id)}`, id === 'rocket' ? [5, 25, 75, 200] : id === 'arx' ? [100, 1000, 5000, 20000] : [20, 100, 300, 1000]);
  CS.GROUPS = [['guns', 'Guns'], ['blades', 'Blades and gadgets'], ['foes', 'Enemies'], ['skill', 'Skills'], ['waves', 'Waves and maps'], ['secret', 'Secrets'], ['play', 'Duels and more']];
  CS.ROWS = [
    ...GUNS.map(gun),
    ...BLADES.map((id) => row('blades', id, CS.WEAPONS[id].name, `Beat {n} enemies with the ${named(id)}`, [10, 50, 200, 600])),
    row('blades', 'grenade', 'Grenade', 'Beat {n} enemies with grenades', [10, 50, 150, 500]),
    row('blades', 'firebomb', 'Fire bomb', 'Beat {n} enemies with fire bombs', [10, 50, 150, 500]),
    row('blades', 'mine', 'Mine', 'Beat {n} enemies with mines', [10, 50, 150, 500]),
    row('blades', 'icebomb', 'Freeze bomb', 'Freeze {n} enemies', [10, 50, 200, 600]),
    row('blades', 'blackhole', 'Black hole', 'Beat {n} enemies with a black hole', [10, 50, 150, 500]),
    row('blades', 'jelly', 'Jelly', 'Beat {n} enemies with a jelly', [5, 25, 100, 400]),
    row('blades', 'shades', 'Rainy day', 'Let your umbrella stop {n} damage', [100, 500, 2000, 6000]),
    row('blades', 'veils', 'Nobody here', 'Put on the invisible cloak {n} times', [3, 20, 80, 300]),
    row('blades', 'fetched', 'Good dog', 'Let your boomerang bring you {n} things', [3, 15, 60, 200]),
    row('blades', 'shield', 'Shield', 'Let your shield stop {n} damage', [100, 500, 2000, 6000]),
    row('blades', 'heals', 'Medkit', 'Use {n} medkits', [5, 25, 75, 200]),
    row('foes', 'kills', 'Everyone', 'Beat {n} enemies', [100, 1000, 5000, 25000, 100000], [50, 200, 800, 3000, 8000]),
    row('foes', 'zombies', 'Zombies', 'Beat {n} zombies', [50, 250, 1000, 4000]),
    row('foes', 'runners', 'Runners', 'Beat {n} runners', [20, 100, 400, 1500]),
    row('foes', 'drones', 'Drones', 'Shoot down {n} drones', [20, 100, 400, 1500]),
    row('foes', 'brutes', 'Brutes', 'Beat {n} brutes', [10, 50, 200, 750]),
    row('foes', 'spitters', 'Spitters', 'Beat {n} spitters', [10, 50, 200, 750]),
    row('foes', 'riots', 'Shield zombies', 'Beat {n} shield zombies', [10, 50, 200, 750]),
    row('foes', 'leapers', 'Jumpers', 'Beat {n} jumpers', [10, 50, 200, 750]),
    row('foes', 'exploders', 'Exploders', 'Beat {n} exploders', [10, 50, 200, 750]),
    row('foes', 'ghosts', 'Ghosts', 'Beat {n} ghosts', [5, 25, 100, 400]),
    row('foes', 'medics', 'Healers', 'Beat {n} healers', [5, 25, 100, 400]),
    row('foes', 'jellies', 'Jellies', 'Beat {n} big jellies', [10, 50, 200, 750]),
    row('foes', 'pages', 'Monster book', 'Fill {n} pages of the monster book', [5, 13, 26, 31], [100, 400, 1500, 2000]),
    row('foes', 'boss', 'The big ones', 'Beat {n} bosses', [2, 5, 15, 50], [100, 200, 500, 1500]),
    ...CS.PLACES.map((id) => row('foes', 'boss' + id, CS.BOSSES[id].name, `Beat ${called(CS.BOSSES[id].name)} {n} times`, [1, 5, 20], [100, 250, 800])),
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
    row('skill', 'trap', 'Trapper', 'Beat {n} enemies with a trap', [5, 40, 150, 600]),
    row('skill', 'levers', 'Switched on', 'Switch on {n} traps', [1, 10, 50, 200], [40, 80, 200, 500]),
    row('skill', 'holes', 'Demolition', 'Blow {n} holes in walls', [3, 25, 100, 400]),
    row('waves', 'wave', 'Deeper', 'Reach wave {n}', [3, 7, 12, 18, 25]),
    row('waves', 'waves', 'Wave after wave', 'Clear {n} waves', [5, 30, 120, 500]),
    row('waves', 'rushes', 'Boss rush', 'Beat all six bosses in a row {n} times', [1, 5, 20], [250, 600, 1500]),
    row('waves', 'bases', 'Base builder', 'Hold out for {n} waves in Build your base', [3, 15, 60, 200]),
    row('waves', 'basebest', 'Stronghold', 'Hold out until wave {n} in Build your base', [3, 6, 10, 15], [80, 200, 500, 1200]),
    row('waves', 'towerbest', 'Head in the clouds', 'Reach floor {n} of the Endless tower', [5, 10, 20, 30], [80, 200, 600, 1500]),
    row('waves', 'floors', 'Going up', 'Clear {n} floors of the Endless tower', [3, 25, 100, 300]),
    row('waves', 'clean', 'Spotless', 'Clear {n} waves without being hit', [2, 10, 40, 150]),
    row('waves', 'perks', 'Upgraded', 'Choose {n} upgrades', [5, 30, 120, 400]),
    row('waves', 'boxes', 'Finders keepers', 'Pick up {n} things', [10, 60, 250, 1000]),
    row('waves', 'hunted', 'Holiday hunter', 'Find {n} hidden things on holidays', [10, 50, 150, 400]),
    ...CS.PLACES.map((id) => row('waves', 'on' + id, CS.MAPS[id].name, `Clear {n} waves ${CS.MAPS[id].where}`, [3, 15, 50])),
    /* The hint is the mission. */
    row('secret', 'secrets', 'Explorer', 'Find {n} secret places', [1, 5, 10, 15, 20, 22], [100, 400, 800, 2000, 3000, 3000]),
    ...Object.keys(CS.SECRETS).map((id) => row('secret', 'sec' + id, CS.MAPS[id].name, CS.SECRETS[id].hint, [1], [300])).map((r) => ({ ...r, hint: true })),
    row('play', 'duels', 'Duels', 'Win {n} duels', [1, 5, 20, 75], [50, 150, 400, 1200]),
    row('play', 'rounds', 'Round by round', 'Win {n} duel rounds', [5, 25, 100, 350]),
    row('play', 'flawless', 'Five nil', 'Win {n} duels without losing a round', [1, 5, 20], [60, 200, 600]),
    row('play', 'teams', 'Team battles', 'Win {n} team battles', [1, 5, 20, 75], [80, 200, 500, 1500]),
    row('play', 'takedowns', 'Takedowns', 'Beat {n} players in team battles', [10, 50, 200, 800]),
    row('play', 'flags', 'Flag runner', 'Bring home {n} flags', [1, 10, 40, 150], [50, 150, 400, 1200]),
    row('play', 'gunwins', 'Gun game', 'Win {n} Gun games', [1, 5, 20, 75], [80, 200, 500, 1500]),
    row('play', 'survived', 'Never caught', 'Survive Infection {n} times', [1, 5, 20, 75], [80, 200, 500, 1500]),
    row('play', 'catches', 'Catcher', 'Catch {n} people as a zombie', [3, 20, 80, 300]),
    row('play', 'lastwins', 'Last one standing', 'Win Last one standing {n} times', [1, 5, 20], [100, 300, 900]),
    row('play', 'unseen', 'Never found', 'Stay hidden until the end {n} times', [1, 5, 20], [80, 250, 700]),
    row('play', 'found', 'Found you', 'Find {n} hiders', [3, 20, 80], [60, 200, 600]),
    row('play', 'lavawins', 'Hot feet', 'Win Floor is lava {n} times', [1, 5, 20], [100, 300, 900]),
    row('play', 'mixwins', 'Full of surprises', 'Win Surprise mode {n} times', [1, 5, 20], [100, 300, 900]),
    row('play', 'giantwins', 'Giant slayer', 'Win {n} times in Beat the giant', [1, 5, 20], [100, 300, 900]),
    row('play', 'paintwins', 'Painter', 'Win {n} Paint battles', [1, 5, 20], [100, 300, 900]),
    row('play', 'snowwins', 'Cold hands', 'Win {n} Snowball fights', [1, 5, 20], [100, 300, 900]),
    row('play', 'thawed', 'Warm heart', 'Save {n} friends who are snowmen', [3, 15, 60], [60, 200, 600]),
    row('play', 'ownwins', 'House rules', 'Win {n} times with Your own rules', [1, 5, 20], [80, 200, 600]),
    row('play', 'heists', 'Clean getaway', 'Get away with {n} Treasure robberies', [1, 5, 20], [100, 300, 900]),
    row('play', 'heistbest', 'Heavy pockets', 'Bring {n} bags of gold home from one robbery', [5, 10, 16], [80, 250, 700]),
    row('play', 'bags', 'Gold fingers', 'Bring {n} bags of gold to the van', [10, 60, 250], [60, 200, 600]),
    row('play', 'buses', 'Bus driver', 'Bring {n} buses home', [1, 5, 20], [100, 300, 900]),
    row('play', 'people', 'Everybody on board', 'Save {n} people in Save the bus', [15, 80, 300], [60, 200, 600]),
    row('play', 'bombwins', 'Cold fingers', 'Win {n} games of Hot bomb', [1, 5, 20], [100, 300, 900]),
    row('play', 'passes', 'Not mine', 'Pass the hot bomb on {n} times', [3, 20, 100, 400]),
    row('play', 'kingwins', 'Long live the king', 'Win {n} times in Guard the king', [1, 5, 20], [100, 300, 900]),
    row('play', 'kings', 'King catcher', 'Catch {n} kings', [1, 10, 40, 150]),
    row('play', 'diners', 'Star cook', 'Keep the Zombie restaurant open {n} times until closing time', [1, 5, 20], [100, 300, 900]),
    row('play', 'fed', 'Hot food', 'Feed {n} hungry zombies', [10, 60, 250, 1000]),
    row('play', 'ghostwins', 'Faster than yourself', 'Beat your own ghost {n} times', [1, 5, 20], [80, 250, 700]),
    row('play', 'pals', 'Best friends', 'Finish {n} missions with a friend', [1, 10, 40, 150], [60, 200, 600, 1500]),
    row('play', 'boings', 'Bouncy', 'Bounce on a jelly {n} times', [5, 50, 250, 1000]),
    row('play', 'carts', 'Hold on tight', 'Ride {n} mine carts', [1, 10, 50, 200]),
    row('play', 'sprays', 'Street artist', 'Spray {n} stickers', [3, 25, 100, 400]),
    row('play', 'zips', 'High wire', 'Ride {n} zip lines', [5, 25, 100, 400]),
    row('play', 'hooks', 'Up we go', 'Land on {n} roofs with the grappling hook', [5, 25, 100, 400]),
    row('play', 'flights', 'Lift off', 'Fly {n} times with the jetpack', [5, 50, 250, 1000]),
    row('play', 'doors', 'Now you see me', 'Walk through {n} portals', [5, 50, 250, 1000]),
    row('play', 'flips', 'Upside down', 'Fall onto the ceiling {n} times', [1, 10, 50, 200]),
    row('play', 'duos', 'Better together', 'Do {n} emotes with somebody else', [1, 10, 50, 200]),
    row('play', 'photos', 'Photographer', 'Take {n} photos', [1, 10, 50, 200], [30, 100, 300, 1000]),
    row('play', 'emotes', 'Show off', 'Use {n} emotes', [3, 25, 100, 400]),
    row('play', 'dailies', 'Day by day', 'Finish {n} daily missions', [3, 15, 60, 200], [60, 150, 400, 1200]),
    row('play', 'parts', 'Gunsmith', 'Put {n} parts on your guns', [1, 5, 15, 40], [50, 150, 400, 1200]),
    row('play', 'friends', 'Together', 'Play {n} games with a friend', [1, 5, 20, 75]), row('play', 'treats', 'Good friend', 'Give {n} presents to friends', [1, 5, 25]),
    row('play', 'stops', 'On the road', 'Take {n} prizes from the reward road', [3, 15, 60]),
    row('play', 'games', 'One more go', 'Play {n} games', [5, 25, 100, 400]),
    row('play', 'minutes', 'Night owl', 'Play for {n} minutes', [15, 60, 300, 1200]),
    row('play', 'metres', 'Long legs', 'Walk {n} metres', [500, 3000, 15000, 60000]),
    row('play', 'jumps', 'Spring heels', 'Jump {n} times', [50, 300, 1500, 6000]),
    row('play', 'slides', 'Slip and slide', 'Slide {n} times', [30, 200, 1000, 4000]),
    row('play', 'awards', 'Trophy shelf', 'Earn {n} awards', [3, 8, 15], [100, 250, 750]),
    row('play', 'owned', 'Good customer', 'Own {n} things from the shop', [1, 5, 15, 30], [30, 100, 300, 1000]),
  ];
  CS.ROWS.forEach((r) => { r.say = (n) => (n === 1 ? r.text.replace(' {n} times', '').replace('{n} bosses', 'a boss').replace('{n} flags', 'a flag').replace('{n} team battles', 'a team battle').replace('{n} Gun games', 'a Gun game').replace('{n} parts', 'a part').replace('{n} secret places', 'a secret place').replace('{n} photos', 'a photo').replace('{n} emotes with', 'an emote with').replace('{n} traps', 'a trap').replace('{n} duels', 'a duel').replace('{n} Paint battles', 'a Paint battle').replace('{n} Snowball fights', 'a Snowball fight').replace('{n} games', 'a game').replace('{n} presents', 'a present').replace('{n} things', 'something').replace('{n} Treasure robberies', 'a Treasure robbery').replace('{n} buses', 'a bus') : r.text).replace('{n}', num(n)); });
  CS.MISSION_COUNT = CS.ROWS.reduce((s, r) => s + r.ns.length, 0) + Object.values(CS.MISSIONS).reduce((s, l) => s + l.length, 0);

  /* On how many maps you have been in the secret room. */
  CS.secretsIn = (save) => Object.keys(CS.SECRETS).filter((id) => ((save.more || {})['sec' + id] || 0) > 0).length;
  /* The monster book: a page for everything you can meet. k counts how many of them you beat, at: the map a big one lives on.
     A page opens with the first one, and gets a star for each number in stars. */
  CS.PAGES = [
    ...[['zombie', 'zombies'], ['runner', 'runners'], ['drone', 'drones'], ['brute', 'brutes'], ['spitter', 'spitters'], ['riot', 'riots'], ['leaper', 'leapers'], ['exploder', 'exploders'], ['ghost', 'ghosts'], ['medic', 'medics'], ['splitter', 'jellies']].map(([id, k]) => ({ id, kind: id, k, look: 0, stars: [1, 25, 150] })),
    ...CS.PLACES.map((at, look) => ({ id: 'boss' + at, kind: 'boss', k: 'boss' + at, look, at, stars: [1, 5, 15] })),
  ];
  CS.pageOf = (save, p) => { const n = (CS.TALLY.includes(p.k) ? save.tally : save.more || {})[p.k] || 0; return { n, stars: p.stars.filter((q) => n >= q).length }; };
  CS.pagesIn = (save) => CS.PAGES.filter((p) => CS.pageOf(save, p).stars > 0).length;
  /* Every number a mission can ask for. save: { best, total, tally, more, own, got } */
  const have = (save) => ({ ...save.more, ...save.tally, ...save.total, wave: save.best.wave, awards: CS.awardsIn(save.got), owned: (save.own || []).length, parts: CS.partCount(save.parts), secrets: CS.secretsIn(save), pages: CS.pagesIn(save) });
  /* How far along each mission of a gun is. */
  /* Whoever had done these before the guns came gets them right away, but nobody told them: they can claim them. */
  CS.LATE_GUNS = ['lever', 'tommy', 'dragon', 'lobber', 'icegun', 'zapper'];
  /* Guns that wait for you: all missions done, and you did not pick them up yet. claim: unlocked on this phone, claimed: picked up here. */
  CS.toClaim = (save, { claim = [], claimed = [] }) => CS.EARNED.filter((id) => !claimed.includes(id) && (claim.includes(id) || CS.LATE_GUNS.includes(id)) && CS.progressOf(id, save).every((m) => m.done));
  CS.progressOf = (id, save) => {
    const all = have(save);
    return CS.MISSIONS[id].map((m, i) => { const tag = id + (i + 1), done = save.got.includes(tag) || (all[m.k] || 0) >= m.n; return { ...m, tag, done, at: done ? m.n : all[m.k] || 0 }; });
  };
  CS.earnedGuns = (save) => CS.EARNED.filter((id) => CS.progressOf(id, save).every((m) => m.done));
  /* How many of each row are done, and how far along the next one is. */
  CS.rowsOf = (save) => { const all = have(save); return CS.ROWS.map((r) => { const at = all[r.k] || 0, done = r.ns.filter((n) => at >= n).length; return { ...r, at, done, next: r.ns[done] }; }); };
  CS.missionsDone = (save) => CS.rowsOf(save).reduce((s, r) => s + r.done, 0) + CS.EARNED.reduce((s, id) => s + CS.progressOf(id, save).filter((m) => m.done).length, 0);

  /* ================= missions of the day ================= */

  /* Three every day, the same three for everybody: a quick one, a middle one and a hard one.
     k is what is counted, from the lists above, but only what you do on the day itself.       */
  const EVERYDAY = [
    [['kills', 25, 'Beat 25 enemies'], ['zombies', 20, 'Beat 20 zombies'], ['heads', 10, 'Make 10 headshots'], ['jumps', 30, 'Jump 30 times'], ['slides', 15, 'Slide 15 times'], ['metres', 600, 'Walk 600 metres'], ['boxes', 6, 'Pick up 6 things'], ['waves', 4, 'Clear 4 waves'], ['games', 2, 'Play 2 games'], ['perks', 3, 'Choose 3 upgrades'], ['runners', 8, 'Beat 8 runners']],
    [['rifle', 40, 'Beat 40 enemies with the rifle'], ['shotgun', 40, 'Beat 40 enemies with the shotgun'], ['sniper', 25, 'Beat 25 enemies with the sniper'], ['pistol', 30, 'Beat 30 enemies with the pistol'], ['revolver', 25, 'Beat 25 enemies with the revolver'], ['katana', 20, 'Beat 20 enemies with the katana'], ['knife', 20, 'Beat 20 enemies with the knife'], ['grenade', 8, 'Beat 8 enemies with grenades'], ['heads', 30, 'Make 30 headshots'], ['drones', 12, 'Shoot down 12 drones'], ['high', 25, 'Beat 25 enemies while standing on something'], ['far', 15, 'Beat 15 enemies from 15 metres or more'], ['close', 15, 'Beat 15 enemies within arm\'s reach'], ['streak', 15, 'Beat 15 enemies in a row without being hit'], ['takedowns', 8, 'Beat 8 players in team battles'], ...CS.PLACES.map((id) => ['on' + id, 3, `Clear 3 waves ${CS.MAPS[id].where}`])],
    [['boss', 1, 'Beat a boss'], ['duels', 2, 'Win 2 duels'], ['teams', 1, 'Win a team battle'], ['flags', 3, 'Bring home 3 flags'], ['clean', 3, 'Clear 3 waves without being hit'], ['wave', 6, 'Reach wave 6'], ['blast', 4, 'Beat 4 enemies with one blast'], ['spree', 60, 'Beat 60 enemies in one game'], ['air', 12, 'Beat 12 enemies while you are in the air'], ['slick', 12, 'Beat 12 enemies while you slide'], ['barrel', 8, 'Beat 8 enemies with exploding barrels'], ['brutes', 8, 'Beat 8 brutes']],
  ];
  const DAY_PAY = [60, 120, 200];
  /* The maps of version 3.1 join in on the first of January 2027. Until then the list stays as it was, or what
     somebody has done today would count for another mission.                                                  */
  CS.NEW_DAYS = Math.round(Date.UTC(2027, 0, 1) / 864e5);
  /* The maps of 4.1 join a little later, so that nobody's missions of the day change while they are busy with them. */
  CS.DAYS_41 = Math.round(Date.UTC(2027, 0, 4) / 864e5);
  /* And those of 4.4 a week after that. */
  CS.DAYS_44 = Math.round(Date.UTC(2027, 0, 9) / 864e5);
  /* And those of 4.5 a few days after that. */
  CS.DAYS_45 = Math.round(Date.UTC(2027, 0, 13) / 864e5);
  const poolOf = (i, day) => (i === 1 && day < CS.DAYS_45 ? EVERYDAY[i].slice(0, EVERYDAY[i].length - (CS.PLACES.length - (day < CS.NEW_DAYS ? CS.OLD_PLACES : day < CS.DAYS_41 ? 15 : day < CS.DAYS_44 ? 20 : 22))) : EVERYDAY[i]);
  CS.DAY_BONUS = 150;
  /* A number for each day, which changes at midnight where you are. */
  CS.today = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 60000) / 864e5);
  const days = new Map();
  CS.dailies = (day) => {
    if (!(day > 0)) return [];
    if (!days.has(day)) {
      const taken = new Set();
      days.set(day, EVERYDAY.map((_, i) => {
        const pool = poolOf(i, day);
        /* Each list is gone through in a shuffled order, so nothing comes back until all of it has had its day. */
        const n = pool.length, r = CS.random(Math.floor(day / n) * 97 + i * 31 + 5), order = pool.map((_, j) => j);
        for (let j = n - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [order[j], order[q]] = [order[q], order[j]]; }
        let at = day % n;
        while (taken.has(pool[order[at]][0])) at = (at + 1) % n;
        const [k, most, text] = pool[order[at]];
        taken.add(k);
        return { k, n: most, text, coins: DAY_PAY[i] };
      }));
      if (days.size > 40) days.delete(days.keys().next().value);
    }
    return days.get(day);
  };
  /* daily: { d: the day, p: how far along each of the three is, base: coins from all the days before } */
  const NO_DAY = () => ({ d: 0, p: [0, 0, 0], base: 0 });
  CS.dailyCoins = (q) => {
    if (!q) return 0;
    const done = CS.dailies(q.d).map((m, i) => (q.p[i] >= m.n ? m.coins : 0));
    return q.base + done.reduce((a, b) => a + b, 0) + (done.length && done.every(Boolean) ? CS.DAY_BONUS : 0);
  };
  /* A new day starts at nothing, and keeps the coins of the old one. */
  CS.dayFor = (q, day = CS.today()) => (q && q.d >= day ? q : { d: day, p: [0, 0, 0], base: CS.dailyCoins(q) });
  const PEAK = [...CS.MOST, 'wave'];
  /* Count something towards today's three. Gives back the new state, and which ones that finished. */
  CS.countDay = (q, k, n = 1) => {
    const news = [], p = CS.dailies(q.d).map((m, i) => { const was = q.p[i], now = m.k !== k ? was : Math.min(m.n, PEAK.includes(k) ? Math.max(was, n) : was + n); if (was < m.n && now >= m.n) news.push(m); return now; });
    return { daily: { ...q, p }, news, all: news.length > 0 && CS.dailies(q.d).every((m, i) => p[i] >= m.n) };
  };
  const meetDays = (a, b) => { if (a.d === b.d) return { d: a.d, p: a.p.map((v, i) => Math.max(v, b.p[i])), base: Math.max(a.base, b.base) }; const [old, now] = a.d < b.d ? [a, b] : [b, a]; return { ...now, base: Math.max(now.base, CS.dailyCoins(old)) }; };

  /* ================= the shop ================= */

  /* Only ever add at the end: what you own is saved by its place in this list. */
  /* How many emotes there were in version 2.7: the newer ones come at the end of this list, which is never put in another order. */
  const EMOTES_27 = 18, EMOTES_271 = 31;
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
    /* From here on they came with version 2.7, and are saved in a word of their own. Every emote has a class, and the higher it is the more it costs. */
    ...CS.EMOTES.slice(0, EMOTES_27).filter((e) => e.price).map((e) => ({ id: 'e-' + e.id, kind: 'emote', price: e.price, name: e.name, tier: e.tier, emote: e.id })),
    /* Only ever for sale in the shop of the day. */
    { id: 'p-tiger', kind: 'paint', price: 1200, name: 'Tiger', daily: true }, { id: 'p-galaxy', kind: 'paint', price: 3200, name: 'Galaxy', daily: true }, { id: 'p-rainbow', kind: 'paint', price: 5000, name: 'Rainbow', daily: true },
    { id: 'j-tiger', kind: 'jacket', price: 1000, name: 'Tiger jacket', look: 15, daily: true }, { id: 'j-galaxy', kind: 'jacket', price: 3000, name: 'Galaxy jacket', look: 16, daily: true }, { id: 'j-rainbow', kind: 'jacket', price: 4500, name: 'Rainbow jacket', look: 17, daily: true },
    /* And these with 2.7.1, saved in a word of their own too: see LAST WORDS. */
    { id: 'p-desert', kind: 'paint', price: 300, name: 'Desert camo' }, { id: 'p-zebra', kind: 'paint', price: 600, name: 'Zebra' }, { id: 'p-carbon', kind: 'paint', price: 900, name: 'Carbon' }, { id: 'p-ice', kind: 'paint', price: 1000, name: 'Ice' },
    { id: 'p-slime', kind: 'paint', price: 1300, name: 'Slime' }, { id: 'p-sunset', kind: 'paint', price: 1500, name: 'Sunset' }, { id: 'p-silver', kind: 'paint', price: 2500, name: 'Silver' }, { id: 'p-dragon', kind: 'paint', price: 3500, name: 'Dragon' }, { id: 'p-diamond', kind: 'paint', price: 9000, name: 'Diamond' },
    { id: 'p-storm', kind: 'paint', price: 2800, name: 'Storm', daily: true }, { id: 'p-aurora', kind: 'paint', price: 4200, name: 'Northern lights', daily: true },
    ...CS.EMOTES.slice(EMOTES_27, EMOTES_271).map((e) => ({ id: 'e-' + e.id, kind: 'emote', price: e.price, name: e.name, tier: e.tier, emote: e.id })),
    /* And these with 2.8: see FRESH WORDS. A win effect is what everybody sees when you beat somebody. */
    { id: 'w-confetti', kind: 'win', price: 400, name: 'Confetti', tier: 'common', win: 'confetti' }, { id: 'w-snow', kind: 'win', price: 700, name: 'Snow burst', tier: 'common', win: 'snow' },
    { id: 'w-hearts', kind: 'win', price: 900, name: 'Flying hearts', tier: 'rare', win: 'hearts' }, { id: 'w-coins', kind: 'win', price: 1200, name: 'Coin shower', tier: 'rare', win: 'coins' },
    { id: 'w-stars', kind: 'win', price: 1600, name: 'Star spiral', tier: 'epic', win: 'stars' }, { id: 'w-bolt', kind: 'win', price: 2000, name: 'Lightning', tier: 'epic', win: 'bolt' },
    { id: 'w-rocket', kind: 'win', price: 2800, name: 'Fireworks', tier: 'legendary', win: 'rocket' }, { id: 'w-rainbow', kind: 'win', price: 3400, name: 'Rainbow rings', tier: 'legendary', win: 'rainbow' },
    { id: 'w-hole', kind: 'win', price: 5000, name: 'Black hole', tier: 'mythic', win: 'hole' },
    /* Only for sale while that season is on. */
    { id: 'w-year', kind: 'win', price: 1500, name: 'Happy New Year', tier: 'epic', win: 'year', season: 'newyear' }, { id: 'p-midnight', kind: 'paint', price: 1800, name: 'Midnight gold', season: 'newyear' },
    /* And these with 3.1: paint for whatever blade you carry, and hats. What they look like is in wear.js. */
    ...[['frost', 400, 'Frost', 'common'], ['ember', 500, 'Ember', 'common'], ['sea', 600, 'Ocean', 'common'], ['candy', 800, 'Candy cane', 'rare'], ['toxic', 1000, 'Toxic', 'rare'], ['night', 1500, 'Night sky', 'epic'], ['volt', 1900, 'Lightning', 'epic'], ['rainbow', 3000, 'Rainbow', 'legendary'], ['gold', 3600, 'Golden', 'legendary'], ['crystal', 5500, 'Crystal', 'mythic'],
      ['dragon', 2400, 'Dragon', 'epic', { daily: true }], ['ghost', 3200, 'Ghost', 'legendary', { daily: true }], ['year', 1300, 'Midnight', 'rare', { season: 'newyear' }]].map(([id, price, name, tier, more]) => ({ id: 'b-' + id, kind: 'edge', price, name, tier, ...more })),
    ...[['cap', 300, 'Baseball cap', 'common'], ['party', 400, 'Party hat', 'common'], ['beanie', 450, 'Woolly hat', 'common'], ['chef', 600, 'Chef hat', 'common'], ['cowboy', 900, 'Cowboy hat', 'rare'], ['top', 1000, 'Top hat', 'rare'], ['ears', 1100, 'Cat ears', 'rare'], ['phones', 1200, 'Headphones', 'rare'], ['duck', 1300, 'Rubber duck', 'rare'], ['pirate', 1600, 'Pirate hat', 'epic'], ['cake', 1700, 'Birthday cake', 'epic'], ['prop', 1900, 'Propeller cap', 'epic'],
      ['wizard', 2200, 'Wizard hat', 'epic'], ['viking', 2400, 'Viking helmet', 'epic'], ['shark', 2800, 'Shark', 'legendary'], ['horns', 3000, 'Fire horns', 'legendary'], ['halo', 3500, 'Halo', 'legendary'], ['crown', 5000, 'Crown', 'legendary'], ['ufo', 7000, 'Little UFO', 'mythic'], ['pumpkin', 2000, 'Pumpkin head', 'epic', { daily: true }], ['jester', 2600, 'Jester hat', 'epic', { daily: true }], ['year', 1400, 'Firework hat', 'rare', { season: 'newyear' }]].map(([id, price, name, tier, more]) => ({ id: 'h-' + id, kind: 'hat', price, name, tier, ...more })),
    /* And these with 3.2: the last prize of a reward road, one for every month of the year. They are never for sale. */
    ...[['h-snowman', 'hat', 'Snowman'], ['p-love', 'paint', 'Sweetheart'], ['h-clover', 'hat', 'Lucky hat'], ['h-bunny', 'hat', 'Bunny ears'], ['b-blossom', 'edge', 'Blossom'], ['h-straw', 'hat', 'Summer hat'],
      ['p-beach', 'paint', 'Beach'], ['h-astro', 'hat', 'Astronaut helmet'], ['p-comic', 'paint', 'Comic book'], ['h-spider', 'hat', 'Spider'], ['p-autumn', 'paint', 'Autumn leaves'], ['h-tree', 'hat', 'Fir tree']].map(([id, kind, name], road) => ({ id, kind, price: 3000, name, tier: 'legendary', road })),
    /* And these with 3.4: they are yours as soon as you have found that many secret places. Never for sale, and never saved, only counted. */
    { id: 'h-finder', kind: 'hat', price: 3000, name: 'Treasure hunter', tier: 'legendary', secret: 5 }, { id: 'p-treasure', kind: 'paint', price: 3000, name: 'Treasure', tier: 'legendary', secret: 10 }, { id: 'h-camera', kind: 'hat', price: 9000, name: 'Golden camera', tier: 'mythic', secret: 15 },
    /* And these with 3.5: a bow, a hook, full outfits (what they look like is in suits.js) and backpacks (packs.js). */
    { id: 'bow', kind: 'gun', price: 900 }, { id: 'hook', kind: 'gadget', price: 1200 },
    ...[['banana', 1200, 'Banana', 'rare'], ['ninja', 1500, 'Ninja', 'rare'], ['pirate', 1900, 'Pirate', 'epic'], ['bones', 2200, 'Skeleton', 'epic'], ['knight', 2600, 'Knight', 'epic'], ['robot', 3200, 'Robot', 'legendary'], ['dino', 3800, 'Dinosaur', 'legendary'], ['hero', 4500, 'Superhero', 'legendary']].map(([id, price, name, tier], i) => ({ id: 's-' + id, kind: 'suit', price, name, tier, look: 18 + i })),
    ...[['school', 300, 'School bag', 'common'], ['teddy', 600, 'Teddy bear', 'common'], ['guitar', 900, 'Guitar', 'rare'], ['shell', 1100, 'Turtle shell', 'rare'], ['boom', 1400, 'Loudspeaker', 'rare'], ['tank', 1800, 'Fish tank', 'epic'], ['jet', 2600, 'Toy jetpack', 'epic'], ['wings', 3400, 'Angel wings', 'legendary'], ['drake', 4200, 'Dragon wings', 'legendary']].map(([id, price, name, tier]) => ({ id: 'k-' + id, kind: 'pack', price, name, tier })),
    /* And these with 3.6: they glow in the dark, and nothing is rarer. Only the owner of the game has them, and only the owner can
       give them to somebody. Never for sale, in no code, and never saved: the account itself is the key (gifts in account.js).
       What they look like is in glow.js. */
    ...[['s-glow', 'suit', 'Glow suit', { look: 26 }], ['j-glow', 'jacket', 'Starlight jacket', { look: 27 }], ['h-glow', 'hat', 'Glow stick crown'], ['k-glow', 'pack', 'Firefly jar'], ['w-glow', 'win', 'Glow splash', { win: 'glow' }],
      ...CS.EMOTES.filter((e) => e.tier === 'owner').map((e) => ['e-' + e.id, 'emote', e.name, { emote: e.id }])].map(([id, kind, name, more]) => ({ id, kind, price: 50000, name, tier: 'owner', owner: true, ...more })),
    /* For clan battles: yours as soon as your clan has won that many with you in it. Never for sale, and never saved, only counted. */
    { id: 'h-laurel', kind: 'hat', price: 3000, name: 'Golden laurel', tier: 'legendary', wars: 1 }, { id: 'k-banner', kind: 'pack', price: 9000, name: 'Battle flag', tier: 'mythic', wars: 3 },
    /* And these with 3.7: each is only for sale while its holiday is on (days.js). What they look like is in treats.js. */
    ...[['valentine', 'h-cupid', 'hat', 700, 'Heart boppers', 'rare'], ['valentine', 'k-cupid', 'pack', 1900, 'Cupid wings', 'epic'], ['valentine', 'p-roses', 'paint', 1200, 'Roses'],
      ['holi', 'j-holi', 'jacket', 900, 'Holi shirt', '', { look: 28 }], ['holi', 'w-powder', 'win', 1700, 'Colour clouds', 'epic', { win: 'powder' }], ['holi', 'p-holi', 'paint', 1200, 'Colour splash'],
      ['easter', 'h-chick', 'hat', 1500, 'Chick in an egg', 'epic'], ['easter', 'k-basket', 'pack', 900, 'Egg basket', 'rare'], ['easter', 'b-egg', 'edge', 900, 'Painted egg', 'rare'],
      ['diwali', 'h-diya', 'hat', 1900, 'Crown of lamps', 'epic'], ['diwali', 'w-lamps', 'win', 1900, 'Fountain of light', 'epic', { win: 'lamps' }], ['diwali', 'p-rangoli', 'paint', 1500, 'Rangoli'],
      ['halloween', 'h-witch', 'hat', 1200, 'Witch hat', 'rare'], ['halloween', 'k-bat', 'pack', 2200, 'Bat wings', 'epic'], ['halloween', 'w-bats', 'win', 2000, 'Bats', 'epic', { win: 'bats' }],
      ['christmas', 's-santa', 'suit', 3500, 'Santa', 'legendary', { look: 29 }], ['christmas', 'h-santa', 'hat', 700, 'Santa hat', 'rare'], ['christmas', 'k-sack', 'pack', 1400, 'Sack of presents', 'rare'], ['christmas', 'w-gifts', 'win', 1900, 'Surprise present', 'epic', { win: 'gifts' }]].map(({ 0: season, 1: id, 2: kind, 3: price, 4: name, 5: tier, 6: more }) => ({ id, kind, price, name, ...(tier ? { tier } : {}), season, ...more })),
    /* And these with 3.8, never for sale and never saved, only counted: pages is for that many pages of the monster book, days for
       that many presents of the day. What they look like is in prizes.js. */
    { id: 'h-ranger', kind: 'hat', price: 2600, name: 'Monster hat', tier: 'epic', pages: 13 }, { id: 's-ranger', kind: 'suit', price: 9000, name: 'Monster hunter', tier: 'mythic', look: 30, pages: 26 },
    { id: 'h-gift', kind: 'hat', price: 1500, name: 'Surprise box', tier: 'rare', days: 7 }, { id: 'p-wrap', kind: 'paint', price: 2500, name: 'Wrapping paper', tier: 'epic', days: 14 },
    { id: 'k-balloons', kind: 'pack', price: 3500, name: 'Balloons', tier: 'legendary', days: 21 }, { id: 's-gift', kind: 'suit', price: 9000, name: 'Walking present', tier: 'mythic', look: 31, days: 28 },
    /* And this with 4.1, for all twenty secret places. Never for sale, and never saved, only counted. */
    { id: 'k-chest', kind: 'pack', price: 9000, name: 'Treasure chest', tier: 'mythic', secret: 20 },
    /* And these with 4.2: see gadgets.js. */
    { id: 'jetpack', kind: 'gadget', price: 4000 }, { id: 'boomerang', kind: 'blade', price: 1600 }, { id: 'portal', kind: 'gadget', price: 3000 }, { id: 'blackhole', kind: 'gadget', price: 2400 },
    /* And these with 4.4: charms that hang from your gun (charms.js), and what you leave behind where you walk (steps.js). */
    ...[['duck', 300, 'Rubber duck', 'common'], ['star', 350, 'Happy star', 'common'], ['dice', 400, 'Lucky dice', 'common'], ['skull', 700, 'Tiny skull', 'rare'], ['heart', 700, 'Heart', 'rare'], ['bell', 900, 'Little bell', 'rare'], ['donut', 1000, 'Donut', 'rare'],
      ['bomb', 1500, 'Tiny bomb', 'epic'], ['ghost', 1700, 'Little ghost', 'epic'], ['dino', 2000, 'Baby dinosaur', 'epic'], ['cube', 2200, 'Puzzle cube', 'epic'], ['moon', 3000, 'Moon and star', 'legendary'], ['eye', 3800, 'Dragon eye', 'legendary'], ['gem', 6500, 'Magic gem', 'mythic']].map(([id, price, name, tier]) => ({ id: 'd-' + id, kind: 'charm', price, name, tier })),
    ...[['paws', 300, 'Paw prints', 'common'], ['paint', 450, 'Paint feet', 'common'], ['flowers', 800, 'Flowers', 'rare'], ['bubbles', 900, 'Bubbles', 'rare'], ['hearts', 1000, 'Hearts', 'rare'], ['ice', 1500, 'Ice', 'epic'], ['fire', 1900, 'Fire', 'epic'], ['neon', 2100, 'Glowing steps', 'epic'],
      ['stars', 3200, 'Stardust', 'legendary'], ['rainbow', 3800, 'Rainbow', 'legendary'], ['bolt', 7000, 'Lightning', 'mythic']].map(([id, price, name, tier]) => ({ id: 't-' + id, kind: 'step', price, name, tier })),
    /* And these with 4.5: see extras.js, and stickers for the walls (sprays.js). Everybody has the one that says GG. */
    { id: 'umbrella', kind: 'gadget', price: 1800 }, { id: 'jelly', kind: 'gadget', price: 1400 }, { id: 'cloak', kind: 'gadget', price: 3200 },
    ...[['smile', 150, 'Smile', 'common'], ['star', 200, 'Gold star', 'common'], ['arrow', 250, 'This way', 'common'], ['heart', 500, 'Heart', 'rare'], ['skull', 700, 'Skull', 'rare'], ['cat', 800, 'Cat', 'rare'], ['crown', 1200, 'Crown', 'epic'],
      ['boom', 1300, 'Boom!', 'epic'], ['flame', 1500, 'Flame', 'epic'], ['ghost', 1700, 'Ghost', 'epic'], ['alien', 2800, 'Alien', 'legendary'], ['dragon', 3600, 'Dragon', 'legendary'], ['space', 6500, 'Hole to space', 'mythic']].map(([id, price, name, tier]) => ({ id: 'a-' + id, kind: 'spray', price, name, tier })),
  ];  const OLD_GOODS = 34, GOODS_27 = 56, GOODS_271 = 80;
  /* What travels to the other phones is the place in this list, so hats only ever join at the end of the shop.
     'h-crown' to the number that travels, and back. 0 is no hat. */
  CS.HAT_LIST = CS.GOODS.filter((g) => g.kind === 'hat').map((g) => g.id.slice(2));
  CS.hatNo = (id) => CS.HAT_LIST.indexOf(String(id || '').slice(2)) + 1;
  CS.hatAt = (n) => (Number.isInteger(n) && CS.HAT_LIST[n - 1] ? 'h-' + CS.HAT_LIST[n - 1] : '');
  /* How well you know a weapon: the more enemies you beat with it, the cooler it looks. There is nothing to save,
     because the enemies you beat with each weapon are counted anyway. Blades and the bow need fewer. */
  const STEPS = [50, 200, 600, 1500, 4000];
  CS.MASTERY = ['', 'Bronze', 'Silver', 'Gold', 'Glowing', 'Legend'];
  CS.masterOf = (save, id) => {
    const w = CS.WEAPONS[id];
    if (!w || w.slot === 'utility' || w.hidden || id === 'rocket') return null;
    const all = STEPS.map((n) => (w.slot === 'melee' || w.draw ? n / 2 : n)), at = (CS.TALLY.includes(id) ? (save.tally || {})[id] : (save.more || {})[id]) || 0, level = all.filter((n) => at >= n).length;
    return { id, at, level, name: CS.MASTERY[level], next: all[level] || 0, from: level ? all[level - 1] : 0 };
  };
  /* { rifle: 3 }: only the ones that have a level. */
  CS.marksOf = (save) => Object.fromEntries(CS.WEAPON_IDS.map((id) => [id, (CS.masterOf(save, id) || {}).level]).filter(([, n]) => n));
  /* The same for backpacks: 'k-school' to the number that travels, and back. 0 is the plain one that everybody has. */
  CS.PACK_LIST = CS.GOODS.filter((g) => g.kind === 'pack').map((g) => g.id);
  CS.packNo = (id) => CS.PACK_LIST.indexOf(id) + 1;
  CS.packAt = (n) => (Number.isInteger(n) && CS.PACK_LIST[n - 1]) || '';
  /* And for charms and footprints. */
  const LISTED = (kind) => { const all = CS.GOODS.filter((g) => g.kind === kind).map((g) => g.id); return [(id) => all.indexOf(id) + 1, (n) => (Number.isInteger(n) && all[n - 1]) || '', all]; };
  [CS.charmNo, CS.charmAt, CS.CHARM_LIST] = LISTED('charm'); [CS.stepNo, CS.stepAt, CS.STEP_LIST] = LISTED('step'); [CS.sprayNo, CS.sprayAt, CS.SPRAY_LIST] = LISTED('spray');
  /* The holiday that is on (days.js), or ''. newyear.js sets it. */
  CS.season = '';
  CS.KINDS = [['today', 'Today'], ['gun', 'Guns'], ['blade', 'Blades'], ['gear', 'Gear'], ['part', 'Upgrades'], ['gadget', 'Gadgets'], ['paints', 'Paint'], ['charm', 'Charms'], ['clothes', 'Clothes'], ['step', 'Footprints'], ['spray', 'Stickers'], ['emote', 'Emotes'], ['win', 'Win effects']];
  /* What shares a page in the shop, one under the other. */
  CS.RACKS = { clothes: [['suit', 'Outfits'], ['jacket', 'Jackets'], ['hat', 'Hats'], ['pack', 'Backpacks']], paints: [['paint', 'For your guns'], ['edge', 'For your blades']] };
  CS.shelfOf = (kind) => Object.keys(CS.RACKS).find((k) => CS.RACKS[k].some(([q]) => q === kind)) || kind;
  /* The ones anybody can do, and the ones you bought. */
  CS.emotesOf = (own) => CS.EMOTES.filter((e) => !e.duo && !e.half && (!e.price || own.includes('e-' + e.id)));
  CS.good = (id) => CS.GOODS.find((g) => g.id === id);
  CS.goodName = (g) => g.name || CS.WEAPONS[g.id].name;
  const FREE_LOOKS = 8;
  /* Everything an admin can give you, apart from coins: weapons, the rest of the shop, and all upgrades for one gun (u-). See gifts.js. */
  CS.GIFTS = [...CS.WEAPON_IDS.filter((id) => CS.locked(id) && !CS.WEAPONS[id].hidden), ...CS.GOODS.filter((g) => !CS.WEAPONS[g.id] && !g.owner).map((g) => g.id), ...CS.TUNED.map((id) => 'u-' + id)];
  /* What the owner of the game has on top of that. */
  CS.CROWN = CS.GOODS.filter((g) => g.owner).map((g) => g.id);
  /* Never for sale: you get it for something you did. */
  CS.wonOnly = (g) => Boolean(g.secret || g.wars || g.pages || g.days);
  /* What you have from the shop: bought, given, or from a secret place. */
  CS.owned = (save) => { const found = CS.secretsIn(save), more = [...(save.given || []).filter((id) => CS.good(id)), ...CS.GOODS.filter((g) => g.secret <= found || g.wars <= ((save.more || {}).clanwins || 0) || g.days <= ((save.more || {}).gifts || 0) || (g.pages && g.pages <= CS.pagesIn(save))).map((g) => g.id)]; return more.length ? [...new Set([...save.own, ...more])] : save.own; };
  CS.allParts = (gun) => Object.fromEntries(CS.PARTS.filter((q) => CS.takes(gun, q.id)).map((q) => [q.id, q.price.length]));
  CS.partsWith = (save) => { const all = (save.given || []).filter((id) => id.startsWith('u-')).map((id) => id.slice(2)); return all.length ? { ...save.parts, ...Object.fromEntries(all.map((gun) => [gun, CS.allParts(gun)])) } : save.parts || {}; };
  CS.looksOf = (own) => [...Array(FREE_LOOKS).keys(), ...CS.GOODS.filter((g) => g.look !== undefined && own.includes(g.id)).map((g) => g.look)];
  /* Every weapon that is not there from the start but is yours now: unlocked with missions, or bought. */
  CS.openGuns = (save) => { const mine = CS.earnedGuns(save), given = save.given || []; return [...mine, ...CS.WEAPON_IDS.filter((id) => !mine.includes(id) && ((CS.WEAPONS[id].shop && save.own.includes(id)) || given.includes(id)))]; };

  /* ================= the shop of the day ================= */

  /* Four things for less, the same four for everybody, and new ones at midnight: something small, something big,
     an emote, and one that you can only get there. What you saved is kept with the thing itself (cuts).          */
  CS.CUTS = [0, 20, 30, 50];
  CS.priceOf = (g, cut = 0) => Math.round((g.price * (100 - (CS.CUTS[cut] || 0))) / 1000) * 10;
  const sales = new Map(), OLDER = CS.GOODS.findIndex((g) => g.id === 'b-frost'), NEWER = CS.GOODS.findIndex((g) => g.id === 'jetpack'), NEWEST = CS.GOODS.findIndex((g) => g.id === 'd-duck'), NEXT = CS.GOODS.findIndex((g) => g.id === 'umbrella');
  /* The same goes for what came with 4.2: from the 6th of January 2027 on. */
  CS.DAYS_42 = Date.UTC(2027, 0, 6) / 864e5;
  /* And the charms and footprints of 4.4 come in on the 9th, what 4.5 brought on the 13th. */
  CS.salesOf = (day) => {
    if (!(day > 0)) return [];
    if (!sales.has(day)) {
      /* What came with 3.1 joins on a day of its own, so that the four of today do not change with an update. */
      const all = (day < CS.NEW_DAYS ? CS.GOODS.slice(0, OLDER) : day < CS.DAYS_42 ? CS.GOODS.slice(0, NEWER) : day < CS.DAYS_44 ? CS.GOODS.slice(0, NEWEST) : day < CS.DAYS_45 ? CS.GOODS.slice(0, NEXT) : CS.GOODS).filter((g) => g.road === undefined && !g.owner && !CS.wonOnly(g));
      const plain = all.filter((g) => !g.daily && !g.season && g.kind !== 'emote'), pools = [plain.filter((g) => g.price < 1000), plain.filter((g) => g.price >= 1000), all.filter((g) => g.kind === 'emote'), all.filter((g) => g.daily)];
      sales.set(day, pools.map((pool, i) => {
        const n = pool.length, r = CS.random(Math.floor(day / n) * 89 + i * 37 + 11), order = pool.map((_, j) => j);
        for (let j = n - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [order[j], order[q]] = [order[q], order[j]]; }
        const luck = CS.random(day * 7 + i)();
        return { id: pool[order[day % n]].id, cut: luck < 0.45 ? 1 : luck < 0.85 ? 2 : 3 };
      }));
      if (sales.size > 40) sales.delete(sales.keys().next().value);
    }
    return sales.get(day);
  };
  /* What it costs you now, and how much is off. Things for the shop of the day cannot be bought on other days. */
  CS.offerOf = (g, day = CS.today()) => { const s = CS.salesOf(day).find((q) => q.id === g.id), cut = s ? s.cut : 0; return { cut, price: CS.priceOf(g, cut), open: g.road !== undefined || g.owner || CS.wonOnly(g) ? false : g.season ? g.season === CS.season : Boolean(s) || !g.daily }; };
  /* A present for every day you play, and each is better than the one before. Whoever misses a day goes on where they stopped.
     Every seventh one holds something you cannot buy, and after the last of those a pile of coins.
     gift: { d: the day you last took it, n: how many you have had } */
  const NO_GIFT = () => ({ d: 0, n: 0 });
  CS.WEEK = 7;
  CS.giftOf = (n) => { const thing = CS.GOODS.find((g) => g.days === n); return { n, id: thing ? thing.id : '', coins: n % CS.WEEK ? Math.min(500, 50 + (n - 1) * 25) : thing ? 500 : 1000 }; };
  CS.giftNow = (q, day = CS.today()) => ({ ready: !q || q.d < day, d: day, ...CS.giftOf(((q && q.n) || 0) + 1) });
  /* The seven presents of the week that number n is in. */
  CS.giftWeek = (n) => { const from = Math.floor((n - 1) / CS.WEEK) * CS.WEEK; return [...Array(CS.WEEK).keys()].map((i) => CS.giftOf(from + i + 1)); };
  const tidyGift = (q) => { if (!q || typeof q !== 'object') return NO_GIFT(); const d = count(q.d); return !d || d > CS.today() + 1 ? NO_GIFT() : { d, n: Math.max(1, Math.min(count(q.n), 9999)) }; };
  const meetGifts = (a, b) => (a.d === b.d ? { d: a.d, n: Math.max(a.n, b.n) } : a.d > b.d ? a : b);
  const tidyCuts = (cuts, own) => Object.fromEntries(CS.GOODS.map((g) => [g.id, Math.min(CS.CUTS.length - 1, count(cuts && cuts[g.id]))]).filter(([id, n]) => n && own.includes(id)));

  /* The next step of a part for a gun, or nothing when it is all there: { part, level, price, text } */
  CS.nextPart = (save, gun, id) => { const part = CS.PARTS.find((q) => q.id === id), level = (CS.partsWith(save)[gun] || {})[id] || 0; return CS.takes(gun, id) && level < part.price.length ? { part, level: level + 1, price: part.price[level], text: part.text[level] } : null; };
  const paidFor = (parts = {}) => Object.values(parts).reduce((s, on) => s + CS.PARTS.reduce((t, q) => t + q.price.slice(0, on[q.id] || 0).reduce((a, b) => a + b, 0), 0), 0);
  CS.partCount = (parts = {}) => Object.values(parts).reduce((s, on) => s + Object.values(on).reduce((a, b) => a + b, 0), 0);

  /* Coins are worked out, never stored: what you did, minus what you bought. So playing on two phones
     can never lose or double them, and everybody starts with coins for what they did before there was a shop. */
  CS.earnedCoins = (save) => save.total.kills + save.total.duels * 30 + ((save.more.teams || 0) * 40 + (save.more.flags || 0) * 10 + (save.more.takedowns || 0) * 3) + (save.more.bonus || 0) + ((save.more.gunwins || 0) + (save.more.survived || 0)) * 40 + (save.more.catches || 0) * 3 + (((save.more.lastwins || 0) + (save.more.lavawins || 0) + (save.more.mixwins || 0) + (save.more.giantwins || 0) + (save.more.paintwins || 0) + (save.more.snowwins || 0) + (save.more.ownwins || 0)) * 50 + (save.more.unseen || 0) * 40 + (save.more.found || 0) * 5 + (save.more.bases || 0) * 10 + ((save.more.heists || 0) + (save.more.buses || 0)) * 50 + (save.more.floors || 0) * 10 + (save.more.gold || 0) * 5 + (save.more.people || 0) * 3) + (((save.more.bombwins || 0) + (save.more.kingwins || 0) + (save.more.diners || 0)) * 50 + (save.more.ghostwins || 0) * 30 + (save.more.passes || 0) * 3 + (save.more.kings || 0) * 10 + (save.more.fed || 0) * 2) + CS.awardsIn(save.got) * 100
    + CS.EARNED.reduce((s, id) => s + CS.progressOf(id, save).filter((m) => m.done).length * GUN_COINS, 0)
    + CS.dailyCoins(save.daily) + CS.roadCoins(save.road)
    + CS.rowsOf(save).reduce((s, r) => s + r.coins.slice(0, r.done).reduce((a, b) => a + b, 0), 0);
  CS.spentCoins = (save) => save.own.reduce((s, id) => s + ((save.free || []).includes(id) ? 0 : CS.priceOf(CS.good(id), (save.cuts || {})[id])), 0) + paidFor(save.parts) + (save.more.gave || 0);
  /* What you got for playing alone. While double coins are on this counts twice, a present or a prize does not. */
  CS.playedCoins = (save) => CS.earnedCoins(save) - (save.more.bonus || 0) - CS.roadCoins(save.road);
  CS.coins = (save) => Math.max(0, CS.earnedCoins(save) + (save.present || 0) - CS.spentCoins(save));

  /* ================= the reward road ================= */

  /* Fifteen prizes every month, the same for everybody. Stars take you there, and stars come from playing, whatever you play.
     Like coins they are worked out and never stored: the ones of this month are all there are now, less what you had when it began. */
  CS.STARS = [
    { n: 1, text: 'for every enemy', of: (s) => s.total.kills }, { n: 3, text: 'for every player you beat', of: (s) => s.more.takedowns },
    { n: 5, text: 'for every wave or floor you clear', of: (s) => s.more.waves + (s.more.floors || 0) }, { n: 2, text: 'for every minute in a game', of: (s) => s.more.minutes },
    { n: 25, text: 'for every battle, duel, robbery or bus you win', of: (s) => s.total.duels + ['teams', 'gunwins', 'survived', 'lastwins', 'unseen', 'rushes', 'lavawins', 'mixwins', 'giantwins', 'paintwins', 'snowwins', 'ownwins', 'heists', 'buses'].reduce((n, k) => n + (s.more[k] || 0), 0) },
    { n: 40, text: 'for every mission of the day', of: (s) => s.more.dailies },
  ];
  CS.starsOf = (save) => CS.STARS.reduce((s, q) => s + q.n * (q.of(save) || 0), 0);
  CS.ROAD = [50, 150, 300, 500, 750, 1050, 1400, 1800, 2250, 2750, 3300, 3900, 4550, 5250, 6000];
  /* Months are counted from the year 0. The first road is the one of January 2027, and it opened a few days early. */
  const ROAD_ONE = 2027 * 12, COINS = [100, [250, 500], 100, 150, [500, 900], 150, 200, [900, 1400], 200, 250, [1400, 2500], 300, 300, 500];
  CS.roadMonth = (now = Date.now()) => { const d = new Date(now); return Math.max(ROAD_ONE, d.getFullYear() * 12 + d.getMonth()); };
  CS.roadName = (m) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m % 12];
  CS.roadEnds = (m) => new Date(Math.floor(m / 12), (m % 12) + 1, 1);
  /* Only what there was in 3.1, so that a road does not change halfway a month. What comes later joins from a month of its own. */
  const roads = new Map(), PRIZES = CS.GOODS.filter((g) => ['paint', 'emote', 'win', 'edge', 'hat', 'jacket'].includes(g.kind) && !g.daily && !g.season && !g.owner && !CS.wonOnly(g) && g.road === undefined);
  CS.roadPrizes = (m) => {
    if (!roads.has(m)) {
      const list = COINS.map((c, i) => {
        if (!Array.isArray(c)) return { stars: CS.ROAD[i], coins: c };
        const pool = PRIZES.filter((g) => g.price >= c[0] && g.price < c[1]), n = pool.length, r = CS.random(Math.floor(m / n) * 53 + i * 29 + 5), order = pool.map((_, j) => j);
        for (let j = n - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [order[j], order[q]] = [order[q], order[j]]; }
        return { stars: CS.ROAD[i], id: pool[order[m % n]].id };
      });
      list.push({ stars: CS.ROAD[14], id: CS.GOODS.find((g) => g.road === m % 12).id });
      /* You get coins instead of something that you have already. */
      for (const p of list) if (p.id) p.coins = Math.round(CS.good(p.id).price / 20) * 10;
      roads.set(m, list);
    }
    return roads.get(m);
  };
  /* m: the month, s: all the stars you had when it began, t: the prizes you took, x: the ones that were coins because you
     had the thing already (one bit for each), c: the coins of all the roads before this one. */
  const NO_ROAD = () => ({ m: 0, s: 0, t: 0, x: 0, c: 0 }), ALL_STOPS = (1 << CS.ROAD.length) - 1;
  CS.roadCoins = (q) => (!q ? 0 : q.c + (q.t ? CS.roadPrizes(q.m).reduce((s, p, i) => s + (q.t & (1 << i) && (!p.id || q.x & (1 << i)) ? p.coins : 0), 0) : 0));
  const tidyRoad = (q) => {
    if (!q || typeof q !== 'object') return NO_ROAD();
    const t = count(q.t) & ALL_STOPS, s = { m: count(q.m), s: count(q.s), t, x: count(q.x) & t, c: Math.min(count(q.c), 1e6) };
    /* A month that has not come yet is a phone with a wrong clock. */
    return s.m > CS.roadMonth(Date.now() + 2 * 864e5) ? { ...NO_ROAD(), c: CS.roadCoins(s) } : s.m < ROAD_ONE ? { ...NO_ROAD(), c: s.c } : s;
  };
  const meetRoads = (a, b) => { if (a.m === b.m) return { m: a.m, s: Math.min(a.s, b.s), t: a.t | b.t, x: a.x | b.x, c: Math.max(a.c, b.c) }; const [old, now] = a.m < b.m ? [a, b] : [b, a]; return { ...now, c: Math.max(now.c, CS.roadCoins(old)) }; };
  /* The road of this month. A new one begins with the stars that you have at that moment. */
  CS.roadFor = (save, m = CS.roadMonth()) => { const q = save.road || NO_ROAD(); return q.m >= m ? q : { m, s: CS.starsOf(save), t: 0, x: 0, c: CS.roadCoins(q) }; };
  CS.roadStars = (save, road = CS.roadFor(save)) => Math.max(0, CS.starsOf(save) - road.s);
  /* The prizes you have reached and did not take yet, by their place on the road. */
  CS.roadWaits = (save, road = CS.roadFor(save)) => { const stars = CS.roadStars(save, road); return CS.ROAD.flatMap((n, i) => (stars >= n && !(road.t & (1 << i)) ? [i] : [])); };
  /* Take one: what changes in the save, and what you get. */
  CS.takeStop = (save, i, road = CS.roadFor(save)) => {
    if (!CS.roadWaits(save, road).includes(i)) return null;
    const p = CS.roadPrizes(road.m)[i], had = Boolean(p.id) && CS.owned(save).includes(p.id), id = p.id && !had ? p.id : '';
    return { id, coins: id ? 0 : p.coins, had: had ? p.id : '', change: { road: { ...road, t: road.t | (1 << i), x: road.x | (had ? 1 << i : 0) }, ...(id ? { own: CS.GOODS.filter((g) => g.id === id || save.own.includes(g.id)).map((g) => g.id), free: [...(save.free || []), id] } : {}) } };
  };

  /* ================= saving ================= */

  /* Everything that belongs to a player rather than to a phone, with anything odd put right. */
  const TOP = 1e7, count = (v) => (Number.isFinite(+v) && +v > 0 ? Math.min(Math.round(+v), TOP) : 0);

  /* What came after version 2.4 travels to the account as a few short words that start with ~, in the list of awards.
     Older versions of the app do not know them, but carry that list along whole, so nothing is lost when
     somebody still opens an old one. ~o is what you own, ~0 to ~9 what is counted, ~w what you wear.       */
  const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', PER = 9;
  const digit = (n) => ABC[n & 63], value = (c) => Math.max(0, ABC.indexOf(c));
  const four = (n) => digit(n >> 18) + digit(n >> 12) + digit(n >> 6) + digit(n), unfour = (s) => (value(s[0]) << 18) + (value(s[1]) << 12) + (value(s[2]) << 6) + value(s[3]);
  /* LATER WORDS: what came with version 2.6. Version 2.5 throws away a word with ~ that it does not know, but keeps
     everything else in that list, so these start with +. +p is the parts of each gun, +0 and up what is counted, +d the
     missions of the day. After an old app has been at it there can be two of one kind: the best of both counts.          */
  const partsOf = (on = {}) => (on.scope ? 1 : 0) | (on.quiet ? 2 : 0) | ((on.mag || 0) << 2) | ((on.power || 0) << 4);
  const tidyParts = (id, on) => Object.fromEntries(CS.PARTS.filter((q) => CS.takes(id, q.id)).map((q) => [q.id, Math.min(q.price.length, count(on && on[q.id]))]).filter(([, n]) => n));
  const later = (p) => {
    const words = [], parts = CS.TUNED.map((id) => digit(partsOf((p.parts || {})[id]))).join('').replace(/0+$/, ''), q = p.daily;
    if (parts) words.push('+p' + parts);
    for (let i = 0; i * PER < CS.LATER.length; i++) { const some = CS.LATER.slice(i * PER, (i + 1) * PER).map((k) => p.more[k] || 0); if (some.some(Boolean)) words.push('+' + i + some.map(four).join('').replace(/0+$/, '')); }
    if (q && (q.d || q.base)) words.push('+d' + [q.d, ...q.p, q.base].map((v) => v.toString(36)).join('.'));
    return words;
  };
  const unlater = (s, words) => {
    for (const w of words) {
      const body = w.slice(2);
      if (w[1] === 'p') CS.TUNED.forEach((id, i) => { const v = value(body[i] || '0'), was = s.parts[id] || {}, on = tidyParts(id, { scope: v & 1, quiet: (v >> 1) & 1, mag: (v >> 2) & 3, power: (v >> 4) & 3 }); if (v) s.parts[id] = Object.fromEntries(CS.PARTS.map((q) => [q.id, Math.max(was[q.id] || 0, on[q.id] || 0)]).filter(([, n]) => n)); });
      else if (w[1] === 'd') s.daily = meetDays(s.daily, tidyDay(((v) => ({ d: v[0], p: v.slice(1, 4), base: v[4] }))(body.split('.').map((v) => parseInt(v, 36)))));
      else if (/\d/.test(w[1])) for (let i = 0; i < PER; i++) { const k = CS.LATER[+w[1] * PER + i]; if (k) s.more[k] = Math.max(s.more[k], count(unfour((body.slice(i * 4, i * 4 + 4) + '0000').slice(0, 4)))); }
    }
  };
  /* NEWEST WORDS: what came with version 2.7. Version 2.6 throws away what starts with ~ or + and is new to it, so these
     start with =. =o is what you own of the newer goods, =c what you paid less for, =g the free coins of the shop, =0 and up what is counted. */
  const newest = (p) => {
    const words = [], own = [], cut = [], cuts = p.cuts || {}, g = p.gift;
    CS.GOODS.forEach((q, i) => {
      if (i >= GOODS_27) return;
      if (i >= OLD_GOODS && p.own.includes(q.id)) own[Math.floor((i - OLD_GOODS) / 6)] = (own[Math.floor((i - OLD_GOODS) / 6)] || 0) | (1 << ((i - OLD_GOODS) % 6));
      if (cuts[q.id]) cut[Math.floor(i / 3)] = (cut[Math.floor(i / 3)] || 0) | (cuts[q.id] << ((i % 3) * 2));
    });
    if (own.length) words.push('=o' + Array.from(own, (b) => digit(b || 0)).join(''));
    if (cut.length) words.push('=c' + Array.from(cut, (b) => digit(b || 0)).join(''));
    if (g && g.d) words.push(`=g${g.d.toString(36)}.${g.n.toString(36)}`);
    for (let i = 0; i * PER < CS.NEWER.length; i++) { const some = CS.NEWER.slice(i * PER, (i + 1) * PER).map((k) => p.more[k] || 0); if (some.some(Boolean)) words.push('=' + i + some.map(four).join('').replace(/0+$/, '')); }
    return words;
  };
  const unnewest = (s, words) => {
    for (const w of words) {
      const body = w.slice(2);
      if (w[1] === 'o') CS.GOODS.forEach((g, i) => { const j = i - OLD_GOODS; if (j >= 0 && value(body[Math.floor(j / 6)] || '0') & (1 << (j % 6))) s.own.push(g.id); });
      else if (w[1] === 'c') CS.GOODS.forEach((g, i) => { const v = (value(body[Math.floor(i / 3)] || '0') >> ((i % 3) * 2)) & 3; if (v) s.cuts[g.id] = Math.max(s.cuts[g.id] || 0, v); });
      else if (w[1] === 'g') { const [d, n] = body.split('.').map((v) => parseInt(v, 36)); s.gift = meetGifts(s.gift, tidyGift({ d, n })); }
      else if (/\d/.test(w[1])) for (let i = 0; i < PER; i++) { const k = CS.NEWER[+w[1] * PER + i]; if (k) s.more[k] = Math.max(s.more[k], count(unfour((body.slice(i * 4, i * 4 + 4) + '0000').slice(0, 4)))); }
    }
  };
  /* LAST WORDS: what came with version 2.7.1. Version 2.7 throws away what is new to it after ~, + and =, so these start with *.
     *o is what you own of the goods from 2.7.1 on, *c what you paid less for, *p the paint you chose if it is one of them. */
  const last = (p) => {
    const words = [], own = [], cut = [], cuts = p.cuts || {}, coat = CS.GOODS.findIndex((g) => g.id === p.paint);
    CS.GOODS.slice(GOODS_27, GOODS_271).forEach((q, i) => {
      if (p.own.includes(q.id)) own[Math.floor(i / 6)] = (own[Math.floor(i / 6)] || 0) | (1 << (i % 6));
      if (cuts[q.id]) cut[Math.floor(i / 3)] = (cut[Math.floor(i / 3)] || 0) | (cuts[q.id] << ((i % 3) * 2));
    });
    if (own.length) words.push('*o' + Array.from(own, (b) => digit(b || 0)).join(''));
    if (cut.length) words.push('*c' + Array.from(cut, (b) => digit(b || 0)).join(''));
    if (coat >= GOODS_27 && coat < GOODS_271) words.push(`*p${coat.toString(36)}.${Math.round(p.when || 0).toString(36)}`);
    return words;
  };
  const unlast = (s, words, p) => {
    for (const w of words) {
      const body = w.slice(2);
      if (w[1] === 'o') CS.GOODS.slice(GOODS_27, GOODS_271).forEach((g, i) => { if (value(body[Math.floor(i / 6)] || '0') & (1 << (i % 6))) s.own.push(g.id); });
      else if (w[1] === 'c') CS.GOODS.slice(GOODS_27, GOODS_271).forEach((g, i) => { const v = (value(body[Math.floor(i / 3)] || '0') >> ((i % 3) * 2)) & 3; if (v) s.cuts[g.id] = Math.max(s.cuts[g.id] || 0, v); });
      /* Only as long as nothing else was chosen since, on any phone. */
      else if (w[1] === 'p' && p.own === undefined) { const [i, when] = body.split('.').map((v) => parseInt(v, 36)); if (i >= GOODS_27 && when === s.when && CS.GOODS[i]) p.paint = CS.GOODS[i].id; }
    }
  };
  /* FRESH WORDS: what came with version 2.8 and later. Apps that do not know a mark leave its words alone, whatever is in
     them, but there can be two of one kind after that: the best of both counts. Behind the mark: o is what you own (up to 150
     goods in one word, then the next), c what you paid less for, 0 and up what is counted, w what you wear: when you chose it
     and then the things in worn, the first mark also gun paint and jacket.
     A version that adds goods or counters gets a line of its own here: an app may only know a line as a whole. */
  CS.WORN = ['win', 'edge', 'hat', 'pack', 'charm', 'step', 'spray'];
  const goods45 = NEXT, count45 = CS.FRESH.indexOf('bossmuseum');
  const goods44 = CS.GOODS.findIndex((g) => g.id === 'd-duck'), count44 = CS.FRESH.indexOf('bosshouse');
  const goods42 = CS.GOODS.findIndex((g) => g.id === 'jetpack'), count42 = CS.FRESH.indexOf('boomerang');
  const goods31 = CS.GOODS.findIndex((g) => g.id === 'b-frost'), count31 = CS.FRESH.indexOf('bossship'), goods32 = CS.GOODS.findIndex((g) => g.road === 0), count32 = CS.FRESH.indexOf('stops'), goods33 = 138, count33 = CS.FRESH.indexOf('lavawins'), goods34 = CS.GOODS.findIndex((g) => g.secret), count34 = CS.FRESH.indexOf('bossdeep'), goods35 = CS.GOODS.findIndex((g) => g.id === 'bow'), count35 = CS.FRESH.indexOf('bow'), goods36 = CS.GOODS.findIndex((g) => g.owner), count36 = CS.FRESH.indexOf('clanwins'), goods37 = CS.GOODS.findIndex((g) => g.id === 'h-cupid'), count37 = CS.FRESH.indexOf('hunted'), goods38 = CS.GOODS.findIndex((g) => g.pages), count38 = CS.FRESH.indexOf('photos'), goods41 = CS.GOODS.findIndex((g) => g.secret === 20), goods39 = goods41, count39 = CS.FRESH.indexOf('giantwins'), count40 = CS.FRESH.indexOf('towerbest'), count41 = CS.FRESH.indexOf('bossbedroom');
  const MARKS = [
    { mark: '#', goods: [GOODS_271, goods31], counts: [0, count31], worn: ['win'], coat: true },
    { mark: '$1', goods: [goods31, goods32], counts: [count31, count32], worn: ['edge', 'hat'] },
    /* worn here is only written for something that came with it: an app of before keeps the words but cannot read them. */
    { mark: '$2', goods: [goods32, goods33], counts: [count32, count33], worn: ['win', 'edge', 'hat'], coat: true, only: goods32 },
    { mark: '$3', goods: [goods33, goods34], counts: [count33, count34], worn: [] },
    { mark: '$4', goods: [goods34, goods35], counts: [count34, count35], worn: [] },
    { mark: '$5', goods: [goods35, goods36], counts: [count35, count36], worn: ['pack'] },
    /* What you wear of 3.6 stands behind #, $2 and $5, where jackets, hats and backpacks have their place already. */
    { mark: '$6', goods: [goods36, goods37], counts: [count36, count37], worn: [] },
    /* The same goes for 3.7. */
    { mark: '$7', goods: [goods37, goods38], counts: [count37, count38], worn: [] },
    /* And for 3.8. */
    { mark: '$8', goods: [goods38, goods39], counts: [count38, count39], worn: [] },
    /* 3.9 only counts something. Whatever sells something next has to end goods39 before its own first thing. */
    { mark: '$9', goods: [goods39, goods41], counts: [count39, count40], worn: [] },
    /* Nor does 4.0 sell anything. */
    { mark: '%1', goods: [goods41, goods41], counts: [count40, count41], worn: [] },
    /* 4.1 has a backpack that nobody can buy, and more to count. */
    { mark: '%2', goods: [goods41, goods42], counts: [count41, count42], worn: [] },
    /* 4.2 sells four things, and counts what you do with them. */
    { mark: '%3', goods: [goods42, goods44], counts: [count42, count44], worn: [] },
    /* 4.4 has charms and footprints, and two more maps to count things on. */
    { mark: '%4', goods: [goods44, goods45], counts: [count44, count45], worn: ['charm', 'step'] },
    /* 4.5 has three gadgets and stickers for the walls, and a lot to count. */
    { mark: '%5', goods: [goods45, CS.GOODS.length], counts: [count45, CS.FRESH.length], worn: ['spray'] },
  ].map((m) => ({ ...m, goods: CS.GOODS.slice(...m.goods), counts: CS.FRESH.slice(...m.counts) }));
  const CHUNK = 30, packed = (list, per, bits) => { const out = []; list.forEach((v, i) => { if (v) out[Math.floor(i / per)] = (out[Math.floor(i / per)] || 0) | (v << ((i % per) * bits)); }); return Array.from(out, (b) => digit(b || 0)).join(''); };
  const chunks = (name, s) => { const words = []; for (let i = 0; i * CHUNK < s.length; i++) { const part = s.slice(i * CHUNK, (i + 1) * CHUNK); if (/[^0]/.test(part)) words.push(name + i + part); } return words; };
  const place = (id) => CS.GOODS.findIndex((g) => g.id === id) + 1;
  const fresh = (p, { mark, goods, counts, worn, coat, only = 0 }) => {
    const words = [], cuts = p.cuts || {}, paint = place(p.paint);
    words.push(...chunks(mark + 'o', packed(goods.map((g) => (p.own.includes(g.id) ? 1 : 0)), 6, 1)), ...chunks(mark + 'c', packed(goods.map((g) => cuts[g.id] || 0), 3, 2)));
    for (let i = 0; i * PER < counts.length; i++) { const some = counts.slice(i * PER, (i + 1) * PER).map((k) => p.more[k] || 0); if (some.some(Boolean)) words.push(mark + i + some.map(four).join('').replace(/0+$/, '')); }
    const on = [...(coat ? [paint > GOODS_271 ? paint : 0, p.look > 17 ? p.look : 0] : []), ...worn.map((k) => place(p[k]))];
    if (on.some((v) => v > only)) words.push(mark + 'w' + [Math.round(p.when || 0), ...on].map((v) => v.toString(36)).join('.'));
    return words;
  };
  const unfresh = (s, words, p, { mark, goods, counts, worn, coat, only }) => {
    let latest = -1;
    for (const w of words) {
      const kind = w[mark.length], body = w.slice(mark.length + 1), skip = value(body[0] || '0') * CHUNK;
      if (kind === 'o') goods.forEach((g, i) => { const at = Math.floor(i / 6) - skip; if (at >= 0 && at < CHUNK && value(body[at + 1] || '0') & (1 << (i % 6))) s.own.push(g.id); });
      else if (kind === 'c') goods.forEach((g, i) => { const at = Math.floor(i / 3) - skip, v = at >= 0 && at < CHUNK ? (value(body[at + 1] || '0') >> ((i % 3) * 2)) & 3 : 0; if (v) s.cuts[g.id] = Math.max(s.cuts[g.id] || 0, v); });
      else if (/\d/.test(kind)) for (let i = 0; i < PER; i++) { const k = counts[+kind * PER + i]; if (k) s.more[k] = Math.max(s.more[k], count(unfour((body.slice(i * 4, i * 4 + 4) + '0000').slice(0, 4)))); }
      else if (kind === 'w' && p.own === undefined) {
        const [when, ...on] = body.split('.').map((v) => parseInt(v, 36)), { 0: paint, 1: look } = coat ? on.splice(0, 2) : [];
        /* Paint and jacket only as long as nothing else was chosen since, on any phone. The rest an old app cannot change. */
        if (when === s.when) { if (paint && CS.GOODS[paint - 1]) p.paint = CS.GOODS[paint - 1].id; if (look) p.look = look; }
        if (when > latest && (!only || when === s.when)) { latest = when; worn.forEach((k, i) => { p[k] = (CS.GOODS[on[i] - 1] || {}).id || ''; }); }
      }
    }
  };
  /* A day that has not come yet is a phone with a wrong clock: its coins count, its missions do not. */
  const tidyDay = (q) => {
    if (!q || typeof q !== 'object') return NO_DAY();
    const p = Array.isArray(q.p) ? q.p : [], s = { d: count(q.d), p: [0, 1, 2].map((i) => count(p[i])), base: Math.min(count(q.base), 1e6) };
    return s.d > CS.today() + 1 ? { ...NO_DAY(), base: CS.dailyCoins(s) } : s;
  };
  /* The reward road travels with the words of 3.2: $2r is the road itself, $2f what you own from it, so that it costs nothing. */
  const way = ({ road: q, free = [] }) => [...(q && (q.m || q.c) ? ['$2r' + [q.m, q.s, q.t, q.x, q.c].map((v) => v.toString(36)).join('.')] : []), ...chunks('$2f', packed(CS.GOODS.map((g) => (free.includes(g.id) ? 1 : 0)), 6, 1))];
  const unway = (s, words) => {
    for (const w of words) {
      const body = w.slice(3), skip = value(body[0] || '0') * CHUNK;
      if (w[2] === 'r') { const { 0: m, 1: t0, 2: t, 3: x, 4: c } = body.split('.').map((v) => parseInt(v, 36)); s.road = meetRoads(s.road, tidyRoad({ m, s: t0, t, x, c })); }
      else if (w[2] === 'f') CS.GOODS.forEach((g, i) => { const at = Math.floor(i / 6) - skip; if (at >= 0 && at < CHUNK && value(body[at + 1] || '0') & (1 << (i % 6))) s.free.push(g.id); });
    }
  };
  const WEAR = CS.SLOTS.map((s) => s.id);
  CS.packSave = (p) => {
    const words = [], bits = [];
    CS.GOODS.slice(0, OLD_GOODS).forEach((g, i) => { if (p.own.includes(g.id)) bits[Math.floor(i / 6)] = (bits[Math.floor(i / 6)] || 0) | (1 << (i % 6)); });
    if (bits.length) words.push('~o' + Array.from(bits, (b) => digit(b || 0)).join(''));
    for (let i = 0; i * PER < CS.MORE.length; i++) { const some = CS.MORE.slice(i * PER, (i + 1) * PER).map((k) => p.more[k] || 0); if (some.some(Boolean)) words.push('~' + i + some.map(four).join('').replace(/0+$/, '')); }
    words.push('~w' + WEAR.map((s) => digit(CS.WEAPON_IDS.indexOf(p.loadout[s]))).join('') + digit(p.look) + digit(CS.GOODS.slice(0, GOODS_27).findIndex((g) => g.id === p.paint) + 1) + Math.round(p.when || 0).toString(36));
    const { own, more, paint, parts, daily, given, present, cuts, gift, road, free, ...old } = p;
    for (const k of CS.WORN) delete old[k];
    return { ...old, look: p.look % FREE_LOOKS, got: [...words, ...later(p), ...newest(p), ...last(p), ...MARKS.flatMap((m) => fresh(p, m)), ...way(p), ...p.got] };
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
      more: Object.fromEntries(CS.COUNTED.map((k) => [k, count(more[k])])),
      own: Array.isArray(p.own) ? p.own.filter((id) => { const g = CS.good(id); return g && !g.owner && !g.wars && !g.pages && !g.days; }) : [],
      /* From an admin. Kept here for when there is no internet; the account itself does not store them. */
      given: Array.isArray(p.given) ? [...CS.GIFTS, ...CS.CROWN].filter((id) => p.given.includes(id)) : [], present: count(p.present),
      parts: Object.fromEntries(CS.TUNED.map((id) => [id, tidyParts(id, (p.parts || {})[id])]).filter(([, on]) => Object.keys(on).length)),
      daily: tidyDay(p.daily),
      cuts: p.cuts && typeof p.cuts === 'object' ? { ...p.cuts } : {}, gift: tidyGift(p.gift),
      road: tidyRoad(p.road), free: Array.isArray(p.free) ? p.free.filter((id) => CS.good(id)) : [],
      got: [...new Set(words.filter((g) => !/^[~+=*]/.test(g) && !MARKS.some((m) => g.startsWith(m.mark))))].slice(0, 100),
      look: 0, paint: '',
      loadout: {},
      when: Number.isFinite(p.when) ? p.when : 0,
    };
    unpack(s, words.filter((g) => g[0] === '~' && g.length > 2), p);
    unlater(s, words.filter((g) => g[0] === '+' && g.length > 2));
    unnewest(s, words.filter((g) => g[0] === '=' && g.length > 2));
    unlast(s, words.filter((g) => g[0] === '*' && g.length > 2), p);
    for (const m of MARKS) unfresh(s, words.filter((g) => g.startsWith(m.mark) && g.length > m.mark.length + 1), p, m);
    unway(s, words.filter((g) => /^\$2[rf]/.test(g)));
    /* Nobody starts from the beginning again: not after a day without playing, and not after an old version of the app. */
    s.more.gifts = s.gift.n = Math.max(s.more.gifts, s.gift.n);
    s.free = CS.GOODS.filter((g) => s.free.includes(g.id)).map((g) => g.id);
    s.own = CS.GOODS.filter((g) => s.own.includes(g.id) || s.free.includes(g.id)).map((g) => g.id);
    s.road.s = Math.min(s.road.s, CS.starsOf(s));
    s.cuts = tidyCuts(s.cuts, s.own);
    for (const id of CS.EARNED) for (const m of CS.progressOf(id, s)) if (m.done && !s.got.includes(m.tag)) s.got.push(m.tag);
    if (Number.isInteger(+p.look) && CS.looksOf(CS.owned(s)).includes(+p.look)) s.look = +p.look;
    if (typeof p.paint === 'string' && CS.owned(s).includes(p.paint) && CS.good(p.paint).kind === 'paint') s.paint = p.paint;
    for (const k of CS.WORN) s[k] = typeof p[k] === 'string' && CS.owned(s).includes(p[k]) && CS.good(p[k]).kind === k ? p[k] : '';
    const open = CS.openGuns(s), mine = p.loadout || {};
    for (const { id, picks } of CS.SLOTS) { const w = mine[id]; s.loadout[id] = picks.includes(w) && (!CS.locked(w) || open.includes(w)) ? w : picks[0]; }
    return s;
  };
  /* The same account may have been played on two phones: keep the best of both, and the newest choices.
     a is this phone and b the account, which also wins when neither was changed since. */
  CS.mergeSaves = (a, b) => {
    a = CS.tidySave(a); b = CS.tidySave({ ...b, given: a.given, present: a.present });
    const top = b.best.score > a.best.score ? b.best : a.best, last = b.when >= a.when ? b : a, most = (k) => Object.fromEntries(Object.keys(a[k]).map((q) => [q, Math.max(a[k][q], b[k][q])]));
    /* On the road counts who came furthest this month, whatever each phone knew about the time before. */
    const met = { total: most('total'), more: most('more') }, all = CS.starsOf(met), from = (q) => ({ ...q.road, s: Math.max(0, all - CS.roadStars(q, q.road)) });
    return CS.tidySave({ road: meetRoads(from(a), from(b)), free: [...a.free, ...b.free], given: a.given, present: a.present, best: { wave: Math.max(a.best.wave, b.best.wave), score: top.score, at: top.at }, ...met, tally: most('tally'), parts: Object.fromEntries(CS.TUNED.map((id) => [id, Object.fromEntries(CS.PARTS.map((q) => [q.id, Math.max((a.parts[id] || {})[q.id] || 0, (b.parts[id] || {})[q.id] || 0)]))])), daily: meetDays(a.daily, b.daily), gift: meetGifts(a.gift, b.gift), cuts: Object.fromEntries(CS.GOODS.map(({ id }) => [id, Math.max(a.cuts[id] || 0, b.cuts[id] || 0)])), own: [...a.own, ...b.own], got: [...new Set([...a.got, ...b.got])], look: last.look, paint: last.paint, ...Object.fromEntries(CS.WORN.map((k) => [k, last[k]])), loadout: last.loadout, when: last.when });
  };
  CS.count = count;
})(typeof window === 'undefined' ? globalThis : window);
