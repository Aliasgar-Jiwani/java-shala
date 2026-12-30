import fest.pay.CashPayment;
import fest.pay.Payment;
import fest.pay.UpiPayment;

public class Main {
    static void collect(Payment p, double amount) {
        System.out.println(p.name() + ": " + (p.pay(amount) ? "paid Rs " + amount : "failed"));
    }

    public static void main(String[] args) {
        collect(new CashPayment(), 150);
        collect(new UpiPayment("aarti@bank"), 350);
        collect(new UpiPayment("wrong-id"), 350);
        collect(new UpiPayment("rahul@bank"), 9000);
    }
}
