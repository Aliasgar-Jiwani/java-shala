package in.javashala.lab;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.ObjectInputStream;
import java.io.ObjectOutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.rmi.NotBoundException;
import java.rmi.Remote;
import java.rmi.RemoteException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Stands in for the RMI registry and the network. It keeps RMI's rules: the interface extends
 * Remote, each method throws RemoteException, and arguments travel as serialized copies.
 */
public final class PracticeRegistry {
    private static final Map<String, Remote> BOUND = new HashMap<String, Remote>();

    public static void rebind(String name, Remote object) throws RemoteException {
        if (remoteInterfaces(object).isEmpty()) throw new RemoteException("This object has no interface that extends Remote");
        for (Class<?> type : remoteInterfaces(object)) {
            for (Method m : type.getMethods()) {
                boolean declared = false;
                for (Class<?> e : m.getExceptionTypes()) declared |= e.isAssignableFrom(RemoteException.class);
                if (!declared) throw new RemoteException("Illegal remote interface: " + m.getName() + "() must throw RemoteException");
            }
        }
        BOUND.put(name, object);
        System.out.println("[server] ready under the name \"" + name + "\"");
    }

    public static Remote lookup(final String name) throws NotBoundException, RemoteException {
        final Remote target = BOUND.get(name);
        if (target == null) throw new NotBoundException(name);
        System.out.println("[client] got a stub for \"" + name + "\"");
        List<Class<?>> types = remoteInterfaces(target);
        return (Remote) Proxy.newProxyInstance(target.getClass().getClassLoader(), types.toArray(new Class<?>[0]), new InvocationHandler() {
            public Object invoke(Object stub, Method method, Object[] args) throws Throwable {
                if (method.getDeclaringClass() == Object.class) return method.invoke(target, args);
                Object[] copies = args == null ? new Object[0] : args.clone();
                for (int i = 0; i < copies.length; i++) copies[i] = travel(copies[i]);
                String list = Arrays.toString(copies);
                System.out.println("[network] call " + method.getName() + "(" + list.substring(1, list.length() - 1) + ")");
                try {
                    method.setAccessible(true);
                    Object result = travel(method.invoke(target, copies));
                    System.out.println("[network] reply " + result);
                    return result;
                } catch (InvocationTargetException e) {
                    throw e.getCause();
                }
            }
        });
    }

    private static List<Class<?>> remoteInterfaces(Object o) {
        List<Class<?>> found = new ArrayList<Class<?>>();
        for (Class<?> c = o.getClass(); c != null; c = c.getSuperclass()) {
            for (Class<?> i : c.getInterfaces()) if (Remote.class.isAssignableFrom(i) && i != Remote.class) found.add(i);
        }
        return found;
    }

    private static Object travel(Object value) throws RemoteException {
        try {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            ObjectOutputStream out = new ObjectOutputStream(bytes);
            out.writeObject(value);
            out.close();
            final ClassLoader loader = Thread.currentThread().getContextClassLoader();
            return new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray())) {
                @Override protected Class<?> resolveClass(java.io.ObjectStreamClass d) throws java.io.IOException, ClassNotFoundException {
                    try { return Class.forName(d.getName(), false, loader); } catch (ClassNotFoundException e) { return super.resolveClass(d); }
                }
            }.readObject();
        } catch (Exception e) {
            throw new RemoteException("The value could not travel over the network", e);
        }
    }

    private PracticeRegistry() { }
}
