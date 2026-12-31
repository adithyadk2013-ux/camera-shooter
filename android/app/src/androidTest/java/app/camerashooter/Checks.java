package app.camerashooter;

import android.Manifest;
import android.app.Activity;
import android.app.Instrumentation;
import android.content.ContentResolver;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.accessibility.AccessibilityNodeInfo;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.TextView;
import java.io.File;
import java.io.InputStream;
import java.util.Collections;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Checks of the app's own code, run on a phone or emulator:
    gradle :app:assembleDebug :app:assembleDebugAndroidTest, install both, then
    adb shell am instrument -w app.camerashooter.test/app.camerashooter.Checks */
public class Checks extends Instrumentation {
    private static final String OURS = "https://appassets.androidplatform.net/";
    private static final String CAMERA = PermissionRequest.RESOURCE_VIDEO_CAPTURE, SOUND = PermissionRequest.RESOURCE_AUDIO_CAPTURE;
    private final StringBuilder report = new StringBuilder("\n");
    private int bad;
    private MainActivity app;

    /** Two pieces and a bit, because the page hands files over in pieces. */
    private static final int SIZE = 900000;

    interface Check { void run() throws Throwable; }

    /** Only the checks with this word in their name: am instrument -w -e only gallery ... */
    private String only = "";
    @Override public void onCreate(Bundle b) { super.onCreate(b); if (b != null) only = b.getString("only", ""); start(); }

    private void check(String name, Check c) {
        if (!name.contains(only)) return;
        Throwable[] wrong = new Throwable[1];
        try { c.run(); } catch (Throwable t) { wrong[0] = t; }
        if (wrong[0] != null) bad++;
        report.append(wrong[0] == null ? "ok      " : "FAILED  ").append(name).append(wrong[0] == null ? "" : ": " + wrong[0]).append('\n');
    }
    /** Everything that can be read on the screen. */
    private static String words(AccessibilityNodeInfo n) {
        if (n == null) return "";
        StringBuilder all = new StringBuilder(n.getText() == null ? "" : "[" + n.getText() + "]");
        for (int i = 0; i < n.getChildCount(); i++) all.append(words(n.getChild(i)));
        return all.toString();
    }
    private static boolean switchedOn(AccessibilityNodeInfo n) {
        if (n == null) return false;
        if (n.isCheckable()) return n.isChecked();
        for (int i = 0; i < n.getChildCount(); i++) if (switchedOn(n.getChild(i))) return true;
        return false;
    }
    private static boolean press(AccessibilityNodeInfo page, String word) {
        for (AccessibilityNodeInfo n : page.findAccessibilityNodeInfosByText(word)) {
            CharSequence is = n.getText() == null ? n.getContentDescription() : n.getText();
            if (is == null || !word.equalsIgnoreCase(is.toString())) continue;
            for (; n != null; n = n.getParent()) if (n.isClickable() && n.isEnabled()) return n.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        }
        return false;
    }
    private static void same(Object want, Object got) { if (want == null ? got != null : !want.equals(got)) throw new AssertionError("wanted " + want + ", got " + got); }
    private void main(Check c) throws Throwable {
        Throwable[] wrong = new Throwable[1];
        runOnMainSync(() -> { try { c.run(); } catch (Throwable t) { wrong[0] = t; } });
        if (wrong[0] != null) throw wrong[0];
    }

