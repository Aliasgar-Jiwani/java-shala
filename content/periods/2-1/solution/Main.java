public class Main {
    static String neat(String name) {
        if (name == null) {
            return "(NO NAME)";
        }
        return name.trim().toUpperCase();
    }

    public static void main(String[] args) {
        String[] guests = {"  Aarti", "Rahul  ", null, "Zoya"};
        for (int i = 0; i < guests.length; i++) {
            System.out.println((i + 1) + ". " + neat(guests[i]));
        }
        System.out.println("End of list");
    }
}
