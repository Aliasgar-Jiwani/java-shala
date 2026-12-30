import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-1. */
public class CheckRunner {
    static File make(String text) throws IOException {
        File f = new File("check.txt");
        FileWriter w = new FileWriter(f);
        w.write(text);
        w.close();
        return f;
    }

    public static void main(String[] args) throws Exception {
        Check.run("size", () -> Check.equal("describe() for a file of 5 bytes", "check.txt: 5 bytes", Main.describe(make("hello"))));
        Check.run("missing", () -> Check.equal("describe() for a missing file", "nofile.txt: not found", Main.describe(new File("nofile.txt"))));
        Check.run("count", () -> Check.equal("countBookings() for 4 lines", 4, Main.countBookings(make("a\nb\nc\nd\n"))));
        Check.run("empty", () -> { Check.equal("countBookings() for an empty file", 0, Main.countBookings(make(""))); new File("check.txt").delete(); });
    }
}
