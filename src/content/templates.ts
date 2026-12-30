export type Template = { id: string; name: string; files: { name: string; text: string }[]; stdin?: string };
export const TEMPLATES: Template[] = [
  { id: 'console', name: 'Console program', stdin: 'Aarti', files: [{ name: 'Main.java', text: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String name = in.nextLine();
        System.out.println("Namaste, " + name + "!");
    }
}` }] },
  { id: 'thread', name: 'Threads', files: [{ name: 'Main.java', text: `public class Main {
    public static void main(String[] args) throws InterruptedException {
        Thread a = new Thread(new Clerk("Counter A"));
        Thread b = new Thread(new Clerk("Counter B"));
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("Both counters are closed");
    }
}` }, { name: 'Clerk.java', text: `class Clerk implements Runnable {
    private final String name;

    Clerk(String name) {
        this.name = name;
    }

    public void run() {
        for (int i = 1; i <= 3; i++) {
            System.out.println(name + " sold ticket " + i);
            try {
                Thread.sleep(100);
            } catch (InterruptedException e) {
                return;
            }
        }
    }
}` }] },
  { id: 'swing', name: 'Swing window', files: [{ name: 'Main.java', text: `import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(new Runnable() {
            public void run() {
                final JLabel label = new JLabel("Hello", JLabel.CENTER);
                JButton button = new JButton("Press me");
                button.addActionListener(new ActionListener() {
                    public void actionPerformed(ActionEvent e) {
                        label.setText("You pressed the button");
                    }
                });
                JFrame frame = new JFrame("My window");
                frame.setDefaultCloseOperation(JFrame.DISPOSE_ON_CLOSE);
                frame.add(label, BorderLayout.CENTER);
                frame.add(button, BorderLayout.SOUTH);
                frame.setSize(300, 160);
                frame.setVisible(true);
            }
        });
    }
}` }] },
  { id: 'applet', name: 'Applet', files: [{ name: 'Main.java', text: `import java.applet.Applet;
import java.awt.*;

public class Main extends Applet {
    public void init() {
        setBackground(Color.WHITE);
    }

    public void paint(Graphics g) {
        g.drawString("Hello from an applet", 30, 60);
        g.drawOval(30, 80, 60, 60);
    }
}` }] },
];
