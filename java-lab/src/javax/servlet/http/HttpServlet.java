package javax.servlet.http;
import java.io.IOException;
import javax.servlet.GenericServlet;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
public abstract class HttpServlet extends GenericServlet {
    protected void doGet(HttpServletRequest q, HttpServletResponse a) throws ServletException, IOException { a.sendError(405, "HTTP method GET is not supported by this URL"); }
    protected void doPost(HttpServletRequest q, HttpServletResponse a) throws ServletException, IOException { a.sendError(405, "HTTP method POST is not supported by this URL"); }
    protected void service(HttpServletRequest q, HttpServletResponse a) throws ServletException, IOException {
        if ("POST".equals(q.getMethod())) doPost(q, a); else doGet(q, a);
    }
    @Override public void service(ServletRequest q, ServletResponse a) throws ServletException, IOException {
        service((HttpServletRequest) q, (HttpServletResponse) a);
    }
}
