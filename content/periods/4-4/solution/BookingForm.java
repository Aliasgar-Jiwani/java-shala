import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

class BookingForm extends JPanel implements ActionListener {
    JTextField name = new JTextField(10);
    JComboBox<String> type = new JComboBox<String>(new String[] {"Normal", "VIP"});
    JList<String> event = new JList<String>(new String[] {"Dance", "Drama", "Music"});
    JButton book = new JButton("Book");
    JTextArea bookings = new JTextArea(5, 24);

    BookingForm() {
        event.setSelectedIndex(0);
        event.setVisibleRowCount(3);
        add(new JLabel("Name"));
        add(name);
        add(type);
        add(new JScrollPane(event));
        add(book);
        add(new JScrollPane(bookings));
        book.addActionListener(this);
    }

    public void actionPerformed(ActionEvent e) {
        String who = name.getText().trim();
        if (who.isEmpty()) {
            return;
        }
        bookings.append(who + ", " + type.getSelectedItem() + ", " + event.getSelectedValue() + "\n");
        name.setText("");
    }
}
