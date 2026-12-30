import in.javashala.lab.LabRunner;
import java.awt.AWTEvent;
import java.awt.Component;
import java.awt.GraphicsEnvironment;
import java.awt.KeyboardFocusManager;
import java.awt.Rectangle;
import java.awt.Robot;
import java.awt.Toolkit;
import java.awt.Window;
import java.awt.event.InputEvent;
import java.awt.event.KeyEvent;
import java.awt.image.BufferedImage;
import java.awt.image.DataBufferInt;
import java.io.*;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.Permission;
import java.util.*;
import javax.imageio.ImageIO;

/**
 * Runs one job of JavaShala on our own Java server (server/server.cjs starts it, once for each student). It starts
 * LabRunner as the browser does. While the program has a window, it sends pictures of the screen, and it passes the
 * student's clicks and keys on. Input: one line for each message, a word and then Base64 values.
 * Output: the messages of LabRunner, and "[[JS nonce screen {...}]]".
 */
public class Live {
    static String nonce;
    static File dir, stop;
    static volatile boolean finished;
    static volatile long touched, moved;       // when the student last clicked or typed, and moved the mouse
    static final PrintStream OUT = System.out;

    public static void main(String[] none) throws Exception {
        final BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "US-ASCII"));
        String[] job = in.readLine().split(" ");
        nonce = text(job[1]);
        dir = new File("job").getAbsoluteFile();
        dir.mkdir();
        stop = new File(dir, "stop-" + nonce);
        save("input", text(job[3]));
        final List<String> args = new ArrayList<String>(Arrays.asList(nonce, text(job[2]), dir + "/input"));
        for (int i = 4; i + 1 < job.length; i += 2) {
            String name = new File(text(job[i])).getName();
            save(name, text(job[i + 1]));
            args.add(dir + "/" + name);
        }
        System.setProperty("javashala.control", dir.getPath());

        Thread commands = new Thread("javashala-commands") {
            @Override public void run() {
                int requests = 0;
                try {
                    for (String line; (line = in.readLine()) != null; ) {
                        String[] part = line.split(" ");
                        if (part[0].equals("stop")) stop.createNewFile();
                        else if (part[0].equals("request")) save("request-" + nonce + "-" + ++requests, text(part[1]));
                        else Screen.command(part);
                    }
                } catch (Throwable broken) { broken.printStackTrace(); }
                // The student has left.
                Runtime.getRuntime().halt(0);
            }
        };
        commands.setDaemon(true);
        commands.start();
        if (!GraphicsEnvironment.isHeadless()) {
            // A blinking cursor would change the picture twice a second, for as long as the window is open.
            for (int i = 5; i < job.length; i += 2) {
                if (!text(job[i]).contains("javax.swing")) continue;
                for (String part : new String[] {"TextField", "FormattedTextField", "PasswordField", "TextArea", "TextPane", "EditorPane"}) {
                    javax.swing.UIManager.put(part + ".caretBlinkRate", 0);
                }
                break;
            }
            new Screen().start();
        }
        System.setSecurityManager(new Rules(new File(".").getCanonicalPath()));
        LabRunner.main(args.toArray(new String[0]));
        finished = true;
        OUT.flush();
        Runtime.getRuntime().halt(0);
    }

    static String text(String base64) {
        return base64.equals("-") ? "" : new String(Base64.getDecoder().decode(base64), StandardCharsets.UTF_8);
    }
    static void save(String name, String text) throws IOException { Files.write(new File(dir, name).toPath(), text.getBytes(StandardCharsets.UTF_8)); }

    /**
     * Sends a picture when the screen has changed. It looks often after a click, less often while the program itself
     * moves something, and once a second while nothing happens: looking costs processor time.
     */
    static final class Screen extends Thread {
        static Robot robot;
        static Rectangle area = new Rectangle();
        static final Map<Integer, Integer> BUTTONS = new HashMap<Integer, Integer>();
        private int[] last = {};
        private String lastPlace = "";
        private long changed;

        Screen() { super("javashala-screen"); setDaemon(true); }

        @Override public void run() {
            try {
                while (!finished) {
                    long now = System.currentTimeMillis();
                    Thread.sleep(now - touched < 400 ? 50 : now - moved < 500 || now - changed < 2000 || robot == null ? 160 : 1000);
                    look();
                }
            } catch (InterruptedException end) { /* the run is over */
            } catch (Throwable problem) { problem.printStackTrace(); }
        }

        private void look() throws Exception {
            // Window.getWindows() does not start AWT, so a console program stays small.
            Rectangle all = null;
            String title = "";
            for (Window w : Window.getWindows()) {
                if (!w.isShowing()) continue;
                all = all == null ? w.getBounds() : all.union(w.getBounds());
                if (w instanceof java.awt.Frame) title = ((java.awt.Frame) w).getTitle();
            }
            if (all == null) { if (last.length > 0) { last = new int[0]; } return; }
            if (robot == null) { robot = new Robot(); touched = System.currentTimeMillis(); }
            all = all.intersection(new Rectangle(Toolkit.getDefaultToolkit().getScreenSize()));
            if (all.isEmpty()) return;
            area = all;
            BufferedImage image = robot.createScreenCapture(all);
            BufferedImage plain = new BufferedImage(all.width, all.height, BufferedImage.TYPE_INT_RGB);
            plain.getGraphics().drawImage(image, 0, 0, null);
            // The virtual screen has no window manager, so a dialog would have no edge.
            java.awt.Graphics g = plain.getGraphics();
            g.setColor(new java.awt.Color(0x24, 0x38, 0x4F));
            for (Window w : Window.getWindows()) {
                if (w.isShowing() && w instanceof java.awt.Dialog) g.drawRect(w.getX() - all.x, w.getY() - all.y, w.getWidth() - 1, w.getHeight() - 1);
            }
            int[] now = ((DataBufferInt) plain.getRaster().getDataBuffer()).getData();
            String place = all.width + "x" + all.height;
            if (place.equals(lastPlace) && Arrays.equals(now, last)) return;
            last = now.clone();
            changed = System.currentTimeMillis();
            lastPlace = place;
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            ImageIO.setUseCache(false);
            ImageIO.write(plain, "png", png);
            String message = "[[JS " + nonce + " screen {\"w\":\"" + all.width + "\",\"h\":\"" + all.height + "\",\"title\":\""
                    + Base64.getEncoder().encodeToString(title.getBytes("UTF-8")) + "\",\"png\":\"" + Base64.getEncoder().encodeToString(png.toByteArray()) + "\"}]]";
            synchronized (OUT) { OUT.println(message); OUT.flush(); }
        }

        static void command(String[] c) throws Exception {
            if (robot == null) return;
            if (c[0].equals("move")) moved = System.currentTimeMillis(); else touched = System.currentTimeMillis();
            if (c[0].equals("move") || c[0].equals("down") || c[0].equals("up")) {
                robot.mouseMove(area.x + Integer.parseInt(c[1]), area.y + Integer.parseInt(c[2]));
                if (c[0].equals("move")) return;
                int mask = "2".equals(c[3]) ? InputEvent.BUTTON3_DOWN_MASK : InputEvent.BUTTON1_DOWN_MASK;
                if (c[0].equals("down")) robot.mousePress(mask); else robot.mouseRelease(mask);
            } else if (c[0].equals("close")) {
                Window front = null;                        // a dialog, if there is one, else the newest window
                for (Window w : Window.getWindows()) {
                    if (w.isShowing() && (w instanceof java.awt.Dialog || w instanceof java.awt.Frame && !(front instanceof java.awt.Dialog))) front = w;
                }
                if (front != null) Toolkit.getDefaultToolkit().getSystemEventQueue().postEvent(new java.awt.event.WindowEvent(front, java.awt.event.WindowEvent.WINDOW_CLOSING));
            } else if (c[0].equals("wheel")) {
                robot.mouseWheel(Integer.parseInt(c[1]));
            } else if (c[0].equals("key")) {                // key code, modifiers: for Enter, arrows, Ctrl+C and so on
                key(KeyEvent.KEY_PRESSED, Integer.parseInt(c[2]), Integer.parseInt(c[1]), KeyEvent.CHAR_UNDEFINED);
                key(KeyEvent.KEY_RELEASED, Integer.parseInt(c[2]), Integer.parseInt(c[1]), KeyEvent.CHAR_UNDEFINED);
            } else if (c[0].equals("type")) {               // text in any script
                for (char letter : text(c[1]).toCharArray()) {
                    int code = KeyEvent.getExtendedKeyCodeForChar(letter);
                    key(KeyEvent.KEY_PRESSED, 0, code, letter);
                    key(KeyEvent.KEY_TYPED, 0, KeyEvent.VK_UNDEFINED, letter);
                    key(KeyEvent.KEY_RELEASED, 0, code, letter);
                }
            }
        }

        /** Keys go to the part that has the focus. A robot could only press the keys of one keyboard layout. */
        private static void key(int id, int modifiers, int code, char letter) {
            Component target = KeyboardFocusManager.getCurrentKeyboardFocusManager().getFocusOwner();
            if (target == null) return;
            char c = letter;
            if (code == KeyEvent.VK_ENTER) c = '\n'; else if (code == KeyEvent.VK_BACK_SPACE) c = '\b'; else if (code == KeyEvent.VK_DELETE) c = 127; else if (code == KeyEvent.VK_TAB) c = '\t';
            AWTEvent e = new KeyEvent(target, id, System.currentTimeMillis(), modifiers, id == KeyEvent.KEY_TYPED ? KeyEvent.VK_UNDEFINED : code, c);
            Toolkit.getDefaultToolkit().getSystemEventQueue().postEvent(e);
            // Swing deletes and confirms on the "typed" event, as after a real key.
            if (id == KeyEvent.KEY_PRESSED && letter == KeyEvent.CHAR_UNDEFINED && c != KeyEvent.CHAR_UNDEFINED && c != '\t') {
                Toolkit.getDefaultToolkit().getSystemEventQueue().postEvent(new KeyEvent(target, KeyEvent.KEY_TYPED, System.currentTimeMillis(), modifiers, KeyEvent.VK_UNDEFINED, c));
            }
        }
    }

    /**
     * What a student's program may not do here: reach the internet, start other programs, write outside its own folder.
     * The container has no secrets, and server.cjs ends every run after a few minutes.
     */
    static final class Rules extends SecurityManager {
        private final String home;
        Rules(String home) { this.home = home + File.separator; }

        private static SecurityException no(String what) { return new SecurityException("The JavaShala server does not allow this: " + what); }
        private static boolean here(String host) { return host == null || host.equals("localhost") || host.equals("127.0.0.1") || host.equals("::1") || host.equals("0:0:0:0:0:0:0:1"); }

        @Override public void checkPermission(Permission p) {
            if (p instanceof RuntimePermission && p.getName().equals("setSecurityManager")) throw no("another security manager");
        }
        @Override public void checkPermission(Permission p, Object context) { checkPermission(p); }
        @Override public void checkExec(String command) { throw no("starting another program"); }
        @Override public void checkLink(String library) { if (library.startsWith(home) || library.startsWith("/tmp")) throw no("own machine code"); }
        @Override public void checkConnect(String host, int port) { if (!here(host)) throw no("a connection to " + host); }
        @Override public void checkConnect(String host, int port, Object context) { checkConnect(host, port); }
        @Override public void checkMulticast(InetAddress address) { throw no("multicast"); }
        @Override public void checkRead(String file) { if (file.startsWith("/proc") || file.startsWith("/sys")) throw no("reading " + file); }
        @Override public void checkWrite(String file) { inside(file); }
        @Override public void checkDelete(String file) { inside(file); }
        private void inside(String file) {
            try {
                String full = new File(file).getCanonicalPath() + File.separator;
                if (!full.startsWith(home)) throw no("writing " + file);
            } catch (IOException e) { throw no("writing " + file); }
        }
    }
}
