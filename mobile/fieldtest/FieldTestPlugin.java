package io.github.fueryang0624.attune.fieldtest;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.concurrent.atomic.AtomicBoolean;

// Only packaged with the separate field-test application. Never an API
// in the production player. No identifiers, network names or URLs in reports.
@CapacitorPlugin(name = "AttuneField")
public final class FieldTestPlugin extends Plugin {
    private ConnectivityManager cm;
    private volatile ConnectivityManager.NetworkCallback observer;
    private final AtomicBoolean changed = new AtomicBoolean(false);
    private volatile Network original;
    private volatile long start;

    private static boolean allowed(NetworkCapabilities caps) {
        return caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
            && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
            && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
            && !caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
            && !caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
            && !caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET);
    }

    private String problem() {
        if (Build.VERSION.SDK_INT < 24) return "需要 Android 7.0 或更高版本";
        if (Build.FINGERPRINT.startsWith("generic") || Build.PRODUCT.contains("sdk_gphone")
                || Build.MODEL.contains("Emulator") || Build.HARDWARE.equals("goldfish")
                || Build.HARDWARE.equals("ranchu")) return "模拟器不能验证真实移动网络";
        cm = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        Network net = cm == null ? null : cm.getActiveNetwork();
        NetworkCapabilities c = net == null ? null : cm.getNetworkCapabilities(net);
        if (c == null) return "请打开移动数据，等待手机联网";
        if (c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return "请关闭 VPN 后再试";
        if (cm.getDefaultProxy() != null) return "请先关闭系统代理";
        if (!allowed(c)) return "请关闭 Wi-Fi，用手机移动数据联网";
        return changed.get() || original != null && !original.equals(net) ? "测试期间网络发生变化" : "";
    }

    private void stop() {
        if (observer != null) {
            try { cm.unregisterNetworkCallback(observer); } catch (RuntimeException ignored) {}
        }
        observer = null;
        original = null;
        changed.set(false);
        start = 0;
    }

    private JSObject check() {
        JSObject result = new JSObject();
        String note = problem();
        if (start != 0 && !note.isEmpty()) changed.set(true);
        result.put("problem", note);
        result.put("monitoring", start != 0);
        result.put("elapsed", start == 0 ? 0 : SystemClock.elapsedRealtime() - start);
        return result;
    }

    @PluginMethod
    public void inspect(PluginCall call) {
        try { call.resolve(check()); }
        catch (RuntimeException e) { call.reject("无法核实移动网络"); }
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!"io.github.fueryang0624.attune.fieldtest".equals(getContext().getPackageName())) {
                call.reject("仅限独立测试包");
                return;
            }
            stop();
            try {
                String note = problem();
                if (!note.isEmpty()) { call.reject(note); return; }
                original = cm.getActiveNetwork();
                if (original == null) { call.reject("移动网络断开"); return; }
                final Network first = original;
                observer = new ConnectivityManager.NetworkCallback() {
                    @Override public void onAvailable(Network net) {
                        if (observer == this && !first.equals(net)) changed.set(true);
                    }
                    @Override public void onLost(Network net) {
                        if (observer == this && first.equals(net)) changed.set(true);
                    }
                    @Override public void onCapabilitiesChanged(Network net, NetworkCapabilities caps) {
                        if (observer == this && (!first.equals(net) || !allowed(caps))) changed.set(true);
                    }
                };
                cm.registerDefaultNetworkCallback(observer);
                // Dispose the in-memory route table and writers before removing
                // their temporary files. The production app has a different UID.
                AttuneAudioClient old = (AttuneAudioClient) getBridge().getWebViewClient();
                old.prefixes.close();
                getBridge().setWebViewClient(new AttuneAudioClient(getBridge()));
                getBridge().getWebView().clearCache(true);
                File dir = new File(getContext().getCacheDir(), "attune-audio");
                File[] before = dir.listFiles();
                if (dir.exists() && before == null) throw new IllegalStateException();
                if (before != null) for (File file : before) {
                    String name = file.getName();
                    if (name.startsWith("stream-") && name.endsWith(".tmp")) file.delete();
                }
                File[] remaining = dir.listFiles();
                if (dir.exists() && (remaining == null || remaining.length != 0)) throw new IllegalStateException();
                start = SystemClock.elapsedRealtime();
                JSObject result = check();
                result.put("cacheBytes", 0);
                call.resolve(result);
            } catch (RuntimeException e) {
                stop();
                call.reject("无法确认网络或清理临时缓存，请重启独立测试版");
            }
        });
    }

    @PluginMethod
    public void finish(PluginCall call) {
        try { call.resolve(check()); }
        catch (RuntimeException e) { call.reject("检测中断"); }
        finally { stop(); }
    }

    @Override protected void handleOnDestroy() {
        stop();
        super.handleOnDestroy();
    }
}
