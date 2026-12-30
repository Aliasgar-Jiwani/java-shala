import in.javashala.lab.Check;
import java.applet.*;
import java.awt.*;

/** Tests the student's code for period 5-1. */
public class CheckRunner {
    /** Counts the coloured dots in a part of the picture that paint() makes. */
    static int ink(Banner b, int fromY, int toY) {
        java.awt.image.BufferedImage image = new java.awt.image.BufferedImage(300, 180, java.awt.image.BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 300, 180);
        b.paint(g);
        int dots = 0;
        for (int y = fromY; y < toY; y++) for (int x = 0; x < 300; x++) if ((image.getRGB(x, y) & 0xFFFFFF) != 0xFFFFFF) dots++;
        return dots;
    }

    public static void main(String[] args) throws Exception {
        Check.run("init", () -> { Banner b = new Banner(); b.init(); Check.equal("text after init()", "College Fest 2026", b.text); Check.equal("starts after init()", 0, b.starts); });
        Check.run("start", () -> { Banner b = new Banner(); b.init(); b.start(); b.stop(); b.start(); Check.equal("starts after two calls of start()", 2, b.starts); });
        Check.run("title", () -> { Banner b = new Banner(); b.init(); b.start(); Check.that(ink(b, 55, 84) > 200, "the fest name is drawn at y = 80", "that area is empty"); });
        Check.run("count", () -> { Banner b = new Banner(); b.init(); b.start(); Check.that(ink(b, 90, 114) > 100, "the second line is drawn at y = 110", "that area is empty"); });
    }
}
