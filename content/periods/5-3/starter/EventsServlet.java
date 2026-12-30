import java.io.IOException;
import javax.servlet.http.*;

public class EventsServlet extends HttpServlet {
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("text/html");
        response.getWriter().println("<h1>Events</h1><ul><li>Dance</li><li>Coding</li></ul>"
                + "<p><a href='/fest/welcome'>Back</a></p>");
    }
}
