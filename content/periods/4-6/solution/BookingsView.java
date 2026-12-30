import java.awt.*;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

class BookingsView extends JPanel {
    DefaultTableModel model = new DefaultTableModel(new String[] {"Name", "Type", "Price"}, 0);
    JTable table = new JTable(model);
    JLabel summary = new JLabel("VIP: 0, Normal: 0", JLabel.CENTER);

    BookingsView() {
        setLayout(new BorderLayout());
        JTabbedPane tabs = new JTabbedPane();
        tabs.addTab("Bookings", new JScrollPane(table));
        tabs.addTab("Summary", summary);
        add(tabs);
    }

    void addBooking(String name, String type, int price) {
        model.addRow(new Object[] {name, type, price});
        int vip = 0;
        for (int row = 0; row < model.getRowCount(); row++) {
            if (model.getValueAt(row, 1).equals("VIP")) vip++;
        }
        summary.setText("VIP: " + vip + ", Normal: " + (model.getRowCount() - vip));
    }
}
