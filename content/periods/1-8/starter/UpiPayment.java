package fest.pay;

public class UpiPayment implements Payment {
    private final String upiId;

    public UpiPayment(String upiId) {
        this.upiId = upiId;
    }

    public boolean pay(double amount) {
        // 1. A UPI id must contain "@". If it does not, return false.
        // 2. The amount must be more than 0 and not more than LIMIT.
        return false;
    }

    public String name() {
        // 3. Return "UPI (" + upiId + ")".
        return null;
    }
}
