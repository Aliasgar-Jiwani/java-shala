import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-2. */
public class CheckRunner {
    static byte[] all(String name) throws IOException {
        byte[] b = new byte[(int) new File(name).length()];
        FileInputStream in = new FileInputStream(name);
        int n = b.length == 0 ? 0 : in.read(b);
        in.close();
        return b;
    }
    static void test(byte[] data) throws IOException {
        FileOutputStream out = new FileOutputStream("in.dat");
        out.write(data);
        out.close();
        long told = Main.copy("in.dat", "out.dat");
        byte[] copy = all("out.dat");
        Check.equal("the size of the copy", data.length, copy.length);
        Check.that(Arrays.equals(data, copy), "the copy has the same bytes", "some bytes are different");
        Check.equal("the number returned", data.length, told);
    }

    public static void main(String[] args) throws Exception {
        Check.run("small", () -> test("hello".getBytes()));
        Check.run("exact", () -> test("12345678abcdefgh".getBytes()));
        Check.run("rest", () -> test("12345678abcdefghXYZ".getBytes()));
        Check.run("binary", () -> { byte[] b = new byte[300]; for (int i = 0; i < 300; i++) b[i] = (byte) i; test(b); new File("in.dat").delete(); new File("out.dat").delete(); });
    }
}
