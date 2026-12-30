package in.javashala.lab;

import java.io.IOException;
import java.net.DatagramSocket;
import java.net.DatagramSocketImpl;
import java.net.DatagramSocketImplFactory;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketImpl;
import java.net.SocketImplFactory;

/**
 * Browsers do not allow raw sockets. This puts a small network in memory behind the normal
 * java.net classes, so Socket, ServerSocket and DatagramSocket code runs unchanged.
 */
public final class PracticeNetwork {
    private static boolean installed;

    public static synchronized void install() throws IOException {
        if (!installed) {
            SocketImplFactory tcp = new SocketImplFactory() {
                public SocketImpl createSocketImpl() { return new MemorySocket(); }
            };
            Socket.setSocketImplFactory(tcp);
            ServerSocket.setSocketFactory(tcp);
            DatagramSocket.setDatagramSocketImplFactory(new DatagramSocketImplFactory() {
                public DatagramSocketImpl createDatagramSocketImpl() { return new MemoryDatagramSocket(); }
            });
            installed = true;
        }
        MemorySocket.reset();
        MemoryDatagramSocket.reset();
    }

    private PracticeNetwork() { }
}
