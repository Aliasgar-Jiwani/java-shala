public class Main {
    static void tryToBook(Counter counter, int tickets) {
        try {
            counter.book(tickets);
        } catch (IllegalArgumentException e) {
            System.out.println("Wrong number. " + e.getMessage());
        } catch (Exception e) {
            System.out.println("Refused. " + e.getMessage());
        }
    }

    public static void main(String[] args) {
        Counter counter = new Counter();
        tryToBook(counter, 2);
        tryToBook(counter, -3);
        tryToBook(counter, 50);
        tryToBook(counter, 3);
    }
}
