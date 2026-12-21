"""Run once against Pages assets and once against Spring Boot."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

demo = sys.argv[1] == "demo"
url = "http://127.0.0.1:4173/civicresolve/" if demo else "http://127.0.0.1:8080/"
Path("screenshots").mkdir(exist_ok=True)
errors = []
with sync_playwright() as engine:
    browser = engine.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1380, "height": 1050})
    page.set_default_timeout(8000)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(url)

    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    def field(name):
        return page.get_by_label(name, exact=True)

    if not demo:
        click("Register as a citizen")
        field("Username").fill("citizentest")
        field("Password").fill("browser-test-only-2026")
        click("Create account")
    expect(page.get_by_role("heading", name="My reports", exact=False)).to_be_visible()
    if demo:
        page.evaluate("document.fonts.ready")
        page.screenshot(path="screenshots/dashboard.png", full_page=True)
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path="screenshots/mobile.png", full_page=True)
    click("New report")
    field("Subject").fill("Water leak near school")
    field("Description").fill("A broken pipe near the crossing.")
    field("Street or landmark").fill("23 Jasmine Lane")
    if demo:
        assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    click("Submit report")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_contain_text("Water leak near school")
    expect(dialog).to_contain_text("Water • dev")
    expect(dialog).to_contain_text("High")
    field("Add a comment").fill("Water is still flowing.")
    click("Post comment")
    expect(dialog).to_contain_text("Water is still flowing.")
    click("Close")
    page.reload()
    expect(page.get_by_text("Water leak near school", exact=True)).to_be_visible()
    if demo:
        page.set_viewport_size({"width": 1380, "height": 1050})
        field("Demo role").select_option("dev")
        expect(page.get_by_role("heading", name="Work queue", exact=False)).to_be_visible()
        page.get_by_text("Water leak near school", exact=True).click()
        click("Start work")
        field("Resolution note").fill("Pipe replaced and tested.")
        click("Mark resolved")
        expect(dialog).to_contain_text("Pipe replaced and tested.")
        click("Close")
        field("Demo role").select_option("anika")
        expect(page.get_by_role("heading", name="My reports", exact=False)).to_be_visible()
        page.get_by_text("Water leak near school", exact=True).click()
        field("Rating").select_option("5")
        click("Rate and close")
        expect(dialog).to_contain_text("Rated 5/5")
        click("Close")
        click("Insights")
        expect(page.get_by_text("Zone map")).to_be_visible()
        click("Reset")
        click("Restore sample reports")
        expect(page.get_by_text("Water leak near school", exact=True)).to_have_count(0)
    else:
        click("Sign out")
        expect(page.get_by_role("button", name="Sign in")).to_be_visible()
    assert not errors, errors
    browser.close()
    print("Browser flow passed for", sys.argv[1])
