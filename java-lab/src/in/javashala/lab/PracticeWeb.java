package in.javashala.lab;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLStreamHandler;
import java.net.URLStreamHandlerFactory;
import java.net.UnknownHostException;
import java.util.HashMap;
import java.util.Map;

/** A small website, http://fest.college/, that lives in memory. URL and URLConnection work as usual. */
final class PracticeWeb {
    private static final Map<String, String[]> PAGES = new HashMap<String, String[]>();
    static {
        PAGES.put("/notice.txt", new String[] {"text/plain", "College Fest 2026\nDate: 14 March\nVenue: Main Ground\nSeats left: 42\n"});
        PAGES.put("/events.csv", new String[] {"text/csv", "Dance,120\nCoding,80\nDrama,150\n"});
        PAGES.put("/index.html", new String[] {"text/html", "<h1>College Fest 2026</h1>\n<p>Book your seat today.</p>\n"});
    }

    static void install() {
        try {
            URL.setURLStreamHandlerFactory(new URLStreamHandlerFactory() {
                public URLStreamHandler createURLStreamHandler(String protocol) {
                    if (!"http".equals(protocol)) return null;
                    return new URLStreamHandler() {
                        @Override protected URLConnection openConnection(URL u) { return new Page(u); }
                        @Override protected int getDefaultPort() { return 80; }
                    };
                }
            });
        } catch (Error alreadyInstalled) { /* same Java machine as the last run */ }
    }

    private static final class Page extends URLConnection {
        private byte[] body;
        private String type;

        Page(URL url) { super(url); }

        @Override public void connect() throws IOException {
            if (connected) return;
            if (!"fest.college".equals(url.getHost())) throw new UnknownHostException(url.getHost());
            String path = url.getPath().isEmpty() || "/".equals(url.getPath()) ? "/index.html" : url.getPath();
            String[] page = PAGES.get(path);
            if (page == null) throw new java.io.FileNotFoundException(url.toString());
            type = page[0];
            body = page[1].getBytes("UTF-8");
            connected = true;
        }

        @Override public InputStream getInputStream() throws IOException {
            connect();
            return new ByteArrayInputStream(body);
        }

        @Override public String getHeaderField(String name) {
            try { connect(); } catch (IOException e) { return null; }
            if ("content-type".equalsIgnoreCase(name)) return type;
            if ("content-length".equalsIgnoreCase(name)) return String.valueOf(body.length);
            return null;
        }
    }

    private PracticeWeb() { }
}
