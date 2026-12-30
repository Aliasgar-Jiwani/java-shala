class NormalTicket extends Ticket {
    NormalTicket(String name) {
        super(name);
    }

    String type() {
        return "Normal";
    }
}
