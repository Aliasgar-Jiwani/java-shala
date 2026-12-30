public class Main {
    public static void main(String[] args) {
        Ticket normal = new Ticket("Rahul", 150);
        VIPTicket vip = new VIPTicket("Aarti", 150, "Gold");
        System.out.println(normal.label());
        System.out.println(vip.label());
    }
}
