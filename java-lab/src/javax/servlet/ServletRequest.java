package javax.servlet;
public interface ServletRequest {
    String getParameter(String name);
    String[] getParameterValues(String name);
    java.util.Enumeration<String> getParameterNames();
    java.util.Map<String, String[]> getParameterMap();
    Object getAttribute(String name);
    void setAttribute(String name, Object value);
    String getRemoteAddr();
    String getServerName();
    int getServerPort();
    void setCharacterEncoding(String name) throws java.io.UnsupportedEncodingException;
}
