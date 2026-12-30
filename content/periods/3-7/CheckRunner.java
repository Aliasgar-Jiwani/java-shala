import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-7. */
public class CheckRunner {
    static String read(DatagramSocket s) throws IOException {
        s.setSoTimeout(1500);
        DatagramPacket p = new DatagramPacket(new byte[100], 100);
        try { s.receive(p); } catch (SocketTimeoutException e) { return "no packet"; }
        return new String(p.getData(), 0, p.getLength());
    }

    public static void main(String[] args) throws Exception {
        Check.run("send", () -> { DatagramSocket a = new DatagramSocket(6201), out = new DatagramSocket(); SeatBoard.broadcast(out, 17, new int[] {6201}); Check.equal("the packet at the board", "SEATS 17", read(a)); a.close(); out.close(); });
        Check.run("all", () -> { DatagramSocket a = new DatagramSocket(6202), b = new DatagramSocket(6203), out = new DatagramSocket(); SeatBoard.broadcast(out, 5, new int[] {6202, 6203}); Check.equal("the packet at board 1", "SEATS 5", read(a)); Check.equal("the packet at board 2", "SEATS 5", read(b)); a.close(); b.close(); out.close(); });
        Check.run("receive", () -> { DatagramSocket a = new DatagramSocket(6204), out = new DatagramSocket(); a.setSoTimeout(1500); byte[] d = "SEATS 8".getBytes(); out.send(new DatagramPacket(d, d.length, InetAddress.getByName("localhost"), 6204)); Check.equal("receive() for \"SEATS 8\"", 8, SeatBoard.receive(a)); a.close(); out.close(); });
        Check.run("prints", () -> Check.contains(Check.program("Main"), "Board 1 shows 42", "Board 3 shows 42"));
    }
}
