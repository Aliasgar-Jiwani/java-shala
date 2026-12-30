import java.io.*;
import java.net.*;

class BookingClient {
    /** Sends "BOOK name" and returns the server's answer. */
    static String book(String name, int port) throws IOException {
        Socket socket = new Socket("localhost", port);
        String answer = null;
        // 3. Make a PrintWriter with auto flush, and send the line.
        // 4. Make a BufferedReader, and read the answer.

        socket.close();
        return answer;
    }
}
