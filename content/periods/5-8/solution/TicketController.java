import java.util.Map;

/** Reads the request, asks the store, and chooses the page (view). It prints nothing itself. */
class TicketController {
    private TicketStore store;

    // 1. Write a constructor that receives a TicketStore and keeps it.
    TicketController(TicketStore store) {
        this.store = store;
    }

    /** Returns the name of the page: "form", "full" or "done". */
    String book(Map<String, String> request, Map<String, Object> model) {
        String student = request.get("student");
        // 2. If student is null or empty, return "form".
        // 3. If store.seatsLeft() is 0, return "full".
        // 4. Save the student. Put "student" and "left" (seats left) into model. Return "done".
        if (student == null || student.isEmpty()) {
            return "form";
        }
        if (store.seatsLeft() == 0) {
            return "full";
        }
        store.save(student);
        model.put("student", student);
        model.put("left", store.seatsLeft());
        return "done";
    }
}
