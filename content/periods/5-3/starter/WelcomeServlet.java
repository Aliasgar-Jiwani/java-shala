import java.io.IOException;
import javax.servlet.http.*;

public class WelcomeServlet extends HttpServlet {
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("text/html");
        response.getWriter().println("<h1>Welcome</h1><p><a href='/fest/events'>See all events</a></p>");
    }
}
