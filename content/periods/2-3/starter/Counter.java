class Counter {
    int seats = 5;

    void book(int tickets) throws Exception {
        // 1. If tickets is less than 1, throw an IllegalArgumentException
        //    with the message "Tickets must be 1 or more".

        // 2. If tickets is more than seats, throw an Exception
        //    with the message "Only 5 seats left" (use the real number).

        seats = seats - tickets;
        System.out.println("Booked " + tickets + ", seats left " + seats);
    }
}
