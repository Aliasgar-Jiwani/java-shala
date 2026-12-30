abstract class Ticket {
    static final double BASE = 150;
    final String name;

    Ticket(String name) {
        this.name = name;
    }

    abstract String type();

    double getPrice() {
        return BASE;
    }
}
