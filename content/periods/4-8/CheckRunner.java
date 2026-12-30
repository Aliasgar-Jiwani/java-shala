import in.javashala.lab.Check;
import java.awt.*;
import java.awt.event.*;
import javax.swing.*;
import java.sql.*;

/** Tests the student's code for period 4-8. */
public class CheckRunner {
    static Connection open(String name) throws SQLException {
        return DriverManager.getConnection("jdbc:hsqldb:mem:" + name, "sa", "");
    }
    static String rows(Connection con) throws SQLException {
        StringBuilder all = new StringBuilder();
        ResultSet rs = con.createStatement().executeQuery("SELECT name, type, price FROM booking ORDER BY name");
        while (rs.next()) all.append(rs.getString(1)).append('/').append(rs.getString(2)).append('/').append(rs.getInt(3)).append(' ');
        return all.toString().trim();
    }

    public static void main(String[] args) throws Exception {
        Check.run("insert", () -> { Connection c = open("c1"); new BookingStore(c).add("Meera", "VIP", 350); Check.equal("the row in the table", "Meera/VIP/350", rows(c)); c.close(); });
        Check.run("quote", () -> { Connection c = open("c2"); new BookingStore(c).add("D'Souza", "Normal", 150); Check.equal("the row for a name with a quote", "D'Souza/Normal/150", rows(c)); c.close(); });
        Check.run("count", () -> { Connection c = open("c3"); BookingStore s = new BookingStore(c); Statement st = c.createStatement(); st.executeUpdate("INSERT INTO booking VALUES ('A','VIP',1), ('B','Normal',1), ('C','VIP',1)"); Check.equal("count(\"VIP\")", 2, s.count("VIP")); Check.equal("count(\"Normal\")", 1, s.count("Normal")); c.close(); });
        Check.run("none", () -> { Connection c = open("c4"); Check.equal("count(\"Student\") in an empty table", 0, new BookingStore(c).count("Student")); c.close(); });
    }
}
