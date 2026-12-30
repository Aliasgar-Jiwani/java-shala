import in.javashala.lab.PracticeServer;

public class Main {
    public static void main(String[] args) throws Exception {
        PracticeServer.deploy("web.xml").open("/fest/welcome");
    }
}
