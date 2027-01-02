/* Camera Shooter - what the pixel world looks like: everything is made of blocks, like a very old video game. The layout is in lands4.js.
   What is made for this place is built from blocks here (vox). Everything else that walks or flies in, zombies, guns and your own hands, is turned into blocks by itself in blocks.js. */
(function () {
  const CS = window.CS, T = window.THREE, TAU = Math.PI * 2, { sin, cos, abs, PI, max, min, floor, ceil, round, hypot } = Math;
  const { MAKE, NOISE, pools, sides, turned, spots, C, HASH, each, lampsAs, many, world } = CS.yard;
  const noise = CS.yard.dice = (x, y, z) => { const v = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - floor(v); };

  /* ================= blocks ================= */
  /* The six sides of a block: which way it looks, and the two edges. */
  const SIX = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, 0, 1, 0, 1, 0, 0]], SHADE = [0.56, 0.74, 0.89, 1];
  /* A shape of X by Y by Z blocks. fn(x, y, z) says what is there: nothing, a colour, or { color, glow, rough, metal }.
     Only the sides you can see are made, with a little shadow in every corner. cell: how big one block is. */
  function vox(k, cell, X, Y, Z, fn, { at = [0, 0, 0], floating = false, mix = 0.09 } = {}) {
    const [a, b, c] = typeof cell === 'number' ? [cell, cell, cell] : cell, G = new Array(X * Y * Z), P = [], N = [], I = [], L = [];
    for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) { const v = fn(x, y, z); G[x + X * (z + Z * y)] = v ? (typeof v === 'string' ? { color: v } : v) : 0; }
    const get = (x, y, z) => (y < 0 ? (floating ? 0 : 1) : x < 0 || z < 0 || x >= X || y >= Y || z >= Z ? 0 : G[x + X * (z + Z * y)]);
    for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
      const v = get(x, y, z); if (!v) continue;
      const own = 1 + (noise(x + 1, y + 7, z + 3) - 0.5) * 2 * mix;
      for (const s of SIX) {
        const n0 = x + s[0], n1 = y + s[1], n2 = z + s[2]; if (get(n0, n1, n2)) continue;
        const base = P.length / 3, ao = [];
        for (let q = 0; q < 4; q++) {
          const u = q === 1 || q === 2 ? 1 : -1, w = q > 1 ? 1 : -1, e = get(n0 + s[3] * u, n1 + s[4] * u, n2 + s[5] * u) ? 1 : 0, f = get(n0 + s[6] * w, n1 + s[7] * w, n2 + s[8] * w) ? 1 : 0, g = get(n0 + s[3] * u + s[6] * w, n1 + s[4] * u + s[7] * w, n2 + s[5] * u + s[8] * w) ? 1 : 0;
          ao.push(e && f ? 0 : 3 - e - f - g);
          P.push(at[0] + (x + 0.5 - X / 2 + (s[0] + s[3] * u + s[6] * w) / 2) * a, at[1] + (y + 0.5 + (s[1] + s[4] * u + s[7] * w) / 2) * b, at[2] + (z + 0.5 - Z / 2 + (s[2] + s[5] * u + s[8] * w) / 2) * c); N.push(s[0], s[1], s[2]);
          L.push({ rough: 0.85, ...v, dim: (v.dim || 1) * own * (v.glow ? 0.9 + 0.1 * SHADE[ao[q]] : SHADE[ao[q]]) });
        }
        if (ao[0] + ao[2] >= ao[1] + ao[3]) I.push(base, base + 1, base + 2, base, base + 2, base + 3); else I.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      }
    }
    k.raw(P, N, I, { paint: (x, y, z, nx, ny, nz, i) => L[i] });
    k.blocks = true;
  }
  /* A flat picture of blocks: rows of letters, and what each letter looks like. */
  const drawn = (rows, looks) => (x, y) => looks[(rows[rows.length - 1 - y] || '')[x]] || 0;
  const pick = (list, x, y, z) => list[floor(noise(x, y, z) * list.length)];
  /* Letters of 3 by 5, like on the first screens. */
  const ABC = { A: '757755', C: '744447', D: '655556', E: '746447', G: '745557', I: '722227', L: '444447', M: '577555', N: '655555', O: '755557', P: '755744', R: '655655', S: '744117', T: '722222', V: '555552', W: '555775', X: '552255', Y: '555222', 1: '262227', '!': '222202', ' ': '000000', U: '555557', B: '655656', F: '744644', H: '555755', K: '556655', 0: '755557', 2: '711747' };
  const written = (text) => { const list = [...text].map((c) => ABC[c] || ABC[' ']); return [list.length * 4 - 1, (x, y) => { const c = list[floor(x / 4)]; return x % 4 < 3 && y >= 0 && y < 6 && c ? (+c[5 - y] >> (2 - (x % 4))) & 1 : 0; }]; };

  const GRASS = ['#58c83a', '#4fbb34', '#62d442'], SOIL = ['#a8683a', '#9a5c32', '#b47444'], STONE = ['#8f98a8', '#818a9c', '#9ca5b4'], BRICK = { light: '#ff9a5a', mid: '#e0703a', dark: '#a84824' }, BLUE = { light: '#8ab4ff', mid: '#5a84e0', dark: '#3a56a8' }, WOOD = ['#c8894a', '#bb7d40', '#d49656'], LAMP = ['#ffe23a', '#3af0ff', '#ff5ac8', '#8aff5a'];

  MAKE.pixheart = (k) => {
    vox(k, 0.125, 20, 4, 20, (x, y, z) => { const e = min(x, z, 19 - x, 19 - z); if (y === 3) return e === 0 ? '#ffd83a' : e === 1 ? '#e0a82a' : (floor(x / 2) + floor(z / 2)) % 2 ? '#f4f4fa' : '#c9cfe0'; if (e === 0 && (x % 5 === 2 || z % 5 === 2) && y === 1) return { color: '#ff4a7a', glow: 1.4 }; return y === 0 ? '#5a5f78' : '#8288a8'; });
    vox(k, 0.125, 6, 3, 6, (x, y, z) => (min(x, z, 5 - x, 5 - z) === 0 && y === 2 ? 0 : '#ffd83a'), { at: [0, 0.5, 0], floating: true });
    vox(k, 0.125, 12, 11, 4, (x, y, z) => { const v = drawn(['..kkk..kkk..', '.krrrkkrrrk.', 'krwwrrrrrrrk', 'krwrrrrrrrrk', 'krrrrrrrrrdk', 'krrrrrrrrrdk', '.krrrrrrrdk.', '..krrrrrdk..', '...krrrdk...', '....krdk....', '.....kk.....'], { k: '#4a1028', r: { color: '#ff2f55', glow: 0.75 }, w: { color: '#ffffff', glow: 0.9 }, d: { color: '#c81a40', glow: 0.4 } })(z < 2 ? 11 - x : x, y); return v; }, { at: [0, 0.94, 0], floating: true });
  };
  MAKE.pixhouse = (k, o) => {
    const look = o.look ? { wall: BLUE, trim: '#f4f0ff', roof: ['#6a4ad0', '#5c3ec0'], door: '#3a2a6a', low: STONE } : { wall: BRICK, trim: '#fff2d8', roof: ['#3fa84a', '#37983f'], door: '#7a3a1e', low: STONE };
    /* Windows and doors are one block deep. u: along the wall, in blocks. */
    const face = (x, z) => (z === 17 ? [x, 0, 24] : z === 0 ? [23 - x, 1, 24] : x === 23 ? [17 - z, 2, 18] : x === 0 ? [z, 3, 18] : null);
    const hole = (u, y, side) => (side === 0 ? (u >= 18 && u <= 21 && y >= 0 && y <= 8 ? 'd' : 0) : y >= 6 && y <= 9 && (side === 1 ? (u >= 3 && u <= 6) || (u >= 10 && u <= 13) || (u >= 17 && u <= 20) : (u >= 3 && u <= 6) || (u >= 11 && u <= 14)) ? 'w' : 0);
    vox(k, 0.2, 24, 14, 18, (x, y, z) => {
      const f = face(x, z); if (y === 13) return f ? look.trim : pick(look.roof, floor(x / 2), 3, floor(z / 2)); if (y === 12 && f) return look.wall.dark;
      if (f) { const h = hole(f[0], y, f[1]); if (h) return 0; const near = hole(f[0] - 1, y, f[1]) || hole(f[0] + 1, y, f[1]) || hole(f[0], y + 1, f[1]) || hole(f[0], y - 1, f[1]); if (near) return look.trim; if (y < 2) return pick(look.low, floor(f[0] / 2), y, f[1]); const s = (f[0] + (floor(y / 2) % 2) * 2) % 4; return y % 2 ? (s === 3 ? look.wall.mid : look.wall.light) : s === 3 ? look.wall.dark : look.wall.mid; }
      const g = x === 1 ? [z, 3] : x === 22 ? [17 - z, 2] : z === 1 ? [23 - x, 1] : z === 16 ? [x, 0] : null, h = g && hole(g[0], y, g[1]);
      if (h === 'w') return (g[0] + y) % 3 === 0 && y === 8 ? { color: '#ffffff', glow: 1 } : { color: y > 7 ? '#ffe27a' : '#ffc84a', glow: 0.9 }; if (h === 'd') return g[0] === 21 && y === 4 ? { color: '#ffd83a', glow: 0.6 } : y > 6 ? { color: '#8af0ff', glow: 0.5 } : look.door; return '#2a2433';
    }, { mix: 0.05 });
    vox(k, [0.21, 0.175, 0.2875], 16, 16, 4, (x, y, z) => { const h = (floor(x / 2) + 1) * 2; return y >= h ? 0 : y === h - 1 ? (z === 0 || z === 3 ? look.trim : pick(WOOD, x, y, 1)) : pick(look.low, floor(x / 2), y, z); }, { at: [-2.19 + 0.21 * 7, 0, 2.35] });
    /* A chimney with smoke that stands still. */
    vox(k, 0.2, 4, 5, 4, (x, y, z) => { const e = min(x, z, 3 - x, 3 - z); return y === 4 ? (e === 0 ? look.trim : 0) : e === 0 ? (y % 2 ? look.wall.mid : look.wall.dark) : 0; }, { at: [-1.7, 2.8, -1.1], floating: true }); for (const [x, y, z, s] of [[-1.7, 4.3, -1.1, 2], [-1.35, 5.0, -1.0, 3], [-1.0, 5.9, -1.2, 4]]) vox(k, 0.16, s, s, s, () => ({ color: '#ffffff', glow: 0.12 }), { at: [x, y, z], floating: true });
  };
  const CROWNS = [['#3fb83a', '#4ac843', '#34a432'], ['#ff8ac8', '#ff9fd4', '#f274b8'], ['#ff9a2e', '#ffab42', '#ee8820'], ['#3fb83a', '#4ac843', '#34a432'], ['#2aa890', '#36ba9f', '#1f9880'], ['#ff8ac8', '#ff9fd4', '#f274b8']];
  MAKE.pixtree = (k, o) => {
    const q = (o.look || 0) % 6, far = o.far ? 2 : 1, s = 0.25, leaf = CROWNS[q]; vox(k, 0.125, 4, 17, 4, (x, y, z) => ((x + z + floor(y / 3)) % 3 ? WOOD[0] : '#8f5a2c'), { mix: 0.12 });
    vox(k, s * far, 10 / far, 7, 10 / far, (x, y, z) => { const m = (10 / far - 1) / 2, d = max(abs(x - m), abs(z - m)), e = min(abs(x - m), abs(z - m)), R = m - [1, 0, 0, 0, 1, 2, 3][y] / far; if (d > R || (d > R - 0.6 && e > R - 1.1)) return 0; if (d > R - 0.6 && noise(x + q * 9, y, z) < 0.13) return 0; if ((q === 0 || q === 3) && d > R - 1.1 && noise(x, y + q, z + 5) > 0.95) return { color: '#ff3a3a', glow: 0.35 }; const c = pick(leaf, x + q, y, z); return y > 4 ? { color: c, dim: 1.12 } : y < 1 ? { color: c, dim: 0.8 } : c; }, { at: [0, 2, 0], floating: true, mix: 0.06 });
  };
  MAKE.pixbricks = (k, o) => vox(k, 0.125, 4, 8, 24, (x, y, z) => { const row = floor(y / 2), B = o.look ? { light: '#b4bdcc', mid: '#8f98a8', dark: '#5f6778' } : BRICK; if (o.look && y === 7) return noise(x, 0, z) < 0.72 ? pick(GRASS, x, y, z) : B.light; if (o.look && y === 6 && noise(x, 1, z) < 0.3) return GRASS[0]; const s = ((x === 0 || x === 3 ? z : x + 2) + (row % 2) * 2) % 4; return y % 2 ? (s === 3 ? B.mid : B.light) : s === 3 ? B.dark : B.mid; }, { mix: 0.04 });
  MAKE.pixtower = (k, o) => {
    const q = (o.look || 0) % 3, flag = ['#ff3a5a', '#3a8aff', '#ffd83a'][q], S = [['#b0b8c8', '#a2aaba', '#98a0b2'], ['#d8b88a', '#ccaa7a', '#e2c498'], ['#8f88c0', '#8078b4', '#9c96cc']][q];
    vox(k, 0.125, 14, 24, 14, (x, y, z) => { const e = min(x, z, 13 - x, 13 - z), side = x === 1 || x === 12 ? z : x; if (e === 0) return y < 18 ? 0 : y === 18 ? { color: S[1], dim: 0.75 } : y < 21 ? S[0] : y < 23 && floor((x + z) / 2) % 2 ? S[0] : 0; if (y > 20 && e > 0) return 0; if (e === 1 && (side === 6 || side === 7) && ((y > 10 && y < 15) || (y > 3 && y < 7))) return { color: '#ffc84a', glow: 0.7 }; if (e === 1 && (side === 5 || side === 8) && ((y > 9 && y < 16) || (y > 2 && y < 8))) return { color: S[0], dim: 0.6 }; return pick(S, floor((side + (floor(y / 2) % 2)) / 2), floor(y / 2), e); }, { mix: 0.05 });
    vox(k, 0.125, 1, 12, 1, () => '#e8e8f0', { at: [0, 2.6, 0], floating: true }); vox(k, 0.125, 7, 5, 1, (x, y) => (x > 4 && (y === 2 || (x > 5 && abs(y - 2) < 2)) ? 0 : (x === 2 || x === 3) && y > 1 && y < 4 ? '#ffffff' : { color: flag, glow: 0.2 }), { at: [0.5, 3.4, 0], floating: true });
  };
  /* A spring in a box: run onto it and it throws you up. */
  MAKE.pixpipe = (k, o) => {
    const q = (o.look || 0) % 4, c = ['#ff8a2a', '#a05aff', '#2ac8ff', '#ff5ab0'][q], d = ['#c85a10', '#6a30c0', '#1084c0', '#c02a7a'][q];
    vox(k, 0.125, 12, 2, 12, (x, y, z) => (min(x, z, 11 - x, 11 - z) === 0 && y === 1 ? d : y ? '#3a3d52' : '#2a2c3e')); vox(k, 0.125, 8, 4, 8, (x, y, z) => { const e = min(x, z, 7 - x, 7 - z); if (e > 1) return 0; const a = (floor(Math.atan2(x - 3.5, z - 3.5) / (PI / 4)) + 8) % 4; return (a + y) % 4 < 2 ? '#e8ecf8' : 0; }, { at: [0, 0.25, 0], floating: true });
    vox(k, 0.125, 12, 2, 12, (x, y, z) => { const e = min(x, z, 11 - x, 11 - z), v = abs(x - 5.5), up = z - 2 - floor(v); if (y && e > 0 && v < 4 && ((up >= 0 && up < 2) || (up >= 4 && up < 6)) && e > 1) return { color: '#ffffff', glow: 1.1 }; return e === 0 ? (y ? c : d) : y ? { color: c, dim: 0.86 } : d; }, { at: [0, 0.75, 0], floating: true });
  };
  const ALIENS = [
    [['...g......g...', '....g....g....', '..gggggggggg..', '.gggwwwwwwggg.', 'gggwwwkkwwwggg', 'gggwwwkkwwwggg', '.gggwwwwwwggg.', '..gggggggggg..', '..gg.gggg.gg..', '.gg..g..g..gg.', 'gg..gg..gg..gg', 'g...g....g...g'], '#4aff6a', 'g'],
    [['......pp......', '....pppppp....', '...pppppppp...', '..pppppppppp..', '..pkwppppwkp..', '..pkkppppkkp..', '..pppppppppp..', '...pp.kk.pp...', '..pp.pppp.pp..', '.pp..p..p..pp.', '..pp......pp..', '...p......p...'], '#ff5ad8', 'p'],
    [['......yy......', '......bb......', '..bbbbbbbbbb..', '..byybbbbyyb..', '..byybbbbyyb..', '..bbbbbbbbbb..', '..bbkykykybb..', 'bb.bbbbbbbb.bb', 'b..bbyyyybb..b', 'b..bbbbbbbb..b', '...bb....bb...', '..bbb....bbb..'], '#4ac8ff', 'b'],
  ];
  MAKE.pixalien = (k, o) => { const [rows, color, key] = ALIENS[(o.look || 0) % 3], look = { [key]: { color, glow: 0.45 }, w: { color: '#ffffff', glow: 0.5 }, k: '#101020', y: { color: '#ffe23a', glow: 1 } }, f = drawn(rows, look); vox(k, 0.125, 14, 12, 4, (x, y, z) => { const v = f(x, y); return v === look.w || v === look.k || v === look.y ? (z === 0 || z === 3 ? v : look[key]) : v; }); };
  MAKE.pixcrate = (k, o) => vox(k, 0.125, 10, 10, 10, (x, y, z) => { const at = x === 0 || x === 9 ? [z, y] : z === 0 || z === 9 ? [x, y] : [x, z], e = min(at[0], at[1], 9 - at[0], 9 - at[1]), cross = at[0] === at[1] || at[0] === 9 - at[1]; if (o.look === 1) return e === 0 ? '#3a4470' : e === 1 ? '#6a7ac0' : abs(at[0] - 4.5) + abs(at[1] - 4.5) < 3 ? { color: '#3af0ff', glow: 0.9 } : '#4a569a'; return e === 0 ? '#7a4a22' : cross ? '#8f5a2c' : WOOD[at[1] % 3]; }, { mix: 0.05 });
  const SCREENS = [['........', '..y..y..', '.p....p.', '........', '...cc...', '..cccc..', '.cc..cc.', '........'], ['rr....gg', 'rr.w..gg', '........', '.bbbbbb.', '........', 'w.......', '..yyyy..', '........'], ['.w...w..', '....w...', '...rr...', '..rrrr..', '.rwrrwr.', '.rrrrrr.', '..r..r..', '........']];
  MAKE.pixarcade = (k, o) => {
    const q = (o.look || 0) % 3, body = ['#d83a4a', '#3a6ad8', '#8a3ad8'][q], side = ['#ffd83a', '#3af0ff', '#ff8ac8'][q], s = drawn(SCREENS[q], { y: { color: '#ffe23a', glow: 1.8 }, p: { color: '#ff5ac8', glow: 1.8 }, c: { color: '#5affff', glow: 1.6 }, r: { color: '#ff4a4a', glow: 1.7 }, g: { color: '#5aff6a', glow: 1.6 }, b: { color: '#5a9aff', glow: 1.7 }, w: { color: '#ffffff', glow: 1.6 } });
    vox(k, 1 / 12, 12, 27, 12, (x, y, z) => {
      const edge = x === 0 || x === 11, front = y < 9 ? 10 : y < 11 ? 11 : y < 12 ? 9 : y < 21 ? 7 : y < 23 ? 9 : 10; if (z > (edge ? front + (y > 11 && y < 23 ? 2 : 0) : front)) return 0; if (edge) return (x + y + z) % 13 < 2 || abs(y - 14 - (z - 5)) < 1.5 ? side : body;
      if (z < front) return y === 10 && z > 7 ? ((x === 3 && z === 9) ? '#101018' : (x === 7 || x === 9) && z === 9 ? { color: x === 7 ? '#ffe23a' : '#5aff6a', glow: 1 } : '#2a2c3e') : y > 24 ? body : '#1c1d2a';
      if (y >= 12 && y < 20 && x > 1 && x < 10) return s(x - 2, y - 12) || { color: '#0c1030', glow: 0.3 }; if (y >= 23) return y === 23 || y === 26 ? side : { color: (x + y) % 3 ? '#ffe88a' : '#ffffff', glow: 1.1 }; if (y > 3 && y < 7 && x > 3 && x < 8) return x === 5 && y === 5 ? { color: '#ff8a2a', glow: 1.2 } : '#15161f'; return y < 2 ? '#15161f' : y > 8 && y < 12 ? '#3a3d52' : body;
    }, { mix: 0.04 }); k.block(0.05, 0.13, 0.05, { at: [-0.21, 0.98, 0.33], color: '#15161f' }); k.block(0.1, 0.1, 0.1, { at: [-0.21, 1.08, 0.33], color: '#ff3a3a', rough: 0.3 });
  };
  MAKE.pixhill = (k, o) => { vox(k, 0.25, 12, 6, 12, (x, y, z) => { const e = min(x, z, 11 - x, 11 - z), step = floor(y / 2); if (e < step * 2) return 0; if (y % 2) return e === step * 2 || e === step * 2 + 1 || step === 2 ? pick(GRASS, x, y, z) : SOIL[0]; return noise(x, y, z) < 0.1 ? '#d8a070' : pick(SOIL, x, y, z); }); for (const [x, y, z, c] of [[1.2, 0.5, 1.1, '#ff5ac8'], [-1.3, 0.5, 0.4, '#ffe23a'], [0.7, 1, -0.8, '#ffffff'], [-0.9, 1, -0.7, '#ff5ac8'], [0.3, 1.5, 0.3, o.look ? '#ffe23a' : '#ff4a4a']]) flower(k, x, y, z, c); };
  const flower = (k, x, y, z, color) => { k.block(0.06, 0.25, 0.06, { at: [x, y + 0.125, z], color: '#2f8f2a' }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.block(0.08, 0.08, 0.08, { at: [x + a * 0.08, y + 0.29, z + b * 0.08], color, glow: 0.2 }); k.block(0.08, 0.1, 0.08, { at: [x, y + 0.3, z], color: '#ffd83a', glow: 0.3 }); };
  MAKE.pixship = (k) => {
    const wide = (z) => (z < 17 ? 5 : z < 21 ? 4 : z < 25 ? 3 : 2); vox(k, 0.125, 16, 8, 28, (x, y, z) => { const m = abs(x - 7.5), W = wide(z); if (y === 0) return (z === 4 || z === 5 || z === 18 || z === 19) && m < W && m > W - 2 ? '#3a3d52' : 0; if (z < 2) return m < 4 && y > 1 && y < 7 ? (m < 3 && y > 2 && y < 6 && z === 0 ? { color: (floor(m) + y) % 2 ? '#ff8a2a' : '#ffe23a', glow: 1.8 } : '#5a5f78') : 0; if (m < W) { if (y === 7 && (m > W - 1 || z > 24)) return 0; if (z > 23) return '#ff3a4a'; if (y === 4 && m > W - 1) return (z % 4) < 2 ? { color: '#3af0ff', glow: 1 } : '#3a4470'; return y < 3 ? '#a8b0c8' : m < 1 && y === 7 ? '#ff3a4a' : '#eef0fa'; } return y > 1 && y < 5 && z < 14 - (m - W) * 1.2 && z > 2 ? (y === 4 && m > 6.6 ? { color: '#ffe23a', glow: 1 } : m > 6.6 ? '#b81a2a' : '#ff3a4a') : 0; });
    vox(k, 0.125, 8, 6, 12, (x, y, z) => { const e = min(x, 7 - x), f = min(z, 11 - z); if (y === 5 && (e === 0 || f === 0)) return 0; if (e === 0 && f === 0) return y < 5 ? '#eef0fa' : 0; if (y === 5) return '#eef0fa'; return (x + y + z) % 7 === 0 ? { color: '#ffffff', glow: 0.8 } : { color: z > 5 ? '#5ad8ff' : '#3aa8e8', glow: 0.5 }; }, { at: [0, 1, -0.5], floating: true }); vox(k, 0.125, 1, 5, 1, (x, y) => (y === 4 ? { color: '#ff3a3a', glow: 2 } : '#8a90a8'), { at: [0, 1.75, -0.9], floating: true });
  };
  MAKE.pixcactus = (k) => { vox(k, 0.125, 12, 16, 4, (x, y, z) => { const e = (z === 0 || z === 3) && (x === 4 || x === 7), g = (x + z) % 2 ? '#2fae4a' : '#249440'; if (x > 3 && x < 8) return y > 14 && (e || y > 15) ? 0 : e && y % 3 === 1 ? '#f4ffe0' : g; if (z < 1 || z > 2) return 0; if (x < 4) return (y === 6 || y === 7) && x > 0 ? g : x > 0 && x < 3 && y > 7 && y < 12 ? g : 0; return (y === 8 || y === 9) && x < 11 ? g : x > 8 && x < 11 && y > 9 && y < 14 ? g : 0; }); flower(k, 0, 1.9, 0, '#ff5ac8'); };
  const lampColor = (p) => LAMP[abs(round(p.x * 2 + p.z)) % 4];
  MAKE.pixlamp = (k, o) => { const color = lampColor(o); vox(k, 0.125, 6, 24, 6, (x, y, z) => { const e = min(x, z, 5 - x, 5 - z); if (y === 0) return '#3a3d52'; if (y < 17) return e === 2 ? (y % 4 === 0 ? '#8a90a8' : '#5a5f78') : 0; if (y === 17 || y === 22) return '#3a3d52'; if (y === 23) return e > 0 ? '#3a3d52' : 0; return e === 0 && (x === z || x + z === 5) ? '#3a3d52' : { color, glow: 1.5 }; }, { mix: 0.03 }); };
  /* The lucky boxes hop when you hit them, so alive.js's show draws them. */
  MAKE.luckybox = () => {};
  const STAR = drawn(['..yy..', '..yy..', 'yyyyyy', '.yyyy.', 'yy..yy', 'y....y'], { y: 1 });
  const box = (used) => (k) => vox(k, 0.075, 10, 10, 10, (x, y, z) => { const at = x === 0 || x === 9 ? [z, y] : z === 0 || z === 9 ? [x, y] : [x, z], e = min(at[0], at[1], 9 - at[0], 9 - at[1]), corner = e === 1 && max(min(at[0], 9 - at[0]), min(at[1], 9 - at[1])) === 1; if (used) return e === 0 ? '#5a4634' : corner ? '#3f3022' : '#8a7058'; if (e === 0) return '#b86a10'; if (corner) return '#8a4a08'; return e > 1 && STAR(at[0] - 2, at[1] - 2) ? { color: '#ffffff', glow: 1.1 } : { color: '#ffb81a', glow: 0.55 }; }, { at: [0, -0.375, 0], floating: true, mix: 0.03 });
  Object.assign((CS.THINGS = CS.THINGS || {}), { luckybox: box(false), luckyused: box(true), pixcoin: (k) => vox(k, 0.06, 8, 8, 2, (x, y) => { const m = hypot(x - 3.5, y - 3.5); return m > 4.3 ? 0 : m > 3.2 ? { color: '#c87a10', glow: 0.3 } : (x === 3 || x === 4) && y > 1 && y < 6 ? { color: '#fff6c0', glow: 1 } : { color: '#ffc81a', glow: 0.7 }; }, { at: [0, -0.24, 0], floating: true, mix: 0.02 }) });

  /* ================= the place itself ================= */
  /* Grass in squares, paths, flowers, water all around. Every colour stands in a square, and at night the squares light up. */
  const pixelGround = (list) => `
    {
      ${NOISE}
      vec2 c = floor(w * 2.0), q = (c + 0.5) * 0.5, in4 = floor(fract(w * 2.0) * 8.0), px = floor(w * 16.0); float sq = max(abs(q.x), abs(q.y)), ro = length(q), rnd = ${HASH('c')}, dot1 = ${HASH('px')}; vec2 wide = fwidth(w); float off = smoothstep(0.02, 0.1, max(wide.x, wide.y)); dot1 = mix(dot1, 0.5, off);
      float patch1 = texture2D(uDetail, q * 0.045).g, lump = texture2D(uDetail, q * 0.1 + 0.4).g, chess = mod(c.x + c.y, 2.0);
      vec3 g = mix(vec3(0.075, 0.33, 0.045), vec3(0.1, 0.4, 0.055), chess) * (0.9 + 0.2 * step(0.55, patch1)) * (0.86 + 0.28 * step(0.72, dot1) + 0.05 * rnd);
      float road = min(abs(q.x + floor(sin(q.y * 0.45) * 2.0) * 0.5), abs(q.y - 0.75 + floor(sin(q.x * 0.4) * 2.0) * 0.5)), plaza = length(q - vec2(0.0, -6.0)), path = max(step(road, 1.0), step(plaza, 2.9)) * step(sq, 19.0);
      vec3 tan1 = mix(vec3(0.52, 0.3, 0.13), vec3(0.6, 0.36, 0.17), chess) * (0.84 + 0.3 * step(0.7, dot1)); g = mix(g, tan1, path);
      float ringed = step(2.0, plaza) * step(plaza, 2.9); g = mix(g, mix(vec3(0.62, 0.1, 0.16), vec3(0.75, 0.75, 0.8), chess), ringed);
      /* A flower here and there: a cross of little squares. */
      float fl = step(0.955, rnd) * (1.0 - path) * step(sq, 18.0) * (1.0 - off); vec2 f = abs(in4 - 3.5 + vec2(0.0)); float leafy = step(f.x + f.y, 2.1) * fl, heart = step(max(f.x, f.y), 0.6) * fl; vec3 petal = rnd > 0.985 ? vec3(0.9, 0.1, 0.45) : rnd > 0.97 ? vec3(0.9, 0.9, 0.95) : vec3(0.9, 0.55, 0.05); g = mix(g, petal, leafy); g = mix(g, vec3(0.95, 0.7, 0.1), heart);
      /* Sand, and then water that moves in steps. */
      float sand = step(19.0, sq), wet = step(20.6 + 0.5 * step(0.5, rnd), sq) * step(sq, 27.2); g = mix(g, mix(vec3(0.68, 0.55, 0.28), vec3(0.76, 0.62, 0.34), chess) * (0.88 + 0.22 * step(0.7, dot1)), sand);
      float tick = floor(uTime * 2.5), foam = step(0.86, ${HASH('floor(vec2(w.x * 1.0 + tick * 0.5, w.y * 4.0))')}) * (1.0 - off * 0.7); g = mix(g, mix(vec3(0.03, 0.2, 0.55), vec3(0.04, 0.26, 0.64), chess) + vec3(0.25, 0.4, 0.45) * foam, wet); g = mix(g, vec3(0.06, 0.28, 0.05), step(27.2, sq));
      diffuseColor.rgb = g * vColor.rgb; surfRough = mix(0.95, 0.35, wet); surfMetal = 0.0; slope *= 0.0;
      vec3 glowing = vec3(0.0);
        ${pools(list, 0.15)}
      float night = smoothstep(0.75, 1.15, uLamp); vec2 line = abs(fract(w * 2.0) - 0.5); float grid = smoothstep(0.455, 0.475, max(line.x, line.y)) * (1.0 - smoothstep(0.01, 0.06, max(wide.x, wide.y))), run = step(0.93, ${HASH('vec2(c.x, floor(uTime * 1.5))')}) * step(0.5, rnd);
      surfLight += glowing * (0.02 + 1.3 * dot(diffuseColor.rgb, vec3(0.6))) * uLamp + night * (1.0 - wet) * (mix(vec3(0.05, 0.75, 1.0), vec3(1.0, 0.15, 0.8), path) * (grid * 0.55 + 0.035) + vec3(0.1, 0.9, 1.0) * run * 0.25) * step(sq, 21.0) + foam * wet * night * vec3(0.1, 0.5, 0.9) * 0.6;
    }`;
  const pixelEdge = (k, half, r) => sides(half, 3, [{ x: 0, wide: 2 }], (place, a, b, side, open, i) => {
    const mid = (a + b) / 2, w = b - a; if (open) { k.place({ at: place(mid, 0, 0.75), rot: turned(side) }, () => vox(k, w / 12, 12, 5, 2, (x, y) => (y === 4 ? ((x + i) % 2 ? '#ffe23a' : '#1c1d2a') : x % 11 === 0 ? '#8a90a8' : y === 2 ? '#ff3a4a' : 0))); return; }
    const c = [BRICK, BLUE, { light: '#ffe27a', mid: '#f0b82a', dark: '#b87e10' }, { light: '#ff9fd8', mid: '#e85ab0', dark: '#a8307a' }][side]; k.place({ at: place(mid, 0, 0.75), rot: turned(side) }, () => vox(k, [w / 12, 0.2, 0.25], 12, 7, 3, (x, y, z) => { if (y > 4) return floor(x / 2) % 2 === 0 && z !== 3 ? (y === 6 ? '#ffffff' : c.light) : 0; const s = (x + (floor(y / 2) % 2) * 2) % 4; return y % 2 ? (s === 3 ? c.mid : c.light) : s === 3 ? c.dark : c.mid; }, { mix: 0.05 })); void r;
  });
  function outsidePixel(w, far, r) {
    /* Hills in steps all around, with snow on the highest. */
    const S = 2, U = 2, N = 62, top = new Int16Array(N * N);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const X = (x + 0.5 - N / 2) * S, Z = (z + 0.5 - N / 2) * S, sq = max(abs(X), abs(Z)); if (sq < 27.5) { top[x + z * N] = 0; continue; } const d = (sq - 27.5) / 34, h = 0.8 + d * 9 * (0.45 + 0.75 * (sin(X * 0.11 + 1) * cos(Z * 0.097) * 0.5 + 0.5)) + 1.6 * sin(X * 0.23 + Z * 0.19) * d; top[x + z * N] = max(1, round(h)); }
    vox(far, [S, U, S], N, 12, N, (x, y, z) => { const h = top[x + z * N]; if (y >= h) return 0; return y === h - 1 ? (h > 8 ? '#ffffff' : h > 6 ? pick(STONE, x, y, z) : pick(GRASS, x, y, z)) : y > 5 ? STONE[1] : y === h - 2 ? SOIL[2] : pick(SOIL, x, y, z); }, { at: [0, -0.7, 0], mix: 0.05 });
    for (let i = 0; i < 34; i++) { const a = i * 2.4 + r() * 0.3, R = 30 + r() * 15, x = round((sin(a) * R) / S) * S + 1, z = round((cos(a) * R) / S) * S + 1, h = top[floor(x / S + N / 2) + floor(z / S + N / 2) * N]; if (max(abs(x), abs(z)) < 29 || h > 6) continue; far.place({ at: [x, h * U - 0.7, z], scale: 1.5 + r() * 0.9 }, () => MAKE.pixtree(far, { look: i, far: true })); }
    /* The castle, and a rainbow over it. */
    far.place({ at: [-6, 2.6, -47] }, () => { const wall = (x, z, X, Y, Z, c, roof) => far.place({ at: [x, 0, z] }, () => { vox(far, 1, X, Y, Z, (a, b, d) => { const e = min(a, d, X - 1 - a, Z - 1 - d); return b === Y - 1 ? (e === 0 && (a + d) % 2 ? c[0] : 0) : e === 0 && b > 2 && b % 4 === 1 && (a + d) % 3 === 1 ? { color: '#ffd24a', glow: 0.9 } : pick(c, a, b, d); }, { mix: 0.05 }); if (roof) for (let i = 0; i < 5; i++) { const s = X + 1 - i * 2 > 0 ? X + 1 - i * 1.4 : 1; far.block(s, 1, s, { at: [0, Y + i - 0.5, 0], color: roof, dim: 0.85 + i * 0.07, rough: 0.9 }); } }), A = ['#f0e4ff', '#e2d4f6', '#f8eeff']; wall(0, 0, 15, 9, 9, A); wall(-8, 1, 5, 15, 5, A, '#ff5a9a'); wall(8, 1, 5, 13, 5, A, '#5a8aff'); wall(0, -2, 7, 19, 7, A, '#ffb83a'); vox(far, 1, 5, 6, 1, (x, y) => (y === 5 && (x === 0 || x === 4) ? 0 : x === 0 || x === 4 || y === 5 ? '#8a6ac0' : '#5a341c'), { at: [0, 0, 5] }); });
    const ARC = ['#ff3a4a', '#ff9a2a', '#ffe23a', '#4ad83a', '#3a9aff', '#9a5aff']; far.place({ at: [14, 0, -56], rot: [0, -0.2, 0] }, () => vox(far, 1.4, 50, 25, 1, (x, y) => { const d = 24.6 - hypot(x - 24.5, y); return d >= 0 && d < 6 ? { color: ARC[floor(d)], glow: 0.35 } : 0; }, { mix: 0.02 }));
    /* Islands that hang in the air. Nobody asks why. */
    for (const [x, y, z, q] of [[-30, 12, -22, 1], [31, 15, -12, 2], [26, 11, 27, 4], [-27, 16, 24, 5]]) far.place({ at: [x, y, z] }, () => { vox(far, 0.8, 8, 5, 8, (a, b, d) => { const m = max(abs(a - 3.5), abs(d - 3.5)); return m > b + 0.2 + noise(a + q, 1, d) * 0.9 ? 0 : b === 4 ? pick(GRASS, a, b, d) : b === 3 ? SOIL[1] : pick(STONE, a, b, d); }, { at: [0, -4, 0], floating: true }); far.place({ at: [0.4, 0, 0.3], scale: 1.1 }, () => MAKE.pixtree(far, { look: q, far: true })); });
    /* Big words of blocks. */
    const say = (text, at, turn, cell, color, back) => { const [n, f] = written(text); far.place({ at, rot: [0, turn, 0] }, () => { vox(far, cell, n + 4, 10, 1, (x, y) => (x === 0 || y === 0 || x === n + 3 || y === 9 ? { color, glow: 0.5 } : back), { floating: true, mix: 0.02 }); vox(far, cell, n, 6, 1, (x, y) => (f(x, y) ? { color, glow: 1.3 } : 0), { at: [0, cell * 2, cell], floating: true, mix: 0.02 }); for (const s of [1, -1]) vox(far, cell, 2, ceil(at[1] / cell) + 1, 1, () => '#5a5f78', { at: [s * cell * (n / 2 - 2), -at[1], 0] }); }); };
    say('PIXEL WORLD', [0, 3.4, -19.4], 0, 0.17, '#ffe23a', '#1a1440'); say('READY!', [19.4, 3.1, 4], -PI / 2, 0.17, '#5aff6a', '#1a1440'); say('INSERT COIN', [-19.4, 3.1, -3], PI / 2, 0.15, '#3af0ff', '#1a1440'); say('PLAYER 1', [3, 3.1, 19.4], PI, 0.17, '#ff5ac8', '#1a1440');
    /* The sun is a square, like the moon. */
    const disc = (looks, cell) => { const g = new CS.Sculpt(); vox(g, cell, 12, 12, 1, (x, y) => { const m = hypot(x - 5.5, y - 5.5); return m > 6.1 ? 0 : looks(x, y, m); }, { floating: true, mix: 0.01 }); const m = new T.Mesh(g.geometry(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(-62, 40, -84); m.lookAt(0, 0, 0); m.castShadow = false; w.group.add(m); return m; };
    const sun = disc((x, y, m) => (m > 4.4 ? '#ffb01a' : '#fff07a'), 1.5), moon = disc((x, y, m) => (hypot(x - 8.5, y - 7.5) < 4.9 ? 0 : m > 4.6 ? '#c8d4ff' : '#ffffff'), 1.3), stars = many(w, 90, (k) => k.block(0.5, 0.5, 0.5, { color: '#ffffff', glow: 2 }), (i, s) => { const a = i * 2.4, u = 0.12 + ((i * 0.317) % 1) * 0.8, on = w.night > 0.4 && noise(i, floor(s * 1.5), 0) > 0.12 ? 1 : 0; return [sin(a) * 92 * cos(u), 92 * sin(u), cos(a) * 92 * cos(u), on * (0.6 + (i % 3) * 0.4)]; });
    /* Clouds go from block to block. So does everything else here: twelve pictures a second were a lot, once. */
    const clouds = many(w, 11, (k) => vox(k, 1, 9, 3, 5, (x, y, z) => { const m = abs(x - 4) + abs(z - 2) * 1.4; return y === 0 ? (m < 5 ? { color: '#dfe8ff', glow: 0.1 } : 0) : m < (y === 1 ? 4.2 : 2.2) ? { color: '#ffffff', glow: 0.16 } : 0; }, { floating: true, mix: 0.01 }), (i, s) => { const X = ((i * 23 + floor(s * 2) * 0.25 + 400) % 120) - 60; return [X, 21 + (i % 4) * 4, ((i * 37) % 100) - 50, 1.1 + (i % 3) * 0.5]; });
    const coins = many(w, 12, CS.THINGS.pixcoin, (i, s) => { const a = (i / 12) * TAU, sq = 17.9 / max(abs(sin(a)), abs(cos(a))), f = floor(s * 9); return [sin(a) * sq, 2.15 + floor(sin(s * 2 + i) * 3) * 0.06, cos(a) * sq, 1.5, (f / 8) * PI + i]; }, {}), bird = (up) => (k) => vox(k, 0.16, 7, 4, 3, (x, y, z) => (x === 3 ? (y === 1 || (y === 2 && z === 2) ? '#2a2c4a' : z === 2 && y === 1 ? '#ffb02a' : 0) : z === 1 && y === (up ? min(3, abs(x - 3) + 0) : max(0, 2 - abs(x - 3))) ? '#3a3d62' : 0), { floating: true }), fly = (phase) => (i, s) => { const a = i * 1.9 + floor(s * 8) * 0.03, R = 15 + (i % 4) * 5, on = (floor(s * 6) + i) % 2 === phase ? 1 : 0; return [sin(a) * R, 9.5 + (i % 3) * 1.8, cos(a) * R, on * 1.1, a + PI / 2]; }, birdsA = many(w, 9, bird(true), fly(0)), birdsB = many(w, 9, bird(false), fly(1));
    w.glowLamps([...w.map.props.filter((o) => o.kind === 'pixlamp').map((o) => [o.x, 2.5, o.z, 2.6, lampColor(o)]), ...w.map.props.filter((o) => o.kind === 'pixarcade').map((o) => { const [x, y, z] = world(o, 0, 1.35, 0.4); return [x, y, z, 1.5, '#5ad8ff']; })]);
    w.night = 0; w.tick = (dt, s) => { w.night = max(0, min(1, (1.35 - w.sun.intensity) * 4)); const late = w.night > 0.5; sun.visible = !late; moon.visible = late; clouds(s); coins(s); birdsA(s); birdsB(s); stars(s); }; w.tick(0, 0);
  }
  /* A bright day, a pink evening, and a night where the floor is a net of light. */
  const SCREEN = CS.moods({
    day: { fog: C(0.42, 0.68, 0.98), thick: 0.0048, low: 0.0008, lie: 1, drift: 0.1, glow: C(0.7, 0.85, 1), sky: C(0.13, 0.42, 0.95), sunAt: [-0.5, 0.66, -0.42], sun: C(1, 0.96, 0.86), power: 2.9, top: C(0.74, 0.84, 1), under: C(0.36, 0.42, 0.3), fill: 1.15, env: 0.4, wet: 0, torch: 0, rain: 0, motes: 0, lamp: 0.3 },
    dusk: { fog: C(0.85, 0.36, 0.5), thick: 0.0052, low: 0.0008, lie: 1, drift: 0.1, glow: C(1.2, 0.6, 0.5), sky: C(0.3, 0.16, 0.62), sunAt: [-0.6, 0.46, -0.52], sun: C(1, 0.66, 0.5), power: 2.3, top: C(0.66, 0.5, 0.86), under: C(0.42, 0.26, 0.32), fill: 1.1, env: 0.36, wet: 0, torch: 0.1, rain: 0, motes: 0, lamp: 0.75 },
    storm: { fog: C(0.055, 0.03, 0.16), thick: 0.0095, low: 0.0015, lie: 1, drift: 0.1, glow: C(0.25, 0.1, 0.5), sky: C(0.014, 0.01, 0.07), sunAt: [-0.5, 0.66, -0.42], sun: C(0.6, 0.66, 1), power: 1.15, top: C(0.28, 0.26, 0.6), under: C(0.2, 0.1, 0.32), fill: 1.1, env: 0.26, wet: 0, torch: 0.75, rain: 0, motes: 0, lamp: 1.25 },
  });
  Object.assign(CS.looks, {
    pixel: {
      moods: SCREEN, bump: 0.02, soil: [0.5, 0.7, 0.3], steps: ['step1', 'step2'], grass: 0, falls: [], bare: () => true, edge: pixelEdge, outside: outsidePixel, mist: 0, level: () => 0, land: () => 0,
      ground: (map, q) => pixelGround(spots(map, q, [...each(map, 'pixlamp', (p) => [p.x, p.z, lampColor(p), 1.3, 2]), ...each(map, 'pixarcade', (p) => { const [x, , z] = world(p, 0, 0, 1); return [x, z, '#5ad8ff', 0.9, 1.1]; }), ...each(map, 'pixheart', (p) => [p.x, p.z, '#ff4a6a', 1, 2.4])])),
      bulbs: lampsAs('pixlamp', 2.5, '#ffe6b0'),
    },
  });
  CS.vox = vox;
})();
