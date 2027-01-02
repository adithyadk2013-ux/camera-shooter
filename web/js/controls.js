/* Camera Shooter - your own controls: which key does what, where the buttons sit on a phone,
   and what a game controller sends. Only the choices are here; input.js acts on them.        */
(function (root) {
  const CS = (root.CS = root.CS || {});

  /* ---------- keys ---------- */
  CS.ACTIONS = [
    { id: 'forward', name: 'Walk forward', key: ['KeyW', 'W'] }, { id: 'back', name: 'Walk back', key: ['KeyS', 'S'] },
    { id: 'left', name: 'Walk left', key: ['KeyA', 'A'] }, { id: 'right', name: 'Walk right', key: ['KeyD', 'D'] },
    { id: 'run', name: 'Sprint (hold)', key: ['ShiftLeft', 'Left Shift'] }, { id: 'jump', name: 'Jump', key: ['Space', 'Space'] },
    { id: 'slide', name: 'Slide (while walking)', key: ['KeyC', 'C'] }, { id: 'reload', name: 'Reload', key: ['KeyR', 'R'] },
    { id: 'browse', name: 'Next weapon', key: ['KeyE', 'E'] }, { id: 'last', name: 'Last weapon', key: ['KeyQ', 'Q'] },
    { id: 'gun1', name: 'Weapon 1', key: ['Digit1', '1'] }, { id: 'gun2', name: 'Weapon 2', key: ['Digit2', '2'] },
    { id: 'gun3', name: 'Weapon 3', key: ['Digit3', '3'] }, { id: 'kit', name: 'Throw (hold to aim it)', key: ['KeyG', 'G'] },
    { id: 'fire', name: 'Shoot, besides left click', key: ['', ''] }, { id: 'aim', name: 'Aim, besides right click', key: ['', ''] },
    { id: 'about', name: 'Turn around', key: ['', ''] }, { id: 'pause', name: 'Pause, besides Esc', key: ['KeyP', 'P'] },
    { id: 'emote', name: 'Emotes and signals', key: ['KeyT', 'T'] }, { id: 'build', name: 'Build (in Build your base)', key: ['KeyB', 'B'] },
    { id: 'behind', name: 'See yourself from behind', key: ['KeyV', 'V'] }, { id: 'photo', name: 'Photo mode', key: ['KeyF', 'F'] },
    { id: 'record', name: 'Record a video, and stop it', key: ['KeyO', 'O'] }, { id: 'spray', name: 'Spray your sticker', key: ['KeyX', 'X'] },
  ];
  /* These do something the moment you press them. The others last as long as you hold them, or have a number. */
  CS.AT_ONCE = ['jump', 'slide', 'reload', 'browse', 'last', 'about', 'pause', 'emote', 'build', 'behind', 'photo', 'record', 'spray'];
  /* These always work too, unless you gave the key another job. */
  const SPARE = { ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', ShiftRight: 'run', Digit4: 'kit', Numpad1: 'gun1', Numpad2: 'gun2', Numpad3: 'gun3' };
  /* Ctrl, Alt, Esc and the F keys belong to the browser: Ctrl and W together would close the game. */
  const USABLE = /^(Key[A-Z]|Digit\d|Numpad\w+|Back(quote|slash|space)|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|IntlBackslash|CapsLock|Space|Shift(Left|Right)|Tab|Enter|Arrow(Up|Down|Left|Right)|Insert|Delete|Home|End|PageUp|PageDown)$/;
  const NAMES = { CapsLock: 'Caps Lock', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', PageUp: 'Page Up', PageDown: 'Page Down', NumpadEnter: 'Num Enter' };
  CS.keyProblem = (code) => (USABLE.test(code) ? '' : 'That key belongs to your browser. Pick another one.');
  CS.keyName = (code, key) => (NAMES[code] || (/^Numpad/.test(code) ? 'Num ' + (key || '').slice(0, 5) : (key || '').length === 1 && key !== ' ' ? key.toUpperCase() : code.replace(/^(Key|Digit)/, ''))).trim().slice(0, 11);
  CS.plainKeys = () => Object.fromEntries(CS.ACTIONS.map((a) => [a.id, [...a.key]]));
  /* What was saved, as long as it makes sense. A slide key from before there were others still counts. */
  CS.readKeys = (kept, slide) => {
    const keys = CS.plainKeys(), fits = (k) => Array.isArray(k) && typeof k[0] === 'string' && typeof k[1] === 'string' && (k[0] === '' ? k[1] === '' : k[1].trim() && !CS.keyProblem(k[0]));
    if (kept && typeof kept === 'object') { for (const a of CS.ACTIONS) if (fits(kept[a.id])) keys[a.id] = [kept[a.id][0], kept[a.id][1].slice(0, 11)]; }
    else if (fits(slide) && slide[0] && slide[0] !== 'KeyC' && !CS.ACTIONS.some((a) => !['behind', 'photo', 'record', 'spray'].includes(a.id) && a.key[0] === slide[0])) keys.slide = [slide[0], slide[1].slice(0, 11)];
    /* Emotes came later, then building, then seeing yourself, then photos, then videos, then stickers. If you had already given their key to something else, they take one that is free. */
    for (const id of ['emote', 'build', 'behind', 'photo', 'record', 'spray']) if (!(kept && fits(kept[id])) && CS.ACTIONS.some((a) => a.id !== id && keys[a.id][0] === keys[id][0])) keys[id] = [...'BVXZHJKNMUYIOL'].map((c) => ['Key' + c, c]).find(([c]) => !CS.ACTIONS.some((a) => keys[a.id][0] === c)) || ['', ''];
    const used = Object.values(keys).map((k) => k[0]).filter(Boolean);
    return new Set(used).size === used.length ? keys : CS.plainKeys();
  };
  /* One key does one thing: whatever had it before gets the old key of this one. */
  CS.setKey = (keys, id, code, name) => {
    const had = CS.ACTIONS.find((a) => a.id !== id && keys[a.id][0] === code);
    return { keys: { ...keys, ...(had ? { [had.id]: keys[id] } : {}), [id]: [code, name] }, had: had ? had.id : '' };
  };
  CS.actionOf = (keys, code) => { for (const id in keys) if (keys[id][0] === code) return id; return SPARE[code] || (code === 'Escape' ? 'pause' : ''); };

  /* ---------- the buttons on a phone ----------
     A place is how far across and down the middle of the button is, from 0 to 1, and its size.
     Held upright and held sideways each have their own.                                        */
  CS.SPOTS = ['stick', 'fire', 'kit', 'reload', 'scope', 'jump', 'slide', 'run', 'about', 'slots', 'ammo', 'pausebtn', 'emote', 'build', 'behind'];
  CS.SPOT_NAMES = { stick: 'Walking', fire: 'Fire', kit: 'Throw', reload: 'Reload', scope: 'Aim', jump: 'Jump', slide: 'Slide', run: 'Sprint', about: 'Turn around', slots: 'Weapons', ammo: 'Bullets', pausebtn: 'Pause', emote: 'Emotes', build: 'Build', behind: 'See yourself' };
  CS.readSpots = (kept) => {
    const out = { wide: {}, tall: {} }, n = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
    for (const way of ['wide', 'tall']) for (const id of CS.SPOTS) { const s = kept && kept[way] && kept[way][id]; if (Array.isArray(s) && n(s[0], 0, 1) && n(s[1], 0, 1)) out[way][id] = [s[0], s[1], n(s[2], 0.6, 1.7) ? s[2] : 1]; }
    return out;
  };
  CS.flipSpots = (spots) => Object.fromEntries(Object.entries(spots).map(([way, all]) => [way, Object.fromEntries(Object.entries(all).map(([id, [x, y, k]]) => [id, [1 - x, y, k]]))]));

  /* ---------- a game controller ----------
     The numbers are the browsers' own order, the same for every make.  */
  CS.PAD = { jump: 0, slide: 1, reload: 2, browse: 3, kit: 4, last: 5, aim: 6, fire: 7, pause: 9, run: 10, about: 11, emote: 8, gun1: 14, gun2: 12, gun3: 15, build: 13 };
  const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'press left stick', 'press right stick', 'up', 'down', 'left', 'right'];
  const SONY = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'press left stick', 'press right stick', 'up', 'down', 'left', 'right'];
  CS.padName = (id, make = '') => (/054c|dual ?(sense|shock)|playstation|sony/i.test(make) ? SONY : XBOX)[CS.PAD[id]] || '';
  CS.PAD_HELP = [['Walk', 'left stick'], ['Look', 'right stick'], ['Shoot', 'fire'], ['Aim', 'aim'], ['Jump', 'jump'], ['Slide', 'slide'], ['Reload', 'reload'], ['Next weapon', 'browse'], ['Last weapon', 'last'], ['Throw (hold to aim it)', 'kit'], ['Sprint', 'run'], ['Turn around', 'about'], ['Emotes and signals', 'emote'], ['Build (in Build your base)', 'build'], ['Pause', 'pause']];
  /* The first controller that is there, as plain numbers, or null. The Android app hands over its own. */
  CS.readPad = (nav = root.navigator) => {
    let list = [];
    try { list = nav && nav.getGamepads ? [...nav.getGamepads()] : []; } catch (e) { /* not allowed on this page */ }
    const g = list.find((q) => q && q.connected && q.mapping === 'standard') || list.find((q) => q && q.connected && q.buttons.length >= 10 && q.axes.length >= 4) || root.CSPad;
    if (!g) return null;
    const axis = (i) => { const v = +g.axes[i]; return Number.isFinite(v) ? CS.clamp(v, -1, 1) : 0; };
    return { id: String(g.id || ''), axes: [0, 1, 2, 3].map(axis), buttons: Array.from({ length: 16 }, (_, i) => { const b = g.buttons[i]; return Boolean(b && (b === 1 || b.pressed || b.value > 0.35)); }), raw: g };
  };
  /* A stick never rests at exactly nothing, so the middle is dead. Small pushes stay small. */
  CS.thumb = (x, y, dead = 0.16, bend = 1) => { const l = Math.hypot(x, y); if (l <= dead) return [0, 0]; const k = Math.pow(Math.min(1, (l - dead) / (0.96 - dead)), bend) / l; return [x * k, y * k]; };
})(typeof window !== 'undefined' ? window : globalThis);
