import java.io.*;

public class Main {
    /** Copies all bytes and returns how many were copied. */
    static long copy(String from, String to) throws IOException {
        long total = 0;
        byte[] buffer = new byte[8];
        FileInputStream in = new FileInputStream(from);
        FileOutputStream out = new FileOutputStream(to);
        int n;
        while ((n = in.read(buffer)) != -1) {
            out.write(buffer, 0, n);
            total += n;
        }
        in.close();
        out.close();
        return total;
    }

    public static void main(String[] args) throws IOException {
        FileOutputStream out = new FileOutputStream("bookings.txt");
        out.write("Aarti,VIP\nRahul,Normal\n".getBytes());
        out.close();
        System.out.println("Copied " + copy("bookings.txt", "backup.txt") + " bytes");
        System.out.println("Backup size: " + new File("backup.txt").length());
    }
}
