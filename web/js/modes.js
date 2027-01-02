/* Camera Shooter - the game modes, all in one place, each with its picture (modes/<id>.jpg).
   A new mode is one more line in CS.MODES and one more picture; the first screen stays as it is.
   go(app, menu) either starts it or opens the screen where you choose the rest. It adds to the menu in menu.js. */
(function () {
  const CS = window.CS, $ = (id) => document.getElementById(id);
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const battle = (kind) => (app, menu) => { app.set.team = kind; app.save(); menu.open('teams'); };

  CS.MODES = [
    { id: 'waves', name: 'Waves', line: 'Zombies, drones and a boss every fifth wave.', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together() : app.play()) },
    { id: 'rush', name: 'Boss rush', line: 'Six bosses, one after the other. How fast are you?', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('rush') : app.play('rush')) },
    { id: 'base', name: 'Build your base', line: 'Walls and guns around your core. How long does it hold?', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('base') : app.play('base')) },
    { id: 'tower', name: 'Endless tower', line: 'Every floor is harder. A boss waits on every tenth. How high can you get?', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('tower') : app.play('tower')) },
    { id: 'heist', name: 'Treasure robbery', line: 'Drill the safe open, grab the gold, and be at the van in time.', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('heist') : app.play('heist')) },
    { id: 'diner', name: 'Zombie restaurant', line: 'Hungry zombies come in. Throw them the right food before they get angry.', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('diner') : app.play('diner')) },
    { id: 'bus', name: 'Save the bus', line: 'Bring a bus full of people through the zombies.', go: (app, menu) => (app.net.ready && menu.trail.includes('friends') ? app.together('bus') : app.play('bus')) },
    { id: 'ghost', name: 'Race your ghost', line: 'A see-through copy of you from your best game. Can you beat it?', go: (app) => app.raceGo() },
    { id: 'quick', name: 'Quick match', line: 'One tap, and you play with whoever is online.', go: (app) => app.quick() },
    { id: 'fight', name: CS.TEAM.names.fight, line: 'Blue against red. Every takedown is a point.', go: battle('fight') },
    { id: 'flag', name: CS.TEAM.names.flag, line: 'Take their flag and bring it home.', go: battle('flag') },
    { id: 'guns', name: CS.TEAM.names.guns, line: 'A new gun after every takedown.', go: battle('guns') },
    { id: 'infect', name: CS.TEAM.names.infect, line: 'Whoever gets caught becomes a zombie.', go: battle('infect') },
    { id: 'last', name: CS.TEAM.names.last, line: 'One life each, and the safe zone gets smaller.', go: battle('last') },
    { id: 'hide', name: CS.TEAM.names.hide, line: 'Look like a crate, and do not move.', go: battle('hide') },
    { id: 'lava', name: CS.TEAM.names.lava, line: 'The ground turns to lava. Climb, and knock the others down.', go: battle('lava') },
    { id: 'mix', name: CS.TEAM.names.mix, line: 'New rules every round: tiny players, low gravity, only blades.', go: battle('mix') },
    { id: 'giant', name: CS.TEAM.names.giant, line: 'One of you is huge. The others have to beat the giant.', go: battle('giant') },
    { id: 'paint', name: CS.TEAM.names.paint, line: 'Two teams paint the floor. The most colour wins.', go: battle('paint') },
    { id: 'snow', name: CS.TEAM.names.snow, line: 'No guns, only snow. One hit, and you are a snowman.', go: battle('snow') },
    { id: 'bomb', name: CS.TEAM.names.bomb, line: 'It ticks! Touch somebody to pass it on.', go: battle('bomb') },
    { id: 'king', name: CS.TEAM.names.king, line: 'One king in each team, with a crown and no gun.', go: battle('king') },
    { id: 'own', name: CS.TEAM.names.own, line: 'You pick the gravity, the weapon, the speed and the lives.', go: battle('own') },
    { id: 'duel', name: 'Duel', line: 'One against one, five rounds.', go: (app, menu) => menu.open('duel') },
    { id: 'cup', name: 'Tournament', line: 'One map, one prize. The best score wins.', online: true, go: (app, menu) => menu.goBoard('cups') },
    { id: 'range', name: 'Practice', line: 'Try every gun on targets.', go: (app) => app.practise() },
  ];

  (CS.MENU_ADDONS = CS.MENU_ADDONS || []).push({
    modeStart() {
      const { app } = this;
      for (const m of CS.MODES) {
        if (m.online && !app.account.on) continue;
        const b = make('button', {}, make('img', { src: `modes/${m.id}.jpg`, alt: '', loading: 'lazy' }), make('b', { textContent: m.name }), make('span', { textContent: m.line }));
        b.dataset.mode = m.id;
        b.addEventListener('click', () => { app.sound.wake(); this.tap(); m.go(app, this); });
        $('modelist').append(b);
      }
    },
  });
})();
