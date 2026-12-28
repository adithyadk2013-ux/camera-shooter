package app.camerashooter;

import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Checks Updates against a website of its own. It needs only Java, no phone, from the folder android:
    javac -d /tmp/check app/src/main/java/app/camerashooter/Updates.java test/UpdatesCheck.java
    java -cp /tmp/check app.camerashooter.UpdatesCheck */
public class UpdatesCheck {
    static final Map<String, byte[]> inApp = new HashMap<>(), online = new HashMap<>();
    static final List<String> asked = new ArrayList<>();
    static int bad, port;
    static HttpServer server;

    interface Work { void run() throws Exception; }
    static void check(String name, Work w) { try { w.run(); System.out.println("ok   " + name); } catch (Throwable t) { bad++; System.out.println("BAD  " + name + ": " + t); } }
    static void same(Object want, Object got) { if (want == null ? got != null : !want.equals(got)) throw new AssertionError("wanted " + want + ", got " + got); }

    static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    static String id(int n) { return String.format("%010x", n); }
    /** Fills a game: name, text, name, text ... and its list. */
    static void game(Map<String, byte[]> to, String version, int id, int shell, String... files) {
        to.clear();
        StringBuilder s = new StringBuilder("camera-shooter " + version + " " + id(id) + " " + shell + "\n");
        for (int i = 0; i < files.length; i += 2) { to.put(files[i], b(files[i + 1])); s.append(Updates.sum(b(files[i + 1]))).append(' ').append(b(files[i + 1]).length).append(' ').append(files[i]).append('\n'); }
        to.put("files.txt", b(s.toString()));
    }
    static Updates app(File home) {
        return new Updates(home, p -> { byte[] d = inApp.get(p); if (d == null) throw new FileNotFoundException(p); return new ByteArrayInputStream(d); }, "http://127.0.0.1:" + port + "/");
    }
    static String page(Updates u, String path) throws IOException { return new String(u.open(path).readAllBytes(), StandardCharsets.UTF_8); }
    static File home() throws IOException { return new File(Files.createTempDirectory("game").toFile(), "game"); }
    static void wipe(File f) { File[] in = f.listFiles(); if (in != null) for (File q : in) wipe(q); f.delete(); }
    static void own() { game(inApp, "2.7.1", 1, 1, "index.html", "one", "js/a.js", "a1", "js/b.js", "b1"); asked.clear(); }

    public static void main(String[] args) throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        port = server.getAddress().getPort();
        server.createContext("/", x -> {
            String p = x.getRequestURI().getPath().substring(1);
            byte[] d = online.get(p);
            asked.add(p);
            x.sendResponseHeaders(d == null ? 404 : 200, d == null ? -1 : d.length == 0 ? -1 : d.length);
            if (d != null) x.getResponseBody().write(d);
            x.close();
        });
        server.start();

