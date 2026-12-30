import java.sql.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Class.forName("org.hsqldb.jdbc.JDBCDriver");
        Connection con = DriverManager.getConnection("jdbc:hsqldb:mem:fest", "sa", "");
        BookingStore store = new BookingStore(con);
        store.add("Aarti", "VIP", 350);
        store.add("Rahul", "Normal", 150);
        store.add("Zoya D'Souza", "VIP", 350);

        ResultSet rs = con.createStatement().executeQuery("SELECT * FROM booking ORDER BY name");
        while (rs.next()) {
            System.out.println(rs.getString("name") + ", " + rs.getString("type") + ", Rs " + rs.getInt("price"));
        }
        System.out.println("VIP tickets: " + store.count("VIP"));
        con.close();
    }
}
