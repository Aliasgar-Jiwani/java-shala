package in.javashala.lab;

import java.awt.Window;
import java.io.ByteArrayOutputStream;
import java.util.Map;

/** Finds out about program windows without starting AWT for console programs. */
final class Windows {
    private static final byte[] AWT = "java/awt/".getBytes();
    private static final byte[] SWING = "javax/swing/".getBytes();
    private static final byte[] APPLET = "java/applet/".getBytes();
    private static boolean inUse;

    static boolean used(MemoryCompiler compiler) {
        for (Map.Entry<String, ByteArrayOutputStream> c : compiler.classes.entrySet()) {
            if (c.getKey().startsWith("CheckRunner")) continue;
            byte[] b = c.getValue().toByteArray();
            if (contains(b, AWT) || contains(b, SWING) || contains(b, APPLET)) return inUse = true;
        }
        return inUse = false;
    }

    static boolean anyShowing() {
        if (!inUse) return false;
        for (Window w : Window.getWindows()) if (w.isShowing()) return true;
        return false;
    }

    static void closeAll() {
        if (!inUse) return;
        for (Window w : Window.getWindows()) {
            // Applets get their stop() and destroy() calls, as when a browser closes the page.
            for (java.awt.event.WindowListener l : w.getWindowListeners()) {
                if (l.getClass().getName().startsWith("in.javashala.lab.")) l.windowClosing(new java.awt.event.WindowEvent(w, java.awt.event.WindowEvent.WINDOW_CLOSING));
            }
            w.dispose();
        }
    }

    private static boolean contains(byte[] all, byte[] part) {
        outer:
        for (int i = 0; i <= all.length - part.length; i++) {
            for (int j = 0; j < part.length; j++) if (all[i + j] != part[j]) continue outer;
            return true;
        }
        return false;
    }
}
