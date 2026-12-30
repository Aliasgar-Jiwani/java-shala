public class Main {
    public static void main(String[] args) {
        Ticket first = new Ticket("Aarti", 150);
        Ticket second = new Ticket("Rahul", 120);
        System.out.println(first.label());
        System.out.println(second.label());
        System.out.println("Sold: " + Ticket.sold);

        second = null;      // nothing points to Rahul's ticket now
        System.gc();        // only a request to clean memory
    }
}
