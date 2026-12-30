package in.javashala.lab;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.io.UnsupportedEncodingException;
import java.net.URLDecoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.servlet.ServletConfig;
import javax.servlet.ServletContext;
import javax.servlet.http.Cookie;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

/**
 * A tiny servlet container. It creates each servlet once, calls init() before the first request,
 * service() for each request and destroy() at the end, as Tomcat does.
 */
public final class PracticeServer {
    static Events events;
    static String control = "/str", nonce = "";
    static volatile boolean closing;

    private final Map<String, HttpServlet> servlets = new LinkedHashMap<String, HttpServlet>();
    private final Map<String, Boolean> started = new HashMap<String, Boolean>();
    private final Map<String, Session> sessions = new HashMap<String, Session>();
    private final Context context = new Context();
    private int nextSession = 1;

    /** Connects an address, such as "/fest/book", to a servlet. */
    public PracticeServer add(String address, HttpServlet servlet) {
        servlets.put(address, servlet);
        return this;
    }

    /** Reads the servlet and servlet-mapping parts of a web.xml file. The site's name is "/fest". */
    public static PracticeServer deploy(String webXml) throws Exception {
        String xml = LabFiles.get(webXml).replaceAll("(?s)<!--.*?-->", "");
        Map<String, String> classes = new HashMap<String, String>();
        for (String part : parts(xml, "servlet")) classes.put(one(part, "servlet-name"), one(part, "servlet-class"));
        PracticeServer server = new PracticeServer();
        for (String part : parts(xml, "servlet-mapping")) {
            String name = one(part, "servlet-name"), pattern = one(part, "url-pattern");
            if (!classes.containsKey(name)) throw new IllegalArgumentException("web.xml: servlet-mapping uses the name \"" + name + "\", but no servlet has that name");
            if (!pattern.startsWith("/")) throw new IllegalArgumentException("web.xml: url-pattern must start with /");
            Class<?> type = Class.forName(classes.get(name), true, Thread.currentThread().getContextClassLoader());
            java.lang.reflect.Constructor<?> make = type.getDeclaredConstructor();
            make.setAccessible(true);
            server.add("/fest" + pattern, (HttpServlet) make.newInstance());
        }
        return server;
    }

    private static List<String> parts(String xml, String tag) {
        List<String> all = new ArrayList<String>();
        Matcher m = Pattern.compile("(?s)<" + tag + ">(.*?)</" + tag + ">").matcher(xml);
        while (m.find()) all.add(m.group(1));
        return all;
    }

    private static String one(String xml, String tag) {
        List<String> all = parts(xml, tag);
        if (all.isEmpty()) throw new IllegalArgumentException("web.xml: <" + tag + "> is missing");
        return all.get(0).trim();
    }

    /** Opens the site in the practice browser and answers requests until the student presses Stop. */
    public void open(String address) throws Exception {
        Browser browser = browser();
        System.out.println("Practice server started: http://localhost:8080" + address);
        events.send("server", "address", address);
        for (int n = 1; !closing; ) {
            File file = new File(control, "request-" + nonce + "-" + n);
            if (!file.exists()) { try { Thread.sleep(60); } catch (InterruptedException e) { break; } continue; }
            n++;
            byte[] bytes = new byte[65536];
            FileInputStream in = new FileInputStream(file);
            int length = 0;
            for (int r; (r = in.read(bytes, length, bytes.length - length)) > 0; ) length += r;
            in.close();
            String[] lines = new String(bytes, 0, length, "UTF-8").split("\n", 3);
            if ("FORGET".equals(lines[0])) { browser.cookies.clear(); browser.show(new Reply(200, "", "text/html"), lines[1]); continue; }
            browser.show(browser.send(lines[0], lines[1], lines.length > 2 ? lines[2] : ""), lines[1]);
        }
        close();
    }

    /** Calls destroy() on the servlets that were started. */
    public void close() {
        for (Map.Entry<String, HttpServlet> s : servlets.entrySet()) if (started.containsKey(s.getKey())) s.getValue().destroy();
        started.clear();
    }

    public Browser browser() { return new Browser(); }

    public static final class Reply {
        public final int status;
        public final String body, type;
        public String location;
        Reply(int status, String body, String type) { this.status = status; this.body = body; this.type = type; }
    }