    static class Ask extends PermissionRequest {
        final Uri from; final String[] what; String result = "waiting";
        Ask(String from, String... what) { this.from = Uri.parse(from); this.what = what; }
        @Override public Uri getOrigin() { return from; }
        @Override public String[] getResources() { return what; }
        @Override public void grant(String[] r) { result = "granted " + String.join(",", r); }
        @Override public void deny() { result = "denied"; }
    }
    private static WebResourceRequest to(String url) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return true; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return true; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
        };
    }
    private WebResourceResponse get(String url) { return Files.answer(new Updates(new java.io.File(app.getCacheDir(), "no-game"), path -> app.getAssets().open("www/" + path), "https://example.com/"), Uri.parse(url)); }

    @Override public void onStart() {
        Context phone = getTargetContext();
        app = (MainActivity) startActivitySync(new Intent(phone, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));

        if (!only.isEmpty()) try { main(() -> app.web.loadUrl("about:blank")); } catch (Throwable t) { report.append(t).append('\n'); }

        check("a video and a photo go to the gallery, each under its own name, and open from there", () -> {
            Bridge b = new Bridge(app);
            if (!b.filmSaves()) return;
            same(false, b.filmOpen());
            byte[] raw = new byte[393216];
            java.util.Arrays.fill(raw, (byte) 7);
            String piece = android.util.Base64.encodeToString(raw, android.util.Base64.NO_WRAP);
            ContentResolver box = app.getContentResolver();
            for (String type : new String[] {"video/mp4", "image/jpeg"}) {
                boolean still = type.startsWith("image");
                Uri all = still ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                box.delete(all, null, null);
                b.filmStart(type);
                for (int i = 0; i < 3; i++) same(true, b.filmPart(piece));
                for (int i = 0; i < 2; i++) { same(true, b.filmSave()); Thread.sleep(1100); }
                try (Cursor c = box.query(all, new String[] {"_display_name", "relative_path", "_size", "is_pending"}, null, null, null)) {
                    same(2, c.getCount());
                    java.util.Set<String> names = new java.util.HashSet<>();
                    while (c.moveToNext()) {
                        names.add(c.getString(0));
                        report.append("        ").append(c.getString(1)).append(c.getString(0)).append("  ").append(c.getLong(2)).append(" bytes\n");
                        same((still ? "Pictures" : "Movies") + "/Camera Shooter/", c.getString(1));
                        same(3L * raw.length, c.getLong(2));
                        same(0, c.getInt(3));
                    }
                    same(2, names.size());
                }
                IntentFilter show = new IntentFilter(Intent.ACTION_VIEW);
                show.addDataScheme("content"); show.addDataType(type);
                ActivityMonitor seen = addMonitor(show, new ActivityResult(Activity.RESULT_OK, null), true);
                same(true, b.filmOpen());
                waitForIdleSync();
                same(1, seen.getHits());
                removeMonitor(seen);
                box.delete(all, null, null);
            }
        });
        check("the page finds everything that saves a video or a photo, itself", () -> {
            /* A web view hands out exactly these: public, and marked for the page. */
            java.util.Set<String> has = new java.util.TreeSet<>();
            for (java.lang.reflect.Method m : Bridge.class.getMethods()) if (m.isAnnotationPresent(android.webkit.JavascriptInterface.class)) has.add(m.getName());
            report.append("        ").append(has).append('\n');
            for (String name : new String[] {"version", "photos", "filmStart", "filmPart", "filmSend", "filmSaves", "filmSave", "filmKeep", "filmOpen", "look", "renew", "appMine", "appPiece", "appStart", "appPart", "appInstall", "tapeOpen", "tapeAdd", "tapeSeal", "tapeDrop", "tapeLeft"}) if (!has.contains(name)) throw new AssertionError("no " + name);
            same(phone.getPackageManager().getPackageInfo(phone.getPackageName(), 0).versionName, new Bridge(app).version());
            report.append("        this app file says: ").append(new Bridge(app).version()).append('\n');
        });
        check("only a newer Camera Shooter gets as far as Android's question", () -> {
            Bridge b = new Bridge(app);
            File next = Films.file(app, Films.APK), mine = AppFile.installed(app);
            same("none", b.appInstall("x"));
            /* The installed one, in the pieces the page gets. */
            report.append("        ").append(b.appMine()).append('\n');
            org.json.JSONObject is = new org.json.JSONObject(b.appMine());
            same(true, b.appStart());
            for (int i = 0; i < is.getInt("n"); i++) same(true, b.appPart(b.appPiece(i)));
            same("", b.appPiece(is.getInt("n")));
            same(mine.length(), next.length()); same(mine.length(), is.getLong("s")); same(AppFile.sum(mine), AppFile.sum(next));
            same("old", b.appInstall(AppFile.sum(mine)));
            same(false, next.exists());
            /* Half of it, rubbish, and somebody else's app. */
            b.appStart(); b.appPart(b.appPiece(0)); same("broken", b.appInstall(AppFile.sum(mine)));
            b.appStart(); b.appPart("AAAA"); same("broken", b.appInstall(AppFile.sum(next)));
            b.appStart(); File other = new File(getContext().getApplicationInfo().sourceDir);
            for (int i = 0; (long) i * AppFile.PIECE < other.length(); i++) b.appPart(android.util.Base64.encodeToString(AppFile.piece(other, i), 2));
            same(AppFile.sum(other), AppFile.sum(next)); same("other", b.appInstall(AppFile.sum(other)));
        });
        /* Only when asked for by name (-e only asks): it needs a newer app file as camera-shooter.apk in the app's cache/film.
           Android closes the app to update it, so this ends with "Process crashed". Then look which version is installed. */
        if ("asks".equals(only)) check("Android asks before it installs", () -> {
            /* The game would keep a slow test phone busy. */
            main(() -> app.web.loadUrl("about:blank"));
            same("", new Bridge(app).appInstall(AppFile.sum(Films.file(app, Films.APK))));
            /* The first time you allow it: the button to the settings, the switch there, and back. Then Update. */
            long end = System.currentTimeMillis() + 300000;
            for (; System.currentTimeMillis() < end; Thread.sleep(6000)) {
                AccessibilityNodeInfo page = getUiAutomation().getRootInActiveWindow();
                String who = page == null || page.getPackageName() == null ? "" : page.getPackageName().toString();
                android.util.Log.i("Checks", "sees " + who + " " + words(page));
                if (who.endsWith("packageinstaller")) { if (!press(page, "Update")) press(page, "Settings"); }
                else if (who.endsWith("settings")) press(page, switchedOn(page) ? "Navigate up" : "Allow from this source");
            }
            throw new AssertionError("nothing was installed");
        });
        check("the page itself saves a video and a photo to the gallery", () -> {
            /* The real device.js and film.js of the game, without its 3D world. */
            String page = "<script>window.SAID='start';window.onerror=(e)=>{SAID+='\\nerror '+e};window.CS={clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),Sound:function(){},CONFIG:{site:''}}</script><script src=js/device.js></script><script src=js/film.js></script>"
                + "<script>(async()=>{const say=(t)=>{SAID+='\\n'+t};say(CS.device.kind+', app file '+CS.device.appFile+', old: '+CS.device.appFileOld);for(const type of ['video/mp4','image/jpeg']){const f=new File([new Uint8Array(" + SIZE + ").fill(9)],type[0]==='v'?'camera-shooter-best-moment.mp4':'camera-shooter-photo.jpg',{type});"
                + "say(JSON.stringify(await CS.device.ways(f)));const r=await CS.device.saveFilm(f);say(r.ok+' '+r.text)}say('done')})().catch(e=>{SAID+='\\nbroke: '+e+' done'})</script>";
            ContentResolver box = app.getContentResolver();
            box.delete(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, null, null); box.delete(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, null, null);
            String[] said = {"null"};
            /* In a window of its own: on a slow phone the game would keep the first one busy for minutes. */
            main(() -> { app.web.destroy(); app.web = null; });
            Thread.sleep(3000);
            main(() -> {
                app.web = new WebView(app);
                app.web.getSettings().setJavaScriptEnabled(true);
                app.web.getSettings().setDomStorageEnabled(true);
                app.web.addJavascriptInterface(new Bridge(app), "CSAndroid");
                app.web.setWebViewClient(app.new Pages() { @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { said[0] += " crashed"; return true; } });
                app.setContentView(app.web);
                app.web.loadDataWithBaseURL(Files.HOME, page, "text/html", "utf-8", null);
            });
            for (int i = 0; i < 90 && !said[0].contains("done") && !said[0].contains("crashed"); i++) { Thread.sleep(1000); main(() -> app.web.evaluateJavascript("window.SAID||null", v -> { if (!said[0].contains("crashed") && !"null".equals(v)) said[0] = v; })); }
            report.append("        ").append(said[0].replace("\\n", "\n        ")).append('\n');
            for (Uri all : new Uri[] {MediaStore.Video.Media.EXTERNAL_CONTENT_URI, MediaStore.Images.Media.EXTERNAL_CONTENT_URI}) {
                try (Cursor c = box.query(all, new String[] {"_display_name", "_size"}, null, null, null)) { same(1, c.getCount()); c.moveToFirst(); report.append("        ").append(c.getString(0)).append("  ").append(c.getLong(1)).append(" bytes\n"); same((long) SIZE, c.getLong(1)); }
                box.delete(all, null, null);
            }
            main(() -> app.web.loadUrl("about:blank"));
        });
        check("every file the page asks for is in the app", () -> {
            StringBuilder page = new StringBuilder();
            byte[] part = new byte[8192];
            try (InputStream in = get(Files.HOME).getData()) { for (int n; (n = in.read(part)) > 0; ) page.append(new String(part, 0, n, "ISO-8859-1")); }
            Matcher m = Pattern.compile("(?:script src|stylesheet\" href)=\"([^\"]+)\"").matcher(page);
            int files = 0;
            while (m.find()) { files++; WebResourceResponse r = get(OURS + m.group(1)); if (r.getStatusCode() == 404 || r.getData().read() < 0) throw new AssertionError("missing " + m.group(1)); }
            if (files < 20) throw new AssertionError("only " + files + " files");
            same("font/woff2", get(OURS + "fonts/archivo.woff2").getMimeType());
            same("text/javascript", get(OURS + "vendor/firebase.min.js").getMimeType());
            for (String map : new String[] {"arena", "station", "desert", "neon", "moon", "jungle"}) same("image/jpeg", get(OURS + "maps/" + map + ".jpg").getMimeType());
        });
        check("nothing else is handed out", () -> {
            same(404, get(OURS + "nothing.js").getStatusCode());
            same(404, get(OURS + "../classes.js").getStatusCode());
            same(404, get("http://appassets.androidplatform.net/index.html").getStatusCode());
            same(null, get("https://example.com/a.js"));
        });
        check("it opens sideways", () -> same(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE, phone.getPackageManager().getActivityInfo(app.getComponentName(), 0).screenOrientation));
        check("other links open in another app, once", () -> {
            IntentFilter web = new IntentFilter(Intent.ACTION_VIEW);
            web.addDataScheme("https"); web.addCategory(Intent.CATEGORY_BROWSABLE); web.addCategory(Intent.CATEGORY_DEFAULT);
            ActivityMonitor seen = addMonitor(web, new ActivityResult(Activity.RESULT_OK, null), true);
            main(() -> same(false, app.new Pages().shouldOverrideUrlLoading(app.web, to(OURS + "index.html"))));
            main(() -> same(true, app.new Pages().shouldOverrideUrlLoading(app.web, to("https://wa.me/?text=hi"))));
            same(1, seen.getHits());
            main(() -> same(true, app.new Pages().shouldOverrideUrlLoading(app.web, to("intent://x#Intent;scheme=https;end"))));
            same(1, seen.getHits());
            removeMonitor(seen);
        });
        check("the camera waits for the player's answer", () -> {
            if (phone.checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) throw new AssertionError("start this on a fresh install");
            Ask first = new Ask(OURS, CAMERA), second = new Ask(OURS, CAMERA, SOUND), third = new Ask(OURS, CAMERA);
            String[] camera = {Manifest.permission.CAMERA};
            main(() -> app.new Asks().onPermissionRequest(first));
            same("waiting", first.result);
            /* The game asks again while Android's question is still on screen. */
            main(() -> app.new Asks().onPermissionRequest(second));
            waitForIdleSync();
            same("denied", first.result);
            same("waiting", second.result);
            main(() -> app.onRequestPermissionsResult(MainActivity.ASK_CAMERA, camera, new int[] {PackageManager.PERMISSION_GRANTED}));
            same("granted " + CAMERA, second.result);
            main(() -> { app.waiting = third; app.onRequestPermissionsResult(MainActivity.ASK_CAMERA, camera, new int[] {PackageManager.PERMISSION_DENIED}); });
            same("denied", third.result);
        });
        check("no camera for other sites, no microphone at all", () -> {
            Ask other = new Ask("https://example.com/", CAMERA), sound = new Ask(OURS, SOUND);
            main(() -> { app.new Asks().onPermissionRequest(other); app.new Asks().onPermissionRequest(sound); });
            same("denied", other.result);
            same("denied", sound.result);
        });
        check("vibrating and copying", () -> {
            Bridge b = new Bridge(app);
            b.buzz(30); b.buzz(-5); b.buzz(100000);
            b.copy("ABC234");
            waitForIdleSync();
        });
        check("sharing opens Android's share sheet", () -> {
            ActivityMonitor seen = addMonitor(new IntentFilter(Intent.ACTION_CHOOSER), new ActivityResult(Activity.RESULT_OK, null), true);
            new Bridge(app).share("Play with me");
            waitForIdleSync();
            same(1, seen.getHits());
            removeMonitor(seen);
        });
        check("a lost page starts again twice, then explains itself", () -> main(() -> {
            app.losses = 0;
            for (int i = 0; i < 2; i++) { app.new Pages().onRenderProcessGone(app.web, null); if (app.web == null) throw new AssertionError("did not start again"); }
            app.new Pages().onRenderProcessGone(app.web, null);
            same(null, app.web);
            TextView t = (TextView) ((android.view.ViewGroup) app.findViewById(android.R.id.content)).getChildAt(0);
            if (!t.getText().toString().contains("WebView")) throw new AssertionError(t.getText());
            app.onPause(); app.onResume();
            t.performClick();
            if (app.web == null) throw new AssertionError("a tap did not try again");
        }));

        Bundle out = new Bundle();
        report.append(bad == 0 ? "ALL OK" : bad + " FAILED");
        out.putString(REPORT_KEY_STREAMRESULT, report.toString());
        finish(bad == 0 ? Activity.RESULT_OK : 1, out);
    }
}
