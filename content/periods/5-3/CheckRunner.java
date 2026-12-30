import in.javashala.lab.Check;
import javax.servlet.http.*;
import in.javashala.lab.PracticeServer;

/** Tests the student's code for period 5-3. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("reads", () -> PracticeServer.deploy("web.xml"));
        Check.run("welcome", () -> { PracticeServer.Reply r = PracticeServer.deploy("web.xml").browser().get("/fest/welcome"); Check.equal("the status of /fest/welcome", 200, r.status); });
        Check.run("events", () -> { PracticeServer.Reply r = PracticeServer.deploy("web.xml").browser().get("/fest/events"); Check.equal("the status of /fest/events", 200, r.status); Check.contains(r.body, "Coding"); });
    }
}
