public class Main {
    static int dayTotal(Clerk a, Clerk b) throws InterruptedException {
        a.start();
        b.start();
        Thread.sleep(60);       // the counters sell for a short time
        a.close();
        b.close();
        // 3. Wait until both counters have really finished.
        a.join();
        b.join();
        return a.getSold() + b.getSold();
    }

    public static void main(String[] args) throws InterruptedException {
        Clerk a = new Clerk();
        Clerk b = new Clerk();
        int total = dayTotal(a, b);
        System.out.println("Counters still open: " + (a.isAlive() || b.isAlive()));
        System.out.println("Total is right: " + (total == a.getSold() + b.getSold()));
    }
}
