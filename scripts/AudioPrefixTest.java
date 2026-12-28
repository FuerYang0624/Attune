package io.github.fueryang0624.attune;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import com.getcapacitor.Bridge;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.io.File;
import java.net.InetSocketAddress;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Delayed;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Loopback only. Deterministic non-musical bytes expose gaps and duplicated boundaries. */
public class AudioPrefixTest {
    static final AttuneAudioClient client = new AttuneAudioClient(new Bridge());
    static final AudioPrefixCache cache = client.prefixes;
    static final int limit = AudioPrefixCache.FIRST_RANGE;
    static final byte[] bytes = new byte[9*1024*1024+247];
    static final List<String> requests = new CopyOnWriteArrayList<>();
    static final CountDownLatch resume = new CountDownLatch(1);
    static final CountDownLatch slowStarted = new CountDownLatch(1), releaseSlow = new CountDownLatch(1);
    static final CountDownLatch allStarted = new CountDownLatch(3), releaseAll = new CountDownLatch(1);
    static final CountDownLatch headerRead = new CountDownLatch(1), releaseHeader = new CountDownLatch(1);
    static volatile boolean networkGap;
    static String base;
    static final File dir = new File(System.getProperty("java.io.tmpdir"), "attune-audio");
    static volatile boolean offline;

    static ScheduledThreadPoolExecutor lane(String name) throws Exception {
        // Check cleanup without adding test accessors to the production bridge.
        var field = AudioPrefixCache.class.getDeclaredField(name);
        field.setAccessible(true);
        return (ScheduledThreadPoolExecutor) field.get(cache);
    }

    static void idle(int expiries) throws Exception {
        var executor = lane("worker");
        var field = AudioPrefixCache.class.getDeclaredField("slots");
        field.setAccessible(true);
        var slots = (java.util.Map<?,?>)field.get(cache);
        for (int i=0; i<500; i++) {
            synchronized (cache) {
                // Immediately after submit(), a queued fetch and a future
                // expiration occupy exactly the same number of queue slots.
                // Only count timers with positive delays as expirations.
                if (slots.size()==expiries && executor.getActiveCount()==0 &&
                        executor.getQueue().size()==expiries && executor.getQueue().stream()
                        .allMatch(job -> ((Delayed) job).getDelay(TimeUnit.NANOSECONDS)>0) &&
                        lane("priority").getActiveCount()==0 && lane("fills").getActiveCount()==0) return;
            }
            Thread.sleep(10);
        }
        throw new AssertionError("Unexpected active or pending prefetch tasks: "+executor);
    }


    static void verify(InputStream body, int start, int end) throws Exception {
        try (InputStream in = body) {
            byte[] chunk = new byte[32768];
            for (int offset=start; offset<=end;) {
                int n = in.read(chunk, 0, Math.min(chunk.length, end-offset+1));
                assert n > 0 : "truncated at " + offset;
                assert Arrays.equals(chunk,0,n,bytes,offset,offset+n) : "wrong bytes at " + offset;
                offset += n;
            }
            assert in.read() == -1 : "wrong range length";
        }
    }

    static void checkParallel() throws Exception {
        cache.warm("slow",base+"slow");
        assert slowStarted.await(2,TimeUnit.SECONDS);
        cache.warm("slow",base+"slow");
        cache.warm("fast",base+"fast");
        await("fast",bytes.length);
        var next = cache.find("fast",base+"fast");
        assert next.complete() : "second song waited for first";
        verify(next.open(0,limit-1),0,limit-1);
        assert requests.size()==3 : requests;
        assert cache.find("slow",base+"slow")==null;
        cache.warm("slow",base+"replacement");
        releaseSlow.countDown();
        idle(2);
        assert cache.find("slow",base+"slow")==null;
        assert cache.find("slow",base+"replacement").complete();
        cache.discard("slow");
        cache.discard("fast");
        idle(0);

        cache.warm("short",base+"short");
        await("short",bytes.length);
        idle(0); // Server max-age is one second, not the two-hour default.
        assert cache.find("short",base+"short")==null;
        requests.clear();
    }

