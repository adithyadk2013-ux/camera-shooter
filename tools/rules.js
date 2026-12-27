/* Makes the rules for Firebase with your own two passwords in them:
     node tools/rules.js "admin password" "super admin password" > my-rules.txt
   Paste the result in Firebase: Realtime Database, Rules, Publish.
   Keep that file to yourself. online/database.rules.json has no passwords in it, so with those rules nobody can be an admin. */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const key = (pass) => createHash('sha256').update('camera-shooter:' + pass).digest('hex');
const [, , admin, boss] = process.argv;
if (!admin || !boss || admin === boss) { console.error('Give two different passwords: node tools/rules.js "admin" "super admin"'); process.exit(1); }
const text = fs.readFileSync(path.join(__dirname, '../online/database.rules.json'), 'utf8').replaceAll('ADMIN-KEY', key(admin)).replaceAll('SUPER-KEY', key(boss));
JSON.parse(text);
process.stdout.write(text);
