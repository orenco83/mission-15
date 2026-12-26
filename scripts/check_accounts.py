"""Run against the demo-mission15 emulators and staged web artifact only."""
import json
import os
import shutil
import uuid
import tempfile
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright

auth = "http://127.0.0.1:9099/"
auth_api = auth+"identitytoolkit.googleapis.com/v1/accounts:"
site = "http://127.0.0.1:5000/"
password = uuid.uuid4().hex
email = uuid.uuid4().hex+"@example.test"
errors = []


def call(url, body=None, token=None, method=None):
    headers = {"Content-Type":"application/json"}
    if token:
        headers["Authorization"] = "Bearer "+token
    req = Request(url, data=json.dumps(body).encode() if body is not None else None,
                  headers=headers, method=method)
    with urlopen(req) as r:
        return json.load(r)


def denied(*args):
    try:
        call(*args)
    except HTTPError as e:
        assert e.code in (401, 403), e.code
    else:
        raise AssertionError("Unexpected Firestore access")


def codes():
    return call(auth+"emulator/v1/projects/demo-mission15/oobCodes")["oobCodes"]


def login():
    return call(auth_api+"signInWithPassword?key=demo-key",
                dict(email=email,password=password,returnSecureToken=True))


def page(browser):
    p = browser.new_page(viewport=dict(width=375,height=740),is_mobile=True,has_touch=True)
    p.set_default_timeout(7500)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("dialog",lambda d:d.dismiss() if d.type=="prompt" else d.accept())
    p.goto(site)
    p.click("#accountButton")
    p.wait_for_selector("#mode")
    return p


def submit(p):
    p.fill("#email",email)
    p.fill("#password",password)
    p.click("#credentials button")


def sync(p):
    first_sync = p.locator("#sync").inner_text() == "Turn on sync"
    p.click("#sync")
    if first_sync:
        p.click("#confirmSync")
    p.wait_for_function("accountMessage.textContent.includes('Synced just now')")


def favorite(p, exercise):
    p.get_by_role("button",name="Explore",exact=True).click()
    p.get_by_role("button",name="Exercises",exact=True).click()
    p.get_by_role("searchbox").fill(exercise)
    p.locator(".exerciseResults button").click()
    p.get_by_role("button",name="Save to favorites").click()
    p.get_by_role("dialog").get_by_role("button",name="Close").click()
    assert p.evaluate("name => readFavorites().has(name)",exercise)


def custom_routine(p, name):
    p.get_by_role("button",name="Home",exact=True).click()
    p.get_by_text("Choose another workout",exact=False).click()
    p.get_by_role("button",name="Create routine").click()
    editor=p.get_by_role("dialog",name="Create routine")
    editor.get_by_label("Routine name").fill(name)
    editor.get_by_label("Exercise",exact=True).select_option("Bird dogs")
    editor.get_by_role("button",name="Add exercise").click()
    editor.get_by_role("button",name="Save routine").click()
    p.locator(".customRoutineCard").filter(has_text=name).wait_for()


def startup_screen(browser):
    context = browser.new_context(viewport={"width":320,"height":667},is_mobile=True,has_touch=True,
                                  service_workers="block",reduced_motion="reduce")
    try:
        p = context.new_page()
        p.set_default_timeout(15000)
        p.goto(site)
        p.click("#accountButton")
        submit(p)
        p.wait_for_selector("#sync")
        p.click("#closeAccount")
        namespace=p.evaluate("historyNamespace")
        p.evaluate("""localStorage.setItem(key, JSON.stringify({"1-0":{results:{"0-0":"9"},done:true}}))""")
        bundle=[]
        p.route("**/account.js?*",lambda route: bundle.append(route))

        def wait_for_splash():
            p.reload(wait_until="commit")
            p.wait_for_selector("#accountStartup")
            p.wait_for_function("typeof accountsReady !== 'undefined' && !accountsReady")
            assert p.locator("main").is_hidden()
            assert not p.locator("#app .hero").count()
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert p.evaluate("getComputedStyle(document.querySelector('.startupSpinner')).animationName")=="none"
            return p.locator("#startupMotivation").inner_text()

        first=wait_for_splash()
        bundle.pop(0).continue_()
        p.wait_for_selector("#accountStartup",state="hidden")
        assert p.evaluate("historyNamespace")==namespace
        assert p.locator("main").is_visible()
        assert p.evaluate("""() =>
            performance.measure("reading time", "m15-splash-visible", "m15-home-visible").duration
        """) >= 3000

        assert wait_for_splash()!=first
        p.wait_for_selector("#continueStartupGuest")
        assert p.get_by_role("button",name="Retry",exact=True).is_visible()
        p.click("#continueStartupGuest")
        assert p.evaluate("historyNamespace===key && data['1-0'].results['0-0']==='9'")
        bundle.pop(0).continue_()
        p.wait_for_load_state("load")
        p.wait_for_timeout(300)  # Allow the emulator's late auth state callback to run.
        assert p.evaluate("accountsReady && guestStartupSelected && historyNamespace===key")
        assert p.locator("#accountButton").inner_text()=="Retry sign-in"
        print("PASS startup splash rotation, signed-in restore and delayed-auth guest isolation")
    finally:
        context.close()


