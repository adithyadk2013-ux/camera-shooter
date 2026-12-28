package app.camerashooter;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Keeps the game inside the app up to date. The app has a whole copy of the game in it. When the website has a newer
 * one, this fetches the files that changed and checks each of them against files.txt. Only a complete set is ever used,
 * and if a new version does not start, the app goes back to its own copy. Plain Java, so it can be tested anywhere.
 */
final class Updates {
    /** What this app can do for the page. A game that needs a higher number needs a new app file. */
    static final int SHELL = 1;
    static final String LIST = "files.txt";
    private static final int TRIES = 3;
    private static final long MOST = 80L << 20, WAIT = 24L * 3600 * 1000;

    /** The copy inside the app. */
    interface Own { InputStream open(String path) throws IOException; }

    static final class NeedsApp extends IOException { NeedsApp() { super("needs a newer app"); } }

    /** files.txt: "camera-shooter version id shell", then "sha256 size path" for every file. */
    static final class Listing {
        final String version, id;
        final int shell;
        final Map<String, String> sums = new LinkedHashMap<>();
        final Map<String, Integer> sizes = new LinkedHashMap<>();
        final byte[] raw;

        Listing(byte[] raw) throws IOException {
            this.raw = raw;
            BufferedReader in = new BufferedReader(new InputStreamReader(new ByteArrayInputStream(raw), StandardCharsets.UTF_8));
            String[] top = String.valueOf(in.readLine()).trim().split(" ");
            if (top.length != 4 || !top[0].equals("camera-shooter") || !top[1].matches("\\d{1,4}(\\.\\d{1,4}){1,3}") || !top[2].matches("[0-9a-f]{10}") || !top[3].matches("\\d{1,4}")) throw new IOException("not a list");
            version = top[1];
            id = top[2];
            shell = Integer.parseInt(top[3]);
            long all = 0;
            for (String line; (line = in.readLine()) != null;) {
                if (line.trim().isEmpty()) continue;
                String[] p = line.trim().split(" ");
                if (p.length != 3 || !p[0].matches("[0-9a-f]{64}") || !p[1].matches("\\d{1,8}") || !safe(p[2])) throw new IOException("odd line");
                sums.put(p[2], p[0]);
                sizes.put(p[2], Integer.parseInt(p[1]));
                all += Integer.parseInt(p[1]);
            }
            if (!sums.containsKey("index.html") || all > MOST) throw new IOException("not a game");
        }
    }

    private final File home;
    private final Own own;
    private final String site;
    private final Listing inside;
    /** The newer game in use, or null for the copy inside the app. */
    private volatile Listing now;
    private volatile File folder;
    /** Fetching can take a while, and nothing else has to wait for it. */
    private final Object fetching = new Object();

    Updates(File home, Own own, String site) {
        this.home = home;
        this.own = own;
        this.site = site;
        Listing l = null;
        try (InputStream in = own.open(LIST)) { l = new Listing(all(in, 1 << 20)); } catch (IOException e) { /* never updates */ }
        inside = l;
    }

    static boolean safe(String path) {
        return path.matches("[A-Za-z0-9_-]+(\\.[A-Za-z0-9_-]+)*(/[A-Za-z0-9_-]+(\\.[A-Za-z0-9_-]+)*)*") && path.length() < 100;
    }

    /** Before the page is opened: the newest whole version there is on this phone. */
    synchronized void choose() {
        now = null;
        folder = null;
        String id = read("now");
        File f = new File(home, id);
        if (inside == null || !id.matches("[0-9a-f]{10}")) return;
        try {
            Listing l = new Listing(all(new FileInputStream(new File(f, LIST)), 1 << 20));
            /* A new app file brings a game of its own, and starts from that. */
            boolean fits = l.id.equals(id) && l.shell <= SHELL && inside.id.equals(read("base")) && newer(l, inside);
            for (String path : l.sums.keySet()) if (!l.sums.get(path).equals(inside.sums.get(path)) && new File(f, path).length() != l.sizes.get(path)) fits = false;
            String[] t = read("tries").split(" ");
            int tries = t.length == 2 && t[0].equals(id) ? number(t[1]) : 0;
            if (fits && tries >= TRIES) { write("bad", id + " " + System.currentTimeMillis()); fits = false; }
            if (!fits) throw new IOException("not that one");
            if (tries >= 0) write("tries", id + " " + (tries + 1));
            now = l;
            folder = f;
        } catch (IOException e) {
            new File(home, "now").delete();
            wipe(f);
        }
    }

