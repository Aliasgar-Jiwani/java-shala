package fest.pay;

public interface Payment {
    double LIMIT = 5000;

    boolean pay(double amount);

    String name();
}
