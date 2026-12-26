package io.github.fueryang0624.attune;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.net.HttpURLConnection;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** WebView-local sliding window. Never keep media on disk or send bytes across the JS bridge. */
final class AudioPrefixCache {
    static final int LIMIT = 1024 * 1024;
    private static final int MIN = 64 * 1024;
    private static final int WINDOW = 2;
    private static final Pattern RANGE = Pattern.compile("bytes (\\d+)-(\\d+)/(\\d+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern AGE = Pattern.compile("max-age\\s*=\\s*\"?(\\d+)");
    private final LinkedHashMap<String, Slot> slots = new LinkedHashMap<>();
    private final ScheduledThreadPoolExecutor worker = new ScheduledThreadPoolExecutor(WINDOW, r -> {
        Thread thread = new Thread(r, "Attune-Prefetch");
        thread.setDaemon(true);
        return thread;
    });

    AudioPrefixCache() {
        worker.setRemoveOnCancelPolicy(true);
    }

    private static final class Slot {
        final String source;
        Future<?> task, expiry;
        volatile boolean cancelled;
        volatile Prefix ready;
        Slot(String url) { source = url; }
    }

    synchronized void warm(String id, String url) {
        if (worker.isShutdown() || id.isEmpty() || url.isEmpty()) return;
        Slot old = slots.get(id);
        if (old != null) {
            if (url.equals(old.source) && (old.ready == null || old.ready.fresh())) return;
            discard(id);
        }
        if (slots.size() >= WINDOW) discard(slots.keySet().iterator().next());
        Slot slot = new Slot(url);
        slots.put(id, slot);
        slot.task = worker.submit(() -> {
            try { fetch(slot); }
            finally { finish(id, slot); }
        });
    }

    // A slow first CDN cannot occupy the second song's lane. Keep an expiry
    // only for usable bytes, respecting shorter lifetimes returned by the CDN.
    private synchronized void finish(String id, Slot slot) {
        if (slots.get(id) != slot) return;
        long remaining = slot.ready == null ? 0 : slot.ready.until - System.nanoTime();
        if (remaining <= 0) {
            slots.remove(id);
            return;
        }
        slot.expiry = worker.schedule(() -> {
            synchronized (AudioPrefixCache.this) {
                // An already-running timeout must never evict a newer ticket.
                if (slots.get(id) == slot) slots.remove(id);
            }
        }, remaining, TimeUnit.NANOSECONDS);
    }

    synchronized void discard(String id) {
        Slot slot = slots.remove(id);
        if (slot != null) {
            slot.cancelled = true;
            slot.task.cancel(true);
            if (slot.expiry != null) slot.expiry.cancel(false);
        }
    }

    synchronized void close() {
        while (!slots.isEmpty()) discard(slots.keySet().iterator().next());
        worker.shutdownNow();
    }

    // Both the queue ticket and the actual URL must match. The decoder can
    // start from the bytes already received even if the worker is still busy.
    synchronized Prefix find(String id, String url, boolean take) {
        Slot slot = slots.get(id);
        if (slot == null) return null;
        Prefix p = slot.ready;
        if (!url.equals(slot.source) && (p == null || !url.equals(p.url))) return null;
        // If foreground playback won the race, it will open its own stream.
        // Cancel the unused request even when no complete chunk arrived.
        if (take || (p != null && !p.fresh())) discard(id);
        return p != null && p.fresh() ? p : null;
    }

    private static long lifetime(HttpURLConnection c) {
        String policy = String.valueOf(c.getHeaderField("Cache-Control")).toLowerCase(Locale.ROOT);
        if (policy.contains("no-store") || policy.contains("no-cache") ||
                "no-cache".equalsIgnoreCase(c.getHeaderField("Pragma"))) return 0;
        Matcher age = AGE.matcher(policy);
        if (age.find()) return 1000 * Math.min(150L, Long.parseLong(age.group(1)) - c.getHeaderFieldInt("Age",0));
        long expires = c.getExpiration();
        return expires > 0 ? Math.min(150000L, expires - System.currentTimeMillis()) : 150000L;
    }

    private static long checkRange(HttpURLConnection c, long start, long end) throws IOException {
        String encoding = c.getContentEncoding();
        long length = AttuneAudioClient.contentLength(c);
        Matcher range = RANGE.matcher(String.valueOf(c.getHeaderField("Content-Range")));
        if (c.getResponseCode() != 206 || (encoding != null && !"identity".equalsIgnoreCase(encoding))
                || AttuneAudioClient.documentType(c.getContentType()) || !range.matches()
                || Long.parseLong(range.group(1)) != start || Long.parseLong(range.group(2)) != end
                || (length >= 0 && length != end-start+1))
            throw new IOException("Incompatible media range");
        return Long.parseLong(range.group(3));
    }

