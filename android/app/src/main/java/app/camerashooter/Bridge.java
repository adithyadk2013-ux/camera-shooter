package app.camerashooter;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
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

/** The things the game asks Android for. In the page it is called CSAndroid. */
final class Bridge {
    private final MainActivity app;

    Bridge(MainActivity app) { this.app = app; }

    /** The game is up. Then: is there a newer one? And: open that one now. */
    @JavascriptInterface public void started() { app.updates.started(); }
    @JavascriptInterface public void look() { app.look(); }
    @JavascriptInterface public void renew() { app.runOnUiThread(app::renew); }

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

    /* ---------- your best moment as a video ---------- */
    /* The page hands it over in pieces, because only words fit through here. */
    private static final int MOST = 60 * 1024 * 1024;
    private String film = Films.MP4;

    @JavascriptInterface
    public synchronized void filmStart(String type) {
        film = "video/mp4".equals(type) ? Films.MP4 : Films.WEBM;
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

    /** Opens the list of apps that take a video. */
    @JavascriptInterface
    public boolean filmSend(String text) {
        if (Films.file(app, film).length() == 0) return false;
        Uri at = Films.uri(film);
        Intent send = new Intent(Intent.ACTION_SEND).setType(Films.type(film)).putExtra(Intent.EXTRA_STREAM, at).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri("", at));
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)));
        return true;
    }

    /** From Android 10 on an app may put a video of its own among the others without asking. */
    @JavascriptInterface public boolean filmSaves() { return Build.VERSION.SDK_INT >= 29; }

    @JavascriptInterface
    public boolean filmSave() {
        File f = Films.file(app, film);
        if (Build.VERSION.SDK_INT < 29 || f.length() == 0) return false;
        ContentResolver to = app.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, film);
        v.put(MediaStore.MediaColumns.MIME_TYPE, Films.type(film));
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Camera Shooter");
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri at = null;
        try {
            at = to.insert(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
            if (at == null) return false;
            try (FileInputStream in = new FileInputStream(f); OutputStream out = to.openOutputStream(at)) {
                if (out == null) throw new IOException();
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0;) out.write(b, 0, n);
            }
            ContentValues ready = new ContentValues();
            ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
            to.update(at, ready, null, null);
            return true;
        } catch (IOException | RuntimeException e) {
            if (at != null) try { to.delete(at, null, null); } catch (RuntimeException x) { /* Android clears it up */ }
            return false;
        }
    }

    void toast(String text) { Toast.makeText(app, text, Toast.LENGTH_SHORT).show(); }
}
