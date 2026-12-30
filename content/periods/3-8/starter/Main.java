import in.javashala.lab.PracticeRegistry;      // on a PC: java.rmi.Naming
import java.rmi.Remote;

public class Main {
    public static void main(String[] args) throws Exception {
        // On the server computer
        Object service = new PriceServiceImpl();
        if (!(service instanceof Remote)) {
            System.out.println("PriceService is not a remote interface yet");
            return;
        }
        PracticeRegistry.rebind("price", (Remote) service);

        // On the client computer
        Object stub = PracticeRegistry.lookup("price");
        PriceService prices = (PriceService) stub;
        System.out.println("VIP costs Rs " + prices.priceOf("VIP"));
        System.out.println("Student costs Rs " + prices.priceOf("Student"));
    }
}
