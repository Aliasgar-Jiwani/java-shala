import java.net.ServerSocket;

public class Main {
    public static void main(String[] args) throws Exception {
        final ServerSocket server = new ServerSocket(5000);
        final BookingServer office = new BookingServer(2);
        Thread t = new Thread() {
            public void run() {
                try {
                    for (int i = 0; i < 3; i++) office.serveOne(server);
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
        };
        t.start();
        for (String name : new String[] {"Aarti", "Rahul", "Zoya"}) {
            System.out.println(name + " gets: " + BookingClient.book(name, 5000));
        }
        t.join();
        server.close();
    }
}
