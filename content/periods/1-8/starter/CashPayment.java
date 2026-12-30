package fest.pay;

public class CashPayment implements Payment {
    public boolean pay(double amount) {
        return amount > 0;
    }

    public String name() {
        return "Cash";
    }
}
