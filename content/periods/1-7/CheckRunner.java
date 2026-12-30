import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-7. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("vip", () -> { Ticket t = new VIPTicket("Zoya"); Check.equal("getPrice() of a VIP ticket", 350, t.getPrice()); });
        Check.run("normal", () -> { Ticket t = new NormalTicket("Ravi"); Check.equal("getPrice() of a normal ticket", 150, t.getPrice()); });
        Check.run("list", () -> Check.contains(Check.program("Main"), "Aarti (VIP): Rs 350.0", "Rahul (Normal): Rs 150.0"));
    }
}
