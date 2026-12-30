public class Main {
    static final double PRICE = 150;

    static double total(int tickets, boolean student) {
        int paid = tickets;
        // 1. If tickets is 5 or more, one ticket is free.

        double amount = paid * PRICE;
        // 2. If the buyer is a student, take 20% off.

        return amount;
    }

    public static void main(String[] args) {
        System.out.println("2 tickets: Rs " + total(2, false));
        System.out.println("2 student tickets: Rs " + total(2, true));
        System.out.println("6 tickets: Rs " + total(6, false));
    }
}
