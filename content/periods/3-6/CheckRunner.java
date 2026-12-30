import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-6. */
public class CheckRunner {
    /** Talks to the student's server with a plain client. */
    static String ask(int port, String line) throws IOException {
        Socket s = new Socket("localhost", port);
        s.setSoTimeout(3000);
        new PrintWriter(s.getOutputStream(), true).println(line);
        String answer = new BufferedReader(new InputStreamReader(s.getInputStream())).readLine();
        s.close();
        return answer;
    }
    static ServerSocket office(int port, int seats, int clients) throws IOException {
        ServerSocket server = new ServerSocket(port);
        BookingServer b = new BookingServer(seats);
        Thread t = new Thread(() -> { try { for (int i = 0; i < clients; i++) b.serveOne(server); } catch (IOException e) { } });
        t.setDaemon(true);
        t.start();
        return server;
    }

    public static void main(String[] args) throws Exception {
        Check.run("server", () -> { ServerSocket s = office(5101, 1, 1); Check.equal("the answer to \"BOOK Zoya\"", "OK Zoya", ask(5101, "BOOK Zoya")); s.close(); });
        Check.run("full", () -> { ServerSocket s = office(5102, 1, 2); ask(5102, "BOOK A"); Check.equal("the answer when no seat is left", "FULL", ask(5102, "BOOK B")); s.close(); });
        Check.run("client", () -> {
            ServerSocket server = new ServerSocket(5103);
            final String[] got = {null};
            Thread t = new Thread(() -> { try (Socket s = server.accept()) { s.setSoTimeout(2000); got[0] = new BufferedReader(new InputStreamReader(s.getInputStream())).readLine(); new PrintWriter(s.getOutputStream(), true).println("OK test"); } catch (IOException e) { } });
            t.start();
            String answer = BookingClient.book("Ravi", 5103);
            t.join(2500);
            server.close();
            Check.equal("the line that the client sent", "BOOK Ravi", got[0]);
            Check.equal("the answer that book() returns", "OK test", answer);
        });
        Check.run("together", () -> Check.contains(Check.program("Main"), "Aarti gets: OK Aarti", "Rahul gets: OK Rahul", "Zoya gets: FULL"));
    }
}
