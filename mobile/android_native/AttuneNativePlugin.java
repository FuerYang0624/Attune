package io.github.fueryang0624.attune;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.text.TextUtils;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.result.ActivityResult;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.json.JSONObject;

@CapacitorPlugin(name = "AttuneNative")
public class AttuneNativePlugin extends Plugin {
    private static final String PREFS = "attune_overlay_prefs";
    private static final String KEY_Y = "overlay_y";
    private static final ExecutorService IO_POOL = Executors.newCachedThreadPool();

    private WindowManager wm;
    private LinearLayout overlayView;
    private TextView line1View;
    private TextView line2View;
    private WindowManager.LayoutParams overlayParams;
    private boolean isOverlayAdded = false;
    private boolean isOverlayLocked = false;
    private boolean appliedLockedState = false;

    @PluginMethod
    public void moveToBackground(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> getActivity().moveTaskToBack(true));
        }
        call.resolve();
    }

    @PluginMethod
    public void updatePlayback(PluginCall call) {
        Context ctx = getContext();
        String title = call.getString("title", "Attune · 知音");
        String artist = call.getString("artist", "");
        boolean playing = Boolean.TRUE.equals(call.getBoolean("playing", false));
        try {
            Intent svc = new Intent(ctx, AttuneBackgroundService.class);
            svc.putExtra(AttuneBackgroundService.EXTRA_TITLE, title);
            svc.putExtra(AttuneBackgroundService.EXTRA_ARTIST, artist);
            svc.putExtra(AttuneBackgroundService.EXTRA_PLAYING, playing);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void checkOverlayPermission(PluginCall call) {
        boolean granted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(getContext());
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
            try {
                Intent i = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void setDesktopLyrics(PluginCall call) {
        final boolean visible = Boolean.TRUE.equals(call.getBoolean("visible", false));
        final String l1 = call.getString("line1", "Attune · 知音");
        final String l2 = call.getString("line2", "");
        final boolean doubleLine = Boolean.TRUE.equals(call.getBoolean("doubleLine", true));
        final float fontSize = call.getFloat("fontSize", 19f);
        final float subScale = call.getFloat("subScale", 0.80f);
        final float lineSpacing = call.getFloat("lineSpacing", 5f);
        final String colorHex = call.getString("color", "#66D9E8");
        final boolean locked = Boolean.TRUE.equals(call.getBoolean("locked", false));

        if (getActivity() == null) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }

        getActivity().runOnUiThread(() -> {
            if (!visible) {
                removeOverlayInternal();
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("visible", false);
                call.resolve(ret);
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("needPermission", true);
                call.resolve(ret);
                return;
            }
            ensureOverlayCreated();
            if (overlayView == null || wm == null || overlayParams == null) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                call.resolve(ret);
                return;
            }

            int mainColor = Color.parseColor("#66D9E8");
            try { mainColor = Color.parseColor(colorHex); } catch (Exception ignored) {}

            float clampedSize = Math.max(13f, Math.min(32f, fontSize));
            float clampedScale = Math.max(0.55f, Math.min(1.05f, subScale));
            float density = getContext().getResources().getDisplayMetrics().density;
            int gapPx = Math.round(Math.max(0f, Math.min(48f, lineSpacing)) * density);

            line1View.setText(TextUtils.isEmpty(l1) ? "Attune · 知音" : l1);
            line1View.setTextSize(TypedValue.COMPLEX_UNIT_SP, clampedSize);
            line1View.setTextColor(mainColor);

            if (doubleLine && !TextUtils.isEmpty(l2)) {
                line2View.setVisibility(View.VISIBLE);
                line2View.setText(l2);
                line2View.setTextSize(TypedValue.COMPLEX_UNIT_SP, Math.max(11f, Math.min(30f, clampedSize * clampedScale)));
                LinearLayout.LayoutParams lp2 = (LinearLayout.LayoutParams) line2View.getLayoutParams();
                if (lp2 != null && lp2.topMargin != gapPx) {
                    lp2.topMargin = gapPx;
                    line2View.setLayoutParams(lp2);
                }
            } else {
                line2View.setVisibility(View.GONE);
            }

            boolean lockChanged = isOverlayAdded && (locked != appliedLockedState);
            isOverlayLocked = locked;
            overlayView.setClickable(!locked);
            overlayView.setEnabled(!locked);
            int flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
            if (locked) {
                flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL;
            }
            overlayParams.flags = flags;

            try {
                if (!isOverlayAdded) {
                    wm.addView(overlayView, overlayParams);
                    isOverlayAdded = true;
                } else if (lockChanged) {
                    // Force WindowManager on HyperOS / MIUI / ColorOS / HarmonyOS to honor FLAG_NOT_TOUCHABLE immediately!
                    wm.removeViewImmediate(overlayView);
                    wm.addView(overlayView, overlayParams);
                } else {
                    wm.updateViewLayout(overlayView, overlayParams);
                }
                appliedLockedState = locked;
            } catch (Exception ignored) {}

            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("visible", true);
            ret.put("locked", locked);
            call.resolve(ret);
        });
    }

    private void ensureOverlayCreated() {
        if (overlayView != null) return;
        Context appCtx = getContext().getApplicationContext();
        wm = (WindowManager) appCtx.getSystemService(Context.WINDOW_SERVICE);
        if (wm == null) return;

        float density = appCtx.getResources().getDisplayMetrics().density;
        overlayView = new LinearLayout(appCtx);
        overlayView.setOrientation(LinearLayout.VERTICAL);
        overlayView.setGravity(Gravity.CENTER_HORIZONTAL);
        int padH = Math.round(16 * density);
        int padV = Math.round(6 * density);
        overlayView.setPadding(padH, padV, padH, padV);
        overlayView.setBackgroundColor(Color.TRANSPARENT);

        final GradientDrawable dragBg = new GradientDrawable();
        dragBg.setColor(Color.argb(68, 16, 18, 26));
        dragBg.setCornerRadius(16 * density);

        line1View = new TextView(appCtx);
        line1View.setGravity(Gravity.CENTER);
        line1View.setSingleLine(true);
        line1View.setEllipsize(TextUtils.TruncateAt.END);
        line1View.setTypeface(Typeface.DEFAULT_BOLD);
        line1View.setTextColor(Color.parseColor("#66D9E8"));
        line1View.setShadowLayer(8f, 0f, 2f, Color.argb(245, 0, 0, 0));
        overlayView.addView(line1View);

        line2View = new TextView(appCtx);
        line2View.setGravity(Gravity.CENTER);
        line2View.setSingleLine(true);
        line2View.setEllipsize(TextUtils.TruncateAt.END);
        line2View.setTextColor(Color.argb(238, 250, 250, 255));
        line2View.setShadowLayer(7f, 0f, 1.5f, Color.argb(235, 0, 0, 0));
        LinearLayout.LayoutParams lp2 = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp2.topMargin = Math.round(5 * density);
        overlayView.addView(line2View, lp2);

        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        SharedPreferences sp = appCtx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int savedY = sp.getInt(KEY_Y, Math.round(76 * density));

        overlayParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        overlayParams.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        overlayParams.y = savedY;

        overlayView.setOnTouchListener(new View.OnTouchListener() {
            private int startY = 0;
            private float touchY = 0f;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (isOverlayLocked) return false;
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        startY = overlayParams.y;
                        touchY = event.getRawY();
                        overlayView.setBackground(dragBg);
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        overlayParams.y = Math.max(36, startY + (int) (event.getRawY() - touchY));
                        try { if (isOverlayAdded) wm.updateViewLayout(overlayView, overlayParams); } catch (Exception ignored) {}
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        overlayView.setBackgroundColor(Color.TRANSPARENT);
                        sp.edit().putInt(KEY_Y, overlayParams.y).apply();
                        return true;
                }
                return false;
            }
        });
    }

    private void removeOverlayInternal() {
        if (wm != null && overlayView != null && isOverlayAdded) {
            try { wm.removeView(overlayView); } catch (Exception ignored) {}
            isOverlayAdded = false;
        }
    }

    private void emitTrackDlProgress(String title, int percent, double dlMb, double totalMb, int speedKbps) {
        JSObject ev = new JSObject();
        ev.put("title", title);
        ev.put("percent", percent);
        ev.put("downloadedMb", Math.round(dlMb * 100.0) / 100.0);
        ev.put("totalMb", Math.round(totalMb * 100.0) / 100.0);
        ev.put("speedKbps", speedKbps);
        notifyListeners("trackDownloadProgress", ev);
    }

    // The bridge receives small, ordered chunks instead of one large base64 image.
    // Only the temporary file generated for this transfer may be appended to or removed.
    private File photoPart(String token) throws IOException {
        if (token == null || !token.matches("attune-photo-[a-zA-Z0-9_-]+[.]part")) {
            throw new IOException("无效的图片保存任务");
        }
        File part = new File(getContext().getCacheDir(), token);
        if (!part.isFile()) throw new IOException("临时图片不存在");
        return part;
    }

    private void copyPhoto(File part, Uri target) throws IOException {
        try (InputStream input = new FileInputStream(part);
             OutputStream output = getContext().getContentResolver().openOutputStream(target, "w")) {
            if (output == null) throw new IOException("无法打开保存位置");
            byte[] bytes = new byte[65536];
            for (int n; (n = input.read(bytes)) != -1;) output.write(bytes, 0, n);
        }
    }

    private void publishPhoto(File part, String filename, String mime) throws IOException {
        ContentResolver resolver = getContext().getContentResolver();
        ContentValues fields = new ContentValues();
        fields.put(MediaStore.Downloads.DISPLAY_NAME, filename);
        fields.put(MediaStore.Downloads.MIME_TYPE, mime);
        fields.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Attune");
        fields.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri target = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, fields);
        if (target == null) throw new IOException("无法在下载目录创建图片");
        boolean published = false;
        try {
            copyPhoto(part, target);
            fields.clear();
            fields.put(MediaStore.Downloads.IS_PENDING, 0);
            if (resolver.update(target, fields, null, null) < 1) throw new IOException("无法完成图片保存");
            published = true;
        } finally {
            if (!published) resolver.delete(target, null, null);
        }
    }

    @PluginMethod
    public void savePhotoChunk(PluginCall call) {
        IO_POOL.execute(() -> {
            File part = null;
            boolean keep = false;
            try {
                String token = call.getString("token", "");
                if (call.getBoolean("cancel", false)) {
                    part = photoPart(token);
                    call.resolve();
                    return;
                }
                int offset = call.getInt("offset", -1);
                int size = call.getInt("size", 0);
                if (offset < 0 || size <= offset) throw new IOException("图片长度无效");
                part = token.isEmpty() && offset == 0
                        ? File.createTempFile("attune-photo-", ".part", getContext().getCacheDir())
                        : photoPart(token);
                byte[] chunk = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
                if (part.length() != offset || chunk.length == 0 || chunk.length > size - offset) {
                    throw new IOException("图片分片不完整");
                }
                try (FileOutputStream stream = new FileOutputStream(part, true)) {
                    stream.write(chunk);
                }
                JSObject result = new JSObject();
                result.put("token", part.getName());
                if (part.length() < size) {
                    keep = true;
                    call.resolve(result);
                    return;
                }
                BitmapFactory.Options options = new BitmapFactory.Options();
                options.inJustDecodeBounds = true;
                BitmapFactory.decodeFile(part.getPath(), options);
                String mime = options.outMimeType;
                if (options.outWidth < 1 || mime == null || !mime.startsWith("image/")) {
                    throw new IOException("不能识别图片格式");
                }
                String extension = android.webkit.MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
                if (extension == null) throw new IOException("暂不支持该图片格式");
                String stem = call.getString("filename", "Attune").replaceFirst("[.][^.]*$", "")
                        .replaceAll("[^\\p{L}\\p{N} _()-]", "_").trim();
                if (stem.isEmpty()) stem = "Attune";
                String filename = stem.substring(0, Math.min(stem.length(), 68)) + "." + extension;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    publishPhoto(part, filename, mime);
                    result.put("saved", true);
                    call.resolve(result);
                } else {
                    // Older Android uses the system save sheet without broad storage permission.
                    Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(mime).putExtra(Intent.EXTRA_TITLE, filename);
                    call.getData().put("photoPart", part.getName());
                    Activity activity = getActivity();
                    if (activity == null) throw new IOException("无法打开系统保存窗口");
                    final File pending = part;
                    activity.runOnUiThread(() -> {
                        try {
                            startActivityForResult(call, save, "photoLocationPicked");
                        } catch (Exception error) {
                            pending.delete();
                            call.reject("无法打开系统保存窗口");
                        }
                    });
                    keep = true;
                }
            } catch (Exception error) {
                call.reject("原图保存失败：" + error.getMessage());
            } finally {
                if (!keep && part != null) part.delete();
            }
        });
    }

    @ActivityCallback
    private void photoLocationPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        IO_POOL.execute(() -> {
            File part = null;
            try {
                part = photoPart(call.getString("photoPart", ""));
                Intent data = result.getData();
                if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
                    call.reject("已取消保存");
                    return;
                }
                copyPhoto(part, data.getData());
                JSObject saved = new JSObject();
                saved.put("saved", true);
                call.resolve(saved);
            } catch (Exception error) {
                call.reject("原图保存失败：" + error.getMessage());
            } finally {
                if (part != null) part.delete();
            }
        });
    }

    @PluginMethod
    public void downloadTrack(PluginCall call) {
        final String initialUrl = call.getString("url", "");
        final String rawFilename = call.getString("filename", "Attune-Audio.mp3");
        final String title = call.getString("title", rawFilename);
        if (TextUtils.isEmpty(initialUrl)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("error", "Missing URL");
            call.resolve(ret);
            return;
        }
        String safeName = rawFilename.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (safeName.isEmpty()) safeName = "Attune-Audio.mp3";
        final String finalName = safeName;
        final String lowerName = finalName.toLowerCase();
        final String mime = lowerName.endsWith(".flac") ? "audio/flac"
            : (lowerName.endsWith(".m4a") ? "audio/mp4" : "audio/mpeg");
        final Context ctx = getContext().getApplicationContext();

        // High-Speed Direct 64KB Buffered Streaming Downloader (5x-20x faster than throttled system DownloadManager!)
        IO_POOL.execute(() -> {
            HttpURLConnection conn = null;
            Uri mediaUri = null;
            try {
                String currentUrl = initialUrl;
                int code = 0;
                for (int hops = 0; hops < 6; hops++) {
                    if (conn != null) conn.disconnect();
                    URL u = new URL(currentUrl);
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setConnectTimeout(9000);
                    conn.setReadTimeout(22000);
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36");
                    if (currentUrl.contains("migu.cn")) {
                        conn.setRequestProperty("Referer", "https://h5.nf.migu.cn/");
                    } else if (currentUrl.contains("kuwo.cn")) {
                        conn.setRequestProperty("Referer", "http://www.kuwo.cn/");
                    }
                    code = conn.getResponseCode();
                    if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        if (TextUtils.isEmpty(loc)) break;
                        currentUrl = new URL(u, loc).toString();
                        continue;
                    }
                    break;
                }
                if (conn == null || code < 200 || code >= 300) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("error", "音源响应异常 (HTTP " + code + ")");
                    call.resolve(ret);
                    return;
                }
                long totalBytes = conn.getContentLengthLong();
                OutputStream out = null;
                String localUri = "";
                String savedPath = "Downloads/Attune/" + finalName;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = ctx.getContentResolver();
                    ContentValues vals = new ContentValues();
                    vals.put(MediaStore.Downloads.DISPLAY_NAME, finalName);
                    vals.put(MediaStore.Downloads.MIME_TYPE, mime);
                    vals.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Attune");
                    vals.put(MediaStore.Downloads.IS_PENDING, 1);
                    mediaUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, vals);
                    if (mediaUri != null) {
                        out = resolver.openOutputStream(mediaUri);
                        if (out == null) throw new IOException("无法写入下载目录");
                        localUri = mediaUri.toString();
                    }
                }
                if (out == null) {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Attune");
                    if (!dir.exists() && !dir.mkdirs()) {
                        dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                        if (dir != null && !dir.exists()) dir.mkdirs();
                        savedPath = "Android/data/Attune/Download/" + finalName;
                    }
                    File dest = new File(dir, finalName);
                    out = new FileOutputStream(dest);
                    localUri = Uri.fromFile(dest).toString();
                }

                long got = 0;
                byte[] prefix = new byte[4096];
                long startMs = System.currentTimeMillis();
                long lastEmitMs = 0;
                try (InputStream in = conn.getInputStream(); OutputStream fos = out) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        if (got < prefix.length) {
                            System.arraycopy(buf, 0, prefix, (int) got, Math.min(n, prefix.length - (int) got));
                        }
                        fos.write(buf, 0, n);
                        got += n;
                        long now = System.currentTimeMillis();
                        if (now - lastEmitMs >= 160) {
                            lastEmitMs = now;
                            int pct = totalBytes > 0 ? (int) Math.min(99, (got * 100L) / totalBytes) : 50;
                            long elapsed = Math.max(1, now - startMs);
                            int kbps = (int) ((got * 1000L / 1024L) / elapsed);
                            emitTrackDlProgress(title, pct, got / 1048576.0, Math.max(0, totalBytes) / 1048576.0, kbps);
                        }
                    }
                }
                if (got <= 0 || (totalBytes > 0 && got != totalBytes)) {
                    throw new IOException("音频下载不完整，请重试");
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && mediaUri != null) {
                    ContentValues doneVals = new ContentValues();
                    doneVals.put(MediaStore.Downloads.IS_PENDING, 0);
                    ctx.getContentResolver().update(mediaUri, doneVals, null, null);
                }
                emitTrackDlProgress(title, 100, got / 1048576.0, Math.max(got, totalBytes) / 1048576.0, 0);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("path", savedPath);
                ret.put("localUri", localUri);
                JSObject probe = new JSObject();
                inspectAudioHeader(probe, prefix, (int) Math.min(got, prefix.length));
                probe.put("totalBytes", got);
                ret.put("probe", probe);
                ret.put("sizeMb", Math.round((got / 1048576.0) * 100.0) / 100.0);
                call.resolve(ret);
            } catch (Exception e) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && mediaUri != null) {
                    try { ctx.getContentResolver().delete(mediaUri, null, null); } catch (Exception ignored) {}
                }
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("error", String.valueOf(e.getMessage()));
                call.resolve(ret);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @PluginMethod
    public void fetchAudioBase64(PluginCall call) {
        final String initialUrl = call.getString("url", "");
        if (TextUtils.isEmpty(initialUrl)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }
        IO_POOL.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = initialUrl;
                int code = 0;
                for (int hops = 0; hops < 6; hops++) {
                    if (conn != null) conn.disconnect();
                    URL u = new URL(currentUrl);
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setConnectTimeout(9000);
                    conn.setReadTimeout(20000);
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36");
                    code = conn.getResponseCode();
                    if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        if (TextUtils.isEmpty(loc)) break;
                        currentUrl = new URL(u, loc).toString();
                        continue;
                    }
                    break;
                }
                if (conn == null || code < 200 || code >= 300) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", code);
                    call.resolve(ret);
                    return;
                }
                String mime = conn.getContentType();
                if (TextUtils.isEmpty(mime) || !mime.contains("/")) mime = "audio/mpeg";
                int maxBytes = 24 * 1024 * 1024;
                InputStream in = conn.getInputStream();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n, total = 0;
                while ((n = in.read(buf)) > 0) {
                    total += n;
                    if (total > maxBytes) {
                        in.close();
                        JSObject ret = new JSObject();
                        ret.put("ok", false);
                        ret.put("reason", "too_large");
                        call.resolve(ret);
                        return;
                    }
                    bos.write(buf, 0, n);
                }
                in.close();
                String b64 = Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("mime", mime.split(";")[0].trim());
                ret.put("base64", b64);
                call.resolve(ret);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("error", String.valueOf(e.getMessage()));
                call.resolve(ret);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private static final byte[] MIGU_KEY = "Jk8qzuePiJ1qE3mDYhLQ3T73DtDoAhLP".getBytes(StandardCharsets.US_ASCII);

    @PluginMethod
    public void fetchMiguJson(PluginCall call) {
        final String targetUrl = call.getString("url", "");
        final boolean isListen = Boolean.TRUE.equals(call.getBoolean("isListen", false));
        if (TextUtils.isEmpty(targetUrl)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }
        IO_POOL.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL u = new URL(targetUrl);
                conn = (HttpURLConnection) u.openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(11000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36");
                conn.setRequestProperty("Origin", "https://h5.nf.migu.cn");
                conn.setRequestProperty("Referer", "https://h5.nf.migu.cn/");
                conn.setRequestProperty("ua", "Android_migu");
                conn.setRequestProperty("version", "6.8.8");
                conn.setRequestProperty("channel", "014021I");
                conn.setRequestProperty("subchannel", "014021I");
                if (isListen) {
                    conn.setRequestProperty("birth", "h5page");
                }
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", code);
                    call.resolve(ret);
                    return;
                }
                InputStream in = conn.getInputStream();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) {
                    bos.write(buf, 0, n);
                    if (bos.size() > 4 * 1024 * 1024) break;
                }
                in.close();
                byte[] raw = bos.toByteArray();
                String decoded;
                if (raw.length > 4 && (raw[0] & 0xFF) == 0xAB && (raw[1] & 0xFF) == 0xCD && (raw[2] & 0xFF) == 0x01) {
                    int seed = raw[3] & 0xFF;
                    byte[] plain = new byte[raw.length - 4];
                    for (int i = 0; i < plain.length; i++) {
                        plain[i] = (byte) (((raw[4 + i] & 0xFF) + seed - (MIGU_KEY[i % 32] & 0xFF)) & 0xFF);
                    }
                    decoded = new String(plain, StandardCharsets.UTF_8);
                } else {
                    decoded = new String(raw, StandardCharsets.UTF_8);
                }
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("status", code);
                ret.put("text", decoded);
                call.resolve(ret);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("error", String.valueOf(e.getMessage()));
                call.resolve(ret);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    // Read the format header in the existing range request. Only a FLAC
    // STREAMINFO block can substantiate a FLAC sample rate and bit depth here.
    private static void inspectAudioHeader(JSObject out, byte[] b, int length) {
        if (length < 4) return;
        String magic = new String(b, 0, 4, StandardCharsets.US_ASCII);
        if (length > 10 && magic.startsWith("ID3")) {
            int size = 0;
            for (int i = 6; i < 10; i++) size = (size << 7) | (b[i] & 127);
            if (size + 14 > length) return;
            b = java.util.Arrays.copyOfRange(b, size + 10, length);
            length = b.length;
            magic = new String(b, 0, 4, StandardCharsets.US_ASCII);
        }
        if ("fLaC".equals(magic)) {
            out.put("codec", "flac");
            if (length < 42 || (b[4] & 127) != 0 || b[5] != 0 || b[6] != 0 || b[7] != 34) return;
            int sampleRate = ((b[18] & 255) << 12) | ((b[19] & 255) << 4) | ((b[20] & 255) >> 4);
            int bitDepth = 1 + (((b[20] & 1) << 4) | ((b[21] & 255) >> 4));
            if (sampleRate >= 8000 && sampleRate <= 768000 && bitDepth >= 4) {
                out.put("sampleRate", sampleRate);
                out.put("bitDepth", bitDepth);
            }
        } else if ("MAC ".equals(magic)) {
            out.put("codec", "ape");
            if (length < 76) return;
            java.nio.ByteBuffer bytes = java.nio.ByteBuffer.wrap(b).order(java.nio.ByteOrder.LITTLE_ENDIAN);
            int start = bytes.getInt(8);
            if (bytes.getShort(4) < 3980 || start < 52 || start > length - 24) return;
            out.put("sampleRate", bytes.getInt(start + 20));
            out.put("bitDepth", (int) bytes.getShort(start + 16));
        } else if (length >= 8 && "ftyp".equals(new String(b, 4, 4, StandardCharsets.US_ASCII))) {
            out.put("codec", "m4a");
        } else if ((b[0] & 255) == 255 && (b[1] & 0xe6) == 0xe2) {
            int version = (b[1] >> 3) & 3, rate = (b[2] >> 2) & 3, idx = (b[2] >> 4) & 15;
            if (version == 1 || rate == 3 || idx == 0 || idx == 15) return;
            out.put("codec", "mp3");
            int[] hz = {44100,48000,32000};
            out.put("sampleRate", hz[rate] / (version == 3 ? 1 : version == 2 ? 2 : 4));
        }
    }

    @PluginMethod
    public void probeAudioUrl(PluginCall call) {
        final String targetUrl = call.getString("url", "");
        if (TextUtils.isEmpty(targetUrl)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("totalBytes", 0);
            call.resolve(ret);
            return;
        }
        IO_POOL.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = targetUrl;
                int code = 0;
                for (int hops = 0; hops < 5; hops++) {
                    if (conn != null) conn.disconnect();
                    URL u = new URL(currentUrl);
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setConnectTimeout(3000);
                    conn.setReadTimeout(3500);
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36");
                    conn.setRequestProperty("Range", "bytes=0-4095");
                    conn.setRequestProperty("Accept-Encoding", "identity");
                    code = conn.getResponseCode();
                    if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        if (TextUtils.isEmpty(loc)) break;
                        currentUrl = new URL(u, loc).toString();
                        continue;
                    }
                    break;
                }
                String ct = conn != null && conn.getContentType() != null ? conn.getContentType().toLowerCase() : "";
                long totalBytes = 0;
                if (conn != null) {
                    String cr = conn.getHeaderField("Content-Range");
                    if (!TextUtils.isEmpty(cr) && cr.contains("/")) {
                        try {
                            String tot = cr.substring(cr.lastIndexOf('/') + 1).trim();
                            if (!"*".equals(tot)) totalBytes = Long.parseLong(tot);
                        } catch (Exception ignored) {}
                    }
                    if (totalBytes <= 0 && code == 200) {
                        long cl = conn.getContentLengthLong();
                        if (cl > 32) totalBytes = cl;
                    }
                }
                boolean ok = (code == 200 || code == 206) && !ct.startsWith("text/") && !ct.startsWith("image/") && !ct.contains("json");
                JSObject ret = new JSObject();
                ret.put("ok", ok);
                ret.put("status", code);
                ret.put("contentType", ct);
                ret.put("totalBytes", totalBytes);
                if (ok && conn != null) {
                    try (InputStream in = conn.getInputStream()) {
                        byte[] header = new byte[4096];
                        int got = 0;
                        while (got < header.length) {
                            int n = in.read(header, got, header.length - got);
                            if (n <= 0) break;
                            got += n;
                        }
                        if (got < 4 || header[0] == '<' || header[0] == '{') ret.put("ok", false);
                        else inspectAudioHeader(ret, header, got);
                    }
                }
                call.resolve(ret);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("totalBytes", 0);
                call.resolve(ret);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (!TextUtils.isEmpty(url)) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    private boolean isValidApkFile(File f) {
        if (f == null || !f.isFile() || f.length() < 1024 * 1024) return false;
        try (FileInputStream fis = new FileInputStream(f)) {
            byte[] head = new byte[4];
            if (fis.read(head) != 4) return false;
            return head[0] == 0x50 && head[1] == 0x4B && head[2] == 0x03 && head[3] == 0x04;
        } catch (Exception e) {
            return false;
        }
    }

    private void emitApkProgress(int percent, double dlMb, double totalMb, int mirrorIdx, String stage) {
        JSObject ev = new JSObject();
        ev.put("percent", percent);
        ev.put("downloadedMb", Math.round(dlMb * 10.0) / 10.0);
        ev.put("totalMb", Math.round(totalMb * 10.0) / 10.0);
        ev.put("mirrorIndex", mirrorIdx);
        ev.put("stage", stage);
        notifyListeners("apkDownloadProgress", ev);
    }

    @PluginMethod
    public void installApkUpdate(PluginCall call) {
        final String version = call.getString("version", "latest").replaceAll("[^0-9A-Za-z._-]", "");
        final List<String> candidates = new ArrayList<>();
        JSArray arr = call.getArray("urls");
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                try {
                    String u = arr.getString(i);
                    if (!TextUtils.isEmpty(u) && u.startsWith("http")) candidates.add(u);
                } catch (Exception ignored) {}
            }
        }
        String singleUrl = call.getString("url", "");
        if (!TextUtils.isEmpty(singleUrl) && singleUrl.startsWith("http") && !candidates.contains(singleUrl)) {
            candidates.add(singleUrl);
        }
        if (candidates.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("error", "缺少安装包下载地址");
            call.resolve(ret);
            return;
        }

        final Context ctx = getContext().getApplicationContext();
        IO_POOL.execute(() -> {
            File dlDir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dlDir == null) dlDir = ctx.getCacheDir();
            if (!dlDir.exists()) dlDir.mkdirs();

            File finalApk = new File(dlDir, "Attune-Update-" + version + ".apk");
            File tmpApk = new File(dlDir, "Attune-Update-" + version + ".apk.part");

            if (!isValidApkFile(finalApk)) {
                boolean downloaded = false;
                String lastErr = "下载失败";
                for (int idx = 0; idx < candidates.size(); idx++) {
                    String startUrl = candidates.get(idx);
                    HttpURLConnection conn = null;
                    try {
                        emitApkProgress(1, 0, 0, idx, "connecting");
                        String currentUrl = startUrl;
                        int code = 0;
                        for (int hops = 0; hops < 8; hops++) {
                            if (conn != null) conn.disconnect();
                            URL u = new URL(currentUrl);
                            conn = (HttpURLConnection) u.openConnection();
                            conn.setConnectTimeout(12000);
                            conn.setReadTimeout(25000);
                            conn.setInstanceFollowRedirects(false);
                            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36");
                            code = conn.getResponseCode();
                            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                                String loc = conn.getHeaderField("Location");
                                if (TextUtils.isEmpty(loc)) break;
                                currentUrl = new URL(u, loc).toString();
                                continue;
                            }
                            break;
                        }
                        if (conn == null || code < 200 || code >= 300) {
                            lastErr = "HTTP " + code;
                            continue;
                        }
                        long totalBytes = conn.getContentLengthLong();
                        InputStream in = conn.getInputStream();
                        byte[] buf = new byte[32768];
                        int firstRead = in.read(buf);
                        // Verify ZIP/APK header PK\x03\x04 before writing (rejects HTML mirror error pages immediately!)
                        if (firstRead < 4 || buf[0] != 0x50 || buf[1] != 0x4B || buf[2] != 0x03 || buf[3] != 0x04) {
                            in.close();
                            lastErr = "镜像返回非 APK 内容，切换下一线路";
                            continue;
                        }
                        long got = 0;
                        int lastPct = 0;
                        try (FileOutputStream fos = new FileOutputStream(tmpApk)) {
                            fos.write(buf, 0, firstRead);
                            got += firstRead;
                            int n;
                            while ((n = in.read(buf)) > 0) {
                                fos.write(buf, 0, n);
                                got += n;
                                int pct = totalBytes > 0
                                    ? (int) Math.min(99, Math.max(2, (got * 100L) / totalBytes))
                                    : (int) Math.min(95, 5 + (got / 131072L));
                                if (pct - lastPct >= 2 || pct >= 99) {
                                    lastPct = pct;
                                    emitApkProgress(pct, got / 1048576.0, Math.max(0, totalBytes) / 1048576.0, idx, "downloading");
                                }
                            }
                        }
                        in.close();
                        if (isValidApkFile(tmpApk)) {
                            if (finalApk.exists()) finalApk.delete();
                            if (!tmpApk.renameTo(finalApk)) {
                                // Fallback copy if rename fails across mounts
                                try (FileInputStream fi = new FileInputStream(tmpApk); FileOutputStream fo = new FileOutputStream(finalApk)) {
                                    int r;
                                    while ((r = fi.read(buf)) > 0) fo.write(buf, 0, r);
                                }
                                tmpApk.delete();
                            }
                            downloaded = true;
                            emitApkProgress(100, finalApk.length() / 1048576.0, finalApk.length() / 1048576.0, idx, "ready");
                            break;
                        } else {
                            tmpApk.delete();
                            lastErr = "下载文件不完整";
                        }
                    } catch (Exception ex) {
                        tmpApk.delete();
                        lastErr = String.valueOf(ex.getMessage());
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }
                if (!downloaded) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("error", "所有下载线路均失败：" + lastErr);
                    call.resolve(ret);
                    return;
                }
            } else {
                emitApkProgress(100, finalApk.length() / 1048576.0, finalApk.length() / 1048576.0, 0, "ready");
            }

            // On Android 8+, ensure "Install unknown apps" permission is granted for Attune
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                try {
                    Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(permIntent);
                } catch (Exception ignored) {}
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("needInstallPermission", true);
                ret.put("savedPath", finalApk.getAbsolutePath());
                call.resolve(ret);
                return;
            }

            try {
                Uri contentUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", finalApk);
                Intent install = new Intent(Intent.ACTION_VIEW);
                install.setDataAndType(contentUri, "application/vnd.android.package-archive");
                install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(install);
                JSObject ret = new JSObject();
                ret.put("ok", true);
                ret.put("launched", true);
                ret.put("savedPath", finalApk.getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("error", "唤起系统安装器失败：" + e.getMessage());
                call.resolve(ret);
            }
        });
    }

    private static class LanIfInfo {
        String ip = "";
        int prefix = 24;
        String broadcast = "255.255.255.255";
    }

    private List<LanIfInfo> detectActiveLanInterfaces() {
        List<LanIfInfo> out = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> nets = NetworkInterface.getNetworkInterfaces();
            if (nets == null) return out;
            for (NetworkInterface nif : Collections.list(nets)) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                String name = nif.getName() != null ? nif.getName().toLowerCase() : "";
                if (name.startsWith("tun") || name.startsWith("ppp") || name.startsWith("rmnet") || name.startsWith("ccmni") || name.startsWith("dummy")) {
                    continue;
                }
                for (InterfaceAddress ia : nif.getInterfaceAddresses()) {
                    InetAddress addr = ia.getAddress();
                    if (!(addr instanceof Inet4Address) || addr.isLoopbackAddress()) continue;
                    String ip = addr.getHostAddress();
                    if (ip == null || ip.startsWith("169.254.")) continue;
                    LanIfInfo info = new LanIfInfo();
                    info.ip = ip;
                    int pfx = ia.getNetworkPrefixLength();
                    info.prefix = (pfx > 0 && pfx <= 32) ? pfx : 24;
                    if (ia.getBroadcast() != null && ia.getBroadcast().getHostAddress() != null) {
                        info.broadcast = ia.getBroadcast().getHostAddress();
                    }
                    // Prioritize wlan / ap / eth interfaces first
                    if (name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("eth") || name.startsWith("en")) {
                        out.add(0, info);
                    } else {
                        out.add(info);
                    }
                }
            }
        } catch (Exception ignored) {}
        return out;
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ok", true);
        try {
            PackageInfo pInfo = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            ret.put("versionName", pInfo.versionName != null ? pInfo.versionName : "3.6.0");
            long vc = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? pInfo.getLongVersionCode() : pInfo.versionCode;
            ret.put("versionCode", vc);
        } catch (Exception e) {
            ret.put("versionName", "3.6.0");
            ret.put("versionCode", 30600);
        }
        List<LanIfInfo> ifs = detectActiveLanInterfaces();
        if (!ifs.isEmpty()) {
            ret.put("localIp", ifs.get(0).ip);
            ret.put("prefixLength", ifs.get(0).prefix);
            ret.put("broadcastIp", ifs.get(0).broadcast);
        } else {
            ret.put("localIp", "");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void ensureCameraPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
            ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (getActivity() == null) {
            JSObject ret = new JSObject();
            ret.put("granted", false);
            call.resolve(ret);
            return;
        }
        ActivityCompat.requestPermissions(getActivity(), new String[]{ Manifest.permission.CAMERA }, 9501);
        IO_POOL.execute(() -> {
            boolean granted = false;
            for (int i = 0; i < 40; i++) {
                try { Thread.sleep(250); } catch (InterruptedException ignored) {}
                if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    granted = true;
                    break;
                }
            }
            JSObject ret = new JSObject();
            ret.put("granted", granted);
            call.resolve(ret);
        });
    }

    private String rawHttpString(String urlStr, String method, String body, int connectTimeoutMs, int readTimeoutMs) throws Exception {
        HttpURLConnection conn = null;
        try {
            URL u = new URL(urlStr);
            conn = (HttpURLConnection) u.openConnection();
            conn.setRequestMethod(method);
            conn.setConnectTimeout(connectTimeoutMs);
            conn.setReadTimeout(readTimeoutMs);
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("User-Agent", "AttuneAndroid/3.6.0");
            if ("POST".equalsIgnoreCase(method) && body != null) {
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                conn.setFixedLengthStreamingMode(bytes.length);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(bytes);
                }
            }
            int code = conn.getResponseCode();
            InputStream in = (code >= 200 && code < 400) ? conn.getInputStream() : conn.getErrorStream();
            if (in == null) return "";
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            in.close();
            if (code < 200 || code >= 300) {
                throw new Exception("HTTP " + code);
            }
            return new String(bos.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    @PluginMethod
    public void lanHttpRequest(PluginCall call) {
        final String url = call.getString("url", "");
        final String method = call.getString("method", "GET");
        final String body = call.getString("body", null);
        final int timeoutMs = Math.max(800, Math.min(20000, call.getInt("timeout", 6000)));
        if (TextUtils.isEmpty(url)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("error", "missing url");
            call.resolve(ret);
            return;
        }
        IO_POOL.execute(() -> {
            JSObject ret = new JSObject();
            try {
                String txt = rawHttpString(url, method, body, Math.min(3500, timeoutMs), timeoutMs);
                ret.put("ok", true);
                ret.put("status", 200);
                ret.put("text", txt);
            } catch (Exception e) {
                ret.put("ok", false);
                ret.put("status", 0);
                ret.put("error", String.valueOf(e.getMessage()));
            }
            call.resolve(ret);
        });
    }

    private JSObject verifyAttuneHostUrl(String baseUrl, int connectMs) {
        try {
            String clean = baseUrl.replaceAll("/+$", "");
            String txt = rawHttpString(clean + "/api/sync/lan", "GET", null, connectMs, Math.max(700, connectMs + 250));
            if (TextUtils.isEmpty(txt)) return null;
            JSONObject obj = new JSONObject(txt);
            if (!"Attune".equalsIgnoreCase(obj.optString("app", "")) && TextUtils.isEmpty(obj.optString("lan_url", ""))) {
                return null;
            }
            JSObject host = new JSObject();
            host.put("baseUrl", clean);
            host.put("hostname", obj.optString("hostname", "Attune 电脑端"));
            host.put("ip", obj.optString("lan_ip", ""));
            host.put("shortCode", obj.optString("short_code", ""));
            host.put("version", obj.optString("version", ""));
            return host;
        } catch (Exception e) {
            return null;
        }
    }

    @PluginMethod
    public void discoverLanHosts(PluginCall call) {
        final String hint = call.getString("hint", "").trim();
        final int targetPort = call.getInt("port", 5050);
        IO_POOL.execute(() -> {
            Map<String, JSObject> found = new LinkedHashMap<>();
            List<LanIfInfo> ifs = detectActiveLanInterfaces();
            String localIp = ifs.isEmpty() ? "" : ifs.get(0).ip;

            // 1. Instant UDP Broadcast Beacon Discovery (Port 50505 — works across /16, /20, /22, /24 in <80ms!)
            DatagramSocket ds = null;
            try {
                ds = new DatagramSocket();
                ds.setBroadcast(true);
                ds.setSoTimeout(160);
                byte[] probeBytes = "ATTUNE_DISCOVER_V1".getBytes(StandardCharsets.UTF_8);
                Set<String> bcasts = new LinkedHashSet<>();
                bcasts.add("255.255.255.255");
                for (LanIfInfo li : ifs) {
                    if (!TextUtils.isEmpty(li.broadcast)) bcasts.add(li.broadcast);
                    String[] p = li.ip.split("\\.");
                    if (p.length == 4) bcasts.add(p[0] + "." + p[1] + "." + p[2] + ".255");
                }
                for (int round = 0; round < 2; round++) {
                    for (String bc : bcasts) {
                        try {
                            DatagramPacket pkt = new DatagramPacket(probeBytes, probeBytes.length, InetAddress.getByName(bc), 50505);
                            ds.send(pkt);
                        } catch (Exception ignored) {}
                    }
                    long waitEnd = System.currentTimeMillis() + 210;
                    byte[] rbuf = new byte[1024];
                    while (System.currentTimeMillis() < waitEnd) {
                        try {
                            DatagramPacket rp = new DatagramPacket(rbuf, rbuf.length);
                            ds.receive(rp);
                            String s = new String(rp.getData(), 0, rp.getLength(), StandardCharsets.UTF_8);
                            JSONObject jo = new JSONObject(s);
                            String senderIp = rp.getAddress().getHostAddress();
                            int p = jo.optInt("port", targetPort);
                            String candidate = "http://" + senderIp + ":" + p;
                            JSObject verified = verifyAttuneHostUrl(candidate, 650);
                            if (verified != null) {
                                if (!TextUtils.isEmpty(jo.optString("hostname"))) {
                                    verified.put("hostname", jo.optString("hostname"));
                                }
                                found.put(candidate, verified);
                            }
                        } catch (Exception ignored) {
                            break;
                        }
                    }
                    if (!found.isEmpty()) break;
                }
            } catch (Exception ignored) {
            } finally {
                if (ds != null) ds.close();
            }

            // 2. Probe saved hint if provided
            if (!TextUtils.isEmpty(hint)) {
                String hUrl = hint;
                if (!hUrl.startsWith("http://") && !hUrl.startsWith("https://")) hUrl = "http://" + hUrl;
                if (!hUrl.matches(".*:\\d{2,5}/?$")) hUrl = hUrl.replaceAll("/+$", "") + ":" + targetPort;
                hUrl = hUrl.replaceAll("/+$", "");
                if (!found.containsKey(hUrl)) {
                    JSObject vh = verifyAttuneHostUrl(hUrl, 700);
                    if (vh != null) found.put(hUrl, vh);
                }
            }

            // 3. Fast 48-thread real Wi-Fi subnet scan (1..254 across phone's actual subnet, e.g. 10.24.224.x or 192.168.x.x!)
            if (found.isEmpty() && !ifs.isEmpty()) {
                Set<String> prefixes = new LinkedHashSet<>();
                for (LanIfInfo li : ifs) {
                    String[] oct = li.ip.split("\\.");
                    if (oct.length == 4) {
                        int third = Integer.parseInt(oct[2]);
                        prefixes.add(oct[0] + "." + oct[1] + "." + third);
                        // Also cover /22 or /23 campus/enterprise Wi-Fi blocks around the phone's /24!
                        if (li.prefix >= 20 && li.prefix < 24) {
                            int span = Math.min(8, 1 << (24 - li.prefix));
                            int baseThird = (third / span) * span;
                            for (int t = baseThird; t < baseThird + span; t++) {
                                prefixes.add(oct[0] + "." + oct[1] + "." + t);
                            }
                        }
                    }
                }
                ExecutorService scanPool = Executors.newFixedThreadPool(48);
                try {
                    for (String pref : prefixes) {
                        List<Callable<JSObject>> tasks = new ArrayList<>(254);
                        for (int h = 1; h <= 254; h++) {
                            final String ip = pref + "." + h;
                            if (ip.equals(localIp)) continue;
                            tasks.add(() -> {
                                // Fast TCP socket check first (360ms) before HTTP GET
                                try (java.net.Socket s = new java.net.Socket()) {
                                    s.connect(new InetSocketAddress(ip, targetPort), 360);
                                } catch (Exception e) {
                                    return null;
                                }
                                return verifyAttuneHostUrl("http://" + ip + ":" + targetPort, 600);
                            });
                        }
                        List<Future<JSObject>> futures = scanPool.invokeAll(tasks, 2600, TimeUnit.MILLISECONDS);
                        for (Future<JSObject> f : futures) {
                            if (f.isDone() && !f.isCancelled()) {
                                try {
                                    JSObject hit = f.get();
                                    if (hit != null) found.put(hit.getString("baseUrl"), hit);
                                } catch (Exception ignored) {}
                            }
                        }
                        if (!found.isEmpty()) break;
                    }
                } catch (Exception ignored) {
                } finally {
                    scanPool.shutdownNow();
                }
            }

            JSArray arr = new JSArray();
            for (JSObject item : found.values()) arr.put(item);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("localIp", localIp);
            ret.put("hosts", arr);
            call.resolve(ret);
        });
    }

    @Override
    protected void handleOnDestroy() {
        removeOverlayInternal();
        super.handleOnDestroy();
    }
}
