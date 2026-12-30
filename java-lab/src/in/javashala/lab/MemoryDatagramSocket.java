package in.javashala.lab;

import java.io.FileDescriptor;
import java.io.IOException;
import java.net.BindException;
import java.net.DatagramPacket;
import java.net.DatagramSocketImpl;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketAddress;
import java.net.SocketException;
import java.net.SocketTimeoutException;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.Map;

/** UDP in memory. A packet sent to a port where nobody listens is lost, as in real UDP. */
final class MemoryDatagramSocket extends DatagramSocketImpl {
    private static final Map<Integer, MemoryDatagramSocket> OPEN = new HashMap<Integer, MemoryDatagramSocket>();
    private static int nextPort = 60000;

    private final LinkedList<DatagramPacket> inbox = new LinkedList<DatagramPacket>();
    private final Map<Integer, Object> options = new HashMap<Integer, Object>();
    private boolean closed;
    private int ttl = 1;

    static void reset() {
        synchronized (OPEN) { OPEN.clear(); }
    }

    @Override protected void create() { fd = new FileDescriptor(); }

    @Override protected void bind(int wanted, InetAddress host) throws SocketException {
        synchronized (OPEN) {
            if (wanted != 0 && OPEN.containsKey(wanted)) {
                throw new BindException("Address already in use: Cannot bind");
            }
            localPort = wanted == 0 ? nextPort++ : wanted;
            OPEN.put(localPort, this);
        }
    }

    @Override protected void send(DatagramPacket p) throws IOException {
        if (closed) throw new SocketException("Socket closed");
        MemoryDatagramSocket target;
        synchronized (OPEN) { target = OPEN.get(p.getPort()); }
        if (target == null) return;
        byte[] copy = new byte[p.getLength()];
        System.arraycopy(p.getData(), p.getOffset(), copy, 0, copy.length);
        DatagramPacket arriving = new DatagramPacket(copy, copy.length, InetAddress.getLoopbackAddress(), localPort);
        synchronized (target.inbox) {
            if (target.inbox.size() < 256) target.inbox.add(arriving);
            target.inbox.notifyAll();
        }
    }

    private DatagramPacket next(boolean remove) throws IOException {
        Object timeout = options.get(SO_TIMEOUT);
        int ms = timeout instanceof Integer ? (Integer) timeout : 0;
        long end = System.currentTimeMillis() + ms;
        synchronized (inbox) {
            while (inbox.isEmpty()) {
                if (closed) throw new SocketException("socket closed");
                try {
                    if (ms == 0) {
                        inbox.wait();
                    } else {
                        long left = end - System.currentTimeMillis();
                        if (left <= 0) throw new SocketTimeoutException("Receive timed out");
                        inbox.wait(left);
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new java.io.InterruptedIOException("Interrupted while waiting for a packet");
                }
            }
            return remove ? inbox.removeFirst() : inbox.getFirst();
        }
    }

    private static void fill(DatagramPacket p, DatagramPacket from) {
        int room = p.getData().length - p.getOffset();
        int n = Math.min(room, from.getLength());
        System.arraycopy(from.getData(), 0, p.getData(), p.getOffset(), n);
        p.setLength(n);
        p.setAddress(from.getAddress());
        p.setPort(from.getPort());
    }

    @Override protected void receive(DatagramPacket p) throws IOException { fill(p, next(true)); }

    @Override protected int peek(InetAddress from) throws IOException { return next(false).getPort(); }

    @Override protected int peekData(DatagramPacket p) throws IOException {
        DatagramPacket first = next(false);
        fill(p, first);
        return first.getPort();
    }

    @Override protected void close() {
        synchronized (OPEN) {
            if (OPEN.get(localPort) == this) OPEN.remove(localPort);
        }
        synchronized (inbox) {
            closed = true;
            inbox.notifyAll();
        }
    }

    @Override public void setOption(int id, Object value) { options.put(id, value); }

    @Override public Object getOption(int id) {
        Object value = options.get(id);
        if (value != null) return value;
        if (id == SO_TIMEOUT) return 0;
        if (id == SO_RCVBUF || id == SO_SNDBUF || id == IP_TOS) return 8192;
        if (id == SO_BINDADDR) return InetAddress.getLoopbackAddress();
        return Boolean.FALSE;
    }

    @Override protected void setTimeToLive(int value) { ttl = value; }
    @Override protected int getTimeToLive() { return ttl; }
    @Deprecated @Override protected void setTTL(byte value) { ttl = value; }
    @Deprecated @Override protected byte getTTL() { return (byte) ttl; }
    @Override protected void join(InetAddress group) { }
    @Override protected void leave(InetAddress group) { }
    @Override protected void joinGroup(SocketAddress group, NetworkInterface card) { }
    @Override protected void leaveGroup(SocketAddress group, NetworkInterface card) { }
}
