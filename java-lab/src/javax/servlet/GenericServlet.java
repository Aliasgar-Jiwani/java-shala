package javax.servlet;
public abstract class GenericServlet implements Servlet, ServletConfig, java.io.Serializable {
    private transient ServletConfig config;
    public void init(ServletConfig config) throws ServletException { this.config = config; init(); }
    public void init() throws ServletException { }
    public void destroy() { }
    public abstract void service(ServletRequest request, ServletResponse response) throws ServletException, java.io.IOException;
    public ServletConfig getServletConfig() { return config; }
    public ServletContext getServletContext() { return config.getServletContext(); }
    public String getServletName() { return config.getServletName(); }
    public String getInitParameter(String name) { return config.getInitParameter(name); }
    public String getServletInfo() { return ""; }
    public void log(String message) { getServletContext().log(getServletName() + ": " + message); }
}
