/* Camera Shooter - how every emote looks. Loaded after models.js, whose pose() asks here while somebody shows one.
   q is the whole body: the angles of arms, legs, back and head, and where the body is (up, on, yaw, flip).
   An arm at 0 hangs down, -1.57 points ahead and -3.1 straight up. t counts seconds, k goes from 0 to 1.          */
(function () {
  const CS = window.CS, { clamp } = CS, { sin, cos, PI, abs, floor, min, max } = Math;
  const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, tri = (v) => abs(((v % 1) + 1) % 1 - 0.5) * 2, hop = (v) => abs(sin(v * PI));
  /* Standing easy, with both hands free. */
  const REST = { legL: 0, legR: 0, shinL: 0.08, shinR: 0.08, outL: 0.05, outR: -0.05, bend: 0.03, twist: 0, tilt: 0, nod: 0, look: 0, aL: 0.06, aR: 0.06, oL: 0.13, oR: -0.13, fL: -0.18, fR: -0.18, zL: 0, zR: 0, up: 0, on: 0, side: 0, yaw: 0, flip: 0, jaw: 0, float: false };
  const squat = (q, v) => { q.legL -= v; q.legR -= v; q.shinL += v * 1.9; q.shinR += v * 1.9; };

  const MOVES = {
    wave(q, t) { q.aR = -2.75; q.oR = -0.42 - sin(t * 9) * 0.32; q.fR = -0.35; q.tilt = 0.05; q.nod = -0.08; q.look = 0.1; },
    clap(q, t) { const c = hop(t * 2.6); q.aL = q.aR = -1.25; q.fL = q.fR = -0.75; q.oL = -0.1 + c * 0.45; q.oR = 0.1 - c * 0.45; q.zL = -0.5 + c * 0.2; q.zR = 0.5 - c * 0.2; q.nod = sin(t * 8) * 0.06; },
    thumbs(q, t) { q.aR = -1.35 + sin(t * 5) * 0.05; q.oR = -0.12; q.fR = -0.45; q.nod = max(0, sin(t * 6)) * 0.22; q.tilt = 0.06; },
    shrug(q, t) { const u = ease(t * 4) * ease((1.9 - t) * 4); q.aL = q.aR = -0.45 * u; q.oL = 0.14 + 0.5 * u; q.oR = -q.oL; q.fL = q.fR = -1.25 * u; q.zL = 0.75 * u; q.zR = -0.75 * u; q.tilt = 0.12 * u; q.look = 0.18 * u; q.up = 0.01 * u; },
    bow(q, t) { const u = ease(t * 2) * ease((2.3 - t) * 2); q.bend = 0.03 + 1.1 * u; q.nod = 0.25 * u; q.aR = -0.9 * u - 0.4 * u; q.fR = -0.18 - 1.3 * u; q.oR = 0.1 * u; q.aL = 0.5 * u; q.oL = 0.13 + 0.7 * u; q.legL = -0.22 * u; q.legR = 0.12 * u; },
    cheer(q, t) { const h = hop(t * 1.9); q.aL = -2.85 + sin(t * 12) * 0.2; q.aR = -2.75 - sin(t * 12) * 0.2; q.oL = 0.32; q.oR = -0.32; q.fL = q.fR = -0.3; q.up = h * 0.34; q.nod = -0.22; squat(q, 0.3 * (1 - h)); },
    salute(q, t) { const u = ease(t * 6) * ease((2.1 - t) * 6); q.aR = -1.75 * u; q.oR = -0.13 - 0.75 * u; q.fR = -0.18 - 1.95 * u; q.zR = 0.5 * u; q.bend = -0.06 * u; q.nod = 0.05; q.outL = 0.02; q.outR = -0.02; },
    bounce(q, t) { const b = t * 2.2, h = hop(b), s = sin(b * PI); squat(q, 0.34 * (1 - h)); q.up = h * 0.06; q.twist = s * 0.35; q.tilt = s * 0.1; q.aL = -0.9 - s * 0.7; q.aR = -0.9 + s * 0.7; q.fL = q.fR = -1.2; q.oL = 0.3; q.oR = -0.3; q.outL = 0.12; q.outR = -0.12; q.nod = (1 - h) * 0.2; q.look = -s * 0.2; },
    strong(q, t) { const p = floor(t / 1.05) % 3, u = ease(((t / 1.05) % 1) * 4); if (p === 1) { q.aL = q.aR = -0.5 * u; q.oL = 0.55 * u; q.oR = -0.55 * u; q.fL = q.fR = -1.5 * u; q.zL = -0.9 * u; q.zR = 0.9 * u; q.bend = 0.35 * u; } else { const d = p ? -1 : 1; q.aL = -0.1; q.aR = -0.1; q.oL = 1.62 * u; q.oR = -1.62 * u; q.fL = q.fR = 0; q.zL = 1.75 * u; q.zR = -1.75 * u; q.twist = d * 0.4 * u; q.look = -d * 0.75 * u; } q.outL = 0.2; q.outR = -0.2; squat(q, 0.18); },
    chicken(q, t) { const f = sin(t * 13), w = sin(t * 3); q.aL = q.aR = 0.25; q.oL = 0.75 + f * 0.35; q.oR = -q.oL; q.fL = q.fR = -2.1; q.zL = 0.35; q.zR = -0.35; q.bend = 0.42; q.nod = -0.35 + max(0, sin(t * 7)) * 0.45; squat(q, 0.42); q.legL += max(0, w) * -0.5; q.legR += max(0, -w) * -0.5; q.yaw = sin(t * 1.6) * 0.7; },
    robot(q, t) { const s = floor(t * 3), g = ease((t * 3 - s) * 3.4), pick = (n, i) => [0, 0.5, 1][((n * 7 + i * 5) % 11) % 3], mix = (i) => pick(s, i) * g + pick(max(0, s - 1), i) * (1 - g); q.aL = -1.5 * mix(1); q.aR = -1.5 * mix(2); q.fL = -1.55 * mix(3); q.fR = -1.55 * mix(4); q.look = (mix(5) - 0.5) * 1.2; q.twist = (mix(6) - 0.5) * 0.7; q.nod = (mix(7) - 0.5) * 0.3; q.bend = mix(8) * 0.35; q.oL = 0.08; q.oR = -0.08; q.legL = -0.5 * mix(9) * (s % 2); q.shinL = 0.08 + 0.9 * mix(9) * (s % 2); },
    twirl(q, t) { const u = ease(t / 3); q.yaw = u * PI * 8; q.aL = q.aR = -2.9; q.oL = 0.16; q.oR = -0.16; q.fL = q.fR = -0.5; q.zL = -0.3; q.zR = 0.3; q.legL = -0.95 * ease(t * 3) * ease((2.9 - t) * 3); q.shinL = 1.7 * ease(t * 3) * ease((2.9 - t) * 3); q.outL = 0.35; q.up = 0.05; q.nod = -0.1; },
    flip(q, t) { const down = ease(t / 0.35) * (1 - ease((t - 0.35) / 0.12)), a = clamp((t - 0.42) / 0.72, 0, 1), land = ease((t - 1.12) / 0.1) * (1 - ease((t - 1.3) / 0.3)); squat(q, 0.62 * down + 0.55 * land); q.up = sin(a * PI) * 1.05; q.flip = -ease(a) * PI * 2; const tuck = sin(a * PI); q.legL -= 1.5 * tuck; q.legR -= 1.5 * tuck; q.shinL += 1.7 * tuck; q.shinR += 1.7 * tuck; q.aL = q.aR = 0.7 * down - 2.6 * ease((t - 0.36) / 0.14) * (1 - tuck * 0.55) * (1 - ease((t - 1.25) / 0.35)); q.bend = 0.45 * down + 0.5 * tuck + 0.3 * land; q.float = a > 0 && a < 1; },
    moonwalk(q, t) { const b = t * 1.35, l = tri(b), s = sin(b * PI * 2); q.yaw = PI / 2; q.legL = 0.55 - 1.1 * l; q.legR = -0.55 + 1.1 * l; q.shinL = q.legL > 0 ? q.legL * 1.7 : 0.04; q.shinR = q.legR > 0 ? q.legR * 1.7 : 0.04; const back = floor(t / 2.5) % 2 ? -1 : 1; q.yaw = back * PI / 2; q.side = back * (0.9 - 1.8 * ((t / 2.5) % 1)); q.bend = 0.12; q.nod = 0.3; q.aR = -0.75; q.fR = -2.1; q.zR = 0.5; q.aL = s * 0.35; q.oL = 0.14; },
    groove(q, t) { const b = t * 1.9, s = floor(b / 4) % 2 ? -1 : 1, h = hop(b), n = floor(b) % 4; squat(q, 0.28 + 0.16 * (1 - h)); q.yaw = s * 0.45; q.aL = q.aR = -1.5 - (n % 2 ? 0.55 : -0.1) * h; q.oL = 0.2 + s * 0.28; q.oR = -0.2 + s * 0.28; q.fL = q.fR = -0.75; q.zL = q.zR = -s * 0.35; q.twist = s * 0.28 * h; q.tilt = -s * 0.22 * h; q.nod = -0.1 + (1 - h) * 0.35; q.look = s * 0.45; q.outL = 0.16; q.outR = -0.16; q.legL -= s > 0 ? 0.35 * h : 0; q.legR -= s < 0 ? 0.35 * h : 0; q.side = sin(b * PI / 4) * 0.28; q.jaw = 0.4; },
    headspin(q, t) { const u = ease(t / 0.55) * (1 - ease((t - 3.45) / 0.5)), v = clamp(t - 0.45, 0, 3.1); q.flip = PI * u; q.yaw = v * v * (3.3 - v) * 1.9; q.aL = q.aR = -2.3 * u; q.oL = 0.13 + 0.55 * u; q.oR = -q.oL; q.fL = q.fR = -1.1 * u; q.legL = -0.1 * u; q.legR = 0.1 * u; q.outL = 0.05 + 0.75 * u; q.outR = -q.outL; q.shinL = 0.08 + 0.5 * u; q.shinR = 0.08 + 1.1 * u; q.bend = 0; q.float = u > 0.02; },
    sparks(q, t) { const u = ease(t * 3) * ease((4.9 - t) * 3), p = hop(t * 1.4); q.aL = -2.7 * u - p * 0.25; q.aR = -2.7 * u - (1 - p) * 0.25; q.oL = 0.13 + 0.42 * u; q.oR = -q.oL; q.fL = q.fR = -0.2; q.nod = -0.42 * u; q.yaw = t * 0.8; q.up = p * 0.08; squat(q, 0.2 * (1 - p)); },
    float(q, t) { const u = ease(t * 1.4) * ease((5.9 - t) * 1.6); q.up = u * (0.62 + sin(t * 2.2) * 0.07); q.yaw = t * 0.55; q.legL = q.legR = -1.42 * u; q.outL = 0.05 + 0.75 * u; q.outR = -q.outL; q.shinL = q.shinR = 0.08 + 2.2 * u; q.aL = q.aR = -0.35 * u; q.oL = 0.13 + 0.42 * u; q.oR = -q.oL; q.fL = q.fR = -0.18 - 0.75 * u; q.nod = 0.1 * u; q.float = u > 0.02; q.sit = u; },
  };
  /* What you hear, how loud, and how often it comes back. */
  CS.EMOTE_SOUND = { clap: ['clap', 0.385], cheer: ['award', 0], bounce: ['tune1', 2.4], chicken: ['cluck', 0.9], robot: ['tune3', 2.4], twirl: ['whirl', 0], flip: ['hop', 0], moonwalk: ['tune2', 2.4], groove: ['tune2', 2.4], headspin: ['tune1', 2.4], sparks: ['pop', 0.42], float: ['hymn', 3], strong: ['grunt', 1.05], salute: ['clunk', 0], thumbs: ['take', 0] };

  /* The body for this emote, t seconds after it began. */
  CS.act = (id, t) => { const q = { ...REST }, e = CS.EMOTES.find((x) => x.id === id); if (MOVES[id]) MOVES[id](q, min(t, e.time)); return q; };
  CS.actTime = (id) => (CS.EMOTES.find((x) => x.id === id) || { time: 0 }).time;

  /* Puts a body into that pose. In and out are soft. was: the pose it had before, from pose() itself. */
  const NAMES = ['legL', 'legR', 'shinL', 'shinR', 'spine', 'head', 'armL', 'armR', 'foreL', 'foreR'], X = {};
  CS.applyAct = function (body, act) {
    const b = body.bones, m = body.mesh, q = CS.act(act.id, act.t), all = CS.actTime(act.id), k = min(ease(act.t / 0.16), act.t > all - 0.2 ? ease((all - act.t) / 0.2) : 1);
    for (const n of NAMES) X[n] = b[n].quaternion.clone();
    const set = (n, x, y = 0, z = 0) => b[n].rotation.set(x, y, z);
    set('legL', q.legL, 0, q.outL); set('legR', q.legR, 0, q.outR); set('shinL', q.shinL); set('shinR', q.shinR);
    set('spine', q.bend, q.twist, q.tilt); set('head', q.nod - q.bend * 0.6, q.look - q.twist * 0.6, -q.tilt);
    set('armL', q.aL - q.bend * 0.4, 0, q.oL); set('armR', q.aR - q.bend * 0.4, 0, q.oR); set('foreL', q.fL, 0, q.zL); set('foreR', q.fR, 0, q.zR);
    if (k < 1) for (const n of NAMES) b[n].quaternion.slerpQuaternions(X[n], b[n].quaternion, k);
    b.jaw.rotation.x = q.jaw;
    /* The lower foot stays on the ground, unless this one is in the air. */
    const foot = (leg, shin) => { const a = leg + shin; return -0.03 - 0.44 * cos(leg) - 0.465 * cos(a) - (sin(a) > 0 ? 0.15 : -0.05) * sin(a); };
    const stand = -min(foot(q.legL, q.shinL), foot(q.legR, q.shinR));
    b.hips.position.y = b.hips.position.y * (1 - k) + (q.float ? (q.sit !== undefined ? stand * (1 - q.sit) + 0.3 * q.sit : 0.93) : stand) * k;
    b.hips.rotation.set(0, b.hips.rotation.y * (1 - k), b.hips.rotation.z * (1 - k));
    const mid = 0.93, c = cos(q.flip), s = sin(q.flip);
    m.rotation.set(q.flip, q.yaw * k, 0);
    m.position.set(q.side * k, (q.up + mid - mid * c) * k, (q.on - mid * s) * k);
  };
})();
