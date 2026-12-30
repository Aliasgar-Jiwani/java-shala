import in.javashala.lab.Check;
import java.util.*;
import fest.pay.*;

/** Tests the student's code for period 1-8. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("ok", () -> { Payment p = new UpiPayment("a@b"); Check.that(p.pay(350), "a@b can pay Rs 350", "pay(350) returned false"); Check.that(p.pay(5000), "a@b can pay exactly Rs 5000", "pay(5000) returned false"); });
        Check.run("id", () -> Check.that(!new UpiPayment("wrong").pay(100), "an id without @ is refused", "pay(100) returned true"));
        Check.run("limit", () -> { Payment p = new UpiPayment("a@b"); Check.that(!p.pay(5000.5), "Rs 5000.5 is refused", "pay(5000.5) returned true"); Check.that(!p.pay(0), "Rs 0 is refused", "pay(0) returned true"); });
        Check.run("name", () -> Check.equal("name()", "UPI (a@b)", new UpiPayment("a@b").name()));
    }
}
