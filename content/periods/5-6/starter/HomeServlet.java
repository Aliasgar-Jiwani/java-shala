import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.http.*;

public class HomeServlet extends HttpServlet {
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();

        String typed = request.getParameter("student");
        if (typed != null && !typed.trim().isEmpty()) {
            // 1. Make a cookie "student" with this name. Keep it for 7 days, and add it to the response.

            out.println("<h1>Welcome, " + typed + "</h1>");
            out.println("<p><a href='/fest/home'>Open the page again</a></p>");
            return;
        }

        String known = null;
        // 2. Look through request.getCookies() for the name "student".
        //    Remember: the array can be null.

        if (known != null) {
            out.println("<h1>Welcome back, " + known + "</h1>");
        } else {
            out.println("<form action='/fest/home'>Your name <input name='student'> <button>Save</button></form>");
        }
    }
}
