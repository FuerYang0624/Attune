package io.github.fueryang0624.attune;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.StatusBarNotification;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.function.BooleanSupplier;

/** Drives the production service through the notification token, offline on a disposable AVD. */
public final class MediaProbe extends Instrumentation implements AttuneBackgroundService.Controller {
    private final LinkedBlockingQueue<String> commands = new LinkedBlockingQueue<>();
    private Activity activity;
    private AudioTrack audio;
    private NotificationManager notifications;

    @Override public void onCreate(Bundle args) { super.onCreate(args); start(); }

    @Override public void onMediaCommand(String action, long ms) {
        commands.offer(action + ":" + ms);
    }

    private void expect(String cmd) throws Exception {
        String actual = commands.poll(5, TimeUnit.SECONDS);
        if (!cmd.equals(actual)) throw new AssertionError("Expected " + cmd + ", got " + actual);
    }

    private static void waitFor(String what, BooleanSupplier condition) throws Exception {
        for (int i = 0; i < 100; ++i) {
            if (condition.getAsBoolean()) return;
            Thread.sleep(100);
        }
        throw new AssertionError("Timed out waiting for " + what);
    }

    private Notification current() {
        for (StatusBarNotification entry : notifications.getActiveNotifications()) {
            if ("attune_media_playback".equals(entry.getNotification().getChannelId())) return entry.getNotification();
        }
        return null;
    }

    private void publish(String title, boolean playing) {
        if (playing) audio.play(); else audio.pause();
        activity.startForegroundService(new Intent(activity, AttuneBackgroundService.class)
            .putExtra("sessionId", title).putExtra("title", title).putExtra("artist", "Offline probe")
            .putExtra("durationMs", 8000L).putExtra("playing", playing));
    }

    private void exercise() throws Exception {
        Context context = getTargetContext();
        activity = startActivitySync(new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        waitForIdleSync();
        notifications = activity.getSystemService(NotificationManager.class);
        // No media files, web requests or runtime notification permission grants.
        byte[] pcm = new byte[8000 * 2 * 8];
        audio = new AudioTrack.Builder()
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build())
            .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).setSampleRate(8000).build())
            .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.length).build();
        if (audio.write(pcm, 0, pcm.length) != pcm.length || audio.setLoopPoints(0, pcm.length / 2, -1) != AudioTrack.SUCCESS)
            throw new AssertionError("Could not start loopback fixture");
        runOnMainSync(() -> AttuneBackgroundService.attach(this));
        publish("One", true);
        waitFor("media notification", () -> current() != null);
        Notification notification = current();
        if (!Notification.MediaStyle.class.getName().equals(notification.extras.getString(Notification.EXTRA_TEMPLATE))
                || notification.actions == null || notification.actions.length != 3)
            throw new AssertionError("Missing MediaStyle or transport actions");
        MediaSession.Token token = notification.extras.getParcelable(Notification.EXTRA_MEDIA_SESSION);
        MediaController session = new MediaController(activity, token);
        CountDownLatch destroyed = new CountDownLatch(1);
        session.registerCallback(new MediaController.Callback() {
            @Override public void onSessionDestroyed() { destroyed.countDown(); }
        }, new Handler(Looper.getMainLooper()));
        MediaMetadata data = session.getMetadata();
        if (!session.getPackageName().equals(activity.getPackageName()) ||
                (session.getPlaybackState().getActions() & PlaybackState.ACTION_SEEK_TO) == 0 ||
                session.getPlaybackState().getState() != PlaybackState.STATE_PLAYING ||
                data.getLong(MediaMetadata.METADATA_KEY_DURATION) != 8000L ||
                !"One".equals(data.getString(MediaMetadata.METADATA_KEY_TITLE)) ||
                !"Offline probe".equals(data.getString(MediaMetadata.METADATA_KEY_ARTIST)))
            throw new AssertionError("Wrong session owner, metadata or state");
        MediaController.TransportControls keys = session.getTransportControls();
        keys.pause(); expect("pause:0");
        publish("One", false);
        waitFor("paused state", () -> session.getPlaybackState().getState() == PlaybackState.STATE_PAUSED);
        keys.seekTo(1500); expect("seek:1500");
        keys.play(); expect("play:0");
        publish("One", true);
        waitFor("resumed state", () -> session.getPlaybackState().getState() == PlaybackState.STATE_PLAYING);
        keys.skipToNext(); expect("next:0");
        publish("Two", true);
        waitFor("new title", () -> "Two".equals(session.getMetadata().getString(MediaMetadata.METADATA_KEY_TITLE)));
        keys.skipToPrevious(); expect("previous:0");
        keys.stop(); expect("stop:0");
        if (!destroyed.await(5, TimeUnit.SECONDS)) throw new AssertionError("Session was not released");
        waitFor("notification removal", () -> current() == null);
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        int code = Activity.RESULT_CANCELED;
        try {
            exercise();
            result.putString("media", "PASS");
            code = Activity.RESULT_OK;
        } catch (Throwable failure) {
            result.putString("media", android.util.Log.getStackTraceString(failure));
        } finally {
            if (audio != null) audio.release();
            runOnMainSync(() -> {
                AttuneBackgroundService.detach(this);
                if (activity != null) activity.finish();
            });
            finish(code, result);
        }
    }
}
