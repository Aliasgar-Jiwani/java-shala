public class Main {
    static String code(String name, int number) {
        StringBuffer sb = new StringBuffer();
        sb.append(name.substring(0, 3).toUpperCase());
        sb.append("-");
        if (number < 100) sb.append("0");
        if (number < 10) sb.append("0");
        sb.append(number);
        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(code("Aarti", 7));
        System.out.println(code("Rahul", 45));
        System.out.println(code("zoya", 128));
    }
}
