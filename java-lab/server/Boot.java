import java.io.*;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.jar.JarOutputStream;
import java.util.jar.Pack200;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;

/**
 * Runs one job of JavaShala on a Java server (see src/runner/server.ts). It unpacks the helper library, starts
 * in.javashala.lab.LabRunner in the same way as the browser does, and prints all its messages at the end, packed:
 * the server cuts off long output. The job comes through standard input, one Base64 value per line:
 * nonce, main class, seconds for the program (0: checks only), input, number of requests, the requests, then file names and texts.
 */
class Boot {
    static final ByteArrayOutputStream ALL = new ByteArrayOutputStream();
    static volatile boolean finished, sent;

    public static void main(String[] none) throws Exception {
        final PrintStream real = System.out;
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "US-ASCII"));
        final String nonce = next(in), mainClass = next(in);
        final long seconds = Long.parseLong(next(in));
        final File dir = new File("job");
        dir.mkdir();
        save(new File(dir, "input"), next(in));
        final int requests = Integer.parseInt(next(in));
        for (int i = 1; i <= requests; i++) save(new File(dir, "request-" + nonce + "-" + i), next(in));
        final List<String> args = new ArrayList<String>(Arrays.asList(nonce, mainClass, "job/input"));
        for (String name; (name = next(in)) != null; ) {
            save(new File(dir, new File(name).getName()), next(in));
            args.add("job/" + new File(name).getName());
        }
        File lab = new File(dir, "lab.jar");
        try (InputStream packed = new GZIPInputStream(Base64.getMimeDecoder().wrap(new FileInputStream("lab.txt")));
             JarOutputStream jar = new JarOutputStream(new FileOutputStream(lab))) {
            jar.setLevel(0);
            Pack200.newUnpacker().unpack(packed, jar);
        }
        System.setProperty("java.class.path", lab.getPath());
        System.setProperty("javashala.control", dir.getPath());
        // A program may end everything with System.exit(). Its output must still arrive.
        Runtime.getRuntime().addShutdownHook(new Thread() { @Override public void run() { send(real); } });

        final File stop = new File(dir, "stop-" + nonce);
        final String mark = "[[JS " + nonce + " ";
        final long[] stopAt = {Long.MAX_VALUE};
        System.setOut(new PrintStream(new OutputStream() {
            int replies;
            @Override public void write(int b) { write(new byte[] {(byte) b}, 0, 1); }
            @Override public void write(byte[] b, int off, int len) {
                synchronized (ALL) { ALL.write(b, off, len); }
                String text = new String(b, off, len, StandardCharsets.ISO_8859_1);
                if (!text.startsWith(mark)) return;
                String event = text.substring(mark.length());
                try {
                    if (event.startsWith("stage {\"name\":\"run\"")) {
                        if (seconds == 0) finished = true;     // only the checks were asked for
                        else stopAt[0] = System.currentTimeMillis() + seconds * 1000;
                    }
                    if (event.startsWith("limit ")) stop.createNewFile();
                    else if (event.startsWith("server ") && requests == 0) {
                        save(new File(dir, "request-" + nonce + "-1"), "GET\n" + event.replaceAll("(?s).*\"address\":\"([^\"]*)\".*", "$1") + "\n");
                    } else if (event.startsWith("reply ") && ++replies >= Math.max(1, requests)) stop.createNewFile();
                    else if (event.startsWith("done ")) finished = true;
                } catch (IOException e) { /* the time limit ends the run */ }
            }
        }, true, "US-ASCII"));

        File tools = new File(System.getProperty("java.home"), "../lib/tools.jar");
        ClassLoader loader = new URLClassLoader(new URL[] {lab.toURI().toURL(), tools.toURI().toURL()}, ClassLoader.getSystemClassLoader().getParent());
        final java.lang.reflect.Method lib = Class.forName("in.javashala.lab.LabRunner", true, loader).getMethod("main", String[].class);
        Thread runner = new Thread("javashala") {
            @Override public void run() {
                try { lib.invoke(null, (Object) args.toArray(new String[0])); } catch (Throwable t) { t.printStackTrace(); }
                finished = true;
            }
        };
        runner.setDaemon(true);
        runner.start();
        // The server itself gives up after 20 seconds, and then nothing would arrive.
        long end = System.currentTimeMillis() + 16500;
        while (!finished && System.currentTimeMillis() < end) {
            Thread.sleep(15);
            if (System.currentTimeMillis() > stopAt[0]) {
                stopAt[0] = Long.MAX_VALUE;
                synchronized (ALL) { ALL.write((mark + "timeup {}]]\n").getBytes("US-ASCII")); }
                stop.createNewFile();
            }
        }
        send(real);
        Runtime.getRuntime().halt(0);
    }

    static synchronized void send(PrintStream real) {
        if (sent) return;
        sent = true;
        try {
            ByteArrayOutputStream packed = new ByteArrayOutputStream();
            try (GZIPOutputStream zip = new GZIPOutputStream(packed)) { synchronized (ALL) { ALL.writeTo(zip); } }
            real.println("[[JAVASHALA " + Base64.getEncoder().encodeToString(packed.toByteArray()) + "]]");
            real.flush();
        } catch (IOException impossible) { throw new IllegalStateException(impossible); }
    }

    static String next(BufferedReader in) throws IOException {
        String line = in.readLine();
        return line == null ? null : new String(Base64.getDecoder().decode(line.trim()), StandardCharsets.UTF_8);
    }

    static void save(File file, String text) throws IOException { Files.write(file.toPath(), text.getBytes(StandardCharsets.UTF_8)); }
}
