import java.awt.event.*;
import javax.swing.*;

class CounterPanel extends JPanel {
    int tickets = 0;
    JLabel label = new JLabel("0 tickets, Rs 0");
    JButton plus = new JButton("+");
    JButton minus = new JButton("-");

    CounterPanel() {
        // 1. Add minus, label and plus to this panel.

        // 2. plus adds one ticket. minus takes one away, but never below 0.
        //    After each change, call showTotal().

    }

    /** One ticket costs Rs 150. */
    void showTotal() {
        // 3. Show for example "2 tickets, Rs 300".

    }
}
