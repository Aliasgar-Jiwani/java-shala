import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-3. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("good", () -> { Counter c = new Counter(); c.book(5); Check.equal("seats after booking all 5", 0, c.seats); });
        Check.run("low", () -> { Throwable t = Check.thrown(() -> new Counter().book(0)); Check.that(t instanceof IllegalArgumentException, "book(0) throws an IllegalArgumentException", t == null ? "no exception" : t.toString()); Check.equal("the message", "Tickets must be 1 or more", t.getMessage()); });
        Check.run("many", () -> { Counter c = new Counter(); c.book(2); Throwable t = Check.thrown(() -> c.book(4)); Check.that(t != null, "book(4) is refused when 3 seats are left", "no exception"); Check.equal("the message", "Only 3 seats left", t.getMessage()); });
        Check.run("keep", () -> { Counter c = new Counter(); Check.thrown(() -> c.book(-3)); Check.thrown(() -> c.book(50)); Check.equal("seats after two refused bookings", 5, c.seats); });
    }
}
