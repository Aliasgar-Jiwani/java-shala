import in.javashala.lab.PracticeServer;

public class Main {
    public static void main(String[] args) throws Exception {
        // On Tomcat, web.xml connects the address and the servlet.
        new PracticeServer().add("/fest/hello", new HelloServlet()).open("/fest/hello");
    }
}
