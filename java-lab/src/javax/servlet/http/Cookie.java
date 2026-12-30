package javax.servlet.http;
public class Cookie implements Cloneable, java.io.Serializable {
    private final String name;
    private String value, path;
    private int maxAge = -1;
    public Cookie(String name, String value) {
        if (name == null || !name.matches("[^\\s,;=]+")) throw new IllegalArgumentException("Cookie name \"" + name + "\" is not allowed");
        this.name = name;
        this.value = value;
    }
    public String getName() { return name; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
    public int getMaxAge() { return maxAge; }
    public void setMaxAge(int seconds) { maxAge = seconds; }
    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }
    public void setHttpOnly(boolean on) { }
}
