import java.awt.BorderLayout;
import javax.swing.*;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(new Runnable() {
            public void run() {
                JFrame frame = new JFrame("Ticket counter");
                Messages messages = new Messages();
                messages.parent = frame;
                CounterMenu menu = new CounterMenu(messages);
                frame.setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE);
                frame.setJMenuBar(menu.menuBar());
                frame.add(menu.toolBar(), BorderLayout.NORTH);
                frame.setSize(330, 220);
                frame.setVisible(true);
            }
        });
    }
}
