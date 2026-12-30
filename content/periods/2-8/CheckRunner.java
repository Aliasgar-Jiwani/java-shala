import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 2-8. */
public class CheckRunner {
    /** One printer and one counter hand over n tickets. Returns what the counter got. */
    static String handOver(int n, int printerPause, int counterPause) throws InterruptedException {
        final Tray tray = new Tray();
        StringBuffer got = new StringBuffer();
        Thread printer = new Thread(() -> {
            try { for (int i = 1; i <= n; i++) { Thread.sleep(printerPause); tray.put("" + i); } } catch (InterruptedException e) { }
        });
        printer.start();
        for (int i = 1; i <= n; i++) { Thread.sleep(counterPause); got.append(tray.take()).append(' '); }
        return got.toString().trim();
    }

    public static void main(String[] args) throws Exception {
        Check.run("order", () -> Check.equal("the tickets the counter took", "1 2 3 4 5", handOver(5, 0, 0)));
        Check.run("slowprinter", () -> Check.equal("the tickets with a slow printer", "1 2 3", handOver(3, 40, 0)));
        Check.run("slowcounter", () -> Check.equal("the tickets with a slow counter", "1 2 3", handOver(3, 0, 40)));
        Check.run("ends", () -> Check.contains(Check.program("Main"), "All tickets handed over"));
    }
}
