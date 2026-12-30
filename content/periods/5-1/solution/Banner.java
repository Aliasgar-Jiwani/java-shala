import java.applet.Applet;
import java.awt.*;

public class Banner extends Applet {
    String text;
    int starts;

    public void init() {
        setBackground(new Color(0xFFF4C2));
        text = "College Fest 2026";
        starts = 0;
    }

    public void start() {
        starts++;
        repaint();
    }

    public void paint(Graphics g) {
        g.setColor(new Color(0x24387F));
        g.setFont(new Font("SansSerif", Font.BOLD, 24));
        g.drawString(text, 30, 80);
        g.drawString("Shown " + starts + " times", 30, 110);
    }

    public void stop() {
        System.out.println("The user left the page");
    }
}
