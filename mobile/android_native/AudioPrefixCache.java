package io.github.fueryang0624.attune;

import java.io.EOFException;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A WebView-local queue of growing files in private cache storage. Tickets,
 * URLs and headers live only in memory. A reader never sees unwritten bytes.
 */
final class AudioPrefixCache {
    // This bounds the FIRST request, not the audio file. Give each upcoming
    // song a head start before spending connections on longer lossless tails.
    static final int FIRST_RANGE = 1024 * 1024;
    private static final int SMALL_RANGE = 256 * 1024;
    private static final int MIN = 32 * 1024;
    private static final long MAX_FILE = 1024L * 1024 * 1024;
    private static final long FREE_RESERVE = 128L * 1024 * 1024;
    private static final long TTL_MS = TimeUnit.HOURS.toMillis(2);
    private static final int WINDOW = 7; // current + five upcoming + one rollback
    // A queue rebuild may temporarily remove successfully validated entries.
    // Keep a small, separate set without evicting a current/next download.
    private static final int HISTORY = 5;
    private static final Pattern RANGE = Pattern.compile("bytes (\\d+)-(\\d+)/(\\d+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern AGE = Pattern.compile("max-age\\s*=\\s*(?:\"([0-9]{1,12})\"|([0-9]{1,12}))");
    private final File directory;
    private final LinkedHashMap<String, Slot> slots = new LinkedHashMap<>();
    private Slot playing;
    private final ScheduledThreadPoolExecutor worker = lane("FirstRange", 3);
    private final ScheduledThreadPoolExecutor fills = lane("Fill", 2);
    // A cancelled HttpURLConnection can remain blocked in read() on a
    // disappearing route despite Thread.interrupt(). Let its successor start.
    private final ScheduledThreadPoolExecutor priority = lane("Playing", 2);

    private static ScheduledThreadPoolExecutor lane(String name, int count) {
        ScheduledThreadPoolExecutor pool = new ScheduledThreadPoolExecutor(count, r -> {
            Thread thread = new Thread(r, "Attune-" + name);
            thread.setDaemon(true);
            return thread;
        });
        pool.setRemoveOnCancelPolicy(true);
        return pool;
    }

    AudioPrefixCache(File cacheDir) {
        directory = new File(cacheDir, "attune-audio");
    }

    // Android may terminate the process without calling onDestroy. Sweep
    // orphan files once per process, before creating the first new file.
    private static boolean swept;
    private static synchronized File create(File dir) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cache directory unavailable");
        if (!swept) {
            File[] files = dir.listFiles();
            if (files != null) for (File f : files) {
                if (f.getName().startsWith("stream-") && f.getName().endsWith(".tmp")) f.delete();
            }
            swept = true;
        }
        return File.createTempFile("stream-", ".tmp", dir);
    }

    interface Ready { void accept(Prefix prefix); }

    private static final class Slot {
        final String id, source;
        Ready onReady;
        Future<?> task, expiry;
        int generation, retries;
        boolean running, retired, keepComplete, interrupted;
        volatile boolean cancelled;
        volatile Prefix ready;
        Slot(String id, String url, Ready callback) { this.id = id; source = url; onReady = callback; }
        void notifyOnce() {
            Ready callback = onReady;
            onReady = null;
            if (callback != null) callback.accept(cancelled ? null : ready);
        }
        boolean matches(String url) {
            return (source.equals(url) || (ready != null && ready.url.equals(url))) &&
                (ready == null || ready.fresh());
        }
    }

    void warm(String id, String url) { warm(id, url, null); }

    synchronized void warm(String id, String url, Ready callback) {
        if (worker.isShutdown() || id.isEmpty() || url.isEmpty()) {
            if (callback != null) callback.accept(null);
            return;
        }
        Slot old = slots.get(id);
        if (old != null && (old == playing || old.matches(url))) {
            if (callback != null) callback.accept(old.matches(url) ? old.ready : null);
            return;
        }
        if (old != null) remove(old);
        Slot slot = new Slot(id, url, callback);
        put(slot);
        schedule(slot);
    }

    private void put(Slot slot) {
        slots.put(slot.id, slot);
        trim(false);
    }

    private void trim(boolean retired) {
        int count = 0;
        Slot oldest = null;
        for (Slot s : slots.values()) {
            if (s.retired != retired) continue;
            count++;
            if (oldest == null && s != playing) oldest = s;
        }
        if (oldest != null && count > (retired ? HISTORY : WINDOW)) remove(oldest);
    }

