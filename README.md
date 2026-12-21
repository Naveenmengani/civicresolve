# CivicResolve

**Smart Complaint Management System** · Report. Track. Resolve.

[Try the interactive demo](https://naveenmengani.github.io/civicresolve/) · [Follow a complaint through the code](docs/WALKTHROUGH.md) · [View test runs](https://github.com/Naveenmengani/civicresolve/actions/workflows/delivery.yml)

A citizen reports a leaking pipe. CivicResolve routes the complaint to Water, assigns an eligible officer with the lightest workload and sets a repair target. The officer records the fix. The resident can verify the work, give feedback or reopen the report.

![Citizen dashboard with status totals and five fictional reports](docs/dashboard.png)

[See the mobile layout](docs/mobile.png)

## Try it in two minutes

1. Open the [demo](https://naveenmengani.github.io/civicresolve/). As **Anika**, open the resolved water leak and choose **Still unresolved**. Explain why and reopen it.
2. Use the account menu to switch to **Dev**. Find the report, start work, describe the repair and mark it resolved.
3. Switch back to **Anika**. Rate the repair, close the report and print a receipt.
4. Try **Leela** for escalation review or **Admin** for department routing rules. Use **Reset** to restore the sample.

The public site uses fictional cases and browser storage. Use sample information only. It has no connection to a municipal service. The full-stack version runs separately with authenticated users and a MySQL database.

## What each role can do

| Role | Visibility and actions |
|---|---|
| Citizen | Submit and search personal reports, attach a photo, comment, check history, reopen a repair, rate and close it. |
| Officer | Work on assigned cases, sort by priority or deadline, record a resolution and attach an after photo. |
| Supervisor | Review all reports, filter escalations and assign or reassign eligible officers. |
| Admin | Supervise the queue, create staff accounts and add departments with routing keywords. |

All roles can view activity, filter a five-zone schematic map, inspect department totals and export a CSV summary of the reports they can see.

## How a report moves

```mermaid
stateDiagram-v2
    [*] --> Open: Citizen submits
    Open --> InProgress: Assigned officer starts
    InProgress --> Open: Manager reassigns
    InProgress --> Resolved: Officer records repair
    Resolved --> Open: Resident reopens
    Resolved --> Closed: Resident rates repair
    Closed --> [*]
```

- **Routing** counts matching keywords in the subject and description. Alphabetical order breaks ties. An unmatched report goes to General. The citizen can override the suggestion.
- **Priority** sets a six-hour target for urgent hazards, 24 hours for high priority and 72 hours for normal work. These are example service targets.
- **Assignment** considers department officers and generalists. An empty pool leaves the ticket available for manual assignment.
- **Escalation** flags overdue active reports once per deadline. Reassigning preserves the deadline. Reopening starts a new one.
- **Duplicate hints** identify the same zone and department among the current citizen's active complaints.
- **Updates** refresh on window focus and every 30 seconds while visible. The Java scheduler checks deadlines each minute. In the demo, checks run when data is read.

## Run the full stack

Docker with Compose is the only local build prerequisite. Download the [source ZIP](https://github.com/Naveenmengani/civicresolve/archive/refs/heads/main.zip) and extract it, or clone the repository. Open a terminal in the folder containing compose.yaml.

1. Copy `.env.example` to `.env`. On Windows PowerShell use `Copy-Item .env.example .env`. On Linux or macOS use `cp .env.example .env`.
2. Edit `.env` and choose two different random passwords for `DB_PASSWORD` and `ADMIN_PASSWORD`. Use 20–48 letters and digits each. Keep this file private.
3. Run `docker compose up --build -d`. Follow startup with `docker compose logs -f app`.
4. Open [localhost:8080](http://localhost:8080). Sign in as **admin** with your chosen admin password. Open **Manage** and add an officer covering all departments. Optionally add a supervisor.
5. Sign out and choose **Register as a citizen**. Submit a report. Use another browser profile to sign in as the officer and process it.
6. Use `docker compose down` to stop. The named MySQL volume keeps your data. Bootstrap passwords apply to a fresh database. Editing the environment file alone does not reset existing accounts.

The app binds to the local computer. The database has no published port. This setup is for development with sample data.

## Architecture and verification

| Layer | Implementation |
|---|---|
| UI | [React and TypeScript](frontend/src) with Vite, Tailwind CSS, Lucide icons and a locally bundled font |
| API | [Java 21 and Spring Boot](backend/src/main/java/in/civicresolve) with Spring Security, session cookies, CSRF checks, BCrypt and Bean Validation |
| Persistence | Spring Data JPA, Hibernate and MySQL 8.4. Ticket versions prevent stale updates. Events preserve order. |
| Tests | [JUnit and H2](backend/src/test/java/in/civicresolve/WorkflowTest.java), [HTTP integration checks](tests/api.py) and [Playwright browser journeys](tests/browser.py) |
| Delivery | [GitHub Actions](.github/workflows/delivery.yml) builds both modes, runs the Docker stack and publishes the demo after successful checks on main. |

For the API schema, open [Swagger UI](http://localhost:8080/swagger-ui/index.html) while the app is running. [API notes](docs/API.md) explain authentication, CSRF and the report endpoints.

To run just the Java tests with Java 21 and Maven, use `mvn -f backend/pom.xml verify`. For UI work with Node 22, run `npm ci` in `frontend` followed by `npm run demo`. Use `npm run dev` for a connected UI with a backend on port 8080.

## Design limits

This is a learning project. The smart features use deterministic rules. The zone map is illustrative. Photos and timeline entries load with the dashboard, which is suitable for small data sets. For a larger deployment, add pagination, private object storage, schema migrations, rate limits, account recovery, audit retention rules and concurrency controls for assignment. The public demo offers simulated roles and local data only.

## Credits

A new, AI-assisted portfolio implementation for Naveen Kumar Mengani, inspired by an earlier team project idea. The code and sample records were created independently for this repository.
