import java.io.IOException;
import java.net.*;

class SeatBoard {
    /** Sends the text "SEATS 42" to each port on this computer. */
    static void broadcast(DatagramSocket socket, int seats, int[] ports) throws IOException {
        byte[] data = ("SEATS " + seats).getBytes();
        InetAddress address = InetAddress.getByName("localhost");
        // 1. For each port, make a DatagramPacket and send it.

    }

    /** Waits for one packet and returns the number in it. */
    static int receive(DatagramSocket socket) throws IOException {
        DatagramPacket packet = new DatagramPacket(new byte[100], 100);
        // 2. Receive the packet, make a String from it, and return the number after "SEATS ".

        return -1;
    }
}