    // Transferring ownership to a decoder must not stop an in-flight writer.
    // A cold start gets a dedicated lane even if every background CDN hangs.
    synchronized String activate(String id, String source, boolean cacheOnly) throws IOException {
        if (worker.isShutdown()) throw new IOException("Closed");
        Slot next = slots.get(id);
        if (next != null && !next.matches(source)) next = null;
        if (cacheOnly && (next == null || next.ready == null || !next.ready.complete()))
            throw new IOException("Track not fully buffered");
        Slot previous = playing;
        if (previous != null && previous != next && (previous.ready == null || !previous.ready.complete()))
            remove(previous);
        if (next == null) next = new Slot(UUID.randomUUID().toString(), source, null);
        playing = next;
        next.retired = false;
        slots.remove(next.id);
        if (previous != null && previous != next && !previous.cancelled && previous.keepComplete)
            discard(previous.id, true);
        put(next);
        if (!next.running && (next.ready == null ||
                (!next.ready.complete() && (!next.ready.finished || next.interrupted)))) {
            if (next.task != null) next.task.cancel(false);
            if (next.expiry != null) next.expiry.cancel(false);
            if (next.ready != null) next.ready.finished = false;
            next.interrupted = false;
            schedule(next);
        }
        return next.id;
    }

    // Retry only short-lived transport failures. Do not keep trying an
    // expired URL, a rejected range or an inconsistent representation.
    private static boolean interrupted(Throwable problem) {
        for (Throwable t = problem; t != null; t = t.getCause()) {
            if (t instanceof java.net.SocketException || t instanceof java.net.SocketTimeoutException ||
                    t instanceof java.net.UnknownHostException || t instanceof EOFException) return true;
        }
        return false;
    }

    private void schedule(Slot slot) { schedule(slot, 0); }

    private void schedule(Slot slot, int delayMs) {
        ScheduledThreadPoolExecutor pool = slot == playing ? priority : slot.ready == null ? worker : fills;
        int generation = ++slot.generation;
        slot.task = pool.schedule(() -> {
            synchronized (this) {
                if (slot.cancelled || slot.generation != generation) return;
                slot.running = true;
            }
            boolean more = false, retry = false;
            try { more = fetch(slot); }
            catch (IOException | RuntimeException failure) {
                retry = interrupted(failure);
            } finally {
                synchronized (this) {
                    slot.running = false;
                    if (!slot.cancelled) {
                        slot.interrupted = retry;
                        if (more) schedule(slot);
                        else if (retry && slot.retries < 2 && (slot.ready == null || slot.ready.fresh())) {
                            slot.interrupted = false;
                            // Release the worker and retry from the last published
                            // byte, with a matching validator or verified overlap.
                            schedule(slot, ++slot.retries == 1 ? 180 : 750);
                        } else finish(slot);
                    }
                }
            }
        }, delayMs, TimeUnit.MILLISECONDS);
    }

    private void finish(Slot slot) {
        slot.notifyOnce();
        Prefix p = slot.ready;
        if (p != null) p.finish();
        notifyAll();
        // A network switch before byte 4096 can leave the foreground
        // decoder playing via a direct connection. Retain only the *active*
        // interrupted request so a later route-restored signal can refill.
        if (p == null && slot == playing && slot.interrupted && slot.retries < 4) return;
        if (p == null || !p.fresh()) { remove(slot); return; }
        slot.expiry = worker.schedule(() -> {
            synchronized (AudioPrefixCache.this) {
                if (slots.get(slot.id) == slot && !p.fresh()) remove(slot);
            }
        }, p.until - System.nanoTime(), TimeUnit.NANOSECONDS);
    }

    void discard(String id) { discard(id, false); }

    synchronized void discard(String id, boolean keepComplete) {
        Slot slot = slots.get(id);
        // JS releases its warmup ticket as soon as playback takes over.
        if (slot == null) return;
        if (slot == playing) {
            slot.keepComplete = keepComplete;
            return;
        }
        if (keepComplete && slot.ready != null && slot.ready.fresh() && slot.ready.complete()) {
            slot.retired = true;
            trim(true);
        } else remove(slot);
    }

