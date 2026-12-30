import java.io.Serializable;

class Booking implements Serializable {
    int seat;
    Student student;

    Booking(int seat, Student student) {
        this.seat = seat;
        this.student = student;
    }
}
