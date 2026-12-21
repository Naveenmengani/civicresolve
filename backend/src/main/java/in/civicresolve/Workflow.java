package in.civicresolve;

import java.time.Instant;
import java.util.*;
import jakarta.validation.constraints.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

record Report(@NotBlank @Size(min=5,max=100) String subject,
              @NotBlank @Size(min=8,max=1200) String description,
              @NotBlank @Size(max=140) String address,
              @NotBlank String zone, String department, boolean hazard, String photo) {}

record Change(@NotBlank String action, @NotNull Long version, @Size(max=1200) String note,
              String officer, Integer rating, String photo) {}

record Dashboard(Account me, List<Department> teams, List<Account> people, List<Ticket> tickets) {}

@Service
@Transactional
class Workflow {
    private final Tickets tickets;
    private final Accounts accounts;
    private final Departments teams;

    Workflow(Tickets tickets, Accounts accounts, Departments teams) {
        this.tickets = tickets;
        this.accounts = accounts;
        this.teams = teams;
    }

    @Transactional(readOnly=true)
    public Dashboard dashboard(Account user) {
        var visible = switch (user.role) {
            case CITIZEN -> tickets.findByOwner(user.username);
            case OFFICER -> tickets.findByOfficer(user.username);
            default -> tickets.findAll();
        };
        List<Account> people = switch (user.role) {
            case ADMIN -> accounts.findAll();
            case SUPERVISOR -> accounts.findByRole(Role.OFFICER);
            default -> List.of();
        };
        return new Dashboard(user, teams.findAll(), people, visible);
    }

    public Ticket submit(Account user, Report r) {
        if (user.role != Role.CITIZEN) throw new ResponseStatusException(FORBIDDEN);
        if (!Routing.ZONES.contains(r.zone())) throw bad("Choose a valid zone.");
        String text = r.subject() + " " + r.description();
        Ticket t = new Ticket();
        t.id = "CR-" + UUID.randomUUID().toString().substring(0, 12).replace("-", "").toUpperCase(Locale.ROOT);
        t.owner = user.username;
        t.created = Instant.now();
        t.subject = r.subject().strip();
        t.address = r.address().strip();
        t.zone = r.zone();
        t.status = Stage.OPEN;
        t.department = r.department() == null || r.department().isBlank()
            ? Routing.detect(text, teams.findAll()) : r.department();
        if (teams.findById(t.department).filter(team -> team.name.equals(t.department)).isEmpty())
            throw bad("Unknown department.");
        t.priority = Routing.priority(text, r.hazard());
        t.resetDeadline(t.created);
        t.record(t.owner, "Submitted", r.description().strip(), Evidence.clean(r.photo()));
        t.officer = accounts.findByRole(Role.OFFICER).stream()
            .filter(a -> a.eligible(t.department))
            .min(Comparator.comparingLong((Account a) -> tickets.countByOfficerAndStatusIn(a.username, Routing.ACTIVE))
                .thenComparing(a -> a.username))
            .map(a -> a.username).orElse(null);
        String route = t.department + (t.officer == null ? " • Awaiting assignment" : " • " + t.officer);
        t.record("System", "Routed", route, null);
        return tickets.saveAndFlush(t);
    }

    public Ticket update(Account user, String id, Change c) {
        Ticket t = tickets.findById(id).filter(x -> x.visibleTo(user))
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        if (!Objects.equals(t.version, c.version()))
            throw new ResponseStatusException(CONFLICT, "This report changed. Refresh and try again.");
        boolean officer = user.role == Role.OFFICER && user.username.equals(t.officer);
        boolean owner = user.username.equals(t.owner);
        String note = Objects.toString(c.note(), "").strip();
        String label;
        String photo = null;
        switch (c.action()) {
            case "assign" -> {
                require(user.manages() && t.active());
                var next = accounts.findById(Objects.toString(c.officer(), ""))
                    .filter(a -> a.eligible(t.department)).orElseThrow(() -> bad("Choose an eligible officer."));
                if (next.username.equals(t.officer)) throw bad("Already assigned.");
                t.officer = next.username;
                t.status = Stage.OPEN;
                note = next.username;
                label = "Assigned";
            }
            case "start" -> {
                require(officer && t.status == Stage.OPEN);
                t.status = Stage.IN_PROGRESS;
                label = "Work started";
            }
            case "resolve" -> {
                require(officer && t.status == Stage.IN_PROGRESS);
                if (note.isEmpty()) throw bad("Add a resolution note.");
                t.status = Stage.RESOLVED;
                photo = Evidence.clean(c.photo());
                label = "Resolved";
            }
            case "reopen" -> {
                require(owner && t.status == Stage.RESOLVED);
                if (note.isEmpty()) throw bad("Explain what is still wrong.");
                t.status = Stage.OPEN;
                t.resetDeadline(Instant.now());
                label = "Reopened";
            }
            case "close" -> {
                require(owner && t.status == Stage.RESOLVED);
                if (c.rating() == null || c.rating() < 1 || c.rating() > 5) throw bad("Rate the repair from 1 to 5.");
                t.rating = c.rating();
                t.status = Stage.CLOSED;
                label = "Closed";
            }
            case "comment" -> {
                require(t.status != Stage.CLOSED);
                if (note.isEmpty()) throw bad("Write a comment.");
                label = "Comment";
            }
            default -> throw bad("Unknown action.");
        }
        t.record(user.username, label, note, photo);
        return tickets.saveAndFlush(t);
    }

    @Scheduled(fixedDelay=60000, initialDelay=60000)
    public void escalateOverdue() {
        Instant now = Instant.now();
        tickets.findByEscalatedFalseAndDueLessThanEqualAndStatusIn(now, Routing.ACTIVE)
            .forEach(t -> t.escalate(now));
    }

    private void require(boolean allowed) {
        if (!allowed) throw new ResponseStatusException(FORBIDDEN, "Action unavailable for this role or status.");
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(BAD_REQUEST, message);
    }
}
