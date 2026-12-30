class Clerk implements Runnable {
    private final SeatCounter counter;
    private final String name;

    Clerk(SeatCounter counter, String name) {
        this.counter = counter;
        this.name = name;
    }

    public void run() {
        try {
            counter.book(name);
        } catch (InterruptedException e) {
            System.out.println(name + " was interrupted");
        }
    }
}
