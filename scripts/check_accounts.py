"""Run against the demo-mission15 emulators and staged web artifact only."""
import json
import os
import shutil
import uuid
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
    p.click("#sync")
    p.wait_for_function("accountMessage.textContent.includes('Synced just now')")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
    a = page(browser)
    a.click("#guest")
    a.evaluate("choose(1,0);put('0-0','8')")
    a.click("#accountButton")
    a.click("#mode")
    submit(a)
    a.wait_for_function("accountMessage.textContent.includes('Open the verification')")
    assert a.evaluate("record().results['0-0'] === undefined")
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
    sync(a)
    assert a.evaluate("data['1-0'].results['0-0']")=="8"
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
    a.evaluate("choose(1,0);put('0-0','10')")
    b.evaluate("choose(1,0);put('0-0','11')")
    sync(a)
    b.click("#sync")
    b.wait_for_function("accountMessage.textContent.includes('canceled')")
    assert b.evaluate("record().results['0-0']")=="11"
    assert json.loads(call(url,None,token)["fields"]["history"]["stringValue"])["1-0"]["results"]["0-0"]=="10"
    a.click("#logout")
    a.wait_for_selector("#mode")
    assert a.evaluate("record().results['0-0']")=="8"
    a.fill("#email",email)
    a.click("#forgot")
    a.wait_for_function("accountMessage.textContent.includes('inbox')")
    b.click("#remove")
    b.wait_for_selector("#mode")
    assert b.evaluate("localStorage.getItem(key) === null")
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
    g.context.set_offline(True)
    g.evaluate("choose(2,0);put('0-0','15')")
    g.reload()
    g.wait_for_function("historyNamespace !== key && data['2-0']?.results['0-0']==='15'")
    g.context.set_offline(False)
    g.wait_for_function("accountMessage.textContent.includes('Synced just now')",timeout=15000)
    assert not errors,errors
    print("PASS Google simulator, offline edits and reconnect")
    browser.close()
