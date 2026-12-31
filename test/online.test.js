/* Checks who may read and change what online (online/database.rules.json).
   Needs the Firebase database emulator; without it these checks are skipped:
   npx firebase-tools emulators:exec --only database --project demo-cs "node --test test/online.test.js" */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST, DB = 'rules-' + process.pid, NOW = { '.sv': 'timestamp' }, AT = '@camera-shooter.example.com';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: uid, user_id: uid, aud: 'demo-cs', iss: 'https://securetoken.google.com/demo-cs', iat: 1, exp: 9999999999, ...(email ? { email } : {}), firebase: { sign_in_provider: email ? 'password' : 'anonymous', identities: {} } }) + '.';
const call = async (as, method, at, body, more = '') => (await fetch(`http://${HOST}/${at}.json?ns=${DB}${as && as !== 'owner' ? '&auth=' + as : ''}${more}`, { method, headers: as === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: body === undefined ? undefined : JSON.stringify(body) })).status;
const yes = async (...a) => assert.equal(await call(...a), 200, a.slice(1, 4).map((x) => JSON.stringify(x)).join(' '));
const no = async (...a) => assert.ok([400, 401, 403].includes(await call(...a)), 'should be refused: ' + a.slice(1, 4).map((x) => JSON.stringify(x)).join(' '));
const ann = token('u-ann', 'ann_7' + AT), ben = token('u-ben', 'ben' + AT), guest = token('u-guest'), odd = token('u-odd', 'ann_7@gmail.com'), fake = token('u-fake', 'guest12' + AT);

