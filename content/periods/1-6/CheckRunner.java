import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-6. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("name", () -> Check.equal("name", "Zoya", new VIPTicket("Zoya", 100, "Silver").name));
        Check.run("price", () -> Check.equal("price for a Rs 100 ticket", 300, new VIPTicket("Zoya", 100, "Silver").price));
        Check.run("lounge", () -> Check.equal("lounge", "Silver", new VIPTicket("Zoya", 100, "Silver").lounge));
        Check.run("label", () -> Check.equal("label()", "Zoya - Rs 300.0 (VIP, lounge Silver)", new VIPTicket("Zoya", 100, "Silver").label()));
    }
}
