package in.civicresolve;

import java.security.Principal;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.dao.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api")
class Api {
    record Credentials(String username, String password, Role role, String department) {}
    record Team(String name, String keywords) {}
    private final Accounts accounts;
    private final Directory directory;
    private final Workflow workflow;

    Api(Accounts accounts, Directory directory, Workflow workflow) {
        this.accounts = accounts;
        this.directory = directory;
        this.workflow = workflow;
    }

    @GetMapping("/session")
    Map<String,Object> session(Principal user, CsrfToken token) {
        return Map.of("authenticated", user != null, "csrf", token.getToken());
    }

    @PostMapping("/register")
    void register(@RequestBody Credentials c) {
        directory.create(c.username(), c.password(), Role.CITIZEN, "");
    }

    @PostMapping("/admin/staff")
    void staff(@RequestBody Credentials c) {
        if (c.role() != Role.OFFICER && c.role() != Role.SUPERVISOR)
            throw new ResponseStatusException(BAD_REQUEST, "Choose a staff role.");
        directory.create(c.username(), c.password(), c.role(), c.department());
    }

    @PostMapping("/admin/departments")
    void department(@RequestBody Team team) {
        directory.addDepartment(team.name(), team.keywords());
    }

    @GetMapping("/dashboard")
    Dashboard dashboard(Principal p) {
        return workflow.dashboard(user(p));
    }

    @PostMapping("/reports")
    Ticket report(Principal p, @Valid @RequestBody Report report) {
        return workflow.submit(user(p), report);
    }

    @PostMapping("/reports/{id}")
    Ticket update(Principal p, @PathVariable String id, @Valid @RequestBody Change change) {
        return workflow.update(user(p), id, change);
    }

    private Account user(Principal p) {
        return accounts.findById(p.getName()).orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> error(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message",
            e.getReason() == null ? "This action is unavailable." : e.getReason()));
    }

    @ExceptionHandler({OptimisticLockingFailureException.class, DataIntegrityViolationException.class})
    ResponseEntity<?> conflict() {
        return ResponseEntity.status(CONFLICT).body(Map.of("message", "Data changed. Refresh and retry."));
    }
}
