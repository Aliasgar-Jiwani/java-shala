import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-1. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("null", () -> Check.equal("neat(null)", "(NO NAME)", Main.neat(null)));
        Check.run("names", () -> Check.equal("neat(\"  Aarti\")", "AARTI", Main.neat("  Aarti")));
        Check.run("end", () -> Check.contains(Check.program("Main"), "4. ZOYA", "End of list"));
        Check.run("count", () -> Check.that(!Check.has(Check.program("Main"), "5."), "only 4 guests in the list", "a line for guest 5"));
    }
}
