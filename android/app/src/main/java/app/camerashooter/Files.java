package app.camerashooter;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Serves the game out of the app, at an address of its own that never touches the internet. */
final class Files {
    /** Google reserves this name for exactly this use. https is needed for the camera. */
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        TYPES.put("html", "text/html");
        TYPES.put("js", "text/javascript");
        TYPES.put("css", "text/css");
        TYPES.put("woff2", "font/woff2");
        TYPES.put("png", "image/png");
        TYPES.put("jpg", "image/jpeg");
        TYPES.put("txt", "text/plain");
    }

    private Files() { }

    static boolean ours(Uri u) {
        return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && (u.getPort() == -1 || u.getPort() == 443);
    }

    /** null means: not ours, let the web view fetch it (Firebase, for playing with friends). */
    static WebResourceResponse answer(AssetManager assets, Uri u) {
        if (u == null || !HOST.equals(u.getHost())) return null;
        String path = u.getPath() == null || "/".equals(u.getPath()) ? "/index.html" : u.getPath();
        String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
        if (ours(u) && type != null && !path.contains("..")) {
            try {
                InputStream in = assets.open("www" + path);
                WebResourceResponse r = new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, in);
                r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
                return r;
            } catch (IOException e) { /* there is no such file */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
