import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.http.*;

public class HomeServlet extends HttpServlet {
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();

        String typed = request.getParameter("student");
        if (typed != null && !typed.trim().isEmpty()) {
            Cookie cookie = new Cookie("student", typed.trim());
            cookie.setMaxAge(7 * 24 * 60 * 60);
            response.addCookie(cookie);
            out.println("<h1>Welcome, " + typed + "</h1>");
            out.println("<p><a href='/fest/home'>Open the page again</a></p>");
            return;
        }

        String known = null;
        Cookie[] all = request.getCookies();
        if (all != null) {
            for (Cookie c : all) {
                if (c.getName().equals("student")) {
                    known = c.getValue();
                }
            }
        }
        if (known != null) {
            out.println("<h1>Welcome back, " + known + "</h1>");
        } else {
            out.println("<form action='/fest/home'>Your name <input name='student'> <button>Save</button></form>");
        }
    }
}
