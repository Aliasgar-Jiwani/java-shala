class Tray {
    private String ticket;      // null means the tray is empty

    synchronized void put(String t) throws InterruptedException {
        while (ticket != null) {
            wait();
        }
        ticket = t;
        System.out.println("Printer put  " + t);
        notifyAll();
    }

    synchronized String take() throws InterruptedException {
        while (ticket == null) {
            wait();
        }
        String t = ticket;
        ticket = null;
        System.out.println("Counter took " + t);
        notifyAll();
        return t;
    }
}
