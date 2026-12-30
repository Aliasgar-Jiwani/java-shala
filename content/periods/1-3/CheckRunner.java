import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-3. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("some", () -> Check.equal("the list for {true, false, false, true, false}", "[2, 3, 5]", Main.freeSeats(new boolean[] {true, false, false, true, false}).toString()));
        Check.run("all", () -> Check.equal("the list for three free seats", "[1, 2, 3]", Main.freeSeats(new boolean[3]).toString()));
        Check.run("none", () -> Check.equal("the size when all seats are taken", 0, Main.freeSeats(new boolean[] {true, true}).size()));
        Check.run("empty", () -> Check.equal("the size for a hall with no seats", 0, Main.freeSeats(new boolean[0]).size()));
    }
}
