# Camera Shooter

A first-person wave shooter in a foggy wasteland, at a snowed-in railway station, or in your own room through the camera.
It runs in any browser, can be added to the Home Screen, and has an Android app.

| Folder | What is in it |
|---|---|
| `web/` | The whole game. Open `web/index.html` from any web server. |
| `web/js/config.js` | The only file you need to change to set up your own copy. |
| `android/` | The Android app: a full-screen window around `web/`. |
| `online/database.rules.json` | The safety rules for playing with friends. |
| `test/` | Tests for the game's rules. |

## Put it online

1. Open this repository on GitHub, then **Settings > Pages**.
2. Under **Source**, choose **GitHub Actions**.
3. Wait a minute or two. The address of the game appears at the top of the same page.

## Switch on playing with friends

This uses Firebase, a free service from Google. Without it, waves and bot duels still work.

1. Go to <https://console.firebase.google.com> and create a project. You can say no to Analytics.
2. Open **Authentication**, press **Get started**, choose **Anonymous** and switch it on.
3. Open **Realtime Database** and press **Create database**. Pick the place nearest to you and start in **locked mode**.
4. In the database, open the **Rules** tab. Replace everything there with the text of `online/database.rules.json`, then press **Publish**.
5. Open **Project settings** (the gear), scroll to **Your apps**, press the **web** button (`</>`), type any name and register.
6. Copy the part that looks like `{ apiKey: "...", ... databaseURL: "..." }` into `web/js/config.js`, in place of `null` after `firebase:`.

That text is not a password: every web page that uses Firebase shows it. The rules are what keep the data safe.
Check that it has a `databaseURL` line. If not, copy the address from the top of the Realtime Database page.

## After changing the game

    node --test test/rules.test.js
    node tools/build.js

The second line refreshes the list of files that are saved for playing offline.

## Build the Android app

Open the `android` folder in Android Studio, or run `gradle :app:assembleRelease` there.
The checks in `android/app/src/androidTest` run on a phone or emulator; the first lines of `Checks.java` say how.
Updates only install over an app signed with the same key, so keep `camera-shooter.p12` and `key.properties` safe.
Put both in `android/` before building. They are never uploaded to GitHub.

## Made with

[three.js](https://threejs.org) (MIT), the [Archivo](https://github.com/Omnibus-Type/Archivo) typeface (SIL Open Font License) and the Firebase web library (Apache 2.0).
All models, pictures and sounds are drawn or worked out by the code.
