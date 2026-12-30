class Counter {
    int seats = 5;

    void book(int tickets) throws SeatNotAvailableException {
        if (tickets > seats) {
            throw new SeatNotAvailableException(tickets, seats);
        }
        seats = seats - tickets;
        System.out.println("Booked " + tickets);
    }
}
