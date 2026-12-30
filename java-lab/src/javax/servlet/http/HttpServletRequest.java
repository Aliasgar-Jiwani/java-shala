package javax.servlet.http;
public interface HttpServletRequest extends javax.servlet.ServletRequest {
    String getMethod();
    String getRequestURI();
    String getContextPath();
    String getServletPath();
    String getQueryString();
    String getHeader(String name);
    Cookie[] getCookies();
    HttpSession getSession();
    HttpSession getSession(boolean create);
}
