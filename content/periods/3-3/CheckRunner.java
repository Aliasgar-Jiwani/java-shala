import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the student's code for period 3-3. */
public class CheckRunner {
    static Booking trip() throws Exception {
        Store.save(new Booking(7, new Student("Zoya", "4455")), "check.dat");
        return Store.load("check.dat");
    }

    public static void main(String[] args) throws Exception {
        Check.run("saves", () -> Check.equal("the seat after saving and loading", 7, trip().seat));
        Check.run("name", () -> Check.equal("the name after loading", "Zoya", trip().student.name));
        Check.run("otp", () -> { Check.that(trip().student.otp == null, "the OTP is not in the file (null)", "OTP " + trip().student.otp); });
        Check.run("keeps", () -> { Check.equal("the OTP of a new student in memory", "12", new Student("A", "12").otp); new File("check.dat").delete(); });
    }
}
