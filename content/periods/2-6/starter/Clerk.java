class Clerk extends Thread {
    private volatile boolean open = true;
    private int sold = 0;

    public void run() {
        // 1. The loop must also end when open is false.
        while (sold < 1000) {
            sold++;
            try {
                Thread.sleep(5);
            } catch (InterruptedException e) {
                return;
            }
        }
    }

    /** Asks this counter to close. */
    void close() {
        // 2. Change the flag.

    }

    int getSold() {
        return sold;
    }
}
