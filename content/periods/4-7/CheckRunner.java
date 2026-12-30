import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-7. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("sales", () -> { Desk d = new Desk(); Check.that(d.sales.getWidth() >= 80 && d.sales.getHeight() >= 40, "the Sales window is at least 80 x 40", "it is " + d.sales.getWidth() + " x " + d.sales.getHeight()); Check.that(d.sales.isVisible(), "the Sales window is visible", "it is hidden"); });
        Check.run("help", () -> { Desk d = new Desk(); Check.that(d.help.isVisible(), "the Help window is visible", "it is hidden"); Check.that(d.help.getWidth() >= 80, "the Help window has a size", "its width is " + d.help.getWidth()); });
        Check.run("both", () -> Check.equal("the number of windows on the desk", 2, new Desk().getAllFrames().length));
    }
}
