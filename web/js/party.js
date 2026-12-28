/* Camera Shooter - Gun game and Infection on the screen: the line at the top, and how it ended.
   It adds to the app in main.js. The rules of both are in teams.js.                             */
(function () {
  const CS = window.CS;

  (CS.ADDONS = CS.ADDONS || []).push({
    partyLine() {
      const { game } = this, s = game.mySeat;
      if (!s) return '';
      if (CS.TEAM.late(game.kind)) return this.lateLine();
      if (game.ladder) return `Gun ${game.levelOf(s) + 1} of ${game.goal}: ${CS.WEAPONS[game.armOf(s)].name}`;
      if (game.phase !== 'fight') return 'Somebody is about to turn';
      return s.side ? 'You are a zombie. Catch the others' : 'Do not get caught';
    },
    partyOver(r, aim, paid) {
      if (CS.TEAM.late(this.game.kind)) { this.lateOver(r, aim, paid); return; }
      const { game, me, run, menu } = this, mine = game.mySeat || { n: -1, kills: 0, downs: 0 }, seat = (q) => ({ name: q.name, kills: q.kills, me: q === mine }), won = r.winner && r.winner.name;
      const facts = [...(game.ladder ? [['Takedowns', mine.kills]] : [['Caught', mine.side ? mine.kills : 0]]), ['Went down', run.downs || mine.downs], ...(game.ladder ? [['Aim', aim]] : []), ['Coins', '+' + paid.toLocaleString('en')]];
      if (game.ladder) {
        const list = game.seats.map(seat).sort((a, b) => b.kills - a.kills).map((q) => ({ ...q, kills: Math.min(game.goal, q.kills + 1) }));
        menu.result({ head: r.won ? 'You win' : r.draw ? 'A draw' : won ? `${won} wins` : 'Time is up', line: `Gun game: you got to gun ${Math.min(game.goal, mine.kills + 1)} of ${game.goal}.`, facts, lists: [{ name: 'Who got how far', kind: 'all', list }] });
        return;
      }
      const left = game.seats.filter((q) => !q.side), zombies = game.seats.filter((q) => q.side), me1 = mine.n === game.first, last = r.winner && r.winner === mine;
      const head = !left.length ? (last ? 'You were the last one' : me1 ? 'You caught everybody' : `${won || 'Nobody'} was the last one`) : !mine.side ? 'Never caught' : 'They got away';
      menu.result({ head, line: left.length ? `Infection: ${left.length} of ${game.seats.length} people are still there.` : 'Infection: in the end there were only zombies.', facts, lists: [...(left.length ? [{ name: 'People', kind: 'blue', list: left.map(seat) }] : []), { name: 'Zombies, and who they caught', kind: 'green', list: zombies.map(seat).sort((a, b) => b.kills - a.kills) }] });
    },
  });
})();
