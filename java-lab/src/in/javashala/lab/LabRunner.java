package in.javashala.lab;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.List;

/**
 * Compiles and runs one student program, and then its checks.
 * Arguments: nonce, main class, input file or "-", then the files. Files that do not end in
 * .java can be read with LabFiles. If the main class ends in .html, its applet is shown.
 * To stop a program, the page creates the file /str/stop-(nonce).
 */
public final class LabRunner {
    private static final int MAX_LINES = 2000;
    private static final String CHECKS = "CheckRunner";

    public static void main(String[] args) throws Exception {
        PrintStream realOut = System.out;
        PrintStream realErr = System.err;
        InputStream realIn = System.in;
        final Events events = new Events(realOut, args[0]);
        final String mainClass = args[1];
        final String control = System.getProperty("javashala.control", "/str");
        final File stopFile = new File(control, "stop-" + args[0]);
        final ThreadGroup[] student = {null};
        final boolean[] stopped = {false};
        try {
            List<File> sources = new ArrayList<File>();
            List<File> withChecks = new ArrayList<File>();
            StringBuilder text = new StringBuilder();
            LabFiles.ALL.clear();
            for (int i = 3; i < args.length; i++) {
                File file = new File(args[i]);
                String content = new String(read(args[i]), "UTF-8");
                LabFiles.ALL.put(file.getName(), content);
                if (!file.getName().endsWith(".java")) continue;
                text.append(content);
                withChecks.add(file);
                if (!file.getName().equals(CHECKS + ".java")) sources.add(file);
            }
            events.send("stage", "name", "compile");
            MemoryCompiler compiler = new MemoryCompiler();
            boolean checks = withChecks.size() > sources.size();
            if (!compiler.compile(withChecks, checks ? null : events)) {
                // Show the student's own mistakes first. If there are none, only the checks do not fit.
                MemoryCompiler alone = new MemoryCompiler();
                if (!checks || !alone.compile(sources, events)) {
                    events.send("done", "result", "compile-error");
                    return;
                }
                events.send("misfit", "message", compiler.firstError);
                compiler = alone;
                checks = false;
            }
            if (text.indexOf("java.net") >= 0) {
                PracticeNetwork.install();
                PracticeWeb.install();
            }
            Check.events = events;
            Check.compiler = compiler;
            PracticeServer.events = events;
            PracticeServer.control = control;
            PracticeServer.nonce = args[0];
            PracticeServer.closing = false;

            byte[] input = "-".equals(args[2]) ? new byte[0] : read(args[2]);
            OutputPipe.Shared shared = new OutputPipe.Shared(events, MAX_LINES);
            final OutputPipe out = new OutputPipe(shared, "out");
            final OutputPipe err = new OutputPipe(shared, "err");
            System.setOut(new PrintStream(out, false, "UTF-8"));
            System.setErr(new PrintStream(err, false, "UTF-8"));

            final Thread sender = new Thread("javashala-sender") {
                @Override public void run() {
                    try {
                        while (true) {
                            Thread.sleep(80);
                            out.drain();
                            err.drain();
                            if (!stopped[0] && stopFile.exists()) {
                                stopped[0] = true;
                                PracticeServer.closing = true;
                                LoopGuard.stop();
                            }
                            // Threads that sleep or wait must wake up to notice the stop.
                            if (stopped[0] && student[0] != null) {
                                student[0].interrupt();
                                Windows.closeAll();
                            }
                        }
                    } catch (InterruptedException finished) { /* the run is over */ }
                }
            };
            sender.setDaemon(true);
            LoopGuard.reset();
            sender.start();

            // A window or a server stays open until it is closed, so its checks come first.
            boolean staysOpen = Windows.used(compiler) || text.indexOf("PracticeServer") >= 0;
            if (checks && staysOpen) runChecks(compiler, events);
            String result = "ok";
            if (!stopped[0]) {
                events.send("stage", "name", "run");
                System.setIn(new ByteArrayInputStream(input));
                result = run(compiler, mainClass, events, student);
            }
            if (checks && !staysOpen && !stopped[0]) {
                System.out.flush();
                out.drain();
                err.drain();
                runChecks(compiler, events);
            }
            if (stopped[0]) result = "stopped";
            sender.interrupt();
            System.out.flush();
            System.err.flush();
            out.drain();
            err.drain();
            events.send("done", "result", result);
        } catch (Throwable t) {
            events.send("done", "result", "runner-error", "message", t.toString());
            t.printStackTrace(realErr);
        } finally {
            System.setOut(realOut);
            System.setErr(realErr);
            System.setIn(realIn);
        }
    }

    private static void runChecks(MemoryCompiler compiler, Events events) throws Exception {
        events.send("stage", "name", "check");
        ClassLoader loader = compiler.loader();
        Thread.currentThread().setContextClassLoader(loader);
        Method main = Class.forName(CHECKS, true, loader).getDeclaredMethod("main", String[].class);
        main.setAccessible(true);
        main.invoke(null, (Object) new String[0]);
    }

