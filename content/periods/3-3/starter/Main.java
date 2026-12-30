public class Main {
    public static void main(String[] args) throws Exception {
        Store.save(new Booking(50, new Student("Aarti", "7391")), "booking.dat");
        Booking b = Store.load("booking.dat");
        System.out.println("Seat " + b.seat + " for " + b.student.name);
        System.out.println("OTP in the file: " + b.student.otp);
    }
}
