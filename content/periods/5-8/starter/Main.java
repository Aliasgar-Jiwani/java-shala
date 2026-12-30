import java.util.HashMap;
import java.util.Map;

public class Main {
    /** Three small "JSP pages". ${...} is filled from the model. */
    static String page(String view, Map<String, Object> model) {
        String html = view.equals("done") ? "<p>${student} has a ticket. Seats left: ${left}</p>"
                : view.equals("full") ? "<p>Sorry, house full.</p>" : "<p>Please write your name.</p>";
        for (String key : model.keySet()) html = html.replace("${" + key + "}", String.valueOf(model.get(key)));
        return html;
    }

    public static void main(String[] args) {
        // This is Spring's job: create the parts and connect them.
        TicketController controller = new TicketController(new MemoryStore(2));
        for (String name : new String[] {"Aarti", "", "Rahul", "Zoya"}) {
            Map<String, String> request = new HashMap<String, String>();
            request.put("student", name);
            Map<String, Object> model = new HashMap<String, Object>();
            System.out.println(page(controller.book(request, model), model));
        }
    }
}
