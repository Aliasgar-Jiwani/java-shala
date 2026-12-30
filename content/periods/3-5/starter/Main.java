import java.io.*;
import java.net.*;

public class Main {
    /** Reads the page and returns the number in the line "Seats left: 42", or -1. */
    static int seatsLeft(String address) throws IOException {
        URL url = new URL(address);
        URLConnection connection = url.openConnection();
        BufferedReader in = new BufferedReader(new InputStreamReader(connection.getInputStream()));
        int seats = -1;
        // 1. Read the page line by line.
        // 2. If a line starts with "Seats left: ", change the rest to an int.

        in.close();
        return seats;
    }

    public static void main(String[] args) throws IOException {
        System.out.println("Seats left: " + seatsLeft("http://fest.college/notice.txt"));
    }
}
