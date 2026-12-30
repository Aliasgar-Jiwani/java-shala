import java.net.InetAddress;

public class Main {
    /** For example: "gate (10.0.0.5): college network". */
    static String describe(InetAddress a) {
        String place = "internet";
        if (a.isLoopbackAddress()) {
            place = "this computer";
        } else if (a.isSiteLocalAddress()) {
            place = "college network";
        }
        return a.getHostName() + " (" + a.getHostAddress() + "): " + place;
    }

    public static void main(String[] args) throws Exception {
        InetAddress[] list = {
            InetAddress.getByAddress("counter-a", new byte[] {127, 0, 0, 1}),
            InetAddress.getByAddress("counter-b", new byte[] {10, 0, 0, 5}),
            InetAddress.getByAddress("website", new byte[] {23, 45, 67, 89})
        };
        for (InetAddress a : list) {
            System.out.println(describe(a));
        }
    }
}
