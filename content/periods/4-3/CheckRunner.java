import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-3. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("parts", () -> Check.equal("the number of parts on the panel", 3, new CounterPanel().getComponentCount()));
        Check.run("plus", () -> { CounterPanel p = new CounterPanel(); p.plus.doClick(0); p.plus.doClick(0); Check.equal("the label after + +", "2 tickets, Rs 300", p.label.getText()); });
        Check.run("minus", () -> { CounterPanel p = new CounterPanel(); p.plus.doClick(0); p.plus.doClick(0); p.minus.doClick(0); Check.equal("the label after + + -", "1 tickets, Rs 150", p.label.getText()); });
        Check.run("zero", () -> { CounterPanel p = new CounterPanel(); p.minus.doClick(0); Check.equal("tickets after - on an empty counter", 0, p.tickets); p.plus.doClick(0); Check.equal("tickets after - and then +", 1, p.tickets); });
    }
}
