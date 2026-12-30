class VIPTicket extends Ticket {
    VIPTicket(String name) {
        super(name);
    }

    String type() {
        return "VIP";
    }

    @Override
    double getPrice() {
        return BASE + 200;
    }
}
