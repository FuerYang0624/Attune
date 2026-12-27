package io.github.fueryang0624.attune;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import java.lang.ref.WeakReference;

/** One media session reflects the WebView's actual player and clock. */
public class AttuneBackgroundService extends Service {
    private static final String CHANNEL_ID = "attune_media_playback";
    private static final int NOTIF_ID = 1024;
    private static final long ACTIONS = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
        | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_PREVIOUS
        | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_STOP;
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT
        | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

    // This service and the Capacitor bridge live in the same process. Never
    // hold an Activity past its lifetime or launch a second player for a key.
    interface Controller { void onMediaCommand(String action, long positionMs); }
    private static WeakReference<Controller> controller = new WeakReference<>(null);
    static void attach(Controller bridge) { controller = new WeakReference<>(bridge); }
    static boolean detach(Controller bridge) {
        if (controller.get() != bridge) return false;
        controller.clear();
        return true;
    }

    private MediaSession session;
    private PendingIntent openPlayer;
    private PowerManager.WakeLock wakeLock;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable releaseIdle = this::stopSelf;
    private String sessionId;
    private Bitmap artwork;

    private void control(String action, long positionMs) {
        Controller bridge = controller.get();
        if (bridge != null) bridge.onMediaCommand(action, positionMs);
        else stopSelf();
    }

    @Override
    public void onCreate() {
        super.onCreate();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID, "音乐播放", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("在锁屏和系统媒体面板中控制播放");
            channel.setShowBadge(false);
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Attune::BackgroundPlayback");
            wakeLock.setReferenceCounted(false);
        }

        Intent open = new Intent(this, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openPlayer = PendingIntent.getActivity(this, 0, open, FLAGS);
        session = new MediaSession(this, "Attune");
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setSessionActivity(openPlayer);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { control("play", 0); }
            @Override public void onPause() { control("pause", 0); }
            @Override public void onSkipToPrevious() { control("previous", 0); }
            @Override public void onSkipToNext() { control("next", 0); }
            @Override public void onSeekTo(long ms) { control("seek", ms); }
            @Override public void onStop() { control("stop", 0); stopSelf(); }
        }, main);
    }

    private PendingIntent button(String name) {
        return PendingIntent.getService(this, 0,
            new Intent(this, AttuneBackgroundService.class).setAction(name), FLAGS);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || controller.get() == null) {
            stopSelf(startId);
            return START_NOT_STICKY;
        }
        String command = intent.getAction();
        if (command != null) {
            if (!session.isActive()) stopSelf(startId);
            else control(command, 0);
            return START_NOT_STICKY;
        }

        String title = intent.getStringExtra("title");
        String artist = intent.getStringExtra("artist");
        String id = intent.getStringExtra("sessionId");
        if (id == null || !id.equals(sessionId)) artwork = null;
        sessionId = id;
        if (intent.hasExtra("artwork")) artwork = intent.getParcelableExtra("artwork");
        boolean playing = intent.getBooleanExtra("playing", false);
        boolean buffering = playing && intent.getBooleanExtra("buffering", false);
        long duration = intent.getLongExtra("durationMs", 0);
        long position = Math.max(0, intent.getLongExtra("positionMs", 0));
        float speed = playing && !buffering ? intent.getFloatExtra("rate", 1f) : 0f;
        int state = !playing ? PlaybackState.STATE_PAUSED :
            buffering ? PlaybackState.STATE_BUFFERING : PlaybackState.STATE_PLAYING;
        MediaMetadata.Builder meta = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, intent.getStringExtra("album"));
        if (duration > 0) meta.putLong(MediaMetadata.METADATA_KEY_DURATION, duration);
        if (artwork != null) meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, artwork);
        session.setMetadata(meta.build());
        session.setPlaybackState(new PlaybackState.Builder()
            .setActions(duration > 0 ? ACTIONS | PlaybackState.ACTION_SEEK_TO : ACTIONS)
            .setState(state, duration > 0 ? Math.min(position, duration) : position, speed)
            .build());
        session.setActive(true);

        // SystemUI 13+ uses PlaybackState. Earlier releases use these same
        // controls via explicit, immutable pending intents on the notification.
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        Notification notif = builder.setContentTitle(title).setContentText(artist)
            .setSmallIcon(R.drawable.ic_attune_status)
            .setLargeIcon(artwork)
            .setContentIntent(openPlayer)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true).setShowWhen(false).setOngoing(playing)
            .addAction(android.R.drawable.ic_media_previous, "上一首", button("previous"))
            .addAction(playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "暂停" : "播放", button(playing ? "pause" : "play"))
            .addAction(android.R.drawable.ic_media_next, "下一首", button("next"))
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2))
            .build();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIF_ID, notif);
            }
        } catch (RuntimeException error) {
            android.util.Log.w("Attune", "Cannot display media controls", error);
            stopSelf(startId);
            return START_NOT_STICKY;
        }

        main.removeCallbacks(releaseIdle);
        if (!playing) main.postDelayed(releaseIdle, 10 * 60_000L);
        if (wakeLock != null) {
            if (playing) wakeLock.acquire(2 * 60 * 60_000L);
            else if (wakeLock.isHeld()) wakeLock.release();
        }
        // The audio element belongs to the Activity. Never resurrect a
        // notification claiming playback after the process has died.
        return START_NOT_STICKY;
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onDestroy() {
        main.removeCallbacksAndMessages(null);
        session.setActive(false);
        session.release();
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        stopForeground(true);
        super.onDestroy();
    }
}
