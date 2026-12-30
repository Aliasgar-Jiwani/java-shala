public class Main {
    public static void main(String[] args) {
        Clerk a = new Clerk("Counter A");
        Clerk b = new Clerk("Counter B");
        Thread first = new Thread(a);
        Thread second = new Thread(b);
        first.start();
        second.start();
    }
}
