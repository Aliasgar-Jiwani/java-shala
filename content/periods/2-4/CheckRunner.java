import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-4. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("message", () -> Check.equal("the message", "Asked for 9, only 2 left", new SeatNotAvailableException(9, 2).getMessage()));
        Check.run("left", () -> Check.equal("getLeft()", 2, new SeatNotAvailableException(9, 2).getLeft()));
        Check.run("thrown", () -> { Counter c = new Counter(); c.book(2); Throwable t = Check.thrown(() -> c.book(4)); Check.that(t instanceof SeatNotAvailableException, "book(4) throws SeatNotAvailableException when 3 are left", t == null ? "no exception" : t.toString()); Check.equal("getLeft()", 3, ((SeatNotAvailableException) t).getLeft()); });
        Check.run("exact", () -> { Counter c = new Counter(); c.book(5); Check.equal("seats after booking all 5", 0, c.seats); });
    }
}
