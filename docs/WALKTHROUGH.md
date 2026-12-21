# From a leaking pipe to a closed report

Use the [demo](https://naveenmengani.github.io/civicresolve/) in one browser. Pick **Citizen · Anika** from the account menu. The steps below also work with actual accounts in the [Docker setup](../README.md#run-the-full-stack).

## Try the full loop

1. Select **New report**. Use "Water leak near school" as the subject, "A broken pipe is flooding the crossing" as the description and "23 Jasmine Lane" as the landmark. Leave **Auto-detect** selected.
2. Look at the routing hint. Water wins because the text includes water, pipe, leak and flood. High priority means the target is 24 hours. Check the safety box to see the target change to six hours. Uncheck it for this exercise.
3. Submit. Copy the CR identifier from the dialog. Notice the two events. Anika wrote the first one. The routing service wrote the second and selected Dev.
4. Close the dialog. Change the account to **Officer · Dev** and search by ID. Open the report and select **Start work**. Add "Replaced the pipe and checked for leaks" and select **Mark resolved**.
5. Return to Anika. Choose **Still unresolved**, add "There is still a drip at the joint" and reopen. Dev keeps the assignment. The deadline restarts and the earlier events remain in the timeline.
6. As Dev, start and resolve the repair again. Return to Anika, choose a rating, and select **Rate and close**. Print the receipt using the browser's Save as PDF option.
7. Switch to **Supervisor · Leela** to see the escalated waste collection report. Try reassigning the open road report to Ravi. Switch to **Admin** to add a department with keywords. **Reset** restores the sample data after confirmation.

The demo simulates these users locally. Each device has its own reports. A receipt QR opens a link to a report, so an account with access and the corresponding data must be available. A QR grants no extra permissions.

## What happens in the full stack

```mermaid
sequenceDiagram
    participant C as Citizen
    participant R as React
    participant J as Spring Boot
    participant D as MySQL
    C->>R: Submit the form
    R->>J: POST /api/reports with CSRF token
    J->>D: Load account and department rules
    J->>D: Count active reports per eligible officer
    J->>D: Store report and ordered events
    J-->>R: Return ID and version
    R->>J: GET /api/dashboard
    J-->>R: Return the citizen's reports
    R-->>C: Open the new timeline
```

### Read the entry points first

| File | What to look for |
|---|---|
| [CivicResolve.java](../backend/src/main/java/in/civicresolve/CivicResolve.java) | The JVM calls main. Spring scans this package and enables the scheduled deadline check. |
| [SecurityConfig.java](../backend/src/main/java/in/civicresolve/SecurityConfig.java) | Lines 12–22 build the password encoder and user lookup. Lines 24–38 restrict API access, handle form login, and invalidate sessions at logout. |
| [Forms.tsx](../frontend/src/Forms.tsx) | ReportForm keeps input in React state. The submit handler calls the shared submit function. Photo turns a chosen image into a smaller JPEG. |
| [main.tsx](../frontend/src/main.tsx) | App loads the dashboard, sends changes, reloads the permitted reports and selects a dialog by ID. |
| [api.ts](../frontend/src/api.ts) | load reads the session and CSRF token. send uses HTTP in connected mode. The demo build delegates to [demo.ts](../frontend/src/demo.ts). |
| [Api.java](../backend/src/main/java/in/civicresolve/Api.java) | Lines 55–58 validate incoming JSON and hand the report to Workflow. Lines 60–67 handle changes and look up the signed-in user. |

### Read the submission method line by line

Open [Workflow.java, lines 50–77](../backend/src/main/java/in/civicresolve/Workflow.java#L50-L77) beside this table. Spring wraps the service in a transaction, so a failed submission can roll back together.

| Line | Meaning |
|---|---|
| 50 | Accept the signed-in account and a validated report. Return the saved ticket. |
| 51 | Reject every role except citizen. Hiding a button alone would leave the API open to misuse. |
| 52 | Reject zones outside the five supported choices. |
| 53 | Combine the subject and description for classification. |
| 54 | Create the Java object that will map to a database row. |
| 55 | Create the public reference by shortening a random UUID. The primary key prevents duplicate IDs. |
| 56 | Take ownership from the authenticated account. The browser cannot choose another owner. |
| 57 | Capture the creation time as an Instant. |
| 58 | Strip leading and trailing whitespace from the subject. |
| 59 | Strip the address in the same way. |
| 60 | Copy the validated zone. |
| 61 | Start at OPEN. |
| 62 | Check whether the citizen left the department blank. |
| 63 | Run keyword matching for a blank choice, otherwise use the selected team. |
| 64 | Check that the database contains the exact team name. |
| 65 | Stop with HTTP 400 if the name is invalid. |
| 66 | Derive urgency from the safety flag and phrases. |
| 67 | Compute the due time using the target for that priority. |
| 68 | Clean optional evidence and append the citizen's original description to the timeline. |
| 69 | Load officer accounts and start a Java stream. |
| 70 | Keep officers in the correct department and officers who can work across departments. |
| 71 | Compare eligible officers by the number of open and in-progress reports. |
| 72 | Break equal workloads alphabetically for predictable tests. |
| 73 | Use the winning username. With no candidate the report stays unassigned for a supervisor. |
| 74 | Build a short explanation of the routing decision. |
| 75 | Append that explanation as the second event. |
| 76 | Ask Spring Data JPA to persist the ticket and flush SQL. The transaction commits when the service returns successfully. |
| 77 | End the method. |

### Follow the next request

Open [Workflow.update](../backend/src/main/java/in/civicresolve/Workflow.java#L79-L135). Lines 80–81 filter the ticket by who is signed in. A missing or inaccessible report returns 404. Lines 82–83 compare the version the browser saw with the current version. Lines 84–88 prepare identity checks and the optional note.

| Lines | Request | Rule |
|---|---|---|
| 90–99 | assign | A manager can choose another eligible officer for active work. The deadline stays in place. |
| 100–104 | start | Only the assigned officer can start an open ticket. |
| 105–111 | resolve | That officer must describe the completed repair. |
| 112–118 | reopen | The owner provides a reason and gets a new deadline. |
| 119–125 | close | The owner supplies an integer score from 1 to 5. |
| 126–132 | comment | People with access may comment until closure. Unknown actions fail. |
| 133–135 | save | Append the event and save the changed ticket. |
| 137–142 | scheduled check | Once per minute, look for outstanding work past its deadline. |

[Ticket.java](../backend/src/main/java/in/civicresolve/Ticket.java) stores events in order. Its version field lets Hibernate catch overlapping writes even if two requests initially read the same version. The escalation method checks the flag before adding an event. The next scan skips already escalated cases.

### Three interview exercises

1. **Why have both resolved and closed?** An officer can report a repair without earning the right to approve their own work. The resident either accepts the outcome or sends it back.
2. **What happens if two people edit a complaint at once?** One save wins. The older version receives a conflict response. Refresh before deciding whether to repeat the action. Find the stale comment test in [api.py](../tests/api.py).
3. **How would you improve assignment at scale?** The current implementation counts active work during comparison and two submissions could pick the same officer. Aggregate workloads in one query and coordinate concurrent assignments. Test two simultaneous submissions before claiming strict balancing.

### Make a small change yourself

Try a new department called Transit with keywords **bus, shelter, transit**. Submit "Bus shelter roof" and check the suggested department. Next, add a unit test for ties in [Routing.java](../backend/src/main/java/in/civicresolve/Routing.java). Run it in a branch and explain which team wins when two scores are equal.
