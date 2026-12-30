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
        PreparedStatement ps = con.prepareStatement("INSERT INTO booking VALUES (?, ?, ?)");
        ps.setString(1, name);
        ps.setString(2, type);
        ps.setInt(3, price);
        ps.executeUpdate();
        ps.close();
    }

    /** How many bookings have this type? */
    int count(String type) throws SQLException {
        PreparedStatement ps = con.prepareStatement("SELECT COUNT(*) FROM booking WHERE type = ?");
        int result = 0;
        ps.setString(1, type);
        ResultSet rs = ps.executeQuery();
        if (rs.next()) {
            result = rs.getInt(1);
        }
        ps.close();
        return result;
    }
}
