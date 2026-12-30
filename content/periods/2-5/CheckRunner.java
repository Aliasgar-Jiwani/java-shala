import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-5. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("run", () -> Check.contains(Check.output(() -> new Clerk("X").run()), "X sold ticket 1", "X sold ticket 3"));
        Check.run("count", () -> Check.equal("lines printed by one clerk", 3, Check.count(Check.output(() -> new Clerk("X").run()), "sold ticket")));
        Check.run("both", () -> Check.contains(Check.program("Main"), "Counter A sold ticket 3", "Counter B sold ticket 3"));
        Check.run("threads", () -> {
            Thread main = Thread.currentThread();
            java.util.Set<Thread> used = java.util.Collections.synchronizedSet(new java.util.HashSet<Thread>());
            java.io.PrintStream spy = new java.io.PrintStream(new java.io.ByteArrayOutputStream()) {
                @Override public void println(String s) { used.add(Thread.currentThread()); }
            };
            System.setOut(spy);
            Main.main(new String[0]);
            for (int i = 0; i < 40 && used.size() < 2; i++) Thread.sleep(25);
            Check.that(!used.contains(main), "the clerks work in their own threads", "run() was called from the main thread. Use start().");
            Check.equal("the number of new threads", 2, used.size());
        });
    }
}
