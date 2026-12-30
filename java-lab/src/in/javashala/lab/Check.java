package in.javashala.lab;

import java.awt.Component;
import java.awt.Container;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

/** What a period's CheckRunner uses to test the student's program. */
public final class Check {
    public interface Test { void test() throws Throwable; }

    private static final class Failed extends RuntimeException {
        final String expected, got;
        Failed(String expected, String got) { this.expected = expected; this.got = got; }
    }

    static Events events;
    static MemoryCompiler compiler;
    private static final int LIMIT_MS = 8000;

    /** Runs one check. Anything the student's code prints during a check stays hidden. */
    public static void run(String id, final Test test) {
        final Throwable[] problem = {null};
        final boolean[] ended = {false};
        ThreadGroup group = new ThreadGroup("check-" + id) {
            @Override public void uncaughtException(Thread t, Throwable e) {
                if (!(e instanceof ThreadDeath) && problem[0] == null) problem[0] = e;
            }
        };
        PrintStream out = System.out, err = System.err;
        InputStream in = System.in;
        PrintStream quiet = stream(new ByteArrayOutputStream());
        System.setOut(quiet);
        System.setErr(quiet);
        try {
            Thread worker = new Thread(group, "main") {
                @Override public void run() {
                    try { test.test(); } catch (ThreadDeath stop) { return; } catch (Throwable e) { problem[0] = e; }
                    ended[0] = true;
                }
            };
            worker.setDaemon(true);
            worker.start();
            worker.join(LIMIT_MS);
            if (!ended[0] && problem[0] == null) {
                problem[0] = new Failed("the program finishes", "it was still running after "
                        + LIMIT_MS / 1000 + " seconds. A loop or a thread may be waiting for ever.");
            }
            LoopGuard.abandon(group);
            group.interrupt();
        } catch (InterruptedException e) {
            problem[0] = e;
        } finally {
            System.setOut(out);
            System.setErr(err);
            System.setIn(in);
        }
        Throwable p = problem[0];
        if (p == null) events.send("check", "id", id, "ok", "yes");
        else if (p instanceof Failed) events.send("check", "id", id, "ok", "no", "expected", ((Failed) p).expected, "got", ((Failed) p).got);
        else events.send("check", "id", id, "ok", "no", "expected", "no exception", "got", describe(p));
    }

    private static String describe(Throwable p) {
        String where = "";
        for (StackTraceElement e : p.getStackTrace()) {
            if (compiler.classes.containsKey(e.getClassName()) && !e.getClassName().startsWith("CheckRunner")) {
                where = " (" + e.getFileName() + ", line " + e.getLineNumber() + ")";
                break;
            }
        }
        return p + where;
    }

    public static void that(boolean ok, String expected, String got) {
        if (!ok) throw new Failed(expected, got);
    }

    public static void equal(Object expected, Object got) { equal("", expected, got); }

    /** Numbers are compared by value, so 100 and 100.0 are the same. */
    public static void equal(String what, Object expected, Object got) {
        boolean same = expected == null ? got == null : expected.equals(got);
        if (expected instanceof Number && got instanceof Number) {
            same = Math.abs(((Number) expected).doubleValue() - ((Number) got).doubleValue()) < 0.005;
        }
        if (!same) throw new Failed(what.isEmpty() ? show(expected) : what + " is " + show(expected), show(got));
    }

    private static String show(Object o) {
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? "nothing" : s;
    }

    /** Looks for words in printed text. Capital letters and extra spaces do not matter. */
    public static void contains(String text, String... parts) {
        for (String part : parts) {
            if (!plain(text).contains(plain(part))) {
                throw new Failed("the output has: " + part, text.trim().isEmpty() ? "nothing was printed" : text.trim());
            }
        }
    }

    public static boolean has(String text, String part) { return plain(text).contains(plain(part)); }

    private static String plain(String s) { return s.toLowerCase().replaceAll("\\s+", " ").trim(); }

    public static int count(String text, String part) {
        String all = plain(text), one = plain(part);
        int n = 0;
        for (int i = all.indexOf(one); i >= 0; i = all.indexOf(one, i + one.length())) n++;
        return n;
    }

    /** Returns what is printed while the code runs, threads included. */
    public static String output(Test body) throws Throwable {
        PrintStream before = System.out, beforeErr = System.err;
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        PrintStream mine = stream(bytes);
        System.setOut(mine);
        System.setErr(mine);
        try {
            body.test();
            waitForThreads();
        } finally {
            mine.flush();
            System.setOut(before);
            System.setErr(beforeErr);
        }
        return bytes.toString("UTF-8");
    }

    /** Runs a program from the start, in fresh classes, and returns what it prints. */
    public static String program(final String mainClass, String... inputLines) throws Throwable {
        StringBuilder input = new StringBuilder();
        for (String line : inputLines) input.append(line).append('\n');
        System.setIn(new ByteArrayInputStream(input.toString().getBytes("UTF-8")));
        return output(new Test() {
            public void test() throws Throwable {
                Method main = Class.forName(mainClass, true, compiler.loader()).getDeclaredMethod("main", String[].class);
                main.setAccessible(true);
                try { main.invoke(null, (Object) new String[0]); } catch (InvocationTargetException e) { throw e.getCause(); }
            }
        });
    }

    /** The exception thrown by the code, or null. */
    public static Throwable thrown(Test body) {
        try { body.test(); return null; } catch (ThreadDeath d) { throw d; } catch (Throwable t) { return t; }
    }

    /** All parts of one kind inside a window, panel or menu, in order. */
    public static <T> List<T> find(Container root, Class<T> type) {
        List<T> found = new ArrayList<T>();
        collect(root, type, found);
        return found;
    }

    private static <T> void collect(Component c, Class<T> type, List<T> found) {
        if (type.isInstance(c)) found.add(type.cast(c));
        if (c instanceof javax.swing.JMenu) {
            for (Component child : ((javax.swing.JMenu) c).getMenuComponents()) collect(child, type, found);
        } else if (c instanceof Container) {
            for (Component child : ((Container) c).getComponents()) collect(child, type, found);
        }
    }

    public static <T> T first(Container root, Class<T> type) {
        List<T> all = find(root, type);
        if (all.isEmpty()) throw new Failed("a " + type.getSimpleName() + " on the screen", "there is none");
        return all.get(0);
    }

    private static void waitForThreads() throws InterruptedException {
        ThreadGroup group = Thread.currentThread().getThreadGroup();
        Thread[] all = new Thread[group.activeCount() + 16];
        int n = group.enumerate(all, true);
        for (int i = 0; i < n; i++) if (all[i] != Thread.currentThread()) all[i].join(3000);
    }

    private static PrintStream stream(ByteArrayOutputStream bytes) {
        try { return new PrintStream(bytes, true, "UTF-8"); } catch (java.io.UnsupportedEncodingException e) { throw new IllegalStateException(e); }
    }

    private Check() { }
}
