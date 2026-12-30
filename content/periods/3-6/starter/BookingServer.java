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
        // 1. If the line starts with "BOOK " and a seat is left:
        //    take one seat and send "OK Aarti".
        // 2. If no seat is left, send "FULL".

        socket.close();
    }
}
