import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-2. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("plain", () -> { Check.equal("total(2, false)", 300, Main.total(2, false)); Check.equal("total(4, false)", 600, Main.total(4, false)); });
        Check.run("student", () -> Check.equal("total(2, true)", 240, Main.total(2, true)));
        Check.run("group", () -> { Check.equal("total(6, false)", 750, Main.total(6, false)); Check.equal("total(5, false)", 600, Main.total(5, false)); });
        Check.run("both", () -> Check.equal("total(5, true)", 480, Main.total(5, true)));
    }
}