    static void checkRecovery() throws Exception {
        // A slow active socket must not block the next selected song's
        // writer, and a complete codec header must start the decoder.
        String initial = client.register(base+"slowHeader",false,null);
        assert headerRead.await(2,TimeUnit.SECONDS);
        verify(get(initial,"bytes=0-4095").data,0,4095);
        assert requests.size()==1 : "cold decoder duplicated the writer: " + requests;
        String next = client.register(base+"relay?handoff=1",false,null);
        String ticket = client.ticket(next);
        await(ticket,"relay?handoff=1",bytes.length);
        releaseHeader.countDown();
        idle(1);
        AudioPrefixCache.Prefix relay = cache.find(ticket,base+"relay?handoff=1");
        assert relay.complete() && relay.fresh();
        assert relay.until-System.nanoTime() <= TimeUnit.SECONDS.toNanos(50);
        int count = requests.size();
        offline=true;
        verify(get(next,"bytes=0-").data,0,bytes.length-1);
        assert requests.size()==count;
        offline=false;
        client.register(base+"private",false,null);
        idle(1);
        cache.discard(ticket);

        for (String path : List.of("expired","oldAge","duplicate","badAge","pragma","retryLater",
                "multipleNoStore","multipleNoCache","multipleMaxAge")) {
            count=requests.size();
            cache.warm(path,base+path);
            idle(0);
            assert cache.find(path,base+path)==null && requests.size()==count+1 : path;
        }

        // Exhaust automatic reconnects. Status checks are local. One
        // explicit route-restored signal should resume the same entity once.
        networkGap=true;
        String cold=client.register(base+"beforeHeader",false,null);
        String coldId=client.ticket(cold);
        for (int i=0;i<300 && requests.stream().filter(k->k.startsWith("beforeHeader:")).count()<3;i++) Thread.sleep(10);
        assert requests.stream().filter(k->k.startsWith("beforeHeader:")).count()==3;
        assert cache.awaitStart(coldId,base+"beforeHeader")==null;
        count=requests.size();
        networkGap=false;
        for (int i=0;i<20;i++) cache.resume(coldId,base+"beforeHeader");
        await(coldId,"beforeHeader",bytes.length);
        assert requests.size()==count+2;
        cache.discard(coldId,true);
        client.register(base+"private",false,null);
        idle(1);
        cache.discard(coldId);
        networkGap=true;
        cache.warm("gap",base+"gap");
        await("gap",limit);
        idle(1);
        var partial=cache.find("gap",base+"gap");
        assert partial.finished && !partial.complete();
        long expiry=partial.until;
        count=requests.size();
        for (int i=0; i<10; i++) assert cache.find("gap",base+"gap")==partial;
        assert cache.resume("gap",base+"bad")==null;
        assert requests.size()==count;
        networkGap=false;
        for (int i=0; i<20; i++) cache.resume("gap",base+"gap");
        await("gap",bytes.length);
        idle(1);
        assert requests.size()==count+1 && partial.until<=expiry;
        assert requests.get(count).equals("gap:bytes="+limit+"-"+(bytes.length-1));
        verify(partial.open(0,partial.total-1),0,bytes.length-1);
        cache.discard("gap");
        cache.warm("privateTail",base+"privateTail");
        await("privateTail",limit);
        idle(1);
        count=requests.size();
        cache.resume("privateTail",base+"privateTail");
        assert requests.size()==count && cache.find("privateTail",base+"privateTail").finished;
        cache.discard("privateTail",true);
        idle(0);

        // Rebuilding a queue keeps only complete, opted-in entries, without
        // sacrificing the active window. Expired or reclaimed files fail closed.
        for (int n=0; n<6; n++) {
            String id="retain"+n;
            cache.warm(id,base+id);
            await(id,bytes.length);
            cache.discard(id,true);
        }
        idle(5);
        assert cache.find("retain0",base+"retain0")==null;
        var reclaimed=cache.find("retain1",base+"retain1");
        assert reclaimed.file.delete();
        assert cache.find("retain1",base+"retain1")==null;
        for (int i=0;i<7;i++) cache.warm("window"+i,base+"window"+i);
        for (int i=0;i<7;i++) await("window"+i,bytes.length);
        idle(11);
        count=requests.size();
        offline=true;
        String replay=client.register(base+"retain3",false,"retain3",true);
        verify(get(replay,"bytes=0-").data,0,bytes.length-1);
        assert requests.size()==count;
        offline=false;
        client.register(base+"private",false,null);
        for (int i=0;i<7;i++) {
            cache.discard("window"+i);
            cache.discard("retain"+i);
        }
        idle(0);
        requests.clear();
        System.out.println("PASS 4 KiB cold decoder, stalled-current replacement, relay freshness, queue gap, capped validated resume and OS eviction");
    }

