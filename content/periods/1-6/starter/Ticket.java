class Ticket {
    String name;
    double price;

    Ticket(String name, double price) {
        this.name = name;
        this.price = price;
    }

    String label() {
        return name + " - Rs " + price;
    }
}
