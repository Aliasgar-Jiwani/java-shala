package javax.servlet;
public interface ServletContext {
    Object getAttribute(String name);
    void setAttribute(String name, Object value);
    void removeAttribute(String name);
    String getContextPath();
    String getServerInfo();
    void log(String message);
}
