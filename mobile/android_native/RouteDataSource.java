package io.github.fueryang0624.attune;

import android.annotation.TargetApi;
import android.media.MediaDataSource;
import android.webkit.WebResourceResponse;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Seekable access to a registered AttuneAudioClient route only. */
@TargetApi(23)
final class RouteDataSource extends MediaDataSource {
    private static final Pattern RANGE = Pattern.compile("bytes (\\d+)-(\\d+)/(\\d+|\\*)", Pattern.CASE_INSENSITIVE);
    private final AttuneAudioClient client;
    private final String route;
    private InputStream input;
    // Some Android extractors walk the first few hundred AAC frames in
    // overlapping reads. Reopening a CDN connection on each small rewind can
    // turn one metadata probe into dozens of round trips. Retain the most
    // recent bytes, including for no-store streams, only while decoding.
    private final byte[] window = new byte[256 * 1024];
    private long first, cursor, size = -1;
    private boolean closed;

    RouteDataSource(AttuneAudioClient client, String route) {
        this.client = client;
        this.route = route;
    }

    private void drop() {
        if (input != null) {
            try { input.close(); } catch (IOException ignored) {}
            input = null;
        }
    }

    private void open(long offset) throws IOException {
        if (closed) throw new IOException("Closed route");
        drop();
        WebResourceResponse response = client.openRange(route, "bytes=" + offset + "-");
        Map<String, String> headers = response.getResponseHeaders();
        int code = response.getStatusCode();
        input = response.getData();
        try {
            long total = -1;
            if (code == 206) {
                Matcher match = RANGE.matcher(String.valueOf(headers.get("Content-Range")));
                if (!match.matches() || Long.parseLong(match.group(1)) != offset ||
                        Long.parseLong(match.group(2)) < offset) throw new IOException("Invalid byte interval");
                if (!"*".equals(match.group(3))) total = Long.parseLong(match.group(3));
            } else if (code == 200 && offset == 0) {
                if (headers.get("Content-Length") != null) total = Long.parseLong(headers.get("Content-Length"));
            } else {
                throw new IOException("Range unavailable");
            }
            if (total >= 0 && (total <= offset || size >= 0 && size != total)) throw new IOException("Size changed");
            if (total >= 0) size = total;
            first = cursor = offset;
        } catch (RuntimeException | IOException e) {
            drop();
            throw new IOException("Bad media response", e);
        }
    }

    @Override public synchronized long getSize() throws IOException {
        if (closed) throw new IOException("Closed route");
        if (size < 0 && input == null) open(0);
        return size;
    }

    @Override public synchronized int readAt(long pos, byte[] bytes, int off, int count) throws IOException {
        if (closed || pos < 0) throw new IOException("Invalid read");
        if (count == 0) return 0;
        if (size >= 0 && pos >= size) return -1;
        // Consume small forward gaps by reading. Calling skip() would also
        // apply the fake initial skip that Chromium expects for a 206.
        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                if (input == null || pos < first || pos - cursor > 64 * 1024) open(pos);
                if (size >= 0 && pos >= size) return -1;
                while (pos >= cursor) {
                    int tail = (int) (cursor % window.length);
                    int n = input.read(window, tail, Math.min(32768, window.length - tail));
                    if (n <= 0) {
                        if (size < 0) return -1;
                        throw new IOException("Incomplete audio");
                    }
                    cursor += n;
                    first = Math.max(first, cursor - window.length);
                }
                int start = (int) (pos % window.length);
                int n = (int) Math.min(count, cursor - pos);
                int head = Math.min(n, window.length - start);
                System.arraycopy(window, start, bytes, off, head);
                if (n > head) System.arraycopy(window, 0, bytes, off + head, n - head);
                return n;
            } catch (IOException e) {
                drop();
                if (attempt > 0) throw e;
            }
        }
        throw new IOException("Incomplete audio");
    }

    @Override public synchronized void close() {
        closed = true;
        drop();
    }
}