    static void checkShutdown() throws Exception {
        List<Integer> ready = new CopyOnWriteArrayList<>();
        cache.warm("holdA",base+"holdA",p -> ready.add(p==null ? 0 : p.size));
        cache.warm("holdB",base+"holdB");
        cache.warm("holdC",base+"holdC");
        assert allStarted.await(2,TimeUnit.SECONDS);
        String route = client.register(base+"priority",false,null);
        await(client.ticket(route),"priority",bytes.length);
        verify(get(route,null).data,0,bytes.length-1);
        int count = requests.size();
        for (int i=0;i<25;i++) cache.warm("queued"+i,base+"queued"+i);
        assert lane("worker").getLargestPoolSize()==3;
        assert lane("worker").getQueue().size()<=7 : "obsolete pending entries not removed";
        assert ready.equals(List.of(0)) : "release bridge call on cancellation";
        cache.close();
        cache.close();
        cache.warm("closed",base+"closed");
        releaseAll.countDown();
        assert lane("worker").awaitTermination(4,TimeUnit.SECONDS);
        idle(0);
        assert requests.size()==count : "cancelled requests reached the network";
        assert cache.find("holdA",base+"holdA")==null;
    }

    static void await(String key, int length) throws Exception {
        await(key,key,length);
    }
    static void await(String key, String path, int length) throws Exception {
        for (int i=0; i<500; i++) {
            AudioPrefixCache.Prefix p = cache.find(key,base+path);
            if (p!=null && p.size==length) return;
            Thread.sleep(10);
        }
        throw new AssertionError("Missing prefix " + key + " " + requests);
    }

    static WebResourceResponse get(String route, String range) {
        return client.shouldInterceptRequest(null,new WebResourceRequest(route,range));
    }

    static void verifyNative(RouteDataSource source, int pos, int count) throws IOException {
        byte[] buf = new byte[8197];
        for (int end = pos + count; pos < end;) {
            int n = source.readAt(pos, buf, 5, Math.min(buf.length - 5, end - pos));
            assert n > 0 && n <= end - pos : "unexpected native read size";
            assert Arrays.equals(buf, 5, 5+n, bytes, pos, pos+n) : "wrong seek at " + pos;
            pos += n;
        }
    }

    static void checkNativeDecoder() throws Exception {
        String route = client.register(base+"cold-aac", false, null);
        RouteDataSource source = new RouteDataSource(client, route);
        try (source) {
            assert source.getSize() == bytes.length;
            // Android AAC extraction jumps forward by ~2 KB, then back to
            // the preceding frame. This must cost one HTTP request.
            for (int pos = 1024; pos < 540000; pos += 2063) {
                verifyNative(source, pos, 32);
                verifyNative(source, pos-147, 310);
            }
            verifyNative(source, 524283, 600);
            // Separate the prefix writer's fixed request from open-ended decoder requests.
            assert requests.equals(List.of("cold-aac:bytes=0-"+(limit-1),"cold-aac:bytes=0-")) : requests;
            verifyNative(source, bytes.length-707, 707);
            assert source.readAt(bytes.length, new byte[1], 0, 1) == -1;
            verifyNative(source, 7, 300000);
            assert requests.subList(2,requests.size()).equals(List.of(
                "cold-aac:bytes="+(bytes.length-707)+"-", "cold-aac:bytes=7-")) : requests;
        }
        try { source.getSize(); throw new AssertionError("closed media source"); }
        catch (IOException expected) {}
        try (var small = new RouteDataSource(client,client.register(base+"coldcapped",false,null))) {
            verifyNative(small,0,270000);
            assert requests.subList(4,requests.size()).equals(List.of(
                "coldcapped:bytes=0-"+(limit-1), "coldcapped:bytes=0-",
                "coldcapped:bytes=98302-", "coldcapped:bytes=196604-")) : requests;
        }
        requests.clear();
    }

