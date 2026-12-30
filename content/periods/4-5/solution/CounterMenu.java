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
        total.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                CounterMenu.this.messages.tell("Sold today: " + sold);
            }
        });
        newDay.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                if (CounterMenu.this.messages.ask("Clear all sales?")) {
                    sold = 0;
                }
            }
        });
    }

    JMenuBar menuBar() {
        JMenuBar bar = new JMenuBar();
        JMenu menu = new JMenu("Counter");
        menu.add(newDay);
        menu.add(about);
        bar.add(menu);
        return bar;
    }

    JToolBar toolBar() {
        JToolBar bar = new JToolBar();
        bar.add(total);
        return bar;
    }
}
