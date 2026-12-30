public class Main {
    public static void main(String[] args) throws InterruptedException {
        final Tray tray = new Tray();
        Thread printer = new Thread() {
            public void run() {
                try {
                    for (int i = 1; i <= 4; i++) tray.put("T-" + i);
                } catch (InterruptedException e) {
                    System.out.println("Printer stopped");
                }
            }
        };
        printer.start();
        for (int i = 1; i <= 4; i++) tray.take();
        printer.join();
        System.out.println("All tickets handed over");
    }
}
