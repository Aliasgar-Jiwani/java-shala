import java.awt.*;
import java.awt.event.*;

class SellPanel extends Panel implements ActionListener {
    Button sell = new Button("Sell");
    Label count = new Label("Sold: 0     ");
    int sold = 0;

    SellPanel() {
        add(sell);
        add(count);
        sell.addActionListener(this);
    }

    public void actionPerformed(ActionEvent e) {
        sold++;
        count.setText("Sold: " + sold);
    }
}
