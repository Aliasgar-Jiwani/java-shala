package in.javashala.lab;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.io.StringWriter;
import java.net.URI;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileManager;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;
import javax.tools.StandardJavaFileManager;

/**
 * Runs the real javac from tools.jar. Class files stay in memory, so an old .class file
 * can never make a broken program look correct.
 */
final class MemoryCompiler {
    final Map<String, ByteArrayOutputStream> classes = new HashMap<String, ByteArrayOutputStream>();

    String firstError;

    boolean compile(List<File> sources, Events events) {
        JavaCompiler javac = com.sun.tools.javac.api.JavacTool.create();
        DiagnosticCollector<JavaFileObject> found = new DiagnosticCollector<JavaFileObject>();
        StandardJavaFileManager disk = javac.getStandardFileManager(found, null, null);
        // ct.sym only hides Java's internal classes. Without it the browser downloads several MB less.
        // The compiler option for this does not reach a wrapped file manager, so it is set here.
        if (!"on".equals(System.getProperty("javashala.ctsym"))) {
            ((com.sun.tools.javac.file.JavacFileManager) disk).setSymbolFileEnabled(false);
        }
        JavaFileManager files = new ForwardingJavaFileManager<StandardJavaFileManager>(disk) {
            @Override public JavaFileObject getJavaFileForOutput(Location where, String name,
                    JavaFileObject.Kind kind, FileObject sibling) {
                final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                classes.put(name, bytes);
                return new SimpleJavaFileObject(URI.create("mem:///" + name.replace('.', '/') + kind.extension), kind) {
                    @Override public OutputStream openOutputStream() { return bytes; }
                };
            }
        };
        List<String> options = new ArrayList<String>(Arrays.asList("-proc:none", "-g", "-nowarn", "-XDuseUnsharedTable=true",
                "-encoding", "UTF-8", "-classpath", System.getProperty("java.class.path", "")));
        StringWriter other = new StringWriter();
        boolean ok = javac.getTask(other, files, found, options, null, disk.getJavaFileObjectsFromFiles(sources)).call();
        for (Diagnostic<? extends JavaFileObject> d : found.getDiagnostics()) {
            if (d.getKind() != Diagnostic.Kind.ERROR) continue;
            String file = d.getSource() == null ? "" : new File(d.getSource().getName()).getName();
            if (firstError == null) firstError = d.getMessage(null);
            if (events != null) events.send("error", "file", file, "line", String.valueOf(d.getLineNumber()),
                    "col", String.valueOf(d.getColumnNumber()), "code", d.getCode(), "message", d.getMessage(null));
        }
        if (!ok && events != null && found.getDiagnostics().isEmpty()) {
            events.send("error", "file", "", "line", "-1", "col", "-1", "code", "other", "message", other.toString());
        }
        try { files.close(); } catch (IOException ignored) { }
        return ok;
    }

    ClassLoader loader() {
        return new ClassLoader(MemoryCompiler.class.getClassLoader()) {
            @Override protected Class<?> findClass(String name) throws ClassNotFoundException {
                ByteArrayOutputStream bytes = classes.get(name);
                if (bytes == null) throw new ClassNotFoundException(name);
                byte[] b = LoopGuard.protect(bytes.toByteArray());
                return defineClass(name, b, 0, b.length);
            }
        };
    }
}
