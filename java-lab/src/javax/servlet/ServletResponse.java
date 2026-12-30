package javax.servlet;
public interface ServletResponse {
    void setContentType(String type);
    String getContentType();
    void setCharacterEncoding(String name);
    java.io.PrintWriter getWriter() throws java.io.IOException;
}
