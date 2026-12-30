import javax.swing.*;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(new Runnable() {
            public void run() {
                JFrame frame = new JFrame("Bookings");
                BookingsView view = new BookingsView();
                view.addBooking("Aarti", "VIP", 350);
                view.addBooking("Rahul", "Normal", 150);
                view.addBooking("Zoya", "Normal", 150);
                frame.setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE);
                frame.add(view);
                frame.setSize(320, 200);
                frame.setVisible(true);
            }
        });
    }
}
