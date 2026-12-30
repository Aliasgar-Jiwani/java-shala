import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-4. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("scroll", () -> { BookingForm f = new BookingForm(); Container up = f.bookings.getParent(); Check.that(up instanceof JViewport && SwingUtilities.isDescendingFrom(f.bookings, f), "the text area is inside a JScrollPane on the form", up == null ? "it was not added" : "it was added without a JScrollPane"); });
        Check.run("book", () -> { BookingForm f = new BookingForm(); f.name.setText("Aarti"); f.type.setSelectedItem("VIP"); f.event.setSelectedIndex(1); f.book.doClick(0); Check.equal("the text after one booking", "Aarti, VIP, Drama", f.bookings.getText().trim()); });
        Check.run("two", () -> { BookingForm f = new BookingForm(); f.name.setText("A"); f.book.doClick(0); f.name.setText("B"); f.book.doClick(0); Check.equal("the text after two bookings", "A, Normal, Dance\nB, Normal, Dance", f.bookings.getText().trim()); });
        Check.run("empty", () -> { BookingForm f = new BookingForm(); f.name.setText("   "); f.book.doClick(0); Check.equal("the list after an empty name", "", f.bookings.getText()); });
        Check.run("clear", () -> { BookingForm f = new BookingForm(); f.name.setText("Zoya"); f.book.doClick(0); Check.equal("the name field after booking", "", f.name.getText()); });
    }
}
