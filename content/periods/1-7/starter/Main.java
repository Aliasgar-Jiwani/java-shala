public class Main {
    public static void main(String[] args) {
        Ticket[] list = { new NormalTicket("Rahul"), new VIPTicket("Aarti") };
        for (Ticket t : list) {
            System.out.println(t.name + " (" + t.type() + "): Rs " + t.getPrice());
        }
    }
}
