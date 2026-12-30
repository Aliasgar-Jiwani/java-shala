import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.http.*;

public class HelloServlet extends HttpServlet {
    private int visits;

    public void init() {
        System.out.println("Servlet is ready");
    }

    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        synchronized (this) {
            visits++;
        }
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();
        out.println("<h1>Welcome to the College Fest</h1>");
        out.println("<p>Visits: " + visits + "</p>");
    }

    public void destroy() {
        System.out.println("Servlet is closed");
    }
}
