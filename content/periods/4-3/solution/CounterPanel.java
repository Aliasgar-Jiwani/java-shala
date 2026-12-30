import java.awt.event.*;
import javax.swing.*;

class CounterPanel extends JPanel {
    int tickets = 0;
    JLabel label = new JLabel("0 tickets, Rs 0");
    JButton plus = new JButton("+");
    JButton minus = new JButton("-");

    CounterPanel() {
        add(minus);
        add(label);
        add(plus);
        plus.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                tickets++;
                showTotal();
            }
        });
        minus.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                if (tickets > 0) tickets--;
                showTotal();
            }
        });
    }

    /** One ticket costs Rs 150. */
    void showTotal() {
        label.setText(tickets + " tickets, Rs " + tickets * 150);
    }
}
