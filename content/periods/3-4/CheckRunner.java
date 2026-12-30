import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-4. */
public class CheckRunner {
    static String of(String name, int a, int b, int c, int d) throws Exception {
        return Main.describe(InetAddress.getByAddress(name, new byte[] {(byte) a, (byte) b, (byte) c, (byte) d}));
    }

    public static void main(String[] args) throws Exception {
        Check.run("format", () -> Check.that(of("desk", 23, 1, 2, 3).startsWith("desk (23.1.2.3)"), "desk (23.1.2.3): ...", of("desk", 23, 1, 2, 3)));
        Check.run("local", () -> Check.equal("describe() for 127.0.0.1", "me (127.0.0.1): this computer", of("me", 127, 0, 0, 1)));
        Check.run("hall", () -> { Check.equal("describe() for 192.168.1.9", "b (192.168.1.9): college network", of("b", 192, 168, 1, 9)); Check.equal("describe() for 10.1.1.1", "c (10.1.1.1): college network", of("c", 10, 1, 1, 1)); });
        Check.run("net", () -> Check.equal("describe() for 200.1.2.3", "web (200.1.2.3): internet", of("web", 200, 1, 2, 3)));
    }
}
