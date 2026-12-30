package in.javashala.lab;

import java.io.ByteArrayOutputStream;
import java.io.OutputStream;

/** Collects the student's output, sends it in small batches, and stops at a line limit. */
final class OutputPipe extends OutputStream {
    /** Shared by out and err, so their order is kept and the limit covers both. */
    static final class Shared {
        final Events events;
        final int maxLines;
        int lines;
        boolean full;
        OutputPipe last;

        Shared(Events events, int maxLines) {
            this.events = events;
            this.maxLines = maxLines;
        }
    }

    private final Shared shared;
    private final String name;
    private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();

    OutputPipe(Shared shared, String name) {
        this.shared = shared;
        this.name = name;
    }

    @Override public void write(int b) {
        write(new byte[] {(byte) b}, 0, 1);
    }

    @Override public void write(byte[] data, int off, int len) {
        synchronized (shared) {
            if (shared.full) return;
            if (shared.last != null && shared.last != this) shared.last.drain();
            shared.last = this;
            for (int i = off; i < off + len; i++) {
                buffer.write(data[i]);
                if (data[i] == '\n' && ++shared.lines >= shared.maxLines) {
                    drain();
                    shared.full = true;
                    shared.events.send("limit", "lines", String.valueOf(shared.maxLines));
                    return;
                }
            }
            if (buffer.size() > 4096) drain();
        }
    }

    /** Sends what is waiting. A half-finished UTF-8 character stays for the next batch. */
    void drain() {
        synchronized (shared) {
            byte[] all = buffer.toByteArray();
            int end = all.length;
            int back = end - 1;
            while (back >= 0 && end - back < 4 && (all[back] & 0xC0) == 0x80) back--;
            if (back >= 0 && (all[back] & 0xC0) == 0xC0) {
                int need = (all[back] & 0xF0) == 0xF0 ? 4 : (all[back] & 0xE0) == 0xE0 ? 3 : 2;
                if (end - back < need) end = back;
            }
            if (end == 0) return;
            buffer.reset();
            buffer.write(all, end, all.length - end);
            try {
                shared.events.send(name, "t", new String(all, 0, end, "UTF-8"));
            } catch (java.io.UnsupportedEncodingException impossible) {
                throw new IllegalStateException(impossible);
            }
        }
    }
}
