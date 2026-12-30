class Counter {
    int seats = 5;

    void book(int tickets) throws Exception {
        if (tickets < 1) {
            throw new IllegalArgumentException("Tickets must be 1 or more");
        }
        if (tickets > seats) {
            throw new Exception("Only " + seats + " seats left");
        }
        seats = seats - tickets;
        System.out.println("Booked " + tickets + ", seats left " + seats);
    }
}