        check("the same game: nothing to fetch", () -> {
            own(); online.clear(); online.putAll(inApp);
            Updates u = app(home()); u.choose();
            same(false, u.look()); same("one", page(u, "index.html")); same("[files.txt]", asked.toString()); same("2.7.1", u.version());
        });
        check("a new game: only what changed is fetched, and used from the next opening on", () -> {
            own(); game(online, "2.8", 2, 1, "index.html", "two", "js/a.js", "a1", "js/b.js", "b2", "js/c.js", "c2");
            File h = home(); Updates u = app(h); u.choose();
            same(true, u.look());
            same(false, asked.contains("js/a.js")); same("one", page(u, "index.html")); same("b1", page(u, "js/b.js"));
            same(true, u.look());
            u.choose(); u.started();
            same("two", page(u, "index.html")); same("a1", page(u, "js/a.js")); same("b2", page(u, "js/b.js")); same("c2", page(u, "js/c.js")); same("2.8", u.version());
            same(false, u.look());
            /* The app was closed, and there is no internet. */
            online.clear(); u = app(h); u.choose(); same("two", page(u, "index.html"));
            try { u.look(); throw new AssertionError("no internet, no error"); } catch (IOException e) { /* right */ }
            same("two", page(u, "index.html"));
            /* The one after that: what did not change comes from the last one. */
            game(online, "2.8.1", 3, 1, "index.html", "three", "js/a.js", "a3", "js/b.js", "b2", "js/c.js", "c2"); asked.clear();
            same(true, u.look()); same(false, asked.contains("js/b.js")); same("two", page(u, "index.html"));
            u.choose(); same("three", page(u, "index.html")); same("a3", page(u, "js/a.js")); same("b2", page(u, "js/b.js"));
            for (int i = 0; i < 9; i++) { u.started(); u = app(h); u.choose(); }
            same("three", page(u, "index.html"));
        });
        check("damaged or missing files are never used", () -> {
            own(); File h = home(); Updates u = app(h); u.choose();
            game(online, "2.8", 2, 1, "index.html", "two", "js/b.js", "b2"); online.put("js/b.js", b("bX"));
            try { u.look(); throw new AssertionError("took a damaged file"); } catch (IOException e) { /* right */ }
            u.choose(); same("one", page(u, "index.html")); same("b1", page(u, "js/b.js"));
            online.remove("js/b.js");
            try { u.look(); throw new AssertionError("took half a game"); } catch (IOException e) { /* right */ }
            online.put("js/b.js", b("b2")); same(true, u.look()); u.choose(); same("b2", page(u, "js/b.js"));
            /* Something is gone from the phone later on. */
            new File(h, id(2) + "/js/b.js").delete(); u = app(h); u.choose(); same("one", page(u, "index.html"));
        });
        check("a new game that does not start is given up after three times", () -> {
            own(); game(online, "2.8", 2, 1, "index.html", "broken"); File h = home(); Updates u = app(h); u.choose(); same(true, u.look());
            for (int i = 0; i < 3; i++) { u = app(h); u.choose(); same("broken", page(u, "index.html")); }
            u = app(h); u.choose(); same("one", page(u, "index.html")); same(false, u.look());
            game(online, "2.8.1", 4, 1, "index.html", "mended"); same(true, u.look()); u.choose(); u.started(); same("mended", page(u, "index.html"));
        });
        check("never an older one, and never one this app is too old for", () -> {
            own(); Updates u = app(home()); u.choose();
            for (String v : new String[] {"2.7", "2.6.9", "1.99"}) { game(online, v, 5, 1, "index.html", "old"); same(false, u.look()); }
            game(online, "2.10", 6, 1, "index.html", "ten"); same(true, u.look());
            game(online, "3.0", 7, 2, "index.html", "x");
            try { u.look(); throw new AssertionError("too new"); } catch (Updates.NeedsApp e) { /* right */ }
        });
        check("a new app file starts from its own game", () -> {
            own(); game(online, "2.8", 2, 1, "index.html", "two"); File h = home(); Updates u = app(h); u.choose(); u.look(); u.choose(); u.started(); same("two", page(u, "index.html"));
            game(inApp, "2.9", 8, 1, "index.html", "nine"); u = app(h); u.choose(); same("nine", page(u, "index.html")); same(false, u.look());
        });
        check("odd lists and odd names are refused", () -> {
            own(); Updates u = app(home()); u.choose(); String sum = Updates.sum(b("x"));
            for (String s : new String[] {"", "<html>", "camera-shooter 9 " + id(9) + " 1\n", "camera-shooter 9.0 " + id(9) + " 1\n" + sum + " 1 js/a.js\n", "camera-shooter 9.0 " + id(9) + " 1\n" + sum + " 1 index.html\n" + sum + " 1 ../x.js\n", "camera-shooter 9.0 " + id(9) + " 1\n" + sum + " 99999999 index.html\n"}) {
                online.put("files.txt", b(s));
                try { u.look(); throw new AssertionError("took: " + s); } catch (IOException e) { /* right */ }
            }
            for (String p : new String[] {"../a", "/a", "a/../b", "a//b", ".a", "a/.b", "a b", "", "a/", "a\\b"}) same(false, Updates.safe(p));
            for (String p : new String[] {"index.html", "js/a.js", "vendor/three.min.js", "maps/moon-base.jpg", "fonts/archivo.woff2"}) same(true, Updates.safe(p));
        });
        check("a file that is not there says so, and an app without a list never looks", () -> {
            own(); Updates u = app(home()); u.choose();
            try { page(u, "js/none.js"); throw new AssertionError(); } catch (FileNotFoundException e) { /* right */ }
            inApp.remove("files.txt"); u = app(home()); u.choose(); asked.clear(); same(false, u.look()); same("one", page(u, "index.html")); same(0, asked.size());
        });
        server.stop(0);
        System.out.println(bad == 0 ? "all fine" : bad + " bad");
        System.exit(bad == 0 ? 0 : 1);
    }
}