def restart_sync(pw, peer, url, token):
    """Restart Chromium with its on-disk profile and no network."""
    with tempfile.TemporaryDirectory() as profile:
        def launch(offline):
            context = pw.chromium.launch_persistent_context(
                profile, executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                viewport=dict(width=390,height=844), is_mobile=True, has_touch=True,
                offline=offline)
            p = context.pages[0]
            p.set_default_timeout(15000)
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.on("dialog",lambda d:d.accept())
            p.goto(site)
            return p

        mobile = launch(False)
        mobile.wait_for_function("!!navigator.serviceWorker.controller")
        mobile.click("#accountButton")
        mobile.wait_for_selector("#mode")
        submit(mobile)
        mobile.wait_for_selector("#sync")
        sync(mobile)
        mobile.click("#closeAccount")
        mobile.context.set_offline(True)
        mobile.evaluate("choose(3,1);put('0-0','12');guideStart();skipStep();skipStep()")
        mobile.wait_for_function("remaining < 35")
        saved = mobile.evaluate("readPositions()['3-1']")
        assert saved["idx"] == 1 and saved["guided"]
        mobile.context.close()

        # The other device records a different session while the phone is offline.
        peer.evaluate("choose(2,2);put('0-0','7')")
        sync(peer)
        assert peer.evaluate("!data['3-1'] && !readPositions()['3-1']")
        mobile = launch(True)
        mobile.wait_for_selector("#recovery")
        assert mobile.evaluate("historyNamespace !== key && data['3-1'].results['0-0']==='12'")
        mobile.locator("#recovery button").first.click()
        assert mobile.evaluate("[week,day,idx,guided,timer,!!record().done]")==[3,1,1,True,None,False]
        assert 0 < mobile.evaluate("pausedMs") <= saved["ms"]
        mobile.context.set_offline(False)
        mobile.click("#playPause")
        mobile.wait_for_function("!!timer")
        mobile.click('[aria-label="Exit / pause"]')
        mobile.click("#exitSheet .primary")
        mobile.wait_for_function("data['2-2']?.results['0-0']==='7'")
        assert mobile.evaluate("data['3-1'].results['0-0']==='12' && !timer")
        sync(peer)
        assert peer.evaluate("data['3-1'].results['0-0']==='12' && readPositions()['3-1'].idx===1 && !timer")
        before = call(url,None,token)["fields"]
        sync(peer)
        assert call(url,None,token)["fields"] == before
        assert set(json.loads(before["history"]["stringValue"])) == {"1-0","2-2","3-1"}
        mobile.context.close()
        print("PASS offline browser restart, guided recovery, two-way merge, paused position sync and repeat sync")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    a = page(browser)
    a.click("#guest")
    a.get_by_role("button",name="Profile",exact=True).click()
    a.get_by_role("switch",name="Coaching").click()
    a.get_by_role("button",name="Home",exact=True).click()
    assert a.locator(".coaching").is_visible()
    favorite(a,"Bird dogs")
    custom_routine(a,"Guest routine")
    a.evaluate("choose(1,0);put('0-0','8')")
    a.get_by_label("Mission complete").check()
    assert a.evaluate("saveCheckIn(true,MissionHistory.localDay(),740)")
    a.get_by_role("button",name="Progress",exact=True).click()
    a.get_by_role("button",name="Log measurements").click()
    measurement = a.get_by_role("dialog",name="Log measurements")
    measurement.get_by_label("Weight (lb)").fill("147.5")
    measurement.get_by_role("button",name="Save measurements").click()
    a.get_by_role("button",name="Home",exact=True).click()
    a.click(".welcome button")
    a.fill(".profileSheet input","Guest name")
    a.click(".profileSheet .primary")
    a.click(".welcome button")
    a.click(".profileSheet .destination:last-child")
    a.click("#mode")
    submit(a)
    a.wait_for_function("accountMessage.textContent.includes('Open the verification')")
    assert a.evaluate("record().results['0-0'] === undefined")
    assert "Guest name" not in a.text_content(".welcome")
    assert a.locator(".coaching").count() == 0
    assert a.evaluate("readFavorites().size === 0")
    assert a.evaluate("Object.keys(readCustom().routines).length === 0")
    info = login()
    url = "http://127.0.0.1:8080/v1/projects/demo-mission15/databases/(default)/documents/users/"+info["localId"]+"/cycles/legacy"
    denied(url)
    denied(url,None,info["idToken"])
    code=next(c["oobCode"] for c in codes() if c["email"]==email)
    call(auth_api+"update?key=demo-key",{"oobCode":code})
    a.click("#check")
    a.wait_for_selector("#sync")
    a.fill("#nickname","Test runner")
    a.click("#profile")
    a.wait_for_function("accountMessage.textContent.includes('Name saved')")
    a.click("#copyGuest")
    a.set_viewport_size({"width":320,"height":667})
    a.click("#sync")
    a.wait_for_selector("#syncConsent[open]")
    assert a.evaluate("document.activeElement.id") == "declineSync"
    assert a.evaluate("syncConsent.scrollWidth <= syncConsent.clientWidth")
    a.click("#declineSync")
    a.wait_for_function("accountMessage.textContent.startsWith('Sync is off')")
    assert a.evaluate("!localStorage.getItem(historyNamespace+'-synced')")
    try:
        call(url,None,login()["idToken"])
    except HTTPError as err:
        assert err.code == 404
    else:
        raise AssertionError("Dismissing consent created cloud history")
    a.click("#sync")
    a.keyboard.press("Escape")
    a.wait_for_selector("#syncConsent[open]",state="hidden")
    assert a.locator("#sync").inner_text()=="Turn on sync"
    sync(a)
    assert a.evaluate("data['1-0'].results['0-0']")=="8"
    a.click("#closeAccount")
    favorite(a,"Side plank")
    custom_routine(a,"Private routine")
    assert a.evaluate("[...readFavorites()]")==["Side plank"]
    a.click("#accountButton")
    token=login()["idToken"]
    assert call(url,None,token)["fields"]["revision"]["integerValue"]=="1"
    denied(url.replace(info["localId"],"unrelated-user"),None,token)
    denied(url,{"fields":{"revision":{"integerValue":"9"},"history":{"stringValue":"{}"}}},token,"PATCH")
    b = page(browser)
    submit(b)
    b.wait_for_selector("#sync")
    assert b.input_value("#nickname")=="Test runner"
    sync(b)
    assert b.evaluate("data['1-0'].results['0-0']")=="8"
    assert b.evaluate("data['1-0'].workoutDates.includes(MissionHistory.localDay())")
    assert b.evaluate("data['1-0'].timerSeconds[MissionHistory.localDay()]") == 740
    assert b.evaluate("data['1-0'].metrics.weight") == 147.5
    assert b.evaluate("readFavorites().size === 0")
    assert b.evaluate("Object.keys(readCustom().routines).length === 0")
    startup_screen(browser)
    restart_sync(pw, b, url, token)
    a.evaluate("choose(1,0);put('0-0','10')")
    b.evaluate("choose(1,0);put('0-0','11')")
    sync(a)
    b.click("#sync")
    b.wait_for_function("accountMessage.textContent.includes('canceled')")
    assert b.evaluate("record().results['0-0']")=="11"
    assert json.loads(call(url,None,token)["fields"]["history"]["stringValue"])["1-0"]["results"]["0-0"]=="10"
    a.evaluate("choose(4,1);start();pause()")
    a.click("#logout")
    a.wait_for_selector("#mode")
    assert a.evaluate("data['1-0'].results['0-0']")=="8"
    assert not a.locator("#recovery").count()
    assert a.evaluate("[...readFavorites()]")==["Bird dogs"]
    assert a.evaluate("Object.values(readCustom().routines)[0].name")=="Guest routine"
    assert a.locator(".coaching").is_visible()
    a.fill("#email",email)
    a.click("#forgot")
    a.wait_for_function("accountMessage.textContent.includes('inbox')")
    reset_code = next(c["oobCode"] for c in codes() if c["email"]==email and c["requestType"]=="PASSWORD_RESET")
    replacement = uuid.uuid4().hex
    call(auth_api+"resetPassword?key=demo-key",dict(oobCode=reset_code,newPassword=replacement))
    try:
        login()
    except HTTPError as err:
        assert err.code == 400
    else:
        raise AssertionError("Old password still valid")
    password = replacement
    assert login()["localId"] == info["localId"]
    b.click("#closeAccount")
    b.click(".welcome button")
    b.fill(".profileSheet input","Personal")
    b.click(".profileSheet .primary")
    b.click("#accountButton")
    b.click("#logout")
    b.wait_for_selector("#mode")
    assert "Personal" not in b.text_content(".welcome")
    submit(b)
    b.wait_for_selector("#sync")
    assert "Personal" in b.text_content(".welcome")
    b.click("#closeAccount")
    favorite(b,"Heel taps")
    custom_routine(b,"Routine to delete")
    b.get_by_role("button",name="Profile",exact=True).click()
    b.get_by_role("switch",name="Coaching").click()
    assert b.evaluate("localStorage.getItem(historyNamespace+'-coaching-v1')")=="on"
    b.get_by_role("button",name="Home",exact=True).click()
    b.click("#accountButton")
    b.evaluate("choose(2,0);start();pause()")
    b.click("#remove")
    b.wait_for_selector("#mode")
    assert b.evaluate("localStorage.getItem(key) === null")
    assert b.evaluate("uid => !Object.keys(localStorage).some(k => k.includes(uid))",info["localId"])
    assert b.evaluate("uid => MissionDB.read('mission15-account-'+uid)",info["localId"]) is None
    assert not call(auth+"identitytoolkit.googleapis.com/v1/projects/demo-mission15/accounts:lookup",
                    {"localId":[info["localId"]]},"owner").get("users")
    try:
        call(url,None,"owner")
    except HTTPError as err:
        assert err.code == 404
    else:
        raise AssertionError("Cloud history survives deletion")
    assert not errors,errors
    print("PASS guest isolation, verification, profile, sync, denied reads and writes, conflicts, reset and deletion")
    g = page(browser)
    with g.expect_popup() as oauth:
        g.click("#google")
    popup = oauth.value
    popup.wait_for_load_state()
    popup.click("#add-account-button")
    popup.click("#autogen-button")
    popup.click("#sign-in")
    g.wait_for_selector("#sync")
    sync(g)
    g.click("#closeAccount")
    google_uid = g.evaluate("historyNamespace.slice('mission15-account-'.length)")
    g.context.set_offline(True)
    g.evaluate("choose(2,0);put('0-0','15')")
    g.reload()
    g.wait_for_function("historyNamespace !== key && data['2-0']?.results['0-0']==='15'")
    g.context.set_offline(False)
    g.wait_for_function("accountMessage.textContent.includes('Synced just now')",timeout=15000)
    assert not errors,errors
    remote = call(url.replace(info["localId"],google_uid),None,"owner")
    assert json.loads(remote["fields"]["history"]["stringValue"])["2-0"]["results"]["0-0"]=="15"
    print("PASS Google simulator, offline edits and reconnect")
    browser.close()
