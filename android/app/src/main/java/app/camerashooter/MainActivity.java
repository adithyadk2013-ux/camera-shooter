package app.camerashooter;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.input.InputManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import java.io.File;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A full-screen window around the game. The game's own files are inside the app, in assets/www, and Updates keeps them new. */
public class MainActivity extends Activity {
    static final int ASK_CAMERA = 1, KEEP = 2, ASK_TAPE = 3;
    static final String SITE = "https://adithyadk2013-ux.github.io/camera-shooter/";
    Updates updates;
    Tapes tapes;
    /** What kind of video waits for your answer. */
    private String taping = "";
    private final ExecutorService fetcher = Executors.newSingleThreadExecutor();
    WebView web;
    private Bridge bridge;
    /** The game is waiting for the camera while Android asks the player. */
    PermissionRequest waiting;
    private boolean asking;
    /** How often the page was lost in a row, so a phone that cannot run it does not try for ever. */
    int losses;
    private long lastLoss;
    private final Pad pad = new Pad();

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        InputManager plugs = (InputManager) getSystemService(INPUT_SERVICE);
        if (plugs != null) plugs.registerInputDeviceListener(unplugged, null);
        updates = new Updates(new File(getNoBackupFilesDir(), "game"), path -> getAssets().open("www/" + path), SITE);
        AppFile.tidy(this);
        tapes = new Tapes(this);
        open();
    }

    /** A controller works in the page through window.CSPad, which holds what is pressed right now. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (web == null || !pad.key(e)) return super.dispatchKeyEvent(e);
        tell(pad.script());
        return true;
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (web == null || !pad.move(e)) return super.dispatchGenericMotionEvent(e);
        tell(pad.script());
        return true;
    }

    private void tell(String script) { if (web != null) web.evaluateJavascript(script, null); }

    private final InputManager.InputDeviceListener unplugged = new InputManager.InputDeviceListener() {
        @Override public void onInputDeviceAdded(int id) { }
        @Override public void onInputDeviceChanged(int id) { }
        @Override public void onInputDeviceRemoved(int id) {
            if (id != pad.device) return;
            pad.device = -1;
            pad.clear();
            tell("window.CSPad=null");
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fog));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(bridge = new Bridge(this), "CSAndroid");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Asks());
        setContentView(web);
        updates.choose();
        web.loadUrl(Files.HOME);
    }

    /** Where the player wants to keep a video or photo, then a copy goes there. The page hears yes, no, or nothing when they changed their mind. */
    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != KEEP) return;
        Uri to = result == RESULT_OK && data != null ? data.getData() : null;
        if (to == null) { kept(""); return; }
        Bridge from = bridge;
        new Thread(() -> {
            String how = from != null && from.keepIn(to) ? "yes" : "no";
            runOnUiThread(() -> kept(how));
        }).start();
    }

    void kept(String how) { tell("window.onAndroidKept&&onAndroidKept('" + how + "')"); }

    /** May the game put a video into the gallery? Only up to Android 9, newer ones do not ask. */
    void askTape(String type) {
        runOnUiThread(() -> { taping = type; requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, ASK_TAPE); });
    }

    /** Looks for a newer game, away from the screen, and tells the page how it went. */
    void look() {
        if (fetcher.isShutdown()) return;
        fetcher.execute(() -> {
            String how;
            try { how = updates.look() ? "found" : "none"; } catch (Updates.NeedsApp e) { how = "app"; } catch (IOException | RuntimeException e) { how = "no"; }
            String say = "window.onAndroidUpdate&&onAndroidUpdate('" + how + "')";
            runOnUiThread(() -> tell(say));
        });
    }

    /** The page says nobody is playing: open the newest version. */
    void renew() {
        if (web == null) return;
        updates.choose();
        web.clearCache(true);
        web.loadUrl(Files.HOME);
    }

    /** Three losses in a row: say so. A tap tries again. */
    private void giveUp() {
        TextView t = new TextView(this);
        t.setText(R.string.cannot_run);
        t.setTextColor(0xFF13181A);
        t.setTextSize(18);
        t.setGravity(Gravity.CENTER);
        t.setBackgroundColor(getColor(R.color.fog));
        int gap = (int) (40 * getResources().getDisplayMetrics().density);
        t.setPadding(gap, gap, gap, gap);
        t.setOnClickListener(v -> { losses = 0; open(); });
        setContentView(t);
    }

    /** Hands the game its files, and sends every other link to the right app. */
    class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            return Files.answer(updates, request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri to = request.getUrl();
            if (Files.ours(to)) return false;
            if (request.isForMainFrame() && "https".equals(to.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, to).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException e) {
                    new Bridge(MainActivity.this).toast("No app can open this link");
                }
            }
            return true;
        }

        /** Android closed the page to save memory: start it again instead of crashing. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            waiting = null;
            web = null;
            view.destroy();
            long now = SystemClock.elapsedRealtime();
            losses = losses > 0 && now - lastLoss < 120000 ? losses + 1 : 1;
            lastLoss = now;
            if (!isFinishing()) { if (losses < 3) open(); else giveUp(); }
            return true;
        }
    }

    /** Only the camera, and only for the game's own page. */
    class Asks extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            boolean camera = false;
            for (String r : request.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) camera = true;
            if (!camera || !Files.ours(request.getOrigin())) {
                request.deny();
            } else if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                allow(request);
            } else {
                if (waiting != null) waiting.deny();
                waiting = request;
                /* One question at a time: Android turns down a second one while the first is on screen. */
                if (asking) return;
                asking = true;
                requestPermissions(new String[] {Manifest.permission.CAMERA}, ASK_CAMERA);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest request) {
            if (request == waiting) waiting = null;
        }
    }

    static void allow(PermissionRequest request) {
        request.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == ASK_TAPE) {
            boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED && tapes.open(taping);
            tell("window.onAndroidTape&&onAndroidTape('" + (yes ? "yes" : "no") + "')");
            return;
        }
        if (code != ASK_CAMERA) return;
        asking = false;
        if (waiting == null) return;
        PermissionRequest request = waiting;
        waiting = null;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) allow(request);
        else request.deny();
    }

    /** Back pauses the game or closes a screen. On the first screen it leaves the app. */
    @Override
    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript("Boolean(window.onAndroidBack && window.onAndroidBack())", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onPause() {
        /* A button that is let go while another app is open would stay down. */
        if (pad.device != -1) { pad.clear(); tell(pad.script()); }
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        InputManager plugs = (InputManager) getSystemService(INPUT_SERVICE);
        if (plugs != null) plugs.unregisterInputDeviceListener(unplugged);
        fetcher.shutdownNow();
        if (web != null) web.destroy();
        web = null;
        tapes.left();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fill();
    }

    @SuppressWarnings("deprecation")
    private void fill() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.hide(WindowInsets.Type.systemBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
}
