import java.awt.*;
import java.awt.event.*;

public class Main {
    public static void main(String[] args) {
        final Frame frame = new Frame("Ticket counter");
        frame.add(new SellPanel());
        frame.addWindowListener(new WindowAdapter() {
            public void windowClosing(WindowEvent e) {
                frame.dispose();
            }
        });
        frame.setSize(300, 120);
        frame.setVisible(true);
    }
}
