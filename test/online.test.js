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
  await t.test('news: super admins write it, everybody reads it', async () => {
    const item = (m = 'Hello', u = Date.now() + H) => ({ m, u, t: NOW });
    for (const who of [ann, ben, guest, null]) await no(who, 'PUT', 'news/abcdef', item());
    await yes(zoe, 'PUT', 'news/abcdef', item()); await yes(max, 'PUT', 'news/abcdeg', item('x'.repeat(240))); await yes(null, 'GET', 'news');
    for (const bad of [item(''), item('x'.repeat(241)), item('a', 5), item('a', Date.now() + 864e5 * 99), { ...item(), by: 'zoe' }]) await no(zoe, 'PUT', 'news/abcdeh', bad);
    await no(ann, 'DELETE', 'news/abcdef'); await yes(max, 'DELETE', 'news/abcdef');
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
  await t.test('nothing else opened up', async () => { for (const who of [ann, zoe]) { await no(who, 'GET', ''); await no(who, 'GET', 'saves'); await no(who, 'GET', 'saves/u-ben'); await no(who, 'PUT', 'board/ben', row('Ben', 900)); for (const p of ['starts', 'voided', 'parcels', 'members', 'clanof', 'runs']) await no(who, 'GET', p); } });
});
