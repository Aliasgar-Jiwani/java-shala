class VIPTicket extends Ticket {
    String lounge;

    VIPTicket(String name, double price, String lounge) {
        super(name, price + 200);
        this.lounge = lounge;
    }

    String label() {
        return super.label() + " (VIP, lounge " + lounge + ")";
    }
}
