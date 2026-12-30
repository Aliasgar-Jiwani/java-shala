public class Main {
    public static void main(String[] args) throws InterruptedException {
        SeatCounter counter = new SeatCounter();
        Thread a = new Thread(new Clerk(counter, "Counter A"));
        Thread b = new Thread(new Clerk(counter, "Counter B"));
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("Seats left: " + counter.getSeats());
    }
}
