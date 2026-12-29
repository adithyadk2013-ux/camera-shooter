/* Camera Shooter - Your own rules: everybody for themselves, and you decide what the match is like.
   Whoever opens it picks the gravity, the weapon, the speed, the lives and how big everybody is. The choice travels as one number,
   and every phone turns it back into the same rules. One more kind for teams.js. No drawing and no page in here.                     */
(function (root) {
  const CS = root.CS, { clamp } = CS, T = CS.TEAM;
  /* Every row: the word you see, and what it does. Their order travels between phones, so only add at the end (at most 32 in a row).
     force and soft: how hard the gun hits, easy: how much more room bots leave you, foe: what a hit of a bot costs. */
  CS.OWN = [
    { id: 'pull', name: 'Gravity', usual: 2, list: [['Moon', { pull: 0.3 }], ['Light', { pull: 0.6 }], ['Normal', {}], ['Heavy', { pull: 1.8 }]] },
    { id: 'gun', name: 'Weapon', usual: 0, list: [['Everybody picks', {}], ['Rifle', { gun: 'rifle' }], ['Shotgun', { gun: 'shotgun' }], ['Sniper', { gun: 'sniper', easy: 1.8, foe: 30 }], ['Uzi', { gun: 'uzi' }], ['Revolver', { gun: 'revolver' }], ['Minigun', { gun: 'minigun' }], ['Ray gun', { gun: 'raygun' }], ['Bow', { gun: 'bow', easy: 1.5, foe: 18 }], ['Rockets', { gun: 'rocket', soft: 0.17, easy: 2.4, foe: 40, burst: 3 }], ['Light blade', { gun: 'saber' }], ['Baseball bat', { gun: 'bat' }], ['A new one every 8 seconds', { every: 8, guns: ['rifle', 'shotgun', 'revolver', 'uzi', 'crossbow', 'lmg', 'raygun', 'arx', 'burst', 'double', 'minigun', 'rail', 'twin', 'katana', 'bat', 'sniper'] }]] },
    { id: 'quick', name: 'Speed', usual: 1, list: [['Slow', { quick: 0.7 }], ['Normal', {}], ['Fast', { quick: 1.4 }], ['Crazy', { quick: 1.9 }]] },
    { id: 'lives', name: 'Lives', usual: 0, list: [['No end', {}], ['1', { lives: 1 }], ['3', { lives: 3 }], ['5', { lives: 5 }], ['10', { lives: 10 }]] },
    { id: 'size', name: 'Size', usual: 1, list: [['Tiny', { size: 0.5 }], ['Normal', {}], ['Huge', { size: 1.45 }]] },
  ];
  /* Your choices (one number for each row) as one number, and back. Whatever arrives from others is cut down to what there is. */
  CS.ownUsual = () => CS.OWN.map((r) => r.usual);
  CS.ownPicks = (picks) => CS.OWN.map((r, i) => (Array.isArray(picks) && Number.isInteger(picks[i]) && r.list[picks[i]] ? picks[i] : r.usual));
  CS.ownCode = (picks) => CS.ownPicks(picks).reduceRight((n, k) => n * 32 + k, 0);
  CS.ownRead = (code) => { let n = clamp(Math.round(+code) || 0, 0, 32 ** CS.OWN.length - 1); return CS.OWN.map((r) => { const k = n % 32; n = Math.floor(n / 32); return clamp(k, 0, r.list.length - 1); }); };
  CS.ownRule = (code) => Object.assign({ id: 'own', name: T.names.own, line: '' }, ...CS.ownRead(code).map((k, i) => CS.OWN[i].list[k][1]));
  /* What is different from the usual, in a few words. */
  CS.ownWords = (code) => {
    const [pull, gun, quick, lives, size] = CS.ownRead(code), w = (i, k) => CS.OWN[i].list[k][0].toLowerCase(), out = [];
    if (gun) out.push(CS.OWN[1].list[gun][1].every ? 'a new weapon every 8 seconds' : w(1, gun));
    if (pull !== CS.OWN[0].usual) out.push(pull === 0 ? 'gravity like on the moon' : w(0, pull) + ' gravity');
    if (quick !== CS.OWN[2].usual) out.push(w(2, quick) + ' speed');
    if (size !== CS.OWN[4].usual) out.push(w(4, size) + ' players');
    out.push(lives ? (CS.OWN[3].list[lives][1].lives === 1 ? 'one life' : CS.OWN[3].list[lives][1].lives + ' lives') : 'as many lives as you want');
    return out;
  };

  Object.assign(CS.Game.prototype, {
    setOwn(code) {
      const rule = CS.ownRule(code), { pull = 1 } = rule;
      this.own = CS.ownCode(CS.ownRead(code));
      this.mixed = rule;
      this.mixAt = 0; this.drawAt = -1;
      this.pull = pull < 1 ? Math.min(this.pull, pull) : this.pull * pull;
      this.soft = rule.soft || rule.force || 1;
      this.lives = rule.lives || 0;
      this.lull = 0;
      if (rule.burst) this.on((type, d) => { if (type === 'foeshot' && d.foe && this.seats[d.foe.seat] && this.seats[d.foe.seat].who === 'bot') this.blast(d.to[0], d.to[1], d.to[2], 2.4, 0, null); });
    },
    stepOwn() {
      const { every } = this.mixed;
      if (!every) return;
      const k = Math.floor((T.time.own - this.timeLeft) / every);
      if (k <= this.drawAt) return;
      this.drawAt = k; this.arm(); this.emit('lucky', { weapon: this.mixGun() });
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