    private static void fetch(Slot slot) {
        HttpURLConnection c = null;
        try {
            if (slot.cancelled) return;
            long started = System.nanoTime();
            c = AttuneAudioClient.connect(slot.source, "bytes=0-" + (LIMIT-1), true, null, true);
            if (slot.cancelled) return;
            long total = checkRange(c, 0, LIMIT-1);
            long ttl = lifetime(c);
            if (ttl <= 0 || total <= LIMIT || slot.cancelled) return;
            long until = started + TimeUnit.MILLISECONDS.toNanos(ttl);
            long stop = Math.min(until, started + TimeUnit.SECONDS.toNanos(9));
            if (System.nanoTime() >= stop) return;
            String tag = c.getHeaderField("ETag");
            boolean strong = tag != null && tag.startsWith("\"");
            String validator = strong ? tag : c.getHeaderField("Last-Modified");
            byte[] bytes = new byte[LIMIT];
            try (InputStream in = c.getInputStream()) {
                int used = 0;
                while (!slot.cancelled && used < LIMIT && System.nanoTime() < stop) {
                    int n = in.read(bytes, used, Math.min(MIN - used % MIN, LIMIT-used));
                    if (n <= 0 || slot.cancelled || System.nanoTime() >= stop) break;
                    used += n;
                    if (used % MIN != 0) continue;
                    if (used == MIN && AttuneAudioClient.documentBody(bytes, used)) return;
                    // Only publish an immutable prefix of the append-only array.
                    slot.ready = new Prefix(bytes, used, total, c.getURL().toString(), c.getContentType(),
                            strong ? "ETag" : "Last-Modified", validator, until);
                }
            }
        } catch (IOException | RuntimeException ignored) {
            // A speculative failure must never skip a track or poison the normal resolver.
        } finally {
            if (c != null) c.disconnect();
        }
    }

    static final class Prefix {
        final byte[] bytes;
        final int size;
        final long total, until;
        final String url, type, validatorName, validator;
        Prefix(byte[] data, int size, long total, String url, String type, String name, String validator, long until) {
            bytes = data;
            this.size = size;
            this.total = total;
            this.url = url;
            this.type = type == null ? "" : type;
            validatorName = name;
            this.validator = validator;
            this.until = until;
        }
        boolean fresh() { return System.nanoTime() < until; }

        InputStream open(long start, long end) {
            InputStream head = new ByteArrayInputStream(bytes, (int)start, (int)(Math.min(end+1,size)-start));
            if (end < size) return head;
            // Opening the tail is lazy: decoder probes and cancelled skips never wait for a CDN.
            return new SequenceInputStream(head, new Tail(this,end));
        }
    }

    private static final class Tail extends InputStream {
        private final Prefix prefix;
        private final long end;
        private HttpURLConnection connection;
        private InputStream in;
        private boolean closed;
        Tail(Prefix prefix, long end) { this.prefix = prefix; this.end = end; }

        private InputStream stream() throws IOException {
            if (closed) throw new IOException("Closed media stream");
            if (in != null) return in;
            try {
                int start = prefix.validator == null ? prefix.size - 4096 : prefix.size;
                connection = AttuneAudioClient.connect(prefix.url, "bytes=" + start + "-" + end,
                        false, prefix.validator, true);
                if (checkRange(connection, start, end) != prefix.total || (prefix.validator != null &&
                        !prefix.validator.equals(connection.getHeaderField(prefix.validatorName))))
                    throw new IOException("Media changed");
                in = connection.getInputStream();
                // For endpoints without a validator, compare an overlap before joining.
                if (start < prefix.size) {
                    byte[] overlap = new byte[prefix.size-start];
                    for (int i = 0; i < overlap.length;) {
                        int n = in.read(overlap, i, overlap.length-i);
                        if (n <= 0) throw new IOException("Short media overlap");
                        for (int j=i; j<i+n; j++) if (overlap[j] != prefix.bytes[start+j])
                            throw new IOException("Media overlap changed");
                        i += n;
                    }
                }
                return in;
            } catch (IOException | RuntimeException e) {
                close();
                throw new IOException("Unable to resume media", e);
            }
        }
        @Override public int read() throws IOException { return stream().read(); }
        @Override public int read(byte[] b, int off, int len) throws IOException { return stream().read(b, off, len); }
        @Override public void close() throws IOException {
            closed = true;
            try { if (in != null) in.close(); }
            finally { if (connection != null) connection.disconnect(); }
        }
    }
}
