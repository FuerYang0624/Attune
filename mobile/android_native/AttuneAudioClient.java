package io.github.fueryang0624.attune;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.JSObject;

import java.io.BufferedInputStream;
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
    final AudioPrefixCache prefixes;
    private static final class Route {
        final String source, ticket;
        final boolean cacheOnly;
        JSObject format;
        Route(String source, String ticket, boolean cacheOnly) {
            this.source = source;
            this.ticket = ticket;
            this.cacheOnly = cacheOnly;
        }
    }
    private final Map<String, Route> routes = new LinkedHashMap<>();
    private static final String TEST = "silent-wav";
    private static final String AGENT = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36";

    AttuneAudioClient(Bridge bridge) {
        super(bridge);
        prefixes = new AudioPrefixCache(bridge.getContext().getCacheDir());
        base = bridge.getLocalUrl().replaceAll("/+$", "") + "/_attune_media/";
    }

    synchronized String register(String source, boolean diagnostic, String ticket) throws IOException {
        return register(source, diagnostic, ticket, false);
    }

    synchronized String register(String source, boolean diagnostic, String ticket, boolean cacheOnly) throws IOException {
        if (!diagnostic) checkUrl(source);
        String route = base + UUID.randomUUID().toString();
        Route entry = diagnostic ? new Route(TEST, null, false)
                : new Route(source, prefixes.activate(ticket, source, cacheOnly), cacheOnly);
        if (routes.size() >= 6) routes.remove(routes.keySet().iterator().next());
        routes.put(route, entry);
        return route;
    }

    synchronized String ticket(String route) {
        Route entry = routes.get(route);
        return entry == null ? null : entry.ticket;
    }

    synchronized JSObject format(String route) {
        Route entry = routes.get(route);
        return entry != null && entry.format != null ? entry.format : new JSObject();
    }

    static boolean documentType(String type) {
        if (type == null) return false;
        String mime = type.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        return mime.startsWith("text/") || mime.startsWith("image/") || mime.endsWith("json")
            || mime.endsWith("xml") || mime.endsWith("html");
    }

    static boolean documentBody(byte[] head, int length) {
        int i = length >= 3 && head[0] == (byte)0xef && head[1] == (byte)0xbb && head[2] == (byte)0xbf ? 3 : 0;
        while (i < length && Character.isWhitespace(head[i])) ++i;
        return i < length && (head[i] == '<' || head[i] == '{' || head[i] == '[');
    }

    // Inspect the start of the actual decoder response. The CDN can return
    // a different recording or tier to the earlier short URL check.
    private String readFormat(String route, BufferedInputStream in, String type,
                              Map<String,String> headers, int code) throws IOException {
        String range = headers.get("Content-Range");
        if (code != 200 && (range == null || !range.startsWith("bytes 0-"))) return type;
        byte[] head = new byte[4096];
        in.mark(head.length);
        int len = 0;
        while (len < head.length) {
            int got = in.read(head, len, head.length - len);
            if (got <= 0) break;
            len += got;
        }
        in.reset();
        if (documentBody(head, len)) throw new IOException("Expected audio, received an error document");
        // Very short range probes lack STREAMINFO. Await the next request.
        if (len < 42) return type;
        JSObject info = new JSObject();
        AttuneNativePlugin.inspectAudioHeader(info, head, len);
        String codec = info.optString("codec", "");
        if ("mp3".equals(codec)) type = "audio/mpeg";
        else if ("flac".equals(codec)) type = "audio/flac";
        else if ("wav".equals(codec)) type = "audio/wav";
        else if ("m4a".equals(codec)) type = "audio/mp4";
        info.put("contentType", type);
        try {
            String total = code == 200 ? headers.get("Content-Length") : range.substring(range.lastIndexOf('/')+1);
            if (total != null) info.put("totalBytes", Long.parseLong(total));
        } catch (NumberFormatException ignored) {}
        synchronized (this) {
            Route entry = routes.get(route);
            if (entry != null) {
                AudioPrefixCache.Prefix cached = prefixes.find(entry.ticket, entry.source);
                if (cached != null) info.put("prefixBytes", cached.size);
                entry.format = info;
            }
        }
        return type;
    }

    static long contentLength(HttpURLConnection c) {
        String value = c.getHeaderField("Content-Length");
        if (value == null) return -1;
        try { return Long.parseLong(value.trim()); }
        catch (NumberFormatException e) { return -1; }
    }

    private static URL checkUrl(String address) throws IOException {
        URL url = new URL(address);
        if (!("https".equals(url.getProtocol()) || "http".equals(url.getProtocol()))
                || url.getHost().isEmpty() || url.getUserInfo() != null)
            throw new IOException("Invalid audio URL");
        return url;
    }

    // Never change DNS, choose fixed IPs or install a permissive TLS verifier.
    // Rebuild headers after each redirect instead of matching text in a URL.
    static void configureMedia(HttpURLConnection c) {
        c.setInstanceFollowRedirects(false);
        c.setRequestProperty("User-Agent", AGENT);
        c.setRequestProperty("Accept-Encoding", "identity");
        c.setRequestProperty("Accept", "audio/*, application/octet-stream, */*;q=0.8");
        String host = c.getURL().getHost().toLowerCase(Locale.ROOT);
        if (host.equals("migu.cn") || host.endsWith(".migu.cn"))
            c.setRequestProperty("Referer", "https://h5.nf.migu.cn/");
        else if (host.equals("kuwo.cn") || host.endsWith(".kuwo.cn"))
            c.setRequestProperty("Referer", "https://www.kuwo.cn/");
    }

    static HttpURLConnection connect(String address, String range, boolean probe) throws IOException {
        return connect(address, range, probe, null, false);
    }

    static HttpURLConnection connect(String address, String range, boolean probe,
                                      String ifRange, boolean requireRange) throws IOException {
        URL u = checkUrl(address);
        long deadline = System.nanoTime() + (probe ? 3600L : 11000L) * 1000000L;
        for (int n = 0; n < 5; n++) {
            int left = (int) ((deadline - System.nanoTime()) / 1000000L);
            if (left <= 0) throw new java.net.SocketTimeoutException("Audio request timed out");
            HttpURLConnection c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(Math.min(left, probe ? 2200 : 4000));
            c.setReadTimeout(probe ? Math.min(left,3000) : 7500);
            configureMedia(c);
            c.setUseCaches(false);
            if (ifRange != null) c.setRequestProperty("If-Range", ifRange);
            if (range != null) c.setRequestProperty("Range", range);
            try {
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) {
                    u = checkUrl(new URL(u, c.getHeaderField("Location")).toString());
                    c.disconnect();
                    continue;
                }
                // Some storage servers reject a bounded probe but support ordinary GET.
                if (!requireRange && range != null && (code == 416 || code == 400) && range.startsWith("bytes=0-")) {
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

    // WebView can call available() to check the bounds of the *original*
    // resource and then skip(offset) before it consumes an intercepted body
    // (Chromium InputStreamReader::Seek). Both our disk reader and a 206
    // upstream have already positioned the body. Account for that one
    // initial seek without consuming bytes. Engines reading the body directly
    // see ordinary partial content. All later skips are real stream skips.
    private static final java.util.regex.Pattern CONTENT_RANGE = java.util.regex.Pattern.compile(
        "bytes ([0-9]{1,18})-([0-9]{1,18})/([0-9]{1,18}|[*])", java.util.regex.Pattern.CASE_INSENSITIVE);

    private static InputStream forWebView(InputStream body, int code, Map<String,String> headers) {
        long position = 0, length = 0;
        if (code == 206) {
            java.util.regex.Matcher match = CONTENT_RANGE.matcher(headers.getOrDefault("Content-Range",""));
            if (!match.matches()) return body;
            position = Long.parseLong(match.group(1));
            if (!"*".equals(match.group(3))) length = Long.parseLong(match.group(3));
        } else {
            try { length = Long.parseLong(headers.getOrDefault("Content-Length","0")); }
            catch (NumberFormatException ignored) { return body; }
        }
        final long offset = position;
        final int size = length > 0 && length <= Integer.MAX_VALUE ? (int) length : 0;
        return new FilterInputStream(body) {
            private boolean initial = true;
            private long alreadySkipped = offset;

            @Override public int available() throws IOException {
                return initial ? size : super.available();
            }
            @Override public long skip(long n) throws IOException {
                if (n <= 0) return 0;
                if (initial && alreadySkipped > 0) {
                    long used = Math.min(n, alreadySkipped);
                    alreadySkipped -= used;
                    if (alreadySkipped == 0) initial = false;
                    return used;
                }
                initial = false;
                return super.skip(n);
            }
            @Override public int read() throws IOException {
                initial = false;
                return super.read();
            }
            @Override public int read(byte[] bytes, int off, int n) throws IOException {
                if (n > 0) initial = false;
                return super.read(bytes, off, n);
            }
        };
    }

    private static WebResourceResponse empty(int code) {
        return new WebResourceResponse("text/plain", "utf-8", code, "Unavailable",
                new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        String route = req.getUrl().toString();
        if (!route.startsWith(base)) return super.shouldInterceptRequest(view, req);
        if (!"GET".equals(req.getMethod()) || req.isForMainFrame()) return empty(404);
        String range = null;
        for (Map.Entry<String,String> header : req.getRequestHeaders().entrySet()) {
            if ("Range".equalsIgnoreCase(header.getKey())) range = header.getValue();
        }
        return openRange(route, range);
    }

    // The native and WebView decoders share opaque handles, validated ranges,
    // request headers, format inspection and the exact same disk cache.
    WebResourceResponse openRange(String route, String range) {
        Route entry;
        synchronized (this) { entry = routes.get(route); }
        if (entry == null) return empty(404);
        String source = entry.source;
        if (range != null && !range.matches("bytes=[0-9]{0,18}-[0-9]{0,18}")) return empty(416);
        if (TEST.equals(source)) return sample(range);
        AudioPrefixCache.Prefix prefix = entry.cacheOnly ? prefixes.find(entry.ticket, source)
                : prefixes.awaitStart(entry.ticket, source);
        if (prefix != null && (!entry.cacheOnly || prefix.complete())) {
            WebResourceResponse hit = cachedResponse(route, prefix, range);
            if (hit != null) return hit;
        }
        if (entry.cacheOnly) return empty(503);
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
            if (documentType(type)) {
                c.disconnect();
                return empty(415);
            }
            if (!type.startsWith("audio/")) {
                String path = c.getURL().getPath().toLowerCase(Locale.ROOT);
                type = path.endsWith(".flac") ? "audio/flac" : path.endsWith(".m4a") || path.endsWith(".mp4") ?
                        "audio/mp4" : path.endsWith(".wav") ? "audio/wav" : "audio/mpeg";
            }
            BufferedInputStream input = new BufferedInputStream(AudioPrefixCache.foreground(c));
            type = readFormat(route, input, type, headers, code);
            InputStream data = new FilterInputStream(input) {
                @Override public void close() throws IOException {
                    try { super.close(); } finally { c.disconnect(); }
                }
            };
            return new WebResourceResponse(type, null, code, code == 206 ? "Partial Content" : "OK", headers,
                    forWebView(data, code, headers));
        } catch (IOException | RuntimeException e) {
            if (connection != null) connection.disconnect();
            return empty(502);
        }
    }

    // Preserve the request's actual interval and the complete file length.
    // Tail seeks and suffix probes outside the prefix use the ordinary network path.
    private WebResourceResponse cachedResponse(String route, AudioPrefixCache.Prefix p, String range) {
        long start = 0, end = p.total - 1;
        int code = range == null ? 200 : 206;
        Map<String,String> headers = new HashMap<>();
        if (range != null) {
            String[] parts = range.substring(6).split("-", -1);
            if (parts[0].isEmpty()) {
                if (parts[1].isEmpty()) return empty(416);
                start = Math.max(0, p.total - Long.parseLong(parts[1]));
            } else {
                start = Long.parseLong(parts[0]);
                if (!parts[1].isEmpty()) end = Math.min(end, Long.parseLong(parts[1]));
            }
            if (start > end) return empty(416);
            if (start >= p.size) return null;
            headers.put("Content-Range", "bytes " + start + "-" + end + "/" + p.total);
        }
        headers.put("Content-Length", String.valueOf(end-start+1));
        headers.put("Accept-Ranges", "bytes");
        headers.put("Cache-Control", "no-store");
        headers.put("X-Content-Type-Options", "nosniff");
        String type = p.type.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        if (!type.startsWith("audio/")) type = "audio/mpeg";
        BufferedInputStream input = null;
        try {
            input = new BufferedInputStream(p.open(start, end));
            type = readFormat(route, input, type, headers, code);
            return new WebResourceResponse(type, null, code, code == 206 ? "Partial Content" : "OK", headers,
                    forWebView(input, code, headers));
        } catch (IOException | RuntimeException e) {
            if (input != null) try { input.close(); } catch (IOException ignored) {}
            return null;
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
        int code = range == null ? 200 : 206;
        return new WebResourceResponse("audio/wav", null, code,
                range == null ? "OK" : "Partial Content", headers,
                forWebView(new ByteArrayInputStream(wav,start,end-start+1), code, headers));
    }
}
