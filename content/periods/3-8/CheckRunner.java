import in.javashala.lab.Check;
import java.io.*;
import java.net.*;
import java.util.*;
import in.javashala.lab.PracticeRegistry;
import java.rmi.*;

/** Tests the student's code for period 3-8. */
public class CheckRunner {
    public static void main(String[] args) throws Exception {
        Check.run("remote", () -> Check.that(Remote.class.isAssignableFrom(PriceService.class), "PriceService extends java.rmi.Remote", "it is a normal interface"));
        Check.run("throws", () -> Check.that(Arrays.asList(PriceService.class.getMethod("priceOf", String.class).getExceptionTypes()).contains(RemoteException.class), "priceOf throws java.rmi.RemoteException", "it does not declare it"));
        Check.run("prices", () -> { PriceService p = new PriceServiceImpl(); Check.equal("priceOf(\"VIP\")", 350, p.priceOf("VIP")); Check.equal("priceOf(\"Student\")", 120, p.priceOf("Student")); Check.equal("priceOf(\"Guest\")", 150, p.priceOf("Guest")); });
        Check.run("call", () -> Check.contains(Check.program("Main"), "[network] call priceOf(VIP)", "VIP costs Rs 350"));
    }
}
