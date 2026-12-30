import java.net.DatagramSocket;

public class Main {
    public static void main(String[] args) throws Exception {
        int[] ports = {6001, 6002, 6003};
        DatagramSocket[] boards = new DatagramSocket[3];
        for (int i = 0; i < 3; i++) {
            boards[i] = new DatagramSocket(ports[i]);
            boards[i].setSoTimeout(1000);
        }
        DatagramSocket office = new DatagramSocket();
        SeatBoard.broadcast(office, 42, ports);
        for (int i = 0; i < 3; i++) {
            System.out.println("Board " + (i + 1) + " shows " + SeatBoard.receive(boards[i]));
            boards[i].close();
        }
        office.close();
    }
}
