import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-5. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("seats", () -> Check.equal("the number on the notice page", 42, Main.seatsLeft("http://fest.college/notice.txt")));
        Check.run("none", () -> Check.equal("the result for a page without that line", -1, Main.seatsLeft("http://fest.college/events.csv")));
        Check.run("missing", () -> { Throwable t = Check.thrown(() -> Main.seatsLeft("http://fest.college/nopage.txt")); Check.that(t instanceof FileNotFoundException, "a FileNotFoundException for a missing page", t == null ? "no exception" : t.toString()); });
        Check.run("prints", () -> Check.contains(Check.program("Main"), "Seats left: 42"));
    }
}
