class SeatNotAvailableException extends Exception {
    private int left;

    SeatNotAvailableException(int asked, int left) {
        // 1. Pass this message to super: "Asked for 4, only 3 left" (use the real numbers).
        super("");
        // 2. Store left.

    }

    int getLeft() {
        return left;
    }
}
