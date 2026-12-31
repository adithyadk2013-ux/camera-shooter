package app.camerashooter;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** The things the game asks Android for. In the page it is called CSAndroid. */
final class Bridge {
    private final MainActivity app;

    Bridge(MainActivity app) { this.app = app; }

    /** The game is up. Then: is there a newer one? And: open that one now. */
    @JavascriptInterface public void started() { app.updates.started(); }
    @JavascriptInterface public void look() { app.look(); }
    @JavascriptInterface public void renew() { app.runOnUiThread(app::renew); }

    /** Which app file this is. The game inside can be newer. */
    @JavascriptInterface
    public String version() {
        try { return app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return ""; }
    }

    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public void buzz(int ms) {
        Vibrator v = (Vibrator) app.getSystemService(Context.VIBRATOR_SERVICE);
        if (v == null || !v.hasVibrator()) return;
        long time = Math.max(1, Math.min(ms, 400));
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(time, VibrationEffect.DEFAULT_AMPLITUDE));
        else v.vibrate(time);
    }

    @JavascriptInterface
    public void copy(String text) {
        app.runOnUiThread(() -> {
            ClipboardManager c = (ClipboardManager) app.getSystemService(Context.CLIPBOARD_SERVICE);
            if (c != null) c.setPrimaryClip(ClipData.newPlainText("Camera Shooter", text));
        });
    }

    @JavascriptInterface
    public void share(String text) {
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(
                new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
    }

    /* ---------- your best moment as a video, and photos ---------- */
    /* The page hands it over in pieces, because only words fit through here. */
    private static final int MOST = 60 * 1024 * 1024;
    private String film = Films.MP4;
    /** Where the last one went, to open it. */
    private volatile Uri saved;

    /** This app takes photos as well. The page asks, because older ones do not. */
    @JavascriptInterface public boolean photos() { return true; }

    @JavascriptInterface
    public synchronized void filmStart(String type) {
        film = Films.name(type);
        File f = Films.file(app, film), box = f.getParentFile();
        if (box != null && !box.isDirectory() && !box.mkdirs()) return;
        try (FileOutputStream out = new FileOutputStream(f)) { out.flush(); } catch (IOException e) { /* the next piece tells */ }
    }

    @JavascriptInterface
    public synchronized boolean filmPart(String piece) {
        File f = Films.file(app, film);
        if (!f.exists() || f.length() > MOST) return false;
        try (FileOutputStream out = new FileOutputStream(f, true)) { out.write(Base64.decode(piece, Base64.DEFAULT)); return true; } catch (IOException | IllegalArgumentException e) { return false; }
    }

    /** Opens the list of apps that take a video or a photo. */
    @JavascriptInterface
    public boolean filmSend(String text) {
        if (Films.file(app, film).length() == 0) return false;
        Uri at = Films.uri(film);
        Intent send = new Intent(Intent.ACTION_SEND).setType(Films.type(film)).putExtra(Intent.EXTRA_STREAM, at).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri("", at));
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)));
        return true;
    }

    /** From Android 10 on an app may put a video or photo of its own among the others without asking. */
    @JavascriptInterface public boolean filmSaves() { return Build.VERSION.SDK_INT >= 29; }

    @JavascriptInterface
    public boolean filmSave() {
        File f = Films.file(app, film);
        if (Build.VERSION.SDK_INT < 29 || f.length() == 0) return false;
        boolean still = Films.JPG.equals(film);
        ContentResolver to = app.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, dated(film));
        v.put(MediaStore.MediaColumns.MIME_TYPE, Films.type(film));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, (still ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_MOVIES) + "/Camera Shooter");
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri at = null;
        try {
            at = to.insert(still ? MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) : MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
            if (at == null) return false;
            copy(f, to, at);
            ContentValues ready = new ContentValues();
            ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
            to.update(at, ready, null, null);
            saved = at;
            return true;
        } catch (IOException | RuntimeException e) {
            if (at != null) try { to.delete(at, null, null); } catch (RuntimeException x) { /* Android clears it up */ }
            return false;
        }
    }

    /** Every file its own name: Android gives up after some thirty of the same. */
    private static String dated(String name) {
        int dot = name.lastIndexOf('.');
        return name.substring(0, dot) + new SimpleDateFormat("-yyyyMMdd-HHmmss", Locale.US).format(new Date()) + name.substring(dot);
    }

    /** Shows the one that was just saved, in the gallery or a player. */
    @JavascriptInterface
    public boolean filmOpen() {
        Uri at = saved;
        if (at == null) return false;
        Intent show = new Intent(Intent.ACTION_VIEW).setDataAndType(at, Films.type(film)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { app.startActivity(show); return true; } catch (ActivityNotFoundException | SecurityException e) { return false; }
    }

    private static void copy(File from, ContentResolver to, Uri at) throws IOException {
        try (FileInputStream in = new FileInputStream(from); OutputStream out = to.openOutputStream(at)) {
            if (out == null) throw new IOException();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0;) out.write(b, 0, n);
        }
    }

    /** For Android 7 to 9, and whenever the other way fails: Android asks where to keep it. The answer comes to MainActivity. */
    @JavascriptInterface
    public boolean filmKeep() {
        if (Films.file(app, film).length() == 0) return false;
        Intent ask = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(Films.type(film)).putExtra(Intent.EXTRA_TITLE, dated(film));
        app.runOnUiThread(() -> { try { app.startActivityForResult(ask, MainActivity.KEEP); } catch (ActivityNotFoundException e) { app.kept("no"); } });
        return true;
    }

    /* ---------- a video of everything, see Tapes ---------- */
    /** yes, no, or ask: then Android asks you, and the page hears the answer through onAndroidTape. */
    @JavascriptInterface
    public String tapeOpen(String type) {
        if (Tapes.asks(app)) { app.askTape(type); return "ask"; }
        return app.tapes.open(type) ? "yes" : "no";
    }

    @JavascriptInterface
    public boolean tapeAdd(String piece, boolean first) {
        try { return app.tapes.add(Base64.decode(piece, Base64.DEFAULT), first); } catch (IllegalArgumentException e) { return false; }
    }

    @JavascriptInterface public boolean tapeSeal(int list, boolean last) { return app.tapes.seal(list, last); }
    @JavascriptInterface public void tapeDrop() { app.tapes.drop(); }
    @JavascriptInterface public boolean tapeLeft() { return app.tapes.left(); }

    /* ---------- a newer app file ---------- */
    /** What is installed: its name for people, its number, how big it is, and in how many pieces the page can have it. */
    @JavascriptInterface
    public String appMine() {
        File f = AppFile.installed(app);
        if (f == null || f.length() == 0) return "";
        try { return "{\"v\":\"" + version() + "\",\"c\":" + AppFile.code(AppFile.mine(app)) + ",\"s\":" + f.length() + ",\"n\":" + (f.length() + AppFile.PIECE - 1) / AppFile.PIECE + "}"; } catch (PackageManager.NameNotFoundException e) { return ""; }
    }

    /** So that the owner can put it online for everybody. */
    @JavascriptInterface
    public String appPiece(int i) {
        File f = AppFile.installed(app);
        try { return f == null ? "" : Base64.encodeToString(AppFile.piece(f, i), Base64.NO_WRAP); } catch (IOException e) { return ""; }
    }

    @JavascriptInterface
    public synchronized boolean appStart() {
        File f = Films.file(app, Films.APK), box = f.getParentFile();
        if (box != null && !box.isDirectory() && !box.mkdirs()) return false;
        try (FileOutputStream out = new FileOutputStream(f)) { out.flush(); return true; } catch (IOException e) { return false; }
    }

    @JavascriptInterface
    public synchronized boolean appPart(String piece) {
        File f = Films.file(app, Films.APK);
        if (!f.exists() || f.length() > MOST) return false;
        try (FileOutputStream out = new FileOutputStream(f, true)) { out.write(Base64.decode(piece, Base64.DEFAULT)); return true; } catch (IOException | IllegalArgumentException e) { return false; }
    }

    /** Checks it, then Android asks the player. Nothing when it asks, otherwise why not: see AppFile.wrong. no: this phone cannot. */
    @JavascriptInterface
    public synchronized String appInstall(String sum) {
        File f = Films.file(app, Films.APK);
        String why = AppFile.wrong(app, f, sum);
        if (!why.isEmpty()) { if (!"none".equals(why)) f.delete(); return why; }
        Uri at = Films.uri(Films.APK);
        Intent ask = new Intent(Intent.ACTION_VIEW).setDataAndType(at, Films.type(Films.APK)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { app.startActivity(ask); return ""; } catch (ActivityNotFoundException | SecurityException e) { return "no"; }
    }

    boolean keepIn(Uri at) {
        try { copy(Films.file(app, film), app.getContentResolver(), at); saved = at; return true; } catch (IOException | RuntimeException e) { return false; }
    }

    void toast(String text) { Toast.makeText(app, text, Toast.LENGTH_SHORT).show(); }
}
