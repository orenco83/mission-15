"""Check Google accepts the staging callback in a fresh browser. No credentials."""
import os
import shutil
import sys
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

site = ("https://staging.mission15.wiztch.com/" if "--wiztch" in sys.argv
        else "https://mission15-staging.web.app/")
callback = "https://mission15-staging.firebaseapp.com/__/auth/handler"


def collect(request):
    url = urlsplit(request.url)
    if url.hostname == "accounts.google.com":
        redirects.update(parse_qs(url.query).get("redirect_uri", []))


redirects = set()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    page = browser.new_page()
    page.context.on("request", collect)
    if "--candidate" in sys.argv:
        page.route("**/account.js", lambda route: route.fulfill(
            path="dist/web/account.js", content_type="application/javascript"))
    page.goto(site)
    print(page.locator("aside").inner_text())
    page.click("#accountButton")
    with page.expect_popup() as popup:
        page.click("#google")
    google = popup.value
    google.wait_for_url("https://accounts.google.com/**")
    assert callback in redirects, "Wrong OAuth redirect URI"
    google.locator('input#identifierId, input[type=email]').first.wait_for(state="visible", timeout=15000)
    assert "/oauth/error" not in urlsplit(google.url).path
    print("PASS Google accepted the callback and displayed sign-in")
    browser.close()