    /** One browser with its own cookies. Checks can open two, to act as two students. */
    public final class Browser {
        public final Map<String, String> cookies = new LinkedHashMap<String, String>();

        public Reply get(String address) throws Exception { return send("GET", address, ""); }
        public Reply post(String address, String form) throws Exception { return send("POST", address, form); }

        Reply send(String method, String address, String form) throws Exception {
            for (int hop = 0; hop < 5; hop++) {
                Reply reply = answer(this, method, address, form);
                if (reply.location == null) return reply;
                address = reply.location.startsWith("/") ? reply.location : address.replaceAll("[^/]*$", "") + reply.location;
                method = "GET";
                form = "";
            }
            return new Reply(500, "Too many redirects", "text/html");
        }

        void show(Reply reply, String address) {
            StringBuilder jar = new StringBuilder(), store = new StringBuilder();
            for (Map.Entry<String, String> c : cookies.entrySet()) jar.append(c.getKey()).append(" = ").append(c.getValue()).append('\n');
            for (Session s : sessions.values()) store.append(s.id).append(": ").append(s.values).append('\n');
            events.send("reply", "status", String.valueOf(reply.status), "body", reply.body, "contentType", reply.type,
                    "address", address, "cookies", jar.toString(), "sessions", store.toString());
        }
    }

    private Reply answer(Browser browser, String method, String address, String form) throws Exception {
        int q = address.indexOf('?');
        String path = q < 0 ? address : address.substring(0, q), query = q < 0 ? null : address.substring(q + 1);
        HttpServlet servlet = servlets.get(path);
        if (servlet == null) return new Reply(404, "<h1>404</h1><p>No servlet answers " + path + "</p>", "text/html");
        Response response = new Response(browser);
        try {
            if (!started.containsKey(path)) {
                servlet.init(new Config(servlet.getClass().getSimpleName()));
                started.put(path, true);
            }
            servlet.service(new Request(browser, response, method, path, query, form), response);
        } catch (ThreadDeath stop) {
            throw stop;
        } catch (Throwable problem) {
            StackTraceElement at = null;
            for (StackTraceElement e : problem.getStackTrace()) if (at == null && e.getClassName().equals(servlet.getClass().getName())) at = e;
            System.out.println("Servlet error: " + problem + (at == null ? "" : " (" + at.getFileName() + ", line " + at.getLineNumber() + ")"));
            return new Reply(500, "<h1>500</h1><p>The servlet ended with " + problem.toString().replace("<", "&lt;") + "</p>", "text/html");
        }
        response.writer.flush();
        Reply reply = new Reply(response.status, response.text.toString(), response.type == null ? "text/plain" : response.type);
        reply.location = response.location;
        return reply;
    }

    private static Map<String, String[]> parse(String query, String form) throws UnsupportedEncodingException {
        Map<String, String[]> all = new LinkedHashMap<String, String[]>();
        for (String part : ((query == null ? "" : query) + "&" + form).split("&")) {
            if (part.isEmpty()) continue;
            int eq = part.indexOf('=');
            String name = URLDecoder.decode(eq < 0 ? part : part.substring(0, eq), "UTF-8");
            String value = eq < 0 ? "" : URLDecoder.decode(part.substring(eq + 1).trim(), "UTF-8");
            String[] old = all.get(name), now = new String[old == null ? 1 : old.length + 1];
            if (old != null) System.arraycopy(old, 0, now, 0, old.length);
            now[now.length - 1] = value;
            all.put(name, now);
        }
        return all;
    }

    private final class Config implements ServletConfig {
        private final String name;
        Config(String name) { this.name = name; }
        public String getServletName() { return name; }
        public ServletContext getServletContext() { return context; }
        public String getInitParameter(String key) { return null; }
    }

    private static final class Context implements ServletContext {
        private final Map<String, Object> values = new HashMap<String, Object>();
        public Object getAttribute(String name) { return values.get(name); }
        public void setAttribute(String name, Object value) { values.put(name, value); }
        public void removeAttribute(String name) { values.remove(name); }
        public String getContextPath() { return "/fest"; }
        public String getServerInfo() { return "JavaShala practice server"; }
        public void log(String message) { System.out.println(message); }
    }

