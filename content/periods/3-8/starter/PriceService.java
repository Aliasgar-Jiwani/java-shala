/** The remote interface. Both the client and the server have it. */
interface PriceService {
    // 1. A remote interface must extend java.rmi.Remote.
    // 2. Its methods must throw java.rmi.RemoteException.
    int priceOf(String type);
}
