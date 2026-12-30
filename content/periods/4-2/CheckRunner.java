import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-2. */
public class CheckRunner {
    static CounterPanel shown(int w, int h) {
        CounterPanel p = new CounterPanel();
        p.setSize(w, h);
        p.doLayout();
        p.buttons.doLayout();
        return p;
    }

    public static void main(String[] args) throws Exception {
        Check.run("top", () -> { CounterPanel p = shown(300, 200); Check.that(p.title.getY() < p.buttons.getY() && p.title.getWidth() > 250, "the title is at the top and as wide as the window", "it is at y = " + p.title.getY() + " and " + p.title.getWidth() + " wide"); });
        Check.run("bottom", () -> { CounterPanel p = shown(300, 200); Check.that(p.total.getY() > p.buttons.getY() && p.total.getWidth() > 250, "the total is at the bottom and as wide as the window", "it is at y = " + p.total.getY() + " and " + p.total.getWidth() + " wide"); });
        Check.run("grid", () -> { CounterPanel p = shown(300, 200); Component[] b = p.buttons.getComponents(); Check.that(b[2].getY() == b[0].getY() && b[3].getY() > b[0].getY() && b[3].getX() == b[0].getX(), "3 buttons in the first row and 3 in the second", "another arrangement"); });
        Check.run("grows", () -> { CounterPanel small = shown(300, 200), big = shown(600, 400); Check.that(big.buttons.getComponent(0).getWidth() > small.buttons.getComponent(0).getWidth() * 1.5, "the buttons grow with the window", "they stay the same size"); });
    }
}
