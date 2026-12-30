import in.javashala.lab.Check;
import javax.servlet.http.*;
import in.javashala.lab.PracticeServer;

/** Tests the student's code for period 5-7. */
public class CheckRunner {
    static PracticeServer server() { return new PracticeServer().add("/fest/cart", new CartServlet()); }

    public static void main(String[] args) throws Exception {
        Check.run("keeps", () -> { PracticeServer.Browser b = server().browser(); b.get("/fest/cart?add=Dance"); b.get("/fest/cart?add=Coding"); Check.contains(b.get("/fest/cart").body, "Your cart: 2", "[Dance, Coding]"); });
        Check.run("own", () -> { PracticeServer s = server(); PracticeServer.Browser aarti = s.browser(), rahul = s.browser(); aarti.get("/fest/cart?add=Dance"); rahul.get("/fest/cart?add=Drama"); Check.contains(aarti.get("/fest/cart").body, "[Dance]"); Check.contains(rahul.get("/fest/cart").body, "[Drama]"); });
        Check.run("clear", () -> { PracticeServer.Browser b = server().browser(); b.get("/fest/cart?add=Dance"); Check.contains(b.get("/fest/cart?clear=yes").body, "Your cart: 0"); Check.contains(b.get("/fest/cart").body, "Your cart: 0"); b.get("/fest/cart?add=Drama"); Check.contains(b.get("/fest/cart").body, "[Drama]"); });
    }
}
