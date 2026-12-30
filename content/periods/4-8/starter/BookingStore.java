import java.sql.*;

class BookingStore {
    private final Connection con;

    BookingStore(Connection con) throws SQLException {
        this.con = con;
        Statement st = con.createStatement();
        st.executeUpdate("DROP TABLE IF EXISTS booking");
        st.executeUpdate("CREATE TABLE booking (name VARCHAR(40), type VARCHAR(10), price INT)");
        st.close();
    }

    void add(String name, String type, int price) throws SQLException {
        // 1. Use a PreparedStatement with "INSERT INTO booking VALUES (?, ?, ?)".
        //    Set the three values, run it with executeUpdate(), and close it.

    }

    /** How many bookings have this type? */
    int count(String type) throws SQLException {
        PreparedStatement ps = con.prepareStatement("SELECT COUNT(*) FROM booking WHERE type = ?");
        int result = 0;
        // 2. Set the value, run executeQuery(), move to the first row, and read column 1.

        ps.close();
        return result;
    }
}