    public static void main(String[] args) throws Exception {
        for (int i=0; i<bytes.length; i++) bytes[i]=(byte)(i*17 + i/131);
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        base = "http://127.0.0.1:" + server.getAddress().getPort() + "/";
        var handlers = Executors.newFixedThreadPool(4);
        server.setExecutor(handlers);
        server.createContext("/", exchange -> {
            String path = exchange.getRequestURI().getPath().substring(1);
            String header = exchange.getRequestHeaders().getFirst("Range");
            requests.add(path+":"+header);
            try {
                if (offline) { exchange.sendResponseHeaders(503,-1); return; }
                if (path.equals("slow") || path.startsWith("hold")) {
                    boolean first = path.equals("slow");
                    (first ? slowStarted : allStarted).countDown();
                    try {
                        if (!(first ? releaseSlow : releaseAll).await(6,TimeUnit.SECONDS)) return;
                    } catch (InterruptedException e) { return; }
                }
                if (path.equals("redirect")) {
                    exchange.getResponseHeaders().set("Location","/actual");
                    exchange.sendResponseHeaders(302,-1);
                    return;
                }
                String[] pair = header.substring(6).split("-",-1);
                int start = Integer.parseInt(pair[0]);
                int end = pair[1].isEmpty()?bytes.length-1:Integer.parseInt(pair[1]);
                if (networkGap && (path.equals("beforeHeader") || (path.equals("gap") && start>0))) {
                    exchange.sendResponseHeaders(503,-1); return;
                }
                if (path.equals("retryLater")) {
                    exchange.getResponseHeaders().set("Retry-After","120");
                    exchange.sendResponseHeaders(503,-1); return;
                }
                if (path.equals("strict") && end-start>=262144) { exchange.sendResponseHeaders(416,-1); return; }
                if (path.endsWith("capped")) end=Math.min(end,start+98301);
                int count = end-start+1;
                var h = exchange.getResponseHeaders();
                h.set("Content-Range","bytes "+start+"-"+end+"/"+bytes.length);
                h.set("Content-Type","audio/mpeg");
                if (!path.startsWith("weak")) h.set("ETag",path.equals("changed") && start>0 ? "\"other\"" : "\"fixture\"");
                if (path.equals("whole")) {
                    h.remove("Content-Range");
                    exchange.sendResponseHeaders(200,bytes.length);
                    for (int offset=0; offset<bytes.length; offset+=32768)
                        exchange.getResponseBody().write(bytes,offset,Math.min(32768,bytes.length-offset));
                    return;
                }
                if (path.equals("private") || path.startsWith("cold") || path.startsWith("weakCold") ||
                        (path.equals("privateTail") && start>0)) h.set("Cache-Control","private, no-store");
                if (path.equals("relay")) {
                    h.add("Cache-Control","private");
                    h.add("Cache-Control","max-age=60");
                    h.set("Age","10");
                    if (start>0 && !"\"fixture\"".equals(exchange.getRequestHeaders().getFirst("If-Range"))) {
                        exchange.sendResponseHeaders(412,-1); return;
                    }
                }
                if (path.startsWith("multiple")) {
                    h.add("Cache-Control", path.equals("multipleNoStore") ? "No-Store" :
                            path.equals("multipleNoCache") ? "NO-CACHE" : "max-age=0");
                    h.add("Cache-Control","private, max-age=600");
                }
                if (path.equals("expired")) h.set("Expires","0");
                if (path.equals("badAge")) h.set("Cache-Control","private, max-age=100invalid");
                if (path.equals("duplicate")) h.set("Cache-Control","private, max-age=100, max-age=0");
                if (path.equals("pragma")) h.set("Pragma","public, no-cache");
                if (path.equals("oldAge")) {
                    h.set("Cache-Control","private, max-age=60");
                    h.set("Age","100");
                }
                if (path.equals("short")) h.set("Cache-Control","max-age=1");
                if (path.equals("stale")) h.set("Cache-Control","max-age=0");
                if (path.equals("bad")) h.set("Content-Range","bytes 42-55/"+bytes.length);
                if (path.equals("html")) h.set("Content-Type","text/html");
                if (path.equals("ignored")) { exchange.sendResponseHeaders(200,-1); return; }
                if (path.equals("small")) {
                    h.remove("Content-Range");
                    exchange.sendResponseHeaders(200,89022);
                    exchange.getResponseBody().write(bytes,0,89022);
                    return;
                }
                if (start==limit && path.equals("actual") &&
                        !"\"fixture\"".equals(exchange.getRequestHeaders().getFirst("If-Range"))) {
                    exchange.sendResponseHeaders(412,-1); return;
                }
                exchange.sendResponseHeaders(206,count);
                var out=exchange.getResponseBody();
                if (path.endsWith("drop") && (start==1234 || start==limit)) {
                    // A successful response whose socket disappears mid-body.
                    out.write(bytes,start,68431); out.flush();
                    return;
                }
                if (path.equals("weakColdCorruptdrop") && start>1234) {
                    out.write(29^bytes[start++]); count--;
                }
                if (path.equals("slowHeader") && start==0) {
                    out.write(bytes,0,4096); out.flush();
                    headerRead.countDown();
                    try { releaseHeader.await(7,TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
                    return;
                }
                if (path.equals("partial") && start==0) {
                    out.write(bytes,0,65536); out.flush();
                    try { resume.await(3,TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
                    return;
                }
                if (path.equals("weakChanged") && start>0) {
                    out.write(111^bytes[start++]); count--;
                }
                for (int offset=start; offset<start+count; offset+=32768)
                    out.write(bytes,offset,Math.min(32768,start+count-offset));
            } finally { exchange.close(); }
        });
        server.start();
        try {
            dir.mkdirs();
            File orphan = new File(dir,"stream-abandoned.tmp");
            assert orphan.createNewFile();
            checkNativeDecoder();
            checkRecovery();
            checkParallel();
            assert !orphan.exists() : "orphan from previous process survived";
            cache.warm("redirect",base+"redirect");
            cache.warm("second",base+"second");
            await("redirect",bytes.length); await("second",bytes.length);
            assert requests.size()==5 : requests;
            assert cache.find("second",base+"other")==null;
            assert cache.find("second",base+"second")!=null;
            String route = client.register(base+"actual",false,"redirect");
            assert cache.find("redirect",base+"redirect").complete();
            WebResourceResponse small=get(route,"bytes=100-240");
            assert small.status==206 && small.headers.get("Content-Range").equals("bytes 100-240/"+bytes.length);
            verify(small.data,100,240);
            // Real Chromium WebView first verifies bounds, then calls
            // InputStream.skip(start), even on an already-positioned 206.
            var nearEnd=get(route,"bytes=-31").data;
            assert nearEnd.available()==bytes.length;
            assert nearEnd.skip(bytes.length-31)==bytes.length-31;
            verify(nearEnd,bytes.length-31,bytes.length-1);
            var bounded=get(route,"bytes=20-39").data;
            assert bounded.available()==bytes.length;
            assert bounded.skip(8)==8 && bounded.skip(12)==12;
            verify(bounded,20,39);
            var normal=get(route,"bytes=50-70").data;
            assert normal.read()==(bytes[50]&255);
            assert normal.skip(4)==4;
            verify(normal,55,70);
            WebResourceResponse full=get(route,"bytes=0-");
            assert full.status==206 && full.headers.get("Content-Length").equals(""+bytes.length);
            verify(full.data,0,bytes.length-1);
            assert requests.contains("actual:bytes="+limit+"-"+(bytes.length-1));
            var unbounded=get(route,null);
            assert unbounded.status==200 && !unbounded.headers.containsKey("Content-Range");
            unbounded.data.close();
            verify(get(route,"bytes="+(limit+1)+"-"+(limit+11)).data,limit+1,limit+11);
            verify(get(route,"bytes=-31").data,bytes.length-31,bytes.length-1);
            assert get(route,"bytes="+bytes.length+"-").status==416;
            assert requests.size()==5 : "cached requests reached the network";
            cache.discard("second");
            for (String key : List.of("private","ignored","bad","html","stale")) {
                int count = requests.size();
                cache.warm(key,base+key);
                idle(1);
                assert requests.size()==count+1 : key+" count "+requests;
                assert cache.find(key,base+key)==null : key;
            }
            cache.warm("privateTail",base+"privateTail");
            await("privateTail",limit);
            idle(2);
            assert !cache.find("privateTail",base+"privateTail").complete();
            cache.discard("privateTail");
            for (String key : List.of("weak","weakChanged","changed")) {
                cache.warm(key,base+key);
                await(key,key.equals("weak") ? bytes.length : limit);
                route=client.register(base+key,false,key);
                try (var in=get(route,"bytes="+(limit-56)+"-"+(limit+93)).data) {
                    assert Arrays.equals(in.readAllBytes(),Arrays.copyOfRange(bytes,limit-56,limit+94));
                    assert key.equals("weak") : "accepted changed file";
                } catch (IOException expected) { assert !key.equals("weak"); }
            }
            List<Integer> ready = new CopyOnWriteArrayList<>();
            cache.warm("partial",base+"partial",p -> ready.add(p.size));
            await("partial",65536);
            assert ready.equals(List.of(4096)) : "notify exactly once on earliest valid bytes";
            route=client.register(base+"partial",false,"partial");
            cache.discard("partial"); // JS relinquishes the ticket to the player.
            assert get(route,"bytes=0-1023").data.readAllBytes().length==1024;
            var following=get(route,"bytes=0-").data;
            assert following.readNBytes(65536).length==65536;
            resume.countDown();
            verify(following,65536,bytes.length-1);
            await("partial",bytes.length);
            assert requests.stream().filter(r->r.startsWith("partial:")).count()==3 : "reader duplicated writer";
            cache.warm("small",base+"small",p -> ready.add(p.size));
            await("small",89022);
            assert ready.equals(List.of(4096,4096)) : "first chunk notification";
            route=client.register(base+"small",false,"small");
            verify(get(route,null).data,0,89021);
            for (String key : List.of("capped","weakcapped","strict","whole")) {
                cache.warm(key,base+key);
                await(key,bytes.length);
                route=client.register(base+key,false,key);
                verify(get(route,"bytes=98280-311111").data,98280,311111);
                verify(get(route,"bytes=200000-800000").data,200000,800000);
            }
            for (String key : List.of("colddrop","weakColddrop","weakColdCorruptdrop")) {
                route=client.register(base+key,false,null);
                int before=requests.size();
                try (var in=get(route,"bytes=1234-230000").data) {
                    assert Arrays.equals(in.readAllBytes(),Arrays.copyOfRange(bytes,1234,230001));
                    assert !key.equals("weakColdCorruptdrop") : "accepted incompatible recovery bytes";
                } catch (IOException expected) { assert key.equals("weakColdCorruptdrop") : expected; }
                assert requests.size()>=before+2 : "expected cold range recovery";
                int offset=1234+68431-(key.startsWith("weak") ? 4096 : 0);
                assert requests.get(requests.size()-1).equals(key+":bytes="+offset+"-230000");
            }
            cache.warm("warmdrop",base+"warmdrop");
            await("warmdrop",bytes.length);
            route=client.register(base+"warmdrop",false,"warmdrop");
            verify(get(route,"bytes=0-").data,0,bytes.length-1);
            System.out.println("PASS cold and warm mid-stream reconnect, exact bytes and changed-body rejection");

            // No prewarmed ticket for the current track; WebView must be able
            // to reopen it and five successors with the network disconnected.
            String active=client.register(base+"now",false,null);
            String current=client.ticket(active);
            await(current,"now",bytes.length);
            for (String key : List.of("old","a","b","c","d","e")) cache.warm(key,base+key);
            for (String key : List.of("a","b","c","d","e")) await(key,bytes.length);
            idle(7);
            assert cache.find("warmdrop",base+"warmdrop")==null : "stale entry survived rolling window";
            assert dir.listFiles().length==7;
            int count=requests.size();
            offline=true;
            verify(get(active,"bytes=0-").data,0,bytes.length-1);
            for (String key : List.of("a","b","c","d","e","e")) {
                route=client.register(base+key,false,key,true);
                verify(get(route,"bytes=0-").data,0,bytes.length-1);
                verify(get(route,"bytes=-242").data,bytes.length-242,bytes.length-1);
                assert requests.size()==count : "queued skip made a request";
            }
            try { client.register(base+"other",false,"e",true); throw new AssertionError(); }
            catch (IOException expected) {}
            assert requests.size()==count;
            offline=false;
            System.out.println("PASS cold current plus five full 9 MiB+ recordings replayed offline with exact seek and suffixes");
            checkShutdown();
            assert dir.listFiles().length==0 : "cache files left after shutdown";
            System.out.println("PASS parallel queue, foreground priority, slow first connection, cancellation, expiry, cleanup, partial hit, redirects and cache policy");
        } finally {
            releaseHeader.countDown(); resume.countDown(); releaseSlow.countDown(); releaseAll.countDown();
            cache.close(); server.stop(0); handlers.shutdownNow();
        }
    }
}
