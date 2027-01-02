# Camera Shooter

A first-person wave shooter with twenty-five maps: a foggy wasteland, a snowed-in railway station, a desert town, a neon city at night, a moon base, a jungle temple, a pirate ship, a theme park at night, a volcano, a haunted castle, a candy land, an underwater base, a shopping mall, a school, a space station, a giant bedroom, a moving train, a haunted hospital, a football stadium, sky islands, a house where you walk on the walls and the ceiling, a time machine, a museum at night, an old gold mine and a pixel world. You can also play in your own room through the camera.
It runs in any browser, can be added to the Home Screen, and has an Android app.

| Folder | What is in it |
|---|---|
| `web/` | The whole game. Open `web/index.html` from any web server. |
| `web/js/config.js` | The only file you need to change to set up your own copy. |
| `android/` | The Android app: a full-screen window around `web/`. |
| `online/database.rules.json` | The safety rules for friends, accounts and the leaderboard. |
| `test/` | Tests for the game's rules and the online rules. |

## What is in the game

- **Game modes:** all of them on one page with pictures, behind one button on the first screen. A new mode is one line in `web/js/modes.js` and one picture in `web/modes/`.
- **Waves:** alone or with friends, an upgrade after every wave and a boss every fifth one. Each map has its own boss with its own tricks. A rocket launcher turns up in waves 2 and 4. If you go down, you watch your friends until you are back.
- **Duels:** five rounds against a friend or a bot, with 3, 2, 1 before each. Whoever wins more rounds wins. After every round you see the other player for about three seconds. No rocket launcher here.
- **Team battles:** two against two or three against three. In a team fight the first team to reach the score wins; in capture the flag you bring the other flag home three times. Friends join when they like, and bots fill the empty places. No upgrades from waves and no boots or vests here, so it is fair.
- **Quick match:** one tap finds other players. No room code, and nobody can write to you. If nobody is there, you play with bots until somebody comes.
- **Gun game and Infection:** climb through all the guns first, or be the last one who has not been caught by the zombies.
- **Last one standing:** everybody against everybody while the safe zone gets smaller and smaller. If you are out, you watch the others.
- **Hide and seek:** you turn into a barrel, a bin or a box. The seekers have to find you before the time is up, and whoever is found helps to look.
- **Floor is lava:** the ground floods again and again, a bit higher each time. Climb the towers, and knock the others off with your bat.
- **Surprise mode:** five rounds with a new rule each: low gravity, only blades, tiny players, giants, big heads, thick fog and six more.
- **Beat the giant:** one player grows as tall as a house, with a club, rocks and a ring on the ground after every jump. Everybody else has three lives to bring the giant down.
- **Paint battle:** two teams shoot paint at the floor. You are fast on your own colour, and after two minutes the team with more colour wins.
- **Snowball fight:** no guns, only snowballs. One hit makes you a snowman, and a friend can free you.
- **Hot bomb:** one player holds a ticking bomb. Touch somebody to pass it on before it goes off. The last one left wins (`web/js/hotbomb.js`).
- **Guard the king:** one player on each team wears a crown and has no gun, only a sceptre. Keep yours safe and catch theirs. When a king falls, the crown goes to the next one (`web/js/king.js`).
- **Zombie restaurant:** hungry zombies sit down at the tables. Take the food they want from the counter and throw it to them before they get angry. After five rounds you close. Alone or with friends, on every map (`web/js/diner.js`).
- **Race your ghost:** play a map again with a see-through copy of yourself from your best game, and try to get more points than it did (`web/js/race.js`).
- **Your own rules:** pick the gravity, the weapon, the speed, the lives and the size for a match with friends.
- **Upside-down house:** walk from the floor up the wall and on along the ceiling, or jump high enough and fall up. Shots go straight through the room. How that works is in `web/js/fold.js`.
- **Time machine:** a map that changes while you play, from dinosaurs to knights to the future, with other enemies' hats, other weather and another look for everything you can hide behind.
- **Museum at night:** every time the big clock strikes, everything wakes up: the dinosaur bites, the knights swing their axes and a storm blows out of the paintings. They do not care whether you or a zombie stands in front of them (`web/js/alive.js`).
- **Old gold mine:** jump into a mine cart and ride it all the way round, over the bridge and through the zombies.
- **Pixel world:** everything in it is made of blocks, also the zombies, your gun and your hands (`web/js/blocks.js`). Jump up against the yellow boxes to get something out of them.
- **Walls you can blow up:** two on every map, and the huts. Look for the cracks (brick walls have an orange cross too), throw a bomb, and run through the hole.
- **Traps you can switch on:** two on every map: saw blades, an electric fence, flame jets, ice vents or a big hammer. Shoot the green switch, or walk up to it, and the trap runs for nine seconds. Then it has to rest (`web/js/traps.js`).
- **Endless tower:** a building without a top. Every floor is harder than the one below, with a twist here and there and a boss on every tenth. You choose an upgrade in the lift.
- **Treasure robbery:** drill open a safe while the zombies try to stop you, carry the gold to the van and get away before the time runs out. The more you carry, the slower you are. On every map.
- **Save the bus:** ride along on a bus full of people, on the roof or next to it, pick up more at the stops and clear the road for them.
- **Build your base:** put up walls, automatic guns, spikes and first aid between the waves, and keep the power core safe. Alone or with friends.
- **Boss rush:** six bosses, one after the other, against the clock. Alone or with friends.
- **New enemies:** one that explodes, a ghost that comes through walls, one that heals the others, and a jelly that splits in two.
- **Reward road:** a new row of 15 free prizes every month, unlocked with stars that you get just by playing. The last one, such as bunny ears or an astronaut helmet, only comes in that month.
- **Secret places:** every map hides a golden camera. Shoot it in a wave game and a door opens in the ground, with a treasure room below. Five, ten, fifteen and twenty rooms give prizes nobody can buy.
- **Best moment replay:** after a match you see your coolest shot again from the outside, in slow motion. You can skip it, watch it again, or switch it off in Settings.
- **Music:** a calm tune in the menu, another one for every holiday, and a fast one while you fight a boss, a bit different on every map. Its loudness has its own slider in Settings. The game works the tunes out itself (`web/js/music.js`, `web/js/tunes.js`), so there is nothing to download.
- **Real weapons in hand:** everybody holds what they are really using, from the bat to the rocket launcher.
- **Bow and grappling hook:** hold to pull the string and let go to shoot; the longer you pull, the harder the arrow hits. The hook pulls you up onto roofs in wave games, again and again.
- **Jetpack, portal gun and black hole bomb:** fly over the zombies until the tank is empty, set two doors and walk (or shoot) from one to the other, or throw a small black hole that pulls everybody in. They work in wave games and on the practice range (`web/js/gadgets.js`).
- **Umbrella, jelly grenade and invisible cloak:** the umbrella stops what comes from the front until it turns inside out, the jelly is a trampoline for you and sticky for zombies, and under the cloak nobody sees you until you shoot (`web/js/extras.js`).
- **Boomerang:** it hits on the way out and again on the way back, in every mode.
- **Six guns to claim with missions:** a cowboy rifle that shoots through two, a tommy gun, a dragon shotgun that sets fire, a grenade launcher, a freeze ray and a lightning gun that jumps from one enemy to the next. Each has its own missions, then a gold Claim button (`web/js/bullets.js`, `web/js/newguns.js`).
- **Weapon mastery:** the more enemies you beat with a weapon, the cooler it looks: bronze, silver, gold, glowing, legend. Friends see it too.
- **My look:** a page where you turn your character around and try things on before you buy them: 11 full outfits from a banana to a walking present, 16 backpacks from a school bag to dragon wings, jackets and hats.
- **See yourself while you play:** the little person at the top on phones, V on a computer, or a switch in Settings. Your hands wear the outfit too, and in team battles everybody keeps their own, with a blue or red ring at their feet (`web/js/behind.js`).
- **Hats and blade paint:** 38 hats from a baseball cap to a little UFO, and 15 paints for every blade you carry. Friends see your hat, and you see it when you show an emote.
- **Gun charms and footprints:** a tiny skull, a duck or a star that swings from your gun, and fire, flowers, ice or a rainbow where you have walked. Friends see them too.
- **Emotes for two:** a high five, a piggyback ride or a dance together. One of you asks, the other one comes close and taps the smile. In team battles the computer players join in.
- **Stickers:** pictures from the shop that you spray on a wall with the emote wheel. Everybody who plays with you sees them. Only fixed pictures, no text (`web/js/sprays.js`).
- **Win effects:** confetti, lightning, fireworks and more when you beat somebody, from the shop. Friends see them too.
- **Seven holidays:** Valentine's Day, Holi, Easter, Diwali, Halloween, Christmas and New Year. Each comes by itself on its own days (`web/js/days.js`) and changes every map: the sky, lights, snow, balloons or bats, hats for the zombies and its own tune. There is a present, things in the shop that are only there on those days, and ten hidden things to find on every map in a wave game. Super admins can start each one on any day or stop it.
- **Things that move:** zip lines, jump pads, lifts and doors on every map.
- **Map maker:** super admins build maps on their phone or computer. Everybody can play them, from the list or with a code.
- **Friends:** see who is online and invite them with one tap.
- **Clans and clan battles:** a team with its own name and colour, and a leaderboard for clans. The leader can challenge another clan, or the robots: for two days every game in waves counts, and the five best of each clan are added up. Everybody who played gets coins, and winners get a golden laurel and a battle flag.
- **Clan house:** a hall for every clan, with its own colour and name on the walls. Walk about in it with the others, dance on the lights, ride the zip line from the gallery, and look at the twelve trophies the clan has or still has to win. Nobody can be hurt in there, and only members come in.
- **Friend missions:** three jobs for two every day. Play with a friend, and both of you get the coins (`web/js/mates.js`).
- **Watch a friend play** and cheer for them, from the friends list or from a room. You can switch it off for yourself in Settings.
- **Player pages:** tap a name in a list and see what that player wears, their best score, their clan and the gun they like best.
- **Your best moment as a video,** with a button to download it and one to send it. How that works on each kind of phone is in `web/js/film.js`.
- **Record everything:** press Record on the first screen (or O on a computer), and the whole game is filmed with its sound: menus, shop, matches. It goes on until you press Stop or close the game, and saves by itself: in the gallery with the Android app, in Downloads in a browser. The page is painted into the video by `web/js/painter.js`; how a video stays whole when the game is closed in the middle is in `web/js/record.js`.
- **Photo mode:** press F on a computer (or the little camera at the top), "Take a photo" when you stop the game on a phone, or open it on the last page. Then move the camera around: go back a few seconds, change the colours, do an emote, put a frame around it, then download or send the picture (`web/js/photo.js`).
- **Monster book:** a page for all 11 enemies and 25 bosses, with a tip for each. Beat one to open its page, beat more for its stars. Half the book and the whole book have prizes nobody can buy (`web/js/book.js`).
- **A present every day:** each one is better than the one before, with something to wear in every seventh. Whoever misses a day loses nothing (`web/js/daily.js`).
- **Smooth on old phones:** the game looks at the phone, picks how detailed the picture is, and makes it lighter when it stutters. There is a Fastest picture and a switch to save battery in Settings (`web/js/pace.js`).
- **The rarest things in the game:** a glow in the dark set that only the owner of the game has and can give away.
- **Tournaments:** super admins start one on a map with a prize. Everybody plays the same map alone, and the best score wins the prize.
- **Presents:** buy something with your own coins and send it to a friend, up to five a day.
- **Gift codes and a news board:** super admins make a code like PARTY50 that gives everybody a gift, and write news for the first screen.
- **Ask everybody:** a super admin puts a question with two to four answers on the news board. Every account has one vote, and all see how it went, but not who voted for what.
- **Numbers for the owner:** how many people play each day, and which maps and modes they like. The game only sends counts, such as "one more game on this map today": no names and no accounts.
- **Reports and fair scores:** tap a name to report a player; only super admins see it. The database times every run and refuses scores that nobody can reach.
- **Emotes and quick signals:** the smile button on phones, T on a computer. 31 of them, more in the shop.
- **Daily shop, practice range, events** that a super admin starts, and a **rescue code** for a forgotten password.
- **Gifts:** super admins give players anything, from guns and emotes to jackets, paint, upgrades and coins, one by one or as a bundle with a name. Other admins give guns.
- **Updates by itself:** the website, the installed app and the Android app open a new version on their own, never in the middle of a game.
- **Maps you can climb:** jump onto crates, cars and walls. A stack of tyres throws you up onto a roof. Zombies climb after you. On the moon you jump higher.
- **Moving:** sprint, jump and slide. Bullets at head height go over you while you slide.
- **Aiming:** every gun can be aimed. Hold a grenade, bomb or mine to see in white where it will land.
- **Missions:** 654 of them. Most pay coins, some unlock a weapon: Uzi, crossbow, machine gun, ray gun, gold revolver, daggers, the six guns above, and the ARX for 500,000 enemies. Three more every day.
- **Daggers:** while they are your blade you can jump a second time in mid air. It is ready again when you land.
- **Upgrades:** scopes, silencers, bigger magazines and more damage for your guns, bought with coins. More damage only counts in waves.
- **Shop:** coins buy guns, blades, gadgets, gear for waves, paint for guns and blades, jackets, outfits, backpacks and hats. There is no real money anywhere.

