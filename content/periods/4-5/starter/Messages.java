import java.awt.Component;
import javax.swing.JOptionPane;

/** Shows dialogs. The checks use their own version, so no real dialog opens. */
class Messages {
    Component parent;

    void tell(String text) {
        JOptionPane.showMessageDialog(parent, text);
    }

    boolean ask(String question) {
        return JOptionPane.showConfirmDialog(parent, question, "Please confirm",
                JOptionPane.YES_NO_OPTION) == JOptionPane.YES_OPTION;
    }
}
