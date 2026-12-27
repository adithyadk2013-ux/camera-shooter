/* Makes the rules for Firebase with your own two passwords in them, and the one account that is the super admin:
     node tools/rules.js "admin password" "super admin password" "username" > my-rules.txt
   Paste the result in Firebase: Realtime Database, Rules, Publish. Make sure the account exists first.
   Keep that file to yourself. online/database.rules.json has no passwords and no name in it, so with those rules nobody can be an admin. */
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const key = (pass) => createHash('sha256').update('camera-shooter:' + pass).digest('hex');
const [, , admin, boss, who = ''] = process.argv, name = who.toLowerCase();
if (!admin || !boss || admin === boss || !/^[a-z0-9_]{3,12}$/.test(name)) { console.error('Give two different passwords and a username: node tools/rules.js "admin" "super admin" "username"'); process.exit(1); }
const text = fs.readFileSync(path.join(__dirname, '../online/database.rules.json'), 'utf8').replaceAll('ADMIN-KEY', key(admin)).replaceAll('SUPER-KEY', key(boss)).replaceAll('SUPER-NAME', name);
JSON.parse(text);
process.stdout.write(text);
