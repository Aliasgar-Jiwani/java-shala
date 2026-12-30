import java.applet.Applet;
import java.awt.*;

public class Banner extends Applet {
    String text;
    int starts;

    public void init() {
        setBackground(new Color(0xFFF4C2));
        // 1. Set text to "College Fest 2026" and starts to 0.

    }

    public void start() {
        // 2. Add 1 to starts, and ask for a new drawing with repaint().

    }

    public void paint(Graphics g) {
        g.setColor(new Color(0x24387F));
        g.setFont(new Font("SansSerif", Font.BOLD, 24));
        // 3. Draw text at x = 30, y = 80. Below it, at y = 110, draw "Shown 1 times".

    }

    public void stop() {
        System.out.println("The user left the page");
    }
}
