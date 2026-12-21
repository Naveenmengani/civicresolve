# Connected API

Run the [local stack](../README.md#run-the-full-stack) first. Open [Swagger UI](http://localhost:8080/swagger-ui/index.html) for schemas. The browser client and API use the same origin. The example below describes the connected app.

## Sign in

1. Request `GET /api/session`. Keep the session cookie and read the JSON field `csrf`.
2. Include that value in the `X-CSRF-TOKEN` header for each POST. Maintain the cookie across requests.
3. Register with `POST /api/register` using JSON fields `username` and `password`. The server always creates a citizen here.
4. Send the same fields as form data to `POST /api/login`. Success returns HTTP 204. The login endpoint belongs to Spring Security.
5. Request the session again after login or logout to get the new CSRF token. Use `POST /api/logout` to end the session.

## Submit a case

Send this JSON to `POST /api/reports` from a citizen's session.

```json
{
  "subject": "Water leak near school",
  "description": "A broken pipe is flooding the crossing.",
  "address": "23 Jasmine Lane",
  "zone": "Central",
  "department": "",
  "hazard": false
}
```

An empty department enables keyword detection. The response includes the report ID, version, routing decision, deadline and event history. An optional photo is a JPEG data URL of at most 360,000 characters. The client resizes photos before submission. The server decodes and rewrites valid JPEGs with sides up to 1,200 pixels.

## Read and update

`GET /api/dashboard` returns the current account, departments, permitted user directory entries and visible reports. Send changes as JSON to `POST /api/reports/{id}`. Each update must include the latest version from the server.

| Action | Additional fields | Who |
|---|---|---|
| assign | officer username as `officer` | Supervisor or admin |
| start | None | Assigned officer |
| resolve | Required `note` and optional `photo` | Assigned officer |
| reopen | Required `note` | Owner |
| close | `rating` from 1 to 5 and optional `note` | Owner |
| comment | Required `note` | Anyone with access before closure |

Example for an assigned officer who sees a version of 0 on an open complaint.

```json
{"action":"start","version":0}
```

Use the returned version for the next request. A stale version produces HTTP 409. Reload the report before retrying. HTTP 400 indicates invalid input, 401 requires login, 403 indicates a failed permission, transition or CSRF check, and 404 covers missing or inaccessible report IDs.

## Administration

- `POST /api/admin/staff` takes `username`, `password`, `role` and `department`. Role must be OFFICER or SUPERVISOR. An empty department gives an officer general coverage.
- `POST /api/admin/departments` takes `name` and a comma-separated string of `keywords`.

See [the integration tests](../tests/api.py) for working requests that use disposable accounts against a fresh test database.
