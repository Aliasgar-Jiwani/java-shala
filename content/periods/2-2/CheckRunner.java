import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-2. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("good", () -> Check.equal("readTickets(\"4\")", 4, Main.readTickets("4")));
        Check.run("bad", () -> Check.equal("readTickets(\"three\")", 0, Main.readTickets("three")));
        Check.run("message", () -> Check.contains(Check.output(() -> Main.readTickets("abc")), "Not a number: abc"));
        Check.run("finally", () -> { int before = Main.checked; Main.readTickets("1"); Main.readTickets("x"); Check.equal("checked after one good and one bad input", before + 2, Main.checked); });
        Check.run("all", () -> Check.contains(Check.program("Main", "2", "three", "5"), "Tickets: 2", "Tickets: 5", "People served: 3"));
    }
}
