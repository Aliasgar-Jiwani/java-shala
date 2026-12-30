import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.http.*;

public class HelloServlet extends HttpServlet {
    private int visits;

    public void init() {
        System.out.println("Servlet is ready");
    }

    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        // 1. Count this visit.
        // 2. Set the content type to "text/html".
        // 3. Get the writer, and print:
        //    <h1>Welcome to the College Fest</h1>
        //    <p>Visits: 1</p>       (use the real number)

    }

    public void destroy() {
        System.out.println("Servlet is closed");
    }
}
