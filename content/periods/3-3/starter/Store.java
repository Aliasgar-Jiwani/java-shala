import java.io.*;

class Store {
    static void save(Booking b, String file) throws IOException {
        ObjectOutputStream out = new ObjectOutputStream(new FileOutputStream(file));
        try {
            out.writeObject(b);
        } finally {
            out.close();
        }
    }

    static Booking load(String file) throws IOException, ClassNotFoundException {
        ObjectInputStream in = new ObjectInputStream(new FileInputStream(file));
        try {
            return (Booking) in.readObject();
        } finally {
            in.close();
        }
    }
}
