package io.github.fueryang0624.attune;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.hardware.input.InputManager;
import android.os.Build;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowMetrics;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;

import com.getcapacitor.JSObject;

import java.util.Locale;

import static android.view.ViewGroup.LayoutParams.MATCH_PARENT;
import static android.view.ViewGroup.LayoutParams.WRAP_CONTENT;

/** Main-thread window owner. JS owns the lyric clock and persists display preferences.
 * The native side owns window placement and never needs the host Activity to move it. */
final class FloatingLyrics {
    interface Listener { void changed(JSObject state); }

    private static final int TYPE = Build.VERSION.SDK_INT >= 26
        ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
    private static final int FLAGS = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
    private static final String[] COLORS = {"#66D9E8","#FBBF24","#34D399","#FB7185","#A78BFA","#FFFFFF"};
    private static final String[] NAMES = {"冰蓝","鎏金","薄荷","樱粉","星紫","纯白"};
    private static final String[] FIELDS = {"字号","行距","副行","偏移"};
    // Main size in sp, gap in dp, second line size in %, offset in half-seconds.
    private static final int[] MIN = {14, 0, 65, -20}, MAX = {28, 42, 100, 20};
    private final int[] values = {19, 5, 82, 0};
    private final Context context;
    private final Listener listener;
    private final SharedPreferences prefs;
    private final WindowManager wm;
    private final WindowManager.LayoutParams barParams, handleParams;
    private final LinearLayout bar, lines;
    private final View grip, handle;
    private final ScrollView settings;
    private final TextView first, second, mode, number;
    private final TextView[] tabs = new TextView[FIELDS.length];
    private final TextView[] palette = new TextView[COLORS.length];
    private final SeekBar slider;
    private final Rect safe = new Rect();
    private final float density;
    private final int slop;
    private boolean visible, expanded, locked, dragging, attached, hasHandle;
    private boolean doubleLine = true;
    private int field;
    private float anchorX, anchorY, handleY;
    private String color = COLORS[0], recordingKey = "";
    private long revision;

