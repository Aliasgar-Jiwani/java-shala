package javax.servlet;
public interface Servlet {
    void init(ServletConfig config) throws ServletException;
    ServletConfig getServletConfig();
    void service(ServletRequest request, ServletResponse response) throws ServletException, java.io.IOException;
    String getServletInfo();
    void destroy();
}
