package app.camerashooter;

import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;

/** A game controller: what is pressed right now, in the order browsers use for every make. */
final class Pad {
    private static final int[] KEYS = {
        KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BUTTON_X, KeyEvent.KEYCODE_BUTTON_Y,
        KeyEvent.KEYCODE_BUTTON_L1, KeyEvent.KEYCODE_BUTTON_R1, KeyEvent.KEYCODE_BUTTON_L2, KeyEvent.KEYCODE_BUTTON_R2,
        KeyEvent.KEYCODE_BUTTON_SELECT, KeyEvent.KEYCODE_BUTTON_START, KeyEvent.KEYCODE_BUTTON_THUMBL, KeyEvent.KEYCODE_BUTTON_THUMBR,
        KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT };
    private final boolean[] keys = new boolean[16], pulled = new boolean[16];
    private final float[] axes = new float[4];
    int device = -1;
    private String name = "";

    /** True if this was a button of a controller. */
    boolean key(KeyEvent e) {
        if (!from(e.getSource(), InputDevice.SOURCE_GAMEPAD) && !from(e.getSource(), InputDevice.SOURCE_JOYSTICK)) return false;
        for (int i = 0; i < KEYS.length; i++) {
            if (KEYS[i] != e.getKeyCode()) continue;
            keys[i] = e.getAction() == KeyEvent.ACTION_DOWN;
            meet(e.getDevice());
            return true;
        }
        return false;
    }

    /** True if this was a stick, a trigger or the arrows of a controller. */
    boolean move(MotionEvent e) {
        if (!from(e.getSource(), InputDevice.SOURCE_JOYSTICK) || e.getActionMasked() != MotionEvent.ACTION_MOVE) return false;
        InputDevice d = e.getDevice();
        axes[0] = e.getAxisValue(MotionEvent.AXIS_X);
        axes[1] = e.getAxisValue(MotionEvent.AXIS_Y);
        /* Most makes report the right stick as Z and RZ, a few as RX and RY. */
        boolean z = d == null || d.getMotionRange(MotionEvent.AXIS_RZ) != null;
        axes[2] = e.getAxisValue(z ? MotionEvent.AXIS_Z : MotionEvent.AXIS_RX);
        axes[3] = e.getAxisValue(z ? MotionEvent.AXIS_RZ : MotionEvent.AXIS_RY);
        pulled[6] = Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER), e.getAxisValue(MotionEvent.AXIS_BRAKE)) > 0.35f;
        pulled[7] = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS)) > 0.35f;
        float x = e.getAxisValue(MotionEvent.AXIS_HAT_X), y = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        pulled[12] = y < -0.5f;
        pulled[13] = y > 0.5f;
        pulled[14] = x < -0.5f;
        pulled[15] = x > 0.5f;
        meet(d);
        return true;
    }

    private void meet(InputDevice d) {
        if (d == null || d.getId() == device) return;
        device = d.getId();
        /* Only plain letters go into the page. The maker's number is there to tell a PlayStation controller. */
        name = d.getName().replaceAll("[^A-Za-z0-9 ]", " ") + " " + String.format("%04x", d.getVendorId());
    }

    void clear() {
        java.util.Arrays.fill(keys, false);
        java.util.Arrays.fill(pulled, false);
        java.util.Arrays.fill(axes, 0);
    }

    /** What the page reads: window.CSPad. */
    String script() {
        StringBuilder s = new StringBuilder("window.CSPad={id:'").append(name).append("',axes:[");
        for (int i = 0; i < 4; i++) s.append(i > 0 ? "," : "").append(Math.round(axes[i] * 1000) / 1000.0);
        s.append("],buttons:[");
        for (int i = 0; i < 16; i++) s.append(i > 0 ? "," : "").append(keys[i] || pulled[i] ? 1 : 0);
        return s.append("]}").toString();
    }

    private static boolean from(int source, int kind) { return (source & kind) == kind; }
}
