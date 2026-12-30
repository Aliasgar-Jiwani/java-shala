import java.io.*;
import java.net.*;

class BookingServer {
    private int seats;

    BookingServer(int seats) {
        this.seats = seats;
    }

    /** Waits for one client, reads one line, and answers it. */
    void serveOne(ServerSocket server) throws IOException {
        Socket socket = server.accept();
        BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
        PrintWriter out = new PrintWriter(socket.getOutputStream(), true);
        String line = in.readLine();            // for example "BOOK Aarti"
        if (line.startsWith("BOOK ") && seats > 0) {
            seats--;
            out.println("OK " + line.substring(5));
        } else {
            out.println("FULL");
        }
        socket.close();
    }
}
