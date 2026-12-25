package app.camerashooter;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.Activity;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Looper;
import android.os.Vibrator;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import java.io.InputStream;
import java.util.Collections;
import java.util.Map;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 29, 36})
public class AppTest {
    private MainActivity app;

    @Before
    public void open() { app = Robolectric.buildActivity(MainActivity.class).setup().get(); }

    static class Ask extends PermissionRequest {
        final Uri from; final String[] what; String result = "waiting";
        Ask(String from, String... what) { this.from = Uri.parse(from); this.what = what; }
        @Override public Uri getOrigin() { return from; }
        @Override public String[] getResources() { return what; }
        @Override public void grant(String[] r) { result = "granted " + String.join(",", r); }
        @Override public void deny() { result = "denied"; }
    }
    static WebResourceRequest to(String url) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return true; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return true; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
        };
    }
    private WebResourceResponse get(String url) { return app.new Pages().shouldInterceptRequest(app.web, to(url)); }
    private static final String OURS = "https://appassets.androidplatform.net/", CAMERA = PermissionRequest.RESOURCE_VIDEO_CAPTURE, SOUND = PermissionRequest.RESOURCE_AUDIO_CAPTURE;

    @Test public void opensTheGame() throws Exception {
        assertEquals(Files.HOME, shadowOf(app.web).getLastLoadedUrl());
        WebResourceResponse r = get(Files.HOME);
        assertEquals("text/html", r.getMimeType());
        byte[] all = new byte[200000]; int n = 0, k; InputStream in = r.getData();
        while ((k = in.read(all, n, all.length - n)) > 0) n += k;
        String page = new String(all, 0, n, "UTF-8");
        assertTrue(page.contains("Camera"));
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?:script src|stylesheet\" href)=\"([^\"]+)\"").matcher(page);
        int files = 0;
        while (m.find()) { files++; assertEquals(m.group(1), 200, status(get(OURS + m.group(1)))); }
        assertTrue("found " + files, files >= 20);
        assertEquals(200, status(get(OURS + "vendor/firebase.min.js")));
        assertEquals("font/woff2", get(OURS + "fonts/archivo.woff2").getMimeType());
    }
    private static int status(WebResourceResponse r) { return r.getStatusCode() == 0 ? 200 : r.getStatusCode(); }

    @Test public void servesOnlyItsOwnFiles() {
        assertEquals(404, get(OURS + "nothing.js").getStatusCode());
        assertEquals(404, get(OURS + "../AndroidManifest.xml").getStatusCode());
        assertEquals(404, get("http://appassets.androidplatform.net/index.html").getStatusCode());
        assertNull(get("https://example.com/a.js"));
    }
    @Test public void otherLinksOpenOutside() {
        assertFalse(app.new Pages().shouldOverrideUrlLoading(app.web, to(OURS + "index.html")));
        assertTrue(app.new Pages().shouldOverrideUrlLoading(app.web, to("https://wa.me/?text=hi")));
        Intent i = shadowOf(app).getNextStartedActivity();
        assertEquals(Intent.ACTION_VIEW, i.getAction());
        assertEquals("https://wa.me/?text=hi", i.getDataString());
        assertTrue(app.new Pages().shouldOverrideUrlLoading(app.web, to("intent://x#Intent;end")));
        assertNull(shadowOf(app).getNextStartedActivity());
    }
    @Test public void cameraNeedsAYes() {
        Ask a = new Ask(OURS, CAMERA);
        app.new Asks().onPermissionRequest(a);
        assertEquals("waiting", a.result);
        app.onRequestPermissionsResult(MainActivity.ASK_CAMERA, new String[] {Manifest.permission.CAMERA}, new int[] {PackageManager.PERMISSION_DENIED});
        assertEquals("denied", a.result);
        Ask b = new Ask(OURS, CAMERA, SOUND);
        app.new Asks().onPermissionRequest(b);
        app.onRequestPermissionsResult(MainActivity.ASK_CAMERA, new String[] {Manifest.permission.CAMERA}, new int[] {PackageManager.PERMISSION_GRANTED});
        assertEquals("granted " + CAMERA, b.result);
        shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.CAMERA);
        Ask c = new Ask(OURS, CAMERA);
        app.new Asks().onPermissionRequest(c);
        assertEquals("granted " + CAMERA, c.result);
    }
    @Test public void nobodyElseGetsTheCamera() {
        shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.CAMERA);
        Ask a = new Ask("https://example.com/", CAMERA), b = new Ask(OURS, SOUND);
        app.new Asks().onPermissionRequest(a);
        app.new Asks().onPermissionRequest(b);
        assertEquals("denied", a.result);
        assertEquals("denied", b.result);
    }
    @Test public void bridgeWorks() {
        Bridge b = new Bridge(app);
        b.buzz(30);
        assertTrue(shadowOf((Vibrator) app.getSystemService(Context.VIBRATOR_SERVICE)).isVibrating());
        b.copy("ABC234");
        shadowOf(Looper.getMainLooper()).idle();
        assertEquals("ABC234", ((ClipboardManager) app.getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip().getItemAt(0).getText().toString());
        b.share("Play with me");
        shadowOf(Looper.getMainLooper()).idle();
        assertEquals(Intent.ACTION_CHOOSER, shadowOf(app).getNextStartedActivity().getAction());
    }
    @Test public void backAsksTheGameFirst() {
        app.onBackPressed();
        assertTrue(shadowOf(app.web).getLastEvaluatedJavascript().contains("onAndroidBack"));
        shadowOf(app.web).getLastEvaluatedJavascriptCallback().onReceiveValue("true");
        assertFalse(app.isFinishing());
    }
    @Test public void survivesALostPage() {
        WebView old = app.web;
        app.new Pages().onRenderProcessGone(old, null);
        assertNotSame(old, app.web);
        assertEquals(Files.HOME, shadowOf(app.web).getLastLoadedUrl());
    }
}
