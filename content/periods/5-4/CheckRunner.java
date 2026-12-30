import in.javashala.lab.Check;
import javax.servlet.http.*;
import in.javashala.lab.PracticeServer;

/** Tests the student's code for period 5-4. */
public class CheckRunner {
    static PracticeServer server() { return new PracticeServer().add("/fest/hello", new HelloServlet()); }

    public static void main(String[] args) throws Exception {
        Check.run("type", () -> Check.equal("the content type", "text/html", server().browser().get("/fest/hello").type.split(";")[0].trim()));
        Check.run("title", () -> Check.contains(server().browser().get("/fest/hello").body, "<h1>Welcome to the College Fest</h1>"));
        Check.run("visits", () -> { PracticeServer s = server(); Check.contains(s.browser().get("/fest/hello").body, "Visits: 1"); s.browser().get("/fest/hello"); Check.contains(s.browser().get("/fest/hello").body, "Visits: 3"); });
    }
}
