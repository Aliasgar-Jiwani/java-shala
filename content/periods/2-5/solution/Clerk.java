class Clerk implements Runnable {
    private final String name;

    Clerk(String name) {
        this.name = name;
    }

    public void run() {
        for (int i = 1; i <= 3; i++) {
            System.out.println(name + " sold ticket " + i);
        }
    }
}
