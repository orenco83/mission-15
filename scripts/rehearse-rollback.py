"""Re-release an earlier Firebase Hosting version on a temporary preview channel."""
import json
import os
import re
import sys
import time
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import sync_playwright

SITE = "mission15-staging"
API = f"https://firebasehosting.googleapis.com/v1beta1/projects/{SITE}/sites/{SITE}"
VERSION_PATH = re.compile(
    r"(?:projects/(?:mission15-staging|51555941406|-)/)?sites/mission15-staging/versions/[A-Za-z0-9_-]+"
)


def hosting(path, body=None):
    headers = {"Authorization": "Bearer " + os.environ["HOSTING_TOKEN"]}
    if body is not None:
        headers["Content-Type"] = "application/json"
    req = Request(API + path, data=json.dumps(body).encode() if body is not None else None, headers=headers)
    with urlopen(req, timeout=20) as response:
        return json.load(response)


def public_file(url, path, attempt):
    request = Request(f"{url}/{path}?rehearsal={attempt}-{time.time_ns()}", headers={"Cache-Control": "no-cache"})
    with urlopen(request, timeout=15) as response:
        return response.read().decode()


def shell(url, expected=None, different=None):
    for attempt in range(1, 13):
        try:
            html = public_file(url, "latest", attempt)
            worker = public_file(url, "sw.js", attempt)
        except OSError:
            time.sleep(3)
            continue
        banner = re.search(r"Staging · ([0-9a-f]{7}) · Test data only", html)
        cache = re.search(r'const CACHE = "(mission15-v[\d.]+)"', worker)
        if banner and cache:
            pair = (banner[1], cache[1])
            if (expected is None or pair == expected) and (different is None or all(
                a != b for a, b in zip(pair, different)
            )):
                return pair
        time.sleep(3)
    raise RuntimeError("Expected staging build and worker did not appear")


def release(channel, version):
    assert re.fullmatch(r"rollback-\d+-\d+", channel)
    assert VERSION_PATH.fullmatch(version), "Unexpected Hosting version path"
    result = hosting(f"/channels/{channel}/releases?" + urlencode({"versionName":version}), {})
    returned = result["version"]["name"]
    assert VERSION_PATH.fullmatch(returned) and returned.rsplit("/", 1)[1] == version.rsplit("/", 1)[1]


def verify_browser(context, url, build, cache, seed=False):
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(20000)
    try:
        page.goto(f"{url}/latest?review=1&illustrated=1&rehearsal={time.time_ns()}")
        page.get_by_text(f"Staging · {build} · Test data only").wait_for()
        if not seed:
            page.evaluate("async () => { await (await navigator.serviceWorker.ready).update() }")
        page.wait_for_function(
            """async name => {
                const worker = await navigator.serviceWorker.ready;
                if (!navigator.serviceWorker.controller || !(await caches.has(name))) return false;
                const saved = await (await caches.open(name)).match(worker.scope);
                return Boolean(saved);
            }""", arg=cache, timeout=30000,
        )
        if seed:
            page.evaluate("choose(1,0);put('0-0','11');guideStart();skipStep();pause()")
        else:
            assert page.evaluate("data['1-0'].results['0-0']") == "11"
        assert page.evaluate("readPositions()['1-0'].idx") == 0
        assert not errors, errors
    finally:
        page.close()

    # The banner can come from an installed cache before that worker controls
    # the page. Wait for activation to remove the old cache and load the app.
    for _ in range(10):
        context.set_offline(True)
        offline = context.new_page()
        try:
            offline.goto(url + "/latest?review=1&illustrated=1", wait_until="domcontentloaded")
            if not offline.get_by_text(f"Staging · {build} · Test data only").is_visible():
                continue
            ready = offline.evaluate(
                r"""async expected => {
                    const shells = (await caches.keys()).filter(name => /^mission15-v[\d.]+$/.test(name));
                    return !!navigator.serviceWorker.controller && shells.length === 1 &&
                        shells[0] === expected && typeof data !== "undefined" &&
                        typeof readPositions === "function";
                }""", cache,
            )
            if not ready:
                continue
            assert offline.evaluate("data['1-0'].results['0-0']") == "11"
            assert offline.evaluate("readPositions()['1-0'].idx") == 0
            offline.evaluate("recover(1,0);start()")
            offline.wait_for_function("Number(document.querySelector('#demo canvas')?.dataset.frame)>0")
            print(f"Verified {build} with cached playback, saved workout and logged reps", flush=True)
            return
        finally:
            context.set_offline(False)
            offline.close()
            time.sleep(1)
    raise RuntimeError(f"The offline shell did not activate for build {build}")


def main(previous):
    live = hosting("/channels/live")["release"]["version"]["name"]
    if live == previous:
        raise RuntimeError("The current release and rollback release must differ")
    expected = shell(f"https://{SITE}.web.app")
    assert expected[0] == os.environ["GITHUB_SHA"][:7]
    channel = f"rollback-{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
    assert re.fullmatch(r"rollback-\d+-\d+", channel)
    url = hosting("/channels?" + urlencode({"channelId":channel}), {"ttl":"3600s"})["url"]
    host = urlsplit(url)
    assert host.scheme == "https" and re.fullmatch(r"mission15-staging--rollback-[a-z0-9-]+\.web\.app", host.netloc)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM"])
        context = browser.new_context(is_mobile=True, has_touch=True, viewport={"width":390,"height":844},
                                      user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")
        release(channel, live)
        verify_browser(context, url, *shell(url, expected=expected), seed=True)
        release(channel, previous)
        verify_browser(context, url, *shell(url, different=expected))
        release(channel, live)
        verify_browser(context, url, *shell(url, expected=expected))
    assert hosting("/channels/live")["release"]["version"]["name"] == live
    assert shell(f"https://{SITE}.web.app", expected=expected) == expected
    print("Rollback and restoration passed on the temporary Hosting channel", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
