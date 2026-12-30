import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-6. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("sells", () -> { Clerk c = new Clerk(); c.start(); Thread.sleep(80); Check.that(c.getSold() > 1, "an open counter sells tickets", "it sold " + c.getSold()); c.interrupt(); });
        Check.run("close", () -> { Clerk c = new Clerk(); c.start(); Thread.sleep(40); c.close(); c.join(1000); boolean alive = c.isAlive(); c.interrupt(); Check.that(!alive, "the counter ends soon after close()", "it is still alive after 1 second"); });
        Check.run("wait", () -> { Clerk a = new Clerk(), b = new Clerk(); Main.dayTotal(a, b); boolean alive = a.isAlive() || b.isAlive(); a.interrupt(); b.interrupt(); Check.that(!alive, "both counters are closed when dayTotal() returns", "a counter is still alive"); });
        Check.run("safe", () -> { for (java.lang.reflect.Method m : Clerk.class.getDeclaredMethods()) Check.that(!m.getName().equals("stop"), "no stop() method", "a stop() method in Clerk"); Clerk a = new Clerk(), b = new Clerk(); int t = Main.dayTotal(a, b); Thread.sleep(40); int later = a.getSold() + b.getSold(); a.interrupt(); b.interrupt(); Check.equal("the total a moment later", later, t); });
    }
}
