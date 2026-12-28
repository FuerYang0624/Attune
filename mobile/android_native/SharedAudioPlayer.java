package io.github.fueryang0624.attune;

import android.annotation.TargetApi;
import android.content.Context;
import android.database.Cursor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.HandlerThread;
import android.provider.MediaStore;

import com.getcapacitor.JSObject;

import java.io.File;
import java.io.IOException;

/**
 * Android WebView asks for AUDIOFOCUS_GAIN on play. In shared mode use
 * MediaPlayer directly, without displacing the foreground audio owner.
 * All commands and callbacks are serialized off the UI and bridge threads.
 */
@TargetApi(23)
final class SharedAudioPlayer {
    interface Observer { void event(JSObject event); }
    private final HandlerThread thread = new HandlerThread("AttunePlayback");
    private final Handler worker;
    private final Context context;
    private final Observer observer;
    private MediaPlayer player;
    private RouteDataSource source;
    private String id;
    private int duration;
    private float rate;
    private boolean started, prepared;
    private volatile boolean destroyed;
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (destroyed || !started || player == null) return;
            emit("timeupdate");
            worker.postDelayed(this, 220);
        }
    };

    SharedAudioPlayer(Context context, Observer observer) {
        this.context = context.getApplicationContext();
        this.observer = observer;
        thread.start();
        worker = new Handler(thread.getLooper());
    }

    private void emit(String type) {
        if (destroyed) return;
        JSObject event = new JSObject();
        event.put("id", id);
        event.put("type", type);
        event.put("durationMs", duration);
        if (prepared && !"error".equals(type)) {
            try { event.put("positionMs", Math.max(0, player.getCurrentPosition())); }
            catch (IllegalStateException ignored) {}
        }
        observer.event(event);
    }

    private void release() {
        worker.removeCallbacks(tick);
        MediaPlayer old = player;
        player = null;
        started = prepared = false;
        if (old != null) old.release();
        if (source != null) source.close();
        source = null;
    }

    private void fail() {
        emit("error");
        release();
    }

    // Local files may come only from this application's downloads. Never
    // accept a raw network URL, a playlist path or a general content URI.
    private void local(MediaPlayer mp, String value) throws IOException {
        Uri uri = Uri.parse(value);
        if (Build.VERSION.SDK_INT >= 29 && value.matches("content://media/[a-zA-Z0-9_-]+/downloads/[0-9]+")) {
            try (Cursor cursor = context.getContentResolver().query(uri,
                    new String[]{MediaStore.Downloads.RELATIVE_PATH, MediaStore.Downloads.OWNER_PACKAGE_NAME},
                    null, null, null)) {
                if (cursor != null && cursor.moveToFirst() &&
                        (Environment.DIRECTORY_DOWNLOADS + "/Attune/").equals(cursor.getString(0)) &&
                        context.getPackageName().equals(cursor.getString(1))) {
                    mp.setDataSource(context, uri);
                    return;
                }
            }
        } else if ("file".equals(uri.getScheme()) && uri.getPath() != null) {
            File file = new File(uri.getPath()).getCanonicalFile();
            File app = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            File publicDir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Attune");
            if (app != null && app.getCanonicalFile().equals(file.getParentFile()) ||
                    publicDir.getCanonicalFile().equals(file.getParentFile())) {
                mp.setDataSource(file.getPath());
                return;
            }
        }
        throw new IOException("Not a download");
    }

    private void load(AttuneAudioClient client, String route, String uri) throws IOException {
        MediaPlayer mp = player = new MediaPlayer();
        duration = 0;
        mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
        mp.setOnPreparedListener(p -> {
            if (p != player || destroyed) return;
            prepared = true;
            duration = Math.max(0, p.getDuration());
            emit("ready");
        });
        mp.setOnErrorListener((p, what, extra) -> {
            if (p == player) fail();
            return true;
        });
        mp.setOnCompletionListener(p -> {
            if (p != player || !started) return;
            started = false;
            worker.removeCallbacks(tick);
            emit("ended");
        });
        mp.setOnInfoListener((p, what, extra) -> {
            if (p != player || !started) return false;
            if (what == MediaPlayer.MEDIA_INFO_BUFFERING_START) emit("waiting");
            if (what == MediaPlayer.MEDIA_INFO_BUFFERING_END) emit("playing");
            return false;
        });
        mp.setOnSeekCompleteListener(p -> { if (player == p) emit("seeked"); });
        if (!uri.isEmpty()) {
            local(mp, uri);
        } else {
            source = new RouteDataSource(client, route);
            mp.setDataSource(source);
        }
        mp.prepareAsync();
    }

    private void applyRate() {
        // Setting nonzero PlaybackParams on a paused player starts it.
        if (started) player.setPlaybackParams(player.getPlaybackParams().setSpeed(rate));
    }

    void command(AttuneAudioClient client, JSObject data) {
        worker.post(() -> {
            if (destroyed) return;
            String token = data.optString("id");
            String action = data.optString("action");
            if (token.isEmpty()) return;
            try {
                if ("load".equals(action)) {
                    release();
                    id = token;
                    rate = (float) Math.max(0.25, Math.min(3, data.optDouble("rate", 1)));
                    load(client, data.optString("route", ""), data.optString("uri", ""));
                } else if (token.equals(id) && player != null) {
                    if ("stop".equals(action)) { release(); return; }
                    if (!prepared) return;
                    switch (action) {
                        case "play":
                            if (!started) {
                                player.start();
                                started = true;
                                if (rate != 1) applyRate();
                            }
                            emit("playing");
                            worker.removeCallbacks(tick);
                            worker.postDelayed(tick, 220);
                            break;
                        case "pause":
                            if (started) player.pause();
                            started = false;
                            worker.removeCallbacks(tick);
                            emit("timeupdate");
                            break;
                        case "seek":
                            int ms = Math.max(0, data.optInt("positionMs"));
                            if (Build.VERSION.SDK_INT >= 26) player.seekTo(ms, MediaPlayer.SEEK_CLOSEST);
                            else player.seekTo(ms);
                            break;
                        case "rate":
                            rate = (float) Math.max(0.25, Math.min(3, data.optDouble("rate", 1)));
                            applyRate();
                            break;
                    }
                }
            } catch (IOException | RuntimeException e) { fail(); }
        });
    }

    void destroy() {
        destroyed = true;
        worker.post(() -> { release(); thread.quitSafely(); });
    }
}
