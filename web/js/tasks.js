/* Camera Shooter - Endless tower, Treasure robbery, Save the bus and the Zombie restaurant on the screen: what you are told, the bar at the top
   left, the arrows, and how it ended. It adds to the app in main.js and to the screen in hud.js.
   The rules are in quest.js, tower.js, heist.js, bus.js and diner.js, the drawing is in scenes.js. */
(function () {
  const CS = window.CS, { clamp } = CS, $ = (id) => document.getElementById(id);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /* What happens: [big words, small words, a tip instead, sound, buzz]. `mine` ones only for you. */
  const NEWS = {
    /* The tower. */
    lift: { tip: 'Clear! Step into the lift', long: 3, sound: 'clear' },
    out: { tip: 'The lift lets you out', long: 1.4 },
    pulled: { tip: 'The lift took you along', long: 2.2 },
    /* The robbery. */
    drill: { big: 'Drilling', small: 'Keep them away until it is through', sound: 'rack' },
    jam: { big: 'The drill is stuck', small: 'Go and fix it', sound: 'siren', buzz: [60, 40, 60] },
    fixed: { tip: 'It runs again', long: 1.6, sound: 'take' },
    open: { big: 'The safe is open', small: 'Grab the gold and bring it to the van', sound: 'award', buzz: 60 },
    bag: { sound: 'coin', buzz: 18 },
    gem: { big: 'The diamond!', small: 'Something woke up. Run to the van', sound: 'award', buzz: [40, 40, 80] },
    awake: { big: 'The diamond is out', small: 'Something woke up', sound: 'siren' },
    hurry: { big: 'Hurry', small: 'Be at the van when it leaves', sound: 'siren', buzz: [80, 40, 80] },
    spilled: { tip: 'Gold is on the ground. Pick it up', long: 2.4 },
    /* The bus. */
    stop: { big: 'Bus stop', small: 'People get on when no zombie is near', sound: 'wave' },
    onward: { tip: 'The bus drives on', long: 1.8, sound: 'take' },
    boarded: { sound: 'take', vol: 0.4 },
    scare: { tip: 'They are scared. Clear the bus stop', long: 2.4, sound: 'beep' },
    wreck: { big: 'The road is blocked', small: 'Shoot the wreck to pieces', sound: 'siren' },
    smashed: { tip: 'The road is free', long: 2, sound: 'clear' },
    fix: { big: 'The engine is broken', small: 'Stand at the front and fix it', sound: 'siren' },
    gate: { big: 'The gate is shut', small: 'Beat the boss to open it', sound: 'wave' },
    weak: { big: 'The bus is falling apart', small: 'Get them off it', sound: 'siren', buzz: [60, 40, 60] },
    waits: { tip: 'The bus only drives when you are near', long: 3 },
    /* The restaurant. */
    took: { sound: 'take', vol: 0.5, buzz: 12 },
    giant: { big: 'Giggles the Clown', small: 'He is so hungry. Feed him until he is full', sound: 'wave', buzz: [60, 40, 60] },
    mad: { tip: 'Somebody lost their patience. Food still helps!', long: 2.2, buzz: [40, 30, 40] },
    calmed: { tip: 'Calm again. You have your star back', long: 1.8, sound: 'award' },
    yuck: { tip: 'They wanted something else', long: 1.3 },
    full: { big: 'He is full!', small: '', sound: 'award', buzz: [40, 40, 80] },
  };

  const q0 = (game) => game.quest && game.quest.id;

  (CS.ADDONS = CS.ADDONS || []).push({
    questHints() {
      const { game } = this, q = game.quest;
      const [big, small] = { tower: ['Endless tower', 'How high can you get?'], heist: ['Treasure robbery', 'The safe is where the arrow points'], bus: ['Save the bus', 'Keep the zombies off it'], diner: ['Zombie restaurant', 'Your guests are hungry'] }[q.id];
      this.hud.banner(big, small, 3);
      if ((this.set.more[{ tower: 'floors', heist: 'heists', bus: 'buses', diner: 'diners' }[q.id]] || 0) > 1) return;
      const say = { tower: 'Beat everybody on a floor, then step into the lift. Every second floor you choose an upgrade.', heist: 'Start the drill, guard it, then carry the gold to the van. Two bags at a time.', bus: 'They want the bus, not you. Jump on its bonnet and then on its roof to ride along.', diner: 'Walk to the food at the counter and it lands on your tray. Look at the bubbles, then throw everybody what they want.' }[q.id];
      $('hint').textContent = say;
      clearTimeout(this.hintT);
      this.hintT = setTimeout(() => { if (this.game === game) $('hint').textContent = ''; }, 9000);
    },
    on_quest(d) {
      const { game, hud, sound } = this, n = NEWS[d.what];
      if (this.idle || !this.me) return;
      if (n) {
        if (n.big) hud.banner(n.big, n.small || '', 2.4);
        if (n.tip) hud.tip(n.tip, n.long || 2);
        if (n.sound) sound.play(n.sound, { vol: n.vol || 0.6, gap: 0.2, ...(n.sound === 'siren' || n.sound === 'beep' ? { vary: 0 } : {}) });
        if (n.buzz) this.buzz(n.buzz);
      }
      if (d.what === 'stashed') { this.me.score += d.n * 100; this.tally('bags', d.n); this.missions(); hud.tip(`${count(d.n, 'bag', 'bags')} in the van`, 1.8); sound.play('coin', { vol: 1 }); this.buzz(40); }
      if (d.what === 'gold') sound.play('coin', { vol: 0.5, gap: 0.2 });
      if (d.what === 'life') hud.tip(d.n ? `${count(d.n, 'life', 'lives')} left` : 'No lives left. Stay on your feet', 2.4);
      if (q0(game) === 'diner') this.served(d);
      if (d.what === 'hit' && (this.busTold || -99) < game.time - 6) { this.busTold = game.time; hud.tip('They are at the bus!', 2); this.buzz([30, 30, 30]); }
    },
    /* The restaurant: what you earned, how many stars there are, and what is new on the menu. */
    served(d) {
      const { game, me, hud, sound } = this, q = game.quest, { dishes, rounds } = CS.DINER;
      if (d.what === 'tip' && d.ok) { me.score += d.n; hud.score(d.at, d.n, d.mad ? 'Calmed' : d.done ? 'Yummy' : ''); if (d.done) this.tally('fed'); this.buzz(20); if (q.chain === 5 || q.chain === 10 || q.chain % 20 === 0 && q.chain) hud.tip(`${q.chain} in a row!`, 1.6); }
      if (d.what === 'between' && game.time > 3) { const now = rounds[d.round - 1], old = d.round > 1 ? rounds[d.round - 2].dishes : 0; hud.banner(d.round > 1 ? `Round ${d.round}` : 'Zombie restaurant', now.boss ? 'The last guest is a very big one' : d.round === 1 ? 'Your guests are hungry' : now.dishes > old ? `New on the menu: ${dishes[now.dishes - 1].name}` : 'More guests, less patience', 2.6); if (d.round > 1) { sound.play('clear', { vol: 0.8 }); this.missions(); this.save(); } }
      if (d.what === 'opened') hud.tip('The door is open', 1.6);
      if (d.what === 'star') { hud.banner('A star is gone', d.n === 1 ? 'Only one left!' : d.n ? `${d.n} left` : '', 1.5); sound.play('siren', { vol: 0.4, vary: 0 }); this.buzz([60, 40, 60]); }
      if (d.what === 'soon') sound.play('beep', { vol: 0.35, vary: 0, gap: 0.6 });
      if (d.what === 'tooth' && d.mine && (this.toothTold || -99) < game.time - 4) { this.toothTold = game.time; hud.tip('Only food helps against this hunger', 2); }
    },
    questWave(wave, boss) {
      const { game } = this, T = CS.TOWER, twist = T.twists[T.twist(wave)];
      this.hud.banner('Floor ' + wave, boss ? CS.BOSSES[game.lair].line : twist ? twist.name + '. ' + twist.line : (wave - 1) % 10 === 0 && wave > 1 ? T.zone(wave).name : '', twist || boss ? 2.4 : 1.5);
      this.sound.play('wave', { vol: 0.9 });
      this.me.waveHurt = 0;
      this.tally('towerbest', wave);
      if (wave >= 10) this.award('Top Floor');
      if (wave >= 25) this.award('Skyscraper');
      this.missions();
    },
    questClear(wave, clean) {
      this.tally('floors');
      this.me.score += wave * 20;
      if (clean) { this.me.score += 100; if (wave >= 3) this.award('Not a Scratch'); }
      this.missions(); this.save();
      this.bigShow(9);
      if (wave % 2 === 0) this.offerPerks(900);
    },
    questDown() {
      const { game } = this, q = game.quest;
      $('hint').textContent = '';
      if (q.id !== 'tower' || game.players.some((p) => !p.me && p.alive)) this.hud.banner('Down', '', q.id === 'tower' ? 3 : 1.6);
    },
    questBack(watch) {
      const { game, me, input } = this, q = game.quest;
      if (game.phase === 'over') return '';
      if (q.id === 'tower') return 'You are back on the next floor' + (watch && watch.many ? `. ${input.isTouch ? 'Tap' : input.isPad ? 'Shoot' : 'Click'} to see another friend` : '');
      if (q.outs.includes(me.id)) return 'No lives left. Your friends finish it';
      return 'Back in ' + Math.max(1, Math.ceil(me.backIn || 0));
    },
    on_questover(r) {
      const q = this.game.quest, { more } = this.set, old = more.heistbest || 0;
      this.hud.tips = [];
      if (q.id === 'heist') {
        if (r.gold) this.tally('heistbest', r.gold);
        if (r.won) { this.tally('heists'); this.award('Clean Getaway'); }
        if (r.gem && r.won) this.award('Diamond Hands');
        r.fresh = r.gold > old;
        this.hud.banner(r.won ? 'Away!' : 'It went wrong', r.won ? `${count(r.gold, 'bag', 'bags')} of gold` : '', 2.4);
        if (r.won) this.sound.play('engine', { vol: 0.8 });
      }
      if (q.id === 'bus') {
        if (r.won) { this.tally('buses'); this.tally('people', r.people); this.me.score += r.people * 150; if (r.all) this.award('Everybody Home'); }
        this.hud.banner(r.won ? 'Home!' : 'The bus broke down', r.won ? `${count(r.people, 'person', 'people')} saved` : '', 2.4);
      }
      if (q.id === 'diner') {
        r.fresh = r.fed > (more.dinerbest || 0) && r.fed > 0;
        if (r.fed) this.tally('dinerbest', r.fed);
        if (r.won) { this.tally('diners'); this.me.score += r.stars * 200; if (r.stars === CS.DINER.stars) this.award('Five Stars'); }
        this.hud.banner(r.won ? 'Closing time!' : 'The diner is closed', r.won ? `${count(r.stars, 'star', 'stars')}, and everybody is full` : 'They were too hungry', 2.4);
      }
      this.missions();
      if (r.won) this.bigShow(14);
      this.finish({ ...r, won: Boolean(r.won) });
    },
    /* The page at the end. */
    questOver(r, paid) {
      const { game, me, set } = this, q = game.quest, coins = ['Coins', '+' + paid.toLocaleString('en')], kills = ['Kills', me.kills], score = ['Score', me.score.toLocaleString('en')];
      if (q.id === 'tower') {
        const n = r.floor || 1, top = set.more.towerbest || 0, best = n > (this.run.tower || 0);
        this.menu.result({ head: best && n > 1 ? 'New best floor' : `Floor ${n} got you`, line: best && n > 1 ? `You got up to floor ${n}.` : `Your best is floor ${top}.`, facts: [['Floor', n], score, kills, coins], canShare: false });
      }
      if (q.id === 'heist') this.menu.result({
        head: r.won ? (r.fresh ? 'Your best robbery' : 'You got away') : r.gold ? 'You missed the van' : 'They caught you',
        line: r.won ? (r.gem ? `The diamond${r.gold > CS.HEIST.gem ? ` and ${count(r.gold - CS.HEIST.gem, 'bag', 'bags')} of gold` : ''}. It counts as ${CS.HEIST.gem} bags.` : `${count(r.gold, 'bag', 'bags')} of gold.`) + (r.all ? ' You left nothing behind.' : '') : r.lost ? `${count(r.lost, 'bag', 'bags')} of gold fell out on the way.` : 'Bring the gold to the van before you run out of lives.',
        facts: [['Gold', r.gold], ['Your best', set.more.heistbest || 0], kills, coins], canShare: false,
      });
      if (q.id === 'bus') this.menu.result({
        head: r.won ? (r.all ? 'Everybody is home' : 'The bus is home') : 'The bus broke down',
        line: r.won ? `You saved ${r.people} of ${CS.BUS.all} people.` : `You brought it ${Math.round((r.at || 0) * 100)}% of the way.`,
        facts: [['People saved', r.won ? r.people : 0], score, kills, coins], canShare: false,
      });
      if (q.id === 'diner') this.menu.result({
        head: r.won ? (r.stars === CS.DINER.stars ? 'Five stars!' : 'Everybody is full') : 'The diner closed early',
        line: r.won ? `Your team fed ${count(r.fed, 'guest', 'guests')}, and the giant one too.` : `Your team fed ${count(r.fed, 'guest', 'guests')} and got to round ${r.round} of ${CS.DINER.rounds.length}.`,
        facts: [['Stars', r.stars], ['Guests fed', r.fed], score, coins], canShare: false,
      });
    },
  });

  /* ================= on the screen ================= */

  Object.assign(CS.Hud.prototype, {
    /* The ordinary page elements. */
    questPanel(s) {
      const q = s.game.quest, b = q && q.bar();
      this.flag('hud', 'job', Boolean(b));
      this.hide('jobbar', !b);
      if (!b) return;
      this.bar('jobfill', b.share);
      this.flag('jobbar', 'weak', Boolean(b.hot));
      this.text('jobnum', String(b.n));
      this.text('jobword', b.word);
    },
    /* Where to go, and what your hands are doing. */
    questMarks(s, cx, cy, u) {
      const { me, game, view } = s, q = game.quest, low = this.w > this.h ? 100 : 170;
      if (game.phase === 'over') return;
      if (q.wreck && !q.wreck.gone && q.stage === 'wreck') { const at = view.place(q.wreck.x, 2.5, q.wreck.z); if (at) this.health(at.x, Math.max(at.y, (low + 20) * u), 90 * u, q.wreck.hp / q.wreck.full, 1, true, '#ff8a5c'); }
      if (!me.alive) return;
      for (const m of q.watch().marks) this.treasure(s, m, cx, cy, u, m.text, m.color, '#fff3d6', low);
      const w = q.work();
      if (!w) return;
      const y = cy + 58 * u;
      this.write(w.text, cx, y, 15 * u, 700, w.share === null ? '#ffe9a8' : '#fff');
      if (w.share !== null) this.health(cx, y + 9 * u, 130 * u, clamp(w.share, 0, 1), 1, true, '#ffc83c');
    },
  });
})();
