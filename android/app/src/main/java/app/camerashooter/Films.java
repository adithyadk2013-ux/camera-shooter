package app.camerashooter;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Your best moment as a video, a photo, or a newer app file: one file, which only the app that gets it may read. */
public final class Films extends ContentProvider {
    static final String HOST = "app.camerashooter.films", MP4 = "camera-shooter-best-moment.mp4", WEBM = "camera-shooter-best-moment.webm", JPG = "camera-shooter-photo.jpg", APK = "camera-shooter.apk";

    static File file(Context c, String name) { return new File(new File(c.getCacheDir(), "film"), name); }
    static Uri uri(String name) { return new Uri.Builder().scheme("content").authority(HOST).appendPath(name).build(); }
    static String type(String name) { return APK.equals(name) ? "application/vnd.android.package-archive" : JPG.equals(name) ? "image/jpeg" : MP4.equals(name) ? "video/mp4" : "video/webm"; }
    static String name(String type) { return "image/jpeg".equals(type) ? JPG : "video/mp4".equals(type) ? MP4 : WEBM; }

    /** Only these names exist, whatever somebody asks for. */
    private File find(Uri u) {
        String name = u.getPathSegments().size() == 1 ? u.getPathSegments().get(0) : "";
        return MP4.equals(name) || WEBM.equals(name) || JPG.equals(name) || APK.equals(name) ? file(getContext(), name) : null;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return find(u) == null ? null : type(u.getLastPathSegment()); }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        File f = find(u);
        if (f == null || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri u, String[] want, String where, String[] args, String order) {
        File f = find(u);
        if (f == null) return null;
        String[] columns = want == null ? new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : want;
        Object[] row = new Object[columns.length];
        for (int i = 0; i < columns.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(columns[i]) ? f.getName() : OpenableColumns.SIZE.equals(columns[i]) ? (Object) f.length() : null;
        MatrixCursor c = new MatrixCursor(columns, 1);
        c.addRow(row);
        return c;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String where, String[] args) { return 0; }
    @Override public int update(Uri u, ContentValues v, String where, String[] args) { return 0; }
}
