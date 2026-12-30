import in.javashala.lab.Check;
import javax.servlet.http.*;
import in.javashala.lab.PracticeServer;

/** Tests the student's code for period 5-6. */
public class CheckRunner {
    static PracticeServer.Browser browser() { return new PracticeServer().add("/fest/home", new HomeServlet()).browser(); }

    public static void main(String[] args) throws Exception {
        Check.run("first", () -> { PracticeServer.Reply r = browser().get("/fest/home"); Check.equal("the status of the first visit, without cookies", 200, r.status); Check.contains(r.body, "<form"); });
        Check.run("cookie", () -> { PracticeServer.Browser b = browser(); b.get("/fest/home?student=Zoya"); Check.equal("the cookie student in the browser", "Zoya", b.cookies.get("student")); });
        Check.run("back", () -> { PracticeServer.Browser b = browser(); b.get("/fest/home?student=Zoya"); Check.contains(b.get("/fest/home").body, "Welcome back, Zoya"); });
        Check.run("name", () -> { PracticeServer.Browser b = browser(); b.cookies.put("colour", "blue"); Check.contains(b.get("/fest/home").body, "<form"); b.cookies.put("student", "Ravi"); b.cookies.put("theme", "dark"); Check.contains(b.get("/fest/home").body, "Welcome back, Ravi"); });
    }
}
