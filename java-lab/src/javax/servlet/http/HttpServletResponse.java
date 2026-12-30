package javax.servlet.http;
public interface HttpServletResponse extends javax.servlet.ServletResponse {
    int SC_OK = 200, SC_BAD_REQUEST = 400, SC_FORBIDDEN = 403, SC_NOT_FOUND = 404, SC_INTERNAL_SERVER_ERROR = 500;
    void addCookie(Cookie cookie);
    void setHeader(String name, String value);
    void setStatus(int status);
    int getStatus();
    void sendError(int status) throws java.io.IOException;
    void sendError(int status, String message) throws java.io.IOException;
    void sendRedirect(String address) throws java.io.IOException;
    String encodeURL(String url);
}
