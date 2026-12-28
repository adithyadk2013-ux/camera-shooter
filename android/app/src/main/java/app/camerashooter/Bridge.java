package app.camerashooter;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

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

    void toast(String text) { Toast.makeText(app, text, Toast.LENGTH_SHORT).show(); }
}
