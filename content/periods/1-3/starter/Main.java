import java.util.Vector;

public class Main {
    /** taken[0] is seat 1, taken[1] is seat 2, and so on. */
    static Vector<Integer> freeSeats(boolean[] taken) {
        Vector<Integer> free = new Vector<Integer>();
        // Go through the array. If a seat is not taken, add its seat number.

        return free;
    }

    public static void main(String[] args) {
        boolean[] taken = {true, false, false, true, false};
        Vector<Integer> free = freeSeats(taken);
        System.out.println("Free seats: " + free);
        System.out.println("How many: " + free.size());
    }
}