| | Phone | Computer |
|---|---|---|
| Sprint | running person (tap on, tap off) | hold Left Shift |
| Jump | arrow pointing up | Space |
| Slide, while you walk or run | sliding person, by the jump button | C, or the key you pick in Settings |
| Aim | crosshair (tap on, tap off) | hold the right mouse button |
| Throw | hold to aim, let go to throw | hold G, let go |
| Next weapon | the two arrows, or pick one from the row | E |
| Build, in Build your base | the hammer | B |

Every key can be changed in Settings, and so can the place and size of every button on a phone. A game controller works as well.

Every weapon's numbers are in `web/js/data.js`; the missions, awards, coins and the shop are in `web/js/progress.js`.

## Put it online

1. Open this repository on GitHub, then **Settings > Pages**.
2. Under **Source**, choose **GitHub Actions**.
3. Wait a minute or two. The address of the game appears at the top of the same page.

## Switch on friends, accounts and the leaderboard

This uses Firebase, a free service from Google. Without it, waves and bot duels still work.

1. Go to <https://console.firebase.google.com> and create a project. You can say no to Analytics.
2. Open **Authentication**, press **Get started**, choose **Anonymous** and switch it on. Then **Add new provider > Email/Password**, switch on the first one and save.
3. Open **Realtime Database** and press **Create database**. Pick the place nearest to you and start in **locked mode**.
4. In the database, open the **Rules** tab. Replace everything there with the text of `online/database.rules.json`, then press **Publish**. If you keep your own copy of the rules somewhere, use that one instead.
5. Open **Project settings** (the gear), scroll to **Your apps**, press the **web** button (`</>`), type any name and register.
6. Copy the part that looks like `{ apiKey: "...", ... databaseURL: "..." }` into `web/js/config.js`, in place of `null` after `firebase:`.

