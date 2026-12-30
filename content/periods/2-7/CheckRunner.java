import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-7. */
public class CheckRunner {
    /** Lets two students try to book the last seat at the same time. */
    static int[] round() throws InterruptedException {
        final SeatCounter counter = new SeatCounter();
        final int[] sold = {0};
        Runnable student = () -> {
            try {
                if (counter.book("student")) synchronized (sold) { sold[0]++; }
            } catch (InterruptedException e) { }
        };
        Thread a = new Thread(student), b = new Thread(student);
        a.start();
        b.start();
        a.join(2000);
        b.join(2000);
        return new int[] {sold[0], counter.getSeats()};
    }

    public static void main(String[] args) throws Exception {
        Check.run("once", () -> { for (int i = 1; i <= 10; i++) Check.equal("bookings that succeed in round " + i, 1, round()[0]); });
        Check.run("zero", () -> { for (int i = 1; i <= 10; i++) { int left = round()[1]; Check.that(left == 0, "seats end at 0", "seats ended at " + left); } });
        Check.run("full", () -> Check.contains(Check.program("Main"), "house full"));
    }
}
