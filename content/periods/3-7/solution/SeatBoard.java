import java.io.IOException;
import java.net.*;

class SeatBoard {
    /** Sends the text "SEATS 42" to each port on this computer. */
    static void broadcast(DatagramSocket socket, int seats, int[] ports) throws IOException {
        byte[] data = ("SEATS " + seats).getBytes();
        InetAddress address = InetAddress.getByName("localhost");
        for (int port : ports) {
            socket.send(new DatagramPacket(data, data.length, address, port));
        }
    }

    /** Waits for one packet and returns the number in it. */
    static int receive(DatagramSocket socket) throws IOException {
        DatagramPacket packet = new DatagramPacket(new byte[100], 100);
        socket.receive(packet);
        String text = new String(packet.getData(), 0, packet.getLength());
        return Integer.parseInt(text.substring(6).trim());
    }
}
