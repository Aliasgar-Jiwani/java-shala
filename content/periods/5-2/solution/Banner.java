import java.applet.Applet;
import java.awt.*;
import java.net.*;

public class Banner extends Applet {
    String text;

    public void init() {
        setBackground(new Color(0xFFF4C2));
        text = getParameter("text");
        if (text == null) {
            text = "College Fest";
        }
    }

    public void paint(Graphics g) {
        g.setFont(new Font("SansSerif", Font.BOLD, 20));
        g.drawString(String.valueOf(text), 20, 80);
    }

    /** Opens events.html, which is next to the page of this applet. */
    void openEvents() throws MalformedURLException {
        URL page = new URL(getDocumentBase(), "events.html");
        getAppletContext().showDocument(page);
    }
}
