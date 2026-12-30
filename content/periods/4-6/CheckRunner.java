import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-6. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("tabs", () -> { JTabbedPane t = Check.first(new BookingsView(), JTabbedPane.class); Check.equal("the number of tabs", 2, t.getTabCount()); Check.equal("the first tab", "Bookings", t.getTitleAt(0)); Check.equal("the second tab", "Summary", t.getTitleAt(1)); });
        Check.run("scroll", () -> { BookingsView v = new BookingsView(); Check.that(v.table.getParent() instanceof JViewport, "the table is inside a JScrollPane", v.table.getParent() == null ? "the table was not added" : "it was added without a JScrollPane"); });
        Check.run("rows", () -> { BookingsView v = new BookingsView(); v.addBooking("Ravi", "Normal", 150); v.addBooking("Meera", "VIP", 350); Check.equal("the number of rows", 2, v.table.getRowCount()); Check.equal("row 2, column Name", "Meera", v.table.getValueAt(1, 0)); Check.equal("row 2, column Price", 350, v.table.getValueAt(1, 2)); });
        Check.run("summary", () -> { BookingsView v = new BookingsView(); v.addBooking("A", "VIP", 350); v.addBooking("B", "Normal", 150); v.addBooking("C", "VIP", 350); Check.equal("the summary", "VIP: 2, Normal: 1", v.summary.getText()); });
    }
}
