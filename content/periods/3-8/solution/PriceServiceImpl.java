class PriceServiceImpl implements PriceService {
    // 3. VIP costs 350, Student costs 120, everything else costs 150.
    public int priceOf(String type) {
        if (type.equals("VIP")) {
            return 350;
        }
        if (type.equals("Student")) {
            return 120;
        }
        return 150;
    }
}
