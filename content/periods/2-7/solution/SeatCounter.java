class SeatCounter {
    private int seats = 1;

    synchronized boolean book(String who) throws InterruptedException {
        if (seats > 0) {
            Thread.sleep(20);          // printing takes time
            seats--;
            System.out.println(who + " got the seat");
            return true;
        }
        System.out.println(who + ": house full");
        return false;
    }

    int getSeats() { return seats; }
}