    private void remove(Slot slot) {
        slots.remove(slot.id);
        if (playing == slot) playing = null;
        slot.cancelled = true;
        slot.notifyOnce();
        if (slot.task != null) slot.task.cancel(slot.running);
        if (slot.expiry != null) slot.expiry.cancel(false);
        if (slot.ready != null) {
            slot.ready.finish();
            slot.ready.file.delete();
        }
        notifyAll();
    }

    synchronized void close() {
        while (!slots.isEmpty()) remove(slots.values().iterator().next());
        for (ScheduledThreadPoolExecutor pool : new ScheduledThreadPoolExecutor[]{worker,fills,priority})
            pool.shutdownNow();
    }

    synchronized Prefix find(String id, String url) {
        Slot slot = slots.get(id);
        if (slot == null || !slot.matches(url)) return null;
        Prefix p = slot.ready;
        if (p != null && p.size > p.file.length()) {
            remove(slot); // OS storage pressure can reclaim files in cacheDir.
            return null;
        }
        return p;
    }

    // Network recovery is explicit. Ordinary status reads and cache-only
    // playback never touch the network or grant a fresh lifetime.
    synchronized Prefix resume(String id, String url) {
        Prefix p = find(id, url);
        Slot slot = slots.get(id);
        if (slot == null || !slot.matches(url) || !slot.interrupted || slot.running || slot.retries >= 4)
            return p;
        if (p == null ? slot != playing : !p.finished || p.complete()) return p;
        if (slot.expiry != null) slot.expiry.cancel(false);
        slot.interrupted = false;
        slot.retries++;
        if (p != null) p.finished = false;
        schedule(slot);
        return p;
    }

