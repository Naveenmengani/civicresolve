package in.civicresolve;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

enum Stage { OPEN, IN_PROGRESS, RESOLVED, CLOSED }
enum Priority {
    URGENT(6), HIGH(24), NORMAL(72);
    final int hours;
    Priority(int hours) { this.hours = hours; }
}

@Embeddable
class UpdateEntry {
    public Instant at;
    public String actor;
    public String action;
    @Column(length=1200) public String note;
    @Lob @Column(columnDefinition="LONGTEXT") public String photo;

    protected UpdateEntry() {}

    UpdateEntry(String actor, String action, String note, String photo) {
        at = Instant.now();
        this.actor = actor;
        this.action = action;
        this.note = note;
        this.photo = photo;
    }
}

@Entity
class Ticket {
    @Id public String id;
    @Version public Long version;
    public String owner;
    public String subject;
    public String address;
    public String zone;
    public String department;
    public String officer;
    public Instant created;
    public Instant due;
    @Enumerated(EnumType.STRING) public Priority priority;
    @Enumerated(EnumType.STRING) public Stage status;
    public boolean escalated;
    public Integer rating;

    @ElementCollection(fetch=FetchType.EAGER)
    @OrderColumn(name="sequence_no")
    public List<UpdateEntry> history = new ArrayList<>();

    public Ticket() {}

    boolean active() {
        return status == Stage.OPEN || status == Stage.IN_PROGRESS;
    }

    boolean visibleTo(Account user) {
        return user.manages() || user.username.equals(owner) || user.username.equals(officer);
    }

    void resetDeadline(Instant now) {
        escalated = false;
        due = now.plusSeconds(3600L * priority.hours);
    }

    void record(String actor, String action, String note, String photo) {
        history.add(new UpdateEntry(actor, action, note, photo));
    }

    void escalate(Instant now) {
        if (active() && !escalated && !due.isAfter(now)) {
            escalated = true;
            record("System", "Escalated", "Deadline passed. Supervisor review requested.", null);
        }
    }
}

interface Tickets extends JpaRepository<Ticket, String> {
    List<Ticket> findByOwner(String username);
    List<Ticket> findByOfficer(String username);
    long countByOfficerAndStatusIn(String officer, Collection<Stage> statuses);
    List<Ticket> findByEscalatedFalseAndDueLessThanEqualAndStatusIn(Instant now, Collection<Stage> stages);
}
