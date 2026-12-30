import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-4. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("fields", () -> { Ticket t = new Ticket("Zoya", 99.5); Check.equal("name", "Zoya", t.name); Check.equal("price", 99.5, t.price); });
        Check.run("own", () -> { Ticket a = new Ticket("A", 10), b = new Ticket("B", 20); Check.equal("the first ticket's name", "A", a.name); Check.equal("the second ticket's price", 20, b.price); });
        Check.run("label", () -> Check.equal("label()", "Zoya - Rs 99.5", new Ticket("Zoya", 99.5).label()));
        Check.run("sold", () -> { int before = Ticket.sold; new Ticket("A", 1); new Ticket("B", 1); Check.equal("sold after 2 new tickets", before + 2, Ticket.sold); });
    }
}
