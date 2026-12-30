class Tray {
    private String ticket;      // null means the tray is empty

    synchronized void put(String t) throws InterruptedException {
        // 1. While the tray is full, wait.

        ticket = t;
        System.out.println("Printer put  " + t);
        // 2. Wake the other thread.

    }

    synchronized String take() throws InterruptedException {
        // 3. While the tray is empty, wait.

        String t = ticket;
        ticket = null;
        System.out.println("Counter took " + t);
        // 4. Wake the other thread.

        return t;
    }
}