    FloatingLyrics(Context app, Listener listener) {
        this.listener = listener;
        if (Build.VERSION.SDK_INT >= 30) {
            Display display = app.getSystemService(DisplayManager.class).getDisplay(Display.DEFAULT_DISPLAY);
            context = app.createDisplayContext(display).createWindowContext(TYPE, null);
        } else context = app;
        wm = context.getSystemService(WindowManager.class);
        density = context.getResources().getDisplayMetrics().density;
        slop = ViewConfiguration.get(context).getScaledTouchSlop();
        prefs = app.getSharedPreferences("attune_overlay_prefs", Context.MODE_PRIVATE);
        anchorX = prefs.getFloat("x_fraction", .5f);
        anchorY = prefs.getFloat("y_fraction", -1f);
        handleY = prefs.getFloat("unlock_fraction", -1f);
        barParams = params(WRAP_CONTENT, WRAP_CONTENT);
        handleParams = params(dp(40), dp(44));

        bar = new LinearLayout(context) {
            @Override protected void onConfigurationChanged(Configuration config) {
                super.onConfigurationChanged(config);
                post(() -> { if (visible) render(); });
            }
            @Override public boolean dispatchTouchEvent(MotionEvent event) {
                if (event.getActionMasked() == MotionEvent.ACTION_DOWN) removeCallbacks(collapse);
                boolean result = super.dispatchTouchEvent(event);
                if (event.getActionMasked() == MotionEvent.ACTION_UP ||
                    event.getActionMasked() == MotionEvent.ACTION_CANCEL) autoCollapse();
                return result;
            }
        };
        bar.setOrientation(LinearLayout.VERTICAL);
        bar.setGravity(Gravity.CENTER_HORIZONTAL);
        bar.setPadding(dp(6), dp(5), dp(6), dp(5));

        lines = new LinearLayout(context);
        lines.setOrientation(LinearLayout.VERTICAL);
        lines.setGravity(Gravity.CENTER);
        lines.setMinimumHeight(dp(40));
        lines.setPadding(dp(5), 0, dp(5), 0);
        grip = new View(context);
        grip.setBackground(pill(0x88FFFFFF, 2));
        lines.addView(grip, dp(28), dp(3));
        first = label("", 19);
        first.setTypeface(Typeface.DEFAULT_BOLD);
        second = label("", 16);
        for (TextView text : new TextView[]{first, second}) {
            text.setShadowLayer(dp(4), 0, dp(1), Color.BLACK);
            text.setEllipsize(TextUtils.TruncateAt.END);
            text.setMaxLines(1);
            lines.addView(text, MATCH_PARENT, WRAP_CONTENT);
        }
        lines.setOnClickListener(v -> { expanded = !expanded; render(); autoCollapse(); });
        lines.setOnTouchListener(drag(false));
        bar.addView(lines, MATCH_PARENT, WRAP_CONTENT);

        settings = new ScrollView(context);
        settings.setOverScrollMode(View.OVER_SCROLL_NEVER);
        LinearLayout panel = new LinearLayout(context);
        panel.setOrientation(LinearLayout.VERTICAL);
        settings.addView(panel, MATCH_PARENT, WRAP_CONTENT);
        bar.addView(settings, MATCH_PARENT, WRAP_CONTENT);

        LinearLayout selectors = row(panel);
        for (int i=0; i<FIELDS.length; i++) {
            final int id = i;
            tabs[i] = button(selectors, FIELDS[i], () -> { field = id; renderControls(); });
        }

        LinearLayout adjust = row(panel);
        stepButton(adjust, -1);
        slider = new SeekBar(context);
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int n, boolean user) {
                if (user) changeValue(n + MIN[field]);
            }
            public void onStartTrackingTouch(SeekBar s) {}
            public void onStopTrackingTouch(SeekBar s) { autoCollapse(); }
        });
        adjust.addView(slider, new LinearLayout.LayoutParams(0, dp(44), 1));
        number = label("", 13);
        number.setTypeface(Typeface.DEFAULT_BOLD);
        number.setContentDescription("点击恢复默认值");
        number.setOnClickListener(v -> changeValue(new int[]{19,5,82,0}[field]));
        adjust.addView(number, dp(58), dp(44));
        stepButton(adjust, 1);

        LinearLayout swatches = row(panel);
        for (int i=0; i<COLORS.length; i++) {
            final int id = i;
            TextView swatch = button(swatches, "", () -> { color = COLORS[id]; changed(); });
            swatch.setTextColor(Color.parseColor(COLORS[id]));
            swatch.setContentDescription(NAMES[id]);
            swatch.setTextSize(TypedValue.COMPLEX_UNIT_SP, 21);
            palette[i] = swatch;
        }
        LinearLayout actions = row(panel);
        mode = button(actions, "", () -> { doubleLine = !doubleLine; changed(); });
        button(actions, "锁定", () -> { locked = true; expanded = false; changed(); });
        button(actions, "收起", () -> { expanded = false; render(); });
        button(actions, "关闭", () -> { dismiss(); changed(); }).setContentDescription("关闭桌面歌词");

        // Only this small independent window accepts input while locked.
        handle = new View(context) {
            final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas) {
                canvas.translate(getWidth()/2f, getHeight()/2f);
                canvas.scale(density, density);
                ink.setStyle(Paint.Style.FILL);
                ink.setColor(isPressed() ? 0xF2384456 : 0xD9202733);
                canvas.drawCircle(0, 0, 16, ink);
                ink.setStyle(Paint.Style.STROKE);
                ink.setStrokeWidth(1.65f);
                ink.setColor(0xFFF3F6FF);
                canvas.drawRoundRect(-6, -1, 6, 8, 2, 2, ink);
                canvas.drawArc(-4, -8, 4, 0, 180, 180, false, ink);
                canvas.drawLine(-4, -4, -4, -1, ink);
                canvas.drawLine(4, -4, 4, -1, ink);
                canvas.drawLine(0, 2, 0, 5, ink);
            }
        };
        handle.setContentDescription("解锁桌面歌词，可拖动把手");
        handle.setOnClickListener(v -> { locked = false; expanded = true; changed(); autoCollapse(); });
        handle.setOnTouchListener(drag(true));
    }

    JSObject update(JSObject data) {
        long incoming = data.optLong("revision", revision);
        // In-flight lyric ticks must not undo a local edit or reopen a closed bar.
        if (incoming < revision && !visible) return snapshot().put("ok", true);
        if (incoming >= revision) {
            revision = incoming;
            if (!data.optBoolean("visible", false)) {
                dismiss();
                return snapshot().put("ok", true);
            }
            visible = true;
            locked = data.optBoolean("locked", false);
            if (locked) expanded = false;
            doubleLine = data.optBoolean("doubleLine", true);
            color = data.optString("color", COLORS[0]);
            if (!color.matches("#[a-fA-F0-9]{6}")) color = COLORS[0];
            values[0] = clamp(data.optInt("fontSize", 19), MIN[0], MAX[0]);
            values[1] = clamp(data.optInt("lineSpacing", 5), MIN[1], MAX[1]);
            values[2] = clamp((int)Math.round(data.optDouble("subScale", .82) * 100), MIN[2], MAX[2]);
        }
        if (visible) {
            String key = data.optString("recordingKey", "");
            if (incoming >= revision || !recordingKey.equals(key)) {
                recordingKey = key;
                values[3] = clamp((int)Math.round(data.optDouble("offsetSeconds", 0) * 2), MIN[3], MAX[3]);
            }
            String line = data.optString("line1", "");
            first.setText(line.isEmpty() ? "Attune · 知音" : line);
            second.setText(data.optString("line2", ""));
            render();
        }
        return snapshot().put("ok", visible);
    }

    private JSObject snapshot() {
        return new JSObject().put("visible", visible).put("locked", locked)
            .put("doubleLine", doubleLine).put("fontSize", values[0]).put("lineSpacing", values[1])
            .put("subScale", values[2] / 100.0).put("offsetSeconds", values[3] / 2.0)
            .put("recordingKey", recordingKey).put("color", color).put("revision", revision);
    }

    private void changed() {
        if (visible) render();
        listener.changed(snapshot().put("revision", ++revision));
    }

    private void changeValue(int value) {
        int next = clamp(value, MIN[field], MAX[field]);
        if (next == values[field]) return;
        values[field] = next;
        if (field == 1 || field == 2) doubleLine = true;
        changed();
    }

    private final Runnable collapse = () -> {
        if (expanded && visible) { expanded = false; render(); }
    };
    private void autoCollapse() {
        bar.removeCallbacks(collapse);
        if (expanded && visible) bar.postDelayed(collapse, 7500);
    }

    private void renderControls() {
        for (int i=0; i<tabs.length; i++) {
            tabs[i].setSelected(i == field);
            tabs[i].setBackground(i == field ? pill(0x303DA9E8, 11) : null);
            tabs[i].setTextColor(i == field ? 0xFF95E5FF : 0xFFBFC9D6);
        }
        for (int i=0; i<palette.length; i++) {
            boolean selected = COLORS[i].equalsIgnoreCase(color);
            palette[i].setSelected(selected);
            palette[i].setText(selected ? "◉" : "●");
        }
        slider.setMax(MAX[field] - MIN[field]);
        slider.setProgress(values[field] - MIN[field]);
        slider.setContentDescription(field == 3 ? "歌词提前为正，延后为负" : FIELDS[field]);
        String current = field == 3 ? String.format(Locale.ROOT, "%+.1fs", values[3] / 2.0)
            : values[field] + new String[]{"sp", "dp", "%"}[field];
        number.setText(current);
        number.setContentDescription(FIELDS[field] + current + "，点击恢复默认值");
        mode.setText(doubleLine ? "单行" : "双行");
    }

    private void render() {
        try {
            updateBounds();
            int width = Math.min(dp(520), Math.max(dp(272), Math.round(safe.width() * .9f)));
            barParams.width = Math.min(width, safe.width());
            grip.setVisibility(locked ? View.GONE : View.VISIBLE);
            lines.setContentDescription(first.getText() + "，拖动调整位置，点击" + (expanded ? "收起" : "设置"));
            first.setTextSize(TypedValue.COMPLEX_UNIT_SP, values[0]);
            first.setTextColor(Color.parseColor(color));
            second.setVisibility(doubleLine && second.length() > 0 ? View.VISIBLE : View.GONE);
            second.setTextSize(TypedValue.COMPLEX_UNIT_SP, Math.max(11f, values[0] * values[2] / 100f));
            second.setPadding(0, dp(values[1]), 0, 0);
            settings.setVisibility(expanded ? View.VISIBLE : View.GONE);
            if (expanded) renderControls();
            bar.setBackground(locked ? null : pill(expanded ? 0xF51B222E : 0x70202936, 18));
            int exact = View.MeasureSpec.EXACTLY;
            lines.measure(View.MeasureSpec.makeMeasureSpec(Math.max(1,barParams.width - dp(12)), exact),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
            int textHeight = lines.getMeasuredHeight() + dp(10);
            int room = Math.max(0, safe.height() - textHeight);
            int controlsHeight = expanded ? Math.min(dp(176), room) : 0;
            settings.getLayoutParams().height = controlsHeight;
            barParams.height = Math.min(safe.height(), textHeight + controlsHeight);
            barParams.flags = FLAGS | (locked ? WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE : 0);
            // Android 12+ ignores pass-through on an opaque overlay even if the
            // View background is transparent. Set opacity on the window itself.
            barParams.alpha = locked ? passThroughAlpha() : 1f;
            if (anchorY < 0) {
                int oldY = prefs.getInt("overlay_y", dp(76));
                anchorY = Math.max(0, Math.min(1, (oldY - safe.top) / (float)Math.max(1, safe.height() - textHeight)));
            }
            if (!dragging || locked) {
                barParams.x = safe.left + Math.round(anchorX * (safe.width() - barParams.width));
                barParams.y = Math.min(safe.bottom - barParams.height,
                    safe.top + Math.round(anchorY * Math.max(0, safe.height() - textHeight)));
            }
            if (attached) wm.updateViewLayout(bar, barParams);
            else { wm.addView(bar, barParams); attached = true; }
            if (locked) {
                handleParams.x = safe.right - handleParams.width;
                int preferred = barParams.y + barParams.height + dp(4);
                if (preferred + handleParams.height > safe.bottom) preferred = barParams.y - handleParams.height;
                if (!dragging) {
                    handleParams.y = handleY < 0 ? clamp(preferred, safe.top, safe.bottom - handleParams.height)
                        : safe.top + Math.round(handleY * (safe.height() - handleParams.height));
                }
                if (hasHandle) wm.updateViewLayout(handle, handleParams);
                else { wm.addView(handle, handleParams); hasHandle = true; }
            } else detachHandle();
        } catch (RuntimeException failure) {
            // Avoid leaving an inaccessible window if the OS revokes permission.
            dismiss();
        }
    }

    private float passThroughAlpha() {
        if (Build.VERSION.SDK_INT < 31) return 1f;
        InputManager manager = context.getSystemService(InputManager.class);
        return manager == null ? .78f : Math.min(.78f, manager.getMaximumObscuringOpacityForTouch());
    }

    private void updateBounds() {
        int pad = dp(5);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowMetrics metrics = wm.getCurrentWindowMetrics();
            Rect b = metrics.getBounds();
            android.graphics.Insets i = metrics.getWindowInsets().getInsetsIgnoringVisibility(
                WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            safe.set(i.left+pad, i.top+pad, b.width()-i.right-pad, b.height()-i.bottom-pad);
        } else {
            DisplayMetrics m = new DisplayMetrics();
            wm.getDefaultDisplay().getMetrics(m);
            safe.set(pad, dp(26), m.widthPixels-pad, m.heightPixels-pad);
        }
    }

    private View.OnTouchListener drag(boolean isHandle) {
        return new View.OnTouchListener() {
            float downX, downY;
            int x, y;
            final WindowManager.LayoutParams params = isHandle ? handleParams : barParams;

            @Override public boolean onTouch(View v, MotionEvent event) {
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downX = event.getRawX(); downY = event.getRawY();
                        x = params.x; y = params.y; dragging = false;
                        v.setPressed(true);
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - downX, dy = event.getRawY() - downY;
                        if (!dragging && Math.hypot(dx,dy) <= slop) return true;
                        dragging = true;
                        if (!isHandle) params.x = clamp(x + Math.round(dx), safe.left, safe.right - params.width);
                        params.y = clamp(y + Math.round(dy), safe.top, safe.bottom - params.height);
                        try { wm.updateViewLayout(isHandle ? handle : bar, params); }
                        catch (RuntimeException failure) { dismiss(); }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        v.setPressed(false);
                        if (dragging) {
                            // Anchor the lyric text, independently of the open controls.
                            int height = params.height - (!isHandle && expanded ? settings.getLayoutParams().height : 0);
                            float fraction = (params.y - safe.top) / (float)Math.max(1, safe.height() - height);
                            if (isHandle) {
                                handleY = fraction;
                                prefs.edit().putFloat("unlock_fraction", handleY).apply();
                            } else {
                                anchorX = (params.x - safe.left) / (float)Math.max(1, safe.width() - params.width);
                                anchorY = fraction;
                                prefs.edit().putFloat("x_fraction", anchorX).putFloat("y_fraction", anchorY).apply();
                            }
                        } else if (event.getActionMasked() == MotionEvent.ACTION_UP) v.performClick();
                        dragging = false;
                        return true;
                    default: return true;
                }
            }
        };
    }

    void dismiss() {
        visible = false;
        dragging = false;
        expanded = false;
        bar.removeCallbacks(collapse);
        detachHandle();
        if (attached) {
            try { wm.removeViewImmediate(bar); } catch (RuntimeException ignored) {}
            attached = false;
        }
    }
    private void detachHandle() {
        if (!hasHandle) return;
        try { wm.removeViewImmediate(handle); } catch (RuntimeException ignored) {}
        hasHandle = false;
    }

    private WindowManager.LayoutParams params(int width, int height) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(width, height, TYPE, FLAGS, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        if (Build.VERSION.SDK_INT >= 30) p.setFitInsetsTypes(0);
        return p;
    }
    private LinearLayout row(LinearLayout parent) {
        LinearLayout row = new LinearLayout(context);
        row.setGravity(Gravity.CENTER_VERTICAL);
        parent.addView(row, MATCH_PARENT, dp(44));
        return row;
    }
    private TextView label(String text, int sp) {
        TextView label = new TextView(context);
        label.setText(text);
        label.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        label.setTextColor(Color.WHITE);
        label.setGravity(Gravity.CENTER);
        return label;
    }
    private TextView button(LinearLayout row, String text, Runnable onClick) {
        TextView b = label(text, 14);
        b.setOnClickListener(v -> { onClick.run(); autoCollapse(); });
        row.addView(b, new LinearLayout.LayoutParams(0, MATCH_PARENT, 1));
        return b;
    }
    private void stepButton(LinearLayout row, int delta) {
        TextView b = label(delta > 0 ? "＋" : "−", 20);
        b.setContentDescription(delta > 0 ? "增加" : "减少");
        b.setOnClickListener(v -> { changeValue(values[field] + delta); autoCollapse(); });
        row.addView(b, dp(44), dp(44));
    }
    private GradientDrawable pill(int color, int radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radius));
        return drawable;
    }
    private int dp(int value) { return Math.round(value * density); }
    private static int clamp(int n, int min, int max) { return Math.max(min, Math.min(max, n)); }
}
