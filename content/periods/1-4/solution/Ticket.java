class Ticket {
    String name;
    double price;
    static int sold = 0;

    Ticket(String name, double price) {
        this.name = name;
        this.price = price;
        sold++;
    }

    String label() {
        return name + " - Rs " + price;
    }
}
