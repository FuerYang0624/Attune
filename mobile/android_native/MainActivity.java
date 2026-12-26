package io.github.fueryang0624.attune;

import android.os.Bundle;
import android.os.Build;
import android.graphics.Color;
import android.view.MotionEvent;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private Insets lastBars;
    FloatingLyrics lyricsOverlay;

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        if (lyricsOverlay != null && event.getActionMasked() == MotionEvent.ACTION_DOWN) {
            lyricsOverlay.onHostTouch(event.getRawX(), event.getRawY());
        }
        return super.dispatchTouchEvent(event);
    }

    // Draw the cover tint under both system bars. Only the controls are inset.
    @SuppressWarnings("deprecation")
    private void configureBars() {
        Window window = getWindow();
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams attrs = window.getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(attrs);
        }
        WebView web = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(web, (v, insets) -> {
            publishInsets(insets, false);
            return insets;
        });
        ViewCompat.requestApplyInsets(web);
    }

    private void publishInsets(WindowInsetsCompat insets, boolean force) {
        if (insets == null) return;
        Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
        if (!force && bars.equals(lastBars)) return;
        lastBars = bars;
        WebView web = getBridge().getWebView();
        float density = web.getResources().getDisplayMetrics().density;
        web.evaluateJavascript("if(document.documentElement){const s=document.documentElement.style;"
                + "s.setProperty('--native-top','" + Math.ceil(bars.top/density) + "px');"
                + "s.setProperty('--native-bottom','" + Math.ceil(bars.bottom/density) + "px');"
                + "s.setProperty('--native-side','" + Math.ceil(Math.max(bars.left,bars.right)/density) + "px');}", null);
    }

    void updateBarAppearance(boolean lightTheme) {
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(lightTheme);
        controller.setAppearanceLightNavigationBars(lightTheme);
        // The first insets dispatch can precede the document on cold start.
        publishInsets(ViewCompat.getRootWindowInsets(getBridge().getWebView()), true);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AttuneNativePlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null) {
            getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
            getBridge().setWebViewClient(new AttuneAudioClient(getBridge()));
            configureBars();
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "window.__attuneHandleBack ? window.__attuneHandleBack() : false",
                        val -> {
                            if (!"true".equals(val)) {
                                moveTaskToBack(true);
                            }
                        }
                    );
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }
}
