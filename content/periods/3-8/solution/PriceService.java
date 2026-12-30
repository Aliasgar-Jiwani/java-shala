/** The remote interface. Both the client and the server have it. */
interface PriceService extends java.rmi.Remote {
    int priceOf(String type) throws java.rmi.RemoteException;
}