That text is not a password: every web page that uses Firebase shows it. The rules are what keep the data safe.
Check that it has a `databaseURL` line. If not, copy the address from the top of the Realtime Database page.

### Accounts

An account is a username and a password. Firebase refuses a username that is taken, whatever the capital letters.
It stores the username as `name@camera-shooter.example.com`, an address that cannot exist, so no email is ever sent and a forgotten password cannot be reset.
People without an account play as Guest with a number, and their scores are not on the leaderboard.

- **Take a score off the leaderboard:** Realtime Database > **Data** > `board`, point at the name and press the bin.
- **Free a username:** delete it there, and in **Authentication > Users** as well.

Scores are worked out on each player's own phone. The rules stop anyone from changing someone else's score, refuse scores that nobody can reach, and compare new ones with the time the run took. A skilled person can still make up a believable score, so super admins can take scores off the leaderboard.

## After changing the game

    node --test test/rules.test.js test/teams.test.js test/later.test.js test/newyear.test.js test/secret.test.js test/town.test.js test/base.test.js test/road.test.js test/wild.test.js test/reach.test.js test/glow.test.js test/feasts.test.js test/book.test.js test/crowd.test.js test/quest.test.js test/traps.test.js test/gadgets.test.js test/guns.test.js
    node tools/build.js

