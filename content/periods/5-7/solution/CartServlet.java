import java.io.IOException;
import java.io.PrintWriter;
import java.util.ArrayList;
import java.util.List;
import javax.servlet.http.*;

public class CartServlet extends HttpServlet {
    @SuppressWarnings("unchecked")
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        // 1. Get the session. Read the list "cart" from it.
        //    If there is none, make a new list and store it in the session.
        HttpSession session = request.getSession();
        List<String> cart = (List<String>) session.getAttribute("cart");
        if (cart == null) {
            cart = new ArrayList<String>();
            session.setAttribute("cart", cart);
        }

        String add = request.getParameter("add");
        if (add != null) {
            cart.add(add);
        }
        if (request.getParameter("clear") != null) {
            session.invalidate();
            cart = new ArrayList<String>();
        }

        response.setContentType("text/html");
        PrintWriter out = response.getWriter();
        out.println("<h1>Your cart: " + cart.size() + "</h1>");
        out.println("<p>" + cart + "</p>");
        for (String event : new String[] {"Dance", "Drama", "Coding"}) {
            out.println("<a href='/fest/cart?add=" + event + "'>Add " + event + "</a> ");
        }
        out.println("<p><a href='/fest/cart?clear=yes'>Empty the cart</a></p>");
    }
}