    private static String run(final MemoryCompiler compiler, final String mainClass, final Events events,
            ThreadGroup[] holder) throws Exception {
        final boolean[] failed = {false};
        ThreadGroup group = new ThreadGroup("student") {
            @Override public void uncaughtException(Thread thread, Throwable problem) {
                if (LoopGuard.isStopped()) return;     // the student pressed Stop
                if (problem instanceof ThreadDeath) return;
                failed[0] = true;
                hideRunnerFrames(problem);
                System.out.flush();
                System.err.print("Exception in thread \"" + thread.getName() + "\" ");
                problem.printStackTrace();
                System.err.flush();
                String file = "", line = "-1";
                for (StackTraceElement e : problem.getStackTrace()) {
                    if (compiler.classes.containsKey(e.getClassName())) {
                        file = e.getFileName();
                        line = String.valueOf(e.getLineNumber());
                        break;
                    }
                }
                events.send("exception", "type", problem.getClass().getName(), "message", problem.getMessage(),
                        "file", file, "line", line);
            }
        };
        holder[0] = group;
        final ClassLoader loader = compiler.loader();
        Thread main = new Thread(group, "main") {
            @Override public void run() {
                try {
                    if (mainClass.endsWith(".html")) AppletHost.showPage(LabFiles.get(mainClass), loader);
                    else startProgram(Class.forName(mainClass, true, loader));
                } catch (InvocationTargetException e) {
                    LabRunner.<RuntimeException>throwAsIs(e.getCause());
                } catch (ClassNotFoundException e) {
                    LabRunner.<RuntimeException>throwAsIs(e);
                } catch (IllegalAccessException e) {
                    LabRunner.<RuntimeException>throwAsIs(e);
                }
            }
        };
        main.setContextClassLoader(loader);
        main.start();
        main.join();

        // A Java program ends when its last non-daemon thread ends. Windows keep it alive.
        boolean windowSeen = false;
        boolean usesWindows = Windows.used(compiler);
        while (true) {
            if (!windowSeen && Windows.anyShowing()) {
                windowSeen = true;
                events.send("window");
            }
            if (windowSeen) {
                if (!Windows.anyShowing()) break;
            } else if (!anyWorkLeft(group)) {
                // The window may still be on its way through the event queue.
                if (!usesWindows || LoopGuard.isStopped()) break;
                for (int i = 0; i < 40 && !Windows.anyShowing(); i++) Thread.sleep(100);
                if (!Windows.anyShowing()) break;
                continue;
            }
            Thread.sleep(windowSeen ? 400 : 20);
        }
        return failed[0] ? "exception" : "ok";
    }

    /** Applet classes have no main method, so they get the practice browser instead. */
    private static void startProgram(Class<?> type) throws InvocationTargetException, IllegalAccessException {
        Method main;
        try {
            main = type.getDeclaredMethod("main", String[].class);
        } catch (NoSuchMethodException none) {
            if (java.applet.Applet.class.isAssignableFrom(type)) {
                AppletHost.show(type);
                return;
            }
            throw new IllegalStateException("There is no main method: public static void main(String[] args)");
        }
        if (!Modifier.isStatic(main.getModifiers()) || !Modifier.isPublic(main.getModifiers())) {
            throw new IllegalStateException("main must be public and static: public static void main(String[] args)");
        }
        main.setAccessible(true);
        main.invoke(null, (Object) new String[0]);
    }

    private static boolean anyWorkLeft(ThreadGroup group) {
        Thread[] threads = new Thread[group.activeCount() + 16];
        int count = group.enumerate(threads, true);
        for (int i = 0; i < count; i++) {
            if (threads[i].isAlive() && !threads[i].isDaemon()) return true;
        }
        return false;
    }

    /** Students see only their own part of the stack trace, as they would on a PC. */
    private static void hideRunnerFrames(Throwable problem) {
        for (Throwable t = problem; t != null; t = t.getCause()) {
            StackTraceElement[] all = t.getStackTrace();
            int end = all.length;
            for (int i = 0; i < all.length; i++) {
                String name = all[i].getClassName();
                if (name.startsWith("sun.reflect.") || name.startsWith("java.lang.reflect.Method")
                        || name.startsWith("in.javashala.lab.LabRunner")) {
                    end = i;
                    break;
                }
            }
            StackTraceElement[] kept = new StackTraceElement[end];
            System.arraycopy(all, 0, kept, 0, end);
            t.setStackTrace(kept);
        }
    }

    @SuppressWarnings("unchecked")
    private static <T extends Throwable> void throwAsIs(Throwable t) throws T {
        throw (T) t;
    }

    private static byte[] read(String path) throws IOException {
        InputStream in = new FileInputStream(path);
        try {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] part = new byte[8192];
            for (int n; (n = in.read(part)) > 0; ) all.write(part, 0, n);
            return all.toByteArray();
        } finally {
            in.close();
        }
    }
}
