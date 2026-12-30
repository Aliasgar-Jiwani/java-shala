package in.javashala.lab;

import java.applet.Applet;
import java.applet.AppletContext;
import java.applet.AppletStub;
import java.applet.AudioClip;
import java.awt.BorderLayout;
import java.awt.Dimension;
import java.awt.Frame;
import java.awt.Image;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.net.URL;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/** Does the job the old browser plug-in did: init, start, stop, destroy, and parameters. */
public final class AppletHost {
    /** Values that would come from PARAM tags. Set before the applet starts. */
    public static final Map<String, String> PARAMETERS = new HashMap<String, String>();

    private static int width = 300, height = 180;

    /** Reads the APPLET tag of a page, as an old browser did, and shows that applet. */
    static void showPage(String html, ClassLoader loader) throws ClassNotFoundException, IllegalAccessException {
        String page = html.replaceAll("(?s)<!--.*?-->", "");
        java.util.regex.Matcher tag = java.util.regex.Pattern.compile("(?is)<applet([^>]*)>(.*?)</applet>").matcher(page);
        if (!tag.find()) throw new IllegalStateException("The page has no <applet> ... </applet> tag");
        String code = attribute(tag.group(1), "code");
        if (code == null) throw new IllegalStateException("The applet tag needs code=\"Name.class\"");
        if (attribute(tag.group(1), "width") != null) width = Integer.parseInt(attribute(tag.group(1), "width"));
        if (attribute(tag.group(1), "height") != null) height = Integer.parseInt(attribute(tag.group(1), "height"));
        PARAMETERS.clear();
        java.util.regex.Matcher param = java.util.regex.Pattern.compile("(?i)<param([^>]*)>").matcher(tag.group(2));
        while (param.find()) PARAMETERS.put(String.valueOf(attribute(param.group(1), "name")).toLowerCase(), attribute(param.group(1), "value"));
        show(Class.forName(code.replaceAll("(?i)\\.class$", ""), true, loader));
    }

    /** Used by checks: an applet with its stub and parameters, but without a window. */
    public static Applet prepare(Applet applet, String... namesAndValues) {
        PARAMETERS.clear();
        for (int i = 0; i + 1 < namesAndValues.length; i += 2) PARAMETERS.put(namesAndValues[i].toLowerCase(), namesAndValues[i + 1]);
        applet.setStub(new Stub(applet, null));
        return applet;
    }

    /** The value of one PARAM tag in a page, or null. */
    public static String param(String html, String name) {
        java.util.regex.Matcher p = java.util.regex.Pattern.compile("(?i)<param([^>]*)>").matcher(html.replaceAll("(?s)<!--.*?-->", ""));
        while (p.find()) if (name.equalsIgnoreCase(attribute(p.group(1), "name"))) return attribute(p.group(1), "value");
        return null;
    }

    private static String attribute(String text, String name) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?i)\\b" + name + "\\s*=\\s*(\"([^\"]*)\"|([^\\s>]+))").matcher(text);
        return !m.find() ? null : m.group(2) != null ? m.group(2) : m.group(3);
    }

    static void show(Class<?> type) throws IllegalAccessException {
        final Applet applet;
        try {
            java.lang.reflect.Constructor<?> make = type.getDeclaredConstructor();
            make.setAccessible(true);
            applet = (Applet) make.newInstance();
        } catch (IllegalAccessException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("The applet class needs a public constructor without parameters");
        }
        final Frame frame = new Frame(type.getSimpleName());
        applet.setStub(new Stub(applet, frame));
        applet.setPreferredSize(new Dimension(width, height));
        frame.add(applet, BorderLayout.CENTER);
        frame.addWindowListener(new WindowAdapter() {
            @Override public void windowClosing(WindowEvent e) {
                applet.stop();
                applet.destroy();
                frame.dispose();
            }
        });
        applet.init();
        frame.pack();
        frame.setVisible(true);
        applet.start();
    }

    private static final class Stub implements AppletStub, AppletContext {
        private final Applet applet;
        private final Frame frame;

        Stub(Applet applet, Frame frame) {
            this.applet = applet;
            this.frame = frame;
        }

        public boolean isActive() { return frame != null && frame.isShowing(); }
        public URL getDocumentBase() { return url("http://localhost/fest/index.html"); }
        public URL getCodeBase() { return url("http://localhost/fest/"); }
        public String getParameter(String name) { return PARAMETERS.get(name.toLowerCase()); }
        public AppletContext getAppletContext() { return this; }
        public void appletResize(int width, int height) {
            applet.setPreferredSize(new Dimension(width, height));
            if (frame != null) frame.pack();
        }

        public AudioClip getAudioClip(URL url) { return null; }
        public Image getImage(URL url) { return java.awt.Toolkit.getDefaultToolkit().getImage(url); }
        public Applet getApplet(String name) { return null; }
        public Enumeration<Applet> getApplets() { return Collections.enumeration(Collections.singleton(applet)); }
        public void showDocument(URL url) { System.out.println("Browser opens: " + url); }
        public void showDocument(URL url, String target) { System.out.println("Browser opens: " + url + " in " + target); }
        public void showStatus(String status) { System.out.println("Status bar: " + status); }
        public void setStream(String key, InputStream stream) { }
        public InputStream getStream(String key) { return null; }
        public Iterator<String> getStreamKeys() { return Collections.<String>emptyList().iterator(); }

        private static URL url(String text) {
            try {
                return new URL(text);
            } catch (MalformedURLException impossible) {
                throw new IllegalStateException(impossible);
            }
        }
    }
}
