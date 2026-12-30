public class Main {
    static final double PRICE = 150;

    static double total(int tickets, boolean student) {
        int paid = tickets;
        if (tickets >= 5) {
            paid = tickets - 1;
        }
        double amount = paid * PRICE;
        if (student) {
            amount = amount * 0.8;
        }
        return amount;
    }

    public static void main(String[] args) {
        System.out.println("2 tickets: Rs " + total(2, false));
        System.out.println("2 student tickets: Rs " + total(2, true));
        System.out.println("6 tickets: Rs " + total(6, false));
    }
}
