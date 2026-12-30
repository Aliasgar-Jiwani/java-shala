import java.io.*;
import java.net.*;

class BookingClient {
    /** Sends "BOOK name" and returns the server's answer. */
    static String book(String name, int port) throws IOException {
        Socket socket = new Socket("localhost", port);
        String answer = null;
        PrintWriter out = new PrintWriter(socket.getOutputStream(), true);
        out.println("BOOK " + name);
        BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
        answer = in.readLine();
        socket.close();
        return answer;
    }
}
