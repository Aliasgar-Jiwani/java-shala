import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.http.*;

public class BookServlet extends HttpServlet {
    /** Shows the form. */
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();
        out.println("<h1>Book a ticket</h1>");
        out.println("<form method='post' action='/fest/book'>");
        out.println("<label>Name <input name='student'></label>");
        out.println("<label>Ticket <select name='type'><option>Normal</option><option>VIP</option></select></label>");
        out.println("<button>Book</button>");
        out.println("</form>");
    }

    /** Answers the form. */
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String student = request.getParameter("student");
        String type = request.getParameter("type");
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();
        if (student != null && student.trim().isEmpty()) {
            out.println("<p>Please write your name.</p>");
        } else {
            out.println("<p>" + student + " booked a " + type + " ticket.</p>");
        }
        out.println("<p><a href='/fest/book'>Book another ticket</a></p>");
    }
}
