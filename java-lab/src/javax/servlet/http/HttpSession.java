package javax.servlet.http;
public interface HttpSession {
    String getId();
    boolean isNew();
    Object getAttribute(String name);
    void setAttribute(String name, Object value);
    void removeAttribute(String name);
    java.util.Enumeration<String> getAttributeNames();
    void setMaxInactiveInterval(int seconds);
    int getMaxInactiveInterval();
    void invalidate();
}
