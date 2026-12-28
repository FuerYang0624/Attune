package io.github.fueryang0624.attune;

import android.annotation.TargetApi;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.media.AudioRecordingConfiguration;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import java.util.List;

/** No microphone access. Observe only whether an audio input is active. */
final class AudioUseMonitor {
    interface Listener { void changed(boolean active); }
    private final Context context;
    private final BroadcastReceiver receiver;
    private Inputs inputs;
    private volatile boolean active;

    AudioUseMonitor(Context context, Listener listener, Runnable unplug) {
        this.context = context.getApplicationContext();
        receiver = new BroadcastReceiver() {
            @Override public void onReceive(Context ignored, Intent intent) {
                if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction())) unplug.run();
            }
        };
        IntentFilter filter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33)
            this.context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        else this.context.registerReceiver(receiver, filter);
        if (Build.VERSION.SDK_INT >= 24) {
            AudioManager audio = (AudioManager) this.context.getSystemService(Context.AUDIO_SERVICE);
            if (audio != null) {
                try {
                    inputs = new Inputs(audio, value -> {
                        if (active == value) return;
                        active = value;
                        listener.changed(value);
                    });
                    inputs.start();
                } catch (RuntimeException ignored) { /* Some vendors disable recording-state events. */ }
            }
        }
    }

    boolean active() { return active; }

    void close() {
        context.unregisterReceiver(receiver);
        if (Build.VERSION.SDK_INT >= 24 && inputs != null) inputs.close();
    }

    @TargetApi(24)
    private static final class Inputs extends AudioManager.AudioRecordingCallback {
        private final AudioManager audio;
        private final Listener listener;
        private boolean registered;

        Inputs(AudioManager audio, Listener listener) {
            this.audio = audio;
            this.listener = listener;
        }
        void start() {
            audio.registerAudioRecordingCallback(this, new Handler(Looper.getMainLooper()));
            registered = true;
            onRecordingConfigChanged(audio.getActiveRecordingConfigurations());
        }
        @Override public void onRecordingConfigChanged(List<AudioRecordingConfiguration> list) {
            if (!registered || list == null) return;
            for (AudioRecordingConfiguration config : list) {
                if (Build.VERSION.SDK_INT < 29 || !config.isClientSilenced()) {
                    listener.changed(true);
                    return;
                }
            }
            listener.changed(false);
        }
        void close() {
            if (registered) audio.unregisterAudioRecordingCallback(this);
            registered = false;
        }
    }
}
