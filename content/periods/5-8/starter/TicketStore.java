/** Hibernate or JDBC could stand behind this interface. */
interface TicketStore {
    int seatsLeft();

    void save(String student);
}