The second line refreshes the list of files that are saved for playing offline.
The first lines of `test/online.test.js` say how to check the online rules.

## Build the Android app

Open the `android` folder in Android Studio, or run `gradle :app:assembleRelease` there.
The Android app carries the game and fetches a newer one from the website, checked against `web/files.txt`, which `tools/build.js` writes. When a new game needs something the app's own code cannot do yet, raise `SHELL` in `Updates.java` and `tools/build.js`: older apps then keep their game and ask for a new app file. `android/test/UpdatesCheck.java` checks all that with Java alone.

The app file itself only changes when Android installs a newer one. The owner puts it online with one button in the super admin bar (it goes into the Firebase database, `appfile` in the rules), and everybody gets an "Update the app file" button in Settings. `AppFile.java` lets only a newer Camera Shooter from the same maker through, and Android asks before it installs. The website with `#app` behind it has the same file for new players. Raise `versionCode` in `android/app/build.gradle` for every new app file.
The checks in `android/app/src/androidTest` run on a phone or emulator; the first lines of `Checks.java` say how.
Updates only install over an app signed with the same key, so keep `camera-shooter.p12` and `key.properties` safe.
Put both in `android/` before building. They are never uploaded to GitHub.

## Made with

[three.js](https://threejs.org) (MIT), the [Archivo](https://github.com/Omnibus-Type/Archivo) typeface (SIL Open Font License) and the Firebase web library (Apache 2.0).
All models, pictures and sounds are drawn or worked out by the code.
