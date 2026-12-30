import java.io.*;

public class Main {
    /** "bookings.txt: 34 bytes", or "bookings.txt: not found". */
    static String describe(File file) {
        if (!file.exists()) {
            return file.getName() + ": not found";
        }
        return file.getName() + ": " + file.length() + " bytes";
    }

    /** Counts the lines of the file. */
    static int countBookings(File file) throws IOException {
        int count = 0;
        BufferedReader in = new BufferedReader(new FileReader(file));
        while (in.readLine() != null) {
            count++;
        }
        in.close();
        return count;
    }

    public static void main(String[] args) throws IOException {
        File file = new File("bookings.txt");
        FileWriter out = new FileWriter(file);
        out.write("Aarti,VIP\nRahul,Normal\nZoya,Normal\n");
        out.close();

        System.out.println(describe(file));
        System.out.println(describe(new File("old.txt")));
        System.out.println("Bookings: " + countBookings(file));
    }
}