    // Wait only for the first validated chunk on a cold route, never for a
    // whole track. Noncacheable responses immediately wake the network path.
    synchronized Prefix awaitStart(String id, String url) {
        long stop = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(450);
        while (true) {
            Slot slot = slots.get(id);
            if (slot == null || !slot.matches(url)) return null;
            if (slot.ready != null) return slot.ready;
            if (slot.interrupted) return null;
            long left = stop - System.nanoTime();
            if (left <= 0) return null;
            try { TimeUnit.NANOSECONDS.timedWait(this, left); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); return null; }
        }
    }

    private static long lifetime(HttpURLConnection c) {
        // getHeaderField returns only the last occurrence. A later max-age
        // must never mask an earlier no-store, no-cache or conflicting TTL.
        StringBuilder directives = new StringBuilder();
        for (Map.Entry<String, List<String>> field : c.getHeaderFields().entrySet()) {
            if (!"Cache-Control".equalsIgnoreCase(field.getKey())) continue;
            for (String value : field.getValue()) directives.append(value).append(',');
        }
        String policy = directives.toString().toLowerCase(Locale.ROOT);
        if (policy.contains("no-store") || policy.contains("no-cache") ||
                String.valueOf(c.getHeaderField("Pragma")).toLowerCase(Locale.ROOT).contains("no-cache")) return 0;
        String rawAge = c.getHeaderField("Age");
        if (rawAge != null && !rawAge.trim().matches("[0-9]{1,12}")) return 0;
        long now = System.currentTimeMillis(), date = c.getDate();
        long age = rawAge == null ? 0 : Long.parseLong(rawAge.trim()) * 1000;
        if (date > 0) age = Math.max(age, (now - date) / 1000 * 1000);
        long ttl = TTL_MS;
        boolean maxAge = false;
        for (String directive : policy.split(",")) {
            String text = directive.trim();
            if (!text.startsWith("max-age")) continue;
            Matcher match = AGE.matcher(text);
            if (maxAge || !match.matches()) return 0;
            maxAge = true;
            long seconds = Long.parseLong(match.group(1) == null ? match.group(2) : match.group(1));
            ttl = Math.min(ttl, seconds * 1000 - age);
        }
        if (c.getHeaderField("Expires") != null) {
            long expires = c.getExpiration();
            if (expires <= now) return 0;
            ttl = Math.min(ttl, expires - now);
            ttl = Math.min(ttl, expires - (date > 0 ? date : now) - age);
        }
        return ttl;
    }

    private static void checkTransport(HttpURLConnection c) throws IOException {
        int code = c.getResponseCode();
        if ((code == 408 || code == 502 || code == 503 || code == 504) &&
                c.getHeaderField("Retry-After") == null)
            throw new java.net.SocketException("Temporary upstream failure");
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

    // Accept a shorter valid interval as well. Some CDNs cap each range, and
    // many short recordings fit entirely within the requested first interval.
    private static final class InitialRange {
        final long total;
        final int length;
        InitialRange(long total, int length) { this.total = total; this.length = length; }
    }

    private static InitialRange initialRange(HttpURLConnection c) throws IOException {
        if (c.getResponseCode() == 200) {
            String encoding = c.getContentEncoding();
            long length = AttuneAudioClient.contentLength(c);
            if (length < 4096 || length > MAX_FILE || AttuneAudioClient.documentType(c.getContentType())
                    || (encoding != null && !"identity".equalsIgnoreCase(encoding))) return null;
            return new InitialRange(length, (int)length);
        }
        Matcher range = RANGE.matcher(String.valueOf(c.getHeaderField("Content-Range")));
        if (!range.matches()) return null;
        long end = Long.parseLong(range.group(2));
        if (end < 4095 || end >= FIRST_RANGE) return null;
        long total = checkRange(c, 0, end);
        return total > end && total <= MAX_FILE ? new InitialRange(total, (int)end + 1) : null;
    }

    // A queued download yields its lane once the first range lands. Resumes
    // share the decoder's ETag/overlap validation and never splice entities.
    private boolean fetch(Slot slot) throws IOException {
        if (slot.cancelled) return false;
        if (slot.ready != null) {
            Prefix p = slot.ready;
            if (p.complete() || !p.fresh()) return false;
            try (Tail tail = new Tail(p, p.total - 1, p.size, true)) {
                write(slot, p, tail, p.total);
            }
            return false;
        }
        long started = System.nanoTime();
        HttpURLConnection c = AttuneAudioClient.connect(slot.source, "bytes=0-" + (FIRST_RANGE-1), true, null, true);
        try {
            if (slot.cancelled) return false;
            // Retry a bounded interval only for range rejection, never on
            // authorization failures. An ordinary 200 can fill in one pass.
            boolean smallRange = c.getResponseCode() == 416;
            if (smallRange) {
                c.disconnect();
                c = AttuneAudioClient.connect(slot.source, "bytes=0-" + (SMALL_RANGE-1), true, null, true);
            }
            checkTransport(c);
            InitialRange range = initialRange(c);
            long ttl = lifetime(c);
            if (ttl <= 0 || range == null || slot.cancelled ||
                    (smallRange && c.getResponseCode() == 206 && range.length > SMALL_RANGE)) return false;
            long until = started + TimeUnit.MILLISECONDS.toNanos(ttl);
            if (System.nanoTime() >= until) return false;
            File file = create(directory);
            try {
                if (directory.getUsableSpace() < FREE_RESERVE + range.total) return false;
                Prefix p = new Prefix(file, range.total, c, until, smallRange);
                try (Tail first = new Tail(p, range.length - 1, 0, true)) {
                    first.segmentEnd = range.length - 1;
                    first.in = c.getInputStream();
                    write(slot, p, first, range.length);
                }
                return !slot.cancelled && p.fresh() && p.size == range.length && !p.complete();
            } finally {
                if (slot.ready == null || slot.cancelled) file.delete();
            }
        } finally { c.disconnect(); }
    }

    private void write(Slot slot, Prefix p, InputStream input, long target) throws IOException {
        byte[] buffer = new byte[MIN];
        if (p.size != p.file.length()) throw new IOException("Cache entry changed");
        try (FileOutputStream out = new FileOutputStream(p.file, true)) {
            int written = p.size;
            while (!slot.cancelled && written < target && p.fresh()) {
                if (written % (4 * 1024 * 1024) == 0 && directory.getUsableSpace() < FREE_RESERVE)
                    throw new IOException("Insufficient cache space");
                // The decoder probe only needs 4 KiB. Waiting for 32 KiB on
                // a slow first connection triggers a second GET in WebView.
                int block = written == 0 ? p.bytes.length : buffer.length - written % buffer.length;
                int size = (int)Math.min(block, target - written);
                for (int filled = 0; filled < size;) {
                    int n = input.read(buffer, filled, size - filled);
                    if (n <= 0 || slot.cancelled || !p.fresh()) return;
                    filled += n;
                }
                if (written == 0) {
                    if (AttuneAudioClient.documentBody(buffer, size)) return;
                    System.arraycopy(buffer, 0, p.bytes, 0, p.bytes.length);
                }
                out.write(buffer, 0, size);
                written += size;
                p.publish(written);
                if (slot.ready == null) {
                    synchronized (this) {
                        if (slot.cancelled) return;
                        slot.ready = p;
                        notifyAll();
                        slot.notifyOnce();
                    }
                }
            }
        } finally {
            // A cancellation can unlink the file immediately before opening
            // the append stream recreates it.
            if (slot.cancelled) p.file.delete();
        }
    }

    static final class Prefix {
        final File file;
        final byte[] bytes = new byte[4096]; // immutable header for the format probe
        final long total;
        final boolean smallRange;
        final String url, type, validatorName, validator;
        volatile int size;
        volatile long until;
        volatile boolean finished;
        Prefix(File file, long total, HttpURLConnection c, long until, boolean smallRange) {
            this.file = file;
            this.total = total;
            this.url = c.getURL().toString();
            String mime = c.getContentType();
            type = mime == null ? "" : mime;
            String tag = c.getHeaderField("ETag");
            boolean strong = tag != null && tag.startsWith("\"");
            validatorName = strong ? "ETag" : "Last-Modified";
            validator = strong ? tag : c.getHeaderField("Last-Modified");
            this.until = until;
            this.smallRange = smallRange;
        }
        boolean fresh() { return System.nanoTime() < until; }
        boolean complete() { return size == total && file.length() == total; }
        synchronized void publish(int written) { size = written; notifyAll(); }
        synchronized void finish() { finished = true; notifyAll(); }
        synchronized int availableAt(long position) throws IOException {
            long stop = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(850);
            while (position >= size && !finished && fresh()) {
                long left = stop - System.nanoTime();
                if (left <= 0) break;
                try { TimeUnit.NANOSECONDS.timedWait(this, left); }
                catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IOException("Interrupted cache read", e);
                }
            }
            return size;
        }
        InputStream open(long start, long end) throws IOException {
            return new Reader(this, start, end);
        }
    }

    /** Each WebView range owns its own cursor. Follow the current writer in
     * preference to opening another socket. If it stalls, resume at the exact
     * byte delivered to the decoder, even if a background fill has failed. */
    private static final class Reader extends InputStream {
        private final Prefix prefix;
        private final long end;
        private final RandomAccessFile file;
        private volatile boolean closed;
        private long next;
        private Tail tail;
        Reader(Prefix p, long start, long end) throws IOException {
            this.prefix = p;
            this.end = end;
            this.next = start;
            file = new RandomAccessFile(p.file, "r");
            file.seek(start);
        }
        @Override public int available() throws IOException {
            if (closed) throw new IOException("Closed cache stream");
            if (tail != null) return tail.available();
            return (int) Math.max(0, Math.min(end+1, prefix.size) - next);
        }
        @Override public int read() throws IOException {
            byte[] one = new byte[1];
            return read(one,0,1) < 0 ? -1 : one[0]&255;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (closed) throw new IOException("Closed cache stream");
            if (len == 0) return 0;
            if (next > end) return -1;
            if (tail != null) return tail.read(b, off, len);
            long available = Math.min(end+1, prefix.availableAt(next)) - next;
            if (available > 0) {
                int n = file.read(b, off, (int)Math.min(len, available));
                if (n <= 0) throw new IOException("Incomplete cache file");
                next += n;
                return n;
            }
            if (closed) throw new IOException("Closed cache stream");
            tail = new Tail(prefix, end, next, false);
            return tail.read(b, off, len);
        }
        @Override public void close() throws IOException {
            closed = true;
            try { file.close(); } finally { if (tail != null) tail.close(); }
        }
    }

    // The first track and seeks often have no warm prefix. Attach the same
    // validated range reader to that existing response, without another GET.
    static InputStream foreground(HttpURLConnection c) throws IOException {
        InputStream raw = c.getInputStream();
        long start = 0, total = AttuneAudioClient.contentLength(c), end = total - 1;
        String encoding = c.getContentEncoding();
        if (encoding != null && !"identity".equalsIgnoreCase(encoding)) return raw;
        if (c.getResponseCode() == 206) {
            Matcher range = RANGE.matcher(String.valueOf(c.getHeaderField("Content-Range")));
            if (!range.matches()) return raw;
            try {
                start = Long.parseLong(range.group(1));
                end = Long.parseLong(range.group(2));
                if (total >= 0 && total != end - start + 1) return raw;
                total = Long.parseLong(range.group(3));
            } catch (NumberFormatException malformed) { return raw; }
        }
        if (end < start || total <= end || total <= 0 || end-start < 4096) return raw;

        Prefix metadata = new Prefix(null, total, c, 0, false);
        Tail tail = new Tail(metadata, end, start, false);
        tail.segmentEnd = end;
        tail.in = raw;
        return tail;
    }

    private static final class Tail extends InputStream {
        private final Prefix prefix;
        private final long end;
        private final byte[] overlap;
        private long next, segmentEnd;
        private HttpURLConnection connection;
        private InputStream in;
        private volatile boolean closed;
        private boolean resumed;
        private int overlapUsed;

        private final boolean writing;
        Tail(Prefix prefix, long end, long start, boolean writing) throws IOException {
            this.prefix = prefix;
            this.end = end;
            this.writing = writing;
            next = start;
            overlap = new byte[prefix.validator == null ? 4096 : 0];
            if (overlap.length > 0 && prefix.file != null && start >= overlap.length) {
                try (RandomAccessFile file = new RandomAccessFile(prefix.file, "r")) {
                    file.seek(start - overlap.length);
                    file.readFully(overlap);
                }
                overlapUsed = overlap.length;
            }
        }

        private InputStream stream() throws IOException {
            if (closed) throw new IOException("Closed media stream");
            if (in != null) return in;
            try {
                long start = next - overlap.length;
                long requested = prefix.smallRange ? Math.min(end, start+SMALL_RANGE-1) : end;
                connection = AttuneAudioClient.connect(prefix.url, "bytes=" + start + "-" + requested,
                        false, prefix.validator, true);
                if (writing) checkTransport(connection);
                Matcher range = RANGE.matcher(String.valueOf(connection.getHeaderField("Content-Range")));
                if (!range.matches()) throw new IOException("Missing media range");
                segmentEnd = Long.parseLong(range.group(2));
                if (segmentEnd > requested || segmentEnd < next || (segmentEnd < end && segmentEnd-next+1 < 4096) ||
                        checkRange(connection, start, segmentEnd) != prefix.total || (prefix.validator != null &&
                        !prefix.validator.equals(connection.getHeaderField(prefix.validatorName))))
                    throw new IOException("Media changed");
                if (writing) {
                    long ttl = lifetime(connection);
                    if (ttl <= 0) throw new IOException("Response cannot be stored");
                    prefix.until = Math.min(prefix.until, System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(ttl));
                }
                in = connection.getInputStream();
                // For endpoints without a validator, compare an overlap before joining.
                if (overlap.length > 0) {
                    byte[] received = new byte[overlap.length];
                    for (int i = 0; i < overlap.length;) {
                        int n = in.read(received, i, overlap.length-i);
                        if (n <= 0) throw new EOFException("Short media overlap");
                        for (int j=i; j<i+n; j++) if (overlap[j] != received[j])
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
        @Override public int read() throws IOException {
            byte[] one = new byte[1];
            return read(one,0,1) < 0 ? -1 : one[0]&255;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (len==0) return 0;
            if (next>end) return -1;
            int n;
            while (true) {
                InputStream current = stream();
                try {
                    n = current.read(b, off, (int)Math.min(len, segmentEnd-next+1));
                    if (n <= 0) throw new EOFException("Short media range");
                    break;
                } catch (IOException interrupted) {
                    // Wi-Fi to cellular can invalidate an already-open TCP
                    // connection. Reconnect once at the last delivered byte.
                    // Refuse a new entity or an uncheckable partial overlap.
                    if (closed || resumed || overlapUsed < overlap.length ||
                            Thread.currentThread().isInterrupted()) throw interrupted;
                    resumed = true;
                    try { releaseSegment(); } catch (IOException ignored) {}
                }
            }
            next+=n;
            if (overlap.length > 0) {
                int copied = Math.min(n,overlap.length);
                int keep = Math.min(overlapUsed,overlap.length-copied);
                System.arraycopy(overlap,overlapUsed-keep,overlap,0,keep);
                System.arraycopy(b,off+n-copied,overlap,keep,copied);
                overlapUsed = keep+copied;
            }
            if (next>segmentEnd && next<=end) releaseSegment();
            return n;
        }
        private void releaseSegment() throws IOException {
            try { if (in != null) in.close(); }
            finally {
                if (connection != null) connection.disconnect();
                in = null;
                connection = null;
            }
        }
        @Override public void close() throws IOException {
            closed = true;
            releaseSegment();
        }
    }
}
