"""Browser smoke test of both generated artifacts. Run after npm test."""
from contextlib import ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import shutil
import threading

from playwright.sync_api import sync_playwright


def launch(stack, target):
    server = ThreadingHTTPServer(("127.0.0.1", 0),
                                 partial(SimpleHTTPRequestHandler, directory="dist/" + target))
    stack.callback(server.server_close)
    stack.callback(server.shutdown)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}/"


with ExitStack() as stack:
    web, mobile = [launch(stack, name) for name in ("web", "mobile")]
    pw = stack.enter_context(sync_playwright())
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    stack.callback(browser.close)
    p = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
    p.set_default_timeout(7000)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.goto(web)
    p.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
    assert p.evaluate("choose(1,0);put('0-0','11');saveCheckIn(true,MissionHistory.localDay(),750)")
    p.evaluate("view('progress')")
    p.get_by_text("Backup & restore",exact=True).click()
    with p.expect_download() as download:
        p.get_by_text("Export JSON backup").click()
    path = download.value.path()
    record = json.loads(path.read_text())["1-0"]
    assert record["results"]["0-0"] == "11"
    assert list(record["timerSeconds"].values()) == [750]
    p.goto(mobile+"?review=1&illustrated=1")
    assert p.evaluate("localStorage.getItem(key) === null")
    assert p.evaluate("async()=>!(await navigator.serviceWorker.getRegistrations()).length")
    assert p.locator("#downloads").is_hidden()
    p.evaluate("view('progress')")
    p.on("dialog",lambda d: d.accept())
    p.get_by_text("Backup & restore",exact=True).click()
    p.get_by_label("Import missing sessions").set_input_files(str(path))
    p.wait_for_function("data['1-0']?.results['0-0']==='11'")
    assert p.evaluate("data['1-0'].timerSeconds[MissionHistory.localDay()]") == 750
    p.reload()
    p.evaluate("choose(1,0);guideStart();skipStep()")
    p.wait_for_function("document.querySelector('#guided video')?.videoWidth===960")
    assert p.evaluate("record().results['0-0']") == "11"
    assert not errors, errors
    print("PASS separate origins, backup transfer, reload and bundled guided video")
