package in.javashala.lab;

import java.io.PrintStream;

/**
 * Sends messages from Java to the web page.
 * CheerpJ writes System.out into a page element, so every message is one marked, ASCII-only
 * piece of text: [[JS nonce name {"json"}]]. The nonce is new for each run, so a student's own
 * output can never be mistaken for a message.
 */
final class Events {
    private final PrintStream raw;
    private final String nonce;

    Events(PrintStream raw, String nonce) {
        this.raw = raw;
        this.nonce = nonce;
    }

    void send(String name, String... keyValues) {
        StringBuilder sb = new StringBuilder("[[JS ").append(nonce).append(' ').append(name).append(" {");
        for (int i = 0; i + 1 < keyValues.length; i += 2) {
            if (i > 0) sb.append(',');
            quote(sb, keyValues[i]);
            sb.append(':');
            quote(sb, keyValues[i + 1]);
        }
        sb.append("}]]");
        synchronized (raw) {
            raw.println(sb);
            raw.flush();
        }
    }

    private static void quote(StringBuilder sb, String s) {
        if (s == null) s = "";
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') sb.append('\\').append(c);
            else if (c < 32 || c > 126 || c == ']' || c == '[' || c == '<' || c == '&') {
                String hex = Integer.toHexString(c);
                sb.append("\\u").append("0000".substring(hex.length())).append(hex);
            } else sb.append(c);
        }
        sb.append('"');
    }
}
