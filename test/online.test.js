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
});
