import java.net.InetAddress;

public class Main {
    /** For example: "gate (10.0.0.5): college network". */
    static String describe(InetAddress a) {
        String place = "internet";
        // 1. If a is a loopback address, place is "this computer".
        // 2. If a is a site local address, place is "college network".

        // 3. Return the name, the address in brackets, a colon and the place.
        return "";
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