    /** The page is up and running, so this version is fine. */
    synchronized void started() { if (now != null && now.id.equals(read("now"))) write("tries", now.id + " -1"); }

    InputStream open(String path) throws IOException {
        Listing l = now;
        File f = folder;
        if (l != null && f != null && safe(path)) {
            String sum = l.sums.get(path);
            if (sum != null && !sum.equals(inside.sums.get(path))) return new FileInputStream(new File(f, path));
        }
        return own.open(path);
    }

    String version() { Listing l = now != null ? now : inside; return l == null ? "" : l.version; }

    /** Looks at the website, and fetches what is new. True: there is a new version, and choose() will take it. */
    boolean look() throws IOException {
        if (inside == null) return false;
        synchronized (fetching) { return get(now, folder); }
    }

    private boolean get(Listing with, File at) throws IOException {
        Listing have = with != null ? with : inside, l = new Listing(fetch(LIST + "?t=" + System.currentTimeMillis(), 1 << 20));
        if (l.id.equals(have.id) || !newer(l, have)) return false;
        if (l.shell > SHELL) throw new NeedsApp();
        if (l.id.equals(read("now"))) return true;
        String[] bad = read("bad").split(" ");
        if (bad.length == 2 && bad[0].equals(l.id) && Math.abs(System.currentTimeMillis() - Long.parseLong(bad[1])) < WAIT) return false;
        File part = new File(home, "part"), f = new File(home, l.id);
        wipe(part);
        for (String path : l.sums.keySet()) {
            String sum = l.sums.get(path);
            if (sum.equals(inside.sums.get(path))) continue;
            byte[] data = null;
            if (with != null && sum.equals(with.sums.get(path))) data = all(new FileInputStream(new File(at, path)), l.sizes.get(path));
            if (data == null || !sum(data).equals(sum)) data = fetch(path + "?v=" + l.id, l.sizes.get(path));
            if (data.length != l.sizes.get(path) || !sum(data).equals(sum)) throw new IOException("damaged: " + path);
            save(new File(part, path), data);
        }
        save(new File(part, LIST), l.raw);
        synchronized (this) {
            wipe(f);
            if (!part.renameTo(f)) throw new IOException("no room");
            write("base", inside.id);
            write("now", l.id);
            File[] old = home.listFiles();
            if (old != null) for (File q : old) if (q.isDirectory() && !q.equals(f) && !q.equals(folder)) wipe(q);
        }
        return true;
    }

    /** Never back to an older one, whatever the website says. */
    private static boolean newer(Listing a, Listing b) {
        String[] x = a.version.split("\\."), y = b.version.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? Integer.parseInt(x[i]) : 0, q = i < y.length ? Integer.parseInt(y[i]) : 0;
            if (p != q) return p > q;
        }
        return !a.id.equals(b.id);
    }

    private byte[] fetch(String path, int most) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(site + path).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        c.setInstanceFollowRedirects(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException(path + ": " + c.getResponseCode());
            return all(c.getInputStream(), most);
        } finally { c.disconnect(); }
    }

    private static byte[] all(InputStream from, int most) throws IOException {
        try (InputStream in = from; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0;) {
                out.write(b, 0, n);
                if (out.size() > most) throw new IOException("too big");
            }
            return out.toByteArray();
        }
    }

    static String sum(byte[] data) {
        try {
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(data)) s.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
            return s.toString();
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    private static void save(File f, byte[] data) throws IOException {
        File up = f.getParentFile();
        if (up != null && !up.isDirectory() && !up.mkdirs()) throw new IOException("no folder");
        try (OutputStream out = new FileOutputStream(f)) { out.write(data); }
    }

    private String read(String name) {
        try { return new String(all(new FileInputStream(new File(home, name)), 200), StandardCharsets.UTF_8).trim(); } catch (IOException e) { return ""; }
    }

    private void write(String name, String text) {
        try { save(new File(home, name), text.getBytes(StandardCharsets.UTF_8)); } catch (IOException e) { /* then it fetches it once more */ }
    }

    private static int number(String s) { return s.matches("-?\\d{1,4}") ? Integer.parseInt(s) : 0; }

    private static void wipe(File f) {
        File[] in = f.listFiles();
        if (in != null) for (File q : in) wipe(q);
        f.delete();
    }
}