    private final class Session implements HttpSession {
        final String id;
        final Map<String, Object> values = new LinkedHashMap<String, Object>();
        boolean fresh = true;
        int limit = 1800;
        Session(String id) { this.id = id; }
        public String getId() { return id; }
        public boolean isNew() { return fresh; }
        public Object getAttribute(String name) { return values.get(name); }
        public void setAttribute(String name, Object value) { values.put(name, value); }
        public void removeAttribute(String name) { values.remove(name); }
        public Enumeration<String> getAttributeNames() { return Collections.enumeration(values.keySet()); }
        public void setMaxInactiveInterval(int seconds) { limit = seconds; }
        public int getMaxInactiveInterval() { return limit; }
        public void invalidate() { sessions.remove(id); }
    }

    private final class Request implements HttpServletRequest {
        private final Browser browser;
        private final Response response;
        private final String method, path, query;
        private final Map<String, String[]> values;
        private final Map<String, Object> attributes = new HashMap<String, Object>();
        private Session session;

        Request(Browser browser, Response response, String method, String path, String query, String form) throws UnsupportedEncodingException {
            this.browser = browser;
            this.response = response;
            this.method = method;
            this.path = path;
            this.query = query;
            values = parse(query, "POST".equals(method) ? form : "");
        }
        public String getParameter(String name) { String[] v = values.get(name); return v == null ? null : v[0]; }
        public String[] getParameterValues(String name) { return values.get(name); }
        public Enumeration<String> getParameterNames() { return Collections.enumeration(values.keySet()); }
        public Map<String, String[]> getParameterMap() { return values; }
        public Object getAttribute(String name) { return attributes.get(name); }
        public void setAttribute(String name, Object value) { attributes.put(name, value); }
        public String getRemoteAddr() { return "127.0.0.1"; }
        public String getServerName() { return "localhost"; }
        public int getServerPort() { return 8080; }
        public void setCharacterEncoding(String name) { }
        public String getMethod() { return method; }
        public String getRequestURI() { return path; }
        public String getContextPath() { return "/fest"; }
        public String getServletPath() { return path.startsWith("/fest") ? path.substring(5) : path; }
        public String getQueryString() { return query; }
        public String getHeader(String name) { return "user-agent".equalsIgnoreCase(name) ? "JavaShala practice browser" : null; }
        public Cookie[] getCookies() {
            if (browser.cookies.isEmpty()) return null;
            List<Cookie> all = new ArrayList<Cookie>();
            for (Map.Entry<String, String> c : browser.cookies.entrySet()) all.add(new Cookie(c.getKey(), c.getValue()));
            return all.toArray(new Cookie[0]);
        }
        public HttpSession getSession() { return getSession(true); }
        public HttpSession getSession(boolean create) {
            if (session != null && sessions.containsKey(session.id)) return session;
            session = sessions.get(browser.cookies.get("JSESSIONID"));
            if (session != null) session.fresh = false;
            else if (create) {
                session = new Session("S" + nextSession++);
                sessions.put(session.id, session);
                browser.cookies.put("JSESSIONID", session.id);
            }
            return session;
        }
    }

    private static final class Response implements HttpServletResponse {
        private final Browser browser;
        final StringWriter text = new StringWriter();
        final PrintWriter writer = new PrintWriter(text);
        String type, location;
        int status = 200;
        Response(Browser browser) { this.browser = browser; }
        public void setContentType(String type) { this.type = type; }
        public String getContentType() { return type; }
        public void setCharacterEncoding(String name) { }
        public PrintWriter getWriter() { return writer; }
        public void addCookie(Cookie c) {
            if (c.getMaxAge() == 0) browser.cookies.remove(c.getName()); else browser.cookies.put(c.getName(), c.getValue());
        }
        public void setHeader(String name, String value) { }
        public void setStatus(int status) { this.status = status; }
        public int getStatus() { return status; }
        public void sendError(int status) { sendError(status, ""); }
        public void sendError(int status, String message) {
            this.status = status;
            type = "text/html";
            text.getBuffer().setLength(0);
            writer.print("<h1>" + status + "</h1><p>" + message + "</p>");
        }
        public void sendRedirect(String address) { location = address; }
        public String encodeURL(String url) { return url; }
    }
}
