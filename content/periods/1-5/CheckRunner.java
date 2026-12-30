import in.javashala.lab.Check;
import java.util.*;

/** Tests the student's code for period 1-5. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("letters", () -> Check.that(Main.code("Aarti", 7).startsWith("AAR"), "the code starts with AAR", Main.code("Aarti", 7)));
        Check.run("one", () -> Check.equal("code(\"Aarti\", 7)", "AAR-007", Main.code("Aarti", 7)));
        Check.run("two", () -> { Check.equal("code(\"Rahul\", 45)", "RAH-045", Main.code("Rahul", 45)); Check.equal("code(\"Rahul\", 10)", "RAH-010", Main.code("Rahul", 10)); });
        Check.run("three", () -> { Check.equal("code(\"zoya\", 128)", "ZOY-128", Main.code("zoya", 128)); Check.equal("code(\"zoya\", 100)", "ZOY-100", Main.code("zoya", 100)); });
    }
}
