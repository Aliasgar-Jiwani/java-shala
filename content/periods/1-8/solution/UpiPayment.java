package fest.pay;

public class UpiPayment implements Payment {
    private final String upiId;

    public UpiPayment(String upiId) {
        this.upiId = upiId;
    }

    public boolean pay(double amount) {
        if (!upiId.contains("@")) {
            return false;
        }
        return amount > 0 && amount <= LIMIT;
    }

    public String name() {
        return "UPI (" + upiId + ")";
    }
}
