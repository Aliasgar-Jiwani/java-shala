import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;

/** Tests the student's code for period 4-5. */
public class CheckRunner {
    static class Spy extends Messages {
        String said = "", asked = "";
        boolean answer;
        void tell(String text) { said = text; }
        boolean ask(String question) { asked = question; return answer; }
    }

    public static void main(String[] args) throws Exception {
        Check.run("menu", () -> { JMenuBar bar = new CounterMenu(new Spy()).menuBar(); Check.equal("the number of menus", 1, bar.getMenuCount()); Check.equal("the menu's name", "Counter", bar.getMenu(0).getText()); Check.equal("the first entry", "New day", bar.getMenu(0).getItem(0).getText()); Check.equal("the second entry", "About", bar.getMenu(0).getItem(1).getText()); });
        Check.run("total", () -> { Spy s = new Spy(); CounterMenu m = new CounterMenu(s); m.sold = 7; m.total.doClick(0); Check.equal("the message", "Sold today: 7", s.said); });
        Check.run("yes", () -> { Spy s = new Spy(); s.answer = true; CounterMenu m = new CounterMenu(s); m.newDay.doClick(0); Check.equal("the question", "Clear all sales?", s.asked); Check.equal("sold after Yes", 0, m.sold); });
        Check.run("no", () -> { Spy s = new Spy(); CounterMenu m = new CounterMenu(s); m.newDay.doClick(0); Check.that(!s.asked.isEmpty(), "the program asks first", "it did not ask"); Check.equal("sold after No", 12, m.sold); });
    }
}
