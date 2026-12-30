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
        // 1. Add a tab "Bookings" with the table in a JScrollPane, and a tab "Summary" with summary.

        add(tabs);
    }

    void addBooking(String name, String type, int price) {
        // 2. Add a row to the model.
        // 3. Count the VIP and Normal rows, and show for example "VIP: 1, Normal: 2".

    }
}