test('online rules', { skip: !HOST && 'no emulator' }, async (t) => {
  assert.equal(await call('owner', 'PUT', '.settings/rules', JSON.parse(fs.readFileSync(path.join(__dirname, '../online/database.rules.json'), 'utf8'))), 200);
  const row = (n, s, w = 3, more) => ({ n, s, w, t: NOW, ...more });
  await t.test('a score belongs to the account with that name', async () => {
    await yes(ann, 'PUT', 'board/ann_7', row('Ann_7', 1000));
    for (const who of [ben, guest, odd, null]) await no(who, 'PUT', 'board/ann_7', row('Ann_7', 9000));
    await no(ann, 'PUT', 'board/ann_7', row('Ben', 2000));
    await no(ann, 'PUT', 'board/Ann_7', row('Ann_7', 2000));
    await no(ann, 'PUT', 'board/ann', row('Ann', 2000));
    await no(fake, 'PUT', 'board/guest12', row('Guest12', 2000));
  });
  await t.test('scores only go up, and must make sense', async () => {
    await no(ann, 'PUT', 'board/ann_7', row('Ann_7', 1000));
    await no(ann, 'PUT', 'board/ann_7', row('Ann_7', 900));
    for (const s of [-5, 0, 1.5, 1e8, '5000', null]) await no(ben, 'PUT', 'board/ben', row('Ben', s));
    for (const w of [0, 2.5, 5000, 'x']) await no(ben, 'PUT', 'board/ben', row('Ben', 500, w));
    await no(ben, 'PUT', 'board/ben', row('Ben', 500, 2, { extra: 1 }));
    await no(ben, 'PUT', 'board/ben', { n: 'Ben', s: 500, w: 2, t: 5 });
    await yes(ann, 'PUT', 'board/ann_7', row('Ann_7', 1005, 4));
    await no(ann, 'DELETE', 'board/ann_7');
  });
  await t.test('anyone may see the top of the list, nobody the whole of it', async () => {
    await yes(null, 'GET', 'board', undefined, '&orderBy="s"&limitToLast=50');
    await yes(guest, 'GET', 'board/ann_7');
    await no(ann, 'GET', 'board');
    await no(null, 'GET', 'board', undefined, '&orderBy="s"&limitToLast=5000');
    await no(null, 'GET', 'board', undefined, '&orderBy="$key"&limitToLast=5');
  });
  await t.test('progress is private', async () => {
    await yes(ann, 'PUT', 'saves/u-ann', { d: '{}', t: NOW });
    await yes(ann, 'GET', 'saves/u-ann');
    for (const who of [ben, guest, null]) { await no(who, 'GET', 'saves/u-ann'); await no(who, 'PUT', 'saves/u-ann', { d: '{}', t: NOW }); }
    await no(guest, 'PUT', 'saves/u-guest', { d: '{}', t: NOW });
    await no(ann, 'PUT', 'saves/u-ann', { d: 'x'.repeat(3001), t: NOW });
    await no(ann, 'GET', 'saves');
  });
  await t.test('rooms: you can only sign with your own username', async () => {
    const at = (u, c = 'ABC234') => 'rooms/' + c + '/p/' + u, d = { d: '{}', t: NOW };
    await yes(ann, 'PUT', at('u-ann'), { ...d, n: 'Ann_7' });
    await yes(ann, 'PUT', at('u-ann'), d);
    await yes(guest, 'PUT', at('u-guest'), d);
    await no(ben, 'PUT', at('u-ben'), { ...d, n: 'Ann_7' });
    await no(guest, 'PUT', at('u-guest'), { ...d, n: 'Ann_7' });
    await no(odd, 'PUT', at('u-odd'), { ...d, n: 'Ann_7' });
    await no(fake, 'PUT', at('u-fake'), { ...d, n: 'Guest12' });
    await no(ben, 'PUT', at('u-ann'), d);
    await no(ann, 'PUT', at('u-ann', 'ABC'), d);
    await no(ann, 'GET', 'rooms');
    await no(null, 'GET', 'rooms/ABC234/p');
    await yes(guest, 'GET', 'rooms/ABC234/p');
  });
  /* The rules as they are in this repository have no passwords in them. */
  const { execFileSync } = require('child_process'), { createHash } = require('crypto'), key = (p) => createHash('sha256').update('camera-shooter:' + p).digest('hex');
  const zoe = token('u-zoe', 'zoe' + AT), max = token('u-max', 'max' + AT), A = { k: key('open sesame'), t: NOW }, S = (n, p = 'the boss') => ({ n, k: key(p), t: NOW }), gift = (by) => ({ by, t: NOW });
  await t.test('without passwords in the rules nobody is an admin', async () => {
    for (const k of ['ADMIN-KEY', '', key(''), key('ADMIN-KEY'), null]) await no(ann, 'PUT', 'staff/admins/ann_7', { k, t: NOW });
    for (const k of ['SUPER-KEY', '', key('SUPER-KEY')]) for (const n of ['ann_7', 'SUPER-NAME']) await no(ann, 'PUT', 'staff/owner', { n, k, t: NOW });
    for (const who of [ann, zoe, guest]) await no(who, 'GET', 'staff/owner');
    await no(ann, 'PUT', 'gifts/ben/arx', gift('ann_7'));
  });
  const mine = JSON.parse(execFileSync('node', [path.join(__dirname, '../tools/rules.js'), 'open sesame', 'the boss', 'Zoe'], { encoding: 'utf8' }));
  assert.equal(await call('owner', 'PUT', '.settings/rules', mine), 200);
  await t.test('an admin needs the password, and an account', async () => {
    await no(ann, 'PUT', 'gifts/ben/arx', gift('ann_7'));
    await no(ann, 'PUT', 'staff/admins/ann_7', { k: key('wrong'), t: NOW });
    for (const who of [null, guest, odd, ben]) await no(who, 'PUT', 'staff/admins/ann_7', A);
    await yes(ann, 'PUT', 'staff/admins/ann_7', A);
    await yes(ann, 'PUT', 'gifts/ben/arx', gift('ann_7')); await yes(ann, 'PUT', 'gifts/zoe/uzi', gift('ann_7'));
    await no(ann, 'PUT', 'gifts/ben/uzi', gift('zoe')); await no(ann, 'PUT', 'gifts/ben/UZI!', gift('ann_7')); await no(ann, 'PUT', 'gifts/ben/uzi', { by: 'ann_7', t: 5 }); await no(ann, 'PUT', 'gifts/ben/uzi', { ...gift('ann_7'), more: 1 });
    await yes(ann, 'GET', 'gifts'); await yes(ann, 'GET', 'people');
    for (const who of [ben, guest, null, odd]) { await no(who, 'PUT', 'gifts/ben/rail', gift('ben')); await no(who, 'DELETE', 'gifts/zoe/uzi'); await no(who, 'GET', 'gifts'); await no(who, 'GET', 'people'); await no(who, 'GET', 'staff'); await no(who, 'GET', 'staff/admins'); }
  });
  await t.test('you see your own gifts, and nobody else\'s', async () => {
    await yes(ben, 'GET', 'gifts/ben'); await no(ben, 'GET', 'gifts/zoe'); await no(guest, 'GET', 'gifts/ben'); await no(null, 'GET', 'gifts/ben');
    await yes(ann, 'DELETE', 'gifts/zoe/uzi');
  });
  await t.test('there is one super admin: the account named in the rules, with the password', async () => {
    /* Others get nowhere, not even before the super admin was there, and not with the right password. */
    for (const [who, n] of [[max, 'max'], [ann, 'ann_7'], [ben, 'ben']]) { await no(who, 'PUT', 'staff/owner', S(n)); await no(who, 'PUT', 'staff/owner', S('zoe')); await no(who, 'GET', 'staff/owner'); }
    await no(zoe, 'PUT', 'staff/on', false); await no(zoe, 'PUT', 'bans/ben', true); await no(zoe, 'GET', 'staff/admins'); await yes(zoe, 'GET', 'staff/owner');
    /* Somebody who got in under older rules is nobody now, and the real one takes the place back. */
    assert.equal(await call('owner', 'PUT', 'staff/owner', { n: 'max', k: 'x', t: 1 }), 200);
    await no(max, 'PUT', 'staff/on', false); await no(max, 'GET', 'staff/admins'); await no(max, 'PUT', 'bans/ben', true); await no(max, 'PUT', 'gifts/ben/arx', gift('max'));
    await no(zoe, 'PUT', 'staff/owner', S('zoe', 'wrong')); await no(guest, 'PUT', 'staff/owner', S('zoe')); await no(zoe, 'PUT', 'staff/owner', S('max'));
    /* An account called null is nobody special while there is no super admin yet. */
    await no(token('u-null', 'null' + AT), 'PUT', 'staff/on', false);
    await yes(zoe, 'PUT', 'staff/owner', S('zoe')); await yes(zoe, 'PUT', 'staff/owner', S('zoe'));
    await no(max, 'PUT', 'staff/owner', S('max')); await no(ann, 'PUT', 'staff/owner', S('ann_7')); await no(max, 'DELETE', 'staff/owner');
    await no(max, 'GET', 'staff/owner'); await no(ann, 'GET', 'staff/owner'); await no(ann, 'GET', 'staff/admins'); await no(ann, 'GET', 'staff/barred');
    await yes(zoe, 'GET', 'staff/admins'); await yes(zoe, 'GET', 'staff/barred');
  });
  await t.test('only the super admin takes access away and gives it back', async () => {
    await no(ann, 'PUT', 'staff/barred/ann_7', true); await no(max, 'PUT', 'staff/barred/ann_7', true);
    await yes(zoe, 'PUT', 'staff/barred/ann_7', true); await yes(ann, 'GET', 'staff/barred/ann_7');
    await no(ann, 'PUT', 'gifts/ben/rail', gift('ann_7')); await no(ann, 'GET', 'gifts'); await no(ann, 'PUT', 'staff/admins/ann_7', A);
    await no(ann, 'DELETE', 'staff/barred/ann_7'); await no(ann, 'DELETE', 'staff/admins/ann_7'); await no(ann, 'DELETE', 'staff');
    await yes(zoe, 'DELETE', 'staff/barred/ann_7'); await yes(ann, 'PUT', 'gifts/ben/rail', gift('ann_7'));
  });
  await t.test('the switch turns the admin bar off for everybody else', async () => {
    await no(ann, 'PUT', 'staff/on', false); await yes(zoe, 'PUT', 'staff/on', false); await yes(guest, 'GET', 'staff/on');
    await no(ann, 'PUT', 'gifts/ben/uzi', gift('ann_7')); await yes(zoe, 'PUT', 'gifts/ben/uzi', gift('zoe')); await no(ann, 'PUT', 'staff/on', true);
    await yes(zoe, 'PUT', 'staff/on', true); await yes(ann, 'PUT', 'gifts/ben/uzi', gift('ann_7'));
  });
  await t.test('a super admin gives anything, other admins only guns', async () => {
    const THINGS = ['e-flip', 'j-space', 'p-lava', 'g-vest', 'u-raygun'], of = (by, more) => ({ ...gift(by), ...more });
    for (const id of THINGS) { await no(ann, 'PUT', 'gifts/ben/' + id, gift('ann_7')); await yes(zoe, 'PUT', 'gifts/ben/' + id, gift('zoe')); await no(ann, 'DELETE', 'gifts/ben/' + id); }
    for (const who of [ben, guest, null, max]) for (const id of ['e-flip', 'c-abc234']) { await no(who, 'PUT', 'gifts/ben/' + id, of('ben', id[0] === 'c' ? { n: 100 } : {})); await no(who, 'DELETE', 'gifts/ben/' + id); }
    /* Coins have a number of their own, and an end. */
    await yes(zoe, 'PUT', 'gifts/ben/c-abc234', of('zoe', { n: 5000 })); await no(ann, 'PUT', 'gifts/ben/c-abc235', of('ann_7', { n: 5 })); await no(ann, 'PUT', 'gifts/ben/c-abc234', of('ann_7', { n: 5 }));
    for (const n of [0, -5, 1.5, 1000001, '100', null, true]) await no(zoe, 'PUT', 'gifts/ben/c-abc236', of('zoe', { n }));
    await no(zoe, 'PUT', 'gifts/ben/uzi', of('zoe', { n: 5 })); await no(zoe, 'PUT', 'gifts/ben/e-flip', of('zoe', { n: 5 }));
    for (const id of ['xx-flip', 'e-', 'e-Flip', 'e-flip2', 'c-abc', 'c-ABC234', '-flip', 'e-flip-flip']) await no(zoe, 'PUT', 'gifts/ben/' + id, gift('zoe'));
    /* A bundle: all at once, under one name. */
    const all = { by: 'zoe', t: NOW, b: 'Party pack' };
    await yes(zoe, 'PATCH', 'gifts', { 'ben/arx': all, 'ben/e-robot': all, 'ben/j-neon': all, 'ben/c-qrs567': { ...all, n: 1000 }, 'max/e-robot': all });
    await yes(ben, 'GET', 'gifts/ben'); await no(ben, 'GET', 'gifts/max');
    for (const b of ['', 'x'.repeat(21), 5]) await no(zoe, 'PUT', 'gifts/ben/arx', of('zoe', { b }));
    await no(ann, 'PUT', 'gifts/ben/arx', of('ann_7', { b: 'Party pack' })); await no(ann, 'PATCH', 'gifts', { 'ben/minigun': gift('ann_7'), 'ben/e-twirl': gift('ann_7') });
    await no(zoe, 'PUT', 'gifts/ben/arx', of('ann_7', { b: 'Party pack' })); await no(zoe, 'PUT', 'gifts/ben/arx', { ...all, more: 1 });
    /* The ones a super admin added may do the same, until they are taken off the list. */
    await yes(zoe, 'PUT', 'staff/chiefs/max', true); await yes(max, 'PUT', 'gifts/ben/e-bow', of('max', { b: 'Hello' })); await yes(zoe, 'DELETE', 'staff/chiefs/max'); await no(max, 'PUT', 'gifts/ben/e-shrug', gift('max'));
    await yes(zoe, 'PATCH', 'gifts', { 'ben/e-robot': null, 'ben/j-neon': null, 'ben/c-qrs567': null, 'max/e-robot': null, 'ben/e-bow': null, 'ben/c-abc234': null, 'ben/arx': gift('zoe') });
  });
  await t.test('the list of players has everybody under their own name', async () => {
    await yes(ben, 'PUT', 'people/ben', { n: 'Ben', t: NOW }); await no(ben, 'PUT', 'people/ben', { n: 'Zoe', t: NOW }); await no(ben, 'PUT', 'people/zoe', { n: 'Zoe', t: NOW });
    await no(guest, 'PUT', 'people/guest12', { n: 'Guest12', t: NOW }); await no(ben, 'DELETE', 'people/ben'); await no(ben, 'PUT', 'people/ben', { n: 'Ben', t: NOW, x: 1 });
  });
  await t.test('only the super admin bans, and a banned account is out', async () => {
    const at = 'rooms/ABC234/p/u-ben', room = { d: '{}', t: NOW };
    await yes(ben, 'PUT', 'board/ben', row('Ben', 700)); await yes(ben, 'PUT', at, { ...room, n: 'Ben' }); await yes(ben, 'PUT', 'staff/admins/ben', A);
    for (const who of [ann, ben, max, guest, null]) { await no(who, 'PUT', 'bans/ben', true); await no(who, 'GET', 'bans'); }
    await no(ann, 'DELETE', 'board/ben'); await no(ben, 'DELETE', 'board/ben');
    await yes(zoe, 'PATCH', '', { 'bans/ben': true, 'board/ben': null });
    assert.equal(await (await fetch(`http://${HOST}/board/ben.json?ns=${DB}`)).json(), null);
    await yes(ben, 'GET', 'bans/ben'); await no(ann, 'GET', 'bans/ben'); await yes(zoe, 'GET', 'bans');
    await no(ben, 'PUT', at, { ...room, n: 'Ben' }); await no(ben, 'PUT', at, room); await no(ben, 'PUT', 'board/ben', row('Ben', 900));
    await no(ben, 'PUT', 'gifts/ann_7/rail', gift('ben')); await no(ben, 'PUT', 'staff/admins/ben', A); await no(ben, 'DELETE', 'bans/ben');
    /* Everybody else plays on, and the place in the room can still be given up. What the account did is kept. */
    await yes(guest, 'PUT', 'rooms/ABC234/p/u-guest', room); await yes(ann, 'PUT', 'rooms/ABC234/p/u-ann', { ...room, n: 'Ann_7' }); await yes(ben, 'DELETE', at);
    await yes(ben, 'PUT', 'saves/u-ben', { d: '{}', t: NOW }); await yes(ben, 'GET', 'saves/u-ben');
    await yes(zoe, 'DELETE', 'bans/ben'); await yes(ben, 'PUT', at, { ...room, n: 'Ben' }); await yes(ben, 'PUT', 'board/ben', row('Ben', 700));
    await no(zoe, 'PUT', 'bans/zoe', true); await no(zoe, 'PUT', 'bans/x', true); await no(zoe, 'PUT', 'bans/ben', 'yes');
  });
  await t.test('only the super admin adds more super admins', async () => {
    const at = 'staff/chiefs/max';
    for (const who of [ann, max, ben, guest, null]) await no(who, 'PUT', at, true);
    await no(zoe, 'PUT', 'staff/chiefs/zoe', true); await no(zoe, 'PUT', at, 'yes'); await no(zoe, 'PUT', 'staff/chiefs/X!', true);
    await yes(ben, 'PUT', 'staff/admins/ben', A); await no(max, 'GET', 'staff/chiefs'); await yes(max, 'GET', at); await no(max, 'GET', 'staff/owner/n');
    await yes(zoe, 'PATCH', '', { [at]: true, 'staff/barred/max': null });
    /* What an added one may do. */
    for (const p of ['staff/chiefs', 'staff/admins', 'staff/barred', 'staff/owner/n', 'gifts', 'people', 'bans']) await yes(max, 'GET', p);
    await yes(max, 'PUT', 'gifts/ben/arx', gift('max')); await yes(max, 'PUT', 'staff/on', false); await yes(max, 'PUT', 'gifts/ben/arx', gift('max')); await yes(max, 'PUT', 'staff/on', true);
    await yes(max, 'PATCH', '', { 'bans/ben': true, 'board/ben': null }); await no(ben, 'PUT', 'board/ben', row('Ben', 700)); await yes(max, 'DELETE', 'bans/ben'); await yes(ben, 'PUT', 'board/ben', row('Ben', 700));
    await yes(max, 'PUT', 'staff/barred/ben', true); await no(ben, 'GET', 'gifts');
    /* And what stays with the owner. */
    await no(max, 'DELETE', 'staff/barred/ben'); await yes(zoe, 'DELETE', 'staff/barred/ben');
    await no(max, 'PUT', 'staff/chiefs/ann_7', true); await no(max, 'PUT', at, true); await no(max, 'DELETE', at); await no(max, 'DELETE', 'staff/chiefs');
    await no(max, 'GET', 'staff/owner'); await no(max, 'PUT', 'staff/owner', S('max')); await no(max, 'PUT', 'staff/owner', S('zoe')); await no(max, 'DELETE', 'staff/owner'); await no(max, 'DELETE', 'staff');
    await yes(zoe, 'PUT', 'board/zoe', row('Zoe', 500)); await no(max, 'PUT', 'bans/zoe', true); await no(max, 'PUT', 'staff/barred/zoe', true); await no(max, 'DELETE', 'board/zoe'); await no(max, 'PUT', 'bans/max', true);
    await yes(zoe, 'PUT', 'staff/chiefs/ann_7', true); await no(max, 'PUT', 'bans/ann_7', true); await no(max, 'PUT', 'staff/barred/ann_7', true); await no(zoe, 'PUT', 'bans/ann_7', true); await no(max, 'DELETE', 'staff/chiefs/ann_7');
    /* Taken away again: nobody special any more. */
    await yes(zoe, 'DELETE', at); await yes(zoe, 'DELETE', 'staff/chiefs/ann_7'); await yes(zoe, 'PUT', 'bans/ann_7', true); await no(zoe, 'PUT', 'staff/chiefs/ann_7', true); await yes(zoe, 'DELETE', 'bans/ann_7');
    for (const p of ['staff/chiefs', 'staff/admins', 'gifts', 'bans']) await no(max, 'GET', p);
    await no(max, 'PUT', 'bans/ben', true); await no(max, 'PUT', 'staff/on', false); await no(max, 'PUT', 'gifts/ben/arx', gift('max'));
  });
  /* ---------- version 2.7 ---------- */
  await t.test('events: a super admin starts them, everybody sees them', async () => {
    const ev = (by, u = Date.now() + 36e5) => ({ u, by, t: NOW });
    for (const [who, n] of [[ann, 'ann_7'], [ben, 'ben'], [guest, 'guest'], [null, 'x'], [max, 'max']]) await no(who, 'PUT', 'events/coins', ev(n));
    await yes(zoe, 'PUT', 'events/coins', ev('zoe')); await yes(null, 'GET', 'events'); await yes(guest, 'GET', 'events'); await yes(zoe, 'PUT', 'events/newyear', ev('zoe')); await yes(zoe, 'PUT', 'events/noparty', ev('zoe', Date.now() + 864e5 * 5)); await yes(zoe, 'DELETE', 'events/newyear');
    await no(zoe, 'PUT', 'events/coins', ev('ben')); await no(zoe, 'PUT', 'events/coins', ev('zoe', Date.now() - 5000)); await no(zoe, 'PUT', 'events/coins', ev('zoe', Date.now() + 864e5 * 30)); await no(zoe, 'PUT', 'events/Other1', ev('zoe')); await no(zoe, 'PUT', 'events/moon', { ...ev('zoe'), x: 1 });
    await yes(zoe, 'PUT', 'staff/chiefs/max', true); await yes(max, 'PUT', 'events/boss', ev('max')); await yes(max, 'DELETE', 'events/coins'); await no(ann, 'DELETE', 'events/boss');
  });
  await t.test('maps: only super admins make them, everybody can play them', async () => {
    const both = (id, by, v = 1, d = '{}') => ({ ['maps/' + id]: { n: 'My town', by, b: 'arena', v, t: NOW }, ['mapdata/' + id]: d }), gone = (id) => ({ ['maps/' + id]: null, ['mapdata/' + id]: null });
    for (const [who, n] of [[ann, 'ann_7'], [ben, 'ben'], [guest, 'guest'], [null, 'x']]) await no(who, 'PATCH', '', both('ABCDEF', n));
    await yes(max, 'PATCH', '', both('ABCDEF', 'max')); await yes(null, 'GET', 'maps'); await yes(guest, 'GET', 'mapdata/ABCDEF'); await no(ann, 'GET', 'mapdata');
    await no(max, 'PATCH', '', both('ABCDEF', 'max')); await yes(max, 'PATCH', '', both('ABCDEF', 'max', 2));
    for (const bad of [both('ABCDE', 'max'), both('ABCDE1', 'max'), both('GHJKLM', 'zoe'), both('GHJKLM', 'max', 1, 'x'.repeat(8001)), both('GHJKLM', 'max', 1, 5), { 'maps/GHJKLM': both('GHJKLM', 'max')['maps/GHJKLM'] }, { 'mapdata/GHJKLM': '{}' }]) await no(max, 'PATCH', '', bad);
    await yes(zoe, 'PATCH', '', both('GHJKLM', 'zoe'));
    await no(max, 'PATCH', '', both('GHJKLM', 'max', 2)); await no(max, 'PATCH', '', gone('GHJKLM')); await no(max, 'PUT', 'mapdata/GHJKLM', '[]'); await no(ann, 'PATCH', '', gone('ABCDEF'));
    await yes(zoe, 'PATCH', '', both('ABCDEF', 'max', 3)); await yes(max, 'PATCH', '', gone('ABCDEF')); await yes(zoe, 'PATCH', '', gone('GHJKLM'));
  });
  await t.test('friends: both have to want it, and only friends see you and can invite you', async () => {
    const f = (n) => ({ n, t: NOW }), inv = (n, c = 'ABC234') => ({ n, c, t: NOW });
    await yes(ann, 'PUT', 'people/ann_7', { n: 'Ann_7', t: NOW }); await yes(ann, 'PUT', 'online/ann_7', { s: 1, t: NOW }); await yes(ben, 'PUT', 'online/ben', { s: 0, t: NOW });
    await no(ben, 'PUT', 'online/ann_7', { s: 1, t: NOW }); await no(guest, 'PUT', 'online/guest', { s: 1, t: NOW }); await no(ann, 'PUT', 'online/ann_7', { s: 1, t: 5 }); await no(ann, 'PUT', 'online/ann_7', { s: 'ABC234', t: NOW });
    await no(ann, 'GET', 'online/ben'); await no(ann, 'GET', 'online');
    await no(ann, 'PUT', 'mail/ben/i/ann_7', inv('Ann_7'));
    await yes(ann, 'PATCH', '', { 'friends/ann_7/ben': f('Ben'), 'mail/ben/a/ann_7': f('Ann_7') });
    await no(ann, 'PUT', 'mail/ben/i/ann_7', inv('Ann_7')); await no(ann, 'GET', 'online/ben');
    await no(max, 'PUT', 'mail/ben/a/ann_7', f('Ann_7')); await no(max, 'PUT', 'mail/ben/a/max', f('Ben')); await no(guest, 'PUT', 'mail/ben/a/guest', f('guest')); await no(ann, 'PUT', 'mail/nobody/a/ann_7', f('Ann_7')); await no(ann, 'PUT', 'mail/ann_7/a/ann_7', f('Ann_7'));
    await no(ann, 'PUT', 'friends/ben/ann_7', f('Ann_7')); await no(ann, 'GET', 'friends/ben'); await no(ann, 'GET', 'mail/ben'); await yes(ben, 'GET', 'mail/ben');
    await yes(ben, 'PATCH', '', { 'friends/ben/ann_7': f('Ann_7'), 'mail/ben/a/ann_7': null });
    await yes(ann, 'GET', 'online/ben'); await yes(ben, 'GET', 'online/ann_7'); await no(max, 'GET', 'online/ben'); await yes(ann, 'GET', 'friends/ben/ann_7');
    await yes(ann, 'PUT', 'mail/ben/i/ann_7', inv('Ann_7')); await no(ann, 'PUT', 'mail/ben/i/ann_7', inv('Ann_7', 'nope')); await no(max, 'PUT', 'mail/ben/i/max', inv('max')); await yes(ben, 'DELETE', 'mail/ben/i/ann_7');
    await yes(ben, 'DELETE', 'friends/ben/ann_7'); await no(ann, 'GET', 'online/ben'); await no(ann, 'PUT', 'mail/ben/i/ann_7', inv('Ann_7'));
    await yes(zoe, 'PUT', 'bans/ann_7', true); await no(ann, 'PUT', 'mail/ben/a/ann_7', f('Ann_7')); await yes(zoe, 'DELETE', 'bans/ann_7');
  });
  await t.test('a rescue code: the account writes it, and only who knows it can read it', async () => {
    const k = 'a'.repeat(64), k2 = 'b'.repeat(64), box = { c: 'x'.repeat(60), t: NOW };
    await yes(ann, 'PUT', 'rescue/ann_7', { [k]: box }); await yes(null, 'GET', 'rescue/ann_7/' + k); await yes(ann, 'GET', 'rescue/ann_7');
    for (const who of [ben, guest, null, max, zoe]) { await no(who, 'GET', 'rescue/ann_7'); await no(who, 'GET', 'rescue'); await no(who, 'PUT', 'rescue/ann_7', { [k2]: box }); await no(who, 'DELETE', 'rescue/ann_7'); }
    await yes(ann, 'PUT', 'rescue/ann_7', { [k2]: box }); assert.equal(await (await fetch(`http://${HOST}/rescue/ann_7/${k}.json?ns=${DB}`)).json(), null);
    await no(ann, 'PUT', 'rescue/ann_7', { short: box }); await no(ann, 'PUT', 'rescue/ann_7', { [k]: { c: 'y'.repeat(700), t: NOW } });
  });
  /* ---------- version 2.9 ---------- */
  const H = 36e5, own = (at, v) => call('owner', 'PUT', at, v), get = async (at) => (await fetch(`http://${HOST}/${at}.json?ns=${DB}`, { headers: { Authorization: 'Bearer owner' } })).json(), kim = token('u-kim', 'kim' + AT);
  await t.test('scores that cannot be are refused, and a checked score needs a clock', async () => {
    await own('board', null); await own('staff/admins', null);
    await no(ben, 'PUT', 'board/ben', row('Ben', 5000000, 2)); await no(ben, 'PUT', 'board/ben', row('Ben', 200000, 5)); await yes(ben, 'PUT', 'board/ben', row('Ben', 40000, 5)); await yes(ben, 'PUT', 'board/ben', row('Ben', 1800000, 60));
    await no(kim, 'PUT', 'board/kim', row('Kim', 2000, 2, { v: true })); await yes(kim, 'PUT', 'starts/kim', { t: NOW }); await no(kim, 'PUT', 'starts/ben', { t: NOW }); await no(kim, 'PUT', 'starts/kim', { t: 5 }); await no(kim, 'GET', 'starts/kim');
    await no(kim, 'PUT', 'board/kim', row('Kim', 90000, 9, { v: true })); await no(kim, 'PUT', 'board/kim', row('Kim', 2000, 9, { v: true })); await yes(kim, 'PUT', 'board/kim', row('Kim', 2000, 2, { v: true }));
    await own('starts/kim', { t: Date.now() - 9 * 60000 }); await yes(kim, 'PUT', 'board/kim', row('Kim', 90000, 9, { v: true })); await no(kim, 'PUT', 'board/kim', row('Kim', 99999, 9, { v: 1 }));
    /* What a super admin took off the board does not come back by itself. */
    await no(ann, 'PATCH', '', { 'board/kim': null, 'voided/kim': 90000 }); await yes(max, 'PATCH', '', { 'board/kim': null, 'voided/kim': 90000 });
    await no(kim, 'PUT', 'board/kim', row('Kim', 90000, 9)); await yes(kim, 'GET', 'voided/kim'); await no(ben, 'GET', 'voided/kim'); await no(kim, 'DELETE', 'voided/kim'); await yes(kim, 'PUT', 'board/kim', row('Kim', 90500, 9));
  });
  await t.test('gift codes: a super admin makes them, whoever knows one gets it once', async () => {
    const code = (g, u = Date.now() + H, by = 'zoe') => ({ g, u, by, t: NOW }), take = (k, more) => ({ by: 'ben', k, t: NOW, ...more });
    await own('gifts/ben', null);
    for (const who of [ann, ben, guest, null]) await no(who, 'PUT', 'codes/PARTY50', code({ uzi: true }));
    await yes(zoe, 'PUT', 'codes/PARTY50', code({ uzi: true, 'w-year': true, 'h-crown': true, 'c-abc234': 50 })); await yes(max, 'PUT', 'codes/OLD1', code({ arx: true }, Date.now() + 1500, 'max'));
    for (const bad of [['codes/abc', code({ uzi: true })], ['codes/PARTY51', code({})], ['codes/PARTY51', code({ uzi: 5 })], ['codes/PARTY51', code({ 'c-abc234': true })], ['codes/PARTY51', code({ uzi: true }, 5)], ['codes/PARTY51', code({ uzi: true }, undefined, 'max')]]) await no(zoe, 'PUT', bad[0], bad[1]);
    await yes(ben, 'GET', 'codes/PARTY50'); await no(ben, 'GET', 'codes'); await no(guest, 'GET', 'codes/PARTY50'); await no(null, 'GET', 'codes/PARTY50'); await yes(zoe, 'GET', 'codes');
    await no(ben, 'PUT', 'gifts/ben/uzi', take('NOPE99')); await no(ben, 'PUT', 'gifts/ben/arx', take('PARTY50')); await no(ben, 'PUT', 'gifts/ben/uzi', { by: 'ben', t: NOW }); await no(ben, 'PUT', 'gifts/ann_7/uzi', take('PARTY50')); await no(ben, 'PUT', 'gifts/ben/uzi', take('PARTY50', { b: 'Hello' }));
    await no(ben, 'PUT', 'gifts/ben/c-abc234', take('PARTY50', { n: 999999 })); await no(ben, 'PUT', 'gifts/ben/c-zzzzzz', take('PARTY50', { n: 50 })); await no(ben, 'PUT', 'gifts/ben/c-abc234', take('PARTY50'));
    await yes(ben, 'PATCH', 'gifts/ben', { uzi: take('PARTY50'), 'w-year': take('PARTY50'), 'h-crown': take('PARTY50'), 'c-abc234': take('PARTY50', { n: 50 }) });
    await no(ben, 'PUT', 'gifts/ben/c-abc234', take('PARTY50', { n: 50 })); await no(ben, 'DELETE', 'gifts/ben/uzi');
    await new Promise((r) => setTimeout(r, 1700)); await no(ben, 'PUT', 'gifts/ben/arx', take('OLD1'));
    await yes(zoe, 'PUT', 'bans/kim', true); await no(kim, 'PUT', 'gifts/kim/uzi', { by: 'kim', k: 'PARTY50', t: NOW }); await yes(zoe, 'DELETE', 'bans/kim');
    await no(ben, 'DELETE', 'codes/PARTY50'); await yes(max, 'DELETE', 'codes/PARTY50'); await no(ann, 'PUT', 'gifts/ann_7/uzi', { by: 'ann_7', k: 'PARTY50', t: NOW, b: 'x' });
  });
  await t.test('gifts to friends: only between friends, and only what is in the parcel', async () => {
    const parcel = (n, g) => ({ n, g, t: NOW }), f = (n) => ({ n, t: 5 });
    await own('friends', { ann_7: { ben: f('Ben') } }); await own('gifts/ben', null);
    await no(ann, 'PUT', 'parcels/ben/ann_7', parcel('Ann_7', 'e-flip'));
    await own('friends', { ann_7: { ben: f('Ben') }, ben: { ann_7: f('Ann_7') } });
    for (const g of ['c-abc234', 'UZI', 'x', 5]) await no(ann, 'PUT', 'parcels/ben/ann_7', parcel('Ann_7', g));
    await no(ann, 'PUT', 'parcels/ben/ann_7', parcel('Max', 'e-flip')); await no(max, 'PUT', 'parcels/ben/ann_7', parcel('Ann_7', 'e-flip')); await no(max, 'PUT', 'parcels/ben/max', parcel('max', 'e-flip'));
    await yes(ann, 'PUT', 'parcels/ben/ann_7', parcel('Ann_7', 'e-flip')); await no(ann, 'PUT', 'parcels/ben/ann_7', parcel('Ann_7', 'e-flip'));
    await yes(ben, 'GET', 'parcels/ben'); await yes(ann, 'GET', 'parcels/ben/ann_7'); await no(ann, 'GET', 'parcels/ben'); await no(max, 'GET', 'parcels/ben/ann_7'); await no(ann, 'DELETE', 'parcels/ben/ann_7');
    await no(ben, 'PUT', 'gifts/ben/arx', { by: 'ben', f: 'ann_7', t: NOW }); await no(ben, 'PUT', 'gifts/ben/e-flip', { by: 'ben', f: 'max', t: NOW }); await no(ben, 'PUT', 'gifts/ben/c-abc234', { by: 'ben', f: 'ann_7', n: 5, t: NOW });
    await yes(ben, 'PATCH', '', { 'gifts/ben/e-flip': { by: 'ben', f: 'ann_7', t: NOW }, 'parcels/ben/ann_7': null }); await no(ben, 'PUT', 'gifts/ben/e-flip', { by: 'ben', f: 'ann_7', t: NOW });
  });
  await t.test('the app file: only the owner puts it online, everybody can get it', async () => {
    const now = (more) => ({ v: '3.9.3', c: 28, n: 12, s: 2349648, h: 'a'.repeat(64), t: NOW, ...more });
    for (const who of [ann, ben, max, guest, null]) { await no(who, 'PUT', 'appfile/now', now()); await no(who, 'PUT', 'appfile/parts/28/0', 'AAAA'); await no(who, 'DELETE', 'appfile'); }
    await yes(zoe, 'PUT', 'appfile/parts/28/0', 'A'.repeat(262144)); await yes(zoe, 'PUT', 'appfile/parts/28/11', 'AAAA'); await yes(zoe, 'PUT', 'appfile/now', now());
    for (const at of ['appfile/now', 'appfile/parts/28/0']) for (const who of [null, guest, ann]) await yes(who, 'GET', at);
    await yes(null, 'GET', 'appfile/parts', undefined, '&shallow=true');
    for (const bad of [{ v: 'new' }, { c: 'x' }, { n: 61 }, { n: 0 }, { s: -1 }, { h: 'abc' }, { t: 5 }, { extra: 1 }, { h: null }]) await no(zoe, 'PUT', 'appfile/now', now(bad));
    await no(zoe, 'PUT', 'appfile/parts/28/1', 'A'.repeat(270001)); await no(zoe, 'PUT', 'appfile/parts/28/1', 7); await no(zoe, 'PUT', 'appfile/parts/x/1', 'AAAA'); await no(zoe, 'PUT', 'appfile/parts/28/100', 'AAAA'); await no(zoe, 'PUT', 'appfile/more', 'AAAA');
    for (const who of [ann, max]) await no(who, 'DELETE', 'appfile/parts/28');
    await yes(zoe, 'DELETE', 'appfile/parts/28'); await yes(zoe, 'DELETE', 'appfile');
  });
  await t.test('news: super admins write it, everybody reads it', async () => {
    const item = (m = 'Hello', u = Date.now() + H) => ({ m, u, t: NOW });
    for (const who of [ann, ben, guest, null]) await no(who, 'PUT', 'news/abcdef', item());
    await yes(zoe, 'PUT', 'news/abcdef', item()); await yes(max, 'PUT', 'news/abcdeg', item('x'.repeat(240))); await yes(null, 'GET', 'news');
    for (const bad of [item(''), item('x'.repeat(241)), item('a', 5), item('a', Date.now() + 864e5 * 99), { ...item(), by: 'zoe' }]) await no(zoe, 'PUT', 'news/abcdeh', bad);
    await no(ann, 'DELETE', 'news/abcdef'); await yes(max, 'DELETE', 'news/abcdef');
  });
  await t.test('questions: super admins ask, every account has one vote', async () => {
    const PLUS = { '.sv': { increment: 1 } }, ask = (more) => ({ q: 'Which map next?', a: { a: 'A zoo', b: 'A farm' }, u: Date.now() + H, t: NOW, ...more }), at = 'asks/quest1', vote = (n, k, id = 'quest1') => ({ [`voted/${id}/${n}`]: k, [`asks/${id}/n/${k}`]: PLUS });
    for (const who of [ann, ben, guest, null]) await no(who, 'PUT', at, ask());
    for (const bad of [{ q: '' }, { q: 'x'.repeat(121) }, { a: { a: 'One' } }, { a: { a: 'One', b: 'x'.repeat(31) } }, { a: { a: 'One', b: 'Two', e: 'Five' } }, { u: Date.now() + 864e5 * 40 }, { t: 5 }, { n: { a: 7 } }, { by: 'zoe' }]) await no(zoe, 'PUT', at, ask(bad));
    await yes(zoe, 'PUT', at, ask()); await yes(max, 'PUT', 'asks/quest2', ask({ a: { a: '1', b: '2', c: '3', d: '4' } })); await yes(null, 'GET', 'asks');
    /* The vote and the number go together, one step at a time. */
    await no(ann, 'PUT', 'voted/quest1/ann_7', 'a'); await no(ann, 'PUT', at + '/n/a', 1); await no(ann, 'PUT', at + '/n/a', PLUS); await no(ann, 'PATCH', '', vote('ann_7', 'c')); await no(ann, 'PATCH', '', vote('ben', 'a')); await no(guest, 'PATCH', '', vote('ann_7', 'a')); await no(null, 'PATCH', '', vote('ann_7', 'a'));
    await no(ann, 'PATCH', '', { 'voted/quest1/ann_7': 'a', 'asks/quest1/n/a': 5 }); await no(ann, 'PATCH', '', { 'voted/quest1/ann_7': 'a', 'asks/quest1/n/b': PLUS }); await no(ann, 'PATCH', '', { ...vote('ann_7', 'a'), 'asks/quest1/n/b': PLUS }); await no(ann, 'PATCH', '', { ...vote('ann_7', 'a'), 'asks/quest2/n/a': PLUS });
    await yes(ann, 'PATCH', '', vote('ann_7', 'a')); await yes(ben, 'PATCH', '', vote('ben', 'a')); await yes(zoe, 'PATCH', '', vote('zoe', 'b')); await yes(ann, 'PATCH', '', vote('ann_7', 'd', 'quest2'));
    for (const k of ['a', 'b']) await no(ann, 'PATCH', '', vote('ann_7', k)); await no(ann, 'DELETE', 'voted/quest1/ann_7'); await no(ann, 'DELETE', at + '/n/a'); await no(zoe, 'PUT', at + '/n/a', 50);
    assert.deepEqual(await get('asks/quest1/n'), { a: 2, b: 1 });
    /* Nobody sees what somebody else voted. */
    await yes(ann, 'GET', 'voted/quest1/ann_7'); for (const who of [ben, zoe, guest, null]) { await no(who, 'GET', 'voted/quest1/ann_7'); await no(who, 'GET', 'voted/quest1'); }
    await own('bans', { cat: { by: 'zoe', t: 5 } }); await no(token('u-cat', 'cat' + AT), 'PATCH', '', vote('cat', 'a')); await own('bans', null);
    /* Ending it keeps the votes. After that nobody can vote any more. */
    await no(ann, 'PUT', at + '/u', NOW); await yes(max, 'PUT', at + '/u', NOW); await no(token('u-dan', 'dan' + AT), 'PATCH', '', vote('dan', 'a')); assert.deepEqual(await get('asks/quest1/n'), { a: 2, b: 1 });
    await no(ann, 'PATCH', '', { 'asks/quest1': null, 'voted/quest1': null }); await yes(max, 'PATCH', '', { 'asks/quest1': null, 'voted/quest1': null }); await yes(zoe, 'PATCH', '', { 'asks/quest2': null, 'voted/quest2': null });
  });
  await t.test('numbers: only counts, in small steps, for today, and only the owner reads them', async () => {
    const day = Math.floor(Date.now() / 864e5), up = (n = 1) => ({ '.sv': { increment: n } }), at = (d = day) => 'numbers/' + d, put = (more, d = day) => ({ d, ...more });
    for (const who of [null, guest, ann]) await yes(who, 'PATCH', at(), put({ p: up(), g: up(), 'm/arena': up(), 'k/fight': up() }));
    await yes(null, 'PATCH', at(), put({ n: up(), g: up(4), 'm/moon': up(3), 'm/made': up(), 'k/duel': up(4) })); await yes(null, 'PATCH', at(day - 1), put({ g: up() }, day - 1));
    assert.deepEqual(await get(at()), { d: day, p: 3, n: 1, g: 7, m: { arena: 3, moon: 3, made: 1 }, k: { fight: 3, duel: 4 } });
    for (const bad of [{ p: up(2) }, { p: 1 }, { p: up(-1) }, { g: up(51) }, { g: up(0.5) }, { g: null }, { 'm/arena': null }, { 'm/Arena 1': up() }, { 'm/a': up() }, { 'x': up() }, { 'm/arena': 'lots' }, { d: day + 1 }]) await no(ann, 'PATCH', at(), put(bad));
    for (const d of [day - 3, day + 1]) await no(null, 'PATCH', at(d), put({ g: up() }, d)); await no(null, 'PATCH', at(day - 3), put({ g: up() })); await no(ann, 'PUT', at(), put({ g: 8 })); await no(ann, 'PUT', at() + '/m', { arena: 4 }); await no(ann, 'DELETE', at());
    for (const who of [null, guest, ann, max]) { await no(who, 'GET', 'numbers'); await no(who, 'GET', at()); } await yes(zoe, 'GET', 'numbers');
    await no(max, 'DELETE', at()); await yes(zoe, 'DELETE', at()); await yes(zoe, 'DELETE', at(day - 1));
  });
  await t.test('tournaments: the server times every run, and only the winner gets the prize', async () => {
    const cup = (u = Date.now() + H, more) => ({ n: 'Sunday cup', w: 'neon', a: NOW, u, g: { 'j-space': true, 'c-cup234': 500 }, t: NOW, ...more }), at = 'cups/cup234', run = 'runs/cup234/', prize = (more) => ({ by: 'ben', c: 'cup234', t: NOW, ...more });
    for (const who of [ann, ben, guest, null]) await no(who, 'PUT', at, cup());
    await yes(zoe, 'PUT', at, cup()); await yes(null, 'GET', 'cups'); for (const bad of [cup(Date.now() + 864e5 * 15), cup(undefined, { n: '' }), cup(undefined, { w: 'Neon 2' }), cup(undefined, { g: {} }), cup(undefined, { a: 5 })]) await no(zoe, 'PUT', 'cups/cup235', bad);
    const score = (k, n, s, w) => ({ [run + k + '/s']: s, [run + k + '/w']: w, [run + k + '/t']: NOW, [at + '/top']: { k, n, s } });
    await no(ben, 'PATCH', '', score('ben', 'Ben', 500, 1)); await no(ben, 'PATCH', 'runs/nocup1/ben', { n: 'Ben', a: NOW }); await no(ben, 'PATCH', run + 'ben', { n: 'Ben', a: 5 }); await no(ben, 'PATCH', run + 'kim', { n: 'Kim', a: NOW });
    await yes(ben, 'PATCH', run + 'ben', { n: 'Ben', a: NOW }); await no(ben, 'PATCH', '', score('ben', 'Ben', 60000, 8)); await yes(ben, 'PATCH', '', score('ben', 'Ben', 900, 1));
    /* The best score and the list have to say the same. */
    await no(ben, 'PUT', at + '/top', { k: 'ben', n: 'Ben', s: 5000 }); await no(ben, 'PUT', at + '/top', { k: 'kim', n: 'Kim', s: 950 }); await no(ben, 'DELETE', at + '/top');
    await own(run + 'kim', { n: 'Kim', a: Date.now() - 8 * 60000 }); await yes(kim, 'PATCH', '', score('kim', 'Kim', 60000, 8)); await no(ben, 'PATCH', '', score('ben', 'Ben', 950, 1)); await yes(ben, 'PATCH', run + 'ben', { s: 950, w: 1, t: NOW });
    await yes(ben, 'PATCH', run + 'ben', { n: 'Ben', a: NOW }); await yes(null, 'GET', 'runs/cup234', undefined, '&orderBy="s"&limitToLast=50'); await no(null, 'GET', 'runs/cup234');
    /* Not before it is over, and only for the one at the top. */
    await no(kim, 'PATCH', 'gifts/kim', { 'j-space': prize({ by: 'kim' }) }); await own(at + '/u', Date.now() - 700000); await no(ben, 'PATCH', 'gifts/ben', { 'j-space': prize() }); await no(kim, 'PATCH', 'gifts/kim', { arx: prize({ by: 'kim' }) }); await no(kim, 'PATCH', 'gifts/kim', { 'c-cup234': prize({ by: 'kim', n: 9999 }) });
    await yes(kim, 'PATCH', 'gifts/kim', { 'j-space': prize({ by: 'kim' }), 'c-cup234': prize({ by: 'kim', n: 500 }) }); await no(kim, 'PATCH', run + 'kim', { s: 70000, w: 8, t: NOW }); await no(kim, 'PATCH', run + 'kim', { n: 'Kim', a: NOW });
    /* A super admin takes a false score out, and the next one is at the top. */
    await no(ben, 'DELETE', run + 'kim'); await yes(zoe, 'PATCH', '', { [run + 'kim']: null, [at + '/top']: { k: 'ben', n: 'Ben', s: 950 } }); await no(ann, 'DELETE', at); await yes(zoe, 'PATCH', '', { [at]: null, 'runs/cup234': null });
  });
  await t.test('clans: made, joined, left, and always counted right', async () => {
    const N = { ann_7: 'Ann_7', ben: 'Ben', kim: 'Kim', max: 'max' }, me = (k, s = 0) => ({ n: N[k], s, t: NOW }), c = 'red_foxes';
    await own('board', { ann_7: { n: 'Ann_7', s: 1000, w: 3, t: 1 }, kim: { n: 'Kim', s: 500, w: 2, t: 1 } }); await own('friends', null);
    const make = (k, s, id = c, n = 'Red Foxes', more) => ({ ['clans/' + id]: { n, c: 3, o: k, l: false, k: 1, s, x: k, t: NOW, ...more }, [`members/${id}/${k}`]: me(k, s), ['clanof/' + k]: id });
    const join = (k, count, sum, s = 0) => ({ [`clans/${c}/k`]: count, [`clans/${c}/s`]: sum, [`clans/${c}/x`]: k, [`clans/${c}/t`]: NOW, [`members/${c}/${k}`]: me(k, s), ['clanof/' + k]: c });
    const leave = (k, count, sum, more) => ({ [`clans/${c}/k`]: count, [`clans/${c}/s`]: sum, [`clans/${c}/x`]: k, [`clans/${c}/t`]: NOW, [`members/${c}/${k}`]: null, ['clanof/' + k]: null, ...more });
    for (const bad of [make('ann_7', 999), make('ann_7', 1000, 'other'), make('ann_7', 1000, c, 'Red!Foxes'), make('ann_7', 1000, c, undefined, { k: 2 }), make('ann_7', 1000, c, undefined, { o: 'ben' }), make('ann_7', 1000, c, undefined, { c: 99 }), { ['clans/' + c]: make('ann_7', 1000)['clans/' + c] }]) await no(ann, 'PATCH', '', bad);
    await no(ben, 'PATCH', '', make('ann_7', 1000)); await no(guest, 'PATCH', '', make('ann_7', 1000)); await yes(ann, 'PATCH', '', make('ann_7', 1000)); await no(kim, 'PATCH', '', make('kim', 500)); await no(ann, 'PATCH', '', make('ann_7', 1000, 'second', 'Second'));
    await no(kim, 'PATCH', '', join('kim', 2, 9000, 500)); await no(kim, 'PATCH', '', join('kim', 3, 1500, 500)); await no(kim, 'PATCH', '', join('kim', 2, 10500, 9500)); await no(kim, 'PUT', `members/${c}/kim`, me('kim', 500)); await no(ben, 'PATCH', '', join('kim', 2, 1500, 500));
    await yes(kim, 'PATCH', '', join('kim', 2, 1500, 500)); await yes(null, 'GET', 'clans', undefined, '&orderBy="s"&limitToLast=50'); await no(null, 'GET', 'clans'); await yes(ben, 'GET', 'members/' + c); await yes(ben, 'GET', 'clanof/kim');
    /* A better score counts for the clan. */
    await own('board/kim/s', 800); await no(kim, 'PATCH', '', join('kim', 2, 2800, 1800)); await yes(kim, 'PATCH', '', join('kim', 2, 1800, 800)); await no(kim, 'PATCH', 'clans/' + c, { s: 99999, x: 'kim', t: NOW }); await no(kim, 'PATCH', 'clans/' + c, { l: true, x: 'kim', t: NOW }); await no(kim, 'PATCH', 'clans/' + c, { o: 'kim', x: 'kim', t: NOW });
    /* Closed: only friends of the leader come in. */
    await yes(ann, 'PATCH', 'clans/' + c, { l: true, c: 5, x: 'ann_7', t: NOW }); await no(ben, 'PATCH', '', join('ben', 3, 1800)); await own('friends/ann_7/ben', { n: 'Ben', t: 1 }); await yes(ben, 'PATCH', '', join('ben', 3, 1800));
    /* Out: by yourself, or by the leader. */
    await no(kim, 'PATCH', '', leave('ben', 2, 1800)); await no(ben, 'PATCH', '', leave('ben', 1, 1800)); await no(ben, 'PATCH', '', { ['clanof/ben']: null }); await no(ben, 'DELETE', `members/${c}/ben`); await yes(ben, 'PATCH', '', leave('ben', 2, 1800)); assert.equal(await get('clanof/ben'), null);
    await no(ann, 'PATCH', '', leave('ann_7', 1, 800)); await no(ann, 'PATCH', '', leave('ann_7', 1, 800, { [`clans/${c}/o`]: 'ben' })); await yes(ann, 'PATCH', '', leave('ann_7', 1, 800, { [`clans/${c}/o`]: 'kim' })); assert.equal((await get('clans/' + c)).o, 'kim');
    await yes(ann, 'PATCH', '', make('ann_7', 1000, 'second', 'Second')); await no(ann, 'PATCH', '', join('ann_7', 2, 1800, 1000)); await no(ben, 'PATCH', '', { [`clans/${c}`]: null, [`members/${c}/kim`]: null, 'clanof/kim': null });
    await own('friends/kim/ben', { n: 'Ben', t: 1 }); await yes(ben, 'PATCH', '', join('ben', 2, 800)); await no(kim, 'PATCH', '', { [`clans/${c}`]: null, [`members/${c}`]: null, 'clanof/kim': null }); await yes(kim, 'PATCH', '', leave('ben', 1, 800)); await yes(kim, 'PATCH', '', { [`clans/${c}`]: null, [`members/${c}/kim`]: null, 'clanof/kim': null });
    await yes(zoe, 'PATCH', '', { 'clans/second': null, 'members/second': null, 'clanof/ann_7': null }); assert.equal(await get('clans'), null); assert.equal(await get('members'), null); assert.equal(await get('clanof'), null);
    await yes(zoe, 'PUT', 'bans/kim', true); await no(kim, 'PATCH', '', make('kim', 800)); await yes(zoe, 'DELETE', 'bans/kim');
  });
  await t.test('a clan is full at twenty', async () => {
    const all = Object.fromEntries(Array.from({ length: 20 }, (q, i) => ['p' + (100 + i), { n: 'p' + (100 + i), s: 0, t: 1 }]));
    await own('clans/big', { n: 'Big', c: 1, o: 'p100', l: false, k: 20, s: 0, x: 'p100', t: 1 }); await own('members/big', all);
    await no(ben, 'PATCH', '', { 'clans/big/k': 21, 'clans/big/s': 0, 'clans/big/x': 'ben', 'clans/big/t': NOW, 'members/big/ben': { n: 'Ben', s: 0, t: NOW }, 'clanof/ben': 'big' });
    await own('clans', null); await own('members', null);
  });
  await t.test('reports: once a day about a player, only super admins read them', async () => {
    const rep = (n, r = 1) => ({ r, n, t: NOW });
    await own('people/ben', { n: 'Ben', t: 1 }); await yes(ann, 'PUT', 'reports/ben/ann_7', rep('Ann_7')); await no(ann, 'PUT', 'reports/ben/ann_7', rep('Ann_7'));
    await no(ann, 'PUT', 'reports/nobody1/ann_7', rep('Ann_7')); await no(ben, 'PUT', 'reports/ben/ben', rep('Ben')); await no(kim, 'PUT', 'reports/ben/max', rep('max')); await no(guest, 'PUT', 'reports/ben/guest', rep('guest')); await no(kim, 'PUT', 'reports/ben/kim', rep('Kim', 9)); await no(kim, 'PUT', 'reports/ben/kim', { ...rep('Kim'), m: 'text' });
    for (const who of [ann, ben, guest, null]) { await no(who, 'GET', 'reports'); await no(who, 'GET', 'reports/ben'); await no(who, 'DELETE', 'reports/ben'); }
    await yes(zoe, 'GET', 'reports'); await yes(max, 'DELETE', 'reports/ben');
  });
  await t.test('clan battles: only leaders begin one, and every score is timed', async () => {
    const id = 'mjrwy00qabc', D = 864e5, ago = (ms) => Date.now() - ms, lou = token('u-lou', 'lou' + AT), ask = (more) => ({ a: 'red_foxes', b: 'owls', n: 'Red Foxes', m: 'Owls', c: 3, e: 7, t: NOW, ...more }), at = 'wars/' + id;
    const clan = (n, o, k = 2) => ({ n, c: 3, o, l: false, k, s: 0, x: o, t: 1 });
    await own('clans', { red_foxes: clan('Red Foxes', 'ann_7'), owls: clan('Owls', 'ben') }); await own('clanof', { ann_7: 'red_foxes', kim: 'red_foxes', ben: 'owls' });
    /* A challenge comes from the leader, about clans that exist. */
    for (const who of [ben, kim, guest, null]) await no(who, 'PUT', at, ask());
    for (const bad of [ask({ g: NOW }), ask({ b: 'red_foxes', m: 'Red Foxes' }), ask({ b: 'nobody' }), ask({ m: 'Owl' }), ask({ n: 'Foxes' }), ask({ c: 12 }), ask({ t: 5 }), ask({ r: 9000 }), ask({ x: 1 }), ask({ a: 'owls', n: 'Owls' })]) await no(ann, 'PUT', at, bad);
    await no(ann, 'PUT', 'wars/short', ask()); await yes(ann, 'PUT', at, ask()); await no(ann, 'PUT', at, ask());
    await yes(ben, 'GET', 'wars', undefined, '&orderBy="b"&equalTo="owls"&limitToLast=5'); await no(ben, 'GET', 'wars'); await no(null, 'GET', 'wars', undefined, '&orderBy="b"&equalTo="owls"&limitToLast=5');
    /* No score before it is on, and only the other leader can say yes. */
    const hit = (n, c, s, w = 3, more) => ({ n, c, s, w, t: NOW, ...more }), h = 'hits/' + id + '/';
    await yes(kim, 'PUT', 'starts/kim', { t: NOW }); await no(kim, 'PUT', h + 'kim', hit('Kim', 'red_foxes', 900));
    for (const who of [ann, kim, guest]) await no(who, 'PATCH', at, { g: NOW });
    await no(ben, 'PATCH', at, { g: Date.now() - 5000 }); await no(ben, 'PATCH', at, { g: NOW, c: 9 }); await own(at + '/t', ago(4 * D)); await no(ben, 'PATCH', at, { g: NOW }); await own(at + '/t', ago(1000)); await yes(ben, 'PATCH', at, { g: NOW });
    await no(ben, 'PATCH', at, { g: NOW }); await no(ben, 'DELETE', at); await no(ann, 'DELETE', at);
    /* The run has to begin after that, and the clock of the database counts. */
    await own('starts/kim', { t: ago(60000) }); await no(kim, 'PUT', h + 'kim', hit('Kim', 'red_foxes', 900)); await own(at + '/g', ago(10 * 60000)); await no(kim, 'PUT', h + 'kim', hit('Kim', 'red_foxes', 60000)); await yes(kim, 'PUT', h + 'kim', hit('Kim', 'red_foxes', 40000));
    await no(kim, 'PUT', h + 'kim', hit('Kim', 'red_foxes', 39000)); await no(kim, 'PUT', h + 'kim', hit('Kim', 'owls', 41000)); await no(kim, 'PUT', h + 'ben', hit('Ben', 'owls', 900)); await no(kim, 'PATCH', h + 'kim', { d: true, t: NOW }); await no(kim, 'DELETE', h + 'kim');
    await yes(lou, 'PUT', 'starts/lou', { t: NOW }); await no(lou, 'PUT', h + 'lou', hit('Lou', 'owls', 500)); await yes(ben, 'PUT', 'starts/ben', { t: NOW }); await no(ben, 'PUT', h + 'ben', hit('Ben', 'red_foxes', 500)); await yes(ben, 'PUT', h + 'ben', hit('Ben', 'owls', 500));
    await yes(ann, 'GET', 'hits/' + id, undefined, '&orderBy="s"&limitToLast=100'); await no(ann, 'GET', 'hits/' + id); await no(null, 'GET', 'hits/' + id, undefined, '&orderBy="s"&limitToLast=100');
    /* The time is up: no more scores, and everybody takes the prize once. */
    await own(at + '/g', ago(2 * D + 11 * 60000)); await no(kim, 'PATCH', h + 'kim', { s: 41000, w: 3, t: NOW }); await yes(kim, 'PATCH', h + 'kim', { d: true, t: NOW }); await no(kim, 'PATCH', h + 'kim', { d: true, t: NOW }); await no(kim, 'PATCH', h + 'kim', { d: null, t: NOW }); await no(kim, 'PATCH', h + 'ben', { d: true, t: NOW });
    await no(ann, 'DELETE', at); await yes(zoe, 'DELETE', h + 'kim'); await yes(zoe, 'PATCH', '', { [at]: null, ['hits/' + id]: null });
    /* Taken back, or said no to. And against the robots it is on at once. */
    await yes(ann, 'PUT', at, ask()); await no(kim, 'DELETE', at); await yes(ben, 'DELETE', at); await yes(ann, 'PUT', at, ask()); await yes(ann, 'DELETE', at);
    const bots = (more) => ask({ b: '-', m: 'Robots', e: 10, l: 1, r: 12000, g: NOW, ...more });
    for (const bad of [bots({ g: null }), bots({ r: 5 }), bots({ r: null }), bots({ l: 3 }), bots({ m: 'Owls' })]) await no(ann, 'PUT', at, bad); await no(kim, 'PUT', at, bots()); await yes(ann, 'PUT', at, bots());
    await yes(zoe, 'PUT', 'bans/ann_7', true); await no(ann, 'PUT', 'wars/mjrwy00qabd', bots()); await yes(zoe, 'DELETE', 'bans/ann_7'); await own('wars', null); await own('hits', null); await own('clans', null); await own('clanof', null);
  });
  await t.test('what others see of a player, and the rarest things, that only the owner gives', async () => {
    const card = (n, more) => ({ n, l: 3, g: 'rifle', m: 2, k: 500, q: 900, j: 12, t: NOW, ...more });
    await yes(ben, 'PUT', 'cards/ben', card('Ben', { h: 'h-crown', p: 'k-wings' })); await yes(null, 'GET', 'cards/ben'); await no(null, 'GET', 'cards'); await no(ann, 'PUT', 'cards/ben', card('Ben')); await no(guest, 'PUT', 'cards/ben', card('Ben'));
    for (const bad of [{ l: 26 }, { l: 27 }, { h: 'h-glow' }, { p: 'k-glow' }, { l: -1 }, { m: 6 }, { h: 'crown' }, { k: 1.5 }, { more: 1 }, { n: 'Ann_7' }, { t: 5 }]) await no(ben, 'PUT', 'cards/ben', card('Ben', bad));
    /* The owner of the game is a player like everybody else, and wears them. */
    await yes(zoe, 'PUT', 'cards/zoe', card('Zoe', { l: 26, h: 'h-glow', p: 'k-glow' })); await yes(ann, 'GET', 'cards/zoe');
    const gift = (by, more) => ({ by, t: NOW, ...more }), RARE = ['s-glow', 'j-glow', 'h-glow', 'k-glow', 'w-glow', 'e-glow', 'e-aura'];
    await yes(zoe, 'PUT', 'staff/chiefs/max', true);
    for (const id of RARE) { for (const [who, by] of [[max, 'max'], [ann, 'ann_7'], [ben, 'ben'], [guest, 'ben']]) await no(who, 'PUT', 'gifts/ben/' + id, gift(by)); await yes(zoe, 'PUT', 'gifts/ben/' + id, gift('zoe')); await no(max, 'DELETE', 'gifts/ben/' + id); }
    await yes(max, 'PUT', 'gifts/ben/e-flip', gift('max')); await yes(max, 'DELETE', 'gifts/ben/e-flip');
    await yes(ben, 'PUT', 'cards/ben', card('Ben', { l: 26, h: 'h-glow', p: 'k-glow' })); await yes(zoe, 'DELETE', 'gifts/ben/h-glow'); await no(ben, 'PUT', 'cards/ben', card('Ben', { h: 'h-glow' }));
    /* In no code, no tournament and no parcel, not even from the owner. */
    await no(zoe, 'PUT', 'codes/GLOW99', { g: { 'h-glow': true }, u: Date.now() + 36e5, by: 'zoe', t: NOW }); await no(zoe, 'PUT', 'cups/cup777', { n: 'Glow cup', w: 'neon', a: NOW, u: Date.now() + 36e5, g: { 'e-aura': true }, t: NOW });
    await own('friends', { ben: { ann_7: { n: 'Ann_7', t: 1 } }, ann_7: { ben: { n: 'Ben', t: 1 } } }); await no(ben, 'PUT', 'parcels/ann_7/ben', { n: 'Ben', g: 'h-glow', t: NOW }); await yes(ben, 'PUT', 'parcels/ann_7/ben', { n: 'Ben', g: 'h-crown', t: NOW });
    await yes(zoe, 'PUT', 'bans/ben', true); await no(ben, 'PUT', 'cards/ben', card('Ben')); await yes(zoe, 'DELETE', 'bans/ben'); await own('parcels', null); await own('gifts', null); await own('staff/chiefs', null);
  });
  await t.test('the owner is a normal player too, and friends can look on', async () => {
    await own('friends', null); await own('people', { zoe: { n: 'Zoe', t: 1 }, ben: { n: 'Ben', t: 1 } });
    await yes(ben, 'PUT', 'friends/ben/zoe', { n: 'Zoe', t: NOW }); await yes(ben, 'PUT', 'mail/zoe/a/ben', { n: 'Ben', t: NOW }); await no(ben, 'PUT', 'mail/zoe/w/ben', { n: 'Ben', t: NOW }); await yes(zoe, 'PUT', 'friends/zoe/ben', { n: 'Ben', t: NOW }); await yes(zoe, 'DELETE', 'mail/zoe/a/ben');
    await yes(zoe, 'PUT', 'online/zoe', { t: NOW, s: 2, c: 'ABC234', w: 1 }); await yes(ben, 'GET', 'online/zoe'); await no(ann, 'GET', 'online/zoe'); await no(ben, 'PUT', 'online/zoe', { t: NOW, s: 2 });
    await yes(zoe, 'PUT', 'online/zoe', { t: NOW, s: 1, w: 0 }); for (const bad of [{ c: 'abc' }, { c: 5 }, { w: 2 }, { w: 'x' }, { z: 1 }]) await no(zoe, 'PUT', 'online/zoe', { t: NOW, s: 2, ...bad });
    await yes(ben, 'PUT', 'mail/zoe/i/ben', { n: 'Ben', c: 'ABC234', t: NOW }); await yes(ben, 'PUT', 'mail/zoe/w/ben', { n: 'Ben', t: NOW }); await no(ann, 'PUT', 'mail/zoe/w/ann_7', { n: 'Ann_7', t: NOW }); await no(ben, 'PUT', 'mail/zoe/w/ben', { n: 'Ann_7', t: NOW }); await yes(zoe, 'DELETE', 'mail/zoe/w/ben');
    await yes(zoe, 'PUT', 'rooms/ABC234/p/u-zoe', { d: '{}', t: NOW, n: 'Zoe' }); await yes(ben, 'PUT', 'rooms/ABC234/p/u-ben', { d: '{}', t: NOW, n: 'Ben' }); await yes(ben, 'GET', 'rooms/ABC234/p');
    await yes(zoe, 'PUT', 'board/zoe', row('Zoe', 1200)); await own('friends', null); await own('mail', null);
  });
  await t.test('nothing else opened up', async () => { for (const who of [ann, zoe]) { await no(who, 'GET', ''); await no(who, 'GET', 'saves'); await no(who, 'GET', 'saves/u-ben'); await no(who, 'PUT', 'board/ben', row('Ben', 900)); for (const p of ['starts', 'voided', 'parcels', 'members', 'clanof', 'runs']) await no(who, 'GET', p); } });
});
