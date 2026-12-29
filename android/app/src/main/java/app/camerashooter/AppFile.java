package app.camerashooter;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;

/** The app file itself: the one that is installed, and a newer one that the game fetched. The game inside renews itself
    (Updates), but what is around it only changes when Android installs a newer file. Android always asks you first. */
final class AppFile {
    static final int PIECE = 196608;

    private AppFile() { }

    static long code(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : oldCode(p); }
    @SuppressWarnings("deprecation") private static long oldCode(PackageInfo p) { return p.versionCode; }

    @SuppressWarnings("deprecation")
    static PackageInfo mine(Context c) throws PackageManager.NameNotFoundException { return c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES); }

    /** The file this app was installed from, or nothing when a shop cut it into parts. */
    static File installed(Context c) {
        ApplicationInfo a = c.getApplicationInfo();
        return a.splitSourceDirs == null || a.splitSourceDirs.length == 0 ? new File(a.sourceDir) : null;
    }

    static byte[] piece(File f, int i) throws IOException {
        try (RandomAccessFile in = new RandomAccessFile(f, "r")) {
            long from = (long) i * PIECE;
            if (i < 0 || from >= in.length()) return new byte[0];
            byte[] b = new byte[(int) Math.min(PIECE, in.length() - from)];
            in.seek(from);
            in.readFully(b);
            return b;
        }
    }

    static String sum(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0;) d.update(b, 0, n);
            StringBuilder s = new StringBuilder();
            for (byte x : d.digest()) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
            return s.toString();
        } catch (NoSuchAlgorithmException e) { throw new IOException(e); }
    }

    /** Nothing when this file may go over the installed app. Otherwise why not. none: not here. broken: not all of it.
        other: not Camera Shooter, or not from the same maker. old: not newer than this one. */
    @SuppressWarnings("deprecation")
    static String wrong(Context c, File f, String sum) {
        try {
            if (f.length() == 0) return "none";
            if (!sum(f).equals(sum)) return "broken";
            PackageInfo now = mine(c), next = c.getPackageManager().getPackageArchiveInfo(f.getPath(), PackageManager.GET_SIGNATURES);
            if (next == null) return "broken";
            if (!now.packageName.equals(next.packageName)) return "other";
            Signature[] a = now.signatures, b = next.signatures;
            /* Some phones do not say whose it is. Then Android finds out: it never puts another maker's file over this app. */
            if (a != null && b != null && b.length > 0 && !Arrays.equals(a, b)) return "other";
            return code(next) > code(now) ? "" : "old";
        } catch (IOException | PackageManager.NameNotFoundException | RuntimeException e) { return "broken"; }
    }

    /** After the update nobody needs it any more. */
    static void tidy(Context c) {
        File f = Films.file(c, Films.APK);
        try { if (f.exists() && f.lastModified() < mine(c).lastUpdateTime) f.delete(); } catch (PackageManager.NameNotFoundException | RuntimeException e) { /* Android clears it up */ }
    }
}
