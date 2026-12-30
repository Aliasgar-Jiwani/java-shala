import java.awt.*;
import javax.swing.*;

class CounterPanel extends JPanel {
    JLabel title = new JLabel("Choose a ticket", JLabel.CENTER);
    JPanel buttons = new JPanel();
    JLabel total = new JLabel("Total: Rs 0", JLabel.CENTER);

    CounterPanel() {
        String[] names = {"Dance", "Drama", "Music", "Coding", "Quiz", "Food"};
        for (String name : names) {
            buttons.add(new JButton(name));
        }
        // 1. Give buttons a grid of 2 rows and 3 columns.

        // 2. Give this panel a BorderLayout.
        // 3. Put title in the NORTH, buttons in the CENTER and total in the SOUTH.
        add(title);
        add(buttons);
        add(total);
    }
}
