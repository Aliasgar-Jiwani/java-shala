public class Main {
    static String code(String name, int number) {
        StringBuffer sb = new StringBuffer();
        // 1. Append the first three letters of name, in capitals.

        // 2. Append "-".

        // 3. Append zeros until the number has three digits, then the number.

        return sb.toString();
    }

    public static void main(String[] args) {
        System.out.println(code("Aarti", 7));
        System.out.println(code("Rahul", 45));
        System.out.println(code("zoya", 128));
    }
}
