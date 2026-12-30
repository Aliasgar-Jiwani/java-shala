import javax.swing.*;

class Desk extends JDesktopPane {
    JInternalFrame sales = new JInternalFrame("Sales", true, true);
    JInternalFrame help = new JInternalFrame("Help", true, true);

    Desk() {
        sales.add(new JLabel("Sold today: 12"));
        sales.setSize(180, 80);
        sales.setLocation(10, 10);
        sales.setVisible(true);
        add(sales);

        help.add(new JLabel("Press Sell to sell a ticket"));
        help.setSize(200, 80);
        help.setLocation(90, 80);
        help.setVisible(true);
        add(help);
    }
}
