"""Exercise authorization against the running MySQL-backed application."""
import os
import secrets
import requests

BASE = "http://127.0.0.1:8080/api/"
PASSWORD = secrets.token_hex(16)


class Client:
    def __init__(self, username, register=False):
        self.http = requests.Session()
        password = os.environ["ADMIN_PASSWORD"] if username == "admin" else PASSWORD
        credentials = dict(username=username, password=password)
        if register:
            self.post("register", dict(**credentials, role="ADMIN"))
        result = self.http.post(BASE + "login", data=credentials, headers=self.headers())
        assert result.status_code == 204, result.status_code

    def headers(self):
        return {"X-CSRF-TOKEN": self.http.get(BASE + "session").json()["csrf"]}

    def post(self, path, body, expected=200):
        result = self.http.post(BASE + path, json=body, headers=self.headers())
        assert result.status_code == expected, (path, result.status_code, result.text[:200])
        return result.json() if expected == 200 and result.content else None

    def dashboard(self):
        result = self.http.get(BASE + "dashboard")
        assert "passwordHash" not in result.text
        return result.json()


assert requests.get(BASE + "dashboard").status_code == 401
assert requests.get(BASE.replace("api/", "v3/api-docs")).status_code == 200
admin = Client("admin")
for name, role in [("dev", "OFFICER"), ("sam", "SUPERVISOR"), ("zoe", "OFFICER")]:
    admin.post("admin/staff", dict(username=name, password=PASSWORD, role=role, department=""))
for_view = Client("anu", True)
other = Client("bob", True)
officer, supervisor, backup = Client("dev"), Client("sam"), Client("zoe")
assert for_view.dashboard()["me"]["role"] == "CITIZEN"
assert for_view.http.post(BASE + "reports", json={}).status_code == 403
for_view.post("admin/departments", dict(name="Transit", keywords="bus"), 403)
admin.post("admin/departments", dict(name="Transit", keywords="bus"))
t = for_view.post("reports", dict(subject="Bus stop cover", description="Shelter needs a new panel",
                                  address="Hill Lane", zone="East", hazard=True))
assert t["officer"] == "dev" and t["department"] == "Transit" and t["priority"] == "URGENT"
assert not other.dashboard()["tickets"] and not backup.dashboard()["tickets"]
path = "reports/" + t["id"]


def act(client, action, expected=200, **kwargs):
    global t
    response = client.post(path, dict(action=action, version=t["version"], **kwargs), expected)
    if response:
        t = response


act(other, "comment", 404, note="Private")
act(for_view, "resolve", 403, note="No")
act(supervisor, "assign", officer="zoe")
assert not officer.dashboard()["tickets"]
act(backup, "start")
stale = t["version"]
act(for_view, "comment", note="Thank you")
for_view.post(path, dict(action="comment", version=stale, note="Duplicate"), 409)
act(backup, "resolve", 400, note="")
act(backup, "resolve", note="Panel replaced")
act(backup, "close", 403, rating=5)
act(for_view, "reopen", note="Still loose")
act(backup, "start")
act(backup, "resolve", note="Fastened panel")
act(for_view, "close", 400, rating=6)
act(for_view, "close", rating=5)
act(for_view, "comment", 403, note="Late")
assert t["status"] == "CLOSED" and t["rating"] == 5
assert len(for_view.dashboard()["tickets"][0]["history"]) == 10
print("Authorization, CSRF, routing, reassignment, versioning, review and closure passed.")
