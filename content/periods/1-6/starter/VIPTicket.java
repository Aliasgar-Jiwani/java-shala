class VIPTicket extends Ticket {
    String lounge;

    VIPTicket(String name, double price, String lounge) {
        // 1. Pass the name and the price plus 200 to the Ticket constructor.
        super("", 0);
        // 2. Store the lounge.

    }

    String label() {
        // 3. Return the Ticket label, then " (VIP, lounge " + lounge + ")".
        return "";
    }
}
