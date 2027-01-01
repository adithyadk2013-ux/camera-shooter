/* Camera Shooter - maps that people make: what you can build with, how a map is written down, and how it becomes a place to play.
   No drawing and no page in here, so it can be tested on its own. The map maker is in maker.js.
   A map is a short text: {"v":2,"b":"arena","p":[[1,20,-35,6],[1,20,-35,2,125],...]}
     v  which version, b  the place it stands in, p  its things: [what, x and z in tenths of a metre, turn in steps of 15 degrees, height in centimetres]. */
(function (root) {
  const CS = root.CS, { clamp } = CS, HALF = 16.4, MOST = 140, STEP = 15;

  /* Two walls, a ramp and a platform, made for this. The platform is as high as the ramp, and you can walk under it. */
  const steps = Array.from({ length: 8 }, (_, i) => [0, -1.4 + i * 0.4, 1.9, 0.4, (i + 1) * 0.325, 0]);
  Object.assign(CS.PROPS, {
    board: { boxes: [[0, 0, 4, 0.3, 2.6, 0]] },
    ledge: { boxes: [[0, 0, 3, 0.36, 1.05, 0]] },
    ramp: { boxes: steps },
    deck: { boxes: [[0, 0, 3.8, 3.8, 0.2, 2.4], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 1.72, b * 1.72, 0.22, 0.22, 2.4, 0])] },
  });

  /* What is in the box. Maps remember the place in this list, so only add at the end.
     up: it can stand on top of something. o: how it looks. */
  const B = (name, kind, o = {}, up = false) => ({ name, kind, o, up });
  CS.BLOCKS = [
    B('Crate', 'crate', { size: 1.25 }, true), B('Small crate', 'crate', { size: 0.85 }, true), B('Big crate', 'crate', { size: 1.7 }, true),
    B('High wall', 'board'), B('Low wall', 'ledge', {}, true), B('Ramp', 'ramp'), B('Platform', 'deck'), B('Room with a door', 'hut'),
    B('Container', 'container', { color: 'blue' }), B('Red container', 'container', { color: 'rust' }), B('Bus', 'bus'), B('Car', 'car', { color: 'rust' }), B('Van', 'van', { color: 'white' }),
    B('Barrier', 'barrier', {}, true), B('Sandbags', 'sandbags', {}, true), B('Exploding barrel', 'barrel', {}, true),
    B('Tyres to bounce', 'tyres', {}, true), B('Jump pad', 'booster', {}, true), B('Lift', 'lift', { up: 2.7 }), B('Zip line', 'zip', {}, true),
    B('Broken wall', 'wall'), B('Pillar', 'pillar'), B('Rock', 'rock', { look: 1 }), B('Tree', 'tree', { look: 2 }), B('Palm', 'palm', { look: 3 }), B('Pine', 'pine', { look: 2 }), B('Cactus', 'cactus'), B('Big tree', 'bigtree', { look: 1 }),
    B('Street light', 'streetlight', { color: 'blue' }), B('Torch', 'torch'), B('Well', 'well'), B('Market stall', 'stall', { color: 'red' }), B('Vending machine', 'vending', { look: 1 }), B('Snow bank', 'snowbank'), B('Moon rover', 'rover'), B('Tank', 'tank'),
    B('Cracked wall', 'weakwall'),
  ];
  /* Kept free, because this is where players start: the waves, the duels and the middle. */
  CS.PLAN = { half: HALF, most: MOST, step: STEP, long: 8, free: [{ x: 0, z: 3.5, r: 1.3, name: 'Start' }, { x: 1.6, z: 7.6, r: 0.9, name: 'Duel' }, { x: -1.4, z: -9.3, r: 1, name: 'Duel' }] };

  const deg = Math.PI / 180;
  /* A thing of the plan as a prop. */
  CS.planProp = (q) => {
    const b = CS.BLOCKS[q.n], p = CS.at(b.kind, q.x, q.z, q.turn * STEP, { ...b.o, y: q.y || 0 });
    if (b.kind === 'zip') { const s = Math.sin(p.rot), c = Math.cos(p.rot), m = HALF - 0.8; p.to = [clamp(q.x + s * CS.PLAN.long, -m, m), 0, clamp(q.z + c * CS.PLAN.long, -m, m)]; p.rot = 0; }
    return p;
  };
  /* How high is it here, counting only the things that come before it? */
  CS.planTop = (items, x, z) => {
    let top = 0;
    for (const s of CS.makeSolids(items.map(CS.planProp))) if (!s.tall && !s.lift && !s.blast && CS.covers(s, x, z, 0)) top = Math.max(top, s.y1);
    return top;
  };
  /* Everything that can stand on something finds its height again, in the order it was put down. */
  CS.settlePlan = (items) => { items.forEach((q, i) => { q.y = CS.BLOCKS[q.n].up ? Math.min(7, Math.round(CS.planTop(items.slice(0, i), q.x, q.z) * 100) / 100) : 0; }); return items; };

  CS.writePlan = ({ v = 1, base, items }) => JSON.stringify({ v, b: base, p: items.map((q) => [q.n, Math.round(q.x * 10), Math.round(q.z * 10), q.turn, ...(q.y ? [Math.round(q.y * 100)] : [])]) });
  /* Written by somebody else, so every number is looked at. null when it is no map. */
  CS.readPlan = (text) => {
    if (typeof text !== 'string' || text.length > 8000) return null;
    let d; try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || typeof d !== 'object' || !CS.PLACES.includes(d.b) || !Array.isArray(d.p) || d.p.length > MOST || !Number.isInteger(d.v) || d.v < 1) return null;
    const items = [], lim = (HALF - 0.5) * 10;
    for (const a of d.p) {
      if (!Array.isArray(a) || a.length < 4 || a.length > 5 || !a.every(Number.isInteger)) return null;
      const [n, x, z, turn, y = 0] = a;
      /* Something a newer app can build: leave it out rather than the whole map. */
      if (n >= CS.BLOCKS.length) continue;
      if (n < 0 || Math.abs(x) > lim || Math.abs(z) > lim || turn < 0 || turn > 23 || y < 0 || y > 700) return null;
      items.push({ n, x: x / 10, z: z / 10, turn, y: y / 100 });
    }
    return { v: d.v, base: d.b, items };
  };

  /* A place to play, like the ones in data.js. */
  CS.planMap = (name, by, { base, items }) => {
    const from = CS.MAPS[base];
    return { ...from, name, where: `on the map ${name}`, load: 'Putting up the walls', line: `Made by ${by}.`, base, half: HALF, start: { x: 0, z: 3.5 }, walk: [], burns: [], props: items.map(CS.planProp), made: true, by };
  };
  /* What is wrong with it, or ''. */
  CS.planFault = ({ base, items }) => {
    if (items.length < 4) return 'Put a few more things on the map first.';
    const map = CS.planMap('test', '', { base, items }), solids = CS.makeSolids(map.props);
    for (const f of CS.PLAN.free) if (solids.some((s) => s.y0 < 2 && CS.covers(s, f.x, f.z, f.r * 0.55))) return 'Keep the red circles free. That is where players start.';
    if (items.some((q) => CS.BLOCKS[q.n].kind === 'zip' && q.y < 1.2)) return 'A zip line starts high up. Put it on a platform, a container or a bus.';
    CS.MAPS.checking = map;
    const { grid } = new CS.Game({ world: 'checking' }), n = grid.n, d = grid.flood(0, 3.5, new Uint16Array(n * n));
    delete CS.MAPS.checking;
    let open = 0, shut = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.max(Math.abs(grid.mid(i)), Math.abs(grid.mid(j))) < HALF - 1.2 && !grid.shut[j * n + i]) { open++; if (d[j * n + i] === 65535) shut++; }
    const way = (x, z) => { const c = grid.nearestOpen(x, z); return c >= 0 && d[c] !== 65535; };
    if (shut > open * 0.3 || !CS.PLAN.free.every((f) => way(f.x, f.z))) return 'The start is walled in. Leave a way through, so everybody can get to each other.';
    return '';
  };

  /* A map of somebody else travels as its code and its version, like ABC234:3. */
  CS.isMade = (id) => typeof id === 'string' && /^[A-HJ-NP-Z2-9]{6}:\d{1,5}$/.test(id);
})(typeof window === 'undefined' ? globalThis : window);
