class VIPTicket extends Ticket {
    VIPTicket(String name) {
        super(name);
    }

    String type() {
        return "VIP";
    }

    double getprice() {
        return BASE + 200;
    }
}
