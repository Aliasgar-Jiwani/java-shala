public class Main {
    public static void main(String[] args) {
        Counter counter = new Counter();
        int[] wishes = {2, 4, 3};
        for (int wish : wishes) {
            try {
                counter.book(wish);
            } catch (SeatNotAvailableException e) {
                System.out.println(e.getMessage());
                System.out.println("You can still take " + e.getLeft() + ".");
            }
        }
    }
}
