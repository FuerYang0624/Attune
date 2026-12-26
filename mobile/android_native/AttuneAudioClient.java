package io.github.fueryang0624.attune;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Feed Android's WebView through the same network stack used for audio validation.
 * Opaque handles are scoped to this WebView, never exposed through a listening port.
 * Keep the previous handle for rollback. The browser owns the response stream.
 */
final class AttuneAudioClient extends BridgeWebViewClient {
    private final String base;
    private final Map<String, String> routes = new LinkedHashMap<>();
    private static final String TEST = "silent-wav";
    private static final String AGENT = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36";

    AttuneAudioClient(Bridge bridge) {
        super(bridge);
        base = bridge.getLocalUrl().replaceAll("/+$", "") + "/_attune_media/";
    }

    synchronized String register(String source, boolean diagnostic) throws IOException {
        if (!diagnostic) checkUrl(source);
        String route = base + UUID.randomUUID().toString();
        if (routes.size() >= 6) routes.remove(routes.keySet().iterator().next());
        routes.put(route, diagnostic ? TEST : source);
        return route;
    }

    private static URL checkUrl(String address) throws IOException {
        URL url = new URL(address);
        if (!("https".equals(url.getProtocol()) || "http".equals(url.getProtocol()))
                || url.getHost().isEmpty() || url.getUserInfo() != null)
            throw new IOException("Invalid audio URL");
        return url;
    }

    static HttpURLConnection connect(String address, String range, boolean probe) throws IOException {
        URL u = checkUrl(address);
        for (int n = 0; n < 5; n++) {
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(probe ? 2500 : 4000);
            c.setReadTimeout(probe ? 3000 : 7500);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", AGENT);
            c.setRequestProperty("Accept-Encoding", "identity");
            if (range != null) c.setRequestProperty("Range", range);
            try {
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) {
                    u = checkUrl(new URL(u, c.getHeaderField("Location")).toString());
                    c.disconnect();
                    continue;
                }
                // Some storage servers reject a bounded probe but support ordinary GET.
                if (range != null && (code == 416 || code == 400) && range.startsWith("bytes=0-")) {
                    c.disconnect();
                    range = null;
                    continue;
                }
                return c;
            } catch (IOException e) {
                c.disconnect();
                throw e;
            }
        }
        throw new IOException("Too many redirects");
    }

    private static WebResourceResponse empty(int code) {
        return new WebResourceResponse("text/plain", "utf-8", code, "Unavailable",
                new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        String route = req.getUrl().toString();
        if (!route.startsWith(base)) return super.shouldInterceptRequest(view, req);
        String source;
        synchronized (this) { source = routes.get(route); }
        if (source == null || !"GET".equals(req.getMethod()) || req.isForMainFrame()) return empty(404);
        String range = null;
        for (Map.Entry<String,String> header : req.getRequestHeaders().entrySet()) {
            if ("Range".equalsIgnoreCase(header.getKey())) range = header.getValue();
        }
        if (range != null && !range.matches("bytes=[0-9]{0,18}-[0-9]{0,18}")) return empty(416);
        if (TEST.equals(source)) return sample(range);
        HttpURLConnection connection = null;
        try {
            connection = connect(source, range, false);
            final HttpURLConnection c = connection;
            int code = c.getResponseCode();
            if (code != 200 && code != 206) {
                c.disconnect();
                return empty(code >= 400 && code < 600 ? code : 502);
            }
            Map<String,String> headers = new HashMap<>();
            for (String name : new String[]{"Content-Range","Content-Length","Accept-Ranges"}) {
                String value = c.getHeaderField(name);
                if (value != null) headers.put(name, value);
            }
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            String type = c.getContentType();
            type = type == null ? "" : type.split(";")[0].trim().toLowerCase(Locale.ROOT);
            if (type.startsWith("text/") || type.contains("html") || type.contains("json") || type.startsWith("image/")) {
                c.disconnect();
                return empty(415);
            }
            if (!type.startsWith("audio/")) {
                String path = c.getURL().getPath().toLowerCase(Locale.ROOT);
                type = path.endsWith(".flac") ? "audio/flac" : path.endsWith(".m4a") || path.endsWith(".mp4") ?
                        "audio/mp4" : path.endsWith(".wav") ? "audio/wav" : "audio/mpeg";
            }
            InputStream data = new FilterInputStream(c.getInputStream()) {
                @Override public void close() throws IOException {
                    try { super.close(); } finally { c.disconnect(); }
                }
            };
            return new WebResourceResponse(type, null, code, code == 206 ? "Partial Content" : "OK", headers, data);
        } catch (IOException | RuntimeException e) {
            if (connection != null) connection.disconnect();
            return empty(502);
        }
    }

    // Two seconds of silence. Uses the same route and byte-range path as playback.
    private static WebResourceResponse sample(String range) {
        int bytes = 44100 * 2 * 2;
        byte[] wav = new byte[44 + bytes];
        ByteBuffer b = ByteBuffer.wrap(wav).order(ByteOrder.LITTLE_ENDIAN);
        b.putInt(0x46464952).putInt(bytes+36).putInt(0x45564157).putInt(0x20746d66).putInt(16)
            .putShort((short)1).putShort((short)1).putInt(44100).putInt(88200).putShort((short)2)
            .putShort((short)16).putInt(0x61746164).putInt(bytes);
        int start = 0, end = wav.length - 1;
        Map<String,String> headers = new HashMap<>();
        headers.put("Cache-Control","no-store");
        headers.put("Accept-Ranges","bytes");
        if (range != null) {
            String[] parts = range.substring(6).split("-", -1);
            try {
                if (parts[0].isEmpty()) start = Math.max(0, wav.length - Integer.parseInt(parts[1]));
                else {
                    start = Integer.parseInt(parts[0]);
                    if (!parts[1].isEmpty()) end = (int)Math.min(end, Long.parseLong(parts[1]));
                }
            } catch (NumberFormatException e) { return empty(416); }
            if (start > end) return empty(416);
            headers.put("Content-Range", "bytes " + start + "-" + end + "/" + wav.length);
        }
        headers.put("Content-Length", String.valueOf(end - start + 1));
        return new WebResourceResponse("audio/wav", null, range == null ? 200 : 206,
                range == null ? "OK" : "Partial Content", headers, new ByteArrayInputStream(wav,start,end-start+1));
    }
}
