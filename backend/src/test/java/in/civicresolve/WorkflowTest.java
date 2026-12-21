package in.civicresolve;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={
    "spring.datasource.url=jdbc:h2:mem:civic;MODE=MySQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop", "ADMIN_PASSWORD=temporary-test-fixture"
})
@Transactional
class WorkflowTest {
    @Autowired Accounts accounts;
    @Autowired Tickets tickets;
    @Autowired Workflow workflow;

    Account person(String name, Role role, String team) {
        return accounts.save(new Account(name, "unused", role, team));
    }

    Report leak() {
        return new Report("Pipe leak", "Water is pooling here", "Aster Lane", "North", "", false, null);
    }

    @Test void balancesEligibleOfficersAndLimitsVisibility() {
        var citizen = person("anu", Role.CITIZEN, "");
        var other = person("sam", Role.CITIZEN, "");
        person("amy", Role.OFFICER, "Roads");
        person("dev", Role.OFFICER, "Water");
        var second = person("jay", Role.OFFICER, "");
        var t = workflow.submit(citizen, leak());
        assertEquals("Water", t.department);
        assertEquals(Priority.HIGH, t.priority);
        assertEquals("dev", t.officer);
        assertEquals("jay", workflow.submit(other, leak()).officer);
        assertFalse(t.visibleTo(other));
        assertFalse(t.visibleTo(second));
        assertEquals(1, workflow.dashboard(citizen).tickets().size());
        assertThrows(ResponseStatusException.class, () -> workflow.update(other, t.id,
            new Change("comment", t.version, "test", null, null, null)));
    }

    @Test void escalatesOnlyOnceAndResetsOnReopen() {
        var user = person("anu", Role.CITIZEN, "");
        var officer = person("dev", Role.OFFICER, "");
        var t = workflow.submit(user, leak());
        t.due = Instant.now().minusSeconds(30);
        workflow.escalateOverdue();
        workflow.escalateOverdue();
        assertTrue(t.escalated);
        assertEquals(3, t.history.size());
        workflow.update(officer, t.id, new Change("start", t.version, "", null, null, null));
        workflow.update(officer, t.id, new Change("resolve", t.version, "Fixed", null, null, null));
        workflow.update(user, t.id, new Change("reopen", t.version, "Still wet", null, null, null));
        assertFalse(t.escalated);
        assertTrue(t.due.isAfter(Instant.now()));
        assertEquals(Stage.OPEN, t.status);
    }

    @Test void preventsPrematureClosure() {
        var citizen = person("anu", Role.CITIZEN, "");
        var t = workflow.submit(citizen, leak());
        assertNull(t.officer);
        assertThrows(ResponseStatusException.class, () -> workflow.update(citizen, t.id,
            new Change("close", t.version, "", null, 5, null)));
    }

    @Test void handlesUrgencyAndRejectsInvalidImages() {
        assertEquals(Priority.URGENT, Routing.priority("Exposed wire", false));
        assertEquals(Priority.URGENT, Routing.priority("Road", true));
        assertEquals(Priority.NORMAL, Routing.priority("Tree trimming", false));
        assertThrows(ResponseStatusException.class, () -> Evidence.clean("data:image/svg+xml,bad"));
    }
}
