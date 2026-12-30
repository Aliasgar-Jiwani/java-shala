import java.awt.event.*;
import javax.swing.*;

class CounterMenu {
    int sold = 12;
    JMenuItem newDay = new JMenuItem("New day");
    JMenuItem about = new JMenuItem("About");
    JButton total = new JButton("Total");
    Messages messages;

    CounterMenu(Messages messages) {
        this.messages = messages;
        about.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                CounterMenu.this.messages.tell("Fest counter 1.0");
            }
        });
        // 1. total tells "Sold today: 12" (use the real number).

        // 2. newDay asks "Clear all sales?". Only if the answer is yes, set sold to 0.

    }

    JMenuBar menuBar() {
        JMenuBar bar = new JMenuBar();
        // 3. Make a JMenu "Counter" with newDay and about, and add it to the bar.

        return bar;
    }

    JToolBar toolBar() {
        JToolBar bar = new JToolBar();
        bar.add(total);
        return bar;
    }
}
