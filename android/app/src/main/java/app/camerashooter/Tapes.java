package app.camerashooter;

import android.Manifest;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** A video that is still being recorded. It goes straight into the gallery, piece by piece, so it can be as long as the phone has room.
    Behind the pieces comes a list of what is where, and only with that list it can be watched. The page sends one now and then, and
    whenever you leave the app: up to there the video is finished, whatever happens afterwards. What comes later goes behind it, and
    then a newer list, and the old one is marked as empty space. */
final class Tapes {
    private static final String ALBUM = "Camera Shooter";
    private final Context app;
    /** at: where the video is. end: up to where it is finished. list: where the newest list is. Still known when the app was closed. */
    private final SharedPreferences kept;
    private ParcelFileDescriptor door;
    private FileOutputStream out;
    /** Where the piece begins that is being written. If there is no room for all of it, it goes again. */
    private long good;

    Tapes(Context app) { this.app = app; kept = app.getSharedPreferences("tape", Context.MODE_PRIVATE); }

    /** Up to Android 9 an app may put something into the gallery only if you allow it. */
    static boolean asks(Context c) { return Build.VERSION.SDK_INT < 29 && c.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED; }

    synchronized boolean open(String type) {
        left();
        boolean mp4 = type != null && type.startsWith("video/mp4");
        String mime = mp4 ? "video/mp4" : "video/webm", name = "camera-shooter-video" + new SimpleDateFormat("-yyyyMMdd-HHmmss", Locale.US).format(new Date()) + (mp4 ? ".mp4" : ".webm"), at;
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/" + ALBUM);
                /* Nobody else sees it before it can be watched. */
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri to = app.getContentResolver().insert(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                if (to == null) return false;
                at = to.toString();
            } else {
                File box = album(), f = new File(box, name);
                /* Two in the same second. */
                for (int i = 2; f.exists(); i++) f = new File(box, name.replace(".", "-" + i + "."));
                at = f.getPath();
            }
        } catch (RuntimeException e) { return false; }
        kept.edit().clear().putString("at", at).putString("type", mime).commit();
        good = 0;
        try { file(at); return true; } catch (IOException | RuntimeException e) { drop(); return false; }
    }

    @SuppressWarnings("deprecation")
    private static File album() {
        File box = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), ALBUM);
        if (!box.isDirectory() && !box.mkdirs()) throw new IllegalStateException();
        return box;
    }

    private FileChannel file(String at) throws IOException {
        if (out == null) {
            door = at.startsWith("content:") ? app.getContentResolver().openFileDescriptor(Uri.parse(at), "rw") : ParcelFileDescriptor.open(new File(at), ParcelFileDescriptor.MODE_READ_WRITE | ParcelFileDescriptor.MODE_CREATE);
            if (door == null) throw new IOException();
            out = new FileOutputStream(door.getFileDescriptor());
        }
        return out.getChannel();
    }

    /** Android looks at a video again when it is closed, so that the gallery knows how long it is by now. */
    private void shut() {
        try { if (door != null) door.close(); } catch (IOException e) { /* closed all the same */ }
        door = null;
        out = null;
    }

    /** first: here a new piece begins. false: there is no room for it. */
    synchronized boolean add(byte[] bytes, boolean first) {
        String at = kept.getString("at", null);
        if (at == null) return false;
        FileChannel to = null;
        try {
            to = file(at);
            long end = to.size();
            if (first) good = end;
            ByteBuffer b = ByteBuffer.wrap(bytes);
            while (b.hasRemaining()) end += to.write(b, end);
            return true;
        } catch (IOException | RuntimeException e) {
            try { if (to != null) to.truncate(good); } catch (IOException x) { /* the list does not name it */ }
            return false;
        }
    }

    /** The last bytes that came are a list, this many. 0: this kind of video needs none. last: the video is over. */
    synchronized boolean seal(int list, boolean last) {
        String at = kept.getString("at", null);
        if (at == null) return false;
        try {
            FileChannel to = file(at);
            long end = to.size(), was = kept.getLong("list", -1);
            boolean first = kept.getLong("end", 0) == 0;
            if (end == 0) return false;
            /* First remember the new one, then take away the old one. In between there are two, and that does no harm. */
            kept.edit().putLong("end", end).putLong("list", list > 0 ? end - list : -1).commit();
            if (list > 0 && was >= 0) to.write(ByteBuffer.wrap(new byte[] {'f', 'r', 'e', 'e'}), was + 4);
            shut();
            show(at, first);
            if (last) kept.edit().clear().commit();
            return true;
        } catch (IOException | RuntimeException e) { return false; }
    }

    private void show(String at, boolean first) {
        if (!at.startsWith("content:")) { MediaScannerConnection.scanFile(app, new String[] {at}, new String[] {kept.getString("type", "video/mp4")}, null); return; }
        if (!first || Build.VERSION.SDK_INT < 29) return;
        ContentValues ready = new ContentValues();
        ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
        app.getContentResolver().update(Uri.parse(at), ready, null, null);
    }

    /** Nothing worth keeping. */
    synchronized void drop() {
        String at = kept.getString("at", null);
        shut();
        kept.edit().clear().commit();
        if (at == null) return;
        try { if (at.startsWith("content:")) app.getContentResolver().delete(Uri.parse(at), null, null); else if (!new File(at).delete()) shut(); } catch (RuntimeException e) { /* gone already */ }
    }

    /** The game was closed in the middle of a video. true: that one is in the gallery, up to where it was finished. */
    synchronized boolean left() {
        String at = kept.getString("at", null);
        long end = kept.getLong("end", 0);
        shut();
        if (at == null) return false;
        if (end == 0) { drop(); return false; }
        try {
            FileChannel to = file(at);
            boolean there = to.size() >= end;
            if (to.size() > end) to.truncate(end);
            shut();
            if (there) show(at, false);
            return there;
        } catch (IOException | RuntimeException e) { shut(); return false; } finally { kept.edit().clear().commit(); }
    }
}
