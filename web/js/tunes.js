/* Camera Shooter - the tune of every holiday, played in the menu instead of the usual one.
   Five are very old and belong to everybody: Auld Lang Syne, For Elise (Beethoven), Spring (Vivaldi),
   Jingle Bells (Pierpont), and In the Hall of the Mountain King (Grieg). Those for Holi and Diwali are new.
   A melody is written as words: a note, a colon, and how many beats it lasts. "-" is a rest.               */
(function () {
  const CS = window.CS, { songs } = CS.Music, STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const tone = (w) => 12 * (Number(w[w.length - 1]) + 1) + STEP[w[0]] + (w[1] === '#' ? 1 : w[1] === 'b' && w.length > 2 ? -1 : 0);
  /* [when, note, how long], and all.end: when it is over. */
  function read(text, from = 0) {
    const all = []; let k = from;
    for (const w of text.replace(/\|/g, ' ').trim().split(/\s+/)) { const [name, len] = w.split(':'), n = Number(len || 1); if (name !== '-') all.push([k, tone(name), n]); k += n; }
    all.end = k; return all;
  }
  const chord = (text) => text.split(' ').map(tone);
  CS.tuneOf = read;

  /* Bells, choir and drums: the whole street sings along. */
  const YEAR = read(`f4:1.5 f4:.5 f4 a4 | g4:1.5 f4:.5 g4 a4 | f4:1.5 f4:.5 a4 c5 | d5:3 d5 | c5:1.5 a4:.5 a4 f4 | g4:1.5 f4:.5 g4 a4 | f4:1.5 d4:.5 d4 c4 | f4:3 d5 |
    c5:1.5 a4:.5 a4 f4 | g4:1.5 f4:.5 g4 d5 | c5:1.5 a4:.5 a4 c5 | d5:3 d5 | c5:1.5 a4:.5 a4 f4 | g4:1.5 f4:.5 g4 a4 | f4:1.5 d4:.5 d4 c4 | f4:3 c4`);
  songs.newyear = { bpm: 96, bars: 16, vol: 0.6, line: YEAR, write(b, at, beat) {
    const F = [chord('f3 a3 c4 f4'), 41], C = [chord('e3 g3 bb3 c4'), 36], B = [chord('f3 bb3 d4 f4'), 34], D = [chord('f3 a3 d4 f4'), 38];
    [[F], [C], [F], [B], [F], [C], [D, C], [F], [F], [C], [F], [B], [F], [C], [D, C], [F]].forEach((bar, n) => bar.forEach(([notes, root], i) => {
      const size = 4 / bar.length, k = i * size;
      b.pad(at(n, k), notes, beat * size, n < 8 ? 0.075 : 0.095, n < 8 ? 900 : 1500);
      for (let q = 0; q < size; q += 2) b.bass(at(n, k + q), root + (q ? 7 : 0), beat * 1.6, 0.24);
      for (let q = 0; q < size; q += 0.5) b.pluck(at(n, k + q), notes[[0, 2, 1, 3][(q * 2) % 4]] + 12, q % 1 ? 0.09 : 0.13, q % 1 ? 0.4 : -0.4, 0.5);
    }));
    for (let n = 0; n < 16; n++) {
      if (n >= 4) { b.kick(at(n, 0), 0.4); b.kick(at(n, 2), 0.32); for (let i = 0; i < 8; i++) b.hat(at(n, i / 2), i % 2 ? 0.1 : 0.05); }
      if (n >= 8) for (const k of [1, 3]) b.snare(at(n, k), 0.24);
    }
    [0, 2, 4, 5, 7, 5, 7, 9].forEach((q, i) => b.snare(at(7, 2 + i / 4), 0.08 + q * 0.02));
    b.crash(at(8, 0), 0.3); b.crash(at(12, 0), 0.2);
    for (const [k, n, len] of YEAR) { b.pluck(at(0, k), n + 24, 0.2, 0.2, 0.9); b.sing(at(0, k), n + 12, len * beat, k >= 32 ? 0.24 : 0.16); if (k >= 32) b.sing(at(0, k), n, len * beat, 0.12); }
  } };

  /* A music box, softly. One beat here is an eighth note: three make a bar of the old sheet. */
  const A1 = 'e5:.5 d#5:.5 e5:.5 b4:.5 d5:.5 c5:.5 | a4:1.5 c4:.5 e4:.5 a4:.5 | b4:1.5 e4:.5 g#4:.5 b4:.5 | c5:1.5 e4:.5 e5:.5 d#5:.5 | e5:.5 d#5:.5 e5:.5 b4:.5 d5:.5 c5:.5 | a4:1.5 c4:.5 e4:.5 a4:.5 | b4:1.5 e4:.5 c5:.5 b4:.5 | ';
  const ELISE = read(`${A1} a4:2 e5:.5 d#5:.5 | ${A1} a4:1.5 b4:.5 c5:.5 d5:.5 | e5:1.5 g4:.5 f5:.5 e5:.5 | d5:1.5 f4:.5 e5:.5 d5:.5 | c5:1.5 e4:.5 d5:.5 c5:.5 | b4:1.5 e4:.5 e5:.5 -:.5 | -:.5 e5:.5 e6:.5 -:.5 d#5:.5 e5:.5 | -:.5 d#5:.5 e5:.5 d#5:.5 e5:.5 d#5:.5 | ${A1} a4:2 e5:.5 d#5:.5`);
  songs.valentine = { bpm: 138, bars: 22.5, vol: 0.55, line: ELISE, write(b, at, beat) {
    const Am = chord('a2 e3 a3 c4'), E = chord('e2 e3 g#3 b3'), C = chord('c3 g3 c4 e4'), G = chord('g2 g3 b3 d4'), part = [0, Am, E, Am, 0, Am, E, Am];
    [...part, ...part, C, G, Am, E, 0, 0, ...part].forEach((c, m) => {
      const k = m * 3; if (!c) return;
      [0, 1, 2].forEach((i) => b.pluck(at(0, k + i / 2), c[i] + (c[0] < 43 && !i ? 12 : 0), 0.19, -0.3, 0.8));
      b.bass(at(0, k), c[0] - (c[0] > 47 ? 12 : 0), beat * 2.4, 0.13);
      if (m >= 8) b.pad(at(0, k), c.slice(1).map((n) => n + 12), beat * 3, 0.06, 1100);
    });
    for (let m = 8; m < 30; m++) { b.kick(at(0, m * 3), 0.22); b.rim(at(0, m * 3 + 1.5), 0.24); for (const i of [0, 1, 2]) b.hat(at(0, m * 3 + i), i ? 0.05 : 0.08); }
    for (const [k, n, len] of ELISE) { b.pluck(at(0, k), n + 12, 0.27, 0.12, 0.6 + len * 0.3); b.pluck(at(0, k + 0.02), n + 24, 0.07, 0.3, 0.5); if (k >= 48 && k < 66 && len >= 1.5) b.sing(at(0, k), n, len * beat, 0.16); }
  } };

  /* Fiddles in the first warm sun. */
  const S1 = 'g#5:.5 g#5:.5 g#5:.5 f#5:.25 e5:.25 b5:1.5 b5:.25 a5:.25 | g#5:.5 g#5:.5 g#5:.5 f#5:.25 e5:.25 b5:1.5 b5:.25 a5:.25 | g#5:.5 a5:.25 b5:.25 a5:.5 g#5:.5 f#5:.5 d#5:.5 b4:.5 e5:.5 | ', S2 = 'b5:.5 a5:.25 g#5:.25 a5:.5 b5:.5 c#6:.5 b5:1 e5:.5 | b5:.5 a5:.25 g#5:.25 a5:.5 b5:.5 c#6:.5 b5:1 e5:.5 | c#6:.5 b5:.5 a5:.5 g#5:.5 f#5:1.5 e5:.5 | ';
  const SPRING = read(S1 + S1 + S2 + S2 + S1);
  songs.easter = { bpm: 98, bars: 15, vol: 0.55, line: SPRING, write(b, at, beat) {
    const E = [chord('e4 g#4 b4 e5'), 40], A = [chord('e4 a4 c#5 e5'), 45], B = [chord('f#4 b4 d#5 f#5'), 47], one = [[E, E], [E, E], [E, B]], two = [[E, A], [E, A], [A, B]];
    [...one, ...one, ...two, ...two, ...one].forEach((bar, n) => bar.forEach(([notes, root], i) => {
      const k = i * 2, soft = n >= 3 && n < 6 || n >= 9 && n < 12 ? 0.6 : 1;
      for (let q = 0; q < 4; q++) { b.bass(at(n, k + q / 2), root, beat * 0.4, (q ? 0.13 : 0.2) * soft); b.string(at(n, k + q / 2), notes[q % 3], 0.075 * soft, -0.45); b.string(at(n, k + q / 2), notes[(q + 1) % 3 + 1], 0.06 * soft, 0.45); }
      b.pad(at(n, k), notes, beat * 2, 0.035 * soft, 1500);
      if (n >= 6) { b.kick(at(n, k), 0.26); b.rim(at(n, k + 1), 0.28); for (let q = 0; q < 4; q++) b.hat(at(n, k + q / 2), q % 2 ? 0.08 : 0.04); }
    }));
    for (const [k, n, len] of SPRING) {
      const n4 = k / 4, soft = n4 >= 2.8 && n4 < 5.8 || n4 >= 8.8 && n4 < 11.8;
      if (soft) b.pluck(at(0, k), n + 12, 0.24, 0.25, 0.35 + len * 0.3); else { b.string(at(0, k), n, 0.27, -0.1); if (len >= 0.5) b.sing(at(0, k), n, len * beat, 0.17); b.pluck(at(0, k), n, 0.12, 0.2, 0.4); }
    }
  } };

  /* Little bells on every beat, faster than you can walk. */
  const J1 = 'b4 b4 b4:2 | b4 b4 b4:2 | b4 d5 g4:1.5 a4:.5 | b4:4 | c5 c5 c5:1.5 c5:.5 | c5 b4 b4 b4:.5 b4:.5 | ', J2 = 'd4 b4 a4 g4 | ';
  const JINGLE = read(`${J2} d4:3 d4:.5 d4:.5 | ${J2} e4:4 | e4 c5 b4 a4 | f#4:4 | d5 d5 c5 a4 | b4:4 | ${J2} d4:4 | ${J2} e4:3 e4 | e4 c5 b4 a4 | d5 d5 d5 d5 | e5 d5 c5 a4 | g4:2 d5:2 | ${J1} b4 a4 a4 b4 | a4:2 d5:2 | ${J1} d5 d5 c5 a4 | g4:4`);
  songs.christmas = { bpm: 190, bars: 32, vol: 0.55, line: JINGLE, write(b, at, beat) {
    const G = [chord('g3 b3 d4 g4'), 43], C = [chord('g3 c4 e4 g4'), 36], D = [chord('f#3 a3 d4 f#4'), 38], Am = [chord('a3 c4 e4 a4'), 45], A7 = [chord('g3 c#4 e4 a4'), 45];
    [G, G, G, C, Am, D, D, G, G, G, G, C, Am, D, D, G, G, G, G, G, C, G, A7, D, G, G, G, G, C, G, D, G].forEach(([notes, root], n) => {
      const full = n >= 16;
      b.bass(at(n, 0), root, beat * 1.5, 0.24); b.bass(at(n, 2), root + (root > 42 ? -5 : 7), beat * 1.5, 0.19);
      for (const k of [1, 3]) { for (const q of notes.slice(1)) b.pluck(at(n, k), q, 0.09, 0.35, 0.25); if (full) b.snare(at(n, k), 0.16); }
      if (full) { b.kick(at(n, 0), 0.4); b.kick(at(n, 2), 0.3); if (n % 2 === 0) b.pad(at(n, 0), notes, beat * 8, 0.045, 1400); }
      for (let i = 0; i < 8; i++) if (i % 2 === 0 || full) b.hat(at(n, i / 2), i % 2 ? 0.05 : 0.13, i % 2 === 0, 0.3);
    });
    b.crash(at(16, 0), 0.25);
    for (const [k, n, len] of JINGLE) { b.pluck(at(0, k), n + 12, 0.27, 0, 0.7); b.pluck(at(0, k), n + 24, 0.1, 0.3, 0.5); if (k >= 64) { b.sing(at(0, k), n, len * beat * 0.92, 0.2); if (len >= 2) b.brass(at(0, k), [n - 12, n - 5], beat * 0.8, 0.06); } }
  } };

  /* On tiptoe first, then more and more of them come. */
  const K1 = 'b3:.5 c#4:.5 d4:.5 e4:.5 f#4:.5 d4:.5 f#4 | f4:.5 c#4:.5 f4 e4:.5 c4:.5 e4 | b3:.5 c#4:.5 d4:.5 e4:.5 f#4:.5 d4:.5 f#4:.5 b4:.5 | a4:.5 f#4:.5 d4:.5 f#4:.5 a4:2 | ';
  const K2 = 'f#4:.5 g#4:.5 a#4:.5 b4:.5 c#5:.5 a#4:.5 c#5 | d5:.5 a#4:.5 d5 c#5:.5 a#4:.5 c#5 | f#4:.5 g#4:.5 a#4:.5 b4:.5 c#5:.5 a#4:.5 c#5 | d5:.5 a#4:.5 d5 c#5:2 | ';
  const KING = read(K1 + K1 + K2 + K2 + K1 + K1);
  songs.halloween = { bpm: 138, bars: 24, vol: 0.75, line: KING, write(b, at, beat) {
    const Bm = [chord('b3 d4 f#4 b4'), 35, 42], F = [chord('a#3 c#4 f#4 a#4'), 42, 37], D = [chord('a3 d4 f#4 a4'), 38, 45], C = [chord('b3 c#4 f4 g#4'), 37, 36], one = [Bm, C, Bm, D], two = [F, F, F, F];
    [...one, ...one, ...two, ...two, ...one, ...one].forEach(([notes, low, high], n) => {
      const loud = [0, 0.15, 0.3, 0.5, 0.8, 1][Math.floor(n / 4)];
      for (let i = 0; i < 4; i++) {
        b.bass(at(n, i), i % 2 ? high : low, beat * 0.35, 0.18, loud * 0.5);
        if (n >= 4) for (const q of notes.slice(1)) b.string(at(n, i + 0.5), q, 0.045 + loud * 0.045, i % 2 ? 0.45 : -0.45);
        if (n >= 8) b.hat(at(n, i + 0.5), 0.05 + loud * 0.09); if (n >= 12) b.kick(at(n, i), 0.16 + loud * 0.16); if (n >= 16 && i % 2) b.snare(at(n, i), loud * 0.24);
      }
      if (n >= 20) b.brass(at(n, 0), notes.map((q) => q - 12), beat * 0.7, 0.08);
      if (n < 8) b.rim(at(n, n % 2 ? 3.5 : 3), 0.3);
    });
    for (const n of [16, 20]) b.crash(at(n, 0), 0.18);
    [57, 57, 53, 53, 50, 50, 45, 45].forEach((q, i) => { b.tom(at(15, 2 + i / 4), q - 6, 0.24, 0.4 - i * 0.1); b.tom(at(23, 2 + i / 4), q - 8, 0.24, i * 0.1 - 0.4); });
    for (const [k, n, len] of KING) {
      const part = Math.floor(k / 16), up = part >= 4 ? 12 : 0;
      b.pluck(at(0, k), n + up, part < 3 ? 0.36 : 0.28, part % 2 ? 0.25 : -0.25, 0.28); if (part < 4) b.bass(at(0, k), n - 12, beat * 0.32, 0.12, 0.35);
      if (part >= 1) b.pluck(at(0, k), n + 12 + up, 0.05 + part * 0.02, 0.35, 0.22); if (part >= 3) b.string(at(0, k), n + up, 0.1 + part * 0.03, 0.1); if (part >= 4 && len >= 1) b.sing(at(0, k), n + up, len * beat * 0.8, 0.16);
    }
  } };

  /* The big drum of a street party: low strokes with one hand, high ones with the other. */
  const swing = (k) => { const f = k % 1; return k - f + (f < 0.5 ? f * 1.2 : 0.6 + (f - 0.5) * 0.8); };
  const HOLI = read(`d5:.5 e5:.5 f#5 f#5:.5 g5:.5 a5 | b5:.5 a5:.5 g5:.5 f#5:.5 g5 e5 | c5:.5 d5:.5 e5 e5:.5 f#5:.5 g5 | a5:.5 g5:.5 f#5:.5 e5:.5 d5:2 | d5:.5 e5:.5 f#5 f#5:.5 g5:.5 a5 | b5:.5 c6:.5 b5:.5 a5:.5 b5 g5 | a5:.5 g5:.5 f#5 g5:.5 f#5:.5 e5 | c5:.5 e5:.5 d5 d5:2 |
    d6:1.5 c6:.5 b5 a5 | c6:.5 b5:.5 a5:.5 g5:.5 a5:2 | b5:1.5 a5:.5 g5 f#5 | a5:.5 g5:.5 f#5:.5 e5:.5 f#5:2 | d6:1.5 c6:.5 b5 a5 | c6:.5 d6:.5 c6:.5 a5:.5 b5:2 | a5:.5 g5:.5 f#5 g5:.5 f#5:.5 e5 | c5:.5 e5:.5 d5 d5:2`);
  songs.holi = { bpm: 108, bars: 16, vol: 0.6, line: HOLI, write(b, at, beat) {
    const D = [chord('a3 d4 f#4'), 38], G = [chord('b3 d4 g4'), 43], C = [chord('g3 c4 e4'), 36];
    [[D, D], [G, C], [C, C], [G, D], [D, D], [G, G], [D, C], [C, D], [G, D], [C, D], [G, D], [C, D], [G, D], [C, G], [D, C], [C, D]].forEach((bar, n) => {
      bar.forEach(([notes, root], i) => { const k = i * 2; b.bass(at(n, k), root, beat * 0.8, 0.24); b.bass(at(n, k + 1.6), root, beat * 0.35, 0.17); b.pad(at(n, k), notes, beat * 2, n < 8 ? 0.05 : 0.075, 1300); for (const q of [0.6, 1.6]) for (const m of notes) b.pluck(at(n, k + q), m + 12, 0.06, -0.4, 0.2); });
      /* One long string that is plucked all the time. */
      for (let i = 0; i < 8; i++) b.pluck(at(n, swing(i / 2)), i % 4 === 3 ? 81 : 74, 0.07, 0.45, 0.18);
      [1, 0, 0.6, 0, 0, 1, 1, 0].forEach((low, i) => { const t = at(n, swing(i / 2)); if (low) { b.tom(t, 38, 0.5 * low, -0.1); b.kick(t, 0.28 * low, 60); } b.tom(t, i % 2 ? 67 : 64, low ? 0.12 : 0.22, 0.25); b.rim(t, low ? 0.12 : 0.26); });
      for (let i = 0; i < 4; i++) b.hat(at(n, i), i % 2 ? 0.16 : 0.08, i % 2 === 1, 0.3);
    });
    b.crash(at(8, 0), 0.25); [0, 1, 2, 3, 4, 5].forEach((i) => b.tom(at(7, 2.8 + i * 0.2), 52 + i * 2, 0.24, 0.3));
    for (const [k, n, len] of HOLI) { const t = at(0, swing(k)); b.sing(t, n, len * beat * 0.9, 0.24); b.pluck(t, n, 0.2, 0.15, 0.5); if (k >= 32) b.pluck(t, n + 12, 0.09, -0.2, 0.4); }
  } };

  /* A hundred little lamps in the dark: a flute, bells, and hands on two small drums. */
  const DIWALI = read(`-:16 | b4 d5 e5:1.5 d5:.5 | b4:.5 a4:.5 g4 a4:2 | b4 d5 g5:1.5 e5:.5 | d5:3 - | e5 g5 a5:1.5 g5:.5 | e5:.5 d5:.5 b4 d5:2 | g4:.5 a4:.5 b4 d5:.5 e5:.5 d5 | a4:.5 b4:.5 a4 g4:2 |
    b5:1.5 a5:.5 g5 e5 | a5:.5 g5:.5 e5:.5 d5:.5 e5:2 | g5 e5:.5 d5:.5 b4 a4 | b4:.5 a4:.5 a4 g4:2`);
  songs.diwali = { bpm: 88, bars: 16, vol: 0.55, line: DIWALI, write(b, at, beat) {
    const G = [chord('g3 b3 d4 g4'), 43], C = [chord('g3 c4 e4 g4'), 36], D = [chord('a3 d4 e4 a4'), 38], E = [chord('g3 b3 e4 g4'), 40];
    [G, G, C, D, G, D, G, G, C, G, E, D, E, C, G, D].forEach(([notes, root], n) => {
      b.pad(at(n, 0), notes, beat * 4, n < 4 ? 0.06 : 0.08, 1000); b.bass(at(n, 0), root, beat * 1.8, 0.2); b.bass(at(n, 2.5), root + 7, beat * 1.2, 0.13);
      [0, 1, 2, 3, 2, 1].forEach((q, i) => b.pluck(at(n, i / 1.5), notes[q] + 24, 0.1, i % 2 ? 0.45 : -0.45, 0.8));
      [50, 55, 55, 43].forEach((q, i) => b.pluck(at(n, i), q, 0.1, 0.1, 1.1));
      if (n >= 2) [1, 0.5, 0, 0, 0, 0, 0.9, 0].forEach((low, i) => { const t = at(n, i / 2); if (low) b.tom(t, 43, 0.4 * low, -0.2); if (i !== 1) b.tom(t, i % 2 ? 71 : 69, 0.13, 0.2); b.rim(t, i % 4 ? 0.1 : 0.2); });
      if (n >= 8) for (let i = 0; i < 4; i++) b.hat(at(n, i + 0.5), 0.09);
      if (n % 4 === 3) [79, 81, 83, 86, 88, 91].forEach((q, i) => b.pluck(at(n, 3 + i / 6), q, 0.1, i / 3 - 0.8, 0.9));
    });
    for (const [k, n, len] of DIWALI) { b.sing(at(0, k), n + 12, len * beat * 0.95, 0.22); b.pluck(at(0, k), n + 12, 0.12, 0.2, 0.8); }
  } };
})();
