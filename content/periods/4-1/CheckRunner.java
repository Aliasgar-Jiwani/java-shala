import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-1. */
public class CheckRunner {
    static void press(SellPanel p) {
        ActionEvent e = new ActionEvent(p.sell, ActionEvent.ACTION_PERFORMED, "Sell");
        for (ActionListener l : p.sell.getActionListeners()) l.actionPerformed(e);
    }

    public static void main(String[] args) throws Exception {
        Check.run("listener", () -> Check.equal("the number of listeners on the button", 1, new SellPanel().sell.getActionListeners().length));
        Check.run("one", () -> { SellPanel p = new SellPanel(); press(p); Check.equal("the label after one press", "Sold: 1", p.count.getText().trim()); });
        Check.run("three", () -> { SellPanel p = new SellPanel(); press(p); press(p); press(p); Check.equal("the label after three presses", "Sold: 3", p.count.getText().trim()); });
    }
}
