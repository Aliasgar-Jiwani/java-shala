import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-1. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("open", () -> Check.contains(Check.program("Main"), "Booking is open"));
        Check.run("version", () -> Check.contains(Check.program("Main"), "Java version: " + System.getProperty("java.version")));
        Check.run("lines", () -> { String[] l = Check.program("Main").trim().split("\\r?\\n"); Check.equal("the number of lines", 3, l.length); });
    }
}
