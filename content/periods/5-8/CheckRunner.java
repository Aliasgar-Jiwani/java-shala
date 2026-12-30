import in.javashala.lab.Check;
import javax.servlet.http.*;
import java.util.*;

/** Tests the student's code for period 5-8. */
public class CheckRunner {
    /** A store for tests. Because the store is injected, no database is needed. */
    static class Spy implements TicketStore {
        int left;
        List<String> saved = new ArrayList<String>();
        Spy(int left) { this.left = left; }
        public int seatsLeft() { return left; }
        public void save(String s) { saved.add(s); left--; }
    }
    static Map<String, String> request(String name) {
        Map<String, String> r = new HashMap<String, String>();
        if (name != null) r.put("student", name);
        return r;
    }

    public static void main(String[] args) throws Exception {
        Check.run("saves", () -> { Spy s = new Spy(5); String view = new TicketController(s).book(request("Meera"), new HashMap<String, Object>()); Check.equal("the names in the store that you received", "[Meera]", s.saved.toString()); Check.equal("the page", "done", view); });
        Check.run("model", () -> { Map<String, Object> m = new HashMap<String, Object>(); new TicketController(new Spy(5)).book(request("Meera"), m); Check.equal("model value \"student\"", "Meera", m.get("student")); Check.equal("model value \"left\"", 4, m.get("left")); });
        Check.run("form", () -> { Spy s = new Spy(5); TicketController c = new TicketController(s); Check.equal("the page for an empty name", "form", c.book(request(""), new HashMap<String, Object>())); Check.equal("the page for a missing name", "form", c.book(request(null), new HashMap<String, Object>())); Check.equal("saved names", 0, s.saved.size()); });
        Check.run("full", () -> { Spy s = new Spy(0); Check.equal("the page when no seat is left", "full", new TicketController(s).book(request("Ravi"), new HashMap<String, Object>())); Check.equal("saved names", 0, s.saved.size()); });
    }
}
