class Counter {
    int seats = 5;

    void book(int tickets) throws SeatNotAvailableException {
        // 3. If there are not enough seats, throw a SeatNotAvailableException.

        seats = seats - tickets;
        System.out.println("Booked " + tickets);
    }
}
