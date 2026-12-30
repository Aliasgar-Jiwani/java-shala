import java.util.ArrayList;
import java.util.List;

class MemoryStore implements TicketStore {
    private final int size;
    private final List<String> names = new ArrayList<String>();

    MemoryStore(int size) {
        this.size = size;
    }

    public int seatsLeft() {
        return size - names.size();
    }

    public void save(String student) {
        names.add(student);
    }
}
