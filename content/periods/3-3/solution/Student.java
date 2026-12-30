import java.io.Serializable;

class Student implements Serializable {
    String name;
    transient String otp;

    Student(String name, String otp) {
        this.name = name;
        this.otp = otp;
    }
}
