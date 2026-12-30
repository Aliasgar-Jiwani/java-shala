import java.awt.*;
import java.awt.event.*;

class SellPanel extends Panel implements ActionListener {
    Button sell = new Button("Sell");
    Label count = new Label("Sold: 0     ");
    int sold = 0;

    SellPanel() {
        add(sell);
        add(count);
        // 1. Tell the button that this object listens to it.

    }

    public void actionPerformed(ActionEvent e) {
        // 2. Add 1 to sold, and show "Sold: 1" in the label.

    }
}
