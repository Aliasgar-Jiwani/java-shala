package in.javashala.lab;

import java.util.HashSet;
import java.util.Set;
import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassVisitor;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Label;
import jdk.internal.org.objectweb.asm.MethodVisitor;
import jdk.internal.org.objectweb.asm.Opcodes;

/**
 * Keeps the web page alive while student code runs.
 *
 * CheerpJ runs Java on the page's own thread. A loop such as while (true) { } would freeze the
 * whole page, Stop button included. So a call to tick() is added to every loop in the student's
 * compiled classes. It lets the browser breathe a few times each second, and ends the program
 * when the student presses Stop. The source code and line numbers do not change.
 */
public final class LoopGuard {
    private static final int BUSY_MS = 40;
    private static volatile boolean stopped;
    private static int count;
    private static long lastRest;

    static void reset() {
        stopped = false;
        ABANDONED.clear();
        lastRest = System.currentTimeMillis();
    }

    static void stop() { stopped = true; }

    private static final Set<ThreadGroup> ABANDONED = java.util.Collections.synchronizedSet(new HashSet<ThreadGroup>());

    /** Ends the loops of a check that is over, without stopping the rest of the program. */
    static void abandon(ThreadGroup group) { ABANDONED.add(group); }

    static boolean isStopped() { return stopped; }

    /** Called from student loops. */
    public static void tick() {
        if ((++count & 0x3FF) != 0 && !stopped) return;
        if (stopped) throw new ThreadDeath();
        if (!ABANDONED.isEmpty() && ABANDONED.contains(Thread.currentThread().getThreadGroup())) throw new ThreadDeath();
        long now = System.currentTimeMillis();
        if (now - lastRest < BUSY_MS) return;
        boolean interrupted = false;
        try {
            Thread.sleep(1);
        } catch (InterruptedException e) {
            interrupted = true;
        }
        if (interrupted) Thread.currentThread().interrupt();
        lastRest = System.currentTimeMillis();
    }

    static byte[] protect(byte[] original) {
        ClassReader reader = new ClassReader(original);
        ClassWriter writer = new ClassWriter(reader, 0);
        reader.accept(new ClassVisitor(Opcodes.ASM5, writer) {
            @Override public MethodVisitor visitMethod(int access, String name, String desc, String sig, String[] ex) {
                return new MethodVisitor(Opcodes.ASM5, super.visitMethod(access, name, desc, sig, ex)) {
                    private final Set<Label> passed = new HashSet<Label>();

                    @Override public void visitLabel(Label label) {
                        passed.add(label);
                        super.visitLabel(label);
                    }

                    @Override public void visitJumpInsn(int op, Label target) {
                        if (passed.contains(target)) {
                            super.visitMethodInsn(Opcodes.INVOKESTATIC, "in/javashala/lab/LoopGuard", "tick", "()V", false);
                        }
                        super.visitJumpInsn(op, target);
                    }
                };
            }
        }, 0);
        return writer.toByteArray();
    }

    private LoopGuard() { }
}
