import in.javashala.lab.Check;
import javax.servlet.http.*;
import in.javashala.lab.PracticeServer;
import java.util.regex.*;

/** Tests the student's code for period 5-5. */
public class CheckRunner {
    /** Reads the names of the form's fields and fills them in, as a browser does. */
    static String[] fields(PracticeServer.Browser b) throws Exception {
        String html = b.get("/fest/book").body;
        String[] names = {"", ""};
        Matcher input = Pattern.compile("<input[^>]*\\bname\\s*=\\s*['\"]([^'\"]+)").matcher(html);
        if (input.find()) names[0] = input.group(1);
        Matcher select = Pattern.compile("<select[^>]*\\bname\\s*=\\s*['\"]([^'\"]+)").matcher(html);
        if (select.find()) names[1] = select.group(1);
        return names;
    }
    static String submit(String name, String type) throws Exception {
        PracticeServer.Browser b = new PracticeServer().add("/fest/book", new BookServlet()).browser();
        String[] f = fields(b);
        return b.post("/fest/book", (f[0].isEmpty() ? "" : f[0] + "=" + name) + (f[1].isEmpty() ? "" : "&" + f[1] + "=" + type)).body;
    }

    public static void main(String[] args) throws Exception {
        Check.run("sent", () -> { String[] f = fields(new PracticeServer().add("/fest/book", new BookServlet()).browser()); Check.that(!f[0].isEmpty(), "the name field has a name attribute", "the browser does not send this field"); });
        Check.run("student", () -> { String page = submit("Aarti", "VIP"); Check.that(page.contains("Aarti"), "the answer shows Aarti", page.replaceAll("<[^>]+>", " ").trim()); });
        Check.run("type", () -> { String page = submit("Aarti", "VIP"); Check.that(page.contains("VIP"), "the answer shows VIP", page.replaceAll("<[^>]+>", " ").trim()); });
        Check.run("empty", () -> Check.contains(submit("", "Normal"), "Please write your name"));
    }
}
