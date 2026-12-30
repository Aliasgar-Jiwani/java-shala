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
        buttons.setLayout(new GridLayout(2, 3));

        setLayout(new BorderLayout());
        add(title, BorderLayout.NORTH);
        add(buttons, BorderLayout.CENTER);
        add(total, BorderLayout.SOUTH);
    }
}
