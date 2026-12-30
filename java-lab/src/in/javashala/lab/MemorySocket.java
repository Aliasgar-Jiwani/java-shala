package in.javashala.lab;

import java.io.FileDescriptor;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.BindException;
import java.net.ConnectException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.SocketAddress;
import java.net.SocketException;
import java.net.SocketImpl;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.Map;

/** A TCP connection made of two in-memory pipes. */
final class MemorySocket extends SocketImpl {
    private static final Map<Integer, MemorySocket> LISTENING = new HashMap<Integer, MemorySocket>();
    private static int nextPort = 50000;

    private final LinkedList<MemorySocket> waiting = new LinkedList<MemorySocket>();
    private final Map<Integer, Object> options = new HashMap<Integer, Object>();
    private Pipe in, out;
    private int queueLimit = 50;
    private boolean closed;

    static void reset() {
        synchronized (LISTENING) { LISTENING.clear(); }
    }

    @Override protected void create(boolean stream) { fd = new FileDescriptor(); }

    @Override protected void connect(String host, int port) throws IOException {
        connect(new InetSocketAddress(host, port), 0);
    }

    @Override protected void connect(InetAddress host, int port) throws IOException {
        connect(new InetSocketAddress(host, port), 0);
    }

    @Override protected void connect(SocketAddress target, int timeout) throws IOException {
        InetSocketAddress to = (InetSocketAddress) target;
        if (to.isUnresolved()) throw new UnknownHostException(to.getHostName());
        MemorySocket server;
        synchronized (LISTENING) {
            server = LISTENING.get(to.getPort());
            if (localport <= 0) localport = nextPort++;
        }
        if (server == null) throw new ConnectException("Connection refused: connect");
        address = to.getAddress();
        port = to.getPort();
        MemorySocket serverSide = new MemorySocket();
        in = new Pipe(this);
        out = new Pipe(serverSide);
        serverSide.in = out;
        serverSide.out = in;
        serverSide.address = address;
        serverSide.port = localport;
        serverSide.localport = port;
        synchronized (server.waiting) {
            if (server.closed || server.waiting.size() >= server.queueLimit) {
                throw new ConnectException("Connection refused: connect");
            }
            server.waiting.add(serverSide);
            server.waiting.notifyAll();
        }
    }

    @Override protected void bind(InetAddress host, int wanted) throws IOException {
        synchronized (LISTENING) {
            if (wanted != 0 && LISTENING.containsKey(wanted)) {
                throw new BindException("Address already in use: JVM_Bind");
            }
            localport = wanted == 0 ? nextPort++ : wanted;
        }
        address = host;
    }

    @Override protected void listen(int backlog) throws IOException {
        if (backlog > 0) queueLimit = backlog;
        synchronized (LISTENING) {
            if (LISTENING.containsKey(localport)) throw new BindException("Address already in use: JVM_Bind");
            LISTENING.put(localport, this);
        }
    }

    @Override protected void accept(SocketImpl empty) throws IOException {
        MemorySocket next;
        synchronized (waiting) {
            long end = deadline();
            while (waiting.isEmpty()) {
                if (closed) throw new SocketException("socket closed");
                pause(waiting, end, "Accept timed out");
            }
            next = waiting.removeFirst();
        }
        MemorySocket target = (MemorySocket) empty;
        target.fd = new FileDescriptor();
        target.address = next.address;
        target.port = next.port;
        target.localport = next.localport;
        target.in = next.in;
        target.out = next.out;
        target.in.reader = target;
    }

    @Override protected InputStream getInputStream() { return in; }

    @Override protected OutputStream getOutputStream() {
        final Pipe pipe = out;
        return new OutputStream() {
            @Override public void write(int b) throws IOException { pipe.put(new byte[] {(byte) b}, 0, 1); }
            @Override public void write(byte[] b, int off, int len) throws IOException { pipe.put(b, off, len); }
            @Override public void close() throws IOException { MemorySocket.this.close(); }
        };
    }

    @Override protected int available() throws IOException { return in == null ? 0 : in.available(); }

    @Override protected void close() throws IOException {
        synchronized (LISTENING) {
            if (LISTENING.get(localport) == this) LISTENING.remove(localport);
        }
        synchronized (waiting) {
            closed = true;
            waiting.notifyAll();
        }
        if (in != null) in.end(true);
        if (out != null) out.end(false);
    }

    @Override protected void shutdownInput() { in.end(true); }
    @Override protected void shutdownOutput() { out.end(false); }
    @Override protected void sendUrgentData(int data) throws IOException { out.put(new byte[] {(byte) data}, 0, 1); }
    @Override public void setOption(int id, Object value) { options.put(id, value); }

    @Override public Object getOption(int id) {
        Object value = options.get(id);
        if (value != null) return value;
        if (id == SO_TIMEOUT || id == SO_RCVBUF || id == SO_SNDBUF || id == IP_TOS) return id == SO_TIMEOUT ? 0 : 8192;
        if (id == SO_BINDADDR) return InetAddress.getLoopbackAddress();
        return Boolean.FALSE;
    }

    private long deadline() {
        Object timeout = options.get(SO_TIMEOUT);
        int ms = timeout instanceof Integer ? (Integer) timeout : 0;
        return ms == 0 ? 0 : System.currentTimeMillis() + ms;
    }

    private static void pause(Object lock, long end, String message) throws IOException {
        try {
            if (end == 0) {
                lock.wait();
            } else {
                long left = end - System.currentTimeMillis();
                if (left <= 0) throw new SocketTimeoutException(message);
                lock.wait(left);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new java.io.InterruptedIOException("Interrupted while waiting for the network");
        }
    }

    /** One direction of the connection. */
    private static final class Pipe extends InputStream {
        private static final int SIZE = 65536;
        private final byte[] ring = new byte[SIZE];
        private int start, count;
        private boolean finished, readerGone;
        volatile MemorySocket reader;

        Pipe(MemorySocket reader) { this.reader = reader; }

        synchronized void put(byte[] b, int off, int len) throws IOException {
            while (len > 0) {
                if (finished) throw new SocketException("Socket closed");
                if (readerGone) throw new SocketException("Connection reset by peer: socket write error");
                if (count == SIZE) { pause(this, 0, ""); continue; }
                int n = Math.min(len, SIZE - count);
                for (int i = 0; i < n; i++) ring[(start + count + i) % SIZE] = b[off + i];
                count += n;
                off += n;
                len -= n;
                notifyAll();
            }
        }

        @Override public int read() throws IOException {
            byte[] one = new byte[1];
            return read(one, 0, 1) < 0 ? -1 : one[0] & 0xFF;
        }

        @Override public synchronized int read(byte[] b, int off, int len) throws IOException {
            if (len == 0) return 0;
            long end = reader.deadline();
            while (count == 0) {
                if (readerGone) throw new SocketException("socket closed");
                if (finished) return -1;
                pause(this, end, "Read timed out");
            }
            int n = Math.min(len, count);
            for (int i = 0; i < n; i++) b[off + i] = ring[(start + i) % SIZE];
            start = (start + n) % SIZE;
            count -= n;
            notifyAll();
            return n;
        }

        @Override public synchronized int available() { return count; }
        @Override public void close() throws IOException { reader.close(); }

        synchronized void end(boolean byReader) {
            if (byReader) readerGone = true; else finished = true;
            notifyAll();
        }
    }
}
