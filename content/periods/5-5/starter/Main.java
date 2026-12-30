import in.javashala.lab.PracticeServer;

public class Main {
    public static void main(String[] args) throws Exception {
        new PracticeServer().add("/fest/book", new BookServlet()).open("/fest/book");
    }
}
