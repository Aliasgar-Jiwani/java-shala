import java.util.Scanner;

public class Main {
    static int checked = 0;

    /** Returns the number of tickets, or 0 if the text is not a good number. */
    static int readTickets(String text) {
        // 1. Put the next two lines inside try.
        // 2. If parseInt fails, print "Not a number: " + text and return 0.
        // 3. In finally, add 1 to checked.
        int tickets = Integer.parseInt(text);
        return tickets;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            int tickets = readTickets(in.nextLine());
            System.out.println("Tickets: " + tickets);
        }
        System.out.println("People served: " + checked);
    }
}
