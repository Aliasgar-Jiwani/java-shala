package in.javashala.lab;

import java.util.HashMap;
import java.util.Map;

/** Text files that belong to a period but are not Java, such as web.xml or fest.html. */
public final class LabFiles {
    static final Map<String, String> ALL = new HashMap<String, String>();

    public static String get(String name) {
        String text = ALL.get(name);
        if (text == null) throw new IllegalArgumentException("There is no file named " + name);
        return text;
    }

    private LabFiles() { }
}
